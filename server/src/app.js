'use strict';
/* API del panel de Ernestina Village:
     POST /api/metricas                  público y anónimo: lo que hace la gente en la web
     POST /api/login                     usuario y contraseña -> token (12 horas)
     GET  /api/admin/metricas            resumen de los últimos 30 días (con sesión)
     GET  /api/admin/metricas/exportar   Excel con todo el historial (con sesión)
     GET  /api/contenido                 público: fotos de cada alojamiento y tarjetas de «Experiencias» (la web las lee al cargar)
     GET  /api/fotos/:nombre             público: una foto subida desde el panel
     /api/admin/contenido, /foto, /alojamientos/:id/fotos, /experiencias...   con sesión: lo que edita el panel (ver contenido.js)
   crearApp recibe todo lo externo (los almacenes y la config) para poder probarlo. */
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { normalizarEvento, resumir, ZONA } = require('./metricas');
const { hojasDeMetricas } = require('./exportar');
const { crearXlsx, MIME } = require('./xlsx');
const { ContenidoError } = require('./contenido');

// Para tardar lo mismo con un usuario que no existe que con uno que sí (no revela qué usuarios hay)
const HASH_FALSO = bcrypt.hashSync('contraseña-que-nadie-usa', 10);
const limitador = (windowMs, limit, error) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { error } });

