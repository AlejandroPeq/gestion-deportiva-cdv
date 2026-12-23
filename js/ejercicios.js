// Entrenos: categorías, sesiones tipo y el catálogo de ejercicios que trae la app.
// Es configuración: se puede cambiar sin tocar el resto del código, y lo enumera js/config.js.
// Tras cambiar algo, sube VERSION en sw.js para que los móviles se actualicen.
//
// Hay dos formas de tener ejercicios propios:
//   1. Sin tocar ficheros: en la app, Entrenos > Ejercicios > «+ Ejercicio» (o desde la pizarra de
//      un entreno, «Guardar en mis ejercicios»). Se guardan en la tabla `ejercicios` de Supabase y
//      solo los ve ese equipo.
//   2. Aquí, para que vengan de serie (en otro equipo o en otra instalación): añade un objeto a
//      CATALOGO. Lo más fácil es dibujarlo en la pizarra y pulsar Campo > «Copiar para el
//      catálogo»: copia el objeto ya hecho, con su `tablero`, para pegarlo al final de la lista.

// ---- Ajustes -----------------------------------------------------------------------
export const ENTRENOS = {
  /** Duración con la que se abre un entreno nuevo, en minutos (15 a 240). */
  duracion: 90,
  /** Botones de duración rápida al crear un entreno. */
  duraciones: [60, 75, 90, 105, 120],
  /** Lugar que se propone en un entreno nuevo (vacío: ninguno). */
  lugar: 'Palomeras Bajas',
  /** Hora a la que se propone un entreno nuevo (HH:MM). */
  hora: '21:00',
  /** Mostrar el catálogo de serie junto a los ejercicios propios (false: solo los propios). */
  catalogo: true,
};

// ---- Categorías ----------------------------------------------------------------------
/**
 * Clave: [nombre, color]. Las claves son mayúsculas sin espacios (A-Z y _). Se pueden añadir
 * más: la base de datos acepta cualquier clave con ese formato. Los colores son tonos de la paleta de
 * la app (azules y neutros); se adaptan solos al color de MARCA.
 */
export const CATEGORIAS = {
  ACTIVACION: ['Activación', '#dbe5ff'], TECNICA: ['Técnica', '#8fb4ff'], POSESION: ['Posesión', '#6f93ff'], TACTICA: ['Táctica', '#3d6bff'], FINALIZACION: ['Finalización', '#2547d0'],
  FISICO: ['Físico', '#b3c7ff'], ABP: ['Balón parado', '#5a6fb8'], PARTIDO: ['Partido', '#f5f6f8'], CALMA: ['Vuelta a la calma', '#a3a9bf'],
};
/** Nombre de cada nivel de intensidad, del 1 al 5. */
export const INTENSIDAD = ['', 'Muy suave', 'Suave', 'Media', 'Alta', 'Máxima'];

// ---- Sesiones tipo ---------------------------------------------------------------------
/**
 * Planes que se ofrecen al crear un entreno. `plan`: [id del ejercicio del CATALOGO, peso].
 * Los minutos se reparten según el peso y la duración elegida, en múltiplos de 5.
 */
export const SESIONES = {
  intensidad: { texto: 'Intensidad', titulo: 'Sesión de intensidad', objetivo: 'Duelos, presión tras pérdida y finalización a ritmo de partido.', plan: [['movilidad', 10], ['rondo', 12], ['posesion-comodines', 16], ['presion', 15], ['tres-dos', 14], ['reducido', 18], ['calma', 7]] },
  tactica: { texto: 'Táctica', titulo: 'Sesión táctica', objetivo: 'Salida de balón, línea defensiva y estrategia.', plan: [['rondo', 12], ['rueda', 10], ['salida', 18], ['basculacion', 14], ['corner', 10], ['once', 20], ['calma', 6]] },
  previa: { texto: 'Previa', titulo: 'Previa de partido', objetivo: 'Activar, repasar el balón parado y llegar frescos.', plan: [['movilidad', 10], ['rondo', 12], ['uno-uno', 8], ['corner', 12], ['falta-lateral', 10], ['centros', 10], ['calma', 8]] },
  recuperacion: { texto: 'Recuperación', titulo: 'Recuperación', objetivo: 'Descargar a los que jugaron y mantener al resto.', plan: [['movilidad', 14], ['rueda', 14], ['rondo', 14], ['calma', 18]] },
  blanco: { texto: 'En blanco', titulo: 'Entrenamiento', objetivo: '', plan: [] },
};

