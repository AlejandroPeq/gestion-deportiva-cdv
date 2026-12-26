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

// ---- Pantalla de carga al actualizar ------------------------------------------------------
// Sale al tocar «Actualizar», con el escudo que se llena según avanza, y se quita cuando la versión nueva ya se ve.
// Los segundos se cuentan desde el toque. La pone js/carga.js y la abre js/actualizar.js.
export const ACTUALIZACION = {
  activo: true,        // false: solo el aviso en el botón, como antes
  logo: MARCA.logo,    // el escudo de MARCA. Para poner otro, su ruta: SVG, PNG o WebP sin fondo
  color: MARCA.color,  // la luz de detrás
  alto: 168,           // alto del escudo, en píxeles
  anima: true,         // el latido y el brillo que lo cruza. Con «reducir movimiento» en el móvil, quieto
  latido: 2.4,         // segundos entre un latido de la luz y el siguiente
  titulo: 'Actualizando la app',
  fases: { activar: 'Preparando la versión nueva', abrir: 'Abriendo la app', lista: 'Todo listo' },
  minimo: .9,          // lo menos que se ve, para que en un móvil rápido no sea un destello
  tarda: 8,            // si pasa de aquí, se ofrece una salida
  tope: 20,            // y al llegar aquí se quita sola, pase lo que pase
  salida: { texto: 'Está tardando más de lo normal.', otra: 'Volver a intentarlo', entrar: 'Entrar en la app' },
  fallo: 'No se ha podido actualizar. Puedes seguir usando la app y probar más tarde.', // si al volver sigue la versión de antes
};

