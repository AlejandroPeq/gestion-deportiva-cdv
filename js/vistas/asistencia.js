// La pestaña «Entrenos» de Datos > Equipo y de Datos > Jugadores: la asistencia. Los gestores lo ven todo; un jugador,
// solo lo suyo, en Jugadores. La pinta js/vistas/estadisticas.js.
import { estado, jugador } from '../datos.js';
import { ASISTENCIA } from '../config.js';
import { porPlantilla, clasificar } from '../calculos.js';
import { html, icono, vacio, fichas, plural, alias, aliasCorto, avatar, aFecha, diaISO, diaLargo } from '../ui.js';
import { listaLarga } from './comunes.js';
import { miPersona, miJugador, elegirJugador } from '../identidad.js';
import { decimal } from '../insights.js';
import { titulares } from './estadisticas.js';
import { sesiones, falloSesiones, reintentar, mias, falloMio, esDeGestor, resumir, rachaDe, porJugador, porGrupos, mesDe, temporadaDeEntreno, iconoMotivo } from '../asistencia.js';
import { persona, mesAMes, porQueFaltan, columnas, centrarColumnas, nombreMes, pct, claseDe, textoDe } from '../asistencia-piezas.js';

let temporada = null, elegida = null, quien = null, orden = 'asistencia', mes = null, centrar = false;
const SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// ---- Equipo -------------------------------------------------------------------------
/** Los datos más llamativos, como los demás titulares de Datos. */
function destacados(lista, gente) {
  const todas = lista.flatMap(s => s.marcas), r = resumir(todas), salen = [];
  const media = lista.reduce((t, s) => t + s.marcas.filter(m => m.estado === 'VIENE').length, 0) / lista.length;
  salen.push({ cifra: pct(r.parte), titulo: 'de asistencia', detalle: `Vienen ${decimal(media)} jugadores de media a cada entreno.`, parte: r.parte ?? 0 });
  const fijo = gente.filter(f => f.jugador.activo).map(f => ({ f, n: rachaDe(f.marcas).ahora })).sort((a, b) => b.n - a.n)[0];
  if (fijo?.n > 2) salen.push({ cifra: String(fijo.n), titulo: 'entrenos seguidos', detalle: `${alias(fijo.f.jugador)} no falla: es la racha abierta más larga.`, parte: Math.min(fijo.n / lista.length, 1) });
  const meses = porGrupos(todas, mesDe).map(([m, l]) => [m, resumir(l).parte]).filter(([, p]) => p != null);
  if (meses.length > 1) {
    const [[a, x], [b, y]] = meses.slice(-2), d = Math.round((y - x) * 100);
    salen.push({ cifra: `${d > 0 ? '+' : ''}${d}`, titulo: `puntos en ${nombreMes(b).toLowerCase()}`, detalle: `${pct(y)} de asistencia, frente al ${pct(x)} de ${nombreMes(a).toLowerCase()}.`, puntos: meses.slice(-8).map(([, p]) => p >= (r.parte ?? 0)) });
  }
  if (r.tarde) salen.push({ cifra: pct(r.tarde / r.vino), titulo: 'llega tarde', detalle: `${plural(r.tarde, 'retraso')} en ${plural(r.vino, 'asistencia')}.`, parte: r.tarde / r.vino });
  return salen;
}

/** Asistencia según el día de la semana. */
function porDia(lista) {
  const dias = porGrupos(lista, s => aFecha(s.fecha).getDay()).map(([d, l]) => ({ d, ...resumir(l.flatMap(s => s.marcas)), dias: l.length })).filter(x => x.dias > 1 && x.cuenta).sort((a, b) => (a.d + 6) % 7 - (b.d + 6) % 7);
  if (dias.length < 2) return '';
  return html`<section><h2>Según el día</h2><p class="panel-nota">Asistencia de cada día de la semana con más de un entreno</p>
    <ul class="as-motivos">${dias.map(x => html`<li><span><span>${SEMANA[x.d]}<b>${pct(x.parte)}</b></span><i style="--n:${x.parte}"></i></span><small>${plural(x.dias, 'entreno')}</small></li>`)}</ul></section>`;
}

