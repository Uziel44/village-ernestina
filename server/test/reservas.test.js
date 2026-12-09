'use strict';
/* Pruebas de la planilla de reservas por cabaña. Los nombres son inventados; carpeta temporal. */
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ernestina-reservas-'));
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
const mandar = (base, token, metodo, ruta, cuerpo) => fetch(`${base}/api${ruta}`, {
  method: metodo,
  headers: { ...(cuerpo ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: cuerpo ? JSON.stringify(cuerpo) : undefined,
});

test('las cabañas de partida son las de la planilla y Suite son la 11 y la 12', async () => {
  const { contenido } = nuevo();
  const { unidades } = await contenido.leer();
  assert.equal(unidades.length, 14);
  assert.deepEqual(unidades.filter(u => u.tipo === 'suite').map(u => u.id), ['c11', 'c12']);
  assert.deepEqual(unidades.filter(u => u.tipo === 'duplex-con-parrilla').map(u => u.id), ['c5', 'c6', 'c7', 'c8']);
  assert.equal(unidades.find(u => u.id === 'daypass').tipo, null);
  assert.equal(unidades.find(u => u.id === 'villa').tipo, 'villa-privada');
});

test('sin meses cargados la web sigue con las fechas libres de «Precios»', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const c = await (await fetch(`${base}/api/contenido`)).json();
    assert.deepEqual(c.precios, SEMILLA.PRECIOS);
    assert.equal(c.reservas, undefined);
  });
});

test('cargar un mes exige sesión', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    assert.equal((await mandar(base, 'x', 'PUT', '/admin/reservas/2027-01', { celdas: {} })).status, 401);
    assert.equal((await mandar(base, null, 'DELETE', '/admin/reservas/2027-01')).status, 401);
    assert.equal((await mandar(base, null, 'PUT', '/admin/unidades', { tipos: {} })).status, 401);
  });
});

test('la web calcula la disponibilidad por tipo y nunca ve los nombres', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    // Enero: Suite tiene dos cabañas (11 y 12). Del 3 al 5 una está ocupada y del 10 al 11 las dos.
    const celdas = {
      '2027-01-03': { c11: 'Ana Prueba' }, '2027-01-04': { c11: 'Ana Prueba' }, '2027-01-05': { c11: 'Ana Prueba' },
      '2027-01-10': { c11: 'Beto Falso', c12: 'Carla Falsa' }, '2027-01-11': { c11: 'Beto Falso', c12: 'Carla Falsa' },
      '2027-01-20': { c1: 'Dani Inventado' },
    };
    const r = await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas });
    assert.equal(r.status, 200);
    const publico = await (await fetch(`${base}/api/contenido`)).json();
    assert.deepEqual(publico.precios.publicado, { desde: '2027-01-01', hasta: '2027-01-31' });
    // Suite: libre todo enero salvo la noche 10 y la 11 (las dos cabañas ocupadas)
    assert.deepEqual(publico.precios.alojamientos.suite.libres, [['2027-01-01', '2027-01-10'], ['2027-01-12', '']]);
    // Departamento de 2 dormitorios (cabaña 1): ocupado solo el 20
    assert.deepEqual(publico.precios.alojamientos['departamento-de-2-dormitorios'].libres, [['2027-01-01', '2027-01-20'], ['2027-01-21', '']]);
    // Dúplex para 7 (cabaña 4): todo libre
    assert.deepEqual(publico.precios.alojamientos['duplex-para-7'].libres, [['2027-01-01', '']]);
    const texto = JSON.stringify(publico);
    for (const nombre of ['Ana Prueba', 'Beto Falso', 'Carla Falsa', 'Dani Inventado']) assert.ok(!texto.includes(nombre), `se filtró ${nombre}`);
    assert.equal(publico.reservas, undefined);
    // El panel sí los ve
    const admin = await (await mandar(base, token, 'GET', '/admin/contenido')).json();
    assert.equal(admin.reservas['2027-01']['2027-01-20'].c1, 'Dani Inventado');
    // y las fechas de «Precios» no se pisaron
    assert.deepEqual(admin.precios, SEMILLA.PRECIOS);
  });
});

