// Escenas: animaciones cortas en bucle que explican una pantalla, para las ventanas de
// información (guías, «cómo funciona», ayudas). Son SVG con animación SMIL: no cargan nada,
// no gastan JavaScript mientras se mueven y se ven igual en todos los navegadores.
//
// Uso:
//   import { escena, linea, dedo, montarEscenas } from './escenas.js';
//   const t = linea(6);                         // bucle de 6 segundos
//   const svg = `<circle r="6" fill="#fff">${t.mover([[0, [20, 50]], [3, [200, 50]]])}</circle>`;
//   hoja({ cuerpo: html`${escena(svg, { texto: 'Arrastra para mover' })}…`, alMontar: f => montarEscenas(f) });
//
// Todo lo de una escena usa el mismo bucle (`linea`), así que nunca se desincroniza. Las
// coordenadas van en un lienzo de 320 × 180. Con «reducir movimiento» la escena se queda
// quieta en el fotograma más explicativo (`foto`, en segundos), y fuera de la vista se pausa.
import { html } from './ui.js';

export const ANCHO = 320, ALTO = 180;
const n = v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v);
const val = v => (Array.isArray(v) ? v.map(n).join(' ') : n(v));

/**
 * Un bucle de `dur` segundos. Cada animación recibe sus pasos como [[segundo, valor], …]:
 * antes del primero y después del último se queda quieta en ese valor.
 */
export function linea(dur) {
  const marcas = pasos => {
    const p = [...pasos].sort((a, b) => a[0] - b[0]);
    if (p[0][0] > 0) p.unshift([0, p[0][1]]);
    if (p.at(-1)[0] < dur) p.push([dur, p.at(-1)[1]]);
    return { keyTimes: p.map(([t]) => n(Math.min(1, Math.max(0, t / dur)))).join(';'), values: p.map(([, v]) => val(v)).join(';') };
  };
  const comun = `dur="${dur}s" repeatCount="indefinite" calcMode="spline"`;
  const curvas = pasos => Array(Math.max(1, marcas(pasos).values.split(';').length - 1)).fill('.45 0 .25 1').join(';');
  return {
    dur,
    /** Cualquier atributo: opacity, r, width, stroke-dashoffset, fill… */
    anim(atributo, pasos, { saltos = false } = {}) {
      const { keyTimes, values } = marcas(pasos);
      return saltos
        ? `<animate attributeName="${atributo}" dur="${dur}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${keyTimes}" values="${values}"/>`
        : `<animate attributeName="${atributo}" ${comun} keyTimes="${keyTimes}" values="${values}" keySplines="${curvas(pasos)}"/>`;
    },
    /** Desplaza el elemento: pasos con [x, y]. Se suma a su transform. */
    mover(pasos) {
      const { keyTimes, values } = marcas(pasos);
      return `<animateTransform attributeName="transform" type="translate" additive="sum" ${comun} keyTimes="${keyTimes}" values="${values}" keySplines="${curvas(pasos)}"/>`;
    },
    /** Escala desde el origen del elemento (ponlo en su sitio con un <g transform>). */
    escala(pasos) {
      const { keyTimes, values } = marcas(pasos);
      return `<animateTransform attributeName="transform" type="scale" additive="sum" ${comun} keyTimes="${keyTimes}" values="${values}" keySplines="${curvas(pasos)}"/>`;
    },
    /** Aparece en `desde` y desaparece en `hasta` (opcional), con un fundido corto. */
    ver(desde, hasta = null, fundido = .25) {
      const p = desde <= 0 ? [[0, 1]] : [[Math.max(0, desde - fundido), 0], [desde, 1]];
      if (hasta != null) p.push([hasta, 1], [Math.min(dur, hasta + fundido), 0]);
      return this.anim('opacity', p);
    },
    /** Una línea que se dibuja sola de `desde` a `hasta` (necesita pathLength="1"). */
    trazar(desde, hasta, borrar = null) {
      const p = [[desde, 1], [hasta, 0]];
      if (borrar != null) p.push([borrar, 0], [borrar + .3, 1]);
      return this.anim('stroke-dashoffset', p);
    },
  };
}

