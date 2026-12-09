#!/usr/bin/env node
'use strict';
/* Crea el o los usuarios del panel y guarda ADMINS_JSON y JWT_SECRET en panel.env, FUERA del repo (que es público):
   en la carpeta «49 village ernestina», al lado de village-ernestina.
   Las contraseñas se escriben OCULTAS, no se muestran, no se guardan (solo su hash bcrypt) y nunca pasan por el chat.
   Uso:  npm run crear-admins
   Después, la subida al servidor copia ese archivo al droplet. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const ENV = process.env.ENV_FILE || path.join(__dirname, '..', '..', '..', 'panel.env');   // ENV_FILE solo se usa para probar

// Entrada: una cola de caracteres, para que varias líneas llegadas juntas (pegado, pruebas) no se pierdan
let pendiente = '';
let despertar = null;
process.stdin.setEncoding('utf8');
process.stdin.on('data', ch => { pendiente += ch; if (despertar) despertar(false); });
process.stdin.on('end', () => { if (despertar) despertar(true); });

function preguntar(texto, oculto) {
  return new Promise(resolve => {
    process.stdout.write(texto);
    const stdin = process.stdin;
    const crudo = oculto && stdin.isTTY;
    if (crudo) stdin.setRawMode(true);
    stdin.resume();
    let buf = '';
    const terminar = () => { if (crudo) stdin.setRawMode(false); despertar = null; process.stdout.write('\n'); resolve(buf); };
    const procesar = fin => {
      while (pendiente.length) {
        const c = pendiente[0];
        pendiente = pendiente.slice(1);
        if (c === '\r' || c === '\n' || c === '\u0004') {
          if (c === '\r' && pendiente[0] === '\n') pendiente = pendiente.slice(1);
          return terminar();
        }
        if (c === '\u0003') { process.stdout.write('\n'); process.exit(130); }          // Ctrl+C
        if (c === '\u007f' || c === '\b') { buf = buf.slice(0, -1); continue; }
        buf += c;
      }
      if (fin) terminar();                                                                // se acabó la entrada sin salto de línea
    };
    despertar = procesar;
    procesar(false);
  });
}

async function pedirAdmin(n, opcional = false) {
  console.log(`\nUsuario ${n}${opcional ? ' (opcional)' : ''}`);
  let usuario = '';
  while (!/^[a-zA-Z0-9._-]{3,30}$/.test(usuario)) {
    usuario = (await preguntar(`  Usuario (3 a 30 letras, números, punto, guion)${opcional ? '; Enter solo para no crear otro' : ''}: `, false)).trim();
    if (opcional && usuario === '') return null;
  }
  for (;;) {
    const a = await preguntar('  Contraseña (mínimo 10 caracteres; no se ve al escribir): ', true);
    if (a.length < 10) { console.log('  Es muy corta. Probá con una más larga.'); continue; }
    if (a.length > 72) { console.log('  Es demasiado larga (máximo 72 caracteres).'); continue; }
    const b = await preguntar('  Repetila: ', true);
    if (a !== b) { console.log('  No coinciden. Probá de nuevo.'); continue; }
    return { usuario, hash: bcrypt.hashSync(a, 10) };
  }
}

(async () => {
  console.log('Usuarios del panel de Ernestina Village (1 o 2: por ejemplo, uno para vos y otro para Agostina).');
  const a = await pedirAdmin(1);
  let b = await pedirAdmin(2, true);
  while (b && b.usuario.toLowerCase() === a.usuario.toLowerCase()) {
    console.log('  Los dos usuarios no pueden llamarse igual.');
    b = await pedirAdmin(2, true);
  }

  let texto = fs.existsSync(ENV) ? fs.readFileSync(ENV, 'utf8') : '';
  const nl = texto.includes('\r\n') ? '\r\n' : '\n';
  const poner = (clave, valor) => {
    const linea = `${clave}=${valor}`;
    const re = new RegExp(`^${clave}=.*$`, 'm');
    texto = re.test(texto) ? texto.replace(re, () => linea) : texto.replace(/\s*$/, '') + nl + linea + nl;
  };
  // Entre comillas simples: los "$" del hash no se interpretan (ni en Docker ni en Node). El usuario solo puede llevar letras, números, punto y guion
  poner('ADMINS_JSON', `'${JSON.stringify(b ? [a, b] : [a])}'`);
  if (!/^JWT_SECRET=.{32,}$/m.test(texto)) poner('JWT_SECRET', crypto.randomBytes(32).toString('hex'));
  fs.writeFileSync(ENV, texto);
  console.log(`\nListo. Se guardó ${b ? `los usuarios "${a.usuario}" y "${b.usuario}"` : `el usuario "${a.usuario}"`} en ${ENV}`);
  console.log('Las contraseñas no se guardaron en ningún lado: solo su hash. Si te olvidás de una, se vuelve a correr este comando.');
  process.exit(0);
})();
