// El observatorio del vestuario: el índice de cohesión y compromiso, y de dónde sale.
import { INTELIGENCIA } from '../config.js';
import { estado } from '../datos.js';
import { proximo, partidosTemporada, porPlantilla, bajasVigentes, MOTIVOS_BAJA, rutaFicha } from '../calculos.js';
import { sesiones, falloSesiones } from '../asistencia.js';
import { repaso, cuantos } from '../disponibilidad.js';
import { html, icono, avatar, alias, aliasCorto, plural, dia, fichas } from '../ui.js';
import { nombreEquipo, listaLarga } from '../vistas/comunes.js';
import { conActa, entrenosDe, cohesion, semanas, personas, reparto, senales } from './plantel.js';
import { panel, espera, barra, pc, conSigno } from './piezas.js';

const V = INTELIGENCIA.vestuario;
let elegido = null, rumbo = 'todos';

const arco = (r, a, b) => { const p = t => { const x = (t * 2 - .5) * Math.PI; return `${50 + r * Math.cos(x)} ${50 + r * Math.sin(x)}`; }; return `M${p(a)}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${p(b)}`; };
function indice(c) {
  let a = 0;
  const total = c.partes.reduce((t, x) => t + x.peso, 0), hueco = .012;
  const trozos = c.partes.map(x => { const de = a / total + hueco / 2; a += x.peso; const largo = x.peso / total - hueco; return { ...x, de, largo }; });
  return html`<section class="in-heroe in-h-vestuario"><h2 class="oculto">Índice de cohesión y compromiso</h2>
    <div class="in-aro"><svg viewBox="0 0 100 100" aria-hidden="true">${trozos.map(x => html`<path class="fondo" d="${arco(43, x.de, x.de + x.largo)}"/>${x.valor > .02 && html`<path pathLength="1" d="${arco(43, x.de, x.de + x.largo * Math.min(x.valor, .999))}"/>`}`)}</svg>
      <div>${c.valor == null ? html`<strong>—</strong><small>Faltan datos</small>` : html`<strong>${c.valor}</strong><small>de 100</small>`}</div></div>
    <div class="in-indice"><h3>${c.nivel ?? 'Aún no se puede medir'}</h3><p>${c.valor == null ? 'El índice sale cuando hay entrenos con lista y partidos con acta.' : html`Con los últimos ${[c.entrenos && plural(c.entrenos, 'entreno'), c.partidos && plural(c.partidos, 'partido')].filter(Boolean).join(' y ')}. ${c.cambio == null ? 'Aún no hay con qué comparar.' : Math.abs(c.cambio) < 3 ? 'Como antes.' : `${plural(Math.abs(c.cambio), 'punto')} ${c.cambio > 0 ? 'más' : 'menos'} que en los de antes.`}`}</p>
      <ul class="in-partes">${c.partes.map(x => html`<li><details data-plegable="in-parte-${x.k}"><summary><span>${V.nombres[x.k]}</span><b>${x.valor == null ? '—' : pc(x.valor)}</b>${icono('abajo')}${barra(x.valor ?? 0, x.valor == null ? 'sin' : '')}</summary>
        <p>${V.explica[x.k]} ${x.valor == null ? 'Aún no hay datos, así que no cuenta en el índice.' : html`Pesa ${x.peso} de 100.${x.antes != null ? ` Antes, ${pc(x.antes)}.` : ''}`}</p></details></li>`)}</ul></div></section>`;
}

