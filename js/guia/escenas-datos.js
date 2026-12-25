// Escenas de la guía sobre los datos: cuándo se consulta la RFFM y qué manda, el acta o lo apuntado.
import { linea } from '../escenas.js';
import { lamina } from './piezas.js';

const BLANCO = '#f5f6f8', TINTA = '#0a0b0e', SUAVE = '#a3a9bf', SUP = '#2a2e39', SUP3 = '#343949';
const AZUL = 'style="fill:var(--azul, #3d6bff)"', CIELO = 'style="fill:var(--cielo, #8fb4ff)"';

/** Todo entra con un fundido y sale antes de volver a empezar. */
const ciclo = (t, cuerpo) => `<g>${t.anim('opacity', [[0, 0], [.35, 1], [t.dur - .45, 1], [t.dur, 0]])}${cuerpo}</g>`;
/** Visible solo entre dos segundos, sin fundido (para textos que cambian). */
const entre = (t, a, b) => t.anim('opacity', a <= 0 ? [[0, 1], [b, 0]] : [[0, 0], [a, 1], [b, 0]], { saltos: true });
const balon = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="${BLANCO}"/><path d="M${x} ${y - 2.6}l2.5 1.8-1 2.9h-3l-1-2.9z" fill="${TINTA}"/>`;
const candado = (x, y, color = TINTA) => `<rect x="${x - 3.5}" y="${y - 1}" width="7" height="5.5" rx="1.2" fill="${color}"/><path d="M${x - 2} ${y - 1}v-1.6a2 2 0 0 1 4 0V${y - 1}" fill="none" stroke="${color}" stroke-width="1.3"/>`;

/** Del apunte provisional al acta oficial. */
export function escenaOrigen() {
  const t = linea(9);
  const tarjeta = (x, titulo) => `<rect x="${x}" y="22" width="120" height="96" rx="14" fill="${SUP}"/><text x="${x + 14}" y="42" font-size="11" fill="${SUAVE}">${titulo}</text>`;
  const fila = (x, y) => `${balon(x + 20, y)}<text x="${x + 32}" y="${y + 4}" font-size="11.5" fill="${BLANCO}">Gol de Alex</text>`;
  // Izquierda: lo apuntado. El sello pasa de «Provisional» a «Oficial» cuando llega el acta.
  const apunte = `<g>${t.mover([[.2, [0, 10]], [.7, [0, 0]]])}${tarjeta(20, 'Durante el partido')}${fila(20, 66)}
    <g>${entre(t, 0, 5.2)}<rect x="34" y="84" width="74" height="20" rx="10" fill="${SUP3}"/><text x="71" y="98" text-anchor="middle" font-size="10.5" font-weight="600" fill="${SUAVE}">Provisional</text></g>
    <g opacity="0">${entre(t, 5.2, 9)}<rect x="34" y="84" width="74" height="20" rx="10" fill="${BLANCO}"/>${candado(48, 94)}<text x="77" y="98" text-anchor="middle" font-size="10.5" font-weight="600" fill="${TINTA}">Oficial</text></g></g>`;
  // Centro: la consulta a la RFFM, con un reloj que late y un trazo que une las dos tarjetas.
  const consulta = `<path d="M142 70H178" fill="none" stroke="var(--cielo, #8fb4ff)" stroke-width="2" stroke-dasharray="1" pathLength="1" stroke-dashoffset="1" stroke-linecap="round">${t.trazar(2.6, 3.4)}</path>
    <g transform="translate(160 46)" opacity="0">${t.ver(2.3)}<g>${t.escala([[2.3, .6], [2.6, 1.15], [2.8, 1]])}<circle r="12" ${AZUL}/><path d="M0 -6v6l4 3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g></g>`;
  // Derecha: el acta de la RFFM.
  const acta = `<g opacity="0">${t.ver(3.5)}<g>${t.mover([[3.5, [12, 0]], [4, [0, 0]]])}${tarjeta(180, 'Acta de la RFFM')}${fila(180, 66)}
    <rect x="194" y="84" width="74" height="20" rx="10" ${CIELO}/>${candado(208, 94)}<text x="237" y="98" text-anchor="middle" font-size="10.5" font-weight="600" fill="${TINTA}">Oficial</text></g></g>`;
  // Un destello sobre el sello de la izquierda cuando cambia.
  const destello = `<rect x="34" y="84" width="74" height="20" rx="10" fill="none" stroke="#fff" stroke-width="2" opacity="0">${t.anim('opacity', [[5.15, 0], [5.25, .9], [5.9, 0]])}</rect>`;
  return lamina(ciclo(t, apunte + consulta + acta + destello),
  { texto: 'Lo apuntado vale hasta que llega el acta de la RFFM', foto: 6, alto: 140 });
}

