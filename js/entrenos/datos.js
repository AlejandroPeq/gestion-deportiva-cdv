// Datos de los entrenamientos. Van aparte de js/datos.js: solo
// los leen los editores y solo se piden al entrar en la sección, así no pesan a los demás.
import { estado, pedir, avisar, rpc, entrenosPrivados, multaDeLista, dueno, quienEs, esTecnico } from '../datos.js';
import { bajaEn, MOTIVOS_BAJA, porPlantilla, dorsales } from '../calculos.js';
import { BAJA_ENTRENA } from '../config.js';
import { deNorma } from '../normativa.js';
import { excusada } from '../asistencia.js';
import { aFecha, diaISO, mensaje, aliasCorto } from '../ui.js';
import { sanear, copia } from './campo.js';

const CACHE = 'cdv:entrenos:v1';
const BLOQUE = 'id,entrenamiento_id,ejercicio_id,orden,nombre,categoria,minutos,intensidad,descripcion,jugadores';
const COLUMNAS = {
  entrenamientos: 'id,fecha,duracion,titulo,objetivo,lugar,cancelado,valoracion,notas,lista_cerrada',
  ejercicios: 'id,nombre,categoria,minutos,intensidad,descripcion,tablero,compartido_at',
  entrenamiento_ejercicios: `${BLOQUE},tablero`,
  entrenamiento_asistencia: 'id,entrenamiento_id,jugador_id,tecnico_id,estado,motivo,tarde',
  disponibilidad_entreno: 'id,entrenamiento_id,jugador_id,estado,nota', // lo que dice cada jugador
};
// Sin las columnas nuevas (base de datos sin poner al día) todo sigue como antes: solo faltan los motivos y los retrasos.
const ANTES = { entrenamientos: COLUMNAS.entrenamientos.replace(',lista_cerrada', ''), entrenamiento_asistencia: COLUMNAS.entrenamiento_asistencia.replace(',motivo,tarde', '').replace(',tecnico_id', '') };
let completo = true;
/** true si se puede pasar lista al cuerpo técnico. */
export const conTecnicos = () => COLUMNAS.entrenamiento_asistencia.includes('tecnico_id');
/** true si se pueden apuntar motivos y retrasos. */
export const conMotivos = () => completo;
const TABLAS = Object.keys(COLUMNAS);
const DIAS_CON_PIZARRA = 15; // de las sesiones más antiguas, la pizarra se pide al abrirlas

export const datos = { entrenamientos: [], ejercicios: [], entrenamiento_ejercicios: [], entrenamiento_asistencia: [], disponibilidad_entreno: [], cargado: false, error: null };

// ---- Caché: en el campo muchas veces no hay cobertura ---------------------------
function guardarCache() {
  try { localStorage.setItem(CACHE, JSON.stringify(Object.fromEntries(TABLAS.map(t => [t, datos[t]])))); entrenosPrivados(true); }
  catch { /* sin espacio: funciona sin caché */ }
}
(function leerCache() {
  if (!entrenosPrivados()) return;
  try {
    const c = JSON.parse(localStorage.getItem(CACHE));
    if (!c || !TABLAS.every(t => Array.isArray(c[t]))) return;
    TABLAS.forEach(t => { datos[t] = c[t]; });
    datos.cargado = true;
  } catch { /* ilegible: se ignora */ }
})();
/** Pueden ver la sección los editores y, sin conexión, el móvil en el que ya entró uno. */
export const puedeVer = () => estado.esEditor || entrenosPrivados();

