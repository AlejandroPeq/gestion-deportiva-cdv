// El simulador de la clasificación: se ponen resultados y la tabla se mueve al momento.
// Todo vive en esta página: no se escribe nada en la base de datos ni en el móvil.
import { INTELIGENCIA } from '../config.js';
import { estado, config } from '../datos.js';
import { html, icono, dia, plural, segmentos } from '../ui.js';
import { nombreEquipo, tablaLiga } from '../vistas/comunes.js';
import { preparar, clasificar, camino, finales, prevision, alAzar } from './simular.js';
import { nombreDe, espera, pliegue, escudo, pc } from './piezas.js';

const S = INTELIGENCIA.simulador;
const puestos = new Map();  // id de partido -> [goles local, goles visitante]
let jornada = null, abierto = null, foco = null, hasta = 'jornada', ver = 'partidos';
let base = null, con = null; // se rehace solo si llegan datos nuevos

function basePara() {
  const claves = [estado.partidos_liga, estado.clasificacion, estado.temporada];
  if (!base || claves.some((x, i) => x !== con[i])) {
    con = claves; base = preparar(estado, tablaLiga(estado, config())); real = clasificar(base); inicio = null;
    [...puestos.keys()].forEach(id => base.abiertos.some(p => p.id === id) || puestos.delete(id)); // ya se ha jugado
  }
  return base;
}
let real = [], inicio = null;
const yo = () => config()?.rffm_equipo;
const quien = () => (base.vivos.has(foco) ? foco : yo());
const nuestro = p => p.rffm_local === yo() || p.rffm_visitante === yo();
const deJornada = j => base.partidos.filter(p => p.jornada === j && !p.hecho).sort((a, b) => nuestro(b) - nuestro(a) || a.fecha?.localeCompare(b.fecha) || 0);
const abiertosDe = j => base.abiertos.filter(p => p.jornada === j);
/** Un aplazado: su jornada ya la han jugado los demás. */
const aplazada = j => j <= base.jugadas;

