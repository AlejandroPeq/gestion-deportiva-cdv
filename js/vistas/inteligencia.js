// Datos > Inteligencia deportiva (solo gestores): el equipo, el vestuario y el ADN, y el simulador de la clasificación.
// Cálculos y pantallas en js/inteligencia/. Todo se ajusta en INTELIGENCIA (js/config.js).
import { INTELIGENCIA } from '../config.js';
import { esDeGestor } from '../asistencia.js';
import { html, icono, vacio } from '../ui.js';
import { pestanasDatos } from './pestanas-datos.js';
import { listos } from '../inteligencia/estilos.js';
import { pintarEquipo, accionesEquipo } from '../inteligencia/equipo.js';
import { pintarVestuario, accionesVestuario } from '../inteligencia/vestuario.js';
import { pintarAdn } from '../inteligencia/adn.js';
import { pintarSimulador, accionesSimulador, montarSimulador } from '../inteligencia/simulador.js';

await listos; // con sus estilos ya puestos, la pantalla no da un salto al abrir
const RUTA = 'estadisticas/inteligencia', PANTALLAS = { vestuario: pintarVestuario, adn: pintarAdn, simulador: pintarSimulador };
let entra = false;

const espacios = actual => html`<nav class="in-espacios" aria-label="${INTELIGENCIA.pestana}">${Object.entries(INTELIGENCIA.espacios).map(([k, x]) => html`<a class="${k}" href="#/${RUTA}${k === 'equipo' ? '' : `/${k}`}" ${k === actual && html`aria-current="page"`}>${icono(x.icono)}<span><strong>${x.nombre}</strong><small>${x.texto}</small></span></a>`)}</nav>`;

export default {
  seccion: 'estadisticas',
  pestanas: ([espacio]) => pestanasDatos(espacio),
  titulo: ([espacio]) => (espacio === 'simulador' ? INTELIGENCIA.simulador.titulo : INTELIGENCIA.pestana),
  alEntrar: () => { entra = true; },
  acciones: { ...accionesEquipo, ...accionesVestuario, ...accionesSimulador },
  pintar([espacio = 'equipo']) {
    if (!esDeGestor() || !INTELIGENCIA.activa) return vacio('Solo para gestores', 'Entra con tu usuario desde el botón de arriba para ver esta parte.');
    return html`<div class="in in-${espacio} ${entra && 'in-entra'}">${espacio !== 'simulador' && html`<header class="titulo-vista"><h1>${INTELIGENCIA.pestana}</h1></header>${espacios(espacio)}`}${(PANTALLAS[espacio] ?? pintarEquipo)()}</div>`;
  },
  montar(el, [espacio]) {
    if (espacio === 'simulador') montarSimulador(el);
    entra = false;
  },
};
