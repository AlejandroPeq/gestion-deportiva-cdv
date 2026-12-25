// Lo común del Game Center: quién puede salir, el azar de cada día, las partidas guardadas en este móvil y las marcas.
// Sin pantalla ni red. Lo usa también Inicio, así que aquí no va nada que pese.
import { estado } from '../datos.js';
import { JUEGOS } from '../config.js';
import { estadisticas, jugados, oficiales, partidosTemporada, dorsales, edad, demarcacion, DEMARCACION, POSICION } from '../calculos.js';
import { diaISO } from '../ui.js';

// ---- Los jugadores ----------------------------------------------------------------------
/** Los partidos que cuentan: los oficiales de la temporada ya jugados. */
export const partidosJuego = () => jugados(oficiales(partidosTemporada(estado)));
export const hayDatos = () => partidosJuego().length >= JUEGOS.partidos && plantel().length >= 11;
/** Quien puede salir: { id, jugador, dorsal, linea, puesto, edad, participa y lo de estadisticas() }. Por orden fijo: el azar del día sale igual en todos los móviles. */
export function plantel() {
  const dorsal = dorsales(estado);
  return estadisticas(estado, partidosJuego()).filter(s => s.jugador?.activo && s.minutos >= JUEGOS.minutos)
    .map(s => { const j = s.jugador; return { ...s, id: j.id, dorsal: dorsal(j) ?? null, linea: POSICION[j.posicion] ?? null, puesto: DEMARCACION[j.posicion_detalle] ? demarcacion(j) : null,
      edad: j.fecha_nacimiento ? edad(j.fecha_nacimiento) : null, participa: s.goles + s.asistencias }; })
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

// ---- El azar -----------------------------------------------------------------------------
/** Números al azar, de 0 a 1, que con el mismo texto salen siempre iguales. */
export function azarDe(texto) {
  let s = 2166136261;
  for (const c of texto) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function barajar(lista, azar) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  return l;
}
export const hoy = () => diaISO();
/** Número del día, para ir pasando una lista sin repetir hasta acabarla. */
export const numeroDe = dia => { const [a, m, d] = dia.split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 864e5); };
const diaAntes = (dia, n) => { const [a, m, d] = dia.split('-').map(Number); return diaISO(new Date(a, m - 1, d - n)); };
/** Lo que falta para medianoche: «5 h» o «40 min». */
export function hastaManana() {
  const m = Math.ceil((new Date().setHours(24, 0, 0, 0) - Date.now()) / 6e4);
  return m > 60 ? `${Math.floor(m / 60)} h` : `${m} min`;
}

// ---- Las partidas, en este móvil ----------------------------------------------------------
// { dias: { 'AAAA-MM-DD': { quien: partida, cara: partida } }, once: la del entrenador }
const CLAVE = 'cdv:juegos', DIAS = 120; // los días que se recuerdan
let todo = null;
function leer() {
  if (todo) return todo;
  try { todo = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento: dura lo que la visita */ }
  if (!todo || typeof todo !== 'object') todo = {};
  todo.dias ??= {};
  return todo;
}
function escribir() {
  const viejos = Object.keys(todo.dias).sort().slice(0, -DIAS);
  viejos.forEach(d => delete todo.dias[d]);
  try { localStorage.setItem(CLAVE, JSON.stringify(todo)); } catch { /* modo privado o sin sitio */ }
}
export const partidaDe = (juego, dia = hoy()) => leer().dias[dia]?.[juego] ?? null;
export function guardarPartida(juego, partida) { const d = leer().dias; (d[partida.dia] ??= {})[juego] = partida; escribir(); }
export const miOnce = () => leer().once ?? null;
export function guardarOnce(once) { leer().once = once; escribir(); }

// ---- Las marcas ---------------------------------------------------------------------------
export const juegosDe = bloque => Object.entries(JUEGOS.lista).filter(([, j]) => j.bloque === bloque).map(([clave, j]) => ({ clave, ...j }));
const acabadas = dia => Object.values(leer().dias[dia] ?? {}).filter(p => p.fin);
const puntosDe = dia => acabadas(dia).reduce((t, p) => t + p.puntos, 0);
/** Días seguidos con algún desafío acabado. El de hoy no la rompe hasta que se acaba. */
export function marcas() {
  const h = hoy(), dias = Object.keys(leer().dias);
  let racha = 0;
  for (let i = acabadas(h).length ? 0 : 1; acabadas(diaAntes(h, i)).length; i++) racha++;
  const lunes = (new Date(`${h}T12:00`).getDay() + 6) % 7;
  let semana = 0;
  for (let i = 0; i <= lunes; i++) semana += puntosDe(diaAntes(h, i));
  return { racha, semana, mejor: Math.max(0, ...dias.map(puntosDe)), jugado: dias.some(d => acabadas(d).length) };
}
/** Los desafíos de hoy que faltan por acabar. */
export const pendientesHoy = () => juegosDe('diario').filter(j => !partidaDe(j.clave)?.fin);
