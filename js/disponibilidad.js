// Disponibilidad: si cada jugador puede ir a los partidos y a los entrenos (supabase/31_disponibilidad.sql).
//
// El jugador solo recibe lo suyo, con la llave de su móvil: sus respuestas y, de los entrenos, la
// fecha, la duración y el lugar. Los gestores leen las de todos: las de los partidos en
// `estado.disponibilidad` y las de los entrenos en js/entrenos/datos.js.
// Lo usan Inicio, el partido, la convocatoria, la cuenta y la vista Disponibilidad. Clases con prefijo dsp-; la tarjeta de Inicio es semana-dsp porque .pieza da color a lo que contiene "p-".
import { estado, jugador, hayTabla, rpcLlave, refrescar, avisar } from './datos.js';
import { bajaEn, MOTIVOS_BAJA, porPlantilla, porFecha } from './calculos.js';
import { DIAS_DISPONIBILIDAD } from './config.js';
import { html, icono, hoja, mensaje, aFecha, dia, diaISO, diaLargo, hora } from './ui.js';
import { miJugador, unido, elegirJugador } from './identidad.js';
import { nombreEquipo } from './vistas/comunes.js';

/** clave: [icono, botón, lo que se lee del jugador, lo que se le dice al contestar]. */
export const ESTADOS = {
  SI: ['hecho', 'Puedo', 'Puede', 'cuentan contigo'],
  DUDA: ['duda', 'No lo sé', 'Duda', 'avisa cuando lo sepas'],
  NO: ['cerrar', 'No puedo', 'No puede', 'no vas'],
};

// ---- Lo mío ---------------------------------------------------------------------
const GUARDADO = 'cdv:disponibilidad';
const vacia = yo => ({ jugador: yo, hay: null, partidos: [], entrenos: [] });
let mia = vacia(null);
try {
  const c = JSON.parse(localStorage.getItem(GUARDADO));
  if (Array.isArray(c?.partidos) && Array.isArray(c.entrenos)) mia = c;
} catch { /* ilegible: se vuelve a pedir */ }
const anotar = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(mia)); } catch { /* sin espacio: solo dura esta visita */ } };

let ultima = 0, enCurso = null, escrituras = 0;
async function leer(yo) {
  const antes = escrituras;
  try {
    const r = await rpcLlave('mi_disponibilidad', { p_jugador: yo });
    if (antes !== escrituras || yo !== miJugador()) { ultima = 0; return; } // ha cambiado algo mientras: se pide otra vez
    poner({ jugador: yo, hay: true, ...r });
  } catch (e) {
    if (e.codigo === 'PGRST202') poner({ ...vacia(yo), hay: false }); // falta ejecutar el SQL 31
    else ultima = Date.now() - 45_000; // sin red: se reintenta pronto
  }
}
function poner(nueva) {
  const cambia = JSON.stringify(nueva) !== JSON.stringify(mia);
  mia = nueva;
  if (cambia) { anotar(); avisar(); }
}
/** Pide lo mío si hace falta. Se puede llamar en cada pintado: solo actúa cada minuto. */
export function cargarMia() {
  const yo = miJugador();
  if (mia.jugador !== yo) { mia = vacia(yo); anotar(); ultima = 0; }
  if (!yo || !unido() || !estado.cargado || enCurso || Date.now() - ultima < 60_000) return;
  ultima = Date.now();
  enCurso = leer(yo).finally(() => { enCurso = null; });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) cargarMia(); });

/** true si el jugador de este móvil puede contestar. */
export const contesto = () => !!miJugador() && mia.jugador === miJugador() && mia.hay === true && !!jugador(miJugador())?.activo;
export const sinInstalar = () => mia.hay === false;

const ms = v => aFecha(v).getTime();
/** A las 00:00 figuran los partidos sin hora: valen todo el día. */
const sinHora = v => hora(v) === '00:00';
const limite = p => ms(p.fecha) + (sinHora(p.fecha) ? 864e5 : 0);
export const admite = p => p.estado === 'PROGRAMADO' && limite(p) > Date.now();
/** Partidos a los que aún se puede contestar, de cualquier temporada. */
export const partidosAbiertos = () => estado.partidos.filter(admite).sort(porFecha);
const cerca = v => ms(v) - Date.now() < DIAS_DISPONIBILIDAD * 864e5;
/** El partido por el que se pregunta esta semana, si lo hay. */
export const deLaSemana = () => { const p = partidosAbiertos()[0]; return p && cerca(p.fecha) ? p : null; };
export const miRespuesta = partidoId => mia.partidos.find(d => d.partido_id === partidoId) ?? null;
export const misEntrenos = () => mia.entrenos.filter(e => ms(e.fecha) > Date.now());
/** true si a este jugador le falta decir si puede ir al próximo partido. */
export const meFalta = () => { const p = contesto() && deLaSemana(); return !!p && !miRespuesta(p.id); };

