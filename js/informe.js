// Informe de un partido en PDF. Se dibuja en un lienzo, página a página, con las medidas en
// puntos de un A4 (595 × 842). Solo se carga al pedirlo desde el partido.
import { estado, partido, jugador, hayColumna } from './datos.js';
import { participacionesDe, dorsales, porPlantilla, partidosTemporada, jugados, balance, resultado, multado, total, FUNCION_ACTA, APUNTES, DEL_ACTA } from './calculos.js';
import { textoMotivo } from './normativa.js';
import { alias, aliasCorto, aFecha, diaISO, diaLargo, dia, hora, euros, plural, trazo, hoja, html, entregar } from './ui.js';
import { equipos, etiquetaPartido, lugar, capitalizar, nombreEquipo } from './vistas/comunes.js';
import { crearPdf, ANCHO, ALTO } from './pdf.js';
import { CLUB, MARCA } from './config.js';
import { tono, original } from './marca.js';

const ESCALA = 3;      // píxeles por punto: 216 ppp, nítido también impreso
const M = 30;          // margen
const UTIL = ANCHO - M * 2;
const FIN = ALTO - 46; // a partir de aquí, el pie
const C = { fondo: '#060709', caja: '#12151f', caja2: '#1b2032', texto: '#fff', suave: '#9aa3c0', cielo: '#8fb4ff', azul: '#3d6bff', amarilla: '#ffd166', roja: '#ff4d6a', linea: 'rgba(255,255,255,.1)' };
const TONO = { POR: ['#6a9bff', '#2a55b4'], DEF: ['#5d84ff', '#2444c0'], MED: ['#7d95e0', '#2c3f86'], DEL: ['#4668e8', '#17246e'] };
const CARGOS = Object.keys(FUNCION_ACTA);
const OTRO = ['#7a86b8', '#2c3459'];

// ---- Lápiz ----------------------------------------------------------------------
let g, textos, paginas;

function nuevaPagina() {
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO * ESCALA;
  lienzo.height = ALTO * ESCALA;
  g = lienzo.getContext('2d');
  g.scale(ESCALA, ESCALA);
  tenir(g);
  textos = [];
  paginas.push({ lienzo, textos });
  g.fillStyle = C.fondo;
  g.fillRect(0, 0, ANCHO, ALTO);
  luz(90, -20, 420, 'rgba(45,86,255,.34)');
  luz(ANCHO, 300, 360, 'rgba(45,86,255,.14)');
}
/** Con otro color de marca, cada color que se usa en el lienzo pasa por `tono`. */
function tenir(ctx) {
  if (original) return;
  for (const p of ['fillStyle', 'strokeStyle', 'shadowColor']) {
    const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, p);
    Object.defineProperty(ctx, p, { get: () => d.get.call(ctx), set: v => d.set.call(ctx, typeof v === 'string' ? tono(v) : v) });
  }
  for (const f of ['createLinearGradient', 'createRadialGradient']) {
    const crear = ctx[f].bind(ctx);
    ctx[f] = (...a) => { const d = crear(...a), poner = d.addColorStop.bind(d); d.addColorStop = (o, c) => poner(o, tono(c)); return d; };
  }
}
function luz(x, y, r, color, zona = [0, 0, ANCHO, ALTO]) {
  const d = g.createRadialGradient(x, y, 0, x, y, r);
  d.addColorStop(0, color);
  d.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = d;
  g.fillRect(...zona);
}
const lineal = (x0, y0, x1, y1, ...colores) => {
  const d = g.createLinearGradient(x0, y0, x1, y1);
  colores.forEach((c, i) => d.addColorStop(i / (colores.length - 1), c));
  return d;
};
function caja(x, y, w, h, r, relleno, borde) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (relleno) { g.fillStyle = relleno; g.fill(); }
  if (borde) { g.strokeStyle = borde; g.lineWidth = .8; g.stroke(); }
}
function disco(x, y, r, [c1, c2]) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = lineal(x - r, y - r, x + r, y + r, c1, c2);
  g.fill();
}
function medir(t, cuerpo, peso) {
  g.font = `${peso} ${cuerpo}px "Google Sans", sans-serif`;
  g.letterSpacing = cuerpo > 20 ? `${-cuerpo * .04}px` : '0px';
  return g.measureText(t).width;
}
/** Escribe y devuelve el ancho. `max` recorta con puntos suspensivos. `y` es la línea base. */
function txt(t, x, y, { cuerpo = 10, peso = 400, color = C.texto, a = 'left', max } = {}) {
  t = String(t);
  let w = medir(t, cuerpo, peso);
  if (max && w > max) {
    while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
    t = `${t.trimEnd()}…`;
    w = g.measureText(t).width;
  }
  const izq = a === 'right' ? x - w : a === 'center' ? x - w / 2 : x;
  g.fillStyle = color;
  g.fillText(t, izq, y);
  textos.push({ t, x: izq, y, cuerpo });
  return w;
}
function dibujo(nombre, x, y, lado, color, grosor = 1.8) {
  g.save();
  g.translate(x, y);
  g.scale(lado / 24, lado / 24);
  Object.assign(g, { strokeStyle: color, lineWidth: grosor, lineCap: 'round', lineJoin: 'round' });
  g.stroke(new Path2D(trazo(nombre)));
  g.restore();
}
const tarjeta = (x, y, color, h) => caja(x, y, h * .72, h, 1.6, C[color]);

