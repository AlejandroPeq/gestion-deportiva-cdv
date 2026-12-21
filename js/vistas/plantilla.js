// La plantilla en dos pestañas: los jugadores y el cuerpo técnico (#/plantilla/tecnicos).
import { estado, config } from '../datos.js';
import { POSICIONES, demarcacion, porPlantilla, bloquea, estadisticas, partidosTemporada, dorsalesActas, funcionTecnico, pesoTecnico, estadisticasTecnico } from '../calculos.js';
import { html, icono, alias, vacio, fichas, avatar } from '../ui.js';
import { flotante, buscador, montarBuscador, borrarBusqueda, coincide } from './comunes.js';
import { cromo, cromoTecnico } from './cromo.js';

let filtro = 'TODOS';
let busqueda = '';

const carta = (j, s, dorsal) => html`<li><a data-cromo href="#/jugador/${j.id}">${cromo(j, s, dorsal)}</a></li>`;

const fila = (j, bloqueado, dorsal) => html`<li><a class="fila" href="#/jugador/${j.id}">${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong>
  <small>${bloqueado ? html`<span class="texto-mal">No convocable</span>` : [demarcacion(j), j.apodo && j.nombre].filter(Boolean).join(' · ')}</small></span><b class="numero">${dorsal ?? ''}</b></a></li>`;

// Cuerpo técnico (de la ficha del equipo en la RFFM): un cromo por persona, primero los entrenadores.
const cartaTecnico = (m, ps) => html`<li><a data-cromo href="#/tecnico/${m.id}">${cromoTecnico(m, estadisticasTecnico(estado, m, ps))}</a></li>`;

const filaTecnico = m => html`<li><a class="fila" href="#/tecnico/${m.id}">${avatar(m)}<span class="cuerpo"><strong>${alias(m)}</strong>
  <small>${[funcionTecnico(m), m.apodo && m.nombre].filter(Boolean).join(' · ')}</small></span></a></li>`;

function resultados() {
  const usados = dorsalesActas(estado);
  const dorsal = j => j.dorsal ?? usados.get(j.id);
  const lista = activo => estado.jugadores.filter(j => j.activo === activo && (filtro === 'TODOS' || j.posicion === filtro)
    && coincide([j.nombre, j.apodo, dorsal(j)], busqueda)).sort(porPlantilla);
  const activos = lista(true);
  const bajas = filtro === 'TODOS' ? lista(false) : [];
  const bloqueados = new Set(estado.sanciones.filter(bloquea).map(s => s.jugador_id));
  const datos = new Map(estadisticas(estado, partidosTemporada(estado)).map(s => [s.jugador?.id, s]));
  const buscando = busqueda.trim() !== '';

  if (!activos.length && !bajas.length) {
    if (buscando) return vacio('Sin resultados', `No hay ningún jugador que coincida con «${busqueda.trim()}»${filtro === 'TODOS' ? '' : ' en esta posición'}.`);
    if (filtro !== 'TODOS') return vacio('Nadie en esta posición', 'Prueba con otro filtro.');
    return vacio('La plantilla está vacía', estado.esEditor ? 'Añade al primer jugador con el botón de abajo.' : 'Los gestores aún no han añadido jugadores.');
  }
  return html`
    ${activos.length > 0 && html`<ul class="mazo ${buscando && 'solo-ancho'}" aria-label="Cromos de los jugadores">${activos.map(j => carta(j, datos.get(j.id), dorsal(j)))}</ul>
      <ul class="lista solo-movil">${activos.map(j => fila(j, bloqueados.has(j.id), dorsal(j)))}</ul>`}
    ${yaNoEstan(bajas.map(j => fila(j, false, j.dorsal)), buscando)}`;
}
const yaNoEstan = (filas, abierta) => filas.length > 0 && html`<details class="plegable" ${abierta && 'open'}><summary>Ya no están en el equipo (${filas.length})${icono('abajo')}</summary>
      <ul class="lista">${filas}</ul></details>`;

const cabecera = (n, que) => html`<header class="titulo-vista"><h1 class="con-contador">Plantilla${n > 0 && html`<span class="contador"><b>${n}</b><span class="oculto"> ${que}</span></span>`}</h1></header>`;

function jugadores() {
  return html`${cabecera(estado.jugadores.filter(j => j.activo).length, 'jugadores')}
    ${estado.jugadores.length > 0 && html`${buscador(busqueda)}
      ${fichas('filtrar', [['TODOS', 'Todos'], ...Object.entries(POSICIONES)], filtro, 'Posición')}`}
    <div class="resultados" data-resultados>${resultados()}</div>
    ${flotante('nuevo-jugador', 'Jugador')}`;
}
function tecnicos() {
  const todos = estado.cuerpo_tecnico.filter(m => m.rffm_equipo === config()?.rffm_equipo)
    .sort((a, b) => pesoTecnico(a) - pesoTecnico(b) || a.orden - b.orden);
  const siguen = todos.filter(m => m.activo !== false), ps = partidosTemporada(estado);
  return html`${cabecera(siguen.length, 'del cuerpo técnico')}
    ${!todos.length ? vacio('Sin cuerpo técnico', 'Aparecerá con la próxima actualización desde la RFFM.') : html`<div class="resultados">
      ${siguen.length > 0 && html`<ul class="mazo" aria-label="Cromos del cuerpo técnico">${siguen.map(m => cartaTecnico(m, ps))}</ul>
        <ul class="lista solo-movil">${siguen.map(filaTecnico)}</ul>`}
      ${yaNoEstan(todos.filter(m => m.activo === false).map(filaTecnico))}</div>`}`;
}

export default {
  seccion: 'plantilla',
  pestanas: [['plantilla', 'Jugadores'], ['plantilla/tecnicos', 'Cuerpo técnico']],
  titulo: ([pestana]) => (pestana ? 'Cuerpo técnico' : 'Plantilla'),
  acciones: {
    filtrar: b => { filtro = b.dataset.valor; return 'repintar'; },
    'borrar-busqueda': borrarBusqueda,
  },
  alEntrar() { busqueda = ''; },
  pintar: ([pestana]) => (pestana ? tecnicos() : jugadores()),
  montar(el) {
    if (!el.querySelector('.buscador')) return;
    montarBuscador(el, texto => { busqueda = texto; el.querySelector('[data-resultados]').innerHTML = resultados(); });
  },
};
