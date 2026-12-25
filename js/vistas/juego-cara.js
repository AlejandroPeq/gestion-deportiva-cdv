// Cara a cara: dos jugadores y una pregunta. Las reglas están en js/juegos/cara.js.
import { listos } from '../juegos/estilos.js';
import { JUEGOS } from '../config.js';
import { jugador } from '../datos.js';
import { html, icono, avatar, aliasCorto, imgFoto } from '../ui.js';
import { hayDatos, plantel, hoy, partidaDe } from '../juegos/base.js';
import * as K from '../juegos/cara.js';
import { cargarLiga, subirDiarios } from '../juegos/liga.js';
import { hoyTodos } from '../juegos/apuesta.js';
import { cabeza, aunNo, botones, silueta, contar, fiesta } from '../juegos/piezas.js';

await listos;
const { textos: X, preguntas, compara, puntos: PUNTOS } = JUEGOS.cara, T = JUEGOS.textos;
let p = null, viendo = 0, dicho = false, nuevo = false; // `viendo`: el duelo en pantalla; `dicho`: ya contestado y con la respuesta a la vista

const unidad = (d, n) => preguntas[d.k]?.unidad[n === 1 ? 0 : 1] ?? '';
const marcas = () => html`<ol class="ju-duelos" role="img" aria-label="${K.aciertos(p)} aciertos de ${p.dichos.length}">${p.duelos.map((d, i) => html`<li class="${i < p.dichos.length ? (p.dichos[i] === K.ganador(d) ? 'bien' : 'mal') : i === viendo ? 'va' : ''}"></li>`)}</ol>`;

function lado(d, id, valor) {
  const j = jugador(id), s = plantel().find(x => x.id === id), gana = dicho && id === K.ganador(d), mio = dicho && p.dichos[viendo] === id;
  const dentro = html`<b class="ju-dorsal" aria-hidden="true">${s?.dorsal ?? ''}</b><span class="ju-foto">${j?.foto_url ? imgFoto(j.foto_url, { perezosa: false }) : silueta()}</span>
    <span class="ju-nombre"><strong>${aliasCorto(j)}</strong>${dicho && html`<span class="ju-valor"><b ${nuevo && html`data-hasta="${valor}"`}>${valor}</b> ${unidad(d, valor)}</span>`}</span>
    ${mio && html`<i class="ju-sello ${gana ? 'bien' : 'mal'}">${icono(gana ? 'hecho' : 'cerrar')}</i>`}`;
  return dicho ? html`<div class="ju-rival ${gana ? 'gana' : 'pierde'}">${dentro}</div>` : html`<button type="button" class="ju-rival" data-accion="ju-gana" data-id="${id}" aria-label="${aliasCorto(j)}">${dentro}</button>`;
}
function comparativa(d) {
  const l = plantel(), a = l.find(x => x.id === d.a), b = l.find(x => x.id === d.b);
  return a && b && html`<dl class="ju-compara">${Object.entries(compara).filter(([k]) => k !== d.k).map(([k, t]) => { const tope = Math.max(a[k], b[k], 1);
    return html`<div><dd class="${a[k] > b[k] && 'mas'}">${a[k]}</dd><i style="--v:${a[k] / tope}"></i><dt>${t}</dt><i style="--v:${b[k] / tope}"></i><dd class="${b[k] > a[k] && 'mas'}">${b[k]}</dd></div>`; })}</dl>`;
}
function duelo() {
  const d = p.duelos[viendo], ultimo = viendo === p.duelos.length - 1;
  return html`${marcas()}<div class="ju-duelo ${dicho && 'dicho'} ${nuevo && 'estrena'}"><h2>${preguntas[d.k]?.texto}</h2>
    <div class="ju-frente" aria-live="polite">${lado(d, d.a, d.va)}${lado(d, d.b, d.vb)}<b class="ju-vs" aria-hidden="true">VS</b></div>
    ${dicho ? html`<div class="ju-tras">${comparativa(d)}<button type="button" class="ju-decir" data-accion="ju-sigue"><span>${ultimo ? X.final : X.siguiente}</span>${icono('siguiente')}</button></div>` : ''}</div>`;
}
function final() {
  const n = K.aciertos(p);
  return html`<div class="ju-final ${nuevo && 'estrena'}"><section class="ju-total"><h2>${K.notaDe(p)}</h2><strong><span ${nuevo && html`data-hasta="${n}"`}>${n}</span><i>/${p.duelos.length}</i></strong><span>${n * PUNTOS} puntos</span>${marcas()}</section>
    ${botones(['ju-compartir', T.compartir], [['ju-otra', T.otra]])}
    ${!p.libre && hoyTodos('cara')}
    <ul class="ju-repaso">${p.duelos.map((d, i) => { const g = K.ganador(d), bien = p.dichos[i] === g, [v, w] = g === d.a ? [d.va, d.vb] : [d.vb, d.va], otro = g === d.a ? d.b : d.a;
      return html`<li><i class="ju-sello ${bien ? 'bien' : 'mal'}">${icono(bien ? 'hecho' : 'cerrar')}</i><span class="cuerpo"><small>${preguntas[d.k]?.texto}</small><strong>${aliasCorto(jugador(g))} <b>${v}</b></strong><small>${aliasCorto(jugador(otro))} ${w}</small></span>${avatar(jugador(g))}</li>`; })}</ul></div>`;
}

export default {
  seccion: 'desafios',
  titulo: () => JUEGOS.lista.cara?.nombre ?? JUEGOS.titulo,
  alEntrar() { p = null; cargarLiga(); },
  acciones: {
    'ju-gana'(b) {
      const bien = K.contestar(p, b.dataset.id);
      dicho = nuevo = true;
      if (p.fin && !p.libre) subirDiarios();
      if (bien) setTimeout(() => fiesta(document.querySelector('.ju-rival.gana .ju-nombre'), 40), 450);
      return 'repintar';
    },
    'ju-sigue'() {
      dicho = false;
      viendo++;
      nuevo = true;
      scrollTo({ top: 0, behavior: 'smooth' });
      if (p.fin && K.aciertos(p) === p.duelos.length) setTimeout(() => fiesta(document.querySelector('.ju-total'), 130), 300);
      return 'repintar';
    },
    'ju-otra'() { p = K.libre(); viendo = 0; dicho = false; nuevo = true; scrollTo({ top: 0 }); return 'repintar'; },
    'ju-compartir': async () => (await import('../juegos/compartir.js')).compartir('cara', p),
  },
  montar(el) { el.querySelectorAll('[data-hasta]').forEach(contar); nuevo = false; },
  pintar() {
    if (!JUEGOS.activo || !hayDatos()) return html`${cabeza('cara')}${aunNo()}`;
    if (!p || (!p.libre && p.dia !== hoy()) || (!p.libre && !p.fin && partidaDe('cara')?.subida)) { p = K.deHoy(); viendo = p.dichos.length; dicho = false; }
    if (!p.duelos.length) return html`${cabeza('cara')}${aunNo()}`;
    return html`${cabeza('cara', p.libre)}<div class="ju-partida ju-p-cara">${p.fin && viendo >= p.duelos.length ? final() : duelo()}</div>`;
  },
};
