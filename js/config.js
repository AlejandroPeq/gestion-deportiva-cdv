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
