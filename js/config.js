// Configuración de la aplicación: lo que se puede ajustar sin tocar el resto del código.
// Aparte, por ser listas largas:
//   js/campos.js      cómo llegar a cada campo
//   js/normativa.js   multas: motivos, importes, plazo de pago y recargos
//   js/cuotas.js      la cuota que se propone
//   js/novedades.js   lo que cuenta la app al actualizarse
//   js/ejercicios.js  entrenos: catálogo de ejercicios, categorías, sesiones tipo y duraciones
// Al publicar (subir a main) la versión sube sola y los móviles se actualizan.

// ---- Versión -------------------------------------------------------------------
/** AAAA.MM.N. No se toca a mano: la pone .github/workflows/publicar.yml al publicar, con cada subida a main. */
export const VERSION_APP = 'desarrollo';

// ---- Club --------------------------------------------------------------------
// El nombre de la app instalada y el de la pestaña al abrir están en manifest.webmanifest e index.html.
export const CLUB = {
  nombre: 'Centro Deportivo Vallecas',
  corto: 'C.D. Vallecas', // en móviles estrechos
  medio: 'CD Vallecas',  // junto a los nombres de los rivales: marcadores y PDF
  siglas: 'CDV',
  equipo: 'Aficionado A',
};

// ---- Marca ---------------------------------------------------------------------
// La app está diseñada en azul (#3d6bff). Con otro color, todos los azules de la app pasan
// a ese color: botones, tarjetas, gráficos, el PDF y los fondos animados.
// Los iconos de la app instalada (resources/iconos/icono-*.png) se cambian sustituyendo esos ficheros.
export const MARCA = {
  color: '#3d6bff',                    // color principal
  acento: '#ff3d45',                   // segundo color del escudo: partículas de la portada
  logo: 'resources/iconos/icono.svg',  // escudo: cabecera, portada, cromos, PDF e icono de la pestaña
};

// ---- Portada --------------------------------------------------------------------------
// La pantalla de bienvenida: el texto del botón y cómo se mueven las partículas.
// Los colores salen de MARCA (color y acento). Las proporciones van de 0 (nada) a 1 (todas).
export const PORTADA = {
  entrar: 'Experiencia móvil', // el botón; antes era «Entrar»
  entrarGrande: 'Entrar',      // el mismo botón, en ordenador y tablet
  particulas: {
    movil: 9000,       // cuántas en el móvil; si el móvil va justo, la app dibuja menos sola
    ordenador: 20000,  // y en pantallas grandes
    sueltas: .05,      // parte que flota libre alrededor de la figura, como polvo o humo
    rojas: .3,         // de las sueltas, cuántas llevan el color de acento
    humo: .035,        // cuánto ondulan las sueltas (0, en línea recta)
    cielo: .7,         // cuánto se apagan las sueltas hacia abajo: más luz arriba
    desenfoque: .12,   // parte grande y desenfocada, que da profundidad
    titilan: .1,       // parte que titila
    temblor: 1,        // cuánto se mecen algunas de la figura (0, quietas)
    latido: .09,       // cuánto late la luz de todas, muy despacio (0, nada)
    borde: .8,         // brillo del borde del balón (0, sin borde luminoso)
    reposo: 4.6,       // segundos que se queda cada figura
    cambio: 1.9,       // segundos que tarda en pasar a la siguiente
  },
};

