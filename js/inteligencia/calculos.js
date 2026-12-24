// Inteligencia deportiva: qué dicen los datos del equipo (sin DOM). Se ajusta en INTELIGENCIA (js/config.js).
// Regla de todo el fichero: si no hay partidos bastantes o la diferencia es pequeña, no se saca ninguna conclusión.
import { INTELIGENCIA as I } from '../config.js';
import { jugados, balance, resultado, estadisticas, deLiga, partidosTemporada, participacionesDe, esPortero } from '../calculos.js';
import { conApuntes } from '../insights.js';
import { aFecha, diaISO } from '../ui.js';

export const PUNTOS = { V: 3, E: 1, D: 0 };
export const puntosDe = p => PUNTOS[resultado(p)];
export const sumar = (l, f) => l.reduce((t, x) => t + f(x), 0);
export const media = (l, f) => (l.length ? sumar(l, f) / l.length : 0);
const puntosCon = (gf, gc) => (gf > gc ? 3 : gf === gc ? 1 : 0);

/** Los partidos de liga ya jugados de la temporada elegida, por fecha. */
export const nuestros = e => jugados(deLiga(partidosTemporada(e)));

// ---- El grupo -------------------------------------------------------------------------
/**
 * Los partidos de todo el grupo con `hecho` (ya cuenta) y `fijo` (tiene resultado: jugado o adjudicado de antemano).
 * La RFFM adjudica por adelantado los de un equipo retirado: no cuentan hasta su fecha, pero ya no pueden cambiar.
 */
export function partidosGrupo(e) {
  const hoy = diaISO();
  return e.partidos_liga.filter(p => p.temporada === e.temporada).map(p => {
    const fijo = p.goles_local != null && p.goles_visitante != null;
    return { ...p, fijo, hecho: fijo && !!p.fecha && p.fecha <= hoy };
  });
}

/** Lo que hace cada equipo de la tabla, sacado de los resultados del grupo: Map de código a sus cuentas por partido. */
function perfiles(grupo, tabla) {
  const alta = new Set(tabla.slice(0, I.zonaAlta).map(f => f.rffm_equipo));
  return new Map(tabla.map(({ rffm_equipo: k }) => {
    const suyos = grupo.filter(p => p.hecho && (p.rffm_local === k || p.rffm_visitante === k)).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(p => {
      const casa = p.rffm_local === k, gf = casa ? p.goles_local : p.goles_visitante, gc = casa ? p.goles_visitante : p.goles_local;
      return { casa, gf, gc, rival: casa ? p.rffm_visitante : p.rffm_local, puntos: puntosCon(gf, gc) };
    });
    const parte = (l, f) => (l.length >= I.muestra ? media(l, f) : null), puntos = x => x.puntos;
    return [k, {
      n: suyos.length, puntos: parte(suyos, puntos),
      ataque: parte(suyos, x => x.gf), defensa: parte(suyos, x => x.gc),
      casa: parte(suyos.filter(x => x.casa), puntos), fuera: parte(suyos.filter(x => !x.casa), puntos),
      cero: parte(suyos, x => (x.gc === 0 ? 100 : 0)), seco: parte(suyos, x => (x.gf === 0 ? 100 : 0)),
      alta: parte(suyos.filter(x => alta.has(x.rival)), puntos), resto: parte(suyos.filter(x => !alta.has(x.rival)), puntos),
      igualados: parte(suyos.filter(x => Math.abs(x.gf - x.gc) <= 1), puntos), forma: suyos.length > I.tendencia ? media(suyos.slice(-I.tendencia), puntos) : null,
    }];
  }));
}

