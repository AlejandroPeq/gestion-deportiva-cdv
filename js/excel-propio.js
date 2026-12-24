// El formato «Como tus Excel» del exportador (js/excel.js): copia las plantillas del club donde las
// hay. Multas → una hoja por mes con las letras de cada multa; Multas por persona → la recaudación,
// con lo pendiente debajo; Asistencia a entrenos → una hoja por mes con la leyenda de colores.
// Son de la temporada que se está viendo en la app. Letras, colores y textos, en EXCEL de js/config.js.
import { estado } from './datos.js';
import { EXCEL } from './config.js';
import { multadoClave, multado, porPlantilla, pesoTecnico, esAmistoso, temporadaDe, agrupar } from './calculos.js';
import { aFecha, diaISO } from './ui.js';
import { datos as entrenos, asistentes, finDe } from './entrenos/datos.js';

/** Las hojas de js/excel-hojas.js que cambian en este formato, con lo que se dice de ellas en la ventana. */
export const PROPIAS = EXCEL.hojas;

const dia = v => diaISO(aFecha(v));
const mesDe = d => d.slice(0, 7);
const nombreMes = m => new Date(`${m}-01T00:00`).toLocaleString('es-ES', { month: 'long' });
const conMayuscula = t => t[0].toUpperCase() + t.slice(1);
/** Como en las plantillas: nombre y primer apellido, y el apodo entre comillas. */
function corto(p) {
  if (!p) return 'Eliminado';
  const [nombre, apellido] = p.nombre.trim().split(/\s+/);
  return `${nombre}${apellido ? ` ${apellido}` : ''}${p.apodo && p.apodo !== nombre ? ` "${p.apodo}"` : ''}`;
}
const suma = l => l.reduce((t, x) => t + x, 0);
const redondo = n => Math.round(n * 100) / 100;

// ---- Multas ---------------------------------------------------------------------------
const LETRAS = Object.keys(EXCEL.multas.letras);
const OTRAS = LETRAS.find(l => !EXCEL.multas.letras[l][1].length) ?? LETRAS.at(-1);
const letraDe = s => LETRAS.find(l => EXCEL.multas.letras[l][1].includes(s.motivo)) ?? OTRAS;
/** RR+T: la misma letra se repite y las distintas se juntan con +. */
const letras = multas => LETRAS.map(l => l.repeat(multas.filter(s => letraDe(s) === l).length)).filter(Boolean).join('+');

/** Las multas de la temporada y quién sale: la plantilla, el cuerpo técnico activo y cualquiera con multa. */
function deMultas() {
  const temporada = estado.temporada;
  const multas = estado.sanciones.filter(s => temporadaDe(s.fecha.slice(0, 10)) === temporada);
  const con = new Set(multas.map(multadoClave));
  const jugadores = estado.jugadores.filter(j => (j.activo && !j.juvenil) || con.has(j.id)).sort(porPlantilla).map(j => ({ clave: j.id, p: j }));
  const tecnicos = estado.cuerpo_tecnico.filter(t => t.activo || con.has(`t${t.id}`)).sort((a, b) => pesoTecnico(a) - pesoTecnico(b)).map(t => ({ clave: `t${t.id}`, p: t }));
  const conocidos = new Set([...jugadores, ...tecnicos].map(x => x.clave));
  const sueltos = [...con].filter(c => !conocidos.has(c)).map(c => ({ clave: c, p: multado(estado, multas.find(s => multadoClave(s) === c)) }));
  return { temporada, multas, personas: [...jugadores, ...tecnicos, ...sueltos] };
}