// ---- Ropa del club (sección Club > Ropa) ------------------------------------------
// Las prendas que se pueden pedir, en el orden en que salen al crear una. Para otro equipo, cambia esta
// lista: el código (la clave) va en la base de datos, así que no lo cambies si ya hay pedidos con él.
//   texto    el nombre que se propone al crear la prenda
//   parte    qué talla lleva: 'superior', 'inferior' o 'unica'
//   imagen   la prenda por delante: SVG o PNG sin fondo, cuadrada, en resources/ropa/
//   espalda  opcional: la prenda por detrás, sin número. Si está, la prenda se puede girar.
//   dorsal   opcional: dónde va el número de cada jugador en la espalda, en % de la imagen: x (el centro),
//            y (arriba), alto, color, borde (filo alrededor) y escudo (uno pequeño al pie de cada cifra)
//   puesta   opcional: puesta en el maniquí de la convocatoria. Sale de la imagen con herramientas/vestir-maniqui.mjs
//   sinPedir opcional: true para que no se ofrezca al pedir ropa ni en los precios; solo en la convocatoria
//   soloConvocatoria  opcional: true si no es ropa (DNI, espinilleras): tampoco sale al añadir una prenda a un pedido
// Las imágenes de este club salen de herramientas/dibujar-ropa.mjs. Otro equipo puede poner sus fotos.
export const ROPA = {
  prendas: {
    PARTIDO: { texto: 'Camiseta Partido Azul', parte: 'superior', imagen: 'resources/ropa/camiseta-partido-azul.svg', puesta: 'resources/maniqui/camiseta-partido-azul.webp',
      espalda: 'resources/ropa/camiseta-partido-azul-espalda.svg', dorsal: { x: 50, y: 38.5, alto: 40.5, color: '#ff3d45', escudo: true } },
    PARTIDO_BLANCA: { texto: 'Camiseta Partido Blanca', parte: 'superior', imagen: 'resources/ropa/camiseta-partido-blanca.svg', puesta: 'resources/maniqui/camiseta-partido-blanca.webp',
      espalda: 'resources/ropa/camiseta-partido-blanca-espalda.svg', dorsal: { x: 50, y: 41.5, alto: 37.5, color: '#d6202f', escudo: true }, sinPedir: true },
    PANTALON_AZUL: { texto: 'Pantalón Azul Partido', parte: 'inferior', imagen: 'resources/ropa/pantalon-azul-partido.svg', puesta: 'resources/maniqui/pantalon-azul-partido.webp' },
    PANTALON_BLANCO: { texto: 'Pantalón Blanco Partido', parte: 'inferior', imagen: 'resources/ropa/pantalon-blanco-partido.svg', puesta: 'resources/maniqui/pantalon-blanco-partido.webp' },
    PANTALON_ROJO: { texto: 'Pantalón Rojo Partido', parte: 'inferior', imagen: 'resources/ropa/pantalon-rojo-partido.svg', puesta: 'resources/maniqui/pantalon-rojo-partido.webp', sinPedir: true },
    PORTERO_ROSA: { texto: 'Camiseta Portero Rosa', parte: 'superior', imagen: 'resources/ropa/camiseta-portero-rosa.svg', puesta: 'resources/maniqui/camiseta-portero-rosa.webp',
      espalda: 'resources/ropa/camiseta-portero-rosa-espalda.svg', sinPedir: true },
    PANTALON_PORTERO_ROSA: { texto: 'Pantalón Portero Rosa', parte: 'inferior', imagen: 'resources/ropa/pantalon-portero-rosa.svg', puesta: 'resources/maniqui/pantalon-portero-rosa.webp', sinPedir: true },
    MEDIAS_PORTERO_ROSAS: { texto: 'Medias Portero Rosas', parte: 'inferior', imagen: 'resources/ropa/medias-portero-rosas.svg', puesta: 'resources/maniqui/medias-portero-rosas.webp', sinPedir: true },
    PORTERO_VERDE: { texto: 'Camiseta Portero Verde', parte: 'superior', imagen: 'resources/ropa/camiseta-portero-verde.svg', puesta: 'resources/maniqui/camiseta-portero-verde.webp',
      espalda: 'resources/ropa/camiseta-portero-verde-espalda.svg', sinPedir: true },
    PANTALON_PORTERO_VERDE: { texto: 'Pantalón Portero Verde', parte: 'inferior', imagen: 'resources/ropa/pantalon-portero-verde.svg', puesta: 'resources/maniqui/pantalon-portero-verde.webp', sinPedir: true },
    MEDIAS_PORTERO_VERDES: { texto: 'Medias Portero Verdes', parte: 'inferior', imagen: 'resources/ropa/medias-portero-verdes.svg', puesta: 'resources/maniqui/medias-portero-verdes.webp', sinPedir: true },
    CAMISETA: { texto: 'Camiseta Entrenamiento', parte: 'superior', imagen: 'resources/ropa/camiseta.svg', espalda: 'resources/ropa/camiseta-espalda.svg' },
    MEDIAS_AZUL: { texto: 'Medias Azul', parte: 'inferior', imagen: 'resources/ropa/medias-azul.svg', puesta: 'resources/maniqui/medias-azul.webp' },
    MEDIAS_ROJAS: { texto: 'Medias Rojas', parte: 'inferior', imagen: 'resources/ropa/medias-rojas.svg', puesta: 'resources/maniqui/medias-rojas.webp' },
    CHANDAL: { texto: 'Chándal', parte: 'superior', imagen: 'resources/ropa/chandal.svg', sinPedir: true }, // ya no se pide: la sustituye el pantalón
    PANTALON_CHANDAL: { texto: 'Pantalón Chándal', parte: 'inferior', imagen: 'resources/ropa/pantalon-chandal.svg' },
    SUDADERA: { texto: 'Sudadera Chándal', parte: 'superior', imagen: 'resources/ropa/sudadera.svg', espalda: 'resources/ropa/sudadera-espalda.svg' },
    SUDADERA_ENTRENO: { texto: 'Sudadera Entrenamiento', parte: 'superior', imagen: 'resources/ropa/sudadera-entrenamiento.svg',
      espalda: 'resources/ropa/sudadera-entrenamiento-espalda.svg' },
    CHAQUETA: { texto: 'Chaqueta', parte: 'superior', imagen: 'resources/ropa/chaqueta.svg' },
    ABRIGO: { texto: 'Abrigo', parte: 'superior', imagen: 'resources/ropa/abrigo.svg', espalda: 'resources/ropa/abrigo-espalda.svg' },
    MOCHILA: { texto: 'Mochila', parte: 'unica', imagen: 'resources/ropa/mochila.svg' },
    BOLSA: { texto: 'Bolsa', parte: 'unica', imagen: 'resources/ropa/bolsa.svg' },
    // Solo para «Lleva también» de la convocatoria: no se piden ni se añaden a un pedido.
    ESPINILLERAS: { texto: 'Espinilleras', parte: 'unica', imagen: 'resources/ropa/espinilleras.svg', sinPedir: true, soloConvocatoria: true },
    DNI: { texto: 'DNI', parte: 'unica', imagen: 'resources/ropa/dni.svg', sinPedir: true, soloConvocatoria: true },
    OTRA: { texto: 'Otra', parte: 'unica', imagen: 'resources/ropa/otra.svg' },
  },
};

