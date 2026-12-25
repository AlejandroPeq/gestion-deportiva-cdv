// El entrenador eres tú: haz tu once y compáralo con el del míster. Las reglas están en js/juegos/entrenador.js.
import { listos } from '../juegos/estilos.js';
import { JUEGOS, ROPA } from '../config.js';
import { html, icono, avatar, aliasCorto, fichas } from '../ui.js';
import { numero } from '../ropa/dibujos.js';
import { DEMARCACION, demarcacion, esPortero } from '../calculos.js';
import { hayDatos } from '../juegos/base.js';
import * as E from '../juegos/entrenador.js';
import { cabeza, aunNo, caras, botones, contar, fiesta } from '../juegos/piezas.js';

await listos;
const { textos: X, camisetas } = JUEGOS.entrenador, T = JUEGOS.textos;
let o = null, sitio = 0, nuevo = ''; // `sitio`: el que se está eligiendo; null, ninguno

const camiseta = x => { const portero = esPortero(x.jugador), prenda = ROPA.prendas[portero ? camisetas.portero : camisetas.jugador];
  return html`<svg class="ju-camiseta" viewBox="0 0 200 200" aria-hidden="true"><image href="${prenda.espalda ?? prenda.imagen}" width="200" height="200"/>${x.dorsal != null && numero(x.dorsal, { ...(prenda.dorsal ?? camisetas.dorsalPortero), escudo: false })}</svg>`; };
