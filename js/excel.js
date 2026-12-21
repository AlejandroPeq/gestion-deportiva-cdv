// Exporta multas y estadísticas a un Excel con una hoja por apartado. Se carga solo al
// pedirlo desde "Tu cuenta". Un .xlsx es un ZIP con XML dentro: aquí se escribe a mano,
// sin librerías ni servidores, así que los datos no salen del dispositivo.
import { estado, hayColumna } from './datos.js';
import { APUNTES, FUNCION_ACTA, estadisticas, agrupar, multado, total, temporadas, temporadaDe, porFecha, demarcacion, resultado, jugados, oficiales } from './calculos.js';
import { CLUB } from './config.js';
import { textoMotivo, CONTEXTOS, DEPORTIVAS } from './normativa.js';
import { aFecha, diaISO, entregar } from './ui.js';
import { COMPETICION } from './vistas/comunes.js';

// ---- Hojas --------------------------------------------------------------------
// Cada columna es [título, valor(fila), tipo]. Tipos: 'dia', 'hora' (fecha y hora), 'euros' o nada.
const RESULTADO = { V: 'Victoria', E: 'Empate', D: 'Derrota' };
const si = v => (v ? 'Sí' : 'No');

function hojas() {
  const e = estado;
  const partidos = new Map(e.partidos.map(p => [p.id, p])), jugadores = new Map(e.jugadores.map(j => [j.id, j]));
  const apuntes = APUNTES.filter(a => hayColumna('participaciones', a.campo)).map(a => [a.texto, x => x[a.campo] ?? 0]);
  const nombre = j => j?.nombre ?? 'Eliminado';

  const multas = [...e.sanciones].sort(porFecha).map(s => ({ ...s, temporada: temporadaDe(s.fecha), quien: multado(e, s), partido: partidos.get(s.partido_id) }));
  const tipo = p => (p?.esTecnico ? 'Cuerpo técnico' : 'Jugador');
  const porPersona = agrupar(multas, s => `${s.temporada} ${s.tecnico_id ?? ''} ${s.jugador_id ?? ''}`).map(([, l]) => ({ ...l[0], l, pendientes: l.filter(s => !s.pagada) }))
    .sort((a, b) => b.temporada.localeCompare(a.temporada) || total(b.l) - total(a.l));
  const actuaciones = e.participaciones.map(x => ({ ...x, partido: partidos.get(x.partido_id), jugador: jugadores.get(x.jugador_id) }))
    .filter(x => x.partido).sort((a, b) => porFecha(a.partido, b.partido) || b.titular - a.titular || (a.dorsal ?? 100) - (b.dorsal ?? 100));
  const totales = temporadas(e).flatMap(t => estadisticas(e, oficiales(e.partidos).filter(p => p.temporada === t)).map(s => ({ ...s, temporada: t }))).sort((a, b) => b.temporada.localeCompare(a.temporada) || b.minutos - a.minutos);
  const hechos = new Set(jugados(e.partidos).map(p => p.id));
  // Quién estuvo en el banquillo de cada partido y sus tarjetas (supabase/10 y 24).
  const fichas = new Map(e.cuerpo_tecnico.map(m => [m.rffm_codigo, m]));
  const banquillo = (e.tecnicos_partido ?? []).map(t => ({ ...t, partido: partidos.get(t.partido_id) })).filter(t => t.partido).sort((a, b) => porFecha(a.partido, b.partido));

  return [
    ['Multas', multas, [['Temporada', s => s.temporada], ['Fecha', s => s.fecha, 'dia'], ['Persona', s => nombre(s.quien)], ['Apodo', s => s.quien?.apodo], ['Tipo', s => tipo(s.quien)],
      ['Motivo', s => textoMotivo(s)], ['Dónde', s => CONTEXTOS[s.contexto] ?? s.contexto], ['Jornada', s => s.partido?.jornada], ['Rival', s => s.partido?.rival],
      ['Importe base', s => Number(s.importe_base), 'euros'], ['Recargos', s => s.recargos], ['Importe total', s => Number(s.importe_total), 'euros'],
      ['Sanción deportiva', s => (s.sancion_deportiva === 'NINGUNA' ? '' : DEPORTIVAS[s.sancion_deportiva] ?? s.sancion_deportiva)], ['Pagada', s => si(s.pagada)], ['Fecha de pago', s => s.fecha_pago, 'dia'], ['Observaciones', s => s.observaciones]]],
    ['Multas por persona', porPersona, [['Temporada', s => s.temporada], ['Persona', s => nombre(s.quien)], ['Tipo', s => tipo(s.quien)], ['Multas', s => s.l.length],
      ['En entrenamiento', s => s.l.filter(m => m.contexto === 'ENTRENAMIENTO').length], ['En partido', s => s.l.filter(m => m.contexto === 'PARTIDO').length],
      ['Importe total', s => total(s.l), 'euros'], ['Pagado', s => total(s.l) - total(s.pendientes), 'euros'], ['Pendiente', s => total(s.pendientes), 'euros'], ['Multas pendientes', s => s.pendientes.length]]],
    ['Estadísticas por partido', actuaciones, [['Temporada', x => x.partido.temporada], ['Competición', x => COMPETICION[x.partido.competicion] ?? x.partido.competicion], ['Jornada', x => x.partido.jornada], ['Fecha', x => x.partido.fecha, 'hora'], ['Rival', x => x.partido.rival],
      ['Jugador', x => nombre(x.jugador)], ['Dorsal', x => x.dorsal], ['Convocado', x => si(x.convocado)], ['Titular', x => si(x.titular)], ['Capitán', x => si(x.capitan)], ['Minutos', x => x.minutos], ['Entra (min)', x => x.minuto_entrada], ['Sale (min)', x => x.minuto_salida],
      ['Goles', x => x.goles], ['Goles de penalti', x => x.goles_penalti], ...apuntes, ['Amarillas', x => x.amarillas], ['Rojas', x => Number(!!x.roja)], ['Acta', x => (x.origen === 'RFFM' ? 'RFFM' : 'Manual')]]],
    ['Totales sin amistosos', totales, [['Temporada', s => s.temporada], ['Jugador', s => nombre(s.jugador)], ['Posición', s => s.jugador && demarcacion(s.jugador)], ['Convocatorias', s => s.convocatorias], ['Partidos', s => s.partidos], ['Titular', s => s.titular], ['Suplente', s => s.suplente],
      ['Minutos', s => s.minutos], ['Goles', s => s.goles], ...apuntes, ['Amarillas', s => s.amarillas], ['Rojas', s => s.rojas]]],
    ['Cuerpo técnico por partido', banquillo, [['Temporada', t => t.partido.temporada], ['Jornada', t => t.partido.jornada], ['Fecha', t => t.partido.fecha, 'hora'], ['Rival', t => t.partido.rival],
      ['Técnico', t => fichas.get(t.rffm_tecnico)?.nombre ?? t.nombre], ['Función', t => (t.funcion === 'OTRO' ? t.detalle ?? 'Técnico' : FUNCION_ACTA[t.funcion])], ['Amarillas', t => t.amarillas ?? 0], ['Rojas', t => Number(!!t.roja)]]],
    ['Partidos', [...e.partidos].sort(porFecha), [['Temporada', p => p.temporada], ['Competición', p => COMPETICION[p.competicion] ?? p.competicion], ['Jornada', p => p.jornada], ['Fecha', p => p.fecha, 'hora'], ['Rival', p => p.rival], ['Casa o fuera', p => (p.local_visitante === 'LOCAL' ? 'Casa' : 'Fuera')],
      ['Goles a favor', p => p.goles_favor], ['Goles en contra', p => p.goles_contra], ['Resultado', p => hechos.has(p.id) && p.goles_favor != null && RESULTADO[resultado(p)]], ['Estado', p => ({ JUGADO: 'Jugado', PROGRAMADO: 'Por jugar', APLAZADO: 'Aplazado' })[p.estado] ?? p.estado], ['Campo', p => p.campo]]],
    ['Clasificación', [...e.clasificacion].sort((a, b) => b.temporada.localeCompare(a.temporada) || b.jornada - a.jornada || a.posicion - b.posicion), [['Temporada', f => f.temporada], ['Jornada', f => f.jornada], ['Puesto', f => f.posicion], ['Equipo', f => f.equipo], ['Puntos', f => f.puntos],
      ['Jugados', f => f.pj], ['Ganados', f => f.pg], ['Empatados', f => f.pe], ['Perdidos', f => f.pp], ['Goles a favor', f => f.gf], ['Goles en contra', f => f.gc]]],
  ];
}

