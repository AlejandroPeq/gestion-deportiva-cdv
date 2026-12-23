// Piezas de las pantallas para ordenador y tablet: cabecera, cifras, tabla que se ordena y lista con detalle.
// Clases con prefijo m-, en css/mesa.css.
import { html, icono, avatar, alias } from '../ui.js';

/** Título con su cuenta y, en la misma línea, las herramientas de la pantalla (buscar, filtrar...). */
export const cabeza = ({ titulo, n, que, pie, medio = '', lado = '' }) => html`<header class="m-cabeza">
  <div class="m-titulo"><h1>${titulo}${n != null && html`<span class="m-n">${n}<span class="oculto"> ${que}</span></span>`}</h1>${pie && html`<p>${pie}</p>`}</div>${medio}${lado && html`<div class="m-lado">${lado}</div>`}</header>`;

/** Fila de cifras: [{ t, v, d, ruta, tono, barra }]. `d`: el detalle en pequeño. `barra`: parte hecha, de 0 a 1. */
export const cifras = lista => { const hay = lista.filter(Boolean); return html`<ul class="m-cifras" style="--n:${hay.length}">${hay.map(c => {
  const dentro = html`<small>${c.t}</small><strong class="${c.tono}">${c.v}</strong>${c.barra != null && html`<span class="m-barra"><i style="width:${Math.round(c.barra * 100)}%"></i></span>`}<span>${c.d}</span>`;
  return html`<li>${c.ruta ? html`<a href="#/${c.ruta}">${dentro}</a>` : html`<div>${dentro}</div>`}</li>`;
})}</ul>`; };

/** Un panel con su título y, si lo tiene, un enlace para ver el resto. */
export const panel = ({ titulo, n, ruta, enlace = 'Ver todo', lado, clase = '' }, dentro) => html`<section class="m-panel ${clase}">
  ${titulo && html`<header><h2>${titulo}${n != null && html`<span class="m-n">${n}</span>`}</h2>${lado}${ruta && html`<a class="m-mas" href="#/${ruta}">${enlace}${icono('siguiente')}</a>`}</header>`}${dentro}</section>`;

export const chip = (texto, tono = '') => html`<span class="m-chip ${tono}">${texto}</span>`;
/** Foto y nombre, con una segunda línea si hace falta. */
export const persona = (j, detalle) => html`<span class="m-persona">${avatar(j, 'mini')}<span><strong>${alias(j)}</strong>${detalle && html`<small>${detalle}</small>`}</span></span>`;

// ---- Tabla ---------------------------------------------------------------------------------
const orden = new Map(); // clave de la tabla -> { c, baja }; se recuerda mientras la app está abierta
const comparar = (a, b) => (typeof a === 'string' || typeof b === 'string' ? String(a ?? '').localeCompare(String(b ?? ''), 'es', { numeric: true }) : (a ?? -Infinity) - (b ?? -Infinity));

/**
 * Tabla que se ordena tocando el título de cada columna.
 * columnas: [{ c, t, largo, v, h, num, sube, clase, lado }]. `v`: el valor por el que se ordena (sin él, no se ordena);
 *   `h`: lo que se pinta (sin él, el valor); `num`: va a la derecha y empieza de más a menos; `clase`: "ancha" (solo
 *   con mucho sitio) o "media" (se esconde en la tablet de pie); `lado`: botones junto al título.
 * abrir: fila -> { ruta } o { accion, id }: lo que pasa al tocar la fila. elegida: fila -> true si está abierta al lado.
 */
export function tabla({ clave, etiqueta, columnas, filas, abrir, elegida, apagada, pie, clase = '' }) {
  const cs = columnas.filter(Boolean), o = orden.get(clave), por = o && cs.find(c => c.c === o.c && c.v);
  const lista = por ? [...filas].sort((a, b) => comparar(por.v(a), por.v(b)) * (o.baja ? -1 : 1)) : filas;
  const titulo = c => html`<th scope="col" class="${c.num && 'num'} ${c.clase}" ${por === c && html`aria-sort="${o.baja ? 'descending' : 'ascending'}"`}>${c.v
    ? html`<button type="button" data-accion="m-ordenar" data-tabla="${clave}" data-valor="${c.c}" data-baja="${String(!!c.num && !c.sube)}" title="Ordenar por ${(c.largo ?? c.t).toLowerCase()}">${c.t}${icono('abajo')}</button>` : c.t || html`<span class="oculto">${c.largo}</span>`}${c.lado}</th>`;
  const celda = (c, f, i) => {
    const dentro = c.h ? c.h(f) : c.v(f), a = i === 0 && abrir?.(f);
    const abre = a && (a.ruta ? html`<a class="m-abre" href="#/${a.ruta}">${dentro}</a>` : html`<button type="button" class="m-abre" data-accion="${a.accion}" data-id="${a.id}">${dentro}</button>`);
    return i === 0 ? html`<th scope="row" class="${c.clase}">${abre || dentro}</th>` : html`<td class="${c.num && 'num'} ${c.clase} ${c.num && !c.v?.(f) && 'cero'}">${dentro}</td>`;
  };
  return html`<div class="m-tabla ${clase}"><table aria-label="${etiqueta}"><thead><tr>${cs.map(titulo)}</tr></thead>
    <tbody>${lista.map(f => html`<tr class="${abrir && 'abre'} ${apagada?.(f) && 'apagada'}" ${elegida?.(f) && html`aria-current="true"`}>${cs.map((c, i) => celda(c, f, i))}</tr>`)}</tbody>${pie}</table></div>`;
}
export const accionesTabla = {
  'm-ordenar'(b) {
    const { tabla: t, valor: c } = b.dataset, antes = orden.get(t), primero = b.dataset.baja === 'true';
    // Un toque ordena, otro le da la vuelta y el tercero deja el orden de siempre.
    if (antes?.c !== c) orden.set(t, { c, baja: primero });
    else if (antes.baja === primero) orden.set(t, { c, baja: !primero });
    else orden.delete(t);
    return 'repintar';
  },
};

// ---- Lista con su detalle al lado -------------------------------------------------------------
const alturas = new Map(); // por dónde iba cada lista
export const maestro = (clave, lista, detalle) => html`<div class="m-dos solo-lista"><nav class="m-lista" data-lista="${clave}" aria-label="Lista">${lista}</nav><div class="m-detalle">${detalle}</div></div>`;
/** Tras pintar: la lista sigue por donde iba y lo elegido queda a la vista. */
export function montarMaestro(el) {
  const caja = el.querySelector('.m-lista');
  if (!caja) return;
  const k = caja.dataset.lista;
  caja.scrollTop = alturas.get(k) ?? 0;
  const e = caja.querySelector('[aria-current]');
  if (e) {
    const c = caja.getBoundingClientRect(), r = e.getBoundingClientRect();
    if (r.top < c.top + 40 || r.bottom > c.bottom) caja.scrollTop += r.top - c.top - (alturas.has(k) ? 60 : c.height * .4);
  }
  alturas.set(k, caja.scrollTop);
  caja.addEventListener('scroll', () => alturas.set(k, caja.scrollTop), { passive: true });
}
