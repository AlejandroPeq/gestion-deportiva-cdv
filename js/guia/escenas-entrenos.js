// Escenas de la guía para Entrenos. Cada una cuenta una parte de la sección en un bucle de pocos segundos.
import { linea, dedo } from '../escenas.js';
import { lamina } from './piezas.js';
import * as P from './piezas.js';
import { trazoIco } from '../entrenos/iconos.js';
import { CATEGORIAS } from '../entrenos/catalogo.js';
import { tono } from '../marca.js';

const BLANCO = '#f5f6f8', TINTA = '#0a0b0e', PETO = tono('#3d7bff'), SUAVE = '#a3a9bf', SUP = '#2a2e39', SUP3 = '#343949';
const AZUL = 'style="fill:var(--azul, #3d6bff)"';
const color = k => (CATEGORIAS[k] ?? Object.values(CATEGORIAS)[0])[1];
const r1 = v => Math.round(v * 10) / 10;

/** Todo entra con un fundido y sale antes de volver a empezar. */
const ciclo = (t, cuerpo) => `<g>${t.anim('opacity', [[0, 0], [.35, 1], [t.dur - .45, 1], [t.dur, 0]])}${cuerpo}</g>`;
/** Visible solo entre dos segundos, sin fundido (para números que cambian). */
const entre = (t, a, b) => t.anim('opacity', a <= 0 ? [[0, 1], [b, 0]] : [[0, 0], [a, 1], [b, 0]], { saltos: true });
const icono = (n, x, y, lado = 18, trazo = SUAVE) => `<path d="${trazoIco(n)}" transform="translate(${x - lado / 2} ${y - lado / 2}) scale(${lado / 24})" fill="none" stroke="${trazo}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
const ficha = (x, y, relleno, tinta, num, r = 9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${relleno}" stroke="rgba(0,0,0,.35)" stroke-width="1"/><text x="${x}" y="${y + 3.6}" text-anchor="middle" font-size="10" font-weight="700" fill="${tinta}">${num}</text>`;
/** Un elemento que nace con un pequeño rebote en `s` (se coloca con translate y dibuja en 0,0). */
const nace = (t, x, y, s, dentro) => `<g transform="translate(${x} ${y})"><g>${t.escala([[s - .01, 0], [s, .2], [s + .25, 1.2], [s + .4, 1]])}${dentro}</g></g>`;

function cesped(x, y, w, h) {
  const franjas = Array.from({ length: 6 }, (_, i) => `<rect x="${r1(x + i * w / 6)}" y="${y}" width="${r1(w / 6)}" height="${h}" fill="${i % 2 ? tono('#0f1a47') : tono('#132154')}"/>`).join('');
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${tono('#132154')}"/>${franjas}<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="3" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><path d="M${x + w / 2} ${y + 6}V${y + h - 6}" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="${h / 6}" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/></g>`;
}