test('el rango publicado va del primer al último mes cargado y los meses sin cargar no cuentan', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    await mandar(base, token, 'PUT', '/admin/reservas/2026-12', { celdas: { '2026-12-31': { c4: 'Eva Falsa' } } });
    await mandar(base, token, 'PUT', '/admin/reservas/2027-02', { celdas: {} });
    const p = (await (await fetch(`${base}/api/contenido`)).json()).precios;
    assert.deepEqual(p.publicado, { desde: '2026-12-01', hasta: '2027-02-28' });
    // Dúplex para 7 (cabaña 4): libre en dic hasta el 30, ocupado el 31, enero sin cargar (no cuenta), febrero libre
    assert.deepEqual(p.alojamientos['duplex-para-7'].libres, [['2026-12-01', '2026-12-31'], ['2027-02-01', '']]);
  });
});

test('quitar un mes lo saca de la web', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas: {} });
    assert.equal((await mandar(base, token, 'DELETE', '/admin/reservas/2027-01')).status, 204);
    const p = (await (await fetch(`${base}/api/contenido`)).json()).precios;
    assert.deepEqual(p, SEMILLA.PRECIOS);
  });
});

test('se cambia a qué tipo pertenece una cabaña', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    const r = await mandar(base, token, 'PUT', '/admin/unidades', { tipos: { c12: 'villa-privada', daypass: null } });
    assert.equal(r.status, 200);
  });
  const { unidades } = await crearContenidoStore({ dir }).leer();
  assert.equal(unidades.find(u => u.id === 'c12').tipo, 'villa-privada');
});

const rechazos = [
  ['mes mal escrito', 'PUT', '/admin/reservas/enero', { celdas: {} }],
  ['mes 13', 'PUT', '/admin/reservas/2027-13', { celdas: {} }],
  ['fecha de otro mes', 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-02-01': { c1: 'X' } } }],
  ['fecha inexistente', 'PUT', '/admin/reservas/2027-02', { celdas: { '2027-02-30': { c1: 'X' } } }],
  ['cabaña que no existe', 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-02': { c99: 'X' } } }],
  ['nombre de más de 60 letras', 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-02': { c1: 'x'.repeat(61) } } }],
  ['nombre que no es texto', 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-02': { c1: 5 } } }],
  ['celdas que no es objeto', 'PUT', '/admin/reservas/2027-01', { celdas: [] }],
  ['tipo que no existe', 'PUT', '/admin/unidades', { tipos: { c1: 'castillo' } }],
  ['cabaña que no existe al asignar', 'PUT', '/admin/unidades', { tipos: { c99: 'suite' } }],
];
for (const [nombre, metodo, ruta, cuerpo] of rechazos) {
  test(`se rechaza: ${nombre}`, async () => {
    const { app, contenido } = nuevo();
    await servir(app, async base => {
      const token = await entrar(base);
      const r = await mandar(base, token, metodo, ruta, cuerpo);
      assert.equal(r.status, 400);
    });
    const e = await contenido.leer();
    assert.deepEqual(e.reservas, {});
    assert.deepEqual(e.unidades, SEMILLA.UNIDADES);
  });
}

test('un mes completo de la planilla (31 días × 14 columnas, nombres largos) entra', async () => {
  const { app } = nuevo();
  const celdas = {};
  for (let d = 1; d <= 31; d++) {
    const dia = `2027-01-${String(d).padStart(2, '0')}`;
    celdas[dia] = {};
    for (const u of [...Array.from({ length: 12 }, (_, i) => `c${i + 1}`), 'villa', 'daypass']) celdas[dia][u] = 'Nombre Apellido Largo Inventado Número Uno';
  }
  await servir(app, async base => {
    const token = await entrar(base);
    const r = await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas });
    assert.equal(r.status, 200);
  });
});

/* ---------- Señado / pagado ---------- */
test('cada reserva guarda si está señada o pagada; el panel lo recibe y la web nunca lo ve', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    const celdas = { '2027-01-03': { c11: 'Ana Prueba', c12: 'Ana Prueba' }, '2027-01-04': { c11: 'Ana Prueba' }, '2027-01-20': { c1: 'Dani Inventado' } };
    const pagos = { '2027-01-03': { c11: 'senado', c12: 'pagado' }, '2027-01-20': { c1: 'pagado' } };
    const r = await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas, pagos });
    assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).pagos, pagos);
    const admin = await (await mandar(base, token, 'GET', '/admin/contenido')).json();
    assert.deepEqual(admin.pagos['2027-01'], pagos);
    const publico = await (await fetch(`${base}/api/contenido`)).json();
    assert.equal(publico.pagos, undefined);
    assert.ok(!/senado|pagado/.test(JSON.stringify(publico)), 'la web no debe saber nada de pagos');
    // marcar pagos no cambia lo que la web muestra como libre u ocupado
    const sin = nuevo();
    await servir(sin.app, async b2 => {
      const t2 = await entrar(b2);
      await mandar(b2, t2, 'PUT', '/admin/reservas/2027-01', { celdas });
      const igual = await (await fetch(`${b2}/api/contenido`)).json();
      assert.deepEqual(publico.precios, igual.precios);
    });
  });
});

