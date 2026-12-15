'use strict';
/* Pruebas de las métricas, del login del panel y del Excel. Datos en carpeta temporal: nada real. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { spawnSync } = require('child_process');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { crearApp } = require('../src/app');
const { normalizarEvento, crearMetricasStore, resumir, ALOJAMIENTOS } = require('../src/metricas');
const { hojasDeMetricas } = require('../src/exportar');

const SECRETO = 'j'.repeat(48);
const CLAVE = 'clave-de-prueba-123';
const ADMINS = [{ usuario: 'Agostina', hash: bcrypt.hashSync(CLAVE, 4) }];

const HORA = 3600000;
const DIA = 24 * HORA;
const AHORA = Date.parse('2027-01-15T18:30:00-03:00');
const ev = (hace, tipo, v, extra = {}) => ({ t: AHORA - hace, tipo, v, ...extra });

/* ───────── Eventos que llegan del navegador ───────── */
test('acepta una visita y guarda solo los campos conocidos', () => {
  const e = normalizarEvento({ tipo: 'visita', visitanteId: 'v_abc', sesionId: 's_1', origen: 'Instagram.com', dispositivo: 'm', ip: '1.2.3.4', email: 'x@y.z' }, AHORA);
  assert.deepEqual(e, { t: AHORA, tipo: 'visita', v: 'v_abc', s: 's_1', o: 'instagram.com', d: 'm' });
});

test('descarta tipos desconocidos, alojamientos inventados y cuerpos que no son objetos', () => {
  for (const malo of [null, 'visita', [], {}, { tipo: 'constructor' }, { tipo: 'alojamiento', id: 'castillo' }, { tipo: 'clic', id: 'otra-cosa' }, { tipo: 'disponibilidad' }]) {
    assert.equal(normalizarEvento(malo, AHORA), null, JSON.stringify(malo));
  }
});

test('una consulta por WhatsApp guarda el botón y, si es válido, el alojamiento', () => {
  assert.deepEqual(normalizarEvento({ tipo: 'whatsapp', id: 'disponibilidad', alojamiento: 'suite' }, AHORA), { t: AHORA, tipo: 'whatsapp', id: 'disponibilidad', a: 'suite' });
  assert.deepEqual(normalizarEvento({ tipo: 'whatsapp', id: 'inventado', alojamiento: 'castillo' }, AHORA), { t: AHORA, tipo: 'whatsapp', id: 'otro' });
});

test('el chat de ayuda cuenta como origen de WhatsApp y como clic propio', () => {
  assert.deepEqual(normalizarEvento({ tipo: 'whatsapp', id: 'chat', alojamiento: 'suite' }, AHORA), { t: AHORA, tipo: 'whatsapp', id: 'chat', a: 'suite' });
  assert.deepEqual(normalizarEvento({ tipo: 'whatsapp', id: 'chat' }, AHORA), { t: AHORA, tipo: 'whatsapp', id: 'chat' });
  assert.equal(normalizarEvento({ tipo: 'clic', id: 'chat' }, AHORA).id, 'chat');
});

test('el tiempo en la página se acota y sin sesión no sirve', () => {
  assert.equal(normalizarEvento({ tipo: 'tiempo', sesionId: 's_1', ms: 5400.7 }, AHORA).ms, 5401);
  assert.equal(normalizarEvento({ tipo: 'tiempo', sesionId: 's_1', ms: 99 * HORA }, AHORA).ms, 30 * 60000);
  assert.equal(normalizarEvento({ tipo: 'tiempo', sesionId: 's_1', ms: -4 }, AHORA), null);
  assert.equal(normalizarEvento({ tipo: 'tiempo', ms: 5000 }, AHORA), null);
});

test('la lista de alojamientos del servidor coincide con la de la web (main.js)', () => {
  const web = fs.readFileSync(path.join(__dirname, '..', '..', 'main.js'), 'utf8');
  const bloque = web.slice(web.indexOf('const ALOJAMIENTOS = ['), web.indexOf('const EXPERIENCIAS = ['));
  const nombres = [...bloque.matchAll(/^ {4}nombre: "([^"]+)"/gm)].map(m => m[1]);
  assert.deepEqual(Object.values(ALOJAMIENTOS), nombres);
});

