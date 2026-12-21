// Textos de la guía de la app (js/guia.js). Para corregir una explicación basta con tocar este fichero.
//
// Cada tema: { id, icono, titulo, resumen, escena, pasos, notas }
//   icono    uno de js/ui.js
//   resumen  una línea, para el índice
//   escena   la animación: [fichero de js/guia/, función]
//   pasos    [segundo, título, texto]: se resalta mientras la animación va por ese segundo
//   notas    opcional, [título, texto]: lo que conviene saber y no sale en la animación
// Los grupos con `gestores: true` solo los ven los gestores.
import { HORARIO_RFFM } from '../config.js';
import { FILA } from '../menu.js';
import { DIAS_PARA_PAGAR, MAX_RECARGOS } from '../normativa.js';

const equipo = f => ['escenas-equipo.js', f], gestores = f => ['escenas-gestores.js', f], datos = f => ['escenas-datos.js', f], entrenos = f => ['escenas-entrenos.js', f], cuentas = f => ['escenas-cuotas.js', f];

export const GRUPOS = [
  { nombre: 'Para empezar', temas: [
    { id: 'moverse', icono: 'inicio', titulo: 'Moverte por la app', resumen: 'El menú, las pestañas y tu cuenta', escena: equipo('escenaMoverse'),
      pasos: [
        FILA ? [0, 'El menú, siempre abajo', 'El botón blanco es la sección en la que estás. Tócalo y salen todas.'] : [0, 'El menú, siempre abajo', 'Cada icono es una sección. La que está en blanco es en la que estás.'],
        [5.6, 'Las pestañas de la sección', FILA ? 'Están al lado del botón, y la azul es la que estás viendo.' : 'Salen unidas a su icono, y la azul es la que estás viendo.'],
        [9.2, 'Volver arriba', 'Al bajar aparece una flecha: un toque y vuelves al principio.'],
        [11.8, 'Tu cuenta', 'El círculo de arriba a la derecha: quién eres, lo que tienes pendiente, tus avisos y esta guía.'],
      ],
      notas: [['Un número azul en el menú', 'Es lo que tienes pendiente: confirmar una convocatoria, decir si puedes ir, un evento, una multa o una cuota. Al abrir el menú ves en qué sección está.'], ['Sin conexión', 'La app se abre igual y enseña los últimos datos guardados. Arriba te avisa de que no hay red.']] },
    { id: 'quien', icono: 'usuario', titulo: 'Di quién eres', resumen: 'Tu jugador y tu foto', escena: equipo('escenaQuien'),
      pasos: [
        [0, 'Busca tu nombre', 'En tu cuenta, toca «¿Quién eres?» y elígete en la lista.'],
        [4, 'Confírmalo', 'Se elige una sola vez y queda unido a este móvil. Nadie más puede usar tu nombre.'],
        [6.8, 'Ya puedes participar', 'Confirmas convocatorias, votas en los eventos y recibes tus avisos.'],
        [9.4, 'Pon tu foto', 'Toca la cámara en tu cuenta. Es la que sale en tu cromo.'],
      ],
      notas: [['¿Cambias de móvil?', 'Pide a un gestor que te desbloquee y vuelve a elegirte en el nuevo. Tus votos y confirmaciones no se pierden.'],
        ['¿No juegas en el equipo?', 'Puedes ver toda la información sin elegir a nadie.']] },
    { id: 'instalar', icono: 'movil', titulo: 'Ponla en tu móvil', resumen: 'Como una app más, con su icono', escena: equipo('escenaInstalar'),
      pasos: [
        [0, 'Abre el menú de compartir', 'En iPhone, con Safari, toca Compartir. En Android, con Chrome, abre los tres puntos.'],
        [2.8, 'Añádela a la pantalla de inicio', 'En Android puede llamarse «Instalar aplicación».'],
        [5.6, 'Ya tienes su icono', 'Ábrela desde ahí: se ve a pantalla completa y arranca antes.'],
      ],
      notas: [['En iPhone, hazlo lo primero', 'Los avisos solo llegan con la app instalada (iOS 16.4 o posterior), y tu jugador hay que elegirlo dentro de ella.']] },
    { id: 'avisos', icono: 'campana', titulo: 'Activa los avisos', resumen: 'Que no se te pase nada', escena: equipo('escenaAvisos'),
      pasos: [
        [0, 'Elige qué quieres recibir', 'En tu cuenta, entra en Avisos y marca los que te interesen.'],
        [4, 'Actívalos', 'El móvil te pedirá permiso: acéptalo.'],
        [6.3, 'Te llegan al móvil', 'Aunque la app esté cerrada. Toca el aviso y se abre donde hace falta.'],
      ],
      notas: [['Los personales', 'Tus multas y cuotas, la sanción por amarillas y tus logros solo llegan si has dicho quién eres.'],
        ['¿Te cansan?', 'Se cambian o se quitan en el mismo sitio, cuando quieras.']] },
  ] },
  { nombre: 'El equipo', temas: [
    { id: 'inicio', icono: 'inicio', titulo: 'Inicio', resumen: 'Lo importante, de un vistazo', escena: equipo('escenaInicio'),
      pasos: [
        [0, 'El próximo partido', 'Rival, hora de la cita y del partido, y la cuenta atrás.'],
        [3.2, 'Cómo llegar', 'Toca «Ruta» y se abre Google Maps con el camino al campo.'],
        [6, 'Lo que te falta', 'Si queda algo por votar, confirmar o contestar, sale aquí con su botón.'],
        [8.4, 'Cómo vamos', 'Puesto, goles, multas y últimos resultados. Toca una tarjeta para ver más.'],
      ] },
    { id: 'plantilla', icono: 'plantilla', titulo: 'Plantilla', resumen: 'Los cromos y la ficha de cada uno', escena: equipo('escenaPlantilla'),
      pasos: [
        [0, 'Pasa los cromos', 'Desliza con el dedo. También puedes buscar por nombre o dorsal y filtrar por posición.'],
        [4.4, 'Abre una ficha', 'Toca un cromo. Sus minutos salen partido a partido: toca una barra para ver el detalle.'],
        [8.8, 'Cambia de pestaña', 'Estadísticas compara a cada jugador con el resto. En Multas ves las suyas.'],
      ],
      notas: [['El cuerpo técnico', 'Está en su propia pestaña, en el menú de abajo, con su buscador y el balance de sus partidos.']] },
    { id: 'partidos', icono: 'partidos', titulo: 'Partidos', resumen: 'Calendario, resultados y clasificación', escena: equipo('escenaPartidos'),
      pasos: [
        [0, 'Elige cómo verlos', 'En lista, en una línea de tiempo o por meses.'],
        [4.7, 'Entra en un partido', 'El once sobre el campo, con los goles, las asistencias y las tarjetas de cada uno.'],
        [9.3, 'La clasificación', 'Toca un equipo para ver su detalle. En Resultados está también el resto del grupo.'],
      ],
      notas: [['Los amistosos', 'Llevan su etiqueta y no cuentan para la liga. Sus estadísticas están en Datos, al elegir «Amistoso».']] },
    { id: 'disponibilidad', icono: 'disponible', titulo: 'Di si puedes ir', resumen: 'A los partidos y a los entrenos', escena: cuentas('escenaDisponibilidad'),
      pasos: [
        [0, 'Un toque por día', 'En Inicio tienes los entrenos y el partido de la semana: puedo, no lo sé o no puedo.'],
        [5, 'Añade el motivo', 'Si quieres. Solo lo leen los gestores.'],
        [9.7, 'Cámbialo cuando haga falta', 'Está también en tu cuenta y dentro del partido, hasta que empiece.'],
      ],
      notas: [['En los entrenos, cuentan contigo', 'Si no dices nada, se da por hecho que vas. En los partidos conviene contestar siempre.'], ['No es la convocatoria', 'Decir que puedes ir no significa estar convocado: eso lo deciden los entrenadores.']] },
    { id: 'convocatoria', icono: 'hecho', titulo: 'Confirmar la convocatoria', resumen: 'Un toque y listo', escena: equipo('escenaConvocatoria'),
      pasos: [
        [0, 'Llega el aviso', 'También la tienes en Inicio y dentro del partido.'],
        [3, 'Mira si vas', 'Arriba te dice si estás convocado, con la hora y el lugar de la cita.'],
        [5.4, 'Toca «La he leído»', 'Confirma toda la plantilla, vayas convocado o no. Así se sabe quién falta.'],
      ],
      notas: [['Si cambia algo', 'Cuando se publican cambios hay que volver a confirmarla.'], ['¿Te has equivocado?', 'Toca «Desmarcar» en tu tarjeta.']] },
    { id: 'multas', icono: 'multas', titulo: 'Multas', resumen: 'Quién debe, plazos y podio', escena: equipo('escenaMultas'),
      pasos: [
        [0, 'Lo que está por cobrar', 'El total del equipo y quién debe qué.'],
        [4.8, `Hay ${DIAS_PARA_PAGAR} días para pagar`, 'Después se puede aplicar un recargo, que duplica el importe.'],
        [8.6, 'El podio', 'Quién ha pagado más y quién repite en cada motivo.'],
      ],
      notas: [['Sin pagar no se juega', `Con ${MAX_RECARGOS} recargos sin pagar no puedes ir convocado hasta que pagues.`]] },
    { id: 'cuotas', icono: 'cuotas', titulo: 'Cuotas', resumen: 'Si estás al día y cuánto falta', escena: cuentas('escenaCuotas'),
      pasos: [
        [0, 'Ábrelas en el menú', 'O desde tu cuenta, donde el botón ya te dice si debes algo.'],
        [3, 'Lo tuyo, arriba', 'Lo que debes y hasta cuándo puedes pagarlo, junto a lo que falta por cobrar en total.'],
        [6.6, 'Quién ha pagado', 'Cada cuota enseña a quién le toca y quién ya ha pagado.'],
      ],
      notas: [['¿Has pagado y no sale?', 'Lo marcan los gestores: díselo a uno.']] },
    { id: 'asistir', icono: 'eventos', titulo: 'Eventos: di si vas', resumen: 'Comidas, cenas y otros planes', escena: equipo('escenaAsistir'),
      pasos: [
        [0, 'Responde', 'Voy, quizá o no voy. Puedes cambiarlo hasta que acabe el plazo.'],
        [3.6, 'La mesa se llena', 'En la pestaña Mesa ves quién se apunta. Si se puede llevar a alguien, dilo ahí mismo.'],
        [8, 'La cuenta sale sola', 'En Cuenta: cuánto toca por persona, con lo que pone el bote de multas ya descontado.'],
      ],
      notas: [['Un punto azul', 'En una pestaña del evento, señala lo que te falta por hacer.'], ['Solo lo que toca', 'Cada evento enseña las pestañas que necesita: Día solo sale mientras se vota.']] },
    { id: 'votar', icono: 'cubiertos', titulo: 'Eventos: vota y elige', resumen: 'El día, el menú y tus platos', escena: equipo('escenaVotar'),
      pasos: [
        [0, 'El día', 'En la pestaña Día, marca todos los que puedas, no solo uno.'],
        [4.4, 'El menú o el plan', 'En la pestaña siguiente, vota tu favorito: cuenta al momento y puedes cambiarlo.'],
        [8.5, 'Tus platos', 'Cuando hay un menú elegido, cada uno pide lo suyo. Y lo de su acompañante, si lo lleva.'],
      ] },
    { id: 'datos', icono: 'estadisticas', titulo: 'Datos', resumen: 'Las estadísticas, en gráficos', escena: equipo('escenaDatos'),
      pasos: [
        [0, 'La marcha del equipo', 'Los puntos frente a los rivales, los goles, las rachas y cómo vamos en casa y fuera.'],
        [4.6, 'Cara a cara', 'En Jugadores, toca a uno y luego a otro para compararlos.'],
        [9.9, 'Los rankings', 'Goles, minutos, tarjetas y más. Elige la estadística que quieras ver.'],
      ] },
    { id: 'origen', icono: 'reloj', titulo: 'Cuándo se actualiza', resumen: 'De dónde salen los resultados', escena: datos('escenaActualizacion'),
      pasos: [
        [0, 'Se consulta la RFFM', `${HORARIO_RFFM}. De ahí salen el calendario, los resultados, las actas y la clasificación.`],
        [1.9, 'La app se pone al día', 'Los datos se refrescan solos al abrirla.'],
        [3.6, 'Y te avisa', 'Si hay novedades, llega un aviso a los móviles que los tienen activados.'],
      ],
      notas: [['Lo demás lo pone el equipo', 'Convocatorias, multas, bajas, fotos y eventos.'], ['¿Cuándo fue la última vez?', 'En tu cuenta, en Datos, tienes la fecha exacta y la versión de la app.']] },
  ] },
  { nombre: 'Gestionar el equipo', gestores: true, temas: [
    { id: 'cuenta', icono: 'candado', titulo: 'Tu cuenta de gestor', resumen: 'Entrar, móviles y Excel', escena: gestores('escenaCuenta'),
      pasos: [
        [0, 'Entra con tu usuario', 'El botón de arriba se pone blanco: ya puedes editar.'],
        [5.3, 'Móviles de los jugadores', 'Desbloquea a quien cambie de móvil o se haya equivocado al elegirse.'],
        [7.1, 'Exportar a Excel', 'Todo lo del equipo, con una hoja por apartado: plantilla, partidos, multas, cuotas, eventos, entrenos… La primera dice qué hay en cada una y qué ven solo los gestores.'],
        [8.7, 'Contraseña', 'Cámbiala cuando quieras.'],
      ] },
    { id: 'gestion-plantilla', icono: 'plantilla', titulo: 'Fichas y bajas', resumen: 'Dorsal, posición, foto y lesiones', escena: gestores('escenaGestionPlantilla'),
      pasos: [
        [0, 'Completa la ficha', 'Con el lápiz pones la foto, el apodo y el dorsal. La posición se elige tocando el campo.'],
        [5, 'Apunta una baja', 'En la pestaña Bajas de su ficha: el motivo y las fechas. Solo las ven los gestores.'],
        [9, 'La app te avisa', 'Al convocar, verás quién está de baja, sancionado o sin poder ir por multas.'],
      ],
      notas: [['Si alguien deja el equipo', 'En su ficha, elige «Ya no está» en vez de borrarlo: así conserva sus partidos.'],
        ['Juveniles sin ficha', 'Si un juvenil juega un partido, la app lo pone aparte. No le tocan cuotas, multas ni avisos, pero puedes convocarlo y conserva sus datos. Se cambia en su ficha, en «Situación».']] },
    { id: 'quien-puede', icono: 'disponible', titulo: 'Con quién cuentas', resumen: 'La disponibilidad de la plantilla', escena: cuentas('escenaQuienPuede'),
      pasos: [
        [0, 'Cuántos pueden ir', 'Dentro del partido, en Disponibilidad, y por posición. Toca a un jugador para contestar por él.'],
        [3.2, 'Avisa a los que faltan', 'Les llega una notificación para que contesten.'],
        [6.9, 'Convoca con eso', 'En la convocatoria, cada uno lleva lo que ha dicho y puedes marcar a todos los que pueden.'],
      ],
      notas: [['También en los entrenos', 'En Asistencia, quien ha dicho que no puede sale ya como «no viene», con su motivo.'], ['Aviso automático', 'La app pregunta sola a quien no ha contestado cuando se acerca el partido.']] },
    { id: 'crear-partido', icono: 'partidos', titulo: 'Crear un amistoso', resumen: 'Partidos que no están en la RFFM', escena: gestores('escenaCrearPartido'),
      pasos: [
        [0, 'Toca «+ Partido»', 'Está en Partidos. Los de liga no hay que crearlos: llegan solos de la RFFM.'],
        [2, 'Rellena lo básico', 'Amistoso o copa, el rival, el día y el campo.'],
        [6.6, 'Ya está en el calendario', 'Con su etiqueta. Desde ahí convocas y colocas el once, como en cualquier partido.'],
        [9.4, 'Pon el resultado', 'Después de jugarlo, entra en el partido y tócalo. Luego puedes apuntar minutos, goles y tarjetas.'],
      ],
      notas: [['No cuenta para la liga', 'Los amistosos no suman puntos ni entran en las estadísticas de los jugadores. Se consultan aparte, en Datos.'],
        ['Editar o eliminar', 'Desde el propio partido, en «Editar partido». Si lo eliminas, sus multas se conservan.']] },
    { id: 'convocar', icono: 'campana', titulo: 'Preparar la convocatoria', resumen: 'Citar, publicar y avisar', escena: gestores('escenaConvocar'),
      pasos: [
        [0, 'Marca a los citados', 'Desde el partido, en Convocatoria. Ahí mismo pones la hora y el lugar.'],
        [4.2, 'Publícala', 'Hasta entonces es un borrador que solo ven los gestores. Al publicar llega un aviso al equipo.'],
        [7.6, 'Mira quién la ha leído', 'Va contando las confirmaciones de toda la plantilla.'],
        [10.2, 'Avisa o compártela', '«Avisar» llega a quien falta por leerla. «Compartir» la manda al grupo con el enlace.'],
      ],
      notas: [['Si cambias algo', 'Al publicar los cambios, todos tienen que volver a confirmar.'], ['Retirar o eliminar', '«Retirar» la oculta sin perder nada. «Eliminar convocatoria» borra los convocados, el once, la hora y el lugar.']] },
    { id: 'once', icono: 'campo', titulo: 'Colocar el once', resumen: 'Formación y posiciones', escena: gestores('escenaOnce'),
      pasos: [
        [0, 'Marca a los titulares', 'En Alineación, elige «Once» y cada uno aparece en el campo.'],
        [4.8, 'Cambia la formación', 'Al tocar otra, se recolocan todos solos.'],
        [7.7, 'Ajusta y guarda', 'Arrastra a quien quieras. El once se ve en el partido desde la hora de inicio.'],
      ],
      notas: [['Con el acta', 'Los titulares salen ya puestos según su posición habitual. Solo hay que retocar si alguno jugó en otro sitio.']] },
    { id: 'apuntar', icono: 'estadisticas', titulo: 'Apuntar datos del partido', resumen: 'En directo, hasta que llega el acta', escena: datos('escenaOrigen'),
      pasos: [
        [0, 'Durante el partido', 'En el botón Datos, elige qué apuntas y toca al jugador para sumarle uno.'],
        [2.3, 'La app consulta la RFFM', `${HORARIO_RFFM}. Recoge el acta, si ya está publicada.`],
        [4.8, 'Llega el acta', 'Goles y tarjetas pasan a ser los oficiales y ya no se pueden cambiar.'],
      ],
      notas: [['Si la RFFM corrige un acta', 'La app lo recoge durante las tres semanas siguientes al partido.'], ['Informe en PDF', 'Desde la hora del partido puedes sacar un informe con el once, los números y los jugadores.']] },
    { id: 'manda', icono: 'respeto', titulo: 'Qué dato manda', resumen: 'El acta o lo que apuntas', escena: datos('escenaQuienManda'),
      pasos: [
        [0, 'Del acta oficial', 'Goles, tarjetas, minutos, once y convocados.'],
        [2.5, 'De lo que apuntas', 'Asistencias, disparos, córners, faltas y fueras de juego. La RFFM no los da.'],
        [5, 'El acta sustituye', 'Si habías apuntado un gol o una tarjeta, se queda lo que diga el acta.'],
        [7.3, 'Lo tuyo no se borra', 'Todo lo que la RFFM no da se conserva siempre.'],
      ] },
    { id: 'poner-multa', icono: 'multas', titulo: 'Poner y cobrar multas', resumen: 'Importes, pagos y recargos', escena: gestores('escenaPonerMulta'),
      pasos: [
        [0, 'Pon la multa', 'Elige a quién y el motivo: el importe sale de la normativa.'],
        [5.3, 'Cóbrala', 'Un toque en «Cobrar» y queda pagada. Si te equivocas, puedes deshacerlo.'],
        [8.6, 'Aplica el recargo', `La app avisa de las que llevan más de ${DIAS_PARA_PAGAR} días sin pagar y las duplica todas a la vez.`],
      ],
      notas: [['Desde cualquier sitio', 'También puedes ponerla desde la ficha del jugador o desde un partido.']] },
    { id: 'llevar-cuotas', icono: 'cuotas', titulo: 'Llevar las cuotas', resumen: 'Crearlas y marcar quién paga', escena: cuentas('escenaLlevarCuotas'),
      pasos: [
        [0, 'Crea una cuota', 'El importe, hasta cuándo se puede pagar y a quién le toca.'],
        [3.8, 'Marca quién paga', 'Un toque en su cara. Si te equivocas, puedes deshacerlo.'],
        [8, 'Avisa a quien falta', 'Con «Avisar» le llega una notificación al móvil con el importe y la fecha.'],
      ],
      notas: [['A quién le llega', 'A quien ha dicho quién es en su móvil y tiene activado «Mis multas y cuotas». Como mucho, una vez por hora.'], ['Si cambias el importe', 'A quien ya la ha pagado no se le toca.'], ['Las ve todo el equipo', 'Pero solo los gestores pueden cambiarlas.']] },
    { id: 'organizar', icono: 'eventos', titulo: 'Organizar un evento', resumen: 'Menús, votos, pedido y pagos', escena: gestores('escenaOrganizar'),
      pasos: [
        [0, 'Prepara el borrador', 'Pon el día o propón varios, y pega el menú que te pase el restaurante. Solo lo ven los gestores.'],
        [4.2, 'Publícalo', 'Llega un aviso al equipo, y puedes insistir con «Avisar» cuando quieras.'],
        [7, 'Decide', '«Elegir este» cierra la votación y avisa del resultado.'],
        [9.2, 'Pide y cobra', 'En Cuenta, marca quién ha pagado y saca el PDF con los platos y el importe para el restaurante.'],
      ],
      notas: [['Recordatorios automáticos', 'A quien no responda o no vote se le recuerda al día siguiente y en las últimas 24 horas.'], ['Añade a quien falte', 'Técnicos, dirección y acompañantes tienen su propio registro, con sus platos y su pago.']] },
  ] },
  { nombre: 'Entrenos', gestores: true, temas: [
    { id: 'planificar', icono: 'entrenos', titulo: 'Planificar un entreno', resumen: 'Ejercicios y minutos que cuadran', escena: entrenos('escenaPlanificar'),
      pasos: [
        [0, 'Crea el entreno', 'Con «+ Entreno» o tocando un día. Elige la fecha, la duración y un plan tipo.'],
        [1.6, 'Sale montado', 'Con ejercicios del catálogo y los minutos ya repartidos. «En blanco» empieza vacío.'],
        [3.6, 'Ordénalo', 'Arrastra el asa de cada ejercicio. Cada uno muestra la hora a la que empieza.'],
        [5.7, 'Cuadra el tiempo', 'Con − y + cambias los minutos. Si no coinciden con la duración, un botón los ajusta.'],
      ],
      notas: [['El plan, según el partido', 'La app propone recuperación el día después y previa el día antes.'], ['Añadir y quitar', '«Añadir ejercicio» abre tu biblioteca y el catálogo, y puedes elegir varios a la vez. Con la papelera quitas uno.'],
        ['Repetir y suspender', '«Repetir» copia el entreno a otro día, con sus pizarras. En «Editar» puedes suspenderlo o borrarlo.']] },
    { id: 'pizarra', icono: 'pizarra', titulo: 'La pizarra', resumen: 'Dibuja el ejercicio y anímalo', escena: entrenos('escenaPizarra'),
      pasos: [
        [0, 'Pon las fichas', 'Toca un ejercicio para abrir su pizarra. Elige un peto y toca el campo.'],
        [2.9, 'Añade el material', 'Conos, picas, vallas, miniporterías… También hay zonas y textos.'],
        [4.4, 'Dibuja las flechas', 'Elige el tipo y dibuja con el dedo desde la pieza.'],
        [6.8, 'Dale al play', 'Cada pieza va a donde apunta su flecha. «3D» la inclina, como desde la grada.'],
      ],
      notas: [['Mover y cambiar', 'Arrastra una pieza para moverla: salen guías para alinearla. Tócala para cambiar su peto o su número, o para girarla.'], ['Varias fases', 'Con «+» creas la siguiente: las piezas empiezan donde acabó la anterior.'],
        ['Deshacer y guardar', 'Las flechas de arriba deshacen y rehacen. Si sales sin guardar, la app te avisa.'], ['Compartir', 'En Campo, «Imagen» saca una foto de la pizarra y «Guardar en mis ejercicios» la deja en tu biblioteca.']] },
    { id: 'reparto', icono: 'usuario', titulo: 'Repartir jugadores', resumen: 'Quién viene y dónde juega', escena: entrenos('escenaJugadores'),
      pasos: [
        [0, 'Solo los que vienen', 'Se marcan en Asistencia, con un toque: viene, al margen o no viene.'],
        [1.6, 'Reparte', 'Llena las fichas libres respetando los puestos y con equipos equilibrados.'],
        [5.7, 'Mezcla', 'Rehace los equipos con la misma gente.'],
      ],
      notas: [['Las bajas', 'Salen ya como «no viene», con su motivo.'], ['Uno a uno', 'En la pizarra, toca un jugador y luego su ficha. Se pasa solo al siguiente.'], ['Todos a la vez', 'Desde Asistencia, «Repartir» lo hace en todos los ejercicios, y la app avisa de quién se queda fuera.']] },
    { id: 'al-campo', icono: 'reloj', titulo: 'En el campo', resumen: 'Tu móvil, de cronómetro', escena: entrenos('escenaCampo'),
      pasos: [
        [0, 'Cuenta atrás', 'Toca «Al campo». Cada ejercicio tiene su reloj, con pausa, un minuto más y paso al siguiente.'],
        [2.4, 'Todo a la vista', 'La pizarra en movimiento, la explicación, quién va con cada peto y lo que viene después.'],
        [5.8, 'Pita y vibra', 'Cuando queda un minuto y al acabar. Si te pasas, el tiempo extra sale en rojo.'],
      ],
      notas: [['Sin sorpresas', 'La pantalla no se apaga y funciona sin cobertura. Si te llaman, al volver el reloj sigue donde debía.'], ['Al terminar', 'El último botón cierra el entreno y te deja valorarlo.'],
        ['Hoja en PDF', 'Para imprimir o compartir: cada ejercicio con su pizarra, sus minutos y sus jugadores, y la asistencia al final.']] },
    { id: 'biblioteca', icono: 'buscar', titulo: 'Tus ejercicios', resumen: 'Biblioteca, catálogo y balance', escena: entrenos('escenaBiblioteca'),
      pasos: [
        [0, 'Busca', 'Por nombre, por la explicación o por tipo de trabajo.'],
        [2.8, 'Abre uno del catálogo', 'Cámbialo a tu gusto en la pizarra.'],
        [4.6, 'Hazlo tuyo', 'Con «Copiar» pasa a tus ejercicios, listo para cualquier entreno.'],
      ],
      notas: [['Desde cero', '«+ Ejercicio» abre una pizarra vacía. Al guardar le pones nombre, tipo, minutos e intensidad.'], ['Balance', 'Resume la temporada: horas, asistencia, minutos por tipo de trabajo y carga de cada semana.']] },
  ] },
];