test('un estado sin nombre en esa celda se descarta', async () => {
  const { app, contenido } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', {
      celdas: { '2027-01-05': { c1: 'Ana Prueba' } },
      pagos: { '2027-01-05': { c1: 'senado', c2: 'pagado' }, '2027-01-06': { c1: 'pagado' } },
    });
  });
  assert.deepEqual((await contenido.leer()).pagos['2027-01'], { '2027-01-05': { c1: 'senado' } });
});

test('si el cliente no manda «pagos» se conservan los que ya había, pero no los de nombres que se borraron', async () => {
  const { app, contenido } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', {
      celdas: { '2027-01-05': { c1: 'Ana Prueba', c2: 'Beto Falso' } },
      pagos: { '2027-01-05': { c1: 'pagado', c2: 'senado' } },
    });
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-05': { c1: 'Ana Prueba' } } });
  });
  assert.deepEqual((await contenido.leer()).pagos['2027-01'], { '2027-01-05': { c1: 'pagado' } });
});

test('mandar «pagos» vacío los borra todos', async () => {
  const { app, contenido } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-05': { c1: 'Ana Prueba' } }, pagos: { '2027-01-05': { c1: 'pagado' } } });
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-05': { c1: 'Ana Prueba' } }, pagos: {} });
  });
  assert.deepEqual((await contenido.leer()).pagos['2027-01'] ?? {}, {});
});

test('quitar un mes borra también sus pagos', async () => {
  const { app, contenido } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-05': { c1: 'Ana Prueba' } }, pagos: { '2027-01-05': { c1: 'pagado' } } });
    await mandar(base, token, 'DELETE', '/admin/reservas/2027-01');
  });
  assert.deepEqual((await contenido.leer()).pagos, {});
});

const rechazosPagos = [
  ['estado que no existe', { '2027-01-05': { c1: 'debe' } }],
  ['estado que no es texto', { '2027-01-05': { c1: true } }],
  ['fecha de otro mes', { '2027-02-05': { c1: 'pagado' } }],
  ['cabaña que no existe', { '2027-01-05': { c99: 'pagado' } }],
  ['pagos que no es objeto', []],
  ['fila de pagos que no es objeto', { '2027-01-05': 'pagado' }],
];
for (const [nombre, pagos] of rechazosPagos) {
  test(`se rechaza en pagos: ${nombre}`, async () => {
    const { app, contenido } = nuevo();
    await servir(app, async base => {
      const token = await entrar(base);
      const r = await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-05': { c1: 'Ana Prueba' } }, pagos });
      assert.equal(r.status, 400);
    });
    const e = await contenido.leer();
    assert.deepEqual(e.reservas, {});
    assert.deepEqual(e.pagos, {});
  });
}

test('el texto de cada nombre se limpia (espacios y caracteres de control)', async () => {
  const { app, contenido } = nuevo();
  await servir(app, async base => {
    const token = await entrar(base);
    await mandar(base, token, 'PUT', '/admin/reservas/2027-01', { celdas: { '2027-01-05': { c1: '  Ana \u0000  Prueba\n ', c2: '   ' } } });
  });
  const e = await contenido.leer();
  assert.deepEqual(e.reservas['2027-01'], { '2027-01-05': { c1: 'Ana Prueba' } });
});
