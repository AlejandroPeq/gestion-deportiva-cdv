// Entrenos para la plantilla. Dos pestañas:
//   Semana       el próximo entreno en grande, con su cuenta atrás, y los de las dos próximas semanas
//                para decir si puedes ir (lo de js/disponibilidad.js). Solo fecha, hora y lugar: qué
//                se entrena cada día lo saben los gestores.
//   Estrategia   las jugadas que comparten los gestores, con su pizarra animada, para repasarlas y
//                aprenderlas. Cada uno marca las que ya se sabe.
// Los gestores llegan a «Estrategia» desde su sección de entrenos y ahí deciden qué jugadas comparten.
import { estado, jugador } from '../datos.js';
import { html, icono, vacio, plural, diaLargo, hora, aFecha, mensaje } from '../ui.js';
import { cuentaAtras } from './comunes.js';
import { mias, resumir, rachaDe, temporadaDeEntreno } from '../asistencia.js';
import { miJugador, miTecnico, miPersona, elegirJugador } from '../identidad.js';
import { ESTADOS, cargarMia, contesto, leidos, misEntrenos, filasMias, accionesDisponibilidad, tres } from '../disponibilidad.js';
import { lineaTiempo, deEntreno } from '../tiempo.js';
import { CATEGORIAS } from '../entrenos/catalogo.js';
import { rotulos } from '../entrenos/datos.js';
import { pizarraViva, montarVivas } from '../entrenos/viva.js';
import { estrategia, compartir, meLaSe, misPiezas } from '../entrenos/vestuario.js';
import { estilos } from '../entrenos/estilos-vestuario.js';

await estilos;

let pestana = null, filtro = '', desmontar = () => {};
const esGestor = () => estado.esEditor;
const finDe = e => aFecha(e.fecha).getTime() + e.duracion * 6e4;
const sinHora = v => hora(v) === '00:00';

// ---- Piezas comunes -------------------------------------------------------------------
/** Anillo con las jugadas que se sabe. */
function progreso(lista, grande = false) {
  const n = lista.filter(meLaSe).length, total = lista.length, f = total ? n / total : 0, r = 26, c = 2 * Math.PI * r;
  return html`<div class="vs-progreso ${grande && 'grande'} ${total && n === total && 'completo'}">
    <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="fondo"/><circle cx="32" cy="32" r="${r}" class="hecho" style="--largo:${c};--falta:${c * (1 - f)}"/></svg>
    <p><strong>${n}<small>/${total}</small></strong><span>${total && n === total ? '¡Te las sabes todas!' : n ? `Te sabes ${plural(n, 'jugada')}` : 'Empieza a repasarlas'}</span></p></div>`;
}

/** Tarjeta de una jugada. `clave`: única en la pantalla, para animar su pizarra. */
function tarjeta(x, quien, i) {
  const cat = CATEGORIAS[x.categoria] ?? CATEGORIAS.ABP, yo = misPiezas(x.tablero).length > 0, sabida = meLaSe(x), oculta = esGestor() && !x.compartido_at;
  return html`<li class="vs-jugada ${oculta && 'oculta'}" style="--c:${cat[1]};--i:${i}">
    <a href="#/jugada/${x.id}" aria-label="${x.nombre}${sabida ? ', te la sabes' : ''}${yo ? ', sales tú' : ''}">
      ${pizarraViva(`j-${x.id}`, x.tablero, { quien, clase: 'vs-mini' })}
      <span class="vs-jugada-texto"><small><i class="vs-punto"></i>${cat[0]}</small><strong>${x.nombre}</strong></span>
      <span class="vs-sellos">${yo && html`<span class="vs-sello tu">Sales tú</span>`}${sabida && html`<span class="vs-sello sabida">${icono('hecho')}Me la sé</span>`}${oculta && html`<span class="vs-sello">Sin compartir</span>`}</span>
    </a>
    ${esGestor() && html`<div class="vs-acciones"><a class="vs-editar" href="#/ejercicio/${x.id}" aria-label="Editar la pizarra de ${x.nombre}">${icono('editar')}<span>Editar</span></a>
      <button type="button" class="vs-compartir ${!oculta && 'si'}" data-accion="compartir" data-id="${x.id}" aria-pressed="${String(!oculta)}">${icono(oculta ? 'compartir' : 'hecho')}<span>${oculta ? 'Compartir' : 'Compartida'}</span></button></div>`}
  </li>`;
}

