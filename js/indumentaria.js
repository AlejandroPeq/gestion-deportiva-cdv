// La indumentaria de una convocatoria: qué se pone el equipo para jugar (camiseta, pantalón y medias) y qué
// más hay que llevar. Lo de jugar lo lleva puesto un maniquí; lo demás va debajo. Las opciones están en INDUMENTARIA
// (js/config.js) y las prendas son las de la ropa del club (ROPA). Se guarda en partidos.indumentaria:
//   { camiseta: 'PARTIDO', pantalon: 'PANTALON_AZUL', medias: 'MEDIAS_AZUL', ademas: ['ABRIGO'],
//     portero: { camiseta: 'PORTERO_ROSA', pantalon: 'PANTALON_PORTERO_ROSA', medias: 'MEDIAS_PORTERO_ROSAS' } }
// Las que se guardaron sin `portero` siguen valiendo: enseñan solo la de los jugadores.
// Los gestores la eligen al preparar la convocatoria (vistas/convocatoria.js) y el equipo la ve en ella y
// en el partido (vistas/lecturas.js). Clases con prefijo ind-, en css/app.css.
import { estado, jugador } from './datos.js';
import { INDUMENTARIA, ROPA } from './config.js';
import { html, icono, segmentos } from './ui.js';
import { miJugador } from './identidad.js';

const { zonas, portero, ademas } = INDUMENTARIA;
const CLAVES = ['camiseta', 'pantalon', 'medias'];
const existe = c => !!ROPA.prendas[c];
/** Las prendas que se ofrecen en una zona. `quien`: 'jugador' o 'portero'. */
const opciones = (z, quien = 'jugador') => (quien === 'portero' ? portero.zonas : zonas)[z].filter(existe);
const nombre = c => INDUMENTARIA.nombres[c] ?? ROPA.prendas[c].texto;

/** false si a la base de datos le falta la columna: hay que ejecutar supabase/1_base_de_datos.sql. */
export const seGuarda = p => 'indumentaria' in p;

/** Completa y solo con lo que se ofrece en config.js. */
function limpiar(x) {
  const extra = Array.isArray(x?.ademas) ? x.ademas : [];
  const puesto = (y, quien) => Object.fromEntries(CLAVES.map(z => [z, opciones(z, quien).includes(y?.[z]) ? y[z] : opciones(z, quien)[0]]));
  return { ...puesto(x), ademas: ademas.filter(c => existe(c) && extra.includes(c)), portero: portero ? puesto(x?.portero, 'portero') : null };
}
/** La de este partido, o null si aún no se ha elegido. */
export const indumentariaDe = p => (p.indumentaria ? { ...limpiar(p.indumentaria), ...(!p.indumentaria.portero && { portero: null }) } : null);
/** Con la que se empieza: la de este partido; si no, la del último que la tenga; si no, la primera opción de cada una. */
export function proponer(p) {
  const antes = estado.partidos.filter(x => x.indumentaria && x.id !== p.id && x.fecha <= p.fecha)
    .sort((a, b) => b.fecha.localeCompare(a.fecha)).map(x => x.indumentaria);
  const suya = p.indumentaria ?? antes[0];
  return limpiar({ ...suya, portero: suya?.portero ?? antes.find(x => x.portero)?.portero });
}
export const misma = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Para compartirla: una línea por cada una, o ninguna. */
export function textoIndumentaria(p) {
  const x = indumentariaDe(p);
  if (!x) return [];
  const lista = y => CLAVES.map(z => nombre(y[z])).join(', ');
  return [`${INDUMENTARIA.titulo}: ${lista(x)}`, ...(x.portero ? [`Portero: ${lista(x.portero)}`] : []),
    ...(x.ademas.length ? [`${INDUMENTARIA.tituloAdemas}: ${x.ademas.map(nombre).join(', ')}`] : [])];
}

// ---- El maniquí ---------------------------------------------------------------------------
let nueva = null; // la zona que acaba de cambiar, o 'todas': la prenda entra con un gesto
let quien = null; // 'jugador' o 'portero', el que se ha tocado; null si aún no se ha tocado ninguno
/** Al entrar en una convocatoria se vuelve a empezar por el de cada uno. */
export const olvidarQuien = () => { quien = null; };
/** A quién se ve: el que se ha tocado y, si no, el portero abre por la suya. El gestor empieza por los jugadores. */
const aQuien = (x, editar) => (!x.portero ? 'jugador' : quien ?? (!editar && jugador(miJugador())?.posicion === 'POR' ? 'portero' : 'jugador'));
const selector = (x, cual) => x.portero && html`<div class="ind-quien">${segmentos('ropa-quien', [['jugador', 'Jugador'], ['portero', 'Portero']], cual, 'De quién es la indumentaria')}</div>`;
/** Cambia de uno a otro. La usan todas las vistas que la enseñan. */
export const accionQuien = { 'ropa-quien'(b) { if (b.getAttribute('aria-pressed') !== 'true') { quien = b.dataset.valor; nueva = 'todas'; } return 'repintar'; } };

