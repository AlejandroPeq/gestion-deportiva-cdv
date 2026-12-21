// Vistas alternativas de la temporada (pestañas Calendario y Resultados):
// línea de tiempo, mes en cuadrícula, evolución de puntos y tarjetas de marcador.
// Clases con prefijo tl-, mes-, evo- y marc-.
import { CLUB } from '../config.js';
import { resultado, jugados } from '../calculos.js';
import { html, icono, dia, hora, diaISO, aFecha, plural } from '../ui.js';
import { nombreEquipo, equipos, adjudicado, filaPartido, etiquetaPartido, tipoPartido } from './comunes.js';
import { faltaEn } from '../pendientes.js';

const RESULTADO = { V: 'Victoria', E: 'Empate', D: 'Derrota' };
export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const casa = p => p.local_visitante === 'LOCAL';
const horaDe = p => (hora(p.fecha) === '00:00' ? 'Sin hora' : hora(p.fecha));
const marcador = p => { const [a, b] = equipos(p); return `${a[1]}-${b[1]}`; };
/** Jugado de verdad: con resultado y ya en su fecha (un adjudicado espera a su día). */
const hecho = p => p.estado === 'JUGADO' && !adjudicado(p);
const texto = p => [etiquetaPartido(p), dia(p.fecha), nombreEquipo(p.rival), casa(p) ? 'en casa' : 'fuera',
  hecho(p) ? `${RESULTADO[resultado(p)]} ${marcador(p)}` : horaDe(p)].join(', ');

