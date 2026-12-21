// De qué jugador es este móvil. Lo usan los avisos personales, la confirmación de la
// convocatoria y los eventos. Al cambiar se lanza en window el evento 'cdv:jugador'.
//
// Se elige una sola vez: la base de datos une el jugador a este móvil (27_jugador_movil.sql) y
// ningún otro puede elegirlo. Solo un gestor lo desbloquea, desde la ficha o desde su cuenta.
// Si ese SQL aún no se ha ejecutado, se puede cambiar libremente, como antes.
import { estado, jugador, hayTabla, tablaLeida, alCambiar, reclamarJugador, desbloquearJugador } from './datos.js';
import { porPlantilla } from './calculos.js';
import { html, icono, hoja, avatar, alias, dia, mensaje, confirmar } from './ui.js';

const GUARDADO = 'cdv:jugador', DESDE = 'cdv:jugador:desde';
const leer = k => { try { return localStorage.getItem(k); } catch { return null; } };
const anotar = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* solo dura esta visita */ } };
let actual = leer(GUARDADO);
let desde = leer(DESDE); // cuándo lo unió la base de datos; vacío si aún no lo ha hecho

/** Id del jugador, o null si no se ha dicho o ya no existe. */
export const miJugador = () => (actual && (!estado.cargado || estado.jugadores.some(j => j.id === actual)) ? actual : null);
/** true si el jugador de este móvil ya está unido a él, o si no hace falta. */
export const unido = () => !actual || !!desde || !hayTabla('jugador_moviles');
const fijo = () => !!miJugador() && hayTabla('jugador_moviles');
const cogido = id => estado.jugador_moviles.find(m => m.jugador_id === id);

function poner(id, cuando = null) {
  actual = id || null;
  desde = cuando;
  anotar(GUARDADO, actual);
  anotar(DESDE, desde);
  dispatchEvent(new Event('cdv:jugador'));
}

/** Elige el jugador de este móvil. Falla si ya está en otro. */
export async function ponerJugador(id) {
  if ((id || null) === actual && unido()) return;
  if (!id || !hayTabla('jugador_moviles')) return poner(id);
  let cuando;
  try { cuando = await reclamarJugador(id); } catch (e) {
    if (e.codigo !== 'PGRST202') throw e; // sin el SQL 27 se elige como antes
  }
  poner(id, cuando);
  navigator.storage?.persist?.().catch(() => {}); // que el navegador no borre la llave por falta de espacio
}

// ---- Comprobar que sigue siendo suyo ------------------------------------------------
let mirando = false;
async function revisar() {
  if (mirando || !actual || !tablaLeida('jugador_moviles')) return;
  const fila = cogido(actual);
  if (desde) {
    if (fila && Date.parse(fila.reclamado_at) === Date.parse(desde)) return;
    poner(null);
    return mensaje('Un gestor ha desbloqueado tu jugador. Vuelve a elegir quién eres.');
  }
  // Lo eligió antes de que existiera el bloqueo: se une ahora. Sin red, se prueba en la siguiente lectura.
  mirando = true;
  try { poner(actual, await reclamarJugador(actual)); } catch (e) {
    if (/^CDV/.test(e.codigo)) { poner(null); mensaje(e.message, { error: true }); }
  } finally { mirando = false; }
}
alCambiar(revisar);

// ---- Elegir ---------------------------------------------------------------------------
const nombre = j => (j.apodo ? `${j.apodo} (${j.nombre})` : j.nombre);
const esIPhoneSinInstalar = /iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.standalone === false;
/** Lo que hay que saber antes de elegir. */
export const avisoUnaVez = () => hayTabla('jugador_moviles') && !miJugador() && html`<p class="una-vez">${icono('candado')}<span>Solo se elige una vez. Para cambiarlo después tendrá que desbloquearlo un gestor.${
  esIPhoneSinInstalar && ' En el iPhone, instala antes la app en la pantalla de inicio: allí hay que elegirlo aparte.'}</span></p>`;