async function responder(clase, id, situacion, nota) {
  const yo = miJugador(), antes = mia, esPartido = clase === 'partido';
  escrituras++;
  // Se ve al momento; si la base de datos no lo acepta, vuelve atrás.
  poner(esPartido
    ? { ...mia, partidos: [...mia.partidos.filter(d => d.partido_id !== id), { partido_id: id, estado: situacion, nota: nota || null, por_gestor: false }] }
    : { ...mia, entrenos: mia.entrenos.map(e => (e.id === id ? { ...e, estado: situacion, nota: nota || null } : e)) });
  try {
    await rpcLlave(esPartido ? 'responder_disponibilidad' : 'responder_entreno',
      { p_jugador: yo, [esPartido ? 'p_partido' : 'p_entreno']: id, p_estado: situacion, p_nota: nota || null });
  } catch (e) { poner(antes); throw e; }
  if (estado.esEditor) refrescar(); // es gestor y jugador: también cambia en la lista de todos
}

const actual = (clase, id) => (clase === 'partido' ? miRespuesta(id) : mia.entrenos.find(e => e.id === id));
function formNota(clase, id) {
  const r = actual(clase, id);
  hoja({
    titulo: 'Tu nota', boton: 'Guardar',
    cuerpo: html`<label class="campo"><span>Algo que deban saber</span><input name="nota" maxlength="120" autocomplete="off" placeholder="Trabajo, llego justo, molestias…" value="${r?.nota}"></label>
      <p class="cita-nota">Solo la leen los gestores.</p>`,
    async alEnviar(d) { await responder(clase, id, r.estado, d.get('nota').trim()); mensaje('Nota guardada'); },
  });
}

/** Acciones para las vistas que muestran los botones. */
export const accionesDisponibilidad = {
  async disponer({ dataset: { clase, id, valor } }) {
    if (!miJugador() && !await elegirJugador({ texto: 'Para decir si puedes ir a los partidos y a los entrenos.' })) return;
    const r = actual(clase, id);
    if (r?.estado === valor) return;
    await responder(clase, id, valor, valor === 'SI' ? '' : r?.nota);
    mensaje(`Anotado: ${ESTADOS[valor][3]}`, valor === 'SI' ? {} : { accion: 'Añadir motivo', alPulsar: () => formNota(clase, id) });
  },
  'nota-disponible': ({ dataset: { clase, id } }) => formNota(clase, id),
};

// ---- Piezas -----------------------------------------------------------------------
const fSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });
const semana = v => fSemana.format(aFecha(v));
/** "Sábado, 12:00" */
export const cuandoEs = v => { const t = semana(v); return `${t[0].toUpperCase()}${t.slice(1)}${sinHora(v) ? '' : `, ${hora(v)}`}`; };

/** Los tres botones. `grande` lleva el texto debajo del icono. */
export const tres = (clase, id, elegido, que, grande) => html`<span class="dsp-tres ${grande && 'grande'}" role="group" aria-label="${que}">${Object.entries(ESTADOS).map(([k, [i, t]]) =>
  html`<button type="button" class="${k}" data-accion="disponer" data-clase="${clase}" data-id="${id}" data-valor="${k}" aria-pressed="${String(k === elegido)}" aria-label="${t}">${icono(i)}${grande && html`<span>${t}</span>`}</button>`)}</span>`;

/** Una línea con la fecha y los tres botones. `cosa`: un partido o un entreno de misEntrenos(). */
function filaMia(clase, cosa) {
  const esPartido = clase === 'partido', [n, mes] = dia(cosa.fecha).split(' '), r = esPartido ? miRespuesta(cosa.id) : cosa;
  const que = esPartido ? nombreEquipo(cosa.rival) : 'Entreno';
  const detalle = [cuandoEs(cosa.fecha), esPartido ? (cosa.local_visitante === 'LOCAL' ? 'en casa' : 'fuera') : cosa.lugar].filter(Boolean).join(' · ');
  return html`<li class="dsp-fila ${cosa.cancelado && 'cancelado'}"><span class="cuando"><strong>${n}</strong><small>${mes}</small></span>
    <span class="cuerpo"><strong>${que}</strong><small>${detalle}</small>
      ${r?.nota && html`<button type="button" class="dsp-nota" data-accion="nota-disponible" data-clase="${clase}" data-id="${cosa.id}">${r.nota}</button>`}</span>
    ${cosa.cancelado ? html`<span class="etiqueta">Suspendido</span>` : tres(clase, cosa.id, r?.estado, `¿Puedes ir? ${que}, ${diaLargo(cosa.fecha)}`)}</li>`;
}
export const filasMias = (clase, cosas) => html`<ul class="lista">${cosas.map(c => filaMia(clase, c))}</ul>`;

