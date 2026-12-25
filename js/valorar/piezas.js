// Piezas de las valoraciones, para el jugador y para los gestores. Clases con prefijo vl-, en css/valorar.css.
import { VALORACIONES } from '../config.js';
import { html, icono } from '../ui.js';

const E = VALORACIONES.escala;
export const criterio = c => VALORACIONES.criterios[c] ?? [c, ''];
/** Un criterio con sus cinco botones. Tocar la nota ya puesta la quita. */
export const poner = ({ c, id, nota, accion, max }) => html`<section class="vl-criterio ${nota && 'con'}"><header><h3>${criterio(c)[0]}</h3><b aria-live="polite">${nota ? E[nota - 1] : ''}</b><p>${criterio(c)[1]}</p></header>
  <div class="vl-escala" role="group" aria-label="${criterio(c)[0]}">${Array.from({ length: max }, (_, i) => i + 1).map(n => html`<button type="button" data-accion="${accion}" data-id="${id}" data-criterio="${c}" data-valor="${n}" aria-pressed="${String(n === nota)}" class="${n < nota && 'llena'}" aria-label="${n}, ${E[n - 1]}">${n}</button>`)}</div></section>`;
export const privacidad = () => html`<ul class="vl-privacidad">${VALORACIONES.privacidad.map(([i, t, x]) => html`<li>${icono(i)}<span><strong>${t}</strong><small>${x}</small></span></li>`)}</ul>`;
