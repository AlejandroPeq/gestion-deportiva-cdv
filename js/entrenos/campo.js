// Motor de la pizarra: dibuja un ejercicio en SVG y lo anima. Sin estado ni red.
//
// Un tablero es { campo, piezas, fases }:
//   campo   clave de CAMPOS. El ancho siempre son 100 unidades; el alto depende del campo.
//   piezas  [{ id, t, ... }]
//             t 'j'     jugador: e (equipo, 0-4), n (texto del círculo), r (línea preferida), j (id del jugador real)
//             t 'zona'  rectángulo: w, h, c (color)     t 'txt'  rótulo: s
//             el resto  material (MATERIAL), con a (giro en grados)
//   fases   [{ pos: { id: [x, y] }, trazos: [{ id, t, p: [[x, y], ...] }] }]
// Todo el estilo va en atributos, no en CSS: así el mismo SVG sirve para exportarlo como imagen.

import { PIZARRA } from '../config.js';

export const CAMPOS = {
  completo: { texto: 'Campo entero', alto: 154 },
  medio: { texto: 'Medio campo', alto: 100 },
  area: { texto: 'Área', alto: 92 },
  libre: { texto: 'Espacio libre', alto: 100 },
};
/** Petos: [nombre, relleno, texto]. */
export const EQUIPOS = [['Blanco', '#f5f6f8', '#0a0b0e'], ['Azul', '#3d7bff', '#fff'], ['Naranja', '#ff7a4d', '#170500'], ['Amarillo', '#ffd84d', '#1b1400'], ['Verde', '#35d39a', '#00170e']];
export const MATERIAL = {
  balon: 'Balón', cono: 'Cono', plato: 'Plato', pica: 'Pica', aro: 'Aro', valla: 'Valla', escalera: 'Escalera', muneco: 'Muñeco', mini: 'Miniportería', porteria: 'Portería',
};
export const GIRAN = new Set(['valla', 'escalera', 'mini', 'porteria', 'muneco']);
export const TRAZOS = {
  carrera: ['Carrera', '#ffffff'], pase: ['Pase', '#ffd84d'], conduccion: ['Conducción', '#5fe0d8'], tiro: ['Tiro', '#ff8e73'],
};
export const COLOR_ZONA = ['#8fb4ff', '#ffd84d', '#ff8e73', '#35d39a'];
/** Radio con el que están dibujados MATERIAL y las letras: lo demás se escala desde aquí. */
const BASE = 4.4;
/** Lo que mide de verdad en el campo no encoge con las fichas. */
const FIJO = new Set(['porteria', 'escalera']);
/** Radio de las fichas en un campo (js/config.js). */
export const radioFicha = campo => PIZARRA.ficha[campo] ?? 2.8;
const escalaDe = (t, campo) => (FIJO.has(t) ? 1 : radioFicha(campo) / BASE * PIZARRA.material);

export const altoDe = tab => CAMPOS[tab.campo]?.alto ?? 100;
export const nuevoId = () => Math.random().toString(36).slice(2, 8);
export const redondo = n => Math.round(n * 10) / 10;
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const copia = x => structuredClone(x);

/** Tablero siempre completo y coherente, venga de donde venga. */
export function sanear(tab) {
  const piezas = Array.isArray(tab?.piezas) ? tab.piezas.filter(p => p?.id && p.t) : [];
  const campo = CAMPOS[tab?.campo] ? tab.campo : 'medio';
  const alto = CAMPOS[campo].alto;
  const fases = (Array.isArray(tab?.fases) && tab.fases.length ? tab.fases : [{}]).map(f => ({ pos: { ...f?.pos }, trazos: Array.isArray(f?.trazos) ? f.trazos.filter(t => t?.p?.length > 1 && TRAZOS[t.t]) : [] }));
  piezas.forEach(p => fases.forEach((f, i) => { f.pos[p.id] ??= fases[i - 1]?.pos[p.id] ?? [50, alto / 2]; }));
  return { campo, piezas, fases };
}

