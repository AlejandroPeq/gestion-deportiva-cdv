// Eventos del equipo (comidas, cenas, reuniones…): lo que se puede ajustar sin tocar el resto del código.
// Las tablas están en supabase/26_eventos.sql y las pantallas en js/vistas/eventos.js y js/vistas/evento.js.

/**
 * Tipos de evento. La clave (MAYÚSCULAS y _) se guarda en la base de datos: no la cambies si ya hay eventos.
 *   texto   nombre en la app
 *   icono   un icono de js/ui.js
 *   mesa    true: los asistentes se ven sentados a una mesa y las opciones se llaman «menús»
 *   titulo  lo que se propone al crear uno
 *   hora    hora que se propone
 */
export const TIPOS = {
  COMIDA: { texto: 'Comida', icono: 'cubiertos', mesa: true, titulo: 'Comida de equipo', hora: '14:30' },
  CENA: { texto: 'Cena', icono: 'copa', mesa: true, titulo: 'Cena de equipo', hora: '21:30' },
  REUNION: { texto: 'Reunión', icono: 'respeto', mesa: false, titulo: 'Reunión del equipo', hora: '20:00' },
  PLAN: { texto: 'Otro plan', icono: 'entrada', mesa: false, titulo: 'Plan de equipo', hora: '18:00' },
};
export const tipoDe = e => TIPOS[e?.tipo] ?? { texto: 'Evento', icono: 'entrada', mesa: false, titulo: '', hora: '20:00' };

/**
 * Cargos de quien va sin ser jugador. La clave se guarda en la base de datos (supabase/29_evento_invitados.sql).
 * TECNICO (se elige de la lista del cuerpo técnico) y ACOMPANANTE (viene con un jugador) los usa el código: no las quites.
 */
export const CARGOS = {
  TECNICO: 'Cuerpo técnico',
  DIRECCION: 'Dirección',
  ACOMPANANTE: 'Acompañante',
  COLABORADOR: 'Colaborador',
  OTRO: 'Otro',
};

/** Grupos que salen al añadir un menú. elegir: cada uno pide el suyo; si no, es para todos. */
export const GRUPOS = [
  { grupo: 'Entrantes', elegir: false, ejemplo: 'Jamón ibérico\nCroquetas caseras' },
  { grupo: 'Principal', elegir: true, ejemplo: 'Solomillo a la brasa\nLubina al horno' },
  { grupo: 'Postre', elegir: true, ejemplo: 'Tarta de queso\nFruta de temporada' },
  { grupo: 'Bebida', elegir: false, ejemplo: 'Agua, refrescos, vino y café' },
];

/** Horas desde el inicio en que un evento sigue saliendo como el actual. */
export const HORAS_EVENTO = 6;
/** Días antes del evento, y hora, que se proponen como fecha límite para responder. */
export const LIMITE = { dias: 3, hora: '21:00' };