function crearApp({ metricas, contenido, config }) {
  const cfg = { admins: [], jwtSecret: '', limiteMetricasPorMin: 120, limiteLoginPor15Min: 10, ...config };
  if (cfg.admins.length && cfg.jwtSecret.length < 32) throw new Error('JWT_SECRET falta o es muy corto (mínimo 32 caracteres).');

  const app = express();
  app.set('trust proxy', 1);                         // detrás de Caddy: la IP real viene en X-Forwarded-For
  app.disable('x-powered-by');
  app.use(helmet());
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(['/api/metricas', '/api/login'], express.json({ limit: '4kb' }));      // lo público, bien chico
  app.use('/api/admin/reservas', express.json({ limit: '64kb' }));              // un mes de la planilla (hasta ~14 columnas por 31 días)
  app.use(express.json({ limit: '16kb' }));
  const ruta = fn => (req, res, next) => fn(req, res).catch(next);

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.post('/api/metricas', limitador(60000, cfg.limiteMetricasPorMin, 'Demasiados eventos.'), (req, res) => {
    const e = normalizarEvento(req.body);
    if (!e) return res.status(400).json({ error: 'Evento inválido.' });
    metricas.registrar(e).catch(err => console.error('No se pudo registrar el evento:', err.message));
    res.status(201).json({ ok: true });
  });

  // Lo que lee la web pública (sin sesión). Si el servidor no tiene el almacén, la web usa lo que trae escrito.
  if (contenido) {
    app.get('/api/contenido', ruta(async (req, res) => { res.set('Cache-Control', 'no-cache'); res.json(await contenido.leerPublico()); }));
    app.get('/api/fotos/:nombre', (req, res) => {
      const archivo = contenido.rutaImagen(req.params.nombre);
      if (!archivo) return res.status(404).json({ error: 'No existe.' });
      res.set('Cache-Control', 'public, max-age=31536000, immutable');                // el nombre es un hash: una foto nunca cambia
      res.sendFile(archivo, { cacheControl: false, dotfiles: 'deny', headers: { 'X-Content-Type-Options': 'nosniff' } }, err => {
        if (err && !res.headersSent) res.status(404).json({ error: 'No existe.' });
      });
    });
  }

  // Sin usuarios creados, el panel queda apagado (las métricas se siguen guardando)
  if (cfg.admins.length) {
    const FALLO = { error: 'Usuario o contraseña incorrectos.' };
    app.post('/api/login', limitador(15 * 60000, cfg.limiteLoginPor15Min, 'Demasiados intentos. Probá de nuevo en un rato.'), async (req, res) => {
      const { usuario, password } = req.body || {};
      if (typeof usuario !== 'string' || typeof password !== 'string' || usuario.length > 40 || password.length > 200) return res.status(400).json(FALLO);
      const adm = cfg.admins.find(a => a.usuario.toLowerCase() === usuario.trim().toLowerCase());
      const ok = await bcrypt.compare(password, adm ? adm.hash : HASH_FALSO);       // siempre se compara, exista o no el usuario
      if (!adm || !ok) return res.status(401).json(FALLO);
      res.json({ token: jwt.sign({ sub: adm.usuario }, cfg.jwtSecret, { algorithm: 'HS256', expiresIn: '12h' }), usuario: adm.usuario });
    });

    const requiereLogin = (req, res, next) => {
      const m = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
      try {
        const sesion = jwt.verify(m ? m[1] : '', cfg.jwtSecret, { algorithms: ['HS256'] });
        // Un usuario que se quitó de la lista deja de entrar aunque su token no haya vencido
        if (!cfg.admins.some(a => a.usuario === sesion.sub)) throw new Error('usuario');
        next();
      } catch (_) { res.status(401).json({ error: 'Sesión no válida.' }); }
    };

    app.get('/api/admin/metricas', requiereLogin, async (req, res, next) => {
      try { res.json(resumir(await metricas.leer())); } catch (e) { next(e); }
    });

    app.get('/api/admin/metricas/exportar', requiereLogin, async (req, res, next) => {
      try {
        const ahora = Date.now();
        const excel = crearXlsx(hojasDeMetricas({ eventos: await metricas.leer(), ahora }));
        const dia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(ahora);
        res.set({ 'Content-Type': MIME, 'Content-Disposition': `attachment; filename="ernestina-metricas-${dia}.xlsx"` });
        res.send(excel);
      } catch (e) { next(e); }
    });

    if (contenido) {
      app.get('/api/admin/contenido', requiereLogin, ruta(async (req, res) => res.json(await contenido.leer())));
      // La foto llega tal cual (el panel ya la achicó): el tipo se decide por su contenido, no por lo que diga el navegador
      app.post('/api/admin/foto', requiereLogin, express.raw({ type: () => true, limit: contenido.maximos.imagen }), ruta(async (req, res) => {
        res.status(201).json({ url: await contenido.guardarImagen(Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)) });
      }));
      app.put('/api/admin/alojamientos/:id/fotos', requiereLogin, ruta(async (req, res) => {
        res.json({ fotos: await contenido.ponerFotos(req.params.id, (req.body || {}).fotos) });
      }));
      app.put('/api/admin/reservas/:mes', requiereLogin, ruta(async (req, res) => res.json(await contenido.ponerMes(req.params.mes, (req.body || {}).celdas, (req.body || {}).pagos))));
      app.delete('/api/admin/reservas/:mes', requiereLogin, ruta(async (req, res) => { await contenido.quitarMes(req.params.mes); res.status(204).end(); }));
      app.put('/api/admin/unidades', requiereLogin, ruta(async (req, res) => res.json({ unidades: await contenido.ponerTipos((req.body || {}).tipos) })));
      app.put('/api/admin/precios', requiereLogin, ruta(async (req, res) => res.json(await contenido.ponerPrecios(req.body))));
      app.post('/api/admin/experiencias', requiereLogin, ruta(async (req, res) => res.status(201).json(await contenido.crearExperiencia(req.body))));
      app.put('/api/admin/experiencias/:id', requiereLogin, ruta(async (req, res) => res.json(await contenido.actualizarExperiencia(req.params.id, req.body))));
      app.delete('/api/admin/experiencias/:id', requiereLogin, ruta(async (req, res) => { await contenido.eliminarExperiencia(req.params.id); res.status(204).end(); }));
      app.post('/api/admin/experiencias/:id/mover', requiereLogin, ruta(async (req, res) => res.json(await contenido.moverExperiencia(req.params.id, (req.body || {}).direccion))));
    }
  }

  // Cuerpo inválido o demasiado grande: respuesta limpia, sin detalles internos
  app.use((err, req, res, next) => {                                          // eslint-disable-line no-unused-vars
    if (err instanceof ContenidoError) return res.status(err.estado).json({ error: err.message, campo: err.campo });
    if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Pedido demasiado grande.' });
    if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
    console.error('Error:', err && err.message);
    res.status(500).json({ error: 'Error interno.' });
  });

  return app;
}

module.exports = { crearApp };
