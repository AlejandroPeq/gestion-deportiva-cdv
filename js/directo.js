// El partido en directo: el reloj, lo que apunta el gestor desde la banda y cómo le llega a quien lo sigue.
//
//   · Cada cosa que pasa es una fila de `partido_sucesos` con su minuto. La base de datos la suma sola en las cifras del jugador
//     (aplicar_suceso, en supabase/1_base_de_datos.sql), así que Datos, el campo y las estadísticas ven lo mismo.
//   · Lo que apunta el gestor pasa por una cola guardada en el móvil: se ve al instante y, sin cobertura, se manda cuando vuelve.
//   · A los demás les llega un aviso por Supabase Realtime («hay algo nuevo», sin datos) y lo leen de las tablas. Si el aviso no
//     llega, se lee cada pocos segundos (DIRECTO.cada, en js/config.js). Solo con la app delante y un partido en juego.
//
// Las piezas que se pintan están en js/directo/. Todo se ajusta en DIRECTO, en js/config.js.
import { DIRECTO, HORAS_PARTIDO } from './config.js';
import { estado, partido, jugador, alCambiar, avisar, leerDirecto, mandarDirecto, tablaLeida, hayTabla } from './datos.js';
import { canal } from './directo/canal.js';
import { sinHora, colocarOnce, participacionesDe } from './calculos.js';
import { aFecha, mensaje } from './ui.js';

const MIN = 60_000;
const porOrden = (a, b) => (a.minuto == null) - (b.minuto == null) || (a.parte ?? 1) - (b.parte ?? 1) || a.minuto - b.minuto || (a.cuando < b.cuando ? -1 : 1);

// ---- La cola de este móvil ----------------------------------------------------------------
// [{ op: 'poner' | 'quitar' | 'minuto' | 'reloj' | 'sin-reloj', fila }], por orden.
const COLA = 'cdv:directo:cola';
let cola = [];
try { cola = JSON.parse(localStorage.getItem(COLA)) ?? []; } catch { /* sin almacenamiento */ }
const guardarCola = () => { try { cola.length ? localStorage.setItem(COLA, JSON.stringify(cola)) : localStorage.removeItem(COLA); } catch { /* sigue en memoria */ } };
/** Cuántas cosas quedan por mandar de ese partido. */
export const porMandar = id => cola.filter(c => c.fila.partido_id === id && !c.hecha).length;
let sinRed = false;
export const estaSinRed = () => sinRed || estado.sinConexion || !navigator.onLine;

const mios = new Set(); // lo que se apunta en este móvil no se celebra aquí
function encolar(op, fila) {
  if (op === 'poner') mios.add(fila.id);
  // Quitar algo que aún no ha salido del móvil: ni se manda.
  const suya = op === 'quitar' && cola.find(c => c.op === 'poner' && c.fila.id === fila.id && !c.va && !c.hecha);
  cola = suya ? cola.filter(c => c.fila.id !== fila.id) : [...cola, { op, fila }];
  guardarCola();
  avisar();
  vaciarCola();
}

/** Fallos que no se arreglan repitiendo: el dato no vale o no hay permiso. Lo demás (red, sesión que se renueva) se reintenta. */
const sinArreglo = e => /^(22|23|42|P0|CDV|PGRST2)/.test(e.codigo ?? '');
let vaciando = false, reintento = 0;
async function vaciarCola() {
  // Sin sesión de gestor no se manda, pero tampoco se pierde: espera a que vuelva a entrar.
  if (vaciando || !cola.length || !estado.cargado || !estado.esEditor) return;
  vaciando = true;
  clearTimeout(reintento);
  try {
    for (let c; (c = cola.find(x => !x.hecha));) {
      c.va = true;
      try { await mandarDirecto(c); } catch (e) {
        c.va = false;
        if (!sinArreglo(e)) throw e;
        mensaje(e.message, { error: true });
      }
      c.hecha = true;
      guardarCola();
    }
    sinRed = false;
  } catch {
    sinRed = true;
    reintento = setTimeout(vaciarCola, 8000);
  }
  // Lo mandado sigue contando desde la cola hasta que se lee ya guardado: así ninguna cifra parpadea.
  for (const id of new Set(cola.filter(c => c.hecha).map(c => c.fila.partido_id))) {
    if (await leer(id)) cola = cola.filter(c => !c.hecha || c.fila.partido_id !== id);
    else if (!sinRed) { sinRed = true; reintento = setTimeout(vaciarCola, 8000); }
  }
  guardarCola();
  vaciando = false;
  avisar();
  if (!sinRed && cola.length) vaciarCola(); // lo que se haya apuntado mientras tanto
}
addEventListener('online', vaciarCola);

