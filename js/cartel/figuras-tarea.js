// Prepara las fotos de una composición fuera del hilo de la pantalla: recorta a las personas y aplica el efecto.
// La usa js/cartel/figuras.js. Todo se hace en este móvil: la foto no sale de él. Qué son los ficheros del recorte,
// en resources/recorte/LEEME.md.
import { tratar, deshacer, borroso, suave } from './tinta.js';

const CARPETA = new URL('../../resources/recorte/', import.meta.url), RECORTE = 'recorte-personas-2'; // súbelo si cambian los modelos
let motor;
/** Un fichero grande, que se queda en el móvil también al actualizar la app. */
async function fichero(nombre) {
  const url = new URL(nombre, CARPETA).href, caja = await caches.open(RECORTE).catch(() => null), ya = await caja?.match(url);
  if (ya) return ya.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${nombre}: ${r.status}`);
  caja?.put(url, r.clone()).catch(() => {}); // sin espacio, se pedirá otro día
  return r.arrayBuffer();
}
const cargar = () => (motor ??= (async () => {
  for (const k of await caches.keys().catch(() => [])) if (k.startsWith('recorte-') && k !== RECORTE) caches.delete(k);
  const [ort, wasm, personas, figura, toque] = await Promise.all([import(new URL('onnx.js', CARPETA).href), ...['onnx.wasm', 'personas.onnx', 'figura.onnx', 'toque.onnx'].map(fichero)]);
  ort.env.logLevel = 'error';
  Object.assign(ort.env.wasm, { wasmBinary: wasm, numThreads: 1 });
  const abrir = b => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: ['wasm'], logSeverityLevel: 3 });
  return { ort, personas: await abrir(personas), figura: await abrir(figura), toque: await abrir(toque) };
})().catch(e => { motor = null; throw e; }));

/** Un trozo de la imagen a otro tamaño: [r, g, b…] de 0 a 1. Reduce haciendo la media, para no perder detalles finos. */
function trozo(d, w, x0, y0, tw, th, W, H) {
  const s = new Float32Array(W * H * 3), fx = tw / W, fy = th / H, nx = Math.max(1, Math.min(6, Math.round(fx))), ny = Math.max(1, Math.min(6, Math.round(fy)));
  const maxY = d.length / 4 / w - 1;
  for (let y = 0, q = 0; y < H; y++) for (let x = 0; x < W; x++, q += 3) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = (Math.min(maxY, Math.floor(y0 + (y + (j + .5) / ny) * fy)) * w + Math.min(w - 1, Math.floor(x0 + (x + (i + .5) / nx) * fx))) * 4;
    for (let c = 0; c < 3; c++) s[q + c] += d[p + c] / 255 / nx / ny;
  }
  return s;
}
/** Un punto entre los cuatro que lo rodean. */
function entre(v, w, h, x, y) {
  x = Math.min(w - 1, Math.max(0, x)); y = Math.min(h - 1, Math.max(0, y));
  const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), a = x - x0, b = y - y0;
  return (v[y0 * w + x0] * (1 - a) + v[y0 * w + x1] * a) * (1 - b) + (v[y1 * w + x0] * (1 - a) + v[y1 * w + x1] * a) * b;
}
const confianza = v => { const t = Math.min(.999, Math.max(.001, v)); return Math.log(t / (1 - t)); };
async function pasar({ ort, personas, figura }, d, w, caja, W, H) {
  const [x0, y0, tw, th] = caja, salida = new Float32Array(W * H).fill(-7);
  const uno = trozo(d, w, x0, y0, tw, th, 256, 256), dos = trozo(d, w, x0, y0, tw, th, 320, 320), n = 320 * 320, planos = new Float32Array(n * 3);
  let max = 1e-6;
  for (const v of dos) max = Math.max(max, v);
  [[.485, .229], [.456, .224], [.406, .225]].forEach(([m, s], c) => { for (let i = 0; i < n; i++) planos[c * n + i] = (dos[i * 3 + c] / max - m) / s; });
  const correr = async (s, t) => { const r = await s.run({ [s.inputNames[0]]: t }), o = r[s.outputNames[0]]; return o.data; };
  const clases = await correr(personas, new ort.Tensor('float32', uno, [1, 256, 256, 3])), forma = await correr(figura, new ort.Tensor('float32', planos, [1, 3, 320, 320]));
  // El primero da seis clases (fondo, pelo, piel, ropa…): cuenta todo lo que no es fondo.
  const gente = new Float32Array(256 * 256);
  for (let i = 0; i < gente.length; i++) { let m = -1e9, s = 0; for (let c = 0; c < 6; c++) m = Math.max(m, clases[i * 6 + c]); for (let c = 0; c < 6; c++) s += Math.exp(clases[i * 6 + c] - m); gente[i] = 1 - Math.exp(clases[i * 6] - m) / s; }
  let a = 1e9, b = -1e9;
  for (const v of forma) { a = Math.min(a, v); b = Math.max(b, v); }
  const fx = W / (w / tw), fy = H / (d.length / 4 / w / th), ox = x0 / w * W, oy = y0 / (d.length / 4 / w) * H;
  for (let y = Math.max(0, Math.floor(oy)); y < Math.min(H, oy + fy); y++) for (let x = Math.max(0, Math.floor(ox)); x < Math.min(W, ox + fx); x++) {
    const u = (x + .5 - ox) / fx, v = (y + .5 - oy) / fy;
    salida[y * W + x] = 1.2 * confianza(entre(gente, 256, 256, u * 256 - .5, v * 256 - .5)) + .45 * confianza((entre(forma, 320, 320, u * 320 - .5, v * 320 - .5) - a) / (b - a || 1)) + .2;
  }
  return salida;
}
/** Quita las manchas sueltas y rellena los huecos pequeños de dentro. */
function limpiar(m, W, H) {
  const grupo = new Int32Array(W * H), cola = new Int32Array(W * H), tam = [0];
  for (const lleno of [true, false]) {
    grupo.fill(0); tam.length = 1;
    const vale = i => (m[i] > .5) === lleno;
    for (let i = 0; i < m.length; i++) {
      if (grupo[i] || !vale(i)) continue;
      const g = tam.length; let fin = 0, k = 0, orilla = false;
      cola[fin++] = i; grupo[i] = g;
      while (k < fin) { const q = cola[k++], x = q % W; if (!x || x === W - 1 || q < W || q >= W * (H - 1)) orilla = true; for (const v of [x ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (v >= 0 && v < m.length && !grupo[v] && vale(v)) { grupo[v] = g; cola[fin++] = v; } }
      tam.push(orilla && !lleno ? 1e9 : fin);
    }
    const mayor = lleno ? Math.max(...tam) : 0;
    for (let i = 0; i < m.length; i++) if (grupo[i]) { if (lleno && tam[grupo[i]] < mayor * .14) m[i] = 0; else if (!lleno && tam[grupo[i]] < W * H * .0025) m[i] = Math.max(m[i], .97); }
  }
}
/** Recorta a las personas: cambia la transparencia de `d`. Devuelve false si no encuentra a nadie. */
async function recortar(d, w, h) {
  const m = await cargar(), e = Math.min(1, 512 / Math.max(w, h)), W = Math.round(w * e), H = Math.round(h * e);
  let v = await pasar(m, d, w, [0, 0, w, h], W, H);
  // Otra vez, ya de cerca: alguien que ocupa poco en la foto sale con mucho más detalle.
  const xs = new Uint32Array(W), ys = new Uint32Array(H);
  let n = 0;
  for (let i = 0; i < v.length; i++) if (v[i] > -.3) { xs[i % W]++; ys[Math.floor(i / W)]++; n++; }
  if (n < W * H * .008) return false;
  const lim = (a, t) => [a.findIndex(q => q > t * .01), a.findLastIndex(q => q > t * .01)], [x0, x1] = lim(xs, H), [y0, y1] = lim(ys, W), aire = .12 * Math.max(x1 - x0, y1 - y0);
  const cx = Math.max(0, x0 - aire) / W * w, cy = Math.max(0, y0 - aire) / H * h, cw = Math.min(W, x1 + aire) / W * w - cx, ch = Math.min(H, y1 + aire) / H * h - cy;
  const cerca = await pasar(m, d, w, [cx, cy, cw, ch], W, H), px = i => i % W / W * w, py = i => Math.floor(i / W) / H * h;
  v = v.map((a, i) => (px(i) >= cx && px(i) <= cx + cw && py(i) >= cy && py(i) <= cy + ch ? (a + 2 * cerca[i]) / 3 : a));
  const mascara = v.map(a => 1 / (1 + Math.exp(-a * 1.15)));
  limpiar(mascara, W, H);
  // El contorno se ajusta al de la foto (filtro guiado): se calcula en pequeño y se aplica con todo el detalle.
  const gris = new Float32Array(W * H), chico = trozo(d, w, 0, 0, w, h, W, H);
  for (let i = 0; i < gris.length; i++) gris[i] = chico[i * 3] * .3 + chico[i * 3 + 1] * .59 + chico[i * 3 + 2] * .11;
  const R = 3, mI = borroso(gris, W, H, R), mP = borroso(mascara, W, H, R), mII = borroso(gris.map(a => a * a), W, H, R), mIP = borroso(gris.map((a, i) => a * mascara[i]), W, H, R);
  let A = mI.map((a, i) => (mIP[i] - a * mP[i]) / (mII[i] - a * a + .0009)), B = mP.map((a, i) => a - A[i] * mI[i]);
  A = borroso(A, W, H, 1); B = borroso(B, W, H, 1);
  let quedan = 0;
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    const u = (x + .5) * e - .5, t = (y + .5) * e - .5, l = (d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) / 255, base = entre(mascara, W, H, u, t);
    const a = suave(.38, .8, (entre(A, W, H, u, t) * l + entre(B, W, H, u, t)) * .7 + base * .3) * suave(.06, .3, base);
    d[p + 3] = a * 255;
    if (a > .5) quedan++;
  }
  limpiarBorde(d, w, h);
  return quedan > w * h * .01;
}
/** Los puntos medio transparentes llevan color del fondo: se cambia por el de la figura que tienen al lado. */
function limpiarBorde(d, w, h) {
  const copia = d.slice(), r = Math.max(2, Math.round(Math.max(w, h) / 420));
  for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    const a = copia[p + 3];
    if (!a || a > 245) continue;
    const s = [0, 0, 0]; let t = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const X = x + i, Y = y + j;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const q = (Y * w + X) * 4, k = copia[q + 3] > 245 ? 1 : 0;
      if (k) { t++; s[0] += copia[q]; s[1] += copia[q + 1]; s[2] += copia[q + 2]; }
    }
    if (t) for (let c = 0; c < 3; c++) d[p + c] = s[c] / t;
  }
}
/** Lo que ocupa la figura: [x, y, ancho, alto]. */
function cajaDe(d, w, h) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0, p = 3; y < h; y++) for (let x = 0; x < w; x++, p += 4) if (d[p] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  return x1 < 0 ? [0, 0, w, h] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
// ---- Una persona entre varias -------------------------------------------------------------
const LADO = 512, guias = new Map(), finos = new Map(); // de cada foto, dónde está la persona elegida
/** La persona que hay en ese punto. `caja`: el trozo que se mira; `punto`, en las medidas de la foto. Devuelve LADO×LADO, de 0 a 1. */
async function tocar({ ort, toque }, d, w, caja, punto) {
  const [x0, y0, tw, th] = caja, h = d.length / 4 / w, s = trozoLibre(d, w, h, x0, y0, tw, th), t = new Float32Array(LADO * LADO * 4), u = (punto[0] - x0) / tw * LADO, v = (punto[1] - y0) / th * LADO;
  for (let i = 0; i < LADO * LADO; i++) { t[i * 4] = s[i * 3]; t[i * 4 + 1] = s[i * 3 + 1]; t[i * 4 + 2] = s[i * 3 + 2]; if (Math.hypot(i % LADO - u, Math.floor(i / LADO) - v) < 6) t[i * 4 + 3] = 1; }
  return (await toque.run({ [toque.inputNames[0]]: new ort.Tensor('float32', t, [1, LADO, LADO, 4]) }))[toque.outputNames[0]].data;
}
/** Como `trozo`, pero la caja puede salirse de la foto: lo de fuera repite el borde. */
function trozoLibre(d, w, h, x0, y0, tw, th) {
  const s = new Float32Array(LADO * LADO * 3), fx = tw / LADO, fy = th / LADO, n = Math.max(1, Math.min(5, Math.round(fx))), lim = (v, m) => Math.max(0, Math.min(m - 1, v));
  for (let y = 0, q = 0; y < LADO; y++) for (let x = 0; x < LADO; x++, q += 3) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = x0 + (x + (i + .5) / n) * fx - .5, Y = y0 + (y + (j + .5) / n) * fy - .5, xa = Math.floor(X), ya = Math.floor(Y), a = X - xa, b = Y - ya, x1 = lim(xa, w), x2 = lim(xa + 1, w), y1 = lim(ya, h) * w, y2 = lim(ya + 1, h) * w;
    for (let c = 0; c < 3; c++) s[q + c] += ((d[(y1 + x1) * 4 + c] * (1 - a) + d[(y1 + x2) * 4 + c] * a) * (1 - b) + (d[(y2 + x1) * 4 + c] * (1 - a) + d[(y2 + x2) * 4 + c] * a) * b) / 255 / n / n;
  }
  return s;
}
/** Se queda con la mancha donde está el punto (o la mayor) y dice qué ocupa: { v, caja } o null. */
function suya(v, W, H, px, py) {
  const g = new Int32Array(v.length), cola = new Int32Array(v.length), grupos = [null];
  for (let i = 0; i < v.length; i++) {
    if (g[i] || v[i] < .5) continue;
    let fin = 0, k = 0; const n = grupos.length, c = { n: 0, x0: W, y0: H, x1: 0, y1: 0 };
    cola[fin++] = i; g[i] = n;
    while (k < fin) { const q = cola[k++], x = q % W, y = (q - x) / W; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); for (const t of [x ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y ? q - W : -1, y < H - 1 ? q + W : -1]) if (t >= 0 && !g[t] && v[t] >= .5) { g[t] = n; cola[fin++] = t; } }
    c.n = fin; grupos.push(c);
  }
  if (grupos.length < 2) return null;
  let cual = 0, cerca = Infinity;
  const X = Math.round(px), Y = Math.round(py), r = Math.round(W * .02);
  for (let y = Math.max(0, Y - r); y <= Math.min(H - 1, Y + r); y++) for (let x = Math.max(0, X - r); x <= Math.min(W - 1, X + r); x++) { const t = g[y * W + x], e = Math.hypot(x - X, y - Y); if (t && e < cerca) { cerca = e; cual = t; } }
  if (!cual) cual = grupos.reduce((m, c, i) => (i && c.n > (grupos[m]?.n ?? 0) ? i : m), 0);
  // Una mano o una bota que asoma suelta también es suya, si no es una mota.
  const vale = grupos.map((c, i) => i === cual || (c && c.n > grupos[cual].n * .015 && c.n < grupos[cual].n * .5));
  const c = grupos[cual];
  return { v: v.map((a, i) => (g[i] && !vale[g[i]] ? 0 : a)), caja: [c.x0, c.y0, c.x1 - c.x0 + 1, c.y1 - c.y0 + 1] };
}
/** Quién sale, si no se ha tocado a nadie: el más grande y centrado. Devuelve su punto más hondo, y cuántos hay. */
async function elegir(m, d, w, h) {
  const W = 256, H = Math.max(32, Math.round(256 * h / w)), v = (await pasar(m, d, w, [0, 0, w, h], W, H)).map(a => 1 / (1 + Math.exp(-a))), mejor = { p: 0 };
  let cuantos = 0;
  const queda = v.slice();
  for (let k = 0; k < 8; k++) {
    let i = queda.findIndex(a => a > .5);
    if (i < 0) break;
    const c = suya(queda, W, H, i % W, Math.floor(i / W));
    if (!c) break;
    const [x, y, cw, ch] = c.caja, area = cw * ch;
    let hondo = [x + cw / 2, y + ch / 2], max = -1;
    const b = borroso(queda.map((a, j) => (a > .5 && j % W >= x && j % W < x + cw ? 1 : 0)), W, H, Math.max(1, Math.min(cw, ch) * .22));
    for (let Y = y; Y < y + ch; Y++) for (let X = x; X < x + cw; X++) if (queda[Y * W + X] > .5 && b[Y * W + X] > max) { max = b[Y * W + X]; hondo = [X + .5, Y + .5]; }
    for (let Y = y; Y < y + ch; Y++) for (let X = x; X < x + cw; X++) queda[Y * W + X] = 0;
    if (area < W * H * .004) continue;
    cuantos++;
    const p = area * (1.3 - Math.abs((x + cw / 2) / W - .5));
    if (p > mejor.p) Object.assign(mejor, { p, punto: [hondo[0] / W, hondo[1] / H] });
  }
  return { punto: mejor.punto, cuantos };
}
/**
 * Un grupo de gente pegada (el equipo en fila, abrazado) como una sola figura. Se recorre la mancha que forman y se separa a cada
 * persona de cerca, una a una, hasta que no queda nadie. Quien está lejos y aparte, al fondo, no entra. Devuelve null si no hay grupo.
 */
async function agrupar(m, d, w, h, obligado) {
  const W = 512, H = Math.max(32, Math.round(W * h / w)), v = (await pasar(m, d, w, [0, 0, w, h], W, H)).map(a => 1 / (1 + Math.exp(-a))), uno = suya(v, W, H, -99, -99);
  if (!uno) return null;
  let [x, y, cw, ch] = uno.caja;
  if (!obligado && (cw < ch * 1.15 || ch < H * .3)) return null;
  // Otra vez de cerca, por trozos cuadrados: a lo ancho, una fila entera sale muy pequeña.
  const px = W / w, alto = ch / px, lado = alto * 1.45, gente = new Float32Array(W * H), partes = [];
  for (let k = 0, n = Math.max(1, Math.ceil(cw / px / (lado * .6))); k < n; k++) {
    const t = await pasar(m, d, w, [Math.max(0, Math.min(w - lado, x / px - lado * .12 + (n > 1 ? k * (cw / px - lado * .76) / (n - 1) : 0))), Math.max(0, y / px - lado * .1), Math.min(w, lado), Math.min(h - Math.max(0, y / px - lado * .1), lado)], W, H);
    for (let i = 0; i < gente.length; i++) gente[i] = Math.max(gente[i], 1 / (1 + Math.exp(-t[i])));
  }
  for (let i = 0; i < gente.length; i++) if (gente[i] < .5 || i % W < x - 4 || i % W > x + cw + 4) gente[i] = 0;
  const falta = gente.map(a => (a > .5 ? 1 : 0)), total = falta.reduce((a, b) => a + b, 0), r = Math.max(2, ch * .055);
  for (let k = 0; k < 20; k++) {
    const b = borroso(falta, W, H, r); let i = 0;
    for (let j = 1; j < b.length; j++) if (falta[j] && b[j] > b[i]) i = j;
    if (b[i] < .3) break;
    const X = (i % W + .5) / px, Y = (Math.floor(i / W) + .5) / px, caja = [X - lado / 2, (y + ch * .56) / px - lado / 2, lado, lado], s = suya(await tocar(m, d, w, caja, [X, Y]), LADO, LADO, (X - caja[0]) / lado * LADO, (Y - caja[1]) / lado * LADO);
    let dentro = 0, suyos = 0;
    if (s) for (let j = 0; j < falta.length; j++) { const q = entre(s.v, LADO, LADO, ((j % W + .5) / px - caja[0]) / lado * LADO - .5, ((Math.floor(j / W) + .5) / px - caja[1]) / lado * LADO - .5); if (q > .5) { suyos++; if (gente[j]) dentro++; } }
    const vale = s && dentro > suyos * .55 && suyos > total * .002;
    if (vale) { partes.push({ v: s.v, caja: caja.map((n, j) => n / (j % 2 ? h : w)), punto: [X / w, Y / h] }); for (let j = 0; j < falta.length; j++) if (falta[j] && entre(s.v, LADO, LADO, ((j % W + .5) / px - caja[0]) / lado * LADO - .5, ((Math.floor(j / W) + .5) / px - caja[1]) / lado * LADO - .5) > .4) falta[j] = 0; }
    for (let j = 0; j < falta.length; j++) if (Math.hypot(j % W - i % W, Math.floor(j / W) - Math.floor(i / W)) < r) falta[j] = 0; // por aquí ya se ha mirado
  }
  if (!partes.length) return null;
  // Lo que ocupan de verdad, con botas y todo; y, para tapar huecos, lo que seguro que es alguien de ellos.
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  const junto = gente.map((a, j) => partes.reduce((t, { v: q, caja: [a, b, c, e] }) => Math.max(t, entre(q, LADO, LADO, ((j % W + .5) / W - a) / c * LADO - .5, ((Math.floor(j / W) + .5) / H - b) / e * LADO - .5) * (Math.abs((j % W + .5) / W - a - c / 2) < c / 2 && Math.abs((j / W) / H - b - e / 2) < e / 2 ? 1 : 0)), a > .85 ? a : 0)), s = suya(junto, W, H, partes[0].punto[0] * W, partes[0].punto[1] * H);
  for (let j = 0; j < junto.length; j++) if (s && s.v[j] > .5) { const X = j % W, Y = (j - X) / W; x0 = Math.min(x0, X); x1 = Math.max(x1, X + 1); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y + 1); }
  const relleno = borroso(gente.map(a => suave(.6, .9, a)), W, H, 1);
  return { partes, relleno: { v: relleno, W, H }, caja: s ? [x0 / px, y0 / px, (x1 - x0) / px, (y1 - y0) / px] : [x / px, y / px, cw / px, ch / px] };
}
/** Primero, en pequeño: dónde está la persona elegida. `punto` 'todos': el grupo entero. `punto`: de 0 a 1. Devuelve su caja con algo de aire, de 0 a 1. */
async function buscar({ clave, datos: d, w, h, punto }) {
  const m = await cargar();
  let cuantos;
  if (!punto || punto === 'todos') {
    const g = await agrupar(m, d, w, h, punto === 'todos');
    if (g) {
      let [x, y, cw, ch] = g.caja; const aire = ch * .06;
      guias.set(clave, { partes: g.partes, relleno: g.relleno, punto: g.partes[0].punto });
      x = Math.max(0, x - aire); y = Math.max(0, y - aire); cw = Math.min(w - x, cw + 2 * aire); ch = Math.min(h - y, ch + 2 * aire);
      return { caja: [x / w, y / h, cw / w, ch / h], punto: 'todos', cuantos: g.partes.length, grupo: true };
    }
    punto = null;
  }
  if (!punto) ({ punto, cuantos } = await elegir(m, d, w, h));
  if (!punto) return { nadie: true };
  const px = punto[0] * w, py = punto[1] * h, lejos = await tocar(m, d, w, [0, 0, w, h], [px, py]), a = suya(lejos, LADO, LADO, punto[0] * LADO, punto[1] * LADO);
  let [x, y, cw, ch] = a ? a.caja.map((n, i) => n / LADO * (i % 2 ? h : w)) : [px - w * .15, py - h * .15, w * .3, h * .3];
  // Otra vez de cerca, con sitio alrededor: así distingue a quien tiene pegado.
  const lado = Math.min(Math.max(w, h) * 1.05, Math.max(cw, ch) * 1.7), cx = x + cw / 2, cy = y + ch / 2, caja = [cx - lado / 2, cy - lado / 2, lado, lado], medio = await tocar(m, d, w, caja, [px, py]), b = suya(medio, LADO, LADO, (px - caja[0]) / lado * LADO, (py - caja[1]) / lado * LADO);
  if (!b && !a) return { nadie: true };
  if (b) [x, y, cw, ch] = [caja[0] + b.caja[0] / LADO * lado, caja[1] + b.caja[1] / LADO * lado, b.caja[2] / LADO * lado, b.caja[3] / LADO * lado];
  guias.set(clave, { lejos: a?.v ?? lejos, medio: b?.v ?? medio, caja: caja.map((n, i) => n / (i % 2 ? h : w)), punto });
  if (guias.size > 8) guias.delete(guias.keys().next().value);
  const aire = Math.max(cw, ch) * .1, x0 = Math.max(0, x - aire), y0 = Math.max(0, y - aire), x1 = Math.min(w, x + cw + aire), y1 = Math.min(h, y + ch + aire);
  return { caja: [x0 / w, y0 / h, (x1 - x0) / w, (y1 - y0) / h], punto, cuantos };
}
/** Después, con toda la resolución de ese trozo: el contorno. `caja`: el trozo, de 0 a 1 de la foto. `trazos`: lo corregido a mano. */
async function perfilar(d, w, h, { clave, caja, trazos }) {
  const m = await cargar(), g = guias.get(clave), lado = Math.max(w, h), ox = (w - lado) / 2, oy = (h - lado) / 2, px = (g.punto[0] - caja[0]) / caja[2] * w, py = (g.punto[1] - caja[1]) / caja[3] * h;
  const suyo = `${clave}|${caja}|${w}`, fino = g.partes ? null : finos.get(suyo) ?? await tocar(m, d, w, [ox, oy, lado, lado], [px, py]), n = w * h, F = new Float32Array(n);
  if (fino) { finos.clear(); finos.set(suyo, fino); } // al corregir a mano se repite mucho
  // La guía, algo ensanchada, borra a los de alrededor.
  const ancho = v => { const s = new Float32Array(v.length), r = 3; for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { let t = 0; for (let j = -r; j <= r; j += 1.5) for (let i = -r; i <= r; i += 1.5) t = Math.max(t, v[Math.min(LADO - 1, Math.max(0, Math.round(y + j))) * LADO + Math.min(LADO - 1, Math.max(0, Math.round(x + i)))]); s[y * LADO + x] = t; } return s; };
  if (g.partes) for (const { v, caja: [a, b, c, e] } of g.partes) {
    const f = (X, s, t) => (X - s) / t * LADO - .5, x0 = Math.max(0, Math.floor((a - caja[0]) / caja[2] * w)), x1 = Math.min(w, Math.ceil((a + c - caja[0]) / caja[2] * w));
    const y0 = Math.max(0, Math.floor((b - caja[1]) / caja[3] * h)), y1 = Math.min(h, Math.ceil((b + e - caja[1]) / caja[3] * h));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const q = entre(v, LADO, LADO, f(caja[0] + (x + .5) / w * caja[2], a, c), f(caja[1] + (y + .5) / h * caja[3], b, e)); if (q > F[y * w + x]) F[y * w + x] = q; }
  }
  if (g.relleno) { const { v, W, H } = g.relleno; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (F[i] < .9) F[i] = Math.max(F[i], suave(.72, 1, entre(v, W, H, (caja[0] + (x + .5) / w * caja[2]) * W - .5, (caja[1] + (y + .5) / h * caja[3]) * H - .5))); }
  const guia = g.medio && ancho(g.medio), [cx, cy, cw, ch] = g.caja ?? [];
  if (!g.partes)
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const X = caja[0] + (x + .5) / w * caja[2], Y = caja[1] + (y + .5) / h * caja[3], u = (X - cx) / cw * LADO - .5, v = (Y - cy) / ch * LADO - .5;
    F[i] = entre(fino, LADO, LADO, (x + .5 - ox) / lado * LADO - .5, (y + .5 - oy) / lado * LADO - .5) * Math.min(1, entre(guia, LADO, LADO, u, v) * 1.6);
  }
  const mano = quita => (trazos ?? []).filter(t => !!t.quita === quita).forEach(({ r, ps }) => pincel(F, w, h, ps.map(([x, y]) => [(x - caja[0]) / caja[2] * w, (y - caja[1]) / caja[3] * h]), r / caja[2] * w, quita));
  mano(true);
  // Solo lo que esté unido a él. Se mira en pequeño, que basta.
  const e = Math.min(1, 400 / lado), W = Math.max(1, Math.round(w * e)), H = Math.max(1, Math.round(h * e)), chico = new Float32Array(W * H);
  for (let i = 0; i < chico.length; i++) chico[i] = entre(F, w, h, (i % W + .5) / e - .5, (Math.floor(i / W) + .5) / e - .5);
  const s = suya(chico, W, H, px * e, py * e);
  if (!s) return false;
  const quita = borroso(s.v.map((a, i) => (chico[i] >= .5 && !a ? 1 : 0)), W, H, 1);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const t = entre(quita, W, H, (x + .5) * e - .5, (y + .5) * e - .5); if (t > .02) F[i] *= Math.max(0, 1 - t * 2.5); }
  mano(false);
  contorno(d, w, h, F);
  return true;
}
/** Un trazo a mano: quita o pone lo que toca, con el borde un poco suave. */
function pincel(F, w, h, ps, r, fuera) {
  for (let k = 0; k < ps.length; k++) {
    const [ax, ay] = ps[Math.max(0, k - 1)], [bx, by] = ps[k], L = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)); y <= Math.min(h - 1, Math.max(ay, by) + r + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)); x <= Math.min(w - 1, Math.max(ax, bx) + r + 1); x++) {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)), q = suave(r, r * .8, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))), i = y * w + x;
      F[i] = fuera ? Math.min(F[i], 1 - q) : Math.max(F[i], q);
    }
  }
}
/** El borde, punto a punto: cuánto hay de figura y cuánto de fondo según los colores de cada lado. Quita también el color que el fondo deja en el contorno. */
function contorno(d, w, h, F) {
  const n = w * h, r = Math.max(3, Math.max(w, h) / 260), liso = borroso(F, w, h, r), dentro = new Float32Array(n), fuera = new Float32Array(n);
  for (let i = 0; i < n; i++) { dentro[i] = liso[i] > .96 ? 1 : 0; fuera[i] = liso[i] < .04 ? 1 : 0; }
  const R = r * 2.6, D = borroso(dentro, w, h, R), U = borroso(fuera, w, h, R), color = (que, peso) => [0, 1, 2].map(c => borroso(que.map((k, i) => k * d[i * 4 + c]), w, h, R).map((a, i) => a / Math.max(1e-4, peso[i]))), f = color(dentro, D), b = color(fuera, U);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    let a = suave(.3, .85, F[i]);
    if (liso[i] >= .04 && liso[i] <= .96 && D[i] > .004 && U[i] > .004) {
      let arriba = 0, abajo = 0;
      for (let c = 0; c < 3; c++) { const t = f[c][i] - b[c][i]; arriba += (d[p + c] - b[c][i]) * t; abajo += t * t; }
      const seguro = suave(900, 7000, abajo), k = Math.max(0, Math.min(1, arriba / Math.max(1, abajo)));
      a = a * (1 - seguro * .55) + suave(.18, .85, k) * seguro * .55;
      a = suave(.3, .98, a) * suave(.03, .22, F[i]);
      if (a > .003) for (let c = 0; c < 3; c++) { const limpio = (d[p + c] - (1 - a) * b[c][i]) / Math.max(.25, a), mio = f[c][i], q = suave(.75, 1, a); d[p + c] = Math.max(0, Math.min(255, limpio)) * q + mio * (1 - q); }
      // Lo que quede del verde del césped, fuera.
      const verde = Math.max(d[p], d[p + 2]) * .1 + (d[p] + d[p + 2]) * .45;
      if (b[1][i] > Math.max(b[0][i], b[2][i]) + 12 && d[p + 1] > verde) d[p + 1] = verde;
    }
    d[p + 3] = a * 255;
  }
}
/** Más grande, para que al ampliarla en el cartel aguante: suaviza los escalones y recupera el filo. */
function crecer({ d, w, h }, e) {
  const W = Math.round(w * e), H = Math.round(h * e), medio = new Float32Array(W * h * 4), s = new Float32Array(W * H * 4);
  const cub = t => { const a = -.5, x = Math.abs(t); return x < 1 ? (a + 2) * x ** 3 - (a + 3) * x ** 2 + 1 : x < 2 ? a * x ** 3 - 5 * a * x ** 2 + 8 * a * x - 4 * a : 0; };
  const eje = (N, n) => Array.from({ length: N }, (_, i) => { const c = (i + .5) / e - .5, o = Math.floor(c); return [-1, 0, 1, 2].map(k => [Math.max(0, Math.min(n - 1, o + k)), cub(c - o - k)]); });
  const ex = eje(W, w), ey = eje(H, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4; for (const [i, k] of ex[x]) { const p = (y * w + i) * 4, a = d[p + 3] / 255 * k; medio[q] += d[p] * a; medio[q + 1] += d[p + 1] * a; medio[q + 2] += d[p + 2] * a; medio[q + 3] += a; } }
  for (let y = 0; y < H; y++) for (const [j, k] of ey[y]) for (let x = 0, q = y * W * 4, p = j * W * 4; x < W * 4; x++) s[q + x] += medio[p + x] * k;
  // El contorno, sin dientes: se suaviza y se vuelve a cerrar.
  const r = new Uint8ClampedArray(W * H * 4), L = new Float32Array(W * H), A = Float32Array.from(L, (_, i) => s[i * 4 + 3]), redondo = borroso(A, W, H, Math.max(1, e * 1.5));
  for (let i = 0; i < L.length; i++) L[i] = s[i * 4] * .3 + s[i * 4 + 1] * .59 + s[i * 4 + 2] * .11;
  const B = borroso(L, W, H, Math.max(1, e * .8)), fuerza = Math.min(.45, .18 * e);
  for (let i = 0, p = 0; i < L.length; i++, p += 4) { const a = Math.max(0, Math.min(1, A[i])), m = Math.max(-22, Math.min(22, (L[i] - B[i]) * fuerza)); if (a > .004) for (let c = 0; c < 3; c++) r[p + c] = (s[p + c] + m) / a; r[p + 3] = Math.min(1, a * 1.6) * suave(.32, .72, redondo[i]) * 255; }
  return { d: r, w: W, h: H };
}
/** La imagen recortada a su figura. */
function cortar(d, w, [x0, y0, tw, th]) {
  const s = new Uint8ClampedArray(tw * th * 4);
  for (let y = 0; y < th; y++) s.set(d.subarray(((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + tw) * 4), y * tw * 4);
  return s;
}

/** Una copia, reducida a `lado` si hace falta. */
function menor({ d, w, h }, lado) {
  const e = lado ? lado / Math.max(w, h) : 1;
  if (e >= 1) return { d: d.slice(), w, h };
  const W = Math.max(1, Math.round(w * e)), H = Math.max(1, Math.round(h * e)), s = new Uint8ClampedArray(W * H * 4);
  for (let y = 0, q = 0; y < H; y++) for (let x = 0; x < W; x++, q += 4) {
    const y0 = Math.floor(y / e), y1 = Math.max(y0 + 1, Math.min(h, Math.floor((y + 1) / e))), x0 = Math.floor(x / e), x1 = Math.max(x0 + 1, Math.min(w, Math.floor((x + 1) / e)));
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const p = (j * w + i) * 4, t = d[p + 3]; r += d[p] * t; g += d[p + 1] * t; b += d[p + 2] * t; a += t; n++; }
    if (a) { s[q] = r / a; s[q + 1] = g / a; s[q + 2] = b / a; s[q + 3] = a / n; }
  }
  return { d: s, w: W, h: H };
}
const recortes = new Map(); // las últimas, ya sin fondo: cambiar de efecto no repite el recorte
async function preparar({ clave, datos, w, h, recorta, uno, alto, efecto, principal, acento, deshace, entera, lado }) {
  let f = recortes.get(clave);
  if (!f) {
    const hay = recorta === 'ya' || (uno ? await perfilar(datos, w, h, uno) : recorta && await recortar(datos, w, h)), caja = hay && !entera ? cajaDe(datos, w, h) : [0, 0, w, h];
    // Un trozo que no llega al borde de la foto no está cortado por ahí.
    const [ux, uy, uw, uh] = uno?.caja ?? [0, 0, 1, 1];
    f = { d: cortar(datos, w, caja), w: caja[2], h: caja[3], hay, corta: { izquierda: ux < .004 && caja[0] < 3, arriba: uy < .004 && caja[1] < 3, derecha: ux + uw > .996 && caja[0] + caja[2] > w - 3, abajo: uy + uh > .996 && caja[1] + caja[3] > h - 3 },
      lugar: [ux + caja[0] / w * uw, uy + caja[1] / h * uh, caja[2] / w * uw, caja[3] / h * uh] };
    recortes.set(clave, f);
    if (recortes.size > 8) recortes.delete(recortes.keys().next().value);
  }
  const crece = alto && f.hay && f.h < alto ? Math.min(3, alto / f.h) : 1, { d, w: W, h: H } = crece > 1.15 ? crecer(f, crece) : menor(f, lado);
  // Al ampliar mucho no hay más detalle que sacar: se le pide menos, para que la cara no se endurezca, y un grano fino lo iguala todo.
  const poco = crece > 1.15 ? Math.max(.3, 1 - (crece - 1) * .5) : 1;
  if (efecto) tratar(d, W, H, { ...efecto, detalle: (efecto.detalle ?? 0) * poco, contraste: 1 + ((efecto.contraste ?? 1) - 1) * (.4 + .6 * poco) }, principal, acento);
  if (deshace) deshacer(d, W, H, f.hay ? { abajo: f.corta.abajo ? deshace : 0, izquierda: f.corta.izquierda ? deshace * .5 : 0, derecha: f.corta.derecha ? deshace * .5 : 0 } : { abajo: .22, arriba: .22, izquierda: .22, derecha: .22 });
  return { datos: d, w: W, h: H, recortada: f.hay, lugar: f.lugar, mide: f.h, entero: f.hay && !f.corta.abajo && H > W * 1.25 }; // entero: de pie, con las piernas
}
let turno = Promise.resolve();
onmessage = ({ data }) => {
  turno = turno.then(async () => {
    try {
      if (data.que === 'buscar') return postMessage({ id: data.id, ...await buscar(data) });
      if (!data.datos && !recortes.has(data.clave)) return postMessage({ id: data.id, falta: true }); // que mande la foto
      const r = await preparar(data);
      postMessage({ id: data.id, ...r }, [r.datos.buffer]);
    } catch (e) { postMessage({ id: data.id, error: String(e?.message ?? e) }); }
  });
};
