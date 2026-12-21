# Cómo está hecha la aplicación y cómo replicarla

Este documento explica tres cosas: cómo está construida la aplicación, qué ficheros se tocan para configurarla y qué hay que hacer para montarla para otro equipo.

Para saber qué hace cada pantalla, lee el [README](../README.md).

## Índice

1. [En resumen](#1-en-resumen)
2. [Cómo está construida](#2-cómo-está-construida)
3. [Qué se configura y dónde](#3-qué-se-configura-y-dónde)
4. [Replicarla para otro equipo](#4-replicarla-para-otro-equipo)
5. [Límites que conviene conocer](#5-límites-que-conviene-conocer)
6. [Mantenimiento](#6-mantenimiento)
7. [Referencias](#7-referencias)

---

## 1. En resumen

| Pieza | Qué es | Dónde está |
| --- | --- | --- |
| **Aplicación** | HTML, CSS y JavaScript sin frameworks ni paso de compilación. Se publica tal cual | `index.html`, `css/`, `js/`, `sw.js` |
| **Alojamiento** | GitHub Pages. Se publica sola con cada subida a `main` | `.github/workflows/publicar.yml` |
| **Datos** | Supabase: base de datos PostgreSQL, usuarios y fotos | `supabase/*.sql` |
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
sw.js                   Guarda la app en el móvil (arranque sin conexión) y recibe los avisos
css/
  app.css               Estilos generales
  entrenos.css          Solo se descarga al entrar en Entrenos
  eventos.css           Solo se descarga al entrar en Eventos
  cuotas.css            Solo se descarga al entrar en Cuotas
  guia.css              Solo se descarga al abrir la guía de la app
  menu-fila.css         Menú de una sola fila en el móvil
js/
  app.js                Arranque, rutas, menú y acciones comunes
  config.js             CONFIGURACIÓN: club, marca, temporada y conexión
  datos.js              Lectura, copia local y guardado en Supabase
  calculos.js           Estadísticas, clasificación y reglas (sin tocar la pantalla)
  insights.js           Titulares y análisis de la sección Datos
  menu.js               Menú de abajo en el móvil: botón de secciones y pestañas
  ui.js                 Plantillas, iconos, formatos, ventanas y mensajes
  marca.js              Cambia los azules de la app por el color de la marca
  graficos.js           Gráficos en SVG
  fluido.js, particulas.js      Fondo animado y partículas de la portada (WebGL)
  tiras.js              Selectores de opciones: centra la elegida y desliza su marca
  formularios.js, fecha.js      Altas, ediciones y selector de fecha y hora
  avisos.js, identidad.js       Notificaciones y «¿Quién eres?»
  disponibilidad.js     Quién puede ir a partidos y entrenos: tarjetas y respuestas
  actualizar.js, novedades.js   Aviso de versión nueva y lista de novedades
  guia.js, escenas.js   Guía de la app (índice y recorrido) y motor de sus animaciones
  informe.js, pdf.js, excel.js  PDF del partido y Excel, sin librerías
  excel-hojas.js        Qué lleva cada hoja del Excel: al añadir una tabla, se añade aquí
  campos.js, normativa.js, ejercicios.js, eventos.js, cuotas.js   CONFIGURACIÓN por temas
  vistas/               Una pantalla por fichero
  entrenos/, eventos/, cuotas/   Piezas de esas secciones
  guia/                 Textos (temas.js) y animaciones (escenas-*.js) de la guía
resources/
  fonts/                Google Sans (licencia en OFL.txt)
  iconos/               Escudo e iconos de la app instalada
supabase/               Tablas, permisos y funciones (solo en local)
docs/                   Este documento
```

### Qué va en HTML y qué en JavaScript

- **En `index.html`** está lo que no depende de los datos: la cabecera, el menú, la portada, el marco de las ventanas, el acceso y los pasos para activar los avisos. Las partes que no se ven siempre van en etiquetas `<template id="...">`, y `plantilla('id')` de `js/ui.js` las copia cuando hacen falta.
- **En `js/`** se genera lo que sale de los datos: listas, fichas, gráficos y formularios con valores.

Para cambiar el orden del menú basta con editar `index.html`.

El menú tiene dos diseños para el móvil, y se elige en el `<body>` de `index.html`:

- **`<body class="menu-fila">`**: una sola fila, con un botón que abre todas las secciones y las pestañas al lado (`css/menu-fila.css`, `js/menu.js`).
- **`<body>`**, sin la clase: todas las secciones a la vista y las pestañas encima.

La guía se adapta sola. Si se cambia, hay que revisar también la novedad «El menú, en una sola fila». En ordenador salen siempre todas las secciones.

Los números azules del menú, del avatar y de las cajitas de la cuenta son lo que le queda por hacer al jugador de ese móvil. Salen todos de `js/pendientes.js`: para avisar de algo nuevo, se añade ahí con su sección.

### La guía de la app

Toda la ayuda está en un solo sitio: la guía que se abre desde el botón de la cuenta. Los jugadores ven los temas generales y los gestores, además, los suyos. Ninguna pantalla lleva ayuda propia.

- **`js/guia/temas.js`** tiene los textos, por grupos y temas. Cada paso lleva el segundo de la animación al que corresponde, y se resalta cuando llega.
- **`js/guia/escenas-*.js`** dibuja las animaciones en SVG. `piezas.js` trae el móvil, el menú, los botones y las listas en pequeño, para montar una nueva con pocas líneas.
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

### Datos

1. Al abrir, la app enseña la copia guardada en el móvil.
2. Después pide los datos a Supabase y repinta si algo ha cambiado.
3. Sin conexión se queda con la copia y lo dice en pantalla.

**Los permisos están en la base de datos**, no en la app. Cualquiera puede leer lo público. Escribir solo pueden los usuarios que figuran en la tabla `editores`. Las bajas, los entrenos y la disponibilidad solo los ven ellos; cada jugador lee la suya con una función que comprueba su móvil. Los jugadores no tienen cuenta: eligen su nombre una vez, y su móvil queda unido a ese jugador con una llave que comprueba la base de datos.

| Tablas | Contenido |
| --- | --- |
| `jugadores`, `cuerpo_tecnico`, `bajas` | Plantilla, técnicos y ausencias |
| `partidos`, `participaciones`, `tecnicos_partido` | Partidos, actas y convocatorias |
| `clasificacion`, `goleadores`, `partidos_liga`, `equipos`, `campos` | El resto del grupo |
| `jugadores.juvenil` | Juveniles sin ficha: juegan algún partido, pero no son de la plantilla ni cuentan para cuotas, multas o avisos |
| `sanciones` | Multas |
| `convocatoria_lecturas`, `jugador_moviles`, `foto_permisos` | Quién ha confirmado, qué móvil es de quién y permisos para subir la foto propia |
| `ejercicios`, `entrenamientos`, `entrenamiento_*` | Entrenos |
| `disponibilidad`, `disponibilidad_entreno` | Si cada jugador puede ir a un partido o a un entreno |
| `cuotas`, `cuota_pagos` | Cuotas de la plantilla y quién las ha pagado |
| `eventos`, `evento_*` | Comidas, votaciones y asistencia |
| `push_suscripciones`, `avisos_push` | Móviles con avisos y cola de envíos |
| `configuracion`, `sincronizaciones`, `editores` | Equipo que se sigue, historial de lecturas y gestores |

### Rendimiento

- La portada está en el HTML, así que se ve antes de que cargue el JavaScript.
- Las pantallas y sus estilos se descargan al usarlos, y el resto se precarga con la app ya abierta.
- `sw.js` guarda todos los ficheros en el móvil: desde la segunda visita se abre sin esperar a la red.
- La única librería externa es la de Supabase, con la versión fijada en `js/config.js`.

### Versiones

Con cada subida a `main`, GitHub calcula la versión (`AAAA.MM.N`), la escribe en la copia publicada y crea una etiqueta. Los móviles detectan la versión nueva y enseñan las novedades. En local la versión siempre es «desarrollo».

## 3. Qué se configura y dónde

### Aplicación

| Fichero | Qué se cambia |
| --- | --- |
| `js/config.js` | Nombre del club y del equipo, siglas, colores, escudo, mes de inicio de temporada, formación inicial, texto del horario de la RFFM y conexión con Supabase |
| `js/normativa.js` | Motivos de multa, importes, sanción deportiva, plazo de pago y recargos |
| `js/campos.js` | Cómo llegar a cada campo, cuando la dirección de la RFFM no es buena |
| `js/ejercicios.js` | Catálogo de ejercicios, tipos de trabajo, sesiones tipo y duraciones |
| `js/eventos.js` | Tipos de evento, grupos de los menús y plazo para responder |
| `js/cuotas.js` | Cuota que se propone al crear una |
| `js/novedades.js` | Lo que cuenta la app al actualizarse, por secciones |
| `js/guia/temas.js` | Textos de la guía de la app |
| `index.html` | Título, descripción, textos de portada y cabecera, y menú |
| `manifest.webmanifest` | Nombre de la app instalada |
| `resources/iconos/` | Escudo (`icono.svg`) e iconos (`icono-*.png`) |

Dos avisos:

- **Multas:** los códigos de los motivos (`TARDE`, `MOVIL`...) existen también en la base de datos. Para añadir uno, primero ejecuta `alter type public.motivo_sancion add value 'NUEVO';`. El plazo de 2 días y los 2 recargos están además en `supabase/15_avisos_personales.sql`: si los cambias en la app, cámbialos allí para que los avisos coincidan.
- **Color:** la app está diseñada en azul. Al poner otro color en `MARCA.color`, todos los azules pasan a ese tono. No hace falta tocar el CSS.

### Base de datos

| Dónde | Qué se cambia |
| --- | --- |
| Tabla `configuracion` | Temporada, competición, grupo y equipo de la RFFM. El nombre del grupo, que sale en la cabecera, lo pone la sincronización |
| Tabla `editores` | Quién puede editar |
| **Edge Functions > Secrets** | Claves de los avisos: `VAPID_PUBLICA`, `VAPID_PRIVADA` y, opcional, `VAPID_CONTACTO` |

## 4. Replicarla para otro equipo

### Antes de empezar

Necesitas:

- Una cuenta de GitHub y otra de Supabase.
- El escudo en SVG, y en PNG de 180, 192 y 512 píxeles, más otro de 512 con margen alrededor (el `maskable`).
- El color principal y el de acento del club.
- La dirección del calendario y la de la ficha del equipo en rffm.es.
- La normativa de multas.
- La carpeta `supabase/` completa.

> **Usa otra cuenta u organización de GitHub, o un dominio propio.** Dos copias publicadas bajo el mismo `usuario.github.io` comparten el almacenamiento del navegador. En un móvil que abra las dos se mezclarían los datos guardados, y una borraría la copia sin conexión de la otra.

### Paso 1 · Copiar el proyecto

1. Crea un repositorio nuevo y copia dentro todos los ficheros.
2. En GitHub, **Settings > Pages > Source: GitHub Actions**.

No subas nada a `main` hasta el paso 5.

### Paso 2 · Poner el equipo

1. **`js/config.js`:** `CLUB` (nombre, corto, medio, siglas y equipo) y `MARCA` (color y acento).
2. **`resources/iconos/`:** sustituye los cinco ficheros sin cambiarles el nombre.
3. **`manifest.webmanifest`:** `name`, `short_name` y `description`.
4. **`index.html`:** `<title>`, `description`, `apple-mobile-web-app-title`, los nombres de la cabecera y los de la portada. La app los corrige con los de `config.js` al cargar, pero así salen bien desde el primer instante.
5. **`js/normativa.js`**, **`js/campos.js`** y **`js/ejercicios.js`:** adáptalos. En `campos.js`, borra los campos del otro grupo.
6. **`js/novedades.js`:** deja `NOVEDADES = []`.
7. **`js/guia/temas.js`:** léelo una vez. Vale tal cual para cualquier equipo de la RFFM. Solo hay que tocarlo si el equipo se organiza de otra manera.

### Paso 3 · Crear la base de datos

1. Crea un proyecto en Supabase. Apunta su **referencia** (las letras de su dirección) y la clave **publishable**.
2. Pon las dos en `js/config.js` (`SUPABASE_URL` y `SUPABASE_CLAVE`) y cambia la dirección del `preconnect` en `index.html`.
3. Cambia la referencia antigua por la nueva en los SQL. Sale tres veces: dos en `03_sincronizacion_rffm.sql` y una en `13_notificaciones_push.sql`.
4. En `03_sincronizacion_rffm.sql`, pon los códigos del equipo en «Configuración inicial». Salen de las direcciones de la RFFM:
   - `.../competicion/calendario?temporada=`**22**`&tipojuego=`**1**`&competicion=`**26738300**`&grupo=`**26738318**
   - `.../fichaequipo/`**2055**
5. En `functions/enviar-push/index.ts`, cambia `CONTACTO` por la dirección de tu web y las siglas `CDV` del aviso de resultado (busca `` `CDV ``).

**Nunca pongas la clave `service_role` en la app ni en el repositorio.** Las funciones ya la reciben de Supabase.

### Paso 4 · Funciones y SQL, en este orden

1. En **Database > Extensions**, activa `pg_cron` y `pg_net`.
2. Crea las claves de los avisos con `npx --yes web-push generate-vapid-keys` y guárdalas en **Edge Functions > Secrets**.
3. Despliega `sync-rffm` y `enviar-push`, las dos **sin verificación JWT**.
4. En **SQL Editor**, ejecuta los ficheros por orden de número, del 01 al 33, con dos excepciones:

| Fichero | Qué hacer |
| --- | --- |
| `02` | No existe. Es normal |
| `04_plantilla_rffm.sql` | **Sáltalo.** Es la plantilla del CDV. La sincronización da de alta a la del equipo nuevo |
| `18_carga_multas_excel.sql` | **Ejecuta solo la parte 1**, desde `begin;` hasta justo antes de «2. Carga desde los Excel», y añade `commit;` al final. El resto son multas del CDV |

5. Crea tu usuario en **Authentication > Users** y date de alta como gestor:

```sql
insert into public.editores (user_id, nombre)
select id, 'Tu nombre' from auth.users where email = 'TU_EMAIL';
```

6. Lanza la primera lectura: **Edge Functions > sync-rffm > Test**, con método POST y cuerpo `{"esperar": true}`. Debe responder `"ok": true` y traer partidos, clasificación y jugadores.

Los detalles y los errores habituales están en `supabase/PASOS_SINCRONIZACION.md` y `supabase/PASOS_NOTIFICACIONES.md`.

### Paso 5 · Publicar y comprobar

Sube a `main`. En un par de minutos la web está en `https://<usuario>.github.io/<repositorio>/`.

- [ ] La portada enseña el escudo, el nombre y el color del equipo nuevo.
- [ ] En **Partidos** están el calendario y la clasificación, con el equipo resaltado.
- [ ] En **Plantilla** están los jugadores. Dorsal, posición y foto se completan desde la app.
- [ ] Entras con tu usuario y puedes editar.
- [ ] La **guía de la app**, en el botón de la cuenta, enseña el escudo y el color del equipo nuevo.
- [ ] La app se instala con su nombre y su icono.
- [ ] Los avisos llegan: actívalos en tu móvil y ejecuta `select public.probar_push();`.
- [ ] No queda nada del equipo anterior: busca `CDV`, `Vallecas` y la referencia antigua de Supabase en todo el proyecto. Es normal que quede `cdv:` y `cdv-` (nombres internos), `CDV01` y `CDV02` (códigos de error) y los comentarios.

## 5. Límites que conviene conocer

- **Solo la RFFM.** Un equipo de otra federación necesita otra función en lugar de `sync-rffm`, o meter los partidos de liga y la clasificación a mano en las tablas de Supabase: la app solo crea amistosos y partidos de copa. La sincronización busca siempre `competicion = 'LIGA'`, así que esos no los cambia ni los borra.
- **La RFFM no ofrece una API oficial.** Si cambia su web, la lectura se para sin estropear los datos y lo anota en `sincronizaciones`.
- **Un equipo por instalación.** Cada equipo necesita su proyecto de Supabase y su web.
- **Horario de España.** Las tareas y los avisos usan la hora de Madrid.
- **El horario de lectura está en dos sitios:** el real en `03_sincronizacion_rffm.sql` y el texto que se enseña en `HORARIO_RFFM`, de `js/config.js`.
- **Avisos en iPhone:** hace falta iOS 16.4 o posterior y tener la app en la pantalla de inicio.
- **Los datos públicos lo son de verdad:** cualquiera con la dirección ve la plantilla, los partidos y las multas.

## 6. Mantenimiento

| Tarea | Cómo |
| --- | --- |
| **Probar en local** | Desde la carpeta del proyecto, `python -m http.server 8080` y abre `http://localhost:8080`. **Usa los datos reales:** lo que guardes, se guarda |
| **Publicar** | Sube a `main`. La versión sube sola |
| **Contar un cambio** | Añade un punto en `js/novedades.js`, con su sección |
| **Añadir un fichero** | Inclúyelo en `ARCHIVOS`, en `sw.js`. Si falta, esa parte no funciona sin conexión |
| **Añadir una pantalla** | Crea la vista en `js/vistas/`, su dirección en `RUTAS` de `js/app.js` y, si va en el menú, su enlace en `index.html`. Explícala en la guía |
| **Corregir o ampliar la guía** | El texto, en `js/guia/temas.js`. Un tema nuevo necesita además su animación en `js/guia/escenas-*.js`: copia una parecida y cambia sus piezas |
| **Cambiar de temporada** | Actualiza los códigos de la tabla `configuracion` y lanza la sincronización. Las temporadas anteriores se conservan |
| **Ver si la RFFM se ha leído bien** | `select * from public.sincronizaciones order by ejecutada_at desc limit 10;` |

## 7. Referencias

- [Supabase: permisos por fila](https://supabase.com/docs/guides/database/postgres/row-level-security) y [Edge Functions](https://supabase.com/docs/guides/functions)
- [GitHub Pages con GitHub Actions](https://docs.github.com/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Service workers](https://developer.mozilla.org/docs/Web/API/Service_Worker_API), [Push API](https://developer.mozilla.org/docs/Web/API/Push_API) y [manifiesto de una app web](https://developer.mozilla.org/docs/Web/Progressive_web_apps/Manifest), en MDN
- [Etiqueta `<template>`](https://developer.mozilla.org/docs/Web/HTML/Element/template), en MDN
- [Google Sans](https://fonts.google.com/specimen/Google+Sans), con licencia OFL
