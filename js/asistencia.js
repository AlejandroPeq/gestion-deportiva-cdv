// Asistencia a los entrenos ya hechos: de dónde sale y qué cuentan sus números.
//
// Los gestores la tienen entera, de js/entrenos/datos.js, que aquí solo se descarga si hace falta. Un jugador recibe
// la suya y la de nadie más, con la llave de su móvil: mi_asistencia() en la base de datos.
// La usan Entrenos, Datos, la ficha y el Excel. Lo que se pinta está en js/vistas/asistencia.js.
import { estado, avisar, entrenosPrivados, rpcLlave, quienEs } from './datos.js';
import { MOTIVOS_BAJA, temporadaDe } from './calculos.js';
import { ASISTENCIA, BAJA_ENTRENA } from './config.js';
import { aFecha, diaISO } from './ui.js';
import { miJugador, unido } from './identidad.js';

// ---- Cálculos ---------------------------------------------------------------------
// Una marca es la situación de una persona en un entreno: { id, fecha, estado, motivo, tarde }.
/** Por qué no vino, en texto. */
export const porQue = k => ASISTENCIA.motivos[k]?.[0] ?? MOTIVOS_BAJA[k] ?? ASISTENCIA.sinMotivo;
export const iconoMotivo = k => ASISTENCIA.motivos[k]?.[1] ?? (MOTIVOS_BAJA[k] ? k : 'OTRO');
/** Lesionado o enfermo que no entrenó con el grupo: ese día no cuenta en su porcentaje. */
export const excusada = m => m.estado !== 'VIENE' && BAJA_ENTRENA.motivos.includes(m.motivo);

/** `parte`: de 0 a 1, o null si no hay ningún entreno que cuente. */
export function resumir(marcas) {
  const r = { n: marcas.length, cuenta: 0, vino: 0, tarde: 0, margen: 0, faltas: 0, excusadas: 0 };
  for (const m of marcas) {
    if (excusada(m)) { r.excusadas++; continue; }
    r.cuenta++;
    if (m.estado === 'VIENE') { r.vino++; if (m.tarde) r.tarde++; } else if (m.estado === 'MARGEN') r.margen++; else r.faltas++;
  }
  r.parte = r.cuenta ? r.vino / r.cuenta : null;
  return r;
}
export const mesDe = x => diaISO(aFecha(x.fecha)).slice(0, 7);
export const temporadaDeEntreno = x => temporadaDe(diaISO(aFecha(x.fecha)));

/** Reparte en grupos sin cambiar el orden: [[clave, lista]]. */
export function porGrupos(lista, clave) {
  const m = new Map();
  lista.forEach(x => { const k = clave(x), l = m.get(k); if (l) l.push(x); else m.set(k, [x]); });
  return [...m];
}
/** Por qué ha faltado, de más a menos: [[motivo, veces]]. Con lesiones y enfermedades. */
export const motivosDe = marcas => porGrupos(marcas.filter(m => m.estado === 'FALTA'), m => m.motivo ?? '').map(([k, l]) => [k, l.length]).sort((a, b) => b[1] - a[1]);

/** Entrenos seguidos sin faltar: { ahora, mejor }. Una lesión ni suma ni corta. `marcas`, por fecha. */
export function rachaDe(marcas) {
  let ahora = 0, mejor = 0;
  for (const m of marcas) {
    if (excusada(m)) continue;
    ahora = m.estado === 'VIENE' ? ahora + 1 : 0;
    mejor = Math.max(mejor, ahora);
  }
  return { ahora, mejor };
}

// ---- De todos: gestores ---------------------------------------------------------------
let gestor = null, pidiendo = false; // js/entrenos/datos.js, cuando ya se ha descargado
export const esDeGestor = () => estado.esEditor || entrenosPrivados();
function traer() {
  if (gestor) { gestor.cargar(); return; }
  if (pidiendo) return;
  pidiendo = true;
  import('./entrenos/datos.js').then(m => { gestor = m; m.cargar(); avisar(); }).catch(() => {}).finally(() => { pidiendo = false; });
}
let guardado = null;
/**
 * Entrenos ya hechos, por fecha: [{ entreno, fecha, marcas: [{ jugador, id, fecha, estado, motivo, tarde }] }].
 * null si aún no han llegado. Se puede llamar en cada pintado: solo se rehace si algo cambia.
 */
