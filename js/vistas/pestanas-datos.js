// Las pestañas de Datos. La de Inteligencia deportiva solo sale a los gestores.
import { INTELIGENCIA } from '../config.js';
import { esDeGestor } from '../asistencia.js';
import { escritorio } from '../escritorio.js';

/** `espacio`: la parte de Inteligencia que se está viendo, para que su pestaña siga marcada. */
export const pestanasDatos = espacio => [['estadisticas', 'Equipo'], ['estadisticas/jugadores', 'Jugadores'],
  INTELIGENCIA.activa && esDeGestor() && [`estadisticas/inteligencia${espacio ? `/${espacio}` : ''}`, escritorio() ? INTELIGENCIA.pestana : INTELIGENCIA.pestanaMovil]].filter(Boolean);