// ---- Lo que hay: lo guardado más lo que espera en la cola -----------------------------------
/** El reloj de un partido: { inicio_1, fin_1, inicio_2, fin_2, parte }, o null si no se ha dado el comienzo. */
export function directoDe(id) {
  const c = cola.findLast(x => x.fila.partido_id === id && x.op.endsWith('reloj'));
  if (c) return c.op === 'reloj' ? c.fila : null;
  return estado.partido_directo.find(d => d.partido_id === id) ?? null;
}
/** Lo que ha pasado en un partido, por orden. Lo que no tiene minuto (apuntado después del final), detrás. */
export function sucesosDe(id) {
  const m = new Map(estado.partido_sucesos.filter(s => s.partido_id === id).map(s => [s.id, s]));
  for (const { op, fila } of cola) {
    if (fila.partido_id !== id) continue;
    if (op === 'poner' && !m.has(fila.id)) m.set(fila.id, fila);
    else if (op === 'quitar') m.delete(fila.id);
    else if (op === 'minuto' && m.has(fila.id)) m.set(fila.id, { ...m.get(fila.id), minuto: fila.minuto });
  }
  return [...m.values()].sort(porOrden);
}
/** Una cifra de un jugador en el partido (`x`, su participación), contando lo que aún no se ha mandado. */
export function cuenta(x, campo) {
  const hay = id => estado.partido_sucesos.some(s => s.id === id);
  const suyo = f => f.partido_id === x.partido_id && f.jugador_id === x.jugador_id && f.tipo === campo;
  const mas = cola.filter(c => c.op === 'poner' && suyo(c.fila) && !hay(c.fila.id)).length, menos = cola.filter(c => c.op === 'quitar' && suyo(c.fila) && hay(c.fila.id)).length;
  return Math.max(0, Number(x[campo] ?? 0) + mas - menos);
}
/** Las participaciones de un partido con sus cifras al momento. */
const CIFRAS = Object.keys(DIRECTO.sucesos).filter(t => !['propia', 'gol_rival', 'segunda', 'cambio'].includes(t));
export const participacionesVivas = id => participacionesDe(estado, id).map(x => (cola.length ? { ...x, ...Object.fromEntries(CIFRAS.map(c => [c, c === 'roja' ? cuenta(x, c) > 0 : cuenta(x, c)])) } : x));