const enCaps = n => (n ? n[0].toLowerCase() + n.slice(1) : '');
/** El campo con su once. `r`: ya comparado con el del míster. */
function campo(r) {
  const l = new Map(E.elegibles().map(x => [x.id, x]));
  return html`<div class="ju-campo ${r && 'comparado'}"><svg class="ju-lineas" viewBox="0 0 68 88" aria-hidden="true"><path d="M2 2h64v84H2zM2 44h64M34 53a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 2v13h38V2M25 2v5h18V2M15 86V73h38v13M25 86v-5h18v5"/></svg>
    ${E.sitios(o.formacion).map((h, i) => { const x = l.get(o.puestos[i]), estilo = html`style="left:${h.x}%;top:${h.y}%;--i:${i}"`;
      const dentro = x ? html`${camiseta(x)}<span>${aliasCorto(x.jugador)}</span>${o.capitan === x.id && html`<i class="ju-capitan" title="Capitán">C</i>`}${r?.coinciden.has(x.id) && html`<i class="ju-si">${icono('hecho')}</i>`}`
        : html`<b>${icono('mas')}</b><span>${h.sitio}</span>`;
      return r ? html`<span class="ju-puesto ${r.coinciden.has(x.id) ? 'si' : 'no'}" ${estilo}>${dentro}</span>`
        : html`<button type="button" class="ju-puesto ${!x && 'libre'} ${nuevo === `p${i}` && 'estrena'}" ${estilo} data-accion="ju-sitio" data-i="${i}" aria-pressed="${String(i === sitio)}" aria-label="${DEMARCACION[h.sitio][0]}: ${x ? aliasCorto(x.jugador) : 'sin elegir'}">${dentro}</button>`; })}</div>`;
}
function elegir() {
  const hs = E.sitios(o.formacion), lleno = !o.puestos.includes(null), l = E.elegibles();
  if (sitio == null && !lleno) sitio = o.puestos.indexOf(null);
  if (sitio != null) {
    const h = hs[sitio], actual = o.puestos[sitio], dentro = new Set(o.puestos.filter(id => id && id !== actual));
    const orden = l.filter(x => !dentro.has(x.id) && E.encaje(h, x.jugador) < 1e3).map((x, i) => [x, E.encaje(h, x.jugador), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([x]) => x);
    return html`<section class="ju-elegir"><header><h2>${X.elige.replace('{p}', enCaps(DEMARCACION[h.sitio][0]))}</h2>${actual && html`<button type="button" class="boton mini" data-accion="ju-quitar">Quitar</button>`}</header>
      ${caras(orden, { accion: 'ju-pon', elegido: actual, nota: x => (DEMARCACION[x.jugador.posicion_detalle] ? x.jugador.posicion_detalle : x.jugador.posicion ?? '') })}</section>`;
  }
  const suyos = o.puestos.map(id => l.find(x => x.id === id));
  return html`<section class="ju-elegir"><header>${o.capitan ? html`<button type="button" class="boton principal ancho" data-accion="ju-comparar">${X.comparar}${icono('siguiente')}</button>` : html`<h2>${X.capitan}</h2>`}</header>
    ${caras(suyos, { accion: 'ju-capitan', elegido: o.capitan })}</section>`;
}
function resultado() {
  const r = E.resultado(o), n = r.coinciden.size, l = new Map(E.elegibles().map(x => [x.id, x])), suCapitan = r.m.capitanes.map(id => l.get(id)).filter(Boolean);
  const fila = (x, texto) => html`<li>${avatar(x.jugador)}<span class="cuerpo"><strong>${aliasCorto(x.jugador)}</strong><small>${texto}</small></span><b>${x.titular}<small>/${r.m.partidos}</small></b></li>`;
  return html`<div class="ju-dos"><section class="ju-total ju-blanco ${nuevo === 'fin' && 'estrena'}"><h2>${E.notaDe(r.puntos)}</h2><strong><span ${nuevo === 'fin' && html`data-hasta="${n}"`}>${n}</span><i>/11</i></strong><span>como el míster · ${r.puntos} puntos</span></section>${campo(r)}</div>
    <div class="ju-lado">${botones(['ju-compartir', T.compartir], [['ju-cambiar', T.cambiar]])}
    <section class="panel ju-mister"><h2>${X.mister}</h2><p class="ju-nota">${X.nota}</p>
      <ul class="ju-filas">
        ${suCapitan.length > 0 && html`<li>${avatar(suCapitan[0].jugador)}<span class="cuerpo"><strong>${suCapitan.map(x => aliasCorto(x.jugador)).join(' o ')}</strong><small>${X.suCapitan}</small></span><i class="ju-sello ${r.capitan ? 'bien' : 'mal'}">${icono(r.capitan ? 'hecho' : 'cerrar')}</i></li>`}
        ${r.apuesta && fila(r.apuesta, X.apuesta)}</ul>
      ${r.faltan.length > 0 && html`<h3>${X.faltan}</h3><ul class="ju-filas">${r.faltan.map(x => fila(x, demarcacion(x.jugador)))}</ul>`}</section></div>`;
}
const guardar = () => E.guardar(o);

export default {
  seccion: 'cuotas',
  titulo: () => JUEGOS.lista.entrenador?.nombre ?? JUEGOS.titulo,
  alEntrar() { o = null; },
  acciones: {
    'ju-formacion'(b) { E.cambiarFormacion(o, b.dataset.valor); sitio = null; guardar(); return 'repintar'; },
    'ju-sitio'(b) { const i = Number(b.dataset.i); sitio = i === sitio && !o.puestos.includes(null) ? null : i; return 'repintar'; },
    'ju-pon'(b) {
      if (sitio == null) return;
      if (o.capitan === o.puestos[sitio]) o.capitan = null;
      o.puestos[sitio] = b.dataset.id;
      nuevo = `p${sitio}`;
      const libre = [...o.puestos.keys()].map(k => (sitio + 1 + k) % 11).find(k => !o.puestos[k]);
      sitio = libre ?? null;
      guardar();
      return 'repintar';
    },
    'ju-quitar'() { if (o.capitan === o.puestos[sitio]) o.capitan = null; o.puestos[sitio] = null; guardar(); return 'repintar'; },
    'ju-capitan'(b) { o.capitan = b.dataset.id; guardar(); return 'repintar'; },
    'ju-comparar'() {
      o.hecho = true; nuevo = 'fin'; guardar();
      scrollTo({ top: 0, behavior: 'smooth' });
      if (E.resultado(o).puntos >= 70) setTimeout(() => fiesta(document.querySelector('.ju-total'), 110), 500);
      return 'repintar';
    },
    'ju-cambiar'() { o.hecho = false; sitio = null; guardar(); scrollTo({ top: 0, behavior: 'smooth' }); return 'repintar'; },
    'ju-compartir': async () => (await import('../juegos/compartir.js')).compartir('entrenador', o),
  },
  montar(el) { el.querySelectorAll('[data-hasta]').forEach(contar); nuevo = ''; },
  pintar() {
    if (!JUEGOS.activo || !hayDatos()) return html`${cabeza('entrenador')}${aunNo()}`;
    if (!o) { o = E.once(); sitio = o.puestos.includes(null) ? o.puestos.indexOf(null) : null; }
    return html`${cabeza('entrenador')}<div class="ju-partida ju-p-once ${o.hecho && 'acabada'}">${o.hecho ? resultado()
      : html`<div class="ju-dos">${fichas('ju-formacion', E.FORMACIONES.map(f => [f, f]), o.formacion, 'Formación')}${campo()}</div>${elegir()}`}</div>`;
  },
};
