// Gráficos de la ficha del jugador, en HTML y SVG (sin librerías).
import { html } from './ui.js';

/**
 * Anillo. `partes`: [{ valor, color, texto }]. El resto hasta `total` queda en gris.
 * `centro` y `pie`: lo que se lee en medio.
 */
export function anillo(partes, total, centro, pie) {
  let desde = 0;
  const vivas = partes.filter(p => p.valor > 0);
  const hueco = vivas.length > 1 ? 2.5 : 0; // separación entre tramos
  return html`<span class="anillo"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" pathLength="100"/>
    ${vivas.map(p => {
      const largo = p.valor / total * 100, giro = desde;
      desde += largo;
      return html`<circle cx="50" cy="50" r="42" pathLength="100" style="--c:${p.color};stroke-dasharray:${Math.max(largo - hueco, .5)} 100;stroke-dashoffset:${-giro - hueco / 2}"/>`;
    })}</svg><span><b>${centro}</b><small>${pie}</small></span></span>`;
}

export const leyenda = partes => html`<ul class="leyenda">${partes.map(p => html`<li><i style="--c:${p.color}"></i>${p.texto}${p.valor != null && html`<b>${p.valor}</b>`}</li>`)}</ul>`;

/** Barra horizontal del jugador con una marca en la media del equipo. */
export const comparativa = filas => html`<ul class="comparativa">${filas.map(f => html`<li>
  <span class="comparativa-arriba"><span>${f.texto}</span><b>${f.valor}${f.unidad}</b></span>
  <span class="comparativa-barra"><i style="width:${f.valor / f.max * 100}%"></i><s style="left:${f.media / f.max * 100}%"></s></span>
  <small>Media ${f.mediaTexto}${f.unidad}${f.puesto && html` · <span>${f.puesto}º de ${f.de}</span>`}</small></li>`)}</ul>`;

/**
 * Minutos de cada partido del equipo. `puntos`: [{ etiqueta, texto, x }], con `x`
 * la participación del jugador o null si no fue convocado.
 */
export const barrasMinutos = (puntos, elegido) => html`<div class="minutero" tabindex="-1"><ol>${puntos.map(({ etiqueta, texto, x }, i) => html`<li>
  <button type="button" data-accion="ver-minutos" data-valor="${i}" aria-pressed="${String(i === elegido)}" aria-label="${texto}">
    <span class="minutero-col">${x?.goles > 0 && html`<b class="minutero-gol">${x.goles}</b>`}
      <i class="${!x ? 'fuera' : x.titular ? 'titular' : 'suplente'}" style="height:${x ? Math.max(Math.min(x.minutos, 90) / 90 * 100, 4) : 4}%"></i></span>
    <span class="minutero-tarjetas">${x?.amarillas > 0 && html`<i class="tarjeta amarilla"></i>`}${x?.roja && html`<i class="tarjeta roja"></i>`}</span>
    <small>${etiqueta}</small></button></li>`)}</ol></div>`;
