// El observatorio del vestuario, sin DOM: compromiso, participación y disponibilidad.
// Todo sale de lo que ya se apunta: la lista de los entrenos, las actas, las bajas y las respuestas de disponibilidad.
import { INTELIGENCIA } from '../config.js';
import { sumar, media } from './calculos.js';
import { resumir, excusada, temporadaDeEntreno, porGrupos, rachaDe } from '../asistencia.js';
import { participacionesDe, porPlantilla, jugados, oficiales, partidosTemporada, bajaEn, sancionEn } from '../calculos.js';
import { aFecha, diaISO } from '../ui.js';

const V = INTELIGENCIA.vestuario, MEDICAS = ['LESION', 'ENFERMEDAD', 'SANCION'];
/** Los partidos con acta de la temporada, sin amistosos. */
export const conActa = e => jugados(oficiales(partidosTemporada(e))).filter(p => participacionesDe(e, p.id).length);
/** Los entrenos de esta temporada en los que se pasó lista. */
export const entrenosDe = (e, lista) => (lista ?? []).filter(s => temporadaDeEntreno(s) === e.temporada && s.marcas.length);

/** De los que podían ir a un partido (sin lesión, enfermedad ni sanción), cuántos estaban. Sin respuesta ni baja, se da por disponible. */
function paraPartido(e, p) {
  const dia = diaISO(aFecha(p.fecha)), r = { n: 0, si: 0 };
  const fue = new Set(participacionesDe(e, p.id).map(x => x.jugador_id));
  e.jugadores.filter(j => j.activo).forEach(j => {
    const b = bajaEn(e, j.id, dia), d = e.disponibilidad.find(x => x.partido_id === p.id && x.jugador_id === j.id)?.estado, lista = e.partido_asistencia.find(x => x.partido_id === p.id && x.jugador_id === j.id);
    if (MEDICAS.includes(b?.motivo) || MEDICAS.includes(lista?.motivo) || sancionEn(e, j.id, p)?.segura) return;
    r.n++;
    const falla = lista ? lista.estado === 'FALTA' : !fue.has(j.id) && (d === 'NO' || !!b);
    if (!falla) r.si++;
  });
  return r;
}
/** Hay con qué medir la disponibilidad: alguien ha respondido o se ha pasado lista en algún partido. */
const hayPartidos = (e, ps) => ps.some(p => e.disponibilidad.some(d => d.partido_id === p.id) || e.partido_asistencia.some(a => a.partido_id === p.id));

function partes(e, ss, ps) {
  const activos = new Set(e.jugadores.filter(j => j.activo).map(j => j.id)), marcas = ss.flatMap(s => s.marcas).filter(m => activos.has(m.jugador.id)), r = resumir(marcas);
  const porUno = porGrupos(marcas, m => m.jugador.id).map(([, l]) => resumir(l)).filter(x => x.cuenta >= Math.min(V.minimoEntrenos, ss.length));
  const hay = ss.length >= V.minimoEntrenos, juegan = new Set(ps.flatMap(p => participacionesDe(e, p.id).filter(x => x.minutos > 0).map(x => x.jugador_id)));
  const pp = ps.map(p => paraPartido(e, p));
  return {
    entrenos: hay ? r.parte : null, puntualidad: hay && r.vino ? 1 - r.tarde / r.vino : null,
    regularidad: hay && porUno.length ? porUno.filter(x => x.parte >= V.constante).length / porUno.length : null,
    participacion: ps.length ? [...juegan].filter(id => activos.has(id)).length / (activos.size || 1) : null,
    partidos: hayPartidos(e, ps) ? sumar(pp, x => x.si) / (sumar(pp, x => x.n) || 1) : null,
  };
}
/** De 0 a 100. Lo que aún no se puede medir no resta: su peso se reparte. null si falta más de la mitad. */
function nota(p) {
  const hay = Object.entries(V.pesos).filter(([k]) => p[k] != null), peso = sumar(hay, ([, v]) => v);
  return peso < sumar(Object.values(V.pesos), v => v) / 2 ? null : Math.round(sumar(hay, ([k, v]) => p[k] * v) / peso * 100);
}
/** El índice de cohesión y compromiso: { valor, antes, nivel, partes: [{ k, valor, antes, peso }] }. `antes`, con los entrenos y partidos anteriores. */
export function cohesion(e, ss, ps) {
  const ahora = partes(e, ss.slice(-V.entrenos), ps.slice(-V.partidos)), a = ss.slice(-V.entrenos * 2, -V.entrenos), b = ps.slice(-V.partidos * 2, -V.partidos);
  const antes = a.length >= V.minimoEntrenos || (!ss.length && b.length) ? partes(e, a, b) : null, valor = nota(ahora);
  // Para comparar, solo lo que se puede medir en las dos épocas.
  const comunes = antes && Object.fromEntries(Object.entries(ahora).map(([k, v]) => [k, v != null && antes[k] != null]));
  const solo = p => nota(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, comunes[k] ? v : null])));
  const [x, y] = antes ? [solo(ahora), solo(antes)] : [null, null];
  return { valor, cambio: x != null && y != null ? x - y : null, nivel: valor == null ? null : V.niveles.find(([d]) => valor >= d)?.[1], entrenos: Math.min(ss.length, V.entrenos), partidos: Math.min(ps.length, V.partidos),
    partes: Object.entries(V.pesos).map(([k, peso]) => ({ k, peso, valor: ahora[k], antes: antes?.[k] ?? null })) };
}

