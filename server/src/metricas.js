'use strict';
/* Métricas de la web de Ernestina Village. La web manda eventos anónimos (sin login) y el panel los resume.
   No se guarda la IP ni ningún dato personal: solo un id al azar por navegador, para contar personas distintas.
   Un evento por línea (NDJSON), historial completo, con tope de tamaño.
   Todo lo que llega del navegador no es confiable: lista blanca de tipos e ids; cualquier otra cosa se descarta. */
const fs = require('fs/promises');
const path = require('path');

const MAX_BYTES = 50 * 1024 * 1024;
const MAX_MS = 30 * 60000;                                   // una pestaña olvidada no puede inflar el tiempo en la página
const ZONA = 'America/Argentina/Cordoba';                    // los días y las horas se cuentan en hora de Córdoba
const HORA_MS = 60 * 60 * 1000;
const DIA_MS = 24 * HORA_MS;

// Tienen que ser los mismos nombres que ALOJAMIENTOS en main.js (hay una prueba que lo controla).
const ALOJAMIENTOS = {
  'departamento-de-2-dormitorios': 'Departamento de 2 dormitorios',
  'duplex-para-4': 'Dúplex para 4',
  'duplex-con-parrilla': 'Dúplex con parrilla',
  'duplex-para-7': 'Dúplex para 7',
  'departamento-de-1-dormitorio': 'Departamento de 1 dormitorio',
  suite: 'Suite',
  'villa-privada': 'Villa privada',
};
// Desde qué botón se abrió WhatsApp
const BOTONES = {
  disponibilidad: 'Calendario de un alojamiento', guia: 'Búsqueda por fechas', consulta: 'Formulario de consulta',
  portada: 'Portada (debajo del título)', daypass: 'Day Pass', pedidos: 'Villa, masajes y grupos', servicios: 'Servicios (quincho, masajes, grupos)', pie: 'Pie de página', chat: 'Chat de ayuda (botón flotante)', otro: 'Otras zonas',
};
const CLICS = { buscar: 'Abrieron la búsqueda por fechas', reservar: 'Botón «Reservar» del menú', instagram: 'Ver en Instagram', mapa: 'Cómo llegar (mapa)', chat: 'Abrieron el chat de ayuda' };
const TIPOS = {
  visita: 'Visita', tiempo: 'Tiempo en la página', vio_alojamientos: 'Vio los alojamientos', alojamiento: 'Abrió un alojamiento',
  disponibilidad: 'Abrió el calendario', whatsapp: 'WhatsApp', clic: 'Clic',
};

const ID = /^[\w.\-]{1,64}$/;
const HOST = /^[a-z0-9][a-z0-9.\-]{0,119}$/i;
const es = (tabla, id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(tabla, id);

/* Devuelve el evento listo para guardar o null si no es válido */
function normalizarEvento(b, ahora = Date.now()) {
  if (!b || typeof b !== 'object' || Array.isArray(b) || !es(TIPOS, b.tipo)) return null;
  const e = { t: ahora, tipo: b.tipo };
  if (typeof b.visitanteId === 'string' && ID.test(b.visitanteId)) e.v = b.visitanteId;
  if (typeof b.sesionId === 'string' && ID.test(b.sesionId)) e.s = b.sesionId;

  if (b.tipo === 'visita') {
    if (typeof b.origen === 'string' && HOST.test(b.origen)) e.o = b.origen.toLowerCase();
    if (b.dispositivo === 'm' || b.dispositivo === 'd') e.d = b.dispositivo;
  } else if (b.tipo === 'tiempo') {
    if (!e.s || !Number.isFinite(b.ms) || b.ms <= 0) return null;
    e.ms = Math.min(Math.round(b.ms), MAX_MS);
  } else if (b.tipo === 'alojamiento' || b.tipo === 'disponibilidad') {
    if (!es(ALOJAMIENTOS, b.id)) return null;
    e.id = b.id;
  } else if (b.tipo === 'whatsapp') {
    e.id = es(BOTONES, b.id) ? b.id : 'otro';
    if (es(ALOJAMIENTOS, b.alojamiento)) e.a = b.alojamiento;
  } else if (b.tipo === 'clic') {
    if (!es(CLICS, b.id)) return null;
    e.id = b.id;
  }
  return e;
}

/* Almacenamiento en archivo: se guarda todo desde el primer día (el panel exporta el historial completo).
   Si llega al tope de tamaño deja de anotar eventos nuevos, pero no borra los anteriores. Todo va por una cola. */
function crearMetricasStore(archivo, { maxBytes = MAX_BYTES } = {}) {
  let cola = Promise.resolve();
  const enCola = fn => { const p = cola.then(fn, fn); cola = p.catch(() => {}); return p; };

  return {
    registrar: e => enCola(async () => {
      await fs.mkdir(path.dirname(archivo), { recursive: true });
      try { if ((await fs.stat(archivo)).size > maxBytes) return false; } catch (_) { /* todavía no existe */ }
      await fs.appendFile(archivo, JSON.stringify(e) + '\n');
      return true;
    }),
    leer: () => enCola(async () => {
      let texto = '';
      try { texto = await fs.readFile(archivo, 'utf8'); } catch (_) { return []; }
      const out = [];
      for (const linea of texto.split('\n')) {
        if (!linea) continue;
        try { const e = JSON.parse(linea); if (e && Number.isFinite(e.t)) out.push(e); } catch (_) { /* línea cortada: se ignora */ }
      }
      return out;
    }),
  };
}

const FECHA = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA });
const diaDe = ms => FECHA.format(ms);
const personasDe = lista => new Set(lista.map(e => e.v).filter(Boolean));

