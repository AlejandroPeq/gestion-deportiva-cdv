// La previa del rival en PDF: hoja blanca, como la del entreno, en cuatro páginas. En las dos primeras, cómo llega, qué hacer y quién juega; en las otras dos, el detalle, si se han leído sus actas.
import { PREVIA as P, INTELIGENCIA as I, CARTEL, CLUB } from '../config.js';
import { diaLargo, hora, dia, diaISO, aFecha, plural } from '../ui.js';
import { sinHora, resultado } from '../calculos.js';
import { nombreEquipo, destino, lugar, capitalizar } from '../vistas/comunes.js';
import { cifra, pc } from '../inteligencia/piezas.js';
import { papel, puntos, ZONAS, VAN, resumenDe } from './masdatos.js';
import { enumerar, rellenar, sinNadie } from './sanciones.js';
import { ANCHO } from '../pdf.js';
import { g, M, UTIL, C, nuevaPagina, membrete, caja, txt, lineas, pies, componer, ensenar } from '../papel.js';

const ROSA = '#e5486a', PASTEL = '#cfd9ff', PASTEL_ROSA = '#f9cdd7';
const RES = { V: C.azul, E: '#8b93ad', D: ROSA };
const ALTO_MINUTOS = 192, HUECO = 12, MEDIO = (UTIL - HUECO) / 2;

const imagen = src => new Promise(si => { if (!src) return si(null); const i = new Image(); i.onload = () => si(i); i.onerror = () => si(null); i.src = src; });
const saldo = x => `${plural(x.v, 'victoria')}, ${plural(x.e, 'empate')} y ${plural(x.d, 'derrota')}`;
const rotulo = (t, x, y, color = C.azul) => txt(t.toUpperCase(), x, y, { cuerpo: 7.5, peso: 600, color });
/** Una caja con su raya de color, como las de la hoja del entreno. Devuelve dónde sigue su contenido. */
function bloque(titulo, x, y, w, h, color = C.azul, lado = '') {
  caja(x, y, w, h, 10, C.caja);
  caja(x, y + 12, 3, h - 24, 1.5, color);
  rotulo(titulo, x + 14, y + 21, color);
  if (lado) txt(lado, x + w - 14, y + 21, { cuerpo: 8, color: C.suave, a: 'right' });
  return y + 34;
}
/** Un disco con el resultado o el dorsal. */
function ficha(t, x, y, color, tinta = '#fff', lado = 17) { caja(x, y, lado, lado, 5, color); txt(t, x + lado / 2, y + lado / 2 + 3.2, { cuerpo: 8.5, peso: 600, color: tinta, a: 'center' }); }
const cabecera = (p, escudo) => membrete(escudo, `Previa${p.jornada ? ` · Jornada ${p.jornada}` : ''}`, `${diaLargo(p.fecha)}${sinHora(p) ? '' : `, ${hora(p.fecha)}`}`, destino(p).nombre || capitalizar(lugar(p)));

function portada(p, a, suyo, y) {
  const f = a.ficha, h = 116, x = M + 104;
  caja(M, y, UTIL, h, 14, C.azul);
  caja(M + 16, y + 18, 72, 80, 12, '#fff');
  if (suyo) { const e = Math.min(56 / suyo.width, 64 / suyo.height); g.drawImage(suyo, M + 52 - suyo.width * e / 2, y + 58 - suyo.height * e / 2, suyo.width * e, suyo.height * e); }
  else txt(nombreEquipo(p.rival).charAt(0), M + 52, y + 70, { cuerpo: 34, peso: 600, color: C.azul, a: 'center' });
  txt(nombreEquipo(p.rival), x, y + 36, { cuerpo: 23, peso: 600, color: '#fff', max: UTIL - 120 });
  txt([a.identidad && P.identidades[a.identidad], p.local_visitante === 'LOCAL' ? 'Jugamos en casa' : 'Jugamos fuera'].filter(Boolean).join(' · '), x, y + 52, { cuerpo: 10, color: '#dbe4ff', max: UTIL - 120 });
  const datos = [f && [`${f.posicion}.º`, plural(f.puntos, 'punto')], f?.pj && [cifra(f.gf / f.pj, 1), 'goles marca'], f?.pj && [cifra(f.gc / f.pj, 1), 'goles encaja']].filter(Boolean);
  datos.forEach(([v, t], i) => { const dx = x + i * 72; txt(v, dx, y + 84, { cuerpo: 18, peso: 600, color: '#fff' }); txt(t, dx, y + 97, { cuerpo: 8, color: '#dbe4ff' }); });
  const u = [...a.ultimos].reverse(), ux = M + UTIL - 16 - u.length * 21 + 4;
  u.forEach((q, i) => ficha(resultado(q), ux + i * 21, y + 69, '#fff', resultado(q) === 'E' ? '#5d6680' : RES[resultado(q)]));
  txt(`Últimos ${u.length}`, M + UTIL - 16, y + 97, { cuerpo: 8, color: '#dbe4ff', a: 'right' });
  return y + h + HUECO;
}