// ---- Indumentaria de la convocatoria ------------------------------------------------
// Lo que elige el gestor al preparar la convocatoria, con las prendas de ROPA (sus claves). La primera de cada zona es
// la que se propone la primera vez; después, la del último partido.
//   zonas    lo que se lleva para jugar, puesto en el maniquí: siempre una camiseta, un pantalón y unas medias
//   portero  opcional: la suya, que se elige aparte. Sus zonas y sus guantes (los lleva siempre). aJuego: al cambiar la
//            camiseta cambian también el pantalón y las medias que están en su mismo sitio de la lista; luego se puede
//            tocar cada una. Sin portero, no sale el segundo maniquí y todos van igual
//   porSiAcaso  opcional: zonas en las que, si hay dudas, se pueden pedir prendas de repuesto. Es excepcional: no pasan a
//            la siguiente convocatoria. Vacío, no sale el botón
//   ademas   lo que se puede añadir, en este orden y para todos. Sale debajo, marcado
//   nombres  opcional: cómo se llama aquí una prenda, si no es como en ROPA
export const INDUMENTARIA = {
  titulo: 'Indumentaria',
  maniqui: 'resources/maniqui/cuerpo.webp',
  tituloAdemas: 'Lleva también',
  zonas: {
    camiseta: ['PARTIDO', 'PARTIDO_BLANCA'],
    pantalon: ['PANTALON_AZUL', 'PANTALON_BLANCO', 'PANTALON_ROJO'],
    medias: ['MEDIAS_AZUL', 'MEDIAS_ROJAS'],
  },
  portero: {
    guantes: 'resources/maniqui/guantes.webp',
    aJuego: true,
    zonas: {
      camiseta: ['PORTERO_ROSA', 'PORTERO_VERDE'],
      pantalon: ['PANTALON_PORTERO_ROSA', 'PANTALON_PORTERO_VERDE'],
      medias: ['MEDIAS_PORTERO_ROSAS', 'MEDIAS_PORTERO_VERDES'],
    },
  },
  porSiAcaso: ['camiseta', 'pantalon', 'medias'],
  tituloPorSi: 'Trae también, por si acaso',
  ademas: ['PANTALON_CHANDAL', 'SUDADERA', 'SUDADERA_ENTRENO', 'CAMISETA', 'ABRIGO', 'MOCHILA', 'ESPINILLERAS', 'DNI'],
  // Prendas que ya no se ofrecen en «Lleva también»: las convocatorias guardadas con ellas enseñan la nueva.
  sustituidas: { CHANDAL: 'PANTALON_CHANDAL' },
  nombres: { PANTALON_AZUL: 'Pantalón Azul', PANTALON_BLANCO: 'Pantalón Blanco', PANTALON_ROJO: 'Pantalón Rojo',
    PORTERO_VERDE: 'Camiseta Verde', PANTALON_PORTERO_VERDE: 'Pantalón Verde', MEDIAS_PORTERO_VERDES: 'Medias Verdes',
    PORTERO_ROSA: 'Camiseta Rosa', PANTALON_PORTERO_ROSA: 'Pantalón Rosa', MEDIAS_PORTERO_ROSAS: 'Medias Rosas' },
};

// ---- Progreso de la convocatoria ------------------------------------------------------
// El círculo que ve el gestor mientras la prepara. Solo informa: se puede publicar aunque falte algo.
//   convocados  con cuántos se da por hecho ese paso; hasta llegar, el círculo avanza con cada uno. Si hay menos
//           disponibles en la plantilla, basta con ellos. No es un tope: se puede convocar a más
//   pasos   los que cuentan, en este orden, con su nombre. Quitar uno de la lista lo quita del círculo:
//           hora (la de la convocatoria), lugar (el escrito o, si no, el campo del partido), convocados
//           e indumentaria (el gestor la ha visto o la ha cambiado)
export const PROGRESO_CONVOCATORIA = {
  convocados: 18,
  pasos: { hora: 'Hora', lugar: 'Lugar', convocados: 'Convocados', indumentaria: 'Indumentaria' },
};

// ---- Regalos de cumpleaños (el campo de regalos de cada cumpleañero) -------------------
// Cada compañero deja un regalo con un mensaje en el campo del que cumple, y este los abre desde ese día.
//   diasAntes, diasDespues  cuándo se pueden dejar, alrededor del día del cumple
//   mensaje                 letras como mucho
//   escudo                  el que va pintado en el centro del campo (y en la imagen del recuerdo): imagen en blanco,
//                           SVG o PNG sin fondo, y opacidad (0 a 1). Este sale de resources/iconos/icono.svg.
//   envoltorios             [nombre, papel, lazo, adorno]. Los azules siguen al color de MARCA.
//   contenidos              lo que puede haber dentro. clave: { nombre, frase (cómo se dice al recibirlo),
//                           dibujo (opcional: uno de los dibujos de js/vistas/regalos.js; si no, el de la clave) }.
//                           Dibujos: balon, botas, trofeo, medalla, corona, camiseta (con su dorsal), tarta, abrazo.
// OJO: diasAntes, diasDespues, mensaje, cuántos envoltorios hay y las claves de contenidos también los comprueba la
// base de datos: cámbialos igual en regalos_reglas(), en supabase/1_base_de_datos.sql, y ejecútalo.
export const REGALOS = {
  diasAntes: 7,
  diasDespues: 2,
  mensaje: 280,
  escudo: { imagen: 'resources/iconos/escudo-blanco.svg', opacidad: .55 },
  // Lo que comparte quien cumple con «Invitar al equipo» ({enlace} = la dirección de su campo).
  invitar: '¡Es mi cumple! 🎁 Déjame un regalo con un mensaje en mi campo: {enlace}',
  envoltorios: [
    ['Azul', '#3d6bff', '#ffffff', '#8fb4ff'],
    ['Blanco', '#ffffff', '#3d6bff', '#dfe6ff'],
    ['Noche', '#1b2a6b', '#8fb4ff', '#3d6bff'],
    ['Cielo', '#8fb4ff', '#1b2a6b', '#ffffff'],
  ],
  contenidos: {
    balon: { nombre: 'Balón', frase: 'un balón para marcar muchos goles' },
    botas: { nombre: 'Botas', frase: 'unas botas para volar por la banda' },
    trofeo: { nombre: 'Trofeo', frase: 'un trofeo, porque eres un campeón' },
    medalla: { nombre: 'Medalla', frase: 'una medalla al mejor compañero' },
    corona: { nombre: 'Corona', frase: 'una corona: hoy mandas tú' },
    camiseta: { nombre: 'Camiseta', frase: 'una camiseta con tu dorsal' },
    tarta: { nombre: 'Tarta', frase: 'una tarta para celebrarlo' },
    abrazo: { nombre: 'Abrazo', frase: 'un abrazo enorme' },
  },
};

