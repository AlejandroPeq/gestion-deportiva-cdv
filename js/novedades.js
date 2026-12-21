// Novedades que la app enseña al actualizarse. Se edita a mano; no hay que tocar nada más.
//
//   - Lo nuevo va arriba. Cada móvil recuerda qué ha visto y solo enseña lo que falta.
//   - Un punto se reconoce por su título: si se cambia el título, vuelve a salir como nuevo.
//   - Si se publica sin añadir nada, la ventana de actualizar sale con un texto general.
//   - Conviene dejar solo los últimos meses: el resto se puede borrar.
//
// Cada punto: { seccion, titulo, texto, gestores }
//   seccion    una de SECCIONES: la ventana agrupa por ella
//   gestores   opcional, true: solo lo ven los gestores

/** Grupos de la ventana, en el orden en que salen: clave: [icono de js/ui.js, nombre]. */
export const SECCIONES = {
  partidos: ['partidos', 'Partidos'],
  plantilla: ['plantilla', 'Plantilla'],
  estadisticas: ['estadisticas', 'Datos'],
  multas: ['multas', 'Multas'],
  eventos: ['eventos', 'Eventos'],
  entrenos: ['entrenos', 'Entrenos'],
  cuotas: ['cuotas', 'Cuotas'],
  app: ['movil', 'La app'],
};