/* ───────── Resumen del panel ───────── */
const MUESTRA = [
  ev(40 * DIA, 'visita', 'ana', { s: 'a0' }),                                   // fuera de los 30 días: Ana ya había venido
  ev(2 * HORA, 'visita', 'ana', { s: 'a1', o: 'instagram.com', d: 'm' }),
  ev(2 * HORA - 1000, 'visita', 'beto', { s: 'b1', o: 'directo', d: 'd' }),
  ev(2 * HORA - 2000, 'visita', 'beto', { s: 'b2', o: 'directo', d: 'd' }),     // misma persona, misma hora
  ev(3 * DIA, 'visita', 'caro', { s: 'c1', o: 'instagram.com', d: 'm' }),
  ev(2 * HORA, 'tiempo', 'ana', { s: 'a1', ms: 10000 }),
  ev(2 * HORA, 'tiempo', 'ana', { s: 'a1', ms: 40000 }),                        // acumulado de la misma visita: vale el mayor
  ev(2 * HORA, 'tiempo', 'beto', { s: 'b1', ms: 20000 }),
  ev(3 * DIA, 'tiempo', 'caro', { s: 'c1', ms: 90000 }),
  ev(2 * HORA, 'vio_alojamientos', 'ana'),
  ev(2 * HORA, 'vio_alojamientos', 'ana'),
  ev(2 * HORA, 'alojamiento', 'ana', { id: 'suite' }),
  ev(2 * HORA, 'alojamiento', 'beto', { id: 'suite' }),
  ev(2 * HORA, 'alojamiento', 'beto', { id: 'villa-privada' }),
  ev(2 * HORA, 'disponibilidad', 'ana', { id: 'suite' }),
  ev(2 * HORA, 'whatsapp', 'ana', { id: 'disponibilidad', a: 'suite' }),
  ev(3 * DIA, 'whatsapp', 'caro', { id: 'daypass' }),
  ev(3 * DIA, 'clic', 'caro', { id: 'instagram' }),
];

test('resumen: visitas, personas nuevas y recurrentes de los últimos 30 días', () => {
  const r = resumir(MUESTRA, AHORA);
  assert.deepEqual(r.trafico, { visitas: 4, personas: 3, nuevas: 2, recurrentes: 1 });
});

test('resumen: pico de personas en una misma hora de las últimas 24', () => {
  assert.equal(resumir(MUESTRA, AHORA).pico, 2);
});

test('resumen: tiempo promedio y mediana por visita, en segundos', () => {
  assert.deepEqual(resumir(MUESTRA, AHORA).tiempo, { promedio: 50, mediana: 40 });
  assert.equal(resumir([], AHORA).tiempo, null);
});

test('resumen: quiénes vieron los alojamientos, consultas por botón y detalle por alojamiento', () => {
  const r = resumir(MUESTRA, AHORA);
  assert.equal(r.vieronAlojamientos, 1);
  assert.equal(r.consultas, 2);
  assert.deepEqual(r.whatsapp, [{ id: 'daypass', clics: 1 }, { id: 'disponibilidad', clics: 1 }]);
  assert.deepEqual(r.alojamientos, [
    { id: 'suite', vistas: 2, disponibilidad: 1, consultas: 1 },
    { id: 'villa-privada', vistas: 1, disponibilidad: 0, consultas: 0 },
  ]);
  assert.deepEqual(r.clics, [{ id: 'instagram', clics: 1 }]);
  assert.deepEqual(r.origenes, [{ id: 'directo', visitas: 2 }, { id: 'instagram.com', visitas: 2 }]);
  assert.deepEqual(r.dispositivos, [{ id: 'd', visitas: 2 }, { id: 'm', visitas: 2 }]);
});

