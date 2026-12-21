// La guía de la app: un índice y un recorrido con animaciones. Se abre desde la cuenta (js/formularios.js).
// Los textos están en js/guia/temas.js y las animaciones en js/guia/escenas-*.js: aquí solo se enseñan.
//
// Es una ventana a pantalla completa y no una sección: al cerrarla, lo de debajo sigue como estaba.
import { estado, entrenosPrivados } from './datos.js';
import { html, icono, vacio, ponerSubir, tomarVolver } from './ui.js';
import { fluir } from './fluido.js';
import { montarEscenas } from './escenas.js';
import { GRUPOS } from './guia/temas.js';

const estilos = new Promise(resolver => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/guia.css' });
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la guía abre igual
  document.head.append(l);
});

// ---- Lo que ya se ha visto en este móvil ------------------------------------------
const MEMORIA = 'cdv:guia'; // { vistos: [id, …], ultimo: id }
const leer = () => { try { return { vistos: [], ...JSON.parse(localStorage.getItem(MEMORIA)) }; } catch { return { vistos: [] }; } };
const apuntar = cambios => { try { localStorage.setItem(MEMORIA, JSON.stringify({ ...leer(), ...cambios })); } catch { /* modo privado */ } };
const darPorVisto = id => { const { vistos } = leer(); if (!vistos.includes(id)) apuntar({ vistos: [...vistos, id] }); };

const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const PAUSA = 'M9 6v12M15 6v12', SEGUIR = 'M8 5.5v13l10.5-6.5z';

