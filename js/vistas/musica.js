// La lista de música del vestuario, en la sección Club. Cada jugador y cada gestor pone hasta MUSICA.maximo canciones y se ve de quién es cada
// una. Cada uno edita y quita las suyas; los gestores, cualquiera. Para los altavoces se abre en Spotify (js/musica.js explica cómo llega).
import { MUSICA } from '../config.js';
import { estado, dueno, esSuperusuario } from '../datos.js';
import { html, icono, avatar, aliasCorto, vacio, plural, dia } from '../ui.js';
import { miTecnico, elegirJugador } from '../identidad.js';
import { pestanasClub } from '../ropa/calculos.js';
import * as M from '../musica.js';

await new Promise(resolver => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/musica.css' });
  l.onload = l.onerror = resolver; // sin estilos se ve peor, pero la sección abre igual
  document.head.append(l);
});

const T = MUSICA.textos;
const ventanas = () => import('../musica/formularios.js');

function cabecera(lista) {
  const como = M.lectura(), nada = como === 'leida' ? T.vacia : como === 'fallo' ? T.sinLeer : T.leyendo;
  const gente = new Set(lista.map(c => dueno(c) ?? c.cuenta_id)).size;
  return html`<section class="mu-cabeza"><span class="mu-ondas" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => html`<i style="--i:${i}"></i>`)}</span>
    <small>${T.titulo}</small><strong>${lista.length ? plural(lista.length, 'canción', 'canciones') : nada[0]}</strong>
    <p>${lista.length ? `De ${plural(gente, 'persona', 'personas')}` : nada[1]}</p>
    ${!lista.length && como === 'fallo' && html`<button type="button" class="boton" data-accion="releer-musica">Reintentar</button>`}
    ${MUSICA.lista && html`<a class="boton principal" href="${MUSICA.lista}" target="_blank" rel="noopener">${icono('tocar')}${T.abrir}</a>`}</section>`;
}

const editar = c => html`<button type="button" class="boton-icono" data-accion="editar-cancion" data-id="${c.id}" aria-label="Editar «${c.titulo}»" title="Editar">${icono('editar')}</button>`;

/** Los huecos de cada uno: los llenos llevan su canción y los vacíos la piden. */
function misHuecos() {
  if (!M.puedoPoner()) { // aún no se sabe quién es, o es del cuerpo técnico sin usuario de gestor
    const [titulo, texto, boton] = miTecnico() ? T.tecnico : T.sinNombre;
    return html`<section><header class="titulo-seccion"><h2>Tus canciones</h2></header><div class="mu-gestion quieta"><span class="mu-redondo">${icono('usuario')}</span>
      <span class="mu-datos"><strong>${titulo}</strong><small>${texto.replace('{n}', MUSICA.maximo)}</small></span><button type="button" class="boton mini" data-accion="${miTecnico() ? 'entrar-gestor' : 'decir-quien'}">${boton}</button></div></section>`;
  }
  const mias = M.mias();
  return html`<section><header class="titulo-seccion"><h2>Tus canciones</h2><span>${mias.length} de ${MUSICA.maximo}</span></header>
    <ul class="mu-huecos">${Array.from({ length: Math.max(MUSICA.maximo, mias.length) }, (_, i) => { const c = mias[i]; return c
      ? html`<li><span class="mu-datos"><strong>${c.titulo}</strong><small>${c.artista}</small></span>${editar(c)}<button type="button" class="boton-icono" data-accion="quitar-cancion" data-id="${c.id}" aria-label="Quitar «${c.titulo}»">${icono('cerrar')}</button></li>`
      : html`<li><button type="button" class="mu-hueco" data-accion="poner-cancion">${icono('mas')}<span>Añadir canción</span></button></li>`; })}</ul></section>`;
}

