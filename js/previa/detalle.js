// El detalle de la previa (sin DOM): lo que no cabe en la primera vista. Lo llama analizar() (js/previa/calculos.js).
// Regla: cada bloque sale solo si hay con qué. Sin partidos bastantes para comparar, se enseñan las cifras y no se concluye nada.
import { PREVIA as P, INTELIGENCIA as I } from '../config.js';
import { balance, expulsado } from '../calculos.js';
import { decimal } from '../insights.js';
import { puntosDe, sumar, media } from '../inteligencia/calculos.js';

const cuenta = l => ({ n: l.length, b: balance(l), puntos: media(l, puntosDe), suma: sumar(l, puntosDe), favor: media(l, p => p.goles_favor), contra: media(l, p => p.goles_contra), cero: l.filter(p => p.goles_contra === 0).length });

/** Cómo le va en su campo y fuera, y cuál de los dos toca. */
function sitios(ps, p) {
  const suyo = p.local_visitante === 'LOCAL' ? 'VISITANTE' : 'LOCAL';
  return ['LOCAL', 'VISITANTE'].map(k => ({ k, toca: k === suyo, ...cuenta(ps.filter(x => x.local_visitante === k)) }));
}

/** Contra los primeros de la tabla de hoy, los de en medio y los últimos. `nuestra`: la zona en la que estamos nosotros. */
function zonas(ps, tabla, k, nuestro) {
  const otros = tabla.filter(f => f.rffm_equipo !== k).map(f => f.rffm_equipo), n = Math.min(I.zonaAlta, Math.floor((otros.length - 1) / 2));
  if (n < 1) return [];
  return [['alta', otros.slice(0, n)], ['media', otros.slice(n, -n)], ['baja', otros.slice(-n)]].map(([z, l]) => ({ k: z, equipos: l.length, toca: l.includes(nuestro), ...cuenta(ps.filter(x => l.includes(x.rffm_rival))) }));
}

/** Los goles de cada parte, y cómo acaba según llega al descanso. Un partido cuenta si se sabe el minuto de todos sus goles. */
function partes(cs, tramos) {
  const van = { gana: [], empata: [], pierde: [] };
  for (const c of cs) {
    const d = sumar(c.goles.filter(g => g.minuto <= 45), g => (g.a_favor ? 1 : -1));
    van[d > 0 ? 'gana' : d < 0 ? 'pierde' : 'empata'].push(c.partido);
  }
  return { n: cs.length, favor: tramos.favor, contra: tramos.contra, descanso: Object.entries(van).map(([k, l]) => ({ k, n: l.length, b: balance(l) })) };
}

/** Un suplente que acaba el partido jugó desde que entró: de ahí sale el minuto. Si lo expulsan no se sabe, y no cuenta. */
const entrada = x => (!x.titular && x.minutos > 0 && !expulsado(x) ? 90 - x.minutos : null);
function cambios(filas, conActa, gente) {
  const de = new Map(gente.map(j => [j.id, j])), porPartido = conActa.map(p => filas.filter(x => x.partido_liga_id === p.id && !x.titular && x.minutos > 0)), con = porPartido.filter(l => l.length);
  if (!con.length) return null;
  const minutos = porPartido.flat().map(entrada).filter(m => m != null), primeros = con.map(l => Math.min(...l.map(x => entrada(x) ?? 90))).filter(m => m < 90);
  const cortes = P.cambios.cortes, tramos = [...cortes, 90].map((hasta, i, l) => ({ desde: i ? l[i - 1] + 1 : 0, hasta, n: minutos.filter(m => m >= (i ? l[i - 1] + 1 : 0) && m <= hasta).length }));
  const veces = new Map(), goles = new Map();
  porPartido.flat().forEach(x => { veces.set(x.rffm_jugador, (veces.get(x.rffm_jugador) ?? 0) + 1); if (x.goles) goles.set(x.rffm_jugador, (goles.get(x.rffm_jugador) ?? 0) + x.goles); });
  const entran = [...veces].map(([id, n]) => ({ jugador: de.get(id), n, goles: goles.get(id) ?? 0 })).filter(x => x.jugador).sort((a, b) => b.goles - a.goles || b.n - a.n).slice(0, P.cambios.entran);
  return { n: conActa.length, total: porPartido.flat().length, media: porPartido.flat().length / conActa.length, primero: primeros.length ? Math.round(media(primeros, m => m)) : null, tramos, goles: sumar([...goles.values()], x => x), entran };
}

