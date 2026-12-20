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
  const tecnicos = !['TODOS', 'TECNICO'].includes(filtro) ? [] : estado.cuerpo_tecnico
    .filter(m => m.rffm_equipo === config()?.rffm_equipo && coincide([m.nombre, m.apodo, funcionTecnico(m)], busqueda))
    .sort((a, b) => pesoTecnico(a) - pesoTecnico(b) || a.orden - b.orden);
  const cuerpo = tecnicos.filter(m => m.activo !== false), exTecnicos = tecnicos.filter(m => m.activo === false);
  const bloqueados = new Set(estado.sanciones.filter(bloquea).map(s => s.jugador_id));
  const datos = new Map(estadisticas(estado, partidosTemporada(estado)).map(s => [s.jugador?.id, s]));
  const buscando = busqueda.trim() !== '';

  if (!activos.length && !cuerpo.length && !bajas.length && !exTecnicos.length) {
    if (buscando) return vacio('Sin resultados', `No hay nadie que coincida con «${busqueda.trim()}»${filtro === 'TODOS' ? '' : ' en este apartado'}.`);
    if (filtro === 'TECNICO') return vacio('Sin cuerpo técnico', 'Aparecerá con la próxima actualización desde la RFFM.');
    if (filtro !== 'TODOS') return vacio('Nadie en esta posición', 'Prueba con otro filtro.');
    return vacio('La plantilla está vacía', estado.esEditor ? 'Añade al primer jugador con el botón de abajo.' : 'Los gestores aún no han añadido jugadores.');
  }
  return html`
    ${activos.length > 0 && html`<ul class="mazo ${buscando && 'solo-ancho'}" aria-label="Cromos de los jugadores">${activos.map(j => carta(j, datos.get(j.id), dorsal(j)))}</ul>
      <ul class="lista solo-movil">${activos.map(j => fila(j, bloqueados.has(j.id), dorsal(j)))}</ul>`}
    ${cuerpo.length > 0 && html`<section>${filtro === 'TODOS' && html`<header class="titulo-seccion"><h2>Cuerpo técnico</h2><span>${cuerpo.length}</span></header>`}
      <ul class="mazo" aria-label="Cromos del cuerpo técnico">${cuerpo.map(m => cartaTecnico(m, partidosTemporada(estado)))}</ul></section>`}
    ${bajas.length + exTecnicos.length > 0 && html`<details class="plegable" ${buscando && 'open'}><summary>Ya no están en el equipo (${bajas.length + exTecnicos.length})${icono('abajo')}</summary>
      <ul class="lista">${bajas.map(j => fila(j, false, j.dorsal))}${exTecnicos.map(filaTecnico)}</ul></details>`}`;
}

export default {
  seccion: 'plantilla',
  titulo: () => 'Plantilla',
  acciones: {
    filtrar: b => { filtro = b.dataset.valor; return 'repintar'; },
    'borrar-busqueda': borrarBusqueda,
  },
  alEntrar() { busqueda = ''; },
  pintar() {
    const activos = estado.jugadores.filter(j => j.activo);
    return html`
      <header class="titulo-vista"><h1 class="con-contador">Plantilla${activos.length > 0 && html`<span class="contador"><b>${activos.length}</b><span class="oculto"> jugadores</span></span>`}</h1></header>
      ${estado.jugadores.length > 0 && html`${buscador(busqueda)}
        ${fichas('filtrar', [['TODOS', 'Todos'], ...Object.entries(POSICIONES), ['TECNICO', 'Cuerpo técnico']], filtro, 'Apartado')}`}
      <div class="resultados" data-resultados>${resultados()}</div>
      ${flotante('nuevo-jugador', 'Jugador')}`;
  },
  montar(el) {
    if (!el.querySelector('.buscador')) return;
    montarBuscador(el, texto => { busqueda = texto; el.querySelector('[data-resultados]').innerHTML = resultados(); });
    // La pestaña elegida queda a la vista aunque esté al final de la tira.
    const tira = el.querySelector('.fichas'), elegida = tira.querySelector('[aria-pressed=true]');
    tira.scrollLeft = elegida.offsetLeft - (tira.clientWidth - elegida.offsetWidth) / 2;
  },
};
