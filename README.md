# Gestión CDV · Aficionado A

Aplicación web del equipo Aficionado A (sénior) del Centro Deportivo Vallecas. Reúne en un solo sitio la plantilla, los partidos, las convocatorias, las multas y los datos de la temporada.

Está pensada sobre todo para el móvil, donde se puede instalar como una app más. Sin conexión, muestra los últimos datos guardados.

## Quién la usa

- **Jugadores y visitantes:** consultan toda la información sin necesidad de cuenta. Cada jugador elige quién es para confirmar las convocatorias, votar en los eventos y recibir sus avisos. Lo elige una sola vez y queda unido a su móvil: nadie más puede usarlo. Si cambia de móvil, lo recupera con su PIN; si lo ha olvidado, un gestor lo desbloquea. Desde ese móvil también puede poner su propia foto.
- **Gestores del equipo:** entran con su usuario, dicen una vez quién son en el equipo y quedan identificados en todos sus dispositivos, sin PIN. Pueden editar jugadores y partidos, preparar convocatorias y alineaciones, poner y cobrar multas y apuntar bajas.

## Qué se puede hacer

En el móvil, un botón abajo abre las nueve secciones, con las pestañas de cada una al lado. En ordenador y tablet hay un menú lateral y pantallas propias, con tablas y la ficha al lado de la lista.

### Inicio
El próximo partido, con la cuenta atrás, la hora y el lugar de la convocatoria, la previsión del tiempo para la hora del partido y un resumen de cómo va el equipo.

