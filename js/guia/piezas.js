// Piezas para dibujar la app en pequeño dentro de una escena (js/escenas.js): el móvil, el menú,
// botones, caras y avisos. Con ellas están hechas las escenas de la guía.
//
//   movil(t, dentro)   el móvil, con `dentro` en sus propias medidas: 0 a 200 de ancho, 0 a 236 de alto
//   pantalla(...)      una pantalla que entra y sale; varias seguidas hacen un paseo por la app
//   aparece / entre    enseñan algo a partir de un segundo, con fundido o de golpe
import { dedo, escena } from '../escenas.js';
import { trazo } from '../ui.js';
import { MARCA } from '../config.js';
import { tono } from '../marca.js';
import { FILA } from '../menu.js';

export const BLANCO = '#f5f6f8', TINTA = '#0a0b0e', SUAVE = '#a3a9bf', SUP = '#1f222a', SUP2 = '#2a2e39', SUP3 = '#343949';
const FONDO = '#0b0d12';
export const AZUL = tono('#3d6bff'), CIELO = tono('#8fb4ff'), NOCHE = tono('#1b2a6b'), CLARO = tono('#dfe6ff');
/** Un color por persona, todos de la marca. */
const CARAS = ['#4a74ff', '#2a55b4', '#6d8fe8', '#5a73c4', '#3456d4', '#7f9be0'].map(tono);
export const GENTE = ['Dani', 'Leo', 'Nico', 'Hugo', 'Pablo', 'Marcos'];

const ALTO = 250;
let cuenta = 0;
/** Identificador único: dos escenas en la misma página no pueden compartir recortes. */
const nuevoId = () => `g${cuenta++}`;

