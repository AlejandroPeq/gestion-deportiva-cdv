// La indumentaria de una convocatoria: qué se pone el equipo para jugar (camiseta, pantalón y medias) y qué
// más hay que llevar. Lo de jugar lo lleva puesto un maniquí; lo demás va debajo. Las opciones están en INDUMENTARIA
// (js/config.js) y las prendas son las de la ropa del club (ROPA). Se guarda en partidos.indumentaria:
//   { camiseta: 'PARTIDO', pantalon: 'PANTALON_AZUL', medias: 'MEDIAS_AZUL', ademas: ['ABRIGO'] }
// Los gestores la eligen al preparar la convocatoria (vistas/convocatoria.js) y el equipo la ve en ella y
// en el partido (vistas/lecturas.js). Clases con prefijo ind-, en css/app.css.
import { estado } from './datos.js';
import { INDUMENTARIA, ROPA } from './config.js';
import { html, icono } from './ui.js';

const { zonas, ademas } = INDUMENTARIA;
const CLAVES = ['camiseta', 'pantalon', 'medias'];
const existe = c => !!ROPA.prendas[c];
const opciones = z => zonas[z].filter(existe);
const nombre = c => INDUMENTARIA.nombres[c] ?? ROPA.prendas[c].texto;

/** false si a la base de datos le falta la columna: hay que ejecutar supabase/1_base_de_datos.sql. */
export const seGuarda = p => 'indumentaria' in p;

/** Completa y solo con lo que se ofrece en config.js. */
function limpiar(x) {
  const extra = Array.isArray(x?.ademas) ? x.ademas : [];
  return { ...Object.fromEntries(CLAVES.map(z => [z, opciones(z).includes(x?.[z]) ? x[z] : opciones(z)[0]])),
    ademas: ademas.filter(c => existe(c) && extra.includes(c)) };
}
/** La de este partido, o null si aún no se ha elegido. */
export const indumentariaDe = p => (p.indumentaria ? limpiar(p.indumentaria) : null);
/** Con la que se empieza: la de este partido; si no, la del último que la tenga; si no, la primera opción de cada una. */
export function proponer(p) {
  const ultimo = estado.partidos.filter(x => x.indumentaria && x.id !== p.id && x.fecha <= p.fecha)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return limpiar(p.indumentaria ?? ultimo?.indumentaria);
}
export const misma = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Para compartirla: una o dos líneas de texto, o ninguna. */
export function textoIndumentaria(p) {
  const x = indumentariaDe(p);
  if (!x) return [];
  return [`${INDUMENTARIA.titulo}: ${CLAVES.map(z => nombre(x[z])).join(', ')}`,
    ...(x.ademas.length ? [`${INDUMENTARIA.tituloAdemas}: ${x.ademas.map(nombre).join(', ')}`] : [])];
}

// ---- El maniquí ---------------------------------------------------------------------------
let nueva = null; // la zona que acaba de cambiar: la prenda entra con un gesto

const imagen = c => html`<img src="${ROPA.prendas[c].imagen}" alt="" width="200" height="200" draggable="false">`;
/** Una capa del maniquí: todas miden lo mismo y van una encima de otra (herramientas/vestir-maniqui.mjs). */
const capa = (src, clase = '') => html`<img class="ind-capa ${clase}" src="${src}" alt="" width="560" height="1428" decoding="sync" draggable="false">`;
/** Las demás opciones se cargan antes de elegirlas, para que el cambio sea inmediato. */
const preparadas = new Set();
const preparar = () => CLAVES.flatMap(opciones).forEach(c => {
  const src = ROPA.prendas[c].puesta;
  if (src && !preparadas.has(src)) { preparadas.add(src); new Image().src = src; }
});
/** Lleva solo la ropa de jugar. Con `editar`, tocar una prenda pasa a la siguiente opción. */
function maniqui(x, editar) {
  if (editar) preparar();
  const dibujo = html`<div class="ind-figura" ${!editar && html`role="img" aria-label="${CLAVES.map(z => nombre(x[z])).join(', ')}"`}>
    ${capa(INDUMENTARIA.maniqui)}${['medias', 'pantalon', 'camiseta'].map(z => ROPA.prendas[x[z]].puesta && capa(ROPA.prendas[x[z]].puesta, nueva === z ? 'nueva' : ''))}
    ${editar && CLAVES.map(z => opciones(z).length > 1 && html`<button type="button" class="ind-tocar ${z}" data-accion="ropa-siguiente" data-zona="${z}" aria-label="Cambiar: ${nombre(x[z])}"></button>`)}</div>`;
  nueva = null; // el gesto, una sola vez: la vista se repinta también cuando llegan datos
  return dibujo;
}