// ---- El reloj ------------------------------------------------------------------------------
/** false si se ha quitado en js/config.js o la base de datos aún no lo tiene. */
export const hayDirecto = () => DIRECTO.activo && hayTabla('partido_directo') && hayTabla('partido_sucesos');
const abandonado = d => !d.fin_2 && Date.now() - aFecha(d.inicio_1) > DIRECTO.horas * 60 * MIN;
/** null (sin comienzo), 'PRIMERA', 'DESCANSO', 'SEGUNDA' o 'FINAL'. */
export function fase(id) {
  const d = hayDirecto() && directoDe(id);
  return !d ? null : d.fin_2 ? 'FINAL' : d.inicio_2 ? 'SEGUNDA' : d.fin_1 ? 'DESCANSO' : 'PRIMERA';
}
/** Se está jugando y se puede seguir. */
export const enJuego = p => { const f = p?.estado === 'PROGRAMADO' && fase(p.id); return !!f && f !== 'FINAL' && !abandonado(directoDe(p.id)); };
/** El partido que se está jugando ahora, si lo hay. */
export const partidoVivo = () => estado.partido_directo.concat(cola.filter(c => c.op === 'reloj').map(c => c.fila)).map(d => partido(d.partido_id)).find(enJuego) ?? null;
/** Ha terminado en la app, pero el resultado oficial no ha llegado. */
export const recienAcabado = p => p?.estado === 'PROGRAMADO' && fase(p.id) === 'FINAL';
/** Le toca empezar: el gestor ya puede dar el comienzo. */
export function porEmpezar(p) {
  if (!hayDirecto() || !tablaLeida('partido_directo') || p?.estado !== 'PROGRAMADO' || directoDe(p.id)) return false;
  const falta = aFecha(p.fecha) - Date.now();
  return falta < (sinHora(p) ? 0 : DIRECTO.antes * MIN) && falta > -(sinHora(p) ? 24 : HORAS_PARTIDO) * 60 * MIN;
}
/** Parte y minuto de juego en este momento; null en el descanso y después del final. */
export function ahora(id) {
  const d = directoDe(id), f = fase(id);
  if (f !== 'PRIMERA' && f !== 'SEGUNDA') return null;
  const parte = f === 'PRIMERA' ? 1 : 2;
  const van = Math.max(0, Math.floor((Date.now() - aFecha(parte === 1 ? d.inicio_1 : d.inicio_2)) / MIN)) + 1;
  return { parte, minuto: Math.min(130, (parte === 1 ? 0 : d.parte) + van) };
}
/** «34′» o, en el descuento, «45+2′». `d`: el reloj; sin él, partes de DIRECTO.parte. */
export function textoMinuto({ parte, minuto }, d) {
  if (minuto == null) return '';
  const tope = (d?.parte ?? DIRECTO.parte) * (parte === 1 ? 1 : 2);
  return parte && minuto > tope ? `${tope}+${minuto - tope}′` : `${minuto}′`;
}
/** Lo que dice el reloj: el minuto, o la fase si está parado. */
export function textoReloj(id) {
  const a = ahora(id);
  return a ? textoMinuto(a, directoDe(id)) : DIRECTO.textos.fases[fase(id)] ?? '';
}
/** Cuánto va del partido, de 0 a 1. */
export function avance(id) {
  const d = directoDe(id), a = ahora(id), f = fase(id);
  return f === 'FINAL' ? 1 : f === 'DESCANSO' ? .5 : a ? Math.min(a.parte / 2, a.minuto / (d.parte * 2)) : 0;
}

// ---- El marcador y quién está en el campo ----------------------------------------------------
/** [nuestros goles, los del rival] según lo apuntado. */
export function marcador(id) {
  const ss = sucesosDe(id), n = t => ss.filter(s => s.tipo === t).length;
  // También valen los goles que se apuntaran antes de dar el comienzo.
  return [Math.max(n('goles'), participacionesDe(estado, id).reduce((t, x) => t + cuenta(x, 'goles'), 0)) + n('propia'), n('gol_rival')];
}
/** El partido con el marcador de ahora, para las piezas que esperan un partido jugado. */
export const conMarcador = p => { const [goles_favor, goles_contra] = marcador(p.id); return { ...p, goles_favor, goles_contra }; };
/** Los once de ahora, con su sitio: { dentro: [{ jugador, pos_x, pos_y, ... }], fuera: [participación] }. Sin el once puesto, `dentro` va vacío. */
export function enCampo(id) {
  const xs = participacionesVivas(id).map(x => ({ ...x, jugador: jugador(x.jugador_id) })).filter(x => x.jugador);
  const dentro = new Map(colocarOnce(xs.filter(x => x.titular)).lista.map(x => [x.jugador_id, x])), amarillas = new Map();
  for (const s of sucesosDe(id)) {
    if (s.tipo === 'amarillas') amarillas.set(s.jugador_id, (amarillas.get(s.jugador_id) ?? 0) + 1);
    if (s.tipo === 'roja' || (s.tipo === 'amarillas' && amarillas.get(s.jugador_id) === 2)) dentro.delete(s.jugador_id);
    if (s.tipo !== 'cambio') continue;
    const sale = dentro.get(s.jugador_id), entra = xs.find(x => x.jugador_id === s.otro_id);
    if (!sale || !entra) continue;
    dentro.delete(s.jugador_id);
    dentro.set(s.otro_id, { ...entra, pos_x: sale.pos_x, pos_y: sale.pos_y });
  }
  return { dentro: [...dentro.values()], fuera: xs.filter(x => !dentro.has(x.jugador_id)) };
}

