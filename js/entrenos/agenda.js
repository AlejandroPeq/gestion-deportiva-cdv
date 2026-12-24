// La agenda de entrenos en cronología, lista o mes, como Partidos > Calendario. Usa sus mismas clases
// (tl- y mes-, en css/app.css); lo propio lleva el prefijo ea- y está en css/entrenos.css.
import { estado } from '../datos.js';
import { ASISTENCIA } from '../config.js';
import { html, icono, plural, aFecha, diaISO, dia, diaLargo, hora } from '../ui.js';
import { listaLarga, nombreEquipo } from '../vistas/comunes.js';
import { MESES } from '../vistas/temporada.js';
import { porGrupos, resumir, mesDe } from '../asistencia.js';
import { asistentes, bloquesDe, finDe } from './datos.js';

export const VISTAS = [['linea', 'Cronología', 'cronologia'], ['lista', 'Lista', 'lista'], ['mes', 'Mes', 'partidos']];
const fSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });
const semana = v => { const t = fSemana.format(aFecha(v)); return t[0].toUpperCase() + t.slice(1); };
export const hecho = e => finDe(e) < Date.now();
export const marcasDe = e => asistentes(e).map(a => ({ estado: a.estado, motivo: a.razon, tarde: a.tarde }));
const nombreMes = m => MESES[Number(m.slice(5)) - 1];

/** Lo que se cuenta de un entreno: cuántos vinieron, faltas y retrasos. */
export function cuenta(e) {
  const ms = marcasDe(e), r = resumir(ms), vinieron = ms.filter(m => m.estado === 'VIENE').length, tarde = ms.filter(m => m.tarde).length;
  return { ...r, vinieron, tarde, faltan: ms.filter(m => m.estado === 'FALTA').length, de: ms.length };
}
/** Para una fila estrecha, donde ya se dice cuántos vinieron. */
export const conTarde = c => (c.tarde ? ` · ${c.tarde} tarde` : '');
export const enTexto = c => [plural(c.faltan, 'ausencia'), c.tarde && plural(c.tarde, 'retraso')].filter(Boolean).join(' · ');
const pct = p => (p == null ? '' : `${Math.round(p * 100)} %`);

export const barra = (lista, vista) => {
  const n = lista.filter(e => !e.cancelado && hecho(e)).length, quedan = lista.filter(e => !e.cancelado && !hecho(e)).length;
  return html`<div class="partidos-barra"><span class="partidos-cuenta"><b>${n}</b> ${n === 1 ? 'hecho' : 'hechos'} · <b>${quedan}</b> por hacer</span>
    <div class="segmentos vista-iconos" role="group" aria-label="Forma de ver">${VISTAS.map(([v, t, i]) =>
      html`<button type="button" data-accion="ver-como" data-valor="${v}" aria-pressed="${String(v === vista)}" aria-label="Ver en ${t.toLowerCase()}" title="${t}">${icono(i)}</button>`)}</div></div>`;
};

