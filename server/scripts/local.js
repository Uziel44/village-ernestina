#!/usr/bin/env node
'use strict';
/* La web y el panel juntos en tu compu (solo 127.0.0.1), como se ven en el servidor.
     node scripts/local.js          con tus usuarios (panel.env) y los datos de server/data
     node scripts/local.js --demo   con números de ejemplo inventados y un usuario de prueba: demo / demo-solo-local
   El modo demo usa una carpeta temporal y no toca nada real. Este archivo no entra en la imagen de Docker. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { crearApp } = require('../src/app');
const { crearMetricasStore, ALOJAMIENTOS, DIA_MS } = require('../src/metricas');
const { crearContenidoStore } = require('../src/contenido');

const DEMO = process.argv.includes('--demo');
const puerto = Number(process.env.PORT) || 8767;
const WEB = path.join(__dirname, '..', '..');

// Visitas inventadas de los últimos 30 días, para ver el panel con algo adentro
function ejemplo() {
  let semilla = 7;
  const azar = n => { semilla = (semilla * 48271) % 2147483647; return semilla % n; };
  const uno = lista => lista[azar(lista.length)];
  const claves = Object.keys(ALOJAMIENTOS);
  const eventos = [];
  for (let dia = 59; dia >= 0; dia--) {                 // 60 días, para que algunas personas figuren como recurrentes
    for (let i = 0, n = 3 + azar(14); i < n; i++) {
      const t = Date.now() - dia * DIA_MS - azar(10 * 3600000);
      const v = `v_${azar(220)}`;
      const s = `s_${dia}_${i}`;
      const anotar = (tipo, extra = {}) => eventos.push({ t, tipo, v, s, ...extra });
      anotar('visita', { o: uno(['directo', 'instagram.com', 'instagram.com', 'google.com', 'booking.com']), d: uno(['m', 'm', 'm', 'd']) });
      anotar('tiempo', { ms: 5000 + azar(180000) });
      if (azar(3)) anotar('vio_alojamientos');
      if (azar(2)) {
        const a = uno(claves);
        anotar('alojamiento', { id: a });
        if (!azar(3)) { anotar('disponibilidad', { id: a }); if (!azar(3)) anotar('whatsapp', { id: 'disponibilidad', a }); }
      }
      if (!azar(12)) anotar('whatsapp', { id: uno(['guia', 'consulta', 'daypass', 'pedidos', 'pie']) });
      if (!azar(5)) anotar('clic', { id: uno(['buscar', 'reservar', 'instagram', 'mapa']) });
    }
  }
  return eventos;
}

(async () => {
  let carpeta = path.join(__dirname, '..', 'data');
  let archivo = path.join(carpeta, 'metricas.ndjson');
  let config;
  if (DEMO) {
    carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'ernestina-demo-'));
    archivo = path.join(carpeta, 'metricas.ndjson');
    fs.writeFileSync(archivo, ejemplo().map(e => JSON.stringify(e) + '\n').join(''));
    config = { admins: [{ usuario: 'demo', hash: bcrypt.hashSync('demo-solo-local', 10) }], jwtSecret: crypto.randomBytes(32).toString('hex') };
  } else {
    try { process.loadEnvFile(path.join(WEB, '..', 'panel.env')); } catch (_) { console.warn('No hay panel.env: creá tu usuario con "npm run crear-admins".'); }
    config = { admins: JSON.parse(process.env.ADMINS_JSON || '[]'), jwtSecret: process.env.JWT_SECRET || '' };
  }

  const local = express();
  const api = crearApp({ metricas: crearMetricasStore(archivo), contenido: crearContenidoStore({ dir: carpeta }), config });
  local.use((req, res, next) => (req.path.startsWith('/api/') ? api(req, res, next) : next()));
  local.use((req, res, next) => (/^\/(server|\.)/i.test(req.path) ? res.sendStatus(404) : next()));
  local.use(express.static(WEB));
  local.listen(puerto, '127.0.0.1', () => console.log(`Web: http://127.0.0.1:${puerto}/   Panel: http://127.0.0.1:${puerto}/panel.html${DEMO ? '   (demo)' : ''}`));
})();
