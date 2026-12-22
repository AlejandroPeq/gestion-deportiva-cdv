// Galería: las fotos de la temporada, un álbum por partido y el último arriba. Se suben desde cada partido.
import { listos } from '../fotos/estilos.js';
import { FOTOS } from '../config.js';
import { estado } from '../datos.js';
import { porFecha } from '../calculos.js';
import { html, icono, vacio, plural, dia } from '../ui.js';
import { elegirJugador } from '../identidad.js';
import { PESTANAS_LIGA, etiquetaPartido, equipos, nombreEquipo, marcaResultado } from './comunes.js';
import { cargarFotos, situacion, errorFotos, fotosDe, foto, mosaico, proporcion, accionesFotos } from '../fotos.js';

await listos;

const T = FOTOS.textos;
const abiertos = new Set();

function album(p, fotos) {
  // De portada, la primera apaisada: es la que mejor llena el ancho.
  const portada = fotos.find(f => proporcion(f) >= 1.2) ?? fotos[0], resto = fotos.filter(f => f !== portada);
  const visibles = abiertos.has(p.id) ? resto : resto.slice(0, FOTOS.enAlbum), jugado = p.estado === 'JUGADO', [local, visitante] = equipos(p);
  return html`<article class="fo-album">
    <div class="fo-portada">
      <button type="button" data-accion="ver-foto" data-id="${portada.id}" data-partido="${p.id}" aria-label="Ver las fotos contra ${nombreEquipo(p.rival)}" style="--r:${Math.min(1.25, Math.max(.9, proporcion(portada))).toFixed(3)};--c:${portada.color}">${foto(portada, true)}</button>
      <a class="fo-ir" href="#/partido/${p.id}" aria-label="Ir al partido contra ${nombreEquipo(p.rival)}">${icono('siguiente')}</a>
      <div class="fo-rotulo"><small>${etiquetaPartido(p)} · ${dia(p.fecha)}</small><h2>${nombreEquipo(p.rival)}</h2>
        <p>${jugado && html`<b class="marcador">${local[1]}-${visitante[1]}</b>${marcaResultado(p)}`}<span>${plural(fotos.length, 'foto')}</span></p></div>
    </div>
    ${resto.length > 0 && mosaico(visibles, resto.length - visibles.length, 'abrir-album')}
  </article>`;
}

export default {
  seccion: 'partidos',
  pestanas: PESTANAS_LIGA,
  titulo: () => T.titulo,
  acciones: {
    ...accionesFotos,
    'abrir-album'(b) { abiertos.add(b.dataset.partido); return 'repintar'; },
    'decir-quien': async () => { await elegirJugador({ texto: 'Para ver las fotos de los partidos.' }); },
    'reintentar-fotos': () => cargarFotos(true),
  },
  pintar() {
    cargarFotos();
    const albumes = estado.partidos.filter(p => p.temporada === estado.temporada).sort(porFecha).reverse()
      .map(p => [p, fotosDe(p.id)]).filter(([, fs]) => fs.length);
    const total = albumes.reduce((n, [, fs]) => n + fs.length, 0), como = situacion();
    const cuerpo = como === 'nadie' ? vacio(...T.sinIdentificar, html`<button type="button" class="boton principal" data-accion="decir-quien">Decir quién soy</button>`)
      : como === 'cargando' ? html`<div class="cargando"><i></i><i></i><i></i></div>`
      : como === 'error' ? vacio('No se han podido cargar', errorFotos(), html`<button type="button" class="boton principal" data-accion="reintentar-fotos">Reintentar</button>`)
      : !total ? vacio(...(estado.esEditor ? T.vaciaGestor : T.vacia))
      : albumes.map(([p, fs]) => album(p, fs));
    return html`<header class="titulo-vista"><h1>${T.titulo}</h1></header>
      ${total > 0 && html`<p class="fo-resumen"><b>${total}</b> ${total === 1 ? 'foto' : 'fotos'} de <b>${albumes.length}</b> ${albumes.length === 1 ? 'partido' : 'partidos'}</p>`}
      <div class="fo-galeria">${cuerpo}</div>`;
  },
};
