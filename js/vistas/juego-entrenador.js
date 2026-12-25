// El entrenador eres tú: el once que va a sacar el míster en el próximo partido. Lo común de las apuestas, en js/juegos/apuesta.js.
import { listos } from '../juegos/estilos.js';
import { JUEGOS } from '../config.js';
import { jugador, partido } from '../datos.js';
import { html, icono, aliasCorto, fichas, segmentos } from '../ui.js';
import { DEMARCACION } from '../calculos.js';
import * as E from '../juegos/entrenador.js';
import { liga, partidoLiga } from '../juegos/liga.js';
import { vistaApuesta } from '../juegos/apuesta.js';
import { campoCon, lienzo, vestido } from '../juegos/campo.js';
import { caras } from '../juegos/piezas.js';

await listos;
const X = JUEGOS.entrenador.textos;
let sitio = null, nuevo = '', cual = 'suyo'; // `sitio`: el que se está eligiendo; null, ninguno. `cual`: en el resultado, 'suyo' o 'mister'
const enCaps = n => (n ? n[0].toLowerCase() + n.slice(1) : '');
const delPartido = () => partidoLiga('entrenador')?.p;

/** El campo mientras se elige. */
function campo(o) {
  const l = E.todos(), p = delPartido();
  return lienzo(p, E.sitios(o.formacion).map((h, i) => { const x = l.get(o.puestos[i]);
    return html`<button type="button" class="ju-puesto ${!x && 'libre'} ${nuevo === `p${i}` && 'estrena'}" style="left:${h.x}%;top:${h.y}%;--i:${i}" data-accion="ju-sitio" data-i="${i}" aria-pressed="${String(i === sitio)}" aria-label="${DEMARCACION[h.sitio][0]}: ${x ? aliasCorto(x.jugador) : 'sin elegir'}">${x ? vestido(x, p, o.capitan === x.id) : html`<b>${icono('mas')}</b><span>${h.sitio}</span>`}</button>`; }));
}
function elegir(o) {
  const hs = E.sitios(o.formacion), l = E.elegibles();
  if (sitio == null && o.puestos.includes(null)) sitio = o.puestos.indexOf(null);
  if (sitio != null) {
    const h = hs[sitio], actual = o.puestos[sitio], dentro = new Set(o.puestos.filter(id => id && id !== actual));
    const orden = l.filter(x => !dentro.has(x.id) && E.encaje(h, x.jugador) < 1e3).map((x, i) => [x, E.encaje(h, x.jugador), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([x]) => x);
    return html`<section class="ju-elegir"><header><h2>${X.elige.replace('{p}', enCaps(DEMARCACION[h.sitio][0]))}</h2>${actual && html`<button type="button" class="boton mini" data-accion="ju-quitar">Quitar</button>`}</header>
      ${caras(orden, { accion: 'ju-pon', elegido: actual, nota: x => (DEMARCACION[x.jugador.posicion_detalle] ? x.jugador.posicion_detalle : x.jugador.posicion ?? '') })}</section>`;
  }
  return html`<section class="ju-elegir"><header>${o.capitan ? html`<button type="button" class="boton principal ancho" data-accion="ju-guardar">${JUEGOS.jornada.textos.guardar}</button>` : html`<h2>${X.capitan}</h2>`}</header>
    ${caras(o.puestos.map(id => l.find(x => x.id === id)), { accion: 'ju-capitan', elegido: o.capitan })}</section>`;
}
const reglas = () => { const r = liga().reglas.once; return X.reglas.replace('{j}', r.jugador).replace('{c}', r.capitan); };

export default vistaApuesta('entrenador', {
  alEntrar() { sitio = null; nuevo = ''; cual = 'suyo'; },
  alEditar(o) { sitio = o.puestos.includes(null) ? o.puestos.indexOf(null) : null; },
  alVer() { cual = 'suyo'; },
  vacia: () => E.once(null),
  abrir: mio => mio && E.once(mio),
  lista: o => !o.puestos.includes(null) && !!o.capitan,
  entrada: (d, o) => html`<section class="ju-entrada">${lienzo(delPartido(), E.sitios(o.formacion).map((h, i) => { const x = E.todos().get(o.puestos[i]); return html`<span class="ju-puesto ${!x && 'libre'}" style="left:${h.x}%;top:${h.y}%">${x ? vestido(x, delPartido(), o.capitan === x.id) : html`<b>?</b>`}</span>`; }))}
    <div><p>${reglas()}</p><button type="button" class="boton principal ancho" data-accion="ju-editar">${o.puestos.some(Boolean) ? X.seguir : X.empezar}${icono('siguiente')}</button></div></section>`,
  editor: o => html`<div class="ju-dos">${fichas('ju-formacion', E.FORMACIONES.map(f => [f, f]), o.formacion, 'Formación')}${campo(o)}</div>${elegir(o)}`,
  enviar(o) { E.guardar(o); return ['guardar_once', { p_formacion: o.formacion, p_puestos: o.puestos, p_capitan: o.capitan }, { formacion: o.formacion, puestos: o.puestos, capitan: o.capitan }]; },
  resumen: (o, d, p) => campoCon(E.colocado(o), p),
  titular: (t, r) => [E.notaDe(t.puntos), t.aciertos, `/${r.once.length}`],
  detalle: (t, r) => `${t.aciertos} de ${r.once.length}${r.capitan && t.capitan === r.capitan ? X.conCapitan : ''}`,
  resultado(r, t) {
    const p = partido(r.partido_id), once = new Set(r.once), dentro = new Set(t.puestos), faltan = r.once.filter(id => !dentro.has(id) && jugador(id)), n = aliasCorto(jugador(t.jugador_id));
    return html`<div class="ju-onces">${segmentos('ju-cual', [['suyo', X.deOtro.replace('{n}', n)], ['mister', X.mister]], cual, 'Once')}
      ${cual === 'mister' ? campoCon(E.delMister(r), p, new Set(t.puestos)) : campoCon(E.colocado(t), p, once)}</div>
      <p class="ju-nota ju-del-capitan">${r.capitan ? html`${icono(t.capitan === r.capitan ? 'hecho' : 'cerrar')}${t.capitan === r.capitan ? X.capitanBien : X.capitanMal}: ${aliasCorto(jugador(r.capitan))}` : html`${icono('reloj')}${X.capitanEspera}`}</p>
      ${faltan.length > 0 && html`<section class="ju-faltan"><h3>${X.faltan}</h3>${caras(faltan.map(id => ({ id, jugador: jugador(id) })))}</section>`}`;
  },
  montar() { nuevo = ''; },
  acciones: ({ leer, cambiar }) => { const guardar = () => { E.guardar(leer()); cambiar(); return 'repintar'; }; return {
    'ju-cual'(b) { cual = b.dataset.valor; return 'repintar'; },
    'ju-formacion'(b) { E.cambiarFormacion(leer(), b.dataset.valor); sitio = null; return guardar(); },
    'ju-sitio'(b) { const i = Number(b.dataset.i); sitio = i === sitio && !leer().puestos.includes(null) ? null : i; return 'repintar'; },
    'ju-pon'(b) {
      const o = leer();
      if (sitio == null) return;
      if (o.capitan === o.puestos[sitio]) o.capitan = null;
      o.puestos[sitio] = b.dataset.id;
      nuevo = `p${sitio}`;
      sitio = [...o.puestos.keys()].map(k => (sitio + 1 + k) % 11).find(k => !o.puestos[k]) ?? null;
      return guardar();
    },
    'ju-quitar'() { const o = leer(); if (o.capitan === o.puestos[sitio]) o.capitan = null; o.puestos[sitio] = null; return guardar(); },
    'ju-capitan'(b) { leer().capitan = b.dataset.id; return guardar(); },
  }; },
});
