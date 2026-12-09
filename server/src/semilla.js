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

module.exports = { ALOJAMIENTOS, EXPERIENCIAS };
