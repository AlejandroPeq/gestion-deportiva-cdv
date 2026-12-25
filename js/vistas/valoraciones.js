// Datos > Rendimiento (las valoraciones): solo para gestores. Los del cuerpo técnico ponen además sus notas.
import { VALORACIONES } from '../config.js';
import { jugador } from '../datos.js';
import { html, icono, avatar, alias, segmentos } from '../ui.js';
import { volver } from './comunes.js';
import { pestanasDatos } from './pestanas-datos.js';
import { flecha } from '../inteligencia/piezas.js';
import { listos as deInteligencia } from '../inteligencia/estilos.js';
import { listos } from '../valorar/estilos.js';
import { DEMARCACION, demarcacion } from '../calculos.js';
import { puntua } from '../valorar/datos.js';
import { ambito, filas, sinNada, elegirPartido, marcha, explicacion, detalle, nota, ordenElegido, verPartido, accionesValoraciones } from '../valorar/resultados.js';

await Promise.all([listos, deInteligencia]);
const RUTA = 'estadisticas/valoraciones';

const fila = (f, abierto) => html`<li><a class="fila" href="#/${RUTA}/jugador/${f.id}">${avatar(f.j)}<span class="cuerpo"><strong>${alias(f.j)}</strong><small>${DEMARCACION[f.j.posicion_detalle] ? demarcacion(f.j) : ''}</small></span>
  ${abierto && puntua() ? html`<span class="vl-nota vl-Y"><b>${f.puestas}<small>/${f.cs.length}</small></b><small>Tus notas</small></span>`
    : abierto ? icono('siguiente') : html`${f.va ? flecha(f.va, f.va) : ''}${f.Y != null && html`<span class="vl-nota vl-Y"><b>${nota(f.Y)}</b><small>Tú</small></span>`}<span class="vl-nota vl-V"><b>${nota(f.V)}</b><small>Vestuario</small></span>`}</a></li>`;

export default {
  seccion: 'estadisticas',
  pestanas: ([que, id]) => pestanasDatos(null, que && `${que}/${id}`),
  titulo: ([que, id]) => (que === 'jugador' && jugador(id) ? alias(jugador(id)) : VALORACIONES.pestana),
  alEntrar([que, id]) { if (que === 'partido') verPartido(id); },
  acciones: accionesValoraciones,
  pintar([que, id]) {
    const nada = sinNada();
    if (nada) return html`<div class="vl in">${que === 'jugador' && volver(RUTA, VALORACIONES.pestana)}${nada}</div>`;
    const a = ambito();
    if (que === 'jugador') return html`<div class="vl in">${volver(RUTA, VALORACIONES.pestana)}${elegirPartido(a)}${detalle(id, a)}</div>`;
    return html`<div class="vl in"><header class="titulo-vista"><h1>${VALORACIONES.pestana}</h1></header>${elegirPartido(a)}${marcha(a)}
      ${!a.uno?.abierto && segmentos('vl-orden', [['puesto', 'Por posición'], ['nota', 'Por nota']], ordenElegido(), 'Orden')}
      <ul class="lista">${filas(a).map(f => fila(f, a.uno?.abierto))}</ul>${explicacion()}</div>`;
  },
};
