// Normativa de multas 2026/27.
// De aquí salen el importe que se propone al poner una multa y lo que se lee en «Normativa de multas» (js/normas.js):
// para cambiar importes, motivos o textos basta con tocar este archivo. Los códigos
// (TARDE, MOVIL...) deben existir en el tipo motivo_sancion de la base de datos.
//
//   texto      el motivo, en una línea
//   detalle    la letra pequeña: se lee al tocar el motivo en «Normativa de multas». Opcional
//   lista      cómo se llama al pasar lista, si `texto` no sirve (js/lista.js). Opcional
//   importe    euros por defecto (editable al poner la multa)
//   deportiva  sanción deportiva que se aplica por defecto
//   opcional   sanción deportiva que la normativa permite añadir ("y/o")

// Plazo de pago (nota 1): la multa se paga en las primeras quedadas (entreno o partido) a las que va
// el jugador después de la infracción. Si no, se duplica, hasta MAX_RECARGOS veces.
// Si tampoco paga entonces, no es convocable hasta que pague. Lo calcula la base de
// datos con la asistencia y las convocatorias. Cuántas quedadas no se escribe aquí: está en `configuracion`
// (quedadas_para_pagar y quedadas_entre_recargos, supabase/2_tu_equipo.sql), y de ahí lo lee la app (plazo(), en js/calculos.js).
// MAX_RECARGOS también está en la base de datos: no lo cambies solo aquí.
export const MAX_RECARGOS = 2;

/** La sección «Normativa de multas», en la ventana del avatar. */
export const SECCION = {
  activa: true,
  soloIdentificados: true, // false: también la ve quien aún no ha dicho quién es
  titulo: 'Normativa de multas',
  resumen: 'Motivos, importes y plazo de pago',
  pestanas: { ENTRENAMIENTO: 'Entrenos', PARTIDO: 'Partidos', PAGO: 'Pago' },
  ejemplo: ['PARTIDO', 'ROJA'], // con qué multa se explica el plazo
  // El plazo. Los números los pone la app; los recargos, un gestor a mano al editar la multa.
  pago: {
    intro: 'Se cuentan los entrenos y los partidos a los que vas después de la multa. Si no pagas a tiempo, un gestor le pone el recargo.',
    aTiempo: 'A tiempo',
    recargos: ['Primer recargo: el doble', 'Segundo recargo: otra vez el doble'],
    fin: ['No convocable', 'Si tampoco pagas entonces, hasta que lo hagas.'],
  },
  // Lo demás que hay que saber, plegado: [título, texto]
  notas: [
    ['Qué es una quedada', 'Cada entreno al que vas y cada partido al que te convocan, a partir del día siguiente a la multa. Si no vas, no cuenta.'],
    ['Si se repiten', 'Acumular multas, por el mismo motivo o por varios, puede llevar otra sanción: pagar siempre el doble, quedarse fuera de la convocatoria o no poder entrenar.'],
    ['Quién las paga', 'La plantilla y el cuerpo técnico.'],
  ],
};

export const CONTEXTOS = { ENTRENAMIENTO: 'Entrenamiento', PARTIDO: 'Partido' };

export const DEPORTIVAS = {
  NINGUNA: 'Ninguna',
  SIN_CONVOCAR: 'Sin convocar',
  PARTIDO_SANCION: '1 partido de sanción',
};

