// Los desafíos de la jornada: lo que dice la base de datos (la apuesta de quien usa el móvil, los resultados y las clasificaciones) y cómo se
// apuesta. Todo llega de una vez con desafios(); aquí se guarda lo último, para enseñarlo al instante. Sin pantalla: lo usa también Inicio.
import { estado, partido, rpc, rpcLlave, avisar } from '../datos.js';
import { JUEGOS } from '../config.js';
import { miJugador, unido } from '../identidad.js';
import { sinHora } from '../calculos.js';
import { aFecha, diaLargo, hora } from '../ui.js';
import { vistoDe, sinSubir, subida, ponerMias } from './base.js';

const CLAVE = 'cdv:desafios', CADA = 60_000;
let datos = null; // { de, d }: para quién se leyeron y lo que llegó
let ultima = 0, enCurso = null, fallo = '', falta = false, cambios = 0;
const otros = new Map(); // resultados de partidos anteriores, si se piden: 'juego:partido' -> resultado
const quien = () => (unido() && miJugador()) || null;
try { datos = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento */ }

/** Lo último que se sabe, o null. Las apuestas propias solo si son de quien usa el móvil ahora. */
export function liga() {
  const d = datos?.d;
  if (!d) return null;
  return datos.de === quien() ? d : { ...d, juegos: Object.fromEntries(Object.entries(d.juegos).map(([k, x]) => [k, { ...x, mio: null, espera: x.espera && { ...x.espera, mio: null } }])) };
}
/** 'lista', 'cargando', 'falta' (la base de datos aún no los tiene) o 'error'. */
export const situacion = () => (datos?.d ? 'lista' : falta ? 'falta' : fallo ? 'error' : 'cargando');
export const falloLiga = () => fallo;

/** La pide si hace falta. Se puede llamar en cada pintado: solo actúa cada minuto. */
export function cargarLiga(ya = false) {
  if (!JUEGOS.activo || !estado.cargado || enCurso) return enCurso;
  const yo = quien();
  if (!ya && Date.now() - ultima < CADA && (datos?.de === yo || fallo)) return null;
  ultima = Date.now();
  enCurso = leer(yo).then(subirDiarios).finally(() => { enCurso = null; if (quien() !== yo) cargarLiga(); });
  return enCurso;
}
async function leer(yo) {
  const antes = cambios;
  let d;
  try {
    try { d = yo ? await rpcLlave('desafios', { p_jugador: yo }) : await rpc('desafios', {}); }
    catch (e) { if (e.codigo !== 'CDV02') throw e; d = await rpc('desafios', {}); } // este móvil ya no es suyo: se ve sin su apuesta
    if (!d.diario) throw Object.assign(new Error('Falta ejecutar supabase/1_base_de_datos.sql.'), { codigo: 'PGRST202' }); // la base de datos es de antes
  } catch (e) {
    const cambia = fallo !== e.message;
    fallo = e.message; falta = e.codigo === 'PGRST202';
    if (cambia) avisar();
    return;
  }
  if (antes !== cambios) { ultima = 0; return; } // se ha apostado mientras: lo de ahora es más nuevo
  const cambia = fallo || datos?.de !== yo || JSON.stringify(d) !== JSON.stringify(datos.d);
  fallo = ''; falta = false; datos = { de: yo, d };
  if (yo && d.diario) ponerMias(d.diario.mias);
  if (!cambia) return;
  otros.clear();
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin sitio */ }
  avisar();
}

/** Guarda la apuesta. `funcion` y `args`: los de la base de datos; `mio`: cómo queda, para verla ya. */
export async function apostar(clave, funcion, args, mio) {
  const yo = quien(), j = JUEGOS.lista[clave].liga;
  await rpcLlave(funcion, { p_jugador: yo, p_partido: datos.d.partido.id, ...args });
  cambios++;
  if (datos.de === yo) {
    const x = datos.d.juegos[j];
    x.mio = mio;
    if (!x.hechos.includes(yo)) x.hechos.push(yo);
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin sitio */ }
  }
  await enCurso;
  cargarLiga(true);
}