// ---- Planificar --------------------------------------------------------------------
export function escenaPlanificar() {
  const t = linea(9), filas = [['ACTIVACION', 'Rondo 4 contra 2', 15], ['TACTICA', 'Salida de balón', 20], ['PARTIDO', 'Partido 11 contra 11', 25]];
  const chips = [60, 75, 90, 105, 120].map((m, i) => {
    const x = 34 + i * 50, elegido = m === 90;
    return `<g><rect x="${x - 22}" y="12" width="44" height="24" rx="12" fill="${SUP}">${elegido ? t.anim('fill', [[.75, SUP], [.85, BLANCO]], { saltos: true }) : ''}</rect><text x="${x}" y="28" text-anchor="middle" font-size="11.5" font-weight="600" fill="${SUAVE}">${elegido ? t.anim('fill', [[.75, SUAVE], [.85, TINTA]], { saltos: true }) : ''}${m}</text></g>`;
  }).join('');
  const fila = ([cat, nombre, min], k) => {
    const y = 46 + k * 30, mov = k === 1 ? t.mover([[4.5, [0, 0]], [5.1, [0, 30]]]) : k === 2 ? t.mover([[4.1, [-6, 0]], [4.2, [0, 0]], [5.1, [0, -30]]]) : '';
    const minutos = k === 0
      ? `<text x="262" y="${y + 17}" text-anchor="end" font-size="11.5" font-weight="600" fill="${BLANCO}">${entre(t, 0, 6.2)}15′</text><text x="262" y="${y + 17}" text-anchor="end" font-size="11.5" font-weight="600" fill="${BLANCO}" opacity="0">${entre(t, 6.2, 9)}20′</text>`
      : `<text x="262" y="${y + 17}" text-anchor="end" font-size="11.5" font-weight="600" fill="${BLANCO}">${min}′</text>`;
    return `<g opacity="0">${t.ver(1.5 + k * .3)}<g>${mov}<g>${t.mover([[1.5 + k * .3, [18, 0]], [1.9 + k * .3, [0, 0]]])}
      <rect x="20" y="${y}" width="280" height="26" rx="9" fill="${SUP}"/><rect x="20" y="${y + 6}" width="3.5" height="14" rx="1.5" fill="${color(cat)}"/>
      <path d="M31 ${y + 9}h.01M35 ${y + 9}h.01M31 ${y + 13}h.01M35 ${y + 13}h.01M31 ${y + 17}h.01M35 ${y + 17}h.01" stroke="${SUAVE}" stroke-width="2" stroke-linecap="round"/>
      <text x="46" y="${y + 17}" font-size="11.5" fill="${BLANCO}">${nombre}</text>${minutos}
      <circle cx="284" cy="${y + 13}" r="9" fill="${SUP3}"/><path d="M280 ${y + 13}h8M284 ${y + 9}v8" stroke="${BLANCO}" stroke-width="1.6" stroke-linecap="round"/></g></g></g>`;
  };
  // Barra de tiempos: 280 px para 90 minutos; a los 5 s cambia el orden y a los 6,2 s el primero gana 5 minutos.
  const px = m => m * 280 / 90 - 3;
  const tramos = [
    `<rect x="20" y="146" height="8" rx="4" fill="${color('ACTIVACION')}" width="0">${t.anim('width', [[2.4, 0], [3, px(15)], [6.2, px(15)], [6.6, px(20)]])}</rect>`,
    `<rect y="146" height="8" rx="4" fill="${color('TACTICA')}" x="${20 + px(15) + 3}" width="0">${t.anim('width', [[2.6, 0], [3.2, px(20)]])}${t.anim('x', [[5.1, 20 + px(15) + 3], [5.5, 20 + px(15) + px(25) + 6], [6.2, 20 + px(15) + px(25) + 6], [6.6, 20 + px(20) + px(25) + 6]])}</rect>`,
    `<rect y="146" height="8" rx="4" fill="${color('PARTIDO')}" x="${20 + px(15) + px(20) + 6}" width="0">${t.anim('width', [[2.8, 0], [3.4, px(25)]])}${t.anim('x', [[5.1, 20 + px(15) + px(20) + 6], [5.5, 20 + px(15) + 3], [6.2, 20 + px(15) + 3], [6.6, 20 + px(20) + 3]])}</rect>`,
    `<rect x="${20 + px(60) + 9}" y="146" height="8" rx="4" width="${px(30)}" fill="rgba(255,255,255,.12)">${t.anim('x', [[6.2, 20 + px(60) + 9], [6.6, 20 + px(65) + 9]])}${t.anim('width', [[6.2, px(30)], [6.6, px(25)]])}</rect>`,
  ].join('');
  const mano = dedo(t, [[0, [340, 190]], [.7, [134, 24]], [1.2, [134, 24]], [3.6, [33, 119]], [4.1, [33, 119]], [5.1, [33, 89]], [5.5, [33, 89]], [6, [284, 59]], [6.5, [284, 59]], [7.3, [340, 200]]], [.8, 6.1], [[4.1, 5.1]]);
  return lamina(ciclo(t, chips + filas.map(fila).join('') + tramos + mano),
  { texto: 'Duración, ejercicios en orden y minutos que cuadran', foto: 3.3, alto: 166 });
}