export const NORMATIVA = {
  ENTRENAMIENTO: {
    AUSENCIA_AVISO: { texto: 'Ausencia sin informar 2 h antes', detalle: 'Hay que avisar, como mínimo, 2 horas antes de la hora fijada.', lista: 'Avisó con menos de 2 h', importe: 3 },
    AUSENCIA_SIN_AVISO: { texto: 'Ausencia sin avisar', detalle: 'Faltar sin decir nada y sin una razón justificada.', lista: 'No avisó', importe: 4 },
    TARDE: { texto: 'Llegar tarde sin informar', detalle: 'Hay que avisar una hora antes de la hora fijada.', lista: 'Tarde sin avisar', importe: 1 },
    TARDE_30: { texto: 'Llegar más de 30 min tarde', lista: 'Más de 30 min', importe: 2 },
    ROPA: { texto: 'Olvidar ropa', detalle: 'La de entrenar, los martes y los jueves.', importe: 1 },
    MOVIL: { texto: 'Uso del móvil', detalle: 'Desde que el cuerpo técnico reúne al equipo.', importe: 1 },
    RESPETO: { texto: 'Falta de respeto', detalle: 'También provocar mal ambiente o peleas.', importe: 10, opcional: 'PARTIDO_SANCION' },
  },
  PARTIDO: {
    AUSENCIA_AVISO: { texto: 'Ausencia sin informar 12 h antes', detalle: 'Hay que avisar, como mínimo, 12 horas antes de la hora fijada.', lista: 'No avisó 12 h antes', importe: 5, opcional: 'PARTIDO_SANCION' },
    TARDE: { texto: 'Llegar tarde', lista: 'Tarde', importe: 2 },
    TARDE_15: { texto: 'Llegar más de 15 min tarde', lista: 'Más de 15 min', importe: 3 },
    TARDE_30: { texto: 'Llegar más de 30 min tarde', lista: 'Más de 30 min', importe: 5, deportiva: 'SIN_CONVOCAR' },
    ROPA: { texto: 'Olvidar ropa de jugar', importe: 2, deportiva: 'SIN_CONVOCAR' },
    ROPA_CLUB: { texto: 'No llevar ropa del club', detalle: 'Se va al partido con ella: polo, chándal…', importe: 1 },
    MOVIL: { texto: 'Uso del móvil', detalle: 'Desde que el cuerpo técnico reúne al equipo.', importe: 1 },
    RESPETO: { texto: 'Falta de respeto', detalle: 'A los compañeros o al entrenador.', importe: 10, opcional: 'PARTIDO_SANCION' },
    NO_CONVOCADO: { texto: 'No ir al partido (no convocados)', importe: 1 },
    AMARILLA: { texto: 'Amarilla no propia del juego', importe: 3 },
    DOBLE_AMARILLA: { texto: 'Segunda amarilla', detalle: 'Por una acción no propia del juego.', importe: 5 },
    ROJA: { texto: 'Tarjeta roja', detalle: 'Por una acción no propia del juego.', importe: 8 },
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

/** Familias de motivos, con su icono (js/ui.js): la araña del podio, en el orden en que se dibuja, y «Normativa de multas». */
export const FAMILIAS = {
  puntualidad: { texto: 'Puntualidad', icono: 'reloj', motivos: ['TARDE', 'TARDE_15', 'TARDE_30'] },
  ausencias: { texto: 'Ausencias', icono: 'ausencia', motivos: ['AUSENCIA_AVISO', 'AUSENCIA_SIN_AVISO', 'NO_CONVOCADO'] },
  movil: { texto: 'Móvil', icono: 'movil', motivos: ['MOVIL'] },
  respeto: { texto: 'Respeto', icono: 'respeto', motivos: ['RESPETO'] },
  ropa: { texto: 'Ropa', icono: 'plantilla', motivos: ['ROPA', 'ROPA_CLUB'] },
  tarjetas: { texto: 'Tarjetas', icono: 'tarjeta', motivos: ['AMARILLA', 'DOBLE_AMARILLA', 'ROJA'] },
};
/** La de un motivo. Uno nuevo sin familia cuenta en «Respeto». */
export const familia = m => Object.values(FAMILIAS).find(f => f.motivos.includes(m)) ?? FAMILIAS.respeto;

/** Lo que hay que guardar de una multa que se pone al pasar lista (js/lista.js). Sin motivo, ninguna. */
export const deNorma = (contexto, motivo) => { const n = NORMATIVA[contexto][motivo]; return { p_multa: n ? motivo : null, p_importe: n?.importe ?? null, p_deportiva: n?.deportiva ?? null }; };

export const textoMotivo = s => NORMATIVA[s.contexto]?.[s.motivo]?.texto ?? MOTIVOS[s.motivo] ?? s.motivo;
