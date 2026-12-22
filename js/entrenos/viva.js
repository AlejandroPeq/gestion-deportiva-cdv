// Pizarras vivas para la plantilla: se animan solas mientras se ven en pantalla y se paran al salir
// de ella, para no gastar batería. Las fichas del jugador de este móvil llevan un halo («Tú»).
// Con «reducir movimiento» se quedan quietas en la primera fase.
import { html } from '../ui.js';
import { dibujar, reproducir, seMueve, sanear, radioFicha } from './campo.js';
import { misPiezas } from './vestuario.js';

const tableros = new Map(); // clave -> tablero saneado, para montar() después de pintar
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Una pizarra lista para animarse. `clave`: única en la pantalla. */
export function pizarraViva(clave, tablero, { quien, clase = '' } = {}) {
  const tab = sanear(tablero);
  tableros.set(clave, tab);
  return html`<div class="vs-pizarra ${clase}" data-viva="${clave}">${html([dibujar(tab, 0, { quien, clase: 'vs-tablero' })])}</div>`;
}

/** El halo de «Tú» en las fichas de este jugador. Va dentro de la ficha: se mueve con ella. */
export function marcarYo(svg, tab) {
  const r = radioFicha(tab.campo);
  misPiezas(tab).forEach(p => {
    const g = svg.querySelector(`[data-p="${CSS.escape(p.id)}"] .pz`);
    if (!g || g.querySelector('.vs-yo')) return;
    g.insertAdjacentHTML('afterbegin', `<g class="vs-yo"><circle r="${r + 2.4}" fill="#fff" fill-opacity=".16"/><circle class="vs-onda" r="${r + 1.4}" fill="none" stroke="#fff" stroke-width=".6"/></g>`);
  });
}

/** Anima cada pizarra de `el` mientras se ve. Devuelve la función que lo para todo. */
export function montarVivas(el) {
  const juegos = new Map();
  const parar = caja => { juegos.get(caja)?.parar(); juegos.delete(caja); };
  const vivas = [...el.querySelectorAll('[data-viva]')];
  vivas.forEach(caja => { const tab = tableros.get(caja.dataset.viva), svg = caja.querySelector('svg'); if (tab && svg) marcarYo(svg, tab); });
  if (quieto() || !('IntersectionObserver' in window)) return () => {};
  const mirar = new IntersectionObserver(entradas => entradas.forEach(({ target: caja, isIntersecting: dentro }) => {
    const tab = tableros.get(caja.dataset.viva), svg = caja.querySelector('svg');
    if (!dentro) return parar(caja);
    if (!tab || !svg || juegos.has(caja) || !seMueve(tab)) return;
    juegos.set(caja, reproducir(svg, tab, { bucle: true, velocidad: .9 }));
  }), { threshold: .55 });
  vivas.forEach(caja => mirar.observe(caja));
  return () => { mirar.disconnect(); [...juegos.keys()].forEach(parar); };
}

/** El tablero ya saneado de una pizarra pintada con pizarraViva(). */
export const tableroDe = clave => tableros.get(clave);