test('resumen: 30 días en hora de Córdoba, también los que no tuvieron visitas', () => {
  const { diarias } = resumir(MUESTRA, AHORA);
  assert.equal(diarias.length, 30);
  assert.deepEqual(diarias[29], { dia: '2027-01-15', visitas: 3, personas: 2, nuevas: 1, consultas: 1, vieron: 1, calendarios: 1 });
  assert.deepEqual(diarias[26], { dia: '2027-01-12', visitas: 1, personas: 1, nuevas: 1, consultas: 1, vieron: 0, calendarios: 0 });
  assert.deepEqual(diarias[0], { dia: '2026-12-17', visitas: 0, personas: 0, nuevas: 0, consultas: 0, vieron: 0, calendarios: 0 });
});

test('resumen: personas que abrieron un calendario y personas que consultaron', () => {
  const r = resumir(MUESTRA, AHORA);
  assert.equal(r.calendarios, 1);      // Ana
  assert.equal(r.consultaron, 2);      // Ana y Caro (Ana hizo un solo clic, Caro otro)
});

test('resumen: los 30 días anteriores sirven para comparar', () => {
  assert.deepEqual(resumir(MUESTRA, AHORA).anterior, { personas: 1, nuevas: 1, vieron: 0, calendarios: 0, consultas: 0, consultaron: 0 });
  const antes = [
    ev(70 * DIA, 'visita', 'vieja', { s: 'v0' }),                               // ya conocía la web: vuelve, no es nueva
    ev(35 * DIA, 'visita', 'vieja', { s: 'v1' }),
    ev(35 * DIA, 'visita', 'dani', { s: 'd1' }),
    ev(35 * DIA, 'vio_alojamientos', 'dani'),
    ev(35 * DIA, 'disponibilidad', 'dani', { id: 'suite' }),
    ev(35 * DIA, 'whatsapp', 'dani', { id: 'pie' }),
    ev(35 * DIA, 'whatsapp', 'dani', { id: 'pie' }),
  ];
  assert.deepEqual(resumir(antes, AHORA).anterior, { personas: 2, nuevas: 1, vieron: 1, calendarios: 1, consultas: 2, consultaron: 1 });
  assert.deepEqual(resumir([], AHORA).anterior, { personas: 0, nuevas: 0, vieron: 0, calendarios: 0, consultas: 0, consultaron: 0 });
});

/* ───────── Excel ───────── */
test('el Excel trae todo el historial, con los nombres que entiende una persona', () => {
  const hojas = hojasDeMetricas({ eventos: MUESTRA.map(e => ({ ...e })), ahora: AHORA });
  assert.deepEqual(hojas.map(h => h.nombre), ['Resumen', 'Por día', 'Alojamientos', 'Clics', 'Orígenes y dispositivos', 'Detalle']);
  const porDia = [...hojas[1].filas];
  assert.equal(porDia.length, 41);                                              // desde la primera visita (hace 40 días) hasta hoy
  assert.deepEqual([...hojas[2].filas][0], ['Suite', 2, 1, 1]);
  assert.ok([...hojas[3].filas].some(f => f[0] === 'WhatsApp' && f[1] === 'Day Pass'));
  assert.equal([...hojas[5].filas].length, MUESTRA.length);
});

