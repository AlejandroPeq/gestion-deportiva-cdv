// Colores y logo del club (MARCA en js/config.js).
// La app está diseñada en azul. Con otro color de marca, cada tono azul de los estilos,
// los gráficos, el PDF y los fondos animados se gira a ese color, conservando cuánto
// de claro u oscuro es cada uno. Con el azul original no se toca nada.
import { MARCA } from './config.js';

const BASE = '#3d6bff'; // azul con el que está diseñada la app

// ---- Color: sRGB <-> OKLCH -------------------------------------------------------
const lineal = c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
const gamma = c => (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
function aOklch([r, g, b]) {
  [r, g, b] = [r, g, b].map(x => lineal(x / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s;
  const B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function deOklch([L, C, H]) {
  const A = C * Math.cos(H * Math.PI / 180), B = C * Math.sin(H * Math.PI / 180);
  const l = (L + .3963377774 * A + .2158037573 * B) ** 3;
  const m = (L - .1055613458 * A - .0638541728 * B) ** 3;
  const s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
/** Dentro de lo que una pantalla puede mostrar: si no cabe, se baja la intensidad. */
function aRgb([L, C, H]) {
  let rgb = deOklch([L, C, H]);
  for (let i = 0; i < 24 && rgb.some(x => x < -.001 || x > 1.001); i++) rgb = deOklch([L, C *= .92, H]);
  return rgb.map(x => Math.round(Math.min(1, Math.max(0, gamma(Math.max(0, x)))) * 255));
}
const deHex = h => (h = h.replace('#', ''), h.length === 3 ? [...h].map(c => parseInt(c + c, 16)) : [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
const aHex = rgb => `#${rgb.map(x => x.toString(16).padStart(2, '0')).join('')}`;

const [Lb, Cb, Hb] = aOklch(deHex(BASE));
const [Lm, Cm, Hm] = aOklch(deHex(MARCA.color));
/** true si la marca es el azul original: entonces nada cambia. */
export const original = aHex(deHex(MARCA.color)) === BASE;

function convertir(rgb) {
  const [L, C, H] = aOklch(rgb);
  if (C < .03 || H < 200 || H > 305) return rgb; // solo los azules: grises, blancos y el resto de colores se quedan
  const luz = (Lm - Lb) * 4 * L * (1 - L); // los tonos medios se acercan a la marca; casi negros y casi blancos apenas se mueven
  return aRgb([Math.min(1, Math.max(0, L + luz)), C * Cm / Cb, (H + Hm - Hb + 360) % 360]);
}
/** El tono de la marca que corresponde a un azul de la app ('#3d6bff' o 'rgb(61, 107, 255)'). Lo demás se devuelve igual. */
export function tono(color) {
  if (original) return color;
  return color.replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, h => aHex(convertir(deHex(h))))
    .replace(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*([,/][^)]*)?\)/gi, (_, r, g, b, a = '') => {
      const [x, y, z] = convertir([+r, +g, +b]);
      return a ? `rgba(${x}, ${y}, ${z}, ${a.replace(/^[,/]\s*/, '')})` : `rgb(${x}, ${y}, ${z})`;
    });
}
/** Lo mismo, como vec3 de WebGL: [r, g, b] de 0 a 1. */
export const tonoGl = rgb01 => (original ? rgb01 : convertir(rgb01.map(x => x * 255)).map(x => x / 255));
/** Color de acento (el rojo del escudo) como vec3 de WebGL. */
export const acentoGl = () => deHex(MARCA.acento).map(x => x / 255);

// Colores con significado propio: el resultado (victoria, empate, derrota) no cambia con la marca.
const PROPIOS = new Set(['--gana', '--empata', '--pierde']);

// ---- Estilos ---------------------------------------------------------------------------
function tenirReglas(reglas) {
  for (const regla of reglas) {
    if (regla.cssRules) tenirReglas(regla.cssRules);
    const st = regla.style;
    if (!st) continue;
    for (let i = 0; i < st.length; i++) {
      const p = st[i], v = st.getPropertyValue(p);
      if (PROPIOS.has(p) || !/#[0-9a-f]{3}|rgb/i.test(v)) continue;
      const n = tono(v);
      if (n !== v) st.setProperty(p, n, st.getPropertyPriority(p));
    }
  }
}
const tenidas = new WeakSet();
function tenirHoja(hoja) {
  if (tenidas.has(hoja)) return;
  try { tenirReglas(hoja.cssRules); tenidas.add(hoja); } catch { /* aún cargando o de otro sitio */ }
}

/** Pone el logo y, si la marca no es el azul original, tiñe los estilos (también los que se carguen después). */
export function aplicarMarca() {
  document.querySelectorAll('link[rel=icon], .marca img').forEach(x => { if (x.tagName === 'LINK') x.href = MARCA.logo; else x.src = MARCA.logo; });
  if (original) return;
  [...document.styleSheets].forEach(tenirHoja);
  document.addEventListener('load', e => { if (e.target.sheet) tenirHoja(e.target.sheet); }, true);
  new MutationObserver(() => [...document.styleSheets].forEach(tenirHoja)).observe(document.head, { childList: true });
}