// ---- XML ------------------------------------------------------------------------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
// Excel no admite caracteres de control en el XML.
const esc = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ESC[c]);
const CABECERA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const letra = n => (n >= 26 ? letra(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26);
const ESTILO = { dia: 2, hora: 3, euros: 4 };
const ANCHO = { dia: 12, hora: 17, euros: 13 };
/** Días desde 1900, como cuenta Excel las fechas. Se usa la hora local. */
function serie(valor) {
  const f = aFecha(valor);
  return (Date.UTC(f.getFullYear(), f.getMonth(), f.getDate(), f.getHours(), f.getMinutes()) / 864e5) + 25569;
}

function celda(valor, tipo, ref) {
  if (valor == null || valor === '' || valor === false || Number.isNaN(valor)) return '';
  if (tipo === 'dia' || tipo === 'hora') return `<c r="${ref}" s="${ESTILO[tipo]}"><v>${serie(valor)}</v></c>`;
  if (typeof valor === 'number') return `<c r="${ref}"${tipo ? ` s="${ESTILO[tipo]}"` : ''}><v>${valor}</v></c>`;
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(valor)}</t></is></c>`;
}

function xmlHoja(filas, columnas) {
  const valores = filas.map(f => columnas.map(([, v]) => v(f)));
  const anchos = columnas.map(([t, , tipo], i) => Math.min(44, Math.max(t.length + 4, ANCHO[tipo] ?? 0, ...(tipo ? [] : valores.map(v => String(v[i] ?? '').length + 2)))));
  const rango = `A1:${letra(columnas.length - 1)}${filas.length + 1}`;
  return `${CABECERA}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="${rango}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${
    anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="22" customHeight="1">${
    columnas.map(([t], i) => `<c r="${letra(i)}1" s="1" t="inlineStr"><is><t>${esc(t)}</t></is></c>`).join('')}</row>${
    valores.map((v, f) => `<row r="${f + 2}">${v.map((x, i) => celda(x, columnas[i][2], letra(i) + (f + 2))).join('')}</row>`).join('')}</sheetData><autoFilter ref="${rango}"/></worksheet>`;
}

const ESTILOS = `${CABECERA}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy\\ hh:mm"/><numFmt numFmtId="166" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3FB8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>${
  [164, 165, 166].map(n => `<xf numFmtId="${n}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function libro(lista) {
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  const rel = (id, tipo, destino) => `<Relationship Id="${id}" Type="${R}/${tipo}" Target="${destino}"/>`;
  const rels = x => `${CABECERA}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x}</Relationships>`;
  return [
    ['[Content_Types].xml', `${CABECERA}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/>${
      lista.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', rels(rel('rId1', 'officeDocument', 'xl/workbook.xml'))],
    ['xl/workbook.xml', `${CABECERA}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${
      lista.map(([n], i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', rels(lista.map((_, i) => rel(`rId${i + 1}`, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('') + rel(`rId${lista.length + 1}`, 'styles', 'styles.xml'))],
    ['xl/styles.xml', ESTILOS],
    ...lista.map(([, filas, columnas], i) => [`xl/worksheets/sheet${i + 1}.xml`, xmlHoja(filas, columnas)]),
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
const crearExcel = () => new File(zip(libro(hojas())), `${CLUB.siglas} multas y estadísticas ${diaISO()}.xlsx`, { type: TIPO });

export const exportarExcel = () => entregar(crearExcel());
