// La lista de música del vestuario, en la sección Club. Cada jugador pone hasta MUSICA.maximo canciones y se ve de quién es cada
// una. Cada uno quita las suyas; los gestores, cualquiera. Para los altavoces se abre en Spotify (js/musica.js explica cómo llega).
import { MUSICA } from '../config.js';
import { estado, persona, esSuperusuario } from '../datos.js';
import { html, icono, avatar, alias, aliasCorto, vacio, plural, mensaje, confirmar, dia } from '../ui.js';
import { miJugador, miTecnico, elegirJugador } from '../identidad.js';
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
  const gente = new Set(lista.map(c => c.jugador_id)).size;
  return html`<section class="mu-cabeza"><span class="mu-ondas" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => html`<i style="--i:${i}"></i>`)}</span>
    <small>${T.titulo}</small><strong>${lista.length ? plural(lista.length, 'canción', 'canciones') : T.vacia[0]}</strong>
    <p>${lista.length ? `De ${plural(gente, 'jugador', 'jugadores')}` : T.vacia[1]}</p>
    ${MUSICA.lista && html`<a class="boton principal" href="${MUSICA.lista}" target="_blank" rel="noopener">${icono('tocar')}${T.abrir}</a>`}</section>`;
}

/** Los huecos de cada uno: los llenos llevan su canción y los vacíos la piden. */
function misHuecos() {
  if (miTecnico() || (estado.esEditor && !miJugador())) return '';
  const mias = M.mias();
  return html`<section><header class="titulo-seccion"><h2>Tus canciones</h2><span>${mias.length} de ${MUSICA.maximo}</span></header>
    <ul class="mu-huecos">${Array.from({ length: Math.max(MUSICA.maximo, mias.length) }, (_, i) => { const c = mias[i]; return c
      ? html`<li><span class="mu-datos"><strong>${c.titulo}</strong><small>${c.artista}</small></span><button type="button" class="boton-icono" data-accion="quitar-cancion" data-id="${c.id}" aria-label="Quitar «${c.titulo}»">${icono('cerrar')}</button></li>`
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
  const detalle = c.fallo ?? (c.conectada ? (caduca ? `El permiso caduca el ${dia(c.hasta)}` : 'Las canciones llegan solas a la lista')
    : c.configurada ? (esSuperusuario() ? 'Da permiso con tu cuenta Premium' : 'Lo conecta el superusuario') : 'Faltan los datos de Spotify en Supabase');
  return html`<div class="mu-gestion quieta ${(c.fallo || caduca) && 'ojo'}"><span class="mu-redondo">${icono(c.fallo || caduca ? 'alerta' : c.conectada ? 'hecho' : 'musica')}</span>
      <span class="mu-datos"><strong>${c.conectada ? 'Conectada con Spotify' : 'Sin conectar con Spotify'}</strong><small>${detalle}</small></span>
      ${esSuperusuario() && c.configurada && (!c.conectada || caduca || c.fallo) && html`<button type="button" class="boton mini" data-accion="conectar-spotify">${c.conectada ? 'Renovar' : 'Conectar con Spotify'}</button>`}</div>
    ${perdidas.length > 0 && html`<p class="mu-pista">No se ${perdidas.length === 1 ? 'ha encontrado' : 'han encontrado'} en Spotify: ${perdidas.map(x => `«${x.titulo}»`).join(', ')}. Se arregla poniéndola otra vez con su enlace.</p>`}
    ${!c.conectada && manual}`;
}

const fila = (c, i) => { const de = persona(c.jugador_id), mia = c.jugador_id === miJugador(); return html`<li class="${mia && 'mia'}">
  <span class="mu-puesto">${i + 1}</span>${avatar(de)}
  <span class="mu-datos"><strong>${c.titulo}</strong><small>${c.artista}</small><small class="mu-quien">${mia ? 'Tuya' : `De ${aliasCorto(de)}`}</small></span>
  <a class="boton-icono" href="${M.enlaceDe(c)}" target="_blank" rel="noopener" aria-label="Escuchar «${c.titulo}» en Spotify" title="Escuchar en Spotify">${icono('tocar')}</a>
  ${M.puedoQuitar(c) && html`<button type="button" class="boton-icono" data-accion="quitar-cancion" data-id="${c.id}" aria-label="Quitar «${c.titulo}»" title="Quitar">${icono('cerrar')}</button>`}</li>`; };

export default {
  seccion: 'cuotas',
  titulo: () => T.pestana,
  pestanas: () => pestanasClub(),
  acciones: {
    async 'poner-cancion'() {
      if (!miJugador() && !await elegirJugador({ texto: T.quien, soloJugadores: true })) return;
      if (!M.quedan()) throw new Error(`Ya tienes tus ${MUSICA.maximo}. Quita una para poner otra.`);
      (await ventanas()).formCancion();
    },
    async 'quitar-cancion'(b) {
      const c = M.cancion(b.dataset.id), mia = c.jugador_id === miJugador();
      if (!await confirmar({ titulo: 'Quitar canción', texto: mia ? `«${c.titulo}» sale de la lista y puedes poner otra.` : `«${c.titulo}» la puso ${alias(persona(c.jugador_id))}. Sale de la lista y puede poner otra.`, boton: 'Quitar' })) return;
      await M.quitar(c);
      mensaje(c.pasada && !M.sola() && estado.esEditor ? 'Quitada. Acuérdate de quitarla también en Spotify.' : 'Canción quitada');
    },
    'pasar-lista': async () => (await ventanas()).formPasar(),
    'conectar-spotify': () => M.conectar(),
  },
  alEntrar: () => { M.alDia(); },
  pintar() {
    const cabeza = html`<header class="titulo-vista"><h1>${T.pestana}</h1></header>`;
    if (!M.hay()) return html`${cabeza}${vacio('Todavía no', estado.esEditor ? 'Falta activar la música en la base de datos.' : 'Los gestores aún no la han activado.')}`;
    const lista = M.canciones();
    return html`${cabeza}${cabecera(lista)}${gestion(lista)}${misHuecos()}
      ${lista.length > 0 && html`<section><header class="titulo-seccion"><h2>Toda la lista</h2></header><ol class="mu-lista">${lista.map(fila)}</ol></section>`}`;
  },
};