const imagen = c => html`<img src="${ROPA.prendas[c].imagen}" alt="" width="200" height="200" draggable="false">`;
/** Una capa del maniquí: todas miden lo mismo y van una encima de otra (herramientas/vestir-maniqui.mjs). */
const capa = (src, clase = '') => html`<img class="ind-capa ${clase}" src="${src}" alt="" width="560" height="1428" decoding="sync" draggable="false">`;
/** Las demás opciones se cargan antes de elegirlas, para que el cambio sea inmediato. */
const preparadas = new Set();
const preparar = codigos => [...codigos.map(c => ROPA.prendas[c].puesta), portero?.guantes].forEach(src => {
  if (src && !preparadas.has(src)) { preparadas.add(src); new Image().src = src; }
});
/** Lleva solo la ropa de jugar; el portero, además, sus guantes. Con `editar`, tocar una prenda pasa a la siguiente opción. */
function maniqui(x, cual, editar) {
  const entra = z => (nueva === z || nueva === 'todas' ? 'nueva' : '');
  const dibujo = html`<div class="ind-figura" ${!editar && html`role="img" aria-label="${CLAVES.map(z => nombre(x[z])).join(', ')}"`}>
    ${capa(INDUMENTARIA.maniqui)}${['medias', 'pantalon', 'camiseta'].map(z => ROPA.prendas[x[z]].puesta && capa(ROPA.prendas[x[z]].puesta, entra(z)))}${cual === 'portero' && portero.guantes && capa(portero.guantes, entra('guantes'))}
    ${editar && CLAVES.map(z => opciones(z, cual).length > 1 && html`<button type="button" class="ind-tocar ${z}" data-accion="ropa-siguiente" data-zona="${z}" aria-label="Cambiar: ${nombre(x[z])}"></button>`)}</div>`;
  nueva = null; // el gesto, una sola vez: la vista se repinta también cuando llegan datos
  return dibujo;
}

const foto = (c, marcada) => html`<span class="ind-foto">${imagen(c)}${marcada && html`<i class="ind-marca">${icono('hecho')}</i>`}</span><span>${nombre(c)}</span>`;

/** La que ve el equipo. */
export function verIndumentaria(p) {
  const x = indumentariaDe(p);
  if (!x) return x;
  const cual = aQuien(x, false), lleva = cual === 'portero' ? x.portero : x;
  if (x.portero) preparar(CLAVES.flatMap(z => [x[z], x.portero[z]]));
  return html`<section class="ind ver">
    <h2 class="oculto">${INDUMENTARIA.titulo}</h2>${selector(x, cual)}
    <div class="ind-cuerpo">${maniqui(lleva, cual, false)}
      <ul class="ind-zonas">${CLAVES.map(z => html`<li class="${z}"><strong>${nombre(lleva[z])}</strong></li>`)}</ul></div>
    ${x.ademas.length > 0 && html`<div class="ind-ademas"><h3>${INDUMENTARIA.tituloAdemas}</h3>
      <ul class="ind-fichas">${x.ademas.map(c => html`<li class="ind-ficha marcada">${foto(c, true)}</li>`)}</ul></div>`}
  </section>`;
}

/** La que prepara el gestor: las opciones de cada zona, a su altura del cuerpo, y debajo lo que se lleva además. */
export function editarIndumentaria(x) {
  const cual = aQuien(x, true), lleva = cual === 'portero' ? x.portero : x;
  preparar(CLAVES.flatMap(z => [...opciones(z), ...(portero ? opciones(z, 'portero') : [])]));
  return html`<section class="ind">
    <h2 class="oculto">${INDUMENTARIA.titulo}</h2>${selector(x, cual)}
    <div class="ind-cuerpo">${maniqui(lleva, cual, true)}
      <ul class="ind-zonas">${CLAVES.map(z => html`<li class="${z}"><strong>${nombre(lleva[z])}</strong>
        ${opciones(z, cual).length > 1 && html`<div class="ind-opciones" role="group" aria-label="${nombre(lleva[z])}">${opciones(z, cual).map(c =>
          html`<button type="button" data-accion="ropa-elegir" data-zona="${z}" data-valor="${c}" aria-pressed="${String(lleva[z] === c)}" aria-label="${nombre(c)}">${imagen(c)}</button>`)}</div>`}</li>`)}</ul></div>
    <div class="ind-ademas"><h3>${INDUMENTARIA.tituloAdemas}</h3>
      <div class="ind-fichas">${ademas.filter(existe).map(c => { const va = x.ademas.includes(c);
        return html`<button type="button" class="ind-ficha ${va && 'marcada'}" data-accion="ropa-ademas" data-valor="${c}" aria-pressed="${String(va)}">${foto(c, va)}</button>`; })}</div></div>
  </section>`;
}

/** Acciones del editor. `leer` y `poner`: dónde guarda la vista lo que se va eligiendo. */
export function accionesEditor(leer, poner) {
  const mira = () => { const x = leer(), cual = aQuien(x, true); return { x, cual, lleva: cual === 'portero' ? x.portero : x }; };
  const elegir = (z, c) => {
    const { x, cual, lleva } = mira();
    // El portero va a juego: con la camiseta vienen el pantalón y las medias que están en su mismo sitio de la lista.
    const juego = cual === 'portero' && portero.aJuego && z === 'camiseta' && lleva[z] !== c;
    const cambia = juego ? Object.fromEntries(CLAVES.map(k => [k, opciones(k, cual)[opciones(z, cual).indexOf(c)] ?? lleva[k]])) : { [z]: c };
    if (lleva[z] !== c) nueva = juego ? 'todas' : z;
    poner(limpiar(cual === 'portero' ? { ...x, portero: { ...lleva, ...cambia } } : { ...x, ...cambia }));
    return 'repintar';
  };
  return {
    'ropa-elegir': b => elegir(b.dataset.zona, b.dataset.valor),
    'ropa-siguiente'(b) {
      const z = b.dataset.zona, { cual, lleva } = mira(), lista = opciones(z, cual);
      return elegir(z, lista[(lista.indexOf(lleva[z]) + 1) % lista.length]);
    },
    'ropa-ademas'(b) {
      const c = b.dataset.valor, x = leer();
      poner(limpiar({ ...x, ademas: x.ademas.includes(c) ? x.ademas.filter(o => o !== c) : [...x.ademas, c] }));
      return 'repintar';
    },
  };
}