function multasPorMes(prefijo) {
  const { temporada, multas, personas } = deMultas();
  const { fuente, partido, pagada } = EXCEL.multas;
  const f = { nombre: fuente, tam: 10 }, fn = { ...f, negrita: true };
  const partidos = new Set(estado.partidos.filter(p => p.temporada === temporada).map(p => dia(p.fecha)));
  const entrenados = entrenos.entrenamientos.filter(s => !s.cancelado && aFecha(s.fecha) <= Date.now() && temporadaDe(dia(s.fecha)) === temporada).map(s => dia(s.fecha));
  const dias = [...new Set([...partidos, ...entrenados, ...multas.map(s => s.fecha.slice(0, 10))])].filter(d => temporadaDe(d) === temporada).sort();
  return agrupar(dias, mesDe).map(([mes, diasMes]) => {
    const celdas = [], unir = [];
    celdas.push([2, 0, nombreMes(mes).toUpperCase(), { fuente: fn, borde: true }]);
    diasMes.forEach((d, i) => celdas.push([2, i + 1, Number(d.slice(8)), { fuente: fn, borde: true, centro: true, ...(partidos.has(d) && { relleno: partido }) }]));
    personas.forEach(({ clave, p }, k) => {
      const fila = k + 3;
      celdas.push([fila, 0, corto(p), { fuente: f, borde: true }]);
      diasMes.forEach((d, i) => {
        const suyas = multas.filter(s => multadoClave(s) === clave && s.fecha.slice(0, 10) === d);
        celdas.push([fila, i + 1, letras(suyas), { fuente: f, borde: true, centro: true, ...(suyas.length && suyas.every(s => s.pagada) && { relleno: pagada }) }]);
      });
    });
    // Leyenda a la derecha, como en la plantilla.
    const c = diasMes.length + 2;
    const leyenda = [...LETRAS.map(l => [l, EXCEL.multas.letras[l][0], null]), null, ['', 'Día de partido', partido], ['', 'Multa pagada', pagada]];
    leyenda.forEach((x, i) => {
      if (!x) return;
      const fila = 4 + i;
      celdas.push([fila, c, x[0], { fuente: fn, borde: true, centro: true, ...(x[2] && { relleno: x[2] }) }]);
      [1, 2, 3].forEach(n => celdas.push([fila, c + n, n === 1 ? x[1] : '', { fuente: f, borde: true }]));
      unir.push([fila, c + 1, fila, c + 3]);
    });
    const titulo = conMayuscula(nombreMes(mes));
    return { nombre: prefijo ? `Multas ${nombreMes(mes)}` : titulo, que: `Multas de ${nombreMes(mes)} (temporada ${temporada}), como en la plantilla de multas`,
      privada: false, libre: true, filas: personas, celdas, unir, anchos: { 0: 25.7 }, ancho: 5.7, congelar: [2, 1] };
  });
}

function recaudacion() {
  const { temporada, multas, personas } = deMultas();
  const { recaudacion: columnas, pendientes, fuenteRecaudacion } = EXCEL.multas;
  const f = { nombre: fuenteRecaudacion, tam: 10 }, fn = { ...f, negrita: true };
  const dinero = { fuente: f, borde: true, formato: 'euros' }, total = { fuente: fn, borde: true, formato: 'euros' };
  const ultima = columnas.length + 1, L = n => String.fromCharCode(65 + n);
  const celdas = [], unir = [];
  const tabla = (desde, pagadas) => {
    ['JUGADOR', ...columnas.map(([t]) => t), 'TOTAL'].forEach((t, i) => celdas.push([desde, i, t, { fuente: fn, borde: true, centro: true }]));
    const totales = personas.map(({ clave, p }, k) => {
      const fila = desde + 1 + k, suyas = multas.filter(s => multadoClave(s) === clave && !!s.pagada === pagadas);
      const importes = columnas.map(([, l]) => redondo(suma(suyas.filter(s => l && letraDe(s) === l).map(s => Number(s.importe_total)))));
      celdas.push([fila, 0, corto(p), { fuente: f, borde: true }]);
      importes.forEach((v, i) => celdas.push([fila, i + 1, columnas[i][1] ? v : null, dinero]));
      const t = redondo(suma(importes));
      celdas.push([fila, ultima, { f: `SUM(B${fila}:${L(ultima - 1)}${fila})`, v: t }, total]);
      return t;
    });
    const fin = desde + personas.length + 1;
    for (let c = 0; c < ultima; c++) celdas.push([fin, c, c ? '' : 'TOTAL', { fuente: fn, borde: true, centro: true }]);
    unir.push([fin, 0, fin, ultima - 1]);
    celdas.push([fin, ultima, { f: `SUM(${L(ultima)}${desde + 1}:${L(ultima)}${fin - 1})`, v: redondo(suma(totales)) }, total]);
    return fin;
  };
  const fin = tabla(1, true);
  const titulo = fin + 2;
  for (let c = 0; c <= ultima; c++) celdas.push([titulo, c, c ? '' : pendientes, { fuente: fn, borde: true, centro: true }]);
  unir.push([titulo, 0, titulo, ultima]);
  tabla(titulo + 1, false);
  return { nombre: 'Recaudación multas', que: `Lo cobrado de cada uno en la temporada ${temporada} y, debajo, lo pendiente`, privada: false, libre: true, filas: personas, celdas, unir,
    anchos: { 0: 22.1, 1: 8, 2: 11.7, 3: 12.7, 4: 11.3, 5: 7.3, 6: 9.3, 7: 9.9 }, ancho: 10, congelar: [1, 1] };
}

