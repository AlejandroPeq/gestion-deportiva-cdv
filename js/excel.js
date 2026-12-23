// Exporta los datos del equipo a un Excel con una hoja por apartado. Se carga solo al abrir
// "Tu cuenta". Un .xlsx es un ZIP con XML dentro: aquí se escribe a mano, sin librerías ni
// servidores, así que los datos no salen del dispositivo. Qué lleva cada hoja, en js/excel-hojas.js,
// y cómo quedan en el formato de los Excel del club, en js/excel-propio.js.
import { estado } from './datos.js';
import { CLUB } from './config.js';
import { aFecha, diaISO, entregar } from './ui.js';
import { hojas, indice } from './excel-hojas.js';
import { aMedida, PROPIAS } from './excel-propio.js';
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

// ---- Estilos ------------------------------------------------------------------------
// Los seis primeros son los de las tablas (ESTILO). Las hojas libres de js/excel-propio.js piden
// los suyos con un objeto: { fuente: { nombre, tam, negrita, color }, relleno, borde, centro, ajustar, formato }.
const FORMATO = { dia: 164, hora: 165, euros: 166, por: 9, decimal: 2 };
function estilos() {
  const fuente = ({ nombre = 'Calibri', tam = 11, negrita, subrayado, color } = {}) => `<font>${negrita ? '<b/>' : ''}${subrayado ? '<u/>' : ''}<sz val="${tam}"/>${color ? `<color rgb="FF${color}"/>` : ''}<name val="${esc(nombre)}"/><family val="2"/></font>`;
  const relleno = c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const linea = ['left', 'right', 'top', 'bottom'].map(l => `<${l} style="thin"><color auto="1"/></${l}>`).join('');
  const fuentes = [fuente(), fuente({ negrita: true, color: 'FFFFFF' }), fuente({ subrayado: true, color: '1F3FB8' })];
  const rellenos = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>', relleno('1F3FB8')];
  const bordes = ['<border><left/><right/><top/><bottom/><diagonal/></border>', `<border>${linea}<diagonal/></border>`];
  const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>', '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>',
    ...[164, 165, 166].map(n => `<xf numFmtId="${n}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`), '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>'];
  const pos = (lista, x) => { const i = lista.indexOf(x); return i < 0 ? lista.push(x) - 1 : i; };
  const ya = new Map();
  return {
    /** Número de estilo para un objeto de estilo. */
    id(e) {
      const clave = JSON.stringify(e);
      if (!ya.has(clave)) {
        const f = pos(fuentes, fuente(e.fuente)), r = e.relleno ? pos(rellenos, relleno(e.relleno)) : 0, b = e.borde ? 1 : 0, n = FORMATO[e.formato] ?? 0;
        const alinea = e.centro || e.ajustar || e.vertical ? `<alignment${e.centro ? ' horizontal="center"' : ''} vertical="center"${e.ajustar ? ' wrapText="1"' : ''}/>` : '';
        ya.set(clave, xfs.push(`<xf numFmtId="${n}" fontId="${f}" fillId="${r}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${alinea}</xf>`) - 1);
      }
      return ya.get(clave);
    },
    xml: () => `${CABECERA}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy\\ hh:mm"/><numFmt numFmtId="166" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts><fonts count="${fuentes.length}">${fuentes.join('')}</fonts><fills count="${rellenos.length}">${rellenos.join('')}</fills><borders count="${bordes.length}">${bordes.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  };
}

/**
 * Hoja libre, con sus colores, bordes y celdas unidas: { celdas: [[fila, columna, valor, estilo]],
 * anchos: { columna: ancho }, ancho, altos: { fila: alto }, unir: [[fila, col, fila, col]], congelar: [filas, columnas] }.
 * Filas desde 1 y columnas desde 0. Un valor puede ser { f: 'SUM(B2:G2)', v: 12 }: la fórmula y lo que da.
 */
function xmlLibre(h, est) {
  const filas = new Map();
  let ultima = 1, ancha = 0;
  for (const [f, c, v, e] of h.celdas) {
    if (!filas.has(f)) filas.set(f, new Map());
    filas.get(f).set(c, [v, e]);
    ultima = Math.max(ultima, f); ancha = Math.max(ancha, c);
  }
  Object.keys(h.altos ?? {}).forEach(f => { if (!filas.has(+f)) filas.set(+f, new Map()); });
  const valor = (v, ref, s) => {
    const st = s == null ? '' : ` s="${s}"`;
    if (v == null || v === '') return `<c r="${ref}"${st}/>`;
    if (v.f) return `<c r="${ref}"${st}><f>${esc(v.f)}</f>${v.v == null ? '' : `<v>${v.v}</v>`}</c>`;
    if (typeof v === 'number') return `<c r="${ref}"${st}><v>${v}</v></c>`;
    return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  };
  const filasXml = [...filas.keys()].sort((a, b) => a - b).map(f => {
    const alto = h.altos?.[f];
    return `<row r="${f}"${alto ? ` ht="${alto}" customHeight="1"` : ''}>${[...filas.get(f)].sort((a, b) => a[0] - b[0]).map(([c, [v, e]]) => valor(v, letra(c) + f, e && est.id(e))).join('')}</row>`;
  }).join('');
  const anchos = Array.from({ length: ancha + 1 }, (_, c) => h.anchos?.[c] ?? h.ancho ?? 9);
  const [cf, cc] = h.congelar ?? [0, 0];
  const panel = cf || cc ? `<pane${cc ? ` xSplit="${cc}"` : ''}${cf ? ` ySplit="${cf}"` : ''} topLeftCell="${letra(cc)}${cf + 1}" activePane="${cf && cc ? 'bottomRight' : cf ? 'bottomLeft' : 'topRight'}" state="frozen"/>` : '';
  return `${CABECERA}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${letra(ancha)}${ultima}"/><sheetViews><sheetView workbookViewId="0"${h.sinRejilla ? ' showGridLines="0"' : ''}>${panel}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${
    anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" customWidth="1"/>`).join('')}</cols><sheetData>${filasXml}</sheetData>${
    h.unir?.length ? `<mergeCells count="${h.unir.length}">${h.unir.map(([f1, c1, f2, c2]) => `<mergeCell ref="${letra(c1)}${f1}:${letra(c2)}${f2}"/>`).join('')}</mergeCells>` : ''}</worksheet>`;
}

function libro(lista) {
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const rel = (id, tipo, destino) => `<Relationship Id="${id}" Type="${R}/${tipo}" Target="${destino}"/>`;
  const rels = x => `${CABECERA}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x}</Relationships>`;
  const est = estilos();
  const hojasXml = lista.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, h.libre ? xmlLibre(h, est) : xmlHoja(h)]);
  return [
    ['[Content_Types].xml', `${CABECERA}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/>${
      lista.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', rels(rel('rId1', 'officeDocument', 'xl/workbook.xml'))],
    ['xl/workbook.xml', `${CABECERA}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${
      lista.map((h, i) => `<sheet name="${esc(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', rels(lista.map((_, i) => rel(`rId${i + 1}`, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('') + rel(`rId${lista.length + 1}`, 'styles', 'styles.xml'))],
    ...hojasXml,
    ['xl/styles.xml', est.xml()],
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
/** elegidas: nombres de js/excel-hojas.js (todas, si no se dice). formato: una clave de EXCEL.formatos. */
function crearExcel({ elegidas, formato } = {}) {
  const pedidas = hojas().filter(h => !elegidas || elegidas.includes(h.nombre));
  const lista = formato === 'PROPIO' ? aMedida(pedidas) : pedidas;
  const salen = lista.filter(h => h.filas.length);
  if (!salen.length) throw new Error('Las hojas elegidas no tienen datos.');
  return new File(zip(libro([indice(lista), ...salen])), `${CLUB.siglas} datos del equipo ${diaISO()}.xlsx`, { type: TIPO });
}

/** Los entrenos se leen aparte. Se piden al abrir la cuenta: en el móvil, compartir solo funciona justo después de tocar. */
export const preparar = () => cargar();
/** Las hojas que se pueden elegir, por apartado, con cuántas filas tienen y si cambian en el formato propio. */
export function catalogo() {
  return hojas().map(({ nombre, que, grupo, privada, filas, falta }) => ({ nombre, que, grupo, privada, filas: filas.length, falta, propia: PROPIAS[nombre] }));
}
/** Entrega el Excel. Devuelve lo que se le dice al gestor, o '' si ha cerrado la ventana de compartir. */
export async function exportarExcel(como) {
  if (!estado.esEditor) throw new Error('Solo lo descargan los gestores.');
  await preparar();
  if (!await entregar(crearExcel(como))) return '';
  return entrenos.cargado ? 'Excel preparado' : 'Excel preparado, pero sin los entrenos: no se han podido leer';
}
