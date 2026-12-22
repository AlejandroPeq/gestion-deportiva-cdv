// Lo que cuentan los datos: cálculos y titulares de la vista Datos (sin DOM).
// Cada titular solo aparece si los datos lo sostienen, así que cambian con la temporada.
import { jugados, balance, resultado, estadisticas, participacionesDe, expulsado, APUNTES } from './calculos.js';
import { alias, plural, dia } from './ui.js';

const PUNTOS = { V: 3, E: 1, D: 0 };
const puntosDe = p => PUNTOS[resultado(p)];
const sumar = (l, f) => l.reduce((t, x) => t + f(x), 0);
const media = (l, f) => (l.length ? sumar(l, f) / l.length : 0);
export const decimal = (n, max = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: max });
const porciento = (a, b) => `${Math.round(a / b * 100)} %`;
const jornada = p => (p.jornada ? `J${p.jornada}` : `del ${dia(p.fecha)}`);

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

// ---- Perfiles para la araña --------------------------------------------------------
/** Nuestro puesto en el grupo en seis facetas (1 = mejor), frente a otro equipo o al puesto medio. */
export function perfilGrupo(tabla, mio, otro) {
  const t = tabla.filter(f => f.pj);
  if (!mio?.pj || t.length < 4) return [];
  return [['Puntos', f => f.puntos / f.pj], ['Ataque', f => f.gf / f.pj], ['Diferencia', f => (f.gf - f.gc) / f.pj],
    ['Derrotas', f => -f.pp / f.pj], ['Defensa', f => -f.gc / f.pj], ['Victorias', f => f.pg / f.pj]].map(([texto, f]) => {
    const puesto = x => puestoEn(t, x, f).puesto, lejos = p => (t.length - p) / (t.length - 1);
    return { texto, valor: `${puesto(mio)}.º`, a: lejos(puesto(mio)), b: otro ? lejos(puesto(otro)) : .5 };
  });
}

// Lo que se compara de un jugador. En las últimas, menos es mejor.
const facetasJugador = (filas, puntos) => [['Minutos', f => f.minutos], ['Goles', f => f.goles], ['Asistencias', f => f.asistencias], ['Disparos', f => f.tiros],
    ['Titular', f => f.titular], ['Puntos', f => puntos(f)], ['Faltas', f => f.faltas], ['Partidos', f => f.partidos], ['Tarjetas', f => f.amarillas + f.rojas]]
  .map(([texto, f]) => ({ texto, f, max: Math.max(...filas.map(f)) })).filter(x => x.max > 0);

/** Seis facetas de un jugador, cada una respecto al mejor del equipo. `b`: otro jugador o, sin él, la media. */
export function perfilJugador(filas, a, b, puntos) {
  const facetas = facetasJugador(filas, puntos).slice(0, 6);
  if (facetas.length < 6) return [];
  const leer = n => decimal(n);
  return facetas.map(({ texto, f, max }) => {
    const otro = b ? f(b) : media(filas, f);
    return { texto, valor: b ? `${leer(f(a))}–${leer(otro)}` : leer(f(a)), a: f(a) / max, b: otro / max };
  });
}
/** Las mismas facetas y las que no caben en la araña, en cifras. `gana`: 'a', 'b' o '' si empatan. */
export const comparativaJugador = (filas, a, b, puntos) => facetasJugador(filas, puntos).map(({ texto, f, max }) => {
  const x = f(a), y = b ? f(b) : media(filas, f), menos = texto === 'Faltas' || texto === 'Tarjetas';
  const [va, vb] = [decimal(x), decimal(y)];
  return { texto, a: va, b: vb, mejor: menos ? decimal(Math.min(...filas.map(f))) : decimal(max), gana: va === vb ? '' : (x > y) !== menos ? 'a' : 'b' };
});
/** Puntos por partido del equipo con cada jugador en el campo. */
export function puntosCon(e, ps) {
  const r = jugados(ps);
  return f => media(r.filter(p => e.participaciones.some(x => x.partido_id === p.id && x.jugador_id === f.jugador.id && x.minutos > 0)), puntosDe);
}

