// El campo de Desafíos con un once: el que se apuesta y el del míster.
import { CAMISETAS_ONCE } from '../config.js';
import { html, icono, aliasCorto } from '../ui.js';
import { camiseta, camisetasDe } from '../camisetas.js';

const LINEAS = html`<svg class="ju-lineas" viewBox="0 0 68 88" aria-hidden="true"><path d="M2 2h64v84H2zM2 44h64M34 53a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 2v13h38V2M25 2v5h18V2M15 86V73h38v13M25 86v-5h18v5"/></svg>`;
export const lienzo = (p, dentro, clase = '') => html`<div class="ju-campo ${clase} ${CAMISETAS_ONCE.oscuro.includes(camisetasDe(p).jugador) && 'oscuro'}">${LINEAS}${dentro}</div>`;
export const vestido = (x, p, capitan) => html`<span class="ju-camiseta">${camiseta(x.jugador, x.dorsal, camisetasDe(p))}</span><span>${aliasCorto(x.jugador)}</span>${capitan && html`<i class="ju-capitan" title="Capitán">C</i>`}`;
/** `lista`: [{ id, jugador, dorsal, x, y, capitan }]. `aciertos`: Set con los que coinciden; los demás salen apagados. */
export const campoCon = (lista, p, aciertos = null) => lienzo(p, lista.map((x, i) => html`<span class="ju-puesto ${aciertos && (aciertos.has(x.id) ? 'si' : 'no')}" style="left:${x.x}%;top:${x.y}%;--i:${i}">${vestido(x, p, x.capitan)}${aciertos?.has(x.id) && html`<i class="ju-si">${icono('hecho')}</i>`}</span>`), aciertos && 'comparado');