// clave: [nombre, unidad, menos es mejor]
const FACETAS = {
  ataque: ['Ataque', 'goles por partido'], defensa: ['Defensa', 'goles encajados por partido', true],
  casa: ['En casa', 'puntos por partido'], fuera: ['Fuera de casa', 'puntos por partido'],
  cero: ['Porterías a cero', '% de los partidos'], seco: ['Partidos sin marcar', '% de los partidos', true],
  alta: ['Contra los de arriba', 'puntos por partido'], resto: ['Contra los demás', 'puntos por partido'],
  igualados: ['Partidos igualados', 'puntos por partido'], forma: ['Momento de forma', 'puntos por partido'],
};
/** Nuestro puesto en el grupo en cada faceta: [{ k, texto, unidad, valor, media, puesto, de, parte }]. `parte`: 1 el mejor, 0 el último. */
export function facetas(e, tabla, mio) {
  if (!mio || tabla.length < 6) return [];
  const todos = perfiles(partidosGrupo(e), tabla), yo = todos.get(mio.rffm_equipo);
  return Object.entries(FACETAS).flatMap(([k, [texto, unidad, menos]]) => {
    const con = [...todos.values()].filter(x => x[k] != null), v = yo?.[k];
    if (v == null || con.length < tabla.length / 2) return [];
    const puesto = 1 + con.filter(x => (menos ? x[k] < v - 1e-9 : x[k] > v + 1e-9)).length;
    return [{ k, texto, unidad, valor: v, media: media(con, x => x[k]), puesto, de: con.length, parte: 1 - (puesto - 1) / (con.length - 1) }];
  });
}
/** Fortalezas: el primer tercio del grupo. Debilidades: el último. Lo de en medio no es ni una cosa ni la otra. */
export function balanceFacetas(fs) {
  const fuertes = fs.filter(f => f.puesto <= Math.ceil(f.de / 3)).sort((a, b) => b.parte - a.parte);
  const flojas = fs.filter(f => f.puesto > f.de - Math.ceil(f.de / 3)).sort((a, b) => a.parte - b.parte);
  return { fuertes, flojas, medias: fs.filter(f => !fuertes.includes(f) && !flojas.includes(f)) };
}

// ---- Evolución y tendencia ----------------------------------------------------------------
export const METRICAS = {
  puntos: ['Puntos', 'puntos', puntosDe], favor: ['Goles a favor', 'goles a favor', p => p.goles_favor], contra: ['Goles en contra', 'goles en contra', p => p.goles_contra],
};
/** Media móvil: en cada partido, la de los últimos INTELIGENCIA.ventana. Empieza cuando ya hay bastantes. */
export function evolucion(ps, metrica) {
  const f = METRICAS[metrica][2], n = I.ventana;
  return ps.slice(n - 1).map((p, i) => ({ partido: p, valor: media(ps.slice(i, i + n), f) }));
}
/** Los últimos partidos frente a los anteriores: [{ texto, antes, ahora, mejor }], o null si no hay bastantes. `mejor`: 1, -1 o 0 si casi no cambia. */
export function tendencia(e, ps) {
  const n = I.tendencia, ahora = ps.slice(-n), antes = ps.slice(0, -n);
  if (ahora.length < n || antes.length < I.muestra) return null;
  const linea = (texto, f, { menos = false, umbral = .25, max = 3, uni = '' } = {}) => {
    const a = media(antes, f), b = media(ahora, f), d = (b - a) * (menos ? -1 : 1);
    return { texto, antes: a, ahora: b, uni, max: Math.max(max, a, b), mejor: Math.abs(d) < umbral ? 0 : Math.sign(d) };
  };
  const filas = [linea('Puntos por partido', puntosDe, { umbral: I.umbralPuntos }), linea('Goles a favor', p => p.goles_favor), linea('Goles en contra', p => p.goles_contra, { menos: true }),
    linea('Porterías a cero', p => (p.goles_contra === 0 ? 100 : 0), { umbral: 15, max: 100, uni: ' %' })];
  const apuntes = new Map(conApuntes(e, ps).filter(x => x.tiros).map(x => [x.partido.id, x])), con = l => l.filter(p => apuntes.has(p.id));
  if (con(ahora).length >= I.muestra && con(antes).length >= I.muestra) {
    const a = media(con(antes), p => apuntes.get(p.id).disparos), b = media(con(ahora), p => apuntes.get(p.id).disparos);
    filas.push({ texto: 'Disparos a puerta', antes: a, ahora: b, uni: '', max: Math.max(a, b, 1), mejor: Math.abs(b - a) < 1 ? 0 : Math.sign(b - a) });
  }
  return { n, antes: antes.length, filas, desde: ahora[0], hasta: ahora.at(-1) };
}
/** Quién gana y quién pierde minutos en los últimos partidos: { suben, bajan }, con la media de minutos de antes y de ahora. */
export function minutosEnMarcha(e, ps) {
  const con = ps.filter(p => participacionesDe(e, p.id).length), n = I.tendencia;
  if (con.length < n + I.muestra) return { suben: [], bajan: [] };
  const min = (j, l) => media(l, p => e.participaciones.find(x => x.partido_id === p.id && x.jugador_id === j.id)?.minutos ?? 0);
  const todos = e.jugadores.filter(j => j.activo).map(j => ({ jugador: j, antes: min(j, con.slice(0, -n)), ahora: min(j, con.slice(-n)) })).map(x => ({ ...x, d: x.ahora - x.antes }));
  const orden = todos.filter(x => Math.abs(x.d) >= I.cambioMinutos).sort((a, b) => b.d - a.d);
  return { suben: orden.filter(x => x.d > 0).slice(0, 3), bajan: orden.filter(x => x.d < 0).reverse().slice(0, 3) };
}