// ---- Curvas -------------------------------------------------------------------
/** Puntos intermedios de la curva suave que pasa por `p` (Catmull-Rom). */
function muestrear(p, paso = 1.2) {
  if (p.length < 2) return p;
  const r = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c;
    const n = Math.max(1, Math.ceil(dist(b, c) / paso));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      r.push([0, 1].map(e => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3)));
    }
  }
  r.push(p.at(-1));
  return r;
}
/** Quita los puntos que no aportan forma a lo dibujado con el dedo (Ramer-Douglas-Peucker). */
export function simplificar(p, margen = 1.6) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)], l = dist(a, b);
  let peor = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = l < .01 ? dist(a, p[i]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l;
    if (d > peor) { peor = d; k = i; }
  }
  return peor > margen ? [...simplificar(p.slice(0, k + 1), margen).slice(0, -1), ...simplificar(p.slice(k), margen)] : [a, b];
}
function recorrido(puntos) {
  const l = [0];
  for (let i = 1; i < puntos.length; i++) l.push(l[i - 1] + dist(puntos[i - 1], puntos[i]));
  const total = l.at(-1);
  return { total, en(u) {
    const d = u * total;
    let i = l.findIndex(x => x >= d);
    if (i < 1) i = d <= 0 ? 1 : puntos.length - 1;
    const a = puntos[i - 1], b = puntos[i] ?? a, k = (d - l[i - 1]) / (l[i] - l[i - 1] || 1);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  } };
}

// ---- Dibujo ---------------------------------------------------------------------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ESC[c]);
const n1 = v => Math.round(v * 100) / 100;

const LINEAS = {
  completo: 'M0 0H100V154H0zM0 77H100M63.5 77a13.5 13.5 0 1 1-27 0a13.5 13.5 0 1 1 27 0zM20.4 0V24.3H79.6V0M36.5 0V8.1H63.5V0M20.4 154V129.7H79.6V154M36.5 154V145.9H63.5V154M39.3 24.3a13.5 13.5 0 0 0 21.4 0M39.3 129.7a13.5 13.5 0 0 1 21.4 0',
  medio: 'M0 0H100V100H0zM18 0V29H82V0M35 0V10H65V0M38 29a15 15 0 0 0 24 0M34 100a16 16 0 0 1 32 0',
  area: 'M-6 0H106M8 0V40H92V0M30 0V14H70V0M34 40a20 20 0 0 0 32 0',
  libre: '',
};
const PORTERIAS = { completo: [[43.5, -3.2, 13], [43.5, 154, 13]], medio: [[42, -3.2, 16]], area: [[40, -3.2, 20]], libre: [] };
const PUNTOS = { completo: [[50, 16.2], [50, 137.8], [50, 77]], medio: [[50, 19.5]], area: [[50, 27]], libre: [] };

