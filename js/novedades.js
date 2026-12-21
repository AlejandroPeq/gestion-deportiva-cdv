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
  app: ['movil', 'La app'],
};

export const NOVEDADES = [
  { fecha: '2026-12-21', puntos: [
    { seccion: 'plantilla', titulo: 'Jugadores y cuerpo técnico, por separado', texto: 'En Plantilla, cambia de unos a otros con las pestañas de encima del menú.' },
    { seccion: 'partidos', titulo: 'Avisa a quien no ha leído la convocatoria', texto: 'Con la convocatoria publicada, toca «Avisar» y les llega una notificación al móvil.', gestores: true },
    { seccion: 'partidos', titulo: 'Comparte la convocatoria', texto: 'Manda al grupo la cita, los convocados y el enlace para confirmarla.', gestores: true },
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
