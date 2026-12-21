// Cuotas: quién ha pagado, cuánto falta y quién debe. Las ve todo el equipo y solo las cambian los gestores.
import { listos } from '../cuotas/estilos.js';
import { estado, guardar, jugador, avisarCuota } from '../datos.js';
import { html, icono, avatar, alias, aliasCorto, dia, diaISO, vacio, plural, mensaje, confirmar } from '../ui.js';
import { flotante, listaPlegable, avisados, bloque, verBloque } from './comunes.js';
import { miJugador } from '../identidad.js';
import { cuota, vigentes, pagosDe, deudores, pendientesDe, suma, euros, hayCuotas } from '../cuotas/calculos.js';
import { PESTANAS_CLUB } from '../ropa/calculos.js';

await listos;

const formulario = c => import('../cuotas/formularios.js').then(m => m.formCuota(c));

/** Lo que falta por cobrar entre todas, con lo ya cobrado. */
function resumen(lista) {
  const ps = lista.flatMap(c => pagosDe(c.id)), todo = suma(ps), cobrado = suma(ps.filter(p => p.pagado)), falta = todo - cobrado;
  return html`<section class="cu-total"><small>${falta ? 'Por cobrar' : 'Todo cobrado'}</small><strong>${euros(falta || cobrado)}</strong>
    <span class="cu-pista"><i style="width:${todo ? cobrado / todo * 100 : 0}%"></i></span>
    <dl><div><dt>Cobrado</dt><dd>${euros(cobrado)}</dd></div><div><dt>De un total de</dt><dd>${euros(todo)}</dd></div></dl></section>`;
}
/** Lo que debe el jugador de este móvil. */
function loTuyo() {
  const yo = jugador(miJugador());
  if (!yo) return '';
  const ps = pendientesDe(yo.id), tarde = ps[0]?.cuota.fecha < diaISO();
  return html`<section class="cu-tuyo ${ps.length > 0 && 'debe'}">${avatar(yo)}<span class="cuerpo"><strong>${ps.length ? `Debes ${euros(suma(ps))}` : 'Estás al día'}</strong>
    <small>${ps.length ? `${ps.length > 1 ? `${plural(ps.length, 'cuota')}. La primera ${tarde ? 'venció' : 'vence'}` : `${ps[0].cuota.concepto}, ${tarde ? 'venció' : 'hasta'}`} el ${dia(ps[0].cuota.fecha)}` : 'No tienes cuotas por pagar'}</small></span>${!ps.length && html`<span class="cu-sello">${icono('hecho')}</span>`}</section>`;
}
function tarjeta(c) {
  const ps = pagosDe(c.id), pagados = ps.filter(p => p.pagado), faltan = ps.filter(p => !p.pagado), tarde = faltan.length > 0 && c.fecha < diaISO();
  const cara = p => {
    const dentro = html`${avatar(p.jugador, 'mini')}<span>${aliasCorto(p.jugador)}</span><small>${p.pagado ? 'Pagada' : 'Pendiente'}</small>${p.pagado && html`<i class="cu-tic">${icono('hecho')}</i>`}`;
    return html`<li>${estado.esEditor ? html`<button type="button" class="cu-cara ${p.pagado && 'si'}" data-accion="pagar-cuota" data-id="${p.id}" aria-pressed="${String(p.pagado)}">${dentro}</button>` : html`<span class="cu-cara ${p.pagado && 'si'}">${dentro}</span>`}</li>`;
  };
  // Gestores: avisar y editar, iconos redondos en la esquina (como compartir en Ideas).
  const iconos = estado.esEditor && html`<span class="cu-iconos">${faltan.length > 0 && html`<button type="button" class="cu-icono" data-accion="avisar-cuota" data-id="${c.id}" aria-label="Avisar a los que faltan" title="Avisar">${icono('campana')}</button>`}<button type="button" class="cu-icono" data-accion="editar-cuota" data-id="${c.id}" aria-label="Editar la cuota" title="Editar">${icono('editar')}</button></span>`;
  return html`<div class="cu-cuota ${estado.esEditor && 'con-iconos'}">${iconos}${listaPlegable({
    clave: `cuota-${c.id}`, titulo: c.concepto, jugadores: faltan.map(p => p.jugador),
    detalle: html`${euros(c.importe)} · ${tarde ? html`<span class="texto-mal">venció el ${dia(c.fecha)}</span>` : `hasta el ${dia(c.fecha)}`}`,
    contenido: html`<ul class="cu-caras">${ps.map(cara)}</ul>
`,
  })}<p class="cu-avance"><span class="cu-pista"><i style="width:${ps.length ? pagados.length / ps.length * 100 : 0}%"></i></span><span><b>${pagados.length}</b> de ${ps.length} · ${euros(suma(pagados))} de ${euros(suma(ps))}</span></p></div>`;
}
// Pestaña abierta del bloque «Cuotas · Quién debe» (se recuerda al repintar).
const pestana = { v: 'cuotas' };
function quienDebe() {
  const quien = deudores();
  return quien.length > 0 && html`<div class="cu-deben-caja"><p class="cu-deben-cuenta">${plural(quien.length, 'jugador', 'jugadores')} con cuotas por pagar</p>
    <ul class="cu-deben">${quien.map(x => html`<li>${avatar(x.jugador, 'mini')}<span class="cuerpo"><strong>${alias(x.jugador)}</strong><span class="cu-pista"><i class="debe" style="width:${x.total / quien[0].total * 100}%"></i></span></span><span class="importe"><strong>${euros(x.total)}</strong><small>${plural(x.n, 'cuota')}</small></span></li>`)}</ul></div>`;
}