/** Asistencia de cada semana: [{ dia, parte, n, vino, cuenta }], con `dia` el lunes. */
export function semanas(ss) {
  const lunes = f => { const d = aFecha(f); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return diaISO(d); };
  return porGrupos(ss, s => lunes(s.fecha)).map(([d, l]) => ({ dia: d, n: l.length, ...pick(resumir(l.flatMap(s => s.marcas))) }));
}
const pick = r => ({ parte: r.parte, vino: r.vino, cuenta: r.cuenta });

/** Lo que juega y lo que entrena cada uno: [{ jugador, entrena, juega, antes, ahora, rumbo, linea, seguidas, minutos, partidos }]. */
export function personas(e, ss, ps) {
  const posibles = sumar(ps, () => 90), n = V.entrenos;
  return e.jugadores.filter(j => j.activo).sort(porPlantilla).map(j => {
    const marcas = ss.flatMap(s => s.marcas.filter(m => m.jugador.id === j.id)), r = resumir(marcas), sanas = marcas.filter(m => !excusada(m));
    const ahora = resumir(sanas.slice(-n)), antes = resumir(sanas.slice(0, -n)), jugadas = ps.flatMap(p => participacionesDe(e, p.id).filter(x => x.jugador_id === j.id)), minutos = sumar(jugadas, x => x.minutos ?? 0);
    const compara = ahora.cuenta >= V.minimoEntrenos && antes.cuenta >= V.minimoEntrenos, d = compara ? ahora.parte - antes.parte : null;
    let seguidas = 0;
    for (let i = sanas.length - 1; i >= 0 && sanas[i].estado !== 'VIENE'; i--) seguidas++;
    return { jugador: j, entrena: r.cuenta >= V.minimoEntrenos ? r.parte : null, resumen: r, juega: posibles ? minutos / posibles : null, minutos, partidos: jugadas.filter(x => x.minutos > 0).length,
      ahora: ahora.parte, antes: antes.parte, d, rumbo: d == null ? null : d >= V.cambio ? 'sube' : d <= -V.cambio ? 'baja' : 'igual', seguidas, racha: rachaDe(marcas).ahora,
      linea: sanas.slice(-12).map(m => m.estado === 'VIENE'), minutosPartido: ps.slice(-8).map(p => jugadas.find(x => x.partido_id === p.id)?.minutos ?? 0) };
  });
}
/** Cómo se reparten los minutos: cuántos juegan de verdad y qué parte se llevan los once que más. */
export function reparto(e, ps, gente) {
  const total = sumar(gente, x => x.minutos), orden = [...gente].sort((a, b) => b.minutos - a.minutos), u = ps.slice(-V.partidos);
  const recientes = new Set(u.flatMap(p => participacionesDe(e, p.id).filter(x => x.minutos > 0).map(x => x.jugador_id)));
  return { n: gente.length, juegan: gente.filter(x => recientes.has(x.jugador.id)).length, sin: gente.filter(x => !recientes.has(x.jugador.id)), once: total ? sumar(orden.slice(0, 11), x => x.minutos) / total : null,
    distintos: media(u, p => participacionesDe(e, p.id).filter(x => x.minutos > 0).length), partidos: u.length, orden };
}
/** Lo que conviene mirar: [{ jugador, texto, tipo }]. */
export const senales = gente => gente.flatMap(x => [
  x.seguidas >= V.faltasSeguidas && { jugador: x.jugador, tipo: 'faltas', texto: `${x.seguidas} entrenos seguidos sin venir`, orden: 10 + x.seguidas },
  x.rumbo === 'baja' && x.seguidas < V.faltasSeguidas && { jugador: x.jugador, tipo: 'baja', texto: `De venir al ${Math.round(x.antes * 100)} % al ${Math.round(x.ahora * 100)} %`, orden: 5 - x.d },
].filter(Boolean)).sort((a, b) => b.orden - a.orden);