// ---- Lectura --------------------------------------------------------------------
const PAGINA = 1000;
async function leer(tabla, columnas, filtro = x => x) {
  const filas = [];
  for (;;) {
    const r = await pedir(tabla, t => filtro(t.select(columnas)).order('id').range(filas.length, filas.length + PAGINA - 1));
    filas.push(...r);
    if (r.length < PAGINA) return filas;
  }
}
async function leerConRepuesto(tabla) {
  const pedidas = COLUMNAS[tabla]; // las dos tablas se leen a la vez: la otra puede haberlas cambiado ya
  try { return await leer(tabla, pedidas); } catch (e) {
    if (!e.message.startsWith('Falta poner al día') || pedidas === ANTES[tabla]) throw e;
    // Puede faltar solo lo del cuerpo técnico, que es lo último que se añadió.
    if (tabla === 'entrenamiento_asistencia' && pedidas.includes(',tecnico_id')) { COLUMNAS[tabla] = pedidas.replace(',tecnico_id', ''); return leerConRepuesto(tabla); }
    completo = false;
    Object.assign(COLUMNAS, ANTES);
    return leer(tabla, COLUMNAS[tabla]);
  }
}
let enCurso = null, ultima = 0, escrituras = 0;
const cola = new Map(); // entrenamiento -> temporizador del orden y los minutos pendientes
async function leerTodo() {
  try {
    let antes, r;
    do {
      antes = escrituras;
      const [entrenamientos, ejercicios, ligeros, asistencia, respuestas] = await Promise.all([leerConRepuesto('entrenamientos'), leer('ejercicios', COLUMNAS.ejercicios),
        leer('entrenamiento_ejercicios', BLOQUE), leerConRepuesto('entrenamiento_asistencia'),
        leer('disponibilidad_entreno', COLUMNAS.disponibilidad_entreno)]);
      const desde = Date.now() - DIAS_CON_PIZARRA * 864e5;
      const recientes = entrenamientos.filter(e => aFecha(e.fecha) > desde).map(e => e.id);
      const tableros = new Map(datos.entrenamiento_ejercicios.filter(b => b.tablero).map(b => [b.id, b.tablero]));
      for (let i = 0; i < recientes.length; i += 40) {
        (await leer('entrenamiento_ejercicios', 'id,tablero', q => q.in('entrenamiento_id', recientes.slice(i, i + 40)))).forEach(b => tableros.set(b.id, b.tablero));
      }
      r = { entrenamientos, ejercicios, entrenamiento_asistencia: asistencia, disponibilidad_entreno: respuestas, entrenamiento_ejercicios: ligeros.map(b => (tableros.has(b.id) ? { ...b, tablero: tableros.get(b.id) } : b)) };
    } while (antes !== escrituras || cola.size);
    const huella = () => JSON.stringify(TABLAS.map(t => datos[t]));
    const previa = huella(), estaba = datos.cargado && !datos.error;
    Object.assign(datos, r, { cargado: true, error: null });
    ultima = Date.now();
    guardarCache();
    if (!estaba || previa !== huella()) avisar();
  } catch (e) {
    ultima = Date.now() - 45_000; // se reintenta pronto, pero no en cada repintado
    const cambia = datos.error !== e.message;
    datos.error = e.message;
    if (cambia) avisar();
  }
}
/** Pide los datos si hace falta. Se puede llamar en cada pintado: solo actúa cada minuto. */
export function cargar(forzar = false) {
  if (!estado.esEditor || (!forzar && Date.now() - ultima < 60_000)) return enCurso;
  return enCurso ??= leerTodo().finally(() => { enCurso = null; });
}
/** Pizarras de una sesión antigua, que no se descargan con la lista. */
export async function traerTableros(entrenoId) {
  if (!bloquesDe(entrenoId).some(b => !b.tablero)) return false;
  const filas = await leer('entrenamiento_ejercicios', 'id,tablero', q => q.eq('entrenamiento_id', entrenoId));
  const m = new Map(filas.map(f => [f.id, f.tablero]));
  datos.entrenamiento_ejercicios = datos.entrenamiento_ejercicios.map(b => (m.has(b.id) ? { ...b, tablero: m.get(b.id) } : b));
  avisar();
  return true;
}

// ---- Consultas --------------------------------------------------------------------
export const entreno = id => datos.entrenamientos.find(e => e.id === id);
export const bloque = id => datos.entrenamiento_ejercicios.find(b => b.id === id);
export const bloquesDe = id => datos.entrenamiento_ejercicios.filter(b => b.entrenamiento_id === id).sort((a, b) => a.orden - b.orden || (a.id < b.id ? -1 : 1));
export const tableroDe = b => sanear(b?.tablero);
export const sumaMinutos = bs => bs.reduce((t, b) => t + b.minutos, 0);
export const porFecha = (a, b) => aFecha(a.fecha) - aFecha(b.fecha);
export const finDe = e => aFecha(e.fecha).getTime() + e.duracion * 6e4;

