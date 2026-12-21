// Piezas pequeñas de la ropa y de las ideas: estrellas para valorar, el anillo de «equipado» y los votos.
import { html } from '../ui.js';

const ESTRELLA = 'M12 3.2l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.6l6-.9z';
const una = llena => html`<svg viewBox="0 0 24 24" aria-hidden="true" class="${llena && 'llena'}"><path d="${ESTRELLA}"/></svg>`;

/** Cinco estrellas. Con `accion`, cada una es un botón que pone esa nota; tocar la que ya está la quita. */
export function estrellas(nota, { accion = '', id = '', mini = false } = {}) {
  const n = nota ?? 0;
  if (!accion) return html`<span class="ro-estrellas ${mini && 'mini'}" role="img" aria-label="${n} de 5">${[1, 2, 3, 4, 5].map(i => una(i <= n))}</span>`;
  return html`<span class="ro-estrellas" role="group" aria-label="Tu valoración">${[1, 2, 3, 4, 5].map(i =>
    html`<button type="button" data-accion="${accion}" data-id="${id}" data-nota="${i}" aria-pressed="${String(i === n)}" aria-label="${i} de 5">${una(i <= n)}</button>`)}</span>`;
}

/** Anillo que se llena hasta `pct` (0 a 100), con el número dentro. */
export const anillo = (pct, clase = '') => html`<span class="${clase}" role="img" aria-label="${pct}% conseguido"><svg viewBox="0 0 64 64" aria-hidden="true">
  <circle class="fondo" cx="32" cy="32" r="27"/><circle class="hecho" cx="32" cy="32" r="27" pathLength="100" style="--falta:${100 - pct}"/></svg><b>${pct}<small>%</small></b></span>`;

/** Los votos de cada uno, como fichas: llenas las que le quedan. */
export const fichasVoto = (quedan, total) => html`<span class="id-fichas" role="img" aria-label="Te ${quedan === 1 ? 'queda' : 'quedan'} ${quedan} de ${total}">${Array.from({ length: total }, (_, i) => html`<i class="${i < quedan && 'libre'}"></i>`)}</span>`;