/** Césped y líneas del campo. */
export const fondo = tab => cesped(tab.campo, altoDe(tab));
function cesped(campo, alto) {
  const franjas = Math.round(alto / 11), h = (alto + 12) / franjas;
  let s = `<rect x="-6" y="-6" width="112" height="${alto + 12}" fill="#0f1a47"/>`;
  for (let i = 0; i < franjas; i += 2) s += `<rect x="-6" y="${n1(-6 + i * h)}" width="112" height="${n1(h)}" fill="#132154"/>`;
  if (campo === 'libre') {
    let d = '';
    for (let x = 10; x < 100; x += 10) d += `M${x} 0V${alto}`;
    for (let y = 10; y < alto; y += 10) d += `M0 ${y}H100`;
    s += `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width=".3"/><rect width="100" height="${alto}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".5" stroke-dasharray="2 2"/>`;
  }
  s += `<path d="${LINEAS[campo]}" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width=".55"/>`;
  PUNTOS[campo].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r=".8" fill="#fff" fill-opacity=".5"/>`; });
  PORTERIAS[campo].forEach(([x, y, w]) => { s += `<rect x="${x}" y="${y}" width="${w}" height="3.2" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".8" stroke-width=".6"/>`; });
  return s;
}

const DIBUJO = {
  balon: '<circle r="2.1" fill="#fff" stroke="#0a0b0e" stroke-width=".4"/><path d="M0-1L.95-.3L.6.8H-.6L-.95-.3z" fill="#0a0b0e"/>',
  cono: '<ellipse cy="1.9" rx="2.7" ry=".9" fill="#c94a12"/><path d="M0-2.8L2 1.8Q0 2.7-2 1.8z" fill="#ff7a2e"/><path d="M-.95-.6L.95-.6L1.35.4Q0 .9-1.35.4z" fill="#fff"/>',
  plato: '<ellipse rx="2" ry="1.5" fill="#ffd84d"/><ellipse rx=".8" ry=".55" fill="#132154"/>',
  pica: '<ellipse cy="3.3" rx="1.5" ry=".6" fill="#000" fill-opacity=".4"/><path d="M0 3.3V-4.2" stroke="#ff5d7a" stroke-width="1.1" stroke-linecap="round"/><path d="M0 .8V-1.4" stroke="#fff" stroke-width="1.1"/>',
  aro: '<circle r="2.9" fill="none" stroke="#ff8ad8" stroke-width=".9"/>',
  valla: '<path d="M-4.2 1.8V-1.5H4.2V1.8" fill="none" stroke="#ffd84d" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>',
  escalera: '<path d="M-2.2-9V9M2.2-9V9M-2.2-7.2H2.2M-2.2-3.6H2.2M-2.2 0H2.2M-2.2 3.6H2.2M-2.2 7.2H2.2" fill="none" stroke="#ffd84d" stroke-width=".7" stroke-linecap="round"/>',
  muneco: '<path d="M-2.3 3.8V.4a2.3 2.3 0 0 1 4.6 0V3.8z" fill="#ff7a4d" stroke="#0a0b0e" stroke-width=".3"/><circle cy="-3.2" r="1.5" fill="#ff7a4d" stroke="#0a0b0e" stroke-width=".3"/>',
  mini: '<path d="M-4.5 0V-3H4.5V0" fill="#fff" fill-opacity=".15"/><path d="M-4.5.8V-3H4.5V.8" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/>',
  porteria: '<path d="M-8 0V-4.5H8V0" fill="#fff" fill-opacity=".15"/><path d="M-8 1V-4.5H8V1" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>',
};
/** Icono suelto de una pieza, para las bandejas. */
export const iconoPieza = t => `<svg viewBox="${t === 'escalera' ? '-10 -10 20 20' : t === 'porteria' ? '-9.5 -7.5 19 12' : '-6 -6 12 12'}" aria-hidden="true">${DIBUJO[t]}</svg>`;
export const iconoTrazo = t => `<svg viewBox="0 0 40 16" aria-hidden="true">${trazoSvg({ t, p: t === 'conduccion' ? [[3, 8], [37, 8]] : [[3, 12], [20, 5], [37, 8]] }, { grosor: 1.6 })}</svg>`;

/** Trazo con su punta. La conducción va ondulada, el pase discontinuo y el tiro doble. */
function trazoSvg({ id, t, p }, { grosor = 1, elegido = false } = {}) {
  const color = TRAZOS[t][1], m = muestrear(p), total = recorrido(m).total;
  const fin = m.at(-1), antes = [...m].reverse().find(q => dist(q, fin) > 2.4) ?? m[0];
  const ang = Math.atan2(fin[1] - antes[1], fin[0] - antes[0]), punta = 2.6 * grosor;
  const en = (d, a) => [fin[0] + Math.cos(ang + a) * d, fin[1] + Math.sin(ang + a) * d];
  let cuerpo = m.filter((q, i) => i === 0 || dist(q, fin) > punta * .8);
  if (cuerpo.length < 2) cuerpo = [m[0], en(punta * .8, Math.PI)];
  if (t === 'conduccion' && total > 8) {
    let l = 0;
    const finos = muestrear(cuerpo, .5);
    cuerpo = finos.map((q, i) => {
      const a = finos[i - 1] ?? q, b = finos[i + 1] ?? q, d = dist(a, b) || 1;
      if (i) l += dist(finos[i - 1], q);
      const onda = Math.sin(l * 1.05) * 1.2 * grosor * Math.min(1, l / 3, Math.max(0, total - punta - l) / 3);
      return [q[0] - (b[1] - a[1]) / d * onda, q[1] + (b[0] - a[0]) / d * onda];
    });
  }
  const d = `M${cuerpo.map(q => `${n1(q[0])} ${n1(q[1])}`).join('L')}`;
  const linea = (w, c, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n1(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const vertices = [en(0, 0), en(punta, Math.PI - .5), en(punta, Math.PI + .5)];
  return `<g ${id ? `data-t="${esc(id)}"` : ''}>${elegido ? linea(4.5, '#8fb4ff', 'stroke-opacity=".35"') : ''}${t === 'tiro' ? linea(1.7 * grosor, color) + linea(.55 * grosor, '#0f1a47')
    : linea(.8 * grosor, color, t === 'pase' ? `stroke-dasharray="${n1(2.2 * grosor)} ${n1(1.8 * grosor)}"` : '')}<path d="M${vertices.map(q => `${n1(q[0])} ${n1(q[1])}`).join('L')}z" fill="${color}"/></g>`;
}

const LETRA = 'font-family="Google Sans, system-ui, sans-serif" text-anchor="middle"';
function fichaSvg(p, quien, r) {
  const [, fondo, tinta] = EQUIPOS[p.e] ?? EQUIPOS[0], real = p.j ? quien?.(p.j) : null;
  const dentro = String((real ? real.dorsal ?? real.iniciales : p.n) ?? ''), nombre = real?.nombre;
  const k = r / BASE, letra = n1((dentro.length > 2 ? 3.8 : 5.4) * k), rotulo = PIZARRA.nombre;
  return `<circle r="${r}" cy="${n1(.9 * k)}" fill="#000" fill-opacity=".35"/><circle r="${r}" fill="${fondo}" stroke="${real ? '#fff' : '#0a0b0e'}" stroke-width="${real ? n1(.9 * k) : .3}"${real ? '' : ' stroke-opacity=".5"'}/>`
    + `<text ${LETRA} y="${n1(letra * .36)}" font-size="${letra}" font-weight="700" fill="${tinta}">${esc(dentro)}</text>`
    + (nombre ? `<text ${LETRA} y="${n1(r + rotulo)}" font-size="${rotulo}" font-weight="600" fill="#fff" stroke="#0b1234" stroke-width=".9" paint-order="stroke">${esc(nombre.length > 11 ? `${nombre.slice(0, 10)}…` : nombre)}</text>` : '');
}
/** Radio que ocupa a la vista cada pieza. */
export const radioDe = (p, campo) => (p.t === 'j' ? radioFicha(campo) : p.t === 'txt' ? 5 : ({ porteria: 8, escalera: 8, mini: 5 }[p.t] ?? 3.4) * escalaDe(p.t, campo));
/** Radio con el que responde al dedo: nunca menos de PIZARRA.toque, por pequeña que se vea. */
export const radioToque = (p, campo) => Math.max(PIZARRA.toque, radioDe(p, campo) + 2.6);
/** Nombre de una pieza para lectores de pantalla y avisos. */
export const nombrePieza = (p, quien) => (p.t === 'j' ? quien?.(p.j)?.nombre ?? `Ficha ${p.n ?? ''} ${(EQUIPOS[p.e] ?? EQUIPOS[0])[0].toLowerCase()}`.replace(/\s+/g, ' ') : p.t === 'zona' ? 'Zona' : p.t === 'txt' ? `Texto: ${p.s}` : MATERIAL[p.t]);

function piezaSvg(p, [x, y], { campo, quien, elegida, editor }) {
  let d;
  if (p.t === 'j') d = fichaSvg(p, quien, radioFicha(campo));
  else if (p.t === 'zona') d = `<rect x="${n1(-p.w / 2)}" y="${n1(-p.h / 2)}" width="${p.w}" height="${p.h}" rx="1.5" fill="${COLOR_ZONA[p.c ?? 0]}" fill-opacity=".14" stroke="${COLOR_ZONA[p.c ?? 0]}" stroke-width=".6" stroke-dasharray="2.2 1.5"/>`;
  else if (p.t === 'txt') d = `<text ${LETRA} y="1.5" font-size="4.6" font-weight="600" fill="#fff" stroke="#0b1234" stroke-width="1" paint-order="stroke">${esc(p.s)}</text>`;
  else d = `<g transform="rotate(${p.a ?? 0}) scale(${n1(escalaDe(p.t, campo))})">${DIBUJO[p.t] ?? ''}</g>`;
  const marca = !elegida ? '' : p.t === 'zona' ? `<rect x="${n1(-p.w / 2 - 1)}" y="${n1(-p.h / 2 - 1)}" width="${p.w + 2}" height="${p.h + 2}" rx="2" fill="none" stroke="#fff" stroke-width=".7"/><circle cx="${n1(p.w / 2)}" cy="${n1(p.h / 2)}" r="2.6" fill="#fff" stroke="#3d6bff" stroke-width="1"/>`
    : `<circle r="${n1(radioDe(p, campo) + 1.6)}" fill="#8fb4ff" fill-opacity=".2" stroke="#8fb4ff" stroke-width=".8"/>`;
  return `<g data-p="${esc(p.id)}" transform="translate(${n1(x)} ${n1(y)})"${editor ? ` tabindex="-1" aria-label="${esc(nombrePieza(p, quien))}"` : ''}><g class="pz">${marca}${d}</g></g>`;
}

const CAPA = p => (p.t === 'zona' ? 0 : p.t === 'balon' ? 3 : p.t === 'j' ? 2 : 1);
export const dibujarPiezas = (tab, fase, op = {}) => [...tab.piezas].sort((a, b) => CAPA(a) - CAPA(b))
  .map(p => piezaSvg(p, tab.fases[fase].pos[p.id], { ...op, campo: tab.campo, elegida: op.elegida === p.id })).join('');
export const dibujarTrazos = (tab, fase, op = {}) => tab.fases[fase].trazos.map(t => trazoSvg(t, { elegido: op.elegida === t.id })).join('');
/** Rastro de dónde estaba cada pieza en la fase anterior: ayuda a ver qué se ha movido. */
export function dibujarRastro(tab, fase) {
  if (!fase) return '';
  const antes = tab.fases[fase - 1].pos, ahora = tab.fases[fase].pos;
  return tab.piezas.filter(p => p.t !== 'zona' && p.t !== 'txt' && dist(antes[p.id], ahora[p.id]) > 2).map(p => {
    const [a, b] = [antes[p.id], ahora[p.id]], r = n1(p.t === 'j' ? radioFicha(tab.campo) : 2 * escalaDe(p.t, tab.campo));
    return `<circle cx="${n1(a[0])}" cy="${n1(a[1])}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".5" stroke-dasharray="1.2 1.2"/><path d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}" stroke="#fff" stroke-opacity=".16" stroke-width=".6"/>`;
  }).join('');
}

export const cajaVista = tab => `-5 -5 110 ${altoDe(tab) + 10}`;
/** SVG completo de una fase. Opciones: quien(id), elegida, editor, rastro, clase. */
export function dibujar(tab, fase = 0, op = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="tablero ${op.clase ?? ''}" viewBox="${cajaVista(tab)}" ${op.editor ? 'role="application" aria-label="Pizarra"' : 'aria-hidden="true"'}>`
    + `<g>${cesped(tab.campo, altoDe(tab))}</g><g data-capa="rastro">${op.rastro ? dibujarRastro(tab, fase) : ''}</g>`
    + `<g data-capa="trazos">${dibujarTrazos(tab, fase, op)}</g><g data-capa="piezas">${dibujarPiezas(tab, fase, op)}</g><g data-capa="guias"></g></svg>`;
}

