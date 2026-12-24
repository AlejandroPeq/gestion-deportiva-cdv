// El ADN del equipo: su identidad, dibujada como una hélice, y las preguntas que se contestan solas.
import { INTELIGENCIA as I } from '../config.js';
import { estado, config } from '../datos.js';
import { html, plural } from '../ui.js';
import { tablaLiga } from '../vistas/comunes.js';
import { nuestros, facetas, cronicas, porTramos, marcador, porZonas, rasgos, identidad, patrones, decidir, decidirGoles, puntosDe, media } from './calculos.js';
import { balance } from '../calculos.js';
import { panel, espera, cifra, goles, bed, pc } from './piezas.js';

const val = (v, uni) => `${typeof v === 'number' ? cifra(v) : v} ${v === 1 ? uni[0] : uni[1]}`;
/** Dos hebras que se cruzan entre rasgo y rasgo; en cada uno, el peldaño se ilumina hacia el lado que manda. */
function helice(rs) {
  const alto = 100, n = rs.length, y = i => (i + .5) * alto, hebra = s => { let d = ''; for (let k = 0; k <= n * 24; k++) { const t = k / 24 * alto; d += `${k ? 'L' : 'M'}${(50 + s * 34 * Math.sin(Math.PI * t / alto)).toFixed(2)} ${t.toFixed(1)}`; } return d; };
  // El seno es máximo en el centro de cada fila y cambia de lado en la siguiente.
  return html`<ol class="in-helice" style="--n:${n}"><svg viewBox="0 0 100 ${n * alto}" preserveAspectRatio="none" aria-hidden="true">
      <path class="hebra dos" d="${hebra(-1)}" pathLength="1"/>${rs.map((r, i) => html`<g class="peldano ${r.va == null ? 'sin' : ''}" style="--i:${i}"><line x1="16" x2="84" y1="${y(i)}" y2="${y(i)}"/>${r.va !== 0 && r.va != null && html`<line class="in-luz" x1="50" x2="${r.va > 0 ? 16 : 84}" y1="${y(i)}" y2="${y(i)}"/>`}</g>`)}<path class="hebra" d="${hebra(1)}" pathLength="1"/></svg>
    ${rs.map((r, i) => html`<li style="--i:${i}"><span class="izq ${r.va === 1 && 'manda'}"><strong>${r.izq}</strong><small>${val(r.a, r.uni)}</small></span><i class="nudo izq ${r.va === 1 && 'manda'}"></i><em>${r.va == null ? 'Faltan datos' : r.va === 0 ? 'Parecido' : ''}</em><i class="nudo der ${r.va === -1 && 'manda'}"></i><span class="der ${r.va === -1 && 'manda'}"><strong>${r.der}</strong><small>${val(r.b, r.uni)}</small></span></li>`)}</ol>`;
}
/** Una pregunta con su respuesta en grande. `va`: null si aún no se puede contestar. */
const pregunta = ({ q, r, clase = '', nota }, dentro) => html`<section class="panel in-panel in-q ${clase}"><h2>${q}</h2><p class="in-r">${r}</p>${dentro}${nota && html`<p class="in-nota">${nota}</p>`}</section>`;
const responde = (va, si, no, igual = 'Sin diferencia clara') => (va == null ? 'Aún es pronto para saberlo' : va === 0 ? igual : va > 0 ? si : no);