// ---- Pizarra -------------------------------------------------------------------------
export function escenaPizarra() {
  const t = linea(10.5);
  const herramientas = [['ficha', 'Fichas', .7], ['cono', 'Material', 3.1], ['flecha', 'Flechas', 4.5], ['campo', 'Campo', null]];
  const barra = `<rect x="20" y="140" width="280" height="32" rx="16" fill="#1d2028"/>` + herramientas.map(([ic, nombre, s], i) => {
    const x = 55 + i * 70;
    const activa = s == null ? '' : t.anim('opacity', [[s - .01, 0], [s, 1], [s + 1.3, 1], [s + 1.5, 0]]);
    return `<rect x="${x - 30}" y="143" width="60" height="26" rx="13" fill="${SUP3}" opacity="0">${activa}</rect>${icono(ic, x - 13, 156, 15)}<text x="${x + 10}" y="160" text-anchor="middle" font-size="9.5" font-weight="600" fill="${SUAVE}">${nombre}</text>`;
  }).join('') + `<circle cx="302" cy="72" r="13" fill="${BLANCO}"><animate attributeName="r" dur="10.5s" repeatCount="indefinite" keyTimes="0;.66;.68;.71;1" values="13;13;11;13;13"/></circle><path d="M298 66v12l10-6z" fill="${TINTA}"/>`;
  // La ficha 7 corre siguiendo su flecha cuando se pulsa ▶.
  const siete = `<g transform="translate(110 84)"><g>${t.escala([[1.39, 0], [1.4, .2], [1.65, 1.2], [1.8, 1]])}<g>${t.mover([[7.3, [0, 0]], [8.5, [88, -44]]])}${ficha(0, 0, BLANCO, TINTA, 7)}</g></g></g>`;
  const flecha = `<path d="M118 79C140 60 165 48 192 42" pathLength="1" stroke-dasharray="1" fill="none" stroke="${BLANCO}" stroke-width="2" stroke-linecap="round">${t.trazar(5, 6.1)}${t.anim('opacity', [[7.3, 1], [8.3, 0], [10, 0]])}</path>`
    + `<path d="M185 37l8 5-7 6" fill="none" stroke="${BLANCO}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0">${t.anim('opacity', [[6, 0], [6.1, 1], [7.3, 1], [8.3, 0]])}</path>`;
  const azul = nace(t, 196, 104, 2.2, ficha(0, 0, PETO, '#fff', 4));
  const cono = nace(t, 246, 60, 3.7, `<path d="M0 -8L6 6H-6z" fill="#ff8a3d"/><path d="M-8 6h16" stroke="#ff8a3d" stroke-width="2" stroke-linecap="round"/>`);
  const mano = dedo(t, [[0, [340, 190]], [.6, [42, 156]], [1, [42, 156]], [1.35, [110, 84]], [1.8, [110, 84]], [2.15, [196, 104]], [2.6, [196, 104]], [3, [112, 156]], [3.35, [112, 156]], [3.65, [246, 60]], [4.1, [246, 60]], [4.45, [182, 156]], [4.8, [182, 156]], [5, [118, 79]], [6.1, [192, 42]], [6.6, [192, 42]], [7.05, [302, 72]], [7.5, [302, 72]], [8.2, [340, 200]]], [.7, 1.4, 2.2, 3.1, 3.7, 4.5, 7.1], [[5, 6.1]]);
  return lamina(ciclo(t, cesped(20, 12, 270, 122) + flecha + azul + cono + siete + barra + mano),
  { texto: 'Fichas, material y flechas; ▶ anima la jugada', foto: 6.4, alto: 184 });
}

