// Un evento en ordenador y tablet: la lista a la izquierda y, al lado, el evento con todos sus apartados a la vista.
import { html } from '../ui.js';
import { listaEventos, montarEvento } from './eventos.js';
import { montarMaestro } from './piezas.js';

export default base => ({
  pintar: params => html`<div class="m-dos solo-detalle"><nav class="m-lista" data-lista="eventos" aria-label="Eventos">${listaEventos(params[0])}</nav><div class="m-detalle m-evento">${base.pintar(params)}</div></div>`,
  montar(el) { montarMaestro(el); montarEvento(el); },
});