// ---- Catálogo -----------------------------------------------------------------------------
// Cada ejercicio: id (único, sin espacios), nombre, categoria (clave de CATEGORIAS), minutos,
// intensidad (1 a 5), campo ('completo', 'medio', 'area' o 'libre') y descripcion. Y su dibujo,
// de una de estas dos formas:
//   tablero   el objeto que da «Copiar para el catálogo» en la pizarra (con todas sus fases), o
//   piezas    a mano, con estas ayudas. Coordenadas: x de 0 a 100 a lo ancho; y de 0 a 100
//             (154 en campo completo) de arriba abajo, con la portería rival arriba.
//               j(id, peto, x, y, rol, número)   jugador. Peto: 0 blanco, 1 azul, 2 naranja,
//                                                3 amarillo, 4 verde. Rol: POR, DEF, MED o DEL
//                                                (sirve para el reparto automático de jugadores)
//               m(material, x, y, giro)          balon, cono, plato, pica, aro, valla, escalera,
//                                                muneco, mini o porteria
//               zona(x, y, ancho, alto, color)   rectángulo; color de 0 a 3
//             y pasos: una lista de flechas por fase. Cada flecha es [tipo, desde, hasta,
//             ...puntos intermedios]; tipo: carrera, pase, conduccion o tiro; desde y hasta,
//             un id de pieza o un punto [x, y]. La fase siguiente sale sola de las flechas.
const j = (id, e, x, y, r, n) => ({ id, t: 'j', e, n: n ?? id.replace(/\D/g, ''), ...(r && { r }), x, y });
const m = (t, x, y, a) => ({ t, x, y, ...(a && { a }) });
const zona = (x, y, w, h, c = 0) => ({ t: 'zona', x, y, w, h, c });
const redondo = n => Math.round(n * 10) / 10;

