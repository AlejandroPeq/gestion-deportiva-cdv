// Entrenos (solo editores): agenda de sesiones, biblioteca de ejercicios y balance de la temporada.
import { listos } from '../entrenos/estilos.js';
import { estado } from '../datos.js';
import { temporadaDe, porPlantilla } from '../calculos.js';
import { html, icono, aFecha, diaISO, diaLargo, dia, hora, plural, vacio, avatar, alias, sinTildes } from '../ui.js';
import { flotante, listaLarga, nombreEquipo } from './comunes.js';
import { lineaTiempo, miniTiempo, deEntreno } from '../tiempo.js';
import { ico } from '../entrenos/iconos.js';
import { dibujar, sanear } from '../entrenos/campo.js';
import { CATEGORIAS, CATALOGO } from '../entrenos/catalogo.js';
import { datos, cargar, puedeVer, bloquesDe, sumaMinutos, porFecha, finDe, asistentes, excusado } from '../entrenos/datos.js';
import { respectoPartido } from '../entrenos/formularios.js';

await listos;

const PESTANAS = [['entrenos', 'Agenda'], ['entrenos/ejercicios', 'Ejercicios'], ['entrenos/estrategia', 'Estrategia'], ['entrenos/balance', 'Balance']];
const formulario = (n, ...a) => import('../entrenos/formularios.js').then(m => m[n](...a));
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
let semana = null;  // lunes (AAAA-MM-DD) de la semana que se ve
let busqueda = '', categoria = '';

