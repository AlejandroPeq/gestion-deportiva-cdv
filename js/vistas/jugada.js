// Una jugada de estrategia para repasarla: la pizarra en grande, que se mueve sola, con sus fases
// para verla paso a paso y a cámara lenta, dónde te toca a ti y «Me la sé» para llevar la cuenta.
import { estado } from '../datos.js';
import { html, icono, vacio, mensaje } from '../ui.js';
import { volver } from './comunes.js';
import { miJugador, miPersona, elegirJugador } from '../identidad.js';
import { CATEGORIAS, INTENSIDAD } from '../entrenos/catalogo.js';
import { rotulos } from '../entrenos/datos.js';
import { dibujar, reproducir, seMueve, EQUIPOS } from '../entrenos/campo.js';
import { ico } from '../entrenos/iconos.js';
import { pizarraViva, marcarYo, tableroDe } from '../entrenos/viva.js';
import { estrategia, jugada, compartir, meLaSe, saberla, companeros } from '../entrenos/vestuario.js';
import { estilos } from '../entrenos/estilos-vestuario.js';

await estilos;

let id = null, juego = null, fase = 0, lento = false, quieto = false;
const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const parar = () => { juego?.parar(); juego = null; };
const $ = s => document.querySelector(s);

/** Las demás jugadas, para pasar de una a otra repasando. */
function vecinas(x) {
  const l = estrategia().jugadas.filter(y => y.compartido_at || estado.esEditor), i = l.findIndex(y => y.id === x.id);
  return [l[i - 1], l[i + 1]];
}

function controles(tab) {
  const n = tab.fases.length, mueve = seMueve(tab);
  if (!mueve) return '';
  return html`<div class="vs-controles">
    <button type="button" class="vs-play" data-accion="jugar" aria-label="${quieto ? 'Reproducir' : 'Pausar'}">${ico(quieto ? 'play' : 'pausa')}</button>
    ${n > 1 && html`<ol class="vs-fases" aria-label="Fases">${Array.from({ length: n }, (_, k) => html`<li><button type="button" data-accion="fase" data-valor="${k}" aria-label="Fase ${k + 1}" aria-current="${String(k === fase)}"><i></i></button></li>`)}</ol>`}
    <button type="button" class="vs-lento" data-accion="lento" aria-pressed="${String(lento)}">${lento ? '½×' : '1×'}</button>
  </div>`;
}

function tuSitio(tab, quien) {
  const c = companeros(tab, quien);
  if (!c) return miJugador() ? html`<p class="vs-sitio fuera">${icono('usuario')}<span>No sales en esta pizarra: fíjate en el movimiento de todo el equipo.</span></p>` : '';
  const [nombre, fondo, tinta] = EQUIPOS[c.peto] ?? EQUIPOS[0];
  return html`<p class="vs-sitio"><span class="vs-peto" style="background:${fondo};color:${tinta}">Tú</span>
    <span><strong>Sales con peto ${nombre.toLowerCase()}</strong><small>${c.con.length ? `Con ${c.con.join(', ').replace(/, ([^,]*)$/, ' y $1')}` : 'Busca el halo blanco en la pizarra'}</small></span></p>`;
}

function arrancar(desde = fase) {
  parar();
  const caja = $('[data-viva^="g-"]'), tab = caja && tableroDe(caja.dataset.viva), svg = caja?.querySelector('svg');
  if (!tab || !svg || quieto || !seMueve(tab)) return;
  juego = reproducir(svg, tab, { desde, bucle: true, velocidad: lento ? .5 : 1, alPaso: k => { fase = k; pintarFases(); } });
}
function pintarFases() {
  document.querySelectorAll('.vs-fases button').forEach((b, k) => b.setAttribute('aria-current', String(k === fase)));
}
/** Una fase quieta, con el rastro de dónde venía cada uno. */
function verFase(k) {
  const caja = $('[data-viva^="g-"]'), tab = caja && tableroDe(caja.dataset.viva);
  if (!tab) return;
  caja.innerHTML = dibujar(tab, k, { quien: rotulos(), rastro: true, clase: 'vs-tablero' });
  marcarYo(caja.querySelector('svg'), tab);
}

