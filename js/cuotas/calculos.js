// Las cuentas de las cuotas: quién ha pagado, cuánto falta y quién debe.
import { estado, jugador, hayTabla } from '../datos.js';
import { temporadaDe, agrupar } from '../calculos.js';
import { alias, euros as sinCentimos } from '../ui.js';
import { miJugador } from '../identidad.js';

const conCentimos = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
/** 30 € o 24,50 €: los céntimos, siempre con dos cifras. */
export const euros = n => { const r = Math.round(n * 100) / 100; return Number.isInteger(r) ? sinCentimos(r) : conCentimos.format(r); };
export const suma = filas => filas.reduce((t, f) => t + Number(f.importe), 0);

export const hayCuotas = () => estado.cargado && hayTabla('cuotas') && hayTabla('cuota_pagos');
export const cuota = id => estado.cuotas.find(c => c.id === id);
/** A quién le toca una cuota. Por nombre, para que las caras no se muevan mientras se marca quién paga. */
export const pagosDe = id => estado.cuota_pagos.filter(p => p.cuota_id === id).map(p => ({ ...p, jugador: jugador(p.jugador_id) }))
  .sort((a, b) => alias(a.jugador).localeCompare(alias(b.jugador), 'es'));
/** Las de la temporada y las anteriores que alguien aún debe, de la más reciente a la más antigua. */
export const vigentes = () => estado.cuotas.filter(c => temporadaDe(c.fecha) === estado.temporada || estado.cuota_pagos.some(p => p.cuota_id === c.id && !p.pagado))
  .sort((a, b) => b.fecha.localeCompare(a.fecha) || a.concepto.localeCompare(b.concepto, 'es'));
/** Lo que debe cada uno, de más a menos. */
export const deudores = () => agrupar(estado.cuota_pagos.filter(p => !p.pagado), 'jugador_id')
  .map(([id, ps]) => ({ jugador: jugador(id), n: ps.length, total: suma(ps) })).sort((a, b) => b.total - a.total || alias(a.jugador).localeCompare(alias(b.jugador), 'es'));
/** Las que le quedan por pagar a un jugador, primero la que antes vence. */
export const pendientesDe = id => estado.cuota_pagos.filter(p => p.jugador_id === id && !p.pagado).map(p => ({ ...p, cuota: cuota(p.cuota_id) }))
  .filter(p => p.cuota).sort((a, b) => a.cuota.fecha.localeCompare(b.cuota.fecha));
/** Lo que se lee en el botón de la cuenta. */
export function resumenCuotas() {
  const yo = jugador(miJugador()), debe = suma(yo ? pendientesDe(yo.id) : []);
  if (yo && !estado.esEditor) return debe ? `Debes ${euros(debe)}` : 'Estás al día';
  const faltan = suma(estado.cuota_pagos.filter(p => !p.pagado));
  return faltan ? `Faltan ${euros(faltan)}` : estado.cuotas.length ? 'Todo cobrado' : 'Quién ha pagado';
}
