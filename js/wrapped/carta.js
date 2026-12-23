// La carta de «Tu temporada»: el cromo del club en su versión especial, con su media y seis valores sacados de lo que ha hecho.
// Cada valor va de 45 a 99 y ninguno se inventa: se explican en valores(). El metal lo decide la media (WRAPPED.cartas en js/config.js).
import { html, icono, imgFoto, partirNombre } from '../ui.js';
import { WRAPPED, MARCA } from '../config.js';
import { demarcacion, DEMARCACION } from '../calculos.js';

const nota = x => Math.round(45 + 54 * Math.min(1, Math.max(0, x)));
/** [siglas, nombre, valor]. Los del equipo son respecto al que más tiene; con pocos goles o asistencias, respecto a tres. */
function valores(d) {
  const atras = ['POR', 'DEF'].includes(d.jugador.posicion), n = d.juega.length, puntos = d.con.V * 3 + d.con.E;
  return [
    ['MIN', 'Minutos', nota(d.minutos / Math.max(1, d.topes.minutos))],
    atras ? ['CER', 'Porterías a cero', nota(d.cero / Math.max(3, d.topes.cero))] : ['GOL', 'Goles', nota(d.goles / Math.max(3, d.topes.goles))],
    ['ASI', 'Asistencias', nota(d.asistencias / Math.max(3, d.topes.asistencias))],
    ['TIT', 'Titularidades', nota(d.titular / Math.max(1, d.total))],
    ['VIC', 'Puntos del equipo contigo', nota(n ? puntos / (n * 3) : 0)],
    d.entrenos ? ['ENT', 'Asistencia a los entrenos', nota(d.entrenos.parte)] : ['JUE', 'Juego limpio', nota(n ? 1 - (d.amarillas + d.rojas * 3) / Math.max(3, n / 2) : 0)],
  ];
}
export function datosCarta(d) {
  const lista = valores(d), orden = lista.map(v => v[2]).sort((a, b) => b - a), suma = l => l.reduce((t, x) => t + x, 0) / l.length;
  // Pesa más lo que mejor hace: nadie es bueno en todo.
  const media = Math.round(suma(orden.slice(0, 4)) * .75 + suma(orden) * .25), { especial, oro, plata } = WRAPPED.cartas;
  const j = d.jugador, metal = media >= especial ? 'especial' : media >= oro ? 'oro' : media >= plata ? 'plata' : 'azul';
  return { media, metal, valores: lista, sitio: DEMARCACION[j.posicion_detalle] ? j.posicion_detalle : j.posicion ?? '', puesto: demarcacion(j) };
}
export const SILUETA = 'M100 14c22 0 35 15 35 39 5 0 5 14-1 18-2 13-8 22-15 29v18c5 10 20 14 39 20 24 8 33 24 38 82H4c5-58 14-74 38-82 19-6 34-10 39-20v-18c-7-7-13-16-15-29-6-4-6-18-1-18 0-24 13-39 35-39z';

export function carta(d) {
  const c = datosCarta(d), j = d.jugador, { grande } = partirNombre(j);
  return html`<div class="wc ${c.metal}" aria-hidden="true"><div class="wc-giro">
    <div class="wc-cara wc-detras"><span class="wc-marco"></span><span class="wc-dentro"><img src="${MARCA.logo}" alt=""></span></div>
    <div class="wc-cara wc-frente"><span class="wc-marco"></span>
      <span class="wc-dentro"><i class="wc-rayos"></i><b class="wc-dorsal">${d.dorsal ?? ''}</b>${j.foto_url ? imgFoto(j.foto_url, { clase: 'wc-foto', perezosa: false }) : html`<svg class="wc-silueta" viewBox="0 0 200 220" aria-hidden="true"><path d="${SILUETA}"/></svg>`}</span>
      <span class="wc-lado"><b class="wc-media">${c.media}</b><abbr>${c.sitio}</abbr>${j.posicion && icono(j.posicion)}<img src="${MARCA.logo}" alt=""></span>
      <strong class="wc-nombre" style="--letras:${Math.max(grande.length, 7)}">${grande}</strong>
      <span class="wc-valores">${c.valores.map(([s, , n], i) => html`<span style="--i:${i}"><b>${n}</b><i>${s}</i></span>`)}</span>
      <span class="wc-brillo"></span></div></div></div>`;
}
/** La inclina con el dedo o el ratón y, si el móvil lo cuenta sin pedir permiso, al moverlo. Devuelve cómo dejar de hacerlo. */
export function inclinarCarta(zona) {
  const c = zona.querySelector('.wc');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  const poner = (x, y) => { c.style.setProperty('--gx', `${x * 34}deg`); c.style.setProperty('--gy', `${y * -24}deg`); c.style.setProperty('--luz', `${50 + x * 120}%`); };
  const mover = e => { const r = c.getBoundingClientRect(); poner(Math.max(-.6, Math.min(.6, (e.clientX - r.left) / r.width - .5)), Math.max(-.6, Math.min(.6, (e.clientY - r.top) / r.height - .5))); };
  const soltar = () => ['--gx', '--gy', '--luz'].forEach(p => c.style.removeProperty(p));
  const girar = e => e.gamma != null && poner(Math.max(-.5, Math.min(.5, e.gamma / 50)), Math.max(-.5, Math.min(.5, (e.beta - 45) / 60)));
  zona.addEventListener('pointermove', mover); zona.addEventListener('pointerleave', soltar); zona.addEventListener('pointerup', soltar);
  if (typeof DeviceOrientationEvent !== 'undefined' && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', girar);
  return () => { zona.removeEventListener('pointermove', mover); zona.removeEventListener('pointerleave', soltar); zona.removeEventListener('pointerup', soltar); removeEventListener('deviceorientation', girar); };
}