// ---- Jugadores ------------------------------------------------------------------------
export function escenaJugadores() {
  const t = linea(9.5);
  const huecos = [[80, 50, BLANCO, TINTA], [80, 100, BLANCO, TINTA], [190, 50, PETO, '#fff'], [190, 100, PETO, '#fff']];
  const gente = [['Dani', 'DA', tono('#4a74ff')], ['Leo', 'LE', tono('#2a55b4')], ['Nico', 'NI', tono('#6d8fe8')], ['Hugo', 'HU', tono('#5a73c4')]];
  const llegan = [1.7, 2.2, 2.7, 3.2];
  const vacios = huecos.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.4" stroke-dasharray="3 2.4">${t.anim('opacity', [[llegan[i] + .4, 1], [llegan[i] + .45, 0]])}</circle>`).join('');
  // Cada avatar vuela desde la fila de abajo a su ficha; con «Mezclar» se cruzan dos.
  const avatares = gente.map(([nombre, ini, c], i) => {
    const ax = 52 + i * 62, ay = 156, [fx, fy, relleno, tinta] = huecos[i], s = llegan[i];
    const cruce = i === 1 ? [[6.3, [fx - ax, fy - ay]], [7, [huecos[2][0] - ax, huecos[2][1] - ay]]] : i === 2 ? [[6.3, [fx - ax, fy - ay]], [7, [huecos[1][0] - ax, huecos[1][1] - ay]]] : [];
    const destino = c2 => (i === 1 ? (c2 ? huecos[2] : huecos[1]) : i === 2 ? (c2 ? huecos[1] : huecos[2]) : huecos[i]);
    const pintaFicha = i === 1 || i === 2
      ? `${t.anim('fill', [[s + .35, c], [s + .45, relleno], [6.6, relleno], [6.7, destino(true)[2]]], { saltos: true })}`
      : t.anim('fill', [[s + .35, c], [s + .45, relleno]], { saltos: true });
    return `<g transform="translate(${ax} ${ay})">${t.mover([[s, [0, 0]], [s + .45, [fx - ax, fy - ay]], ...cruce])}
      <circle r="11" fill="${c}">${pintaFicha}${t.anim('r', [[s, 11], [s + .45, 9]])}</circle>
      <text y="3.8" text-anchor="middle" font-size="9.5" font-weight="700" fill="${BLANCO}">${t.anim('fill', [[s + .35, BLANCO], [s + .45, tinta]], { saltos: true })}${ini}</text>
      <text y="22" text-anchor="middle" font-size="9" fill="${BLANCO}">${nombre}</text></g>`;
  }).join('');
  const boton = `<g transform="translate(262 28)"><rect x="-34" y="-12" width="68" height="24" rx="12" fill="${BLANCO}"><animate attributeName="width" dur="9.5s" repeatCount="indefinite" keyTimes="0;.13;.14;.16;1" values="68;68;64;68;68"/></rect><text y="4" text-anchor="middle" font-size="10.5" font-weight="700" fill="${TINTA}">Repartir</text></g>
    <g transform="translate(262 62)"><rect x="-34" y="-12" width="68" height="24" rx="12" fill="${SUP3}"/><text y="4" text-anchor="middle" font-size="10.5" font-weight="600" fill="${BLANCO}">Mezclar</text></g>`;
  const mano = dedo(t, [[0, [340, 190]], [1, [262, 28]], [1.5, [262, 28]], [5.6, [262, 28]], [6, [262, 62]], [6.5, [262, 62]], [7.2, [340, 200]]], [1.25, 6.1]);
  return lamina(ciclo(t, cesped(20, 12, 215, 118) + vacios + boton + avatares + mano),
  { texto: 'Repartir coloca a los que vienen en las fichas', foto: 4.5, alto: 190 });
}

