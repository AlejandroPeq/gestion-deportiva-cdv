// La plantilla en dos pestañas: los jugadores y el cuerpo técnico (#/plantilla/tecnicos).
import { estado, config } from '../datos.js';
import { oficiales, deLiga, POSICIONES, demarcacion, porPlantilla, bloquea, estadisticas, partidosTemporada, dorsalesActas, funcionTecnico, conRol, pesoTecnico, estadisticasTecnico, proximasSanciones } from '../calculos.js';
import { html, icono, alias, vacio, fichas, avatar } from '../ui.js';
import { flotante, buscador, montarBuscador, borrarBusqueda, coincide } from './comunes.js';
import { cromo, cromoTecnico } from './cromo.js';
import { tono } from '../marca.js';
import { FONDO_CROMOS } from '../config.js';

let filtro = 'TODOS';
let grupo = 'CUERPO'; // del cuerpo técnico: CUERPO u OTROS
let busqueda = '';

// Las franjas de detrás del carrusel (FONDO_CROMOS en js/config.js), como un solo degradado. El resto está en .mazo-fondo, en css/app.css.
const franjas = !FONDO_CROMOS.activo ? '' : (() => {
  const { giro, base, apagado, franjas: lista } = FONDO_CROMOS;
  const color = (c, fuerza) => `color-mix(in srgb, ${tono(c)} ${fuerza * 100}%, transparent)`;
  const cortes = lista.flatMap(([x, ancho, c, fuerza]) => // medio píxel de paso en cada borde, para que no salga dentado
    [`transparent calc(50% + ${x - .5}px)`, `${color(c, fuerza)} calc(50% + ${x}px)`, `${color(c, fuerza)} calc(50% + ${x + ancho}px)`, `transparent calc(50% + ${x + ancho + .5}px)`]);
  return `--franjas:linear-gradient(${90 + giro}deg, ${cortes.join(', ')}), linear-gradient(${base.map(tono).join(', ')});--apagado:${apagado * 100}%`;
})();
/** El carrusel con su fondo. Buscando no se ve en el móvil, y el fondo tampoco. */
const conFondo = (mazo, buscando) => (franjas && !buscando ? html`<div class="mazo-fondo" style="${franjas}">${mazo}</div>` : mazo);

const carta = (j, s, dorsal) => html`<li><a data-cromo href="#/jugador/${j.id}">${cromo(j, s, dorsal)}</a></li>`;

const fila = (j, bloqueado, dorsal) => html`<li><a class="fila" href="#/jugador/${j.id}">${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong>
  <small>${bloqueado ? html`<span class="texto-mal">No convocable</span>` : j.activo && proximasSanciones(estado, j.id)[0] ? html`<span class="texto-mal">${proximasSanciones(estado, j.id)[0].texto}</span>` : [demarcacion(j), j.apodo && j.nombre].filter(Boolean).join(' · ')}</small></span><b class="numero">${dorsal ?? ''}</b></a></li>`;

// Cuerpo técnico (de la ficha del equipo en la RFFM): un cromo por persona, primero los entrenadores.
const cartaTecnico = (m, ps) => html`<li><a data-cromo href="#/tecnico/${m.id}">${cromoTecnico(m, estadisticasTecnico(estado, m, ps))}</a></li>`;

const filaTecnico = m => html`<li><a class="fila" href="#/tecnico/${m.id}">${avatar(m)}<span class="cuerpo"><strong>${alias(m)}</strong>
  <small>${[funcionTecnico(m), m.apodo && m.nombre].filter(Boolean).join(' · ')}</small></span></a></li>`;

function resultados() {
  const usados = dorsalesActas(estado);
  const dorsal = j => j.dorsal ?? usados.get(j.id);
  const lista = esta => estado.jugadores.filter(j => esta(j) && (filtro === 'TODOS' || j.posicion === filtro)
    && coincide([j.nombre, j.apodo, dorsal(j)], busqueda)).sort(porPlantilla);
  const activos = lista(j => j.activo);
  const bajas = filtro === 'TODOS' ? lista(j => !j.activo && !j.juvenil) : [];
  const juveniles = filtro === 'TODOS' ? lista(j => j.juvenil) : []; // sin ficha: solo suman en los partidos que jugaron
  const bloqueados = new Set(estado.sanciones.filter(bloquea).map(s => s.jugador_id));
  const datos = new Map(estadisticas(estado, oficiales(partidosTemporada(estado))).map(s => [s.jugador?.id, s]));
  const buscando = busqueda.trim() !== '';

  if (!activos.length && !bajas.length && !juveniles.length) {
    if (buscando) return vacio('Sin resultados', `No hay ningún jugador que coincida con «${busqueda.trim()}»${filtro === 'TODOS' ? '' : ' en esta posición'}.`);
    if (filtro !== 'TODOS') return vacio('Nadie en esta posición', 'Prueba con otro filtro.');
    return vacio('La plantilla está vacía', estado.esEditor ? 'Añade al primer jugador con el botón de abajo.' : 'Los gestores aún no han añadido jugadores.');
  }
  return html`
    ${activos.length > 0 && html`${conFondo(html`<ul class="mazo ${buscando && 'solo-ancho'}" aria-label="Cromos de los jugadores">${activos.map(j => carta(j, datos.get(j.id), dorsal(j)))}</ul>`, buscando)}
      <ul class="lista solo-movil">${activos.map(j => fila(j, bloqueados.has(j.id), dorsal(j)))}</ul>`}
    ${plegable('Juveniles sin ficha', juveniles.map(j => fila(j, false, dorsal(j))), buscando)}
    ${yaNoEstan(bajas.map(j => fila(j, false, j.dorsal)), buscando)}`;
}
const plegable = (titulo, filas, abierta) => filas.length > 0 && html`<details class="plegable" ${abierta && 'open'}><summary>${titulo} (${filas.length})${icono('abajo')}</summary>
      <ul class="lista">${filas}</ul></details>`;
