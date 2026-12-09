'use strict';
/* Fotos de los alojamientos y tarjetas de «Experiencias», editables desde el panel.
   - Todo vive en la carpeta de datos (en Docker es un volumen: sobrevive a un deploy): contenido.json y la carpeta fotos/.
   - Mientras nadie cambie nada, se devuelve lo de semilla.js (lo que la web tenía escrito a mano).
   - Una foto es una de estas dos cosas, y nada más:
       /img/...                una de las que ya están en el repositorio
       /api/fotos/<hash>.ext   una subida desde el panel (se mira el contenido real del archivo, no lo que diga el navegador)
   - Una edición por vez (cola) y escritura atómica (archivo temporal + rename). */
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const SEMILLA = require('./semilla');

const MAX_FOTOS = 12;
const MAX_EXPERIENCIAS = 12;
const MAX_TITULO = 60;
const MAX_TEXTO = 160;
const MAX_IMAGEN = 8 * 1024 * 1024;
const SUELTA_MS = 3600 * 1000;                       // una foto subida que nadie usa se borra pasada 1 hora
const ESTATICA = /^\/img\/(?:alojamientos\/)?[\w.-]{1,120}\.(?:jpe?g|png|webp)$/i;
const SUBIDA = /^\/api\/fotos\/([a-f0-9]{32}\.(?:jpg|png|webp))$/;
const ARCHIVO = /^[a-f0-9]{32}\.(?:jpg|png|webp)$/;
const MAX_TEMPORADAS = 12;
const MAX_TRAMOS = 40;
const MAX_PRECIO = 100000000;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const CLAVE_TEMPORADA = /^[a-z0-9-]{1,30}$/;
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

class ContenidoError extends Error {
  constructor(estado, mensaje, campo) { super(mensaje); this.name = 'ContenidoError'; this.estado = estado; this.campo = campo; }
}
const invalido = (mensaje, campo) => new ContenidoError(400, mensaje, campo);

