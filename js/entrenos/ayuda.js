// Guía de Entrenos: cómo se trabaja con la sección, en pestañas. Se abre con el botón (i).
import { html, hoja, plantilla } from '../ui.js';
import { montarEscenas } from '../escenas.js';
import { escenaPlanificar, escenaPizarra, escenaJugadores, escenaCampo, escenaBiblioteca } from './animaciones.js';
import { CATALOGO } from './catalogo.js';

// [clave, pestaña, dibujo]. El texto de cada tema está en index.html: <template id="ayuda-clave">.
const TEMAS = [
  ['planificar', 'Planificar', escenaPlanificar],
  ['pizarra', 'Pizarra', escenaPizarra],
  ['jugadores', 'Jugadores', escenaJugadores],
  ['campo', 'En el campo', escenaCampo],
  ['biblioteca', 'Biblioteca', escenaBiblioteca],
];
const tema = ([clave, , dibujo]) => {
  const t = plantilla(`ayuda-${clave}`);
  t.querySelector('[data-escena]').outerHTML = dibujo();
  t.querySelectorAll('[data-total]').forEach(x => x.replaceWith(CATALOGO.length));
  return t;
};

/** Abre la guía en el tema `clave` (por defecto, el primero). */
export function ayuda(clave = 'planificar') {
  const actual = Math.max(0, TEMAS.findIndex(([k]) => k === clave));
  hoja({
    titulo: 'Cómo funciona Entrenos', boton: 'Entendido', alEnviar: () => {},
    cuerpo: html`<div class="en-guia">
      <div class="en-guia-tabs" role="tablist" aria-label="Temas">${TEMAS.map(([k, t], i) => html`<button type="button" role="tab" id="guia-${k}" aria-controls="guia-panel" aria-selected="${String(i === actual)}" data-tema="${i}">${t}</button>`)}</div>
      <div class="origen en-guia-panel" id="guia-panel" role="tabpanel" aria-labelledby="guia-${TEMAS[actual][0]}"></div></div>`,
    alMontar(form) {
      const panel = form.querySelector('.en-guia-panel'), tabs = [...form.querySelectorAll('[data-tema]')];
      const ir = i => {
        tabs.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
        panel.replaceChildren(tema(TEMAS[i]));
        montarEscenas(panel);
        panel.setAttribute('aria-labelledby', `guia-${TEMAS[i][0]}`);
        panel.parentElement.parentElement.scrollTop = 0;
      };
      form.querySelector('.en-guia-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tema]'); if (b) ir(Number(b.dataset.tema)); });
      form.querySelector('.en-guia-tabs').addEventListener('keydown', e => {
        const i = tabs.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (i < 0 || !d) return;
        const k = (i + d + tabs.length) % tabs.length;
        ir(k);
        tabs[k].focus();
      });
      panel.append(tema(TEMAS[actual]));
      montarEscenas(panel);
      requestAnimationFrame(() => tabs[actual].scrollIntoView({ block: 'nearest', inline: 'center' }));
    },
  });
}
