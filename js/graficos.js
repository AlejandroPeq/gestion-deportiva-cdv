// Gráficos de la ficha del jugador, en HTML y SVG (sin librerías).
import { html } from './ui.js';
import { tono } from './marca.js';
import { expulsado } from './calculos.js';

/**
 * Anillo. `partes`: [{ valor, color, texto }]. El resto hasta `total` queda en gris.
 * `centro` y `pie`: lo que se lee en medio.
 */
export function anillo(partes, total, centro, pie) {
  let desde = 0;
  // Lo que falta hasta el total es un tramo más, gris. Así los huecos entre tramos dejan ver
  // el fondo y no el gris, que parecería un tramo «sin convocar» o «perdidos» que no existe.
  const suma = partes.reduce((t, p) => t + Math.max(p.valor, 0), 0);
  const vivas = [...partes, { valor: total - suma, color: 'var(--sup-3)' }].filter(p => p.valor > 0);
  const hueco = vivas.length > 1 ? 2.5 : 0; // separación entre tramos
  return html`<span class="anillo"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" pathLength="100" ${vivas.length > 0 && html`style="stroke:none"`}/>
    ${vivas.map(p => {
      const largo = p.valor / total * 100, giro = desde;
      desde += largo;
      return html`<circle cx="50" cy="50" r="42" pathLength="100" style="--c:${p.color};stroke-dasharray:${Math.max(largo - hueco, .5)} 100;stroke-dashoffset:${-giro - hueco / 2}"/>`;
    })}</svg><span><b>${centro}</b><small>${pie}</small></span></span>`;
}

export const leyenda = partes => html`<ul class="leyenda">${partes.map(p => html`<li><i style="--c:${p.color}"></i>${p.texto}${p.valor != null && html`<b>${p.valor}</b>`}</li>`)}</ul>`;

// Geometría común de las arañas: seis ejes, el primero arriba a la izquierda.
const AN = 340, AL = 226, R = 84, CX = 170, CY = 113;
const punto = (grados, r) => { const a = grados * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)].map(n => Math.round(n * 10) / 10); };
const eje = (i, r) => punto(i * 60 - 120, r);
const hexagono = radios => radios.map((r, i) => eje(i, r).join()).join(' ');
const sitio = i => { const [x, y] = eje(i, R + 9); return `left:${x / AN * 100}%;top:${y / AL * 100}%`; };

/**
 * Araña que compara dos perfiles. `ejes`: seis { texto, valor, a, b }, con `a` y `b` de 0 a 1
 * (1 = borde). `valor` es lo que se lee en el vértice.
 */
export function aranaDoble(ejes, titulo) {
  const radio = v => R * (.08 + .92 * Math.max(0, Math.min(1, v)));
  return html`<div class="arana doble" role="img" aria-label="${titulo}"><svg viewBox="0 0 ${AN} ${AL}" aria-hidden="true">
    <defs><linearGradient id="arana-luz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tono('#7fa6ff')}"/><stop offset="1" stop-color="${tono('#3d6bff')}"/></linearGradient></defs>
    ${[1, .75, .5, .25].map(k => html`<polygon class="arana-red" points="${hexagono(ejes.map(() => R * k))}"/>`)}
    ${ejes.map((_, i) => html`<path class="arana-red" d="M${CX} ${CY}L${eje(i, R).join(' ')}"/>`)}
    <g class="arana-datos"><polygon points="${hexagono(ejes.map(e => radio(e.a)))}"/></g>
    <polygon class="arana-otro" points="${hexagono(ejes.map(e => radio(e.b)))}"/>
    ${ejes.map((e, i) => { const [x, y] = eje(i, radio(e.a)); return html`<circle class="arana-punto" cx="${x}" cy="${y}" r="3.5"/>`; })}</svg>
    ${ejes.map((e, i) => html`<span class="rotulo v-${i}" style="${sitio(i)}"><span>${e.texto} <b>${e.valor}</b></span></span>`)}</div>`;
}