/** Todos los que han jugado, por minutos. `papel`: fijo, rotación o suplente, según sus titularidades en los últimos partidos. */
function plantilla(gente, filas, conActa, recientes) {
  const max = conActa.length * 90, lista = gente.filter(j => j.minutos > 0).sort((a, b) => b.minutos - a.minutos || b.titular - a.titular)
    .map(j => ({ ...j, parte: max ? j.minutos / max : 0, papel: recientes >= I.muestra && j.ultimos / recientes >= P.fijo ? 'fijo' : j.ultimos > 0 ? 'rota' : 'banco' }));
  // Cuántos titulares cambia de un partido al siguiente.
  const onces = conActa.map(p => new Set(filas.filter(x => x.partido_liga_id === p.id && x.titular).map(x => x.rffm_jugador))).filter(s => s.size);
  const cambia = onces.slice(1).map((s, i) => [...s].filter(id => !onces[i].has(id)).length);
  return { lista, fijos: lista.filter(j => j.papel === 'fijo').length, porteros: lista.filter(j => j.portero).length, cambia: cambia.length ? media(cambia, x => x) : null };
}

/** Los rivales contra los que ya han jugado los dos: [{ rival, suyos, mios }], y los puntos por partido de cada uno en ellos. */
function comunes(ps, mios) {
  const lista = [...new Set(ps.map(x => x.rffm_rival))].map(k => ({ k, rival: ps.find(x => x.rffm_rival === k).rival, suyos: ps.filter(x => x.rffm_rival === k), mios: mios.filter(x => x.rffm_rival === k) })).filter(x => x.mios.length);
  return { lista, suyo: cuenta(lista.flatMap(x => x.suyos)), nuestro: cuenta(lista.flatMap(x => x.mios)) };
}

const orden = f => `${f}.º`;
/** La clasificación con los partidos anteriores a ese día: Map de código a { puesto, pj }. Ordena por puntos por partido, como la RFFM, y por diferencia de goles. */
function tablaEn(grupo, equipos, fecha) {
  const de = new Map(equipos.map(k => [k, { k, pj: 0, puntos: 0, dif: 0, gf: 0 }]));
  for (const x of grupo) if (x.fecha < fecha) for (const [k, gf, gc] of [[x.rffm_local, x.goles_local, x.goles_visitante], [x.rffm_visitante, x.goles_visitante, x.goles_local]]) {
    const f = de.get(k);
    if (f) { f.pj++; f.puntos += gf > gc ? 3 : gf === gc ? 1 : 0; f.dif += gf - gc; f.gf += gf; }
  }
  const l = [...de.values()].sort((a, b) => b.puntos / (b.pj || 1) - a.puntos / (a.pj || 1) || b.dif - a.dif || b.gf - a.gf);
  return new Map(l.map((f, i) => [f.k, { ...f, puesto: i + 1 }]));
}
/**
 * Resultados que no encajan: puntuó con uno muy por encima, falló con uno muy por debajo, o la diferencia de goles se sale de lo suyo.
 * Usa la clasificación de antes de cada partido. En las primeras jornadas aún no dice nada: ahí usa la de hoy, y lo dice.
 */
function raros({ ps, grupo, tabla, k, filas }) {
  const R = P.raros, equipos = tabla.map(f => f.rffm_equipo), hoy = new Map(tabla.map(f => [f.rffm_equipo, { puesto: f.posicion }]));
  if (ps.length < I.muestra + 1) return [];
  return ps.flatMap(p => {
    const antes = tablaEn(grupo, equipos, p.fecha), vale = [k, p.rffm_rival].every(x => antes.get(x)?.pj >= R.jornadas), t = vale ? antes : hoy, yo = t.get(k)?.puesto, el = t.get(p.rffm_rival)?.puesto;
    const dif = p.goles_favor - p.goles_contra, r = puntosDe(p), motivos = [];
    let peso = 0;
    if (yo && el) {
      const salto = yo - el, cuando = vale ? 'cuando era' : 'y hoy es', suyo = vale ? `${orden(el)} de ese momento` : `${orden(el)} hoy`; // salto positivo: el rival estaba por encima
      const v = r === 3 && salto >= R.puestos ? 'Ganó' : r === 1 && salto >= R.puestos + R.empate ? 'Empató con' : r === 0 && -salto >= R.puestos ? 'Perdió con' : r === 1 && -salto >= R.puestos + R.empate ? 'Solo empató con' : null;
      if (v) { motivos.push(`${v} ${v === 'Ganó' ? 'al' : 'el'} ${suyo}, ${cuando} ${orden(yo)}`); peso += Math.abs(salto) / equipos.length + (r === 1 ? 0 : .2); }
    }
    const otros = ps.filter(x => x !== p).map(x => x.goles_favor - x.goles_contra), m = media(otros, x => x), desv = Math.sqrt(media(otros, x => (x - m) ** 2)), z = (dif - m) / Math.max(desv, 1);
    if (Math.abs(z) >= R.desvios && Math.abs(dif) >= R.goles) {
      const ellos = dif > 0, normal = media(ps.filter(x => x !== p), x => (ellos ? x.goles_favor : x.goles_contra));
      motivos.push(ellos ? `Marcó ${p.goles_favor}, y en los demás marca ${decimal(normal, 1)} de media` : `Encajó ${p.goles_contra}, y en los demás encaja ${decimal(normal, 1)} de media`);
      peso += Math.abs(z) / 4;
    }
    if (!motivos.length) return [];
    const rojas = filas.filter(x => x.partido_liga_id === p.id && expulsado(x)).length;
    return [{ ...p, bueno: r === 3 || (r === 1 && yo > el), motivo: `${motivos.join('. ')}.${rojas && dif < 0 ? ` Vio ${rojas === 1 ? 'una roja' : `${rojas} rojas`}.` : ''}`, peso }];
  }).sort((a, b) => b.peso - a.peso).slice(0, R.salen);
}

