// La ventana de «Exportar datos a Excel» (Tu cuenta, solo gestores): qué hojas llevar y en qué formato.
// Las hojas salen de js/excel-hojas.js; los formatos y sus textos, de EXCEL en js/config.js.
import { EXCEL } from './config.js';
import { html, hoja, mensaje, plural } from './ui.js';
import { catalogo, exportarExcel, preparar } from './excel.js';

export { preparar };

const detalle = h => (h.filas ? `${plural(h.filas, 'fila')}${h.privada === true ? ' · En la app, solo gestores' : ''}` : h.falta || 'Sin datos');

export function ventanaExcel() {
  const lista = catalogo();
  const grupos = [...lista.reduce((m, h) => m.set(h.grupo, [...(m.get(h.grupo) ?? []), h]), new Map())];
  const formatos = Object.entries(EXCEL.formatos);
  const inicial = EXCEL.formatos[EXCEL.formato] ? EXCEL.formato : formatos[0][0];
  hoja({
    titulo: 'Exportar a Excel', boton: 'Descargar Excel',
    cuerpo: html`<fieldset class="campo"><legend>Formato</legend><div class="segmentos">${formatos.map(([v, [t]]) =>
      html`<label><input type="radio" name="formato" value="${v}" ${v === inicial && 'checked'}>${t}</label>`)}</div></fieldset>
      <p class="excel-nota" data-nota></p>
      <div class="excel-todas"><span data-cuantas></span><button type="button" class="boton mini" data-todas></button></div>
      ${grupos.map(([grupo, hojas]) => html`<section class="excel-grupo"><h3>${grupo}</h3><div class="avisos-grupo">${hojas.map(h => html`<label class="interruptor">
        <span>${h.nombre}<br><small>${detalle(h)}</small>${h.propia && html`<small class="excel-propia" data-propia hidden>${h.propia}</small>`}</span>
        <input type="checkbox" role="switch" name="hoja" value="${h.nombre}" ${h.filas ? 'checked' : 'disabled'}></label>`)}</div></section>`)}`,
    alMontar(form) {
      const casillas = [...form.querySelectorAll('[name=hoja]:not(:disabled)')];
      const todas = form.querySelector('[data-todas]');
      const contar = () => {
        const n = casillas.filter(c => c.checked).length;
        form.querySelector('[data-cuantas]').textContent = `${n} de ${plural(casillas.length, 'hoja')}`;
        todas.textContent = n === casillas.length ? 'Ninguna' : 'Todas';
      };
      const formato = () => {
        const v = form.elements.formato.value;
        form.querySelector('[data-nota]').textContent = EXCEL.formatos[v][1];
        form.querySelectorAll('[data-propia]').forEach(x => { x.hidden = v !== 'PROPIO'; });
      };
      todas.addEventListener('click', () => { const marcar = casillas.some(c => !c.checked); casillas.forEach(c => { c.checked = marcar; }); contar(); });
      form.addEventListener('change', e => { if (e.target.name === 'formato') formato(); else contar(); });
      contar(); formato();
    },
    alEnviar: async datos => {
      const elegidas = datos.getAll('hoja');
      if (!elegidas.length) throw new Error('Elige al menos una hoja.');
      const hecho = await exportarExcel({ elegidas, formato: datos.get('formato') });
      if (hecho) mensaje(hecho);
    },
  });
}