const altoClave = (l, w) => l.map(x => 14 + lineas(x.titulo, w, 10.5, 600).length * 13 + lineas(x.detalle, w, 8.5).length * 11);
function claves(a, y) {
  const w = MEDIO - 74, listas = ['dano', 'cuidado'].map(k => ({ k, l: a.claves[k], altos: altoClave(a.claves[k], w), nada: lineas(a.bastantes ? P.sin[k] : `Con ${I.muestra} partidos jugados se puede empezar a opinar. Lleva ${a.ps.length}.`, MEDIO - 28, 9.5) }));
  const h = Math.max(...listas.map(x => 40 + (x.l.length ? x.altos.reduce((s, v) => s + v, 0) : x.nada.length * 13 + 6)));
  listas.forEach(({ k, l, altos, nada }, i) => {
    const x = M + i * (MEDIO + HUECO), color = i ? ROSA : C.azul;
    let yy = bloque(P.titulos[k], x, y, MEDIO, h, color);
    if (!l.length) nada.forEach(t => { txt(t, x + 14, yy + 8, { cuerpo: 9.5, color: C.suave }); yy += 13; });
    l.forEach((c, n) => {
      if (n) caja(x + 14, yy - 3, MEDIO - 28, .8, 0, C.linea);
      txt(c.cifra, x + 14, yy + 17, { cuerpo: 17, peso: 600, color });
      let t = yy + 12;
      for (const s of lineas(c.titulo, w, 10.5, 600)) { txt(s, x + 60, t, { cuerpo: 10.5, peso: 600 }); t += 13; }
      for (const s of lineas(c.detalle, w, 8.5)) { txt(s, x + 60, t - 1, { cuerpo: 8.5, color: C.suave }); t += 11; }
      yy += altos[n];
    });
  });
  return y + h + HUECO;
}