// ---- Cabecera y pie ---------------------------------------------------------------
function cabecera(escudo, p, grande) {
  const h = grande ? 46 : 32, w = h * 232 / 263, y = grande ? 47 : 40, baja = grande ? 15 : 12;
  g.drawImage(escudo, M, 26, w, h);
  txt(CLUB.nombre, M + w + 12, y, { cuerpo: grande ? 16 : 12, peso: 600 });
  txt(CLUB.equipo, M + w + 12, y + baja, { cuerpo: grande ? 10.5 : 9, color: C.suave });
  const [local, visitante] = equipos(p);
  txt(grande ? 'Informe del partido' : `${local[0]} - ${visitante[0]}`, ANCHO - M, y, { cuerpo: grande ? 11 : 10, peso: 600, a: 'right', color: C.cielo, max: 260 });
  txt(grande ? `Temporada ${p.temporada}` : etiquetaPartido(p), ANCHO - M, y + baja, { cuerpo: grande ? 10.5 : 9, color: C.suave, a: 'right' });
  return grande ? 90 : 96;
}
function pies(nota) {
  paginas.forEach((pag, i) => {
    g = pag.lienzo.getContext('2d');
    textos = pag.textos;
    g.fillStyle = C.linea;
    g.fillRect(M, ALTO - 32, UTIL, .8);
    txt(nota, M, ALTO - 17, { cuerpo: 8, color: C.suave });
    txt(`${i + 1} de ${paginas.length}`, ANCHO - M, ALTO - 17, { cuerpo: 8, color: C.suave, a: 'right' });
  });
}

// ---- Marcador -------------------------------------------------------------------
function marcador(p, y) {
  const h = 132, jugado = p.estado === 'JUGADO' && p.goles_favor != null, zona = [M, y, UTIL, h];
  g.save();
  g.beginPath();
  g.roundRect(...zona, 24);
  g.clip();
  g.fillStyle = lineal(M, y, ANCHO - M, y + h, '#1a3cff', '#0d1f9c', '#070b24');
  g.fillRect(...zona);
  luz(ANCHO * .7, y - 10, 170, 'rgba(140,190,255,.6)', zona);
  luz(M + 40, y + h + 30, 190, 'rgba(4,8,40,.85)', zona);
  luz(ANCHO - 40, y + h, 150, 'rgba(60,100,255,.5)', zona);
  g.restore();
  txt(etiquetaPartido(p), M + 20, y + 24, { cuerpo: 10, peso: 500 });
  if (jugado) {
    const r = { V: 'Victoria', E: 'Empate', D: 'Derrota' }[resultado(p)], w = medir(r, 10, 600) + 20;
    caja(ANCHO - M - 16 - w, y + 11, w, 20, 10, '#fff');
    txt(r, ANCHO - M - 16 - w / 2, y + 24.6, { cuerpo: 10, peso: 600, color: '#0d1f9c', a: 'center' });
  }
  const [local, visitante] = equipos(p), lado = 160;
  txt(jugado ? `${local[1]}-${visitante[1]}` : 'vs', ANCHO / 2, y + 87, { cuerpo: 58, peso: 500, a: 'center' });
  const nombre = (t, x) => {
    if (t === 'CDV') t = 'CD Vallecas';
    const palabras = t.split(' '); // en dos líneas si no cabe en una
    if (medir(t, 19, 500) <= lado || palabras.length < 2) { txt(t, x, y + 76, { cuerpo: 19, peso: 500, a: 'center', max: lado }); return; }
    let corte = 1;
    while (corte < palabras.length - 1 && palabras.slice(0, corte).join(' ').length < t.length / 2 - 1) corte++;
    [palabras.slice(0, corte), palabras.slice(corte)].forEach((l, i) => txt(l.join(' '), x, y + 66 + i * 20, { cuerpo: 17, peso: 500, a: 'center', max: lado }));
  };
  nombre(local[0], M + 16 + lado / 2);
  nombre(visitante[0], ANCHO - M - 16 - lado / 2);
  txt(`${diaLargo(p.fecha)}${hora(p.fecha) === '00:00' ? '' : `, ${hora(p.fecha)}`}  ·  ${capitalizar(lugar(p))}`, ANCHO / 2, y + h - 15, { cuerpo: 10, color: '#dfe6ff', a: 'center', max: UTIL - 40 });
  return y + h;
}