// ---- Los más determinantes ------------------------------------------------------------------
/**
 * Índice de 0 a 100 de cada jugador, con los pesos de INTELIGENCIA.determinantes. Cada parte se mide frente al mejor del equipo:
 *   gol        goles y asistencias
 *   decisivos  puntos que se habrían perdido sin sus goles
 *   efecto     cuántos puntos más suma el equipo con él en el campo; con pocos partidos se acerca a cero
 *   minutos    los que ha jugado
 *   solidez    porteros y defensas: partidos sin encajar con él en el campo
 */
export function determinantes(e, ps) {
  const r = ps.filter(p => participacionesDe(e, p.id).length);
  if (r.length < I.muestra) return [];
  const base = media(r, puntosDe), de = new Map(r.map(p => [p.id, p]));
  const filas = estadisticas(e, r).filter(f => f.jugador && f.minutos > 0).map(f => {
    const suyas = e.participaciones.filter(x => x.jugador_id === f.jugador.id && x.convocado && de.has(x.partido_id) && x.minutos > 0);
    const con = suyas.map(x => de.get(x.partido_id)), atras = esPortero(f.jugador) || f.jugador.posicion === 'DEF';
    const decisivos = sumar(suyas, x => { const p = de.get(x.partido_id); return puntosDe(p) - puntosCon(p.goles_favor - x.goles, p.goles_contra); });
    const k = I.determinantes.prudencia, efecto = (sumar(con, puntosDe) + k * base) / (con.length + k) - base;
    const limpios = suyas.filter(x => x.minutos >= 45 && de.get(x.partido_id).goles_contra === 0).length;
    return { ...f, decisivos, efecto, limpios, partes: { gol: f.goles + f.asistencias, decisivos, efecto: Math.max(0, efecto), minutos: f.minutos, solidez: atras ? limpios : 0 } };
  });
  const pesos = Object.entries(I.determinantes.pesos), tope = Object.fromEntries(pesos.map(([k]) => [k, Math.max(...filas.map(f => f.partes[k]), 0)]));
  // Una parte sin datos (nadie marca, nadie da asistencias) no resta: su peso se reparte entre las demás.
  const suma = sumar(pesos.filter(([k]) => tope[k] > 0), ([, v]) => v);
  return filas.map(f => {
    const trozos = pesos.map(([k, v]) => [k, tope[k] > 0 ? f.partes[k] / tope[k] * v / suma * 100 : 0]);
    return { ...f, trozos, indice: Math.round(sumar(trozos, ([, v]) => v)) };
  }).sort((a, b) => b.indice - a.indice || b.minutos - a.minutos);
}

// ---- Primera y segunda vuelta ------------------------------------------------------------------
/** Las dos vueltas: sus cuentas y, rival a rival, los dos partidos. `mitad`: la última jornada de la primera. */
export function vueltas(e) {
  const todos = deLiga(partidosTemporada(e)).filter(p => p.jornada), mitad = Math.floor(Math.max(0, ...todos.map(p => p.jornada)) / 2);
  if (!mitad) return null;
  const hechos = new Set(jugados(todos).map(p => p.id));
  const cuenta = l => { const j = l.filter(p => hechos.has(p.id)); return { n: l.length, pj: j.length, b: balance(j), puntos: media(j, puntosDe), favor: media(j, p => p.goles_favor), contra: media(j, p => p.goles_contra) }; };
  const ida = todos.filter(p => p.jornada <= mitad), vuelta = todos.filter(p => p.jornada > mitad);
  const pareja = p => vuelta.find(x => (p.rffm_rival != null ? x.rffm_rival === p.rffm_rival : x.rival === p.rival));
  return { mitad, primera: cuenta(ida), segunda: cuenta(vuelta), empieza: vuelta[0], hechos,
    espejo: ida.map(p => ({ ida: p, vuelta: pareja(p) })) };
}