// ---- Partidos -----------------------------------------------------------------------------
function fila(p) {
  const r = puestos.get(p.id), local = nombreDe(p.rffm_local, p.local), visitante = nombreDe(p.rffm_visitante, p.visitante), mia = nuestro(p);
  if (p.fijo) return html`<li class="in-p fijo ${mia && 'mio'}"><span class="in-lado">${local}</span><span class="in-marcador"><b>${p.goles_local}</b><b>${p.goles_visitante}</b></span><span class="in-lado">${visitante}</span><small>Adjudicado: no se puede cambiar</small></li>`;
  const v = prevision(base, p), gana = !r ? null : r[0] > r[1] ? 'local' : r[0] < r[1] ? 'visitante' : 'empate', editando = abierto === p.id && r;
  const boton = (k, texto) => html`<button type="button" class="in-lado" data-accion="in-gana" data-id="${p.id}" data-valor="${k}" aria-pressed="${String(gana === k)}">${escudo({ nombre: texto, escudo: base.equipos.find(x => x.k === (k === 'local' ? p.rffm_local : p.rffm_visitante))?.escudo })}<span>${texto}</span></button>`;
  const pasos = i => html`<span class="in-pasos"><button type="button" data-accion="in-gol" data-id="${p.id}" data-lado="${i}" data-valor="1" aria-label="Un gol más de ${i ? visitante : local}">${icono('mas')}</button><button type="button" data-accion="in-gol" data-id="${p.id}" data-lado="${i}" data-valor="-1" ${!r?.[i] && 'disabled'} aria-label="Un gol menos de ${i ? visitante : local}"><i></i></button></span>`;
  return html`<li class="in-p ${mia && 'mio'} ${r && 'in-con'} ${editando && 'editando'}" data-p="${p.id}">${boton('local', local)}
    <button type="button" class="in-marcador" data-accion="in-gana" data-id="${p.id}" data-valor="empate" aria-pressed="${String(gana === 'empate')}" aria-label="${r ? `${r[0]} a ${r[1]}. Poner empate` : 'Empate'}">${r ? html`<b>${r[0]}</b><b>${r[1]}</b>` : html`<span>Empate</span>`}</button>
    ${boton('visitante', visitante)}
    <span class="in-prob" title="${pc(v.local)}, empate ${pc(v.empate)}, ${pc(v.visitante)}" aria-hidden="true"><i style="flex:${v.local}"></i><i style="flex:${v.empate}"></i><i style="flex:${v.visitante}"></i></span>
    ${editando && html`<div class="in-editar">${pasos(0)}<button type="button" data-accion="in-quitar" data-id="${p.id}">Quitar</button>${pasos(1)}</div>`}</li>`;
}
function partidos() {
  const l = deJornada(jornada), js = base.jornadas, i = js.indexOf(jornada), sig = js[i + 1], faltan = abiertosDe(jornada).filter(p => !puestos.has(p.id)).length;
  const fecha = l.find(p => !p.fijo)?.fecha;
  return html`<div class="in-jornadas fichas" role="group" aria-label="Jornada">${js.map(j => { const a = abiertosDe(j), n = a.filter(p => puestos.has(p.id)).length;
    return html`<button type="button" data-accion="in-jornada" data-valor="${j}" aria-pressed="${String(j === jornada)}" aria-label="Jornada ${j}${aplazada(j) ? ', partido aplazado' : ''}"><span>${j}</span><i class="${n === a.length ? 'lleno' : n ? 'medio' : ''}"></i></button>`; })}</div>
    <header class="in-j-cabeza"><h2>Jornada ${jornada}<small>${aplazada(jornada) ? 'Partido aplazado' : fecha ? dia(fecha) : ''}</small></h2>
      <div class="segmentos mini" role="group" aria-label="Hasta dónde se rellena">${[['jornada', 'Esta'], ['final', 'Hasta el final']].map(([k, t]) => html`<button type="button" data-accion="in-hasta" data-valor="${k}" aria-pressed="${String(hasta === k)}">${t}</button>`)}</div></header>
    <div class="in-rellenar">${[['probable', 'Probable'], ['azar', 'Al azar'], ['ganamos', 'Ganamos'], ['perdemos', 'Perdemos']].map(([k, t]) => html`<button type="button" data-accion="in-rellenar" data-valor="${k}">${t}</button>`)}</div>
    <ul class="in-partidos">${l.map(fila)}</ul>
    ${!faltan && sig && html`<button type="button" class="boton in-sigue" data-accion="in-jornada" data-valor="${sig}">Jornada ${sig}${icono('siguiente')}</button>`}
    ${pliegue('in-sim-partidos', html`<p>Toca un escudo para que gane ese equipo, o el centro para un empate. Después cambia los goles con los botones. La línea de debajo es lo que se espera: a la izquierda, que gane el de casa.</p><p>«Probable», «Al azar», «Ganamos» y «Perdemos» rellenan lo que falta, solo en esta jornada o hasta el final. Con las dos últimas, nuestros partidos cambian aunque ya tuvieran resultado.</p>`, 'Cómo se juega')}`;
}

// ---- Tabla --------------------------------------------------------------------------------
const mueve = (k, puesto) => real.find(f => f.k === k).puesto - puesto;
const flechas = n => html`<span class="in-mueve ${n > 0 ? 'sube' : n < 0 ? 'baja' : ''}">${n ? html`${icono('abajo')}${Math.abs(n)}` : ''}</span>`;
function tablaSim(t) {
  const coef = t.some(f => f.pj !== t[0].pj);
  return html`<table class="in-tabla"><thead><tr><th scope="col"><span class="oculto">Puesto</span></th><th scope="col">Equipo</th><th scope="col" title="Partidos jugados">PJ</th><th scope="col" title="Diferencia de goles">DG</th><th scope="col">Pts</th></tr></thead>
    <tbody>${t.map(f => { const n = mueve(f.k, f.puesto); return html`<tr data-k="${f.k}" class="${f.k === yo() && 'yo'} ${f.k === quien() && 'foco'}"><td><b>${f.puesto}</b>${flechas(n)}<span class="oculto">${n > 0 ? `sube ${n}` : n < 0 ? `baja ${-n}` : ''}</span></td>
      <th scope="row"><button type="button" data-accion="in-foco" data-valor="${f.k}">${escudo(f)}<span>${nombreDe(f.k, f.nombre)}</span></button></th><td>${f.pj}</td><td>${f.gf - f.gc > 0 ? '+' : ''}${f.gf - f.gc}</td><td><b>${f.puntos}</b></td></tr>`; })}</tbody></table>
    ${pliegue('in-sim-tabla', html`<p>Toca un equipo para seguir su camino. La flecha dice cuántos puestos se mueve frente a la tabla real.</p>${coef && html`<p>Cuando los equipos no llevan los mismos partidos, la RFFM ordena por puntos por partido. Por eso uno con menos puntos puede ir delante.</p>`}<p>Los empates a puntos se deshacen con los partidos entre ellos, si ya se han jugado todos, y si no, con la diferencia de goles.</p>`, 'Cómo se ordena')}`;
}