const indices = new WeakMap(); // filas de cada tabla por entreno; cada cambio trae una lista nueva
function deSesion(tabla, id) {
  const filas = datos[tabla];
  let m = indices.get(filas);
  if (!m) {
    m = new Map();
    filas.forEach(f => { const l = m.get(f.entrenamiento_id); if (l) l.push(f); else m.set(f.entrenamiento_id, [f]); });
    indices.set(filas, m);
  }
  return m.get(id) ?? [];
}

/**
 * Situación de cada jugador en una sesión: [{ jugador, estado, baja, motivo, razon, tarde, aparte, marcado, aviso }].
 * `motivo` es el de su baja. `razon`, por qué falta: lo que apuntó el gestor o, si no, su baja. Con la lista cerrada solo salen los que están en ella.
 * Manda lo que marca el gestor; después, la baja y lo que ha dicho el jugador (`aviso`). Si no hay nada, viene.
 * `aparte`: su baja le deja ir a recuperarse (BAJA_ENTRENA). Aunque diga que va, no cuenta hasta que se le marca, igual que
 * en la base de datos (va_a_entreno), que lleva con esto el plazo de las multas.
 */
export function asistentes(e) {
  const marcas = new Map(deSesion('entrenamiento_asistencia', e.id).map(a => [a.jugador_id, a]));
  const avisos = new Map(deSesion('disponibilidad_entreno', e.id).map(a => [a.jugador_id, a]));
  const dia = diaISO(aFecha(e.fecha));
  return estado.jugadores.filter(j => marcas.has(j.id) || (j.activo && !e.lista_cerrada)).sort(porPlantilla).map(j => {
    const baja = bajaEn(estado, j.id, dia), aviso = avisos.get(j.id), marca = marcas.get(j.id);
    const situacion = marca?.estado ?? (baja || aviso?.estado === 'NO' ? 'FALTA' : 'VIENE');
    return { jugador: j, estado: situacion, razon: situacion === 'VIENE' ? null : marca?.motivo ?? baja?.motivo ?? null, tarde: situacion === 'VIENE' && !!marca?.tarde, baja: baja && MOTIVOS_BAJA[baja.motivo], motivo: baja?.motivo, aparte: !!baja && BAJA_ENTRENA.motivos.includes(baja.motivo), marcado: marcas.has(j.id), aviso };
  });
}
/** Lo marcado del cuerpo técnico en una sesión. No entra en asistentes(): ni en los ejercicios ni en los porcentajes. */
export const marcasTecnicos = e => deSesion('entrenamiento_asistencia', e.id).filter(a => a.tecnico_id != null);
/** Lesionado o enfermo que no entrenó con el grupo: ese día no cuenta en su porcentaje de asistencia. */
export const excusado = a => excusada({ estado: a.estado, motivo: a.razon });
export const disponibles = e => asistentes(e).filter(a => a.estado === 'VIENE').map(a => a.jugador);

/** Cómo se rotula un jugador real en la pizarra. */
export function rotulos() {
  const dorsal = dorsales(estado), m = new Map(estado.jugadores.map(j => [j.id, j]));
  return id => {
    const j = m.get(id);
    return j && { dorsal: dorsal(j), nombre: aliasCorto(j), iniciales: j.nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() };
  };
}