// ---- Lo que hace el gestor ------------------------------------------------------------------
/** Cuándo se apunta lo que se toca ahora. En el descanso, al final de la primera parte; después del final, sin minuto. */
function momentoDe(id) {
  const d = directoDe(id), f = fase(id);
  if (f === 'DESCANSO') return { parte: 1, minuto: Math.min(130, Math.max(1, Math.ceil((aFecha(d.fin_1) - aFecha(d.inicio_1)) / MIN))) };
  return (!abandonado(d) && ahora(id)) || { parte: null, minuto: null };
}
/** Apunta algo en el minuto de ahora. Devuelve la fila. */
export function apuntar(id, tipo, jugador_id = null, otro_id = null) {
  const a = momentoDe(id);
  const fila = { id: crypto.randomUUID(), partido_id: id, tipo, ...a, jugador_id, otro_id, cuando: new Date().toISOString() };
  encolar('poner', fila);
  navigator.vibrate?.(tipo === 'goles' ? [30, 60, 90] : 18);
  return fila;
}
export const quitar = s => encolar('quitar', s);
/** Corrige el minuto de algo ya apuntado, sin salirse de su parte. */
export function moverMinuto(s, n) {
  const d = directoDe(s.partido_id), desde = s.parte === 2 ? d.parte + 1 : 1, minuto = Math.min(130, Math.max(desde, s.minuto + n));
  if (minuto !== s.minuto) encolar('minuto', { ...s, minuto });
}
const yaMismo = () => new Date().toISOString();
const ponerReloj = (id, cambios) => { const { inicio_1 = null, fin_1 = null, inicio_2 = null, fin_2 = null, parte = DIRECTO.parte } = { ...directoDe(id), ...cambios }; encolar('reloj', { partido_id: id, inicio_1, fin_1, inicio_2, fin_2, parte }); };
export const comenzar = id => ponerReloj(id, { inicio_1: yaMismo() });
export const descansar = id => ponerReloj(id, { fin_1: yaMismo() });
export const segundaParte = id => ponerReloj(id, { inicio_2: yaMismo() });
export const terminar = id => ponerReloj(id, { fin_2: yaMismo() });
/** Un paso atrás en el reloj, por si se tocó sin querer. */
export function pasoAtras(id) {
  const ultimo = { FINAL: 'fin_2', SEGUNDA: 'inicio_2', DESCANSO: 'fin_1' }[fase(id)];
  if (ultimo) ponerReloj(id, { [ultimo]: null }); else encolar('sin-reloj', { partido_id: id });
}
/** Adelanta o atrasa el reloj un minuto: mueve la hora a la que empezó esta parte. */
export function ajustarReloj(id, n) {
  const d = directoDe(id), k = fase(id) === 'SEGUNDA' ? 'inicio_2' : 'inicio_1';
  const t = Math.min(Date.now(), Math.max(k === 'inicio_2' ? +aFecha(d.fin_1) : 0, +aFecha(d[k]) - n * MIN));
  ponerReloj(id, { [k]: new Date(t).toISOString() });
}