// ---- Campo en perspectiva ----------------------------------------------------------
const LEJOS = 1.62; // cuánto más lejos está la portería rival que la nuestra
/** u y v de 0 a 1 (v = 0 en la portería rival) a [x, y, tamaño] en la página. */
const proyectar = (x0, y0, w, h) => (u, v) => {
  const k = 1 / (1 + (1 - v) * (LEJOS - 1));
  return [x0 + w / 2 + (u - .5) * w * k, y0 + h * (k - 1 / LEJOS) / (1 - 1 / LEJOS), k];
};

function campo(once, y, h) {
  const P = proyectar(M + 6, y, UTIL - 12, h);
  const ruta = (...pts) => { g.beginPath(); pts.forEach(([u, v], i) => { const [x, yy] = P(u, v); if (i) g.lineTo(x, yy); else g.moveTo(x, yy); }); };
  const cerrada = (...pts) => { ruta(...pts); g.closePath(); };
  // Canto, para que parezca una pieza apoyada sobre la página
  const [ax, ay] = P(0, 1), [bx] = P(1, 1);
  g.save();
  g.shadowColor = 'rgba(40,85,255,.75)';
  g.shadowBlur = 30 * ESCALA;
  g.shadowOffsetY = 12 * ESCALA;
  cerrada([0, 0], [1, 0], [1, 1], [0, 1]);
  g.fillStyle = '#10206b';
  g.fill();
  g.restore();
  caja(ax, ay - 1, bx - ax, 9, [0, 0, 5, 5], lineal(0, ay, 0, ay + 9, '#3d62ee', '#122062'));
  // Césped a franjas
  for (let i = 0; i < 10; i++) {
    cerrada([0, i / 10], [1, i / 10], [1, (i + 1) / 10], [0, (i + 1) / 10]);
    g.fillStyle = i % 2 ? '#142a86' : '#183195';
    g.fill();
  }
  cerrada([0, 0], [1, 0], [1, 1], [0, 1]);
  g.fillStyle = lineal(0, y, 0, y + h, 'rgba(6,9,30,.62)', 'rgba(20,40,130,.1)', 'rgba(80,130,255,.22)');
  g.fill();
  // Líneas: las mismas proporciones que el campo de la app (68 × 88, con 2 de margen)
  const L = (x, yy) => [x / 68, yy / 88];
  const raya = (grosor, color) => { g.strokeStyle = color; g.lineWidth = grosor; g.lineJoin = 'round'; g.stroke(); };
  [
    () => cerrada(L(2, 2), L(66, 2), L(66, 86), L(2, 86)), () => ruta(L(2, 44), L(66, 44)),
    () => cerrada(...Array.from({ length: 60 }, (_, i) => L(34 + 9 * Math.cos(i * Math.PI / 30), 44 + 9 * Math.sin(i * Math.PI / 30)))),
    () => ruta(L(15, 2), L(15, 15), L(53, 15), L(53, 2)), () => ruta(L(25, 2), L(25, 7), L(43, 7), L(43, 2)),
    () => ruta(L(15, 86), L(15, 73), L(53, 73), L(53, 86)), () => ruta(L(25, 86), L(25, 81), L(43, 81), L(43, 86)),
  ].forEach(f => { f(); raya(4, 'rgba(120,165,255,.14)'); raya(1.1, 'rgba(225,234,255,.62)'); });
  // Portería rival, en pie
  const [x1, y1, k1] = P(...L(28, 2)), [x2] = P(...L(40, 2));
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1, y1 - 15); g.lineTo(x2, y1 - 15); g.lineTo(x2, y1);
  raya(2 * k1, '#fff');
  // Primero los del fondo, para que los de delante queden encima
  [...once].sort((a, b) => a.pos_y - b.pos_y).forEach(x => {
    const [cx, cy, k] = P(x.pos_x / 100, x.pos_y / 100), r = 19 * (.45 + .55 * k), yy = cy - r * .55;
    g.fillStyle = 'rgba(2,5,24,.5)';
    g.beginPath(); g.ellipse(cx, cy + r * .5, r * 1.05, r * .36, 0, 0, 7); g.fill();
    disco(cx, yy, r, TONO[x.jugador.posicion] ?? OTRO);
    raya(1.5, 'rgba(255,255,255,.9)');
    txt(x.dorsal ?? '–', cx, yy + r * .34, { cuerpo: r * .98, peso: 600, a: 'center' });
    const nombre = aliasCorto(x.jugador), cuerpo = 9.6 * (.6 + .4 * k), w = Math.min(medir(nombre, cuerpo, 600), 74) + 12, ny = yy + r + 4;
    caja(cx - w / 2, ny, w, cuerpo + 6, (cuerpo + 6) / 2, 'rgba(5,9,32,.82)');
    txt(nombre, cx, ny + cuerpo + 1.4, { cuerpo, peso: 600, a: 'center', max: 74 });
    // Goles y tarjetas, alrededor del dorsal
    for (let i = 0; i < Math.min(x.goles, 4); i++) {
      const gx = cx - r * .85 - i * 9, gy = yy - r * .8;
      disco(gx, gy, 7.5, ['#fff', '#fff']);
      dibujo('gol', gx - 5.5, gy - 5.5, 11, '#1a2f9c', 2);
    }
    [...Array(Number(x.amarillas ?? 0)).fill('amarilla'), ...(x.roja ? ['roja'] : [])].forEach((c, i) => tarjeta(cx + r * .62 + i * 6, yy - r * 1.05, c, 12));
  });
}

