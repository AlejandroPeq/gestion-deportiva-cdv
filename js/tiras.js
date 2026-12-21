// Selectores de opciones (pestañas de un bloque, filtros, formas de ver): la opción pulsada queda a la
// vista y su marca se desliza hasta ella con el mismo muelle que el menú de abajo.
//
// Vale para cualquier selector de TIRAS sin hacer nada en cada vista. La marca es el ::before de la opción
// elegida (css/app.css), así que siempre está en su sitio; aquí solo se anima desde la anterior.
//   - Si la vista se repinta, js/app.js llama a medirTiras antes y a colocarTiras después.
//   - Si solo cambia aria-pressed, aria-selected o un radio, se detecta aquí.

const TIRAS = '.fichas, .partidos-vista, .segmentos, .en-guia-tabs, .dt-caras';
const MUELLE = { duration: 420, easing: 'cubic-bezier(.3, 1.2, .4, 1)' }; // como ::view-transition-group(seccion)
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

const elegida = t => t.querySelector(':scope > .dos') // en las caras de Datos, la última que se ha tocado
  ?? t.querySelector(':scope > :is([aria-pressed=true], [aria-selected=true])') ?? t.querySelector(':scope > :has(:checked)');
const valor = b => b && (b.dataset.valor ?? b.textContent);
const medir = b => b && { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight };

const enCamino = new WeakMap(); // tira -> cuándo empezó a desplazarse, por si se repinta a la mitad

/** Centra la opción elegida, si la tira no cabe entera. */
function centrar(t, suave) {
  const b = elegida(t);
  if (!b || t.scrollWidth <= t.clientWidth) return;
  if (suave) enCamino.set(t, performance.now());
  const a = b.getBoundingClientRect(), c = t.getBoundingClientRect();
  t.scrollTo({ left: t.scrollLeft + a.left - c.left - (c.width - a.width) / 2, behavior: suave && !quieto.matches ? 'smooth' : 'instant' });
}
/** Desliza la marca desde donde estaba (`de`, medida con `medir`) hasta la opción elegida. */
function deslizar(t, de) {
  const b = elegida(t), a = medir(b);
  if (!de?.w || !a?.w || quieto.matches || t.matches('.dt-caras')) return;
  b.animate([{ transform: `translate(${de.x - a.x}px, ${de.y - a.y}px)`, width: `${de.w}px`, height: `${de.h}px` },
    { transform: 'none', width: `${a.w}px`, height: `${a.h}px` }], { ...MUELLE, pseudoElement: '::before' });
}

/** Cada tira con su clave: el nombre accesible y, si se repite, su orden. */
function conClave(caja) {
  const veces = new Map();
  return [...caja.querySelectorAll(TIRAS)].map(t => {
    const k = `${t.classList[0]}|${t.getAttribute('aria-label')}`, n = veces.get(k) ?? 0;
    veces.set(k, n + 1);
    return [`${k}|${n}`, t];
  });
}
/** Cómo están las tiras antes de repintar. */
export const medirTiras = caja => new Map(conClave(caja).map(([k, t]) => {
  const b = elegida(t);
  return [k, { izq: t.scrollLeft, v: valor(b), de: medir(b), sigue: performance.now() - enCamino.get(t) < 700 }];
}));
/** Tras repintar, cada tira sigue donde estaba y, si ha cambiado la opción, va hasta ella. */
export function colocarTiras(caja, antes = new Map()) {
  for (const [k, t] of conClave(caja)) {
    const a = antes.get(k);
    if (!a) { centrar(t); continue; }
    t.scrollTo({ left: a.izq, behavior: 'instant' });
    const cambia = a.v !== valor(elegida(t));
    if (cambia) deslizar(t, a.de);
    if (cambia || a.sigue) centrar(t, true);
  }
}

// Cambios sin repintar: el observador avisa antes de que se dibuje el fotograma.
new MutationObserver(cambios => {
  const tiras = new Map(); // tira -> opción que deja de estar elegida
  for (const { target: b, attributeName: n, oldValue } of cambios) {
    const t = b.parentElement;
    if (oldValue === b.getAttribute(n) || !t?.matches(TIRAS)) continue;
    if (oldValue === 'true') tiras.set(t, b); else if (!tiras.has(t)) tiras.set(t, null);
  }
  for (const [t, b] of tiras) { deslizar(t, medir(b)); centrar(t, true); }
}).observe(document.documentElement, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['aria-pressed', 'aria-selected'] });

// Los radios no dicen cuál estaba elegido antes: se recuerda el último de cada tira.
const ultimos = new WeakMap();
document.addEventListener('change', e => {
  const t = e.target.type === 'radio' && e.target.closest(TIRAS);
  if (!t) return;
  deslizar(t, medir(ultimos.get(t) ?? t.querySelector(':scope > :has([checked])')));
  ultimos.set(t, elegida(t));
  centrar(t, true);
});