// ---- Jugadores ----------------------------------------------------------------------
function perfil(gente, media) {
  const f = gente.find(x => x.jugador.id === quien) ?? gente[0], j = f.jugador;
  return html`<section class="as-quien"><h2>Jugador a jugador</h2><p class="panel-nota">Toca a uno para ver lo suyo</p>
    <div class="dt-caras" role="group" aria-label="Jugadores">${gente.map(({ jugador: x }) => html`<button type="button" data-accion="ver-jugador" data-valor="${x.id}" aria-pressed="${String(x === j)}" aria-label="${alias(x)}">${avatar(x)}<small>${aliasCorto(x)}</small></button>`)}</div></section>
    ${persona(f.marcas, { media, titulo: alias(j), enlazar: true, accion: html`<a class="boton mini" href="#/jugador/${j.id}">Su ficha</a>` })}`;
}

const ORDEN = {
  asistencia: ['Asistencia', f => f.cuenta >= ASISTENCIA.minimo && f.parte * 100, f => pct(f.parte), f => `${f.vino} de ${f.cuenta}`],
  racha: ['Racha', f => rachaDe(f.marcas).ahora, f => rachaDe(f.marcas).ahora, () => 'seguidos'],
  retrasos: ['Retrasos', f => f.tarde, f => f.tarde, f => (f.vino ? `${pct(f.tarde / f.vino)} de las veces` : '')],
  faltas: ['Ausencias', f => f.faltas, f => f.faltas, f => `de ${f.cuenta}`],
  bajas: ['De baja', f => f.excusadas, f => f.excusadas, f => `de ${f.n}`],
};
function ranking(gente) {
  const [, valor, cifra, pie] = ORDEN[orden], filas = new Map(gente.map(f => [f.jugador.id, f]));
  const lista = clasificar(gente.map(f => ({ jugador: f.jugador, valor: Number(valor(f)) })));
  const tope = orden === 'asistencia' ? 100 : lista[0]?.valor;
  const fila = x => { const f = filas.get(x.jugador.id); return html`<li><a href="#/jugador/${x.jugador.id}"><span class="carrera-puesto">${x.puesto}</span>${avatar(x.jugador)}<span class="carrera-cuerpo"><span><strong>${alias(x.jugador)}</strong><b>${cifra(f)}<small class="as-pie">${pie(f)}</small></b></span>
    <span class="carrera-barra"><i style="width:${x.valor / tope * 100}%"></i></span></span></a></li>`; };
  const primeros = html`<ol class="carrera">${lista.slice(0, 6).map(fila)}</ol>`;
  return html`<section class="dt-ranking"><h2>Ranking</h2>${fichas('orden-asistencia', Object.entries(ORDEN).map(([k, [t]]) => [k, t]), orden, 'Ordenar por')}
    ${!lista.length ? html`<p class="nota">Nadie todavía.</p>` : lista.length > 6 ? listaLarga({ clave: 'asistencia-ranking', primeros, resto: html`<ol class="carrera">${lista.slice(6).map(fila)}</ol>`, texto: `Ver ${plural(lista.length - 6, 'jugador', 'jugadores')} más` }) : primeros}</section>`;
}

/** Quién vino cada día de un mes, jugador a jugador. */
function cuadro(lista, gente) {
  const meses = porGrupos(lista, mesDe), [m, del] = meses.find(([k]) => k === mes) ?? meses.at(-1);
  const celda = (f, s) => {
    const x = f.marcas.find(y => y.id === s.entreno.id);
    return x ? html`<i class="${claseDe(x)}" title="${alias(f.jugador)}, ${diaLargo(s.fecha)}: ${textoDe(x).toLowerCase()}">${x.estado === 'FALTA' ? icono(iconoMotivo(x.motivo)) : ''}</i>` : html`<i class="nada"></i>`;
  };
  const filas = gente.filter(f => f.marcas.some(x => mesDe(x) === m));
  return html`<section class="as-cuadro-caja"><h2>Quién vino cada día</h2>${meses.length > 1 && fichas('mes-asistencia', meses.map(([k]) => [k, nombreMes(k)]), m, 'Mes')}
    <ul class="as-clave"><li><i class="vino"></i>Vino</li><li><i class="tarde"></i>Tarde</li><li><i class="falta"></i>No vino, con su motivo</li></ul>
    <div class="as-cuadro" style="--col:${del.length}" tabindex="0" role="group" aria-label="Asistencia de ${nombreMes(m)}"><ol>
      <li class="dt-cab"><span></span>${del.map(s => html`<a href="#/entreno/${s.entreno.id}" aria-label="${diaLargo(s.fecha)}">${Number(diaISO(aFecha(s.fecha)).slice(8))}</a>`)}<span></span></li>
      ${filas.map(f => { const r = resumir(f.marcas.filter(x => mesDe(x) === m)); return html`<li><a href="#/jugador/${f.jugador.id}">${aliasCorto(f.jugador)}</a>${del.map(s => celda(f, s))}<b>${r.cuenta ? `${r.vino}/${r.cuenta}` : '–'}</b></li>`; })}</ol></div></section>`;
}

