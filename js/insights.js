// Lo que cuentan los datos: cálculos y titulares de la vista Datos (sin DOM).
// Cada titular solo aparece si los datos lo sostienen, así que cambian con la temporada.
import { jugados, balance, resultado, estadisticas, participacionesDe } from './calculos.js';
import { alias, plural } from './ui.js';

const PUNTOS = { V: 3, E: 1, D: 0 };
export const puntosDe = p => PUNTOS[resultado(p)];
const sumar = (l, f) => l.reduce((t, x) => t + f(x), 0);
const media = (l, f) => (l.length ? sumar(l, f) / l.length : 0);
export const decimal = (n, max = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: max });
const porciento = (a, b) => `${Math.round(a / b * 100)} %`;
const jornada = p => (p.jornada ? `J${p.jornada}` : 'el último');

/** Puntos acumulados tras cada partido. */
export function acumulado(ps) {
  let t = 0;
  return jugados(ps).map(p => ({ partido: p, total: t += puntosDe(p) }));
}

/** Todo por partido, para poder comparar en casa con fuera. */
export function casaFuera(ps) {
  const lado = d => {
    const l = jugados(ps).filter(p => p.local_visitante === d);
    return { pj: l.length, b: balance(l), puntos: media(l, puntosDe), favor: media(l, p => p.goles_favor), contra: media(l, p => p.goles_contra) };
  };
  return [lado('LOCAL'), lado('VISITANTE')];
}

const MUESTRA = 3; // partidos mínimos en cada lado para comparar
/** Puntos por partido cuando es titular y cuando no, de quien más suma a quien menos. */
export function conYSin(e, ps) {
  const r = jugados(ps).filter(p => participacionesDe(e, p.id).length);
  return estadisticas(e, r).map(({ jugador }) => {
    const titular = new Set(e.participaciones.filter(x => x.jugador_id === jugador?.id && x.titular && x.convocado).map(x => x.partido_id));
    const con = r.filter(p => titular.has(p.id)), sin = r.filter(p => !titular.has(p.id));
    return { jugador, con: media(con, puntosDe), sin: media(sin, puntosDe), n: con.length, m: sin.length };
  }).filter(f => f.jugador && f.n >= MUESTRA && f.m >= MUESTRA)
    .map(f => ({ ...f, efecto: f.con - f.sin })).sort((a, b) => b.efecto - a.efecto);
}

/** Filas jugador × partido con los minutos, de más a menos utilizado. */
export function matriz(e, ps) {
  const r = jugados(ps).filter(p => participacionesDe(e, p.id).length);
  return { partidos: r, filas: estadisticas(e, r).filter(s => s.jugador && s.minutos > 0).sort((a, b) => b.minutos - a.minutos)
    .map(s => ({ ...s, celdas: r.map(p => e.participaciones.find(x => x.partido_id === p.id && x.jugador_id === s.jugador.id && x.convocado) ?? null) })) };
}

/** Racha más larga de partidos seguidos que cumplen algo: { n, desde, hasta, viva }. */
function mejorRacha(r, cumple) {
  let mejor = { n: 0 }, n = 0;
  r.forEach((p, i) => {
    n = cumple(p) ? n + 1 : 0;
    if (n && n >= mejor.n) mejor = { n, desde: r[i - n + 1], hasta: p, viva: i === r.length - 1 };
  });
  return mejor;
}

/** Puesto en el grupo (1 = mejor) según un valor por partido, y si lo comparte. */
function puestoEn(tabla, mio, valor) {
  const v = valor(mio);
  return { puesto: 1 + tabla.filter(f => valor(f) > v + 1e-9).length, empate: tabla.some(f => f !== mio && Math.abs(valor(f) - v) < 1e-9) };
}

