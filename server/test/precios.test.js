'use strict';
/* Pruebas de los precios, temporadas y fechas libres que se editan desde el panel. Carpeta temporal: nada real. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const bcrypt = require('bcryptjs');
const { crearApp } = require('../src/app');
const { crearMetricasStore } = require('../src/metricas');
const { crearContenidoStore } = require('../src/contenido');
const SEMILLA = require('../src/semilla');

const CLAVE = 'clave-de-prueba-123';
const ADMINS = [{ usuario: 'Agostina', hash: bcrypt.hashSync(CLAVE, 4) }];

function nuevo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ernestina-precios-'));
  const contenido = crearContenidoStore({ dir });
  const app = crearApp({ metricas: crearMetricasStore(path.join(dir, 'm.ndjson')), contenido, config: { admins: ADMINS, jwtSecret: 'k'.repeat(48) } });
  return { dir, contenido, app };
}
async function servir(app, fn) {
  const s = await new Promise(r => { const x = app.listen(0, '127.0.0.1', () => r(x)); });
  try { return await fn(`http://127.0.0.1:${s.address().port}`); } finally { s.close(); }
}
async function entrar(base) {
  const r = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'Agostina', password: CLAVE }) });
  return (await r.json()).token;
}
const copia = o => JSON.parse(JSON.stringify(o));
const poner = (base, token, cuerpo) => fetch(`${base}/api/admin/precios`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(cuerpo) });

test('sin cambios, los precios son los de la semilla y salen en /api/contenido', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const c = await (await fetch(`${base}/api/contenido`)).json();
    assert.deepEqual(c.precios, SEMILLA.PRECIOS);
    assert.equal(c.precios.temporadas.length, 3);
    assert.equal(Object.keys(c.precios.alojamientos).length, 7);
  });
});

test('cambiar precios exige sesión', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const r = await poner(base, 'x', SEMILLA.PRECIOS);
    assert.equal(r.status, 401);
  });
});

test('se guardan precios, temporada nueva y días libres, y quedan al reiniciar', async () => {
  const { app, dir } = nuevo();
  const p = copia(SEMILLA.PRECIOS);
  p.temporadas.push({ clave: 'marzo', nombre: 'Marzo', desde: '2027-03-01', hasta: '2027-03-31', minimo: 2 });
  for (const a of Object.values(p.alojamientos)) a.tarifas.marzo = 100000;
  p.alojamientos.suite.tarifas.verano = 399000;
  p.alojamientos.suite.libres = [['2027-03-05', '2027-03-09'], ['2027-03-20', '']];
  p.publicado = { desde: '2027-01-01', hasta: '2027-03-31' };
  await servir(app, async base => {
    const token = await entrar(base);
    const r = await poner(base, token, p);
    assert.equal(r.status, 200);
  });
  const otra = crearContenidoStore({ dir });
  const c = await otra.leer();
  assert.equal(c.precios.alojamientos.suite.tarifas.verano, 399000);
  assert.deepEqual(c.precios.alojamientos.suite.libres, [['2027-03-05', '2027-03-09'], ['2027-03-20', '']]);
  assert.equal(c.precios.temporadas.at(-1).clave, 'marzo');
});

const rechazos = [
  ['precio con decimales', p => { p.alojamientos.suite.tarifas.verano = 100.5; }],
  ['precio cero', p => { p.alojamientos.suite.tarifas.verano = 0; }],
  ['precio como texto', p => { p.alojamientos.suite.tarifas.verano = '1000'; }],
  ['falta el precio de una temporada', p => { delete p.alojamientos.suite.tarifas.carnaval; }],
  ['fecha inexistente', p => { p.temporadas[0].desde = '2026-02-30'; }],
  ['temporada que termina antes de empezar', p => { p.temporadas[0].hasta = '2026-11-01'; }],
  ['mínimo de noches en 0', p => { p.temporadas[0].minimo = 0; }],
  ['nombre de temporada vacío', p => { p.temporadas[0].nombre = '  '; }],
  ['clave de temporada repetida', p => { p.temporadas[1].clave = p.temporadas[0].clave; }],
  ['sin temporadas', p => { p.temporadas = []; }],
  ['tramo libre con hasta antes de desde', p => { p.alojamientos.suite.libres = [['2027-01-10', '2027-01-05']]; }],
  ['tramos libres que se pisan', p => { p.alojamientos.suite.libres = [['2027-01-01', '2027-01-10'], ['2027-01-05', '2027-01-20']]; }],
  ['tramo abierto que no es el último', p => { p.alojamientos.suite.libres = [['2027-01-01', ''], ['2027-01-20', '2027-01-25']]; }],
  ['alojamiento que no existe', p => { p.alojamientos.castillo = { tarifas: {}, libres: [] }; }],
  ['falta un alojamiento', p => { delete p.alojamientos.suite; }],
  ['rango publicado al revés', p => { p.publicado = { desde: '2027-02-01', hasta: '2027-01-01' }; }],
];
for (const [nombre, romper] of rechazos) {
  test(`se rechaza: ${nombre}`, async () => {
    const { app, contenido } = nuevo();
    const p = copia(SEMILLA.PRECIOS);
    romper(p);
    await servir(app, async base => {
      const token = await entrar(base);
      const r = await poner(base, token, p);
      assert.equal(r.status, 400);
      assert.ok((await r.json()).error);
    });
    assert.deepEqual((await contenido.leer()).precios, SEMILLA.PRECIOS);       // no se guardó nada
  });
}

test('se quita una temporada y sus precios desaparecen de todos los alojamientos', async () => {
  const { app } = nuevo();
  const p = copia(SEMILLA.PRECIOS);
  p.temporadas = p.temporadas.filter(t => t.clave !== 'carnaval');
  for (const a of Object.values(p.alojamientos)) delete a.tarifas.carnaval;
  await servir(app, async base => {
    const token = await entrar(base);
    assert.equal((await poner(base, token, p)).status, 200);
    const c = await (await fetch(`${base}/api/contenido`)).json();
    assert.equal(c.precios.temporadas.length, 2);
    assert.equal(c.precios.alojamientos.suite.tarifas.carnaval, undefined);
  });
});

test('un cuerpo grande de precios entra (los 7 alojamientos con muchos tramos)', async () => {
  const { app } = nuevo();
  const p = copia(SEMILLA.PRECIOS);
  const tramos = [];
  for (let m = 0; m < 12; m++) tramos.push([`2027-${String(m + 1).padStart(2, '0')}-01`, `2027-${String(m + 1).padStart(2, '0')}-10`]);
  for (const a of Object.values(p.alojamientos)) a.libres = tramos;
  await servir(app, async base => {
    const token = await entrar(base);
    assert.equal((await poner(base, token, p)).status, 200);
  });
});

test('la semilla de precios coincide con lo que dice main.js', () => {
  const web = fs.readFileSync(path.join(__dirname, '..', '..', 'main.js'), 'utf8');
  const bloque = web.slice(web.indexOf('const ALOJAMIENTOS = ['), web.indexOf('const EXPERIENCIAS = ['));
  const tarifas = [...bloque.matchAll(/tarifas: \{ diciembre: (\d+), verano: (\d+), carnaval: (\d+) \}/g)].map(m => ({ diciembre: +m[1], verano: +m[2], carnaval: +m[3] }));
  assert.deepEqual(Object.values(SEMILLA.PRECIOS.alojamientos).map(a => a.tarifas), tarifas);
  const libres = [...bloque.matchAll(/libres: (\[[^\n]*\]),?\n/g)].map(m => JSON.parse(m[1]));
  assert.deepEqual(Object.values(SEMILLA.PRECIOS.alojamientos).map(a => a.libres), libres);
  const temporadas = [...web.matchAll(/\{ clave: "(\w+)", nombre: "([^"]+)", desde: "([\d-]+)", hasta: "([\d-]+)", minimo: (\d+) \}/g)].map(m => ({ clave: m[1], nombre: m[2], desde: m[3], hasta: m[4], minimo: +m[5] }));
  assert.deepEqual(SEMILLA.PRECIOS.temporadas, temporadas);
});