/** Lo de los gestores: cómo llega la lista a Spotify. */
function gestion(lista) {
  if (!estado.esEditor) return '';
  const c = M.conexion, manual = lista.length > 0 && html`<button type="button" class="mu-gestion" data-accion="pasar-lista"><span class="mu-redondo">${icono('compartir')}</span>
    <span class="mu-datos"><strong>Pasar a Spotify</strong><small>${M.porPasar().length ? `${plural(M.porPasar().length, 'canción', 'canciones')} por pasar` : 'Está todo pasado'}</small></span>${icono('siguiente')}</button>`;
  if (!MUSICA.spotify.activo) return manual;
  if (!c) return html`<p class="mu-gestion quieta"><span class="mu-redondo">${icono('musica')}</span><span class="mu-datos"><strong>Spotify</strong><small>Mirando la conexión…</small></span></p>`;
  const dias = c.hasta ? Math.ceil((Date.parse(c.hasta) - Date.now()) / 864e5) : null, caduca = c.conectada && dias != null && dias <= MUSICA.spotify.avisarDias;
  const perdidas = (c.sin_encontrar ?? []).map(M.cancion).filter(Boolean);
  const esperan = (c.sin_llegar ?? []).length, mal = c.fallo || esperan > 0;
  const detalle = c.fallo ?? (c.conectada ? (esperan ? `${plural(esperan, 'canción', 'canciones')} por llegar a la lista` : caduca ? `El permiso caduca el ${dia(c.hasta)}` : 'Las canciones llegan solas a la lista')
    : c.configurada ? (esSuperusuario() ? 'Da permiso con tu cuenta Premium' : 'Lo conecta el superusuario') : 'Faltan los datos de Spotify en Supabase');
  return html`<div class="mu-gestion quieta ${(mal || caduca) && 'ojo'}"><span class="mu-redondo">${icono(mal || caduca ? 'alerta' : c.conectada ? 'hecho' : 'musica')}</span>
      <span class="mu-datos"><strong>${c.conectada && c.fallo ? 'Spotify no se ha puesto al día' : c.conectada ? 'Conectada con Spotify' : 'Sin conectar con Spotify'}</strong><small>${detalle}</small></span>
      ${c.conectada && mal && html`<button type="button" class="boton mini" data-accion="reintentar-spotify">Reintentar</button>`}
      ${esSuperusuario() && c.configurada && html`<button type="button" class="boton mini ${c.conectada && !caduca && !c.fallo && 'suave'}" data-accion="conectar-spotify">${c.conectada ? 'Renovar' : 'Conectar con Spotify'}</button>`}</div>
    ${perdidas.length > 0 && html`<p class="mu-pista">No se ${perdidas.length === 1 ? 'ha encontrado' : 'han encontrado'} en Spotify: ${perdidas.map(x => `«${x.titulo}»`).join(', ')}. Se arregla editándola y pegando su enlace.</p>`}
    ${!c.conectada && manual}`;
}

const fila = (c, i) => { const de = M.quien(c), mia = M.mia(c); return html`<li class="${mia && 'mia'}">
  <span class="mu-puesto">${i + 1}</span>${avatar(de)}
  <span class="mu-datos"><strong>${c.titulo}</strong><small>${c.artista}</small><small class="mu-quien">${mia ? 'Tuya' : `De ${aliasCorto(de)}`}</small></span>
  <a class="boton-icono" href="${M.enlaceDe(c)}" target="_blank" rel="noopener" aria-label="Escuchar «${c.titulo}» en Spotify" title="Escuchar en Spotify">${icono('tocar')}</a>
  ${M.puedoCambiar(c) && editar(c)}</li>`; };

export default {
  seccion: 'cuotas',
  titulo: () => T.pestana,
  pestanas: () => pestanasClub(),
  acciones: {
    'decir-quien': () => elegirJugador({ texto: T.quien, soloJugadores: true }),
    'entrar-gestor': async () => (await import('../formularios.js')).formAcceso(),
    'releer-musica': () => M.releer(),
    async 'poner-cancion'() {
      if (!M.puedoPoner() && !await elegirJugador({ texto: T.quien, soloJugadores: true })) return;
      if (!M.quedan()) throw new Error(`Ya tienes tus ${MUSICA.maximo}. Quita una para poner otra.`);
      (await ventanas()).formCancion();
    },
    'editar-cancion': async b => (await ventanas()).formCancion(M.cancion(b.dataset.id)),
    'reintentar-spotify': () => M.reintentar(),
    'quitar-cancion': async b => (await ventanas()).quitarCancion(M.cancion(b.dataset.id)),
    'pasar-lista': async () => (await ventanas()).formPasar(),
    'conectar-spotify': () => M.conectar(),
  },
  alEntrar: () => { if (M.lectura() === 'fallo') M.releer(); M.alDia(); },
  pintar() {
    const cabeza = html`<header class="titulo-vista"><h1>${T.pestana}</h1></header>`;
    if (!M.hay()) return html`${cabeza}${vacio('Todavía no', estado.esEditor ? 'Falta activar la música en la base de datos.' : 'Los gestores aún no la han activado.')}`;
    const lista = M.canciones();
    return html`${cabeza}${cabecera(lista)}${gestion(lista)}${misHuecos()}
      ${lista.length > 0 && html`<section><header class="titulo-seccion"><h2>Toda la lista</h2></header><ol class="mu-lista">${lista.map(fila)}</ol></section>`}`;
  },
};
