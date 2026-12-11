'use strict';
/* Fotos de los alojamientos y tarjetas de «Experiencias», editables desde el panel.
   - Todo vive en la carpeta de datos (en Docker es un volumen: sobrevive a un deploy): contenido.json y la carpeta fotos/.
   - Mientras nadie cambie nada, se devuelve lo de semilla.js (lo que la web tenía escrito a mano).
   - Una foto es una de estas dos cosas, y nada más:
       /img/...                una de las que ya están en el repositorio
       /api/fotos/<hash>.ext   una subida desde el panel (se mira el contenido real del archivo, no lo que diga el navegador)
   - Una tarjeta de «Experiencias» tiene de 1 a 10 fotos ("images"); la primera es la portada. "image" es siempre esa portada:
     así las tarjetas guardadas antes con una sola foto, y quien todavía lee "image", siguen andando.
   - Una edición por vez (cola) y escritura atómica (archivo temporal + rename). */
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const SEMILLA = require('./semilla');

const MAX_FOTOS = 12;
const MAX_EXPERIENCIAS = 12;
const MAX_FOTOS_EXPERIENCIA = 10;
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
const MES = /^\d{4}-(?:0[1-9]|1[0-2])$/;
const MAX_MESES = 36;
const MAX_NOMBRE = 60;
const ESTADOS_PAGO = ['senado', 'pagado'];                 // lo único que se anota de cada reserva además del nombre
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

/* Las fotos de una tarjeta, siempre como lista ("images") más su portada ("image"), venga como venga lo guardado. */
const conFotos = e => {
  const images = Array.isArray(e.images) && e.images.length ? [...e.images] : (e.image ? [e.image] : []);
  return { ...e, images, image: images[0] };
};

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
/* ---------- Reservas por cabaña (planilla) ---------- */
const sumarDias = (iso, n) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const ultimoDiaDelMes = mes => { const [a, m] = mes.split('-').map(Number); return sumarDias(`${m === 12 ? a + 1 : a}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`, -1); };
const diasDelMes = mes => { const lista = []; for (let d = `${mes}-01`, fin = ultimoDiaDelMes(mes); d <= fin; d = sumarDias(d, 1)) lista.push(d); return lista; };

/* Lo que ve la web: sin nombres. Para cada tipo con cabañas asignadas, una noche está libre si alguna de sus cabañas no tiene nombre.
   Solo cuentan los meses que se cargaron; el rango publicado va del primero al último. Sin meses cargados, queda lo de «Precios». */