/** Abre la guía por el índice, o por un tema si se pasa su `id`. */
export async function abrirGuia(id) {
  await estilos;
  const gestor = estado.esEditor || entrenosPrivados();
  const grupos = GRUPOS.filter(g => gestor || !g.gestores);
  const temas = grupos.flatMap(g => g.temas.map(t => ({ ...t, grupo: g })));

  const atras = tomarVolver(); // abierta desde la ventana del avatar: «Atrás» junto al botón de empezar
  const d = document.createElement('dialog');
  d.className = 'guia';
  d.setAttribute('aria-label', 'Guía de la app');
  document.body.append(d);
  let reloj = 0, actual = null, svg = null, turno = 0;

  // ---- Índice ----------------------------------------------------------------------
  function verIndice() {
    const { vistos, ultimo } = leer();
    const van = temas.filter(t => vistos.includes(t.id)).length, faltan = temas.filter(t => !vistos.includes(t.id));
    // Se sigue por el último que se dejó a medias o, si se acabó, por el primero sin ver.
    const sigue = faltan.find(t => t.id === ultimo) ?? faltan[0] ?? temas[0];
    parar();
    actual = null;
    d.innerHTML = html`<div class="guia-indice" data-rueda>
      <header class="guia-portada"><span class="luz" data-fluido></span>
        <button type="button" class="boton-icono" data-cerrar aria-label="Cerrar la guía">${icono('cerrar')}</button>
        <h2 tabindex="-1">Guía de la app</h2>
        <p>Animaciones cortas que te enseñan a usarla. Ve paso a paso o salta a lo que te interese.</p>
        <div class="guia-acciones">${atras && html`<button type="button" class="boton guia-atras" data-atras aria-label="Volver">${icono('atras')}</button>`}
          <button type="button" class="boton principal" data-tema="${sigue.id}">${!van ? 'Empezar el recorrido' : faltan.length ? html`Seguir: ${sigue.titulo}` : 'Volver a empezar'}${icono('siguiente')}</button></div>
        <div class="guia-avance" role="progressbar" aria-label="Temas vistos" aria-valuemin="0" aria-valuemax="${temas.length}" aria-valuenow="${van}"><i style="--p:${van / temas.length}"></i></div>
        <small>${van ? `${van} de ${temas.length} temas vistos` : `${temas.length} temas, menos de un minuto cada uno`}</small>
      </header>
      ${grupos.map((g, k) => html`<section class="guia-grupo" style="--i:${k}"><h3>${g.nombre}${g.gestores && html`<small>Solo gestores</small>`}</h3>
        <ul>${g.temas.map(t => html`<li><button type="button" data-tema="${t.id}"><span class="guia-icono">${icono(t.icono)}</span><span><b>${t.titulo}</b><small>${t.resumen}</small></span>${vistos.includes(t.id)
          ? html`<i class="guia-visto">${icono('hecho')}<span class="oculto">Visto</span></i>` : icono('siguiente')}</button></li>`)}</ul></section>`)}
    </div>`.toString();
    ponerSubir(d, d.querySelector('[data-rueda]'));
    fluir(d.querySelector('.luz'));
    d.querySelector('h2').focus({ preventScroll: true });
  }

  // ---- Tema: la animación y sus pasos --------------------------------------------------
  function parar() { clearInterval(reloj); svg = null; }

  async function verTema(cual, hacia = 1) {
    const t = temas.find(x => x.id === cual);
    if (!t) return verIndice();
    const mio = ++turno, n = temas.indexOf(t), otros = t.grupo.temas, aqui = otros.findIndex(x => x.id === t.id);
    const antes = temas[n - 1], despues = temas[n + 1];
    parar();
    actual = t;
    apuntar({ ultimo: t.id });
    d.innerHTML = html`<header class="guia-barra">
        <button type="button" class="boton" data-indice>${icono('atras')}Índice</button>
        <p>${t.grupo.nombre}<small>${aqui + 1} de ${otros.length}</small></p>
        <button type="button" class="boton-icono" data-cerrar aria-label="Cerrar la guía">${icono('cerrar')}</button>
        <div class="guia-tramos" aria-hidden="true">${otros.map((_, i) => html`<i class="${i < aqui ? 'hecho' : i === aqui ? 'ahora' : ''}"></i>`)}</div>
      </header>
      <div class="guia-tema" data-rueda style="--dx:${hacia * 40}px">
        <div class="guia-escena" data-escena></div>
        <div class="guia-texto">
          <h2 tabindex="-1">${t.titulo}</h2>
          <ol class="guia-pasos">${t.pasos.map(([s, titulo, texto], i) => html`<li><button type="button" data-paso="${i}"><b>${titulo}</b><span>${texto}</span></button></li>`)}</ol>
          ${t.notas && html`<div class="guia-notas"><h3>También conviene saber</h3>${t.notas.map(([titulo, texto]) => html`<p><b>${titulo}</b>${texto}</p>`)}</div>`}
        </div>
      </div>
      <footer class="guia-pie">
        ${antes && html`<button type="button" class="boton-icono" data-tema="${antes.id}" data-hacia="-1" aria-label="Anterior: ${antes.titulo}">${icono('atras')}</button>`}
        ${despues ? html`<button type="button" class="boton principal" data-tema="${despues.id}" data-visto><span><small>Siguiente</small>${despues.titulo}</span>${icono('siguiente')}</button>`
          : html`<button type="button" class="boton principal" data-indice data-visto>Terminar el recorrido${icono('hecho')}</button>`}
      </footer>`.toString();
    fluir(null);
    d.querySelector('h2').focus({ preventScroll: true });

    const caja = d.querySelector('[data-escena]');
    let dibujo;
    try {
      const [fichero, funcion] = t.escena;
      dibujo = (await import(`./guia/${fichero}`))[funcion]();
    } catch (e) { console.error(e); dibujo = vacio('No se ha podido abrir la animación', 'Comprueba tu conexión. Los pasos los tienes aquí debajo.'); }
    if (mio !== turno || !d.open) return; // ya se ha pasado a otro tema
    caja.innerHTML = html`${dibujo}<button type="button" class="guia-pausa" data-pausa></button>`.toString();
    svg = caja.querySelector('.escena-svg');
    if (!svg) { caja.querySelector('[data-pausa]').remove(); darPorVisto(t.id); return; }
    montarEscenas(caja);
    pintarPausa();
    if (quieto.matches) darPorVisto(t.id);
    // Los pasos siguen a la animación, que se repite cada `dura` segundos.
    const dura = parseFloat(svg.querySelector('[dur]').getAttribute('dur')), pasos = [...d.querySelectorAll('[data-paso]')];
    let elegido = -1;
    const seguir = () => {
      const s = svg.getCurrentTime() % dura, k = Math.max(0, t.pasos.findLastIndex(([desde]) => desde <= s));
      const [desde] = t.pasos[k], hasta = t.pasos[k + 1]?.[0] ?? dura;
      pasos[k].style.setProperty('--p', Math.min(1, (s - desde) / (hasta - desde)).toFixed(3));
      if (k === elegido) return;
      elegido = k;
      pasos.forEach((b, i) => (i === k ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
      if (k === pasos.length - 1) darPorVisto(t.id);
    };
    seguir();
    reloj = setInterval(seguir, 100);
  }

  function pintarPausa() {
    const b = d.querySelector('[data-pausa]'), parada = svg.animationsPaused();
    b.setAttribute('aria-label', parada ? 'Seguir con la animación' : 'Parar la animación');
    b.innerHTML = html`<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${parada ? SEGUIR : PAUSA}"/></svg>`.toString();
  }

  // ---- Manejo ------------------------------------------------------------------------
  d.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.visto !== undefined) darPorVisto(actual.id);
    if (b.dataset.cerrar !== undefined) d.close();
    else if (b.dataset.atras !== undefined) { d.close(); setTimeout(atras); }
    else if (b.dataset.indice !== undefined) volver();
    else if (b.dataset.tema) verTema(b.dataset.tema, Number(b.dataset.hacia ?? 1));
    else if (b.dataset.paso && svg) svg.setCurrentTime(actual.pasos[b.dataset.paso][0] + (quieto.matches ? 1 : .02));
    else if (b.dataset.pausa !== undefined) {
      if (svg.animationsPaused()) svg.unpauseAnimations(); else svg.pauseAnimations();
      pintarPausa();
    }
  });
  /** Al índice, dejando a la vista el tema del que se viene. */
  function volver() {
    const { id: de } = actual;
    verIndice();
    d.querySelector(`.guia-grupo [data-tema="${de}"]`)?.scrollIntoView({ block: 'center' });
  }
  const mover = hacia => {
    const n = temas.findIndex(t => t.id === actual?.id), otro = n >= 0 && temas[n + hacia];
    if (!otro) return;
    if (hacia > 0) darPorVisto(actual.id);
    verTema(otro.id, hacia);
  };
  d.addEventListener('keydown', e => {
    const hacia = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (hacia) mover(hacia);
  });
  let toque = null;
  d.addEventListener('touchstart', e => { toque = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  d.addEventListener('touchend', e => {
    if (!toque) return;
    const x = e.changedTouches[0].clientX - toque.clientX, y = e.changedTouches[0].clientY - toque.clientY;
    toque = null;
    if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(y) * 2) mover(x < 0 ? 1 : -1);
  }, { passive: true });
  // El botón de volver del móvil lleva primero al índice y después cierra.
  d.addEventListener('cancel', e => { if (actual && e.cancelable) { e.preventDefault(); volver(); } });
  d.addEventListener('close', () => {
    turno++;
    parar();
    d.remove();
    fluir(document.querySelector('#vista [data-fluido]'));
  });

  d.showModal();
  if (id) verTema(id); else verIndice();
}