function disponibles() {
  const p = proximo(partidosTemporada(estado)), grupos = p && repaso(p), n = grupos && cuantos(grupos), activos = estado.jugadores.filter(j => j.activo).sort(porPlantilla);
  const bajas = activos.map(j => ({ j, b: bajasVigentes(estado, j.id)[0] })).filter(x => x.b);
  const caras = (l, detalle) => html`<ul class="in-gente">${l.map(x => html`<li><a href="${rutaFicha(x.jugador)}">${avatar(x.jugador, 'mini')}<span>${aliasCorto(x.jugador)}<small>${detalle(x)}</small></span></a></li>`)}</ul>`;
  const razon = x => x.sancion || x.baja || x.r?.nota || 'No puede';
  return panel({ titulo: 'Quién está disponible', lado: p ? html`<small>Para el ${dia(p.fecha)}, con ${nombreEquipo(p.rival)}</small>` : '', clase: 'in-disp' }, p ? html`
    <div class="in-disp-cifras"><strong>${n.SI}<small>de ${activos.length} han dicho que pueden</small></strong>
      <ul>${[['DUDA', 'Dudan'], ['NO', 'No pueden'], ['FALTA', 'Sin responder']].map(([k, t]) => html`<li class="${k}"><b>${n[k]}</b>${t}</li>`)}</ul></div>
    <span class="in-disp-barra" aria-hidden="true">${['SI', 'DUDA', 'NO', 'FALTA'].filter(k => n[k]).map(k => html`<i class="${k}" style="flex:${n[k]}"></i>`)}</span>
    ${(n.NO > 0 || n.DUDA > 0) && html`<h3>No pueden o dudan</h3>${caras([...grupos.NO, ...grupos.DUDA], x => (grupos.DUDA.includes(x) ? 'Duda' : razon(x)))}`}
    ${bajas.length > 0 && html`<h3>Bajas apuntadas</h3>${caras(bajas.map(x => ({ jugador: x.j, b: x.b })), x => `${MOTIVOS_BAJA[x.b.motivo]}${x.b.hasta ? ` hasta el ${dia(x.b.hasta)}` : ''}`)}`}
    <a class="in-enlace" href="#/partido/${p.id}/disponibilidad">Ver todas las respuestas${icono('siguiente')}</a>` : espera('No hay ningún partido por delante.', 'partidos'));
}

function regularidad(ss) {
  const s = semanas(ss).filter(x => x.parte != null).slice(-14);
  if (!s.length) return panel({ titulo: 'Regularidad' }, espera('Sale cuando se pasa lista en los entrenos.', 'entrenos'));
  const vino = s.reduce((t, x) => t + x.vino, 0), cuenta = s.reduce((t, x) => t + x.cuenta, 0), m = vino / cuenta, alta = s.reduce((a, b) => (b.parte > a.parte ? b : a)), baja = s.reduce((a, b) => (b.parte < a.parte ? b : a));
  return panel({ titulo: 'Regularidad', lado: html`<small>Asistencia por semana</small>`, clase: 'in-reg' }, html`
    <div class="in-semanas"><span class="in-media" style="bottom:calc(22px + (100% - 40px) * ${m})"><small>${pc(m)}</small></span>${s.map(x => html`<span class="${x === alta ? 'alta' : x === baja ? 'baja' : ''}" style="--h:${x.parte}" title="Semana del ${dia(x.dia)}: ${pc(x.parte)}"><em>${(x === alta || x === baja) && Math.round(x.parte * 100)}</em><i></i><small>${dia(x.dia).split(' ')[0]}</small></span>`)}</div>
    <p class="in-nota">${s.length > 2 ? html`La mejor, la del ${dia(alta.dia)} (${pc(alta.parte)}). La más floja, la del ${dia(baja.dia)} (${pc(baja.parte)}).` : 'Con más semanas se verá si el equipo es constante.'}</p>`);
}

/** Aparta lo justo las caras que caen casi en el mismo sitio, para que se vean y se puedan tocar todas. */
function separar(puntos) {
  const p = puntos.map(x => [...x]), minimo = 9.5;
  for (let vuelta = 0; vuelta < 60; vuelta++) for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const dx = p[j][0] - p[i][0] || .01, dy = p[j][1] - p[i][1] || .01, d = Math.hypot(dx, dy);
    if (d >= minimo) continue;
    const m = (minimo - d) / d / 2;
    p[i] = [p[i][0] - dx * m, p[i][1] - dy * m].map(v => Math.max(6, Math.min(94, v)));
    p[j] = [p[j][0] + dx * m, p[j][1] + dy * m].map(v => Math.max(6, Math.min(94, v)));
  }
  return p;
}

