// Lo que ven los gestores: la lista de jugadores con su nota y el detalle de cada uno. Lo usan el móvil y la pantalla grande.
// V es el vestuario, T el cuerpo técnico (solo si han valorado bastantes) e Y quien mira, si es del cuerpo técnico.
import { VALORACIONES } from '../config.js';
import { jugador, partido } from '../datos.js';
import { DEMARCACION, demarcacion, porPlantilla } from '../calculos.js';
import { html, icono, avatar, alias, dia, vacio, mensaje, plural, fichas } from '../ui.js';
import { nombreEquipo } from '../vistas/comunes.js';
import { pliegue, flecha } from '../inteligencia/piezas.js';
import { cargarTodo, resultados, puntua, falloAlLeer, lector, partidosValorados, criteriosDe, notaEn, notaDe, votosDe, tendencia, ponerNota } from './datos.js';
import { hasta } from './inicio.js';
import { poner, criterio, privacidad } from './piezas.js';

const TODA = 'temporada', RUTA = 'estadisticas/valoraciones';
let filtro = TODA, orden = 'puesto', curva = null; // curva: el criterio que se dibuja; null, la nota
export const nota = n => (n == null ? '–' : n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const jornada = p => (p.jornada ? `J${p.jornada}` : dia(p.fecha));

/** Lo que se está mirando: un partido o la temporada. { lista, uno, ids, cerrados } */
export function ambito() {
  const lista = partidosValorados(), uno = lista.find(x => x.id === filtro) ?? null;
  return { lista, uno, ids: new Set((uno ? [uno] : lista).map(x => x.id)) };
}
export const verPartido = id => { filtro = id; };
/** Los jugadores que han jugado algún partido de los que se miran, con sus notas. */
export function filas({ lista, uno, ids }) {
  const porteros = new Map();
  for (const x of uno ? [uno] : lista) for (const q of x.jugaron) porteros.set(q.id, q.portero);
  const r = [...porteros].map(([id, portero]) => {
    const cs = criteriosDe(portero);
    return { id, j: jugador(id), portero, cs, V: notaDe(id, 'V', cs, ids), T: notaDe(id, 'T', cs, ids), Y: notaDe(id, 'Y', cs, ids), votos: votosDe(id, ids),
      puestas: cs.filter(c => notaEn(id, 'Y', c, ids) != null).length, partidos: (uno ? [uno] : lista).filter(x => x.jugaron.some(q => q.id === id)).length, va: uno ? null : tendencia(id, cs) };
  }).filter(f => f.j).sort((a, b) => porPlantilla(a.j, b.j));
  return orden === 'nota' ? r.sort((a, b) => (b.V ?? -1) - (a.V ?? -1)) : r;
}
export const ordenElegido = () => orden;

/** Lo que se pinta cuando no hay nada que enseñar; null si hay valoraciones. */
export function sinNada() {
  cargarTodo();
  if (!lector()) return vacio('Solo para gestores', 'Entra con tu usuario desde el botón de arriba para ver esta parte.');
  if (!resultados()) return falloAlLeer() ? vacio('No se han podido leer', falloAlLeer()) : html`<div class="cargando" aria-busy="true"><i></i><i></i></div>`;
  return partidosValorados().length ? null : html`${vacio('Aún no hay valoraciones', 'Se abren solas cuando acaba un partido y se sabe quién ha jugado.')}${explicacion()}`;
}
export const elegirPartido = ({ lista, uno }) => fichas('vl-partido', [[TODA, 'Temporada'], ...lista.map(x => [x.id, `${jornada(x.p)} · ${nombreEquipo(x.p.rival)}`])], uno?.id ?? TODA, 'Partido');
/** Cómo va el partido que se mira o, viendo la temporada, el que está abierto. */
export function marcha({ lista, uno }) {
  const x = uno ?? lista.find(y => y.abierto);
  if (!x) return '';
  const dentro = html`${icono(x.abierto ? 'reloj' : 'hecho')}<span><strong>Han valorado ${x.han} de ${x.pueden}</strong><small>${uno ? '' : `${nombreEquipo(x.p.rival)}, `}${x.abierto ? `${uno ? 'Abierto' : 'abierto'} ${hasta(x.cierra)}` : 'Cerrado'}</small></span>`;
  return uno ? html`<p class="vl-marcha">${dentro}</p>` : html`<button type="button" class="vl-marcha" data-accion="vl-partido" data-valor="${x.id}">${dentro}<b>${puntua() ? VALORACIONES.tarjeta.boton : 'Ver'}</b></button>`;
}
export const explicacion = () => {
  const r = resultados();
  return html`<div class="vl-pie">${pliegue('vl-calculo', html`<p>Cada jugador valora a unos pocos compañeros que le tocan al empezar. La nota del vestuario es la media de sus criterios, del 1 al ${r.nota}.</p>
    <p>Una media solo sale con ${r.minimo} notas o más y con el partido cerrado: si se viera cambiar con cada voto, se sabría quién lo ha puesto.</p><p>En la temporada, cada partido pesa según cuántos han votado.</p>`)}${pliegue('vl-privado', privacidad(), 'Qué sabe quien valora')}</div>`;
};

/** La evolución: una columna por partido, con el vestuario en línea y las notas propias en puntos. */
function evolucion(f, lista) {
  const max = resultados().nota, c = curva && f.cs.includes(curva) ? curva : null, xs = lista.filter(x => x.jugaron.some(q => q.id === f.id)).slice(0, VALORACIONES.curva).reverse();
  const en = (x, q) => (c ? notaEn(f.id, q, c, new Set([x.id])) : notaDe(f.id, q, f.cs, new Set([x.id])));
  const ps = xs.map(x => ({ x, V: en(x, 'V'), T: en(x, 'T'), Y: en(x, 'Y') })), n = ps.length, px = i => (i + .5) / n * 100, py = v => 100 - (v - 1) / (max - 1) * 100;
  const con = ps.map((p, i) => [p, i]).filter(([p]) => p.V != null);
  if (!ps.some(p => p.V != null || p.Y != null || p.T != null)) return '';
  const fila = (k, t) => ps.some(p => p[k] != null) && html`<tr class="vl-${k}"><th scope="row"><i></i>${t}</th>${ps.map(p => html`<td>${nota(p[k])}</td>`)}</tr>`;
  return html`<section class="vl-evolucion"><header><h3>Partido a partido</h3></header>${fichas('vl-curva', [['', 'Nota'], ...f.cs.map(k => [k, criterio(k)[0]])], c ?? '', 'Qué se dibuja')}
    <div class="vl-grafica" style="--n:${n}"><div class="vl-lienzo" aria-hidden="true">${Array.from({ length: max }, (_, i) => html`<s style="top:${py(i + 1)}%"><small>${i + 1}</small></s>`)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${con.map(([p, i]) => `${px(i)},${py(p.V)}`).join(' ')}"/></svg>
      ${ps.map((p, i) => ['V', 'T', 'Y'].filter(k => p[k] != null).map(k => html`<i class="vl-${k}" style="left:${px(i)}%;top:${py(p[k])}%"></i>`))}</div>
    <table><thead><tr><td></td>${ps.map(p => html`<th scope="col" title="${nombreEquipo(p.x.p.rival)}">${jornada(p.x.p)}</th>`)}</tr></thead><tbody>${fila('V', 'Vestuario')}${fila('T', 'Técnicos')}${fila('Y', 'Tú')}</tbody></table></div></section>`;
}
/** Todo lo de un jugador. En un partido abierto, para ponerle sus notas. */
export function detalle(id, a = ambito(), { conCabeza = true } = {}) {
  const f = filas(a).find(x => x.id === id) ?? null, max = resultados().nota;
  if (!f) return conCabeza ? vacio(jugador(id) ? alias(jugador(id)) : 'Sin notas', a.uno ? 'No jugó este partido.' : 'Todavía no ha jugado ningún partido con valoraciones.') : html`<p class="nota">Todavía no ha jugado ningún partido con valoraciones.</p>`;
  const lista = filas(a), sig = lista[lista.findIndex(x => x.id === id) + 1], abierto = a.uno?.abierto, conT = f.T != null, sube = VALORACIONES.ultimos;
  const cabeza = html`<header class="vl-quien">${conCabeza && html`${avatar(f.j, 'vl-foto')}<div><h2><a href="#/jugador/${id}">${alias(f.j)}</a></h2><p>${DEMARCACION[f.j.posicion_detalle] ? demarcacion(f.j) : ''}</p></div>`}</header>`;
  const cifras = html`<dl class="vl-cifras"><div class="vl-V"><dt>Vestuario</dt><dd>${abierto ? html`<small>Al cerrar</small>` : nota(f.V)}</dd></div>${conT && html`<div class="vl-T"><dt>Técnicos</dt><dd>${nota(f.T)}</dd></div>`}${puntua() && html`<div class="vl-Y"><dt>Tú</dt><dd>${nota(f.Y)}</dd></div>`}</dl>`;
  if (abierto && !puntua()) return html`<div class="vl-detalle">${cabeza}${cifras}<p class="nota">Su media sale al cerrarse, ${hasta(a.uno.cierra).replace('hasta ', '')}.</p></div>`;
  if (abierto) return html`<div class="vl-detalle">${cabeza}${cifras}<div class="vl-poner">${f.cs.map(c => poner({ c, id, nota: notaEn(id, 'Y', c, a.ids), accion: 'vl-mia', max }))}</div>
    <p class="nota">Se guardan al tocarlas y puedes cambiarlas hasta que se cierre.</p>${sig && html`<a class="conv-once vl-siguiente" href="#/${RUTA}/jugador/${sig.id}">${avatar(sig.j)}<span><strong>${alias(sig.j)}</strong><small>El siguiente</small></span>${icono('siguiente')}</a>`}</div>`;
  const ancho = v => `${Math.max(0, (v - 1) / (max - 1) * 100)}%`;
  return html`<div class="vl-detalle">${cabeza}${cifras}
    ${f.va != null && html`<p class="vl-va">${flecha(f.va, f.va)}<span>${f.va > 0 ? 'Sube' : f.va < 0 ? 'Baja' : 'Se mantiene'} en los últimos ${sube} partidos</span></p>`}
    ${f.V == null && html`<p class="nota">${f.votos ? `Solo ${plural(f.votos, 'compañero le ha', 'compañeros le han')} valorado. Hacen falta ${resultados().minimo}.` : 'Ningún compañero le ha valorado.'}</p>`}
    <ul class="vl-barras">${f.cs.map(c => { const V = notaEn(id, 'V', c, a.ids), T = notaEn(id, 'T', c, a.ids), Y = notaEn(id, 'Y', c, a.ids); return html`<li><span>${criterio(c)[0]}</span><span class="vl-pista">${V != null && html`<i style="width:${ancho(V)}"></i>`}${T != null && html`<b class="vl-T" style="left:${ancho(T)}"></b>`}${Y != null && html`<b class="vl-Y" style="left:${ancho(Y)}"></b>`}</span><strong>${nota(V)}</strong>${conT && html`<small class="vl-T">${nota(T)}</small>`}${puntua() && html`<small class="vl-Y">${nota(Y)}</small>`}</li>`; })}</ul>
    ${!a.uno && evolucion(f, a.lista.filter(x => !x.abierto))}</div>`;
}

export const accionesValoraciones = {
  'vl-partido'(b) { filtro = b.dataset.valor; if (/\/partido\//.test(location.hash)) history.replaceState(history.state, '', `#/${RUTA}`); return 'repintar'; },
  'vl-orden'(b) { orden = b.dataset.valor; return 'repintar'; },
  'vl-curva'(b) { curva = b.dataset.valor || null; return 'repintar'; },
  async 'vl-mia'(b) {
    const { id, criterio: c } = b.dataset, x = ambito().uno, n = Number(b.dataset.valor);
    if (!x?.abierto || !partido(x.id)) { mensaje('Ya no se puede valorar este partido.', { error: true }); return 'repintar'; }
    await ponerNota(x.id, id, c, notaEn(id, 'Y', c, new Set([x.id])) === n ? null : n);
  },
};
