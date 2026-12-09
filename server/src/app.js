'use strict';
/* API del panel de Ernestina Village:
     POST /api/metricas                  público y anónimo: lo que hace la gente en la web
     POST /api/login                     usuario y contraseña -> token (12 horas)
     GET  /api/admin/metricas            resumen de los últimos 30 días (con sesión)
     GET  /api/admin/metricas/exportar   Excel con todo el historial (con sesión)
   crearApp recibe todo lo externo (el almacén de métricas y la config) para poder probarlo. */
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { normalizarEvento, resumir, ZONA } = require('./metricas');
const { hojasDeMetricas } = require('./exportar');
const { crearXlsx, MIME } = require('./xlsx');

// Para tardar lo mismo con un usuario que no existe que con uno que sí (no revela qué usuarios hay)
const HASH_FALSO = bcrypt.hashSync('contraseña-que-nadie-usa', 10);
const limitador = (windowMs, limit, error) => rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, message: { error } });

function crearApp({ metricas, config }) {
  const cfg = { admins: [], jwtSecret: '', limiteMetricasPorMin: 120, limiteLoginPor15Min: 10, ...config };
  if (cfg.admins.length && cfg.jwtSecret.length < 32) throw new Error('JWT_SECRET falta o es muy corto (mínimo 32 caracteres).');

  const app = express();
  app.set('trust proxy', 1);                         // detrás de Caddy: la IP real viene en X-Forwarded-For
  app.disable('x-powered-by');
  app.use(helmet());
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(express.json({ limit: '4kb' }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.post('/api/metricas', limitador(60000, cfg.limiteMetricasPorMin, 'Demasiados eventos.'), (req, res) => {
    const e = normalizarEvento(req.body);
    if (!e) return res.status(400).json({ error: 'Evento inválido.' });
    metricas.registrar(e).catch(err => console.error('No se pudo registrar el evento:', err.message));
    res.status(201).json({ ok: true });
  });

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
  }

  // Cuerpo inválido o demasiado grande: respuesta limpia, sin detalles internos
  app.use((err, req, res, next) => {                                          // eslint-disable-line no-unused-vars
    if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Pedido demasiado grande.' });
    if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
    console.error('Error:', err && err.message);
    res.status(500).json({ error: 'Error interno.' });
  });

  return app;
}

module.exports = { crearApp };