export default {
  seccion: 'entrenos',
  titulo: () => jugada(id)?.nombre ?? 'Jugada',
  alEntrar([j]) { id = j; fase = 0; lento = false; quieto = reducir(); },
  desmontar: parar,
  pintar() {
    const e = estrategia(), x = jugada(id), arriba = volver('entrenos/estrategia', 'Estrategia');
    if (!estado.esEditor && !miPersona()) return html`${arriba}${vacio('¿Quién eres?', 'Di tu nombre para repasar la estrategia del equipo.', html`<button type="button" class="boton principal" data-accion="decir-quien">Elegir mi nombre</button>`)}`;
    if (!x) return html`${arriba}${!e.hay ? html`<div class="cargando"><i></i><i></i></div>` : vacio('Jugada no encontrada', 'Puede que ya no esté compartida.')}`;
    const cat = CATEGORIAS[x.categoria] ?? CATEGORIAS.ABP, quien = rotulos(), sabida = meLaSe(x), [antes, despues] = vecinas(x);
    const pizarra = pizarraViva(`g-${x.id}`, x.tablero, { quien, clase: 'grande' }), tab = tableroDe(`g-${x.id}`);
    return html`${arriba}
      <header class="vs-cabeza" style="--c:${cat[1]}"><small><i class="vs-punto"></i>${cat[0]} · ${x.minutos} min · ${INTENSIDAD[x.intensidad]?.toLowerCase()}</small><h1>${x.nombre}</h1></header>
      ${estado.esEditor && !x.compartido_at && html`<p class="vs-aviso">${icono('candado')}<span>Sin compartir: de momento solo la ven los gestores.</span></p>`}
      <figure class="vs-escenario">${pizarra}${controles(tab)}</figure>
      ${tuSitio(tab, quien)}
      ${x.descripcion && html`<section class="panel vs-explicacion"><h2>Cómo se hace</h2><p>${x.descripcion}</p></section>`}
      <button type="button" class="vs-mela ${sabida && 'si'}" data-accion="saber" aria-pressed="${String(sabida)}">
        <span class="vs-mela-marca">${icono('hecho')}</span><span><strong>${sabida ? 'Me la sé' : '¿Te la sabes?'}</strong><small>${sabida ? 'Toca si quieres repasarla otra vez' : 'Márcala cuando la tengas aprendida'}</small></span></button>
      ${estado.esEditor && html`<div class="vs-gestion"><button type="button" class="boton ${!x.compartido_at && 'principal'}" data-accion="compartir">${icono(x.compartido_at ? 'cerrar' : 'compartir')}${x.compartido_at ? 'Dejar de compartir' : 'Compartir con la plantilla'}</button>
        <a class="boton" href="#/ejercicio/${x.id}">${icono('editar')}Editar la pizarra</a></div>`}
      ${(antes || despues) && html`<nav class="vs-vecinas" aria-label="Otras jugadas">${antes ? html`<a href="#/jugada/${antes.id}">${icono('atras')}<span><small>Anterior</small>${antes.nombre}</span></a>` : html`<span></span>`}
        ${despues && html`<a class="siguiente" href="#/jugada/${despues.id}"><span><small>Siguiente</small>${despues.nombre}</span>${icono('siguiente')}</a>`}</nav>`}`;
  },
  montar(el) {
    const caja = el.querySelector('[data-viva^="g-"]'), tab = caja && tableroDe(caja.dataset.viva);
    if (!tab) return;
    if (juego) { parar(); } // al repintar se vuelve a empezar desde la fase en que iba
    if (quieto) verFase(fase); else { marcarYo(caja.querySelector('svg'), tab); arrancar(fase); }
  },
  acciones: {
    'decir-quien': async () => { await elegirJugador({ texto: 'Para repasar la estrategia del equipo.' }); },
    jugar() { quieto = !quieto; return 'repintar'; },
    lento() { lento = !lento; return 'repintar'; },
    fase(b) { quieto = true; fase = Number(b.dataset.valor); return 'repintar'; },
    saber() {
      const x = jugada(id), si = !meLaSe(x);
      saberla(x, si);
      if (si) mensaje('¡Apuntada! Una menos por aprender');
    },
    async compartir() {
      const x = jugada(id), si = !x.compartido_at;
      await compartir(x.id, si);
      mensaje(si ? 'Compartida con la plantilla' : 'Ya solo la ven los gestores');
    },
  },
};