/**
 * Un dedo que recorre `camino` ([[segundo, [x, y]], …]) y toca en los segundos de `toques`.
 * `arrastres`: [[desde, hasta]] en que va apretado (sin onda, con el círculo lleno).
 */
export function dedo(t, camino, toques = [], arrastres = []) {
  const onda = toques.map(s => `<circle r="9" fill="none" stroke="#fff" stroke-width="2" opacity="0">${t.anim('r', [[s - .01, 6], [s, 6], [s + .5, 22]])}${t.anim('opacity', [[s - .01, 0], [s, .9], [s + .5, 0]])}</circle>`).join('');
  const apretado = arrastres.flatMap(([a, b]) => [[a - .1, .35], [a, .75], [b, .75], [b + .15, .35]]);
  const yema = `<circle r="11" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="2">${apretado.length ? t.anim('fill-opacity', apretado) : ''}${toques.length ? t.escala(toques.flatMap(s => [[s - .12, 1], [s, .8], [s + .18, 1]])) : ''}</circle>`;
  return `<g class="escena-dedo">${t.mover(camino)}${onda}${yema}</g>`;
}

/** Un rótulo con fondo, para nombrar lo que pasa (aparece entre `desde` y `hasta`). */
export const rotulo = (t, texto, x, y, desde, hasta, { color = '#fff', tinta = '#0a0b0e' } = {}) => {
  const ancho = 12 + texto.length * 6.1;
  return `<g opacity="0" transform="translate(${n(x - ancho / 2)} ${n(y - 11)})">${t.ver(desde + .15, hasta - .15, .15)}<rect width="${n(ancho)}" height="22" rx="11" fill="${color}"/><text x="${n(ancho / 2)}" y="15" text-anchor="middle" font-size="11.5" font-weight="600" fill="${tinta}">${texto}</text></g>`;
};

/** La escena lista para meter en `html`. `foto`: segundo que se muestra quieto con «reducir movimiento». */
export function escena(contenido, { texto = '', foto = 0, fondo = 'var(--sup-2, #1f222a)' } = {}) {
  estilos();
  return html([`<figure class="escena"><svg class="escena-svg" viewBox="0 0 ${ANCHO} ${ALTO}" data-foto="${foto}" role="img" aria-label="${texto.replace(/"/g, '&quot;')}" font-family="'Google Sans', system-ui, sans-serif"><rect width="${ANCHO}" height="${ALTO}" rx="20" fill="${fondo}"/>${contenido}</svg>${texto ? `<figcaption>${texto}</figcaption>` : ''}</figure>`]);
}

let observador = null;
/** Llamar tras meter escenas en la página: arranca desde el principio y pausa las que no se ven. */
export function montarEscenas(raiz = document) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  observador ??= 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) e.target.unpauseAnimations?.(); else e.target.pauseAnimations?.();
  })) : null;
  raiz.querySelectorAll('.escena-svg:not([data-montada])').forEach(svg => {
    svg.dataset.montada = '';
    try {
      svg.setCurrentTime(quieto ? Number(svg.dataset.foto) : 0);
      if (quieto) svg.pauseAnimations(); else observador?.observe(svg);
    } catch { /* navegador sin SMIL: se ve el primer fotograma */ }
  });
}

let puestos = false;
function estilos() {
  if (puestos || typeof document === 'undefined') return;
  puestos = true;
  const s = document.createElement('style');
  s.dataset.escenas = '';
  s.textContent = `
.escena { margin: 0; display: grid; gap: 8px; }
.escena-svg { display: block; width: 100%; height: auto; border-radius: 20px; overflow: hidden; user-select: none; }
.escena figcaption { color: var(--suave, #a3a9bf); font-size: .85rem; line-height: 1.35; text-align: center; }
.escena-dedo { filter: drop-shadow(0 2px 6px rgb(0 0 0 / .45)); }`;
  document.head.append(s);
}
