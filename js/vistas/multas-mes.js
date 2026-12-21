// Historial de multas en un mes en cuadrícula, con la misma rejilla que Partidos > Calendario > Mes
// (clases mes-*, en css/app.css). Cada día con multas lleva lo que suman; al tocarlo, debajo
// salen solo las de ese día. Sin día elegido, la lista enseña todas las del mes.
import { estado } from '../datos.js';
import { recientes, total } from '../calculos.js';
import { html, euros, plural, diaISO, aFecha, diaLargo, icono } from '../ui.js';
import { filaMulta } from './comunes.js';
import { MESES, otroMes } from './temporada.js';

let mesVisto = null;   // AAAA-MM
let diaVisto = null;   // AAAA-MM-DD, o null para ver todo el mes

const diaDe = s => diaISO(aFecha(s.fecha));
const clave = d => d.slice(0, 7);

/** Al entrar en Multas se vuelve al mes de la última multa, sin día elegido. */
export function reiniciarMes() { mesVisto = null; diaVisto = null; }

export const accionesMes = {
  'multas-mes'(b) { mesVisto = otroMes(mesVisto, Number(b.dataset.valor)); diaVisto = null; return 'repintar'; },
  'multas-dia'(b) { diaVisto = diaVisto === b.dataset.valor ? null : b.dataset.valor; return 'repintar'; },
};

/** todas: multas de la temporada; lista: las mismas con el filtro de Dónde aplicado. */
export function mesMultas(todas, lista) {
  const meses = [...new Set(todas.map(s => clave(diaDe(s))))].sort();
  const hoy = diaISO();
  if (!meses.includes(clave(hoy)) && clave(hoy) > meses[0]) meses.push(clave(hoy));
  meses.sort();
  mesVisto ??= clave(diaDe([...todas].sort(recientes)[0]));
  const actual = mesVisto;
  const [primero, ultimo] = [meses[0], meses.at(-1)];

  const delMes = lista.filter(s => clave(diaDe(s)) === actual).sort(recientes);
  const porDia = new Map();
  for (const s of delMes) { const d = diaDe(s); porDia.set(d, [...(porDia.get(d) ?? []), s]); }
  if (diaVisto && !porDia.has(diaVisto)) diaVisto = null;

  const inicio = new Date(`${actual}-01T12:00`);
  const hueco = (inicio.getDay() + 6) % 7; // lunes primero
  const dias = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
  const celdas = [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => `${actual}-${String(i + 1).padStart(2, '0')}`)];
  const [a, m] = actual.split('-');
  const debe = ms => ms.some(s => !s.pagada);

  const vistas = diaVisto ? porDia.get(diaVisto) : delMes;
  const cabeza = diaVisto
    ? html`<header class="titulo-seccion mes-elegido"><h2>${diaLargo(diaVisto)}</h2><p>${plural(vistas.length, 'multa')} · ${euros(total(vistas))}</p>
        <button type="button" class="boton-icono" data-accion="multas-dia" data-valor="${diaVisto}" aria-label="Ver todo el mes">${icono('cerrar')}</button></header>`
    : delMes.length > 0 && html`<header class="titulo-seccion mes-elegido"><h2>${MESES[Number(m) - 1]}</h2><p>${plural(delMes.length, 'multa')} · ${euros(total(delMes))} · Toca un día para ver solo sus multas</p></header>`;

  return html`<section class="mes" aria-label="Multas por día">
    <header class="mes-cabeza">
      <button type="button" class="boton-icono" data-accion="multas-mes" data-valor="-1" aria-label="Mes anterior" ${actual <= primero && 'disabled'}>${icono('atras')}</button>
      <h2>${MESES[Number(m) - 1]} <span>${a}</span></h2>
      <button type="button" class="boton-icono" data-accion="multas-mes" data-valor="1" aria-label="Mes siguiente" ${actual >= ultimo && 'disabled'}>${icono('siguiente')}</button>
    </header>
    <div class="mes-semana" aria-hidden="true">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => html`<span>${d}</span>`)}</div>
    <ol class="mes-rejilla">${celdas.map(d => {
      if (!d) return html`<li class="mes-vacio" aria-hidden="true"></li>`;
      const ms = porDia.get(d);
      const numero = html`<b>${Number(d.slice(8))}</b>`;
      if (!ms) return html`<li class="${d === hoy && 'mes-hoy'}">${numero}</li>`;
      return html`<li class="mes-multa ${debe(ms) && 'debe'} ${d === diaVisto && 'elegido'} ${d === hoy && 'mes-hoy'}">
        <button type="button" data-accion="multas-dia" data-valor="${d}" aria-pressed="${String(d === diaVisto)}" aria-label="${diaLargo(d)}: ${plural(ms.length, 'multa')}, ${euros(total(ms))}">
        ${numero}<span class="mes-marca">${euros(total(ms))}</span></button></li>`;
    })}</ol>
    <p class="mes-leyenda"><span><i class="multa"></i>Con multas</span><span><i class="debe"></i>Alguna sin pagar</span></p>
  </section>
  ${delMes.length ? html`<section>${cabeza}<ul class="lista">${vistas.map(s => filaMulta(s, true))}</ul></section>` : html`<p class="nota">No hay multas este mes.</p>`}`;
}
