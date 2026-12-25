// Los accesos a las valoraciones, en Inicio y en el partido. A quien no le toca, nada.
import { VALORACIONES } from '../config.js';
import { partido } from '../datos.js';
import { html, icono, diaISO, hora, aFecha } from '../ui.js';
import { nombreEquipo } from '../vistas/comunes.js';
import { cargarMia, cargarTodo, porValorar, lector, sinMisNotas, resultados } from './datos.js';

const semana = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });
/** «hasta hoy a las 21:00», «hasta el domingo a las 21:00». */
export function hasta(cuando) {
  const d = aFecha(cuando), m = new Date(); m.setDate(m.getDate() + 1);
  return `hasta ${diaISO(d) === diaISO() ? 'hoy' : diaISO(d) === diaISO(m) ? 'mañana' : `el ${semana.format(d)}`} a las ${hora(cuando)}`;
}
const X = VALORACIONES.tarjeta, S = VALORACIONES.staff;
const poner = (t, p, cuando) => t.replace('{rival}', nombreEquipo(p.rival)).replace('{cuando}', hasta(cuando));
const pieza = (ruta, titulo, texto, boton) => html`<a class="pieza ancha plan-equipo" href="#/${ruta}">${icono('valorar')}<span><strong>${titulo}</strong><small>${texto}</small></span><b>${boton}</b></a>`;

export function tarjetaValorar() {
  cargarMia(); cargarTodo();
  const v = porValorar(), t = sinMisNotas();
  if (v) return pieza('valorar', X.titulo, poner(X.texto, partido(v.partido), v.cierra), X.boton);
  return t ? pieza(`estadisticas/valoraciones/partido/${t.id}`, S.titulo, poner(X.texto, t.p, t.cierra), X.boton) : '';
}
/** En la ficha de un jugador, para los gestores. */
export const enlaceJugador = id => lector() && html`<a class="conv-once" href="#/estadisticas/valoraciones/jugador/${id}">${icono('valorar')}<span><strong>${VALORACIONES.pestana}</strong><small>${VALORACIONES.staff.ficha}</small></span>${icono('siguiente')}</a>`;
/** En la ficha del partido: al jugador, para valorar; a los gestores, los resultados. */
export function enlacePartido(id) {
  cargarMia(); cargarTodo();
  const v = porValorar(), x = lector() && resultados()?.partidos.find(y => y.id === id);
  const fila = (ruta, titulo, texto) => html`<a class="conv-once" href="#/${ruta}">${icono('valorar')}<span><strong>${titulo}</strong><small>${texto}</small></span>${icono('siguiente')}</a>`;
  return html`${v?.partido === id && fila('valorar', X.titulo, hasta(v.cierra).replace(/^h/, 'H'))}${x && fila(`estadisticas/valoraciones/partido/${id}`, VALORACIONES.pestana, `Han valorado ${x.han} de ${x.pueden}`)}`;
}
