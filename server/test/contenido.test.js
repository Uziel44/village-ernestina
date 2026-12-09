'use strict';
/* Pruebas de las fotos de alojamientos y de las tarjetas de experiencias que se editan desde el panel. Carpeta temporal: nada real. */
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
const SECRETO = 'k'.repeat(48);

// Imágenes mínimas pero con la firma real de cada formato
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 1)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 2)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(32, 3)]);
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

function nuevo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ernestina-contenido-'));
  const contenido = crearContenidoStore({ dir });
  const app = crearApp({ metricas: crearMetricasStore(path.join(dir, 'metricas.ndjson')), contenido, config: { admins: ADMINS, jwtSecret: SECRETO } });
  return { dir, contenido, app };
}

async function servir(app, fn) {
  const servidor = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${servidor.address().port}`;
  try { return await fn(base); } finally { servidor.close(); }
}

async function entrar(base) {
  const r = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'Agostina', password: CLAVE }) });
  return (await r.json()).token;
}
const api = (base, token) => (metodo, ruta, cuerpo, tipo = 'application/json') => fetch(`${base}/api${ruta}`, {
  method: metodo,
  headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(cuerpo !== undefined ? { 'Content-Type': tipo } : {}) },
  body: cuerpo === undefined ? undefined : (Buffer.isBuffer(cuerpo) ? cuerpo : JSON.stringify(cuerpo)),
});

/* ───────── Punto de partida ───────── */
test('sin cambios, la web recibe lo mismo que tenía escrito a mano', async () => {
  const { contenido } = nuevo();
  const c = await contenido.leer();
  assert.deepEqual(c.alojamientos, SEMILLA.ALOJAMIENTOS);
  assert.deepEqual(c.experiencias.map(e => e.title), SEMILLA.EXPERIENCIAS.map(e => e.title));
});

test('la semilla coincide con lo que dice main.js (fotos y experiencias)', () => {
  const web = fs.readFileSync(path.join(__dirname, '..', '..', 'main.js'), 'utf8');
  const bloque = web.slice(web.indexOf('const ALOJAMIENTOS = ['), web.indexOf('const EXPERIENCIAS = ['));
  const fotosWeb = [...bloque.matchAll(/fotos: \[([^\]]*)\]/g)].map(m => [...m[1].matchAll(/"([^"]+)"/g)].map(x => `/img/alojamientos/${x[1]}.jpg`));
  assert.deepEqual(Object.values(SEMILLA.ALOJAMIENTOS), fotosWeb);
  const exp = web.slice(web.indexOf('const EXPERIENCIAS = ['), web.indexOf('const REELS'));
  const titulos = [...exp.matchAll(/titulo: "([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(SEMILLA.EXPERIENCIAS.map(e => e.title), titulos);
  const fotosExp = [...exp.matchAll(/foto: "([^"]+)"/g)].map(m => `/img/${m[1]}`);
  assert.deepEqual(SEMILLA.EXPERIENCIAS.map(e => e.image), fotosExp);
});

/* ───────── Seguridad ───────── */
test('sin sesión no se puede cambiar nada (401), pero la web puede leer', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const sin = api(base, null);
    assert.equal((await sin('GET', '/contenido')).status, 200);
    for (const [m, r, c] of [
      ['POST', '/admin/foto', JPG], ['PUT', '/admin/alojamientos/suite/fotos', { fotos: ['/img/alojamientos/51-1.jpg'] }],
      ['POST', '/admin/experiencias', { title: 'x', image: '/img/21.jpeg' }], ['DELETE', '/admin/experiencias/tragos'], ['GET', '/admin/contenido'],
    ]) assert.equal((await sin(m, r, c, 'application/octet-stream')).status, 401, `${m} ${r}`);
  });
});

/* ───────── Subir fotos ───────── */
test('sube JPG, PNG y WebP; rechaza SVG, GIF y archivos que mienten', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    for (const img of [JPG, PNG, WEBP]) {
      const r = await a('POST', '/admin/foto', img, 'application/octet-stream');
      assert.equal(r.status, 201);
      const { url } = await r.json();
      assert.match(url, /^\/api\/fotos\/[a-f0-9]{32}\.(jpg|png|webp)$/);
      const vista = await fetch(base + url);
      assert.equal(vista.status, 200);
      assert.deepEqual(Buffer.from(await vista.arrayBuffer()), img);
      assert.match(vista.headers.get('cache-control'), /immutable/);
    }
    const mentira = await a('POST', '/admin/foto', SVG, 'image/jpeg');                  // dice ser JPG pero adentro es otra cosa
    assert.equal(mentira.status, 400);
    assert.equal((await a('POST', '/admin/foto', Buffer.from('GIF89a' + 'x'.repeat(40)), 'image/gif')).status, 400);
    assert.equal((await a('POST', '/admin/foto', Buffer.alloc(0), 'application/octet-stream')).status, 400);
    assert.equal(fs.readdirSync(path.join(dir, 'fotos')).length, 3);
  });
});

test('una foto demasiado grande se rechaza (413) y no se guarda', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const enorme = Buffer.concat([JPG, Buffer.alloc(9 * 1024 * 1024, 7)]);
    assert.equal((await a('POST', '/admin/foto', enorme, 'application/octet-stream')).status, 413);
    assert.ok(!fs.existsSync(path.join(dir, 'fotos')) || fs.readdirSync(path.join(dir, 'fotos')).length === 0);
  });
});

test('no se puede pedir un archivo fuera de la carpeta de fotos', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    for (const malo of ['..%2F..%2Fpackage.json', '%2e%2e%2fcontenido.json', 'abc.jpg', 'contenido.json']) {
      const r = await fetch(`${base}/api/fotos/${malo}`);
      assert.equal(r.status, 404, malo);
    }
  });
});

/* ───────── Fotos de un alojamiento ───────── */
test('elegir la foto de perfil la pasa al primer lugar y la web la recibe primera', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const original = SEMILLA.ALOJAMIENTOS.suite;
    const nueva = [original[3], ...original.filter((_, i) => i !== 3)];
    const r = await a('PUT', '/admin/alojamientos/suite/fotos', { fotos: nueva });
    assert.equal(r.status, 200);
    const publico = await (await api(base, null)('GET', '/contenido')).json();
    assert.equal(publico.alojamientos.suite[0], original[3]);
    assert.equal(publico.alojamientos.suite.length, original.length);
    assert.deepEqual(publico.alojamientos['villa-privada'], SEMILLA.ALOJAMIENTOS['villa-privada']);   // los demás no se tocan
  });
});

test('agregar una foto subida y quitar otra', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const { url } = await (await a('POST', '/admin/foto', JPG, 'application/octet-stream')).json();
    const original = SEMILLA.ALOJAMIENTOS.suite;
    const r = await a('PUT', '/admin/alojamientos/suite/fotos', { fotos: [url, ...original.slice(1)] });     // sube una y quita la primera
    assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).fotos, [url, ...original.slice(1)]);
    assert.ok(fs.existsSync(path.join(dir, 'fotos', path.basename(url))));
  });
});

test('rechaza listas inválidas: vacía, repetidas, de más, links ajenos o fotos que no existen', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const ok = SEMILLA.ALOJAMIENTOS.suite[0];
    const casos = [
      [[], 'vacía'], [[ok, ok], 'repetida'], [Array.from({ length: 13 }, (_, i) => `/img/alojamientos/x${i}.jpg`), 'de más'],
      [['https://sitio-ajeno.com/foto.jpg'], 'link ajeno'], [['//sitio-ajeno.com/foto.jpg'], 'link sin protocolo'],
      [['/img/../server/src/app.js'], 'camino hacia arriba'], [['/img/alojamientos/a.svg'], 'svg'],
      [['/api/fotos/' + 'a'.repeat(32) + '.jpg'], 'subida que no existe'], ['no-es-lista', 'texto'], [[7], 'número'],
    ];
    for (const [fotos, queEs] of casos) assert.equal((await a('PUT', '/admin/alojamientos/suite/fotos', { fotos })).status, 400, queEs);
    assert.equal((await a('PUT', '/admin/alojamientos/castillo/fotos', { fotos: [ok] })).status, 404);
  });
});

test('una foto subida que ya no se usa se borra del disco al sacarla', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const { url } = await (await a('POST', '/admin/foto', PNG, 'application/octet-stream')).json();
    const original = SEMILLA.ALOJAMIENTOS.suite;
    await a('PUT', '/admin/alojamientos/suite/fotos', { fotos: [url, ...original] });
    assert.ok(fs.existsSync(path.join(dir, 'fotos', path.basename(url))));
    await a('PUT', '/admin/alojamientos/suite/fotos', { fotos: original });
    assert.ok(!fs.existsSync(path.join(dir, 'fotos', path.basename(url))));
  });
});

test('los cambios sobreviven a un reinicio del servidor', async () => {
  const { dir, contenido } = nuevo();
  const original = SEMILLA.ALOJAMIENTOS.suite;
  await contenido.ponerFotos('suite', [original[2], original[0]]);
  const otro = crearContenidoStore({ dir });
  assert.deepEqual((await otro.leer()).alojamientos.suite, [original[2], original[0]]);
});

/* ───────── Experiencias ───────── */
test('crear, editar, mover y eliminar una experiencia', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const r = await a('POST', '/admin/experiencias', { title: '  Quincho  ', text: 'Asadores para 40 personas.', image: '/img/28.jpeg' });
    assert.equal(r.status, 201);
    const nueva = await r.json();
    assert.equal(nueva.title, 'Quincho');
    let lista = (await (await a('GET', '/admin/contenido')).json()).experiencias;
    assert.equal(lista.length, SEMILLA.EXPERIENCIAS.length + 1);
    assert.equal(lista.at(-1).id, nueva.id);                                         // la nueva va al final

    const edit = await a('PUT', `/admin/experiencias/${nueva.id}`, { title: 'Quincho con asadores', text: '', image: '/img/28.jpeg' });
    assert.equal(edit.status, 200);
    assert.equal((await edit.json()).title, 'Quincho con asadores');

    const sube = await a('POST', `/admin/experiencias/${nueva.id}/mover`, { direccion: 'arriba' });
    assert.equal(sube.status, 200);
    lista = (await sube.json()).experiencias;
    assert.equal(lista.at(-2).id, nueva.id);

    assert.equal((await a('DELETE', `/admin/experiencias/${nueva.id}`)).status, 204);
    assert.equal((await a('DELETE', `/admin/experiencias/${nueva.id}`)).status, 404);
    lista = (await (await a('GET', '/admin/contenido')).json()).experiencias;
    assert.equal(lista.length, SEMILLA.EXPERIENCIAS.length);
  });
});

test('se pueden quitar todas las de partida; la lista vacía se respeta', async () => {
  const { contenido } = nuevo();
  for (const e of SEMILLA.EXPERIENCIAS) await contenido.eliminarExperiencia(e.id);
  assert.deepEqual((await contenido.leer()).experiencias, []);
});

test('una experiencia necesita título y foto, y respeta los largos', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const ok = { title: 'Algo', text: 'Algo corto.', image: '/img/21.jpeg' };
    for (const malo of [
      { ...ok, title: '' }, { ...ok, title: '   ' }, { ...ok, image: '' }, { ...ok, title: 'x'.repeat(61) }, { ...ok, text: 'x'.repeat(161) },
      { ...ok, title: 5 }, { ...ok, image: 'https://sitio-ajeno.com/a.jpg' }, { ...ok, image: '/img/a.svg' }, null, [],
    ]) assert.equal((await a('POST', '/admin/experiencias', malo)).status, 400, JSON.stringify(malo));
  });
});

test('hay un máximo de 12 experiencias', async () => {
  const { contenido } = nuevo();
  for (let i = SEMILLA.EXPERIENCIAS.length; i < 12; i++) await contenido.crearExperiencia({ title: `Nueva ${i}`, image: '/img/21.jpeg' });
  await assert.rejects(contenido.crearExperiencia({ title: 'De más', image: '/img/21.jpeg' }), /máximo/);
});

test('el encuadre de una experiencia de partida se conserva solo mientras la foto sea la misma', async () => {
  const { contenido } = nuevo();
  const tragos = SEMILLA.EXPERIENCIAS.find(e => e.id === 'tragos');
  let e = await contenido.actualizarExperiencia('tragos', { title: 'Tragos y licuados', text: tragos.text, image: tragos.image });
  assert.equal(e.pos, tragos.pos);
  e = await contenido.actualizarExperiencia('tragos', { title: 'Tragos', text: tragos.text, image: '/img/21.jpeg' });
  assert.equal(e.pos, undefined);
});

test('una experiencia que se borra suelta su foto subida', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const { url } = await (await a('POST', '/admin/foto', WEBP, 'application/octet-stream')).json();
    const { id } = await (await a('POST', '/admin/experiencias', { title: 'Con foto propia', image: url })).json();
    assert.ok(fs.existsSync(path.join(dir, 'fotos', path.basename(url))));
    await a('DELETE', `/admin/experiencias/${id}`);
    assert.ok(!fs.existsSync(path.join(dir, 'fotos', path.basename(url))));
  });
});