function minutos(a, y) {
  const t = a.tramos, h = ALTO_MINUTOS, max = Math.max(1, ...t.tramos.flatMap(x => [x.favor, x.contra])), total = k => t[k][0] + t[k][1];
  bloque('Cuándo marca y cuándo encaja', M, y, UTIL, h, C.azul, a.cs.length < a.ps.length ? `Se sabe el minuto en ${a.cs.length} de ${a.ps.length} partidos` : `En ${plural(a.cs.length, 'partido')}`);
  const x0 = M + 78, w = (UTIL - 92) / t.tramos.length, eje = y + 104, alto = 54;
  txt('Marca', M + 14, eje - 28, { cuerpo: 9.5, peso: 600, color: C.azul }); txt(plural(total('favor'), 'gol', 'goles'), M + 14, eje - 17, { cuerpo: 8, color: C.suave });
  txt('Encaja', M + 14, eje + 32, { cuerpo: 9.5, peso: 600, color: ROSA }); txt(plural(total('contra'), 'gol', 'goles'), M + 14, eje + 43, { cuerpo: 8, color: C.suave });
  const tope = k => { const m = Math.max(...t.tramos.map(x => x[k])); return m > 1 && t.tramos.filter(x => x[k] === m).length === 1 ? m : null; }, mf = tope('favor'), mc = tope('contra');
  t.tramos.forEach((x, i) => {
    const xx = x0 + i * w, hf = Math.max(1.5, x.favor / max * alto), hc = Math.max(1.5, x.contra / max * alto), c = xx + (w - 6) / 2;
    caja(xx, eje - 9 - hf, w - 6, hf, 4, x.favor === mf ? C.azul : PASTEL); caja(xx, eje + 9, w - 6, hc, 4, x.contra === mc ? ROSA : PASTEL_ROSA);
    txt(`${x.desde}-${x.hasta}′`, c, eje + 3, { cuerpo: 8, color: C.suave, a: 'center' });
    if (x.favor) txt(x.favor, c, hf > 14 ? eje - hf + 2 : eje - 12 - hf, { cuerpo: 9.5, peso: 600, a: 'center', color: x.favor === mf && hf > 14 ? '#fff' : C.texto });
    if (x.contra) txt(x.contra, c, hc > 14 ? eje + hc + 5 : eje + 18 + hc, { cuerpo: 9.5, peso: 600, a: 'center', color: x.contra === mc && hc > 14 ? '#fff' : C.texto });
  });
  const { primero: b, segundo: d } = a.m;
  if (b.n + d.n) txt(`Cuando marca primero, ${saldo(b)}.   Cuando encaja primero, ${saldo(d)}.`, M + 14, y + h - 12, { cuerpo: 8.5, color: C.suave, max: UTIL - 28 });
  return y + h + HUECO;
}

const COMPARA = { ataque: 'Goles a favor', defensa: 'Goles en contra', cero: 'Porterías a cero', casa: 'Puntos, ellos en casa', fuera: 'Puntos, ellos fuera', edad: 'Edad media del equipo' };
function comparacion(a, y) {
  const h = 46 + a.compara.length * 24, mitad = M + UTIL / 2, largo = 150;
  bloque('Ellos y nosotros, por partido', M, y, UTIL, h);
  txt('Ellos', mitad - 72, y + 21, { cuerpo: 8.5, peso: 600, color: ROSA, a: 'right' }); txt(CLUB.siglas, mitad + 72, y + 21, { cuerpo: 8.5, peso: 600, color: C.azul });
  a.compara.forEach(({ k, suya, nuestra }, i) => {
    const yy = y + 44 + i * 24, max = Math.max(suya.valor, nuestra?.valor ?? 0, .01), v = f => (k === 'cero' ? `${cifra(f.valor, 0)} %` : cifra(f.valor, 1)), s = Math.max(2, suya.valor / max * largo), n = Math.max(2, (nuestra?.valor ?? 0) / max * largo);
    txt(COMPARA[k], mitad, yy, { cuerpo: 8.5, color: C.suave, a: 'center' });
    caja(mitad - 62 - s, yy - 7, s, 8, 4, ROSA); caja(mitad + 62, yy - 7, n, 8, 4, C.azul);
    txt(v(suya), mitad - 68 - s, yy, { cuerpo: 10, peso: 600, a: 'right' }); txt(nuestra ? v(nuestra) : '–', mitad + 68 + n, yy, { cuerpo: 10, peso: 600 });
  });
  return y + h + HUECO;
}