// ---- Escritura --------------------------------------------------------------------
function poner(tabla, filas, borrar = () => false) {
  escrituras++;
  const ids = new Set(filas.map(f => f.id));
  datos[tabla] = datos[tabla].filter(f => !ids.has(f.id) && !borrar(f)).concat(filas);
  guardarCache();
  avisar();
}
export async function guardar(tabla, { id, ...campos }) {
  await vaciarCola();
  const fila = await pedir(tabla, t => (id ? t.update(campos).eq('id', id) : t.insert(campos)).select(COLUMNAS[tabla]).single());
  poner(tabla, [fila]);
  return fila;
}
export async function eliminar(tabla, id) {
  await pedir(tabla, t => t.delete().eq('id', id).select('id').single());
  if (tabla === 'entrenamientos') {
    clearTimeout(cola.get(id));
    cola.delete(id);
    datos.entrenamiento_ejercicios = datos.entrenamiento_ejercicios.filter(b => b.entrenamiento_id !== id);
    datos.entrenamiento_asistencia = datos.entrenamiento_asistencia.filter(a => a.entrenamiento_id !== id);
    datos.disponibilidad_entreno = datos.disponibilidad_entreno.filter(a => a.entrenamiento_id !== id);
  }
  poner(tabla, [], f => f.id === id);
}
const filaBloque = (entrenoId, x, orden) => ({
  entrenamiento_id: entrenoId, ejercicio_id: x.catalogo ? null : x.ejercicio_id ?? null, orden,
  nombre: x.nombre, categoria: x.categoria, minutos: x.minutos, intensidad: x.intensidad, descripcion: x.descripcion ?? null, tablero: copia(x.tablero ?? {}),
});
/** Añade ejercicios al final de una sesión (del catálogo, de la biblioteca o de otra sesión). */
export async function anadir(entrenoId, lista) {
  if (!lista.length) return [];
  await vaciarCola();
  const ultimo = bloquesDe(entrenoId).at(-1)?.orden ?? 0;
  const filas = await pedir('entrenamiento_ejercicios', t => t.insert(lista.map((x, i) => filaBloque(entrenoId, x, ultimo + i + 1))).select(COLUMNAS.entrenamiento_ejercicios));
  poner('entrenamiento_ejercicios', filas);
  return filas;
}
export async function crearEntreno(campos, lista) {
  const e = await guardar('entrenamientos', campos);
  try { await anadir(e.id, lista); }
  catch (err) { mensaje(`Entreno creado, pero sin ejercicios: ${err.message}`, { error: true }); }
  return e;
}
/** Otra sesión igual en otra fecha: mismos ejercicios y pizarras, sin asistencia ni valoración. */
export async function copiarEntreno(e, campos) {
  await traerTableros(e.id);
  return crearEntreno({ duracion: e.duracion, titulo: e.titulo, objetivo: e.objetivo, lugar: e.lugar, ...campos }, bloquesDe(e.id));
}
/**
 * `id`: de un jugador o, para el cuerpo técnico, 't' y su número. `motivo` (si falta) y `tarde` (si viene) se quitan solos al cambiar de situación. `multa`: el motivo de js/normativa.js que le toca, o null.
 * La base de datos la pone, la cambia o la retira. Devuelve { multa, quitada, ya, sigue }: qué ha pasado con ella.
 */
export async function marcar(entrenoId, id, situacion, { motivo = null, tarde = false, multa = null } = {}) {
  const suya = a => a.entrenamiento_id === entrenoId && dueno(a) === id;
  const suyo = { p_entreno: entrenoId, p_jugador: null, ...quienEs(id), p_estado: situacion, p_motivo: motivo, p_tarde: tarde };
  const hecho = ({ asistencia, ...r }) => { multaDeLista(r); poner('entrenamiento_asistencia', [asistencia], suya); return r; };
  const siFalta = e => { if (e.codigo !== 'PGRST202') throw e; }; // la base de datos no tiene esa función: sin poner al día
  try { return hecho(await rpc('marcar_asistencia', { ...suyo, p_partido: null, ...deNorma('ENTRENAMIENTO', multa) })); } catch (e) { siFalta(e); }
  if (esTecnico(id)) throw new Error('Para pasar lista al cuerpo técnico falta poner al día la base de datos.');
  // La versión anterior solo sabe poner la multa de «Llegar tarde».
  try {
    const r = hecho(await rpc('pasar_lista', { ...suyo, p_importe: multa === 'TARDE' ? deNorma('ENTRENAMIENTO', multa).p_importe : null }));
    return { ...r, sinPoner: !!multa && !r.multa && !r.ya };
  } catch (e) { siFalta(e); }
  const [fila] = await pedir('entrenamiento_asistencia', t => t.upsert({ entrenamiento_id: entrenoId, jugador_id: id, estado: situacion, ...(completo && { motivo, tarde }) }, { onConflict: 'entrenamiento_id,jugador_id' })
    .select(COLUMNAS.entrenamiento_asistencia));
  if (!fila) throw new Error('No se ha guardado: tu usuario no tiene permiso de edición.');
  poner('entrenamiento_asistencia', [fila], suya);
  return { sinPoner: !!multa };
}