export default {
  seccion: 'cuotas',
  titulo: () => 'Cuotas',
  pestanas: PESTANAS_CLUB, // Club: Cuotas, Ropa e Ideas
  acciones: {
    'nueva-cuota': () => formulario(),
    'cuotas-panel'(b) { pestana.v = b.dataset.valor; verBloque(b.closest('.bloque'), pestana.v); },
    'editar-cuota': b => formulario(cuota(b.dataset.id)),
    async 'pagar-cuota'(b) {
      const p = estado.cuota_pagos.find(x => x.id === b.dataset.id), poner = si => guardar('cuota_pagos', { id: p.id, pagado: si, fecha_pago: si ? p.fecha_pago ?? diaISO() : null });
      await poner(!p.pagado);
      mensaje(`${aliasCorto(jugador(p.jugador_id))}: ${p.pagado ? 'pendiente de pagar' : 'cuota pagada'}`, { accion: 'Deshacer', alPulsar: () => poner(p.pagado).catch(e => mensaje(e.message, { error: true })) });
    },
    async 'avisar-cuota'(b) {
      const c = cuota(b.dataset.id), faltan = pagosDe(c.id).filter(p => !p.pagado);
      if (!await confirmar({ titulo: 'Avisar a los que faltan', boton: 'Enviar aviso', peligro: false,
        texto: `Llegará una notificación al móvil de quien no ha pagado «${c.concepto}»: ${faltan.map(p => alias(p.jugador)).join(', ')}.` })) return;
      const r = await avisarCuota(c.id);
      mensaje(!r.pendientes ? 'No falta nadie: ya han pagado todos.' : r.con_avisos ? avisados(r) : 'Ninguno de los que faltan tiene los avisos activados.');
    },
  },
  pintar() {
    const cabeza = html`<header class="titulo-vista"><h1>Cuotas</h1></header>`;
    if (!hayCuotas()) return html`${cabeza}${vacio('Todavía no', estado.esEditor ? 'Para usarlas hay que ejecutar 32_cuotas.sql en Supabase.' : 'Los gestores aún no las han activado.')}`;
    const lista = vigentes(); // todas plegadas: cada una se abre al tocarla
    return html`${cabeza}${lista.length ? html`${resumen(lista)}${loTuyo()}
      <div class="cu-bloque">${bloque({ accion: 'cuotas-panel', actual: pestana.v, etiqueta: 'Cuotas o quién debe', paneles: [
        ['cuotas', 'Cuotas', html`${lista.map(c => tarjeta(c))}`],
        ['deben', 'Quién debe', lista.length > 1 && quienDebe()],
      ] })}</div>`
      : vacio('Sin cuotas', estado.esEditor ? 'Crea la primera: eliges el importe y a quién le toca, y luego marcas quién paga con un toque.' : 'Los gestores aún no han creado ninguna.')}
      ${flotante('nueva-cuota', 'Cuota')}`;
  },
};