/**
 * Araña hexagonal que hace de menú. `ejes`: seis { id, texto, valor }, desde arriba a la
 * izquierda en el sentido del reloj; al tocar un vértice o su sector se lanza `accion`.
 * La distancia al centro va con la raíz del valor: así un eje muy alto no aplasta a los
 * demás. La cifra exacta se lee en cada vértice.
 */
export function arana(ejes, elegido, accion, titulo) {
  const max = Math.max(...ejes.map(e => e.valor), 1);
  const forma = r => ejes.map((e, i) => eje(i, r(e)).join()).join(' ');
  const radio = e => R * Math.sqrt(e.valor / max);
  const sector = i => [[CX, CY], punto(i * 60 - 150, R * Math.cos(Math.PI / 6)), eje(i, R), punto(i * 60 - 90, R * Math.cos(Math.PI / 6))].map(p => p.join()).join(' ');
  return html`<div class="arana" role="group" aria-label="${titulo}"><svg viewBox="0 0 ${AN} ${AL}" aria-hidden="true">
    <defs><linearGradient id="arana-luz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tono('#7fa6ff')}"/><stop offset="1" stop-color="${tono('#3d6bff')}"/></linearGradient></defs>
    ${[1, .75, .5, .25].map(k => html`<polygon class="arana-red" points="${forma(() => R * k)}"/>`)}
    ${ejes.map((_, i) => html`<path class="arana-red" d="M${CX} ${CY}L${eje(i, R).join(' ')}"/>`)}
    <g class="arana-datos"><polygon points="${forma(radio)}"/></g>
    ${ejes.map((e, i) => { const [x, y] = eje(i, radio(e)); return html`<g class="arana-eje" data-accion="${accion}" data-valor="${e.id}" aria-pressed="${String(e.id === elegido)}"><polygon points="${sector(i)}"/><circle cx="${x}" cy="${y}" r="3.5"/></g>`; })}</svg>
    ${ejes.map((e, i) => { return html`<button type="button" class="v-${i}" style="${sitio(i)}" data-accion="${accion}" data-valor="${e.id}" aria-pressed="${String(e.id === elegido)}"><span>${e.texto} <b>${e.valor}</b></span></button>`; })}</div>`;
}

/** Barra horizontal del jugador con una marca en la media del equipo. */
export const comparativa = filas => html`<ul class="comparativa">${filas.map(f => html`<li>
  <span class="comparativa-arriba"><span>${f.texto}</span><b>${f.valor}${f.unidad}</b></span>
  <span class="comparativa-barra"><i style="width:${f.valor / f.max * 100}%"></i><s style="left:${f.media / f.max * 100}%"></s></span>
  <small>Media ${f.mediaTexto}${f.unidad}${f.puesto && html` · <span>${f.puesto}º de ${f.de}</span>`}</small></li>`)}</ul>`;

/** Ciclo de amarillas: las que lleva y los huecos hasta la sanción. `ciclo`: { van, tope }. */
export const huecosAmarillas = ({ van, tope }) => html`${Array.from({ length: tope }, (_, i) => html`<i class="tarjeta ${i < van ? 'amarilla' : 'hueco'}"></i>`)}`;

/**
 * Minutos de cada partido del equipo. `puntos`: [{ etiqueta, texto, x }], con `x`
 * la participación del jugador o null si no fue convocado, y `bola` los goles que van sobre la barra.
 */
export const barrasMinutos = (puntos, elegido) => html`<div class="minutero" tabindex="-1"><ol>${puntos.map(({ etiqueta, texto, x, bola }, i) => html`<li>
  <button type="button" data-accion="ver-minutos" data-valor="${i}" aria-pressed="${String(i === elegido)}" aria-label="${texto}">
    <span class="minutero-col">${bola > 0 && html`<b class="minutero-gol">${bola}</b>`}
      <i class="${!x ? 'fuera' : x.titular ? 'titular' : 'suplente'}" style="height:${x ? Math.max(Math.min(x.minutos, 90) / 90 * 100, 4) : 4}%"></i></span>
    <span class="minutero-tarjetas">${x?.amarillas > 0 && html`<i class="tarjeta amarilla"></i>`}${expulsado(x) && html`<i class="tarjeta roja"></i>`}</span>
    <small>${etiqueta}</small></button></li>`)}</ol></div>`;