/** Inicio: el partido y los dos próximos entrenos de la semana, para contestar sin salir. */
export function tarjetaSemana() {
  cargarMia();
  if (!contesto()) return '';
  const p = deLaSemana(), es = misEntrenos().filter(e => cerca(e.fecha) && !e.cancelado).slice(0, 2);
  if (!p && !es.length) return '';
  const cosas = [...(p ? [['partido', p]] : []), ...es.map(e => ['entreno', e])].sort((a, b) => ms(a[1].fecha) - ms(b[1].fecha));
  return html`<section class="pieza ancha semana-dsp ${meFalta() && 'pendiente'}"><header class="pieza-fila"><h2 class="pieza-titulo">¿Puedes ir?</h2><a href="#/disponibilidad">Ver todo${icono('siguiente')}</a></header>
    <ul class="lista">${cosas.map(([c, x]) => filaMia(c, x))}</ul></section>`;
}

/** La pregunta de un partido, en grande. `conRival`: fuera de la vista del partido, dice cuál es. */
export function tarjetaPartido(p, conRival = false) {
  cargarMia();
  if (!contesto() || !admite(p)) return '';
  const r = miRespuesta(p.id);
  return html`<section class="dsp-tarjeta ${!r && 'pendiente'}">
    <h2>${conRival ? nombreEquipo(p.rival) : '¿Puedes ir?'}</h2>
    <p>${conRival ? `${diaLargo(p.fecha)}${sinHora(p.fecha) ? '' : `, ${hora(p.fecha)}`}` : r ? 'Puedes cambiarlo hasta que empiece el partido.' : 'Díselo a los entrenadores antes de la convocatoria.'}</p>
    ${tres('partido', p.id, r?.estado, '¿Puedes ir al partido?', true)}
    ${r && html`<button type="button" class="dsp-nota" data-accion="nota-disponible" data-clase="partido" data-id="${p.id}">${icono('editar')}<span>${r.nota ?? 'Añadir una nota para los entrenadores'}</span></button>`}
    ${r?.por_gestor && html`<small>Lo ha apuntado un gestor por ti.</small>`}</section>`;
}

// ---- Lo de todos (gestores) -----------------------------------------------------------
export const verTodos = () => estado.esEditor && hayTabla('disponibilidad');
/** Respuesta de un jugador a un partido. */
export const respuestaDe = (p, jugadorId) => estado.disponibilidad.find(d => d.partido_id === p.id && d.jugador_id === jugadorId) ?? null;
/**
 * La plantilla repartida por respuesta: { SI, DUDA, NO, FALTA }, cada una con [{ jugador, r, baja }].
 * Quien está de baja ese día y no ha contestado cuenta como que no puede.
 */
export function repaso(p) {
  const grupos = { SI: [], DUDA: [], NO: [], FALTA: [] }, cuando = diaISO(aFecha(p.fecha));
  estado.jugadores.filter(j => j.activo).sort(porPlantilla).forEach(j => {
    const r = respuestaDe(p, j.id), b = bajaEn(estado, j.id, cuando);
    grupos[r?.estado ?? (b ? 'NO' : 'FALTA')].push({ jugador: j, r, baja: b && MOTIVOS_BAJA[b.motivo] });
  });
  return grupos;
}
export const cuantos = g => Object.fromEntries(Object.entries(g).map(([k, l]) => [k, l.length]));
/** Barra con cuántos hay de cada respuesta. `n`: { SI, DUDA, NO, FALTA } en números. */
export function barra(n) {
  const partes = [['SI', 'pueden'], ['DUDA', 'dudan'], ['NO', 'no pueden'], ['FALTA', 'sin responder']].filter(([k]) => n[k]);
  return html`<span class="dsp-barra" role="img" aria-label="${partes.map(([k, t]) => `${n[k]} ${t}`).join(', ')}">${partes.map(([k]) => html`<i class="${k}" style="flex:${n[k]}"></i>`)}</span>`;
}
/** "12 pueden · 2 no · 5 sin responder" */
export const enCorto = n => [[n.SI, n.SI === 1 ? 'puede' : 'pueden'], [n.DUDA, n.DUDA === 1 ? 'duda' : 'dudan'], [n.NO, 'no'], [n.FALTA, 'sin responder']]
  .filter(([x], i) => x || !i).map(x => x.join(' ')).join(' · ');
/** Acceso a la lista de un partido, para el partido y la convocatoria. */
export function accesoTodos(p) {
  if (!verTodos() || !admite(p)) return '';
  const n = cuantos(repaso(p));
  return html`<a class="conv-once dsp-acceso" href="#/partido/${p.id}/disponibilidad">${icono('disponible')}<span><strong>Disponibilidad</strong><small>${enCorto(n)}</small>${barra(n)}</span>${icono('siguiente')}</a>`;
}
/** Lo que se lee en la cuenta. */
export function resumenCuenta() {
  const p = deLaSemana();
  if (p && contesto()) { const r = miRespuesta(p.id); return r ? `${ESTADOS[r.estado][1]} el ${semana(p.fecha)}` : `¿Puedes el ${semana(p.fecha)}?`; }
  if (p && verTodos()) { const n = cuantos(repaso(p)); return `${n.SI} ${n.SI === 1 ? 'puede' : 'pueden'}, faltan ${n.FALTA}`; }
  return 'Partidos y entrenos';
}