// ---- Asistencia a los entrenos ----------------------------------------------------------
const A = EXCEL.asistencia;
const TIPOS = Object.entries(A.motivos);
const OTRO = A.motivos.OTRO ?? TIPOS.at(-1)[1];
/** [letra, texto, color] de cada jugador en un entreno. */
function codigo(a) {
  if (!a) return A.fuera;
  if (a.estado === 'VIENE') return a.tarde ? A.tarde : A.vino;
  if (a.estado === 'MARGEN') return A.motivos[a.razon] ?? A.vino;
  return a.razon ? A.motivos[a.razon] ?? OTRO : A.sinMotivo;
}

function asistenciaPorMes(prefijo) {
  const temporada = estado.temporada, ahora = Date.now();
  const amistosos = new Set(estado.partidos.filter(esAmistoso).map(p => dia(p.fecha)));
  const sesiones = entrenos.entrenamientos.filter(s => !s.cancelado && finDe(s) <= ahora && temporadaDe(dia(s.fecha)) === temporada)
    .sort((a, b) => a.fecha.localeCompare(b.fecha)).map(s => ({ s, d: dia(s.fecha), gente: new Map(asistentes(s).map(a => [a.jugador.id, a])) }));
  const f = { nombre: A.fuente, tam: 10, negrita: true };
  const caja = (extra = {}) => ({ fuente: f, borde: true, centro: true, ...extra });
  const meses = agrupar(sesiones, x => mesDe(x.d));
  return meses.map(([mes, delMes], m) => {
    const hasta = meses.slice(0, m + 1).flatMap(([, l]) => l); // la temporada hasta este mes
    const jugadores = [...new Map(delMes.flatMap(x => [...x.gente.values()].map(a => [a.jugador.id, a.jugador]))).values()].sort(porPlantilla);
    const celdas = [], unir = [], altos = {};
    celdas.push([3, 0, nombreMes(mes).toUpperCase(), caja({ centro: false })]);
    delMes.forEach((x, i) => {
      if (amistosos.has(x.d)) celdas.push([2, i + 1, A.amistoso, { fuente: { ...f, tam: 7 }, centro: true }]);
      celdas.push([3, i + 1, Number(x.d.slice(8)), caja()]);
    });
    jugadores.forEach((j, k) => {
      celdas.push([4 + k, 0, corto(j), caja({ centro: false })]);
      delMes.forEach((x, i) => { const [l, , color] = codigo(x.gente.get(j.id)); celdas.push([4 + k, i + 1, l, caja(color ? { relleno: color } : {})]); });
    });
    const vienen = x => [...x.gente.values()].filter(a => a.estado === 'VIENE').length;
    const fAsist = 4 + jugadores.length;
    celdas.push([fAsist, 0, 'ASISTENCIA JUGADORES', caja({ centro: false })]);
    delMes.forEach((x, i) => celdas.push([fAsist, i + 1, vienen(x), caja()]));

    // Leyenda y cuentas del mes, a la derecha.
    const c = delMes.length + 2, texto = { fuente: f, borde: true };
    let fila = 4;
    const linea = ([l, t, color]) => {
      celdas.push([fila, c, l, caja(color ? { relleno: color } : {})]);
      [1, 2, 3, 4].forEach(n => celdas.push([fila, c + n, n === 1 ? t : '', texto]));
      unir.push([fila, c + 1, fila, c + 4]);
      fila++;
    };
    const titulo = t => { celdas.push([fila, c, t, { fuente: f }]); fila++; };
    titulo('ASISTENCIAS'); [A.vino, A.tarde].forEach(linea);
    fila++; titulo('AUSENCIAS'); [...TIPOS.map(([, x]) => x), A.sinMotivo, A.fuera].forEach(linea);
    fila++;
    const media = l => (l.length ? redondo(suma(l.map(vienen)) / l.length) : 0);
    [[`DÍAS DE ENTRENAMIENTO ${nombreMes(mes).toUpperCase()}`, delMes.length], ['TOTAL DÍAS ENTRENAMIENTO', hasta.length],
      [`MEDIA JUGADORES POR ENTRENAMIENTO ${nombreMes(mes).toUpperCase()}`, media(delMes), 'decimal'], ['MEDIA JUGADORES POR ENTRENAMIENTO TOTAL', media(hasta), 'decimal']].forEach(([t, v, formato]) => {
      [0, 1, 2, 3].forEach(n => celdas.push([fila, c + n, n ? '' : t, { fuente: f, borde: true, ajustar: true, vertical: true }]));
      unir.push([fila, c, fila, c + 3]);
      celdas.push([fila, c + 4, v, caja(formato ? { formato } : {})]);
      altos[fila] = 30;
      fila++;
    });

    // Resumen por jugador: retrasos y ausencias del mes y de la temporada, y las ausencias por tipo.
    const r = Math.max(fAsist + 3, fila + 2);
    const grupos = ['RETRASOS MES', 'TOTAL RETRASOS', 'AUSENCIAS MES', 'TOTAL AUSENCIAS'];
    celdas.push([r, 0, nombreMes(mes).toUpperCase(), caja({ centro: false })]);
    celdas.push([r + 1, 0, '', caja()]);
    grupos.forEach((t, g) => {
      const col = 1 + g * 2;
      celdas.push([r, col, t, caja({ ajustar: true })], [r, col + 1, '', caja()], [r + 1, col, 'DÍAS', caja()], [r + 1, col + 1, '%', caja()]);
      unir.push([r, col, r, col + 1]);
    });
    const tipos0 = 1 + grupos.length * 2;
    TIPOS.forEach(([, [l, , color]], i) => {
      celdas.push([r, tipos0 + i, i ? '' : 'TOTAL AUSENCIAS POR TIPO', caja({ ajustar: true })]);
      celdas.push([r + 1, tipos0 + i, l, caja({ relleno: color })]);
    });
    unir.push([r, tipos0, r, tipos0 + TIPOS.length - 1]);
    altos[r] = 30;
    const cuenta = (l, id, si) => l.reduce((n, x) => { const a = x.gente.get(id); return a ? [n[0] + (si(a) ? 1 : 0), n[1] + 1] : n; }, [0, 0]);
    const tarde = a => a.estado === 'VIENE' && a.tarde, falta = a => a.estado === 'FALTA';
    const sumas = Array(grupos.length * 2 + TIPOS.length).fill(0);
    const pon = (fila, valores) => valores.forEach((v, i) => celdas.push([fila, 1 + i, v, caja(i < 8 && i % 2 ? { formato: 'por' } : {})]));
    jugadores.forEach((j, k) => {
      const datosFila = [cuenta(delMes, j.id, tarde), cuenta(hasta, j.id, tarde), cuenta(delMes, j.id, falta), cuenta(hasta, j.id, falta)];
      const valores = datosFila.flatMap(([n, de]) => [n, de ? n / de : 0]);
      TIPOS.forEach(([clave]) => valores.push(cuenta(hasta, j.id, a => a.estado === 'FALTA' && (a.razon === clave || (clave === 'OTRO' && a.razon && !A.motivos[a.razon])))[0]));
      datosFila.forEach(([n, de], g) => { sumas[g * 2] += n; sumas[g * 2 + 1] += de; });
      valores.slice(8).forEach((v, i) => { sumas[8 + i] += v; });
      celdas.push([r + 2 + k, 0, corto(j), caja({ centro: false })]);
      pon(r + 2 + k, valores);
    });
    const fTot = r + 2 + jugadores.length;
    celdas.push([fTot, 0, 'TOTALES', caja({ centro: false })]);
    pon(fTot, sumas.map((v, i) => (i < 8 && i % 2 ? (v ? sumas[i - 1] / v : 0) : v)));

    return { nombre: prefijo ? `Asistencia ${nombreMes(mes)}` : conMayuscula(nombreMes(mes)), que: `Asistencia a los entrenos de ${nombreMes(mes)} (temporada ${temporada}), con la leyenda de colores`,
      privada: true, libre: true, filas: jugadores, celdas, unir, altos, anchos: { 0: 25.7 }, ancho: 5, congelar: [3, 1] };
  });
}

/** Cambia las hojas pedidas que tienen plantilla por las suyas. Si no sale ninguna (sin datos), se queda la estándar. */
export function aMedida(pedidas) {
  const pide = n => pedidas.some(h => h.nombre === n);
  const prefijo = pide('Multas') && pide('Asistencia a entrenos'); // las dos tienen una hoja por mes: que no se llamen igual
  const propias = { Multas: () => multasPorMes(prefijo), 'Multas por persona': () => [recaudacion()], 'Asistencia a entrenos': () => (entrenos.cargado ? asistenciaPorMes(prefijo) : []) };
  return pedidas.flatMap(h => {
    const salen = propias[h.nombre]?.() ?? [];
    return salen.some(x => x.filas.length) ? salen : [h];
  });
}