Los entrenos llevan también su previsión. Los datos son de [Open-Meteo](https://open-meteo.com/).

### Plantilla
- Cada jugador tiene su cromo, con foto, dorsal, posición y números de la temporada. Si la foto tiene el fondo liso, la app lo quita sola.
- Se puede buscar y filtrar por posición.
- La ficha muestra sus minutos por partido, convocatorias, comparación con el resto del equipo, multas y todos sus partidos.
- El cuerpo técnico está en su propia pestaña, con buscador, y tiene también sus cromos y su ficha, con el balance de los partidos en los que ha estado.
- Los gestores apuntan las bajas por lesión, trabajo u otros motivos, y la app avisa al convocar.
- «Tu temporada»: al acabar la primera vuelta y al acabar la liga, cada jugador ve en Inicio, durante una semana, el resumen de lo que ha hecho, con una carta especial y su media para compartir. Los días se cambian en `WRAPPED`, en `js/config.js`

### Partidos
- Calendario, resultados y clasificación del grupo, con distintas formas de verlos.
- Los gestores ven cada partido en tres pestañas, como los entrenos: Partido, Asistencia y Resumen.
- Con la convocatoria publicada, los gestores pasan lista en el partido igual que en un entreno: retrasos, ausencias, motivos y sus multas, con los importes de partido. En los dos, el cuerpo técnico va al final de la lista, con sus multas.
- El detalle de cada partido incluye el rival, el campo, el marcador y la alineación sobre el terreno de juego, con los goles, asistencias y tarjetas de cada jugador del once.
- **Previa del rival**: en cada partido de liga, cómo llega el rival, dónde hacerle daño, con qué tener cuidado, cuándo marca y encaja, sus goleadores, su once más habitual, su edad media y cómo plantear el partido. Al detalle: en su campo y fuera, según contra quién, el descanso, los cambios, la plantilla, los rivales comunes y los resultados inusuales. Con informe en PDF. Sale de las actas de la RFFM.
- Los partidos de liga llegan de la RFFM. Los gestores pueden crear además amistosos y partidos de copa, con su convocatoria, alineación, datos y resultado, y editarlos o eliminarlos. La sincronización no los toca.
- En los de liga, los gestores pueden corregir la fecha, la hora, el campo y su dirección. Lo suyo manda sobre la RFFM hasta que vuelvan a los datos oficiales.
- Los amistosos llevan su etiqueta y no cuentan para los puntos ni para las estadísticas de los jugadores: se consultan aparte, en Datos.
- Los gestores suben fotos desde cada partido y todas quedan en una galería, con un álbum por partido. Pueden recortarlas, cambiarlas, ordenarlas y eliminarlas. Solo las ven los gestores y quien ha dicho quién es.
- En «¿Quién eres?» están los jugadores y el cuerpo técnico. Quien es del cuerpo técnico puede felicitar, dejar regalos, apuntarse a los eventos y votar ideas, sea o no gestor.

### Convocatoria
- Los gestores eligen a los convocados y la publican cuando está lista. Hasta entonces solo la ven ellos.
- Llevan la indumentaria: camiseta, pantalón y medias sobre un maniquí, cada prenda en su sitio, y lo que haya que llevar además (chándal, sudadera, camiseta de entreno o abrigo). Los gestores la eligen ahí mismo; las opciones están en `INDUMENTARIA`, en `js/config.js`.
- Toda la plantilla, convocada o no, confirma con un toque que la ha leído, y se ve quién falta.
- Los gestores pueden avisar al móvil de quien aún no la ha leído y compartirla con la hora, el lugar, los convocados y el enlace.
- También pueden eliminarla entera: convocados, hora, lugar, indumentaria y publicación.
- La app avisa si un jugador está de baja, sancionado o no puede ir por multas sin pagar.

### Multas
- Multas de entrenamiento y de partido según la normativa interna, con su importe y su sanción deportiva.
- Se ve quién debe, cuánto se ha cobrado y el historial de la temporada.
- El podio muestra quién ha pagado más y quién repite en cada concepto, además de los que no tienen ninguna multa.

### Disponibilidad
- Cada jugador dice con un toque si puede ir al próximo partido y a los entrenos de los próximos días, con el motivo si quiere. Está en Inicio, dentro del partido y en el botón de la cuenta.
- Los gestores ven cuántos pueden ir, en total y por posición, contestan por quien haga falta, avisan a los que faltan y los marcan de una vez en la convocatoria.
- En los entrenos se cuenta con todos salvo con quien avise. Sale en Asistencia, con su motivo.
- Las respuestas solo las ven los gestores y el propio jugador. Del entreno, el jugador solo ve el día, la hora y el lugar.

### Club: cuotas
- Cuánto falta por cobrar, quién ha pagado cada cuota, quién debe y, para cada jugador, si está al día. Están en el menú y en el botón de la cuenta.
- Los gestores crean las cuotas, eligen a quién le toca cada una, marcan quién paga con un toque y avisan al móvil de quien falta. El resto del equipo las ve, sin poder cambiarlas.

La cuota que se propone está en `js/cuotas.js`. Como las multas, las cuotas las puede leer cualquiera que abra la app.

### Club: ropa e ideas
- **Ropa:** cada jugador pone sus tallas, ve por dónde va su ropa, dice cuándo la tiene y puede pedir prendas por su cuenta. Los gestores abren los pedidos y los llevan por fases: encargar, recibir y entregar. Lo que ya se repartió se apunta de una vez con «Ropa ya entregada», sin avisar a nadie. Cada prenda es para todos, para los porteros o para los jugadores de campo, y cada uno ve solo la suya.
- **Ideas:** cualquiera del equipo propone mejoras y las vota. Los gestores deciden cuáles salen adelante.

### Club: música
La lista del vestuario: cada jugador y cada gestor pone hasta 3 canciones. La app no reproduce música. Los gestores la pasan a Spotify a mano o, si se conecta una cuenta Premium, la función `musica` la lleva sola. Los pasos y los ajustes están en `MUSICA`, en `js/config.js`. Los datos secretos de Spotify solo van en los secretos de Supabase.

### Club: Studio (solo gestores)
Carteles para redes: el once, la previa, el resultado, el próximo partido, la victoria, la convocatoria y el jugador del partido. La app recorta a la persona de la foto en el propio móvil, y las fotos que se suben no se guardan. Los diseños son los ficheros de `resources/carteles`, y su [LEEME](resources/carteles/LEEME.md) explica cómo añadir otros.

### Partido en directo
Un gestor da el comienzo en Datos y apunta desde la banda goles, cambios y tarjetas, también sin cobertura. Los demás lo siguen al momento con «Seguir en directo»: marcador, minuto a minuto, quién está en el campo y números. Al terminar queda la crónica en la ficha del partido.

### Valorar a los jugadores
Después de cada partido, cada convocado pone nota a unos pocos compañeros en criterios fijos, distintos para los porteros. Los resultados solo los ven los gestores, en Datos, pestaña «Rendimiento», con la evolución de cada jugador; los que son del cuerpo técnico ponen además su propia nota. No se guarda qué ha puesto cada uno. Los números están en `valorar_reglas()` (`supabase/1_base_de_datos.sql`) y los textos en `VALORACIONES` (`js/config.js`).

### Desafíos
Juegos con los datos del equipo. Cada uno acaba con una imagen para compartir, en publicación y en historia.
- **La jornada:** tres apuestas para el próximo partido de liga. *El entrenador eres tú* (el once y el capitán del míster), *Pronosticador* (resultado, goleadores y tres sucesos) y *El reto de la jornada* (cuatro preguntas que salen solas de los datos de la temporada). El once se cierra el viernes a medianoche; los otros dos, a la hora de la convocatoria o, si no la hay, una hora antes del partido. El once se resuelve a la hora del partido, con el once y el capitán que han puesto los gestores; los otros dos, con el acta.
- **Clasificación:** suma los tres juegos de la temporada y dice quién sube y quién baja. Con más de una temporada, también la histórica.
- **Desafíos diarios:** *¿Quién es el jugador?* y *Cara a cara*, iguales para todos y nuevos cada día. Se juegan y se comparten, sin clasificación ni puntos guardados.

Las apuestas se guardan en Supabase, que es quien cierra, comprueba y puntúa. Los textos, los juegos y las preguntas se configuran en `JUEGOS`, en `js/config.js`; los puntos, en `desafio_reglas()`, en `supabase/1_base_de_datos.sql`.

### Eventos
- Comidas, cenas, reuniones y otros planes del equipo, con su sitio y un botón para llegar con Google Maps.
- Cada jugador dice si va, vota los días que puede y el menú que prefiere, y elige sus platos cuando el menú está decidido.
- Se ve quién va, cuánto toca por persona y cuánto pone el bote de multas.
- Los gestores preparan un borrador, pegan los menús tal como los pasa el restaurante, lo publican y cierran las votaciones. También avisan a los que faltan, apuntan los pagos y sacan un informe en PDF para el restaurante, en hoja blanca como la de los entrenos: comensales, platos y cuenta.

Acompañantes, cuerpo técnico, dirección y otros cargos tienen cada uno su registro, con sus platos y su pago. Los tipos de evento, los cargos, los grupos del menú y el plazo que se propone se configuran en `js/eventos.js`.

### Datos
- **Equipo:** puntos frente al ritmo de los rivales, goles por partido, comparación con el grupo, rendimiento en casa y fuera, y tarjetas.
- **Jugadores:** goleadores, minutos por jornada, puntos del equipo con y sin cada jugador en el once, y rankings.
- **Entrenos:** la asistencia. Los gestores ven la de todos y cada jugador, la suya.
- **Inteligencia deportiva** (solo gestores): en qué es fuerte el equipo, quién pesa más, cómo está el vestuario, el ADN y un simulador de la clasificación que no guarda nada.
- Los titulares se generan solos a partir de los resultados.

### Entrenos
**Para los jugadores:** los entrenos de la semana (día, hora y lugar), con los botones para decir si van, y Estrategia, con las jugadas que los gestores han compartido, animadas.

**Para los gestores,** un espacio privado para preparar los entrenamientos. Los jugadores no ven los ejercicios ni las notas.
- **Agenda:** el próximo entreno, la semana con los partidos marcados y la lista de entrenos. Un entreno nuevo se crea eligiendo fecha, duración (de 15 a 240 minutos) y un plan tipo (intensidad, táctica, previa, recuperación o en blanco). Los ejercicios salen ya repartidos en el tiempo y se pueden ajustar.
- **Plan de la sesión** (pestañas Plan, Asistencia y Resumen): ejercicios en orden con su hora de inicio, minutos e intensidad. Se reordenan arrastrando, y un botón ajusta los minutos a la duración. También incluye la asistencia en una sola lista (quién viene, quién llega tarde, por qué se falta y la multa que toca, que se pone sola), un botón para poner otras multas, la carga del día y la valoración al terminar.
- **Pizarra:** campo completo, medio campo, área o espacio libre. Tiene fichas con petos de colores, material (conos, picas, vallas, escaleras, miniporterías…), zonas, textos y flechas de carrera, pase, conducción y tiro. Cada ejercicio puede tener varias fases que se animan, también en vista 3D. Se puede deshacer y exportar como imagen.
- **Jugadores en los ejercicios:** desde un entreno, la pizarra coloca a los que vienen ese día en las fichas, uno a uno o con un reparto automático por puestos y equipos equilibrados.
- **Biblioteca:** 19 ejercicios de catálogo y los ejercicios propios, para reutilizarlos en cualquier entreno.
- **Modo campo:** cuenta atrás de cada ejercicio con pitido y vibración, la pizarra animada, quién va con cada peto y lo que viene después. La pantalla no se apaga.
- **Hoja del entreno en PDF** para imprimir o compartir, y **balance** de la temporada con asistencia, minutos por tipo de trabajo y carga semanal.

El catálogo de ejercicios, los tipos de trabajo y sus colores, las sesiones tipo y las duraciones se configuran en `js/ejercicios.js`. Para añadir un ejercicio al catálogo, dibújalo en la pizarra y usa «Copiar para el catálogo».

### Guía de la app
Está en el botón de la cuenta, arriba a la derecha, para jugadores y gestores. Explica cada sección con una animación corta y unos pasos que se van marcando.
- Se puede seguir de principio a fin o saltar a un tema desde el índice, que recuerda en cada móvil lo que ya se ha visto.
- Los gestores tienen además sus temas: llevar un partido, convocar, disponibilidad, colocar el once, multas, cuotas, ropa, eventos, Entrenos y Studio.
- Reúne toda la ayuda de la app: ninguna otra pantalla lleva la suya.

### Notificaciones
Cada persona elige en su móvil qué avisos quiere recibir:
- Convocatoria publicada o modificada, recordatorio si falta confirmarla y petición de disponibilidad antes del partido.
- Recordatorio antes de la hora de la convocatoria.
- Comidas y eventos: plan nuevo, si falta responder o votar, qué se ha decidido y recordatorio el mismo día.
- Partido en directo: cuando empieza, cada gol y el resultado final.
- Desafíos: si falta poner el once antes del cierre y los puntos cuando ya se sabe el del míster.
- Avisos personales: multas, cuotas, sanción por amarillas y logros.

## De dónde salen los datos

El calendario, los resultados, la clasificación, los goleadores y las actas llegan automáticamente de la Real Federación de Fútbol de Madrid (RFFM). Las convocatorias, las multas, las bajas, las fotos y las posiciones las gestiona el propio equipo.

## Reglas de las multas

- Se paga en las dos quedadas (entreno o partido) a las que vaya el jugador después de la multa. Si no, en la 3.ª los gestores aplican un recargo que duplica el importe, y en la 4.ª otro. Si tampoco paga entonces, no es convocable hasta que pague. Solo cuentan las quedadas a las que fue: lo dicen la asistencia de los entrenos, las convocatorias y la lista de cada partido.
- Las deudas se mantienen de una temporada a otra. Los podios son de cada temporada, que empieza el 1 de julio.

## Cómo está hecha

- **[Manual visual](docs/MANUAL.html):** qué pasa detrás de cada botón, las tablas de la base de datos, qué se toca para cambiar lo habitual y cómo montarla para otro equipo. Descárgalo y ábrelo con doble clic.
- **[Arquitectura](docs/ARQUITECTURA.md):** cómo está construido el código y qué normas sigue.