// ---- Camino y final --------------------------------------------------------------------------
function elCamino(k) {
  const c = camino(base, puestos, k), n = base.ultima, total = base.equipos.length, x = j => (j - .5) / n * 100, y = p => (p - .5) / total * 100, punto = q => `${x(q.jornada)},${y(q.puesto)}`;
  const reales = c.filter(q => !q.simulada), sim = c.filter(q => q.simulada), ultimo = c.at(-1);
  return html`<div class="in-camino"><div class="in-camino-ejes" aria-hidden="true"><small>1.º</small><small>${Math.ceil(total / 2)}.º</small><small>${total}.º</small></div>
    <div class="in-camino-caja" role="img" aria-label="Puesto tras cada jornada: ${c.map(q => q.puesto).join(', ')}"><span class="in-hoy" style="left:${base.jugadas / n * 100}%"><small>Hoy</small></span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${reales.map(punto).join(' ')}"/>${sim.length > 0 && html`<polyline class="sim" points="${[reales.at(-1), ...sim].filter(Boolean).map(punto).join(' ')}"/>`}</svg>
      ${ultimo && html`<b class="${ultimo.simulada && 'sim'} ${x(ultimo.jornada) > 90 && 'izq'}" style="left:${x(ultimo.jornada)}%;top:${y(ultimo.puesto)}%">${ultimo.puesto}.º</b>`}</div></div>`;
}
function elFinal(k) {
  const f = finales(base, puestos, k);
  if (!puestos.size || !inicio || inicio.k !== k) inicio = { k, puestos: puestos.size ? finales(base, new Map(), k).puestos : f.puestos };
  const max = Math.max(...f.puestos, ...inicio.puestos), sin = inicio.puestos;
  const hastaMeta = (l, n) => l.slice(0, n).reduce((t, x) => t + x, 0), pct = v => (v > 0 && v < .01 ? '<1 %' : v < 1 && v > .99 ? '>99 %' : pc(v));
  return html`<p class="in-final-frase">${f.faltan ? html`Acabaría <b>${f.probable}.º</b> en el caso más repetido, con unos <b>${Math.round(f.puntos)}</b> puntos.` : html`Con todo puesto, acaba <b>${f.probable}.º</b> con <b>${Math.round(f.puntos)}</b> puntos.`}</p>
    <div class="in-histo" role="img" aria-label="${f.puestos.map((v, i) => v >= .01 && `${i + 1}.º, ${pc(v)}`).filter(Boolean).join('; ')}">${f.puestos.map((v, i) => html`<span class="${i + 1 === f.probable && 'mas'}"><em style="--h:${v / max}">${v >= .05 && Math.round(v * 100)}</em><i class="antes" style="--h:${sin[i] / max}"></i><i style="--h:${v / max}"></i><small>${i + 1}</small></span>`)}</div>
    <ul class="in-metas">${S.metas.filter(([n]) => n <= base.equipos.length).map(([n, texto]) => { const a = hastaMeta(f.puestos, n), d = Math.round((a - hastaMeta(sin, n)) * 100); return html`<li><span>${texto}</span><b>${pct(a)}</b><small class="${d > 0 ? 'sube' : d < 0 ? 'baja' : ''}">${d ? `${d > 0 ? '+' : '−'}${Math.abs(d)}` : ''}</small></li>`; })}</ul>
    ${pliegue('in-sim-final', html`<p>Se juega ${S.partidas.toLocaleString('es-ES')} veces lo que falta, con lo que marca y encaja cada equipo y la ventaja de jugar en casa, y se cuenta en qué puesto acaba. Lo que pongas tú no cambia. La silueta de detrás es lo que se esperaba antes de tocar nada.</p><p>Es una estimación: no sabe de bajas, refuerzos ni rachas.</p>`)}`;
}