function goleadores(a, x, y, h) {
  let yy = bloque('Quién marca', x, y, MEDIO, h, C.azul, `${plural(a.goles, 'gol', 'goles')}`);
  const max = a.goleadores[0]?.goles;
  if (!max) txt('Aún no ha marcado.', x + 14, yy + 8, { cuerpo: 9.5, color: C.suave });
  a.goleadores.forEach(j => {
    ficha(j.dorsal ?? '–', x + 14, yy, PASTEL, C.texto, 19);
    txt(j.nombre, x + 41, yy + 8, { cuerpo: 10.5, peso: 600, max: MEDIO - 80 });
    txt([`${pc(j.goles / a.goles)}`, j.penaltis && `${j.penaltis} de penalti`, j.marca && `${j.marca} en los últimos ${a.recientes}`].filter(Boolean).join(' · '), x + 41, yy + 19, { cuerpo: 8, color: C.suave, max: MEDIO - 80 });
    caja(x + 41, yy + 24, MEDIO - 82, 4, 2, C.linea); caja(x + 41, yy + 24, (MEDIO - 82) * j.goles / max, 4, 2, C.azul);
    txt(j.goles, x + MEDIO - 14, yy + 17, { cuerpo: 17, peso: 600, a: 'right' });
    yy += 39;
  });
}
function ultimos(a, x, y, h) {
  let yy = bloque('Sus últimos partidos', x, y, MEDIO, h);
  a.ultimos.forEach(q => {
    ficha(resultado(q), x + 14, yy + 2, RES[resultado(q)], '#fff', 19);
    txt(nombreEquipo(q.rival), x + 41, yy + 10, { cuerpo: 10.5, peso: 600, max: MEDIO - 96 });
    txt(`${q.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'} · ${dia(q.fecha)}`, x + 41, yy + 21, { cuerpo: 8, color: C.suave });
    txt(`${q.goles_favor}-${q.goles_contra}`, x + MEDIO - 14, yy + 16, { cuerpo: 14, peso: 600, a: 'right' });
    yy += 39;
  });
}
const altoEquipo = a => 46 + Math.ceil(a.habituales.length / 2) * 27;
function equipo(a, y) {
  const filas = Math.ceil(a.habituales.length / 2), h = altoEquipo(a);
  let yy = bloque('Con quién suele salir', M, y, UTIL, h, C.azul, a.dibujo ? P.dibujo.corto.replace('{dibujo}', a.dibujo.nombre) : '');
  a.habituales.forEach((j, i) => {
    const x = M + 14 + Math.floor(i / filas) * (UTIL / 2), v = yy + (i % filas) * 27, fin = x + UTIL / 2 - 28;
    ficha(j.dorsal ?? '–', x, v, j.portero ? C.texto : PASTEL, j.portero ? '#fff' : C.texto, 19);
    txt(j.nombre, x + 27, v + 8, { cuerpo: 10, peso: 600, max: 150 });
    const fuera = a.sanciones?.seguros.some(s => s.id === j.id);
    txt(fuera ? 'Sancionado' : j.portero ? 'Portero' : [j.goles && plural(j.goles, 'gol', 'goles'), j.amarillas && plural(j.amarillas, 'amarilla'), j.rojas && plural(j.rojas, 'roja')].filter(Boolean).join(' · ') || plural(j.partidos, 'partido'), x + 27, v + 18.5, { cuerpo: 8, color: fuera ? ROSA : C.suave });
    for (let n = 0; n < a.recientes; n++) caja(fin - (a.recientes - n) * 9, v + 6, 6.5, 6.5, 3.25, n < j.ultimos ? C.azul : C.linea);
  });
  return y + h + HUECO;
}
/** Con quién no cuenta: cada grupo, con sus nombres y el motivo, y debajo de dónde sale y qué falta. */
function sanciones(s, y) {
  const T = P.sanciones, contra = x => ({ dia: dia(x.fecha), rival: nombreEquipo(x.rival) }), previo = s.previos.at(-1), l = [];
  const grupo = (k, texto, color) => s[k].forEach((x, i) => l.push({ grupo: i ? '' : T.grupos[k], color, j: x.jugador, lineas: lineas(texto(x), UTIL - 290, 8.5) }));
  grupo('seguros', x => x.texto, ROSA); grupo('posibles', x => x.texto, C.texto);
  grupo('antes', x => rellenar(T.cumple, { motivo: x.texto, ...contra(x.partido) }), C.azul); grupo('alLimite', x => `Lleva las de la ${x.texto}`, C.azul);
  const pie = [s.alLimite.length && (previo ? rellenar(T.limiteAntes, contra(previo)) : T.limite), s.faltan.length && rellenar(T.faltan[s.faltan.length > 1 ? 1 : 0], { actas: enumerar(s.faltan.map(x => `J${x.jornada}`)) }),
    s.previos.length && rellenar(T.previos, { lista: enumerar(s.previos.map(x => `${nombreEquipo(x.rival)} (${dia(x.fecha)})`)) }), s.actas ? rellenar(T.fuente, { n: s.actas }) : T.sinActas].filter(Boolean).flatMap(t => lineas(t, UTIL - 28, 8));
  const nadie = s.actas && !s.seguros.length, alto = x => Math.max(18, x.lineas.length * 11 + 7), h = 42 + (nadie ? 17 : 0) + l.reduce((n, x) => n + alto(x), 0) + pie.length * 10.5;
  let yy = bloque(T.titulo, M, y, UTIL, h, ROSA) + 4;
  if (nadie) { txt(sinNadie(s), M + 14, yy + 6, { cuerpo: 10, peso: 600 }); yy += 17; }
  for (const x of l) {
    if (x.grupo) txt(x.grupo, M + 14, yy + 6, { cuerpo: 8.5, peso: 600, color: x.color, max: 112 });
    ficha(x.j.dorsal ?? '–', M + 130, yy - 5, x.color === ROSA ? ROSA : PASTEL, x.color === ROSA ? '#fff' : C.texto, 15);
    txt(x.j.nombre, M + 151, yy + 6, { cuerpo: 10, peso: 600, max: 118 });
    x.lineas.forEach((t, n) => txt(t, M + 276, yy + 6 + n * 11, { cuerpo: 8.5, color: C.suave }));
    yy += alto(x);
  }
  pie.forEach((t, n) => txt(t, M + 14, yy + 6 + n * 10.5, { cuerpo: 8, color: C.suave }));
  return y + h + HUECO;
}
/** El planteamiento: hasta cuatro ideas en dos columnas, cada una con su dato. */
function medirPlan(a) {
  const w = MEDIO - 48, altos = a.plan.map(x => 15 + lineas(x.detalle, w, 8.5).length * 11), filas = Math.ceil(a.plan.length / 2), alto = f => Math.max(altos[f * 2], altos[f * 2 + 1] ?? 0) + 9;
  return { w, filas, alto, h: 38 + Array.from({ length: filas }, (_, f) => alto(f)).reduce((s, n) => s + n, 0) };
}
function plan(a, y) {
  const { w, filas, alto, h } = medirPlan(a);
  let yy = bloque(P.titulos.plan, M, y, UTIL, h);
  for (let f = 0; f < filas; f++) {
    for (const i of [f * 2, f * 2 + 1]) {
      const x = a.plan[i], xx = M + 14 + (i % 2) * (MEDIO + HUECO - 6);
      if (!x) continue;
      ficha(i + 1, xx, yy, C.azul);
      txt(x.titulo, xx + 25, yy + 9, { cuerpo: 10.5, peso: 600, max: w });
      lineas(x.detalle, w, 8.5).forEach((t, n) => txt(t, xx + 25, yy + 21 + n * 11, { cuerpo: 8.5, color: C.suave }));
    }
    yy += alto(f);
  }
  return y + h + HUECO;
}

