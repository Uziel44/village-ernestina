'use strict';
/* Generador mínimo de archivos .xlsx (un ZIP con XML adentro), sin dependencias: lo justo para exportar tablas.
   Cada hoja: { nombre, columnas: [{ titulo, ancho }], filas: [[celda, ...]], filtro }.
   Celdas: texto, número, { fecha: 'AAAA-MM-DD' }, { hora: 'HH:MM:SS' } o vacío (null, undefined, ''). Los textos se guardan como
   texto: aunque empiecen con «=» Excel no los toma como fórmulas. La primera fila (los títulos) queda fija al bajar. */
const zlib = require('zlib');

const ESTILO = { cabecera: 1, fecha: 2, hora: 3 };
const FILAS_POR_TRAMO = 5000;                 // la hoja se arma de a tramos para no juntar un texto gigante en memoria
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
const MIME = `${TIPO}.sheet`;

const PROHIBIDOS = /[^\t\n\r\x20-퟿-�\u{10000}-\u{10FFFF}]/gu;          // caracteres que el XML no admite
const esc = s => String(s).replace(PROHIBIDOS, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const letra = i => (i >= 26 ? letra(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));

// Excel guarda las fechas como días desde el 30/12/1899 y las horas como fracción del día
const numeroDeFecha = f => { const [a, m, d] = f.split('-').map(Number); return (Date.UTC(a, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000; };
const numeroDeHora = h => { const [hh, mm, ss] = h.split(':').map(Number); return (hh * 3600 + mm * 60 + ss) / 86400; };

const celda = (ref, v, estilo) => {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : '';
  if (v.fecha) return `<c r="${ref}" s="${ESTILO.fecha}"><v>${numeroDeFecha(v.fecha)}</v></c>`;
  if (v.hora) return `<c r="${ref}" s="${ESTILO.hora}"><v>${numeroDeHora(v.hora)}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${estilo ? ` s="${estilo}"` : ''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
};
const filaXml = (n, valores, estilo) => `<row r="${n}">${valores.map((v, i) => celda(letra(i) + n, v, estilo)).join('')}</row>`;

// La hoja sale en trozos; `filas` puede ser una lista o cualquier cosa que se recorra con for...of
function* hojaXml({ columnas, filas, filtro }) {
  const anchos = columnas.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho || 16}" customWidth="1"/>`).join('');
  let xml = `${XML}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>`
    + `<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${anchos}</cols><sheetData>`
    + filaXml(1, columnas.map(c => c.titulo), ESTILO.cabecera);
  let n = 1;
  for (const fila of filas) {
    xml += filaXml(++n, fila);
    if (n % FILAS_POR_TRAMO === 0) { yield xml; xml = ''; }
  }
  xml += '</sheetData>';
  if (filtro) xml += `<autoFilter ref="A1:${letra(columnas.length - 1)}${n}"/>`;
  yield `${xml}</worksheet>`;
}

const ESTILOS = `${XML}<styleSheet xmlns="${NS}">`
  + '<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="hh:mm:ss"/></numFmts>'
  + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts>'
  + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F1C3F"/><bgColor indexed="64"/></patternFill></fill></fills>'
  + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
  + '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'
  + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
  + '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
  + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/* Comprime de a un trozo, sin juntar nunca el archivo entero: cada tramo termina en un byte completo (Z_SYNC_FLUSH) y al final
   se cierra el flujo. Así un historial largo no llena la memoria del servidor. */
const FIN_DEFLATE = zlib.deflateRawSync(Buffer.alloc(0));
const comprimir = trozos => {
  const partes = [];
  let crc = 0;
  let largo = 0;
  for (const trozo of trozos) {
    const datos = Buffer.from(trozo);
    crc = zlib.crc32(datos, crc);
    largo += datos.length;
    partes.push(zlib.deflateRawSync(datos, { finishFlush: zlib.constants.Z_SYNC_FLUSH }));
  }
  partes.push(FIN_DEFLATE);
  return { comprimido: Buffer.concat(partes), crc, largo };
};

/* ZIP: una cabecera por archivo, sus datos comprimidos y al final el índice (directorio central).
   archivos: [[nombre, trozos de texto], ...] */
const zip = archivos => {
  const partes = [];
  const indice = [];
  let posicion = 0;
  for (const [nombre, trozos] of archivos) {
    const { comprimido, crc, largo } = comprimir(trozos);
    const n = Buffer.from(nombre);
    const comun = Buffer.alloc(26);                 // lo que comparten la cabecera local y la del índice
    comun.writeUInt16LE(20, 0);                     // versión necesaria
    comun.writeUInt16LE(0x0800, 2);                 // nombres en UTF-8
    comun.writeUInt16LE(8, 4);                      // comprimido (deflate)
    comun.writeUInt16LE(0x21, 8);                   // fecha fija: 1/1/1980
    comun.writeUInt32LE(crc, 10);
    comun.writeUInt32LE(comprimido.length, 14);
    comun.writeUInt32LE(largo, 18);
    comun.writeUInt16LE(n.length, 22);

    const local = Buffer.alloc(4);
    local.writeUInt32LE(0x04034b50);
    partes.push(local, comun, n, comprimido);

    const inicio = Buffer.alloc(6);
    inicio.writeUInt32LE(0x02014b50);
    inicio.writeUInt16LE(20, 4);
    const resto = Buffer.alloc(14);                 // comentario, disco y atributos en cero; al final, dónde empieza el archivo
    resto.writeUInt32LE(posicion, 10);
    indice.push(inicio, comun, resto, n);
    posicion += 4 + comun.length + n.length + comprimido.length;
  }
  const central = Buffer.concat(indice);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(archivos.length, 8);
  fin.writeUInt16LE(archivos.length, 10);
  fin.writeUInt32LE(central.length, 12);
  fin.writeUInt32LE(posicion, 16);
  return Buffer.concat([...partes, central, fin]);
};

function crearXlsx(hojas) {
  const relacion = (id, tipo, destino) => `<Relationship Id="rId${id}" Type="${NS_REL}/${tipo}" Target="${destino}"/>`;
  const relaciones = lista => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${lista}</Relationships>`;
  const parte = (ruta, tipo) => `<Override PartName="/${ruta}" ContentType="${TIPO}.${tipo}+xml"/>`;
  return zip([
    ['[Content_Types].xml', [`${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + parte('xl/workbook.xml', 'sheet.main') + parte('xl/styles.xml', 'styles')
      + hojas.map((_, i) => parte(`xl/worksheets/sheet${i + 1}.xml`, 'worksheet')).join('') + '</Types>']],
    ['_rels/.rels', [relaciones(relacion(1, 'officeDocument', 'xl/workbook.xml'))]],
    ['xl/workbook.xml', [`${XML}<workbook xmlns="${NS}" xmlns:r="${NS_REL}"><sheets>`
      + hojas.map((h, i) => `<sheet name="${esc(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>']],
    ['xl/_rels/workbook.xml.rels', [relaciones(hojas.map((_, i) => relacion(i + 1, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('')
      + relacion(hojas.length + 1, 'styles', 'styles.xml'))]],
    ['xl/styles.xml', [ESTILOS]],
    ...hojas.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, hojaXml(h)]),
  ]);
}

module.exports = { crearXlsx, MIME };
