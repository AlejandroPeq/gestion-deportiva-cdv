// El simulador de la clasificación, sin DOM: la tabla con los resultados que se pongan y dónde acabaría cada uno.
import { INTELIGENCIA } from '../config.js';
import { partidosGrupo } from './calculos.js';

const S = INTELIGENCIA.simulador;
/**
 * Lo que no cambia mientras se juega. `tabla`: la clasificación oficial, que dice qué equipos siguen en la liga.
 * Un equipo retirado no está en ella: sus partidos no se simulan, pero sus resultados ya puestos cuentan para los demás.
 */
export function preparar(e, tabla) {
  const equipos = tabla.map(f => ({ k: f.rffm_equipo, nombre: f.equipo, escudo: f.escudo_url })), vivos = new Set(equipos.map(x => x.k));
  const partidos = partidosGrupo(e).filter(p => vivos.has(p.rffm_local) || vivos.has(p.rffm_visitante));
  // Siempre en el mismo orden, lleguen como lleguen: así los mismos resultados dan siempre el mismo final.
  const abiertos = partidos.filter(p => !p.fijo && vivos.has(p.rffm_local) && vivos.has(p.rffm_visitante))
    .sort((a, b) => a.jornada - b.jornada || a.rffm_local - b.rffm_local);
  const base = { equipos, vivos, partidos, abiertos, jornadas: [...new Set(abiertos.map(p => p.jornada))].sort((a, b) => a - b), ultima: Math.max(0, ...partidos.map(p => p.jornada)) };
  // Puntos que la federación quita o da fuera del campo: lo que le falta a la cuenta de los resultados.
  const cuenta = new Map(sumar(base, p => p.hecho && [p.goles_local, p.goles_visitante]).map(f => [f.k, f]));
  base.ajuste = new Map(tabla.map(f => { const c = cuenta.get(f.rffm_equipo); return [f.rffm_equipo, c && c.pj === f.pj ? f.puntos - c.puntos : 0]; }));
  base.jugadas = base.partidos.filter(p => p.hecho).reduce((m, p) => Math.max(m, p.jornada), 0);
  base.fuerza = fuerzas(base);
  return base;
}

function sumar(base, marcador) {
  const t = new Map(base.equipos.map(x => [x.k, { ...x, pj: 0, v: 0, e: 0, d: 0, gf: 0, gc: 0, puntos: base.ajuste?.get(x.k) ?? 0 }]));
  for (const p of base.partidos) {
    const r = marcador(p);
    if (!r) continue;
    const poner = (k, f, c) => { const x = t.get(k); if (!x) return; x.pj++; x.gf += f; x.gc += c; if (f > c) { x.v++; x.puntos += 3; } else if (f === c) { x.e++; x.puntos++; } else x.d++; };
    poner(p.rffm_local, r[0], r[1]); poner(p.rffm_visitante, r[1], r[0]);
  }
  return [...t.values()];
}

/** El marcador de cada partido con lo simulado: jugado, puesto a mano o, si `adjudicados`, también el que ya está dado de antemano. */
const marcadorCon = (puestos, hasta) => p => (p.hecho ? [p.goles_local, p.goles_visitante]
  : puestos.get(p.id) ?? (p.fijo && p.jornada <= hasta ? [p.goles_local, p.goles_visitante] : null));

