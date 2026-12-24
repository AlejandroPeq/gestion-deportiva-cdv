// Plantilla en ordenador y tablet: una tabla que se ordena por cualquier dato, con el cromo del elegido al
// lado, o todos los cromos a la vez.
import { estado } from '../datos.js';
import { oficiales, POSICIONES, demarcacion, porPlantilla, bloquea, estadisticas, partidosTemporada, dorsalesActas, proximasSanciones, bajaEn, MOTIVOS_BAJA, edad, total } from '../calculos.js';
import { html, icono, alias, vacio, fichas, diaISO, euros } from '../ui.js';
import { flotante, buscador, montarBuscador, borrarBusqueda, coincide } from '../vistas/comunes.js';
import { cromo } from '../vistas/cromo.js';
import { cabeza, tabla, persona, chip } from './piezas.js';
import { PARTIDOS_DE } from '../config.js';

let filtro = 'TODOS', busqueda = '', modo = 'tabla', elegido = null;

/** Lo que pasa con él ahora mismo: [texto, tono]. */
function situacion(j, bloqueados) {
  if (j.juvenil) return ['Juvenil', ''];
  if (!j.activo) return ['Ya no está', ''];
  const baja = bajaEn(estado, j.id, diaISO()), tarjetas = proximasSanciones(estado, j.id)[0];
  return bloqueados.has(j.id) ? ['No convocable', 'mal'] : baja ? [MOTIVOS_BAJA[baja.motivo], 'mal'] : tarjetas ? [tarjetas.texto, 'mal'] : ['Disponible', 'bien'];
}
function datos() {
  const usados = dorsalesActas(estado), bloqueados = new Set(estado.sanciones.filter(bloquea).map(s => s.jugador_id));
  const suyos = new Map(estadisticas(estado, oficiales(partidosTemporada(estado))).map(s => [s.jugador?.id, s]));
  return estado.jugadores.map(j => ({ id: j.id, j, s: suyos.get(j.id), dorsal: j.dorsal ?? usados.get(j.id), debe: total(estado.sanciones.filter(m => m.jugador_id === j.id && !m.pagada)), ahora: situacion(j, bloqueados) }))
    .sort((a, b) => porPlantilla(a.j, b.j));
}
const GRUPOS = { JUVENILES: ['Juveniles', j => j.juvenil], FUERA: ['Ya no están', j => !j.activo && !j.juvenil] };
const seVe = j => (GRUPOS[filtro] ? GRUPOS[filtro][1](j) : j.activo && (filtro === 'TODOS' || j.posicion === filtro));
const visibles = () => datos().filter(f => (busqueda.trim() && filtro === 'TODOS' ? true : seVe(f.j)) && coincide([f.j.nombre, f.j.apodo, f.dorsal], busqueda));