/** Un gestor apunta el gol en la banda y el otro móvil lo ve al momento. */
export function escenaDirecto() {
  const t = linea(9);
  const caja = (x, titulo) => `<rect x="${x}" y="16" width="126" height="122" rx="16" fill="${SUP}"/><text x="${x + 14}" y="36" font-size="11" fill="${SUAVE}">${titulo}</text>`;
  const banda = `${caja(14, 'En la banda')}${balon(36, 58)}<text x="48" y="62" font-size="11.5" fill="${BLANCO}">Goles</text>
    <rect x="24" y="78" width="106" height="28" rx="14" fill="${SUP3}"/><circle cx="39" cy="92" r="9" ${AZUL}/><text x="54" y="96" font-size="11.5" fill="${BLANCO}">Alex</text>
    <text x="118" y="96" text-anchor="middle" font-size="13" font-weight="600" fill="${BLANCO}">${entre(t, 0, 2.6)}0</text><text x="118" y="96" text-anchor="middle" font-size="13" font-weight="600" fill="${BLANCO}" opacity="0">${entre(t, 2.6, 9)}1</text>
    <circle cx="77" cy="92" r="16" fill="#fff" fill-opacity=".35" opacity="0">${t.anim('opacity', [[1.9, 0], [2.4, 1], [2.9, 0]])}</circle>`;
  const viaje = [0, 1].map(i => `<circle cx="146" cy="77" r="4" ${CIELO} opacity="0">${t.anim('opacity', [[2.7 + i * .3, 0], [2.8 + i * .3, 1], [3.4 + i * .3, 1], [3.5 + i * .3, 0]])}${t.mover([[2.7 + i * .3, [0, 0]], [3.5 + i * .3, [28, 0]]])}</circle>`).join('');
  const casa = `${caja(180, 'En casa')}<circle cx="196" cy="56" r="4" fill="var(--pd-vivo, #ff3d45)">${t.anim('opacity', [[0, 1], [1, .3], [2, 1], [3, .3], [4, 1], [5, .3], [6, 1], [7, .3], [8, 1]])}</circle><text x="206" y="60" font-size="11" fill="${BLANCO}">En directo</text>
    <text x="243" y="100" text-anchor="middle" font-size="30" font-weight="600" fill="${BLANCO}">${entre(t, 0, 3.6)}0-0</text><text x="243" y="100" text-anchor="middle" font-size="30" font-weight="600" fill="${BLANCO}" opacity="0">${entre(t, 5.4, 9)}1-0</text>
    <text x="243" y="122" text-anchor="middle" font-size="10.5" fill="${SUAVE}" opacity="0">${t.ver(5.6)}Alex 34′</text>
    <g opacity="0">${t.anim('opacity', [[3.5, 0], [3.7, 1], [5.2, 1], [5.4, 0]])}<rect x="180" y="16" width="126" height="122" rx="16" ${AZUL}/><text x="243" y="88" text-anchor="middle" font-size="30" font-weight="700" fill="#fff">¡Gol!</text></g>`;
  return lamina(ciclo(t, banda + viaje + casa), { texto: 'Lo que se apunta en la banda se ve al momento en los demás móviles', foto: 6.5, alto: 154 });
}