let subiendo = false;
/** Manda los desafíos diarios acabados que faltan por guardar. Si no hay red, se quedan para la próxima. */
export async function subirDiarios() {
  const yo = quien();
  if (subiendo || !yo || datos?.de !== yo || !datos.d.diario) return;
  const l = sinSubir();
  if (!l.length) return;
  subiendo = true;
  try {
    for (const { dia, juego, partida } of l) {
      const { subida: _, ...p } = partida;
      try { await rpcLlave('guardar_diario', { p_jugador: yo, p_juego: juego, p_dia: dia, p_puntos: partida.puntos, p_partida: p }); }
      catch (e) { if (e.codigo !== 'CDV01') return; } // no la admite: no se vuelve a intentar
      subida(partida);
    }
    cambios++;
    ultima = 0; // la clasificación ya es otra
  } finally { subiendo = false; }
  setTimeout(() => cargarLiga(true));
}
/** Lo de los desafíos diarios: { hoy: { quien, cara }, semana, temporada }, o null si la base de datos aún no lo tiene. */
export const diario = () => liga()?.diario ?? null;

/** El resultado de un partido anterior. */
export async function resultadoDe(clave, partidoId) {
  const j = JUEGOS.lista[clave].liga, k = `${j}:${partidoId}`;
  if (!otros.has(k)) otros.set(k, (await rpc('desafios', { p_juego: j, p_partido: partidoId })).juegos[j].resultado);
  return otros.get(k);
}

// ---- Por dónde va cada juego ----------------------------------------------------------------
export const deJornada = () => Object.entries(JUEGOS.lista).filter(([, j]) => j.liga).map(([clave, j]) => ({ clave, ...j }));
const X = JUEGOS.jornada.textos, fCorta = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' });
/** El partido en el que se apuesta, para un juego: { ...lo de la base de datos, p, cierra, abierto }, o null. Cada juego cierra a su hora. */
export function partidoLiga(clave, d = liga()) {
  const p = d?.partido && partido(d.partido.id), cierra = d?.partido?.cierra[JUEGOS.lista[clave].liga];
  return p && aFecha(p.fecha) > Date.now() - (sinHora(p) ? 864e5 : 0) ? { ...d.partido, p, cierra, abierto: Date.parse(cierra) > Date.now() } : null;
}
/** «Cierra el domingo, 17 de enero a las 10:45», «Cierra el viernes, 15 de enero a medianoche», «Cierra en 3 h» o «Cerrado». `corto`: «Hasta el viernes 15 ene» o «Hasta el domingo 17 ene, 10:45». */
export function cierre({ cierra, abierto }, corto = false) {
  const f = new Date(cierra), min = Math.ceil((f - Date.now()) / 6e4), bajo = t => t[0].toLowerCase() + t.slice(1);
  if (!abierto) return X.cerrado;
  if (min < 24 * 60) return X.cierraYa.replace('{t}', min > 60 ? `${Math.floor(min / 60)} h` : `${min} min`);
  const noche = hora(f.toISOString()) === '00:00';
  if (corto) return X.cierraCorto.replace('{d}', `${fCorta.format(f - noche).replace(',', '')}${noche ? '' : `, ${hora(f.toISOString())}`}`);
  if (noche) return X.cierraNoche.replace('{d}', bajo(diaLargo(new Date(f - 1).toISOString())));
  return X.cierra.replace('{d}', bajo(diaLargo(f.toISOString()))).replace('{h}', hora(f.toISOString()));
}
/** { juego, abierta, hecha, nuevo, mio }: si se puede apostar, si ya ha apostado y su resultado, con `nuevo` si aún no lo ha visto. */
export function estadoLiga(clave) {
  const d = liga(), j = JUEGOS.lista[clave].liga, x = d?.juegos[j], a = partidoLiga(clave, d), yo = quien();
  if (!x) return { abierta: false };
  const mio = x.resultado?.todos.find(t => t.jugador_id === yo) ?? null;
  const cerradaParaMi = a?.visto && j !== 'pronostico';
  return { juego: x, abierta: !!a?.abierto && !cerradaParaMi && (j !== 'reto' || d.preguntas.length > 0), hecha: !!a && !!x.mio, mio, nuevo: !!mio && vistoDe(clave) !== x.resultado.partido_id };
}
/** Lo que le toca a un jugador en Inicio: { faltan, nuevos }. Lo que falta, por orden de cierre. */
export function pendientesLiga() {
  if (!quien() || !liga()) return { faltan: [], nuevos: [] };
  const l = deJornada().map(j => ({ ...j, ...estadoLiga(j.clave) }));
  const cierra = j => liga().partido.cierra[j.liga];
  return { faltan: l.filter(j => j.abierta && !j.hecha).sort((a, b) => Date.parse(cierra(a)) - Date.parse(cierra(b))), nuevos: l.filter(j => j.nuevo) };
}
