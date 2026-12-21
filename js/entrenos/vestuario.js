// Entrenos para la plantilla: las jugadas de estrategia que comparten los gestores
// (supabase/37_entrenos_jugadores.sql). Del entreno en sí, el jugador solo sabe la fecha, la
// duración y el lugar (js/disponibilidad.js): nunca qué se va a entrenar.
//
// El jugador recibe las jugadas con la llave de su móvil, como lo demás que es solo del equipo. Un
// gestor ve lo mismo sacado de sus propios datos (js/entrenos/datos.js), y además las jugadas de
// balón parado de su biblioteca que aún no ha compartido, marcadas como tal.
// Cada móvil recuerda qué jugadas se sabe ya su jugador («Me la sé»): es para repasar, no se envía.
// Lo usan js/vistas/vestuario.js y js/vistas/jugada.js.
import { estado, rpcLlave, avisar } from '../datos.js';
import { miJugador, unido } from '../identidad.js';

const GUARDADO = 'cdv:estrategia';
const vacia = yo => ({ jugador: yo, hay: null, jugadas: [] });
let mio = vacia(null);
try {
  const c = JSON.parse(localStorage.getItem(GUARDADO));
  if (Array.isArray(c?.jugadas)) mio = c;
} catch { /* ilegible: se vuelve a pedir */ }
const anotar = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(mio)); } catch { /* sin espacio: solo dura esta visita */ } };

let ultima = 0, enCurso = null, gestor = null, pidiendoGestor = false;

function poner(nuevo) {
  const cambia = JSON.stringify(nuevo) !== JSON.stringify(mio);
  mio = nuevo;
  if (cambia) { anotar(); avisar(); }
}
async function leer(yo) {
  try {
    const r = await rpcLlave('estrategia_jugador', { p_jugador: yo });
    if (yo !== miJugador()) { ultima = 0; return; }
    poner({ jugador: yo, hay: true, jugadas: r ?? [] });
  } catch (e) {
    if (e.codigo === 'PGRST202') poner({ ...vacia(yo), hay: false }); // falta ejecutar el SQL 37
    else ultima = Date.now() - 45_000; // sin red: se reintenta pronto
  }
}

/** Pide las jugadas si hace falta. Se puede llamar en cada pintado: solo actúa cada minuto. */
export function cargar(forzar = false) {
  if (estado.esEditor) { gestor?.cargar(forzar); return; }
  const yo = miJugador();
  if (mio.jugador !== yo) { mio = vacia(yo); anotar(); ultima = 0; }
  if (!yo || !unido() || !estado.cargado || enCurso || (!forzar && Date.now() - ultima < 60_000)) return;
  ultima = Date.now();
  enCurso = leer(yo).finally(() => { enCurso = null; });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !estado.esEditor) cargar(); });

/** Los gestores leen sus propios datos: compartidas y las de balón parado aún sin compartir. */
function deGestor() {
  if (!gestor && !pidiendoGestor) {
    pidiendoGestor = true;
    import('./datos.js').then(m => { gestor = m; avisar(); }).catch(() => { pidiendoGestor = false; });
  }
  if (!gestor) return { hay: null, jugadas: [], gestor: true };
  gestor.cargar();
  const { datos } = gestor;
  return {
    hay: datos.cargado ? gestor.sePuedeCompartir() : null, gestor: true, error: datos.error,
    jugadas: datos.ejercicios.filter(x => x.compartido_at || x.categoria === 'ABP')
      .sort((a, b) => (b.compartido_at ?? '').localeCompare(a.compartido_at ?? '') || a.nombre.localeCompare(b.nombre, 'es')),
  };
}

/** Lo que hay para ver: { hay, jugadas, gestor }. hay: null mientras llega, false si falta el SQL 37. */
export function estrategia() {
  if (estado.esEditor) return deGestor();
  cargar();
  return { ...mio, hay: mio.jugador === miJugador() ? mio.hay : null, gestor: false };
}
export const jugada = id => estrategia().jugadas.find(x => x.id === id) ?? null;
/** Un gestor la comparte o la retira. Devuelve la fila guardada. */
export async function compartir(id, si) {
  if (!gestor) gestor = await import('./datos.js');
  return gestor.guardar('ejercicios', { id, compartido_at: si ? new Date().toISOString() : null });
}

// ---- Lo que se sabe cada jugador, en este móvil --------------------------------------
const SABIDAS = 'cdv:estrategia:sabidas';
const leerSabidas = () => { try { return JSON.parse(localStorage.getItem(SABIDAS)) ?? {}; } catch { return {}; } };
/** Las jugadas que el jugador de este móvil ya se sabe: { id: fecha en que la compartieron }. */
const sabidas = () => leerSabidas()[miJugador() ?? 'anonimo'] ?? {};
/** Se la sabe si la marcó después de la última vez que la compartieron (si la cambian, toca repasarla). */
export const meLaSe = x => { const s = sabidas()[x.id]; return !!s && s >= (x.compartido_at ?? ''); };
export function saberla(x, si) {
  const todo = leerSabidas(), yo = miJugador() ?? 'anonimo', mias = { ...todo[yo] };
  if (si) mias[x.id] = new Date().toISOString(); else delete mias[x.id];
  try { localStorage.setItem(SABIDAS, JSON.stringify({ ...todo, [yo]: mias })); } catch { /* sin espacio */ }
  avisar();
}
/** true si este jugador sale en la pizarra de la jugada. */
export const misPiezas = (tab, yo = miJugador()) => (yo ? (tab?.piezas ?? []).filter(p => p.t === 'j' && p.j === yo) : []);
/** Su peto y con quién comparte peto en esa jugada. `quien(id)` da el nombre. */
export function companeros(tab, quien, yo = miJugador()) {
  const mias = misPiezas(tab, yo);
  if (!mias.length) return null;
  const peto = mias[0].e;
  return { peto, con: [...new Set(tab.piezas.filter(p => p.t === 'j' && p.e === peto && p.j && p.j !== yo).map(p => quien(p.j)?.nombre).filter(Boolean))] };
}
