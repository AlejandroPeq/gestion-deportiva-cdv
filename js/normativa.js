// Normativa de multas 2026/27.
// Para cambiar importes o motivos basta con tocar este archivo. Los códigos
// (TARDE, MOVIL...) deben existir en el tipo motivo_sancion de la base de datos.
//
//   importe    euros por defecto (editable al poner la multa)
//   deportiva  sanción deportiva que se aplica por defecto
//   opcional   sanción deportiva que la normativa permite añadir ("y/o")

// Plazo de pago (nota 1): la multa se paga en las dos quedadas (entreno o partido) a las que va
// el jugador después de la infracción. Si no, en la 3.ª se duplica y en la 4.ª otra vez (MAX_RECARGOS).
// Si tampoco paga entonces, no es convocable hasta que pague. Lo calcula la base de
// datos con la asistencia y las convocatorias; cuántas quedadas, en `configuracion`
// (quedadas_para_pagar y quedadas_entre_recargos, supabase/2_tu_equipo.sql).
export const MAX_RECARGOS = 2;

export const CONTEXTOS = { ENTRENAMIENTO: 'Entrenamiento', PARTIDO: 'Partido' };

export const DEPORTIVAS = {
  NINGUNA: 'Ninguna',
  SIN_CONVOCAR: 'Sin convocar',
  PARTIDO_SANCION: '1 partido de sanción',
};

export const NORMATIVA = {
  ENTRENAMIENTO: {
    AUSENCIA_AVISO: { texto: 'Ausencia sin informar 2 h antes', importe: 3 },
    AUSENCIA_SIN_AVISO: { texto: 'Ausencia sin avisar', importe: 4 },
    TARDE: { texto: 'Llegar tarde sin informar', importe: 1 },
    TARDE_30: { texto: 'Llegar más de 30 min tarde', importe: 2 },
    ROPA: { texto: 'Olvidar ropa', importe: 1 },
    MOVIL: { texto: 'Uso del móvil', importe: 1 },
    RESPETO: { texto: 'Falta de respeto', importe: 10, opcional: 'PARTIDO_SANCION' },
  },
  PARTIDO: {
    AUSENCIA_AVISO: { texto: 'Ausencia sin informar 12 h antes', importe: 5, opcional: 'PARTIDO_SANCION' },
    TARDE: { texto: 'Llegar tarde', importe: 2 },
    TARDE_15: { texto: 'Llegar más de 15 min tarde', importe: 3 },
    TARDE_30: { texto: 'Llegar más de 30 min tarde', importe: 5, deportiva: 'SIN_CONVOCAR' },
    ROPA: { texto: 'Olvidar ropa de jugar', importe: 2, deportiva: 'SIN_CONVOCAR' },
    ROPA_CLUB: { texto: 'No llevar ropa del club', importe: 1 },
    MOVIL: { texto: 'Uso del móvil', importe: 1 },
    RESPETO: { texto: 'Falta de respeto', importe: 10, opcional: 'PARTIDO_SANCION' },
    NO_CONVOCADO: { texto: 'No ir al partido (no convocados)', importe: 1 },
    AMARILLA: { texto: 'Amarilla no propia del juego', importe: 3 },
    DOBLE_AMARILLA: { texto: 'Segunda amarilla', importe: 5 },
    ROJA: { texto: 'Tarjeta roja', importe: 8 },
  },
};

// Nombre corto por motivo para los rankings, que juntan entrenamiento y partido.
export const MOTIVOS = {
  TARDE: 'Tarde',
  TARDE_15: 'Tarde +15 min',
  TARDE_30: 'Tarde +30 min',
  AUSENCIA_AVISO: 'Aviso fuera de hora',
  AUSENCIA_SIN_AVISO: 'Sin avisar',
  MOVIL: 'Móvil',
  ROPA: 'Ropa',
  ROPA_CLUB: 'Ropa del club',
  RESPETO: 'Respeto',
  NO_CONVOCADO: 'No ir al partido',
  AMARILLA: 'Amarilla',
  DOBLE_AMARILLA: 'Segunda amarilla',
  ROJA: 'Roja',
};

/** Lo que hay que guardar de una multa que se pone al pasar lista (js/lista.js). Sin motivo, ninguna. */
export const deNorma = (contexto, motivo) => { const n = NORMATIVA[contexto][motivo]; return { p_multa: n ? motivo : null, p_importe: n?.importe ?? null, p_deportiva: n?.deportiva ?? null }; };

export const textoMotivo = s => NORMATIVA[s.contexto]?.[s.motivo]?.texto ?? MOTIVOS[s.motivo] ?? s.motivo;
