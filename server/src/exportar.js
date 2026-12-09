'use strict';
/* Arma las hojas del Excel que descarga el panel: TODO el historial, desde el primer evento guardado hasta hoy,
   con los días y las horas de Córdoba. Devuelve las hojas en el formato de xlsx.js. */
const { primeraVisita, porAlojamiento, contar, ALOJAMIENTOS, BOTONES, CLICS, TIPOS, ZONA, DIA_MS } = require('./metricas');

const FECHA = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA });
const HORA = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const DISPOSITIVOS = { m: 'Celular', d: 'Computadora' };

const nombre = (tabla, id) => (Object.prototype.hasOwnProperty.call(tabla, id) ? tabla[id] : String(id || ''));
const columnas = (...pares) => pares.map(([titulo, ancho]) => ({ titulo, ancho }));
const ordenado = m => [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));

function hojasDeMetricas({ eventos, ahora = Date.now() }) {
  const todos = [...eventos].sort((a, b) => a.t - b.t);
  for (const e of todos) e.dia = FECHA.format(e.t);
  const de = tipo => todos.filter(e => e.tipo === tipo);
  const visitas = de('visita');
  const personas = new Set(visitas.map(e => e.v).filter(Boolean));
  const primera = primeraVisita(todos);
  const hoy = FECHA.format(ahora);

  const resumen = [
    ['Visitas', visitas.length], ['Personas distintas', personas.size], ['Consultas por WhatsApp', de('whatsapp').length],
  ];
  if (todos.length) resumen.push(['Datos desde', { fecha: todos[0].dia }], ['Datos hasta', { fecha: hoy }]);

  // Por día: desde el primer día con datos hasta hoy, sin saltear ninguno
  const grupos = new Map();
  for (const e of todos) { if (!grupos.has(e.dia)) grupos.set(e.dia, []); grupos.get(e.dia).push(e); }
  const porDia = [];
  for (let dia = todos.length ? todos[0].dia : null; dia && dia <= hoy; dia = new Date(Date.parse(`${dia}T00:00:00Z`) + DIA_MS).toISOString().slice(0, 10)) {
    const delDia = grupos.get(dia) || [];
    const vis = delDia.filter(e => e.tipo === 'visita');
    const quienes = new Set(vis.map(e => e.v).filter(Boolean));
    const nuevas = [...quienes].filter(v => FECHA.format(primera.get(v)) === dia).length;
    porDia.push([{ fecha: dia }, vis.length, quienes.size, nuevas, quienes.size - nuevas, delDia.filter(e => e.tipo === 'whatsapp').length]);
  }

  const alojamientos = porAlojamiento(todos).map(f => [nombre(ALOJAMIENTOS, f.id), f.vistas, f.disponibilidad, f.consultas]);

  const clics = [
    ...ordenado(contar(de('whatsapp'), e => e.id)).map(([id, n]) => ['WhatsApp', nombre(BOTONES, id), n]),
    ...ordenado(contar(de('clic'), e => e.id)).map(([id, n]) => ['Otros botones', nombre(CLICS, id), n]),
  ];

  const origenes = [
    ...ordenado(contar(visitas, e => e.o || 'directo')).map(([id, n]) => ['De dónde llegan', id, n]),
    ...ordenado(contar(visitas, e => (e.d ? nombre(DISPOSITIVOS, e.d) : 'Sin dato'))).map(([id, n]) => ['Dispositivo', id, n]),
  ];

  const detalleDe = e => {
    if (e.tipo === 'alojamiento' || e.tipo === 'disponibilidad') return nombre(ALOJAMIENTOS, e.id);
    if (e.tipo === 'whatsapp') return [nombre(BOTONES, e.id), e.a && nombre(ALOJAMIENTOS, e.a)].filter(Boolean).join(' · ');
    if (e.tipo === 'clic') return nombre(CLICS, e.id);
    if (e.tipo === 'tiempo') return `${Math.round(e.ms / 1000)} s`;
    return '';
  };
  // Las filas se arman recién cuando se escriben, para no tener el historial dos veces en memoria
  const detalle = {
    *[Symbol.iterator]() {
      for (const e of todos) yield [{ fecha: e.dia }, { hora: HORA.format(e.t) }, nombre(TIPOS, e.tipo), detalleDe(e), e.o || '', e.d ? nombre(DISPOSITIVOS, e.d) : '', e.v || ''];
    },
  };

  return [
    { nombre: 'Resumen', filas: resumen, columnas: columnas(['Dato', 28], ['Valor', 16]) },
    { nombre: 'Por día', filas: porDia, filtro: true, columnas: columnas(['Fecha', 13], ['Visitas', 12], ['Personas distintas', 20], ['Nuevas', 12], ['Recurrentes', 14], ['Consultas por WhatsApp', 24]) },
    { nombre: 'Alojamientos', filas: alojamientos, filtro: true, columnas: columnas(['Alojamiento', 34], ['Veces visto', 14], ['Calendario abierto', 20], ['Consultas por WhatsApp', 24]) },
    { nombre: 'Clics', filas: clics, filtro: true, columnas: columnas(['Tipo', 18], ['Botón', 36], ['Clics', 10]) },
    { nombre: 'Orígenes y dispositivos', filas: origenes, filtro: true, columnas: columnas(['Dato', 20], ['Valor', 32], ['Visitas', 12]) },
    { nombre: 'Detalle', filas: detalle, filtro: true, columnas: columnas(['Fecha', 13], ['Hora', 11], ['Qué pasó', 24], ['Detalle', 48], ['Origen', 24], ['Dispositivo', 14], ['Visitante (anónimo)', 28]) },
  ];
}

module.exports = { hojasDeMetricas };