// ---- Tu temporada (el «wrapped» de cada jugador) -----------------------------------------
// Un recorrido por lo que ha hecho cada uno: minutos, goles, su socio, los entrenos… Sale en Inicio unos días, dos veces por
// temporada, y solo ve el suyo quien ha dicho quién es. No usa la base de datos: se calcula en el móvil (js/wrapped.js y js/wrapped/).
//   activo     false: no sale nunca
//   dias       cuántos días está en Inicio
//   segundos   lo que dura cada escena antes de pasar sola a la siguiente
//   espera     días desde el último partido hasta que sale, para que dé tiempo a que llegue el acta
//   multas     false: sin la escena de lo que ha puesto en el bote
//   particulas cuántas flotan de fondo; 0, ninguna. Si un móvil modesto va a tirones, con 2500 siguen luciendo
//   cartas     la media (de 45 a 99) desde la que la carta del final es especial, de oro o de plata; por debajo, azul
//   ediciones  cada una: titulo y pasado (cómo se nombra) y, si hace falta cambiarla:
//     activo   false: esa no sale
//     desde    'AAAA-MM-DD' para fijar el día. Con null se calcula sola: al acabar la primera vuelta y al acabar la liga
//     dias     otra duración solo para esa. Con null, la de arriba
//   titulos    el apodo que le toca a cada uno al final, con su frase. La clave no se cambia; el texto, sí
// Para verlo antes de que salga: con usuario de gestor, en tu cuenta, «Tu temporada: vista previa».
export const WRAPPED = {
  activo: true,
  dias: 7,
  segundos: 7,
  espera: 1,
  multas: true,
  particulas: 5000,
  cartas: { especial: 88, oro: 78, plata: 68 },
  ediciones: {
    MITAD: { titulo: 'Tu primera vuelta', pasado: 'esta ha sido tu primera vuelta', activo: true, desde: null, dias: null },
    FINAL: { titulo: 'Tu temporada', pasado: 'esta ha sido tu temporada', activo: true, desde: null, dias: null },
  },
  titulos: {
    CERROJO: ['El Cerrojo', 'Por tu portería no pasa cualquiera.'],
    GUARDIAN: ['El Guardián', 'La última palabra siempre es tuya.'],
    KILLER: ['El Killer', 'Si la pelota te cae en el área, ya se sabe.'],
    CEREBRO: ['El Cerebro', 'Ves el pase antes que nadie.'],
    REVULSIVO: ['El Revulsivo', 'Sales del banquillo y cambia el partido.'],
    INCOMBUSTIBLE: ['El Incombustible', 'El partido se acaba y tú sigues.'],
    MURO: ['El Muro', 'Se te puede rodear, pero no pasar.'],
    TALISMAN: ['El Talismán', 'Cuando juegas tú, el equipo suma más.'],
    PROFESIONAL: ['El Profesional', 'Llueva o truene, estás en el entreno.'],
    GUERRERO: ['El Guerrero', 'Cada balón es el último.'],
    CABALLERO: ['El Caballero', 'Muchos minutos y ni una tarjeta.'],
    PULMON: ['El Pulmón', 'Entras con el partido en marcha y le das aire.'],
    MOTOR: ['El Motor', 'Sin ti, esto no arranca.'],
    COMODIN: ['El Comodín', 'Donde haga falta, allí estás.'],
  },
};

// ---- Fotos de los partidos (Partidos > Fotos) ---------------------------------------
// Quién las ve no se cambia aquí: lo decide fotos_partidos(), en supabase/1_base_de_datos.sql.
export const FOTOS = {
  porPartido: 4,   // máximo de fotos de cada partido; 0, sin límite. Si alguno ya tiene más, no se borra ninguna
  porTanda: 30,    // cuántas se pueden elegir de una vez; con muchas más, un móvil modesto se queda sin memoria
  grande: 1600,    // píxeles del lado mayor de la foto a pantalla completa
  mini: 640,       // y de su copia para los mosaicos
  peso: 300,       // KB que puede pesar la grande. Si pasa, se baja la calidad lo justo para que quepa
  pesoMini: 60,    // y la pequeña
  calidad: .8,     // de 0 a 1: la de partida. Más calidad, más peso y menos fotos en el espacio de Supabase
  calidadMinima: .6, // de aquí no baja: por debajo se nota
  formas: [['Cuadrada', 1], ['4:3', 4 / 3], ['16:9', 16 / 9], ['3:4', 3 / 4]], // al recortar, además de «Libre» y «Original»
  enPartido: 7,    // cuántas se ven dentro del partido antes del «+N»
  enAlbum: 6,      // y en cada álbum de la galería, además de la portada
  textos: {
    titulo: 'Fotos', // el de la galería y el de su pestaña
    permiso: 'Las ven los jugadores identificados y los gestores. Si sale algún menor, asegúrate de tener permiso de su familia.', // al subir
    sinIdentificar: ['Solo para el equipo', 'Di quién eres y verás las fotos de todos los partidos.'],
    ordenar: 'Mantén pulsada una foto y arrástrala para cambiarla de sitio. Toca una o varias para ver qué puedes hacer.', // al gestionarlas
    completo: 'Este partido ya tiene todas sus fotos. Para poner otra, cambia una o elimínala.', // al llegar a porPartido
    vacia: ['Aún no hay fotos', 'Aparecerán aquí en cuanto los gestores suban las primeras.'],
    vaciaGestor: ['Aún no hay fotos', 'Entra en un partido ya empezado y toca «Fotos» para subir las primeras.'],
  },
};

// ---- Fotos de los jugadores ------------------------------------------------------------
// La app quita el fondo de la foto si es liso (negro, blanco…) y deja al jugador sobre su cromo
// y, en los círculos del resto de pantallas, sobre blanco. Lo hace cada móvil al enseñarlas
// (js/recortes.js): la foto guardada no cambia. Al tocar estos ajustes, los móviles las rehacen solos.
export const RECORTE = {
  activo: true,      // false: las fotos salen con su fondo
  tolerancia: 7,     // cuánto puede variar el color del fondo (0 a 255). Más alto se come pelo y ropa del mismo color
  aire: .06,         // hueco sobre la cabeza, para que todas queden a la misma altura (0 a 1)
  borde: 5,          // luz fina alrededor del jugador en el cromo (0, sin ella)
  guardadas: 120,    // cuántas se quedan en cada móvil para no repetir el trabajo
  consejo: 'De cintura para arriba queda mejor. Si el fondo es liso, la app lo quita sola.', // al elegir la foto
};