// Cada titular: cifra + frase + detalle, con un gráfico pequeño:
//   puntos: [bool] por partido · parte: 0-1 · puesto: [puesto, de cuántos]
export function titularesEquipo(ps, tabla, mio) {
  const r = jugados(ps), b = balance(ps), lista = [];
  if (r.length < 3) return lista;
  const poner = (peso, cifra, titulo, detalle, grafico) => lista.push({ peso, cifra, titulo, detalle, ...grafico });
  const marcando = r.filter(p => p.goles_favor > 0);
  if (marcando.length >= 3 && marcando.every(p => resultado(p) !== 'D')) {
    poner(95, `${marcando.length} de ${marcando.length}`, 'Si marcamos, no perdemos', `${plural(marcando.filter(p => resultado(p) === 'V').length, 'victoria')} y ${plural(marcando.filter(p => resultado(p) === 'E').length, 'empate')} en los partidos con gol.`, { puntos: r.map(p => p.goles_favor > 0) });
  }
  const invicto = mejorRacha(r, p => resultado(p) !== 'D'), seguidas = mejorRacha(r, p => resultado(p) === 'V');
  const tramo = x => `${x.viva ? 'Y sigue abierta' : 'La mejor racha del curso'}: de la ${jornada(x.desde)} a la ${jornada(x.hasta)}.`;
  const enRacha = (x, cumple) => ({ puntos: r.map(p => cumple(p) && p.fecha >= x.desde.fecha && p.fecha <= x.hasta.fecha) });
  if (invicto.n >= 4) poner(invicto.viva ? 100 : 80, invicto.n, 'Partidos seguidos sin perder', tramo(invicto), enRacha(invicto, () => true));
  else if (seguidas.n >= 2) poner(70, seguidas.n, 'Victorias seguidas', tramo(seguidas), enRacha(seguidas, () => true));
  const seco = mejorRacha(r, p => resultado(p) !== 'V');
  if (seco.viva && seco.n >= 3) poner(90, seco.n, 'Partidos sin ganar', `La última victoria queda ya antes de la ${jornada(seco.desde)}.`, enRacha(seco, () => true));
  if (mio?.pj && tabla.length > 4) {
    const n = tabla.filter(f => f.pj).length, grupo = tabla.filter(f => f.pj);
    const def = puestoEn(grupo, mio, f => -f.gc / f.pj), ata = puestoEn(grupo, mio, f => f.gf / f.pj);
    const compartido = x => (x.empate ? ', empatados' : '');
    if (def.puesto <= n / 3) poner(88, `${def.puesto}.ª`, `Defensa del grupo${compartido(def)}`, `${decimal(mio.gc / mio.pj)} goles encajados por partido. La media es ${decimal(media(grupo, f => f.gc / f.pj))}.`, { puesto: [def.puesto, n] });
    if (ata.puesto <= n / 3) poner(86, `${ata.puesto}.º`, `Ataque del grupo${compartido(ata)}`, `${decimal(mio.gf / mio.pj)} goles por partido. La media es ${decimal(media(grupo, f => f.gf / f.pj))}.`, { puesto: [ata.puesto, n] });
    else if (ata.puesto > n / 2) poner(84, `${ata.puesto}.º`, 'Ataque del grupo, aquí hay margen', `${decimal(mio.gf / mio.pj)} goles por partido. La media es ${decimal(media(grupo, f => f.gf / f.pj))}.`, { puesto: [ata.puesto, n] });
  }
  const fuera = sumar(r.filter(p => p.local_visitante === 'VISITANTE'), p => p.goles_favor);
  if (b.gf >= 6 && Math.max(fuera, b.gf - fuera) / b.gf >= .6) {
    const gana = Math.max(fuera, b.gf - fuera);
    poner(82, porciento(gana, b.gf), `De los goles llegan ${gana === fuera ? 'fuera' : 'en casa'}`, `${gana} de ${b.gf} en la temporada.`, { parte: gana / b.gf });
  }
  if (b.cero >= 2) poner(72, b.cero, 'Porterías a cero', `En ${porciento(b.cero, b.pj)} de los partidos nadie nos ha marcado.`, { puntos: r.map(p => p.goles_contra === 0) });
  if (b.d >= 2 && r.filter(p => resultado(p) === 'D').every(p => p.goles_contra - p.goles_favor === 1)) {
    poner(76, b.d, 'Derrotas, todas por un gol', 'Nadie nos ha ganado con claridad.', { puntos: r.map(p => resultado(p) === 'D') });
  }
  return lista.sort((x, y) => y.peso - x.peso);
}

export function titularesJugadores(e, ps) {
  const m = matriz(e, ps), lista = [];
  if (m.partidos.length < 3) return lista;
  const poner = (cifra, titulo, detalle, grafico) => lista.push({ cifra, titulo, detalle, ...grafico });
  const filas = m.filas, goles = sumar(filas, f => f.goles), minutos = sumar(filas, f => f.minutos);
  const goleadores = filas.filter(f => f.goles > 0), tope = Math.max(...filas.map(f => f.goles));
  if (goleadores.length >= 2) poner(goleadores.length, 'Goleadores distintos', tope * 2 < goles ? `El gol está repartido: nadie pasa de ${tope}.` : `El máximo goleador lleva ${tope} de ${goles}.`, { parte: goleadores.length / filas.length });
  const banquillo = sumar(filas, f => sumar(f.celdas.filter(c => c && !c.titular), c => c.goles));
  if (banquillo) poner(porciento(banquillo, goles), 'De los goles salen del banquillo', `${banquillo} de ${goles} los marcó un suplente.`, { parte: banquillo / goles });
  const once = filas.slice(0, 11);
  poner(porciento(sumar(once, f => f.minutos), minutos), 'De los minutos, para los 11 más usados', `${filas.length} jugadores han tenido minutos.`, { parte: sumar(once, f => f.minutos) / minutos });
  const top = filas[0];
  poner(porciento(top.minutos, m.partidos.length * 90), `${alias(top.jugador)}, el más fijo`, `${top.minutos} minutos en ${plural(top.partidos, 'partido')}.`, { parte: Math.min(top.minutos / (m.partidos.length * 90), 1), jugador: top.jugador });
  const onces = m.partidos.map((p, i) => new Set(filas.filter(f => f.celdas[i]?.titular).map(f => f.jugador.id)));
  const cambios = onces.slice(1).map((s, i) => [...s].filter(id => !onces[i].has(id)).length);
  if (cambios.length) poner(decimal(media(cambios, x => x)), 'Cambios en el once cada jornada', `Entre ${Math.min(...cambios)} y ${Math.max(...cambios)} caras nuevas respecto al partido anterior.`, { parte: media(cambios, x => x) / 11 });
  return lista;
}
