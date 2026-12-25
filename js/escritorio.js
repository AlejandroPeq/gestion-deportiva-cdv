// Ordenador y tablet. El aspecto está en css/escritorio.css y css/mesa.css, que solo actúan a partir de
// 744 px de ancho y 500 de alto: así un móvil tumbado sigue con lo suyo. Son las mismas medidas que en
// index.html: si cambia una, cambian todas.
// Las pantallas que en grande se organizan de otra manera (tablas, lista con su detalle, panel de inicio)
// tienen su versión en js/escritorio/. El móvil no las descarga: js/app.js las pide solo si hay sitio.
const grande = matchMedia('(min-width: 744px) and (min-height: 500px)'), ancha = matchMedia('(min-width: 1000px) and (min-height: 500px)');

/** Ordenador o tablet, en cualquier posición. En el móvil, nunca. */
export const escritorio = () => grande.matches;
/** Hay sitio para dos columnas de trabajo: ordenador o tablet en horizontal. */
export const amplia = () => ancha.matches;

// Al girar la tablet o estirar la ventana, js/app.js vuelve a pintar.
for (const m of [grande, ancha]) m.addEventListener('change', () => dispatchEvent(new Event('cdv:pantalla')));

/** Pantalla (la misma clave que <body data-vista>) -> su versión para pantallas grandes. */
const GRANDES = {
  inicio: () => import('./escritorio/inicio.js'),
  plantilla: () => import('./escritorio/plantilla.js'),
  'plantilla-tecnicos': () => import('./escritorio/tecnicos.js'),
  multas: () => import('./escritorio/multas.js'),
  'multas-historial': () => import('./escritorio/multas.js'),
  cuotas: () => import('./escritorio/cuotas.js'),
  partidos: () => import('./escritorio/partidos.js'),
  'partidos-resultados': () => import('./escritorio/partidos.js'),
  partido: () => import('./escritorio/partido.js'),
  // En el móvil son pestañas del partido; aquí se ve todo a la vez.
  'partido-previa': () => import('./escritorio/partido.js'),
  'partido-asistencia': () => import('./escritorio/partido.js'),
  'partido-resumen': () => import('./escritorio/partido.js'),
  clasificacion: () => import('./escritorio/clasificacion.js'),
  eventos: () => import('./escritorio/eventos.js'),
  evento: () => import('./escritorio/evento.js'),
  'partido-disponibilidad': () => import('./escritorio/disponibilidad.js'),
  'estadisticas-valoraciones': () => import('./escritorio/valoraciones.js'),
  'estadisticas-valoraciones-jugador': () => import('./escritorio/valoraciones.js'),
  'estadisticas-valoraciones-partido': () => import('./escritorio/valoraciones.js'),
  disponibilidad: () => import('./escritorio/disponibilidad.js'),
};
/**
 * La vista que toca: la del móvil o, si hay sitio y la tiene, la de pantallas grandes. Cada versión exporta
 * una función que recibe la vista del móvil y devuelve solo lo que cambia (pintar, montar, acciones...).
 */
export async function aSuMedida(clave, base) {
  if (!escritorio() || !GRANDES[clave]) return base;
  const [{ accionesTabla }, { default: suya }] = await Promise.all([import('./escritorio/piezas.js'), GRANDES[clave]()]);
  const v = suya(base);
  return { ...base, ...v, acciones: { ...accionesTabla, ...base.acciones, ...v.acciones } };
}
/** Con la app ya abierta, las demás se traen de fondo. Las valoraciones no: casi nadie las ve. */
export const precargar = () => { if (escritorio()) Object.entries(GRANDES).forEach(([k, f]) => !k.includes('valoraciones') && f().catch(() => {})); };