/** Lo que queda de liga: los puntos por partido de los rivales pendientes, y si es más o menos difícil que el del resto del grupo. */
export function porDelante(e, tabla, mio) {
  if (!mio || tabla.length < 6) return null;
  const fuerza = new Map(tabla.map(f => [f.rffm_equipo, f.pj ? f.puntos / f.pj : null])), grupo = partidosGrupo(e).filter(p => !p.fijo);
  const de = k => grupo.filter(p => p.rffm_local === k || p.rffm_visitante === k).map(p => (p.rffm_local === k ? p.rffm_visitante : p.rffm_local)).map(r => fuerza.get(r)).filter(v => v != null);
  const mios = de(mio.rffm_equipo);
  if (!mios.length) return null;
  const v = media(mios, x => x), todos = tabla.map(f => de(f.rffm_equipo)).filter(l => l.length).map(l => media(l, x => x));
  return { n: mios.length, media: v, grupo: media(todos, x => x), puesto: 1 + todos.filter(x => x > v + 1e-9).length, de: todos.length };
}

// ---- El ADN: qué pasa dentro de los partidos ------------------------------------------------------
/**
 * Los partidos de los que se sabe el minuto de todos los goles. Los que no cuadran con el marcador se quedan fuera.
 * Cada uno: { partido, goles, primero, delante, detras, minutos: { gana, empata, pierde } }.
 *   primero: true si marcamos antes, false si ellos, null si nadie o si los dos primeros goles son del mismo minuto.
 *   delante, detras: si en algún momento ganábamos o perdíamos.
 */
export function cronicas(e, ps) {
  if (!e.goles_partido?.length) return []; // aún no han llegado: un 0-0 suelto no dice nada
  const de = new Map();
  (e.goles_partido ?? []).forEach(g => de.set(g.partido_id, [...(de.get(g.partido_id) ?? []), g]));
  return ps.flatMap(p => {
    const goles = (de.get(p.id) ?? []).sort((a, b) => a.minuto - b.minuto || a.orden - b.orden), favor = goles.filter(g => g.a_favor).length;
    if (favor !== p.goles_favor || goles.length - favor !== p.goles_contra) return [];
    const minutos = { gana: 0, empata: 0, pierde: 0 };
    let d = 0, desde = 0, delante = false, detras = false;
    // Los goles de un mismo minuto se cuentan juntos: el acta no dice cuál fue antes.
    for (const m of [...new Set(goles.map(g => Math.min(g.minuto, 90)))]) {
      minutos[d > 0 ? 'gana' : d < 0 ? 'pierde' : 'empata'] += m - desde;
      desde = m;
      goles.filter(g => Math.min(g.minuto, 90) === m).forEach(g => { d += g.a_favor ? 1 : -1; });
      delante ||= d > 0; detras ||= d < 0;
    }
    minutos[d > 0 ? 'gana' : d < 0 ? 'pierde' : 'empata'] += 90 - desde;
    const [a, b] = goles, primero = !a || (b && b.minuto === a.minuto && b.a_favor !== a.a_favor) ? null : a.a_favor;
    return [{ partido: p, goles, primero, delante, detras, minutos }];
  });
}
const suResultado = l => { const ps = l.map(c => c.partido); return { n: ps.length, ...balance(ps), puntos: media(ps, puntosDe) }; };

/** Goles a favor y en contra en cada tramo del partido (INTELIGENCIA.tramos) y en cada parte. */
export function porTramos(cs) {
  const goles = cs.flatMap(c => c.goles), cuenta = (a, b, favor) => goles.filter(g => g.a_favor === favor && g.minuto > a && (g.minuto <= b || b >= 90)).length;
  const tramos = I.tramos.map((hasta, i) => { const desde = I.tramos[i - 1] ?? 0; return { desde: desde + 1, hasta, favor: cuenta(i ? desde : -1, hasta, true), contra: cuenta(i ? desde : -1, hasta, false) }; });
  return { tramos, favor: [cuenta(-1, 45, true), cuenta(45, 90, true)], contra: [cuenta(-1, 45, false), cuenta(45, 90, false)] };
}

