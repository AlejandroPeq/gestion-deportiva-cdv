// El reto de la jornada: las preguntas del próximo partido. Lo común de las apuestas, en js/juegos/apuesta.js.
import { listos } from '../juegos/estilos.js';
import { JUEGOS } from '../config.js';
import { jugador } from '../datos.js';
import { html, icono, avatar } from '../ui.js';
import { vistaApuesta } from '../juegos/apuesta.js';
import { pregunta, dePersonas, respuesta, acierto } from '../juegos/reto.js';

await listos;
const X = JUEGOS.reto.textos;
/** Las preguntas con lo que se ha respondido; con las buenas, corregidas. */
const repaso = (preguntas, respuestas) => html`<ul class="ju-dichos">${preguntas.map((q, i) => { const v = respuestas[i], bien = acierto(q, v), corregida = 'buenas' in q;
  return html`<li>${dePersonas(q) && v !== 'ninguno' && avatar(jugador(v))}<span class="cuerpo"><small>${pregunta(q)}</small><strong>${respuesta(q, v)}</strong>${corregida && (bien == null ? html`<small>${X.nosabe}</small>` : !bien && html`<small>${X.era.replace('{r}', q.buenas.map(b => respuesta(q, b)).join(' o '))}</small>`)}</span>
    ${corregida && bien != null && html`<i class="ju-sello ${bien ? 'bien' : 'mal'}">${icono(bien ? 'hecho' : 'cerrar')}</i>`}</li>`; })}</ul>`;

export default vistaApuesta('reto', {
  vacia: d => ({ respuestas: d.preguntas.map(() => null) }),
  abrir: mio => mio && { respuestas: [...mio.respuestas] },
  lista: (b, d) => d.preguntas.every((q, i) => q.opciones.includes(b.respuestas[i])),
  editor: (b, d) => html`<ol class="ju-preguntas">${d.preguntas.map((q, i) => html`<li class="${b.respuestas[i] != null && 'dicha'}"><h2><i>${i + 1}</i>${pregunta(q)}</h2>
    <div class="${dePersonas(q) ? 'personas' : ''}" role="group" aria-label="${pregunta(q)}">${q.opciones.map(v => html`<button type="button" data-accion="ju-responde" data-i="${i}" data-v="${v}" aria-pressed="${String(b.respuestas[i] === v)}">${dePersonas(q) && (v === 'ninguno' ? html`<span class="avatar">${icono('cerrar')}</span>` : avatar(jugador(v)))}<span>${respuesta(q, v)}</span></button>`)}</div></li>`)}</ol>`,
  enviar: b => ['guardar_reto', { p_respuestas: b.respuestas }, { respuestas: b.respuestas }],
  resumen: (x, d) => repaso(d.preguntas, x.respuestas),
  titular: (t, r) => [X.notas.find(([n]) => t.aciertos / r.preguntas.length >= n)[1], t.aciertos, `/${r.preguntas.length}`],
  detalle: (t, r) => html`<span class="ju-aciertos" aria-label="${t.aciertos} de ${r.preguntas.length}">${r.preguntas.map((q, i) => { const bien = acierto(q, t.respuestas[i]); return html`<i class="${bien ? 'si' : bien == null ? '' : 'no'}"></i>`; })}</span>`,
  resultado: (r, t) => html`<section class="panel ju-mio">${repaso(r.preguntas, t.respuestas)}</section>`,
  acciones: ({ leer, cambiar }) => ({ 'ju-responde'(q) { leer().respuestas[Number(q.dataset.i)] = q.dataset.v; cambiar(); return 'repintar'; } }),
});