// ---- En el campo ------------------------------------------------------------------------
export function escenaCampo() {
  const t = linea(8.5), cx = 86, cy = 82, R = 52, largo = r1(2 * Math.PI * R);
  const digitos = ['0:05', '0:04', '0:03', '0:02', '0:01', '0:00'].map((d, i) => `<text x="${cx}" y="${cy + 10}" text-anchor="middle" font-size="30" font-weight="600" fill="${i >= 4 ? tono('#8fb4ff') : BLANCO}" opacity="${i ? 0 : 1}" letter-spacing="-1">${entre(t, i, i + 1)}${d}</text>`).join('')
    + `<text x="${cx}" y="${cy + 10}" text-anchor="middle" font-size="30" font-weight="600" fill="#ff4d6a" opacity="0" letter-spacing="-1">${entre(t, 6, 8.5)}+0:01</text>`;
  const anillo = `<g transform="rotate(-90 ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="7"/>
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="${largo}" stroke="${tono('#3d6bff')}">${t.anim('stroke-dashoffset', [[0, 0], [6, largo], [6.15, 0]])}${t.anim('stroke', [[0, tono('#3d6bff')], [4, tono('#8fb4ff')], [6, '#ff4d6a'], [7.4, '#ff4d6a']], { saltos: true })}</circle></g>`;
  const ondas = [0, .25, .5].map(d => `<path d="M${cx + 64} ${cy - 16}q10 16 0 32" fill="none" stroke="#ff4d6a" stroke-width="2.4" stroke-linecap="round" opacity="0">${t.mover([[6 + d, [0, 0]], [6.7 + d, [12, 0]]])}${t.anim('opacity', [[6 + d, 0], [6.1 + d, 1], [6.7 + d, 0]])}</path>`).join('');
  const temblor = t.mover([[5.95, [0, 0]], [6.05, [-3, 0]], [6.15, [3, 0]], [6.25, [-3, 0]], [6.35, [3, 0]], [6.45, [0, 0]]]);
  const pizarra = cesped(176, 18, 124, 76) + `<g>${t.mover([[.6, [0, 0]], [2.4, [46, -18]], [3.4, [46, -18]], [4.4, [0, 0]]])}${ficha(206, 66, BLANCO, TINTA, 7, 7.5)}</g><g>${t.mover([[.8, [0, 0]], [2.6, [-30, -10]], [3.4, [-30, -10]], [4.4, [0, 0]]])}${ficha(268, 44, PETO, '#fff', 4, 7.5)}</g>`;
  const despues = `<rect x="176" y="104" width="124" height="34" rx="11" fill="none" stroke="${SUP3}" stroke-dasharray="4 3"/><text x="186" y="118" font-size="9" fill="${SUAVE}">Después</text><text x="186" y="131" font-size="10.5" font-weight="600" fill="${BLANCO}">Partido 11 contra 11</text>`;
  const mandos = `<g transform="translate(86 158)"><rect x="-58" y="-15" width="116" height="30" rx="15" fill="#1d2028"/><circle r="12" fill="${BLANCO}"/><path d="M-3.5 -5v10M3.5 -5v10" stroke="${TINTA}" stroke-width="2.2" stroke-linecap="round"/><text x="-34" y="4" text-anchor="middle" font-size="10" font-weight="600" fill="${BLANCO}">+1′</text>${icono('flecha', 36, 0, 13, BLANCO)}</g>`;
  return lamina(ciclo(t, `<g>${temblor}${anillo}${digitos}</g>${ondas}${pizarra}${despues}${mandos}`),
  { texto: 'Reloj por ejercicio, pizarra animada y lo que viene después', foto: 4.6, alto: 176 });
}