export const CATALOGO = [
  {
    id: 'movilidad',
    nombre: 'Movilidad en dos filas',
    categoria: 'ACTIVACION',
    minutos: 10,
    intensidad: 2,
    campo: 'libre',
    descripcion: 'Dos filas, ida y vuelta: movilidad articular, skipping, talones al glúteo, desplazamiento lateral y cambios de ritmo. Terminar con tres aceleraciones progresivas.',
    piezas: [j('a1', 0, 34, 86), j('a2', 0, 34, 96), j('b1', 1, 66, 86), j('b2', 1, 66, 96), ...[72, 54, 36, 18].flatMap(y => [m('cono', 34, y), m('cono', 66, y)])],
    pasos: [[['carrera', 'a1', [26, 8], [26, 45]], ['carrera', 'b1', [74, 8], [74, 45]]], [['carrera', 'a1', [14, 92], [12, 60]], ['carrera', 'b1', [86, 92], [88, 60]], ['carrera', 'a2', [26, 10], [26, 50]], ['carrera', 'b2', [74, 10], [74, 50]]]],
  },
  {
    id: 'rondo',
    nombre: 'Rondo 4 contra 2',
    categoria: 'ACTIVACION',
    minutos: 12,
    intensidad: 3,
    campo: 'libre',
    descripcion: 'Cuadro de 10 × 10 m. Máximo dos toques. Quien pierde el balón entra al medio. Con diez pases seguidos, los de dentro repiten.\n\nConsignas: perfil abierto, pase al pie alejado y apoyos a los dos lados del poseedor.',
    piezas: [zona(50, 50, 66, 66), j('a1', 0, 19, 50), j('a2', 0, 50, 19), j('a3', 0, 81, 50), j('a4', 0, 50, 81), j('d1', 2, 43, 46), j('d2', 2, 58, 56), m('balon', 23, 54)],
    pasos: [[['pase', 'a1', 'a2'], ['carrera', 'd1', [42, 32]], ['carrera', 'd2', [56, 44]]], [['pase', 'a2', 'a3'], ['carrera', 'd1', [58, 34]], ['carrera', 'd2', [66, 54]]], [['pase', 'a3', 'a4'], ['carrera', 'd2', [62, 66]], ['carrera', 'd1', [52, 48]]], [['pase', 'a4', 'a1'], ['carrera', 'd1', [36, 56]]]],
  },
  {
    id: 'rueda',
    nombre: 'Rueda de pases en rombo',
    categoria: 'TECNICA',
    minutos: 12,
    intensidad: 2,
    campo: 'libre',
    descripcion: 'Pase y seguir al puesto siguiente. Tres minutos por sentido.\n\nVariantes: pared antes del pase largo, dejada de cara, dos balones a la vez.\n\nConsignas: control orientado, pase tenso y desmarque de apoyo antes de recibir.',
    piezas: [m('cono', 50, 12), m('cono', 84, 50), m('cono', 50, 88), m('cono', 16, 50), j('a1', 0, 50, 80), j('a5', 0, 50, 94), j('a2', 0, 78, 50), j('a3', 0, 50, 20), j('a4', 0, 22, 50), m('balon', 53, 76)],
    pasos: [[['pase', 'a1', 'a2'], ['carrera', 'a1', [70, 62]]], [['pase', 'a2', 'a3'], ['carrera', 'a2', [64, 28]]], [['pase', 'a3', 'a4'], ['carrera', 'a3', [32, 34]]], [['pase', 'a4', 'a5'], ['carrera', 'a4', [38, 72]]]],
  },
  {
    id: 'circuito-tecnico',
    nombre: 'Conducción, pared y tiro',
    categoria: 'TECNICA',
    minutos: 15,
    intensidad: 3,
    campo: 'medio',
    descripcion: 'Salida en eslalon, pared con el apoyo y finalización. Dos filas a la vez, una por cada perfil. Cambiar de apoyo cada dos minutos.',
    piezas: [j('p1', 4, 50, 5, 'POR'), j('a1', 0, 30, 90), j('a2', 0, 30, 99), j('s1', 1, 46, 40), ...[78, 68, 58].map(y => m('cono', 30, y)), m('balon', 33, 86)],
    pasos: [[['conduccion', 'a1', [36, 52], [24, 73], [36, 64]]], [['pase', 'a1', 's1'], ['carrera', 'a1', [34, 30]]], [['pase', 's1', 'a1']], [['tiro', 'a1', [56, 0]], ['carrera', 'p1', [54, 4]]]],
  },
  {
    id: 'posesion-comodines',
    nombre: 'Posesión 4 contra 4 con 3 comodines',
    categoria: 'POSESION',
    minutos: 16,
    intensidad: 4,
    campo: 'libre',
    descripcion: 'Espacio de 30 × 25 m. Cuatro series de tres minutos. Los verdes juegan siempre con quien tiene el balón: siete contra cuatro.\n\nConsignas: mantener anchura y profundidad, atraer para soltar y presión inmediata tras pérdida. Doce pases valen un punto.',
    piezas: [zona(50, 50, 90, 86), j('a1', 0, 22, 24, 'DEF'), j('a2', 0, 78, 24, 'DEF'), j('a3', 0, 24, 76, 'MED'), j('a4', 0, 76, 76, 'DEL'), j('b1', 2, 36, 38, 'DEF'), j('b2', 2, 62, 36, 'DEF'), j('b3', 2, 38, 62, 'MED'), j('b4', 2, 62, 64, 'DEL'), j('c1', 4, 50, 50, 'MED'), j('c2', 4, 8, 50, 'MED'), j('c3', 4, 92, 50, 'MED'), m('balon', 26, 28)],
    pasos: [[['pase', 'a1', 'c1'], ['carrera', 'b1', [43, 44]], ['carrera', 'b3', [45, 57]]], [['pase', 'c1', 'c3'], ['carrera', 'a4', [82, 82]], ['carrera', 'b2', [80, 42]]], [['pase', 'c3', 'a4'], ['carrera', 'b4', [72, 72]]], [['pase', 'a4', 'a3'], ['carrera', 'b3', [32, 68]]]],
  },
  {
    id: 'juego-posicion',
    nombre: 'Juego de posición en tres zonas',
    categoria: 'POSESION',
    minutos: 18,
    intensidad: 4,
    campo: 'completo',
    descripcion: 'Progresar de una zona a la siguiente con superioridad. Solo se cambia de zona con pase o conducción que supere línea. Si el rival roba, ataca la portería contraria en diez segundos.\n\nConsignas: buscar al hombre libre, tercer hombre y ocupación de los cinco carriles.',
    piezas: [zona(50, 125, 96, 48, 0), zona(50, 77, 96, 44, 1), zona(50, 29, 96, 48, 2), j('p1', 4, 50, 147, 'POR'), j('a4', 0, 34, 132, 'DEF'), j('a5', 0, 66, 132, 'DEF'), j('a3', 0, 12, 110, 'DEF'), j('a2', 0, 88, 110, 'DEF'), j('a6', 0, 50, 104, 'MED'), j('a8', 0, 30, 78, 'MED'), j('a10', 0, 68, 72, 'MED'), j('a11', 0, 14, 40, 'DEL'), j('a9', 0, 50, 30, 'DEL'), j('a7', 0, 86, 40, 'DEL'), j('b9', 2, 42, 118, 'DEL'), j('b7', 2, 62, 118, 'DEL'), j('b8', 2, 42, 86, 'MED'), j('b6', 2, 58, 88, 'MED'), j('b4', 2, 40, 42, 'DEF'), j('b5', 2, 60, 44, 'DEF'), m('balon', 38, 137)],
    pasos: [[['pase', 'a4', 'a5'], ['carrera', 'b9', [57, 125]], ['carrera', 'b7', [71, 122]]], [['pase', 'a5', 'a6'], ['carrera', 'a10', [76, 64]]], [['pase', 'a6', 'a10'], ['carrera', 'a7', [88, 24]], ['carrera', 'b6', [68, 76]]], [['pase', 'a10', 'a7'], ['carrera', 'a9', [52, 14]], ['carrera', 'a11', [26, 18]]]],
  },
  {
    id: 'presion',
    nombre: 'Presión tras pérdida',
    categoria: 'TACTICA',
    minutos: 15,
    intensidad: 5,
    campo: 'medio',
    descripcion: 'Seis contra seis en medio campo. A la señal, el equipo con balón lo entrega al rival y tiene cinco segundos para recuperarlo. Si no lo logra, repliega tras la línea.\n\nConsignas: el más cercano salta al balón, los siguientes cierran líneas de pase y la última línea aprieta hacia delante.',
    piezas: [zona(50, 54, 84, 58, 2), j('a1', 0, 50, 42, 'DEL'), j('a2', 0, 26, 46, 'DEL'), j('a3', 0, 74, 48, 'DEL'), j('a4', 0, 36, 66, 'MED'), j('a5', 0, 64, 66, 'MED'), j('a6', 0, 50, 80, 'DEF'), j('b1', 2, 46, 54, 'MED'), j('b2', 2, 22, 32, 'DEF'), j('b3', 2, 78, 34, 'DEF'), j('b4', 2, 58, 32, 'DEF'), j('b5', 2, 20, 70, 'DEL'), j('b6', 2, 80, 68, 'DEL'), m('balon', 44, 59)],
    pasos: [[['carrera', 'a1', [47, 46]], ['carrera', 'a4', [40, 59]], ['carrera', 'a5', [55, 57]], ['carrera', 'a2', [30, 40]], ['carrera', 'a3', [68, 40]], ['carrera', 'a6', [50, 70]]], [['pase', 'b1', 'b4'], ['carrera', 'a1', [55, 40]], ['carrera', 'a3', [72, 36]]], [['carrera', 'a1', [58, 36]], ['carrera', 'a5', [54, 46]]]],
  },
  {
    id: 'salida',
    nombre: 'Salida de balón con tres',
    categoria: 'TACTICA',
    minutos: 18,
    intensidad: 3,
    campo: 'completo',
    descripcion: 'El pivote se mete entre centrales y los laterales ganan altura. El rival presiona con tres, sin robar en los primeros intentos; después, presión real.\n\nConsignas: atraer por un lado para salir por el otro, portero como hombre libre y extremos por dentro.',
    piezas: [j('p1', 4, 50, 147, 'POR'), j('a4', 0, 36, 130, 'DEF'), j('a5', 0, 64, 130, 'DEF'), j('a3', 0, 12, 116, 'DEF'), j('a2', 0, 88, 116, 'DEF'), j('a6', 0, 50, 112, 'MED'), j('a8', 0, 34, 92, 'MED'), j('a10', 0, 66, 92, 'MED'), j('a11', 0, 12, 66, 'DEL'), j('a9', 0, 50, 58, 'DEL'), j('a7', 0, 88, 66, 'DEL'), j('b9', 2, 50, 120, 'DEL'), j('b11', 2, 28, 112, 'DEL'), j('b7', 2, 72, 112, 'DEL'), m('balon', 54, 143)],
    pasos: [[['carrera', 'a6', [50, 132]], ['carrera', 'a4', [24, 130]], ['carrera', 'a5', [76, 130]], ['carrera', 'a3', [8, 96]], ['carrera', 'a2', [92, 96]]], [['pase', 'p1', 'a4'], ['carrera', 'b11', [26, 121]], ['carrera', 'b9', [40, 125]]], [['pase', 'a4', 'a6'], ['carrera', 'a11', [26, 76]], ['carrera', 'a7', [76, 76]]], [['pase', 'a6', 'a5'], ['carrera', 'b7', [74, 122]]], [['pase', 'a5', 'a2'], ['carrera', 'a10', [74, 84]]]],
  },
  {
    id: 'basculacion',
    nombre: 'Basculación de la línea de cuatro',
    categoria: 'TACTICA',
    minutos: 12,
    intensidad: 3,
    campo: 'medio',
    descripcion: 'El balón circula por fuera y la línea bascula junta: sale el lateral, cubre el central y cierra el lado contrario. Distancia máxima entre defensas de ocho metros.\n\nConsignas: orientación corporal, achique tras pase atrás y marcas en el área.',
    piezas: [j('p1', 4, 50, 7, 'POR'), j('a3', 0, 80, 34, 'DEF'), j('a4', 0, 60, 30, 'DEF'), j('a5', 0, 40, 30, 'DEF'), j('a2', 0, 20, 34, 'DEF'), j('a6', 0, 50, 46, 'MED'), j('b7', 2, 10, 58, 'DEL'), j('b8', 2, 36, 70, 'MED'), j('b6', 2, 64, 70, 'MED'), j('b11', 2, 90, 58, 'DEL'), j('b9', 2, 50, 30, 'DEL'), m('balon', 14, 62)],
    pasos: [[['carrera', 'a2', [14, 48]], ['carrera', 'a5', [28, 36]], ['carrera', 'a4', [44, 31]], ['carrera', 'a3', [62, 33]], ['carrera', 'a6', [34, 52]]], [['pase', 'b7', 'b8'], ['carrera', 'a2', [20, 42]], ['carrera', 'a6', [42, 58]]], [['pase', 'b8', 'b6'], ['carrera', 'a6', [56, 56]], ['carrera', 'a3', [72, 38]]], [['pase', 'b6', 'b11'], ['carrera', 'a3', [86, 47]], ['carrera', 'a4', [72, 36]], ['carrera', 'a5', [55, 31]], ['carrera', 'a2', [38, 33]], ['carrera', 'a6', [66, 52]]]],
  },
  {
    id: 'tres-dos',
    nombre: 'Ataque 3 contra 2',
    categoria: 'FINALIZACION',
    minutos: 15,
    intensidad: 4,
    campo: 'medio',
    descripcion: 'Oleadas de tres atacantes contra dos defensas y portero. Ocho segundos para terminar. Los defensas que roban salen a portería en el centro del campo.\n\nConsignas: fijar al defensa antes de soltar, desmarque por fuera y llegada al segundo palo.',
    piezas: [j('p1', 4, 50, 5, 'POR'), j('d1', 2, 40, 34, 'DEF'), j('d2', 2, 60, 34, 'DEF'), j('a10', 0, 50, 82, 'MED'), j('a11', 0, 20, 84, 'DEL'), j('a7', 0, 80, 84, 'DEL'), m('balon', 50, 77)],
    pasos: [[['conduccion', 'a10', [49, 52]], ['carrera', 'a11', [18, 48]], ['carrera', 'a7', [82, 48]], ['carrera', 'd1', [44, 30]]], [['pase', 'a10', 'a7'], ['carrera', 'a7', [78, 24]], ['carrera', 'a11', [34, 16]], ['carrera', 'd2', [70, 22]]], [['pase', 'a7', 'a11'], ['carrera', 'a10', [52, 24]], ['carrera', 'd1', [42, 18]]], [['tiro', 'a11', [45, 0]], ['carrera', 'p1', [44, 4]]]],
  },
  {
    id: 'centros',
    nombre: 'Centros y remate',
    categoria: 'FINALIZACION',
    minutos: 15,
    intensidad: 3,
    campo: 'medio',
    descripcion: 'Apertura a banda, centro y tres llegadas: primer palo, punto de penalti y segundo palo. Alternar bandas. Con rechace, sigue la jugada.\n\nConsignas: el centro sale antes de llegar a línea de fondo y los rematadores atacan el espacio, no lo esperan.',
    piezas: [j('p1', 4, 50, 5, 'POR'), j('a6', 0, 50, 76, 'MED'), j('a7', 0, 84, 62, 'DEL'), j('a9', 0, 46, 50, 'DEL'), j('a11', 0, 24, 52, 'DEL'), j('a8', 0, 34, 64, 'MED'), m('muneco', 42, 20), m('muneco', 58, 20), m('balon', 53, 71)],
    pasos: [[['pase', 'a6', 'a7'], ['carrera', 'a7', [88, 40]]], [['conduccion', 'a7', [88, 16]], ['carrera', 'a9', [56, 26]], ['carrera', 'a11', [32, 24]], ['carrera', 'a8', [46, 36]]], [['carrera', 'a9', [58, 10]], ['carrera', 'a11', [36, 10]], ['carrera', 'a8', [48, 22]], ['pase', 'a7', 'a11', [64, 2]]], [['tiro', 'a11', [46, 0]], ['carrera', 'p1', [45, 3]]]],
  },
  {
    id: 'uno-uno',
    nombre: 'Velocidad y 1 contra 1',
    categoria: 'FISICO',
    minutos: 12,
    intensidad: 5,
    campo: 'medio',
    descripcion: 'A la señal, los dos rodean su pica y pelean por el balón que pone el técnico. Finalización antes de seis segundos. Recuperación completa: un minuto por repetición, seis repeticiones.',
    piezas: [j('p1', 4, 50, 5, 'POR'), j('a1', 0, 32, 88), j('b1', 2, 68, 88), m('pica', 26, 66), m('pica', 74, 66), m('balon', 50, 46)],
    pasos: [[['carrera', 'a1', [20, 64], [26, 80]], ['carrera', 'b1', [80, 64], [74, 80]]], [['carrera', 'a1', [46, 50]], ['carrera', 'b1', [58, 54]]], [['conduccion', 'a1', [47, 26]], ['carrera', 'b1', [58, 30]]], [['tiro', 'a1', [56, 0]]]],
  },
  {
    id: 'fuerza',
    nombre: 'Circuito de fuerza y coordinación',
    categoria: 'FISICO',
    minutos: 15,
    intensidad: 4,
    campo: 'libre',
    descripcion: 'Cuatro estaciones, 30 segundos de trabajo y 30 de pausa, tres vueltas: escalera de coordinación, vallas con salto, aros con cambio de apoyo y sprint entre picas.',
    piezas: [m('escalera', 16, 64), ...[84, 72, 60].map(y => m('valla', 40, y)), m('aro', 60, 84), m('aro', 67, 76), m('aro', 60, 68), m('aro', 67, 60), m('pica', 88, 84), m('pica', 88, 18), j('a1', 0, 16, 90), j('a2', 1, 40, 94), j('a3', 2, 63, 94), j('a4', 3, 82, 90)],
    pasos: [[['carrera', 'a1', [16, 40]], ['carrera', 'a2', [40, 44]], ['carrera', 'a3', [63, 46]], ['carrera', 'a4', [82, 14]]], [['carrera', 'a1', [16, 16]], ['carrera', 'a2', [40, 18]], ['carrera', 'a3', [63, 20]], ['carrera', 'a4', [82, 60]]]],
  },
  {
    id: 'corner',
    nombre: 'Córner ofensivo al primer palo',
    categoria: 'ABP',
    minutos: 12,
    intensidad: 2,
    campo: 'medio',
    descripcion: 'Bloqueo en el punto de penalti y prolongación en el primer palo. Dos jugadores se quedan en la vigilancia.\n\nConsignas: salir a la vez que se levanta el brazo, atacar el balón en carrera y cargar el segundo palo.',
    piezas: [j('p1', 4, 50, 4, 'POR'), j('a10', 0, 97, 4, 'MED'), j('a4', 0, 54, 31, 'DEF'), j('a5', 0, 45, 33, 'DEF'), j('a9', 0, 62, 28, 'DEL'), j('a11', 0, 36, 28, 'DEL'), j('a8', 0, 50, 44, 'MED'), j('a2', 0, 34, 80, 'DEF'), j('a3', 0, 66, 80, 'DEF'), j('b4', 2, 58, 13, 'DEF'), j('b5', 2, 48, 12, 'DEF'), j('b6', 2, 39, 14, 'DEF'), m('balon', 93, 3)],
    pasos: [[['carrera', 'a9', [66, 10], [72, 20]], ['carrera', 'a4', [52, 19]], ['carrera', 'a5', [43, 22]], ['carrera', 'a11', [32, 10]]], [['pase', 'a10', 'a9', [80, 1]], ['carrera', 'a5', [43, 9]]], [['pase', 'a9', 'a5'], ['carrera', 'a8', [50, 30]]], [['tiro', 'a5', [46, 0]]]],
  },
  {
    id: 'falta-lateral',
    nombre: 'Falta lateral ensayada',
    categoria: 'ABP',
    minutos: 10,
    intensidad: 2,
    campo: 'medio',
    descripcion: 'Amago de centro, toque corto y pase raso al borde del área para el disparo. Alternar con centro directo al segundo palo.\n\nConsignas: los de dentro arrastran hacia portería para vaciar el borde del área.',
    piezas: [j('p1', 4, 50, 4, 'POR'), j('a10', 0, 88, 44, 'MED'), j('a7', 0, 82, 50, 'DEL'), j('a4', 0, 42, 30, 'DEF'), j('a5', 0, 52, 30, 'DEF'), j('a9', 0, 62, 30, 'DEL'), j('a8', 0, 44, 54, 'MED'), j('b1', 2, 79, 35), j('b2', 2, 73, 37), j('b4', 2, 47, 24, 'DEF'), j('b5', 2, 57, 24, 'DEF'), m('balon', 85, 40)],
    pasos: [[['carrera', 'a4', [42, 13]], ['carrera', 'a5', [50, 13]], ['carrera', 'a9', [60, 13]], ['carrera', 'b4', [46, 16]], ['carrera', 'b5', [55, 16]]], [['pase', 'a10', 'a8'], ['carrera', 'a8', [54, 40]]], [['tiro', 'a8', [44, 0]], ['carrera', 'p1', [46, 3]]]],
  },
  {
    id: 'porteros',
    nombre: 'Porteros: blocaje y salida',
    categoria: 'TECNICA',
    minutos: 15,
    intensidad: 3,
    campo: 'area',
    descripcion: 'Tres series de ocho acciones: blocaje raso, estirada al palo contrario y salida en balón aéreo. Siempre termina con saque con la mano a la diana.',
    piezas: [j('p1', 4, 50, 7, 'POR'), j('p2', 4, 50, 62, 'POR'), m('mini', 16, 74, 160), m('cono', 38, 24), m('cono', 62, 24), m('balon', 50, 56)],
    pasos: [[['tiro', 'p2', [39, 9]], ['carrera', 'p1', [41, 8]]], [['carrera', 'p1', [34, 22]]], [['pase', 'p1', [17, 70], [22, 44]]]],
  },
  {
    id: 'reducido',
    nombre: 'Partido reducido 5 contra 5',
    categoria: 'PARTIDO',
    minutos: 20,
    intensidad: 5,
    campo: 'medio',
    descripcion: 'Cuatro partidos de cuatro minutos con porteros. Gol tras robo en campo rival vale doble. Si un equipo encaja, sale y entra el que espera.',
    piezas: [m('porteria', 50, 98, 180), j('p1', 4, 50, 6, 'POR'), j('p2', 4, 50, 90, 'POR'), j('a2', 0, 26, 72, 'DEF'), j('a4', 0, 74, 72, 'DEF'), j('a6', 0, 50, 62, 'MED'), j('a9', 0, 40, 40, 'DEL'), j('b2', 2, 28, 24, 'DEF'), j('b4', 2, 68, 24, 'DEF'), j('b6', 2, 54, 46, 'MED'), j('b9', 2, 62, 60, 'DEL'), m('balon', 50, 67)],
    pasos: [[['pase', 'a6', 'a2'], ['carrera', 'a9', [34, 34]], ['carrera', 'b6', [38, 56]]], [['pase', 'a2', 'a9'], ['carrera', 'a6', [56, 36]]], [['pase', 'a9', 'a6'], ['carrera', 'b4', [60, 24]]], [['tiro', 'a6', [44, 0]]]],
  },
  {
    id: 'once',
    nombre: 'Partido 11 contra 11',
    categoria: 'PARTIDO',
    minutos: 25,
    intensidad: 4,
    campo: 'completo',
    descripcion: 'Dos tiempos. El equipo blanco con el once probable. Parar solo para corregir la altura de la línea y las vigilancias.',
    piezas: [j('p1', 4, 50, 147, 'POR'), ...[[2, 86, 122], [4, 62, 128], [5, 38, 128], [3, 14, 122]].map(([n, x, y]) => j(`a${n}`, 0, x, y, 'DEF')), ...[[7, 86, 98], [6, 60, 104], [8, 40, 104], [11, 14, 98]].map(([n, x, y]) => j(`a${n}`, 0, x, y, 'MED')), j('a9', 0, 40, 84, 'DEL'), j('a10', 0, 60, 84, 'DEL'), j('p13', 4, 50, 7, 'POR', '1'), ...[[2, 14, 32], [4, 38, 26], [5, 62, 26], [3, 86, 32]].map(([n, x, y]) => j(`b${n}`, 2, x, y, 'DEF')), ...[[8, 30, 52], [6, 50, 56], [10, 70, 52]].map(([n, x, y]) => j(`b${n}`, 2, x, y, 'MED')), ...[[7, 18, 70], [9, 50, 70], [11, 82, 70]].map(([n, x, y]) => j(`b${n}`, 2, x, y, 'DEL')), m('balon', 50, 77)],
  },
  {
    id: 'calma',
    nombre: 'Trote suave y estiramientos',
    categoria: 'CALMA',
    minutos: 10,
    intensidad: 1,
    campo: 'completo',
    descripcion: 'Dos vueltas de trote suave y estiramientos en círculo: isquios, cuádriceps, aductores, gemelos y lumbar, treinta segundos cada uno. Aprovechar para el repaso de la sesión.',
    piezas: Array.from({ length: 10 }, (_, i) => j(`a${i + 1}`, i % 2, redondo(50 + 16 * Math.cos(i * Math.PI / 5)), redondo(77 + 16 * Math.sin(i * Math.PI / 5)))),
    pasos: [Array.from({ length: 10 }, (_, i) => ['carrera', `a${i + 1}`, [redondo(50 + 16 * Math.cos((i + 2) * Math.PI / 5)), redondo(77 + 16 * Math.sin((i + 2) * Math.PI / 5))], [redondo(50 + 18.500 * Math.cos((i + 1) * Math.PI / 5)), redondo(77 + 18.500 * Math.sin((i + 1) * Math.PI / 5))]])],
  },];
