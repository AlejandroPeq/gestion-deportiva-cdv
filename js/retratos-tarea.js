// De las fotos de los jugadores a los puntos de la portada, fuera del hilo de la pantalla. La usa js/retratos.js.
import { acentoGl, tonoGl } from './marca.js';

const ANCHO = 260;
const entre = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mezcla = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
/** Un color en un solo número, para la cuarta cifra de cada partícula (ver tinte() en js/particulas.js). */
const color = c => { const [r, g, b] = c.map(x => Math.round(Math.min(1, Math.max(0, x)) * 31)); return 8 + r * 1024 + g * 32 + b; };

const NOCHE = tonoGl([.07, .13, .5]), AZUL = tonoGl([.24, .42, 1]), CIELO = tonoGl([.62, .8, 1]), BLANCO = [1, 1, 1];
const rampa = l => (l < .35 ? mezcla(NOCHE, AZUL, l / .35) : l < .7 ? mezcla(AZUL, CIELO, (l - .35) / .35) : mezcla(CIELO, BLANCO, (l - .7) / .3));

/** Media de cada punto con sus vecinos a `r` de distancia, solo donde hay jugador. */
function media(v, m, w, h, r) {
  const pasada = (e, ancho, alto, salto, linea) => {
    const s = new Float32Array(w * h);
    for (let j = 0; j < alto; j++) {
      let suma = 0;
      const en = i => (i < 0 || i >= ancho ? 0 : e[j * linea + i * salto]);
      for (let i = -r; i <= r; i++) suma += en(i);
      for (let i = 0; i < ancho; i++) { s[j * linea + i * salto] = suma; suma += en(i + r + 1) - en(i - r); }
    }
    return s;
  };
  const dos = e => pasada(pasada(e, w, h, 1, w), h, w, w, 1);
  const a = dos(v.map((x, i) => x * m[i])), b = dos(m);
  return a.map((x, i) => (b[i] > .01 ? x / b[i] : 0));
}