// ---- Biblioteca -------------------------------------------------------------------------
export function escenaBiblioteca() {
  const t = linea(8.5);
  const busca = `<rect x="20" y="12" width="280" height="28" rx="14" fill="${SUP}"/><circle cx="38" cy="25" r="5" fill="none" stroke="${SUAVE}" stroke-width="1.6"/><path d="M42 29l3 3" stroke="${SUAVE}" stroke-width="1.6" stroke-linecap="round"/>
    <clipPath id="esc-bib-txt"><rect x="52" y="14" height="24" width="0">${t.anim('width', [[.6, 0], [1.6, 46]])}</rect></clipPath><text x="54" y="30" font-size="12" fill="${BLANCO}" clip-path="url(#esc-bib-txt)">rondo</text>`;
  const tarjetas = [['ACTIVACION', 'Rondo 4 contra 2', true], ['TACTICA', 'Salida de balón', false], ['POSESION', 'Rondo a un toque', true], ['FISICO', 'Circuito de fuerza', false]].map(([cat, nombre, coincide], i) => {
    const x = 20 + (i % 2) * 143, y = 50 + Math.floor(i / 2) * 50;
    const filtro = coincide ? '' : t.anim('opacity', [[1.6, 1], [2, .18]]);
    const elegida = i === 0 ? t.escala([[3.2, 1], [3.35, .95], [3.5, 1]]) : '';
    return `<g transform="translate(${x} ${y})">${filtro}<g>${elegida}<rect width="137" height="42" rx="12" fill="${SUP}"/><rect x="5" y="5" width="32" height="32" rx="7" fill="${tono('#132154')}"/>${ficha(14, 14, BLANCO, TINTA, '', 3)}${ficha(28, 26, PETO, TINTA, '', 3)}
      <circle cx="46" cy="14" r="3" fill="${color(cat)}"/><text x="53" y="17" font-size="8.5" fill="${SUAVE}">${CATEGORIAS[cat]?.[0] ?? ''}</text><text x="44" y="31" font-size="9.5" font-weight="600" fill="${BLANCO}">${nombre}</text></g></g>`;
  }).join('');
  // La elegida pasa a «Mis ejercicios».
  const mios = `<rect x="20" y="152" width="280" height="22" rx="11" fill="none" stroke="${SUP3}" stroke-dasharray="4 3"/><text x="32" y="167" font-size="10" fill="${SUAVE}">Mis ejercicios</text>
    <g opacity="0">${t.ver(5.9)}<rect x="110" y="155" width="100" height="16" rx="8" ${AZUL}/><text x="160" y="166.5" text-anchor="middle" font-size="9" font-weight="600" fill="${BLANCO}">Rondo 4 contra 2</text></g>
    <g transform="translate(20 50)" opacity="0">${t.anim('opacity', [[4.6, 0], [4.7, 1], [5.8, 1], [5.9, 0]])}${t.mover([[4.7, [0, 0]], [5.8, [90, 104]]])}${t.escala([[4.7, 1], [5.8, .6]])}<rect width="137" height="42" rx="12" ${AZUL}/><text x="68" y="25" text-anchor="middle" font-size="10" font-weight="600" fill="${BLANCO}">Copiar</text></g>`;
  const mano = dedo(t, [[0, [340, 190]], [.5, [120, 26]], [1.8, [120, 26]], [3.1, [88, 71]], [3.6, [88, 71]], [4.4, [88, 71]], [5.8, [160, 163]], [6.4, [340, 200]]], [.55, 3.3], [[4.6, 5.8]]);
  return lamina(ciclo(t, busca + tarjetas + mios + mano),
  { texto: 'Busca, abre, cambia y guarda en tu biblioteca', foto: 2.4, alto: 186 });
}