/** Desplegable con la plantilla activa, para incluirlo en otra hoja. Si ya está elegido, se ve pero no se cambia. */
export function campoJugador(vacia = 'Elige tu nombre') {
  const yo = jugador(miJugador());
  if (fijo()) {
    return html`<div class="campo"><span>Eres</span><div class="soy-fijo">${avatar(yo)}<span><strong>${alias(yo)}</strong><small>Para cambiarlo, habla con un gestor</small></span>${icono('candado')}</div><input type="hidden" name="jugador" value="${yo.id}"></div>`;
  }
  return html`<label class="campo"><span>¿Quién eres?</span><select name="jugador">
    <option value="">${vacia}</option>${estado.jugadores.filter(j => j.activo).sort(porPlantilla)
      .map(j => html`<option value="${j.id}" ${j.id === miJugador() && 'selected'} ${cogido(j.id) && 'disabled'}>${nombre(j)}${cogido(j.id) && ', ya elegido'}</option>`)}</select></label>`;
}

/** Pregunta quién es. Devuelve su id, o null si se cierra sin elegir. Si ya se sabe, solo lo enseña. */
export const elegirJugador = ({ texto = 'Para confirmar las convocatorias, votar en los eventos y recibir tus avisos.' } = {}) => new Promise(resolver => {
  const ya = fijo();
  hoja({
    titulo: ya ? 'Tu jugador' : '¿Quién eres?', boton: ya ? 'Entendido' : 'Soy yo',
    cuerpo: html`${!ya && html`<p>${texto}</p>`}${campoJugador()}${avisoUnaVez()}`,
    alMontar(form) {
      const boton = form.querySelector('[data-enviar]');
      form.elements.jugador.addEventListener('change', e => { const j = jugador(e.target.value); boton.textContent = j ? `Soy ${alias(j)}` : 'Soy yo'; });
    },
    async alEnviar(d) {
      if (!d.get('jugador')) throw new Error('Elige tu nombre en la lista.');
      if (!ya) await ponerJugador(d.get('jugador'));
      resolver(miJugador());
    },
  }).addEventListener('close', () => resolver(null));
});

// ---- Gestores: desbloquear ---------------------------------------------------------------
/** Pregunta y deja libre a un jugador. Devuelve true si se ha hecho. */
export async function desbloquear(id) {
  const j = jugador(id);
  if (!await confirmar({ titulo: `Desbloquear a ${alias(j)}`, boton: 'Desbloquear', peligro: false,
    texto: 'Su móvil dejará de estar unido a este jugador y podrá elegirse de nuevo, en ese móvil o en otro. Sus votos y confirmaciones no se borran.' })) return false;
  await desbloquearJugador(id);
  mensaje(`${alias(j)} ya puede elegirse otra vez`);
  return true;
}
/** «Móvil unido» en la ficha del jugador. */
export const filaMovil = id => estado.esEditor && cogido(id) && html`<section><header class="titulo-seccion"><h2>Su móvil</h2><button type="button" class="boton mini" data-accion="desbloquear-jugador" data-id="${id}">Desbloquear</button></header>
  <p class="nota">Elegido en un móvil desde el ${dia(cogido(id).reclamado_at)}. Si cambia de móvil o lo eligió otro por error, desbloquéalo.</p></section>`;

/** Todos los jugadores y si ya están en un móvil. */
export function verMoviles() {
  const activos = estado.jugadores.filter(j => j.activo || cogido(j.id)).sort(porPlantilla);
  const fila = j => html`<li class="fila">${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong><small>${cogido(j.id) ? `Desde el ${dia(cogido(j.id).reclamado_at)}` : 'Sin elegir'}</small></span>
    ${cogido(j.id) && html`<button type="button" class="boton mini" data-soltar="${j.id}" aria-label="Desbloquear a ${alias(j)}">Desbloquear</button>`}</li>`;
  const cuerpo = () => html`<p>${activos.filter(j => cogido(j.id)).length} de ${activos.length} ya han elegido quién son. Desbloquea a quien cambie de móvil o se haya equivocado.</p><ul class="lista compacta">${activos.map(fila)}</ul>`;
  hoja({
    titulo: 'Móviles de los jugadores', boton: 'Hecho', alEnviar() {}, cuerpo: html`<div data-moviles>${cuerpo()}</div>`,
    alMontar(form, { fallo }) {
      form.addEventListener('click', async e => {
        const b = e.target.closest('[data-soltar]');
        if (!b) return;
        try { if (await desbloquear(b.dataset.soltar)) form.querySelector('[data-moviles]').innerHTML = cuerpo().toString(); } catch (err) { fallo(err.message); }
      });
    },
  });
}
