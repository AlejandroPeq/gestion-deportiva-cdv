// Datos de un partido que no vienen en el acta: asistencias, disparos, faltas y fueras
// de juego (supabase/20_estadisticas_partido.sql). Se elige un dato y se va sumando a
// cada jugador de un toque. Trabaja sobre un borrador que se envía al pulsar Guardar.
import { estado, partido, jugador, guardarConvocatoria, hayColumna } from '../datos.js';
import { participacionesDe, dorsales, porPlantilla, APUNTES } from '../calculos.js';
import { html, icono, alias, avatar, vacio, mensaje, aFecha } from '../ui.js';
import { volver, nombreEquipo, buscador, montarBuscador, borrarBusqueda, coincide } from './comunes.js';

const MAX = 50;
let id = null, dato = 'asistencias';
let busqueda = '';
let borrador = new Map(); // `${jugador}:${dato}` -> valor cambiado

const campos = () => APUNTES.filter(a => hayColumna('participaciones', a.campo));
const filas = () => participacionesDe(estado, id).map(x => ({ x, j: jugador(x.jugador_id) })).filter(f => f.j);
const valor = (x, c) => borrador.get(`${x.jugador_id}:${c}`) ?? x[c] ?? 0;
const cambiado = () => borrador.size > 0;
const suma = c => filas().reduce((t, { x }) => t + valor(x, c), 0);

export default {
  seccion: 'partidos',
  titulo: () => 'Datos del partido',
  alEntrar([partidoId]) { id = partidoId; busqueda = ''; borrador = new Map(); },
  sucio: cambiado,
  descartar() { borrador = new Map(); },

  pintar() {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    if (!estado.esEditor && !cambiado()) return html`${volver(`partido/${id}`, 'Partido')}${vacio('Solo para gestores', 'Entra con tu usuario para apuntar los datos.')}`;
    const lista = campos(), dorsal = dorsales(estado);
    if (!lista.some(a => a.campo === dato)) dato = lista[0].campo;
    const actual = lista.find(a => a.campo === dato);
    // Primero quienes han jugado; dentro, por dorsal.
    const orden = filas().map(f => ({ ...f, n: f.x.dorsal ?? dorsal(f.j) }))
      .sort((a, b) => (b.x.titular - a.x.titular) || ((b.x.minutos > 0) - (a.x.minutos > 0)) || (a.n ?? 100) - (b.n ?? 100) || porPlantilla(a.j, b.j));
    return html`
      ${volver(`partido/${id}`, nombreEquipo(p.rival))}
      <header class="titulo-vista"><h1>Apuntar datos</h1></header>
      ${aFecha(p.fecha) > Date.now() ? vacio('Aún no ha empezado', 'Aquí apuntarás asistencias, disparos, faltas y fueras de juego de cada convocado desde la hora del partido.')
        : !orden.length ? vacio('Sin jugadores', 'Elige antes la convocatoria del partido.') : html`
      <div class="apuntes-datos" role="group" aria-label="Dato que se apunta">${lista.map(a => html`<button type="button" data-accion="dato" data-valor="${a.campo}" aria-pressed="${String(a === actual)}"><b>${suma(a.campo)}</b><span>${a.texto}</span></button>`)}</div>
      ${lista.length < APUNTES.length && html`<p class="nota">Para apuntar disparos, faltas y fueras de juego falta ejecutar 20_estadisticas_partido.sql en Supabase.</p>`}
      ${buscador(busqueda)}
      <ul class="apuntes">${orden.map(({ x, j, n }) => { const v = valor(x, dato); return html`<li class="${v > 0 && 'con'}" data-busca="${[j.nombre, j.apodo, n].filter(x => x != null).join(' ')}">
        <button type="button" class="apuntes-mas" data-accion="sumar" data-id="${j.id}" aria-label="Sumar ${actual.uno} a ${alias(j)}">${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong><small>${[n != null && `Dorsal ${n}`, x.titular ? 'Titular' : 'Suplente'].filter(Boolean).join(' · ')}</small></span><b>${v}</b></button>
        <button type="button" class="apuntes-menos" data-accion="restar" data-id="${j.id}" aria-label="Quitar ${actual.uno} a ${alias(j)}" ${!v && 'disabled'}>−</button></li>`; })}</ul>
      <p class="nota" data-nadie hidden>No hay ningún convocado que coincida.</p>
      <p class="nota">Toca a un jugador para sumarle uno.</p>
      <div class="barra-guardar"><button type="button" class="boton principal ancho" data-accion="guardar" ${!cambiado() && 'disabled'}>${icono('hecho')}Guardar datos</button></div>`}`;
  },

  montar(el) { filtrar(el); montarBuscador(el, texto => { busqueda = texto; filtrar(el); }); },

  acciones: {
    'borrar-busqueda': borrarBusqueda,
    dato(b) { dato = b.dataset.valor; return 'repintar'; },
    sumar: b => mover(b.dataset.id, 1),
    restar: b => mover(b.dataset.id, -1),
    async guardar() {
      const ids = new Set([...borrador.keys()].map(k => k.split(':')[0]));
      const lista = campos().map(a => a.campo);
      await guardarConvocatoria(filas().filter(({ j }) => ids.has(j.id)).map(({ x }) => ({
        partido_id: id, jugador_id: x.jugador_id, ...Object.fromEntries(lista.map(c => [c, valor(x, c)])) })), []);
      borrador = new Map();
      mensaje('Datos guardados');
      location.hash = `#/partido/${id}`;
    },
  },
};

/** Solo oculta filas, así el teclado no se cierra mientras se escribe. */
function filtrar(el) {
  const li = [...el.querySelectorAll('.apuntes li')];
  li.forEach(x => { x.hidden = !coincide([x.dataset.busca], busqueda); });
  const nadie = el.querySelector('[data-nadie]');
  if (nadie) nadie.hidden = li.some(x => !x.hidden);
}

function mover(jid, n) {
  const x = filas().find(f => f.j.id === jid).x, v = Math.min(MAX, Math.max(0, valor(x, dato) + n));
  if (v === (x[dato] ?? 0)) borrador.delete(`${jid}:${dato}`); else borrador.set(`${jid}:${dato}`, v);
  return 'repintar';
}