function casaOFuera(ps) {
  const lado = l => ({ n: l.length, b: balance(l), puntos: media(l, puntosDe), favor: media(l, p => p.goles_favor), contra: media(l, p => p.goles_contra) });
  const c = lado(ps.filter(p => p.local_visitante === 'LOCAL')), f = lado(ps.filter(p => p.local_visitante === 'VISITANTE')), va = decidir(c.puntos, f.puntos, I.umbralPuntos, c.n >= I.muestra && f.n >= I.muestra);
  const fila = (t, x, manda) => html`<div class="${manda && 'manda'}"><h3>${t}<small>${plural(x.n, 'partido')}</small></h3><strong>${cifra(x.puntos)}<small>puntos por partido</small></strong><span class="in-barra"><i style="--v:${x.puntos / 3 * 100}%"></i></span>${x.n > 0 && bed(x.b)}<p>${goles(x.favor)} a favor y ${cifra(x.contra)} en contra</p></div>`;
  return pregunta({ q: '¿Somos mejores en casa o fuera?', r: responde(va, 'En casa', 'Fuera de casa'), clase: 'in-q-campo' }, html`<div class="in-vs">${fila('Casa', c, va === 1)}${fila('Fuera', f, va === -1)}</div>`);
}
function minutos(cs, n) {
  const t = porTramos(cs), a = decidirGoles(t.favor), b = decidirGoles(t.contra), max = Math.max(1, ...t.tramos.flatMap(x => [x.favor, x.contra]));
  const [f, c] = [t.favor[0] + t.favor[1], t.contra[0] + t.contra[1]], mejor = k => { const m = Math.max(...t.tramos.map(x => x[k])), l = t.tramos.filter(x => x[k] === m); return m > 1 && l.length === 1 ? l[0] : null; }, tf = mejor('favor'), tc = mejor('contra');
  const cuando = (x, verbo) => x && `Cuando más ${verbo} es entre el ${x.desde} y el ${x.hasta}.`;
  return html`<section class="panel in-panel in-q in-q-minutos"><div class="in-dos"><div><h2>¿Marcamos más en la primera o en la segunda parte?</h2><p class="in-r">${responde(a, 'En la primera', 'En la segunda')}</p><p class="in-nota">${t.favor[0]} en la primera y ${t.favor[1]} en la segunda. ${cuando(tf, 'marcamos')}</p></div>
      <div><h2>¿Encajamos más al principio o al final?</h2><p class="in-r">${responde(b, 'Al principio', 'Después del descanso')}</p><p class="in-nota">${t.contra[0]} en la primera y ${t.contra[1]} en la segunda. ${cuando(tc, 'encajamos')}</p></div></div>
    <div class="in-tramos" style="--n:${t.tramos.length}" role="img" aria-label="${t.tramos.map(x => `Del ${x.desde} al ${x.hasta}: ${x.favor} a favor y ${x.contra} en contra`).join('. ')}">${t.tramos.map(x => html`<div class="${x.hasta === 45 && 'descanso'}"><span><i class="favor ${x === tf && 'mas'}" style="--v:${x.favor / max * 100}%">${x.favor || ''}</i></span><small>${x.hasta}′</small><span><i class="contra ${x === tc && 'mas'}" style="--v:${x.contra / max * 100}%">${x.contra || ''}</i></span></div>`)}</div>
    <p class="in-leyenda"><span><i class="uno"></i>Marcamos (${f})</span><span><i class="mal"></i>Encajamos (${c})</span>${cs.length < n && html`<span>Se sabe el minuto en ${cs.length} de ${n} partidos</span>`}</p></section>`;
}
function adelantarse(cs) {
  const m = marcador(cs), d = m.delante, a = m.detras, hay = d.n >= I.muestra;
  const r = !d.n ? 'Aún no nos hemos adelantado' : !hay ? 'Aún es pronto para saberlo' : d.v === d.n ? 'Siempre ganamos' : !d.d ? 'No perdemos nunca' : d.puntos >= 2 ? 'Casi siempre sumamos' : 'Se nos escapan puntos';
  const caso = (t, x) => html`<div><h3>${t}<small>${plural(x.n, 'partido')}</small></h3>${x.n ? html`<strong>${cifra(x.puntos)}<small>puntos por partido</small></strong>${bed(x)}` : html`<p>Aún no ha pasado</p>`}</div>`;
  return pregunta({ q: '¿Qué ocurre después de adelantarnos?', r, clase: 'in-q-delante', nota: 'El tiempo, sin contar los añadidos.' }, html`<div class="in-vs">${caso('Cuando nos adelantamos', d)}${caso('Cuando vamos por detrás', a)}</div>
    <h3>Cómo pasamos el tiempo</h3><div class="in-tiempo" role="img" aria-label="Ganando ${pc(m.minutos.gana)}, empatando ${pc(m.minutos.empata)}, perdiendo ${pc(m.minutos.pierde)}">${[['V', 'Ganando', m.minutos.gana], ['E', 'Empatando', m.minutos.empata], ['D', 'Perdiendo', m.minutos.pierde]].filter(([, , v]) => v > .005).map(([k, t, v]) => html`<span class="${k}" style="flex:${v}"><b>${pc(v)}</b><small>${t}</small></span>`)}</div>`);
}
function zonas(ps, tabla, mio) {
  if (!mio || tabla.length < 6) return '';
  const { n, zonas: z } = porZonas(ps, tabla, mio), [alta, ...resto] = z, pj = resto.reduce((t, x) => t + x.pj, 0), otros = pj ? resto.reduce((t, x) => t + x.puntos * x.pj, 0) / pj : 0, va = decidir(alta.puntos, otros, I.umbralPuntos, alta.pj >= I.muestra && pj >= I.muestra);
  return pregunta({ q: '¿Cómo rendimos contra la zona alta?', r: va == null ? 'Aún es pronto para saberlo' : va < 0 ? (alta.b.d <= alta.b.e ? 'Nos cuesta ganarles' : 'Nos cuesta puntuar') : va > 0 ? 'Nos crecemos' : 'Igual que contra los demás', clase: 'in-q-zonas', nota: `Alta y baja son los ${n} primeros y los ${n} últimos de la tabla de hoy, sin contarnos.` },
    html`<ul class="in-zonas">${z.map(x => html`<li><h3>${x.texto}<small>${plural(x.pj, 'partido')}</small></h3><strong>${x.pj ? cifra(x.puntos) : '—'}</strong><span class="in-barra"><i style="--v:${x.puntos / 3 * 100}%"></i></span>${x.pj > 0 ? html`${bed(x.b)}<small>${goles(x.b.gf)} a favor y ${x.b.gc} en contra</small>` : ''}</li>`)}</ul>`);
}