// ---- Compartir enlaces ----------------------------------------------------------------
// La imagen, el título y el texto de la vista previa están en index.html (etiquetas og:), porque WhatsApp y los demás no ejecutan la app.
export const COMPARTIR = {
  aparte: true, // el enlace va aparte del texto, y el menú de compartir enseña su imagen. false: dentro del texto, como antes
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
  // Entre figura y figura, compañeros al azar hechos con las mismas partículas, con la última foto de cada uno.
  // No salen los juveniles, quien conste como menor ni quien no tenga foto o la tenga con un fondo que no sea liso.
  futbolistas: {
    activos: true,
    ven: 'identificados', // quién los ve: 'identificados' (jugadores, técnicos y gestores) o 'todos'
    forma: 'juntos',   // 'juntos' (en la misma figura; cinco, en pentágono) o 'seguidos' (uno detrás de otro)
    cuantos: 5,        // cuántos salen entre figura y figura; juntos, hasta 5
    estilo: 'luz',     // 'luz' (el color de la marca y blanco) o 'color' (los de la foto)
    movil: 14000,      // partículas para las caras en el móvil: más que en el escudo, y más finas
    ordenador: 26000,  // y en pantallas grandes
    punto: .74,        // tamaño de cada una frente a las del escudo, en el móvil
    puntoGrande: 1.05, // y en pantallas grandes, donde las caras ocupan más
    reposo: 1.1,       // seguidos: segundos que se queda cada uno
    cambio: .9,        // seguidos: segundos que tarda en llegar el siguiente
    minimo: 8000,      // si el móvil no puede con tantas, no salen: no se les reconocería
    relieve: .34,      // volumen al mecerse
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
    PANTALON_CHANDAL: { texto: 'Pantalón Chándal', parte: 'inferior', imagen: 'resources/ropa/pantalon-chandal.svg' },
    SUDADERA: { texto: 'Sudadera Chándal', parte: 'superior', imagen: 'resources/ropa/sudadera.svg', espalda: 'resources/ropa/sudadera-espalda.svg' },
    SUDADERA_ENTRENO: { texto: 'Sudadera Entrenamiento', parte: 'superior', imagen: 'resources/ropa/sudadera-entrenamiento.svg',
      espalda: 'resources/ropa/sudadera-entrenamiento-espalda.svg' },
    ABRIGO: { texto: 'Abrigo', parte: 'superior', imagen: 'resources/ropa/abrigo.svg', espalda: 'resources/ropa/abrigo-espalda.svg' },
    MOCHILA: { texto: 'Mochila', parte: 'unica', imagen: 'resources/ropa/mochila.svg' },
    // Solo para «Lleva también» de la convocatoria: no se piden ni se añaden a un pedido.
    ESPINILLERAS: { texto: 'Espinilleras', parte: 'unica', imagen: 'resources/ropa/espinilleras.svg', sinPedir: true, soloConvocatoria: true },
    DNI: { texto: 'DNI', parte: 'unica', imagen: 'resources/ropa/dni.svg', sinPedir: true, soloConvocatoria: true },
    OTRA: { texto: 'Otra', parte: 'unica', imagen: 'resources/ropa/otra.svg' },
  },
  // Para quién es cada prenda: los porteros llevan una ropa y los jugadores de campo, otra. Lo elige el gestor en cada una. Las claves van
  // en la base de datos. Un jugador es portero si su posición es «Portero» (POR).
  //   texto  en el selector      para  si se le da a cada uno      solo  detrás de «Opcional», si es de un grupo
  grupos: {
    TODOS: { texto: 'Todos', para: 'Para toda la plantilla' },
    CAMPO: { texto: 'De campo', para: 'Para los jugadores de campo', solo: 'solo jugadores de campo' },
    PORTEROS: { texto: 'Porteros', para: 'Para los porteros', solo: 'solo porteros' },
  },
  // Apuntar ropa que ya tienen, sin pasar por las fases ni avisar a nadie (gestores, en Pedidos).
  entregada: {
    titulo: 'Ropa ya entregada',
    boton: 'Ropa ya entregada', nota: 'Apunta de una vez lo que ya tienen, sin avisar a nadie',
    enPedido: 'Añadir ropa ya entregada', notaPedido: 'Apunta en este pedido lo que ya tienen, sin avisar a nadie',
    intro: 'Queda como entregada al momento y a nadie le llega ningún aviso.',
    grupo: 'Para quién es', notaGrupo: 'Si los porteros recibieron otra ropa, apunta primero la de unos y luego la de otros.',
    nombre: (temporada, grupo) => `Equipación ${temporada}${{ CAMPO: ' · Campo', PORTEROS: ' · Porteros' }[grupo] ?? ''}`, // el que se propone
  },
  // La taquilla de un jugador que aún no tiene ropa apuntada.
  sinRopa: { titulo: 'Sin ropa apuntada', texto: 'Cuando los gestores apunten la que tienes, la verás aquí. La camiseta es solo una muestra.' },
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
  // Lo que comparte quien cumple con «Invitar al equipo» ({enlace} = la dirección de su campo, al final), y su título.
  invitar: '¡Es mi cumple! 🎁 Déjame un regalo con un mensaje en mi campo: {enlace}',
  invitarTitulo: '¡Es mi cumple!',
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

// ---- La convocatoria, pendiente ----------------------------------------------------------
// En Inicio, en la ficha del próximo partido: mientras falte la hora o publicarla, los gestores ven esta fila, con un reloj en marcha
// y un aura que late. Los demás no ven nada de esto.
export const CONVOCATORIA_PENDIENTE = {
  sinHora: 'Falta la hora de convocatoria', // aún no tiene hora
  sinPublicar: 'Falta la convocatoria',     // ya tiene hora, pero no está publicada
  anima: true,                              // con false, reloj y aura quietos. Con «reducir movimiento» en el móvil, también
  vuelta: 4,                                // segundos que tarda la aguja larga en dar la vuelta
  latido: 1.8,                              // segundos entre un latido del aura y el siguiente
};

// ---- El check del avatar, en la portada ----
// Con check: la app sabe quién eres. Un círculo vacío: aún no lo has dicho.
export const SELLO_PORTADA = {
  activo: true,            // con false el avatar sale sin él
  color: '#3ddc97',        // el del check: un verde que no se usa para nada más
};

// ---- La lista para elegir a una persona: «¿Quién eres?», multas, bajas y «Viene con» ----
// Jugadores por línea y cuerpo técnico por cargo (js/personas.js). El orden dentro de cada línea es ORDEN_POSICIONES.
export const LISTA_PERSONAS = {
  buscador: true,          // con false no sale el campo de buscar
  dorsal: true,            // el número, a la derecha de cada jugador
  enOtroMovil: 'En otro móvil',   // bajo el nombre, con el candado: lo recupera su dueño con su PIN
  conUsuario: 'Usuario editor',   // lo mismo, si esa persona entra con su correo: ni móvil ni PIN
};

// ---- El PIN de quien se identifica en un móvil (js/identidad.js) ----------------------------
// No va con los gestores que entran con su correo: ellos no tienen PIN. En los textos, {nombre} lo rellena la app.
export const PIN = {
  obligatorio: true,       // quien ya había dicho quién es y no tiene PIN lo crea al abrir la app, sin poder saltárselo. Con false se puede dejar para luego
  cadaDias: 3,             // con obligatorio: false, días hasta volver a pedirlo
  espera: 10,              // segundos guardando sin respuesta: se ofrece entrar sin PIN
  reintento: 30,           // si no se pudo guardar, minutos hasta volver a pedirlo con la app abierta. Al abrirla de nuevo se pide siempre
  textos: {
    titulo: 'Crea tu PIN',
    para: 'Para seguir usando la app con tu nombre hace falta un PIN. Con él, nadie más puede ser {nombre}, y si cambias de móvil o se borran los datos vuelves a entrar sin ayuda de nadie.',
    ayuda: 'De 4 a 6 cifras. Se crea una sola vez y la app no te lo pide cada día. No se lo digas a nadie.',
    guardar: 'Guardar PIN',
    noSoyYo: 'No soy yo',
    suelto: 'Hecho. {nombre} queda libre: ahora elige tu nombre.',
    luego: 'Seguir sin PIN por ahora',
    otraVez: 'La app te lo volverá a pedir más tarde.',
  },
};

// ---- La última conexión de cada uno, en «Móviles del equipo» (js/visita.js) ------------------
// Solo la última fecha y hora, sin historial, y solo la ven los gestores. {cuando} lo rellena la app.
export const ULTIMA_CONEXION = {
  activo: true,            // con false no se apunta ni se enseña
  cada: 15,                // minutos: como mucho se apunta una vez en ese tiempo, aunque se abra más
  textos: {
    exacta: 'Entró {cuando}',
    antes: 'Entró {cuando} o después', // de antes de que se apuntara: ese día seguro que entró
    nada: 'Última conexión: sin datos todavía',
    // Lo que lee cada jugador en su cuenta, en «Datos».
    datos: ['Tu última conexión', 'La ven los gestores', 'Se guarda solo la última fecha y hora en que abres la app con tu nombre'],
  },
};

// ---- «Gestores», en la cuenta del superusuario (js/gestores.js) ----------------------------
// Solo él da y quita gestores y dice quién es cada cuenta. Quién es se dice en supabase/2_tu_equipo.sql, no aquí. En los textos, {web},
// {correo} y {clave} los rellena la app.
export const GESTORES = {
  nombre: 'Superusuario',
  textos: {
    lista: 'Quién puede editar en la app. Toca a uno para decir quién es, darle otra contraseña o quitarlo.',
    super: 'Superusuario. Nadie te puede quitar ni cambiar desde la app.',
    alta: 'Podrá hacer lo mismo que los demás gestores, menos dar o quitar permisos. La app te dará una contraseña provisional para que se la pases.',
    clave: 'Pásasela ahora: al cerrar no se vuelve a ver. Después la cambia en su cuenta, en «Cambiar contraseña».',
    quitar: 'Deja de poder editar y de ver lo que solo ven los gestores. Todo lo que ha hecho se conserva y puedes volver a añadirlo.',
    mensaje: 'Ya eres gestor del equipo. Entra en {web}, toca tu foto y después «Gestión administrativa».\nCorreo: {correo}\nContraseña provisional: {clave}\nCámbiala al entrar, en tu cuenta.',
  },
};

// ---- Temporada y partidos ----------------------------------------------------
/** Mes en que empieza la temporada (7 = julio). */
export const MES_INICIO_TEMPORADA = 7;
/** Horas desde el inicio en que un partido sigue siendo el actual en la portada de Inicio. */
export const HORAS_PARTIDO = 3;
// ---- El partido en directo ------------------------------------------------------------------
// Un gestor da el comienzo en Datos y apunta desde la banda; los demás lo siguen al momento con «Seguir en directo» (js/directo.js).
//   activo    con false no sale en ningún sitio y Datos funciona como antes
//   antes     minutos antes de la hora en que el gestor ya puede dar el comienzo
//   parte     minutos de cada parte
//   horas     si nadie da el final, deja de salir en directo a las tantas horas de empezar
//   cada      segundos entre lecturas: con el aviso inmediato de Supabase funcionando y sin él
//   color     el del punto de «En directo»
//   gol       cuánto dura la celebración, en segundos; 0 la quita
//   viendo    quién lo está viendo ahora, con sus fotos, dentro de la pantalla del partido (js/directo/viendo.js). No se guarda nada:
//               activo  con false no sale          caras   fotos que se ven; el número cuenta a todos
//               ven     quién lo ve: 'IDENTIFICADOS' (quien ha dicho quién es, y los gestores) o 'TODOS'
//               margen  segundos que se le sigue viendo al salir, para que no parpadee si solo mira otra app un momento
//   sucesos   cómo se cuenta cada cosa: { icono (de js/ui.js) o tarjeta, texto con {j} (el jugador), {o} (el otro) y {rival}, menor }.
//             Los `menor` salen en directo, más discretos, y no en la crónica
export const DIRECTO = {
  activo: true,
  antes: 30,
  parte: 45,
  horas: 4,
  cada: { conAviso: 60, sinAviso: 15 },
  color: MARCA.acento,
  gol: 3.2,
  viendo: { activo: true, caras: 6, ven: 'IDENTIFICADOS', margen: 20 },
  sucesos: {
    goles: { icono: 'gol', texto: 'Gol de {j}', detalle: 'Asistencia de {o}' },
    propia: { icono: 'gol', texto: 'Gol en propia puerta del rival' },
    gol_rival: { icono: 'gol', texto: 'Gol de {rival}' },
    amarillas: { tarjeta: 'amarilla', texto: 'Amarilla a {j}' },
    segunda: { tarjeta: 'roja', texto: 'Segunda amarilla a {j}', detalle: 'Expulsado' },
    roja: { tarjeta: 'roja', texto: 'Roja a {j}', detalle: 'Expulsado' },
    cambio: { icono: 'relevo', texto: 'Entra {o}', detalle: 'Sale {j}' },
    asistencias: { icono: 'asistencia', texto: 'Asistencia de {j}', menor: true },
    disparos: { icono: 'apuerta', texto: 'Disparo a puerta de {j}', menor: true },
    disparos_fuera: { icono: 'fuera', texto: 'Disparo fuera de {j}', menor: true },
    corners: { icono: 'corner', texto: 'Córner de {j}', menor: true },
    saques_puerta: { icono: 'saque', texto: 'Saque de puerta de {j}', menor: true },
    faltas: { icono: 'silbato', texto: 'Falta de {j}', menor: true },
    fueras_juego: { icono: 'banderin', texto: 'Fuera de juego de {j}', menor: true },
  },
  textos: {
    vivo: 'En directo',
    seguir: ['Seguir en directo', 'Goles, cambios y tarjetas, al momento'],
    comienzo: ['Dar el comienzo', 'Quien no ha ido lo seguirá desde la app'],
    fases: { PRIMERA: '1.ª parte', DESCANSO: 'Descanso', SEGUNDA: '2.ª parte', FINAL: 'Final' },
    hitos: { inicio_1: 'Comienza el partido', fin_1: 'Descanso', inicio_2: 'Comienza la segunda parte', fin_2: 'Final del partido' },
    pestanas: { minuto: 'Minuto a minuto', campo: 'En el campo', datos: 'Datos' },
    sinNadaAun: 'El balón ya rueda. Aquí irá saliendo todo lo que pase.',
    sinEmpezar: ['Aún no ha empezado', 'En cuanto un gestor dé el comienzo, se verá aquí al momento.'],
    provisional: 'Provisional, hasta que llegue el acta',
    gol: '¡Gol!',
    cronica: 'Crónica',
    menores: 'Ver también disparos, córners y faltas',
    viendo: { contigo: 'viéndolo contigo', otros: 'viéndolo ahora', titulo: 'Viendo el partido', nota: 'Quien tiene abierta esta pantalla ahora. Al salir, deja de verse.' },
  },
  // La frase que abre la crónica: sale la primera que se cumpla. {m} es el marcador; {j}, el autor del gol que decide, y {t}, su minuto.
  cronica: {
    remontada: 'Remontada: {m}, después de ir por detrás.',
    agonico: 'Victoria por {m} con un gol de {j} en el {t}.',
    victoria: 'Victoria por {m}.',
    igualada: 'Empate a {n}, después de ir por detrás.',
    escapado: 'Empate a {n}. Llegamos a ir por delante.',
    empate: 'Empate a {n}.',
    remontados: 'Derrota por {m}, después de ir por delante.',
    derrota: 'Derrota por {m}.',
    agonicoDesde: 85, // minuto desde el que un gol decisivo se destaca
    porteria: 'Portería a cero.',
    goles: 'Goles de {g}.',
  },
};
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
  // Las multas que se pueden elegir, su nombre corto y su importe salen de js/normativa.js. Esto va debajo de ellas.
  pistas: { ENTRENAMIENTO: { TARDE: 'Si avisó de que llegaba tarde, elige «Sin multa».' } },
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

// ---- Imágenes para redes sociales ------------------------------------------------------------
// Las crean los gestores en Club > Studio y, la del once, también desde Alineación (js/cartel/). No usan la base de datos.
// Para otro equipo basta con esto: las plantillas se dibujan con estos colores, esta letra y estos escudos.
//   carpeta    donde están los diseños. Sale lo que haya en ella: una imagen suelta o un .json. Cómo se hacen: su LEEME.md
//   tipos      las clases de imagen, en este orden. Quitar una de aquí la quita de la app; añadir otra la añade
//     titulo     un renglón por elemento. Se puede cambiar en la pantalla
//     partidos   de cuáles se puede hacer: porJugar, jugados, ganados, conOnce, conLista o todos
//     datos      lo que se puede poner o quitar (los nombres están en `datos`): true, sale de entrada. Lo que el
//                partido aún no tenga, como el resultado, no se ofrece
//     fotos      cuántos jugadores se proponen de entrada (nunca un menor): 0, sin fotos; con dos o más, una composición
//   formatos   [nombre, ancho, alto] en puntos. El ancho es siempre 1080; el diseño se adapta al alto
//   escala     2: la imagen sale al doble de esos puntos (2160 de ancho). Más nitidez, más peso
//   calidad    de 0 a 1, la del JPEG
//   letras     las que usan los diseños. mayuscula: lo que miden las mayúsculas sobre el cuerpo (0.7 en la mayoría)
//   colores    #rrggbb, seis cifras. principal, acento, claro (el blanco) y noche (el más oscuro). Las mezclas salen solas
//   blanco     el escudo en un solo color claro, para los fondos
//   rivales    el escudo de cada rival, con su código de la RFFM. Tiene que ser un fichero de la app: la RFFM no
//              deja usar los suyos dentro de una imagen. Mejor sin fondo. Si falta, sale uno con sus iniciales
//   camisetas  la que se pone en el diseño «Campo» a quien no tiene foto
//   grano      textura fina de imprenta (0, sin ella)
//   fotoGrande lado mayor, en píxeles, con el que se usa una foto elegida en el móvil. No se sube a ningún sitio
//   Qué diseños valen para varias fotos, para una o para ninguna lo dice cada plantilla, y la pantalla solo ofrece esos
export const CARTEL = {
  activo: true,
  carpeta: 'resources/carteles/',
  // Cuando la foto es de un grupo (el equipo entero), estos diseños salen los primeros, en este orden. El nombre es el de su fichero, sin .json.
  primeroGrupo: ['partido-marco', 'partido-panel', 'once-marco', 'lista-marco'],
  tipos: {
    ONCE: {
      nombre: 'Once inicial', titulo: ['Once inicial'], partidos: 'conOnce', fotos: 1,
      datos: { escudos: true, dorsales: true, suplentes: true, capitan: true, competicion: true, fecha: true, hora: true, campo: false },
    },
    PREVIA: {
      nombre: 'Match day', titulo: ['Match', 'day'], partidos: 'porJugar', fotos: 3,
      datos: { escudos: true, competicion: true, fecha: true, hora: true, campo: true },
    },
    RESULTADO: {
      nombre: 'Full time', titulo: ['Full', 'time'], partidos: 'jugados', fotos: 3,
      datos: { resultado: true, goleadores: true, escudos: true, competicion: true, fecha: false, hora: false, campo: false },
    },
    PROXIMO: {
      nombre: 'Next match', titulo: ['Next', 'match'], partidos: 'porJugar', fotos: 0,
      datos: { escudos: true, competicion: true, fecha: true, hora: true, campo: true },
    },
    VICTORIA: {
      nombre: 'Victoria', titulo: ['Victoria'], partidos: 'ganados', fotos: 3,
      datos: { resultado: true, goleadores: true, escudos: true, competicion: true, fecha: false, hora: false, campo: false },
    },
    CONVOCATORIA: {
      nombre: 'Convocatoria', titulo: ['Convocatoria'], partidos: 'conLista', fotos: 0,
      datos: { escudos: true, dorsales: true, competicion: true, fecha: true, hora: true, campo: true },
    },
    JUGADOR: {
      nombre: 'Jugador del partido', titulo: ['Jugador', 'del partido'], partidos: 'jugados', fotos: 1,
      datos: { dorsales: true, cifras: true, competicion: true, fecha: true },
    },
  },
  datos: {
    resultado: 'Resultado', goleadores: 'Goleadores', escudos: 'Escudos', dorsales: 'Dorsales', suplentes: 'Suplentes', capitan: 'Brazalete',
    cifras: 'Sus números', competicion: 'Jornada', fecha: 'Día', hora: 'Hora', campo: 'Campo',
  },
  formatos: { PUBLICACION: ['Publicación', 1080, 1350], HISTORIA: ['Historia', 1080, 1920] },
  escala: 2,
  calidad: .93,
  fotoGrande: 3600,
  fotos: 6,                // cuántas, como mucho, en una composición
  fotoFigura: 1500,        // de lado, las que se recortan. Más alto: más detalle y más espera
  hilos: 4,                // cuántas partes del recorte se hacen a la vez, como mucho. Más: acaba antes y gasta más memoria
  detalleGrupo: { ordenador: 896, movil: 896 }, // de lado, la foto de un grupo cuando se busca su contorno. Más alto: más detalle, y bastante más espera y memoria
  detalleUno: { ordenador: 768, movil: 768 },   // lo mismo, con una sola persona
  recorteDudoso: .17,      // cuando el contorno duda más que esto, se propone usar la foto entera. De 0 a 1; más alto: se avisa menos
  fotoEntera: 2400,        // de lado, una foto que va entera, sin recortar
  // Cómo se funde con el diseño una foto entera. `efecto`: el suyo, si el diseño no pide uno propio; `alto`: lo que ocupa la gente como mucho,
  // sobre el del cartel; `arriba`, `abajo` y
  // `lados`: en cuánto se deshace el borde, sobre el alto de la gente que sale.
  funde: { efecto: 'color', alto: .62, arriba: .38, abajo: .22, lados: .16 },
  // Cómo se integra en el cartel una persona recortada, para que no parezca pegada: coge la luz y el color de lo que tiene detrás. De 0 a 1:
  // `luz`: cuánto se aclara u oscurece con el fondo; `tinte`: cuánto coge su color; `borde`: cuánto asoma el fondo por el filo. `ancho`: el de ese filo, sobre 1080.
  integra: { luz: .32, tinte: .12, borde: .6, ancho: 9 },
  fotoTrozo: 1900,         // de lado, el trozo donde está la persona elegida, con el detalle de la foto original
  // Los pasos por los que pasa una foto, según se ven en pantalla, y lo que suele tardar cada uno, en segundos. Solo reparte el
  // porcentaje y calcula cuánto falta: cada móvil aprende su ritmo.
  avance: {
    abrir: ['Abriendo la foto', .4],
    modelos: ['Preparando el recorte', 1.2],
    buscar: ['Buscando a las personas', 1.8],
    separar: ['Separando a cada persona', 4],
    contorno: ['Perfilando el contorno', .8],
    montar: ['Montando el cartel', .5],
  },
  // Cómo se trata la foto entera. Cada plantilla trae el suyo y se puede cambiar en la pantalla. `tonos`: de lo oscuro a lo claro;
  // `fuerza`: cuánto se pasa a esos tonos; `conserva`: la ropa azul y roja se queda con los colores del club; `trama`: puntos de imprenta.
  efectos: {
    natural: { nombre: 'Natural' },
    color: { nombre: 'Color vivo', contraste: 1.12, detalle: .4, contraluz: .3, luz: 'claro' },
    ambiente: { nombre: 'Ambiente', tonos: ['noche', 'principal+noche.5', 'principal+claro.62', 'claro'], fuerza: .3, contraste: 1.26, detalle: .7, contraluz: .75, luz: 'principal+claro.45' },
    club: { nombre: 'Un color', tonos: ['principal+noche.72', 'principal+noche.2', 'principal+claro.4', 'claro'], contraste: 1.25, detalle: .6 },
    byn: { nombre: 'Blanco y negro', tonos: ['#0b0c10', '#7f828a', '#ffffff'], contraste: 1.3, detalle: .7, grano: .1 },
    tinta: { nombre: 'Tinta', tonos: ['noche', '#3d4a66', '#aab2bd', '#f4efe6'], conserva: .9, contraste: 1.42, detalle: .9, grano: .3 },
    trama: { nombre: 'Trama', tonos: ['principal+noche.55', '#f4efe6'], contraste: 1.25, detalle: .5, trama: .011 },
  },
  // El escudo del rival: 'gris', 'color', 'plano' (los dos, de un solo color) o 'sin' (su nombre en ese hueco).
  escudoRival: 'gris',
  escudosRival: { gris: 'Blanco y negro', plano: 'Un color', color: 'Original', sin: 'Sin escudo' },
  // Las letras de las plantillas. `mayuscula`: lo que mide una mayúscula, sobre el cuerpo. La primera es la de las que no piden otra.
  letras: {
    cartel: { familia: 'Cartel CDV', fichero: 'resources/fonts/cartel-cdv.woff2', mayuscula: .7 },
    brocha: { familia: 'Cartel Brocha', fichero: 'resources/fonts/cartel/protest-revolution.woff2', mayuscula: .72 },
    ancha: { familia: 'Cartel Ancha', fichero: 'resources/fonts/cartel/michroma.woff2', mayuscula: .75 },
    impacto: { familia: 'Cartel Anton', fichero: 'resources/fonts/cartel/anton.woff2', mayuscula: .859 },
    alta: { familia: 'Cartel Bebas', fichero: 'resources/fonts/cartel/bebas-neue.woff2', mayuscula: .7 },
    dura: { familia: 'Cartel Gothic', fichero: 'resources/fonts/cartel/league-gothic.woff2', mayuscula: .735 },
    limpia: { familia: 'Cartel Montserrat', fichero: 'resources/fonts/cartel/montserrat-800.woff2', mayuscula: .7 },
    fina: { familia: 'Cartel Montserrat fina', fichero: 'resources/fonts/cartel/montserrat-600.woff2', mayuscula: .7 },
    dato: { familia: 'Cartel Barlow', fichero: 'resources/fonts/cartel/barlow-condensed-600.woff2', mayuscula: .7 },
    inclinada: { familia: 'Cartel Barlow inclinada', fichero: 'resources/fonts/cartel/barlow-condensed-700-italic.woff2', mayuscula: .7 },
  },
  colores: { principal: MARCA.color, acento: MARCA.acento, claro: '#ffffff', noche: '#090d1c' },
  escudo: MARCA.logo,
  blanco: 'resources/iconos/escudo-blanco.svg',
  // Los logos que un diseño puede llevar con la pieza `logo`. En la pantalla se ponen o se quitan; `sale`: si sale de entrada.
  // Para añadir otro (un patrocinador, otra federación), guarda su imagen sin fondo y ponlo aquí con su clave.
  logos: {
    club: { nombre: 'Escudo del club', imagen: MARCA.logo, sale: true },
    rffm: { nombre: 'Logo de la RFFM', imagen: 'resources/carteles/logos/rffm.webp', sale: true },
  },
  rivales: {
    300573: 'resources/rivales/racing-moratalaz.webp',
    1756: 'resources/rivales/cosmos-huracan.webp',
    3359528: 'resources/rivales/nueva-castilla.webp',
    13553631: 'resources/rivales/seccion-deportiva-pozo.webp',
    15294528: 'resources/rivales/sport-villa-vallecas.webp',
    8963930: 'resources/rivales/atletico-vallecas.webp',
    21425700: 'resources/rivales/adepo-palomeras.webp',
    739: 'resources/rivales/santa-eugenia.webp',
    15370067: 'resources/rivales/rayo-vallecano.webp',
    334372: 'resources/rivales/san-fermin.webp',
    10657146: 'resources/rivales/independiente-vallecas.webp',
    24017664: 'resources/rivales/madrid-sur.webp',
    26694415: 'resources/rivales/madrid-sur-latina.webp',
    8944292: 'resources/rivales/espanoleto.webp',
  },
  camisetas: { jugador: ROPA.prendas.PARTIDO.imagen, portero: ROPA.prendas.PORTERO_ROSA.imagen },
  grano: .1,
  textos: {
    pestana: 'Studio',   // la de Club
    suplentes: 'Suplentes',
    goleadores: 'Goles',
    capitan: 'C',
    contra: '-',           // entre los dos equipos
    versus: 'VS',          // entre los dos escudos, si aún no hay resultado
    boton: ['Cartel del once', 'Una imagen para compartir en redes'], // el de Alineación
    antes: { ONCE: 'El equipo aún no ve este once en la app. Si publicas la imagen ahora, se enterará por ella.', CONVOCATORIA: 'Esta convocatoria aún no está publicada en la app. Si compartes la imagen ahora, el equipo se enterará por ella.' },
    menor: 'Sale algún menor. Asegúrate de tener permiso de su familia para publicarlo.',
    fotos: 'Mira si sale algún menor en la foto. Asegúrate de tener permiso de su familia para publicarla.',
    sinFotos: 'Sin fotos, los diseños están pensados para ir solos. Añade varias y la app monta la composición.',
    pasos: { cartel: 'Cartel', fotos: 'Fotos', diseno: 'Diseño', textos: 'Textos' }, // en este orden
    // Cómo sale una foto subida: el nombre y su explicación.
    modos: {
      recorta: ['Recortar', 'Se quita el fondo: solo salen las personas.'],
      entera: ['Foto entera', 'Sin recortar. El fondo coge el color del cartel y se funde con él.'],
      fondo: ['De fondo', 'La foto llena el fondo del diseño, detrás de todo.'],
    },
    dudoso: 'El recorte de esta foto no sale limpio. Prueba con «Foto entera» o corrígelo a mano.',
    avance: { nombre: 'Preparando la foto', descarga: 'Descargando el recorte, solo la primera vez', foto: 'foto', de: 'de', quedan: 'Quedan unos {s} segundos', casi: 'Ya casi está' },
    subir: { titulo: 'Subir fotos', mas: 'Otra foto', raton: 'Pulsa aquí o arrástralas, una o varias. Solo se usan para esta imagen: no se guardan.', dedo: 'Una o varias. Solo se usan para esta imagen: no se guardan.' },
    recorte: {
      titulo: 'Quién sale', foto: 'Tu foto', listo: 'Listo', elegir: 'Elegir a quién se recorta', corregir: 'Corregir el recorte', ayuda: 'Toca a la persona, o elige al grupo entero, y retoca los bordes a mano.', varias: 'Hay varias personas en la foto: elige a una o al grupo entero.', todos: 'Todo el grupo',
      modos: { elige: 'Elegir', quita: 'Borrar', pone: 'Recuperar' },
      pistas: { elige: 'Toca a la persona que quieres recortar, o elige al grupo entero.', quita: 'Pasa por encima de lo que sobra.', pone: 'Pasa por encima de lo que falta.' },
      acercar: { dedo: 'Con dos dedos, acercas la foto.', raton: 'Con la rueda del ratón, acercas la foto.' },
      nadie: 'Ahí no se ve a nadie. Toca en el centro de la persona.', fallo: 'No se ha podido recortar. Prueba otra vez.',
    },
    deFondo: 'En esa foto no se ve a nadie de cerca: la ponemos de fondo.',
    sinDisenos: 'No hay diseños para esta imagen.',
    sitios: { '': 'Automático', arriba: 'Arriba', centro: 'En el centro', abajo: 'Abajo' }, // los textos, en un diseño hecho con una imagen suelta
    tonos: { '': 'Automático', claro: 'Claros', oscuro: 'Oscuros' },
    sinMemoria: 'La última vez el recorte no terminó. Las fotos saldrán enteras; si quieres, recórtalas en «Fotos».',
    sinRecorte: 'En una foto no se ha encontrado a nadie: sale entera, sin recortar.',
    sinPartido: { ONCE: 'Primero pon el once de un partido en Alineación.', CONVOCATORIA: 'Primero haz la convocatoria de un partido.', VICTORIA: 'Cuando ganéis un partido, saldrá aquí.' },
    sinPartidos: 'No hay ningún partido para esta imagen.',
  },
};

// ---- Desafíos --------------------------------------------------------------------------
// Juegos con los datos reales del equipo, en su propia sección.
//   Los de la jornada (el once, el pronóstico y el reto) son apuestas para el próximo partido de liga. Se guardan en la base de datos, que es
//   también quien cierra, comprueba y puntúa: sus puntos están en desafio_reglas(), en supabase/1_base_de_datos.sql, y la app los lee de ahí.
//   Los diarios se juegan y se comparten, sin clasificación: la partida se queda en el móvil y no se guarda en la base de datos. Son iguales
//   para todo el equipo cada día y cambian a medianoche; después se puede seguir jugando.
//   activo       false: no sale en ningún sitio, tampoco en el menú
//   inicio       false: sin el aviso en Inicio (lo que falta por apostar, el resultado nuevo o el reto del día)
//   partidos     cuántos tiene que haber jugado el equipo esta temporada para poder jugar
//   minutos      los que tiene que llevar un jugador para salir en las preguntas de los diarios
//   letra        la de los títulos y los números: una de CARTEL.letras
//   colores      los de la sección, en pantalla y en las imágenes
//   bloques      los apartados, en orden: [nombre, explicación]. Uno sin juegos no sale
//   lista        cada juego: su bloque, nombre, qué se hace, cuánto dura y su icono (de js/ui.js). La clave es su dirección: no se cambia.
//                `liga`: su nombre en la base de datos, en los de la jornada. Quitar uno de la lista lo quita de la app
//   imagen       las imágenes para compartir: sus formatos, de CARTEL.formatos (el primero es el de entrada), y el pie
export const JUEGOS = {
  activo: true,
  inicio: true,
  titulo: 'Desafíos',
  partidos: 3,
  minutos: 90,
  letra: 'impacto',
  colores: { principal: MARCA.color, acento: MARCA.acento, claro: '#ffffff', noche: '#060a26' },
  bloques: {
    competicion: ['La jornada', ''],
    diario: ['Desafíos diarios', 'Nuevos en {t}'], // {t}: lo que falta para medianoche
    crea: ['Crea y comparte', ''],
  },
  lista: {
    entrenador: { bloque: 'competicion', liga: 'once', nombre: 'El entrenador eres tú', gancho: 'Acierta el once que va a sacar el míster', dura: '2 min', icono: 'pizarra' },
    pronostico: { bloque: 'competicion', liga: 'pronostico', nombre: 'Pronosticador', gancho: 'Resultado, goleadores y lo que va a pasar', dura: '1 min', icono: 'gol' },
    reto: { bloque: 'competicion', liga: 'reto', nombre: 'El reto de la jornada', gancho: 'Cuatro preguntas nuevas para cada partido', dura: '1 min', icono: 'trofeo' },
    quien: { bloque: 'diario', nombre: '¿Quién es el jugador?', gancho: 'Adivínalo con las menos pistas posibles', dura: '1 min', icono: 'duda' },
    cara: { bloque: 'diario', nombre: 'Cara a cara', gancho: 'Dos jugadores y una pregunta', dura: '45 s', icono: 'cambiar' },
  },

  // Lo común de los tres de la jornada, y la clasificación entre jugadores.
  jornada: {
    clasificacion: 'Clasificación',
    general: 'General',
    pestanas: { apuesta: 'Mi apuesta', resultado: 'Resultado', ranking: 'Clasificación' },
    corto: { once: 'Once', pronostico: 'Pronóstico', reto: 'Reto' }, // las columnas de la general
    textos: {
      cierra: 'Cierra el {d} a las {h}', cierraNoche: 'Cierra el {d} a medianoche', cierraCorto: 'Hasta el {d}', cierraYa: 'Cierra en {t}', cerrado: 'Cerrado',
      sinPartido: ['Todavía no hay partido', 'Cuando la RFFM publique el siguiente, podrás apostar aquí.'],
      soloJugadores: 'Aquí apuestan los jugadores. El cuerpo técnico ya sabe quién juega.',
      quien: ['¿Quién eres?', 'Dilo una vez para apostar y salir en la clasificación.', 'Decir quién soy'],
      visto: 'El once del míster ya está en Alineación y, como gestor, puedes verlo. Ya no se puede apostar.',
      noHecha: 'No apostaste en este partido.', pasado: 'Se cerró sin tu apuesta.',
      esperaOnce: 'El resultado sale a la hora del partido, cuando esté puesto el once.', espera: 'El resultado sale con el acta del partido.',
      sinResultado: ['Aún no hay resultados', 'Saldrán aquí después del partido, con lo que ha apostado cada uno.'],
      sinRanking: ['Aún no hay clasificación', 'Empieza con el primer partido en el que alguien apueste.'],
      guardar: 'Guardar apuesta', guardada: 'Apuesta guardada', cambiar: 'Cambiar', apostada: 'Tu apuesta está dentro',
      han: ['Aún no ha apostado nadie', '{n} compañero ya ha apostado', '{n} compañeros ya han apostado'],
      historico: 'Histórico', temporada: 'Temporada',
      todos: 'Lo que apostó cada uno', yo: 'Tú', verTodo: 'Ver entera',
      nota: 'Suman los tres juegos de la jornada. Cada pleno vale 100 puntos.',
      noDisponible: ['Muy pronto', 'La clasificación del equipo se está preparando. Mientras, tienes los desafíos diarios.'],
      inicio: { hacer: 'Apuesta para el próximo partido', nuevo: 'Ya hay resultado', ver: 'Ver' },
      imagen: { titulo: 'Clasificación', reto: '¿Me alcanzas?' },
    },
  },

  // El Pronosticador. Los puntos los pone la base de datos.
  pronostico: {
    sucesos: { descanso: 'Marcamos antes del descanso', banquillo: 'Marca alguien que sale del banquillo', amarillas: 'Nos sacan dos amarillas o más' },
    textos: {
      resultado: '¿Cómo quedamos?', goleadores: '¿Quién marca?', hasta: 'Elige hasta {n}. Es opcional.', sinGoles: 'Con cero goles no hay goleadores.', sucesos: '¿Qué va a pasar?', si: 'Sí', no: 'No',
      real: 'Lo que pasó', exacto: 'Resultado exacto', ganador: 'Acertaste quién ganaba', empate: 'Acertaste el empate', fallo: 'Resultado fallado', nadie: 'Sin goleadores', nosabe: 'No se sabe',
      imagen: { titulo: ['Mi', 'pronóstico'], marcan: 'Marcan', reto: '¿Y tú qué dices?' },
    },
  },

  // El reto de la jornada. Las preguntas de cada partido las elige la base de datos (preparar_reto) con los datos de la temporada.
  //   preguntas   su texto. Las de elegir entre jugadores no llevan `opciones`; en las demás, cómo se lee cada una
  reto: {
    preguntas: {
      goles: { texto: '¿Cuántos goles marcaremos?', opciones: { 0: 'Ninguno', 1: 'Uno', 2: 'Dos', '3+': 'Tres o más' } },
      descanso: { texto: '¿Cómo iremos al descanso?', opciones: { ganando: 'Ganando', empate: 'Empatando', perdiendo: 'Perdiendo' } },
      primer_gol: { texto: '¿Cuándo llegará el primer gol del partido?', opciones: { '1-30': 'Hasta el 30′', '31-60': 'Del 31′ al 60′', '61+': 'Desde el 61′', ninguno: 'Sin goles' } },
      amarillas: { texto: '¿Cuántas amarillas veremos?', opciones: { '0-1': 'Una o ninguna', 2: 'Dos', '3+': 'Tres o más' } },
      cambio: { texto: '¿Cuándo hará el míster el primer cambio?', opciones: { '1-55': 'Hasta el 55′', '56-65': 'Del 56′ al 65′', '66+': 'Desde el 66′' } },
      minutos: { texto: '¿Quién de los cuatro jugará más minutos?' },
      goleador: { texto: '¿Cuál de ellos marcará?' },
      asistencias: { texto: '¿Cuál de ellos dará una asistencia?' },
      valoracion: { texto: '¿Quién tendrá la mejor valoración?' },
    },
    textos: {
      ninguno: 'Ninguno', nosabe: 'Sin dato: no puntúa', era: 'Era: {r}', notas: [[1, 'Pleno'], [.7, 'Casi pleno'], [.5, 'A medias'], [.2, 'Algo es algo'], [0, 'Hoy no era el día']], // desde esa parte de aciertos
      pronto: ['El reto está en camino', 'Sale en cuanto llega el acta del último partido.'],
      imagen: { titulo: ['El reto de', 'la jornada'], mio: 'Mis respuestas', reto: '¿Y las tuyas?' },
    },
  },

  // ¿Quién es el jugador? Se empieza con la primera pista. Pedir otra o fallar descubre la siguiente, y cada una baja los puntos.
  //   puntos   con una sola pista y con todas; entre medias se reparten
  //   pistas   en el orden en que salen, de la más difícil a la que casi lo dice. La que no se sabe de ese jugador, o no dice nada, no sale
  //   compara  en qué se compara cada fallo con el jugador que se busca
  quien: {
    puntos: [100, 10],
    pistas: {
      partidos: 'Partidos jugados', titular: 'De titular', tarjetas: 'Amarillas', minutos: 'Minutos', goles: 'Goles', asistencias: 'Asistencias',
      edad: 'Edad', linea: 'Línea', dorsal: 'Dorsal', puesto: 'Puesto', inicial: 'Empieza por',
    },
    compara: { linea: 'Línea', minutos: 'Minutos', titular: 'Titular', goles: 'Goles' },
    textos: {
      busca: '¿Quién es?', nota: 'La flecha dice si el que buscas tiene más o menos.', pista: 'Otra pista', decir: 'Es {n}',
      bien: ['A la primera', '¡Lo tienes!', 'Por los pelos'], // con una pista, con la mitad o menos y con más
      mal: 'Se te ha escapado',
      imagen: { si: 'Lo adiviné con {n}', no: 'Hoy se me ha escapado', reto: '¿Y tú, con cuántas?' },
    },
  },

  // Cara a cara. Las primeras son fáciles y las últimas, muy igualadas. Nunca hay empate, y una pregunta que no da juego (pocos goles…) no sale.
  //   duelos      preguntas de cada partida
  //   puntos      por acierto
  //   preguntas   cada una: la pregunta, la unidad [uno, varios] y, si hace falta, sinPorteros. Las claves son las de estadisticas(), en js/calculos.js,
  //               y además participa (goles más asistencias) y edad
  //   compara     lo que se enseña de los dos después de contestar
  cara: {
    duelos: 8,
    puntos: 10,
    preguntas: {
      goles: { texto: '¿Quién ha marcado más goles?', unidad: ['gol', 'goles'], sinPorteros: true },
      minutos: { texto: '¿Quién tiene más minutos?', unidad: ['minuto', 'minutos'] },
      participa: { texto: '¿Quién ha participado en más goles?', unidad: ['gol', 'goles'], sinPorteros: true },
      titular: { texto: '¿Quién ha sido más veces titular?', unidad: ['vez', 'veces'] },
      amarillas: { texto: '¿Quién ha visto más amarillas?', unidad: ['amarilla', 'amarillas'] },
      partidos: { texto: '¿Quién ha jugado más partidos?', unidad: ['partido', 'partidos'] },
      asistencias: { texto: '¿Quién ha dado más asistencias?', unidad: ['asistencia', 'asistencias'], sinPorteros: true },
      cero: { texto: '¿Quién tiene más porterías a cero?', unidad: ['portería a cero', 'porterías a cero'] },
      convocatorias: { texto: '¿Quién ha ido más convocado?', unidad: ['convocatoria', 'convocatorias'] },
      edad: { texto: '¿Quién es mayor?', unidad: ['año', 'años'] },
    },
    compara: { partidos: 'Partidos', minutos: 'Minutos', goles: 'Goles' },
    textos: {
      siguiente: 'Siguiente', final: 'Ver resultado',
      notas: [[1, 'Pleno'], [.75, 'Ojo clínico'], [.5, 'Vas por buen camino'], [0, 'Hoy no era el día']], // desde esa parte de aciertos
      imagen: { aciertos: 'aciertos', reto: '¿Me ganas?' },
    },
  },

  // El entrenador eres tú. Los puntos, en la base de datos; las camisetas, las de la convocatoria (CAMISETAS_ONCE).
  entrenador: {
    textos: {
      elige: 'Elige {p}', capitan: 'Elige al capitán para guardar', esperando: 'elige un jugador en la lista', van: '{n} de 11',
      guardar: 'Guardar mi once', guardarCorto: 'Guardar', guardada: 'Once guardado', apostada: 'Tu once está guardado', hecha: 'Ya cuenta para el reto. Puedes cambiarlo hasta el cierre.',
      sinAcabar: 'Llevas {n} de 11. Sin guardar.', sinCapitan: 'Falta el capitán. Sin guardar.', sinGuardar: 'Tu once está completo, pero sin guardar.', empezar: 'Hacer mi once', seguir: 'Seguir con mi once', mister: 'El del míster', faltan: 'Los que te faltaron', conCapitan: ' y el capitán', capitanBien: 'Capitán acertado', capitanMal: 'Capitán fallado', capitanEspera: 'Falta saber quién fue el capitán', deOtro: 'El once de {n}',
      reglas: '{j} puntos por cada titular que aciertes y {c} por el capitán. Se compara con el once del partido.',
      notas: [[90, 'Míster, le quitas el puesto'], [70, 'Tienes ojo de entrenador'], [45, 'Tenéis ideas parecidas'], [0, 'Tú lo ves de otra manera']], // desde esa cantidad de puntos
      imagen: { titulo: ['Mi once'], apuesta: 'Mi apuesta para {r}', coincide: 'He acertado {n} de 11', reto: '¿Cuál es el tuyo?' },
    },
  },

  imagen: { formatos: ['PUBLICACION', 'HISTORIA'], pie: CLUB.corto },
  textos: {
    jugar: 'Jugar', seguir: 'Seguir', ver: 'Ver resultado', otra: 'Jugar otra', compartir: 'Compartir',
    libre: 'Partida libre: no suma puntos.', reto: 'Reto del día',
    racha: 'días seguidos',
    pronto: ['Aún es pronto', 'Los juegos salen de los datos del equipo. Podrás jugar cuando se hayan jugado {n} partidos esta temporada.'],
    menor: CARTEL.textos.menor,
  },
};

// ---- Las camisetas del once ------------------------------------------------------------
// En el campo, cada jugador lleva la camiseta elegida en la convocatoria (INDUMENTARIA), de espaldas y con su dorsal: en azul o en blanco.
// Si ese partido no la tiene, la del último que la tenga; si no hay ninguno, la primera opción.
//   portero        prenda de ROPA para el portero, si la convocatoria no dice la suya
//   oscuro         las que se confunden con el azul del campo de Desafíos: con ellas, el campo se oscurece
//   dorsalPortero  dónde va su número, como en `dorsal` de ROPA: las de portero no se piden con número y no lo traen
export const CAMISETAS_ONCE = { portero: 'PORTERO_ROSA', dorsalPortero: { x: 50, y: 40, alto: 38, color: '#ffffff' }, oscuro: ['PARTIDO'] };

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
// Los cuatro, iguales para todos, porteros incluidos. Salen en este orden en «Participación» y en «Frente al equipo», en su ficha.
// Cada uno: el dato de estadisticas() (js/calculos.js): [en el cromo, en «Participación», en «Frente al equipo», icono de js/ui.js]
export const PARTIDOS_DE = {
  convocatorias: ['Convocado', 'Convocado', 'Partidos convocado', 'disponible'],
  partidos: ['Jugados', 'Jugados', 'Partidos jugados', 'campo'],
  titular: ['Titular', 'Titular', 'Partidos de titular', 'plantilla'],
  cero: ['A cero', 'Porterías a cero', 'Porterías a cero', 'club'],
};
export const PARTIDOS_TITULO = 'Participación';
/** Minutos que hay que jugar para que un partido sin encajar cuente como portería a cero. Lo leen todas las cuentas de la app.
 *  OJO: el aviso al móvil del portero lleva los suyos en supabase/1_base_de_datos.sql (busca «as porteria»). */
export const MINUTOS_A_CERO = 45;
export const PARTIDOS_NOTA = `Porterías a cero: partidos en los que ha jugado al menos ${MINUTOS_A_CERO} minutos y el equipo no encajó.`;

// ---- Los datos del cromo ---------------------------------------------------------------
// Qué datos lleva y en qué orden: de dos en dos, izquierda y derecha. Valen los cuatro de PARTIDOS_DE y además goles, encajados,
// asistencias, minutos y tarjetas. El cromo crece con las filas.
export const CROMO = {
  jugador: ['convocatorias', 'goles', 'partidos', 'asistencias', 'titular', 'cero', 'minutos', 'tarjetas'],
  portero: ['convocatorias', 'encajados', 'partidos', 'asistencias', 'titular', 'cero', 'minutos', 'tarjetas'],
};

// ---- El fondo de los cromos en Plantilla (móvil) ---------------------------------------
// Franjas en diagonal detrás del carrusel, en jugadores y cuerpo técnico. Es un degradado fijo: no descarga nada ni se mueve.
// Los azules siguen a MARCA.color.
export const FONDO_CROMOS = {
  activo: true,                   // con false, el fondo liso de la app
  giro: 24,                       // inclinación de las franjas, en grados
  base: ['#0d1a58', '#0a1236'],   // color entre franjas, arriba y abajo
  apagado: .12,                   // cuánto se oscurecen, de 0 (vivas) a 1 (negro)
  franjas: [                      // [dónde empieza, desde el centro de la pantalla; ancho; color; fuerza de 0 a 1]. De izquierda a derecha, sin pisarse
    [-437, 90, '#2246d8', .55],
    [-327, 34, '#3d6bff', .6],
    [-267, 120, '#1a35a3', .8],
    [-129, 30, MARCA.acento, .92],
    [-91, 16, '#ffffff', .92],
    [-67, 30, '#3d6bff', 1],
    [-19, 120, '#2246d8', .8],
    [123, 18, '#8fb4ff', .55],
    [155, 56, '#1a35a3', .9],
    [229, 26, MARCA.acento, .8],
    [263, 12, '#ffffff', .8],
    [283, 120, '#2246d8', .75],
  ],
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
  amarillas: 5,            // cuántas, en partidos de liga distintos, suponen sanción. Luego se cuentan otras tantas; el total de la temporada sigue sumando
  partidosAmarillas: 1,    // partidos sin jugar al llegar a ellas
  partidosDoble: 1,        // partidos sin jugar por doble amarilla. Esas dos no suman para las cinco (artículo 40.1) ni cambian las que llevaba
  reincidencia: { dobles: 3, partidos: 2 }, // desde la tercera doble amarilla de la temporada
  textos: {
    AMARILLAS: 'Sancionado por {n} amarillas',
    DOBLE: 'Sancionado por doble amarilla',
    ROJA: 'Roja directa: sanción por confirmar', // los partidos los decide el Comité: se apuntan como baja por sanción
    ciclo: '{van} de {n} para un partido de sanción',
    nota: 'Cada {n} en partidos de liga distintos, un partido sin jugar, y se cuentan otras {n}. El total de la temporada sigue sumando. La doble amarilla es otro partido, y sus dos no cuentan para las {n}.',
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

// ---- Inteligencia deportiva ---------------------------------------------------------
/**
 * La pestaña de Datos que solo ven los gestores: el equipo (con el simulador de la clasificación), el vestuario y el ADN.
 * Los cálculos están en js/inteligencia/. Ninguna conclusión sale sin `muestra` partidos ni con una diferencia menor que su umbral.
 */
export const INTELIGENCIA = {
  activa: true,               // con false, la pestaña no sale
  pestana: 'Inteligencia deportiva', pestanaMovil: 'Inteligencia', // en la barra del móvil no cabe entero
  espacios: { // el icono es uno de TRAZOS, en js/ui.js
    equipo: { icono: 'estadisticas', nombre: 'Equipo', titulo: 'El equipo', texto: 'Cómo rendimos y hacia dónde vamos' },
    vestuario: { icono: 'plantilla', nombre: 'Vestuario', titulo: 'El vestuario', texto: 'Compromiso, participación y bajas' },
    adn: { icono: 'adn', nombre: 'ADN', titulo: 'El ADN', texto: 'Qué tipo de equipo somos' },
  },
  muestra: 3,                 // partidos que hacen falta en cada lado para comparar
  ventana: 5,                 // partidos de la media en la evolución
  tendencia: 4,               // partidos que se miran como «los últimos»
  umbralPuntos: 0.35,         // puntos por partido: con menos diferencia, es lo mismo
  cambioMinutos: 20,          // minutos por partido que hay que ganar o perder para salir en las tendencias
  zonaAlta: 5,                // cuántos equipos son la zona alta, y otros tantos la baja
  // Quién pesa más en el equipo: cuánto vale cada parte (suman 100). `prudencia`: con pocos partidos, el efecto en los puntos cuenta menos.
  determinantes: { cuantos: 5, prudencia: 5, pesos: { gol: 30, decisivos: 20, efecto: 20, minutos: 20, solidez: 10 },
    nombres: { gol: 'Goles y asistencias', decisivos: 'Goles que dan puntos', efecto: 'El equipo suma más con él', minutos: 'Minutos', solidez: 'Partidos sin encajar' } },

  // ADN
  tramos: [15, 30, 45, 60, 75, 90], // en qué trozos se parte el partido, por su último minuto
  golesMinimos: 6,            // goles que hacen falta para decir cuándo se marca o se encaja más
  ventajaGoles: 0.6,          // parte de los goles que tiene que juntar un lado para que mande
  identidades: { // sale una, según el puesto en ataque y en defensa y cuándo se marca
    COMPLETO: ['Equipo completo', 'De los que más marcan y de los que menos encajan del grupo.'],
    CERROJO: ['Cerrojo', 'La portería es lo primero: de los que menos encajan del grupo.'],
    VENDAVAL: ['Vendaval', 'Vivimos del gol: de los que más marcan del grupo, aunque atrás se sufra.'],
    FONDISTA: ['Fondistas', 'Equilibrados atrás y arriba, y a más según avanza el partido.'],
    MADRUGADOR: ['Madrugadores', 'Equilibrados atrás y arriba, con el gol en las primeras partes.'],
    EQUILIBRIO: ['Equilibrio', 'Ni ataque ni defensa destacan: el equipo se sostiene en conjunto.'],
    OBRAS: ['En construcción', 'Ataque y defensa aún están por debajo del grupo. Hay margen para crecer.'],
  },

  // Simulador de la clasificación. Nada de lo que se toca se guarda.
  simulador: {
    titulo: 'Simulador de clasificación', texto: 'Pon resultados a las próximas jornadas y mira cómo se mueve la tabla.',
    boton: 'Iniciar',
    aviso: 'Es un juego: no se guarda nada y nadie más lo ve.',
    partidas: 2000,           // finales de liga que se imaginan para calcular dónde acabaríamos
    prudencia: 6,             // partidos «normales» que se suman a cada equipo: más alto, menos se fía de los resultados de ahora
    topeGoles: 9,
    victoria: [1, 0], empate: [1, 1], // el marcador al tocar un escudo o el empate; luego se cambia
    metas: [[1, 'Primeros'], [5, 'Entre los 5 primeros'], [8, 'En la mitad de arriba']],
  },

  // El vestuario
  vestuario: {
    entrenos: 8,              // entrenos que se miran como «ahora», y los otros tantos de antes para comparar
    partidos: 5,              // partidos que se miran como «ahora»
    minimoEntrenos: 4,        // con menos no se saca ninguna conclusión
    constante: 0.75,          // desde qué parte de los entrenos se es constante
    cambio: 0.2,              // cuánto tiene que cambiar la asistencia de uno para decir que sube o baja
    faltasSeguidas: 3,        // entrenos seguidos sin venir (sin lesión ni enfermedad) que avisan
    minutos: 0.5,             // parte de los minutos posibles desde la que se juega mucho
    pesos: { entrenos: 35, partidos: 20, regularidad: 20, participacion: 15, puntualidad: 10 }, // el índice de cohesión y compromiso
    nombres: { entrenos: 'Vienen a entrenar', partidos: 'Disponibles para los partidos', regularidad: 'Constantes', participacion: 'Tienen minutos', puntualidad: 'Llegan a su hora' },
    explica: {
      entrenos: 'Media de asistencia de la plantilla. Las lesiones y las enfermedades no restan.',
      partidos: 'Quién ha podido estar en los últimos partidos, sin contar lesiones, enfermedades ni sanciones.',
      regularidad: 'Jugadores que vienen al menos a tres de cada cuatro entrenos.',
      participacion: 'Jugadores que han tenido minutos en los últimos partidos.',
      puntualidad: 'Veces que se llega a la hora, de todas las que se viene.',
    },
    niveles: [[80, 'Vestuario muy unido'], [65, 'Buen compromiso'], [50, 'Hay margen de mejora'], [0, 'Hace falta hablarlo']], // desde qué índice
  },
};

// ---- La previa del rival ------------------------------------------------------------
// El botón «Previa» de un partido de liga por jugar: js/vistas/previa.js, y su PDF en js/previa/hoja.js.
// Cuántos partidos hacen falta para opinar, los tramos y los tercios del grupo son los de INTELIGENCIA.
// De cuántos rivales se leen las actas se decide en supabase/functions/sync-rffm (RIVALES).
export const PREVIA = {
  activa: true,               // con false, el botón no sale
  jugadores: true,            // con false, el botón solo les sale a los gestores (las actas de los rivales las sigue pudiendo leer cualquiera)
  boton: 'Previa', entrada: 'Cómo llega el rival y dónde hacerle daño', textoBoton: 'Previa: cómo llega el rival y dónde hacerle daño',
  ultimos: 5,                 // partidos que se miran como «los últimos»
  claves: 4,                  // cuántas salen, como mucho, en cada lista
  relleno: 3,                 // si salen menos, se completa con lo que tiene por debajo (o por encima) de la mitad del grupo, dicho así
  goleadores: 5,              // cuántos goleadores salen
  desvios: 2,                 // cuánto tiene que destacar un tramo sobre los demás para decirlo: más alto, más prudente
  mitad: { dano: 'En la mitad de abajo del grupo', cuidado: 'En la mitad de arriba del grupo' },
  goleador: { goles: 4, parte: 0.3 }, // desde cuántos goles, y desde qué parte de los del equipo, uno es un peligro aparte
  ventaja: { partidos: 4, seguro: 2.25, escapa: 1.25, remonta: 1.3, hundido: 0.5 }, // puntos por partido al marcar primero y al encajar primero
  expulsiones: 3,             // partidos acabados con uno menos desde los que se dice
  fijo: 0.8,                  // en qué parte de los últimos partidos tiene que ser titular uno para llamarle fijo
  penaltis: 3,                // goles de penalti desde los que se avisa
  cambios: { cortes: [46, 60, 75], entran: 5, goles: 3 }, // en qué minutos se parten los cambios, cuántos suplentes salen y desde cuántos goles del banquillo se avisa
  // Resultados inusuales: puestos de diferencia para que ganar o perder sea raro (y cuántos más si empató), jornadas desde las que vale la
  // clasificación de ese momento, y cuánto se tiene que salir de lo suyo una goleada (desvíos y goles de diferencia). `salen`: cuántos, como mucho.
  raros: { puestos: 5, empate: 2, jornadas: 3, desvios: 2, goles: 4, salen: 5 },
  planes: 4,                  // cuántas ideas salen en el planteamiento
  titulos: { dano: 'Dónde hacerle daño', cuidado: 'Con qué tener cuidado', plan: 'Cómo plantear el partido', detalle: 'Al detalle' },
  // Qué se propone según lo que sale en los datos. Debajo va siempre el dato. {nombre}: el jugador o los minutos.
  plan: {
    primerGol: 'Buscad el primer gol', noEncajar: 'Que no marque primero', insiste: 'Si marca antes, insistid', noRelajarse: 'No os relajéis con ventaja',
    encajaInicio: 'Salid a por él desde el principio', encajaDescanso: 'Apretad al volver del descanso', encajaFinal: 'Guardad piernas para el final', encajaTramo: 'Apretad {nombre}',
    marcaInicio: 'Entrad concentrados', marcaDescanso: 'Atentos al volver del descanso', marcaFinal: 'Cerrad bien el final', marcaTramo: 'Atentos {nombre}',
    goleador: 'Vigilad a {nombre}', junta: 'Juntad las líneas', paciencia: 'Tened paciencia', ataca: 'Atacad sin miedo', cierra: 'No lo dejéis para el final', aguanta: 'Llegad vivos al final',
    calma: 'Jugad con calma', banquillo: 'Cuidado con sus cambios', penaltis: 'Cuidado dentro del área', bajas: 'Aprovechad sus bajas',
  },
  espera: 8,                  // segundos que se esperan las actas del rival antes de abrir la previa solo con los resultados
  // Los sancionados del rival (js/previa/sanciones.js). La RFFM no publica las resoluciones del Comité: salen de las tarjetas de sus actas.
  sanciones: {
    rojaPartidos: 4,          // tras una roja directa, en cuántos partidos se le da por dudoso si no ha vuelto a jugar
    titulo: 'Sancionados', nadie: 'Nadie, con las tarjetas de sus {n} actas.', nadieFaltan: 'Nadie en las {n} actas leídas, de {total}.', sinActas: 'No se puede saber: aún no se han leído sus actas.',
    grupos: { seguros: 'No pueden jugar', posibles: 'Sin confirmar', antes: 'Cumplen antes y llegan', alLimite: 'A una amarilla' },
    textos: {
      amarillas: '{n} amarillas: {jornadas}', doble: 'Doble amarilla en la {jornada}', reincide: '{n}.ª doble amarilla, en la {jornada}: {partidos} partidos',
      roja: 'Roja directa en la {jornada}. Los partidos los decide el Comité', rojaSigue: 'Roja directa en la {jornada} y no ha vuelto a jugar. No se sabe cuántos partidos le han puesto',
      quizaActa: 'Lleva {n} amarillas y hay actas sin leer ({actas}). Si vio otra ahí, no puede jugar', quizaCumplida: '{motivo}. Hay actas sin leer ({actas}): puede que ya lo haya cumplido',
      quizaCuenta: '{motivo}. La cuenta no está clara: tiene una expulsión de por medio',
    },
    cumple: '{motivo}. Cumple el {dia} contra {rival}',
    limite: 'Con otra amarilla contra nosotros se pierden el siguiente.', limiteAntes: 'Si ven otra el {dia} contra {rival}, no juegan con nosotros.',
    previos: 'Antes de nuestro partido juega contra {lista}: puede haber más sancionados.', faltan: ['Falta el acta de la {actas}: sus tarjetas no están contadas.', 'Faltan las actas de la {actas}: sus tarjetas no están contadas.'],
    fuente: 'Calculado con las tarjetas de {n} de sus actas y el reglamento de la RFFM, que no publica las decisiones del Comité.',
    nota: 'Cinco amarillas en partidos distintos son un partido sin jugar, y una doble amarilla, otro. Las dos de la doble no suman para las cinco. Los partidos de una roja directa los decide el Comité, y su decisión puede cambiar cualquiera de estos datos.',
  },
  // El sistema sale del acta tal cual, y casi siempre es el mismo: se enseña aparte y nunca como un hecho. {dibujo}, {n} y {de}: cuál y en cuántas de las últimas actas.
  dibujo: { texto: 'Dibujo que figura en el acta: {dibujo}, en {n} de las últimas {de}.', nota: 'Es orientativo: la RFFM no dice en qué posición juega cada uno.', corto: 'Dibujo que figura en el acta: {dibujo} (orientativo)' },
  tarda: 'Sus actas están tardando en llegar. Lo demás ya se puede ver.',
  sin: { dano: 'Con los datos de ahora no se le ve un punto débil claro.', cuidado: 'Con los datos de ahora no destaca en nada sobre el resto del grupo.' },
  // Qué se dice de él según su puesto en el grupo: [si está en el primer tercio, si está en el último].
  facetas: {
    ataque: ['Marca mucho', 'Le cuesta marcar'], defensa: ['Encaja poco', 'Encaja mucho'],
    casa: ['Fuerte en su campo', 'Flojo en su campo'], fuera: ['Fuerte fuera de casa', 'Flojo fuera de casa'],
    cero: ['Deja muchas veces la portería a cero', 'Casi siempre encaja'], seco: ['Marca casi siempre', 'Se queda muchas veces sin marcar'],
    alta: ['Crece contra los de arriba', 'Sufre contra los de arriba'], resto: ['Fiable contra los que no están arriba', 'Se deja puntos con los que no están arriba'],
    igualados: ['Saca adelante los partidos igualados', 'Se le escapan los partidos igualados'], forma: ['Llega en buen momento', 'Llega en mal momento'],
  },
  identidades: { // la frase de la cabecera, según su puesto en ataque y en defensa y cuándo marca
    COMPLETO: 'De los mejores del grupo, atrás y arriba', CERROJO: 'Cuesta hacerle un gol', VENDAVAL: 'Su fuerte es el ataque',
    FONDISTA: 'Va a más según avanza el partido', MADRUGADOR: 'Hace daño en las primeras partes', EQUILIBRIO: 'Un rival equilibrado', OBRAS: 'Sufre atrás y le cuesta marcar',
  },
};

// ---- Valorar a los jugadores -----------------------------------------------------
/**
 * Tras un partido, cada convocado valora a unos compañeros y el cuerpo técnico a los que quiera. Los resultados solo los ven los gestores.
 * A cuántos valora cada uno, cuántas notas hacen falta para enseñar una media, cuánto dura abierta y qué criterios hay lo decide la base de datos: valorar_reglas(), en supabase/1_base_de_datos.sql. Un criterio nuevo se añade allí y aquí.
 */
export const VALORACIONES = {
  activa: true,
  pestana: 'Rendimiento', // su pestaña en Datos, en el móvil y en el ordenador
  escala: ['Muy flojo', 'Flojo', 'Normal', 'Bien', 'Muy bien'], // del 1 al 5
  // Cada criterio: [nombre, qué se pregunta, nombre corto para las tablas]
  criterios: {
    defensa: ['Defensa', 'Marcas, robos y ayudas'],
    ataque: ['Ataque', 'Desmarques, pases y ocasiones'],
    decisiones: ['Decisiones', 'Elegir bien con y sin balón', 'Decis.'],
    esfuerzo: ['Esfuerzo', 'Correr, volver y no rendirse'],
    actitud: ['Actitud', 'Ánimo y respeto con el equipo'],
    paradas: ['Paradas', 'Reflejos y colocación'],
    aereo: ['Juego aéreo', 'Salidas y balones altos', 'Aéreo'],
    pie: ['Juego con el pie', 'Pases y salida de balón', 'Pie'],
  },
  // {rival}, {cuando}, {n}: el rival, hasta cuándo y cuántos compañeros.
  tarjeta: { titulo: 'Valora a tus compañeros', texto: 'Contra {rival} · {cuando}', boton: 'Valorar' },
  staff: { titulo: 'Valora el partido', ficha: 'Lo que opinan el vestuario y el cuerpo técnico' }, // la misma tarjeta, para el cuerpo técnico, y el acceso desde la ficha de un jugador
  privacidad: [
    ['ojo', 'Lo ven solo los gestores del equipo', 'La media de cada jugador. Los demás no ven ninguna, ni siquiera la suya.'],
    ['candado', 'Sin tu nombre', 'La app guarda que has valorado, pero no qué nota has puesto a cada uno.'],
    ['hecho', 'No se puede cambiar', 'Como no se guarda quién puso cada nota, al enviarlas ya son definitivas.'],
  ],
  entrada: 'Te han tocado {n} compañeros. Piensa solo en este partido. Si no has visto algo, déjalo en blanco.',
  gracias: ['Gracias', 'Tus notas ya cuentan en la media.'],
  dias: 10, // la app pregunta si hay algo que valorar solo a quien ha estado convocado en estos días
  cambia: 0.5, // cuánto tiene que variar la nota de los últimos partidos para decir que sube o baja
  curva: 12, // cuántos partidos caben en la gráfica de cada jugador
  ultimos: 3,  // cuántos partidos son «los últimos»
};

// ---- Orden de las listas ----------------------------------------------------------
/** En qué orden salen los jugadores en todas las listas que no tienen uno propio (puestos, deudas, fechas, llegada…). Son las claves de DEMARCACION, en js/calculos.js. */
export const ORDEN_POSICIONES = ['POR', 'LD', 'DCD', 'DFC', 'DCI', 'LI', 'MD', 'MCD', 'MC', 'MI', 'MPA', 'ED', 'EI', 'DC'];

// ---- Música del vestuario -----------------------------------------------------------
// La lista que hacen los jugadores (Club > Música). La app no reproduce música: se escucha en Spotify.
// Se pasa a Spotify a mano (los gestores, con «Pasar a Spotify») o sola, si se conecta una cuenta.
//
// PARA CONECTARLA CON SPOTIFY hace falta una cuenta PREMIUM: con una gratuita, Spotify no lo permite. Solo se conecta esa; los
// jugadores no necesitan cuenta. Los pasos:
//   1. En https://developer.spotify.com/dashboard, con esa cuenta, crea una app con esta Redirect URI (tu dirección de Supabase):
//        https://<tu proyecto>.supabase.co/functions/v1/musica
//   2. En Spotify, crea la lista con esa cuenta y copia su enlace en `lista`, aquí abajo.
//   3. En Supabase, Edge Functions > Secrets: SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET y SPOTIFY_LISTA (el código que va en el
//      enlace entre /playlist/ y el ?). NUNCA los pongas aquí: este fichero es público.
//   4. Despliega la función supabase/functions/musica con «Verify JWT» desactivado.
//   5. Pon `spotify.activo: true`, publica y, con la cuenta del superusuario, toca «Conectar con Spotify» en Club > Música.
// Spotify da el permiso para 180 días. La app avisa a los gestores cuando va a caducar y se renueva con el mismo botón.
// PARA CAMBIAR DE LISTA: crea otra con la misma cuenta, cambia el secreto SPOTIFY_LISTA en Supabase y `lista`, aquí abajo, y
// publica. Las canciones de la app pasan solas a la nueva. La anterior se queda como estaba: bórrala en Spotify si no la quieres.
export const MUSICA = {
  activo: true,       // false: sin la pestaña Música
  maximo: 3,          // canciones por jugador y por gestor. Si lo cambias, cambia también canciones_max() en supabase/1_base_de_datos.sql
  lista: 'https://open.spotify.com/playlist/4TkReNEbXrNvNb8cArEtzU', // enlace de la lista en Spotify (https://open.spotify.com/playlist/…). Vacío: sin el botón de abrirla
  spotify: {
    activo: true,     // la app lleva las canciones a la lista ella sola, tras los pasos de arriba. Mientras no esté conectada, o con false, se pasan a mano
    avisarDias: 15,   // cuántos días antes de caducar el permiso se avisa a los gestores
  },
  textos: {
    pestana: 'Música',
    titulo: 'La lista del vestuario',
    abrir: 'Abrir la lista en Spotify',
    quien: 'Para poner tus canciones en la lista del vestuario.',
    vacia: ['Dale al play', 'La lista está vacía. Pon la primera canción.'],
    leyendo: ['Un momento', 'Buscando las canciones…'],
    sinLeer: ['Sin la lista', 'No se han podido leer las canciones. Comprueba la conexión.'],
    // Quien no puede poner canciones ve por qué: [título, qué hacer, botón]. {n}: cuántas le tocan.
    sinNombre: ['Dinos quién eres', 'Elige tu nombre y podrás poner tus {n} canciones.', 'Elegir mi nombre'],
    tecnico: ['Solo jugadores y gestores', 'Si eres gestor, entra con tu correo y pon tus {n} canciones.', 'Entrar con mi correo'],
  },
};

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
