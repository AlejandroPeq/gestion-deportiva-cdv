// Cuotas en ordenador y tablet: una sola tabla, con un jugador por fila y una cuota por columna. Los gestores
// marcan el pago tocando la casilla.
import { listos } from '../cuotas/estilos.js';
import { estado } from '../datos.js';
import { porPlantilla } from '../calculos.js';
import { html, icono, alias, dia, diaISO, vacio, plural } from '../ui.js';
import { flotante } from '../vistas/comunes.js';
import { vigentes, pagosDe, suma, euros, hayCuotas } from '../cuotas/calculos.js';
import { cabeza, cifras, tabla, persona } from './piezas.js';

await listos;

export default () => ({
  pintar() {
    if (!hayCuotas()) return html`${cabeza({ titulo: 'Cuotas' })}${vacio('Todavía no', estado.esEditor ? 'Falta activar las cuotas en la base de datos.' : 'Los gestores aún no las han activado.')}`;
    const lista = vigentes().reverse(), porCuota = new Map(lista.map(c => [c.id, pagosDe(c.id)])), todos = [...porCuota.values()].flat();
    if (!lista.length) return html`${cabeza({ titulo: 'Cuotas' })}${vacio('Sin cuotas', estado.esEditor ? 'Crea la primera: eliges el importe y a quién le toca, y luego marcas quién paga con un toque.' : 'Los gestores aún no han creado ninguna.')}${flotante('nueva-cuota', 'Cuota')}`;
    const cobrado = suma(todos.filter(p => p.pagado)), falta = suma(todos) - cobrado, gente = new Map();
    for (const p of todos) { const x = gente.get(p.jugador_id) ?? { j: p.jugador, pagos: new Map(), debe: 0 }; x.pagos.set(p.cuota_id, p); if (!p.pagado) x.debe += Number(p.importe); gente.set(p.jugador_id, x); }
    const filas = [...gente.values()].sort((a, b) => porPlantilla(a.j, b.j)), deben = filas.filter(f => f.debe > 0), hoy = diaISO();
    const vencidas = lista.filter(c => c.fecha < hoy && porCuota.get(c.id).some(p => !p.pagado));
    const casilla = (p, c) => { const texto = p.pagado ? 'Pagada' : c.fecha < hoy ? 'Vencida' : 'Pendiente', dentro = html`<i>${p.pagado && icono('hecho')}</i><span>${texto}</span>`;
      return estado.esEditor ? html`<button type="button" class="m-pago ${p.pagado ? 'si' : c.fecha < hoy && 'tarde'}" data-accion="pagar-cuota" data-id="${p.id}" aria-pressed="${String(p.pagado)}" aria-label="${alias(p.jugador)}, ${c.concepto}: ${texto}">${dentro}</button>` : html`<span class="m-pago ${p.pagado ? 'si' : c.fecha < hoy && 'tarde'}">${dentro}</span>`; };
    const pie = html`<tfoot><tr><th scope="row">Cobrado</th>${lista.map(c => { const ps = porCuota.get(c.id), si = ps.filter(p => p.pagado); return html`<td><span class="m-avance"><b>${euros(suma(si))}</b> de ${euros(suma(ps))}<span class="m-barra"><i style="width:${ps.length ? si.length / ps.length * 100 : 0}%"></i></span></span></td>`; })}<td class="num"><b>${euros(falta)}</b></td></tr></tfoot>`;
    return html`${cabeza({ titulo: 'Cuotas', n: lista.length, que: 'cuotas' })}
      ${cifras([
        { t: 'Por cobrar', v: euros(falta), d: falta ? `Deben ${plural(deben.length, 'jugador', 'jugadores')}` : 'Todo cobrado' },
        { t: 'Cobrado', v: euros(cobrado), d: `de ${euros(suma(todos))}`, barra: suma(todos) ? cobrado / suma(todos) : 0 },
        { t: 'Al día', v: html`${filas.length - deben.length}<small>/${filas.length}</small>`, d: 'jugadores sin nada pendiente' },
        { t: 'Vencidas', v: vencidas.length, tono: vencidas.length > 0 && 'mal', d: vencidas.length ? vencidas.map(c => c.concepto).join(', ') : 'Ninguna fuera de plazo' },
      ])}
      ${tabla({ clave: 'cuotas', etiqueta: 'Quién ha pagado cada cuota', clase: 'm-cuotas', filas, pie, abrir: f => ({ ruta: `jugador/${f.j?.id}` }), columnas: [
        { c: 'nombre', t: 'Jugador', v: f => alias(f.j), h: f => persona(f.j) },
        ...lista.map(c => ({ c: c.id, largo: c.concepto, v: f => (f.pagos.has(c.id) ? Number(f.pagos.get(c.id).pagado) : -1), t: html`<span class="m-cuota"><strong>${c.concepto}</strong><small>${euros(c.importe)} · hasta el ${dia(c.fecha)}</small></span>`, h: f => (f.pagos.has(c.id) ? casilla(f.pagos.get(c.id), c) : html`<span class="m-nada">No le toca</span>`),
          lado: estado.esEditor && html`${porCuota.get(c.id).some(p => !p.pagado) && html`<button type="button" class="m-icono" data-accion="avisar-cuota" data-id="${c.id}" aria-label="Avisar a los que faltan de ${c.concepto}" title="Avisar">${icono('campana')}</button>`}<button type="button" class="m-icono" data-accion="editar-cuota" data-id="${c.id}" aria-label="Editar ${c.concepto}" title="Editar">${icono('editar')}</button>` })),
        { c: 'debe', t: 'Debe', num: true, v: f => f.debe, h: f => (f.debe ? html`<b>${euros(f.debe)}</b>` : '–') },
      ] })}${flotante('nueva-cuota', 'Cuota')}`;
  },
});