/** Parejas que más puntos suman cuando salen juntas de titulares. */
export function parejas(e, ps) {
  const pares = new Map();
  jugados(ps).forEach(p => {
    const once = participacionesDe(e, p.id).filter(x => x.titular).map(x => x.jugador_id).sort();
    once.forEach((a, i) => once.slice(i + 1).forEach(b => {
      const k = `${a} ${b}`, v = pares.get(k) ?? { ids: [a, b], n: 0, puntos: 0 };
      v.n++; v.puntos += puntosDe(p); pares.set(k, v);
    }));
  });
  const todas = [...pares.values()], minimo = Math.max(MUESTRA, Math.ceil(Math.max(0, ...todas.map(x => x.n)) / 2));
  return todas.filter(x => x.n >= minimo).map(x => ({ ...x, media: x.puntos / x.n })).sort((a, b) => b.media - a.media || b.n - a.n);
}

/** Partidos en los que se apuntó algo a mano (sin contar asistencias), con sus sumas. Los demás no cuentan como cero. */
export function conApuntes(e, ps) {
  const propios = APUNTES.slice(1).map(a => a.campo);
  return jugados(ps).map(p => {
    const x = participacionesDe(e, p.id);
    return { partido: p, ...Object.fromEntries(propios.map(c => [c, sumar(x, f => f[c] ?? 0)])) };
  }).filter(x => propios.some(c => x[c] > 0)).map(x => ({ ...x, tiros: x.disparos + x.disparos_fuera }));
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

/** Las rachas del curso: la mejor y la que va abierta ahora, para cada condición. */
export function rachas(ps) {
  const r = jugados(ps);
  const abierta = cumple => { let n = 0; for (let i = r.length - 1; i >= 0 && cumple(r[i]); i--) n++; return n; };
  return [
    ['Sin perder', p => resultado(p) !== 'D'], ['Ganando', p => resultado(p) === 'V'],
    ['Marcando', p => p.goles_favor > 0], ['Sin encajar', p => p.goles_contra === 0],
  ].map(([texto, cumple]) => {
    const mejor = mejorRacha(r, cumple), fin = r.indexOf(mejor.hasta);
    return { texto, mejor, ahora: abierta(cumple), partidos: r.map((p, i) => ({ si: cumple(p), tramo: mejor.n > 0 && i > fin - mejor.n && i <= fin })) };
  });
}

/**
 * Puesto de cada equipo tras cada jornada, rehecho con los resultados del grupo
 * (partidos_liga). Solo cuentan partidos ya jugados: la RFFM adelanta los de un equipo
 * retirado. Desempata por puntos, diferencia y goles (la RFFM mira antes el cara a cara).
 */
export function puestosPorJornada(liga, hoy) {
  const hechos = liga.filter(p => p.goles_local != null && p.goles_visitante != null && p.fecha && p.fecha <= hoy);
  const t = new Map();
  liga.forEach(p => [[p.rffm_local, p.local], [p.rffm_visitante, p.visitante]].forEach(([k, nombre]) => t.has(k) || t.set(k, { nombre, puntos: 0, gf: 0, gc: 0, pj: 0 })));
  return [...new Set(hechos.map(p => p.jornada))].sort((a, b) => a - b).map(jornada => {
    hechos.filter(p => p.jornada === jornada).forEach(p => {
      const l = t.get(p.rffm_local), v = t.get(p.rffm_visitante), d = p.goles_local - p.goles_visitante;
      l.pj++; v.pj++; l.gf += p.goles_local; l.gc += p.goles_visitante; v.gf += p.goles_visitante; v.gc += p.goles_local;
      l.puntos += d > 0 ? 3 : d ? 0 : 1; v.puntos += d < 0 ? 3 : d ? 0 : 1;
    });
    const orden = [...t].map(([k, x]) => ({ rffm: k, ...x })).sort((a, b) => b.puntos - a.puntos || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf);
    return { jornada, tabla: orden.map((x, i) => ({ ...x, puesto: i + 1 })) };
  });
}

/** Nuestros partidos de liga contra la mitad de arriba y la de abajo de la tabla de hoy. */
export function contraQuien(ps, tabla, mio) {
  const otros = tabla.filter(f => f !== mio), corte = Math.ceil(otros.length / 2);
  const arriba = new Set(otros.slice(0, corte).map(f => f.equipo)), abajo = new Set(otros.slice(corte).map(f => f.equipo));
  const lado = nombres => {
    const l = jugados(ps).filter(p => p.competicion === 'LIGA' && nombres.has(p.rival));
    return { pj: l.length, b: balance(l), puntos: media(l, puntosDe), favor: media(l, p => p.goles_favor), contra: media(l, p => p.goles_contra) };
  };
  return { corte, arriba: lado(arriba), abajo: lado(abajo) };
}

/** Goles y asistencias de cada jugador, y cada cuántos minutos participa en un gol. */
export function participacionGol(e, ps) {
  return estadisticas(e, ps).filter(f => f.jugador && f.goles + f.asistencias > 0)
    .map(f => ({ ...f, total: f.goles + f.asistencias, cada: Math.round(f.minutos / (f.goles + f.asistencias)) }))
    .sort((a, b) => b.total - a.total || b.goles - a.goles || a.cada - b.cada);
}

/** Tarjetas de cada persona, jugadores y banquillo juntos, de más a menos. */
export function tarjetasPorPersona(e, ps) {
  const ids = new Set(jugados(ps).map(p => p.id));
  const jugadores = estadisticas(e, ps).filter(f => f.jugador && f.amarillas + f.rojas > 0)
    .map(f => ({ persona: f.jugador, amarillas: f.amarillas, rojas: f.rojas, partidos: f.partidos }));
  const llano = v => String(v ?? '').normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
  const banquillo = new Map();
  (e.tecnicos_partido ?? []).filter(t => ids.has(t.partido_id) && ((t.amarillas ?? 0) > 0 || t.roja)).forEach(t => {
    const m = (e.cuerpo_tecnico ?? []).find(c => (t.rffm_tecnico != null && c.rffm_codigo === t.rffm_tecnico) || llano(c.nombre) === llano(t.nombre));
    const k = m?.id ?? llano(t.nombre), x = banquillo.get(k) ?? { persona: m ? { ...m, esTecnico: true } : { nombre: t.nombre, esTecnico: true }, amarillas: 0, rojas: 0 };
    x.amarillas += t.amarillas ?? 0; x.rojas += expulsado(t) ? 1 : 0; banquillo.set(k, x);
  });
  return [...jugadores, ...banquillo.values()].sort((a, b) => b.rojas * 2 + b.amarillas - (a.rojas * 2 + a.amarillas) || b.rojas - a.rojas);
}

/** Cómo se reparte cada jugador los partidos jugados: titular, suplente o sin convocar. */
export function reparto(e, ps) {
  const n = jugados(ps).filter(p => participacionesDe(e, p.id).length).length;
  return { n, filas: estadisticas(e, ps).filter(f => f.jugador && f.convocatorias > 0)
    .map(f => ({ ...f, fuera: Math.max(n - f.convocatorias, 0), banquillo: f.suplente }))
    .sort((a, b) => b.titular - a.titular || b.convocatorias - a.convocatorias) };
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
  const apuntados = conApuntes(e, ps), disparos = sumar(apuntados, x => x.tiros), metidos = sumar(apuntados, x => x.partido.goles_favor);
  if (disparos && metidos) poner(decimal(disparos / metidos), 'Disparos para cada gol', `${disparos} disparos y ${plural(metidos, 'gol', 'goles')} en ${plural(apuntados.length, 'partido')} con datos.`, { parte: Math.min(metidos / disparos, 1) });
  const once = filas.slice(0, 11);
  poner(porciento(sumar(once, f => f.minutos), minutos), 'De los minutos, para los 11 más usados', `${filas.length} jugadores han tenido minutos.`, { parte: sumar(once, f => f.minutos) / minutos });
  const top = filas[0];
  poner(porciento(top.minutos, m.partidos.length * 90), `${alias(top.jugador)}, el más fijo`, `${top.minutos} minutos en ${plural(top.partidos, 'partido')}.`, { parte: Math.min(top.minutos / (m.partidos.length * 90), 1), jugador: top.jugador });
  const onces = m.partidos.map((p, i) => new Set(filas.filter(f => f.celdas[i]?.titular).map(f => f.jugador.id)));
  const cambios = onces.slice(1).map((s, i) => [...s].filter(id => !onces[i].has(id)).length);
  if (cambios.length) poner(decimal(media(cambios, x => x)), 'Cambios en el once cada jornada', `Entre ${Math.min(...cambios)} y ${Math.max(...cambios)} caras nuevas respecto al partido anterior.`, { parte: media(cambios, x => x) / 11 });
  return lista;
}