// ---- Al detalle ----
/** Ganados, empatados y perdidos, en una barra. */
function reparto(b, x, y, w) {
  const partes = [['V', b.v], ['E', b.e], ['D', b.d]].filter(([, n]) => n), total = partes.reduce((s, [, n]) => s + n, 0);
  let xx = x;
  partes.forEach(([k, n]) => { const l = (w - (partes.length - 1) * 2) * n / total; caja(xx, y, l, 13, 4, RES[k]); txt(n, xx + l / 2, y + 9.8, { cuerpo: 8.5, peso: 600, color: '#fff', a: 'center' }); xx += l + 2; });
}
const subtitulo = (t, x, y, max) => txt(t, x, y, { cuerpo: 8.5, color: C.suave, max });
function dondeJuega(m, x, y, h) {
  let yy = bloque('En su campo y fuera', x, y, MEDIO, h);
  m.sitios.forEach(s => {
    txt(s.k === 'LOCAL' ? 'En su campo' : 'Fuera', x + 14, yy + 8, { cuerpo: 10.5, peso: 600 });
    if (s.toca) txt('Como el nuestro', x + MEDIO - 14, yy + 8, { cuerpo: 8, peso: 600, color: C.azul, a: 'right' });
    if (s.n) { subtitulo(`${puntos(s.puntos)} por partido · marca ${cifra(s.favor, 1)} · encaja ${cifra(s.contra, 1)}`, x + 14, yy + 20, MEDIO - 28); reparto(s.b, x + 14, yy + 26, MEDIO - 28); } else subtitulo('Aún no ha jugado.', x + 14, yy + 20);
    yy += 53;
  });
}
function contraQuien(m, x, y, h) {
  let yy = bloque('Según contra quién', x, y, MEDIO, h);
  m.zonas.forEach(s => {
    txt(ZONAS[s.k], x + 14, yy + 8, { cuerpo: 10, peso: 600 });
    if (s.n) { txt(`${puntos(s.puntos)} · marca ${cifra(s.favor, 1)} · encaja ${cifra(s.contra, 1)}`, x + MEDIO - 14, yy + 8, { cuerpo: 8, color: C.suave, a: 'right' }); reparto(s.b, x + 14, yy + 14, MEDIO - 28); } else subtitulo('Aún no se ha cruzado con ninguno.', x + 14, yy + 20);
    yy += 35;
  });
}
function descanso(m, x, y, h) {
  let yy = bloque('Las dos partes y el descanso', x, y, MEDIO, h, C.azul, `En ${plural(m.partes.n, 'partido')}`);
  ['Primera parte', 'Segunda parte'].forEach((t, i) => { const xx = x + 14 + i * (MEDIO / 2 - 7); subtitulo(t, xx, yy + 6); txt(`${m.partes.favor[i]} - ${m.partes.contra[i]}`, xx, yy + 24, { cuerpo: 16, peso: 600 }); });
  subtitulo('Goles que marca y que encaja en cada una', x + 14, yy + 37, MEDIO - 28);
  yy += 50;
  m.partes.descanso.forEach(d => { txt(`${VAN[d.k]} al descanso`, x + 14, yy + 9.5, { cuerpo: 9, peso: 600 }); if (d.n) reparto(d.b, x + 128, yy, MEDIO - 142); else txt('Ninguna vez', x + 128, yy + 9.5, { cuerpo: 8.5, color: C.suave }); yy += 20; });
}
function sustituciones(m, x, y, h) {
  const c = m.cambios, max = Math.max(1, ...c.tramos.map(t => t.n));
  let yy = bloque('Sus cambios', x, y, MEDIO, h, C.azul, resumenDe.cambios(c));
  c.tramos.forEach((t, i) => { txt(i ? `Del ${t.desde} al ${t.hasta}` : 'Hasta el descanso', x + 14, yy + 7, { cuerpo: 8.5, color: C.suave }); caja(x + 100, yy + 1, (MEDIO - 142) * Math.max(.02, t.n / max), 7, 3.5, C.azul); txt(t.n, x + MEDIO - 14, yy + 8, { cuerpo: 9.5, peso: 600, a: 'right' }); yy += 16; });
  yy += 6;
  c.entran.slice(0, 3).forEach(e => { txt(`${e.jugador.dorsal ?? '–'}  ${e.jugador.nombre}`, x + 14, yy + 8, { cuerpo: 9, peso: 600, max: 130 }); txt([`${plural(e.n, 'vez', 'veces')}`, e.goles && plural(e.goles, 'gol', 'goles')].filter(Boolean).join(' · '), x + MEDIO - 14, yy + 8, { cuerpo: 8.5, color: C.suave, a: 'right' }); yy += 14; });
}
function inusuales(m, y, tope) {
  const w = UTIL - 130, l = m.raros.slice(0, 4).map(x => ({ ...x, t: lineas(x.motivo, w, 8.5) })), h = 40 + (l.length ? l.reduce((s, x) => s + 18 + x.t.length * 11, 0) : 10);
  if (y + h > tope) return y;
  let yy = bloque('Resultados inusuales', M, y, UTIL, h);
  if (!l.length) txt('Ninguno: rinde como dice la clasificación.', M + 14, yy + 6, { cuerpo: 9.5, color: C.suave });
  l.forEach(x => {
    ficha(resultado(x), M + 14, yy, RES[resultado(x)], '#fff', 19);
    txt(`${nombreEquipo(x.rival)}${x.jornada ? ` · J${x.jornada}` : ''} · ${x.local_visitante === 'LOCAL' ? 'en casa' : 'fuera'}`, M + 41, yy + 8, { cuerpo: 10, peso: 600, max: w });
    x.t.forEach((t, n) => txt(t, M + 41, yy + 19 + n * 11, { cuerpo: 8.5, color: C.suave }));
    txt(`${x.goles_favor}-${x.goles_contra}`, M + UTIL - 14, yy + 14, { cuerpo: 13, peso: 600, a: 'right' });
    yy += 18 + x.t.length * 11;
  });
  return y + h + HUECO;
}
function mismos(m, y, tope) {
  const caben = Math.floor((tope - y - 46) / 19) * 2, l = m.comunes.lista.slice(-caben), filas = Math.ceil(l.length / 2), h = 42 + filas * 19;
  if (!l.length || caben < 2) return y;
  const yy = bloque('Contra los mismos rivales', M, y, UTIL, h, C.azul, `Ellos, ${plural(m.comunes.suyo.suma, 'punto')}; nosotros, ${m.comunes.nuestro.suma}`), ancho = UTIL / 2 - 20;
  l.forEach((x, i) => {
    const xx = M + 14 + Math.floor(i / filas) * (UTIL / 2), v = yy + (i % filas) * 19;
    txt(nombreEquipo(x.rival), xx, v + 9, { cuerpo: 9, max: ancho - 104 });
    [[x.suyos, 'Ellos', ancho - 58], [x.mios, CLUB.siglas, ancho]].forEach(([ps, , fin]) => { const p = ps.at(-1); caja(xx + fin - 44, v + 1, 9, 9, 3, RES[resultado(p)]); txt(`${p.goles_favor}-${p.goles_contra}`, xx + fin, v + 9, { cuerpo: 9.5, peso: 600, a: 'right' }); });
  });
  for (let c = 0; c < Math.min(2, l.length); c++) { const xx = M + 14 + c * (UTIL / 2); txt('Ellos', xx + ancho - 58, yy - 3, { cuerpo: 7, color: C.suave, a: 'right' }); txt(CLUB.siglas, xx + ancho, yy - 3, { cuerpo: 7, color: C.suave, a: 'right' }); }
  return y + h + HUECO;
}
function todos(m, y) {
  const l = m.plantilla.lista.slice(0, 34), filas = Math.ceil(l.length / 2), h = 50 + filas * 21, w = UTIL / 2 - 20;
  const yy = bloque('Toda su plantilla', M, y, UTIL, h, C.azul, resumenDe.plantilla(m.plantilla)) + 8;
  [0, 1].forEach(c => { const xx = M + 14 + c * (UTIL / 2); [['Tit.', 94], ['Min', 66], ['Goles', 38], ['Tarj.', 0]].forEach(([t, d]) => txt(t, xx + w - d, yy - 5, { cuerpo: 7, color: C.suave, a: 'right' })); });
  l.forEach((j, i) => {
    const xx = M + 14 + Math.floor(i / filas) * (UTIL / 2), v = yy + (i % filas) * 21;
    if (i % filas) caja(xx, v - 1, w, .6, 0, C.linea);
    ficha(j.dorsal ?? '–', xx, v + 2, j.portero ? C.texto : PASTEL, j.portero ? '#fff' : C.texto, 16);
    txt(j.nombre, xx + 22, v + 9, { cuerpo: 9, peso: 600, max: w - 138 }); txt(papel(j), xx + 22, v + 17.5, { cuerpo: 7, color: C.suave });
    txt(j.titular, xx + w - 94, v + 13, { cuerpo: 9, a: 'right' }); txt(j.minutos, xx + w - 66, v + 13, { cuerpo: 9, a: 'right' }); txt(j.goles || '–', xx + w - 38, v + 13, { cuerpo: 9, peso: j.goles ? 600 : 400, a: 'right' });
    const t = [[j.amarillas, C.amarilla ?? '#e0a92e'], [j.rojas, ROSA]].filter(([n]) => n); let fin = xx + w;
    if (!t.length) txt('–', fin, v + 13, { cuerpo: 9, a: 'right' });
    [...t].reverse().forEach(([n, color]) => { txt(n, fin, v + 13, { cuerpo: 8.5, a: 'right' }); caja(fin - 11.5, v + 6.5, 5, 7, 1.2, color); fin -= 15; });
  });
  return y + h + HUECO;
}
/** Un hueco con rayas para apuntar a mano. */
function notas(y, fin) {
  if (fin - y < 70) return;
  rotulo('Notas', M, y + 12, C.suave);
  for (let yy = y + 36; yy <= fin; yy += 22) caja(M, yy, UTIL, .8, 0, C.linea);
}