// ---- Quién está en la app ------------------------------------------------------------
// El halo verde en la foto de quien tiene la app abierta en ese momento, en todas las pantallas (js/presencia.js).
// Va con Supabase Realtime, sin guardar nada: al cerrar la app o dejarla en segundo plano, se apaga solo.
export const PRESENCIA = {
  activo: true,            // con false no hay halo ni se abre la conexión
  color: '#3ddc97',        // el verde. Solo lo usan el halo y el check de la portada: así no se confunde con otra marca
  ven: 'IDENTIFICADOS',    // quién ve los halos: 'IDENTIFICADOS' (quien ha dicho quién es, y los gestores) o 'TODOS'
  margen: 20,              // segundos que dura al salir, para que no parpadee si solo se mira otra app un momento
  canal: 'en-la-app',      // nombre del canal en Supabase. Dos equipos con la misma base de datos necesitan uno cada uno
};

// ---- El check del avatar, en la portada ----
// Con check: la app sabe quién eres. Un círculo vacío: aún no lo has dicho.
export const SELLO_PORTADA = {
  activo: true,            // con false el avatar sale sin él
  color: PRESENCIA.color,  // el del check
};

// ---- La lista para elegir a una persona: «¿Quién eres?», multas, bajas y «Viene con» ----
// Jugadores por línea y cuerpo técnico por cargo (js/personas.js). El orden dentro de cada línea es ORDEN_POSICIONES.
export const LISTA_PERSONAS = {
  buscador: true,          // con false no sale el campo de buscar
  dorsal: true,            // el número, a la derecha de cada jugador
  enOtroMovil: 'En otro móvil',   // bajo el nombre, con el candado: lo recupera su dueño con su PIN
  conUsuario: 'Usuario editor',   // lo mismo, si esa persona entra con su correo: ni móvil ni PIN
};

// ---- Mensajes entre quienes están en la app ------------------------------------------------
// De uno a uno, entre dos personas que tengan la app abierta. No se guardan: al cerrar la app desaparecen (js/activos.js).
// Necesita PRESENCIA.activo. Aquí va lo que se ve. Lo que manda lo cambian los gestores en la app (su cuenta, «Mensajes»), porque lo hace
// cumplir el servidor: encenderlos o apagarlos, si escriben todos o solo los gestores, el límite de mensajes y quién es mayor de edad.
export const CHAT = {
  activo: true,            // con false esta app no los usa. Para apagarlos en todos los móviles al momento, desde la app
  entrada: 'INICIO',       // dónde se ve quién está: 'INICIO' (tira de fotos; sin nadie, no sale), 'CABECERA' (botón arriba, en todas las pantallas) o '' (en ningún sitio)
  gestorSinNombre: true,   // un gestor que no ha elegido su nombre también ve quién está, solo para mirar: ni escribe ni le ven
  nombres: false,          // con true, el nombre debajo de cada círculo de la tira
  nadie: { yo: 'Ahora mismo solo estás tú', gestor: 'Ahora mismo no hay nadie' }, // en la lista de la cabecera, si se van todos: a quien tiene nombre y al gestor que no
  largo: 300,              // letras de cada mensaje. El servidor admite 500 como mucho
  aviso: 'Estos mensajes no se guardan. Al cerrar la app desaparecen.', // al empezar cada conversación
};

