# Cómo está hecha la aplicación y cómo replicarla

Este documento es para quien toca el código: cómo está construida la aplicación y qué normas sigue.

**Lo demás está en el [manual visual](MANUAL.html)**, que se abre con doble clic: qué pasa detrás de cada botón, qué guarda cada tabla, qué se toca para cambiar lo habitual, cómo montarla para otro equipo y qué hacer si algo falla. Para saber qué hace cada pantalla, lee el [README](../README.md).

## Índice

1. [En resumen](#1-en-resumen)
2. [Cómo está construida](#2-cómo-está-construida)
3. [Qué se configura y dónde](#3-qué-se-configura-y-dónde)
4. [Límites que conviene conocer](#4-límites-que-conviene-conocer)
5. [Cambiar el código](#5-cambiar-el-código)
6. [Referencias](#6-referencias)

---

## 1. En resumen

| Pieza | Qué es | Dónde está |
| --- | --- | --- |
| **Aplicación** | HTML, CSS y JavaScript sin frameworks ni paso de compilación. Se publica tal cual | `index.html`, `css/`, `js/`, `sw.js` |
| **Alojamiento** | GitHub Pages. Se publica sola con cada subida a `main` | `.github/workflows/publicar.yml` |
| **Datos** | Supabase: base de datos PostgreSQL, usuarios y fotos | `supabase/1_base_de_datos.sql` |
| **Resultados y actas** | Función de Supabase que lee la web de la RFFM dos veces por semana | `supabase/functions/sync-rffm` |
| **Avisos al móvil** | Función de Supabase que envía las notificaciones | `supabase/functions/enviar-push` |

```
   RFFM ──(domingo y lunes)──► sync-rffm ──► Supabase ──► enviar-push ──► aviso en el móvil
                                              ▲    │
                        gestores y jugadores ─┘    └─► app (GitHub Pages) ──► copia en el móvil
```

La carpeta `supabase/` está en `.gitignore`: no se sube a GitHub. **Guarda una copia aparte**, porque sin ella no se puede replicar la aplicación.

## 2. Cómo está construida

### Carpetas

```
index.html              Página única: cabecera, menú, portada, y ventanas
manifest.webmanifest    Nombre e iconos de la app instalada
avisos.json             Textos de las notificaciones (los lee la función enviar-push)
sw.js                   Guarda la app en el móvil (arranque sin conexión) y recibe los avisos
css/
  app.css               Estilos generales
  inteligencia.css      Inteligencia deportiva: se descarga al abrirla
  previa.css            La previa del rival: se descarga al abrirla
  asistencia.css        Gráficos de asistencia a entrenos: se descarga al abrir la pestaña Entrenos de Datos, una ficha o Entrenos
  entrenos.css          Solo se descarga al entrar en Entrenos (gestores)
  vestuario.css         Solo se descarga al entrar en Entrenos de la plantilla y Estrategia
  eventos.css           Solo se descarga al entrar en Eventos
  lista.css, fotos.css, cumples.css, regalos.css, wrapped.css, cartel.css   Cada una, al abrir lo suyo: pasar lista, fotos de los partidos, cumpleaños, regalos, «Tu temporada» y Studio
  cuotas.css            Solo se descarga al entrar en Cuotas
  juegos.css            Solo se descarga al entrar en Desafíos
  valorar.css           Solo se descarga al valorar a los compañeros o al ver los resultados
  directo.css           El partido en directo: su tarjeta, su pantalla, el mando de Datos y la crónica
  ropa.css              Solo se descarga al entrar en Ropa o en Ideas (sección Club)
  musica.css            Solo se descarga al entrar en Música (sección Club)
  guia.css              Solo se descarga al abrir la guía de la app
  menu-fila.css         Menú del móvil: una fila, con el botón de secciones
  mesa.css              Ordenador y tablet: paneles, tablas, lista con detalle y ventanas laterales de js/escritorio/
  escritorio.css        Ordenador y tablet: menú lateral y pantallas en columnas. El móvil no la aplica
js/
  app.js                Arranque, rutas, menú y acciones comunes
  config.js             CONFIGURACIÓN: club, marca, temporada y conexión
  datos.js              Lectura, copia local y guardado en Supabase
  calculos.js           Estadísticas, clasificación y reglas (sin tocar la pantalla)
  insights.js           Titulares y análisis de la sección Datos
  inteligencia/         Inteligencia deportiva (pestaña de Datos, solo gestores). Cuentas sin pantalla: calculos.js (equipo y ADN), simular.js (tabla y finales) y plantel.js (vestuario). Pantallas: equipo, simulador, vestuario y adn. Todo se ajusta en `INTELIGENCIA` (config.js)
  previa/               Previa del rival: boton.js (dónde y a quién le sale), datos.js (pide sus actas), calculos.js y detalle.js (cuentas sin pantalla; reutilizan las de inteligencia/), sanciones.js (quién no puede jugar por tarjetas), masdatos.js (lo que se despliega en «Al detalle») y hoja.js (el PDF). Pantalla: js/vistas/previa.js. Todo se ajusta en `PREVIA` (config.js)
  juegos/               Desafíos. Apuestas de la jornada: liga.js (lo que dice la base de datos y guardar), apuesta.js (la pantalla común) y campo.js. Reglas sin pantalla: base.js (azar del día, partidas y marcas), quien.js, cara.js, entrenador.js y reto.js. Piezas y tarjeta de Inicio: piezas.js e inicio.js. Imagen para compartir: compartir.js e imagen.js. Las pantallas, en js/vistas/juegos*.js y juego-*.js
  camisetas.js          Las camisetas con dorsal del once, en azul o blanco según la convocatoria (`CAMISETAS_ONCE`)
  menu.js               Menú de abajo en el móvil: botón de secciones y pestañas
  escritorio/           Pantallas hechas aparte para ordenador y tablet, y sus piezas (cabecera, cifras, tabla, lista con detalle)
  escritorio.js         Si la pantalla es de ordenador o tablet, para lo que cambia de contenido
  ui.js                 Plantillas, iconos, formatos, ventanas y mensajes
  marca.js              Cambia los azules de la app por el color de la marca
  graficos.js           Gráficos en SVG
  fluido.js, particulas.js      Fondo animado y partículas de la portada (WebGL)
  retratos.js, retratos-tarea.js   Los futbolistas de la portada: quién pide sus puntos y quién los calcula desde su foto
  tiras.js              Selectores de opciones: centra la elegida y desliza su marca
  formularios.js, fecha.js      Altas, ediciones y selector de fecha y hora
  avisos.js, identidad.js       Notificaciones y «¿Quién eres?»
  visita.js                     Apunta la última conexión de quien usa la app (`ULTIMA_CONEXION`)
  personas.js                   La lista para elegir a una persona («¿Quién eres?», multas, bajas, «Viene con»): pestañas, líneas y buscador (`LISTA_PERSONAS`)
  disponibilidad.js     Quién puede ir a partidos y entrenos: tarjetas y respuestas
  lista.js              Pasar lista en un entreno y en un partido, con sus multas (css/lista.css)
  asistencia.js, asistencia-piezas.js   Asistencia a los entrenos hechos: de dónde sale, cálculos y gráficos (la pestaña Entrenos de Datos, la ficha y Balance)
  tiempo.js             Previsión de Open-Meteo para partidos y entrenos: lectura, copia y línea desplegable
  recortes.js, recortes-tarea.js   Fotos de los jugadores sin su fondo: quién las pide y quién las recorta
  fotos.js, fotos/      Fotos de los partidos: lista, mosaicos, visor, subida, recorte y reducción (preparar.js). Gestión de las de un partido: vistas/fotos-partido.js
  actualizar.js, novedades.js   Aviso de versión nueva y lista de novedades
  carga.js              Pantalla de carga al actualizar. No es un módulo: va en la cabecera de index.html
  normas.js             «Normativa de multas», solo para leer
  guia.js, escenas.js   Guía de la app (índice y recorrido) y motor de sus animaciones
  informe.js, pdf.js, excel.js  PDF del partido y Excel, sin librerías
  cartel.js, cartel/    Imágenes para redes: diseñador (disenador.js; lo abren vistas/imagenes.js y, desde Alineación, cartel.js), datos (datos.js), qué diseños hay (indice.js, con las reglas de indice-reglas.js, que también usa herramientas/indice-carteles.mjs al publicar), lectura de plantillas (disenos.js), las imágenes sueltas (suelta.js), la ventana para elegir a la persona y corregir el recorte (recorte.js), piezas (piezas.js), lápiz (lienzo.js) y fotos (figuras.js: pide a figuras-tarea.js, en otro hilo, que quite el fondo y aplique el efecto; figuras-tarea.js abre a su vez varios hilos con los modelos, `CARTEL.hilos`; tinta.js, los cálculos por píxel) y por dónde va cada foto, con su porcentaje y los segundos que quedan (avance.js, con los pasos de `CARTEL.avance`). Los modelos del recorte están en resources/recorte, no entran en `ARCHIVOS` de sw.js y se guardan aparte. Todo se ajusta en `CARTEL` (config.js); los diseños son los ficheros de resources/carteles, con su LEEME.md
  excel-hojas.js        Qué lleva cada hoja del Excel: al añadir una tabla, se añade aquí
  excel-propio.js       Formato «Como tus Excel»: multas, recaudación y asistencia como las plantillas del club
  excel-ventana.js      Ventana de la exportación: hojas a llevar y formato (EXCEL en config.js)
  campos.js, normativa.js, ejercicios.js, eventos.js, cuotas.js   CONFIGURACIÓN por temas
  directo.js            El partido en directo: reloj, marcador, quién está en el campo, cola sin cobertura y lectura
  directo/              Sus piezas: momentos.js (minuto a minuto y crónica, sin pantalla), piezas.js, mando.js (el del gestor, en Datos), gol.js (la celebración), canal.js (la conexión en tiempo real) y viendo.js (quién lo está viendo)
  valorar/              Valorar a los jugadores: datos.js (lo que se pide y las medias), inicio.js (los accesos), piezas.js y resultados.js (lo que ven los gestores)
  gestores.js                   Superusuario: añadir y quitar gestores, y quién es cada uno
  indumentaria.js       La ropa de la convocatoria: el maniquí, la elección del gestor y lo que hay que llevar
  pendientes.js, cumples.js     Lo que le queda por hacer al jugador, y cumpleaños (su campo de regalos: vistas/regalos.js)
  wrapped.js, wrapped/  «Tu temporada»: el resumen de cada jugador en Inicio. Fechas y cuentas (calculos.js), escenas, visor, partículas en WebGL, la carta con su media (carta.js) e imagen para compartir
  papel.js              Hoja blanca de los PDF para imprimir
  vendor/supabase.js    Librería de Supabase, dentro de la app: no depende de otra web
  vistas/               Una pantalla por fichero
  entrenos/, eventos/, cuotas/, ropa/   Piezas de esas secciones: cálculos, ventanas, imágenes de la ropa con su dorsal e informes en PDF
  guia/                 Textos (temas.js), animaciones (escenas-*.js) y las piezas con que se dibujan (piezas.js) de la guía
resources/
  fonts/                Google Sans, las letras de la camiseta y la del cartel del once (licencias en OFL*.txt)
  iconos/               Escudo e iconos de la app instalada
  ropa/                 Una imagen por prenda (y su espalda), con su ruta en ROPA de js/config.js
herramientas/
  comprobar.mjs         Revisión de la app. Se pasa sola antes de publicar
  dibujar-ropa.mjs      Vuelve a dibujar las imágenes de resources/ropa/ (solo para cambiar un dibujo)
  vestir-maniqui.mjs, maniqui.glsl   Lo mismo con las del maniquí de la convocatoria
.github/workflows/publicar.yml   Revisa, pone la versión y publica solo los ficheros de la app
supabase/               Solo en local: no se sube a GitHub
  1_base_de_datos.sql   TODA la base de datos. Se puede repetir sin perder datos
  2_tu_equipo.sql       Lo que cambia de un equipo a otro
  3_comprobar.sql       ¿Está todo bien? Solo lee
  functions/            sync-rffm, enviar-push y gestores
  historico/            Los SQL por partes de antes. No se vuelven a ejecutar
docs/
  MANUAL.html           Manual visual
  ARQUITECTURA.md       Este documento
```

### Qué va en HTML y qué en JavaScript

- **En `index.html`** está lo que no depende de los datos: la cabecera, el menú, la portada, el marco de las ventanas, el acceso y los pasos para activar los avisos. Las partes que no se ven siempre van en etiquetas `<template id="...">`, y `plantilla('id')` de `js/ui.js` las copia cuando hacen falta.
- **En `js/`** se genera lo que sale de los datos: listas, fichas, gráficos y formularios con valores.

Para cambiar el orden del menú basta con editar `index.html`.

**Club** es una sección con las pestañas Cuotas, Ropa, Ideas, Música y, para gestores, Studio (la dirección sigue siendo `#/imagenes`). En el menú es el enlace `#/cuotas` con el escudo, y las vistas comparten `seccion: 'cuotas'` y las pestañas `pestanasClub()` de `js/ropa/calculos.js`. Así el menú sigue con 8 secciones.

**Música** (`js/musica.js`, `js/vistas/musica.js`, `js/musica/formularios.js`) guarda la lista en `club_canciones`. `poner_cancion()` comprueba la llave y el máximo de `canciones_max()`, que tiene que ser el de `MUSICA.maximo`. Los gestores usan `poner_cancion_gestor()`, con su sesión: la canción va a nombre de quien son en el equipo o, si no lo han dicho, de su cuenta (`cuenta_id`), y pasa a su nombre cuando lo dicen. `editar_cancion()` corrige una; si pasa a ser otra canción, le da otro `id`, y así la función `musica` quita la anterior y pone la nueva. Spotify va detrás: un disparador apunta en `musica_conexion.cambio_at` que hay cambios, la app llama a la función `musica` y esta coge turno con `tomar_musica()`, compara con `musica_spotify` (lo que ha puesto ella) y solo añade o quita la diferencia. Si falla, espera y lo repite cuando alguien vuelve a abrir la lista. En `musica_spotify` no se guardan títulos ni portadas de Spotify, solo códigos, porque sus condiciones no lo permiten. El permiso de la cuenta está en `musica_conexion`, que no se lee desde la app, y caduca a los 180 días.

En el móvil, el menú es una sola fila: un botón que abre todas las secciones y las pestañas al lado (`css/menu-fila.css`, `js/menu.js`).

En ordenador y tablet (desde 744 px de ancho y 500 de alto) el aspecto es otro y está todo en `css/escritorio.css`, que el móvil no aplica: menú lateral, pestañas arriba y pantallas de trabajo en columnas. Los cortes son 744 (tablet de pie), 1000 (tablet tumbada), 1160 (tres columnas en Inicio y ficha al lado de Plantilla) y 1340 (menú con nombres). Las pantallas principales tienen su propia versión en `js/escritorio/`: `js/escritorio.js` dice cuál toca a cada ruta (`GRANDES`) y solo se descarga si la pantalla es grande; cada una devuelve lo que cambia respecto a la vista del móvil (pintar, montar, acciones) y hereda el resto. Sus estilos, con prefijo `m-`, y las medidas comunes (letra, alto de fila, hueco) están en `css/mesa.css`. Lo que además cambia de contenido pregunta a `js/escritorio.js`: `escritorio()` y `amplia()`. Al girar la tablet, `js/app.js` repinta. Para retocar solo el ordenador, basta con esos dos ficheros.

Los números azules del menú, del avatar y de las cajitas de la cuenta son lo que le queda por hacer al jugador de ese móvil. Salen todos de `js/pendientes.js`: para avisar de algo nuevo, se añade ahí con su sección.

### Partido en directo
- **Quién lo lleva:** un gestor, en Datos (`js/vistas/apuntes.js` con `js/directo/mando.js`). Sin dar el comienzo, Datos sigue con su borrador y su botón de guardar.
- **Qué se guarda:** `partido_directo` es el reloj y `partido_sucesos`, cada cosa que pasa. `aplicar_suceso()` la suma en `participaciones` (y la resta al borrarla), así que el resto de la app lee lo de siempre. `aplicar_reloj()`, al final, pone minutos y, si no es de liga, el resultado. Con el acta cargada, los goles, las tarjetas y los minutos son los suyos.
- **Sin cobertura:** `encolar()` guarda cada operación en el `localStorage` (`cdv:directo:cola`) con su id ya puesto: mandarla dos veces no suma dos. Lo pendiente se ve ya sumado (`sucesosDe()`, `cuenta()`).
- **Cómo llega a los demás:** `avisar_directo()` manda un aviso sin datos al canal público `directo`; cada móvil lee entonces las tablas (`leerDirecto()`). Sin conexión en tiempo real, se lee cada `DIRECTO.cada.sinAviso` segundos.
- **La crónica** (`js/directo/momentos.js`) sale del acta y, de lo que el acta no trae (asistencias y minuto de las tarjetas), de lo apuntado. Si los goles con minuto no suman el resultado, la frase no cuenta remontadas.
- **Avisos push:** `apuntar_aviso_directo()` pone en cola `directo_comienzo`, `directo_gol` y `directo_final`, y despierta a `enviar-push` con `espera`: sale unos segundos después, por si se deshace. `resumen_directo()` da el marcador de ese momento, o null si ya no hay nada que contar. No se avisa a quien apunta ni de lo que llega tarde. En cada móvil, el último sustituye al anterior.
- **Un tipo nuevo de suceso:** en la regla de `partido_sucesos` y en `aplicar_suceso()` del SQL, y en `DIRECTO.sucesos`.

### Valorar a los jugadores
- **Cuándo se abre:** `valorar_abrir()`, la primera vez que alguien entra en la app sabiendo ya quién jugó (acta, o final del directo). El plazo y lo demás están en `valorar_reglas()`.
- **Quién valora:** los convocados. `valorar()` reparte los compañeros al empezar, primero los que menos opiniones llevan, y `guardar_valoracion()` recibe todas las notas de una vez.
- **Qué se guarda de un voto:** nada que lo una a su autor. `valoraciones_notas` lleva cuántas notas y cuánto suman, por partido, jugador y criterio; `valoraciones_hechas`, quién ha valorado, sin hora; el reparto se borra al enviar. Por eso un voto no se puede cambiar.
- **Quién lo ve:** los gestores (`es_editor()`), en Datos, pestaña «Rendimiento» (`VALORACIONES.pestana`; en el código y en las tablas se sigue llamando valoraciones). Las tablas no las lee nadie desde la app: todo llega con `valoraciones()`. Poner notas propias es del cuerpo técnico: `valoraciones_tecnico()` mira si la cuenta del gestor está unida a uno. Cada uno ve las suyas; de las de los demás, la media, con el mismo mínimo.
- **Las medias salen al cerrarse** y con un mínimo de notas. Antes, solo cuántos han valorado: si se vieran cambiar con cada voto, se sabría qué ha puesto el último.
- **Límite:** quien administra Supabase puede ver quién ha valorado, las notas del cuerpo técnico con su nombre y, mirando las sumas antes y después de cada voto, deducirlo.
- **Un criterio nuevo:** en `valorar_reglas()` y en `VALORACIONES.criterios`.

### Desafíos

- **Las apuestas de la jornada están en la base de datos:** `apuestas_once`, `apuestas_pronostico`, `apuestas_reto` y `retos` (las preguntas). La app no lee esas tablas: todo llega con `desafios()`, que solo da las apuestas de los demás cuando ya hay resultado. Se guarda con `guardar_once()`, `guardar_pronostico()` y `guardar_reto()`, que comprueban la llave y la hora de cierre.
- **Los puntos no se guardan.** `desafio_puntos()` los calcula cada vez con los titulares, el acta y los goles que hay, así que un cambio en el partido corrige resultados y clasificación. El valor de cada acierto está solo en `desafio_reglas()`.
- **Cuándo se cierra y se resuelve cada uno:** el once se cierra el viernes a medianoche y los otros dos, a la hora de la convocatoria (`desafio_cierra()`). El once se resuelve a la hora del partido con los titulares y el capitán que han guardado los gestores en Alineación o, si aún no hay once, en cuanto los haya (`once_resueltos()`). Si nadie ha elegido capitán, vale el del acta. El pronóstico y el reto, con el acta, es decir, con los minutos de los titulares (`desafio_jugados()`).
- **Las preguntas del reto** las crea `preparar_reto()` la primera vez que alguien abre Desafíos después del último partido con acta, y ya no cambian. Pregunta por asistencias o valoraciones solo si se vienen poniendo. Para añadir una: su clave en `preparar_reto()` y en `reto_resueltos()`, y su texto en `JUEGOS.reto.preguntas`.
- **Los desafíos diarios salen de la fecha** (`azarDe()` en `js/juegos/base.js`), así que todos los móviles tienen el mismo sin preguntar a nadie. La partida se lleva en el `localStorage` (`cdv:juegos`) y no sale del móvil: no tienen clasificación ni guardan puntos en la base de datos. La tabla `partidas_diarias` es de cuando la tenían y ya no se usa.
- **Avisos:** `avisar_desafios_push()` pone en cola `once_cierre` (6 horas antes del cierre, a quien no ha hecho su once) y `once_resultado` (cuando su once ya tiene puntos, nunca antes de la hora del partido). Solo de 9:00 a 22:00 y a los móviles de cada jugador con «Desafíos» activado. Los textos, en `avisos.json`.
- **Para añadir un juego:** su entrada en `JUEGOS.lista` (`js/config.js`) con su bloque, sus reglas en `js/juegos/`, su pantalla en `js/vistas/`, su ruta en `RUTAS` y su dibujo en `imagen.js`. Si es una apuesta de la jornada, la pantalla usa `vistaApuesta()` y sus puntos entran en `desafio_puntos()`.
- Las direcciones antiguas (`#/juegos…`) llevan a las nuevas (`#/desafios…`).

### La guía de la app

Toda la ayuda está en un solo sitio: la guía que se abre desde el botón de la cuenta. Los jugadores ven los temas generales y los gestores, además, los suyos. Ninguna pantalla lleva ayuda propia.

- **`js/guia/temas.js`** tiene los textos, por grupos y temas. Cada paso lleva el segundo de la animación al que corresponde, y se resalta cuando llega.
- **`js/guia/escenas-*.js`** dibuja las animaciones en SVG. `piezas.js` trae el móvil, el menú, los botones y las listas en pequeño, para montar una nueva con pocas líneas: `club()` pone las pestañas de Club, `accion()` los botones redondos y `capsula()` la fila de iconos. Si cambia el menú de la app, cambia `MENU` ahí y sale en todas.
- **Los temas con interruptor** (como Studio, que depende de `CARTEL.activo`) no salen si esa parte está apagada.
- **Al cambiar una pantalla**, hay que revisar su tema y su animación: deben llevar los mismos botones y pestañas.
- El escudo y los colores salen de `MARCA`, y el horario, los plazos y los recargos, de la configuración. Los nombres de las animaciones son inventados.

### Cómo funciona una pantalla

Las direcciones llevan almohadilla (`#/plantilla`, `#/partido/<id>/convocatoria`), que es lo que permite usar GitHub Pages sin servidor. `js/app.js` relaciona cada dirección con un fichero de `js/vistas/`, que se descarga la primera vez que se abre.

Cada vista exporta un objeto:

| Campo | Para qué |
| --- | --- |
| `titulo(params)` | Título de la pestaña del navegador |
| `pintar(params)` | Devuelve el contenido, con `` html`...` `` o `plantilla('id')` |
| `montar(el, params)` | Opcional: lo que necesita la pantalla ya pintada |
| `acciones` | Qué hace cada botón con `data-accion="nombre"`. Si devuelve `'repintar'`, la pantalla se vuelve a pintar |
| `seccion`, `pestanas` | Qué se marca en el menú y qué pestañas salen con él |
| `sucio()`, `descartar()` | Para avisar si se sale con cambios sin guardar |

`` html`...` `` escapa todo lo que se le pasa. Así, un nombre o una nota con símbolos no puede romper la página ni ejecutar código.

Las ventanas con campos se abren con `hoja()` de `js/ui.js`, que ya sube la ventana al salir el teclado del móvil. Para dar un formato a un campo, `pattern` y `data-error` con el texto del aviso. Eso solo evita erratas: lo que protege está en Supabase.

### Datos

1. Al abrir, la app enseña la copia guardada en el móvil.
2. Después pide los datos a Supabase y repinta si algo ha cambiado.
3. Sin conexión se queda con la copia y lo dice en pantalla.

**Inteligencia deportiva** (`js/vistas/inteligencia.js`) no pide datos propios: usa `estado`, `sesiones()` y `goles_partido`, la tabla con el minuto de cada gol, que rellena `sync-rffm` con `cargar_goles_rffm()`. Sin esa tabla, el ADN esconde lo que depende de los minutos. El simulador vive en memoria: ni la base de datos ni `localStorage`.

**Previa del rival** (`#/partido/<id>/rival`; la ve todo el equipo, o solo los gestores con `PREVIA.jugadores: false`; `/previa` es la pestaña Partido de uno ya jugado). La tabla y los resultados del grupo ya están en `estado`. Las actas del rival (`liga_jugadores`, `liga_goles` y el dibujo, en `partidos_liga`, que es el campo `esquema` del acta tal cual y solo orientativo) se piden al abrirla. Las guarda `sync-rffm` con `cargar_rivales_rffm()`: las de los `RIVALES` próximos rivales que falten y, durante `REPASO_DIAS`, las recién leídas otra vez, por si las corrigen. Presenta los partidos del rival con la forma de los nuestros para usar las mismas cuentas que Inteligencia deportiva. La RFFM no publica las sanciones: `js/previa/sanciones.js` las calcula con las tarjetas de las actas y el Reglamento Disciplinario (cinco amarillas o doble amarilla, un partido; se cumplen por el orden en que se juegan). Donde hay duda, porque falta un acta o el reglamento no lo aclara, prueba todas las posibilidades, descarta las que contradice quién jugó después y solo dice «No pueden jugar» si todas coinciden. Una roja directa va siempre en «Sin confirmar», porque los partidos los decide el Comité. Las actas que faltan se nombran. El planteamiento sale de lo mismo que «Dónde hacerle daño» y «Con qué tener cuidado», con las frases de `PREVIA.plan`. El minuto de un cambio se deduce de los minutos del suplente. Los resultados inusuales comparan con la clasificación de antes de cada partido, rehecha con los resultados del grupo. La edad media es la de toda la plantilla que publica la RFFM (`equipos.edad_media`, con `edad_jugadores`): la calcula `sync-rffm` con la ficha de cada jugador, la renueva cada seis días (`EDAD_DIAS`) y la guarda `cargar_edades_rffm()`; la de cada jugador rival no se guarda. `edad_local` y `edad_visitante`, en `partidos_liga`, ya no se usan. Sin actas, enseña lo que sale de los resultados y lo dice.

**Los permisos están en la base de datos**, no en la app:

- **Leer:** cualquiera puede leer lo público. Las bajas, los entrenos y la disponibilidad, solo los gestores. Los borradores (convocatorias y eventos sin publicar), también.
- **Fotos de los partidos:** la lista la da `fotos_partidos()` a los gestores y a quien demuestra con su llave que es un jugador. Los ficheros están en un almacén público con nombres que no se pueden adivinar: quien reciba la dirección de una foto puede abrirla.
- **Escribir:** solo los usuarios de la tabla `editores`.
- **Los jugadores no tienen cuenta.** Su móvil guarda una llave y la base de datos, su huella. Todo lo que hacen pasa por funciones que la comprueban (`comprobar_llave()`), y solo pueden cambiar lo suyo. Un PIN sirve para pasar el jugador a otro móvil. Para cambiarlo hay que saber el actual (`cambiar_pin()`): la llave sola no basta. Es obligatorio (`PIN` en `js/config.js`): a quien se unió antes de que existiera se le abre al entrar una ventana que no se cierra sin crearlo (`pinObligatorio()`, en `js/identidad.js`), salvo que falle el guardado. Con «No soy yo», `soltar_nombre()` deja libre el nombre, solo desde ese móvil y mientras no tenga PIN. Sin PIN, `reclamar_jugador()` no une a nadie.
- **La última conexión** de cada uno (`ULTIMA_CONEXION` en `js/config.js`, `js/visita.js`): `apuntar_visita()` pisa `visto_at` en `jugador_moviles` o, con cuenta de gestor, en `editores`. No hay historial. Esa columna no se puede leer desde la app: solo la da `ultimas_visitas()`, a los gestores. De antes de que se apuntara usa cuándo se eligió, puso su PIN o confirmó sus avisos, con `exacta` a false.
- **El cuerpo técnico se identifica igual**, con la misma llave y el mismo PIN, y no da permisos de gestor: se puede ser las dos cosas en un móvil. No son jugadores: cada fila lleva `jugador_id` o `tecnico_id` (`de_jugador` o `de_tecnico` en felicitaciones y regalos). Las funciones que pueden usar tienen una segunda versión con `p_tecnico` en lugar de `p_jugador`; las que no la tienen son solo de jugadores (convocatoria, disponibilidad, votos de eventos, ropa, foto y nacimiento). En la app su id es `t` y su número: `miJugador()` da solo jugadores, `miTecnico()` solo técnicos y `miPersona()` el que sea; `persona()`, `dueno()` y `quienEs()` están en `js/datos.js`.
- **El superusuario** (`editores.superusuario`, uno como mucho) es el único que da y quita gestores y dice quién es cada cuenta: `dar_gestor()`, `quitar_gestor()` y `corregir_cuenta()`, que miran `es_superusuario()`. En lo demás puede lo mismo que los otros. Se nombra en `supabase/2_tu_equipo.sql`; desde la app nadie puede nombrar a otro ni tocar su cuenta, y lo asegura el disparador `editores_superusuario`. Su pantalla es `js/gestores.js`. Crear un usuario o cambiar la contraseña de otro necesita la clave secreta: lo hace la Edge Function `gestores`, que antes comprueba con la sesión de quien llama que es él.
- **Los gestores se identifican con su cuenta**, sin llave ni PIN y en todos sus dispositivos. `editores.jugador_id` o `editores.tecnico_id` dice quién es cada uno. Lo elige una vez (`vincular_cuenta()`); después solo lo cambia el superusuario (`corregir_cuenta()`). `comprobar_llave()` acepta la llave del móvil o la sesión de esa cuenta: es el único sitio donde se mira, así que una función nueva que la llame ya sirve para los dos. En la app, `estado.cuenta` manda sobre la llave del móvil (`porCuenta()`, en `js/identidad.js`). Al unir la cuenta, un disparador (`soltar_movil_cuenta()`) borra el móvil con PIN de esa persona. Los móviles se sueltan con `desbloquear_movil()` y no borrando la fila: PostgREST pide siempre la clave de lo que borra, y la de `jugador_moviles` es la huella, que no se puede leer.
- **En `1_base_de_datos.sql`** los permisos se dan por listas, al final: lo que no está en una lista queda cerrado. Al crear una tabla o una función hay que añadirla a la suya.

`leerTodo()`, en `js/datos.js`, lee solo las columnas de `COLUMNAS`. Si falta una tabla o una columna que no sea básica, la app sigue y esa parte queda vacía.

Qué guarda cada tabla y cómo se relacionan está en el [manual](MANUAL.html#datos).

### Rendimiento

- La portada está en el HTML, así que se ve antes de que cargue el JavaScript.
- Las pantallas y sus estilos se descargan al usarlos, y el resto se precarga con la app ya abierta. Las que llevan `true` en el cuarto valor de `RUTAS` (`js/app.js`) no se precargan, se cargan al abrirlas: Studio e Inteligencia deportiva, que son grandes y solo de gestores, y la Previa.
- `index.html` pide por adelantado (`modulepreload`) lo que hace falta para Inicio, para no descargar los ficheros de uno en uno. Si Inicio empieza a usar un módulo nuevo, se añade ahí. `herramientas/comprobar.mjs` avisa si uno ya no existe.
- `js/novedades.js` se carga después de abrir, cuando hay que mirar si queda algo por enseñar.
- `sw.js` guarda todos los ficheros en el móvil: desde la segunda visita se abre sin esperar a la red.
- La única librería es la de Supabase y va dentro de la app (`js/vendor/supabase.js`). Cómo actualizarla, en el [manual](MANUAL.html#mantener).

### Seguridad de la página

`index.html` lleva una política de contenido (CSP): solo se ejecuta el código de la app y solo se habla con su Supabase y con Open-Meteo. Por eso:

- La dirección de Supabase está en `js/config.js` **y** en `index.html`.
- La de Open-Meteo, igual: `TIEMPO.servicio` y `index.html`.
- Los dos scripts escritos dentro de `index.html` van con su huella. Si se cambian, hay que cambiarla: `herramientas/comprobar.mjs` da la nueva.

### Versiones

Con cada subida a `main`, GitHub calcula la versión (`AAAA.MM.N`), la escribe en la copia publicada y crea una etiqueta. Los móviles detectan la versión nueva y enseñan las novedades. En local la versión siempre es «desarrollo».

Al tocar «Actualizar» sale la pantalla de carga (`js/carga.js`, ajustes en `ACTUALIZACION`). Pasa por dos páginas: la abre la versión antigua y, tras recargar, la nueva la vuelve a poner antes del primer fotograma con lo guardado en `sessionStorage` (`cdv:actualizando`: hora del toque, versión, avance, escudo y ajustes).

- **Avance:** son pasos reales: el service worker activándose, activado, los ficheros del arranque según llegan y la app pintada (`yaSeVe()`, en `js/actualizar.js`).
- **Al tocar no se pide nada a la red ni al service worker:** el escudo se trae antes (`preparar()`). Una petición justo entonces puede retrasar varios segundos el cambio. Por si acaso, se repite `activar` hasta que empieza.
- **La espera:** Chrome tarda alrededor de un segundo en activar la versión nueva, y eso no depende de la app. Si el aviso del cambio no llega, se recarga a los 3 segundos.
- **Salida:** con `tarda` se ofrece reintentar o entrar, y con `tope` se quita sola, aunque `js/app.js` no arranque.

## 3. Qué se configura y dónde

### Aplicación

| Fichero | Qué se cambia |
| --- | --- |
| `js/config.js` | Nombre del club y del equipo, siglas, colores, escudo, la portada (`PORTADA`: texto del botón y partículas: cuántas, desenfoque, polvo, humo, latido, borde del balón y tiempos; y `futbolistas`: quién los ve, cuántos, juntos o seguidos), mes de inicio de temporada, formación inicial, texto del horario de la RFFM y conexión con Supabase |
| `js/config.js`, `ORDEN_POSICIONES` | En qué orden salen los jugadores en las listas. Una lista nueva se ordena con `porPlantilla` o, si sus filas llevan el jugador dentro, con `suPlantilla` (`js/calculos.js`), salvo que tenga un motivo para ir de otra forma |
| `js/config.js`, `RECORTE` | Fotos de los jugadores sin su fondo. Ver «Las fotos de los jugadores, sin fondo» |
| `js/config.js`, `ACTUALIZACION` | La pantalla de carga al actualizar: escudo, color, tamaño, movimiento, textos y tiempos. Ver «Versiones» |
| `js/config.js`, `SEDE` y `TIEMPO` | Campo del equipo (código de la RFFM, dirección y coordenadas) y previsión del tiempo. Ver «El tiempo» |
| `js/config.js`, `WRAPPED` | «Tu temporada»: cuántos días sale, cuánto dura cada escena, cada edición (apagarla, fijar su día o su duración), las multas, las partículas de fondo, desde qué media es cada carta y los apodos. No necesita SQL |
| `js/config.js`, `DIRECTO` | El partido en directo: apagarlo, cuándo se puede dar el comienzo, minutos de cada parte, cada cuánto se lee, color, celebración, quién lo está viendo (`viendo`), textos, sucesos y frases de la crónica |
| `js/config.js`, `VALORACIONES` | Valorar a los jugadores: apagarlo, nombres y preguntas de cada criterio, la escala, los textos de privacidad y cuándo se dice que alguien sube o baja. Los números, en `valorar_reglas()` |
| `js/config.js`, `PARTIDOS_DE` | Convocado, jugados, titular y porterías a cero, iguales para todos: nombres e iconos en el cromo, en «Participación» y en «Frente al equipo». Una portería a cero es un partido en el que jugó al menos `MINUTOS_A_CERO` y el equipo no encajó (`aCero()`, en `js/calculos.js`; la usan también «Tu temporada» e Inteligencia deportiva). El aviso al móvil del portero lleva sus minutos en `supabase/1_base_de_datos.sql` |
| `js/config.js`, `CROMO` | Los datos del cromo y su orden, para jugadores y para porteros. Van de dos en dos y el cromo crece con las filas (`--filas`, en `css/app.css`) |
| `js/config.js`, `FONDO_CROMOS` | Las franjas de detrás del carrusel de cromos en el móvil: apagarlas, inclinación, colores, anchos y cuánto se oscurecen. `js/vistas/plantilla.js` las convierte en un solo degradado y `.mazo-fondo` (`css/app.css`) lo pinta |
| `js/config.js`, `PORTEROS` | Textos del cromo y la ficha de los porteros. Los goles encajados los calcula `encajadosDe()`, en `js/calculos.js`. Aún no usa el minuto de los goles del rival (está en `goles_partido`): si juegan dos porteros, o el único se va antes del final, y el equipo encajó, ese partido no se suma y la ficha lo dice |
| `js/config.js`, `SANCION_TARJETAS` | Sanciones de la federación por tarjetas: cuántas amarillas, partidos sin jugar y textos. Las calcula `sancionesTarjetas()`, en `js/calculos.js`, con las actas. El 5 del aviso al móvil está también en `supabase/1_base_de_datos.sql` |
| `js/config.js`, `PIZARRA` | Tamaño de las fichas en cada campo, del material y del nombre, y radio que responde al dedo. Lo aplica `js/entrenos/campo.js` al dibujar: no se guarda con el ejercicio |
| `js/normativa.js` | Motivos de multa con su letra pequeña, importes, sanción deportiva, familias e iconos, y los textos de la sección «Normativa de multas» |
| `js/config.js`, `CORREGIR_PARTIDO` | Textos de «Editar» en un partido de liga. Se guarda en `partidos.campo_manual`, `direccion_manual` y `fecha_manual`; `sincronizar_rffm()` respeta la fecha y deja la suya en `fecha_rffm` |
| `js/campos.js` | Cómo llegar a cada campo, cuando la dirección de la RFFM no es buena. Orden en `destino()`: lo que haya corregido un gestor en ese partido, este fichero, coordenadas de la RFFM, su dirección y, en los partidos creados en la app, lo escrito en el campo (`sitioEscrito()`) |
| `js/config.js`, `CAMPO_PARTIDO` | Ayuda del campo al crear un amistoso o un partido de copa |
| `js/ejercicios.js` | Catálogo de ejercicios, tipos de trabajo, sesiones tipo y duraciones |
| `js/eventos.js` | Tipos de evento, grupos de los menús y plazo para responder |
| `js/cuotas.js` | Cuota que se propone al crear una |
| `js/novedades.js` | Lo que cuenta la app al actualizarse, por secciones |
| `js/guia/temas.js` | Textos de la guía de la app |
| `avisos.json` | Títulos y textos de las notificaciones, y qué avisos se mandan. Ver «Textos de los avisos» |
| `index.html` | Título, descripción, vista previa de los enlaces (etiquetas `og:`), textos de portada y cabecera, y menú |
| `manifest.webmanifest` | Nombre de la app instalada |
| `resources/iconos/` | Escudo (`icono.svg`), iconos (`icono-*.png`) y la imagen de los enlaces compartidos (`compartir.jpg`) |

Dos avisos:

- **Multas:** los códigos de los motivos (`TARDE`, `MOVIL`...) existen también en la base de datos. Para añadir uno, primero ejecuta `alter type public.motivo_sancion add value 'NUEVO';`. El plazo de pago lo calcula la base de datos con las quedadas (entrenos y partidos) a las que fue el jugador después de la multa. Cuántas, en `supabase/2_tu_equipo.sql`. El máximo de 2 recargos está en `MAX_RECARGOS` y también en la base de datos: `recargos_debidos()`, `no_convocable()`, `ultima_ocasion()` y la regla `sanciones_recargos_check`. Que cada recargo duplique está en la columna calculada `importe_total`. `comprobar.mjs` avisa si los motivos o el máximo no coinciden.
- **Normativa de multas** (`js/normas.js`, desde la ventana del avatar): solo se lee y no tiene datos propios. Motivos, importes y notas salen de `js/normativa.js`, lo mismo que usan el formulario y la lista. El plazo sale de `configuracion`, con `plazo()` de `js/calculos.js`; la guía usa la misma función. La ve quien ha dicho quién es y los gestores (`SECCION.soloIdentificados`).
- **Color:** la app está diseñada en azul. Al poner otro color en `MARCA.color`, todos los azules pasan a ese tono. No hace falta tocar el CSS.

### Base de datos

| Dónde | Qué se cambia |
| --- | --- |
| Tabla `configuracion`, con `supabase/2_tu_equipo.sql` | Temporada, competición, grupo y equipo de la RFFM. El nombre del grupo, que sale en la cabecera, lo pone la sincronización. `web_url`: dirección de la web publicada, de donde `enviar-push` lee `avisos.json` |
| Tabla `editores`, con `supabase/2_tu_equipo.sql` | El superusuario y los primeros gestores. Los demás los añade él en la app, en «Gestores», y quién es cada uno se elige también en la app |
| **Edge Functions > Secrets** | Claves de los avisos: `VAPID_PUBLICA`, `VAPID_PRIVADA` y, opcional, `VAPID_CONTACTO`. Solo si se conecta Spotify: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` y `SPOTIFY_LISTA` |

### Textos de los avisos

Los títulos y textos de las notificaciones están en **`avisos.json`**, en la raíz de la app. Para cambiarlos, edita el fichero y súbelo: en unos 5 minutos los avisos salen con el texto nuevo. No hay que tocar Supabase ni volver a desplegar la función.

- Cada aviso tiene `titulo`, `texto`, `activo` (con `false` deja de mandarse) y la lista de `huecos` que admite: `{rival}`, `{importe}`, `{dia}`...
- `[ ... ]` es un trozo opcional: solo sale si tienen valor todos sus huecos. `{multas:una multa|# multas}` elige singular o plural. `{?porteria}` no escribe nada: solo hace que su trozo salga cuando se cumple.
- `variantes` son casos del mismo aviso (convocatoria cambiada, multa fuera de plazo...). Lo que no lleve la variante se toma del aviso.
- El aviso `cumple` sale a las 9:00 del día del cumple: el general va a quien tenga activado «Cumpleaños» (menos al propio jugador) y la variante `tuyo`, solo al que cumple. Lo pone en cola `programar_cumples_push()`, que llama el programador de avisos cada pocos minutos.
- Regalos de cumpleaños: tabla `regalos`, cerrada a la app. Se escribe con `dejar_regalo()`, `quitar_regalo()` y `abrir_regalo()` (llave del móvil) y se lee solo con `campo_regalos()`, que esconde quién lo dejó y qué hay dentro hasta que se abre, y el mensaje a todos menos a quien cumple y a quien lo dejó. La imagen del recuerdo se dibuja en el móvil (canvas) y no se sube. Plazos, largo del mensaje, envoltorios y contenidos: `REGALOS` en `js/config.js`; la base de datos comprueba lo mismo en `regalos_reglas()`.
- La excepción es la ropa ya entregada: `registrar_ropa_entregada()` crea el pedido cerrado y sus entregas directamente en `ENTREGADA`, y ninguna de las dos cosas dispara avisos. Una entrega en ese estado puede no tener talla; se completa al poner el jugador las suyas (disparador `ropa_tallas_completar`) o con `poner_talla_ropa()`.
- Para quién es cada prenda: `ropa_prendas.para` (`TODOS`, `CAMPO` o `PORTEROS`; textos en `ROPA.grupos`). Es portero quien tiene la posición `POR`. La regla está en `leToca()` (`js/ropa/calculos.js`) y, en la base de datos, en `repartir_ropa()`, `pedir_ropa()`, `registrar_ropa_entregada()` y los destinos del aviso de pedido. El catálogo no decide el grupo: lo elige el gestor.
- Todo lo que se crea avisa solo: entreno, jugada compartida, idea, pedido de ropa, pedido personal (a los gestores), amistoso o copa y cuota. Lo hacen disparadores de la base de datos con `novedad_push()`; `resumen_novedad()` saca los datos del momento. El primero sale al instante, los siguientes en 10 minutos van juntos, y de 22:00 a 9:00 esperan. Los entrenos y las jugadas solo llegan a móviles identificados y a gestores.
- Decir quién eres no activa los avisos: hay que dar permiso en el móvil. `js/avisos.js` lo ofrece a quien le falta (como mucho tres veces) y los gestores ven quién los tiene en «Móviles del equipo» (`moviles_con_avisos()`).
- `motivos` son los textos de los motivos de multa («llegar tarde»...) y `siglas`, las del equipo en el aviso de resultado.
- Cómo lo usa la función: lo lee de `configuracion.web_url` + `avisos.json` y lo guarda 5 minutos. Si no se puede leer o tiene un error, usa la última copia buena o la de respaldo que lleva dentro (`DE_SERIE`), así que el aviso siempre sale. Un tipo de aviso que la función no conoce sale como «Tienes un aviso del equipo».
- Para comprobarlo, abre `.../functions/v1/enviar-push?textos`: dice si está usando `avisos.json` o el respaldo, y por qué.
- **Lo que sí necesita cambiar la función** (`supabase/functions/enviar-push/index.ts`) **y volver a desplegarla:** un tipo de aviso nuevo, un hueco nuevo, una variante nueva o cambiar a dónde lleva el aviso al tocarlo. Copia entonces los textos nuevos también en `DE_SERIE`.

### Asistencia a los entrenos

`js/asistencia.js` da las marcas y las cuentas; `js/asistencia-piezas.js`, los gráficos; `js/vistas/asistencia.js`, la pestaña «Entrenos» de Datos, en Equipo y en Jugadores (`panelEntrenos()`; la dirección `#/estadisticas/entrenos` lleva a ella); `js/entrenos/agenda.js`, la cronología, la lista y el mes de Entrenos. Los motivos y los límites están en `ASISTENCIA` (`js/config.js`).

- **Quién ve qué:** los gestores, todo, leído de las tablas. Un jugador, solo lo suyo, con `mi_asistencia()` y la llave de su móvil. Nadie recibe los datos de otro.
- **Columnas:** `entrenamiento_asistencia.motivo` (por qué faltó) y `tarde` (llegó tarde). Al cambiar la situación se borran solas. Sin ellas en la base de datos, la app sigue funcionando y solo deja marcar quién viene.
- **Pasar lista:** `js/lista.js`, la misma lista en el entreno (`seccionEntreno()`) y en el partido (`pestanaPartido()` en el móvil y `seccionPartido()` en ordenador, solo gestores y con la convocatoria publicada). Todo se guarda con `marcar_asistencia()`, en `entrenamiento_asistencia` o en `partido_asistencia`. La del partido va aparte de `participaciones` porque el motivo es privado y porque el acta de la RFFM quita a quien no fue.
- **Las pestañas del partido:** `js/vistas/partido.js`, solo para gestores y en el móvil. `#/partido/<id>` abre en Partido y, si ya se ha jugado, en Resumen; entonces Partido es `/previa`. Los jugadores lo ven todo seguido.
- **La multa:** la app propone la que toca y el gestor la cambia o la quita debajo del nombre. Las opciones y los importes salen de `js/normativa.js`, según sea entreno o partido. Van solas la primera de «llegar tarde» y las de `ASISTENCIA.multaPorMotivo`. La base de datos la pone con `sanciones.de_lista`, y la cambia o la quita al corregir la lista si sigue sin pagar, sin recargos y sin editar. No la pone si ya hay otra de la misma clase ese día, si es juvenil o si no está en activo. No es un disparador: ni cargar un Excel ni repetir el SQL ponen multas.
- **Cuerpo técnico:** va en las mismas tablas, con `tecnico_id` en lugar de `jugador_id`, y sale al final de la lista (`filasTecnicos()`). Lleva las mismas multas, sin sanción deportiva. No entra en `asistentes()`: ni en los ejercicios ni en los porcentajes.
- **Plazo de pago:** un convocado al que se marca que no fue no suma esa quedada (`va_a_partido()`).
- **`pasar_lista()`** es la función anterior. Solo queda para los móviles que aún no se han actualizado.
- **`entrenamientos.lista_cerrada`:** solo cuentan los que tienen fila. La llevan los entrenos cargados del Excel, para que quien aún no estaba en el equipo no salga como que vino.
- **Porcentaje:** asistencias entre entrenos que cuentan. Lesión y enfermedad (`BAJA_ENTRENA.motivos`) no cuentan.
- **Carga del Excel:** `supabase/entrenos_excel_2026-12-23.sql`, y para quitarla, el mismo nombre con `_deshacer`.
- **Martes y jueves hasta junio de 2027:** `supabase/entrenos_calendario_2027-06.sql`, sin avisos ni festivos, y su `_deshacer`. Un entreno pasado sin suspender cuenta como quedada en las multas: el día que no haya, se suspende.

### El próximo entreno en Inicio

`tarjetaEntreno()`, en `js/disponibilidad.js`, con los textos y los días de `ENTRENO_INICIO` (`js/config.js`).

- **Jugador identificado:** sale de `mi_disponibilidad()` y lleva a `#/entrenos`. Si no ha contestado, la tarjeta se destaca y enseña los tres botones.
- **Gestor:** se pide solo la fila del próximo entreno y lleva a `#/entreno/<id>`. Si además es jugador, también se le pregunta.
- **Sin identificar:** no sale, porque los entrenos no son públicos.
- El entreno de esta tarjeta no se repite en «¿Puedes ir?».

### Las fotos de los jugadores, sin fondo

Los cromos enseñan al jugador recortado y los avatares, sobre blanco. El fondo lo quita cada móvil al enseñar la foto, si es liso; **la foto guardada en Supabase no cambia**. Así vale igual para las antiguas, las que sube un gestor y las que pone cada jugador.

- **Cómo se usa:** toda foto de jugador o de técnico se pinta con `imgFoto()` de `js/ui.js` (o con `avatar()`, que la usa). Para dibujarla en un lienzo, `fotoLista()` de `js/recortes.js`.
- **Quién recorta:** `js/recortes-tarea.js`, un *worker*, para no frenar la pantalla. Borra solo el fondo que toca los bordes, suaviza el contorno, pone las cabezas a la misma altura y añade la luz fina. Al jugador no lo retoca.
- **Pelo sobre fondo claro:** los pelos sueltos encierran trozos de blanco y dejarían un brillo. `despejarPelo()` los vuelve transparentes, solo en la cabeza, para no tocar la camiseta blanca.
- **Cuándo no recorta:** si el fondo no es liso, si el móvil no puede (sin `OffscreenCanvas`) o si falla la descarga. Entonces sale la foto tal cual, fundida en óvalo en el cromo.
- **Copia:** cada recorte se guarda en el móvil (Cache Storage, `recortes-…`) y no se repite. Una foto nueva lleva otra dirección y se recorta de nuevo.
- **Ajustes:** `RECORTE`, en `js/config.js`. Al cambiarlos, cada móvil rehace los suyos. Si cambias el código del recorte, sube `FORMATO` en `js/recortes-tarea.js`.
- **Límite:** la ropa o el pelo del mismo color exacto que el fondo y pegados a él se pueden perder, como una manga negra sobre negro.

### Los futbolistas de la portada

Entre el escudo, el balón y el campo, las partículas forman a cinco compañeros al azar. No se repite nadie hasta que han salido todos.

- **Quién sale y quién lo ve:** lo decide `futbolistas()` de `js/vistas/portada.js`. Solo jugadores en activo con foto; nunca juveniles ni quien conste como menor. Con `ven: 'identificados'`, un visitante sigue viendo las figuras de siempre y no se descarga ninguna foto.
- **De la foto a los puntos:** `js/retratos.js` pide la foto ya sin fondo (`fotoLista()`) y `js/retratos-tarea.js`, un *worker*, encuentra la cabeza, equilibra la luz y reparte los puntos. Nada sale del móvil ni se guarda.
- **Cuándo se salta una foto:** si el fondo no es liso, la cara es pequeña o no hay luz. Entra otro en su lugar.
- **Fluidez:** se preparan mientras se ve la figura anterior; si no llegan, se pasa a la siguiente. Si el móvil dibuja menos de `minimo` partículas, no salen. Con «reducir movimiento» se queda el escudo.
- **Dónde va cada cara:** `SITIOS`, en `js/retratos-tarea.js`.
- **Ajustes:** `PORTADA.futbolistas`, en `js/config.js`.

### Quién está viendo el partido

Mientras se juega, debajo del marcador salen las fotos de quienes tienen abierta la pantalla del partido en directo y cuántos son. Al tocarlas, sus nombres. Fuera de esa pantalla, la app no dice quién está conectado; los gestores ven la última conexión de cada uno en «Móviles del equipo».

- **Cómo:** `js/directo/viendo.js` usa Presence, de Supabase Realtime, con un canal por partido (`viendo:<id>`). No hay tablas ni SQL: no se guarda nada.
- **Quién sale:** quien ha dicho quién es y el servidor lo ha confirmado en esa visita (`confirmado()`, en `js/identidad.js`). Uno mismo no se ve en su móvil. Un gestor sin nombre lo ve, pero no sale.
- **Quién lo ve:** con `DIRECTO.viendo.ven: 'IDENTIFICADOS'`, los que han dicho quién son y los gestores.
- **Conexión:** `js/directo/canal.js` abre los canales solo cuando hacen falta: el de los avisos («directo»), con un partido a punto de empezar, en juego o recién acabado; el de quién lo ve, en su pantalla. Van por la misma conexión y, al cerrarse el último o dejar la app en segundo plano, se corta. El resto del tiempo no hay ninguna.
- **Al probar en un navegador automático**, hay que cortar también los WebSocket (en Playwright, `routeWebSocket`). Si no, la persona de prueba sale viéndolo en la app real.
- **Límite:** el canal es público, como la clave de la app. Alguien con conocimientos técnicos podría leer quién lo ve o hacerse pasar por otro. Solo va el id, y no se usa para dar permisos.
- **Supabase:** necesita «Allow public access» en Realtime > Settings, que viene activado. El plan gratuito da 200 conexiones a la vez y 2 millones de mensajes al mes.

### El tiempo

La previsión sale en Inicio, en el partido, en las listas de «¿Puedes ir?» y en los entrenos. La pide cada móvil a [Open-Meteo](https://open-meteo.com/en/docs), sin clave, desde `js/tiempo.js`.

- **Dónde:** en `SEDE.punto`, el campo del equipo. Con `TIEMPO.donde: 'CAMPO'`, en los partidos se mira el campo donde se juega. Los entrenos usan siempre la sede.
- **Sede:** `SEDE` es el único sitio donde se escribe. `js/campos.js` la toma de ahí para «Cómo llegar».
- **Cuándo:** hasta `TIEMPO.dias` días antes (Open-Meteo llega a 16). Más lejos, la tarjeta dice desde qué día saldrá y no se pide nada.
- **Cómo:** una línea (`lineaTiempo()`) que se despliega con el detalle hora a hora, con `TIEMPO.margen` horas de más antes y después. En las listas, solo el dibujo y los grados (`miniTiempo()`).
- **Avisos:** `TIEMPO.avisos` dice qué puede influir (tormenta, campo helado, viento...), desde qué valor y con qué texto en partidos y en entrenos. Se miran solo las horas en que se juega. Son textos de la app, no notificaciones.
- **Iconos:** de línea, en `TRAZOS` de `js/ui.js`, como los demás.
- **Sin hora (00:00):** se enseña la mínima y la máxima entre las horas de `TIEMPO.sinHora`.
- **Red:** una sola petición para todo, válida `TIEMPO.refresco` minutos y guardada en el móvil (`cdv:tiempo:v1`) hasta 24 horas. Si falla, no se enseña nada y se reintenta sola.
- **Condiciones:** gratis para webs sin publicidad ni suscripciones, con menos de 10.000 peticiones al día. La licencia (CC BY 4.0) pide citarlo, y Open-Meteo quiere el enlace junto a los datos. Está en la ventana Datos del avatar y, pequeño, al final del detalle. `TIEMPO.cita: false` quita el segundo.

### El «from …» de las notificaciones

No lo pone la app. En iPhone, iOS añade debajo del título de toda notificación de una web instalada la línea «from» + el nombre de la app (`short_name` de `manifest.webmanifest`), y desde iOS 18.5 siempre en inglés. Apple no deja quitarla. En Android, si la app no está instalada, Chrome muestra la dirección de la web en la cabecera; al instalarla, sale el nombre de la app.

## 4. Límites que conviene conocer

- **Solo la RFFM.** Un equipo de otra federación necesita otra función en lugar de `sync-rffm`, o meter los partidos de liga y la clasificación a mano en las tablas de Supabase: la app solo crea amistosos y partidos de copa. La sincronización busca siempre `competicion = 'LIGA'`, así que esos no los cambia ni los borra.
- **La RFFM no ofrece una API oficial.** Si cambia su web, la lectura se para sin estropear los datos y lo anota en `sincronizaciones`.
- **Un equipo por instalación.** Cada equipo necesita su proyecto de Supabase y su web.
- **Horario de España.** Las tareas y los avisos usan la hora de Madrid.
- **El horario de lectura está en dos sitios:** el real en `supabase/1_base_de_datos.sql`, apartado 9, y el texto que se enseña en `HORARIO_RFFM`, de `js/config.js`.
- **Franja borrosa arriba en iPhone:** desde iOS 26, en la app instalada, el iPhone difumina la zona de la hora y unos 20 px más, y puede tocar la cabecera. Es cosa del sistema. Bajar la cabecera lo evitaba, pero se descartó: se queda en su sitio. La otra vía, sin probar, es quitar `apple-mobile-web-app-status-bar-style` de `index.html`, y obliga a reinstalar el icono.
- **Avisos en iPhone:** hace falta iOS 16.4 o posterior y tener la app en la pantalla de inicio.
- **Los datos públicos lo son de verdad:** cualquiera con la dirección ve la plantilla, los partidos y las multas.

## 5. Cambiar el código

| Tarea | Cómo |
| --- | --- |
| **Probar en local** | Desde la carpeta del proyecto, `python -m http.server 8080` y abre `http://localhost:8080`. **Usa los datos reales:** lo que guardes, se guarda |
| **Revisar antes de subir** | `node herramientas/comprobar.mjs` |
| **Añadir un fichero** | Inclúyelo en `ARCHIVOS`, en `sw.js` |
| **Añadir una pantalla** | Crea la vista en `js/vistas/`, su dirección en `RUTAS` de `js/app.js` y, si va en el menú, su enlace en `index.html`. Explícala en la guía y en el manual |
| **Añadir una tabla o una función SQL** | En `supabase/1_base_de_datos.sql`, con su sitio en las listas de permisos. Si la lee la app, en `COLUMNAS` de `js/datos.js` |
| **Añadir un aviso** | En el SQL: disparador, tipo permitido, `resumen_novedad()` y a quién llega. En `enviar-push`: su caso y `DE_SERIE`. Y en `avisos.json` |
| **Corregir o ampliar la guía** | El texto, en `js/guia/temas.js`. Un tema nuevo necesita además su animación en `js/guia/escenas-*.js` |
| **Contar un cambio** | Añade un punto en `js/novedades.js`, con su sección |
| **Actualizar el manual** | Los textos están al principio del primer `<script>` de `docs/MANUAL.html`: `ACCIONES`, `CAMBIOS`, `CUANDO`, `REPLICAR` y las tablas |

## 6. Referencias

- [Supabase: permisos por fila](https://supabase.com/docs/guides/database/postgres/row-level-security) y [Edge Functions](https://supabase.com/docs/guides/functions)
- [GitHub Pages con GitHub Actions](https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Service workers](https://developer.mozilla.org/docs/Web/API/Service_Worker_API), [Push API](https://developer.mozilla.org/docs/Web/API/Push_API) y [manifiesto de una app web](https://developer.mozilla.org/docs/Web/Progressive_web_apps/Manifest), en MDN
- [Etiqueta `<template>`](https://developer.mozilla.org/docs/Web/HTML/Element/template), en MDN
- [Google Sans](https://fonts.google.com/specimen/Google+Sans), con licencia OFL