function resultados() {
  const lista = visibles();
  if (!lista.length) return vacio(busqueda.trim() ? 'Sin resultados' : 'Nadie en este grupo', busqueda.trim() ? `Nadie coincide con «${busqueda.trim()}».` : 'Prueba con otro filtro.');
  if (modo === 'cromos') return html`<ul class="mazo" aria-label="Cromos de los jugadores">${lista.map(f => html`<li><a data-cromo href="#/jugador/${f.id}">${cromo(f.j, f.s, f.dorsal)}</a></li>`)}</ul>`;
  const max = Math.max(...lista.map(f => f.s?.minutos ?? 0), 1), n = (c, t, largo, k, mas = {}) => ({ c, t, largo, num: true, v: f => f.s?.[k] ?? 0, ...mas });
  const sel = lista.find(f => f.id === elegido) ?? lista[0];
  return html`<div class="m-con-ficha">${tabla({
    clave: 'plantilla', etiqueta: 'Jugadores', filas: lista, elegida: f => f === sel, abrir: f => ({ accion: 'm-jugador', id: f.id }), apagada: f => !f.j.activo,
    columnas: [
      { c: 'nombre', t: 'Jugador', v: f => alias(f.j), h: f => persona(f.j) },
      { c: 'dorsal', t: 'Nº', largo: 'Dorsal', num: true, sube: true, v: f => f.dorsal ?? '', clase: 'corta' },
      { c: 'posicion', t: 'Posición', v: f => ['POR', 'DEF', 'MED', 'DEL'].indexOf(f.j.posicion) + 1, h: f => demarcacion(f.j) || '–' },
      { c: 'edad', t: 'Edad', num: true, sube: true, v: f => (f.j.fecha_nacimiento ? edad(f.j.fecha_nacimiento) : ''), clase: 'media holgada' },
      n('convocatorias', 'Conv.', PARTIDOS_DE.convocatorias[2], 'convocatorias', { clase: 'ancha' }), n('partidos', 'PJ', PARTIDOS_DE.partidos[2], 'partidos'), n('titular', 'Titular', PARTIDOS_DE.titular[2], 'titular', { clase: 'media' }),
      n('cero', PARTIDOS_DE.cero[0], PARTIDOS_DE.cero[2], 'cero', { clase: 'ancha' }),
      n('minutos', 'Minutos', 'Minutos', 'minutos', { h: f => html`<span class="m-con-barra"><span class="m-barra"><i style="width:${(f.s?.minutos ?? 0) / max * 100}%"></i></span>${f.s?.minutos ?? 0}</span>` }),
      n('goles', 'Goles', 'Goles', 'goles'), n('asistencias', 'Asist.', 'Asistencias', 'asistencias', { clase: 'media' }),
      { c: 'tarjetas', t: 'Tarjetas', num: true, clase: 'media', v: f => (f.s?.amarillas ?? 0) + (f.s?.rojas ?? 0) * 3, h: f => html`<span class="m-tarjetas"><i class="tarjeta amarilla"></i>${f.s?.amarillas ?? 0}<i class="tarjeta roja"></i>${f.s?.rojas ?? 0}</span>` },
      { c: 'debe', t: 'Debe', num: true, clase: 'ancha', v: f => f.debe, h: f => (f.debe ? euros(f.debe) : '–') },
      { c: 'ahora', t: 'Situación', v: f => f.ahora[0], h: f => chip(...f.ahora) },
    ],
  })}${ficha(sel)}</div>`;
}
/** El cromo de quien se ha tocado, con lo que más se hace con él. */
const ficha = f => html`<aside class="m-ficha" aria-label="${alias(f.j)}"><a data-cromo href="#/jugador/${f.id}" aria-label="Abrir la ficha de ${alias(f.j)}">${cromo(f.j, f.s, f.dorsal)}</a>
  <a class="boton principal ancho" href="#/jugador/${f.id}">Ver su ficha</a>
  ${estado.esEditor && html`<div class="m-botones"><button type="button" class="boton" data-accion="nueva-multa" data-jugador="${f.id}">${icono('multas')}Multa</button><button type="button" class="boton" data-accion="nueva-baja" data-jugador="${f.id}">${icono('alerta')}Baja</button><button type="button" class="boton" data-accion="editar-jugador" data-id="${f.id}">${icono('editar')}Editar</button></div>`}</aside>`;

export default () => ({
  alEntrar() { busqueda = ''; },
  acciones: {
    filtrar: b => { filtro = b.dataset.valor; return 'repintar'; },
    'm-modo': b => { modo = b.dataset.valor; return 'repintar'; },
    // Donde no cabe la ficha al lado (tablet de pie), se abre la suya.
    'm-jugador'(b) { if (!document.querySelector('.m-ficha')?.offsetWidth) { location.hash = `#/jugador/${b.dataset.id}`; return; } elegido = b.dataset.id; return 'repintar'; },
    'borrar-busqueda': borrarBusqueda,
  },
  pintar() {
    if (!estado.jugadores.length) return html`${cabeza({ titulo: 'Plantilla' })}${vacio('La plantilla está vacía', estado.esEditor ? 'Añade al primer jugador con el botón de arriba.' : 'Los gestores aún no han añadido jugadores.')}${flotante('nuevo-jugador', 'Jugador')}`;
    const otros = Object.entries(GRUPOS).filter(([, [, es]]) => estado.jugadores.some(es)).map(([k, [t]]) => [k, t]);
    return html`${cabeza({ titulo: 'Plantilla', n: estado.jugadores.filter(j => j.activo).length, que: 'jugadores',
      medio: fichas('filtrar', [['TODOS', 'Todos'], ...Object.entries(POSICIONES).map(([k, t]) => [k, k === 'MED' ? 'Medios' : t]), ...otros], filtro, 'Posición'),
      lado: html`${buscador(busqueda, 'Buscar')}<div class="segmentos vista-iconos" role="group" aria-label="Forma de ver">${[['tabla', 'lista', 'Ver en tabla'], ['cromos', 'plantilla', 'Ver los cromos']].map(([v, i, t]) => html`<button type="button" data-accion="m-modo" data-valor="${v}" aria-pressed="${String(modo === v)}" aria-label="${t}" title="${t}">${icono(i)}</button>`)}</div>` })}
      <div data-resultados>${resultados()}</div>${flotante('nuevo-jugador', 'Jugador')}`;
  },
  montar(el) { montarBuscador(el, t => { busqueda = t; el.querySelector('[data-resultados]').innerHTML = resultados(); }); },
});