/** Lo que nunca se pierde de vista en el móvil: nuestro puesto y los de alrededor. */
function marcha(t) {
  const f = t.find(x => x.k === quien()), n = mueve(f.k, f.puesto), i = f.puesto - 1, desde = Math.max(0, Math.min(i - 1, t.length - 3));
  return html`<div class="in-marcha-yo"><strong>${f.puesto}.º</strong>${flechas(n)}<small>${f.puntos} puntos</small></div>
    <ol>${t.slice(desde, desde + 3).map(x => html`<li class="${x.k === f.k && 'yo'}"><span>${x.puesto}</span><span>${nombreDe(x.k, x.nombre)}</span><b>${x.puntos}</b></li>`)}</ol>
    <button type="button" data-accion="in-vaciar" ${!puestos.size && 'disabled'} aria-label="Quitar todos los resultados">${icono('papelera')}</button>`;
}
const cuantos = () => (puestos.size ? plural(puestos.size, 'resultado puesto', 'resultados puestos') : S.aviso);

export function pintarSimulador() {
  basePara();
  if (!base.equipos.length || !base.vivos.has(yo())) return espera('Hace falta la clasificación del grupo. Llega con la próxima lectura de la RFFM.');
  if (!base.jornadas.length) return espera('No quedan partidos por jugar: la clasificación ya es la definitiva.', 'trofeo');
  if (!base.jornadas.includes(jornada)) jornada = base.jornadas.find(j => !aplazada(j)) ?? base.jornadas[0];
  const t = clasificar(base, puestos);
  return html`<div class="in-sim" data-ver="${ver}">
    <header class="in-sim-cabeza"><a class="in-atras" href="#/estadisticas/inteligencia" aria-label="Volver al equipo">${icono('atras')}</a><div><h2>${S.titulo}</h2><small data-parte="cuantos">${cuantos()}</small></div></header>
    <div class="in-marcha" data-parte="marcha">${marcha(t)}</div>
    ${segmentos('in-ver', [['partidos', 'Partidos'], ['tabla', 'Tabla'], ['final', 'Final']], ver, 'Qué se ve')}
    <section class="panel in-s-partidos" data-de="partidos" data-parte="partidos">${partidos()}</section>
    <section class="panel in-s-tabla" data-de="tabla" data-parte="tabla">${tablaSim(t)}</section>
    <section class="panel in-s-final" data-de="final" data-parte="final">${final()}</section></div>`;
}
const final = () => { const k = quien(), n = nombreEquipo(base.equipos.find(x => x.k === k).nombre); return html`<header class="in-j-cabeza"><h2>${k === yo() ? 'Nuestro camino' : n}<small>Puesto tras cada jornada</small></h2>${k !== yo() && html`<button type="button" class="in-suave" data-accion="in-foco" data-valor="${yo()}">Volver al nuestro</button>`}</header>${elCamino(k)}<h3>Dónde acabaría</h3>${elFinal(k)}`; };