// Día en que cada navegador entró por primera vez, mirando todo el historial
const primeraVisita = eventos => {
  const primera = new Map();
  for (const e of eventos) if (e.tipo === 'visita' && e.v && (!primera.has(e.v) || e.t < primera.get(e.v))) primera.set(e.v, e.t);
  return primera;
};

const contar = (lista, clave) => {
  const m = new Map();
  for (const e of lista) { const k = clave(e); if (k) m.set(k, (m.get(k) || 0) + 1); }
  return m;
};
const ordenar = (m, campo) => [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).map(([id, n]) => ({ id, [campo]: n }));

// Cuánto duró cada visita: la web manda el acumulado varias veces, vale el mayor
const duraciones = lista => {
  const porSesion = new Map();
  for (const e of lista) if (e.tipo === 'tiempo') porSesion.set(e.s, Math.max(e.ms, porSesion.get(e.s) || 0));
  return [...porSesion.values()].sort((a, b) => a - b);
};
const tiempoDe = lista => {
  const d = duraciones(lista);
  if (!d.length) return null;
  const mitad = Math.floor(d.length / 2);
  const mediana = d.length % 2 ? d[mitad] : (d[mitad - 1] + d[mitad]) / 2;
  return { promedio: Math.round(d.reduce((s, x) => s + x, 0) / d.length / 1000), mediana: Math.round(mediana / 1000) };
};

// Vistas, calendarios abiertos y consultas de cada alojamiento
const porAlojamiento = lista => {
  const m = new Map();
  const fila = id => { if (!m.has(id)) m.set(id, { id, vistas: 0, disponibilidad: 0, consultas: 0 }); return m.get(id); };
  for (const e of lista) {
    if (e.tipo === 'alojamiento') fila(e.id).vistas++;
    else if (e.tipo === 'disponibilidad') fila(e.id).disponibilidad++;
    else if (e.tipo === 'whatsapp' && e.a) fila(e.a).consultas++;
  }
  return [...m.values()].sort((a, b) => b.vistas - a.vistas || b.consultas - a.consultas || a.id.localeCompare(b.id));
};

/* Resumen de los últimos 30 días para el panel */
function resumir(eventos, ahora = Date.now()) {
  const desde = ahora - 30 * DIA_MS;
  const reciente = eventos.filter(e => e.t >= desde);
  const de = tipo => reciente.filter(e => e.tipo === tipo);
  const visitas = de('visita');
  const personas = personasDe(visitas);
  const primera = primeraVisita(eventos);
  const nuevas = [...personas].filter(v => primera.get(v) >= desde).length;

  // La hora del día (de las últimas 24) en la que entró más gente distinta
  const horas = new Map();
  for (const e of visitas) {
    if (e.t < ahora - DIA_MS || !e.v) continue;
    const h = Math.floor(e.t / HORA_MS);
    if (!horas.has(h)) horas.set(h, new Set());
    horas.get(h).add(e.v);
  }

  // Los 30 días de antes: sirven para decir si subió o bajó
  const desdeAnt = desde - 30 * DIA_MS;
  const previo = eventos.filter(e => e.t >= desdeAnt && e.t < desde);
  const deP = tipo => previo.filter(e => e.tipo === tipo);
  const personasP = personasDe(deP('visita'));
  const anterior = {
    personas: personasP.size,
    nuevas: [...personasP].filter(v => primera.get(v) >= desdeAnt).length,
    vieron: personasDe(deP('vio_alojamientos')).size,
    calendarios: personasDe(deP('disponibilidad')).size,
    consultas: deP('whatsapp').length,
    consultaron: personasDe(deP('whatsapp')).size,
  };

  // Últimos 30 días, uno por fila aunque no haya visitas
  const grupos = new Map();
  for (const e of reciente) { const d = diaDe(e.t); if (!grupos.has(d)) grupos.set(d, []); grupos.get(d).push(e); }
  const diarias = [];
  for (let i = 29; i >= 0; i--) {
    const dia = diaDe(ahora - i * DIA_MS);
    const delDia = grupos.get(dia) || [];
    const vis = delDia.filter(e => e.tipo === 'visita');
    const quienes = personasDe(vis);
    diarias.push({
      dia, visitas: vis.length, personas: quienes.size,
      nuevas: [...quienes].filter(v => diaDe(primera.get(v)) === dia).length,
      consultas: delDia.filter(e => e.tipo === 'whatsapp').length,
      vieron: personasDe(delDia.filter(e => e.tipo === 'vio_alojamientos')).size,
      calendarios: personasDe(delDia.filter(e => e.tipo === 'disponibilidad')).size,
    });
  }

  return {
    dias: 30,
    trafico: { visitas: visitas.length, personas: personas.size, nuevas, recurrentes: personas.size - nuevas },
    pico: Math.max(0, ...[...horas.values()].map(s => s.size)),
    tiempo: tiempoDe(reciente),
    vieronAlojamientos: personasDe(de('vio_alojamientos')).size,
    calendarios: personasDe(de('disponibilidad')).size,
    consultas: de('whatsapp').length,
    consultaron: personasDe(de('whatsapp')).size,
    anterior,
    diarias,
    whatsapp: ordenar(contar(de('whatsapp'), e => e.id), 'clics'),
    alojamientos: porAlojamiento(reciente),
    clics: ordenar(contar(de('clic'), e => e.id), 'clics'),
    origenes: ordenar(contar(visitas, e => e.o || 'directo'), 'visitas').slice(0, 8),
    dispositivos: ordenar(contar(visitas, e => e.d), 'visitas'),
  };
}

module.exports = {
  normalizarEvento, crearMetricasStore, resumir, primeraVisita, porAlojamiento, contar,
  ALOJAMIENTOS, BOTONES, CLICS, TIPOS, ZONA, DIA_MS,
};
