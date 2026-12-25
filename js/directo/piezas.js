// Las piezas del partido en directo que salen en más de una pantalla: el botón «Seguir en directo», el marcador, el minuto a minuto y la crónica.
import { DIRECTO } from '../config.js';
import { estado, config } from '../datos.js';
import { html, icono, plural } from '../ui.js';
import { equipos, etiquetaPartido, nombreEquipo, listaLarga } from '../vistas/comunes.js';
import { enJuego, recienAcabado, conMarcador, textoReloj, avance, directoDe, partidoVivo } from '../directo.js';
import { momentos, goleadores, cronica } from './momentos.js';
import { listos } from './estilos.js';

await listos;
const T = DIRECTO.textos;

/** El punto que late. */
export const punto = html`<i class="dv-punto" aria-hidden="true"></i>`;
/** «En directo · 34′» */
export const enVivo = p => html`<span class="dv-vivo">${punto}${T.vivo} · <b data-pd-reloj="${p.id}">${textoReloj(p.id)}</b></span>`;
/** Los dos equipos en el orden del partido: [{ nombre, goles, escudo, nuestro }]. */
export function lados(p) {
  const url = x => estado.clasificacion.find(f => f.rffm_equipo === x && f.escudo_url)?.escudo_url, casa = p.local_visitante === 'LOCAL';
  return equipos(p).map(([nombre, goles], i) => { const nuestro = casa === (i === 0); return { nombre, goles, nuestro, escudo: url(nuestro ? config()?.rffm_equipo : p.rffm_rival) }; });
}
const escudo = e => html`<span class="escudo dv-escudo" aria-hidden="true">${e.nombre.charAt(0)}${e.escudo && html`<img src="${e.escudo}" alt="" decoding="async" referrerpolicy="no-referrer">`}</span>`;
/** «1-0», en el orden del partido. */
export const resultadoVivo = p => { const [a, b] = lados(conMarcador(p)); return `${a.goles}-${b.goles}`; };

/** El marcador grande, con su reloj, lo que va de partido y quién ha marcado. Para la pantalla de seguirlo. */
export function cartelDirecto(p) {
  const vivo = enJuego(p), jugado = p.estado === 'JUGADO', d = directoDe(p.id), [a, b] = lados(jugado ? p : conMarcador(p)), g = goleadores(p), hay = jugado || !!d;
  const marcas = d ? momentos(p).filter(m => m.minuto != null && !m.menor && m.tipo !== 'cambio') : [];
  const de = e => (e.nuestro ? g.nuestros : g.suyos);
  return html`<header class="dv-cartel ${vivo && 'vivo'}"><span class="luz" data-fluido></span>
    <p class="dv-arriba"><span>${etiquetaPartido(p)}</span>${vivo ? html`<span class="dv-vivo">${punto}${T.vivo}</span>` : html`<span>${hay ? T.fases.FINAL : 'Por jugar'}</span>`}</p>
    <h1 class="dv-duelo" aria-label="${a.nombre} ${hay ? a.goles : ''}, ${b.nombre} ${hay ? b.goles : ''}"><span>${escudo(a)}<b>${a.nombre}</b></span>
      <strong class="dv-tanteo">${hay ? html`<i>${a.goles}</i><s>-</s><i>${b.goles}</i>` : 'vs'}</strong><span>${escudo(b)}<b>${b.nombre}</b></span></h1>
    ${d && html`<p class="dv-reloj" data-pd-reloj="${p.id}">${textoReloj(p.id)}</p>
      <div class="dv-barra" data-pd-avance="${p.id}" style="--avance:${avance(p.id).toFixed(4)}" aria-hidden="true"><i></i><s></s>${marcas.map(m => html`<b class="${m.gol ? (m.nuestro ? 'gol' : 'gol suyo') : m.tipo === 'amarillas' ? 'amarilla' : 'roja'}" style="left:${Math.min(100, m.minuto / (d.parte * 2) * 100).toFixed(1)}%"></b>`)}</div>`}
    ${(g.nuestros.length > 0 || g.suyos.length > 0) && html`<div class="dv-goles">${[a, b].map(e => html`<ul>${de(e).map(x => html`<li>${x}</li>`)}</ul>`)}</div>`}
  </header>`;
}