// ---- Mover la tabla sin repintar la pantalla -----------------------------------------------------
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let enCola = 0;
function mover(el, soloFinal) {
  const parte = k => el.querySelector(`[data-parte=${k}]`), t = clasificar(base, puestos), tabla = parte('tabla');
  const poner = (k, x) => { const c = parte(k), foco = c.contains(document.activeElement) && document.activeElement.dataset, tira = c.querySelector('.fichas')?.scrollLeft;
    c.innerHTML = x;
    if (tira != null) c.querySelector('.fichas').scrollLeft = tira;
    if (foco?.accion) c.querySelector(Object.entries(foco).map(([a, v]) => `[data-${a.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`)}="${CSS.escape(v)}"]`).join(''))?.focus({ preventScroll: true }); };
  const antes = new Map([...tabla.querySelectorAll('tr[data-k]')].map(f => [f.dataset.k, f.getBoundingClientRect().top - tabla.getBoundingClientRect().top]));
  if (!soloFinal) poner('partidos', partidos());
  poner('cuantos', html`${cuantos()}`); poner('marcha', marcha(t)); poner('tabla', tablaSim(t));
  if (!quieto()) tabla.querySelectorAll('tr[data-k]').forEach(f => {
    const d = antes.get(f.dataset.k) - (f.getBoundingClientRect().top - tabla.getBoundingClientRect().top);
    if (d) { f.style.zIndex = d > 0 ? 1 : 0; f.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3, 1.15, .4, 1)' }); }
  });
  // Miles de finales: se calculan cuando la tabla ya se está moviendo.
  clearTimeout(enCola);
  enCola = setTimeout(() => { if (el.isConnected && parte('final')) poner('final', final()); }, quieto() ? 0 : 60);
}
const vistaDe = b => b.closest('.in-sim');
function irA(j) { jornada = Number(j); abierto = null; }
const poner = (p, r) => puestos.set(p.id, r.map(x => Math.max(0, Math.min(S.topeGoles, x))));
export const accionesSimulador = {
  'in-ver'(b) { ver = b.dataset.valor; const v = vistaDe(b); v.dataset.ver = ver; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); },
  'in-jornada'(b) { irA(b.dataset.valor); const v = vistaDe(b), sigue = b.classList.contains('in-sigue'); mover(v); if (sigue) v.querySelector('.in-jornadas [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); },
  'in-hasta'(b) { hasta = b.dataset.valor; mover(vistaDe(b)); },
  'in-gana'(b) {
    const { id, valor } = b.dataset, p = base.abiertos.find(x => x.id === id), r = puestos.get(id), ahora = r && (r[0] > r[1] ? 'local' : r[0] < r[1] ? 'visitante' : 'empate');
    if (ahora !== valor) poner(p, valor === 'empate' ? S.empate : valor === 'local' ? S.victoria : [...S.victoria].reverse());
    else if (abierto === id) puestos.delete(id); // otro toque en lo mismo lo quita
    abierto = puestos.has(id) ? id : null;
    mover(vistaDe(b));
  },
  'in-gol'(b) { const { id, lado, valor } = b.dataset, r = [...puestos.get(id)]; r[lado] += Number(valor); poner({ id }, r); mover(vistaDe(b)); },
  'in-quitar'(b) { puestos.delete(b.dataset.id); abierto = null; mover(vistaDe(b)); },
  'in-foco'(b) { foco = Number(b.dataset.valor); mover(vistaDe(b), true); },
  'in-vaciar'(b) { puestos.clear(); abierto = null; mover(vistaDe(b)); },
  'in-rellenar'(b) {
    const que = b.dataset.valor;
    base.abiertos.filter(p => (hasta === 'final' ? p.jornada >= jornada : p.jornada === jornada)).forEach(p => {
      const forzado = nuestro(p) && (que === 'ganamos' || que === 'perdemos');
      if (puestos.has(p.id) && !forzado && que !== 'azar') return;
      if (forzado) { const gana = (p.rffm_local === yo()) === (que === 'ganamos'); poner(p, gana ? S.victoria : [...S.victoria].reverse()); } else poner(p, que === 'azar' ? alAzar(base, p) : prevision(base, p).marcador);
    });
    abierto = null;
    mover(vistaDe(b));
  },
};
/** Al entrar se ve centrada la jornada elegida. */
export function montarSimulador(el) { const b = el.querySelector('.in-jornadas [aria-pressed=true]'); if (b) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.clientWidth / 2 + b.offsetWidth / 2; }