// ---- Fases ------------------------------------------------------------------------
/** Dónde acaba cada pieza si se siguen las flechas de una fase. */
export function avanzar(tab, fase) {
  const { pos, trazos } = tab.fases[fase], fin = copia(pos), usadas = new Set();
  const cerca = (t, p, r) => tab.piezas.filter(x => x.t === t && !usadas.has(x.id) && dist(pos[x.id], p) < r)
    .sort((a, b) => dist(pos[a.id], p) - dist(pos[b.id], p))[0];
  const mover = (pieza, a) => { if (pieza) { fin[pieza.id] = a.map(redondo); usadas.add(pieza.id); } };
  const lista = [...trazos].sort((a, b) => (a.t === 'conduccion' ? -1 : 0) - (b.t === 'conduccion' ? -1 : 0)); // el balón conducido no se pasa
  for (const { t, p } of lista) {
    const a = p[0], b = p.at(-1);
    if (t === 'pase' || t === 'tiro') mover(cerca('balon', a, 11), b);
    else {
      if (t === 'conduccion') {
        const antes = p.at(-2), d = dist(antes, b) || 1; // el balón, por delante
        mover(cerca('balon', a, 11), [b[0] + (b[0] - antes[0]) / d * 4, b[1] + (b[1] - antes[1]) / d * 4]);
      }
      mover(cerca('j', a, 7), b);
    }
  }
  return fin;
}
/** true si hay algo que animar: varias fases o flechas que muevan piezas. */
export const seMueve = tab => {
  if (tab.fases.length > 1) return true;
  const fin = avanzar(tab, 0);
  return tab.piezas.some(p => dist(tab.fases[0].pos[p.id], fin[p.id]) > 1);
};

