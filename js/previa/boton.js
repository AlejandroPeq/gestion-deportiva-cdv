// El botón «Previa» de la ficha de un partido. Va aparte para no cargar la previa hasta que se abre.
import { PREVIA } from '../config.js';
import { estado } from '../datos.js';
import { esPropio } from '../calculos.js';
import { icono, aFecha } from '../ui.js';
import { leerActas } from './datos.js';

/** Quién la ve: los gestores y, si PREVIA.jugadores, todo el equipo. */
export const vePrevia = () => PREVIA.activa && (PREVIA.jugadores || estado.esEditor);
/** Mientras el partido de liga no ha empezado. */
export function conPrevia(p) {
  const si = vePrevia() && !esPropio(p) && p.rffm_rival != null && p.estado !== 'JUGADO' && aFecha(p.fecha) > Date.now();
  if (si) adelantar(p.rffm_rival);
  return si;
}
/** Con el botón a la vista se van trayendo la pantalla y las actas, para que al pulsarlo se abra de una vez. */
let adelantado = null;
function adelantar(rival) {
  if (adelantado === rival) return;
  adelantado = rival;
  setTimeout(() => { leerActas(rival); import('../vistas/previa.js').catch(() => { adelantado = null; }); }, 300); // primero, la ficha
}
export const rutaPrevia = p => `partido/${p.id}/rival`;
/** Para opciones() (js/vistas/comunes.js), en el cartel de los gestores. */
export const opcionPrevia = p => conPrevia(p) && { icono: icono('ojo'), texto: PREVIA.boton, largo: PREVIA.textoBoton, ruta: rutaPrevia(p) };
