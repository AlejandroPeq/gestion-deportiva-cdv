// De qué jugador es este móvil. Lo usan los avisos personales y la confirmación
// de la convocatoria. Al cambiar se lanza en window el evento 'cdv:jugador'.
import { estado } from './datos.js';
import { porPlantilla } from './calculos.js';
import { html, hoja } from './ui.js';

const GUARDADO = 'cdv:jugador';
let actual = null;
try { actual = localStorage.getItem(GUARDADO); } catch { /* modo privado */ }

/** Id del jugador, o null si no se ha dicho o ya no existe. */
export const miJugador = () => (actual && (!estado.cargado || estado.jugadores.some(j => j.id === actual)) ? actual : null);

export function ponerJugador(id) {
  if ((id || null) === actual) return;
  actual = id || null;
  try { actual ? localStorage.setItem(GUARDADO, actual) : localStorage.removeItem(GUARDADO); } catch { /* solo dura esta visita */ }
  dispatchEvent(new Event('cdv:jugador'));
}

/** Desplegable con la plantilla activa, para incluirlo en otra hoja. */
export const campoJugador = (vacia = 'Elige tu nombre') => html`<label class="campo"><span>¿Quién eres?</span><select name="jugador">
  <option value="">${vacia}</option>${estado.jugadores.filter(j => j.activo).sort(porPlantilla)
    .map(j => html`<option value="${j.id}" ${j.id === miJugador() && 'selected'}>${j.apodo ? `${j.apodo} (${j.nombre})` : j.nombre}</option>`)}</select></label>`;

/** Hoja de «¿Quién eres?» de la ventana de la cuenta: se puede elegir o quitar. */
export const formQuienSoy = () => hoja({
  titulo: '¿Quién eres?', boton: 'Guardar',
  cuerpo: html`<p>Se recuerda en este móvil. Sirve para confirmar las convocatorias y recibir tus avisos personales.</p>${campoJugador('No soy jugador')}`,
  alEnviar(d) { ponerJugador(d.get('jugador')); },
});

/** Pregunta quién es. Devuelve su id, o null si se cierra sin elegir. */
export const elegirJugador = ({ titulo = '¿Quién eres?', texto = 'Se recordará en este móvil.' } = {}) => new Promise(resolver => {
  hoja({
    titulo, boton: 'Soy yo', cuerpo: html`<p>${texto}</p>${campoJugador()}`,
    alEnviar(d) {
      if (!d.get('jugador')) throw new Error('Elige tu nombre en la lista.');
      ponerJugador(d.get('jugador'));
      resolver(miJugador());
    },
  }).addEventListener('close', () => resolver(null));
});