/** Sin posiciones guardadas, cada titular va en la línea de su demarcación, repartidos a lo ancho. */
function orientativa(once) {
  const linea = x => ({ POR: 90, DEF: 71, DEL: 17 }[x.jugador.posicion] ?? 45);
  return once.map(x => {
    const y = linea(x), suyos = once.filter(o => linea(o) === y), n = suyos.length, borde = n >= 4 ? 12 : n === 3 ? 22 : 34;
    return { ...x, pos_y: y, pos_x: n === 1 ? 50 : borde + suyos.indexOf(x) * (100 - 2 * borde) / (n - 1) };
  });
}

// ---- Bloques -----------------------------------------------------------------------
function seccion(t, y, derecha) {
  txt(t, M, y, { cuerpo: 15, peso: 600 });
  if (derecha) txt(derecha, ANCHO - M, y, { cuerpo: 9.5, color: C.suave, a: 'right' });
}

/** Suma del equipo en cada dato, en una o dos filas. */
function numeros(p, lista, abajo) {
  const suma = c => lista.reduce((t, x) => t + Number(x[c] ?? 0), 0);
  const manual = APUNTES.filter(a => hayColumna('participaciones', a.campo));
  const goles = [DEL_ACTA[0], p.estado === 'JUGADO' ? p.goles_favor : suma('goles')];
  const banquillo = (estado.tecnicos_partido ?? []).filter(t => t.partido_id === p.id); // sus tarjetas también son del equipo (supabase/24)
  const tarjetas = DEL_ACTA.slice(1).map(a => [a, suma(a.campo) + banquillo.reduce((t, x) => t + Number(x[a.campo] ?? 0), 0)]);
  const entran = lista.filter(x => !x.titular && x.minutos > 0).length;
  const usados = [[{ icono: 'plantilla', texto: 'Jugadores usados' }, lista.filter(x => x.titular).length + entran], [{ icono: 'relevo', texto: 'Cambios' }, entran]];
  const apuntado = manual.map(a => [a, suma(a.campo)]).filter(([, n]) => n > 0); // un 0 sería «sin apuntar»
  const datos = [goles, ...apuntado, ...usados.slice(0, Math.max(0, 2 - apuntado.length)), ...tarjetas];
  const hueco = 8, h = 47, filas = Math.ceil(datos.length / 5), porFila = Math.ceil(datos.length / filas);
  const y = abajo - filas * (h + hueco) + hueco;
  datos.forEach(([a, n], i) => {
    const f = Math.floor(i / porFila), cabe = Math.min(porFila, datos.length - f * porFila), w = (UTIL - hueco * (cabe - 1)) / cabe;
    const x = M + (i % porFila) * (w + hueco), yy = y + f * (h + hueco);
    caja(x, yy, w, h, 14, lineal(x, yy, x + w, yy + h, '#1b2650', '#10142a'), 'rgba(143,180,255,.12)');
    if (a.tarjeta) tarjeta(x + 13, yy + 10, a.tarjeta, 14); else dibujo(a.icono, x + 11, yy + 9, 16, C.cielo);
    txt(n, x + w - 12, yy + 25, { cuerpo: 19, peso: 600, a: 'right' });
    txt(a.texto, x + 12, yy + 39, { cuerpo: 8.6, color: C.suave, max: w - 22 });
  });
  return y;
}

