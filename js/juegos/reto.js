// El reto de la jornada: cómo se leen las preguntas y las respuestas que manda la base de datos. Sin pantalla.
import { JUEGOS } from '../config.js';
import { jugador } from '../datos.js';
import { aliasCorto } from '../ui.js';

const R = JUEGOS.reto;
export const pregunta = q => R.preguntas[q.clave]?.texto ?? '';
/** true si se elige entre jugadores. */
export const dePersonas = q => !R.preguntas[q.clave]?.opciones;
export const respuesta = (q, v) => R.preguntas[q.clave]?.opciones?.[v] ?? (v === 'ninguno' ? R.textos.ninguno : aliasCorto(jugador(v)));
/** ¿Acertó la pregunta `i`? null si no se puede saber. */
export const acierto = (q, v) => (q.buenas ? q.buenas.includes(v) : null);
