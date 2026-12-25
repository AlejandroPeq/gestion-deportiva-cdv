// Desafíos: la jornada, con sus tres apuestas y quién va ganando, y los desafíos diarios. Los juegos y sus apartados están en JUEGOS
// (js/config.js); las reglas, en js/juegos/.
import { listos } from '../juegos/estilos.js';
import { JUEGOS } from '../config.js';
import { jugador, estado, partido } from '../datos.js';
import { html, icono, imgFoto, diaLargo, hora } from '../ui.js';
import { sinHora } from '../calculos.js';
import { etiquetaPartido } from './comunes.js';
import { hayDatos, hastaManana, juegosDe, marcas, partidaDe } from '../juegos/base.js';
import { aunNo, silueta } from '../juegos/piezas.js';
import { liga, situacion, falloLiga, cargarLiga, partidoLiga, estadoLiga, cierre } from '../juegos/liga.js';
import { clasificacion, suma, sumaDiaria } from '../juegos/apuesta.js';
import { nombreEquipo } from './comunes.js';
import * as cara from '../juegos/cara.js';

await listos;
const D = JUEGOS.diario.textos, T = JUEGOS.textos, L = JUEGOS.jornada, X = L.textos;
export const pestanasJuegos = [['desafios', T.jugar], ['desafios/clasificacion', L.clasificacion]];

/** El dibujo de cada tarjeta. Un juego nuevo sin dibujo sale con su icono. */
const DIBUJO = {
  quien: () => html`<b class="ju-interroga">?</b>${silueta()}`,
  cara() {
    const d = cara.deHoy().duelos[0], foto = id => { const j = jugador(id); return j?.foto_url ? imgFoto(j.foto_url) : silueta(); };
    return html`<span class="ju-mitad">${d && foto(d.a)}</span><span class="ju-mitad">${d && foto(d.b)}</span><b class="ju-vs">VS</b>`;
  },
};
/** Un desafío diario. */
function tarjeta(j) {
  const p = partidaDe(j.clave), puntos = p?.fin ? p.puntos : null;
  return html`<li><a class="ju-tarjeta ju-${j.clave} ${puntos != null && 'hecha'}" href="#/desafios/${j.clave}"><span class="ju-dibujo" aria-hidden="true">${DIBUJO[j.clave]?.() ?? icono(j.icono)}</span>
    <span class="ju-texto"><strong>${j.nombre}</strong><small>${j.gancho}</small></span>
    <span class="ju-pie"><b>${p?.fin ? T.ver : p ? T.seguir : T.jugar}</b>${puntos != null ? html`<span class="ju-hecho">${icono('hecho')}<i>${puntos}</i> puntos</span>` : html`<span>${icono('reloj')}${j.dura}</span>`}</span></a></li>`;
}
/** Una apuesta de la jornada. */
function apuesta(j) {
  const e = estadoLiga(j.clave), a = partidoLiga(j.clave), [clase, boton] = e.nuevo ? ['nuevo', X.inicio.ver] : e.hecha ? ['hecha', X.inicio.ver] : e.abierta ? ['', T.jugar] : ['', X.inicio.ver];
  const pasado = e.mio && partido(e.juego.resultado.partido_id);
  return html`<li><a class="ju-apuesta ${clase}" href="#/desafios/${j.clave}">${icono(j.icono)}<span class="cuerpo"><strong>${j.nombre}</strong><small>${e.nuevo ? `${X.inicio.nuevo}: ${e.mio.puntos} puntos` : e.hecha ? X.apostada : j.gancho}</small>
    ${a && !e.nuevo && html`<small class="ju-cierra">${icono(a.abierto ? 'reloj' : 'candado')}${cierre(a, true)}</small>`}
    ${pasado && !e.nuevo && html`<small class="ju-ultimo">${nombreEquipo(pasado.rival)}: ${e.mio.puntos} puntos</small>`}</span><b>${e.hecha && !e.nuevo && icono('hecho')}${boton}</b></a></li>`;
}
const cuando = p => `${diaLargo(p.fecha)}${sinHora(p) ? '' : ` · ${hora(p.fecha)}`}`;
function jornada(l) {
  const d = liga(), a = partidoLiga(l[0].clave, d);
  if (!d) return html`<div class="ju-cartel ju-vacio"><h3>${X.noDisponible[0]}</h3><p>${situacion() === 'cargando' ? 'Cargando…' : situacion() === 'falta' && !estado.esEditor ? X.noDisponible[1] : falloLiga()}</p></div>`;
  return html`<div class="ju-cartel"><header>${a ? html`<small>${etiquetaPartido(a.p)}</small><h3>${nombreEquipo(a.p.rival)}</h3><p>${icono('partidos')}${cuando(a.p)}</p>` : html`<h3>${X.sinPartido[0]}</h3><p>${X.sinPartido[1]}</p>`}</header><ul>${l.map(apuesta)}</ul></div>`;
}
const quienGana = d => html`<section class="ju-quien-gana"><header class="titulo-seccion"><h2>${L.clasificacion}</h2>${d.general.length > 5 && html`<a href="#/desafios/clasificacion">${X.verTodo}</a>`}</header>
  ${d.general.length ? clasificacion(d.general, { cuantas: 5, debajo: suma }) : html`<p class="ju-nota">${X.sinRanking[1]}</p>`}</section>`;

export default {
  seccion: 'desafios',
  titulo: () => JUEGOS.titulo,
  pestanas: pestanasJuegos,
  alEntrar() { cargarLiga(); },
  pintar() {
    cargarLiga();
    const titulo = html`<header class="titulo-vista ju-sala"><h1>${JUEGOS.titulo}</h1></header>`;
    if (!JUEGOS.activo) return html`${titulo}${aunNo()}`;
    const m = marcas(), d = liga();
    const bloque = { competicion: l => html`<div class="ju-jornada">${jornada(l)}${d && quienGana(d)}</div>`,
      diario: l => (hayDatos() ? html`${m.jugado && html`<dl class="ju-marcas"><div><dd>${m.racha}</dd><dt>${T.marcas.racha[m.racha === 1 ? 0 : 1]}</dt></div><div><dd>${m.semana}</dd><dt>${T.marcas.semana}</dt></div><div><dd>${m.mejor}</dd><dt>${T.marcas.mejor}</dt></div></dl>`}<ul>${l.map(tarjeta)}</ul>${d?.diario?.semana.length > 0 && html`<section class="ju-quien-gana ju-semana"><header class="titulo-seccion"><h2>${D.semana}</h2><a href="#/desafios/clasificacion/diario">${X.verTodo}</a></header>${clasificacion(d.diario.semana, { cuantas: 5, debajo: sumaDiaria })}</section>`}` : aunNo()) };
    return html`${titulo}<div class="ju-bloques">${Object.entries(JUEGOS.bloques).map(([k, [nombre, texto]]) => { const l = juegosDe(k);
      return l.length > 0 && html`<section class="ju-bloque ju-de-${k}"><header class="titulo-seccion"><h2>${nombre}</h2>${texto && html`<span>${texto.replace('{t}', hastaManana())}</span>`}</header>${bloque[k]?.(l) ?? html`<ul>${l.map(tarjeta)}</ul>`}</section>`; })}</div>`;
  },
};
