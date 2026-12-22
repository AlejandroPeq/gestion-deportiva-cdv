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
// Las imágenes de este club salen de herramientas/dibujar-ropa.mjs. Otro equipo puede poner sus fotos.
export const ROPA = {
  prendas: {
    PARTIDO: { texto: 'Camiseta Partido Azul', parte: 'superior', imagen: 'resources/ropa/camiseta-partido-azul.svg',
      espalda: 'resources/ropa/camiseta-partido-azul-espalda.svg', dorsal: { x: 50, y: 38.5, alto: 40.5, color: '#ff3d45', escudo: true } },
    PANTALON_AZUL: { texto: 'Pantalón Azul Partido', parte: 'inferior', imagen: 'resources/ropa/pantalon-azul-partido.svg' },
    PANTALON_BLANCO: { texto: 'Pantalón Blanco Partido', parte: 'inferior', imagen: 'resources/ropa/pantalon-blanco-partido.svg' },
    CAMISETA: { texto: 'Camiseta', parte: 'superior', imagen: 'resources/ropa/camiseta.svg',
      espalda: 'resources/ropa/camiseta-espalda.svg', dorsal: { x: 50, y: 38, alto: 38, color: '#ffffff', borde: '#111a40' } },
    MEDIAS_AZUL: { texto: 'Medias Azul', parte: 'inferior', imagen: 'resources/ropa/medias-azul.svg' },
    MEDIAS_ROJAS: { texto: 'Medias Rojas', parte: 'inferior', imagen: 'resources/ropa/medias-rojas.svg' },
    CHANDAL: { texto: 'Chándal', parte: 'superior', imagen: 'resources/ropa/chandal.svg' },
    SUDADERA: { texto: 'Sudadera', parte: 'superior', imagen: 'resources/ropa/sudadera.svg', espalda: 'resources/ropa/sudadera-espalda.svg' },
    CHAQUETA: { texto: 'Chaqueta', parte: 'superior', imagen: 'resources/ropa/chaqueta.svg' },
    ABRIGO: { texto: 'Abrigo', parte: 'superior', imagen: 'resources/ropa/abrigo.svg', espalda: 'resources/ropa/abrigo-espalda.svg' },
    MOCHILA: { texto: 'Mochila', parte: 'unica', imagen: 'resources/ropa/mochila.svg' },
    BOLSA: { texto: 'Bolsa', parte: 'unica', imagen: 'resources/ropa/bolsa.svg' },
    OTRA: { texto: 'Otra', parte: 'unica', imagen: 'resources/ropa/otra.svg' },
  },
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

// ---- Fotos de los partidos (Partidos > Fotos) ---------------------------------------
// Quién las ve no se cambia aquí: lo decide fotos_partidos(), en supabase/1_base_de_datos.sql.
export const FOTOS = {
  porTanda: 30,    // cuántas se pueden elegir de una vez; con muchas más, un móvil modesto se queda sin memoria
  grande: 1600,    // píxeles del lado mayor de la foto a pantalla completa
  mini: 640,       // y de su copia para los mosaicos
  calidad: .8,     // de 0 a 1: más calidad, más peso y menos fotos en el espacio de Supabase
  enPartido: 7,    // cuántas se ven dentro del partido antes del «+N»
  enAlbum: 6,      // y en cada álbum de la galería, además de la portada
  textos: {
    titulo: 'Fotos', // el de la galería y el de su pestaña
    permiso: 'Las ven los jugadores identificados y los gestores. Si sale algún menor, asegúrate de tener permiso de su familia.', // al subir
    sinIdentificar: ['Solo para el equipo', 'Di quién eres y verás las fotos de todos los partidos.'],
    vacia: ['Aún no hay fotos', 'Aparecerán aquí en cuanto los gestores suban las primeras.'],
    vaciaGestor: ['Aún no hay fotos', 'Entra en un partido ya empezado y toca «Fotos» para subir las primeras.'],
  },
};

// ---- Temporada y partidos ----------------------------------------------------
/** Mes en que empieza la temporada (7 = julio). */
export const MES_INICIO_TEMPORADA = 7;
/** Horas desde el inicio en que un partido sigue siendo el actual en la portada de Inicio. */
export const HORAS_PARTIDO = 3;
/** Días antes del partido en que la app empieza a pedir a cada jugador si puede ir. */
export const DIAS_DISPONIBILIDAD = 7;
/** Formación con la que se abre el campo en Alineación: 4-4-2, 4-3-3, 4-2-3-1, 3-5-2 o 5-3-2. */
export const FORMACION = '4-4-2';

// ---- Cómo llegar ---------------------------------------------------------------
/** Cómo se calcula la ruta en Google Maps: driving (coche), transit (transporte público), walking o bicycling. */
export const MODO_VIAJE = 'driving';

// ---- RFFM --------------------------------------------------------------------------
/** Cuándo se consulta la RFFM. Es solo el texto de la ayuda: el horario real está en la base de datos (cron, en supabase/1_base_de_datos.sql). */
export const HORARIO_RFFM = 'Domingo a las 23:00 y lunes a las 9:00';

// ---- Conexión con Supabase -----------------------------------------------------
// La clave "publishable" es pública por diseño: los permisos de escritura los controla la
// base de datos (RLS + tabla editores). Aquí no debe ir nunca la clave service_role.
// La dirección está repetida en index.html (dos veces, en <head>): cámbiala también ahí.
export const SUPABASE_URL = 'https://xvljdztcblnzybglrvpm.supabase.co';
export const SUPABASE_CLAVE = 'sb_publishable_DqEur7lccbwwQi7-HQi4Yw_a6mKLYJn';
