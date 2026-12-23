// Gráficos de asistencia que comparten Entrenos, Datos y la ficha. Clases con prefijo as- (css/asistencia.css).
// Los cálculos, en js/asistencia.js.
import { html, icono, plural, aFecha, diaISO, diaLargo } from './ui.js';
import { anillo, leyenda } from './graficos.js';
import { resumir, porGrupos, motivosDe, rachaDe, porQue, iconoMotivo, excusada, mesDe } from './asistencia.js';

if (!document.querySelector('link[data-asistencia]')) {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/asistencia.css' });
  l.dataset.asistencia = '';
  document.head.append(l);
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const nombreMes = m => MESES[Number(m.slice(5)) - 1];
export const pct = parte => (parte == null ? '–' : `${Math.round(parte * 100)} %`);
export const PUNTUAL = 'var(--azul)', TARDE = 'var(--cielo)', FALTO = 'var(--sup-3)';
const LEYENDA = [{ texto: 'A su hora', color: PUNTUAL }, { texto: 'Tarde', color: TARDE }, { texto: 'No vino', color: FALTO }];
export const claseDe = m => (m.estado === 'VIENE' ? (m.tarde ? 'tarde' : 'vino') : m.estado === 'MARGEN' ? 'margen' : excusada(m) ? 'baja' : 'falta');
export const textoDe = m => (m.estado === 'VIENE' ? (m.tarde ? 'Vino, pero tarde' : 'Vino') : m.estado === 'MARGEN' ? 'Al margen' : `No vino: ${porQue(m.motivo).toLowerCase()}`);

/** Cómo se reparte cada mes: a su hora, tarde y ausencias, sobre los entrenos que cuentan. `marcas`, por fecha. */
export function mesAMes(marcas, nota) {
  const meses = porGrupos(marcas, mesDe).map(([m, l]) => ({ m, ...resumir(l) }));
  if (meses.length < 2) return '';
  return html`<section><h2>Mes a mes</h2>${nota && html`<p class="panel-nota">${nota}</p>`}${leyenda(LEYENDA)}
    <ol class="as-meses">${meses.map(x => html`<li aria-label="${nombreMes(x.m)}: ${x.cuenta ? `${pct(x.parte)} de asistencia, ${plural(x.tarde, 'retraso')} y ${plural(x.cuenta - x.vino, 'ausencia')}` : 'de baja todo el mes'}">
      <b>${pct(x.parte)}</b><span class="as-pila">${x.cuenta > 0 && html`<i class="falta" style="flex:${x.cuenta - x.vino}"></i><i class="tarde" style="flex:${x.tarde}"></i><i class="vino" style="flex:${x.vino - x.tarde}"></i>`}</span>
      <small>${nombreMes(x.m).slice(0, 3)}</small></li>`)}</ol></section>`;
}

/** Por qué se falta, de más a menos. */
export function porQueFaltan(marcas, titulo) {
  const lista = motivosDe(marcas), n = lista.reduce((t, [, x]) => t + x, 0);
  if (!n) return '';
  return html`<section><h2>${titulo}</h2><p class="panel-nota">${plural(n, 'ausencia')}. Las lesiones y enfermedades no bajan el porcentaje</p>
    <ul class="as-motivos">${lista.map(([k, x]) => html`<li>${icono(iconoMotivo(k))}<span><span>${porQue(k)}<b>${x}</b></span><i style="--n:${x / lista[0][1]}"></i></span><small>${Math.round(x / n * 100)} %</small></li>`)}</ul></section>`;
}

/** Cada entreno en su día, un renglón por mes. Con `enlazar`, lleva al entreno. */
export function diaADia(marcas, enlazar) {
  const meses = porGrupos(marcas, mesDe).reverse();
  const celda = m => {
    const n = Number(diaISO(aFecha(m.fecha)).slice(8)), c = claseDe(m), texto = `${diaLargo(m.fecha)}: ${textoDe(m).toLowerCase()}`;
    return html`<li>${enlazar ? html`<a class="${c}" href="#/entreno/${m.id}" title="${texto}" aria-label="${texto}">${n}</a>` : html`<span class="${c}" title="${texto}" aria-label="${texto}">${n}</span>`}</li>`;
  };
  const hay = k => marcas.some(m => claseDe(m) === k);
  return html`<section><h2>Día a día</h2>
    <ul class="as-clave">${[['vino', 'Vino'], ['tarde', 'Tarde'], ['margen', 'Al margen'], ['falta', 'No vino'], ['baja', 'Lesión o enfermedad']].filter(([k]) => hay(k)).map(([k, t]) => html`<li><i class="${k}"></i>${t}</li>`)}</ul>
    <dl class="as-dias">${meses.map(([m, l]) => html`<div><dt>${nombreMes(m).slice(0, 3)}</dt><dd><ol>${l.map(celda)}</ol></dd></div>`)}</dl></section>`;
}

/** Resumen de una persona en un anillo. `media`: la del equipo, de 0 a 1, si se puede enseñar. */
export function cabezaPersona(marcas, { media = null, titulo = 'Asistencia', accion = '' } = {}) {
  const r = resumir(marcas), racha = rachaDe(marcas), dif = media != null && r.parte != null && Math.round((r.parte - media) * 100);
  return html`<section class="as-persona"><header class="titulo-seccion"><h2>${titulo}</h2>${accion}</header>
    <div class="as-anillo">${anillo([{ valor: r.vino - r.tarde, color: PUNTUAL }, { valor: r.tarde, color: TARDE }], r.cuenta || 1, pct(r.parte), r.cuenta ? `${r.vino} de ${r.cuenta}` : 'De baja')}
      ${leyenda([{ texto: 'A su hora', valor: r.vino - r.tarde, color: PUNTUAL }, { texto: 'Tarde', valor: r.tarde, color: TARDE }, ...(r.margen ? [{ texto: 'Al margen', valor: r.margen, color: FALTO }] : []), { texto: 'No vino', valor: r.faltas, color: FALTO },
        ...(r.excusadas ? [{ texto: 'De baja', valor: r.excusadas, color: 'transparent;box-shadow:inset 0 0 0 1.5px var(--suave)' }] : [])])}</div>
    <p class="as-rachas"><span><b>${racha.ahora}</b> seguidos ahora</span><span><b>${racha.mejor}</b> mejor racha</span>${dif !== false && html`<span><b>${dif > 0 ? '+' : ''}${dif}</b> puntos frente al equipo</span>`}</p></section>`;
}

/** Todo lo de una persona, listo para un panel. */
export const persona = (marcas, { media, titulo, accion, enlazar, faltas = 'Por qué ha faltado' } = {}) =>
  html`${cabezaPersona(marcas, { media, titulo, accion })}${mesAMes(marcas)}${porQueFaltan(marcas, faltas)}${diaADia(marcas, enlazar)}`;

/** Una columna por entreno con cuántos vinieron. Al tocarla se lee debajo. `elegida`: id del entreno. */
export function columnas(lista, elegida, { titulo = 'Cuántos vienen', accion = '' } = {}) {
  if (lista.length < 2) return '';
  const datos = lista.map(s => ({ s, ...resumir(s.marcas), van: s.marcas.filter(m => m.estado === 'VIENE').length }));
  const max = Math.max(...datos.map(d => d.van), 1), media = datos.reduce((t, d) => t + d.van, 0) / datos.length;
  const ver = datos.find(d => d.s.entreno.id === elegida) ?? datos.at(-1);
  const motivos = motivosDe(ver.s.marcas).slice(0, 3).map(([k, n]) => `${n} ${porQue(k).toLowerCase()}`).join(', ');
  let antes = '';
  return html`<section class="as-sesiones"><header class="titulo-seccion"><h2>${titulo}</h2>${accion}</header>${leyenda([LEYENDA[0], LEYENDA[1]])}
    <div class="as-marco"><span class="as-media" style="--y:${media / max}"><small>Media ${Math.round(media)}</small></span>
      <ol class="as-columnas" tabindex="-1">${datos.map(d => {
        const m = mesDe(d.s), cambia = m !== antes;
        antes = m;
        return html`<li class="${cambia && 'as-mes'}"><button type="button" data-accion="ver-sesion" data-valor="${d.s.entreno.id}" aria-pressed="${String(d === ver)}" aria-label="${diaLargo(d.s.fecha)}: vinieron ${d.van}, ${d.tarde} tarde">
          <span class="as-columna" style="--n:${d.van / max}"><i class="tarde" style="flex:${d.tarde}"></i><i class="vino" style="flex:${d.van - d.tarde}"></i></span></button>${cambia && html`<small>${nombreMes(m).slice(0, 3)}</small>`}</li>`;
      })}</ol></div>
    <a class="as-lectura" href="#/entreno/${ver.s.entreno.id}"><span><strong>${diaLargo(ver.s.fecha)}</strong><small>${ver.s.entreno.titulo}${ver.tarde ? ` · ${plural(ver.tarde, 'retraso')}` : ''}${motivos ? ` · ${motivos}` : ''}</small></span><b>${ver.van}<small>/${ver.s.marcas.length}</small></b>${icono('siguiente')}</a></section>`;
}
/** Deja a la vista la columna elegida. */
export function centrarColumnas(el) {
  const caja = el.querySelector('.as-columnas'), li = caja?.querySelector('[aria-pressed=true]')?.parentElement;
  if (li) caja.scrollLeft = li.offsetLeft - caja.clientWidth * .7;
}