export const texto = (x, y, s, { t = 10, peso = 500, color = BLANCO, ancla = 'start', extra = '' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${t}" font-weight="${peso}" fill="${color}" text-anchor="${ancla}">${extra}${s}</text>`;
export const caja = (x, y, w, h, { r = 12, f = SUP, dentro = '', extra = '' } = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra}>${dentro}</rect>`;
export const ico = (n, x, y, lado = 14, color = BLANCO, grosor = 2) => `<path d="${trazo(n)}" transform="translate(${x - lado / 2} ${y - lado / 2}) scale(${lado / 24})" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Un botón o una etiqueta, centrado en (x, y). */
export const boton = (x, y, w, s, { f = BLANCO, tinta = TINTA, h = 24, t = 10, dentro = '' } = {}) =>
  `${caja(x - w / 2, y - h / 2, w, h, { r: h / 2, f, dentro })}${texto(x, y + t * .36, s, { t, peso: 600, color: tinta, ancla: 'middle' })}`;
/** Una persona. `i` elige su color. */
export const cara = (x, y, r = 10, i = 0) => {
  const k = r / 10, id = nuevoId();
  return `<g transform="translate(${x} ${y}) scale(${k})"><clipPath id="${id}"><circle r="10"/></clipPath><circle r="10" fill="${CARAS[i % CARAS.length]}"/><g clip-path="url(#${id})" fill="#fff" fill-opacity=".92"><circle cy="-2.2" r="3.7"/><path d="M-7.5 11a7.5 7.5 0 0 1 15 0z"/></g></g>`;
};
export const hecho = (x, y, r = 8, { f = AZUL, color = '#fff' } = {}) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${f}"/>${ico('hecho', 0, 0, r * 1.35, color, 3)}</g>`;

/** Entra con un fundido y un empujón en `s`; con `hasta`, se va. */
export const aparece = (t, s, dentro, { hasta = null, dx = 0, dy = 10 } = {}) =>
  `<g ${s > 0 ? 'opacity="0"' : ''}>${t.ver(s, hasta)}<g>${s > 0 ? t.mover([[s - .25, [dx, dy]], [s + .25, [0, 0]]]) : ''}${dentro}</g></g>`;
/** Visible solo entre dos segundos, de golpe: para lo que cambia de estado. */
export const entre = (t, a, b, dentro) => `<g opacity="${a <= 0 ? 1 : 0}">${t.anim('opacity', [...(a <= 0 ? [[0, 1]] : [[0, 0], [a, 1]]), ...(b == null || b >= t.dur ? [] : [[b, 0]])], { saltos: true })}${dentro}</g>`;
/** Nace en (x, y) con un rebote. */
export const nace = (t, s, x, y, dentro, hasta = null) => `<g transform="translate(${x} ${y})" opacity="0">${t.ver(s, hasta, .08)}<g>${t.escala([[s - .08, .3], [s + .2, 1.15], [s + .4, 1]])}${dentro}</g></g>`;
/** Se encoge un instante, como al pulsarlo, en cada segundo de `cuando`. */
export const pulsa = (t, x, y, cuando, dentro) => `<g transform="translate(${x} ${y})"><g>${t.escala([].concat(cuando).flatMap(s => [[s - .1, 1], [s, .93], [s + .2, 1]]))}<g transform="translate(${-x} ${-y})">${dentro}</g></g></g>`;
/** Una pantalla de la app, visible entre `desde` y `hasta`. */
export const pantalla = (t, desde, hasta, dentro) => aparece(t, desde, dentro, { hasta, dx: 26, dy: 0 });

/** Barra de arriba de la app: escudo, nombre y botón de la cuenta. */
export const cabecera = (conPunto = false) => `<image href="${MARCA.logo}" x="12" y="13" width="16" height="18"/>${caja(34, 16, 46, 5, { r: 2.5, f: SUP3 })}${caja(34, 24, 30, 4, { r: 2, f: SUP2 })}
  <circle cx="180" cy="22" r="10" fill="${SUP}"/>${ico('usuario', 180, 22, 11)}${conPunto ? `<circle cx="187" cy="14" r="3" fill="${AZUL}" stroke="${FONDO}" stroke-width="1.5"/>` : ''}`;
/** Tapa lo que se desplaza por debajo de la barra de arriba. */
export const tapa = `<rect width="200" height="36" fill="${FONDO}"/>`;
export const titulo = (s, y = 56) => texto(12, y, s, { t: 20, peso: 600 });

const MENU = ['inicio', 'plantilla', 'multas', 'cuotas', 'partidos', 'eventos', 'estadisticas'];
// «cuotas» es la sección Club (cuotas, ropa e ideas): sale con su escudo.
const dibujoMenu = k => trazo(k === 'cuotas' ? 'club' : k);
export const xMenu = n => 26 + MENU.indexOf(n) * 24.7;
export const Y_MENU = 212;
/** El menú de abajo. `pasos`: [[segundo, sección], …], y su marca blanca va de una a otra. Con false detrás, la pantalla no lleva pestañas. */
export function menu(t, pasos) {
  if (FILA) return menuFila(t, pasos);
  const recorrido = pasos.flatMap(([s, k], i) => (i ? [[s, [xMenu(pasos[i - 1][1]), Y_MENU]], [s + .35, [xMenu(k), Y_MENU]]] : [[0, [xMenu(k), Y_MENU]]]));
  const tramos = k => pasos.map(([s, n], i) => [n === k, i ? s + .15 : 0]).map(([si, s]) => [s, si ? TINTA : BLANCO]);
  return `${caja(8, Y_MENU - 17, 184, 34, { r: 17, f: '#1d2028' })}<circle r="14" fill="${BLANCO}">${t.mover(recorrido)}</circle>
    ${MENU.map(k => `<path d="${dibujoMenu(k)}" transform="translate(${xMenu(k) - 7.5} ${Y_MENU - 7.5}) scale(.625)" fill="none" stroke="${k === pasos[0][1] ? TINTA : BLANCO}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${t.anim('stroke', tramos(k), { saltos: true })}</path>`).join('')}`;
}
// Menú de una fila: el botón con la sección, que se queda solo donde no hay pestañas, y el panel que abre.
const SIN_PESTANAS = ['inicio', 'cuotas', 'eventos'];
const NOMBRES = { inicio: 'Inicio', plantilla: 'Plantilla', multas: 'Multas', cuotas: 'Club', partidos: 'Partidos', eventos: 'Eventos', estadisticas: 'Datos' };
/** Dónde está cada sección en el panel, y el botón que lo abre. */
export const enPanel = k => [30 + (MENU.indexOf(k) % 4) * 46.7, 136 + Math.floor(MENU.indexOf(k) / 4) * 36];
export const BOTON_MENU = [25, Y_MENU];
function menuFila(t, pasos) {
  const solo = ([, k, con = !SIN_PESTANAS.includes(k)]) => !con;
  const ancho = (a, b) => pasos.flatMap((p, i) => { const v = solo(p) ? a : b; return i ? [[p[0], solo(pasos[i - 1]) ? a : b], [p[0] + .35, v]] : [[0, v]]; });
  const icono = (k, x, y, color, lado = 14) => `<path d="${dibujoMenu(k)}" transform="translate(${x - lado / 2} ${y - lado / 2}) scale(${lado / 24})" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const crece = (x, h, r, f, pasosAncho) => `<rect x="${x}" y="${Y_MENU - h / 2}" width="${pasosAncho[0][1]}" height="${h}" rx="${r}" fill="${f}">${t.anim('width', pasosAncho)}</rect>`;
  const flecha = x => `<path d="M${x} ${Y_MENU + 1.5}l3-3 3 3" fill="none" stroke="${TINTA}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  const fondo = pasos.flatMap((p, i) => [[i ? p[0] : 0, solo(p) ? 0 : 1]]); // sin pestañas queda solo el botón
  return `<g opacity="${fondo[0][1]}">${t.anim('opacity', fondo, { saltos: true })}${crece(8, 34, 17, '#1d2028', ancho(79, 184))}</g>${crece(11, 28, 14, BLANCO, ancho(73, 34))}
    ${pasos.map((p, i) => entre(t, i ? p[0] + .1 : 0, i + 1 < pasos.length ? pasos[i + 1][0] + .1 : null, `${icono(p[1], 23, Y_MENU, TINTA)}${solo(p) ? `${texto(33, Y_MENU + 3.2, NOMBRES[p[1]], { t: 9, peso: 600, color: TINTA })}${flecha(74)}` : flecha(34)}`)).join('')}`;
}
/** El panel con todas las secciones: se abre en `s` desde el botón y se cierra en `hasta`. `actual`: la sección en la que se está. */
export const panelMenu = (t, s, hasta, actual) => `<g opacity="0">${t.ver(s, hasta, .12)}<rect width="200" height="${Y_MENU - 17}" fill="#000" fill-opacity=".55"/>
  <g transform="translate(25 ${Y_MENU})"><g>${t.escala([[s - .1, .3], [s + .3, 1]])}<g transform="translate(-25 ${-Y_MENU})">${caja(4, 112, 192, 80, { r: 18, f: '#1d2028' })}
  ${MENU.map(k => { const [x, y] = enPanel(k), si = k === actual, color = si ? TINTA : BLANCO; return `${si ? caja(x - 22, y - 17, 44, 34, { r: 12, f: BLANCO }) : ''}${ico(k === 'cuotas' ? 'club' : k, x, y - 5, 14, color)}${texto(x, y + 11, NOMBRES[k], { t: 7.5, ancla: 'middle', color })}`; }).join('')}</g></g></g></g>`;
/** Las pestañas de la sección, con la marca azul que se desliza: `pasos` como en `menu`, con el número de pestaña. Van después de `menu`. */
export function pestanas(t, nombres, pasos) {
  if (FILA) return pestanasFila(t, nombres, pasos);
  const w = 184 / nombres.length, x = i => 8 + w * i;
  return `${caja(8, 166, 184, 26, { r: 13, f: BLANCO })}<g>${t.mover(pasos.flatMap(([s, i], k) => (k ? [[s, [x(pasos[k - 1][1]), 0]], [s + .35, [x(i), 0]]] : [[0, [x(i), 0]]])))}${caja(2, 168, w - 4, 22, { r: 11, f: AZUL })}</g>
    ${nombres.map((n, i) => ['#4a5170', BLANCO].map((color, si) => `<g opacity="${+((pasos[0][1] === i) === !!si)}">${t.anim('opacity', pasos.map(([s, k], j) => [j ? s + .15 : 0, +((k === i) === !!si)]), { saltos: true })}${texto(x(i) + w / 2, 182.5, n, { t: 8.5, ancla: 'middle', color })}</g>`).join('')).join('')}`;
}
/** Centro de una pestaña, para tocarla: `n`, cuántas hay. */
export const enPestana = (i, n) => (FILA ? [48 + 141 / n * (i + .5), Y_MENU] : [8 + 184 / n * (i + .5), 179]);
function pestanasFila(t, nombres, pasos) {
  const w = 141 / nombres.length, x = i => 48 + w * i;
  return `<g>${t.mover(pasos.flatMap(([s, i], k) => (k ? [[s, [x(pasos[k - 1][1]), 0]], [s + .35, [x(i), 0]]] : [[0, [x(i), 0]]])))}${caja(0, Y_MENU - 14, w, 28, { r: 14, f: AZUL })}</g>
    ${nombres.map((n, i) => texto(x(i) + w / 2, Y_MENU + 2.8, n, { t: nombres.length > 2 ? 7.4 : 8.5, ancla: 'middle', color: pasos[0][1] === i ? '#fff' : '#c3c9de', extra: t.anim('fill', pasos.map(([s, k], j) => [j ? s + .15 : 0, k === i ? '#fff' : '#c3c9de']), { saltos: true }) })).join('')}`;
}
/** Selector de dentro de una pantalla, como las pestañas de un evento: `pasos`, [[segundo, número de opción], …]. `suelto`: el de los filtros, sin caja y en azul. */
export function selector(t, nombres, pasos, y = 40, { suelto = false } = {}) {
  const w = 176 / nombres.length, x = i => 12 + w * i, si = suelto ? BLANCO : TINTA;
  return `${suelto ? '' : caja(12, y, 176, 20, { r: 10 })}<g>${t.mover(pasos.flatMap(([s, i], k) => (k ? [[s, [x(pasos[k - 1][1]), 0]], [s + .35, [x(i), 0]]] : [[0, [x(i), 0]]])))}${caja(2, y + 2, w - 4, 16, { r: 8, f: suelto ? AZUL : BLANCO })}</g>
    ${nombres.map((n, i) => texto(x(i) + w / 2, y + 13, n, { t: 8.5, ancla: 'middle', color: pasos[0][1] === i ? si : SUAVE, extra: t.anim('fill', pasos.map(([s, k], j) => [j ? s + .15 : 0, k === i ? si : SUAVE]), { saltos: true }) })).join('')}`;
}
/** Centro de una opción del selector, para tocarla. */
export const enSelector = (i, n, y = 40) => [12 + 176 / n * (i + .5), y + 12];
/** Una fila de lista: cara o icono, dos líneas de texto y lo que lleve a la derecha. */
export const fila = (y, { i, ic, uno, dos = '', lado = '', h = 32, f = SUP, x = 12, w = 176 }) => `${caja(x, y, w, h, { r: 11, f })}${ic ? ico(ic, x + 17, y + h / 2, 14, CIELO) : cara(x + 17, y + h / 2, 10, i)}
  ${texto(x + 34, y + (dos ? h / 2 - 1.5 : h / 2 + 3.5), uno, { t: 10, peso: 600 })}${dos ? texto(x + 34, y + h / 2 + 9, dos, { t: 8, peso: 400, color: SUAVE }) : ''}${lado}`;
/** Aviso que baja por arriba del móvil. */
export const aviso = (t, s, hasta, uno, dos, y = 10) => aparece(t, s, `${caja(8, y, 184, 38, { r: 13, f: BLANCO })}<image href="${MARCA.logo}" x="17" y="${y + 9}" width="18" height="20"/>${texto(42, y + 17, uno, { t: 9.5, peso: 700, color: TINTA })}${texto(42, y + 28.5, dos, { t: 8.5, peso: 400, color: '#5a6070' })}`, { hasta, dy: -30 });
/** Hoja que sube desde abajo, como los formularios de la app. */
export const hojita = (t, s, hasta, y, nombre, dentro) => `<g opacity="0">${t.ver(s, hasta, .2)}<rect width="200" height="240" fill="#000" fill-opacity=".55"/><g>${t.mover([[s - .2, [0, 70]], [s + .3, [0, 0]]])}${caja(0, y, 200, 260 - y, { r: 20, f: '#171a20' })}${texto(14, y + 24, nombre, { t: 15, peso: 600 })}${dentro}</g></g>`;

/** El fondo común de todas las escenas, con su luz. `alto`: lo que mide el contenido, que se centra. */
export function lamina(dentro, { texto: s, foto, alto = ALTO }) {
  const luz = nuevoId();
  return escena(`<defs><radialGradient id="${luz}" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="${AZUL}" stop-opacity=".55"/><stop offset=".55" stop-color="${NOCHE}" stop-opacity=".5"/><stop offset="1" stop-color="${FONDO}" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="${ALTO}" fill="url(#${luz})"/><g transform="translate(0 ${(ALTO - alto) / 2})">${dentro}</g>`, { texto: s, foto, alto: ALTO, fondo: FONDO });
}

/**
 * La escena entera: el móvil en el centro y, si hay, el dedo que lo maneja.
 * `mano`: [camino, toques, arrastres] como en dedo(), en las medidas del móvil. `fuera`: lo que va alrededor.
 */
export function movil(t, dentro, { texto: s, foto, mano, fuera = '' }) {
  const id = nuevoId();
  return lamina(`<defs><clipPath id="${id}"><rect width="200" height="270" rx="24"/></clipPath></defs>${fuera}
    <g transform="translate(60 14)"><rect x="-5" y="-5" width="210" height="280" rx="29" fill="#2a2e39"/><rect width="200" height="270" rx="24" fill="${FONDO}"/>
    <g clip-path="url(#${id})"><g>${t.anim('opacity', [[0, 0], [.3, 1], [t.dur - .4, 1], [t.dur, 0]])}${dentro}</g></g>${mano ? dedo(t, ...mano) : ''}</g>`, { texto: s, foto });
}