function mapa(gente, hayEntrenos) {
  const l = gente.filter(x => x.entrena != null && x.juega != null);
  if (!hayEntrenos || l.length < 5) return '';
  const xsUno = V.constante - .2; // el plano empieza donde hay gente
  const desde = Math.min(xsUno, Math.floor(Math.min(...l.map(g => g.entrena)) * 10) / 10), cx = v => 6 + (v - desde) / (1 - desde) * 88, cy = v => 95 - v * 90, x = l.find(g => g.jugador.id === elegido), xs = V.constante, ys = V.minutos;
  const sitio = separar(l.map(g => [cx(g.entrena), cy(g.juega)]));
  const zona = g => (g.entrena >= xs ? (g.juega >= ys ? 'Entrena y juega mucho' : 'Entrena mucho y juega poco') : g.juega >= ys ? 'Juega mucho y entrena menos' : 'Entrena y juega menos');
  const pide = l.filter(g => g.entrena >= xs && g.juega < .25).sort((a, b) => b.entrena - a.entrena).slice(0, 3);
  return panel({ titulo: 'Entrenar y jugar', lado: html`<small>Toca una cara</small>`, clase: 'in-mapa', clave: 'mapa', nota: html`<p>Hacia la derecha, los que más vienen a entrenar. Hacia arriba, los que más minutos juegan. Las líneas marcan el ${pc(xs)} de los entrenos y la mitad de los minutos. Las lesiones y las enfermedades no restan en los entrenos. Si dos caras coinciden, se apartan un poco para que se vean.</p>` }, html`
    <div class="in-plano"><span class="v" style="left:${cx(xs)}%"></span><span class="h" style="top:${cy(ys)}%"></span>
      <small class="a">Juegan mucho</small><small class="b">Entrenan mucho</small>
      ${l.map((g, i) => html`<button type="button" data-accion="in-persona" data-valor="${g.jugador.id}" aria-pressed="${String(g === x)}" style="left:${sitio[i][0]}%;top:${sitio[i][1]}%" aria-label="${alias(g.jugador)}: entrena ${pc(g.entrena)}, juega ${pc(g.juega)}">${avatar(g.jugador, 'mini')}</button>`)}</div>
    <p class="in-pie">${x ? html`<b>${alias(x.jugador)}</b><span>${zona(x)}: ${pc(x.entrena)} de los entrenos y ${pc(x.juega)} de los minutos</span>` : pide.length ? html`<span>Vienen mucho y han jugado poco: ${pide.map(g => aliasCorto(g.jugador)).join(', ')}.</span>` : ''}</p>`);
}

