// Ordenador y tablet. El aspecto está en css/escritorio.css, que solo actúa a partir de 744 px
// de ancho y 500 de alto: así un móvil tumbado sigue con lo suyo. Aquí,
// lo que además cambia de contenido: con sitio de sobra, Inicio, la convocatoria, la alineación y el
// entreno enseñan a la vez cosas que en el móvil van en otra pantalla o en otra pestaña.
// Son las mismas medidas que en index.html y css/escritorio.css: si cambia una, cambian todas.
const grande = matchMedia('(min-width: 744px) and (min-height: 500px)'), ancha = matchMedia('(min-width: 1000px) and (min-height: 500px)');

/** Ordenador o tablet, en cualquier posición. En el móvil, nunca. */
export const escritorio = () => grande.matches;
/** Hay sitio para dos columnas de trabajo: ordenador o tablet en horizontal. */
export const amplia = () => ancha.matches;

// Al girar la tablet o estirar la ventana, js/app.js vuelve a pintar.
for (const m of [grande, ancha]) m.addEventListener('change', () => dispatchEvent(new Event('cdv:pantalla')));
