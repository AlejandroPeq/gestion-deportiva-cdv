// Exporta los datos del equipo a un Excel con una hoja por apartado. Se carga solo al abrir
// "Tu cuenta". Un .xlsx es un ZIP con XML dentro: aquí se escribe a mano, sin librerías ni
// servidores, así que los datos no salen del dispositivo. Qué lleva cada hoja, en js/excel-hojas.js.
import { estado } from './datos.js';
import { CLUB } from './config.js';
import { aFecha, diaISO, entregar } from './ui.js';
import { hojas, indice } from './excel-hojas.js';
import { datos as entrenos, cargar } from './entrenos/datos.js';

// ---- XML ------------------------------------------------------------------------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
// Excel no admite caracteres de control en el XML.
const esc = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ESC[c]);
const CABECERA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const letra = n => (n >= 26 ? letra(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
const ESTILO = { dia: 2, hora: 3, euros: 4, enlace: 5 };
const ANCHO = { dia: 12, hora: 17, euros: 13 };
/** Días desde 1900, como cuenta Excel las fechas. Se usa la hora local. */
function serie(valor) {
  const f = aFecha(valor);
  return (Date.UTC(f.getFullYear(), f.getMonth(), f.getDate(), f.getHours(), f.getMinutes()) / 864e5) + 25569;
}

function celda(valor, tipo, ref) {
  if (valor == null || valor === '' || valor === false || Number.isNaN(valor)) return '';
  if (tipo === 'dia' || tipo === 'hora') return `<c r="${ref}" s="${ESTILO[tipo]}"><v>${serie(valor)}</v></c>`;
  if (valor.hoja) return `<c r="${ref}" s="${ESTILO.enlace}" t="inlineStr"><is><t>${esc(valor.hoja)}</t></is></c>`; // enlace a otra hoja
  if (typeof valor === 'number') return `<c r="${ref}"${tipo ? ` s="${ESTILO[tipo]}"` : ''}><v>${valor}</v></c>`;
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(valor)}</t></is></c>`;
}

function xmlHoja({ filas, columnas }) {
  const valores = filas.map(f => columnas.map(([, v]) => v(f)));
  const anchos = columnas.map(([t, , tipo], i) => Math.min(44, Math.max(t.length + 4, ANCHO[tipo] ?? 0, ...(tipo ? [] : valores.map(v => String(v[i]?.hoja ?? v[i] ?? '').length + 2)))));
  const enlaces = valores.flatMap((v, f) => v.flatMap((x, i) => (x?.hoja ? [`<hyperlink ref="${letra(i)}${f + 2}" location="'${esc(x.hoja)}'!A1"/>`] : [])));
  const rango = `A1:${letra(columnas.length - 1)}${filas.length + 1}`;
  return `${CABECERA}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="${rango}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${
    anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="22" customHeight="1">${
    columnas.map(([t], i) => `<c r="${letra(i)}1" s="1" t="inlineStr"><is><t>${esc(t)}</t></is></c>`).join('')}</row>${
    valores.map((v, f) => `<row r="${f + 2}">${v.map((x, i) => celda(x, columnas[i][2], letra(i) + (f + 2))).join('')}</row>`).join('')}</sheetData><autoFilter ref="${rango}"/>${enlaces.length ? `<hyperlinks>${enlaces.join('')}</hyperlinks>` : ''}</worksheet>`;
}

const ESTILOS = `${CABECERA}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy\\ hh:mm"/><numFmt numFmtId="166" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><u/><sz val="11"/><color rgb="FF1F3FB8"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3FB8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>${
  [164, 165, 166].map(n => `<xf numFmtId="${n}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`).join('')}<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function libro(lista) {
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const rel = (id, tipo, destino) => `<Relationship Id="${id}" Type="${R}/${tipo}" Target="${destino}"/>`;
  const rels = x => `${CABECERA}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x}</Relationships>`;
  return [
    ['[Content_Types].xml', `${CABECERA}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/>${
      lista.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', rels(rel('rId1', 'officeDocument', 'xl/workbook.xml'))],
    ['xl/workbook.xml', `${CABECERA}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${
      lista.map((h, i) => `<sheet name="${esc(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', rels(lista.map((_, i) => rel(`rId${i + 1}`, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('') + rel(`rId${lista.length + 1}`, 'styles', 'styles.xml'))],
    ['xl/styles.xml', ESTILOS],
    ...lista.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, xmlHoja(h)]),
  ];
}

// ---- ZIP (sin comprimir) ----------------------------------------------------------
const TABLA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc32 = b => { let c = -1; for (const x of b) c = TABLA[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
/** Campos en little-endian: pares [valor, bytes]. */
function campos(...pares) {
  const b = new DataView(new ArrayBuffer(pares.reduce((t, [, n]) => t + n, 0)));
  let i = 0;
  pares.forEach(([v, n]) => { if (n === 2) b.setUint16(i, v, true); else b.setUint32(i, v, true); i += n; });
  return new Uint8Array(b.buffer);
}
function zip(ficheros) {
  const texto = new TextEncoder(), ahora = new Date();
  const hora = ahora.getHours() << 11 | ahora.getMinutes() << 5 | ahora.getSeconds() >> 1, dia = ahora.getFullYear() - 1980 << 9 | ahora.getMonth() + 1 << 5 | ahora.getDate();
  const partes = [], indice = [];
  let pos = 0;
  ficheros.forEach(([n, contenido]) => {
    const nombre = texto.encode(n), datos = texto.encode(contenido);
    const comun = [[20, 2], [0x0800, 2], [0, 2], [hora, 2], [dia, 2], [crc32(datos), 4], [datos.length, 4], [datos.length, 4], [nombre.length, 2], [0, 2]];
    const cabecera = campos([0x04034b50, 4], ...comun);
    partes.push(cabecera, nombre, datos);
    indice.push(campos([0x02014b50, 4], [20, 2], ...comun, [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]), nombre);
    pos += cabecera.length + nombre.length + datos.length;
  });
  const largo = indice.reduce((t, x) => t + x.length, 0);
  return [...partes, ...indice, campos([0x06054b50, 4], [0, 2], [0, 2], [ficheros.length, 2], [ficheros.length, 2], [largo, 4], [pos, 4], [0, 2])];
}

// ---- Salida -----------------------------------------------------------------------
const TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function crearExcel() {
  const lista = hojas();
  return new File(zip(libro([indice(lista), ...lista.filter(h => h.filas.length)])), `${CLUB.siglas} datos del equipo ${diaISO()}.xlsx`, { type: TIPO });
}

/** Los entrenos se leen aparte. Se piden al abrir la cuenta: en el móvil, compartir solo funciona justo después de tocar. */
export const preparar = () => cargar();
/** Entrega el Excel. Devuelve lo que se le dice al gestor, o '' si ha cerrado la ventana de compartir. */
export async function exportarExcel() {
  if (!estado.esEditor) throw new Error('Solo lo descargan los gestores.');
  await preparar();
  if (!await entregar(crearExcel())) return '';
  return entrenos.cargado ? 'Excel preparado' : 'Excel preparado, pero sin los entrenos: no se han podido leer';
}
