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

/* ───────── Varias fotos por experiencia (hasta 10; la primera es la portada) ───────── */
const subir = async (a, buffer) => (await (await a('POST', '/admin/foto', buffer, 'application/octet-stream')).json()).url;
const estaticas = n => Array.from({ length: n }, (_, i) => `/img/${20 + i}.jpeg`);

test('una experiencia puede tener varias fotos: la primera es la portada y la web las recibe todas', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const [u1, u2, u3] = [await subir(a, JPG), await subir(a, PNG), await subir(a, WEBP)];
    const r = await a('POST', '/admin/experiencias', { title: 'Pileta', text: 'De dos niveles.', images: [u2, u1, u3] });
    assert.equal(r.status, 201);
    const nueva = await r.json();
    assert.deepEqual(nueva.images, [u2, u1, u3]);
    assert.equal(nueva.image, u2);                                                      // "image" sigue siendo la portada
    const publica = (await (await api(base, null)('GET', '/contenido')).json()).experiencias.find(e => e.id === nueva.id);
    assert.deepEqual(publica.images, [u2, u1, u3]);
    assert.equal(publica.image, u2);
    for (const u of [u1, u2, u3]) assert.ok(fs.existsSync(path.join(dir, 'fotos', path.basename(u))));
    const otro = crearContenidoStore({ dir });                                           // y sobreviven a un reinicio
    assert.deepEqual((await otro.leer()).experiencias.find(e => e.id === nueva.id).images, [u2, u1, u3]);
  });
});

test('una experiencia admite hasta 10 fotos; vacía, repetidas, de más o ajenas se rechazan', async () => {
  const { app } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const ok = { title: 'Algo', text: '' };
    const diez = await a('POST', '/admin/experiencias', { ...ok, images: estaticas(10) });
    assert.equal(diez.status, 201);
    assert.equal((await diez.json()).images.length, 10);
    const demas = await a('POST', '/admin/experiencias', { ...ok, images: estaticas(11) });
    assert.equal(demas.status, 400);
    assert.match((await demas.json()).error, /10/);
    for (const [images, queEs] of [
      [[], 'vacía'], [['/img/21.jpeg', '/img/21.jpeg'], 'repetida'], ['/img/21.jpeg', 'texto en vez de lista'], [[7], 'número'],
      [['https://sitio-ajeno.com/a.jpg'], 'link ajeno'], [['/img/a.svg'], 'svg'], [['/api/fotos/' + 'a'.repeat(32) + '.jpg'], 'subida que no existe'],
    ]) assert.equal((await a('POST', '/admin/experiencias', { ...ok, images })).status, 400, queEs);
  });
});

test('una tarjeta guardada con una sola "image" (de antes) se lee como una lista de una foto', async () => {
  const { dir } = nuevo();
  fs.writeFileSync(path.join(dir, 'contenido.json'), JSON.stringify({ experiencias: [{ id: 'vieja', title: 'Vieja', text: 'Antes tenía una foto.', image: '/img/21.jpeg' }] }));
  const [e] = (await crearContenidoStore({ dir }).leer()).experiencias;
  assert.deepEqual(e.images, ['/img/21.jpeg']);
  assert.equal(e.image, '/img/21.jpeg');
  for (const s of (await nuevo().contenido.leer()).experiencias) assert.deepEqual(s.images, [s.image]);            // las de partida también
});

test('un panel que todavía manda una sola "image" no pisa las otras fotos de la tarjeta', async () => {
  const { contenido } = nuevo();
  const [f1, f2, f3, f4] = estaticas(4);
  const { id } = await contenido.crearExperiencia({ title: 'Con varias', images: [f1, f2, f3] });
  let e = await contenido.actualizarExperiencia(id, { title: 'Con varias (editada)', text: '', image: f1 });       // misma portada: no cambia nada más
  assert.deepEqual(e.images, [f1, f2, f3]);
  e = await contenido.actualizarExperiencia(id, { title: 'Con varias (editada)', text: '', image: f4 });           // otra portada: reemplaza solo la portada
  assert.deepEqual(e.images, [f4, f2, f3]);
  e = await contenido.actualizarExperiencia(id, { title: 'Con varias (editada)', text: '', image: f3 });           // una que ya estaba: pasa a portada sin repetirse
  assert.deepEqual(e.images, [f3, f2]);
  e = await contenido.actualizarExperiencia(id, { title: 'Con varias (editada)', text: '', image: f4, images: [f1, f2] });   // con "images", "image" se ignora
  assert.deepEqual(e.images, [f1, f2]);
});

test('al sacar fotos de una tarjeta se borran del disco las subidas que ya nadie usa', async () => {
  const { app, dir } = nuevo();
  await servir(app, async base => {
    const a = api(base, await entrar(base));
    const [u1, u2, u3] = [await subir(a, JPG), await subir(a, PNG), await subir(a, WEBP)];
    const { id } = await (await a('POST', '/admin/experiencias', { title: 'Varias', images: [u1, u2, u3] })).json();
    const hay = u => fs.existsSync(path.join(dir, 'fotos', path.basename(u)));
    assert.equal((await a('PUT', `/admin/experiencias/${id}`, { title: 'Varias', text: '', images: [u3, u1] })).status, 200);
    assert.deepEqual([hay(u1), hay(u2), hay(u3)], [true, false, true]);                  // la del medio ya no está en la tarjeta
    await a('DELETE', `/admin/experiencias/${id}`);
    assert.deepEqual([hay(u1), hay(u2), hay(u3)], [false, false, false]);                // y al borrar la tarjeta se van todas
  });
});

test('el encuadre depende de la portada: se conserva si sigue siendo la misma y se pierde si cambia', async () => {
  const { contenido } = nuevo();
  const tragos = SEMILLA.EXPERIENCIAS.find(e => e.id === 'tragos');
  let e = await contenido.actualizarExperiencia('tragos', { title: 'Tragos', text: tragos.text, images: [tragos.image, '/img/21.jpeg'] });   // suma una foto detrás
  assert.equal(e.pos, tragos.pos);
  e = await contenido.actualizarExperiencia('tragos', { title: 'Tragos', text: tragos.text, images: ['/img/21.jpeg', tragos.image] });          // otra portada
  assert.equal(e.pos, undefined);
});

test('cada foto fija de la web tiene su copia .webp (main.js pide esa)', () => {
  const img = path.join(__dirname, '..', '..', 'img');
  for (const carpeta of ['', 'alojamientos', 'video']) {
    for (const f of fs.readdirSync(path.join(img, carpeta)).filter(f => /\.jpe?g$/.test(f))) {
      assert.ok(fs.existsSync(path.join(img, carpeta, f.replace(/\.jpe?g$/, '.webp'))), `falta el .webp de ${carpeta}/${f}`);
    }
  }
});