function individual(gente, hay) {
  if (!hay) return panel({ titulo: 'Uno a uno' }, espera('La evolución de cada jugador sale de la lista de los entrenos.', 'entrenos'));
  const n = k => gente.filter(x => x.rumbo === k).length, todos = gente.filter(x => x.linea.length || x.minutos);
  const l = todos.filter(x => rumbo === 'todos' || x.rumbo === rumbo).sort((a, b) => (rumbo === 'todos' ? (b.entrena ?? -1) - (a.entrena ?? -1) : Math.abs(b.d) - Math.abs(a.d)));
  const fila = x => html`<li><a href="${rutaFicha(x.jugador)}">${avatar(x.jugador, 'mini')}<strong>${alias(x.jugador)}</strong>
    <span class="in-puntos" role="img" aria-label="Últimos ${x.linea.length} entrenos: vino a ${x.linea.filter(Boolean).length}">${x.linea.map(v => html`<i class="${v && 'si'}"></i>`)}</span>
    <span class="in-min" role="img" aria-label="Minutos en los últimos partidos: ${x.minutosPartido.join(', ')}">${x.minutosPartido.map(m => html`<i style="--v:${m / 90 * 100}%"></i>`)}</span>
    <b>${x.ahora == null ? '—' : pc(x.ahora)}</b><small class="${x.rumbo}">${x.rumbo === 'sube' || x.rumbo === 'baja' ? conSigno(Math.round(x.d * 100)) : x.rumbo ? 'Igual' : ''}</small></a></li>`;
  const primeros = 8;
  return panel({ titulo: 'Uno a uno', clase: 'in-uno', clave: 'uno', nota: html`<p>Los puntos son sus últimos entrenos: lleno si vino. Las lesiones y las enfermedades no salen. Las barras son sus minutos en los últimos partidos. El porcentaje es de los últimos ${V.entrenos} entrenos; al lado, cuánto cambia frente a los de antes, si es ${Math.round(V.cambio * 100)} o más.</p>` }, html`
    ${fichas('in-rumbo', [['todos', 'Todos'], ['sube', `Van a más (${n('sube')})`], ['baja', `Van a menos (${n('baja')})`]], rumbo, 'Quién sale')}
    <div class="in-uno-cabeza" aria-hidden="true"><span></span><small>Entrenos</small><small>Minutos</small><small>Viene</small></div>
    ${!l.length ? espera(rumbo === 'sube' ? 'Nadie ha subido de forma clara.' : 'Nadie ha bajado de forma clara.', 'hecho') : l.length > primeros ? listaLarga({ clave: `in-uno-${rumbo}`, primeros: l.slice(0, primeros).map(fila), resto: l.slice(primeros).map(fila), texto: `Ver los ${l.length}`, envolver: x => html`<ul class="in-personas">${x}</ul>` }) : html`<ul class="in-personas">${l.map(fila)}</ul>`}`);
}
function participacion(gente, ps) {
  if (!ps.length) return '';
  const r = reparto(estado, ps, gente), max = r.orden[0]?.minutos || 1;
  return panel({ titulo: 'Participación', lado: html`<small>Últimos ${plural(r.partidos, 'partido')}</small>`, clase: 'in-part' }, html`
    <div class="in-part-cifras"><p><strong>${r.juegan}</strong> de ${r.n} han tenido minutos</p><p><strong>${pc(r.once)}</strong> de los minutos de la temporada son de 11 jugadores</p></div>
    <div class="in-reparto" aria-hidden="true">${r.orden.map((x, i) => html`<i class="${i < 11 && 'once'}" style="--v:${x.minutos / max * 100}%"></i>`)}</div>
    ${r.sin.length > 0 && html`<h3>Sin minutos en los últimos ${r.partidos}</h3><ul class="in-gente">${r.sin.map(x => html`<li><a href="${rutaFicha(x.jugador)}">${avatar(x.jugador, 'mini')}<span>${aliasCorto(x.jugador)}<small>${x.minutos ? `${x.minutos}′ este año` : 'Aún sin jugar'}</small></span></a></li>`)}</ul>`}`);
}
function atencion(gente, hay) {
  if (!hay) return '';
  const l = senales(gente);
  return panel({ titulo: 'Con quién hablar', clase: 'in-aten', clave: 'aten', nota: html`<p>Salen los que llevan ${V.faltasSeguidas} entrenos seguidos sin venir y los que vienen bastante menos que antes. Las lesiones y las enfermedades no cuentan. Mira el motivo antes de sacar conclusiones.</p>` }, l.length
    ? html`<ul class="in-senales">${l.slice(0, 5).map(x => html`<li><a href="${rutaFicha(x.jugador)}">${avatar(x.jugador)}<span><strong>${alias(x.jugador)}</strong><small>${x.texto}</small></span>${icono('siguiente')}</a></li>`)}</ul>` : espera('Nadie está faltando más de lo normal.', 'hecho'));
}

export function pintarVestuario() {
  const lista = sesiones(), ss = entrenosDe(estado, lista), ps = conActa(estado), gente = personas(estado, ss, ps), hay = ss.length >= V.minimoEntrenos;
  if (!lista && !falloSesiones()) return html`<div class="cargando" role="status"><span class="oculto">Cargando los entrenos</span><i></i><i></i></div>`;
  return html`<div class="in-rejilla in-r-vestuario">${falloSesiones() && !lista ? espera('No se han podido leer los entrenos. Lo demás sí está al día.', 'alerta') : lista && !hay && espera(`Lo de los entrenos sale cuando haya ${V.minimoEntrenos} con la lista pasada esta temporada. Hay ${ss.length}.`, 'entrenos')}
    ${indice(cohesion(estado, ss, ps))}${disponibles()}${atencion(gente, hay)}${regularidad(ss)}${mapa(gente, hay)}${participacion(gente, ps)}${individual(gente, hay)}</div>`;
}
export const accionesVestuario = {
  'in-persona'(b) { elegido = elegido === b.dataset.valor ? null : b.dataset.valor; return 'repintar'; },
  'in-rumbo'(b) { rumbo = b.dataset.valor; return 'repintar'; },
};
