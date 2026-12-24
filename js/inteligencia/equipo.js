// Inteligencia del equipo: titular, evolución, fortalezas, jugadores determinantes, tendencias y las dos vueltas.
import { INTELIGENCIA as I } from '../config.js';
import { estado, config } from '../datos.js';
import { rutaFicha } from '../calculos.js';
import { html, icono, segmentos, avatar, alias, plural, dia } from '../ui.js';
import { nombreEquipo, tablaLiga, adjudicado, marcaResultado } from '../vistas/comunes.js';
import { nuestros, facetas, balanceFacetas, METRICAS, evolucion, tendencia, minutosEnMarcha, determinantes, vueltas, porDelante, media } from './calculos.js';
import { preparar, finales } from './simular.js';
import { panel, espera, cifra, goles, conSigno, enCampo, bed, flecha, escudo } from './piezas.js';

let metrica = 'puntos', partido = null;
const ORDEN = ['', 'Primeros', 'Segundos', 'Terceros', 'Cuartos', 'Quintos', 'Sextos', 'Séptimos', 'Octavos', 'Novenos', 'Décimos'];
const EN = { ataque: 'en ataque', defensa: 'en defensa', casa: 'en casa', fuera: 'fuera de casa', cero: 'en porterías a cero', seco: 'en marcar siempre', alta: 'contra los de arriba', resto: 'contra los demás', igualados: 'en partidos igualados', forma: 'en momento de forma' };
const puesto = n => ORDEN[n] ?? `${n}.º`;

function heroe(ps, fs, b, t) {
  const f = METRICAS[metrica][2], max = Math.max(metrica === 'puntos' ? 3 : 2, ...ps.map(f)), linea = evolucion(ps, metrica), total = media(ps, f), n = ps.length;
  const x = i => (i + .5) / n * 100, y = v => 100 - v / max * 100, i0 = n - linea.length, trazo = linea.map((l, i) => `${x(i + i0)},${y(l.valor)}`).join(' ');
  const ver = ps.find(p => p.id === partido) ?? ps.at(-1), suya = linea.find(l => l.partido === ver), fuerte = b.fuertes[0], floja = b.flojas[0] ?? b.debajo[0];
  const rumbo = t?.filas[0];
  return html`<section class="in-heroe in-h-equipo">
    <h2>${fuerte ? html`${puesto(fuerte.puesto)} ${EN[fuerte.k]}${floja ? html`, <span>${puesto(floja.puesto).toLowerCase()} ${EN[floja.k]}</span>` : '.'}` : `${plural(n, 'partido')} de liga jugados`}</h2>
    ${rumbo && html`<p>${rumbo.mejor > 0 ? 'Vamos a más' : rumbo.mejor < 0 ? 'Hemos bajado el ritmo' : 'Mantenemos el ritmo'}: ${cifra(rumbo.ahora)} puntos por partido en los últimos ${t.n}, antes ${cifra(rumbo.antes)}.</p>`}
    <div class="in-curva-cabeza">${segmentos('in-metrica', Object.entries(METRICAS).map(([k, [texto]]) => [k, texto]), metrica, 'Qué se mide')}</div>
    <div class="in-curva" style="--n:${n}">
      <span class="in-media" style="bottom:${total / max * 100}%"><small>Media ${cifra(total)}</small></span>
      <div class="in-columnas">${ps.map(p => html`<button type="button" data-accion="in-partido" data-valor="${p.id}" aria-pressed="${String(p === ver)}" aria-label="${enCampo(p)}"><i style="--v:${f(p) / max * 100}%"></i><small>${p.jornada ?? '·'}</small></button>`)}</div>
      ${linea.length > 1 && html`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="${x(i0)},100 ${trazo} ${x(n - 1)},100"/><polyline points="${trazo}" pathLength="1"/></svg>`}
      ${suya && html`<em style="left:${x(ps.indexOf(ver))}%;bottom:${suya.valor / max * 100}%"></em>`}
    </div>
    <p class="in-pie" aria-live="polite">${marcaResultado(ver)}<span>${enCampo(ver)}</span><b>${suya ? html`${cifra(suya.valor)}<small> de media en ${I.ventana}</small>` : html`<small>La media sale desde el quinto partido</small>`}</b></p>
  </section>`;
}
function puertaSimulador(e, tabla, mio) {
  const S = I.simulador, base = preparar(e, tabla);
  if (!base.abiertos.length) return '';
  const f = finales(base, new Map(), mio.rffm_equipo), max = Math.max(...f.puestos);
  return html`<a class="in-puerta" href="#/estadisticas/inteligencia/simulador">
    <span class="in-puerta-texto"><h2>${S.titulo}</h2><p>${S.texto}</p></span>
    <span class="in-puerta-barras" aria-hidden="true">${f.puestos.map((v, i) => html`<i class="${i + 1 === mio.posicion && 'ahora'} ${i + 1 === f.probable && 'final'}" style="--v:${v / max * 100}%;--i:${i}"><small>${(i + 1 === mio.posicion || i + 1 === f.probable) && `${i + 1}.º`}</small></i>`)}</span>
    <span class="in-puerta-pie"><span>Ahora <b>${mio.posicion}.º</b></span><span>Lo más probable al final <b>${f.probable}.º</b></span><span class="in-jugar">${S.boton}${icono('siguiente')}</span></span></a>`;
}

