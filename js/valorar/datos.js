// Valorar a los jugadores: lo que se le pide a la base de datos. Nada se guarda en el móvil, ni las notas a medias ni los resultados.
// Quién puede verlos lo decide la base de datos: los gestores. Poner sus propias notas, solo quien además es del cuerpo técnico.
import { VALORACIONES } from '../config.js';
import { estado, avisar, rpc, rpcLlave, quienEs, partido } from '../datos.js';
import { miJugador, unido } from '../identidad.js';
import { partidosTemporada, porFecha } from '../calculos.js';
import { aFecha } from '../ui.js';

const CADA = 60_000;

// ---- Lo que le toca al jugador de este móvil --------------------------------------------
let mia = { de: null, v: null, leida: false }, ultimaMia = 0;
const enPlazo = v => !!v && new Date(v.cierra) > Date.now();
/** Solo se pregunta si le convocaron hace poco. */
const reciente = yo => estado.participaciones.some(x => x.jugador_id === yo && x.convocado !== false
  && (d => d < Date.now() && d > Date.now() - VALORACIONES.dias * 864e5)(aFecha(partido(x.partido_id)?.fecha ?? '2000-01-01')));

/** Se puede llamar en cada pintado: solo actúa cada minuto. */
export async function cargarMia() {
  const yo = miJugador();
  if (mia.de !== yo) { mia = { de: yo, v: null, leida: false }; ultimaMia = 0; }
  if (!VALORACIONES.activa || !yo || !unido() || !estado.cargado || Date.now() - ultimaMia < CADA) return;
  ultimaMia = Date.now();
  if (!reciente(yo)) { mia.leida = true; return; }
  try { poner(yo, await rpcLlave('valorar', quienEs(yo))); } catch { if (mia.de === yo && !mia.leida) { mia.leida = true; avisar(); } } // sin red o sin la función: no se ofrece
}
function poner(yo, v) {
  if (yo !== miJugador()) return;
  const cambia = !mia.leida || JSON.stringify(v) !== JSON.stringify(mia.v);
  mia = { de: yo, v, leida: true };
  if (cambia) avisar();
}
export const miaLeida = () => mia.de === miJugador() && mia.leida;
/** El partido abierto en el que estuvo, haya valorado ya o no. { partido, cierra, hecha, nota, cuantos, minimo, criterios, companeros } */
export const miValoracion = () => (mia.de && mia.de === miJugador() && enPlazo(mia.v) && partido(mia.v.partido) ? mia.v : null);
export const porValorar = () => { const v = miValoracion(); return v && !v.hecha ? v : null; };
/** Reparte los compañeros, o devuelve los que ya le habían tocado. */
export async function empezar() {
  const yo = miJugador();
  poner(yo, await rpcLlave('valorar', { ...quienEs(yo), p_empezar: true }));
}
export async function enviar(partidoId, notas) {
  const yo = miJugador();
  await rpcLlave('guardar_valoracion', { p_jugador: yo, p_partido: partidoId, p_notas: notas });
  if (mia.v) poner(yo, { ...mia.v, hecha: true, companeros: [] });
}

// ---- Lo que ven los gestores --------------------------------------------------------
let todo = null, ultimo = 0, de = null, fallo = '', escrituras = 0;
/** true si esta cuenta puede ver los resultados. */
export const lector = () => VALORACIONES.activa && estado.esEditor && !!estado.usuario;
export async function cargarTodo() {
  if (!lector() || de !== estado.usuario.id) { todo = null; de = lector() ? estado.usuario.id : null; ultimo = 0; fallo = ''; }
  if (!de || Date.now() - ultimo < CADA) return;
  ultimo = Date.now();
  const antes = escrituras, quien = de;
  try {
    const r = await rpc('valoraciones');
    if (quien !== de) return;
    if (antes !== escrituras) { ultimo = 0; return; } // se ha puesto una nota mientras tanto: se vuelve a pedir en el próximo pintado
    const cambia = fallo || JSON.stringify(r) !== JSON.stringify(todo);
    todo = r; fallo = '';
    if (cambia) avisar();
  } catch (e) { if (quien === de && !todo) { fallo = e.message; avisar(); } }
}
export const resultados = () => (lector() ? todo : null);
/** true si es del cuerpo técnico: puede poner sus notas. Los demás gestores solo consultan. */
export const puntua = () => !!resultados()?.tecnico;
export const falloAlLeer = () => fallo;