/* ───────── Servidor ───────── */
async function levantar(extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ernestina-'));
  const metricas = crearMetricasStore(path.join(dir, 'metricas.ndjson'));
  const app = crearApp({ metricas, config: { jwtSecret: SECRETO, admins: ADMINS, ...extra } });
  const srv = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  const post = (ruta, cuerpo) => fetch(base + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) });
  const get = (ruta, token) => fetch(base + ruta, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const login = async () => (await (await post('/api/login', { usuario: 'agostina', password: CLAVE })).json()).token;
  return { metricas, post, get, login, cerrar: () => { srv.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}

test('login: entra con usuario y contraseña correctos y rechaza lo demás sin decir cuál falló', async t => {
  const s = await levantar(); t.after(s.cerrar);
  const bien = await s.post('/api/login', { usuario: ' AGOSTINA ', password: CLAVE });
  assert.equal(bien.status, 200);
  assert.equal((await bien.json()).usuario, 'Agostina');
  const [claveMala, usuarioMalo] = await Promise.all([s.post('/api/login', { usuario: 'agostina', password: 'otra' }), s.post('/api/login', { usuario: 'nadie', password: CLAVE })]);
  assert.equal(claveMala.status, 401);
  assert.equal(usuarioMalo.status, 401);
  assert.deepEqual(await claveMala.json(), await usuarioMalo.json());
  assert.equal((await s.post('/api/login', { usuario: ['a'], password: CLAVE })).status, 400);
});

test('login: después de varios intentos se frena', async t => {
  const s = await levantar({ limiteLoginPor15Min: 3 }); t.after(s.cerrar);
  const estados = [];
  for (let i = 0; i < 5; i++) estados.push((await s.post('/api/login', { usuario: 'agostina', password: 'mala' })).status);
  assert.deepEqual(estados, [401, 401, 401, 429, 429]);
});

test('las métricas y el Excel solo se ven con la sesión iniciada', async t => {
  const s = await levantar(); t.after(s.cerrar);
  const ajeno = jwt.sign({ sub: 'Agostina' }, 'x'.repeat(48));
  for (const ruta of ['/api/admin/metricas', '/api/admin/metricas/exportar']) {
    assert.equal((await s.get(ruta)).status, 401);
    assert.equal((await s.get(ruta, ajeno)).status, 401);
  }
});

test('un evento enviado por la web aparece en el panel y en el Excel', async t => {
  const s = await levantar(); t.after(s.cerrar);
  assert.equal((await s.post('/api/metricas', { tipo: 'visita', visitanteId: 'v1', sesionId: 's1' })).status, 201);
  assert.equal((await s.post('/api/metricas', { tipo: 'nada' })).status, 400);
  assert.equal((await s.post('/api/metricas', '{roto')).status, 400);
  assert.equal((await s.post('/api/metricas', { tipo: 'visita', relleno: 'x'.repeat(5000) })).status, 413);
  await s.metricas.leer();                                                       // espera la cola de escritura
  const token = await s.login();
  const r = await (await s.get('/api/admin/metricas', token)).json();
  assert.equal(r.trafico.visitas, 1);
  const excel = await s.get('/api/admin/metricas/exportar', token);
  assert.equal(excel.status, 200);
  assert.match(excel.headers.get('content-disposition'), /^attachment; filename="ernestina-metricas-\d{4}-\d{2}-\d{2}\.xlsx"$/);
  const bytes = Buffer.from(await excel.arrayBuffer());
  assert.equal(bytes.subarray(0, 2).toString(), 'PK');
});

test('sin usuarios creados no hay login, pero la web puede seguir mandando métricas', async t => {
  const s = await levantar({ admins: [] }); t.after(s.cerrar);
  assert.equal((await s.post('/api/login', { usuario: 'agostina', password: CLAVE })).status, 404);
  assert.equal((await s.post('/api/metricas', { tipo: 'visita' })).status, 201);
  assert.equal((await s.metricas.leer()).length, 1);                             // espera la escritura antes de borrar la carpeta
});

/* ───────── Alta de usuarios ───────── */
test('crear-admins guarda el hash (nunca la contraseña) en el archivo indicado', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ernestina-env-'));
  const env = path.join(dir, 'panel.env');
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'crear-admins.js')], {
    env: { ...process.env, ENV_FILE: env }, input: `agostina\n${CLAVE}\n${CLAVE}\n\n`, encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stderr);
  const texto = fs.readFileSync(env, 'utf8');
  assert.ok(!texto.includes(CLAVE) && !r.stdout.includes(CLAVE));
  const admins = JSON.parse(/^ADMINS_JSON='(.*)'$/m.exec(texto)[1]);
  assert.equal(admins[0].usuario, 'agostina');
  assert.ok(bcrypt.compareSync(CLAVE, admins[0].hash));
  assert.match(texto, /^JWT_SECRET=[a-f0-9]{64}$/m);
  fs.rmSync(dir, { recursive: true, force: true });
});