// ---- Cronología ----------------------------------------------------------------------
/** La temporada en vertical. El aro de cada entreno se llena según la asistencia. */
export function cronologia(lista) {
  const corte = lista.findIndex(e => !hecho(e)), sig = lista.find(e => !hecho(e) && !e.cancelado);
  let antes = '';
  const pasos = lista.map((e, i) => {
    const m = mesDe(e), cabeza = m !== antes, ya = hecho(e) && !e.cancelado, c = ya && cuenta(e);
    antes = m;
    const [n] = dia(e.fecha).split(' ');
    return html`${i === corte && html`<li class="tl-hoy" data-hoy><span>Hoy</span></li>`}
      ${cabeza && html`<li class="tl-mes">${nombreMes(m)}</li>`}
      <li class="tl-paso ${ya ? 'ea-hecho' : 'pendiente'} ${e.cancelado && 'ea-cancelado'} ${e === sig && 'siguiente'}"><a href="#/entreno/${e.id}" aria-label="${diaLargo(e.fecha)}, ${e.titulo}${e.cancelado ? ', suspendido' : ya ? `: vinieron ${c.vinieron} de ${c.de}` : `, a las ${hora(e.fecha)}`}">
        <span class="tl-punto" ${ya && html`style="--p:${(c.parte ?? 0) * 100}%"`}>${ya ? c.vinieron : icono(e.cancelado ? 'cerrar' : 'entrenos')}</span>
        <span class="tl-dia"><b>${n}</b><small>${semana(e.fecha).slice(0, 3)}</small></span>
        <span class="tl-cuerpo"><strong>${e.titulo}</strong><small>${e.cancelado ? 'Suspendido' : ya ? enTexto(c) : e === sig ? 'Próximo entreno' : plural(bloquesDe(e.id).length, 'ejercicio')}</small></span>
        <span class="tl-dato">${ya ? pct(c.parte) : hora(e.fecha)}</span></a></li>`;
  });
  return html`<section class="tl ea-tl" aria-label="Cronología de los entrenos">
    <div class="tl-resumen"><span class="ea-clave"><i></i>El aro se llena con la asistencia. Dentro, cuántos vinieron.</span></div>
    <ol class="tl-pista">${pasos}${corte < 0 && html`<li class="tl-hoy" data-hoy><span>Hoy</span></li>`}</ol></section>`;
}

// ---- Lista ---------------------------------------------------------------------------
export function porMeses(lista, fila) {
  const proximos = lista.filter(e => !hecho(e)), pasados = lista.filter(hecho).reverse(), PRIMEROS = 8, PROXIMOS = 4;
  // Los meses se cortan igual en lo que se ve y en lo que se despliega.
  const grupos = (l, antes) => html`${porGrupos(l, mesDe).map(([m, es]) => html`${m !== antes && html`<h3 class="ea-mes">${nombreMes(m)}</h3>`}<ul class="lista">${es.map(fila)}</ul>`)}`;
  const cabeza = pasados.slice(0, PRIMEROS), cola = pasados.slice(PRIMEROS);
  const cerca = proximos.slice(0, PROXIMOS), lejos = proximos.slice(PROXIMOS); // con el curso ya creado son decenas
  return html`
    ${proximos.length > 0 && html`<section><header class="titulo-seccion"><h2 class="con-contador">Por hacer<span class="contador"><b>${proximos.length}</b></span></h2></header>
      ${lejos.length > 2 ? listaLarga({ clave: 'entrenos-por-hacer', primeros: grupos(cerca), resto: grupos(lejos, mesDe(cerca.at(-1))), texto: `Ver ${plural(lejos.length, 'entreno')} más` }) : grupos(proximos)}</section>`}
    ${pasados.length > 0 && html`<section><header class="titulo-seccion"><h2 class="con-contador">Hechos<span class="contador"><b>${pasados.length}</b></span></h2></header>
      ${cola.length > 2 ? listaLarga({ clave: 'entrenos-hechos', primeros: grupos(cabeza), resto: grupos(cola, mesDe(cabeza.at(-1))), texto: `Ver ${plural(cola.length, 'entreno')} más` }) : grupos(pasados)}</section>`}`;
}

// ---- Mes -----------------------------------------------------------------------------
const sumar = (m, n) => { const d = new Date(`${m}-01T12:00`); d.setMonth(d.getMonth() + n); return diaISO(d).slice(0, 7); };
/** Se abre en el mes del próximo entreno o, si no hay, en el del último. */
export const mesInicial = lista => { const e = lista.find(x => !hecho(x)) ?? lista.at(-1); return e ? mesDe(e) : diaISO().slice(0, 7); };
export const otroMes = sumar;