const lunes = d => { const x = aFecha(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return diaISO(x); };
const masDias = (d, n) => { const x = aFecha(d); x.setDate(x.getDate() + n); return diaISO(x); };
const delDia = (lista, d) => lista.filter(x => diaISO(aFecha(x.fecha)) === d);
const temporada = () => datos.entrenamientos.filter(e => temporadaDe(diaISO(aFecha(e.fecha))) === estado.temporada);
const hechos = () => temporada().filter(e => !e.cancelado && finDe(e) < Date.now()).sort(porFecha);

/** Barra de tiempos: un tramo por ejercicio, con el color de su categoría. */
export function tiempos(e, bs = bloquesDe(e.id)) {
  const total = Math.max(e.duracion, sumaMinutos(bs));
  return html`<span class="en-tiempos" role="img" aria-label="${plural(sumaMinutos(bs), 'minuto')} planificados de ${e.duracion}">${bs.map(b => html`<i style="--c:${CATEGORIAS[b.categoria]?.[1]};flex:${b.minutos / total}"></i>`)}${sumaMinutos(bs) < e.duracion && html`<i class="hueco" style="flex:${(e.duracion - sumaMinutos(bs)) / total}"></i>`}</span>`;
}

function filaEntreno(e) {
  const bs = bloquesDe(e.id), [n, mes] = dia(e.fecha).split(' ');
  const viene = asistentes(e).filter(a => a.estado === 'VIENE').length;
  return html`<li><a class="fila en-fila ${e.cancelado && 'cancelado'}" href="#/entreno/${e.id}">
    <span class="cuando"><strong>${n}</strong><small>${mes}</small></span>
    <span class="cuerpo"><strong>${e.titulo}</strong><small>${hora(e.fecha)} · ${e.duracion} min · ${e.cancelado ? 'Suspendido' : plural(bs.length, 'ejercicio')}${!e.cancelado && finDe(e) < Date.now() && ` · ${viene} vinieron`}</small>${tiempos(e, bs)}</span>
    ${miniTiempo(deEntreno(e))}
    ${e.valoracion ? html`<span class="en-nota">${ico('estrella')}${e.valoracion}</span>` : icono('siguiente')}</a></li>`;
}

// ---- Agenda --------------------------------------------------------------------
function agenda() {
  const todos = [...datos.entrenamientos].sort(porFecha), ahora = Date.now();
  const proximos = todos.filter(e => finDe(e) >= ahora), pasados = todos.filter(e => finDe(e) < ahora).reverse();
  const sig = proximos.find(e => !e.cancelado);
  semana ??= lunes(diaISO());
  return html`
    ${sig ? cartel(sig) : html`<div class="cartel en-cartel vacio-cartel"><span class="luz" data-fluido></span><span class="cartel-arriba"><span>Entrenos</span></span>
      <h2>Prepara el próximo entreno</h2><p>Elige la duración y un plan tipo: los ejercicios salen ya montados en la pizarra, listos para ajustar.</p>
      <button type="button" class="boton principal" data-accion="nuevo-entreno">${icono('mas')}Nuevo entreno</button></div>`}
    ${calendario(todos)}
    <section><header class="titulo-seccion"><h2>Próximos</h2><span>${proximos.length || ''}</span></header>
      ${proximos.length ? html`<ul class="lista">${proximos.map(filaEntreno)}</ul>` : html`<p class="nota">No hay entrenos planificados.</p>`}</section>
    ${pasados.length > 0 && html`<section><header class="titulo-seccion"><h2>Anteriores</h2><span>${pasados.length}</span></header>
      ${pasados.length > 6 ? listaLarga({ clave: 'entrenos-pasados', primeros: html`<ul class="lista">${pasados.slice(0, 5).map(filaEntreno)}</ul>`, resto: html`<ul class="lista">${pasados.slice(5).map(filaEntreno)}</ul>`, texto: `Ver ${plural(pasados.length - 5, 'entreno')} más` })
        : html`<ul class="lista">${pasados.map(filaEntreno)}</ul>`}</section>`}
    ${flotante('nuevo-entreno', 'Entreno')}`;
}
function cartel(e) {
  const bs = bloquesDe(e.id), viene = asistentes(e).filter(a => a.estado === 'VIENE').length;
  const empezado = aFecha(e.fecha) <= Date.now();
  return html`<article class="cartel en-cartel"><span class="luz" data-fluido></span>
    <a class="prox-enlace" href="#/entreno/${e.id}" aria-label="Abrir ${e.titulo}"></a>
    <span class="cartel-arriba"><span>${empezado ? 'Entrenando ahora' : 'Próximo entreno'}</span><span>${respectoPartido(e.fecha)}</span></span>
    <div class="en-cartel-texto"><h2>${e.titulo}</h2><p>${diaLargo(e.fecha)} · ${hora(e.fecha)} – ${hora(new Date(finDe(e)).toISOString())}</p></div>
    ${lineaTiempo(deEntreno(e))}
    ${tiempos(e, bs)}
    <dl class="en-cifras"><div><dt>Minutos</dt><dd>${sumaMinutos(bs)}<small>/${e.duracion}</small></dd></div><div><dt>Ejercicios</dt><dd>${bs.length}</dd></div><div><dt>Disponibles</dt><dd>${viene}</dd></div></dl>
    <a class="boton principal en-empezar" href="#/entreno/${e.id}/directo">${ico('play')}${empezado ? 'Seguir en el campo' : 'Empezar en el campo'}</a>
  </article>`;
}
function calendario(todos) {
  const hoy = diaISO(), dias = Array.from({ length: 7 }, (_, i) => masDias(semana, i));
  const partidos = estado.partidos.filter(p => p.estado !== 'APLAZADO');
  const fin = aFecha(dias[6]), rango = `${dia(dias[0])} – ${dia(dias[6])}`;
  return html`<section class="en-semana" aria-label="Semana del ${rango}">
    <header><button type="button" class="boton-icono" data-accion="semana" data-valor="-7" aria-label="Semana anterior">${icono('atras')}</button>
      <strong>${semana === lunes(hoy) ? 'Esta semana' : rango}</strong><small>${fin.getFullYear() !== new Date().getFullYear() ? fin.getFullYear() : ''}</small>
      <button type="button" class="boton-icono" data-accion="semana" data-valor="7" aria-label="Semana siguiente">${icono('siguiente')}</button></header>
    <ol>${dias.map((d, i) => {
      const es = delDia(todos, d), p = delDia(partidos, d)[0];
      return html`<li class="${d === hoy && 'hoy'} ${d < hoy && 'pasado'}"><button type="button" data-accion="dia" data-valor="${d}" aria-label="${diaLargo(d)}${es.length ? `: ${es.map(x => x.titulo).join(', ')}` : ''}${p ? `. Partido contra ${nombreEquipo(p.rival)}` : ''}">
        <small>${DIAS[i]}</small><b>${Number(d.slice(8))}</b>
        ${es.map(x => html`<i class="en-marca ${x.cancelado && 'cancelado'}" style="--c:${CATEGORIAS[bloquesDe(x.id)[0]?.categoria]?.[1] ?? '#8fb4ff'}"></i>`)}
        ${p && html`<span class="en-partido">${icono('gol')}</span>`}</button></li>`;
    })}</ol></section>`;
}

// ---- Biblioteca ------------------------------------------------------------------
function tarjeta(x) {
  return html`<li><a class="en-tarjeta" href="#/ejercicio/${x.id}"><span class="en-mini">${html([dibujar(sanear(x.tablero), 0, { clase: 'mini' })])}</span>
    <span class="en-tarjeta-texto"><small><i class="en-punto" style="--c:${CATEGORIAS[x.categoria]?.[1]}"></i>${CATEGORIAS[x.categoria]?.[0]}</small><strong>${x.nombre}</strong><small>${x.minutos} min · intensidad ${x.intensidad}/5${x.compartido_at ? ' · compartida' : ''}</small></span></a></li>`;
}
function biblioteca() {
  const pasa = x => (!categoria || x.categoria === categoria) && (!busqueda || sinTildes(`${x.nombre} ${x.descripcion ?? ''}`).includes(sinTildes(busqueda)));
  const mios = datos.ejercicios.filter(pasa).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), cat = CATALOGO.filter(pasa);
  return html`
    <div class="buscador" role="search">${icono('buscar')}<input type="search" data-buscar value="${busqueda}" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio" autocomplete="off" enterkeyhint="search"></div>
    <div class="fichas" role="group" aria-label="Categoría"><button type="button" data-accion="categoria" data-valor="" aria-pressed="${String(!categoria)}">Todos</button>${Object.entries(CATEGORIAS).map(([k, [t]]) => html`<button type="button" data-accion="categoria" data-valor="${k}" aria-pressed="${String(k === categoria)}">${t}</button>`)}</div>
    <section><header class="titulo-seccion"><h2>Mis ejercicios</h2><span>${mios.length || ''}</span></header>
      ${mios.length ? html`<ul class="en-tarjetas">${mios.map(tarjeta)}</ul>` : html`<p class="nota">${datos.ejercicios.length ? 'Ninguno coincide.' : 'Crea uno nuevo o copia uno del catálogo para tener tu propia biblioteca.'}</p>`}</section>
    <section><header class="titulo-seccion"><h2>Catálogo</h2><span>${cat.length}</span></header>
      ${cat.length ? html`<ul class="en-tarjetas">${cat.map(tarjeta)}</ul>` : html`<p class="nota">Ninguno coincide.</p>`}</section>
    ${estado.esEditor && html`<a class="flotante" href="#/ejercicio/nuevo">${icono('mas')}<span>Ejercicio</span></a>`}`;
}