// ---- Vista --------------------------------------------------------------------------
const cargando = html`<div class="cargando"><i></i><i></i></div>`;
const filtro = temporadas => temporadas.length > 1 && fichas('temporada-asistencia', temporadas.map(t => [t, t]), temporada, 'Temporada');
/** Las temporadas con entrenos, de la última a la primera, y la que se ve. */
function elegir(lista) {
  const ts = [...new Set(lista.map(temporadaDeEntreno))].sort().reverse();
  if (!ts.includes(temporada)) temporada = ts.includes(estado.temporada) ? estado.temporada : ts[0];
  return ts;
}

/** Lo que hay que enseñar si aún no se puede ver nada; si se puede, llama a `ver` con los entrenos de la temporada. */
function deTodos(ver) {
  const todas = sesiones();
  if (!todas) return falloSesiones() ? vacio('No se han podido cargar', falloSesiones(), html`<button type="button" class="boton principal" data-accion="recargar-asistencia">Reintentar</button>`) : cargando;
  if (!todas.length) return vacio('Aún no hay entrenos hechos', 'Cuando pase el primero, aquí verás quién viene, quién llega tarde y por qué se falta.');
  const ts = elegir(todas), lista = todas.filter(s => temporadaDeEntreno(s) === temporada);
  const gente = porJugador(lista).sort((a, b) => b.jugador.activo - a.jugador.activo || porPlantilla(a.jugador, b.jugador));
  return html`${filtro(ts)}${ver(lista, gente, lista.flatMap(s => s.marcas))}`;
}
function miParte() {
  if (!miPersona()) return vacio('¿Quién eres?', 'Di tu nombre para ver tu asistencia a los entrenos.', html`<button type="button" class="boton principal" data-accion="decir-quien">Elegir mi nombre</button>`);
  const todas = mias();
  if (!todas) return falloMio() ? vacio('No se ha podido cargar', falloMio()) : cargando;
  if (!todas.length) return vacio('Aún no hay entrenos hechos', 'Cuando pase el primero, aquí verás tu asistencia.');
  const ts = elegir(todas);
  return html`${filtro(ts)}${persona(todas.filter(m => temporadaDeEntreno(m) === temporada), { titulo: alias(jugador(miJugador())) })}
    <p class="nota as-privado">${icono('candado')}Solo la ves tú y los gestores.</p>`;
}

/**
 * El contenido de la pestaña «Entrenos» de Equipo o de Jugadores, o false si a esta persona no le sale.
 * Cerrada no pide nada: los entrenos se leen al abrirla.
 */
export function panelEntrenos(cual, abierta) {
  if (esDeGestor()) {
    if (!abierta) return cargando;
    return cual === 'equipo'
      ? deTodos((lista, gente, marcas) => html`${titulares(destacados(lista, gente))}${columnas(lista, elegida)}${mesAMes(marcas, 'De cada 100 veces que alguien podía venir')}${porQueFaltan(marcas, 'Por qué se falta')}${porDia(lista)}`)
      : deTodos((lista, gente, marcas) => html`${perfil(gente, resumir(marcas).parte)}${ranking(gente)}${cuadro(lista, gente)}`);
  }
  // Sin ser gestor, lo suyo y solo en Jugadores. Al cuerpo técnico no le sale.
  if (cual === 'equipo' || (miPersona() && !miJugador())) return false;
  return abierta ? miParte() : cargando;
}
export function alEntrarEntrenos() { centrar = true; temporada = mes = elegida = null; }
/** Al abrir la pestaña: el gráfico, por los últimos entrenos. */
export function montarEntrenos(el) {
  if (centrar && el.querySelector('.as-columnas')) { centrar = false; centrarColumnas(el); }
}
export const accionesEntrenos = {
  'temporada-asistencia': b => { temporada = b.dataset.valor; mes = elegida = null; centrar = true; return 'repintar'; },
  'ver-sesion': b => { elegida = b.dataset.valor; return 'repintar'; },
  'ver-jugador': b => { quien = b.dataset.valor; return 'repintar'; },
  'orden-asistencia': b => { orden = b.dataset.valor; return 'repintar'; },
  'mes-asistencia': b => { mes = b.dataset.valor; return 'repintar'; },
  'recargar-asistencia': reintentar,
  'decir-quien': async () => { await elegirJugador({ texto: 'Para ver tu asistencia a los entrenos.' }); },
};
