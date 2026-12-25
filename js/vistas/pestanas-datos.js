// Las pestañas de Datos. Las de Inteligencia deportiva y Valoraciones solo salen a los gestores.
import { INTELIGENCIA, VALORACIONES } from '../config.js';
import { esDeGestor } from '../asistencia.js';
import { lector } from '../valorar/datos.js';
import { escritorio } from '../escritorio.js';

/** `espacio`: la parte de Inteligencia que se está viendo, para que su pestaña siga marcada. `suya`: lo mismo con las valoraciones. */
export const pestanasDatos = (espacio, suya) => [['estadisticas', 'Equipo'], ['estadisticas/jugadores', 'Jugadores'],
  INTELIGENCIA.activa && esDeGestor() && [`estadisticas/inteligencia${espacio ? `/${espacio}` : ''}`, escritorio() ? INTELIGENCIA.pestana : INTELIGENCIA.pestanaMovil],
  lector() && [`estadisticas/valoraciones${suya ? `/${suya}` : ''}`, escritorio() ? VALORACIONES.pestana : VALORACIONES.pestanaMovil]].filter(Boolean);