const dibujo = c => (c.tarjeta ? html`<i class="tarjeta ${c.tarjeta}"></i>` : icono(c.icono));
/** Una línea del minuto a minuto. En los goles, el marcador en el orden del partido. */
export function lineaMomento(m, p) {
  if (m.tipo === 'hito') return html`<li class="dv-hito" data-m="${m.clave}"><span>${m.texto}</span></li>`;
  const c = DIRECTO.sucesos[m.tipo], [f, r] = m.marcador ?? [];
  return html`<li class="dv-momento ${m.gol && 'gol'} ${m.gol && !m.nuestro && 'suyo'} ${m.menor && 'menor'}" data-m="${m.clave}">
    <b class="dv-min">${m.cuando || '–'}</b><span class="dv-dibujo">${dibujo(c)}</span>
    <span class="dv-que"><strong>${m.texto}</strong>${m.detalle && html`<small>${m.detalle}</small>`}</span>
    ${m.gol && html`<b class="dv-queda">${p.local_visitante === 'LOCAL' ? `${f}-${r}` : `${r}-${f}`}</b>`}</li>`;
}

/** El acceso destacado para seguir el partido, mientras se juega. Al terminar y hasta que llegue el resultado, lleva a cómo fue. */
export function seguir(p) {
  if (!enJuego(p) && !recienAcabado(p)) return '';
  const vivo = enJuego(p);
  return html`<a class="dv-seguir ${vivo && 'vivo'}" href="#/partido/${p.id}/directo"><span class="dv-seguir-punto">${vivo ? punto : icono('silbato')}</span>
    <span><strong>${vivo ? T.seguir[0] : T.pestanas.minuto}</strong><small>${vivo ? T.seguir[1] : T.provisional}</small></span>${icono('siguiente')}</a>`;
}

/** La tarjeta de Inicio mientras se juega: ocupa el sitio del próximo partido. Entera, es el botón de seguirlo. */
export function tarjetaVivo(clase = 'cartel') {
  const p = partidoVivo();
  if (!p) return '';
  const [a, b] = lados(conMarcador(p)), ultimo = momentos(p).filter(m => m.minuto != null && !m.menor).at(-1);
  return html`<section class="${clase} dv-tarjeta"><span class="luz" data-fluido></span>
    <a class="dv-tarjeta-enlace" href="#/partido/${p.id}/directo" aria-label="${T.seguir[0]}: ${nombreEquipo(p.rival)}"></a>
    <p class="dv-arriba">${enVivo(p)}<span>${etiquetaPartido(p)}</span></p>
    <div class="dv-duelo"><span>${escudo(a)}<b>${a.nombre}</b></span><strong class="dv-tanteo"><i>${a.goles}</i><s>-</s><i>${b.goles}</i></strong><span>${escudo(b)}<b>${b.nombre}</b></span></div>
    <div class="dv-barra" data-pd-avance="${p.id}" style="--avance:${avance(p.id).toFixed(4)}" aria-hidden="true"><i></i><s></s></div>
    <p class="dv-ultimo">${ultimo ? html`<b>${ultimo.cuando}</b> ${ultimo.texto}` : T.sinNadaAun}</p>
    <span class="dv-boton">${punto}${T.seguir[0]}${icono('siguiente')}</span></section>`;
}

/** La crónica: una frase y, por orden, los goles, los cambios y las tarjetas. Vale también para los partidos ya jugados, con lo del acta. */
const VISIBLES = 6;
export function verCronica(p) {
  const c = cronica(p);
  if (!c) return '';
  const lista = xs => html`<ol class="dv-lista corta">${xs.map(m => lineaMomento(m, p))}</ol>`, n = c.momentos.length;
  return html`<p class="dv-frase">${c.frase}</p>${n > VISIBLES + 1
    ? listaLarga({ clave: `cronica-${p.id}`, primeros: lista(c.momentos.slice(0, VISIBLES)), resto: lista(c.momentos.slice(VISIBLES)), texto: `Ver ${plural(n - VISIBLES, 'momento')} más` })
    : n > 0 && lista(c.momentos)}${recienAcabado(p) && html`<p class="nota">${T.provisional}.</p>`}`;
}