// ---- Semana -------------------------------------------------------------------------
function cartel(e) {
  const r = misEntrenos().find(x => x.id === e.id), ahora = aFecha(e.fecha) <= Date.now();
  return html`<article class="cartel vs-cartel ${!r?.estado && 'pendiente'}"><span class="luz" data-fluido></span>
    <span class="cartel-arriba"><span>${ahora ? 'Entrenando ahora' : 'Próximo entreno'}</span><span>${e.duracion} min</span></span>
    <div class="vs-cartel-texto">
      <h2>${diaLargo(e.fecha)}</h2>
      <p class="vs-cuando">${icono('reloj')}<span>${sinHora(e.fecha) ? 'Hora por confirmar' : `${hora(e.fecha)} – ${hora(new Date(finDe(e)).toISOString())}`}</span>${e.lugar && html`${icono('campo')}<span>${e.lugar}</span>`}</p>
      ${!ahora && cuentaAtras(e.fecha)}
    </div>
    ${lineaTiempo(deEntreno(e))}
    ${!miTecnico() && html`<div class="vs-pregunta"><p>${r?.estado ? `${ESTADOS[r.estado][1]}. Puedes cambiarlo hasta que empiece.` : '¿Vas? Si no dices nada, cuentan contigo.'}</p>
      ${tres('entreno', e.id, r?.estado, `¿Puedes ir al entreno del ${diaLargo(e.fecha)}?`, true)}
      ${r?.estado && r.estado !== 'SI' && html`<button type="button" class="dsp-nota" data-accion="nota-disponible" data-clase="entreno" data-id="${e.id}">${icono('editar')}<span>${r.nota ?? 'Cuéntales el motivo'}</span></button>`}</div>`}
  </article>`;
}

/** Su asistencia de la temporada, con enlace a Datos. Solo sale si ya hay entrenos hechos. */
function miAsistencia() {
  const marcas = mias()?.filter(m => temporadaDeEntreno(m) === estado.temporada), r = marcas?.length && resumir(marcas);
  if (!r || r.parte == null) return '';
  const p = Math.round(r.parte * 100), racha = rachaDe(marcas).ahora;
  return html`<a class="fila vs-asistencia" href="#/estadisticas/entrenos"><span class="vs-aro" style="--p:${p}%"><b>${p}<small>%</small></b></span>
    <span class="cuerpo"><strong>Tu asistencia</strong><small>${r.vino} de ${plural(r.cuenta, 'entreno')}${racha > 1 ? ` · ${racha} seguidos` : ''}</small></span>${icono('siguiente')}</a>`;
}

function semana(lista, quien) {
  const es = misEntrenos(), sig = es.find(e => !e.cancelado), resto = es.filter(e => e !== sig);
  const vistas = lista.filter(x => x.compartido_at).slice(0, 8);
  return html`
    ${sig ? cartel(sig) : html`<div class="cartel vs-cartel vacio-cartel"><span class="luz" data-fluido></span><span class="cartel-arriba"><span>Entrenos</span></span>
      <div class="vs-cartel-texto"><h2>Sin entrenos a la vista</h2><p>Cuando los entrenadores pongan los de las próximas semanas, los verás aquí.</p></div></div>`}
    ${resto.length > 0 && html`<section class="panel dsp-lista vs-proximos"><h2>Los próximos</h2>${!miTecnico() && html`<p class="panel-nota"><s></s>Si no dices nada, cuentan contigo</p>`}${filasMias('entreno', resto)}</section>`}
    ${miAsistencia()}
    ${vistas.length > 0 && html`<section class="vs-repaso"><header class="titulo-seccion"><h2>Repasa la estrategia</h2><a href="#/entrenos/estrategia">Ver todas${icono('siguiente')}</a></header>
      ${progreso(lista.filter(x => x.compartido_at))}
      <ul class="mazo vs-mazo">${vistas.map((x, i) => tarjeta(x, quien, i))}</ul></section>`}`;
}

// ---- Estrategia ---------------------------------------------------------------------
function jugadas(lista, quien) {
  const visibles = lista.filter(x => x.compartido_at), cats = [...new Set(lista.map(x => x.categoria))];
  const pasa = x => !filtro || (filtro === 'TU' ? misPiezas(x.tablero).length > 0 : filtro === 'FALTA' ? !meLaSe(x) : x.categoria === filtro);
  const elegidas = lista.filter(pasa);
  // Balón parado primero, que es lo que más hay que memorizar.
  const orden = [...cats].sort((a, b) => (a === 'ABP' ? -1 : b === 'ABP' ? 1 : 0));
  const grupos = orden.map(k => [k, elegidas.filter(x => x.categoria === k)]).filter(([, l]) => l.length);
  const opciones = [['', 'Todas'], ...(lista.some(x => misPiezas(x.tablero).length) ? [['TU', 'Donde sales tú']] : []), ['FALTA', 'Por aprender'], ...(cats.length > 1 ? orden.map(k => [k, CATEGORIAS[k]?.[0] ?? k]) : [])];
  return html`
    ${visibles.length > 0 && progreso(visibles, true)}
    ${esGestor() && html`<p class="vs-aviso">${icono('candado')}<span>Los jugadores solo ven las que compartes. Nunca ven los entrenos.</span></p>`}
    <div class="fichas" role="group" aria-label="Qué jugadas ver">${opciones.map(([v, t]) => html`<button type="button" data-accion="filtro" data-valor="${v}" aria-pressed="${String(v === filtro)}">${t}</button>`)}</div>
    ${grupos.length ? grupos.map(([k, l]) => html`<section><header class="titulo-seccion"><h2>${CATEGORIAS[k]?.[0] ?? k}</h2><span>${l.length}</span></header>
      <ul class="vs-jugadas">${l.map((x, i) => tarjeta(x, quien, i))}</ul></section>`)
      : html`<p class="nota">${filtro === 'FALTA' ? 'Te las sabes todas. ¡Bien hecho!' : 'Ninguna coincide.'}</p>`}`;
}

