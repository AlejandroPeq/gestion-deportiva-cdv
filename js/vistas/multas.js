import { estado, recargar } from '../datos.js';
import { morosos, multasTemporada, recientes, total, recargables, multado, rutaFicha } from '../calculos.js';
import { html, icono, alias, avatar, euros, plural, vacio, confirmar, mensaje, segmentos } from '../ui.js';
import { caja, filaMulta, flotante } from './comunes.js';
import { mesMultas, accionesMes, reiniciarMes } from './multas-mes.js';
import { podioMultas, elegirPodio, estrenarPodio, montarPodio, verPanel, verVertice } from './podio-multas.js';

let filtro = 'TODAS';
let verHistorial = 'lista'; // 'lista' o 'mes'
let arriba = false;         // al cambiar de forma de ver se empieza desde arriba

function pendientes() {
  const deudas = morosos(estado);
  const atrasadas = recargables(estado);
  if (!deudas.length) return vacio('Todo pagado', 'Nadie debe nada ahora mismo.');
  return html`
    ${estado.esEditor && atrasadas.length > 0 && html`<div class="alerta">${icono('alerta')}<span><strong>${plural(atrasadas.length, 'multa')} fuera de plazo</strong>
      <small>Sin pagar tras dos entrenos o partidos a los que ha ido. Aplica el recargo en cascada a todas las pendientes de pago.</small></span>
      <button type="button" class="boton mini" data-accion="recargar">Recargar</button></div>`}
    <div class="columnas">${deudas.map(m => html`<section class="deuda">
      <a class="deuda-jugador" href="${rutaFicha(m.jugador)}">${avatar(m.jugador)}<span class="cuerpo"><strong>${alias(m.jugador)}</strong>
        <small class="${m.bloqueado && 'texto-mal'}">${m.bloqueado ? 'No convocable' : plural(m.multas.length, 'multa')}</small></span><b>${euros(m.total)}</b></a>
      <ul class="lista">${m.multas.map(s => filaMulta(s))}</ul></section>`)}</div>`;
}

function historial() {
  const todas = multasTemporada(estado).sort(recientes);
  if (!todas.length) return vacio('Sin multas', `Nadie ha sido multado en la temporada ${estado.temporada}.`);
  const lista = todas.filter(s => filtro === 'TODAS' || s.contexto === filtro);
  // Una sola fila: el filtro en su cápsula y, al lado, lista o mes con iconos.
  const como = html`<div class="segmentos vista-iconos" role="group" aria-label="Forma de ver">${[['lista', 'lista', 'Ver en lista'], ['mes', 'partidos', 'Ver por mes']].map(([v, i, t]) =>
    html`<button type="button" data-accion="ver-historial" data-valor="${v}" aria-pressed="${String(verHistorial === v)}" aria-label="${t}" title="${t}">${icono(i)}</button>`)}</div>`;
  const barra = html`<div class="multas-donde">${segmentos('filtrar', [['TODAS', 'Todas'], ['ENTRENAMIENTO', 'Entrenos'], ['PARTIDO', 'Partidos']], filtro, 'Dónde')}${como}</div>`;
  const cuerpo = verHistorial === 'mes' ? mesMultas(todas, lista)
    : lista.length ? html`<ul class="lista">${lista.map(s => filaMulta(s, true))}</ul>` : html`<p class="nota">No hay multas de este tipo.</p>`;
  return html`<div class="partidos-cuerpo">${barra}${cuerpo}</div>`;
}

export default {
  seccion: 'multas',
  pestanas: [['multas', 'Pendientes'], ['multas/historial', 'Historial'], ['multas/podio', 'Podio']],
  titulo: () => 'Multas',
  acciones: {
    podio: b => { elegirPodio(b.dataset); return 'repintar'; },
    'podio-panel': b => verPanel(b.dataset.valor),
    'podio-vertice': b => verVertice(b.dataset.valor),
    filtrar: b => { filtro = b.dataset.valor; return 'repintar'; },
    'ver-historial': b => { verHistorial = b.dataset.valor; arriba = true; return 'repintar'; },
    ...accionesMes,
    async recargar() {
      const lista = recargables(estado);
      const nombres = [...new Set(lista.map(s => alias(multado(estado, s))))].join(', ');
      if (!await confirmar({
        titulo: 'Aplicar recargo', boton: 'Duplicar', peligro: false,
        texto: `Se duplicará en cascada el importe de ${lista.length === 1 ? 'la multa' : `las ${lista.length} multas`} fuera de plazo (${nombres}). Son ${euros(total(lista))} más en total.`,
      })) return;
      mensaje(`Recargo aplicado a ${plural(await recargar(lista), 'multa')}`);
    },
  },
  alEntrar(...a) { reiniciarMes(); return estrenarPodio(...a); },
  montar(el) {
    if (arriba) { arriba = false; scrollTo({ top: 0, behavior: 'instant' }); }
    return montarPodio(el);
  },
  pintar([pestana]) {
    const cobrado = total(multasTemporada(estado).filter(s => s.pagada));
    return html`
      <header class="titulo-vista"><h1>Multas</h1></header>
      ${pestana !== 'podio' && html`<div class="caja">${caja(total(estado.sanciones.filter(s => !s.pagada)), cobrado, `${euros(cobrado)} cobrados en la temporada ${estado.temporada}`)}</div>`}
      ${pestana === 'podio' ? podioMultas() : pestana === 'historial' ? historial() : pendientes()}
      ${flotante('nueva-multa', 'Multa')}`;
  },
};