// ---- Orden y minutos: se ven al instante y se envían juntos al parar de tocar ------
/** `plan`: bloques en su orden nuevo, con sus minutos. */
export function planificar(entrenoId, plan) {
  escrituras++;
  const nuevos = new Map(plan.map((b, i) => [b.id, { ...b, orden: i + 1 }]));
  datos.entrenamiento_ejercicios = datos.entrenamiento_ejercicios.map(b => nuevos.get(b.id) ?? b);
  clearTimeout(cola.get(entrenoId));
  cola.set(entrenoId, setTimeout(() => enviar(entrenoId), 900));
  avisar();
}
async function enviar(entrenoId) {
  if (!cola.has(entrenoId)) return;
  clearTimeout(cola.get(entrenoId));
  cola.delete(entrenoId);
  guardarCache();
  try {
    const bs = bloquesDe(entrenoId);
    const n = await rpc('ordenar_entrenamiento', { p_entrenamiento: entrenoId, p_plan: bs.map(b => ({ id: b.id, minutos: b.minutos })) });
    if (bs.length && !n) throw new Error('No se ha guardado: tu usuario no tiene permiso de edición o el entreno ya no existe.');
  } catch (e) {
    mensaje(e.message, { error: true });
    cargar(true); // vuelve a lo que hay guardado
  }
}
export const vaciarCola = () => Promise.all([...cola.keys()].map(enviar));
document.addEventListener('visibilitychange', () => { if (document.hidden) vaciarCola(); });

// ---- Reparto automático de jugadores -------------------------------------------------
const barajar = l => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; } return r; };
/**
 * Coloca jugadores en las fichas libres de un tablero, cada uno en su línea si la ficha la
 * pide. Con `mezclar` rehace el reparto entero con grupos parejos. Devuelve cuántos coloca.
 */
export function repartir(tab, jugadores, mezclar = false) {
  const fichas = tab.piezas.filter(p => p.t === 'j');
  if (mezclar) fichas.forEach(p => { delete p.j; });
  const puestos = new Set(fichas.map(p => p.j).filter(Boolean));
  let libres = (mezclar ? barajar(jugadores) : jugadores).filter(j => !puestos.has(j.id)), n = 0;
  const dar = (p, j) => { p.j = j.id; libres = libres.filter(x => x !== j); n++; };
  const huecos = () => fichas.filter(p => !p.j);
  // Primero los puestos con línea, el portero antes que nadie.
  for (const linea of ['POR', 'DEF', 'MED', 'DEL']) for (const p of huecos().filter(x => x.r === linea)) {
    const j = libres.find(x => x.posicion === linea);
    if (j) dar(p, j);
  }
  // Después, uno a cada equipo por turnos y por líneas, para que queden parejos.
  const peso = j => ['DEF', 'MED', 'DEL', 'POR'].indexOf(j.posicion) >>> 0;
  libres.sort((a, b) => peso(a) - peso(b));
  const equipos = new Map();
  huecos().forEach(p => equipos.set(p.e, [...(equipos.get(p.e) ?? []), p]));
  while (libres.length && [...equipos.values()].some(l => l.length)) {
    for (const l of equipos.values()) {
      const p = l.shift();
      if (!p || !libres.length) continue;
      const j = p.r === 'POR' ? libres.find(x => x.posicion === 'POR') ?? libres.at(-1) : libres.find(x => x.posicion !== 'POR') ?? libres[0];
      dar(p, j);
    }
  }
  return n;
}
/** Asistentes que no están en la pizarra. */
export const sinSitio = (tab, jugadores) => { const s = new Set(tab.piezas.map(p => p.j)); return jugadores.filter(j => !s.has(j.id)); };