// ---- Temporada y partidos ----------------------------------------------------
/** Mes en que empieza la temporada (7 = julio). */
export const MES_INICIO_TEMPORADA = 7;
/** Horas desde el inicio en que un partido sigue siendo el actual en la portada de Inicio. */
export const HORAS_PARTIDO = 3;
/** Días antes del partido en que la app empieza a pedir a cada jugador si puede ir. */
export const DIAS_DISPONIBILIDAD = 7;
/** Tarjeta de Inicio con el próximo entreno. Lleva a su detalle y, a quien no ha dicho si va, se lo pide ahí mismo. */
export const ENTRENO_INICIO = {
  activo: true,        // con false no sale y los entrenos quedan solo en «¿Puedes ir?»
  dias: 14,            // con cuántos días de antelación sale (14 como mucho: más no los recibe el jugador)
  titulo: 'Próximo entreno',
  aviso: 'Confirma si vas',                                          // mientras no conteste
  dicho: { SI: 'Vas', DUDA: 'No sabes si vas', NO: 'No vas' },       // lo que ha contestado
};
/** Bajas con las que se puede ir al entreno a trabajar aparte. Salen sin marcar y, si no van, no les baja la asistencia. */
export const BAJA_ENTRENA = {
  motivos: ['LESION', 'ENFERMEDAD'], // se puede añadir otro de MOTIVOS_BAJA (js/calculos.js); con [] no hay ninguno
  aparte: 'Aparte',        // en Asistencia, bajo su foto: va, pero no hace los ejercicios
  dice: 'Quiere ir',       // lo ha dicho él y falta marcarlo
  nota: 'Toca a un lesionado o enfermo si va a entrenar aparte.',
};
/** Asistencia a los entrenos: por qué se falta y cuándo sale cada dato (Entrenos, Datos y la ficha). */
export const ASISTENCIA = {
  // Por qué no vino: [texto, icono de js/ui.js]. La clave se guarda en la base de datos: si ya se ha usado, cambia solo el texto.
  // Los de BAJA_ENTRENA.motivos no bajan el porcentaje.
  motivos: {
    INJUSTIFICADA: ['Sin justificar', 'ausencia'], LESION: ['Lesión', 'LESION'], ENFERMEDAD: ['Enfermedad', 'ENFERMEDAD'], TRABAJO: ['Trabajo', 'TRABAJO'],
    ESTUDIOS: ['Estudios', 'ESTUDIOS'], CLASES: ['Clases', 'informe'], VACACIONES: ['Vacaciones', 'VACACIONES'], PERMISO: ['Permiso', 'disponible'], OTRO: ['Otro', 'OTRO'],
  },
  sinMotivo: 'Sin motivo',
  // Al marcar un retraso se pone sola la primera multa por llegar tarde de js/normativa.js, distinta en entrenos y en partidos.
  retraso: { multa: true }, // false: el retraso queda apuntado, sin multa. Se puede poner después con un toque
  // Motivos de ausencia que ponen multa solos, y cuál en cada sitio. El gestor la puede cambiar o quitar en el momento.
  multaPorMotivo: { INJUSTIFICADA: { ENTRENAMIENTO: 'AUSENCIA_SIN_AVISO', PARTIDO: 'AUSENCIA_AVISO' } },
  // Cómo se llama cada multa al pasar lista. Cuáles hay y cuánto cuestan sale de js/normativa.js.
  multas: {
    ENTRENAMIENTO: { TARDE: 'Tarde sin avisar', TARDE_30: 'Más de 30 min', AUSENCIA_AVISO: 'Avisó con menos de 2 h', AUSENCIA_SIN_AVISO: 'No avisó' },
    PARTIDO: { TARDE: 'Tarde', TARDE_15: 'Más de 15 min', TARDE_30: 'Más de 30 min', AUSENCIA_AVISO: 'No avisó 12 h antes' },
  },
  pistas: { ENTRENAMIENTO: { TARDE: 'Si avisó de que llegaba tarde, elige «Sin multa».' } }, // debajo de esas multas
  minimo: 5,               // entrenos que hacen falta para salir en los rankings
  vista: 'mes',            // cómo se abre Entrenos: 'linea' (cronología), 'lista' o 'mes'
  lejos: 6,                // meses que se puede avanzar en el calendario para crear entrenos
};
/**
 * Exportar a Excel (Tu cuenta > Exportar datos a Excel). «Como tus Excel» copia las plantillas del club
 * donde las hay: multas por mes, recaudación y asistencia a los entrenos por mes. El resto sale igual que en el estándar.
 * Los colores son los de esas plantillas, en RRGGBB.
 */
export const EXCEL = {
  formatos: {
    ESTANDAR: ['Estándar', 'Una tabla por hoja, con filtros. Para buscar y ordenar.'],
    PROPIO: ['Como tus Excel', 'Multas, recaudación y asistencia con el formato de las plantillas del club, una hoja por mes. Las demás salen como en el estándar.'],
  },
  formato: 'ESTANDAR',     // con el que se abre la ventana
  // Lo que se dice en la ventana de las hojas que cambian con «Como tus Excel» (los nombres son los de js/excel-hojas.js)
  hojas: {
    Multas: 'Como tus Excel: una hoja por mes con la letra de cada multa',
    'Multas por persona': 'Como tus Excel: la recaudación, con lo pendiente debajo',
    'Asistencia a entrenos': 'Como tus Excel: una hoja por mes con los colores de la leyenda',
  },
  multas: {
    fuente: 'Comic Sans MS',
    // Letra de cada multa: [texto, motivos de js/normativa.js]. Las que no están en ninguna van a la que tiene [].
    // Varias el mismo día: la misma letra se repite (RR) y las distintas se juntan con + (RR+T).
    letras: {
      R: ['Retraso', ['TARDE', 'TARDE_15', 'TARDE_30']],
      V: ['Vestimenta', ['ROPA', 'ROPA_CLUB']],
      A: ['Ausencia', ['AUSENCIA_AVISO', 'AUSENCIA_SIN_AVISO', 'NO_CONVOCADO']],
      T: ['Tarjetas', ['AMARILLA', 'DOBLE_AMARILLA', 'ROJA']],
      O: ['Otros', []],
    },
    partido: 'FAC090',      // cabecera de los días de partido
    pagada: '99FF99',       // la multa ya está pagada
    // Recaudación: [columna, letra]. Sin letra, la columna sale vacía (en la app no hay multa de ducha).
    recaudacion: [['DUCHA', ''], ['RETRASOS', 'R'], ['AUSENCIAS', 'A'], ['TARJETAS', 'T'], ['ROPA', 'V'], ['OTROS', 'O']],
    pendientes: 'MULTAS PENDIENTES',
    fuenteRecaudacion: 'Calibri',
  },
  asistencia: {
    fuente: 'Calibri',
    vino: ['A', 'Asistencia', 'CCFFFF'],
    tarde: ['R', 'Retraso', '00FF00'],
    // Por qué no vino, con las claves de ASISTENCIA.motivos: [letra, texto, color]
    motivos: {
      INJUSTIFICADA: ['I', 'Injustificada', 'FF0000'], LESION: ['L', 'Lesionado', 'FFFF99'], ESTUDIOS: ['X', 'Estudios', '99CCFF'],
      CLASES: ['C', 'Clases', 'FF9900'], PERMISO: ['P', 'Permiso', '800080'], VACACIONES: ['V', 'Vacaciones', 'FF99CC'],
      ENFERMEDAD: ['E', 'Enfermedad', 'FFCC00'], TRABAJO: ['T', 'Trabajo', '808080'], OTRO: ['O', 'Otros', '00CCFF'],
    },
    sinMotivo: ['?', 'Sin motivo', ''],
    fuera: ['-', 'No estaba en la lista', ''],
    amistoso: 'AMIS.',      // encima de los días con amistoso
  },
};
/** Formación con la que se abre el campo en Alineación: 4-2-3-1, 4-4-2, 4-3-3, 3-5-2 o 5-3-2. */
export const FORMACION = '4-2-3-1';

