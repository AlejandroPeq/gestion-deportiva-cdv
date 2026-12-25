// Las camisetas con las que se pinta un once: de espaldas, con su dorsal y del color de la convocatoria de ese partido. Las usan el once
// de la app (Partidos y Alineación) y el juego «El entrenador eres tú». Ajustes en CAMISETAS_ONCE (js/config.js).
import { CAMISETAS_ONCE, ROPA } from './config.js';
import { html } from './ui.js';
import { esPortero } from './calculos.js';
import { proponer } from './indumentaria.js';
import { numero } from './ropa/dibujos.js';

/** { jugador, portero }: las prendas de ROPA. Las elegidas en la convocatoria; si aún no hay, las del último partido que las tenga y, si no, la primera opción. */
export function camisetasDe(p) {
  const x = p ? proponer(p) : proponer({ fecha: '9999' });
  return { jugador: x.camiseta, portero: x.portero?.camiseta ?? CAMISETAS_ONCE.portero };
}
/** La prenda de un jugador: { espalda, dorsal } listos para pintar. */
export function prendaDe(j, camisetas) {
  const x = ROPA.prendas[esPortero(j) ? camisetas.portero : camisetas.jugador] ?? ROPA.prendas[camisetas.jugador];
  return { espalda: x.espalda ?? x.imagen, dorsal: x.dorsal ?? CAMISETAS_ONCE.dorsalPortero };
}
export function camiseta(j, dorsal, camisetas) {
  const x = prendaDe(j, camisetas);
  return html`<svg class="camiseta-once" viewBox="0 0 200 200" aria-hidden="true"><image href="${x.espalda}" width="200" height="200"/>${dorsal != null && dorsal !== '' && numero(dorsal, { ...x.dorsal, escudo: false })}</svg>`;
}
/** Para campo(), de js/vistas/comunes.js: pinta a cada uno con la camiseta de ese partido. */
export const conCamiseta = p => { const c = camisetasDe(p); return x => camiseta(x.jugador, x.dorsal, c); };