const cociente = f => (f.pj ? f.puntos / f.pj : 0);
const porGoles = (a, b) => (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf || a.nombre.localeCompare(b.nombre, 'es');
/**
 * Ordena como la RFFM: puntos por partido mientras no todos han jugado los mismos (a igualdad de partidos es lo mismo que los puntos);
 * en un empate, los partidos entre ellos si ya se han jugado todos, y si no, la diferencia de goles y los goles.
 */
function ordenar(filas, base, marcador) {
  const grupos = new Map();
  filas.forEach(f => { const k = cociente(f).toFixed(6); grupos.set(k, [...(grupos.get(k) ?? []), f]); });
  return [...grupos].sort((a, b) => b[0] - a[0]).flatMap(([, g]) => {
    if (g.length < 2) return g;
    const ks = new Set(g.map(f => f.k)), entre = base.partidos.filter(p => ks.has(p.rffm_local) && ks.has(p.rffm_visitante)), hechos = entre.filter(marcador);
    if (hechos.length < entre.length || entre.length < g.length * (g.length - 1)) return g.sort(porGoles);
    const mini = new Map(sumar({ equipos: g, partidos: entre }, marcador).map(x => [x.k, x]));
    return g.sort((a, b) => { const x = mini.get(a.k), y = mini.get(b.k); return y.puntos - x.puntos || (y.gf - y.gc) - (x.gf - x.gc) || porGoles(a, b); });
  }).map((f, i) => ({ ...f, puesto: i + 1 }));
}
/** La tabla con los resultados puestos: Map de id de partido a [goles local, goles visitante]. */
export function clasificar(base, puestos = new Map(), hasta = Infinity) {
  const marcas = marcadorCon(puestos, ultimaPuesta(base, puestos)), m = p => (p.jornada <= hasta ? marcas(p) : null);
  return ordenar(sumar(base, m), base, m);
}
/** La última jornada que toca lo simulado; 0 si no hay nada puesto. */
export const ultimaPuesta = (base, puestos) => (puestos.size ? base.partidos.reduce((m, p) => (puestos.has(p.id) ? Math.max(m, p.jornada) : m), 0) : 0);
/** El puesto de un equipo tras cada jornada: [{ jornada, puesto, puntos, simulada }]. */
export function camino(base, puestos, k) {
  const fin = Math.max(base.jugadas, ultimaPuesta(base, puestos));
  return Array.from({ length: fin }, (_, i) => i + 1).map(j => { const f = clasificar(base, puestos, j).find(x => x.k === k); return { jornada: j, puesto: f.puesto, puntos: f.puntos, simulada: j > base.jugadas }; });
}

// ---- Lo que cabe esperar ----------------------------------------------------------------
/** Goles que se esperan de cada equipo, de sus resultados. Con pocos partidos se parecen a la media del grupo (`prudencia`). */
function fuerzas(base) {
  const hechos = base.partidos.filter(p => p.hecho), n = hechos.length || 1;
  const casa = Math.max(.3, hechos.reduce((t, p) => t + p.goles_local, 0) / n || 1.4), fuera = Math.max(.3, hechos.reduce((t, p) => t + p.goles_visitante, 0) / n || 1.1), media = (casa + fuera) / 2;
  const t = new Map(sumar(base, p => p.hecho && [p.goles_local, p.goles_visitante]).map(f => [f.k, {
    ataque: (f.gf + S.prudencia * media) / (f.pj + S.prudencia) / media, defensa: (f.gc + S.prudencia * media) / (f.pj + S.prudencia) / media }]));
  return { casa, fuera, t };
}
const poisson = l => { const r = []; let p = Math.exp(-l); for (let k = 0; k <= S.topeGoles; k++) { r.push(p); p *= l / (k + 1); } return r; };
const cache = new WeakMap();
/** Las probabilidades de un partido: { local, empate, visitante, marcador }. `marcador`: el más probable de lo que más se espera. */
export function prevision(base, p) {
  if (!cache.has(p)) {
    const { casa, fuera, t } = base.fuerza, l = t.get(p.rffm_local), v = t.get(p.rffm_visitante);
    const a = poisson(casa * l.ataque * v.defensa), b = poisson(fuera * v.ataque * l.defensa), r = { local: 0, empate: 0, visitante: 0, a, b }, mejor = { local: [0], empate: [0], visitante: [0] };
    a.forEach((x, i) => b.forEach((y, j) => { const k = i > j ? 'local' : i === j ? 'empate' : 'visitante', q = x * y; r[k] += q; if (q > mejor[k][0]) mejor[k] = [q, i, j]; }));
    const total = r.local + r.empate + r.visitante, gana = ['local', 'visitante', 'empate'].sort((x, y) => r[y] - r[x])[0];
    ['local', 'empate', 'visitante'].forEach(k => { r[k] /= total; });
    r.marcador = mejor[gana].slice(1);
    cache.set(p, r);
  }
  return cache.get(p);
}
const sacar = (dist, azar) => { let u = azar(), k = 0; while (k < dist.length - 1 && (u -= dist[k]) > 0) k++; return k; };
export const alAzar = (base, p, azar = Math.random) => { const r = prevision(base, p); return [sacar(r.a, azar), sacar(r.b, azar)]; };
/** Siempre los mismos números, para que el resultado no baile al repintar. */
const semilla = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/**
 * Juega muchas veces lo que falta, respetando lo que se haya puesto, y cuenta en qué puesto acaba el equipo.
 * { puestos: [parte de las veces en cada puesto], media, probable, puntos }. Los empates, por diferencia y goles.
 */
export function finales(base, puestos, k) {
  const azar = semilla(20260927), n = base.equipos.length, orden = new Map(base.equipos.map((x, i) => [x.k, i])), yo = orden.get(k);
  // De partida, todo lo que ya no puede cambiar: jugado, adjudicado y puesto a mano.
  const fijas = sumar(base, p => puestos.get(p.id) ?? (p.fijo ? [p.goles_local, p.goles_visitante] : null));
  const P0 = Float64Array.from(fijas, f => f.puntos), D0 = Float64Array.from(fijas, f => f.gf - f.gc), G0 = Float64Array.from(fijas, f => f.gf);
  const faltan = base.abiertos.filter(p => !puestos.has(p.id)).map(p => ({ l: orden.get(p.rffm_local), v: orden.get(p.rffm_visitante), ...prevision(base, p) }));
  const veces = new Array(n).fill(0), total = faltan.length ? S.partidas : 1;
  let puntos = 0;
  for (let i = 0; i < total; i++) {
    const P = P0.slice(), D = D0.slice(), G = G0.slice();
    for (const p of faltan) {
      const a = sacar(p.a, azar), b = sacar(p.b, azar);
      if (a > b) P[p.l] += 3; else if (a < b) P[p.v] += 3; else { P[p.l]++; P[p.v]++; }
      D[p.l] += a - b; D[p.v] += b - a; G[p.l] += a; G[p.v] += b;
    }
    let puesto = 0;
    for (let x = 0; x < n; x++) if (x !== yo && (P[x] - P[yo] || D[x] - D[yo] || G[x] - G[yo]) > 0) puesto++;
    veces[puesto]++; puntos += P[yo];
  }
  // Con todo puesto ya no hay nada que imaginar: manda la tabla, con el cara a cara.
  if (!faltan.length) { veces.fill(0); veces[clasificar(base, puestos).findIndex(f => f.k === k)] = 1; }
  const partes = veces.map(x => x / total);
  return { puestos: partes, media: partes.reduce((t, x, i) => t + x * (i + 1), 0), probable: 1 + partes.indexOf(Math.max(...partes)), puntos: puntos / total, faltan: faltan.length };
}