const pista = f => html`<li><span class="in-f-nombre"><strong>${f.texto}</strong><small>${f.unidad.startsWith('%') ? `${cifra(f.valor, 0)} %` : cifra(f.valor)} ${f.unidad.replace(/^%\s*/, '')} · grupo, ${f.unidad.startsWith('%') ? `${cifra(f.media, 0)} %` : cifra(f.media)}</small></span><b>${f.puesto}.º</b>
  <span class="in-pista" role="img" aria-label="Puesto ${f.puesto} de ${f.de}">${Array.from({ length: f.de }, (_, i) => html`<i class="${i + 1 === f.puesto ? 'yo' : ''}"></i>`)}</span></li>`;
function fortalezas(b) {
  if (!b.todas.length) return '';
  const flojas = b.flojas.length ? b.flojas : b.debajo;
  return panel({ titulo: 'Fortalezas y debilidades', clase: 'in-fd', clave: 'fd', nota: html`<p>Es nuestro puesto en el grupo en cada cosa, con los resultados de todos los equipos. Una fortaleza está en el primer tercio y una debilidad, en el último. Solo se cuenta a los equipos con al menos ${I.muestra} partidos de ese tipo.</p>` }, html`
    <div class="in-dos"><div class="in-fuertes"><h3>${icono('subir')}Lo que se nos da bien</h3>${b.fuertes.length ? html`<ul>${b.fuertes.map(pista)}</ul>` : espera('Aún no estamos en el primer tercio en nada.')}</div>
    <div class="in-flojas"><h3>${icono('descargar')}Lo que hay que mejorar</h3>${!b.flojas.length && html`<p class="in-nota">En nada estamos entre los últimos. ${flojas.length > 0 && 'Esto es lo que queda por debajo de la mitad del grupo.'}</p>`}<ul>${flojas.map(pista)}</ul></div></div>`);
}
const COLOR = ['uno', 'dos', 'tres', 'cuatro', 'cinco'];
function losDeterminantes(e, ps) {
  const D = I.determinantes, l = determinantes(e, ps).slice(0, D.cuantos);
  if (!l.length) return '';
  const claves = Object.keys(D.pesos);
  return panel({ titulo: 'Los más determinantes', clase: 'in-det', clave: 'det', nota: html`<p>Un índice de 0 a 100. Cada parte se mide frente al mejor del equipo y vale: ${claves.map(k => `${D.nombres[k].toLowerCase()}, ${D.pesos[k]}`).join('; ')}. «Goles que dan puntos» son los puntos que se habrían perdido sin sus goles.</p>` }, html`
    <ol class="in-det-lista">${l.map((f, i) => html`<li><details data-plegable="in-det-${f.jugador.id}"><summary>
      <span class="in-n">${i + 1}</span>${avatar(f.jugador)}<span class="in-quien"><strong>${alias(f.jugador)}</strong><span class="in-trozos" aria-hidden="true">${f.trozos.map(([, v], k) => html`<i class="${COLOR[k]}" style="width:${v}%"></i>`)}</span></span><b>${f.indice}</b>${icono('abajo')}</summary>
      <dl>${f.trozos.map(([k, v], c) => (v > 0 || k !== 'solidez') && html`<div><dt><i class="${COLOR[c]}"></i>${D.nombres[k]}</dt><dd>${{ gol: `${plural(f.goles, 'gol', 'goles')} y ${plural(f.asistencias, 'asistencia')}`, decisivos: plural(f.decisivos, 'punto'),
        efecto: f.efecto > .05 ? `${conSigno(f.efecto)} por partido` : 'Sin diferencia clara', minutos: `${f.minutos}′`, solidez: plural(f.limpios, 'partido') }[k]}</dd></div>`)}
        <div><dt></dt><dd><a href="${rutaFicha(f.jugador)}">Ver su ficha${icono('siguiente')}</a></dd></div></dl></details></li>`)}</ol>
    <ul class="in-leyenda">${claves.map((k, c) => html`<li><i class="${COLOR[c]}"></i>${D.nombres[k]}</li>`)}</ul>`);
}
function tendencias(e, ps, t) {
  if (!t) return panel({ titulo: 'Tendencias' }, espera(`Salen con ${I.tendencia + I.muestra} partidos jugados.`));
  const m = minutosEnMarcha(e, ps), gente = (l, texto) => l.length > 0 && html`<div><h3>${texto}</h3><ul class="in-minutos">${l.map(x => html`<li>${avatar(x.jugador, 'mini')}<span>${alias(x.jugador)}</span><b>${Math.round(x.antes)}′ <i>${icono('siguiente')}</i> ${Math.round(x.ahora)}′</b></li>`)}</ul></div>`;
  return panel({ titulo: 'Tendencias', lado: html`<small>Últimos ${t.n} frente a los ${t.antes} de antes</small>`, clase: 'in-ten' }, html`
    <ul class="in-tendencia">${t.filas.map(f => html`<li><span>${f.texto}</span><span class="in-antes"><i style="--v:${f.antes / f.max * 100}%"></i><i class="ahora" style="--v:${f.ahora / f.max * 100}%"></i></span>
      <b><small>${cifra(f.antes, f.uni ? 0 : 2)}${f.uni}</small> ${cifra(f.ahora, f.uni ? 0 : 2)}${f.uni}</b>${flecha(f.ahora - f.antes, f.mejor)}<span class="oculto">${f.mejor > 0 ? 'Mejora' : f.mejor < 0 ? 'Empeora' : 'Igual'}</span></li>`)}</ul>
    ${(m.suben.length > 0 || m.bajan.length > 0) && html`<div class="in-dos">${gente(m.suben, 'Ganan minutos por partido')}${gente(m.bajan, 'Pierden minutos por partido')}</div>`}`);
}
function lasVueltas(e) {
  const v = vueltas(e);
  if (!v) return '';
  const tercio = Math.ceil(v.espejo.length / 3); // en pantalla grande van al lado
  const lado = (texto, x) => html`<div class="${!x.pj && 'sin'}"><h3>${texto}<small>${x.pj} de ${x.n} partidos</small></h3>${x.pj ? html`<strong>${cifra(x.puntos)}<small>puntos por partido</small></strong>${bed(x.b)}<p>${goles(x.favor)} a favor y ${cifra(x.contra)} en contra</p>`
    : html`<strong class="in-fecha">${v.empieza ? dia(v.empieza.fecha) : '—'}<small>empieza en la jornada ${v.mitad + 1}</small></strong>`}</div>`;
  const marcador = p => (v.hechos.has(p.id) || adjudicado(p) ? html`<b>${p.goles_favor}-${p.goles_contra}</b>${v.hechos.has(p.id) ? marcaResultado(p) : html` <small>Adjudicado</small>`}` : html`<small>${dia(p.fecha)}</small>`);
  return panel({ titulo: 'Primera y segunda vuelta', clase: 'in-vueltas', clave: 'vueltas', nota: v.segunda.pj < I.muestra && html`<p>La comparación de verdad empieza cuando se hayan jugado ${I.muestra} partidos de la segunda vuelta. Hasta entonces, aquí está cada rival con lo que pasó en la primera y cuándo toca la vuelta.</p>` }, html`
    <div class="in-vs">${lado('Primera vuelta', v.primera)}${lado('Segunda vuelta', v.segunda)}</div>
    ${v.segunda.pj > 0 && v.segunda.pj < I.muestra && html`<p class="in-nota">Con ${plural(v.segunda.pj, 'partido')} aún es pronto para comparar.</p>`}
    <div class="in-espejo-caja">${[0, 1, 2].map(i => v.espejo.slice(i * tercio, (i + 1) * tercio)).filter(l => l.length).map(l => html`<table class="in-espejo"><thead><tr><th scope="col">Rival</th><th scope="col">Ida</th><th scope="col">Vuelta</th></tr></thead><tbody>${l.map(({ ida, vuelta }) => html`<tr><th scope="row"><small>${ida.jornada}</small>${nombreEquipo(ida.rival)}</th><td>${marcador(ida)}</td><td>${vuelta ? marcador(vuelta) : '—'}</td></tr>`)}</tbody></table>`)}</div>`);
}
function loQueQueda(e, tabla, mio) {
  const d = porDelante(e, tabla, mio);
  if (!d) return '';
  const dif = d.media - d.grupo, texto = Math.abs(dif) < .1 ? 'Parecido al de los demás' : dif > 0 ? 'Más duro que el de los demás' : 'Más suave que el de los demás';
  const rivales = nuestrosPendientes(e, tabla, mio);
  return panel({ titulo: 'Lo que queda', lado: html`<small>${plural(d.n, 'partido')}</small>`, clase: 'in-queda', clave: 'queda', nota: html`<p>La altura es lo que suma cada rival por partido. De media, los que nos quedan llevan ${cifra(d.media)} puntos por partido; a los demás equipos les quedan rivales de ${cifra(d.grupo)}. Es el ${d.puesto}.º calendario más difícil de ${d.de}.</p>` }, html`
    <p class="in-frase">${texto}</p>
    <ul class="in-rivales">${rivales.map(r => html`<li title="${nombreEquipo(r.f.equipo)}"><i style="--h:${r.fuerza / 3}" class="${r.casa ? 'casa' : 'fuera'}"></i>${escudo(r.f)}<small>${r.jornada}</small><span class="oculto">Jornada ${r.jornada}, ${nombreEquipo(r.f.equipo)}, ${r.casa ? 'en casa' : 'fuera'}: ${cifra(r.fuerza)} puntos por partido</span></li>`)}</ul>
    <p class="in-leyenda"><span><i class="uno"></i>En casa</span><span><i class="cuatro"></i>Fuera</span></p>`);
}
const nuestrosPendientes = (e, tabla, mio) => preparar(e, tabla).abiertos.filter(p => p.rffm_local === mio.rffm_equipo || p.rffm_visitante === mio.rffm_equipo).sort((a, b) => a.jornada - b.jornada).map(p => {
  const casa = p.rffm_local === mio.rffm_equipo, f = tabla.find(x => x.rffm_equipo === (casa ? p.rffm_visitante : p.rffm_local));
  return { jornada: p.jornada, casa, f, fuerza: f.pj ? f.puntos / f.pj : 0 };
});

export function pintarEquipo() {
  const e = estado, ps = nuestros(e), tabla = tablaLiga(e, config()), mio = tabla.find(f => f.rffm_equipo === config()?.rffm_equipo);
  if (!ps.length) return html`${espera('Todo esto sale de los partidos de liga. Aparecerá con el primer resultado.')}`;
  const fs = facetas(e, tabla, mio), b = { ...balanceFacetas(fs), todas: fs };
  b.debajo = b.medias.filter(f => f.puesto > (f.de + 1) / 2).sort((x, y) => x.parte - y.parte);
  const t = tendencia(e, ps);
  return html`<div class="in-rejilla in-r-equipo">${heroe(ps, fs, b, t)}${mio && puertaSimulador(e, tabla, mio)}${fortalezas(b)}${losDeterminantes(e, ps)}${tendencias(e, ps, t)}${loQueQueda(e, tabla, mio)}${lasVueltas(e)}</div>`;
}
export const accionesEquipo = {
  'in-metrica'(b) { metrica = b.dataset.valor; return 'repintar'; },
  'in-partido'(b) { partido = b.dataset.valor; return 'repintar'; },
};