/** Pone o quita (null) una nota suya. Se ve al momento; si no se guarda, vuelve a como estaba. */
export async function ponerNota(partidoId, jugadorId, criterio, nota) {
  const es = m => m.partido === partidoId && m.jugador === jugadorId && m.criterio === criterio, antes = todo.mias.find(es);
  const cambiar = n => { todo.mias = todo.mias.filter(m => !es(m)); if (n != null) todo.mias.push({ partido: partidoId, jugador: jugadorId, criterio, nota: n }); };
  cambiar(nota); escrituras++; avisar();
  try { await rpc('guardar_valoracion_tecnico', { p_partido: partidoId, p_jugador: jugadorId, p_notas: { [criterio]: nota } }); }
  catch (e) { if ((todo?.mias.find(es)?.nota ?? null) === nota) cambiar(antes?.nota ?? null); avisar(); throw e; } finally { escrituras++; }
}

// ---- Cuentas ------------------------------------------------------------------------------
/** Los partidos con valoraciones de la temporada que se ve, del más reciente al más antiguo. `x` lleva además el partido, en `p`. */
export function partidosValorados() {
  const deTemporada = new Map(partidosTemporada(estado).map(p => [p.id, p]));
  return (todo?.partidos ?? []).filter(x => deTemporada.has(x.id)).map(x => ({ ...x, p: deTemporada.get(x.id), abierto: x.abierto && enPlazo(x) })).sort((a, b) => porFecha(b.p, a.p));
}
/** El partido abierto del que aún no ha puesto ninguna nota, para recordárselo en Inicio. */
export const sinMisNotas = () => (puntua() && partidosValorados().find(x => x.abierto && !todo.mias.some(m => m.partido === x.id))) || null;
/** Los criterios de un jugador, según su puesto. */
export const criteriosDe = portero => todo.criterios[portero ? 'portero' : 'campo'];

const media = xs => (xs.length ? xs.reduce((t, [v, n]) => t + v * n, 0) / xs.reduce((t, [, n]) => t + n, 0) : null);
/** Lo que opina de un jugador en un criterio, en esos partidos: V, el vestuario; T, el cuerpo técnico; Y, quien mira. null si no se puede decir. */
export function notaEn(jugadorId, quien, criterio, ids) {
  const suyas = m => m.jugador === jugadorId && m.criterio === criterio && ids.has(m.partido);
  return media(quien === 'Y' ? todo.mias.filter(suyas).map(m => [m.nota, 1]) : todo.medias.filter(m => m.de === quien && m.media != null && suyas(m)).map(m => [Number(m.media), m.votos]));
}
/** La nota de un jugador: la media de sus criterios, todos con el mismo peso. */
export const notaDe = (jugadorId, quien, criterios, ids) => media(criterios.map(c => notaEn(jugadorId, quien, c, ids)).filter(n => n != null).map(n => [n, 1]));
/** Cuántos compañeros le han valorado, sumando los partidos. */
export const votosDe = (jugadorId, ids) => [...ids].reduce((t, p) => t + Math.max(0, ...todo.medias.filter(m => m.de === 'V' && m.partido === p && m.jugador === jugadorId).map(m => m.votos)), 0);
/** Si ha subido (1), bajado (-1) o sigue igual (0) en los últimos partidos respecto a los anteriores. null: aún no hay con qué comparar. */
export function tendencia(jugadorId, criterios) {
  const ns = partidosValorados().map(x => notaDe(jugadorId, 'V', criterios, new Set([x.id]))).filter(n => n != null), k = VALORACIONES.ultimos;
  if (ns.length <= k) return null;
  const m = xs => xs.reduce((t, n) => t + n, 0) / xs.length, d = m(ns.slice(0, k)) - m(ns.slice(k));
  return Math.abs(d) < VALORACIONES.cambia ? 0 : Math.sign(d);
}