// ---- Balance ----------------------------------------------------------------------
function balance() {
  const lista = hechos();
  if (!lista.length) return vacio('Aún sin balance', `Cuando pasen los entrenos de la temporada ${estado.temporada}, aquí verás asistencia, minutos y carga.`);
  const bloques = lista.flatMap(e => bloquesDe(e.id));
  const minutos = sumaMinutos(bloques);
  const porCat = Object.keys(CATEGORIAS).map(k => [k, sumaMinutos(bloques.filter(b => b.categoria === k))]).filter(([, m]) => m).sort((a, b) => b[1] - a[1]);
  // Asistencia: cuenta desde el primer entreno de cada jugador en la temporada. Los que se pierde o hace aparte por lesión o enfermedad no le restan.
  const filas = new Map();
  lista.forEach(e => asistentes(e).forEach(a => {
    const f = filas.get(a.jugador.id) ?? { jugador: a.jugador, vino: 0, total: 0, margen: 0, lesion: 0, aparte: 0, ejercicios: 0 };
    if (excusado(a)) { f.lesion++; if (a.estado === 'MARGEN') f.aparte++; } else {
      f.total++;
      if (a.estado === 'VIENE') f.vino++;
      if (a.estado === 'MARGEN') f.margen++;
    }
    filas.set(a.jugador.id, f);
  }));
  bloques.forEach(b => (b.jugadores ?? []).forEach(id => { const f = filas.get(id); if (f) f.ejercicios += b.minutos; }));
  const parte = f => (f.total ? f.vino / f.total : -1); // -1: de baja en todos, sin porcentaje y al final
  const ranking = [...filas.values()].filter(f => f.jugador.activo).sort((a, b) => parte(b) - parte(a) || porPlantilla(a.jugador, b.jugador));
  const conDato = ranking.filter(f => f.total), media = conDato.length ? Math.round(conDato.reduce((t, f) => t + parte(f), 0) / conDato.length * 100) : 0;
  // Carga semanal: minutos × intensidad, las ocho últimas semanas con entreno.
  const semanas = new Map();
  lista.forEach(e => { const k = lunes(diaISO(aFecha(e.fecha))); semanas.set(k, (semanas.get(k) ?? 0) + bloquesDe(e.id).reduce((t, b) => t + b.minutos * b.intensidad, 0)); });
  const ultimas = [...semanas].sort().slice(-8), tope = Math.max(...ultimas.map(([, v]) => v), 1);
  return html`
    <div class="en-resumen"><div><strong>${lista.length}</strong><small>entrenos</small></div><div><strong>${Math.round(minutos / 60)}<small>h</small></strong><small>de trabajo</small></div><div><strong>${media}<small>%</small></strong><small>asistencia media</small></div></div>
    <section class="panel"><h2>En qué se ha trabajado</h2>
      <span class="en-tiempos grande" role="img" aria-label="Minutos por categoría">${porCat.map(([k, m]) => html`<i style="--c:${CATEGORIAS[k][1]};flex:${m}"></i>`)}</span>
      <ul class="en-leyenda">${porCat.map(([k, m]) => html`<li><i class="en-punto" style="--c:${CATEGORIAS[k][1]}"></i><span>${CATEGORIAS[k][0]}</span><b>${m} min</b><small>${Math.round(m / minutos * 100)}%</small></li>`)}</ul></section>
    ${ultimas.length > 1 && html`<section class="panel"><h2>Carga por semana</h2><p class="panel-nota"><s></s>Minutos por intensidad de cada ejercicio</p>
      <ol class="en-carga">${ultimas.map(([k, v]) => html`<li><span style="--h:${v / tope}"><b>${v}</b></span><small>${dia(k)}</small></li>`)}</ol></section>`}
    <section class="panel"><h2>Asistencia</h2>
      <ul class="en-asistencia">${ranking.map(f => html`<li><a href="#/jugador/${f.jugador.id}">${avatar(f.jugador, 'mini')}<span class="cuerpo"><strong>${alias(f.jugador)}</strong>
        <small>${f.total ? `${f.vino} de ${f.total}` : 'De baja'}${f.lesion ? ` · ${f.total ? `${f.lesion} de baja` : plural(f.lesion, 'entreno')}${f.aparte ? ` (${f.aparte} aparte)` : ''}` : ''}${f.margen ? ` · ${f.margen} al margen` : ''}${f.ejercicios ? ` · ${f.ejercicios} min en pizarra` : ''}</small></span>
        <span class="en-barra"><i style="width:${Math.max(0, parte(f)) * 100}%"></i></span><b>${f.total ? `${Math.round(parte(f) * 100)}%` : '–'}</b></a></li>`)}</ul></section>`;
}