/* Tipo REAL del archivo según sus primeros bytes. */
function tipoDeImagen(b) {
  if (!Buffer.isBuffer(b) || b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function limpiarTexto(valor, max, campo, queEs) {
  if (valor === undefined || valor === null) return '';
  if (typeof valor !== 'string') throw invalido(`${queEs} tiene que ser texto.`, campo);
  const t = valor.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  if (t.length > max) throw invalido(`${queEs} puede tener hasta ${max} letras.`, campo);
  return t;
}

/* ---------- Precios, temporadas y días libres ---------- */
const fechaValida = f => {
  if (typeof f !== 'string' || !FECHA.test(f)) return false;
  const d = new Date(`${f}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f;
};

function validarPrecios(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw invalido('El cuerpo tiene que ser un objeto JSON.');
  const pub = c.publicado;
  if (!pub || !fechaValida(pub.desde) || !fechaValida(pub.hasta) || pub.desde > pub.hasta) throw invalido('El rango de fechas publicado no es válido: «hasta» no puede ser antes que «desde».', 'publicado');
  if (!Array.isArray(c.temporadas) || !c.temporadas.length) throw invalido('Tiene que haber al menos una temporada.', 'temporadas');
  if (c.temporadas.length > MAX_TEMPORADAS) throw invalido(`Puede haber hasta ${MAX_TEMPORADAS} temporadas.`, 'temporadas');
  const claves = new Set();
  const temporadas = c.temporadas.map((t, i) => {
    if (!t || typeof t !== 'object') throw invalido('Una temporada no es válida.', 'temporadas');
    if (typeof t.clave !== 'string' || !CLAVE_TEMPORADA.test(t.clave) || claves.has(t.clave)) throw invalido('Una temporada tiene un identificador repetido o inválido.', 'temporadas');
    claves.add(t.clave);
    const nombre = limpiarTexto(t.nombre, 40, 'temporadas', 'El nombre de la temporada');
    if (!nombre) throw invalido(`Escribí el nombre de la temporada ${i + 1}.`, 'temporadas');
    if (!fechaValida(t.desde) || !fechaValida(t.hasta)) throw invalido(`Las fechas de «${nombre}» no son válidas.`, 'temporadas');
    if (t.desde > t.hasta) throw invalido(`En «${nombre}», «hasta» no puede ser antes que «desde».`, 'temporadas');
    if (!Number.isInteger(t.minimo) || t.minimo < 1 || t.minimo > 60) throw invalido(`El mínimo de noches de «${nombre}» tiene que ser un número entero entre 1 y 60.`, 'temporadas');
    return { clave: t.clave, nombre, desde: t.desde, hasta: t.hasta, minimo: t.minimo };
  });
  const ids = Object.keys(SEMILLA.ALOJAMIENTOS);
  const recibidos = c.alojamientos && typeof c.alojamientos === 'object' ? Object.keys(c.alojamientos) : [];
  if (recibidos.length !== ids.length || !ids.every(id => Object.hasOwn(c.alojamientos, id))) throw invalido('Faltan alojamientos, o hay alguno que no existe.', 'alojamientos');
  const alojamientos = {};
  for (const id of ids) {
    const a = c.alojamientos[id];
    const tarifas = {};
    for (const { clave, nombre } of temporadas) {
      const v = a && a.tarifas && a.tarifas[clave];
      if (!Number.isInteger(v) || v < 1 || v > MAX_PRECIO) throw invalido(`El precio de «${nombre}» tiene que ser un número entero mayor que 0.`, 'tarifas');
      tarifas[clave] = v;
    }
    const libres = a && a.libres;
    if (!Array.isArray(libres) || libres.length > MAX_TRAMOS) throw invalido(`Cada alojamiento puede tener hasta ${MAX_TRAMOS} tramos libres.`, 'libres');
    let anterior = '';
    const limpias = libres.map((tramo, i) => {
      if (!Array.isArray(tramo) || tramo.length !== 2 || !fechaValida(tramo[0]) || !(tramo[1] === '' || fechaValida(tramo[1]))) throw invalido('Un tramo libre tiene fechas inválidas.', 'libres');
      const [desde, hasta] = tramo;
      if (hasta === '' && i !== libres.length - 1) throw invalido('Solo el último tramo puede quedar abierto («desde el…»).', 'libres');
      if (hasta !== '' && hasta <= desde) throw invalido('En un tramo libre, «hasta» tiene que ser después de «desde».', 'libres');
      if (anterior && desde < anterior) throw invalido('Los tramos libres no pueden pisarse y tienen que ir en orden.', 'libres');
      anterior = hasta;
      return [desde, hasta];
    });
    alojamientos[id] = { tarifas, libres: limpias };
  }
  return { publicado: { desde: pub.desde, hasta: pub.hasta }, temporadas, alojamientos };
}

function crearContenidoStore({ dir }) {
  const archivoJson = path.join(dir, 'contenido.json');
  const carpetaFotos = path.join(dir, 'fotos');
  let cola = Promise.resolve();
  const enCola = fn => { const p = cola.then(fn, fn); cola = p.catch(() => {}); return p; };

  const guardar = async estado => {
    await fs.mkdir(dir, { recursive: true });
    const tmp = `${archivoJson}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(estado, null, 2), 'utf8');
    await fs.rename(tmp, archivoJson);
  };

  // alojamientos: solo los que se cambiaron; experiencias: null mientras no se toquen (se usa la semilla)
  const cargar = async () => {
    let g = {};
    try { g = JSON.parse(await fs.readFile(archivoJson, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const experiencias = Array.isArray(g.experiencias) ? g.experiencias : SEMILLA.EXPERIENCIAS.map(e => ({ ...e }));
    const alojamientos = {};
    for (const id of Object.keys(SEMILLA.ALOJAMIENTOS)) {
      const mias = g.alojamientos && g.alojamientos[id];
      alojamientos[id] = Array.isArray(mias) && mias.length ? [...mias] : [...SEMILLA.ALOJAMIENTOS[id]];
    }
    const precios = g.precios ? g.precios : JSON.parse(JSON.stringify(SEMILLA.PRECIOS));
    return { alojamientos, experiencias, precios };
  };

  const existe = async nombre => { try { await fs.access(path.join(carpetaFotos, nombre)); return true; } catch (_) { return false; } };

  async function validarFoto(url, campo) {
    if (typeof url !== 'string') throw invalido('La foto no es válida.', campo);
    if (ESTATICA.test(url)) return url;
    const m = SUBIDA.exec(url);
    if (m) {
      if (!(await existe(m[1]))) throw invalido('Esa foto ya no está en el servidor. Subila de nuevo.', campo);
      return url;
    }
    throw invalido('La foto no es válida.', campo);
  }

  const usadas = estado => new Set([
    ...Object.values(estado.alojamientos).flat(),
    ...estado.experiencias.map(e => e.image),
  ].map(u => (SUBIDA.exec(u || '') || [])[1]).filter(Boolean));

  /* Borra del disco las fotos subidas que ya nadie usa y tienen más de 1 hora (da tiempo a terminar de armar una lista) */
  async function barrer(estado, enseguida = []) {
    let nombres;
    try { nombres = await fs.readdir(carpetaFotos); } catch (_) { return; }
    const en = usadas(estado);
    for (const n of nombres) {
      if (!ARCHIVO.test(n) || en.has(n)) continue;
      try {
        const { mtimeMs } = await fs.stat(path.join(carpetaFotos, n));
        if (enseguida.includes(n) || Date.now() - mtimeMs > SUELTA_MS) await fs.rm(path.join(carpetaFotos, n), { force: true });
      } catch (_) { /* ya no está */ }
    }
  }
  const nombresSubidos = lista => lista.map(u => (SUBIDA.exec(u || '') || [])[1]).filter(Boolean);

  async function validarExperiencia(cuerpo, anterior) {
    if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) throw invalido('El cuerpo tiene que ser un objeto JSON.');
    const title = limpiarTexto(cuerpo.title, MAX_TITULO, 'title', 'El título');
    if (!title) throw invalido('Escribí el título de la tarjeta.', 'title');
    const text = limpiarTexto(cuerpo.text, MAX_TEXTO, 'text', 'El texto');
    if (!cuerpo.image) throw invalido('Falta la foto: subí una imagen.', 'image');
    const image = await validarFoto(cuerpo.image, 'image');
    const e = { title, text, image };
    if (anterior && anterior.pos && anterior.image === image) e.pos = anterior.pos;         // el encuadre solo vale para la misma foto
    return e;
  }

  const noEncontrada = () => new ContenidoError(404, 'Esa tarjeta ya no existe. Actualizá la lista.');

  return {
    maximos: { fotos: MAX_FOTOS, experiencias: MAX_EXPERIENCIAS, titulo: MAX_TITULO, texto: MAX_TEXTO, imagen: MAX_IMAGEN },
    leer: () => enCola(cargar),

    ponerFotos: (id, fotos) => enCola(async () => {
      if (!Object.hasOwn(SEMILLA.ALOJAMIENTOS, id)) throw new ContenidoError(404, 'Ese alojamiento no existe.');
      if (!Array.isArray(fotos) || !fotos.length) throw invalido('Tiene que quedar al menos una foto.', 'fotos');
      if (fotos.length > MAX_FOTOS) throw invalido(`Cada alojamiento puede tener hasta ${MAX_FOTOS} fotos.`, 'fotos');
      if (new Set(fotos).size !== fotos.length) throw invalido('Hay una foto repetida.', 'fotos');
      const limpias = [];
      for (const f of fotos) limpias.push(await validarFoto(f, 'fotos'));
      const estado = await cargar();
      const antes = estado.alojamientos[id];
      estado.alojamientos[id] = limpias;
      await guardar(estado);
      await barrer(estado, nombresSubidos(antes));
      return [...limpias];
    }),

    crearExperiencia: cuerpo => enCola(async () => {
      const estado = await cargar();
      if (estado.experiencias.length >= MAX_EXPERIENCIAS) throw invalido(`Ya hay ${MAX_EXPERIENCIAS} tarjetas, que es el máximo. Quitá alguna para agregar otra.`);
      const e = { id: crypto.randomBytes(8).toString('hex'), ...(await validarExperiencia(cuerpo, null)) };
      estado.experiencias.push(e);                                                       // la nueva va al final
      await guardar(estado);
      await barrer(estado);
      return { ...e };
    }),

    actualizarExperiencia: (id, cuerpo) => enCola(async () => {
      const estado = await cargar();
      const i = estado.experiencias.findIndex(e => e.id === id);
      if (i < 0) throw noEncontrada();
      const anterior = estado.experiencias[i];
      estado.experiencias[i] = { id, ...(await validarExperiencia(cuerpo, anterior)) };
      await guardar(estado);
      await barrer(estado, nombresSubidos([anterior.image]));
      return { ...estado.experiencias[i] };
    }),

    eliminarExperiencia: id => enCola(async () => {
      const estado = await cargar();
      const i = estado.experiencias.findIndex(e => e.id === id);
      if (i < 0) throw noEncontrada();
      const [quitada] = estado.experiencias.splice(i, 1);
      await guardar(estado);
      await barrer(estado, nombresSubidos([quitada.image]));
    }),

    moverExperiencia: (id, direccion) => enCola(async () => {
      if (!['arriba', 'abajo'].includes(direccion)) throw invalido('La dirección tiene que ser «arriba» o «abajo».', 'direccion');
      const estado = await cargar();
      const i = estado.experiencias.findIndex(e => e.id === id);
      if (i < 0) throw noEncontrada();
      const j = direccion === 'arriba' ? i - 1 : i + 1;
      if (j >= 0 && j < estado.experiencias.length) {
        [estado.experiencias[i], estado.experiencias[j]] = [estado.experiencias[j], estado.experiencias[i]];
        await guardar(estado);
      }
      return estado;
    }),

    ponerPrecios: cuerpo => enCola(async () => {
      const precios = validarPrecios(cuerpo);
      const estado = await cargar();
      estado.precios = precios;
      await guardar(estado);
      return precios;
    }),

    /* Guarda una foto (el panel ya la achicó). Solo JPG, PNG o WebP según su contenido real. Devuelve la URL pública. */
    guardarImagen: buffer => enCola(async () => {
      const tipo = tipoDeImagen(buffer);
      if (!tipo) throw invalido('El archivo no es una imagen JPG, PNG o WebP válida.');
      if (buffer.length > MAX_IMAGEN) throw new ContenidoError(413, 'La imagen es demasiado grande. Probá con otra.');
      await fs.mkdir(carpetaFotos, { recursive: true });
      const nombre = `${crypto.randomBytes(16).toString('hex')}.${tipo}`;
      await fs.writeFile(path.join(carpetaFotos, nombre), buffer, { flag: 'wx' });
      return `/api/fotos/${nombre}`;
    }),

    /* Ruta en disco de una foto subida, o null si el nombre no es de las que guardamos (nunca una ruta armada por el visitante) */
    rutaImagen: nombre => (ARCHIVO.test(String(nombre)) ? path.join(carpetaFotos, nombre) : null),
    tipoMime: nombre => MIME[String(nombre).split('.').pop()],
  };
}

module.exports = { crearContenidoStore, ContenidoError, tipoDeImagen };
