// Ideas para mejorar el club, en la sección Club. Cualquiera propone; cada uno, jugador o técnico, tiene 3 votos
// para apoyar las que más le importan y los recupera cuando una se decide. Los gestores las ponen
// en marcha, las dan por conseguidas o las descartan. Cada idea se comparte con su enlace directo
// (#/ideas/<id>), que la abre resaltada.
import { listos } from '../ropa/estilos.js';
import { estado, persona, dueno, votarIdea } from '../datos.js';
import { html, icono, avatar, alias, aliasCorto, vacio, plural, mensaje, dia, compartirTexto } from '../ui.js';
import { miPersona, elegirJugador } from '../identidad.js';
import * as R from '../ropa/calculos.js';
import { fichasVoto } from '../ropa/piezas.js';

await listos;

const formularios = () => import('../ropa/formularios.js');
const soy = async () => miPersona() ?? elegirJugador({ texto: 'Para proponer ideas y votarlas.' });
/** Quién la propuso; nadie si fue un gestor con su usuario. */
const autorDe = i => persona(dueno(i));
/** La idea del enlace directo, si se ha entrado por uno. */
const destino = () => (location.hash.match(/^#\/ideas\/([\w-]+)/) ?? [])[1];
let resaltada = null;
const enlace = i => `${location.origin}${location.pathname}#/ideas/${i.id}`;
/** Lo que se manda al grupo: la idea, por qué, cómo va y el enlace para apoyarla. */
function textoIdea(i) {
  const votos = R.votosDe(i.id).length, autor = autorDe(i);
  const como = { ABIERTA: `Lleva ${plural(votos, 'voto')}. Apóyala en la app:`, EN_MARCHA: 'Ya está en marcha. Mírala en la app:', HECHA: '¡Conseguida! Mírala en la app:', DESCARTADA: 'Mírala en la app:' }[i.estado];
  return [`Idea para el club: «${i.titulo}»`, i.detalle, autor ? `De ${alias(autor)}` : null, '', como, enlace(i)].filter(x => x != null).join('\n');
}
const botonCompartir = i => html`<button type="button" class="id-compartir" data-accion="compartir-idea" data-id="${i.id}" aria-label="Compartir «${i.titulo}»" title="Compartir">${icono('compartir')}</button>`;

function cabecera(yo) {
  if (estado.esEditor) return '';
  const quedan = yo ? R.MAX_VOTOS - R.votosUsados(yo) : R.MAX_VOTOS;
  return html`<section class="id-cabeza"><div><small>Tus votos</small><strong>${yo ? (quedan ? `Te ${quedan === 1 ? 'queda' : 'quedan'} ${quedan}` : 'Los has usado todos') : `Tienes ${R.MAX_VOTOS}`}</strong>
    <p>${yo ? (quedan ? 'Dáselos a lo que más falta haga. Los recuperas cuando una idea se decide.' : 'Quita uno para apoyar otra idea, o espera a que se decida alguna.') : 'Di quién eres para votar y proponer.'}</p></div>
    ${fichasVoto(quedan, R.MAX_VOTOS)}</section>`;
}

function tarjeta(i, puesto, yo, total) {
  const votos = R.votosDe(i.id), mio = yo && R.heVotado(i.id, yo), autor = autorDe(i), [tema, ic] = R.TEMAS[i.tema] ?? R.TEMAS.OTRO;
  const abierta = i.estado === 'ABIERTA', caras = votos.map(v => persona(dueno(v))).filter(Boolean);
  return html`<li class="id-idea ${puesto === 1 && votos.length > 0 && abierta && 'lider'} ${i.estado.toLowerCase()}" data-idea="${i.id}" style="--peso:${total ? votos.length / total : 0}">
    ${abierta && html`<span class="id-puesto">${puesto}</span>`}
    <div class="id-cuerpo">
      <p class="id-tema">${icono(ic)}${tema}${puesto === 1 && votos.length > 0 && abierta && html`<b class="id-chapa">La más apoyada</b>`}${i.estado === 'EN_MARCHA' && html`<b class="id-chapa marcha">En marcha</b>`}</p>
      <strong>${i.titulo}</strong>${i.detalle && html`<p class="id-detalle">${i.detalle}</p>`}
      <p class="id-pie">${caras.length > 0 && html`<span class="id-caras" aria-hidden="true">${caras.slice(0, 5).map(j => avatar(j, 'mini'))}</span>`}
        <small>${autor ? `Idea de ${aliasCorto(autor)}` : 'Idea de los gestores'}${i.created_at ? ` · ${dia(i.created_at)}` : ''}</small></p>
    </div>
    ${botonCompartir(i)}
    ${abierta ? html`<button type="button" class="id-voto ${mio && 'mio'}" data-accion="votar" data-id="${i.id}" aria-pressed="${String(!!mio)}" aria-label="${mio ? 'Quitar mi voto' : 'Apoyar esta idea'}. ${plural(votos.length, 'voto')}">
        <span class="id-flecha">${icono(mio ? 'hecho' : 'subir')}</span><b>${votos.length}</b><small>${votos.length === 1 ? 'voto' : 'votos'}</small></button>`
      : html`<span class="id-voto quieto"><b>${votos.length}</b><small>${votos.length === 1 ? 'voto' : 'votos'}</small></span>`}
    ${estado.esEditor && html`<button type="button" class="boton-icono id-editar" data-accion="editar-idea" data-id="${i.id}" aria-label="Cambiar «${i.titulo}»">${icono('editar')}</button>`}
  </li>`;
}

/** Lo conseguido: las ideas hechas, como trofeos. */
function logros() {
  const hechas = R.ideasEn('HECHA');
  return hechas.length > 0 && html`<section><header class="titulo-seccion"><h2>Conseguido</h2><span>${plural(hechas.length, 'idea', 'ideas')}</span></header>
    <ul class="id-logros">${hechas.map(i => { const autor = autorDe(i);
      return html`<li data-idea="${i.id}"><span class="id-trofeo">${icono('trofeo')}</span><span class="cuerpo"><strong>${i.titulo}</strong><small>${autor ? `Idea de ${alias(autor)}` : 'Idea de los gestores'} · ${plural(R.votosDe(i.id).length, 'voto')}</small></span>
        ${botonCompartir(i)}${estado.esEditor && html`<button type="button" class="boton-icono" data-accion="editar-idea" data-id="${i.id}" aria-label="Cambiar «${i.titulo}»">${icono('editar')}</button>`}</li>`; })}</ul></section>`;
}

export default {
  seccion: 'cuotas',
  titulo: () => 'Ideas',
  // Con enlace directo, la pestaña Ideas sigue marcada.
  pestanas: () => R.pestanasClub().map(([r, t]) => [r === 'ideas' && destino() ? `ideas/${destino()}` : r, t]),
  acciones: {
    'compartir-idea': b => compartirTexto(textoIdea(R.idea(b.dataset.id)), R.idea(b.dataset.id).titulo),
    async votar(b) {
      const id = await soy(); if (!id) return;
      const si = !R.heVotado(b.dataset.id, id);
      if (si && R.votosUsados(id) >= R.MAX_VOTOS) throw new Error('Ya has usado tus 3 votos. Quita uno para apoyar esta idea.');
      const quedan = await votarIdea(id, b.dataset.id, si);
      if (si) mensaje(quedan ? `Apoyada. Te ${quedan === 1 ? 'queda 1 voto' : `quedan ${quedan} votos`}.` : 'Apoyada. Has usado tus 3 votos.');
    },
    async proponer() {
      const id = estado.esEditor ? null : await soy();
      if (!estado.esEditor && !id) return;
      (await formularios()).formIdea(id);
    },
    'editar-idea': async b => (await formularios()).formIdea(null, R.idea(b.dataset.id)),
  },
  pintar() {
    const cabeza = html`<header class="titulo-vista"><h1>Ideas</h1></header>`;
    if (!R.hayIdeas()) return html`${cabeza}${vacio('Todavía no', estado.esEditor ? 'Falta activar las ideas en la base de datos.' : 'Los gestores aún no las han activado.')}`;
    const yo = miPersona(), abiertas = R.ideasEn('ABIERTA'), marcha = R.ideasEn('EN_MARCHA');
    const tope = Math.max(1, ...abiertas.map(i => R.votosDe(i.id).length));
    // Al entrar por el enlace de una idea, se lleva a la vista y se resalta una vez.
    const d = destino();
    if (d && d !== resaltada && R.idea(d)) {
      resaltada = d;
      setTimeout(() => { const el = document.querySelector(`[data-idea="${CSS.escape(d)}"]`); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.classList.add('id-resaltada'); }, 350);
    }
    return html`${cabeza}${cabecera(yo)}
      ${abiertas.length ? html`<section><header class="titulo-seccion"><h2>Se votan</h2><span>${plural(abiertas.length, 'idea', 'ideas')}</span></header>
        <ol class="id-lista">${abiertas.map((i, k) => tarjeta(i, k + 1, yo, tope))}</ol></section>`
        : vacio('Ninguna idea por votar', 'Propón la primera: una prenda nueva, material para entrenar, algo del vestuario…')}
      ${marcha.length > 0 && html`<section><header class="titulo-seccion"><h2>En marcha</h2><span>Los gestores ya están en ello</span></header><ul class="id-lista">${marcha.map(i => tarjeta(i, 0, yo, tope))}</ul></section>`}
      ${logros()}
      <button type="button" class="flotante" data-accion="proponer">${icono('mas')}<span>${estado.esEditor ? 'Idea' : 'Proponer'}</span></button>`;
  },
};