const foto = (c, marcada) => html`<span class="ind-foto">${imagen(c)}${marcada && html`<i class="ind-marca">${icono('hecho')}</i>`}</span><span>${nombre(c)}</span>`;

/** La que ve el equipo. */
export function verIndumentaria(p) {
  const x = indumentariaDe(p);
  return x && html`<section class="ind ver">
    <h2 class="oculto">${INDUMENTARIA.titulo}</h2>
    <div class="ind-cuerpo">${maniqui(x, false)}
      <ul class="ind-zonas">${CLAVES.map(z => html`<li class="${z}"><strong>${nombre(x[z])}</strong></li>`)}</ul></div>
    ${x.ademas.length > 0 && html`<div class="ind-ademas"><h3>${INDUMENTARIA.tituloAdemas}</h3>
      <ul class="ind-fichas">${x.ademas.map(c => html`<li class="ind-ficha marcada">${foto(c, true)}</li>`)}</ul></div>`}
  </section>`;
}

/** La que prepara el gestor: las opciones de cada zona, a su altura del cuerpo, y debajo lo que se lleva además. */
export function editarIndumentaria(x) {
  return html`<section class="ind">
    <h2 class="oculto">${INDUMENTARIA.titulo}</h2>
    <div class="ind-cuerpo">${maniqui(x, true)}
      <ul class="ind-zonas">${CLAVES.map(z => html`<li class="${z}"><strong>${nombre(x[z])}</strong>
        ${opciones(z).length > 1 && html`<div class="ind-opciones" role="group" aria-label="${nombre(x[z])}">${opciones(z).map(c =>
          html`<button type="button" data-accion="ropa-elegir" data-zona="${z}" data-valor="${c}" aria-pressed="${String(x[z] === c)}" aria-label="${nombre(c)}">${imagen(c)}</button>`)}</div>`}</li>`)}</ul></div>
    <div class="ind-ademas"><h3>${INDUMENTARIA.tituloAdemas}</h3>
      <div class="ind-fichas">${ademas.filter(existe).map(c => { const va = x.ademas.includes(c);
        return html`<button type="button" class="ind-ficha ${va && 'marcada'}" data-accion="ropa-ademas" data-valor="${c}" aria-pressed="${String(va)}">${foto(c, va)}</button>`; })}</div></div>
  </section>`;
}

/** Acciones del editor. `leer` y `poner`: dónde guarda la vista lo que se va eligiendo. */
export function accionesEditor(leer, poner) {
  const elegir = (z, c) => {
    const x = leer();
    if (x[z] !== c) nueva = z;
    poner(limpiar({ ...x, [z]: c }));
    return 'repintar';
  };
  return {
    'ropa-elegir': b => elegir(b.dataset.zona, b.dataset.valor),
    'ropa-siguiente'(b) {
      const z = b.dataset.zona, lista = opciones(z);
      return elegir(z, lista[(lista.indexOf(leer()[z]) + 1) % lista.length]);
    },
    'ropa-ademas'(b) {
      const c = b.dataset.valor, x = leer();
      poner(limpiar({ ...x, ademas: x.ademas.includes(c) ? x.ademas.filter(o => o !== c) : [...x.ademas, c] }));
      return 'repintar';
    },
  };
}