/** Camino de una pieza entre dos fases: la curva de su flecha si la tiene; si no, recto. */
function camino(fase, desde, hasta) {
  const t = fase.trazos.find(({ p }) => dist(p[0], desde) < 11 && dist(p.at(-1), hasta) < 7);
  if (!t) return u => [desde[0] + (hasta[0] - desde[0]) * u, desde[1] + (hasta[1] - desde[1]) * u];
  const { en } = recorrido(muestrear(t.p)), a = t.p[0], b = t.p.at(-1);
  return u => { const q = en(u); return [0, 1].map(e => q[e] + (desde[e] - a[e]) * (1 - u) + (hasta[e] - b[e]) * u); };
}
const suave = u => (u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2);

/**
 * Anima un SVG de `dibujar`. La última fase con flechas también se recorre, aunque no
 * haya una fase siguiente dibujada. Devuelve { parar }.
 */
export function reproducir(svg, tab, { desde = 0, bucle = false, velocidad = 1, alPaso, alFin } = {}) {
  const fases = [...tab.fases], ultima = avanzar(tab, fases.length - 1);
  if (tab.piezas.some(p => dist(ultima[p.id], fases.at(-1).pos[p.id]) > 1)) fases.push({ pos: ultima, trazos: [] });
  const nodos = new Map([...svg.querySelectorAll('[data-p]')].map(g => [g.dataset.p, g]));
  const trazos = svg.querySelector('[data-capa="trazos"]');
  svg.querySelector('[data-capa="rastro"]').innerHTML = '';
  let marco, vivo = true, k = Math.min(desde, Math.max(0, fases.length - 2)), inicio, caminos = [], dura = 0;
  const poner = (id, [x, y]) => nodos.get(id)?.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`);
  function empezar(ahora) {
    inicio = ahora;
    alPaso?.(Math.min(k, tab.fases.length - 1));
    trazos.innerHTML = fases[k].trazos.map(t => trazoSvg(t)).join('');
    trazos.setAttribute('opacity', 1);
    let lejos = 0;
    caminos = tab.piezas.map(p => {
      const a = fases[k].pos[p.id], b = fases[k + 1]?.pos[p.id] ?? a;
      lejos = Math.max(lejos, dist(a, b));
      poner(p.id, a);
      return dist(a, b) > .3 ? [p.id, camino(fases[k], a, b)] : null;
    }).filter(Boolean);
    dura = Math.min(2300, Math.max(800, lejos * 34)) / velocidad;
  }
  function paso(ahora) {
    if (!vivo || !svg.isConnected) return;
    if (inicio === undefined) empezar(ahora);
    const pausa = 380 / velocidad, u = (ahora - inicio - pausa) / dura;
    if (u > 0 && fases[k + 1]) {
      const s = suave(Math.min(1, u));
      caminos.forEach(([id, f]) => poner(id, f(s)));
      trazos.setAttribute('opacity', n1(Math.max(0, 1 - Math.max(0, u - .55) * 2.4)));
    }
    if (u >= 1 && k < fases.length - 2) { k++; empezar(ahora); }
    else if (u >= 1 && ahora - inicio - pausa - dura > 900) { // al final se queda un momento quieto
      if (!bucle) { vivo = false; alFin?.(); return; }
      k = 0;
      empezar(ahora);
    }
    marco = requestAnimationFrame(paso);
  }
  marco = requestAnimationFrame(paso);
  return { parar() { vivo = false; cancelAnimationFrame(marco); } };
}

// ---- Imagen -------------------------------------------------------------------------
/** Dibuja una fase en un lienzo de `ancho` píxeles. */
export async function aLienzo(tab, fase, op, ancho = 1080) {
  const alto = Math.round(ancho * (altoDe(tab) + 10) / 110);
  const texto = dibujar(tab, fase, op).replace('<svg ', `<svg width="${ancho}" height="${alto}" `);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(texto)}`;
  await img.decode();
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  lienzo.getContext('2d').drawImage(img, 0, 0, ancho, alto);
  return lienzo;
}