const yaNoEstan = (filas, abierta) => plegable('Ya no están en el equipo', filas, abierta);

const cabecera = (n, que) => html`<header class="titulo-vista"><h1 class="con-contador">Plantilla${n > 0 && html`<span class="contador"><b>${n}</b><span class="oculto"> ${que}</span></span>`}</h1></header>`;

function jugadores() {
  return html`${cabecera(estado.jugadores.filter(j => j.activo).length, 'jugadores')}
    ${estado.jugadores.length > 0 && html`${buscador(busqueda)}
      ${fichas('filtrar', [['TODOS', 'Todos'], ...Object.entries(POSICIONES)], filtro, 'Posición')}`}
    <div class="resultados" data-resultados>${resultados()}</div>
    ${flotante('nuevo-jugador', 'Jugador')}`;
}

/** Cuerpo técnico del equipo, por orden: primero los entrenadores. */
const delEquipo = () => estado.cuerpo_tecnico.filter(m => m.rffm_equipo === config()?.rffm_equipo)
  .sort((a, b) => pesoTecnico(a) - pesoTecnico(b) || a.orden - b.orden);
/** Grupo que se ve: si uno está vacío no hay filtros y sale el otro. */
const grupoVisible = todos => (!todos.some(conRol) ? 'OTROS' : todos.every(conRol) ? 'CUERPO' : grupo);

function resultadosTecnicos() {
  const todos = delEquipo(), g = grupoVisible(todos), buscando = busqueda.trim() !== '', ps = deLiga(partidosTemporada(estado));
  // Al buscar se mira en los dos grupos: son pocos y así no hay que acertar con la pestaña.
  const hay = todos.filter(m => (buscando ? coincide([m.nombre, m.apodo, funcionTecnico(m)], busqueda) : conRol(m) === (g === 'CUERPO')));
  if (!hay.length) return vacio('Sin resultados', `No hay nadie del cuerpo técnico que coincida con «${busqueda.trim()}».`);
  const siguen = hay.filter(m => m.activo !== false);
  return html`
    ${siguen.length > 0 && html`${conFondo(html`<ul class="mazo ${buscando && 'solo-ancho'}" aria-label="Cromos del cuerpo técnico">${siguen.map(m => cartaTecnico(m, ps))}</ul>`, buscando)}
      <ul class="lista solo-movil">${siguen.map(filaTecnico)}</ul>`}
    ${yaNoEstan(hay.filter(m => m.activo === false).map(filaTecnico), buscando)}`;
}
function tecnicos() {
  const todos = delEquipo();
  return html`${cabecera(todos.filter(m => m.activo !== false).length, 'del cuerpo técnico')}
    ${!todos.length ? vacio('Sin cuerpo técnico', 'Aparecerá con la próxima actualización desde la RFFM.') : html`
      ${buscador(busqueda, 'Nombre, apellido o rol', 'Buscar en el cuerpo técnico')}
      ${todos.some(conRol) && !todos.every(conRol) && fichas('grupo', [['CUERPO', 'Cuerpo técnico'], ['OTROS', 'Otros']], grupo, 'Grupo')}
      <div class="resultados" data-resultados>${resultadosTecnicos()}</div>`}`;
}

export default {
  seccion: 'plantilla',
  pestanas: [['plantilla', 'Jugadores'], ['plantilla/tecnicos', 'Cuerpo técnico']],
  titulo: ([pestana]) => (pestana ? 'Cuerpo técnico' : 'Plantilla'),
  acciones: {
    filtrar: b => { filtro = b.dataset.valor; return 'repintar'; },
    grupo: b => { grupo = b.dataset.valor; return 'repintar'; },
    'borrar-busqueda': borrarBusqueda,
  },
  alEntrar() { busqueda = ''; },
  pintar: ([pestana]) => (pestana ? tecnicos() : jugadores()),
  montar(el, [pestana]) {
    if (!el.querySelector('.buscador')) return;
    montarBuscador(el, texto => { busqueda = texto; el.querySelector('[data-resultados]').innerHTML = pestana ? resultadosTecnicos() : resultados(); });
  },
};