/** Qué pasa según cómo va el marcador. */
export function marcador(cs) {
  const m = { gana: sumar(cs, c => c.minutos.gana), empata: sumar(cs, c => c.minutos.empata), pierde: sumar(cs, c => c.minutos.pierde) }, total = m.gana + m.empata + m.pierde || 1;
  return { delante: suResultado(cs.filter(c => c.delante)), detras: suResultado(cs.filter(c => c.detras)),
    primero: suResultado(cs.filter(c => c.primero === true)), segundo: suResultado(cs.filter(c => c.primero === false)),
    minutos: { gana: m.gana / total, empata: m.empata / total, pierde: m.pierde / total } };
}
/** Contra los primeros de la tabla de hoy, los de en medio y los últimos. */
export function porZonas(ps, tabla, mio) {
  const otros = tabla.filter(f => f !== mio), n = Math.min(I.zonaAlta, Math.floor((otros.length - 1) / 2));
  const lado = (texto, fs) => { const s = new Set(fs.map(f => f.equipo)), l = ps.filter(p => s.has(p.rival)); return { texto, equipos: fs.length, pj: l.length, b: balance(l), puntos: media(l, puntosDe), favor: media(l, p => p.goles_favor), contra: media(l, p => p.goles_contra) }; };
  return { n, zonas: [lado('Zona alta', otros.slice(0, n)), lado('Zona media', otros.slice(n, -n)), lado('Zona baja', otros.slice(-n))] };
}

/** Con cuál de los dos lados se queda la respuesta: 1, -1, 0 (parecidos) o null (faltan datos). */
export const decidir = (a, b, umbral, hay = true) => (!hay ? null : Math.abs(a - b) < umbral ? 0 : a > b ? 1 : -1);
/** Lo mismo con dos cuentas de goles: hacen falta bastantes y que un lado saque ventaja clara. */
export const decidirGoles = ([a, b]) => (a + b < I.golesMinimos ? null : Math.max(a, b) / (a + b) < I.ventajaGoles ? 0 : a > b ? 1 : -1);

/** Los rasgos de la hélice: { izq, der, a, b, uni, va }, con `a` y `b` las cifras de cada lado y `va` quién manda (1, -1, 0 o null). */
export function rasgos(e, ps, tabla, mio) {
  const cs = cronicas(e, ps), t = porTramos(cs), m = marcador(cs), z = porZonas(ps, tabla, mio), fs = facetas(e, tabla, mio);
  const casa = ps.filter(p => p.local_visitante === 'LOCAL'), fuera = ps.filter(p => p.local_visitante === 'VISITANTE');
  const ataque = fs.find(f => f.k === 'ataque'), defensa = fs.find(f => f.k === 'defensa'), [alta, ...resto] = z.zonas, demas = resto.flatMap(x => x);
  const pResto = demas.reduce((s, x) => s + x.pj, 0), mResto = pResto ? sumar(demas, x => x.puntos * x.pj) / pResto : 0;
  const puntos = (a, b, n, k) => decidir(a, b, I.umbralPuntos, n >= I.muestra && k >= I.muestra);
  return [
    defensa && ataque && { k: 'estilo', izq: 'Defiende', der: 'Ataca', a: `${defensa.puesto}.º`, b: `${ataque.puesto}.º`, uni: ['del grupo', 'del grupo'], pa: defensa.parte, pb: ataque.parte, va: decidir(defensa.parte, ataque.parte, .2) },
    casa.length && fuera.length && { k: 'campo', izq: 'En casa', der: 'Fuera', a: media(casa, puntosDe), b: media(fuera, puntosDe), uni: ['punto', 'puntos'], va: puntos(media(casa, puntosDe), media(fuera, puntosDe), casa.length, fuera.length) },
    { k: 'marca', izq: 'Marca en la 1.ª', der: 'Marca en la 2.ª', a: t.favor[0], b: t.favor[1], uni: ['gol', 'goles'], va: decidirGoles(t.favor) },
    { k: 'encaja', izq: 'Encaja en la 1.ª', der: 'Encaja en la 2.ª', a: t.contra[0], b: t.contra[1], uni: ['gol', 'goles'], va: decidirGoles(t.contra) },
    { k: 'golpea', izq: 'Golpea primero', der: 'Va a remolque', a: m.primero.n, b: m.segundo.n, uni: ['vez', 'veces'], va: m.primero.n + m.segundo.n < I.golesMinimos ? null : decidirGoles([m.primero.n, m.segundo.n]) },
    alta.pj && pResto && { k: 'zona', izq: 'Con los de arriba', der: 'Con el resto', a: alta.puntos, b: mResto, uni: ['punto', 'puntos'], va: puntos(alta.puntos, mResto, alta.pj, pResto) },
  ].filter(Boolean).filter(r => !['marca', 'encaja', 'golpea'].includes(r.k) || cs.length);
}
/** Qué tipo de equipo somos: una clave de INTELIGENCIA.identidades. */
export function identidad(fs, tramos) {
  const f = k => fs.find(x => x.k === k), alto = x => x && x.puesto <= Math.ceil(x.de / 3), bajo = x => x && x.puesto > x.de - Math.ceil(x.de / 3);
  const a = f('ataque'), d = f('defensa');
  if (!a || !d) return null;
  if (alto(a) && alto(d)) return 'COMPLETO';
  if (alto(d)) return 'CERROJO';
  if (alto(a)) return 'VENDAVAL';
  if (bajo(a) && bajo(d)) return 'OBRAS';
  return decidirGoles(tramos.favor) === -1 ? 'FONDISTA' : decidirGoles(tramos.favor) === 1 ? 'MADRUGADOR' : 'EQUILIBRIO';
}

