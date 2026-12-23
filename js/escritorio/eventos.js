// Eventos en ordenador y tablet: todos a la izquierda y, al lado, el que se está mirando, con todo a la vista.
import { estado, hayTabla } from '../datos.js';
import { html, dia, hora, plural } from '../ui.js';
import { miPersona } from '../identidad.js';
import { tipoDe } from '../eventos.js';
import { proximos, anteriores, personas, falta, PENDIENTE } from '../eventos/calculos.js';
import { cabeza, chip } from './piezas.js';
import { flotante } from '../vistas/comunes.js';
import evento, { fijarEvento, montarPanel } from '../vistas/evento.js';

function fila(e, actual) {
  const [n, mes] = e.fecha ? dia(e.fecha).split(' ') : ['?', 'día'], cuantos = personas(e), f = falta(e, miPersona());
  return html`<a class="m-fila" href="#/evento/${e.id}" ${e.id === actual && html`aria-current="true"`}><span class="m-dia"><b>${n}</b>${mes}</span>
    <span><strong>${e.titulo}</strong><small>${[tipoDe(e).texto, e.fecha && hora(e.fecha), cuantos > 0 && plural(cuantos, 'persona')].filter(Boolean).join(' · ')}</small></span>${e.cancelado ? chip('Cancelado', 'mal') : !e.publicado_at ? chip('Borrador', 'aviso') : f && chip(PENDIENTE[f], 'falta')}</a>`;
}
export function listaEventos(actual) {
  const vienen = proximos(), pasados = anteriores();
  return html`${vienen.length > 0 && html`<h3>Próximos</h3>${vienen.map(e => fila(e, actual))}`}${pasados.length > 0 && html`<h3>Anteriores</h3>${pasados.map(e => fila(e, actual))}`}`;
}

/** Todos los apartados del evento se ven a la vez: se preparan todos. */
export const montarEvento = el => el.querySelectorAll('.ev-panel').forEach(montarPanel);

export default base => ({
  acciones: evento.acciones,
  alEntrar() { evento.alEntrar(); },
  desmontar() { fijarEvento(null); },
  montar: montarEvento,
  pintar() {
    if (!hayTabla('eventos') || (!proximos().length && !anteriores().length)) return base.pintar();
    // Con sitio para los dos, se abre directamente el próximo.
    const e = proximos()[0] ?? anteriores()[0];
    fijarEvento(e.id);
    return html`${cabeza({ titulo: 'Eventos', n: proximos().length || null, que: 'próximos' })}<div class="m-dos solo-lista"><nav class="m-lista" data-lista="eventos" aria-label="Eventos">${listaEventos(e.id)}</nav><div class="m-detalle m-evento">${evento.pintar([e.id])}</div></div>${flotante('nuevo-evento', 'Evento')}`;
  },
});