/** La consulta a la RFFM llega a la app y a todos los móviles. */
export function escenaActualizacion() {
  const t = linea(8);
  const rffm = `<rect x="22" y="44" width="92" height="70" rx="14" fill="${SUP}"/><text x="68" y="76" text-anchor="middle" font-size="15" font-weight="700" fill="${BLANCO}">RFFM</text>
    <text x="68" y="94" text-anchor="middle" font-size="10" fill="${SUAVE}">Resultados y actas</text>`;
  // Paquetes de datos que viajan hasta el móvil.
  const paquetes = [0, 1, 2].map(i => `<circle cx="118" cy="79" r="4" ${CIELO} opacity="0">${t.anim('opacity', [[.8 + i * .35, 0], [.9 + i * .35, 1], [1.7 + i * .35, 1], [1.8 + i * .35, 0]])}${t.mover([[.8 + i * .35, [0, 0]], [1.8 + i * .35, [80, 0]]])}</circle>`).join('');
  // El móvil, con sus filas que se rellenan.
  const filas = [0, 1, 2].map(i => `<rect x="214" y="${74 + i * 22}" width="0" height="12" rx="6" fill="${i ? SUP3 : BLANCO}">${t.anim('width', [[1.8 + i * .3, 0], [2.3 + i * .3, i ? 56 - i * 10 : 66]])}</rect>`).join('');
  const movil = `<rect x="202" y="20" width="92" height="146" rx="18" fill="${SUP}" stroke="${SUP3}" stroke-width="2"/><rect x="232" y="27" width="32" height="6" rx="3" fill="${SUP3}"/>${filas}`;
  // Aviso que baja por arriba del móvil.
  const aviso = `<g opacity="0">${t.ver(3.6, 7.2)}<g>${t.mover([[3.6, [0, -14]], [4, [0, 0]]])}<rect x="196" y="38" width="104" height="28" rx="10" fill="${BLANCO}"/>
    <circle cx="210" cy="52" r="7" ${AZUL}/><path d="M207.5 52.5l1.8 1.8 3.4-3.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="222" y="49" font-size="8.5" font-weight="700" fill="${TINTA}">Datos actualizados</text><text x="222" y="60" font-size="8" fill="#5a6070">de la RFFM</text></g></g>`;
  return lamina(ciclo(t, rffm + paquetes + movil + aviso),
  { texto: 'Tras cada consulta con novedades, todos los móviles con avisos reciben uno', foto: 4.5, alto: 186 });
}

/** Qué datos manda la RFFM y cuáles lo que apunta el equipo. */
export function escenaQuienManda() {
  const t = linea(10);
  const RFFM = ['Goles', 'Amarillas', 'Rojas', 'Minutos', 'Once', 'Convocados'];
  const TUYOS = ['Asistencias', 'A puerta', 'Fuera', 'Córners', 'Faltas', 'Fueras de juego'];
  const columna = (x, titulo, activo) => `<rect x="${x}" y="14" width="144" height="128" rx="14" fill="${SUP}"/>
    <rect x="${x}" y="14" width="144" height="128" rx="14" fill="none" stroke="var(--cielo, #8fb4ff)" stroke-width="2" opacity="0">${t.anim('opacity', [[activo[0] - .2, 0], [activo[0], 1], [activo[1], 1], [activo[1] + .2, 0]])}</rect>
    <text x="${x + 72}" y="34" text-anchor="middle" font-size="11" font-weight="700" fill="${BLANCO}">${titulo}</text>`;
  const chip = (texto, x, y, s, desdeX, oficial) => {
    const w = 64;
    return `<g opacity="0">${t.ver(s)}<g>${t.mover([[s, [desdeX - x, 100 - y]], [s + .45, [0, 0]]])}
      <rect x="${x}" y="${y}" width="${w}" height="20" rx="10" ${oficial ? CIELO : `fill="${SUP3}"`}/>
      <text x="${x + w / 2}" y="${y + 13.5}" text-anchor="middle" font-size="${texto.length > 11 ? 8.5 : 9.5}" font-weight="600" fill="${oficial ? TINTA : BLANCO}">${texto}</text></g></g>`;
  };
  const lugar = (i, x0) => [x0 + 6 + (i % 2) * 68, 46 + Math.floor(i / 2) * 28];
  const chips = [...RFFM.map((c, i) => { const [x, y] = lugar(i, 12); return chip(c, x, y, .6 + i * .3, 128, true); }),
    ...TUYOS.map((c, i) => { const [x, y] = lugar(i, 164); return chip(c, x, y, 2.6 + i * .3, 128, false); })].join('');
  return lamina(ciclo(t, columna(12, 'Manda la RFFM', [5, 7.2]) + columna(164, 'Manda lo que apuntas', [7.3, 9.5]) + chips),
  { texto: 'Lo del acta manda; lo que la RFFM no da lo pones tú y se queda', foto: 8, alto: 156 });
}
