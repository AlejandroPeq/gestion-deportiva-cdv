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
/** Cuándo se consulta la RFFM. Es solo el texto de la ayuda: el horario real está en supabase/03_sincronizacion_rffm.sql. */
export const HORARIO_RFFM = 'Domingo a las 23:00 y lunes a las 9:00';

// ---- Conexión con Supabase -----------------------------------------------------
// La clave "publishable" es pública por diseño: los permisos de escritura los controla la
// base de datos (RLS + tabla editores). Aquí no debe ir nunca la clave service_role.
export const SUPABASE_URL = 'https://xvljdztcblnzybglrvpm.supabase.co';
export const SUPABASE_CLAVE = 'sb_publishable_DqEur7lccbwwQi7-HQi4Yw_a6mKLYJn';
export const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';