const FILA = 22;
/** Un jugador por fila: los minutos en una barra de 0 a 90 y lo que hizo en el partido. */
function fila(x, y, jugado) {
  const cy = y + FILA / 2, bx = M + 184, bw = 150, min = Number(x.minutos ?? 0);
  disco(M + 10, cy, 9, TONO[x.jugador.posicion] ?? OTRO);
  txt(x.dorsal ?? '–', M + 10, cy + 3.3, { cuerpo: 9.2, peso: 600, a: 'center' });
  const w = txt(alias(x.jugador), M + 27, cy + 3.6, { cuerpo: 10.5, peso: 500, max: 128 });
  if (x.capitan) { caja(M + 33 + w, cy - 6.5, 14, 13, 6.5, C.caja2); txt('C', M + 40 + w, cy + 2.9, { cuerpo: 8, peso: 600, a: 'center', color: C.cielo }); }
  if (jugado) {
    const entra = Math.min(x.minuto_entrada ?? (x.titular ? 0 : 90 - min), 90 - Math.min(min, 90)); // sin el minuto, quien sale del banquillo acaba el partido
    caja(bx, cy - 3, bw, 6, 3, C.caja2);
    if (min > 0) caja(bx + entra / 90 * bw, cy - 3, Math.max(Math.min(min, 90) / 90 * bw, 6), 6, 3, lineal(bx, 0, bx + bw, 0, '#3d6bff', '#8fb4ff'));
    txt(min > 0 ? `${min}′` : 'Sin jugar', bx + bw + 10, cy + 3.4, { cuerpo: 9.5, color: min > 0 ? C.texto : C.suave });
  }
  // Lo que hizo, de derecha a izquierda: las tarjetas en el borde y los goles los primeros
  let d = ANCHO - M;
  [DEL_ACTA[0], ...APUNTES, ...DEL_ACTA.slice(1)].filter(a => Number(x[a.campo] ?? 0) > 0).slice(0, 7).reverse().forEach(a => {
    const n = Number(x[a.campo]);
    if (a.tarjeta) { for (let i = 0; i < n; i++) { d -= 8; tarjeta(d, cy - 5.5, a.tarjeta, 11); d -= 2.5; } d -= 4; return; }
    if (n > 1) d -= txt(n, d, cy + 3.4, { cuerpo: 9.5, peso: 600, a: 'right' }) + 2;
    d -= 12;
    dibujo(a.icono, d, cy - 6, 12, a.campo === 'goles' ? '#fff' : C.cielo, 2);
    d -= 7;
  });
  g.fillStyle = C.linea;
  g.fillRect(M, y + FILA - .5, UTIL, .5);
}