function derivarPrecios(estado) {
  const p = JSON.parse(JSON.stringify(estado.precios));
  const meses = Object.keys(estado.reservas).sort();
  if (!meses.length) return p;
  const desde = `${meses[0]}-01`;
  const hasta = ultimoDiaDelMes(meses[meses.length - 1]);
  p.publicado = { desde, hasta };
  for (const id of Object.keys(p.alojamientos)) {
    const unidades = estado.unidades.filter(u => u.tipo === id);
    if (!unidades.length) continue;                                             // sin cabañas asignadas: se queda lo de siempre
    const tramos = [];
    let abierto = null;
    for (let dia = desde; dia <= hasta; dia = sumarDias(dia, 1)) {
      const mes = estado.reservas[dia.slice(0, 7)];
      const libre = !!mes && unidades.some(u => !(mes[dia] && mes[dia][u.id]));
      if (libre) { if (!abierto) abierto = dia; }
      else if (abierto) { tramos.push([abierto, dia]); abierto = null; }
    }
    if (abierto) tramos.push([abierto, '']);
    p.alojamientos[id].libres = tramos.slice(0, MAX_TRAMOS);
  }
  return p;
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
    const experiencias = (Array.isArray(g.experiencias) ? g.experiencias : SEMILLA.EXPERIENCIAS).map(conFotos);
    const alojamientos = {};
    for (const id of Object.keys(SEMILLA.ALOJAMIENTOS)) {
      const mias = g.alojamientos && g.alojamientos[id];
      alojamientos[id] = Array.isArray(mias) && mias.length ? [...mias] : [...SEMILLA.ALOJAMIENTOS[id]];
    }
    const precios = g.precios ? g.precios : JSON.parse(JSON.stringify(SEMILLA.PRECIOS));
    const unidades = Array.isArray(g.unidades) ? g.unidades : SEMILLA.UNIDADES.map(u => ({ ...u }));
    const reservas = g.reservas && typeof g.reservas === 'object' ? g.reservas : {};
    const pagos = g.pagos && typeof g.pagos === 'object' ? g.pagos : {};
    return { alojamientos, experiencias, precios, unidades, reservas, pagos };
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
    ...estado.experiencias.flatMap(e => e.images),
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
    // "images" es la lista de fotos (la primera es la portada). Un panel viejo, con la página sin recargar, manda una sola
    // "image": cuenta como portada y no pisa las otras fotos que la tarjeta ya tenga.
    let lista = cuerpo.images;
    if (lista === undefined) lista = cuerpo.image ? [cuerpo.image, ...(anterior ? anterior.images.slice(1).filter(u => u !== cuerpo.image) : [])] : [];
    if (!Array.isArray(lista)) throw invalido('Las fotos no son válidas.', 'images');
    if (!lista.length) throw invalido('Falta la foto: subí una imagen.', 'images');
    if (lista.length > MAX_FOTOS_EXPERIENCIA) throw invalido(`Cada tarjeta puede tener hasta ${MAX_FOTOS_EXPERIENCIA} fotos.`, 'images');
    if (new Set(lista).size !== lista.length) throw invalido('Hay una foto repetida.', 'images');
    const images = [];
    for (const f of lista) images.push(await validarFoto(f, 'images'));
    const e = { title, text, image: images[0], images };
    if (anterior && anterior.pos && anterior.image === e.image) e.pos = anterior.pos;       // el encuadre solo vale para la misma portada
    return e;
  }

  const noEncontrada = () => new ContenidoError(404, 'Esa tarjeta ya no existe. Actualizá la lista.');

  return {
    maximos: { fotos: MAX_FOTOS, fotosExperiencia: MAX_FOTOS_EXPERIENCIA, experiencias: MAX_EXPERIENCIAS, titulo: MAX_TITULO, texto: MAX_TEXTO, imagen: MAX_IMAGEN },
    leer: () => enCola(cargar),

    /* Lo mismo que leer(), pero para el público: sin nombres de huéspedes ni pagos y con la disponibilidad ya calculada */
    leerPublico: () => enCola(async () => {
      const { reservas, unidades, pagos, ...resto } = await cargar();
      return { ...resto, precios: derivarPrecios({ precios: resto.precios, unidades, reservas }) };
    }),

    ponerTipos: tipos => enCola(async () => {
      if (!tipos || typeof tipos !== 'object' || Array.isArray(tipos)) throw invalido('El cuerpo tiene que ser un objeto JSON.');
      const estado = await cargar();
      for (const id of Object.keys(tipos)) if (!estado.unidades.some(u => u.id === id)) throw invalido('Hay una cabaña que no existe.', 'tipos');
      for (const t of Object.values(tipos)) if (t !== null && !Object.hasOwn(SEMILLA.ALOJAMIENTOS, t)) throw invalido('Hay un tipo de alojamiento que no existe.', 'tipos');
      estado.unidades = estado.unidades.map(u => (Object.hasOwn(tipos, u.id) ? { ...u, tipo: tipos[u.id] } : u));
      await guardar(estado);
      return estado.unidades;
    }),

    /* Reemplaza un mes entero: celdas = { 'AAAA-MM-DD': { idCabaña: 'nombre y apellido' } }. Las vacías no se guardan.
       pagos = { 'AAAA-MM-DD': { idCabaña: 'senado' | 'pagado' } } solo se guarda para celdas con nombre. Si no se manda,
       se conservan los que ya había (menos los de nombres que se borraron). */
    ponerMes: (mes, celdas, pagos) => enCola(async () => {
      if (typeof mes !== 'string' || !MES.test(mes)) throw invalido('El mes no es válido.', 'mes');
      if (!celdas || typeof celdas !== 'object' || Array.isArray(celdas)) throw invalido('El cuerpo tiene que ser un objeto JSON.', 'celdas');
      if (pagos !== undefined && (!pagos || typeof pagos !== 'object' || Array.isArray(pagos))) throw invalido('Los pagos tienen que ser un objeto JSON.', 'pagos');
      const estado = await cargar();
      if (!estado.reservas[mes] && Object.keys(estado.reservas).length >= MAX_MESES) throw invalido(`Se pueden cargar hasta ${MAX_MESES} meses.`, 'mes');
      const validos = new Set(diasDelMes(mes));
      const ids = new Set(estado.unidades.map(u => u.id));
      const limpio = {};
      for (const [dia, fila] of Object.entries(celdas)) {
        if (!validos.has(dia)) throw invalido(`La fecha ${String(dia).slice(0, 12)} no es de ese mes.`, 'celdas');
        if (!fila || typeof fila !== 'object' || Array.isArray(fila)) throw invalido('Una fila no es válida.', 'celdas');
        const f = {};
        for (const [id, nombre] of Object.entries(fila)) {
          if (!ids.has(id)) throw invalido('Hay una cabaña que no existe.', 'celdas');
          const n = limpiarTexto(nombre, MAX_NOMBRE, 'celdas', 'Cada nombre');
          if (n) f[id] = n;
        }
        if (Object.keys(f).length) limpio[dia] = f;
      }
      const fuente = pagos === undefined ? (estado.pagos[mes] || {}) : pagos;
      const limpiosPagos = {};
      for (const [dia, fila] of Object.entries(fuente)) {
        if (pagos !== undefined) {
          if (!validos.has(dia)) throw invalido(`La fecha ${String(dia).slice(0, 12)} no es de ese mes.`, 'pagos');
          if (!fila || typeof fila !== 'object' || Array.isArray(fila)) throw invalido('Una fila de pagos no es válida.', 'pagos');
        }
        for (const [id, valor] of Object.entries(fila)) {
          if (pagos !== undefined) {
            if (!ids.has(id)) throw invalido('Hay una cabaña que no existe.', 'pagos');
            if (!ESTADOS_PAGO.includes(valor)) throw invalido('El estado de pago tiene que ser «senado» o «pagado».', 'pagos');
          }
          if (limpio[dia] && limpio[dia][id] && ESTADOS_PAGO.includes(valor)) (limpiosPagos[dia] ??= {})[id] = valor;   // sin nombre no hay pago
        }
      }
      estado.reservas[mes] = limpio;
      estado.pagos[mes] = limpiosPagos;
      if (!Object.keys(limpiosPagos).length) delete estado.pagos[mes];
      await guardar(estado);
      return { celdas: limpio, pagos: limpiosPagos };
    }),

    /* El mes deja de contar: la web ya no muestra disponibilidad de esos días */
    quitarMes: mes => enCola(async () => {
      if (typeof mes !== 'string' || !MES.test(mes)) throw invalido('El mes no es válido.', 'mes');
      const estado = await cargar();
      delete estado.reservas[mes];
      delete estado.pagos[mes];
      await guardar(estado);
    }),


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
      await barrer(estado, nombresSubidos(anterior.images));
      return { ...estado.experiencias[i] };
    }),

    eliminarExperiencia: id => enCola(async () => {
      const estado = await cargar();
      const i = estado.experiencias.findIndex(e => e.id === id);
      if (i < 0) throw noEncontrada();
      const [quitada] = estado.experiencias.splice(i, 1);
      await guardar(estado);
      await barrer(estado, nombresSubidos(quitada.images));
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