// ---- Vista -----------------------------------------------------------------------------
const cabeza = () => html`<header class="titulo-vista"><h1>${pestana === 'estrategia' ? 'Estrategia' : 'Entrenos'}</h1></header>`;
/** Lo que falta para poder ver algo, o null si ya se puede. */
function falta(e) {
  if (esGestor()) {
    if (e.error) return vacio('No se han podido cargar', e.error);
    return !e.hay ? html`<div class="cargando"><i></i><i></i></div>` : null;
  }
  if (!miPersona()) return vacio('¿Quién eres?', 'Di tu nombre para ver tus entrenos y repasar la estrategia del equipo.', html`<button type="button" class="boton principal" data-accion="decir-quien">Elegir mi nombre</button>`);
  if (miJugador() && jugador(miJugador())?.activo === false) return vacio('Ya no estás en la plantilla', 'Los entrenos son para los jugadores en activo.');
  return null;
}

export default {
  seccion: 'entrenos',
  pestanas: () => (esGestor()
    ? [['entrenos', 'Agenda'], ['entrenos/ejercicios', 'Ejercicios'], ['entrenos/estrategia', 'Estrategia'], ['entrenos/balance', 'Balance']]
    : [['entrenos', 'Semana'], ['entrenos/estrategia', 'Estrategia']]),
  titulo: ([p]) => (p === 'estrategia' ? 'Estrategia' : 'Entrenos'),
  alEntrar([p]) { pestana = p ?? null; filtro = ''; },
  desmontar: () => desmontar(),
  pintar() {
    cargarMia();
    const e = estrategia(), parar = falta(e);
    if (parar) return html`${cabeza()}${parar}`;
    const quien = rotulos(), lista = e.jugadas ?? [];
    if (pestana === 'estrategia') {
      if (!esGestor() && !e.hay) return html`${cabeza()}${estado.sinConexion ? vacio('Sin conexión', 'Cuando la recuperes verás las jugadas.') : html`<div class="cargando"><i></i><i></i></div>`}`;
      if (!lista.length) return html`${cabeza()}${esGestor()
        ? vacio('Comparte tu primera jugada', 'Dibuja un córner o una falta en Ejercicios, con el tipo «Balón parado», y aparecerá aquí para compartirla.', html`<a class="boton principal" href="#/ejercicio/nuevo">${icono('mas')}Nueva jugada</a>`)
        : vacio('Aún no hay jugadas', 'Cuando los entrenadores compartan una, la verás aquí con su pizarra.')}`;
      return html`${cabeza()}${jugadas(lista, quien)}`;
    }
    // Semana: sin respuestas todavía (sin red), se ve lo que haya.
    if (!contesto() && !leidos() && !misEntrenos().length) {
      return html`${cabeza()}${estado.sinConexion ? vacio('Sin conexión', 'Cuando la recuperes verás tus entrenos.') : html`<div class="cargando"><i></i><i></i></div>`}`;
    }
    return html`${cabeza()}${semana(lista, quien)}`;
  },
  montar(el) {
    desmontar();
    desmontar = montarVivas(el);
  },
  acciones: {
    ...accionesDisponibilidad,
    'decir-quien': async () => { await elegirJugador({ texto: 'Para ver tus entrenos y repasar la estrategia.' }); },
    filtro(b) { filtro = b.dataset.valor; return 'repintar'; },
    async compartir(b) {
      const x = estrategia().jugadas.find(y => y.id === b.dataset.id), si = !x.compartido_at;
      await compartir(x.id, si);
      mensaje(si ? 'Compartida con la plantilla' : 'Ya solo la ven los gestores', si ? {} : { accion: 'Deshacer', alPulsar: () => compartir(x.id, true).catch(e => mensaje(e.message, { error: true })) });
    },
  },
};