/** Lo que suele pasar inadvertido: frases que solo salen si los datos las sostienen. [{ cifra, titulo, detalle, puntos }]. */
export function patrones(cs, ps) {
  const salen = [], poner = (cifra, titulo, detalle, cumple) => salen.push({ cifra, titulo, detalle, puntos: cumple && ps.map(cumple) });
  const v = ps.filter(p => resultado(p) === 'V'), minima = v.filter(p => p.goles_favor - p.goles_contra === 1);
  if (v.length >= I.muestra && minima.length / v.length >= .5) poner(`${minima.length} de ${v.length}`, 'Victorias por la mínima', 'Ganamos por poco: cada gol y cada parada valen puntos.', p => minima.includes(p));
  const cero = ps.filter(p => p.goles_contra === 0);
  if (cero.length >= I.muestra) poner(`${sumar(cero, puntosDe)}`, `Puntos en los ${cero.length} partidos sin encajar`, `De ${sumar(ps, puntosDe)} en total. En los demás sumamos ${sumar(ps, puntosDe) - sumar(cero, puntosDe)}.`, p => p.goles_contra === 0);
  const empates = ps.filter(p => resultado(p) === 'E');
  if (cs.length >= I.muestra) {
    const pronto = cs.filter(c => c.goles.some(g => g.a_favor && g.minuto <= 15)), ids = new Set(pronto.map(c => c.partido.id));
    if (pronto.length >= 2) poner(pronto.length, 'Partidos con gol nuestro antes del 15', `En ellos sumamos ${sumar(pronto, c => puntosDe(c.partido))} de ${pronto.length * 3} puntos.`, p => ids.has(p.id));
    // Puntos que cambiaron de manos desde el minuto 76.
    const movidos = cs.map(c => { const antes = c.goles.filter(g => g.minuto <= 75), f = antes.filter(g => g.a_favor).length; return { c, d: puntosDe(c.partido) - puntosCon(f, antes.length - f) }; }).filter(x => x.d);
    const gana = sumar(movidos.filter(x => x.d > 0), x => x.d), pierde = -sumar(movidos.filter(x => x.d < 0), x => x.d), tarde = new Set(movidos.map(x => x.c.partido.id));
    if (movidos.length >= 2) poner(`+${gana} −${pierde}`, 'Puntos en el último cuarto de hora', `En ${movidos.length} partidos el resultado cambió desde el minuto 76: ganamos ${gana} y se nos fueron ${pierde}.`, p => tarde.has(p.id));
    const penas = cs.flatMap(c => c.goles).filter(g => g.a_favor && g.tipo === 'PENALTI').length, total = cs.flatMap(c => c.goles).filter(g => g.a_favor).length;
    if (total >= I.golesMinimos && penas / total >= .25) poner(`${penas} de ${total}`, 'Goles de penalti', 'Una parte grande de nuestros goles sale del punto de penalti.');
  }
  if (empates.length >= I.muestra) poner(empates.length, 'Empates', `Dos puntos que se quedan en cada uno: ${empates.length * 2} en total.`, p => resultado(p) === 'E');
  return salen;
}