export function pintarAdn() {
  const ps = nuestros(estado), tabla = tablaLiga(estado, config()), mio = tabla.find(f => f.rffm_equipo === config()?.rffm_equipo);
  if (ps.length < I.muestra) return espera(`Con ${I.muestra} partidos de liga jugados empieza a verse cómo somos. Hay ${ps.length}.`);
  const cs = cronicas(estado, ps), fs = facetas(estado, tabla, mio), id = identidad(fs, porTramos(cs)), rs = rasgos(estado, ps, tabla, mio), pa = patrones(cs, ps);
  return html`<div class="in-rejilla in-r-adn"><section class="in-heroe in-h-adn">${id ? html`<h2>${I.identidades[id][0]}</h2><p>${I.identidades[id][1]}</p>` : html`<h2>Así somos</h2>`}${helice(rs)}</section>
    ${casaOFuera(ps)}${zonas(ps, tabla, mio)}
    ${cs.length ? html`${minutos(cs, ps.length)}${adelantarse(cs)}` : panel({ titulo: '¿Cuándo marcamos y qué pasa después?', clase: 'in-q-minutos' }, espera('Falta el minuto de los goles. Llega solo con la próxima lectura de las actas de la RFFM.'))}
    ${pa.length > 0 && html`<section class="in-patrones"><h2>Lo que suele pasar desapercibido</h2><ul>${pa.map(x => html`<li class="panel"><strong>${x.cifra}</strong><h3>${x.titulo}</h3><p>${x.detalle}</p>${x.puntos && html`<span class="in-puntos" aria-hidden="true">${x.puntos.map(v => html`<i class="${v && 'si'}"></i>`)}</span>`}</li>`)}</ul></section>`}</div>`;
}