async function dibujar(p, a, escudo) {
  const suyo = await imagen(CARTEL.rivales[p.rffm_rival]), FIN = 796;
  nuevaPagina();
  // Lo que no cabe en una página pasa a la siguiente.
  const sitio = (y, h) => { if (y + h <= FIN) return y; nuevaPagina(); return cabecera(p, escudo); };
  let y = portada(p, a, suyo, cabecera(p, escudo));
  if (a.sanciones) y = sanciones(a.sanciones, y);
  y = claves(a, y);
  let conPlan = a.plan.length > 0;
  if (conPlan && y + medirPlan(a).h <= FIN) { y = plan(a, y); conPlan = false; } // antes que los minutos: es lo que se lleva al partido
  let conMinutos = a.cs.length > 0;
  if (conMinutos && y + ALTO_MINUTOS <= FIN) { y = minutos(a, y); conMinutos = false; }
  let conCompara = a.compara.length > 0;
  const comparar = (y, tope) => { if (!conCompara || y + 46 + a.compara.length * 24 > tope) return y; conCompara = false; return comparacion(a, y); };
  comparar(y, FIN);
  nuevaPagina();
  y = cabecera(p, escudo);
  if (conPlan) y = plan(a, y);
  if (conMinutos) y = minutos(a, y);
  const h = 40 + Math.max(1, a.ultimos.length, a.goleadores.length) * 39;
  y = sitio(y, h);
  if (a.conActa.length) { goleadores(a, M, y, h); ultimos(a, M + MEDIO + HUECO, y, h); y = equipo(a, sitio(y + h + HUECO, altoEquipo(a))); } else { ultimos(a, M, y, h); y += h + HUECO; }
  y = comparar(y, FIN);
  if (!a.mas.plantilla) y = inusuales(a.mas, y, FIN);
  else {
    nuevaPagina();
    y = cabecera(p, escudo);
    const m = a.mas, alto = Math.max(148, 40 + m.zonas.length * 35), alto2 = 148;
    dondeJuega(m, M, y, alto); if (m.zonas.length) contraQuien(m, M + MEDIO + HUECO, y, alto);
    y += alto + HUECO;
    if (m.partes) descanso(m, M, y, alto2);
    if (m.cambios) sustituciones(m, m.partes ? M + MEDIO + HUECO : M, y, alto2);
    if (m.partes || m.cambios) y += alto2 + HUECO;
    if (a.ps.length > I.muestra) y = inusuales(m, y, FIN);
    mismos(m, y, FIN);
    nuevaPagina();
    y = todos(m, cabecera(p, escudo));
  }
  if (conCompara) y = comparar(sitio(y, 46 + a.compara.length * 24), FIN);
  notas(y, FIN - 6);
  pies(`${CLUB.siglas} · Previa de ${nombreEquipo(p.rival)} · ${plural(a.ps.length, 'partido')} de liga, datos de la RFFM · ${dia(diaISO())}`);
}

export async function hojaPrevia(p, a) {
  ensenar('Informe de la previa', await componer(`${CLUB.siglas} Previa ${p.jornada ? `J${p.jornada} ` : ''}${nombreEquipo(p.rival)}`, escudo => dibujar(p, { ...a, compara: [...a.compara.slice(0, 4), ...(a.mas.edad ? [{ k: 'edad', suya: { valor: a.mas.edad.suya }, nuestra: a.mas.edad.nuestra && { valor: a.mas.edad.nuestra } }] : [])] }, escudo)));
}