/** La temporada hasta este partido, incluido. */
function temporada(p, x, y, w, h) {
  const hasta = jugados(partidosTemporada({ ...estado, temporada: p.temporada })).filter(q => q.competicion === p.competicion && aFecha(q.fecha) <= aFecha(p.fecha));
  const b = balance(hasta);
  caja(x, y, w, h, 18, C.caja);
  txt('La temporada hasta aquí', x + 16, y + 24, { cuerpo: 11.5, peso: 600 });
  if (!b.pj) { txt('Es el primer partido.', x + 16, y + 46, { color: C.suave }); return; }
  [[b.pj, 'partidos'], [b.v * 3 + b.e, 'puntos'], [b.gf, 'a favor'], [b.gc, 'en contra']].forEach(([n, t], i) => {
    const cx = x + 16 + i * (w - 32) / 4;
    txt(n, cx, y + 54, { cuerpo: 21, peso: 600 });
    txt(t, cx, y + 66, { cuerpo: 8.2, color: C.suave });
  });
  txt('Últimos resultados', x + 16, y + 89, { cuerpo: 8.2, color: C.suave });
  b.racha.forEach((q, i) => {
    const bw = (w - 32 - 4 * 5) / 5, bx = x + 16 + i * (bw + 5);
    caja(bx, y + 96, bw, 20, 7, { V: C.azul, E: '#3a4470', D: C.caja2 }[resultado(q)], q.id === p.id && '#fff');
    txt(`${q.goles_favor}-${q.goles_contra}`, bx + bw / 2, y + 109.6, { cuerpo: 9.5, peso: 600, a: 'center' });
  });
}

function tecnicos(lista, x, y, w, h) {
  caja(x, y, w, h, 18, C.caja);
  txt('Cuerpo técnico', x + 16, y + 24, { cuerpo: 11.5, peso: 600 });
  lista.slice(0, 5).forEach((t, i) => {
    const yy = y + 46 + i * 17;
    const largo = txt(t.nombre, x + 16, yy, { cuerpo: 9.5, max: w * .5 });
    txt(t.funcion, x + w - 16, yy, { cuerpo: 8.6, color: C.suave, a: 'right', max: w * .36 });
    [...Array(Number(t.amarillas ?? 0)).fill('amarilla'), ...(t.roja ? ['roja'] : [])].forEach((c, j) => tarjeta(x + 16 + largo + 6 + j * 9, yy - 9, c, 10));
  });
}

// ---- Montaje -------------------------------------------------------------------------
function dibujar(p, escudo) {
  const dorsal = dorsales(estado), jugado = p.estado === 'JUGADO';
  const lista = participacionesDe(estado, p.id).map(x => ({ ...x, jugador: jugador(x.jugador_id) })).filter(x => x.jugador)
    .map(x => ({ ...x, dorsal: x.dorsal ?? dorsal(x.jugador) })).sort((a, b) => (a.dorsal ?? 100) - (b.dorsal ?? 100) || porPlantilla(a.jugador, b.jugador));
  const once = lista.filter(x => x.titular), suplentes = lista.filter(x => !x.titular), puestos = once.filter(x => x.pos_x != null);
  const colocados = puestos.length ? puestos : orientativa(once);
  paginas = [];

  // Primera página: marcador, once y números del equipo
  nuevaPagina();
  let y = marcador(p, cabecera(escudo, p, true)) + 30;
  const tope = numeros(p, lista, FIN - 4);
  if (colocados.length) {
    seccion('El once', y, !puestos.length && 'Colocación orientativa, según la demarcación');
    campo(colocados, y + 26, tope - 26 - (y + 26));
    nuevaPagina();
    y = cabecera(escudo, p, false);
  }

  // Jugadores. Si no hay titulares van ya en la primera, en el hueco del campo.
  let fin = colocados.length ? FIN : tope - 14;
  const asegurar = h => { if (y + h > fin) { nuevaPagina(); y = cabecera(escudo, p, false); fin = FIN; } };
  const grupo = (titulo, xs, nota) => {
    if (!xs.length) return;
    asegurar(40 + FILA * 2);
    seccion(titulo, y, nota);
    y += 10;
    xs.forEach(x => { asegurar(FILA); fila(x, y, jugado); y += FILA; });
    y += 27;
  };
  grupo(once.length ? 'Titulares' : 'Convocados', once.length ? once : suplentes, jugado && 'Minutos en el campo, de 0 a 90');
  if (once.length) grupo('Suplentes', suplentes);

  // Contexto
  const ficha = new Map(estado.cuerpo_tecnico.map(m => [m.rffm_codigo, m]));
  const cuerpo = (estado.tecnicos_partido ?? []).filter(t => t.partido_id === p.id)
    .sort((a, b) => CARGOS.indexOf(a.funcion) - CARGOS.indexOf(b.funcion))
    .map(t => ({ nombre: alias(ficha.get(t.rffm_tecnico) ?? t), funcion: FUNCION_ACTA[t.funcion] ?? t.funcion ?? '', amarillas: t.amarillas, roja: t.roja }));
  y -= 14;
  asegurar(130);
  const ancho = cuerpo.length ? (UTIL - 12) / 2 : UTIL;
  temporada(p, M, y, ancho, 130);
  if (cuerpo.length) tecnicos(cuerpo, M + ancho + 12, y, ancho, 130);
  y += 130 + 26;

  const multas = estado.sanciones.filter(s => s.partido_id === p.id);
  if (multas.length) {
    asegurar(60);
    seccion('Multas del partido', y, `${plural(multas.length, 'multa')} · ${euros(total(multas))}`);
    y += 12;
    const w = (UTIL - 16) / 3;
    for (let i = 0; i < multas.length; i += 3) {
      asegurar(34);
      multas.slice(i, i + 3).forEach((s, k) => {
        const x = M + k * (w + 8);
        caja(x, y, w, 33, 12, C.caja);
        txt(alias(multado(estado, s)), x + 13, y + 15, { cuerpo: 10, peso: 500, max: w - 64 });
        txt(textoMotivo(s), x + 13, y + 27, { cuerpo: 8.4, color: C.suave, max: w - 72 });
        txt(euros(total([s])), x + w - 13, y + 15, { cuerpo: 11, peso: 600, a: 'right' });
        txt(s.pagada ? 'Pagada' : 'Pendiente', x + w - 13, y + 27, { cuerpo: 8.4, color: s.pagada ? C.cielo : C.amarilla, a: 'right' });
      });
      y += 38;
    }
  }
  pies(`${lista.some(x => x.origen === 'RFFM') ? 'Goles, tarjetas y minutos según el acta de la RFFM.' : 'Datos provisionales, sin el acta de la RFFM.'} Generado el ${dia(diaISO())}.`);
}