// ---- Línea de tiempo -----------------------------------------------------------
/** Toda la temporada en vertical, por meses; la marca "Hoy" separa lo jugado de lo que queda. */
export function lineaTiempo(ps) {
  const corte = ps.findIndex(p => !hecho(p));
  const n = jugados(ps).length;
  let mesAnterior = '';
  const pasos = ps.map((p, i) => {
    const r = hecho(p) ? resultado(p) : null;
    const m = MESES[aFecha(p.fecha).getMonth()];
    const cabeza = m !== mesAnterior;
    mesAnterior = m;
    const [numero] = dia(p.fecha).split(' ');
    return html`${i === corte && html`<li class="tl-hoy" data-hoy><span>Hoy</span></li>`}
      ${cabeza && html`<li class="tl-mes">${m}</li>`}
      <li class="tl-paso ${r ? `es-${r}` : 'pendiente'} ${i === corte && 'siguiente'}"><a href="#/partido/${p.id}" aria-label="${texto(p)}">
        <span class="tl-punto">${r ?? icono(casa(p) ? 'inicio' : 'mapa')}</span>
        <span class="tl-dia"><b>${numero}</b>${p.jornada && html`<small>J${p.jornada}</small>`}</span>
        <span class="tl-cuerpo"><strong>${nombreEquipo(p.rival)}</strong><small>${tipoPartido(p)}${casa(p) ? 'En casa' : 'Fuera'}${i === corte ? ' · Próximo partido' : ''}${adjudicado(p) ? ' · Adjudicado' : ''}</small></span>
        <span class="tl-dato">${r ? marcador(p) : adjudicado(p) ? marcador(p) : horaDe(p)}</span>
      </a></li>`;
  });
  return html`<section class="tl" aria-label="Línea de tiempo de la temporada">
    <div class="tl-resumen"><span><b>${n}</b> jugados · <b>${ps.length - n}</b> por jugar</span>
      <span class="tl-progreso" aria-hidden="true"><i style="width:${n / ps.length * 100}%"></i></span>
      <span class="tl-leyenda"><i class="es-V"></i>Victoria<i class="es-E"></i>Empate<i class="es-D"></i>Derrota<i class="pendiente"></i>Por jugar</span></div>
    <ol class="tl-pista">${pasos}${corte < 0 && html`<li class="tl-hoy" data-hoy><span>Hoy</span></li>`}</ol>
  </section>`;
}
/** Al abrir la línea de tiempo, deja "Hoy" a la vista con los últimos jugados encima. */
export function centrarLinea(el) {
  const hoy = el.querySelector('[data-hoy]');
  if (!hoy) return;
  const y = hoy.getBoundingClientRect().top + scrollY - innerHeight * .35;
  scrollTo({ top: Math.max(y, 0), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// ---- Mes -------------------------------------------------------------------------
const clave = d => d.slice(0, 7); // AAAA-MM
const sumarMes = (m, n) => { const d = new Date(`${m}-01T12:00`); d.setMonth(d.getMonth() + n); return diaISO(d).slice(0, 7); };
/** Mes que se ve al entrar: el del próximo partido, o el del último si ya no quedan. */
export function mesInicial(ps) {
  const p = ps.find(x => !hecho(x)) ?? ps.at(-1);
  return clave(p ? diaISO(aFecha(p.fecha)) : diaISO());
}

export function mes(ps, actual) {
  const meses = [...new Set(ps.map(p => clave(diaISO(aFecha(p.fecha)))))];
  const [primero, ultimo] = [meses[0] ?? actual, meses.at(-1) ?? actual];
  const delMes = ps.filter(p => clave(diaISO(aFecha(p.fecha))) === actual);
  // Si coinciden dos el mismo día, en la casilla va el de liga; en la lista de abajo salen los dos.
  const porDia = new Map([...delMes].sort((a, b) => (a.competicion === 'LIGA') - (b.competicion === 'LIGA')).map(p => [diaISO(aFecha(p.fecha)), p]));
  const inicio = new Date(`${actual}-01T12:00`);
  const hueco = (inicio.getDay() + 6) % 7; // lunes primero
  const dias = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
  const hoy = diaISO();
  const celdas = [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => `${actual}-${String(i + 1).padStart(2, '0')}`)];
  const [a, m] = actual.split('-');

  return html`<section class="mes" aria-label="Calendario mensual">
    <header class="mes-cabeza">
      <button type="button" class="boton-icono" data-accion="cambiar-mes" data-valor="-1" aria-label="Mes anterior" ${actual <= primero && 'disabled'}>${icono('atras')}</button>
      <h2>${MESES[Number(m) - 1]} <span>${a}</span></h2>
      <button type="button" class="boton-icono" data-accion="cambiar-mes" data-valor="1" aria-label="Mes siguiente" ${actual >= ultimo && 'disabled'}>${icono('siguiente')}</button>
    </header>
    <div class="mes-semana" aria-hidden="true">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => html`<span>${d}</span>`)}</div>
    <ol class="mes-rejilla">${celdas.map(d => {
      if (!d) return html`<li class="mes-vacio" aria-hidden="true"></li>`;
      const p = porDia.get(d), r = p && hecho(p) ? resultado(p) : null;
      const numero = html`<b>${Number(d.slice(8))}</b>`;
      if (!p) return html`<li class="${d === hoy && 'mes-hoy'}">${numero}</li>`;
      return html`<li class="mes-partido ${p.competicion !== 'LIGA' && 'propio'} ${casa(p) ? 'casa' : 'fuera'} ${r ? `es-${r}` : 'pendiente'} ${d === hoy && 'mes-hoy'}"><a href="#/partido/${p.id}" aria-label="${texto(p)}">
        ${numero}<span class="mes-marca">${r ? marcador(p) : horaDe(p) === 'Sin hora' && p.jornada ? `J${p.jornada}` : horaDe(p)}</span></a></li>`;
    })}</ol>
    <p class="mes-leyenda"><span><i class="casa"></i>En casa</span><span><i class="fuera"></i>Fuera</span><span><i class="es-V"></i>V</span><span><i class="es-E"></i>E</span><span><i class="es-D"></i>D</span>${delMes.some(p => p.competicion !== 'LIGA') && html`<span><i class="propio"></i>Amistoso o copa</span>`}</p>
  </section>
  ${delMes.length > 0 ? html`<ul class="lista">${delMes.map(p => filaPartido(p, faltaEn(p.id)))}</ul>` : html`<p class="nota">No hay partidos este mes.</p>`}`;
}
export const otroMes = (actual, n) => sumarMes(actual, n);

// ---- Evolución -----------------------------------------------------------------
/** Puntos acumulados jornada a jornada frente al máximo posible; debajo, goles de cada partido. */
export function evolucion(ps) {
  const lista = jugados(ps);
  if (lista.length < 2) return html`<p class="nota">La evolución aparecerá a partir de la segunda jornada jugada.</p>`;
  let acumulado = 0;
  const puntos = lista.map(p => { const r = resultado(p); acumulado += r === 'V' ? 3 : r === 'E' ? 1 : 0; return { p, r, total: acumulado }; });
  const W = 340, H = 190, iz = 26, de = 12, ar = 14, ab = 22;
  const maxY = Math.max(lista.length * 3, 3);
  const x = i => iz + (lista.length === 1 ? 0 : i / (lista.length - 1)) * (W - iz - de);
  const y = v => ar + (1 - v / maxY) * (H - ar - ab);
  const linea = puntos.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q.total).toFixed(1)}`).join(' ');
  const area = `${linea} L${x(puntos.length - 1).toFixed(1)} ${y(0)} L${x(0)} ${y(0)} Z`;
  const ideal = `M${x(0)} ${y(3)} L${x(lista.length - 1)} ${y(lista.length * 3)}`;
  const marcas = [0, Math.round(maxY / 2), maxY];
  const ultimo = puntos.at(-1);
  const golMax = Math.max(...lista.map(p => Math.max(p.goles_favor, p.goles_contra)), 1);

  return html`
    <section class="panel evo">
      <header class="evo-cabeza"><h2>Puntos acumulados</h2>
        <p><b>${ultimo.total}</b> de ${lista.length * 3} posibles · ${Math.round(ultimo.total / (lista.length * 3) * 100)}%</p></header>
      <p class="evo-leyenda"><span><i class="evo-l-real"></i>Puntos del equipo</span><span><i class="evo-l-ideal"></i>Ganándolo todo</span></p>
      <svg class="evo-grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="Puntos acumulados: ${puntos.map(q => `J${q.p.jornada} ${q.total}`).join(', ')}">
        ${marcas.map(v => html`<line class="evo-rejilla" x1="${iz}" x2="${W - de}" y1="${y(v)}" y2="${y(v)}"/><text class="evo-eje" x="${iz - 6}" y="${y(v) + 3.5}" text-anchor="end">${v}</text>`)}
        <path class="evo-ideal" d="${ideal}"/>
        <path class="evo-area" d="${area}"/>
        <path class="evo-linea" d="${linea}"/>
        ${puntos.map((q, i) => html`<g class="evo-punto"><title>J${q.p.jornada} · ${nombreEquipo(q.p.rival)} ${marcador(q.p)} (${RESULTADO[q.r]}) · ${q.total} puntos</title>
          <circle class="es-${q.r}" cx="${x(i)}" cy="${y(q.total)}" r="5"/><circle class="evo-toque" cx="${x(i)}" cy="${y(q.total)}" r="13"/>
          ${(i === 0 || i === puntos.length - 1 || i % 2 === 0) && html`<text class="evo-eje" x="${x(i)}" y="${H - 6}" text-anchor="middle">J${q.p.jornada}</text>`}</g>`)}
      </svg>
    </section>
    <section class="panel evo">
      <header class="evo-cabeza"><h2>Goles por partido</h2>
        <p><b>${lista.reduce((s, p) => s + p.goles_favor, 0)}</b> a favor · <b>${lista.reduce((s, p) => s + p.goles_contra, 0)}</b> en contra</p></header>
      <p class="evo-leyenda"><span><i class="evo-l-favor"></i>A favor</span><span><i class="evo-l-contra"></i>En contra</span></p>
      <ol class="evo-goles">${lista.map(p => html`<li title="J${p.jornada} · ${nombreEquipo(p.rival)} ${marcador(p)}">
        <span class="evo-col"><i class="favor" style="height:${p.goles_favor / golMax * 100}%;min-height:${p.goles_favor ? 16 : 0}px">${p.goles_favor || ''}</i></span>
        <span class="evo-col abajo"><i class="contra" style="height:${p.goles_contra / golMax * 100}%;min-height:${p.goles_contra ? 16 : 0}px">${p.goles_contra || ''}</i></span>
        <small>J${p.jornada}</small></li>`)}</ol>
    </section>`;
}

// ---- Marcadores ----------------------------------------------------------------
/** Una tarjeta por partido jugado, como un marcador de estadio. */
export function marcadores(ps) {
  const lista = [...jugados(ps)].reverse();
  return html`<ol class="marc">${lista.map(p => {
    const [a, b] = equipos(p), r = resultado(p);
    return html`<li class="marc-tarjeta es-${r}"><a href="#/partido/${p.id}" aria-label="${texto(p)}">
      <span class="marc-arriba"><span>${p.jornada ? `J${p.jornada} · ` : tipoPartido(p)}${dia(p.fecha)}</span><b class="marca-resultado ${r}">${r}</b></span>
      <span class="marc-equipo ${casa(p) && 'nuestro'}"><span>${casa(p) ? CLUB.medio : a[0]}</span><b>${a[1]}</b></span>
      <span class="marc-equipo ${!casa(p) && 'nuestro'}"><span>${casa(p) ? b[0] : CLUB.medio}</span><b>${b[1]}</b></span>
      <small class="marc-pie">${casa(p) ? 'En casa' : 'Fuera'}</small></a></li>`;
  })}</ol>
  <p class="nota">${plural(lista.length, 'partido jugado', 'partidos jugados')}, del más reciente al más antiguo.</p>`;
}