// ---- Seguirlo -------------------------------------------------------------------------------
let escucha = false, leido = 0, leyendo = null, otra = false;
/** Trae lo último de un partido. Devuelve si lo ha conseguido. */
async function leer(id) {
  if (leyendo) { otra = true; return leyendo; }
  leyendo = (async () => {
    let bien;
    do {
      otra = false; leido = Date.now();
      try { await leerDirecto(id); bien = true; } catch (e) { bien = false; console.warn(`Directo: ${e.message}`); }
    } while (otra);
    return bien;
  })().finally(() => { leyendo = null; });
  return leyendo;
}
/** El partido que hay que vigilar: el que se juega o el que está a punto de empezar. */
const vigilado = () => partidoVivo() ?? estado.partidos.find(porEmpezar) ?? null;
/** Recién terminado aún puede corregirse algo: se sigue escuchando un rato. */
const recienTerminado = () => estado.partido_directo.some(d => d.fin_2 && Date.now() - aFecha(d.inicio_1) < DIRECTO.horas * 60 * MIN && recienAcabado(partido(d.partido_id)));
function latido() {
  if (document.hidden || !navigator.onLine || !estado.cargado || !hayDirecto()) return;
  const p = vigilado();
  if (p && Date.now() - leido > DIRECTO.cada[escucha ? 'conAviso' : 'sinAviso'] * 1000) leer(p.id);
}
/** El aviso de «hay algo nuevo». Solo se escucha cuando hay partido: el resto del tiempo no hay ninguna conexión abierta. */
const escuchar = canal({
  cual: () => (DIRECTO.activo && !document.hidden && estado.cargado && hayDirecto() && (vigilado() || recienTerminado()) ? 'directo' : null),
  abrir(cliente) {
    const c = cliente.channel('directo'); // el mismo nombre que en avisar_directo(), en la base de datos
    c.on('broadcast', { event: 'cambio' }, ({ payload }) => {
      const id = payload?.partido;
      // Muchos avisos seguidos son una sola lectura, y solo de un partido que exista.
      if (partido(id) && !document.hidden) setTimeout(() => leer(id), Math.max(0, 700 - (Date.now() - leido)));
    });
    return c.subscribe(s => { escucha = s === 'SUBSCRIBED'; });
  },
  cerrar() { escucha = false; },
});

// ---- Los goles que llegan -------------------------------------------------------------------
let vistos = null; // null: aún no se ha mirado, así que lo que haya no es nuevo
/** Al llegar un gol nuestro o del rival que no se ha apuntado aquí se lanza 'cdv:gol' en window, con { partido, suceso }. */
function mirarGoles() {
  if (!estado.cargado) return;
  const goles = estado.partido_sucesos.filter(s => ['goles', 'propia', 'gol_rival'].includes(s.tipo));
  const nuevos = vistos ? goles.filter(s => !vistos.has(s.id) && !mios.has(s.id) && Date.now() - aFecha(s.cuando) < 4 * MIN) : [];
  vistos = new Set(goles.map(s => s.id));
  const s = nuevos.sort(porOrden).at(-1), p = s && partido(s.partido_id);
  if (enJuego(p)) setTimeout(() => dispatchEvent(new CustomEvent('cdv:gol', { detail: { partido: p, suceso: s } })));
}

/** Pone al día lo que depende del reloj sin repintar: [data-pd-reloj] y [data-pd-avance], con el id del partido. */
let ultimaFase = '';
function tic() {
  document.querySelectorAll('[data-pd-reloj]').forEach(e => { const t = textoReloj(e.dataset.pdReloj); if (e.textContent !== t) e.textContent = t; });
  document.querySelectorAll('[data-pd-avance]').forEach(e => e.style.setProperty('--avance', avance(e.dataset.pdAvance).toFixed(4)));
  escuchar();
  // Al llegar la hora de poder dar el comienzo, o al caducar un directo abandonado, se repinta una vez.
  const p = vigilado(), f = p ? `${p.id}${fase(p.id)}` : '';
  if (f !== ultimaFase) { const primera = ultimaFase === ''; ultimaFase = f; if (!primera || f) avisar(); }
}

if (DIRECTO.activo) {
  alCambiar(mirarGoles);
  setInterval(tic, 1000);
  setInterval(latido, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { leido = 0; latido(); vaciarCola(); } escuchar(); });
  alCambiar(() => { if (!sinRed) vaciarCola(); }); // lo que quedara por mandar al cerrar la app
}