export default {
  seccion: 'entrenos',
  pestanas: PESTANAS,
  titulo: ([p]) => ({ ejercicios: 'Ejercicios', balance: 'Balance de entrenos' }[p] ?? 'Entrenos'),
  alEntrar() { semana = null; },
  pintar([pestana]) {
    cargar();
    if (!puedeVer()) return vacio('Solo para gestores', 'Entra con tu usuario para preparar los entrenos.');
    if (!datos.cargado) return datos.error ? vacio('No se han podido cargar', datos.error, html`<button type="button" class="boton principal" data-accion="recargar">Reintentar</button>`) : html`<div class="cargando"><i></i><i></i></div>`;
    return html`<header class="titulo-vista"><h1>${pestana === 'ejercicios' ? 'Ejercicios' : pestana === 'balance' ? 'Balance' : 'Entrenos'}</h1>${pestana === 'balance' && html`<span>Temporada ${estado.temporada}</span>`}</header>
      ${datos.error && html`<p class="aviso-red">${datos.error}</p>`}
      ${pestana === 'ejercicios' ? biblioteca() : pestana === 'balance' ? balance() : agenda()}`;
  },
  montar(el) {
    const campo = el.querySelector('[data-buscar]');
    campo?.addEventListener('input', () => {
      busqueda = campo.value;
      const fuera = document.createElement('div');
      fuera.innerHTML = biblioteca();
      el.querySelectorAll('section').forEach((s, i) => s.replaceWith(fuera.querySelectorAll('section')[i]));
    });
  },
  acciones: {
    'nuevo-entreno': () => formulario('formEntreno', null),
    semana(b) { semana = masDias(semana, Number(b.dataset.valor)); return 'repintar'; },
    dia(b) {
      const d = b.dataset.valor, es = delDia(datos.entrenamientos, d);
      if (es.length) location.hash = `#/entreno/${es[0].id}`;
      else if (estado.esEditor) formulario('formEntreno', null, { dia: d });
    },
    categoria(b) { categoria = b.dataset.valor; return 'repintar'; },
    recargar: () => cargar(true),
  },
};
