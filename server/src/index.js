'use strict';
/* Arranque del servidor del panel. Nunca imprime secretos.
   Usuarios: ADMINS_JSON=[{"usuario":"...","hash":"<bcrypt>"}] y JWT_SECRET (los crea `npm run crear-admins`). */
const path = require('path');
const { crearApp } = require('./app');
const { crearMetricasStore } = require('./metricas');
const { crearContenidoStore } = require('./contenido');

// En la compu las variables salen de panel.env (fuera del repo); en Docker vienen del entorno
try { process.loadEnvFile(process.env.ENV_FILE || path.join(__dirname, '..', '..', '..', 'panel.env')); } catch (_) { /* sin archivo */ }

const env = process.env;
let admins = [];
if (env.ADMINS_JSON) {
  try {
    admins = JSON.parse(env.ADMINS_JSON);
    const ok = Array.isArray(admins) && admins.length > 0 && admins.every(a => a && typeof a.usuario === 'string' && a.usuario.trim() && typeof a.hash === 'string' && /^\$2[aby]\$\d\d\$.{53}$/.test(a.hash));
    if (!ok) throw new Error('formato');
  } catch (_) {
    console.error('ADMINS_JSON no tiene el formato correcto. Se genera de nuevo con: npm run crear-admins');
    process.exit(1);
  }
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) { console.error('Con ADMINS_JSON hace falta JWT_SECRET (mínimo 32 caracteres).'); process.exit(1); }
} else {
  console.warn('AVISO: no hay ADMINS_JSON: el panel está desactivado (npm run crear-admins).');
}

const carpetaDatos = env.DATOS_DIR || path.join(__dirname, '..', 'data');   // en Docker es un volumen
const app = crearApp({
  metricas: crearMetricasStore(path.join(carpetaDatos, 'metricas.ndjson')),
  contenido: crearContenidoStore({ dir: carpetaDatos }),
  config: { admins, jwtSecret: env.JWT_SECRET || '' },
});

const puerto = Number(env.PORT) || 3008;
const host = env.HOST || '127.0.0.1';                 // en Docker: 0.0.0.0, para que Caddy lo alcance por la red interna
app.listen(puerto, host, () => console.log(`Panel de Ernestina escuchando en ${host}:${puerto}`));
