// Piezas de pantalla que comparten los desafíos.
import { html, icono, avatar, aliasCorto, vacio } from '../ui.js';
import { JUEGOS } from '../config.js';
import { volverDe } from '../vistas/comunes.js';
import { SILUETA } from '../wrapped/carta.js';

const T = JUEGOS.textos;
export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const silueta = (clase = '') => html`<svg class="ju-silueta ${clase}" viewBox="0 0 200 220" aria-hidden="true"><path d="${SILUETA}"/></svg>`;

/** Lo de arriba de cada juego: volver, su nombre y, si es una partida libre, que no suma. */
export const cabeza = (clave, libre) => html`<header class="ju-cabeza">${volverDe('desafios/', 'desafios', JUEGOS.titulo)}<div><h1>${JUEGOS.lista[clave].nombre}</h1>${libre && html`<small>${T.libre}</small>`}</div></header>`;
export const aunNo = () => vacio(T.pronto[0], T.pronto[1].replace('{n}', JUEGOS.partidos));

/** La plantilla para elegir a alguien. `lista`: [{ id, jugador }]. `fuera`: los que ya no se pueden tocar; `elegido` o `elegidos`: los marcados. Sin `accion`, solo se ven. */
export const caras = (lista, { accion, elegido, elegidos = [elegido], fuera = new Set(), nota = () => '' } = {}) => html`<ul class="ju-caras">${lista.map(s => { const dentro = html`${avatar(s.jugador)}<span>${aliasCorto(s.jugador)}</span>${nota(s) && html`<small>${nota(s)}</small>`}`;
  return html`<li>${accion ? html`<button type="button" data-accion="${accion}" data-id="${s.id}" aria-pressed="${String(elegidos.includes(s.id))}" ${fuera.has(s.id) && 'disabled'}>${dentro}</button>` : html`<span class="ju-solo">${dentro}</span>`}</li>`; })}</ul>`;

/** Los botones del final de una partida. */
export const botones = (principal, otros) => html`<div class="ju-botones"><button type="button" class="boton principal" data-accion="${principal[0]}">${icono('compartir')}${principal[1]}</button>${otros.map(([accion, texto]) => html`<button type="button" class="boton" data-accion="${accion}">${texto}</button>`)}</div>`;

/** Un número que sube hasta el suyo. */
export function contar(el) {
  const fin = Number(el.dataset.hasta), dura = 700, ini = performance.now();
  if (quieto() || !fin) { el.textContent = fin; return; }
  el.textContent = 0;
  const paso = ahora => {
    const t = Math.min(1, (ahora - ini) / dura);
    el.textContent = Math.round(fin * (1 - (1 - t) ** 3));
    if (t < 1 && el.isConnected) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/** Papelillos con los colores de Desafíos, al acertar. Duran menos de dos segundos y no dejan nada. */
export function fiesta(desde, cuantos = 70) {
  if (quieto() || !desde) return;
  const r = desde.getBoundingClientRect(), l = document.createElement('canvas'), e = Math.min(2, devicePixelRatio), g = l.getContext('2d');
  l.className = 'ju-fiesta';
  l.width = innerWidth * e; l.height = innerHeight * e;
  document.body.append(l);
  g.scale(e, e);
  const tonos = [JUEGOS.colores.principal, JUEGOS.colores.acento, JUEGOS.colores.claro], x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  const ps = Array.from({ length: cuantos }, (_, i) => { const a = Math.random() * 6.283, v = 180 + Math.random() * 520; return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, w: 5 + Math.random() * 7, h: 3 + Math.random() * 5, a, s: (Math.random() - .5) * 14, c: tonos[i % 3] }; });
  let antes = performance.now();
  const ini = antes, paso = ahora => {
    const dt = Math.min(.04, (ahora - antes) / 1000), t = (ahora - ini) / 1700;
    antes = ahora;
    g.clearRect(0, 0, innerWidth, innerHeight);
    if (t >= 1) return l.remove();
    g.globalAlpha = Math.min(1, (1 - t) * 2.4);
    for (const p of ps) {
      p.vx *= .985; p.vy = p.vy * .985 + 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.s * dt;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    }
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}
