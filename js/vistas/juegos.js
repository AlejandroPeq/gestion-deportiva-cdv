// Club > Juegos: la sala del Game Center. Los juegos y sus apartados están en JUEGOS (js/config.js); las reglas, en js/juegos/.
import { listos } from '../juegos/estilos.js';
import { JUEGOS } from '../config.js';
import { jugador } from '../datos.js';
import { html, icono, imgFoto } from '../ui.js';
import { pestanasClub } from '../ropa/calculos.js';
import { hayDatos, hastaManana, juegosDe, marcas, partidaDe } from '../juegos/base.js';
import { aunNo, silueta } from '../juegos/piezas.js';
import * as cara from '../juegos/cara.js';
import * as entrenador from '../juegos/entrenador.js';

await listos;
const T = JUEGOS.textos;

/** El dibujo de cada tarjeta. Un juego nuevo sin dibujo sale con su icono. */
const DIBUJO = {
  quien: () => html`<b class="ju-interroga">?</b>${silueta()}`,
  cara() {
    const d = cara.deHoy().duelos[0], foto = id => { const j = jugador(id); return j?.foto_url ? imgFoto(j.foto_url) : silueta(); };
    return html`<span class="ju-mitad">${d && foto(d.a)}</span><span class="ju-mitad">${d && foto(d.b)}</span><b class="ju-vs">VS</b>`;
  },
  entrenador: () => html`<svg class="ju-campito" viewBox="0 0 68 88"><path d="M2 2h64v84H2zM2 44h64M34 53a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 2v13h38V2M15 86V73h38v13"/>${entrenador.sitios(entrenador.once().formacion).map(h => html`<circle cx="${h.x * .68}" cy="${h.y * .88}" r="3.6"/>`)}</svg>`,
};
/** Por dónde va: [texto del botón, puntos si ya está acabado]. */
function estadoDe(clave) {
  if (clave === 'entrenador') { const o = entrenador.once(); return o.hecho ? [T.ver, entrenador.resultado(o).puntos] : [o.puestos.some(Boolean) ? T.seguir : T.jugar]; }
  const p = partidaDe(clave);
  return p?.fin ? [T.ver, p.puntos] : [p ? T.seguir : T.jugar];
}
function tarjeta(j) {
  const [boton, puntos] = estadoDe(j.clave);
  return html`<li><a class="ju-tarjeta ju-${j.clave} ${puntos != null && 'hecha'}" href="#/juegos/${j.clave}"><span class="ju-dibujo" aria-hidden="true">${DIBUJO[j.clave]?.() ?? icono(j.icono)}</span>
    <span class="ju-texto"><strong>${j.nombre}</strong><small>${j.gancho}</small></span>
    <span class="ju-pie"><b>${boton}</b>${puntos != null ? html`<span class="ju-hecho">${icono('hecho')}<i>${puntos}</i> puntos</span>` : html`<span>${icono('reloj')}${j.dura}</span>`}</span></a></li>`;
}

export default {
  seccion: 'cuotas',
  titulo: () => JUEGOS.titulo,
  pestanas: pestanasClub,
  pintar() {
    const titulo = html`<header class="titulo-vista ju-sala"><h1>${JUEGOS.titulo}</h1></header>`;
    if (!JUEGOS.activo || !hayDatos()) return html`${titulo}${aunNo()}`;
    const m = marcas();
    return html`${titulo}
      ${m.jugado && html`<dl class="ju-marcas"><div><dd>${m.racha}</dd><dt>${T.marcas.racha[m.racha === 1 ? 0 : 1]}</dt></div><div><dd>${m.semana}</dd><dt>${T.marcas.semana}</dt></div><div><dd>${m.mejor}</dd><dt>${T.marcas.mejor}</dt></div></dl>`}
      <div class="ju-bloques">${Object.entries(JUEGOS.bloques).map(([k, [nombre, texto]]) => { const l = juegosDe(k);
        return l.length > 0 && html`<section class="ju-bloque ju-de-${k}"><header class="titulo-seccion"><h2>${nombre}</h2>${texto && html`<span>${texto.replace('{t}', hastaManana())}</span>`}</header><ul>${l.map(tarjeta)}</ul></section>`; })}</div>`;
  },
};