async function imagen(src) {
  const i = new Image();
  i.src = src;
  await i.decode();
  return i;
}

/** Devuelve el fichero y la imagen de cada página. */
export async function crearInforme(id) {
  const p = partido(id);
  const [escudo] = await Promise.all([imagen(MARCA.logo), ...[400, 500, 600].map(n => document.fonts.load(`${n} 12px "Google Sans"`))]);
  dibujar(p, escudo);
  const hojas = [];
  for (const { lienzo, textos: t } of paginas) {
    const blob = await new Promise(si => lienzo.toBlob(si, 'image/jpeg', .92));
    if (!blob) throw new Error('No se ha podido dibujar el informe.');
    hojas.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), blob, ancho: lienzo.width, alto: lienzo.height, textos: t });
    lienzo.width = lienzo.height = 0; // libera memoria, que en el móvil es poca
  }
  paginas = g = null;
  const titulo = `CDV ${p.jornada ? `Jornada ${p.jornada} ` : ''}${nombreEquipo(p.rival)} ${diaISO(aFecha(p.fecha))}`;
  return { fichero: new File([crearPdf(hojas, titulo)], `${titulo.replace(/[\\/:*?"<>|]/g, '')}.pdf`, { type: 'application/pdf' }), vistas: hojas.map(h => h.blob) };
}

/** Crea el informe y lo enseña. Compartir va en su propio botón: el móvil solo lo permite justo tras un toque. */
export async function abrirInforme(id) {
  const { fichero, vistas } = await crearInforme(id);
  const urls = vistas.map(v => URL.createObjectURL(v));
  hoja({
    titulo: 'Informe del partido', boton: matchMedia('(pointer: coarse)').matches ? 'Compartir o guardar' : 'Descargar PDF',
    cuerpo: html`<div class="informe-vista">${urls.map((u, i) => html`<img src="${u}" alt="Página ${i + 1} del informe" width="${ANCHO}" height="${ALTO}">`)}</div><p class="informe-nota">${plural(urls.length, 'página')} en A4</p>`,
    alEnviar: () => entregar(fichero),
  }).addEventListener('close', () => urls.forEach(u => URL.revokeObjectURL(u)));
}
