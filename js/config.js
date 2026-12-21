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

// ---- Ropa del club (sección Club > Ropa) ------------------------------------------
// Las prendas que se pueden pedir, en el orden en que salen al crear una. Para otro equipo, cambia esta
// lista: el código (la clave) va en la base de datos, así que no lo cambies si ya hay pedidos con él.
//   texto    el nombre que se propone al crear la prenda
//   parte    qué talla lleva: 'superior', 'inferior' o 'unica'
//   dibujo   la silueta que se dibuja si no hay foto: PARTIDO (la equipación de abajo), PANTALON_AZUL y
//            PANTALON_BLANCO (los de partido), MEDIAS_AZUL, MEDIAS_ROJAS, CAMISETA, POLO,
//            PANTALON, MEDIAS, CHANDAL, SUDADERA, CHAQUETA, ABRIGO, MOCHILA, BOLSA u OTRA
//   imagen   opcional: foto de la prenda por delante, PNG sin fondo, en resources/ropa/ (por ejemplo
//            'resources/ropa/camiseta-partido.png'). Si está, se usa la foto en lugar del dibujo.
//   espalda  opcional: foto por detrás, sin dorsal. Encima se pone el dorsal de cada jugador, con su
//            posición y su color en `dorsal` (en % de la foto): { x: 50, y: 52, alto: 38, color: '#ff3d45' }
export const ROPA = {
  prendas: {
    PARTIDO: { texto: 'Camiseta Partido Azul', parte: 'superior', dibujo: 'PARTIDO' },
    PANTALON_AZUL: { texto: 'Pantalón Azul Partido', parte: 'inferior', dibujo: 'PANTALON_AZUL' },
    PANTALON_BLANCO: { texto: 'Pantalón Blanco Partido', parte: 'inferior', dibujo: 'PANTALON_BLANCO' },
    CAMISETA: { texto: 'Camiseta', parte: 'superior', dibujo: 'CAMISETA' },
    MEDIAS_AZUL: { texto: 'Medias Azul', parte: 'inferior', dibujo: 'MEDIAS_AZUL' },
    MEDIAS_ROJAS: { texto: 'Medias Rojas', parte: 'inferior', dibujo: 'MEDIAS_ROJAS' },
    CHANDAL: { texto: 'Chándal', parte: 'superior', dibujo: 'CHANDAL' },
    SUDADERA: { texto: 'Sudadera', parte: 'superior', dibujo: 'SUDADERA' },
    CHAQUETA: { texto: 'Chaqueta', parte: 'superior', dibujo: 'CHAQUETA' },
    ABRIGO: { texto: 'Abrigo', parte: 'superior', dibujo: 'ABRIGO' },
    MOCHILA: { texto: 'Mochila', parte: 'unica', dibujo: 'MOCHILA' },
    BOLSA: { texto: 'Bolsa', parte: 'unica', dibujo: 'BOLSA' },
    OTRA: { texto: 'Otra', parte: 'unica', dibujo: 'OTRA' },
  },
  // La camiseta de partido azul dibujada (dibujo PARTIDO), copiada de la equipación: colores, el nombre del
  // pecho, la marca y las líneas del patrocinador. Deja marca o patrocinador vacíos si no llevan.
  equipacion: {
    azul: ['#2d5be0', '#1d3c9f'], rojo: '#ff3d45',
    pecho: 'Vallecas',
    marca: 'MERCURY',
    patrocinador: ['VK', 'Aquí se peca', 'BAR RESTAURANTE'],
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