// ---- Calendario y asistencia ----------------------------------------------------------
export function escenaAsistencia() {
  const t = linea(12.5), { caja, texto, ico, cara, boton, pantalla, titulo, movil, cabecera, tapa, pulsa, aparece } = P;
  // 1. El mes: cada día entrenado lleva cuántos vinieron.
  const dia = i => [24 + (i % 7) * 25.3, 92 + Math.floor(i / 7) * 24], fue = { 1: 17, 3: 19, 8: 15, 10: 21, 15: 14, 17: 20 };
  const mes = `${titulo('Diciembre')}${caja(12, 68, 176, 132, { r: 14 })}${Array.from({ length: 28 }, (_, i) => {
    const [x, y] = dia(i), n = fue[i];
    return `${n ? `<g opacity="0">${t.ver(.4 + i * .06)}${caja(x - 11, y - 11, 22, 22, { r: 7, f: P.AZUL })}</g>` : ''}${texto(x, y + (n ? 0 : 3), i + 1, { t: 8, peso: n ? 700 : 400, color: n ? BLANCO : SUAVE, ancla: 'middle' })}${n ? texto(x, y + 8, n, { t: 6, ancla: 'middle' }) : ''}`;
  }).join('')}`;
  // 2. La asistencia: una sola lista. Al marcar que falta, debajo sale por qué.
  const boton3 = (y, i, color) => `<circle cx="${132 + i * 20}" cy="${y}" r="8.5" fill="${color}"/>`;
  const dibujo = (y, i) => ico(['hecho', 'reloj', 'cerrar'][i], 132 + i * 20, y, 10, BLANCO);
  const gente = [0, 1, 4].map((g, i) => {
    const y = 80 + i * 28, falta = g === 4, tarde = g === 1;
    const estado = (texto1, n, color) => `${texto(38, y + 8, texto1, { t: 6.5, color: SUAVE })}${boton3(y, n, color)}`;
    return `${caja(121, y - 11, 62, 22, { r: 11, f: P.NOCHE })}${cara(24, y, 9, g)}${texto(38, y - 1, P.GENTE[g], { t: 8.5 })}${tarde ? `${P.entre(t, 0, 4.9, estado('Viene', 0, P.AZUL))}${P.entre(t, 4.9, null, estado('Tarde · 1 €', 1, P.AZUL))}`
      : falta ? `${P.entre(t, 0, 6.1, estado('Viene', 0, P.AZUL))}${P.entre(t, 6.1, 7.4, estado('No viene', 2, '#ff7f98'))}${P.entre(t, 7.4, null, estado('Trabajo', 2, '#ff7f98'))}` : estado('Viene', 0, P.AZUL)}${[0, 1, 2].map(n => dibujo(y, n)).join('')}`;
  }).join('');
  const motivos = [['LESION', 'Lesión'], ['ENFERMEDAD', 'Enfermedad'], ['TRABAJO', 'Trabajo'], ['ESTUDIOS', 'Estudios'], ['VACACIONES', 'Vacaciones'], ['OTRO', 'Otro']].map(([k, s], i) => {
    const x = 41 + (i % 3) * 59, y = 168 + Math.floor(i / 3) * 35, b = `${caja(x - 27, y - 15, 54, 31, { r: 9 })}${ico(k, x, y - 5, 11, P.CIELO)}${texto(x, y + 10, s, { t: 7, ancla: 'middle' })}`;
    return i === 2 ? pulsa(t, x, y, 7.3, b) : b;
  }).join('');
  const lista = `${texto(12, 54, 'Asistencia', { t: 16, peso: 600 })}${gente}${P.entre(t, 6.1, null, motivos)}`;
  // 3. Datos: cuántos vienen, entreno a entreno.
  const alto = [70, 84, 62, 90, 78, 96, 66, 88, 74, 92], datos = `${titulo('Datos')}${caja(12, 68, 176, 132, { r: 14 })}${texto(24, 86, 'Cuántos vienen', { t: 9.5, peso: 600 })}${alto.map((h, i) => {
    const s = 9 + i * .07, x = 24 + i * 15.4;
    return `<rect x="${x}" width="12" rx="3" fill="${i === 5 ? P.AZUL : P.NOCHE}" y="190" height="0">${t.anim('height', [[s, 0], [s + .5, h]])}${t.anim('y', [[s, 190], [s + .5, 190 - h]])}</rect>`;
  }).join('')}${aparece(t, 10.3, boton(107, 86, 44, '23 de 23', { h: 15, t: 7.5 }))}`;
  return movil(t, `${pantalla(t, 0, 3.8, mes)}${pantalla(t, 4.1, 8.4, lista)}${pantalla(t, 8.7, null, datos)}${tapa}${cabecera()}`, {
    texto: 'El calendario con cuántos vinieron, el motivo de cada ausencia y los gráficos', foto: 2.6,
    mano: [[[0, [240, 200]], [2.6, [240, 200]], [3.3, dia(8)], [3.8, dia(8)], [4.7, [152, 108]], [5.1, [152, 108]], [5.8, [172, 136]], [6.2, [172, 136]], [7.1, [159, 168]], [7.5, [159, 168]], [8.4, [240, 230]]], [3.4, 4.8, 6, 7.3]],
  });
}