/** La lista de puntos del jugador, o null si su foto no sirve. */
function retrato({ d, w, h }, n, { estilo, relieve, corte, realce, hombros }) {
  const total = w * h;
  const m = new Float32Array(total), l = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    m[i] = d[i * 4 + 3] > 150 ? 1 : 0;
    l[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255;
  }
  // La cabeza: desde la coronilla hasta donde empiezan los hombros.
  const filas = Array.from({ length: h }, (_, y) => { let a = -1, b = -1; for (let x = 0; x < w; x++) if (m[y * w + x]) { if (a < 0) a = x; b = x; } return [a, b, a < 0 ? 0 : b - a]; });
  const arriba = filas.findIndex(f => f[2] > w * .06);
  if (arriba < 0) return null;
  let cabeza = 0, cuello = 0;
  for (let y = arriba, minimo = 1e9; y < h; y++) {
    const an = filas[y][2];
    if (y - arriba < cabeza * 1.1 || !cabeza) cabeza = Math.max(cabeza, Math.min(an, w * .6));
    if (y - arriba > cabeza * .9 && an < minimo) { minimo = an; cuello = y; }
    if (y - arriba > cabeza * 1.7) break;
  }
  if (cabeza < w * .18 || cabeza > w * .75) return null; // cara demasiado pequeña o demasiado cerca
  const medio = filas.slice(arriba, cuello || h).reduce((s, f) => s + (f[0] + f[1]) / 2, 0) / Math.max(1, (cuello || h) - arriba);
  const alto = Math.min(h - arriba, cabeza * corte), abajo = arriba + alto, cx = medio, cy = arriba + alto / 2;

  // Luz de la cara: contraste propio, y realzado por zonas para que ojos, nariz y boca se lean con pocos puntos.
  const barbilla = arriba + cabeza * 1.35;
  const zona = media(l, m, w, h, Math.round(cabeza * .22));
  const fina = media(l, m, w, h, 2);
  const cara = [];
  for (let y = arriba | 0; y < barbilla && y < h; y++) for (let x = Math.max(0, cx - cabeza * .32 | 0); x < Math.min(w, cx + cabeza * .32); x++) if (m[y * w + x]) cara.push(l[y * w + x]);
  cara.sort((a, b) => a - b);
  if (cara.length < 200) return null;
  const oscuro = cara[cara.length * .04 | 0], claro = cara[cara.length * .97 | 0];
  if (claro - oscuro < .12) return null; // sin luz no hay rasgos
  const luz = new Float32Array(total), filo = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    if (!m[i]) continue;
    const y = i / w | 0, en = y < barbilla ? 1 : 1 - entre(y, barbilla, barbilla + cabeza * .2);
    const base = Math.min(1, Math.max(0, (l[i] - oscuro) / (claro - oscuro)));
    luz[i] = Math.min(1, Math.max(0, base ** (en ? .9 : 1) + (l[i] - zona[i]) * realce * en + (l[i] - fina[i]) * 3.2));
    let borde = 0;
    for (const p of [2, 4]) if (!m[i - p] || !m[i + p] || !m[i - p * w]) borde = Math.max(borde, p === 2 ? 1 : .5);
    filo[i] = borde;
  }

  const lista = [], escala = 1.86 / alto;
  const x0 = Math.max(0, cx - alto * .54), x1 = Math.min(w, cx + alto * .54);
  // Cada punto guarda su distancia con los demás, menor donde hay más luz: con los mismos puntos se lee mucho mejor que al azar.
  // Los primeros quedan repartidos por toda la cara, así que vale también cortada, si el móvil dibuja menos.
  const px = [], py = [], LADO = 5, gw = Math.ceil(w / LADO) + 1, celdas = Array.from({ length: gw * (Math.ceil(h / LADO) + 1) }, () => []);
  let hueco = 5, fallos = 0;
  const cabe = (x, y, q) => {
    const cX = x / LADO | 0, cY = y / LADO | 0, a = Math.ceil(q / LADO), q2 = q * q;
    for (let j = Math.max(0, cY - a); j <= cY + a; j++) for (let i = Math.max(0, cX - a); i <= Math.min(gw - 1, cX + a); i++) {
      for (const k of celdas[j * gw + i] ?? []) if ((px[k] - x) ** 2 + (py[k] - y) ** 2 < q2) return false;
    }
    return true;
  };
  for (let k = 0; lista.length < n && k < n * 60; k++) {
    if (fallos > 1500) { hueco *= .9; fallos = 0; }
    const fx = x0 + Math.random() * (x1 - x0), fy = arriba + Math.random() * alto;
    const x = fx | 0, y = Math.min(h - 3, fy | 0), i = y * w + x;
    if (!m[i]) continue;
    const L = luz[i], e = filo[i], ropa = entre(fy, barbilla - cabeza * .1, barbilla + cabeza * .15);
    const R = d[i * 4] / 255, G = d[i * 4 + 1] / 255, B = d[i * 4 + 2] / 255;
    const rojo = ropa > .3 && R - B > .22 && R - G > .3, azul = ropa > .3 && B - R > .2;
    let cuanto, c;
    if (estilo === 'color') {
      cuanto = .5 + .5 * L - ropa * .42;
      const gris = l[i] || .01;
      const k = (.14 + .8 * L) / gris * (1 - ropa) + ropa * 1.1; // la luz ya equilibrada, con el tono de su piel
      c = [R, G, B].map(q => q * k); const tope = Math.max(...c); if (tope > 1) c = c.map(q => q / tope);
      if (e) c = mezcla(c, CIELO, .5 * e);
    } else {
      cuanto = Math.max(.1 + .9 * L ** 1.2, e * .75) * (1 - ropa * hombros);
      c = rojo ? mezcla(acentoGl(), BLANCO, L * .2) : azul ? mezcla(NOCHE, AZUL, .45 + L) : rampa(Math.max(.12 + .88 * L, e * .6));
    }
    cuanto *= (1 - entre(fy, abajo - alto * .2, abajo) * .96) * (1 - ropa * entre(Math.abs(fx - cx), alto * .36, alto * .53) * .96); // los hombros se deshacen hacia abajo
    if (!cabe(fx, fy, Math.min(12, hueco / Math.sqrt(Math.max(.01, cuanto))))) { fallos++; continue; }
    celdas[(fy / LADO | 0) * gw + (fx / LADO | 0)].push(px.length); px.push(fx); py.push(fy);
    // Relieve: cada fila, redondeada como un cilindro. Al mecerse, tiene volumen.
    const [a, b] = filas[y], u = (fx - (a + b) / 2) / Math.max(8, (b - a) / 2);
    const z = relieve * (Math.sqrt(Math.max(0, 1 - u * u) * (1 - Math.max(0, 1 - (fy - arriba) / (cabeza * .6)) ** 2)) - .5) + (Math.random() - .5) * .02;
    lista.push([(fx - cx) * escala, (cy - fy) * escala, z, color(c)]);
  }
  if (lista.length < n * .3) return null;
  /** Si un punto cae dentro de su cabeza: el que va delante tapa al de detrás. */
  lista.dentro = (X, Y) => {
    const x = Math.round(X / escala + cx), y = Math.round(cy - Y / escala);
    if (x < 3 || x > w - 4 || y < 0 || y >= Math.min(h, abajo - alto * .12)) return false;
    return !!(m[y * w + x] || m[y * w + x - 3] || m[y * w + x + 3] || (y + 3 < h && m[(y + 3) * w + x]));
  };
  return lista;
}