// ---- Pizarra de los entrenos -----------------------------------------------------------
// Tamaño de lo que se coloca en el campo al preparar ejercicios. Se mide sobre el ancho del campo, que son 100:
// una ficha de radio 2.8 ocupa el 5,6 % del ancho. Vale también para los ejercicios ya guardados, sin tocarlos.
export const PIZARRA = {
  ficha: { completo: 2.4, medio: 2.8, area: 3.2, libre: 3 }, // radio de las fichas en cada campo: cuanto más cerca se ve, mayor
  material: 1.3,   // balones, conos, picas… respecto a la ficha (1, su proporción original). Porterías y escaleras no cambian
  nombre: 3,       // letra del nombre, debajo de la ficha
  toque: 7,        // radio que responde al dedo alrededor de cada pieza, aunque se vea más pequeña
};

// ---- Los partidos de cada jugador -------------------------------------------------------
// Qué se lee en su cromo y en «Frente al equipo», en su ficha. De un portero cuentan los que ha ido convocado, juegue o no; de los
// demás, los que han jugado. [en el cromo, en su ficha]
export const PARTIDOS_DE = {
  portero: ['Convocado', 'Partidos convocado'],
  jugador: ['Jugados', 'Partidos jugados'],
};

// ---- Porteros ------------------------------------------------------------------------
// En su cromo y en su ficha, los goles que han encajado en vez de los marcados. Los calcula encajadosDe(), en js/calculos.js.
export const PORTEROS = {
  corto: 'Encajados',            // en el cromo
  largo: 'Goles encajados',      // en su ficha
  uno: 'gol encajado', varios: 'goles encajados', // en cada partido
  ninguno: 'Sin encajar',
  sinSaber: 'Goles encajados, sin confirmar', // el partido en el que no se sabe cuántos fueron suyos
  nota: { uno: 'sin contar un partido en el que no se sabe cuántos fueron suyos.', varios: 'sin contar # partidos en los que no se sabe cuántos fueron suyos.' },
};

// ---- Sanciones por tarjetas ----------------------------------------------------------
// Las tarjetas llegan en las actas de la RFFM y la app calcula quién no puede jugar. Reglamento Disciplinario de la RFFM:
// artículo 40 (doble amarilla y cinco amarillas) y 54 (se cumple en los siguientes partidos de la misma competición).
// Nada que ver con las multas del equipo, que están en js/normativa.js.
// OJO: `amarillas` lo usa también el aviso al móvil: cámbialo igual en supabase/1_base_de_datos.sql (busca «Cada 5 amarillas»).
export const SANCION_TARJETAS = {
  amarillas: 5,            // cuántas, en partidos de liga distintos, suponen sanción. Luego se empieza de cero
  partidosAmarillas: 1,    // partidos sin jugar al llegar a ellas
  partidosDoble: 1,        // partidos sin jugar por doble amarilla. Esas dos no suman para las cinco
  dobleReinicia: true,     // la doble amarilla pone a cero las que llevaba hacia las cinco. Está también en el SQL del aviso
  reincidencia: { dobles: 3, partidos: 2 }, // desde la tercera doble amarilla de la temporada
  textos: {
    AMARILLAS: 'Sancionado por {n} amarillas',
    DOBLE: 'Sancionado por doble amarilla',
    ROJA: 'Roja directa: sanción por confirmar', // los partidos los decide el Comité: se apuntan como baja por sanción
    ciclo: '{van} de {n} para un partido de sanción',
    nota: 'Cada {n} en partidos de liga distintos, un partido sin jugar y vuelta a empezar. La doble amarilla es roja y pone el contador a cero.',
  },
};

// ---- Sede ------------------------------------------------------------------------
// El campo del equipo de la app. De aquí salen el tiempo que hará y cómo llegar a los partidos en casa:
// js/campos.js, con los campos de toda la liga, lo toma de aquí.
export const SEDE = {
  rffmEquipo: 2055,                  // código del equipo en la RFFM: rffm.es/fichaequipo/2055
  rffmCampo: 10288947,               // código del campo en la RFFM
  campo: 'Palomeras Bajas',          // nombre que se enseña en la app
  direccion: 'Calle Puerto de Balbarán 18, 28018 Madrid',
  punto: '40.377678, -3.659818',     // coordenadas: en Google Maps, mantén pulsado el punto y cópialas
};

