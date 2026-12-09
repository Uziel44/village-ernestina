'use strict';
/* Lo que la web tenía escrito a mano en main.js antes de que existiera el panel. Es el punto de partida del panel:
   mientras nadie cambie nada, la web muestra exactamente esto. Si se toca main.js, hay que tocar acá también
   (una prueba compara los dos). */
const alojamiento = (carpeta, nombres) => nombres.map(n => `/img/${carpeta}/${n}.jpg`);

const ALOJAMIENTOS = {
  'departamento-de-2-dormitorios': alojamiento('alojamientos', ['12-2', '11-1', '11-2', '14-1', '14-2', '10-1', '13-1']),
  'duplex-para-4': alojamiento('alojamientos', ['22-1', '24-1', '23-1', '20-1', '21-2', '21-3', '29-2', '29-1']),
  'duplex-con-parrilla': alojamiento('alojamientos', ['24-1', '23-1', '20-1', '21-2', '21-3', '29-2', '29-1', '22-1']),
  'duplex-para-7': alojamiento('alojamientos', ['34-1', '31-1', '32-1', '33-1', '37-1', '36-1', '35-1']),
  'departamento-de-1-dormitorio': alojamiento('alojamientos', ['41-1', '40-1', '49_2-1', '43-1', '42-1', '49-1', '47-1', '46-1', '48-1']),
  'suite': alojamiento('alojamientos', ['51-1', '53-1', '52-1', '61-2', '60-1', '62-1', '62-2']),
  'villa-privada': alojamiento('alojamientos', ['74-1', '73-1', '75-1', '77_2-1', '77-1', '78-1', '76-1', '79-1', '79_2-1']),
};

// "pos" es qué parte de la foto se ve (object-position); solo vale mientras la foto sea la de partida
const EXPERIENCIAS = [
  { id: 'pileta-con-barra', title: 'Pileta con barra', text: 'Tiene banquetas en el agua, al lado de la barra.', image: '/img/21.jpeg' },
  { id: 'tragos', title: 'Tragos', text: 'Se preparan en la barra, al lado de la pileta.', image: '/img/32.jpeg', pos: '50% 30%' },
  { id: 'hidromasaje-climatizado', title: 'Hidromasaje climatizado', text: 'Se calienta con energía solar.', image: '/img/26.jpeg' },
  { id: 'atardeceres', title: 'Atardeceres', text: 'Desde la terraza se ve el sol bajando sobre las sierras.', image: '/img/34.jpeg' },
  { id: 'parque-y-vistas', title: 'Parque y vistas', text: 'Un parque en altura, con vista a Villa Carlos Paz.', image: '/img/04.jpeg' },
  { id: 'salon-con-vista', title: 'Salón con vista', text: 'Tiene ventanales que dan a las sierras.', image: '/img/28.jpeg' },
  { id: 'cancha-de-padel', title: 'Cancha de pádel', text: 'Jugás con las sierras de fondo.', image: '/img/03.jpeg' },
];

// Precios por noche (pesos), temporadas y días libres, tal como estaban en main.js.
// "libres": tramos [desde, hasta]: libre desde la noche "desde" hasta la mañana "hasta"; "" = sigue libre hasta el final del rango publicado.
const t = (diciembre, verano, carnaval) => ({ diciembre, verano, carnaval });
const PRECIOS = {
  publicado: { desde: '2027-01-01', hasta: '2027-01-31' },
  temporadas: [
    { clave: 'diciembre', nombre: 'Diciembre', desde: '2026-12-01', hasta: '2026-12-31', minimo: 2 },
    { clave: 'verano', nombre: 'Enero y febrero', desde: '2027-01-01', hasta: '2027-02-28', minimo: 4 },
    { clave: 'carnaval', nombre: 'Carnaval (5 al 9 de febrero)', desde: '2027-02-05', hasta: '2027-02-09', minimo: 5 },
  ],
  alojamientos: {
    'departamento-de-2-dormitorios': { tarifas: t(150000, 180000, 200000), libres: [['2027-01-20', '2027-01-23']] },
    'duplex-para-4': { tarifas: t(160000, 220000, 240000), libres: [['2027-01-19', '2027-01-21']] },
    'duplex-con-parrilla': { tarifas: t(170000, 250000, 270000), libres: [['2027-01-03', '2027-01-07'], ['2027-01-17', '2027-01-21'], ['2027-01-25', '']] },
    'duplex-para-7': { tarifas: t(190000, 280000, 300000), libres: [] },
    'departamento-de-1-dormitorio': { tarifas: t(130000, 165000, 185000), libres: [['2027-01-02', '2027-01-06'], ['2027-01-24', '2027-01-26'], ['2027-01-30', '']] },
    'suite': { tarifas: t(110000, 130000, 150000), libres: [['2027-01-09', '']] },
    'villa-privada': { tarifas: t(280000, 350000, 380000), libres: [['2027-01-02', '2027-01-13'], ['2027-01-19', '2027-01-23'], ['2027-01-30', '']] },
  },
};

// Las unidades de la planilla de reservas y de qué tipo de alojamiento es cada una (se puede cambiar desde el panel).
// Suite = cabañas 11 y 12 por descarte: es lo que queda después de asignar las demás.
const UNIDADES = [
  ...[['departamento-de-2-dormitorios'], ['duplex-para-4'], ['duplex-para-4'], ['duplex-para-7'], ['duplex-con-parrilla'], ['duplex-con-parrilla'], ['duplex-con-parrilla'], ['duplex-con-parrilla'], ['departamento-de-1-dormitorio'], ['departamento-de-1-dormitorio'], ['suite'], ['suite']]
    .map(([tipo], i) => ({ id: `c${i + 1}`, nombre: `Cabaña ${i + 1}`, tipo })),
  { id: 'villa', nombre: 'Villa privada', tipo: 'villa-privada' },
  { id: 'daypass', nombre: 'Day pass', tipo: null },
];

module.exports = { ALOJAMIENTOS, EXPERIENCIAS, PRECIOS, UNIDADES };