export const NOVEDADES = [
  { fecha: '2026-12-21', puntos: [
    { seccion: 'multas', titulo: 'Las multas, día a día', texto: 'En Multas > Historial elige «Mes»: verás el calendario con lo que se multó cada día. Toca un día para ver solo sus multas.' },
    { seccion: 'multas', titulo: 'Dos quedadas para pagar', texto: 'Como dice la normativa: tienes los dos entrenos o partidos a los que vayas después de la multa. Si no, en el 3.º se duplica y en el 4.º otra vez. Si aún no pagas, no vas convocado hasta que pagues. Si no vas, no cuenta.' },
    { seccion: 'multas', titulo: 'Recargos con la asistencia', texto: '«Recargar» solo duplica las multas que siguen sin pagar tras dos quedadas a las que fue el jugador. Se cuentan con la lista del entreno y la convocatoria del partido.', gestores: true },
    { seccion: 'plantilla', titulo: 'Posiciones más exactas', texto: 'Ahora hay central izquierdo y derecho, pivote, mediocentro, interiores y mediapunta (MPA). El segundo delantero desaparece: quien lo era pasa a mediapunta, entre los centrocampistas.' },
    { seccion: 'entrenos', titulo: 'Tus entrenos, en el menú', texto: 'Entrenos ya es para todos: el próximo en grande, con su cuenta atrás, y los de las dos próximas semanas para decir si vas y por qué no.' },
    { seccion: 'entrenos', titulo: 'Aprende la estrategia', texto: 'En Entrenos > Estrategia tienes los córners y las faltas del equipo con su pizarra animada. Mírala fase a fase, busca tu halo blanco y marca «Me la sé».' },
    { seccion: 'entrenos', titulo: 'Comparte jugadas con la plantilla', texto: 'En Entrenos > Estrategia, toca «Compartir» en una jugada. Los jugadores nunca ven los entrenos: solo la fecha, la hora y el lugar.', gestores: true },
    { seccion: 'plantilla', titulo: 'Cumpleaños del equipo', texto: 'El día del cumple de un compañero, la app lo celebra con su ventana, globos incluidos. Felicítale con un toque y mira quién más lo ha hecho.' },
    { seccion: 'app', titulo: 'Pon tu cumpleaños', texto: 'En tu cuenta, toca «Tu cumpleaños» y elige el día. Ese día al equipo le llega un aviso para felicitarte.' },
    { seccion: 'app', titulo: 'Aviso de cumpleaños', texto: 'Llega a las 9:00 a quien tenga los avisos activados. Si no lo quieres, quítalo en los ajustes de avisos.' },
    { seccion: 'plantilla', titulo: 'Fecha de nacimiento de cada jugador', texto: 'La pones o corriges con el lápiz de su ficha. Cada jugador también puede ponerla él mismo desde su cuenta.', gestores: true },
    { seccion: 'app', titulo: 'Cambia los textos de los avisos', texto: 'Los títulos y textos de las notificaciones están ahora en el fichero avisos.json. Edítalo y súbelo: en unos minutos los avisos salen con el texto nuevo. Ahí también puedes apagar un aviso que no quieras mandar.', gestores: true },
    { seccion: 'app', titulo: 'Tu PIN para no perder tu jugador', texto: 'Crea un PIN de 4 a 6 cifras. Si cambias de móvil o se borran los datos de la app, elige tu nombre, mete tu PIN y listo, sin pedírselo a nadie. Si ya habías elegido quién eres, la app te pedirá que lo crees.' },
    { seccion: 'app', titulo: 'Quién tiene PIN', texto: 'En «Móviles de los jugadores» ves quién lo tiene. Desbloquear a alguien borra también su PIN, para cuando lo olvide.', gestores: true },
    { seccion: 'app', titulo: 'Elegir quién eres ya no falla', texto: 'Con mala cobertura podía salir un mensaje de que no tenías permiso. Corregido, también al activar los avisos y al confirmar.' },
    { seccion: 'app', titulo: 'La portada te saluda', texto: 'Si has dicho quién eres, verás tu nombre y, arriba a la derecha, tu foto con lo que tienes pendiente. Tócala: cada cajita lleva su número y te lleva a su sitio.' },
    { seccion: 'app', titulo: 'El grupo, en la cabecera', texto: 'Arriba, junto al nombre del equipo, sale el grupo en el que jugamos.' },
    { seccion: 'partidos', titulo: 'El próximo partido, más claro', texto: 'La portada dice si jugamos en casa o fuera. Si aún no hay hora, pone «Hora por confirmar», también en Inicio y en el partido.' },
    { seccion: 'plantilla', titulo: 'Los juveniles, aparte', texto: 'Quien ayuda en un partido sin tener ficha ya no sale como uno más de la plantilla. Sus partidos y sus goles se conservan.' },
    { seccion: 'plantilla', titulo: 'Marca a un juvenil', texto: 'En su ficha, con el lápiz, elige «Juvenil»: no le tocan cuotas, multas ni avisos, y puedes seguir convocándolo.', gestores: true },
    { seccion: 'partidos', titulo: 'Los amistosos, en el calendario', texto: 'Salen con su etiqueta y su convocatoria, como cualquier partido. No cuentan para la liga: sus datos se ven aparte, en Datos.' },
    { seccion: 'partidos', titulo: 'Crea amistosos y partidos de copa', texto: 'En Partidos, toca «+ Partido». Puedes convocar, colocar el once, poner el resultado y editarlo o eliminarlo cuando quieras.', gestores: true },
    { seccion: 'partidos', titulo: 'Di si puedes ir', texto: 'Al partido y a los entrenos, con un toque: en Inicio, dentro del partido o desde tu cuenta.' },
    { seccion: 'partidos', titulo: 'Mira con quién cuentas', texto: 'En cada partido ves quién puede ir, avisas a los que faltan y los marcas de una vez en la convocatoria.', gestores: true },
    { seccion: 'entrenos', titulo: 'Quién ha avisado de que no viene', texto: 'En Asistencia sale ya marcado, con su motivo.', gestores: true },
    { seccion: 'cuotas', titulo: 'Las cuotas del equipo', texto: 'Mira si estás al día, cuánto falta por cobrar y hasta cuándo se paga. Tienen su sitio en el menú de abajo.' },
    { seccion: 'cuotas', titulo: 'Lleva las cuotas', texto: 'Crea una, elige a quién le toca y marca con un toque a quien la paga. Con «Avisar» le llega una notificación a quien falta.', gestores: true },
    { seccion: 'app', titulo: 'Lo pendiente, a la vista', texto: 'Un número en el menú y en tu foto te dice cuántas cosas te quedan: convocatorias, disponibilidad, eventos, multas y cuotas.' },
    { seccion: 'app', titulo: 'El menú, en una sola fila', texto: 'Toca el botón blanco de abajo y salen todas las secciones. A su lado tienes las pestañas de la sección en la que estás.' },
    { seccion: 'app', titulo: 'Guía de la app, con animaciones', texto: 'Toca el botón de arriba a la derecha y ábrela: te enseña a usar cada sección, paso a paso o por el índice.' },
    { seccion: 'app', titulo: 'El Excel, con todos los datos', texto: 'Ahora incluye también cuotas, eventos, entrenos, convocatorias, disponibilidad, bajas y amistosos. La primera hoja te lleva a las demás. Está en tu cuenta.', gestores: true },
    { seccion: 'app', titulo: 'La guía también es para gestores', texto: 'Convocar, multas, eventos, entrenos… Toda la ayuda está ahora junta en la guía.', gestores: true },
    { seccion: 'app', titulo: 'Sube de un toque', texto: 'También en la guía y en las ventanas largas: al bajar mucho aparece una flecha que te lleva arriba.' },
    { seccion: 'plantilla', titulo: 'Busca en el cuerpo técnico', texto: 'Por nombre o por rol, y con los demás técnicos aparte, en «Otros».' },
    { seccion: 'plantilla', titulo: 'Jugadores y cuerpo técnico, por separado', texto: 'En Plantilla, cambia de unos a otros con las pestañas de abajo.' },
    { seccion: 'partidos', titulo: 'Avisa a quien no ha leído la convocatoria', texto: 'Con la convocatoria publicada, toca «Avisar» y les llega una notificación al móvil.', gestores: true },
    { seccion: 'partidos', titulo: 'Elimina una convocatoria', texto: 'Borra de una vez los convocados, la hora y el lugar. El partido se queda en el calendario.', gestores: true },
    { seccion: 'partidos', titulo: 'Comparte la convocatoria', texto: 'Manda al grupo la hora y el lugar, los convocados y el enlace para confirmarla.', gestores: true },
    { seccion: 'partidos', titulo: 'Goles y tarjetas, sobre el campo', texto: 'En el once de cada partido, cada jugador lleva sus goles, asistencias y tarjetas junto al dorsal.' },
    { seccion: 'app', titulo: 'Las pestañas se quedan donde tocas', texto: 'La opción que pulsas sigue a la vista, sin volver al principio, y su marca se desliza como en el menú de abajo.' },
    { seccion: 'eventos', titulo: 'Eventos con pestañas', texto: 'Día, menú, mesa y cuenta, cada cosa en su sitio y sin bajar tanto. Un punto azul señala lo que te falta.' },
    { seccion: 'eventos', titulo: 'Marca quién ha pagado', texto: 'Ahora está en la cuenta del evento: toca «Marcar pagado» en cada persona.', gestores: true },
    { seccion: 'eventos', titulo: 'Informe para el restaurante', texto: 'Un PDF con las personas, los platos y el importe, listo para enviar. Lo tienes en la cuenta del evento.', gestores: true },
    { seccion: 'eventos', titulo: 'Los platos, contados', texto: 'La cuenta dice cuánta gente ha elegido cada plato, listo para pasárselo al restaurante.' },
    { seccion: 'eventos', titulo: 'Di quién viene contigo', texto: 'Pon el nombre de tu acompañante y elige sus platos.' },
    { seccion: 'eventos', titulo: 'Dirección, técnicos y acompañantes', texto: 'Apunta a cada uno con su cargo, sus platos y su pago. También puedes marcar a quien no paga.', gestores: true },
    { seccion: 'eventos', titulo: 'La mesa crece con vosotros', texto: 'Empieza pequeña y se alarga con cada persona que dice que va.' },
    { seccion: 'app', titulo: 'Tu jugador, solo en tu móvil', texto: 'Se elige una sola vez y nadie más puede usarlo. Si cambias de móvil, un gestor lo desbloquea.' },
    { seccion: 'plantilla', titulo: 'Pon tu propia foto', texto: 'En tu cuenta, toca tu foto para cambiarla o quitarla. Es la que sale en tu cromo.' },
    { seccion: 'app', titulo: 'Tu foto, arriba a la derecha', texto: 'Al elegir tu jugador, su foto aparece en el círculo de la cuenta.' },
    { seccion: 'app', titulo: 'Desbloquear a un jugador', texto: 'En tu cuenta, «Móviles de los jugadores», o en la pestaña Bajas de su ficha.', gestores: true },
    { seccion: 'eventos', titulo: 'Comidas y eventos del equipo', texto: 'Di si vas, vota el día y el menú, elige tus platos y mira cuánto toca pagar y cómo llegar.' },
    { seccion: 'eventos', titulo: 'Avisos de comidas y eventos', texto: 'Llegan cuando hay un plan nuevo o te falta votar. Se quitan en los ajustes de avisos.' },
    { seccion: 'eventos', titulo: 'Organiza una comida o un evento', texto: 'Crea el evento, pega los menús del restaurante y publícalo. La app cuenta los votos, los platos y los pagos.', gestores: true },
    { seccion: 'entrenos', titulo: 'Reloj del entreno arreglado', texto: 'En pausa ya no parpadea, y se ve más limpio, sin el halo amarillo.', gestores: true },
    { seccion: 'entrenos', titulo: 'Entrenos con los colores del equipo', texto: 'Los tipos de ejercicio pasan a los azules de la app en el plan, la pizarra y el PDF.', gestores: true },
    { seccion: 'estadisticas', titulo: 'Más gráficos del equipo', texto: 'El puesto jornada a jornada, las rachas y cómo nos va contra los de arriba y los de abajo.' },
    { seccion: 'estadisticas', titulo: 'Más datos de los jugadores', texto: 'Goles y asistencias, cómo se reparten los partidos y quién ve tarjetas.' },
    { seccion: 'plantilla', titulo: 'Ficha del jugador más completa', texto: 'En «Su juego» ya están los goles y las tarjetas.' },
    { seccion: 'partidos', titulo: 'Hora y lugar, en la convocatoria', texto: 'Se ponen dentro de la propia Convocatoria del partido.', gestores: true },
    { seccion: 'partidos', titulo: 'El once, siempre completo', texto: 'En los partidos con acta salen los once en el campo, según la posición de cada uno.' },
    { seccion: 'estadisticas', titulo: 'Jugadores, cara a cara en una tabla', texto: 'En Perfil, debajo de la araña, todas las cifras de los dos y el mejor del equipo.' },
    { seccion: 'app', titulo: 'La portada sale antes', texto: 'Al abrir la app se ve en cuanto llega la página, sin esperar al resto.' },
    { seccion: 'app', titulo: 'Novedades de cada versión', texto: 'Al actualizar, esta ventana te cuenta qué ha cambiado.' },
  ] },
];