// ---- El tiempo -------------------------------------------------------------------
// La previsión de los partidos y los entrenos, de https://open-meteo.com. No necesita clave: es gratis para
// webs sin publicidad ni suscripciones, y a cambio pide citarlo. Se cita en Datos (botón del avatar) y con un enlace pequeño al final del detalle.
export const TIEMPO = {
  activo: true,            // con false no sale en ningún sitio
  donde: 'SEDE',           // en los partidos: 'SEDE', siempre la del equipo, o 'CAMPO', el campo donde se juega
  dias: 14,                // con cuántos días de antelación sale (16 como mucho)
  fiable: 5,               // a más días que estos se dice que es orientativa
  refresco: 60,            // minutos que vale antes de volver a pedirla
  minutosPartido: 120,     // lo que dura un partido, con el descanso
  margen: 2,               // horas de más, antes y después, en el detalle hora a hora
  sinHora: [9, 21],        // si aún no hay hora, se mira el día entre estas dos
  // Lo que puede influir, según las horas en que se juega. Salen los que se cumplan, en este orden.
  //   dato             lluvia (%), rachas (km/h), grados, siente (sensación) o antes (mm caídos en las 3 horas previas);
  //                    salta con `desde` (igual o más) o `hasta` (igual o menos)
  //   cielo            en lugar de dato: el estado del cielo (sol, claros, nubes, niebla, llovizna, lluvia, nieve, tormenta)
  //   conHora          opcional: si no es desde el principio, añade «desde las 13:00»
  //   salvo            opcional: no sale si ya ha salido alguno de esos
  //   icono            uno de js/ui.js
  //   partido, entreno lo que se dice en cada caso; sin texto, ahí no sale
  avisosMax: 3,
  avisos: {
    tormenta: { cielo: ['tormenta'], conHora: true, icono: 'tormenta', titulo: 'Riesgo de tormenta',
      partido: 'El árbitro puede parar el partido. Estad atentos por si cambia la hora.', entreno: 'Puede que haya que parar o suspenderlo. Atento a los avisos.' },
    nieve: { cielo: ['nieve'], conHora: true, icono: 'nieve', titulo: 'Puede nevar',
      partido: 'El balón frena y cuesta verlo. Sal de casa con tiempo.', entreno: 'Sal de casa con tiempo y abrígate.' },
    helada: { dato: 'grados', hasta: 1, icono: 'copo', titulo: 'Campo helado',
      partido: 'Puede resbalar en las zonas de sombra. Alarga el calentamiento y cuida los giros.', entreno: 'Puede resbalar. Calienta bien antes de los cambios de ritmo.' },
    lluvia: { dato: 'lluvia', desde: 50, conHora: true, icono: 'lluvia', titulo: 'Lluvia',
      partido: 'El balón corre más y se escapa: pases al pie, tiros rasos y atentos al rechace.', entreno: 'Llévate ropa de agua y una muda seca.' },
    mojado: { dato: 'antes', desde: 1, salvo: ['lluvia'], icono: 'gota', titulo: 'Campo mojado',
      partido: 'Habrá llovido poco antes: el balón corre más. Revisa los tacos.', entreno: 'Habrá llovido poco antes. Revisa los tacos.' },
    viento: { dato: 'rachas', desde: 45, conHora: true, icono: 'viento', titulo: 'Viento fuerte',
      partido: 'Los balones largos se van. Mejor jugar raso, y ojo en faltas, córners y saques de puerta.', entreno: 'Los balones largos se van: mejor jugar raso.' },
    calor: { dato: 'siente', desde: 30, icono: 'termometro', titulo: 'Calor',
      partido: 'Bebe desde antes de empezar y en cada parada. Dosifica: el final se hará largo.', entreno: 'Trae agua de sobra y bebe desde antes de empezar.' },
    frio: { dato: 'siente', hasta: 4, salvo: ['helada'], icono: 'copo', titulo: 'Frío',
      partido: 'Alarga el calentamiento. En el banquillo, abrigado y sin quedarte parado.', entreno: 'Ven abrigado y calienta bien.' },
    niebla: { cielo: ['niebla'], conHora: true, icono: 'niebla', titulo: 'Niebla',
      partido: 'Se verá peor de lejos: hablad más y jugad en corto.', entreno: 'Se verá peor. Cuidado al venir.' },
    sol: { cielo: ['sol'], icono: 'sol', titulo: 'Sol de cara',
      partido: 'Molesta en los balones altos. Tenedlo en cuenta al elegir campo.' },
  },
  cita: true,              // el enlace pequeño al final del detalle: Open-Meteo lo pide junto a los datos. Con false, solo en Datos
  fuente: { nombre: 'Open-Meteo', web: 'https://open-meteo.com/', licencia: 'https://creativecommons.org/licenses/by/4.0/deed.es' },
  servicio: 'https://api.open-meteo.com', // está repetida en index.html (connect-src): cámbiala también ahí
};

// ---- Orden de las listas ----------------------------------------------------------
/** En qué orden salen los jugadores en las listas del once y de la convocatoria. Son las claves de DEMARCACION, en js/calculos.js. */
export const ORDEN_POSICIONES = ['POR', 'LD', 'DCD', 'DFC', 'DCI', 'LI', 'MCD', 'MD', 'MC', 'MI', 'MPA', 'ED', 'EI', 'DC'];

// ---- Cómo llegar ---------------------------------------------------------------
/** Cómo se calcula la ruta en Google Maps: driving (coche), transit (transporte público), walking o bicycling. */
export const MODO_VIAJE = 'driving';
/** Campo de un partido creado en la app. Si no está en js/campos.js ni en la RFFM, la ruta sale de lo que se escriba. */
export const CAMPO_PARTIDO = {
  ejemplo: 'Opcional',
  nota: 'Elige uno de la lista o escribe su dirección. También valen unas coordenadas o el enlace de Compartir de Google Maps, con el nombre del campo delante. De ahí sale «Cómo llegar».',
};

/** Lo que un gestor cambia de un partido de liga, en «Editar». Manda sobre la RFFM, que no lo pisa al sincronizar. */
export const CORREGIR_PARTIDO = {
  nota: 'Lo que cambies aquí manda sobre la RFFM. El rival y el resultado siguen llegando de ella.',
  fecha: 'Con las 00:00 sale «Hora por confirmar».',
  campo: 'Elige uno de la lista o escribe otro nombre.',
  direccion: 'Calle y número, unas coordenadas o el enlace de Compartir de Google Maps. De ahí sale «Cómo llegar».',
  publicada: 'Guardado. La convocatoria ya está publicada y el cambio no avisa solo: díselo al equipo.', // al guardar otra fecha u otro campo
};

// ---- RFFM --------------------------------------------------------------------------
/** Cuándo se consulta la RFFM. Es solo el texto de la ayuda: el horario real está en la base de datos (cron, en supabase/1_base_de_datos.sql). */
export const HORARIO_RFFM = 'Domingo a las 23:00 y lunes a las 9:00';

// ---- Conexión con Supabase -----------------------------------------------------
// La clave "publishable" es pública por diseño: los permisos de escritura los controla la
// base de datos (RLS + tabla editores). Aquí no debe ir nunca la clave service_role.
// La dirección está repetida en index.html (dos veces, en <head>): cámbiala también ahí.
export const SUPABASE_URL = 'https://xvljdztcblnzybglrvpm.supabase.co';
export const SUPABASE_CLAVE = 'sb_publishable_DqEur7lccbwwQi7-HQi4Yw_a6mKLYJn';