/** La edad media de sus últimos onces y de los nuestros: { suya, nuestra, n }. Cada once ya llega con su media. */
function edades(dibujos, nuestras, conActa, p) {
  const deEl = new Map(dibujos.map(x => [x.id, x.rffm_local === p.rffm_rival ? x.edad_local : x.edad_visitante])), v = conActa.map(x => deEl.get(x.id)).filter(x => x != null).slice(-P.ultimos).map(Number);
  const mias = [...nuestras].filter(x => x.edad != null && x.fecha < p.fecha.slice(0, 10)).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(-P.ultimos).map(x => Number(x.edad));
  return v.length ? { suya: media(v, x => x), n: v.length, nuestra: mias.length ? media(mias, x => x) : null } : null;
}

/** Todos sus partidos, del último al primero, con quién marcó y cuándo. */
function partidos(ps, goles, dibujos, gente, k) {
  const de = new Map(gente.map(j => [j.id, j.nombre])), dibujo = new Map(dibujos.map(x => [x.id, x]));
  return [...ps].reverse().map(p => {
    const suyos = goles.filter(g => g.partido_liga_id === p.id && g.rffm_equipo === k).sort((a, b) => a.minuto - b.minuto), d = dibujo.get(p.id);
    const marcan = new Map();
    suyos.forEach(g => { const n = g.tipo === 'PROPIA' ? 'En propia puerta' : de.get(g.rffm_jugador); if (n) marcan.set(n, [...(marcan.get(n) ?? []), g.minuto]); });
    return { ...p, marcan: suyos.length === p.goles_favor ? [...marcan].map(([nombre, minutos]) => ({ nombre, minutos })) : [], dibujo: (p.local_visitante === 'LOCAL' ? d?.esquema_local : d?.esquema_visitante)?.replace(/^1-/, '') ?? null };
  });
}

/** `mios`: nuestros partidos de liga jugados antes de este. */
export function detalle({ p, ps, conActa, cs, tramos, filas, gente, goles, dibujos, tabla, recientes, mios, nuestro, grupo, nuestras }) {
  return {
    raros: raros({ ps, grupo, tabla, k: p.rffm_rival, filas }), edad: edades(dibujos, nuestras, conActa, p),
    sitios: sitios(ps, p), zonas: zonas(ps, tabla, p.rffm_rival, nuestro), partes: cs.length ? partes(cs, tramos) : null, cambios: conActa.length ? cambios(filas, conActa, gente) : null,
    plantilla: conActa.length ? plantilla(gente, filas, conActa, recientes) : null, comunes: comunes(ps, mios), partidos: partidos(ps, goles, dibujos, gente, p.rffm_rival),
  };
}

/**
 * Cómo plantear el partido: una frase por cada cosa que ya se ha visto, con los datos que la sostienen.
 * `hechos`: [{ plan, detalle, porque, peso }], donde `plan` es una clave de PREVIA.plan. La primera de cada clave es la que cuenta.
 */
export function planteamiento(hechos, { sancionados, cambios: c, goles, gente }) {
  const l = hechos.filter(x => x.plan && P.plan[x.plan]);
  if (c && c.goles >= P.cambios.goles) l.push({ plan: 'banquillo', detalle: `${c.goles} de sus ${goles} goles son de jugadores que entraron desde el banquillo.`, peso: .72 });
  const penaltis = sumar(gente, j => j.penaltis);
  if (penaltis >= P.penaltis) l.push({ plan: 'penaltis', detalle: `${penaltis} de sus ${goles} goles son de penalti.`, peso: .7 });
  if (sancionados.length) l.push({ plan: 'bajas', detalle: `${sancionados.map(s => s.jugador.nombre).join(', ')}, por tarjetas.`, peso: .65 });
  const ya = new Set();
  return l.sort((a, b) => b.peso - a.peso).filter(x => !ya.has(x.plan) && ya.add(x.plan)).slice(0, P.planes).map(x => ({ titulo: P.plan[x.plan].replace('{nombre}', x.nombre ?? ''), detalle: x.porque ?? x.detalle }));
}