export function mes(todos, actual, fila) {
  const meses = todos.map(mesDe), hoy = diaISO(), tope = sumar(hoy.slice(0, 7), ASISTENCIA.lejos);
  const primero = [hoy.slice(0, 7), ...meses].sort()[0], ultimo = [tope, ...meses].sort().at(-1);
  const del = todos.filter(e => mesDe(e) === actual), hechos = del.filter(e => hecho(e) && !e.cancelado);
  const porDia = new Map([...del].reverse().sort((a, b) => b.cancelado - a.cancelado).map(e => [diaISO(aFecha(e.fecha)), e]));
  const partidos = new Map(estado.partidos.filter(p => p.estado !== 'APLAZADO').map(p => [diaISO(aFecha(p.fecha)), p]));
  const inicio = new Date(`${actual}-01T12:00`), hueco = (inicio.getDay() + 6) % 7, dias = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
  const celdas = [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => `${actual}-${String(i + 1).padStart(2, '0')}`)];
  const total = resumir(hechos.flatMap(marcasDe));
  let hayPartido = false;
  return html`<section class="mes ea-mes-caja" aria-label="Calendario mensual">
    <header class="mes-cabeza">
      <button type="button" class="boton-icono" data-accion="cambiar-mes" data-valor="-1" aria-label="Mes anterior" ${actual <= primero && 'disabled'}>${icono('atras')}</button>
      <h2>${nombreMes(actual)} <span>${actual.slice(0, 4)}</span></h2>
      <button type="button" class="boton-icono" data-accion="cambiar-mes" data-valor="1" aria-label="Mes siguiente" ${actual >= ultimo && 'disabled'}>${icono('siguiente')}</button>
    </header>
    <div class="mes-semana" aria-hidden="true">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => html`<span>${d}</span>`)}</div>
    <ol class="mes-rejilla">${celdas.map(d => {
      if (!d) return html`<li class="mes-vacio" aria-hidden="true"></li>`;
      const e = porDia.get(d), p = partidos.get(d), ya = e && !e.cancelado && hecho(e), c = ya && cuenta(e);
      if (p) hayPartido = true;
      const dentro = html`<b>${Number(d.slice(8))}</b>${e && html`<span class="mes-marca">${e.cancelado ? 'No hay' : ya ? c.vinieron : hora(e.fecha)}</span>`}${p && html`<span class="ea-partido">${icono('gol')}</span>`}`;
      const rival = p ? `Partido contra ${nombreEquipo(p.rival)}` : '';
      const clase = `${d === hoy ? 'mes-hoy' : ''} ${e ? `ea-dia ${e.cancelado ? 'cancelado' : ya ? 'hecho' : 'pendiente'}` : ''}`;
      if (e) return html`<li class="${clase}" ${ya && html`style="--p:${Math.round((c.parte ?? 0) * 100)}%"`}><a href="#/entreno/${e.id}" aria-label="${diaLargo(d)}: ${e.titulo}${e.cancelado ? ', suspendido' : ya ? `, vinieron ${c.vinieron} de ${c.de}` : `, a las ${hora(e.fecha)}`}${rival ? `. ${rival}` : ''}">${dentro}</a></li>`;
      return html`<li class="${clase}">${estado.esEditor ? html`<button type="button" data-accion="dia" data-valor="${d}" aria-label="Crear un entreno el ${diaLargo(d)}${rival ? `. ${rival}` : ''}">${dentro}</button>` : dentro}</li>`;
    })}</ol>
    <p class="mes-leyenda"><span><i class="ea-hecho"></i>Cuántos vinieron</span><span><i class="ea-pendiente"></i>Por hacer</span>${hayPartido && html`<span>${icono('gol')}Partido</span>`}</p>
  </section>
  ${hechos.length > 0 && html`<p class="ea-resumen"><span><b>${hechos.length}</b> ${hechos.length === 1 ? 'entreno' : 'entrenos'}</span><span><b>${pct(total.parte)}</b> de asistencia</span><span><b>${total.tarde}</b> ${total.tarde === 1 ? 'retraso' : 'retrasos'}</span></p>`}
  ${del.length > 0 ? html`<ul class="lista">${del.map(fila)}</ul>` : html`<p class="nota">No hay entrenos este mes.${estado.esEditor && ' Toca un día para crear uno.'}</p>`}`;
}
