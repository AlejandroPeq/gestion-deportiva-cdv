// Formulario de las cuotas. Solo para gestores.
import { estado, guardarCuota, eliminarCuota } from '../datos.js';
import { porPlantilla } from '../calculos.js';
import { CUOTA } from '../cuotas.js';
import { html, hoja, confirmar, mensaje, avatar, aliasCorto, diaISO, plural } from '../ui.js';
import { campoFecha, montarFechas } from '../fecha.js';
import { pagosDe, euros } from './calculos.js';

const campo = (texto, control) => html`<label class="campo"><span>${texto}</span>${control}</label>`;
const importe = valor => html`<input name="importe" required inputmode="decimal" autocomplete="off" maxlength="9" placeholder="0" value="${valor == null ? '' : String(Number(valor)).replace('.', ',')}">`;
function leerImporte(v) {
  const n = Number(v.trim().replace(/\s|€/g, '').replace(',', '.'));
  if (!(n > 0) || n > 99999) throw new Error('Pon un importe mayor que cero, por ejemplo 20 o 12,50.');
  return Math.round(n * 100) / 100;
}
const mes = () => new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date());
const finDeMes = () => { const d = new Date(); return diaISO(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const botonEliminar = html`<button type="button" class="boton discreto-peligro" data-eliminar>Eliminar</button>`;
function montarEliminar(form, { cerrar, fallo }, texto, borrar) {
  form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
    if (!await confirmar({ titulo: 'Eliminar', texto, boton: 'Eliminar' })) return;
    try { await borrar(); cerrar(); mensaje('Eliminado'); } catch (e) { fallo(e.message); }
  });
}

/** Una cuota: cuánto, hasta cuándo y a quién le toca. */
export function formCuota(c) {
  const pagos = new Map((c ? pagosDe(c.id) : []).map(p => [p.jugador_id, p]));
  const lista = estado.jugadores.filter(j => j.activo || pagos.has(j.id)).sort(porPlantilla);
  const cobrado = [...pagos.values()].filter(p => p.pagado);
  hoja({
    titulo: c ? 'Editar cuota' : 'Nueva cuota', boton: c ? 'Guardar' : 'Crear cuota', extra: c && botonEliminar,
    cuerpo: html`
      ${campo('Nombre', html`<input name="concepto" required maxlength="60" autocomplete="off" value="${c?.concepto ?? CUOTA.concepto(mes())}">`)}
      ${campo('Cada uno paga (€)', importe(c?.importe ?? CUOTA.importe))}
      ${campoFecha({ nombre: 'fecha', etiqueta: 'Hasta cuándo se puede pagar', valor: c?.fecha ?? finDeMes() })}
      <fieldset class="campo"><legend>A quién le toca</legend>
        <div class="cu-elegir-todos"><span data-cuantos></span><button type="button" class="boton mini" data-todos></button></div>
        <div class="cu-elegir">${lista.map(j => { const p = pagos.get(j.id); return html`<label class="${p?.pagado && 'fijo'}"><input type="checkbox" name="jugadores" value="${j.id}" ${(!c || p) && 'checked'} ${p?.pagado && 'disabled'}>${avatar(j, 'mini')}<span>${aliasCorto(j)}</span>${p?.pagado && html`<small>Pagada</small>`}</label>`; })}</div></fieldset>
      ${cobrado.length > 0 && html`<p class="cita-nota">${plural(cobrado.length, 'jugador ya la ha pagado', 'jugadores ya la han pagado')}: a ellos no se les cambia el importe.</p>`}`,
    alMontar(form, ctx) {
      montarFechas(form);
      const casillas = [...form.querySelectorAll('[name=jugadores]')], libres = casillas.filter(x => !x.disabled);
      const ver = () => {
        const n = casillas.filter(x => x.checked).length, v = Number(form.elements.importe.value.replace(',', '.')) || 0;
        form.querySelector('[data-cuantos]').textContent = `${plural(n, 'jugador', 'jugadores')} · ${euros(n * v)}`;
        form.querySelector('[data-todos]').textContent = libres.every(x => x.checked) ? 'Ninguno' : 'Todos';
      };
      form.querySelector('[data-todos]').addEventListener('click', () => { const poner = !libres.every(x => x.checked); libres.forEach(x => { x.checked = poner; }); ver(); });
      form.addEventListener('input', ver);
      ver();
      montarEliminar(form, ctx, cobrado.length ? `${plural(cobrado.length, 'jugador la ha pagado', 'jugadores la han pagado')} y se perderá ese registro. No se puede deshacer.` : 'Dejará de salir en Cuotas. No se puede deshacer.', () => eliminarCuota(c.id));
    },
    async alEnviar(d) {
      const jugadores = [...d.getAll('jugadores'), ...cobrado.map(p => p.jugador_id)];
      if (!jugadores.length) throw new Error('Elige al menos a un jugador.');
      if (!d.get('fecha')) throw new Error('Pon hasta cuándo se puede pagar.');
      await guardarCuota({ id: c?.id, concepto: d.get('concepto').trim(), importe: leerImporte(d.get('importe')), fecha: d.get('fecha'), jugadores });
      mensaje(c ? 'Cuota actualizada' : 'Cuota creada');
    },
  });
}