// Sitio de cada cara cuando salen juntas, de delante a atrás: x, y (centro) y tamaño.
const SITIOS = {
  2: [[-.47, -.08, .78], [.47, .1, .78]],
  3: [[0, -.36, .66], [-.6, .34, .6], [.6, .34, .6]],
  4: [[-.44, -.4, .58], [.44, -.4, .58], [-.5, .48, .54], [.5, .48, .54]],
  5: [[-.38, -.72, .6], [.38, -.72, .6], [-.68, .14, .6], [.68, .14, .6], [0, .5, .6]], // en pentágono: una arriba, dos a los lados y dos abajo
};
/** Varias caras en una sola figura, como en una foto de equipo. */
function grupo(fotos, n, ajustes) {
  const sitios = SITIOS[fotos.length], peso = sitios.reduce((t, q) => t + q[2] ** 1.5, 0);
  const caras = fotos.map((f, i) => ({ s: sitios[i], l: retrato(f, Math.ceil(n * 1.12 * sitios[i][2] ** 1.5 / peso), ajustes) }));
  const listas = caras.map(({ l, s: [x, y, e] }, i) => l.map(p => [p[0] * e + x, p[1] * e + y, p[2] * e - (i < 2 ? -.06 : .06), p[3]])
    .filter(p => !caras.slice(0, i).some(c => c.l.dentro((p[0] - c.s[0]) / c.s[2], (p[1] - c.s[1]) / c.s[2]))));
  // Entremezcladas en proporción: si el móvil dibuja menos puntos, pierden todas por igual.
  return listas.flatMap(l => l.map((p, i) => [(i + Math.random()) / l.length, p])).sort((a, b) => a[0] - b[0]).map(q => q[1]);
}

/** Recibe las fotos ya sin fondo (alguna de más, por si una no sirve) y devuelve los puntos y cuáles ha usado. */
onmessage = ({ data: { id, fotos, cuantos, n, ajustes } }) => {
  let puntos = null, usadas = [];
  try {
    const g = new OffscreenCanvas(ANCHO, ANCHO).getContext('2d', { willReadFrequently: true }), buenas = [];
    for (const [i, f] of fotos.entries()) {
      if (buenas.length === cuantos) break;
      const w = ANCHO, h = Math.round(f.height / f.width * w);
      g.canvas.width = w; g.canvas.height = h;
      g.drawImage(f, 0, 0, w, h);
      const foto = { d: g.getImageData(0, 0, w, h).data, w, h };
      if (retrato(foto, 60, ajustes)) { buenas.push(foto); usadas.push(i); }
    }
    if (buenas.length) {
      const l = buenas.length > 1 ? grupo(buenas, n, { ...ajustes, corte: 1.62, realce: 1.7, hombros: .9 }) : retrato(buenas[0], n, ajustes);
      puntos = new Float32Array(l.length * 4);
      l.forEach((p, i) => puntos.set(p, i * 4));
    }
  } catch (e) { console.warn(e); }
  postMessage({ id, puntos, usadas }, puntos ? [puntos.buffer] : []);
};