export function sesiones() {
  if (!esDeGestor()) return null;
  traer();
  if (!gestor?.datos.cargado) return null;
  const d = gestor.datos, ahora = Date.now();
  const hechas = d.entrenamientos.filter(e => !e.cancelado && gestor.finDe(e) < ahora);
  const con = [d.entrenamientos, d.entrenamiento_asistencia, d.disponibilidad_entreno, estado.jugadores, estado.bajas, hechas.length];
  if (guardado?.con.every((x, i) => x === con[i])) return guardado.lista;
  const lista = hechas.sort(gestor.porFecha).map(e => ({ entreno: e, fecha: e.fecha,
    marcas: gestor.asistentes(e).map(a => ({ jugador: a.jugador, id: e.id, fecha: e.fecha, estado: a.estado, motivo: a.razon, tarde: a.tarde })) }));
  guardado = { con, lista };
  return lista;
}
/** El fallo al leer los entrenos, si lo hay. */
export const falloSesiones = () => gestor?.datos.error ?? null;
export const reintentar = () => gestor?.cargar(true);

/** Las marcas de cada jugador: [{ jugador, marcas, ...resumir() }]. */
export function porJugador(lista) {
  return porGrupos(lista.flatMap(s => s.marcas), m => m.jugador.id).map(([, marcas]) => ({ jugador: marcas[0].jugador, marcas, ...resumir(marcas) }));
}

// ---- La mía ---------------------------------------------------------------------------
const GUARDADO = 'cdv:asistencia';
const vacia = yo => ({ jugador: yo, marcas: null });
let mia = vacia(null), ultima = 0, enCurso = false, fallo = null;
try { const c = JSON.parse(localStorage.getItem(GUARDADO)); if (Array.isArray(c?.marcas)) mia = c; } catch { /* ilegible: se vuelve a pedir */ }
const anotar = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(mia)); } catch { /* sin espacio: solo dura esta visita */ } };
async function leer(yo) {
  enCurso = true;
  ultima = Date.now();
  try {
    const marcas = await rpcLlave('mi_asistencia', quienEs(yo));
    if (yo !== miJugador()) { ultima = 0; return; }
    const cambia = JSON.stringify(marcas) !== JSON.stringify(mia.marcas);
    mia = { jugador: yo, marcas };
    const habia = fallo;
    fallo = null;
    if (cambia) anotar();
    if (cambia || habia) avisar();
  } catch (e) { // se queda lo que había
    const otro = fallo !== e.message;
    fallo = e.message;
    if (otro && !mia.marcas) avisar();
  } finally { enCurso = false; }
}
/** Mis marcas, por fecha, o null si no han llegado. Se puede llamar en cada pintado: solo pide cada minuto. */
export function mias() {
  const yo = miJugador();
  if (mia.jugador !== yo) { mia = vacia(yo); anotar(); ultima = 0; }
  if (!yo || !unido()) return null;
  if (estado.cargado && !enCurso && Date.now() - ultima > 60_000) leer(yo);
  return mia.marcas;
}

/** El fallo al leer lo mío, si lo hay. */
export const falloMio = () => fallo;

/** ¿Se puede enseñar la asistencia de este jugador en este móvil? La de los demás, solo a los gestores. */
export const puedoVer = id => esDeGestor() || (id === miJugador() && unido());
/** Sus marcas, por fecha, o null si no se pueden ver o no han llegado. */
export function marcasDe(id) {
  if (esDeGestor()) return sesiones()?.flatMap(s => s.marcas.filter(m => m.jugador.id === id)) ?? null;
  return id === miJugador() ? mias() : null;
}
