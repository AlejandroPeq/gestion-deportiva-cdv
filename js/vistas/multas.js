import { estado, jugador, recargar } from '../datos.js';
import { morosos, multasTemporada, recientes, total, recargables } from '../calculos.js';
import { DIAS_PARA_PAGAR } from '../normativa.js';
import { html, icono, alias, avatar, euros, plural, vacio, confirmar, mensaje, fichas } from '../ui.js';
import { caja, filaMulta, flotante } from './comunes.js';
import { podioMultas, elegirPodio, estrenarPodio, montarPodio } from './podio-multas.js';

let filtro = 'TODAS';

const PESTANAS = [[undefined, 'multas', 'Pendientes'], ['historial', 'multas/historial', 'Historial'], ['podio', 'multas/podio', 'Podio']];

function pendientes() {
  const deudas = morosos(estado);
  const atrasadas = recargables(estado);
  if (!deudas.length) return vacio('Todo pagado', 'Nadie debe nada ahora mismo.');
  return html`
    ${estado.esEditor && atrasadas.length > 0 && html`<div class="alerta">${icono('alerta')}<span><strong>${plural(atrasadas.length, 'multa')} fuera de plazo</strong>
      <small>Han pasado más de ${DIAS_PARA_PAGAR} días. Aplica el recargo una vez en cada sesión.</small></span>
      <button type="button" class="boton mini" data-accion="recargar">Recargar</button></div>`}
    <div class="columnas">${deudas.map(m => html`<section class="deuda">
      <a class="deuda-jugador" href="#/jugador/${m.jugador?.id}">${avatar(m.jugador)}<span class="cuerpo"><strong>${alias(m.jugador)}</strong>
        <small class="${m.bloqueado && 'texto-mal'}">${m.bloqueado ? 'No convocable' : plural(m.multas.length, 'multa')}</small></span><b>${euros(m.total)}</b></a>
      <ul class="lista">${m.multas.map(s => filaMulta(s))}</ul></section>`)}</div>`;
}

function historial() {
  const todas = multasTemporada(estado).sort(recientes);
  if (!todas.length) return vacio('Sin multas', `Nadie ha sido multado en la temporada ${estado.temporada}.`);
  const lista = todas.filter(s => filtro === 'TODAS' || s.contexto === filtro);
  return html`${fichas('filtrar', [['TODAS', 'Todas'], ['ENTRENAMIENTO', 'Entrenamiento'], ['PARTIDO', 'Partido']], filtro, 'Dónde')}
    ${lista.length ? html`<ul class="lista">${lista.map(s => filaMulta(s, true))}</ul>` : html`<p class="nota">No hay multas de este tipo.</p>`}`;
}

export default {
  seccion: 'multas',
  titulo: () => 'Multas',
  acciones: {
    podio: b => { elegirPodio(b.dataset); return 'repintar'; },
    filtrar: b => { filtro = b.dataset.valor; return 'repintar'; },
    async recargar() {
      const lista = recargables(estado);
      const nombres = [...new Set(lista.map(s => alias(jugador(s.jugador_id))))].join(', ');
      if (!await confirmar({
        titulo: 'Aplicar recargo', boton: 'Duplicar', peligro: false,
        texto: `Se duplicará el importe de ${plural(lista.length, 'multa')} sin pagar (${nombres}). Son ${euros(total(lista))} más en total. Hazlo una sola vez por sesión.`,
      })) return;
      mensaje(`Recargo aplicado a ${plural(await recargar(lista), 'multa')}`);
    },
  },
  alEntrar: estrenarPodio,
  montar: montarPodio,
  pintar([pestana]) {
    const cobrado = total(multasTemporada(estado).filter(s => s.pagada));
    return html`
      <header class="titulo-vista"><h1>Multas</h1></header>
      <div class="caja">${caja(total(estado.sanciones.filter(s => !s.pagada)), cobrado, `${euros(cobrado)} cobrados en la temporada ${estado.temporada}`)}</div>
      <nav class="segmentos" aria-label="Multas">${PESTANAS.map(([id, ruta, texto]) => html`<a href="#/${ruta}" ${id === pestana && html`aria-current="page"`}>${texto}</a>`)}</nav>
      ${pestana === 'podio' ? podioMultas() : pestana === 'historial' ? historial() : pendientes()}
      ${flotante('nueva-multa', 'Multa')}`;
  },
};
