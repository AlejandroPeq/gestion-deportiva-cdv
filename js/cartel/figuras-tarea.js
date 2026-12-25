// Prepara las fotos de una composición fuera del hilo de la pantalla: recorta a las personas y aplica el efecto.
// La usa js/cartel/figuras.js. Todo se hace en este móvil: la foto no sale de él. Qué son los ficheros del recorte,
// en resources/recorte/LEEME.md.
import { tratar, deshacer, borroso, suave } from './tinta.js';

const CARPETA = new URL('../../resources/recorte/', import.meta.url), RECORTE = 'recorte-personas-3'; // súbelo si cambian los modelos
const PESOS = { 'onnx.wasm': 14.85, 'personas.onnx': 4.43, 'toque.onnx': 3.29, 'figura.onnx': 1.24 }; // en MB, para saber cuánto falta
const GRUPO = { nombre: 'silueta.onnx', mb: 46.54 }; // el contorno fino, de una persona o de un grupo: solo se baja cuando hace falta
const JUSTO = self.name.endsWith('justo'); // un móvil: no caben muchas cosas abiertas a la vez
const AYUDA = self.name === 'ayudante'; // este mismo fichero, abierto por la tarea para repartirse el trabajo
/** Cuenta a la pantalla por dónde va: `paso`, una clave de CARTEL.avance; `parte`, cuánto lleva hecho de ese paso, de 0 a 1. */
let avisa = 0;
const avance = (paso, parte, mas) => { if (avisa) postMessage({ avance: { clave: avisa, paso, parte, ...mas } }); };

/** Un fichero grande, que se queda en el móvil también al actualizar la app. `baja`: recibe los bytes según llegan. */
async function fichero(nombre, baja) {
  const url = new URL(nombre, CARPETA).href, caja = await caches.open(RECORTE).catch(() => null), ya = await caja?.match(url);
  if (ya) return ya.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${nombre}: ${r.status}`);
  caja?.put(url, r.clone()).catch(() => {}); // sin espacio, se pedirá otro día
  if (!r.body) return r.arrayBuffer();
  const trozos = [], lector = r.body.getReader();
  let n = 0;
  for (let t; !(t = await lector.read()).done;) { trozos.push(t.value); n += t.value.length; baja(t.value.length); }
  const todo = new Uint8Array(n);
  n = 0;
  for (const t of trozos) { todo.set(t, n); n += t.length; }
  return todo.buffer;
}
/** Pone en marcha los modelos en este hilo. `f`: sus ficheros; `cuales`: los que se abren ya. */
async function arrancar(f, cuales = ['personas', 'toque']) {
  const ort = await import(new URL('onnx.js', CARPETA).href), m = { ort };
  ort.env.logLevel = 'error';
  Object.assign(ort.env.wasm, { wasmBinary: f['onnx.wasm'], numThreads: 1 });
  m.abrir = k => ort.InferenceSession.create(new Uint8Array(f[`${k}.onnx`]), { executionProviders: ['wasm'], logSeverityLevel: 3 });
  for (const k of cuales) m[k] = await m.abrir(k); // la otra, solo si llega a hacer falta
  return m;
}
async function pasarRed(m, red, datos, forma) {
  const s = m[red] ??= await m.abrir(red), { ort } = m;
  return (await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', datos, forma) }))[s.outputNames[0]].data;
}
let motor;
const cola = [];
/** Los modelos se abren en varios hilos a la vez, que es lo que más tiempo ahorra. Si el móvil no deja, en este. */
const cargar = () => (motor ??= (async () => {
  for (const k of await caches.keys().catch(() => [])) if (k.startsWith('recorte-') && k !== RECORTE) caches.delete(k);
  const total = Object.values(PESOS).reduce((a, b) => a + b);
  let van = 0, baja = false;
  const modelos = parte => postMessage({ avance: { clave: '', paso: 'modelos', parte, baja } }); // lo escucha quien esté mirando, sea la foto que sea
  const f = Object.fromEntries(await Promise.all(Object.keys(PESOS).map(async n => [n, await fichero(n, b => { van += b / 1e6; baja = true; modelos(Math.min(.85, van / total * .85)); })])));
  const m = { hilos: [], solo: null, f }, cuantos = parseInt(self.name) || 1;
  let abiertos = 0;
  modelos(.85);
  if (cuantos > 1 && self.Worker) m.hilos = (await Promise.all(Array.from({ length: cuantos }, async () => { const h = await ayudante(f); abiertos++; modelos(Math.min(.99, .85 + .15 * abiertos / cuantos)); return h; }))).filter(Boolean);
  if (!m.hilos.length) m.solo = await arrancar(f);
  modelos(1);
  return m;
})().catch(e => { motor = null; throw e; }));
/** Un hilo más, con sus modelos. Devuelve null si no arranca. */
function ayudante(f, cuales) {
  return new Promise(si => {
    const t = new Worker(new URL(import.meta.url), { type: 'module', name: 'ayudante' }), h = { t, libre: true, fin: null };
    t.onerror = e => { e.preventDefault?.(); h.muerto = true; t.terminate(); si(null); h.fin?.({ error: 'hilo' }); };
    t.onmessage = ({ data }) => { if (data.listo) si(h); else if (h.fin) h.fin(data); else { t.terminate(); si(null); } };
    t.postMessage({ f, cuales });
  });
}
/** Pasa unos datos por un modelo, en el primer hilo que quede libre. */
function correr(m, red, datos, forma) {
  return new Promise((si, no) => { cola.push({ red, datos, forma, si, no }); repartir(m); });
}
function repartir(m) {
  if (!m.hilos.length) { // solo este hilo: de una en una
    if (m.ocupado || !cola.length) return;
    const c = cola.shift();
    m.ocupado = true;
    (async () => { m.solo ??= await arrancar(m.f); return pasarRed(m.solo, c.red, c.datos, c.forma); })().then(c.si, c.no).finally(() => { m.ocupado = false; repartir(m); });
    return;
  }
  for (const h of m.hilos) {
    if (!h.libre || !cola.length) continue;
    const c = cola.shift();
    h.libre = false;
    h.fin = r => {
      h.fin = null; h.libre = true;
      if (r.error) { h.t.terminate(); m.hilos = m.hilos.filter(x => x !== h); cola.unshift(c); } else c.si(r.salida); // sin memoria: siguen los demás
      repartir(m);
    };
    h.t.postMessage({ red: c.red, datos: c.datos, forma: c.forma });
  }
}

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
/** Dónde hay gente en un trozo de la foto. `rapido`: sin afinar la forma, para saber solo por dónde andan. */
async function pasar(m, d, w, caja, W, H, rapido) {
  const [x0, y0, tw, th] = caja, salida = new Float32Array(W * H).fill(-7);
  const uno = trozo(d, w, x0, y0, tw, th, 256, 256), n = 320 * 320, planos = rapido ? null : new Float32Array(n * 3);
  if (planos) {
    const dos = trozo(d, w, x0, y0, tw, th, 320, 320);
    let max = 1e-6;
    for (const v of dos) max = Math.max(max, v);
    [[.485, .229], [.456, .224], [.406, .225]].forEach(([m, s], c) => { for (let i = 0; i < n; i++) planos[c * n + i] = (dos[i * 3 + c] / max - m) / s; });
  }
  const [clases, forma] = await Promise.all([correr(m, 'personas', uno, [1, 256, 256, 3]), planos && correr(m, 'figura', planos, [1, 3, 320, 320])]);
  // El primero da seis clases (fondo, pelo, piel, ropa…): cuenta todo lo que no es fondo.
  const gente = new Float32Array(256 * 256);
  for (let i = 0; i < gente.length; i++) { let m = -1e9, s = 0; for (let c = 0; c < 6; c++) m = Math.max(m, clases[i * 6 + c]); for (let c = 0; c < 6; c++) s += Math.exp(clases[i * 6 + c] - m); gente[i] = 1 - Math.exp(clases[i * 6] - m) / s; }
  if (rapido) salida.caras = contarCaras(clases);
  let a = 1e9, b = -1e9;
  if (forma) for (const v of forma) { a = Math.min(a, v); b = Math.max(b, v); }
  const fx = W / (w / tw), fy = H / (d.length / 4 / w / th), ox = x0 / w * W, oy = y0 / (d.length / 4 / w) * H;
  for (let y = Math.max(0, Math.floor(oy)); y < Math.min(H, oy + fy); y++) for (let x = Math.max(0, Math.floor(ox)); x < Math.min(W, ox + fx); x++) {
    const u = (x + .5 - ox) / fx, v = (y + .5 - oy) / fy;
    salida[y * W + x] = 1.2 * confianza(entre(gente, 256, 256, u * 256 - .5, v * 256 - .5)) + (forma ? .45 * confianza((entre(forma, 320, 320, u * 320 - .5, v * 320 - .5) - a) / (b - a || 1)) : 0) + .2;
  }
  return salida;
}
/** Cuántas caras de un tamaño parecido hay: así se sabe si es una foto de varios. La clase 3 del modelo es la piel de la cara. */
function contarCaras(clases) {
  const cara = new Float32Array(256 * 256);
  for (let i = 0; i < cara.length; i++) { let c = 0; for (let k = 1; k < 6; k++) if (clases[i * 6 + k] > clases[i * 6 + c]) c = k; cara[i] = c === 3 ? 1 : 0; }
  const tam = manchas(cara, 256, 256).grupos.slice(1).map(c => c.n).filter(n => n > 5), mayor = Math.max(0, ...tam);
  return tam.filter(n => n > mayor * .3).length;
}
/** Las manchas de una máscara: en `g`, a cuál pertenece cada punto (0, a ninguna); en `grupos`, lo que ocupa cada una, desde la 1. */
function manchas(v, W, H) {
  const g = new Int32Array(v.length), cola = new Int32Array(v.length), grupos = [null];
  for (let i = 0; i < v.length; i++) {
    if (g[i] || v[i] < .5) continue;
    let fin = 0, k = 0; const n = grupos.length, c = { n: 0, x0: W, y0: H, x1: 0, y1: 0 };
    cola[fin++] = i; g[i] = n;
    while (k < fin) { const q = cola[k++], x = q % W, y = (q - x) / W; c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); for (const t of [x ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y ? q - W : -1, y < H - 1 ? q + W : -1]) if (t >= 0 && !g[t] && v[t] >= .5) { g[t] = n; cola[fin++] = t; } }
    c.n = fin; grupos.push(c);
  }
  return { g, grupos };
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
async function tocar(m, d, w, caja, punto) {
  const [x0, y0, tw, th] = caja, h = d.length / 4 / w, s = trozoLibre(d, w, h, x0, y0, tw, th), t = new Float32Array(LADO * LADO * 4), u = (punto[0] - x0) / tw * LADO, v = (punto[1] - y0) / th * LADO;
  for (let i = 0; i < LADO * LADO; i++) { t[i * 4] = s[i * 3]; t[i * 4 + 1] = s[i * 3 + 1]; t[i * 4 + 2] = s[i * 3 + 2]; if (Math.hypot(i % LADO - u, Math.floor(i / LADO) - v) < 6) t[i * 4 + 3] = 1; }
  return correr(m, 'toque', t, [1, LADO, LADO, 4]);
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
  const { g, grupos } = manchas(v, W, H);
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
function elegir({ v: g, W: gw, H: gh }, w, h) {
  const W = 256, H = Math.max(32, Math.round(256 * h / w)), v = new Float32Array(W * H).map((_, i) => entre(g, gw, gh, (i % W + .5) / W * gw - .5, (Math.floor(i / W) + .5) / H * gh - .5)), mejor = { p: 0 };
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
/** La gente que forma el grupo: los que salen a un tamaño parecido, y lo que haya entre ellos. Quien está lejos, al fondo, no entra. */
function losDelGrupo(v, W, H) {
  const { g, grupos } = manchas(v, W, H), altos = grupos.map(c => (c ? c.y1 - c.y0 + 1 : 0)), alto = Math.max(...altos), grandes = grupos.filter((c, i) => c && altos[i] > alto * .55);
  if (!grandes.length) return null;
  const x0 = Math.min(...grandes.map(c => c.x0)), x1 = Math.max(...grandes.map(c => c.x1)), y0 = Math.min(...grandes.map(c => c.y0)), y1 = Math.max(...grandes.map(c => c.y1));
  const vale = grupos.map(c => c && (grandes.includes(c) || (c.n > alto * alto * .004 && (c.x0 + c.x1) / 2 > x0 && (c.x0 + c.x1) / 2 < x1 && (c.y0 + c.y1) / 2 > y0 && (c.y0 + c.y1) / 2 < y1)));
  return { v: v.map((a, i) => (vale[g[i]] ? a : 0)), caja: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], cuantos: grandes.length };
}
/** Si las personas de una foto van juntas: varios a un tamaño parecido, separados o pegados. */
const esGrupo = (s, caras, H) => !!s && s.caja[3] > H * .3 && (s.cuantos > 2 || caras > 2 || s.caja[2] > s.caja[3] * 1.15);
/** El modelo del contorno, en un hilo suyo que se cierra al acabar: ocupa mucho. Devuelve de 0 a 1, o null si este aparato no puede. */
async function silueta(m, datos, W, H, van) {
  let peso = m.silueta;
  if (!peso) {
    peso = await bajarGrupo();
    if (!JUSTO) m.silueta = peso;
  }
  if (JUSTO) { m.hilos.forEach(h => h.t.terminate()); m.hilos = []; m.solo = null; } // se volverán a abrir cuando hagan falta
  const h = await ayudante({ 'onnx.wasm': m.f['onnx.wasm'], [GRUPO.nombre]: peso }, ['silueta']);
  if (!h) return null;
  van();
  try {
    const v = await new Promise(si => { h.fin = r => si(r.error ? null : r.salida); h.t.postMessage({ red: 'silueta', datos, forma: [1, 3, H, W] }); });
    if (!v) return null;
    let a = 1e9, b = -1e9;
    for (const t of v) { a = Math.min(a, t); b = Math.max(b, t); }
    return b - a > .1 ? v.map(t => (t - a) / (b - a)) : null;
  } finally { h.t.terminate(); }
}
let bajando = null;
/** Su fichero, una sola vez aunque se pida mientras se está bajando. */
function bajarGrupo() {
  let n = 0;
  return bajando ??= fichero(GRUPO.nombre, b => { n += b / 1e6; avance('separar', Math.min(.6, n / GRUPO.mb * .6), { baja: n < GRUPO.mb * .99 }); }).finally(() => { bajando = null; });
}
/** La silueta de lo que hay en un trozo de la foto (`caja`, en puntos), con `lado` de resolución: { forma, foto, A, B } o null si no se puede. */
async function siluetaDe(m, d, w, caja, lado) {
  const e = lado / Math.max(caja[2], caja[3]), de64 = n => Math.max(256, Math.round(n * e / 64) * 64), A = de64(caja[2]), B = de64(caja[3]), foto = trozo(d, w, ...caja, A, B), n = A * B, planos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) planos[c * n + i] = foto[i * 3 + c] - .5;
  let forma;
  try { forma = await silueta(m, planos, A, B, () => avance('separar', .05, { baja: false })); } catch (err) { console.error(err); }
  if (forma) avance('separar', 1);
  return forma ? { forma, foto, A, B } : null;
}
/** Cuánto duda la silueta: los puntos a medias, sobre los de la gente. Con un recorte limpio son pocos; con uno malo, muchos. */
function dudaDe(v) {
  let medias = 0, dentro = 0;
  for (const a of v) { if (a > .5) dentro++; if (a > .15 && a < .85) medias++; }
  return medias / Math.max(1, dentro);
}
/**
 * El contorno de una persona. La silueta trae el detalle (pelo, dedos, botas) de todo lo que destaca; `toque`, quién es: { v, caja } en
 * LADO×LADO. Lo que sobresale un poco del toque es suyo; un trozo grande, de otro. Devuelve { v, W, H, caja } o null.
 */
async function contornoUno(m, d, w, h, toque, caja, punto, lado) {
  const r = await siluetaDe(m, d, w, caja, lado);
  if (!r) return null;
  const { forma, A, B } = r, n = A * B, [tx, ty, tw] = toque.caja, suyo = new Float32Array(n);
  for (let i = 0; i < n; i++) suyo[i] = entre(toque.v, LADO, LADO, (caja[0] + (i % A + .5) / A * caja[2] - tx) / tw * LADO - .5, (caja[1] + (Math.floor(i / A) + .5) / B * caja[3] - ty) / tw * LADO - .5);
  const alto = B * .9, si = suyo.map(a => (a > .5 ? 1 : 0)), cerca = borroso(si, A, B, Math.max(2, alto * .012));
  let area = 0, dentro = 0;
  for (let i = 0; i < n; i++) if (si[i]) { area++; if (forma[i] > .5) dentro++; }
  if (dentro < area * .6) return null; // la silueta ha visto otra cosa
  // Lo que asoma del toque, a cachos: una mano suya se queda, y el balón también; otra persona, no. Para saberlo se toca ahí.
  const { g, grupos } = manchas(forma.map((a, i) => (a > .5 && cerca[i] < .12 ? 1 : 0)), A, B), ajeno = grupos.map(c => !!c && c.n > area * .09), dudas = grupos.map((c, k) => k).filter(k => k && grupos[k].n > area * .001 && !ajeno[k]).sort((p, q) => grupos[q].n - grupos[p].n).slice(0, 12), otro = new Float32Array(n);
  if (dudas.length || ajeno.some(Boolean)) {
    const W = 384, H = Math.round(W * h / w), gente = await pasar(m, d, w, caja, W, H, true);
    await Promise.all(dudas.map(async k => {
      const c = grupos[k], mancha = Float32Array.from(g, t => (t === k ? 1 : 0)), hondo = borroso(mancha, A, B, Math.max(1, Math.sqrt(c.n) * .2)), en = i => [caja[0] + (i % A + .5) / A * caja[2], caja[1] + (Math.floor(i / A) + .5) / B * caja[3]];
      let p = 0, son = 0;
      for (let i = 0; i < n; i++) if (g[i] === k) { if (g[p] !== k || hondo[i] > hondo[p]) p = i; const [x, y] = en(i); if (entre(gente, W, H, x / w * W - .5, y / h * H - .5) > 0) son++; }
      if (son < c.n * .35) { const cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1; ajeno[k] = c.n < cw * ch * .5 || Math.max(cw, ch) > Math.min(cw, ch) * 2.2; return; } // no es nadie: si es redondo, el balón; si es largo, una raya del campo
      if (c.n < area * .007) return;
      const v = await tocar(m, d, w, toque.caja, en(p));
      let suyos = 0, todos = 0;
      for (let i = 0; i < v.length; i++) if (toque.v[i] > .5) { todos++; if (v[i] > .5) suyos++; }
      ajeno[k] = suyos < todos * .5;
    }));
  }
  let hay = false;
  for (let i = 0; i < n; i++) if (ajeno[g[i]]) { otro[i] = 1; hay = true; }
  if (hay) {
    const junto = borroso(otro, A, B, Math.max(3, alto * .035));
    for (let i = 0; i < n; i++) { const o = suave(.01, .1, junto[i]); forma[i] = otro[i] ? 0 : forma[i] * (1 - o) + Math.min(forma[i], suave(.25, .75, suyo[i])) * o; }
  }
  // Y solo lo que está unido a la persona.
  const s = suya(forma, A, B, (punto[0] * w - caja[0]) / caja[2] * A, (punto[1] * h - caja[1]) / caja[3] * B);
  return s && { v: forma, W: A, H: B, caja: caja.map((t, i) => t / (i % 2 ? h : w)), suya: s.v, duda: dudaDe(s.v) };
}
/** El grupo entero, con su contorno: la silueta, dentro de donde hay gente. Devuelve null si no se puede. */
async function contornoGrupo(m, d, w, h, { v, W, H }, lado) {
  const s = losDelGrupo(v, W, H);
  if (!s) return null;
  const px = W / w, [x, y, cw, ch] = s.caja, aire = ch * .07, x0 = Math.max(0, x - aire), y0 = Math.max(0, y - aire), x1 = Math.min(W, x + cw + aire), y1 = Math.min(H, y + ch + aire), caja = [x0 / px, y0 / px, (x1 - x0) / px, (y1 - y0) / px];
  const r = await siluetaDe(m, d, w, caja, lado);
  if (!r) return null;
  const { forma, foto, A, B } = r, n = A * B;
  // La silueta trae el detalle; dónde hay gente dice qué parte vale. Lo que está pegado (un balón) se queda; una portería, no.
  const gente = new Float32Array(n), junto = new Float32Array(n), alto = ch / (y1 - y0) * B;
  for (let i = 0; i < n; i++) { const t = entre(s.v, W, H, x0 + (i % A + .5) / A * (x1 - x0) - .5, y0 + (Math.floor(i / A) + .5) / B * (y1 - y0) - .5); gente[i] = suave(.55, .88, t); junto[i] = t > .5 ? 1 : 0; }
  const cerca = borroso(junto, A, B, Math.max(1, alto * .026)), lejos = borroso(junto, A, B, Math.max(2, alto * .07)), dentro = borroso(junto, A, B, Math.max(1, alto * .008)), suelo = (y + ch * .8 - y0) / (y1 - y0) * B;
  for (let i = 0; i < n; i++) {
    const c = suave(.01, .2, cerca[i]), l = suave(.01, .1, lejos[i]), [R, G, B2] = [foto[i * 3], foto[i * 3 + 1], foto[i * 3 + 2]];
    const cesped = suave(1.04, 1.22, G / Math.max(.02, R * .5 + B2 * .5, Math.min(R, B2) * 1.1)) * (1 - suave(.1, .6, gente[i])) * (1 - suave(.45, .75, cerca[i])) * suave(.05, .16, G) * (i / A > suelo ? 1 : 1 - suave(.9, 1, forma[i])); // el césped y los árboles pegados a ellos
    forma[i] = Math.max((forma[i] * c + (1 - c) * suave(.6, .95, forma[i]) * l) * (1 - cesped), gente[i] * suave(.6, .95, dentro[i]));
  }
  const duda = dudaDe(forma);
  // En el pelo la forma duda, y queda a medias por dentro: si alrededor casi todo es suyo, también lo es.
  const lleno = borroso(forma, A, B, Math.max(1, alto * .012));
  for (let i = 0; i < n; i++) forma[i] = Math.max(forma[i], suave(.5, .7, lleno[i]));
  return { forma: { v: forma, W: A, H: B, caja: caja.map((t, i) => t / (i % 2 ? h : w)), duda }, caja };
}
/**
 * Un grupo de gente pegada (el equipo en fila, abrazado) como una sola figura. Se recorre la mancha que forman y se separa a cada
 * persona de cerca, una a una, hasta que no queda nadie. Quien está lejos y aparte, al fondo, no entra. Devuelve null si no hay grupo.
 */
async function agrupar(m, d, w, h, { v, W, H, caras }, obligado, detalle) {
  const uno = losDelGrupo(v, W, H);
  if (!uno || (!obligado && !esGrupo(uno, caras, H))) return null;
  let [x, y, cw, ch] = uno.caja;
  // Otra vez de cerca, por trozos cuadrados: a lo ancho, una fila entera sale muy pequeña.
  const px = W / w, alto = ch / px, lado = alto * 1.45, gente = new Float32Array(W * H), partes = [];
  const n = Math.max(1, Math.ceil(cw / px / (lado * .6)));
  let hechos = 0;
  await Promise.all(Array.from({ length: n }, async (_, k) => {
    const t = await pasar(m, d, w, [Math.max(0, Math.min(w - lado, x / px - lado * .12 + (n > 1 ? k * (cw / px - lado * .76) / (n - 1) : 0))), Math.max(0, y / px - lado * .1), Math.min(w, lado), Math.min(h - Math.max(0, y / px - lado * .1), lado)], W, H, !!detalle);
    for (let i = 0; i < gente.length; i++) gente[i] = Math.max(gente[i], 1 / (1 + Math.exp(-t[i])));
    avance('buscar', .4 + .6 * ++hechos / n);
  }));
  for (let i = 0; i < gente.length; i++) if (gente[i] < .5 || i % W < x - 4 || i % W > x + cw + 4) gente[i] = 0;
  if (detalle) {
    const c = await contornoGrupo(m, d, w, h, { v: gente, W, H }, detalle);
    if (c) return { ...c, cuantos: Math.max(uno.cuantos, caras) };
  }
  const falta = gente.map(a => (a > .5 ? 1 : 0)), total = falta.reduce((a, b) => a + b, 0), r = Math.max(2, ch * .055);
  const queda = () => falta.reduce((a, b) => a + b, 0) / Math.max(1, total), cabe = (s, c, j) => entre(s.v, LADO, LADO, ((j % W + .5) / px - c[0]) / lado * LADO - .5, ((Math.floor(j / W) + .5) / px - c[1]) / lado * LADO - .5);
  for (let k = 0; k < 20;) {
    // Se empieza por lo más lleno que quede. Con varios hilos se mira a varias personas a la vez, si no están pegadas.
    const b = borroso(falta, W, H, r), van = [];
    while (van.length < Math.max(1, m.hilos.length)) {
      let i = -1;
      for (let j = 1; j < b.length; j++) if (falta[j] && b[j] >= .3 && (i < 0 || b[j] > b[i]) && van.every(v => Math.abs(v % W - j % W) > ch * .3)) i = j;
      if (i < 0) break;
      van.push(i);
    }
    if (!van.length) break;
    const ven = await Promise.all(van.map(async i => {
      const X = (i % W + .5) / px, Y = (Math.floor(i / W) + .5) / px, caja = [X - lado / 2, (y + ch * .56) / px - lado / 2, lado, lado];
      return { i, X, Y, caja, s: suya(await tocar(m, d, w, caja, [X, Y]), LADO, LADO, (X - caja[0]) / lado * LADO, (Y - caja[1]) / lado * LADO) };
    }));
    for (const { i, X, Y, caja, s } of ven) {
      k++;
      if (!falta[i]) continue; // ya ha salido con el de al lado
      let dentro = 0, suyos = 0;
      if (s) for (let j = 0; j < falta.length; j++) if (cabe(s, caja, j) > .5) { suyos++; if (gente[j]) dentro++; }
      if (s && dentro > suyos * .55 && suyos > total * .002) {
        partes.push({ v: s.v, caja: caja.map((n, j) => n / (j % 2 ? h : w)), punto: [X / w, Y / h] });
        for (let j = 0; j < falta.length; j++) if (falta[j] && cabe(s, caja, j) > .4) falta[j] = 0;
      }
      for (let j = 0; j < falta.length; j++) if (Math.hypot(j % W - i % W, Math.floor(j / W) - Math.floor(i / W)) < r) falta[j] = 0; // por aquí ya se ha mirado
    }
    avance('separar', Math.max(1 - queda(), 1 - Math.exp(-k / 6)));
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
async function buscar({ clave, datos: d, w, h, punto, detalle, detalleUno, solo }) {
  avisa = clave;
  const m = await cargar();
  let cuantos, mancha = 0;
  avance('buscar', 0);
  if (!punto || punto === 'todos') {
    const W = 512, H = Math.max(32, Math.round(W * h / w)), v = await pasar(m, d, w, [0, 0, w, h], W, H, true), todos = { v: v.map(a => 1 / (1 + Math.exp(-a))), W, H, caras: v.caras };
    if (solo) { const s = losDelGrupo(todos.v, W, H); return s ? { caja: s.caja.map((t, i) => t / (i % 2 ? H : W)), grupo: esGrupo(s, v.caras, H) } : { nadie: true }; }
    avance('buscar', .4);
    const g = await agrupar(m, d, w, h, todos, punto === 'todos', detalle);
    if (g?.forma) {
      guias.set(clave, { forma: g.forma });
      return { caja: g.forma.caja, punto: 'todos', cuantos: g.cuantos, grupo: true, duda: g.forma.duda };
    }
    if (g) {
      let [x, y, cw, ch] = g.caja; const aire = ch * .06;
      guias.set(clave, { partes: g.partes, relleno: g.relleno, punto: g.partes[0].punto });
      x = Math.max(0, x - aire); y = Math.max(0, y - aire); cw = Math.min(w - x, cw + 2 * aire); ch = Math.min(h - y, ch + 2 * aire);
      return { caja: [x / w, y / h, cw / w, ch / h], punto: 'todos', cuantos: g.partes.length, grupo: true };
    }
    ({ punto, cuantos } = elegir(todos, w, h));
    mancha = punto && suya(todos.v, W, H, punto[0] * W, punto[1] * H)?.caja[3] / H; // lo que mide, de alto, la gente que hay ahí
  }
  if (!punto) return { nadie: true };
  const px = punto[0] * w, py = punto[1] * h, lejos = await tocar(m, d, w, [0, 0, w, h], [px, py]), a = suya(lejos, LADO, LADO, punto[0] * LADO, punto[1] * LADO);
  let [x, y, cw, ch] = a ? a.caja.map((n, i) => n / LADO * (i % 2 ? h : w)) : [px - w * .15, py - h * .15, w * .3, h * .3];
  // Otra vez de cerca, con sitio alrededor: así distingue a quien tiene pegado.
  const lado = Math.min(Math.max(w, h) * 1.05, Math.max(cw, ch) * 1.7), cx = x + cw / 2, cy = y + ch / 2, caja = [cx - lado / 2, cy - lado / 2, lado, lado], medio = await tocar(m, d, w, caja, [px, py]), b = suya(medio, LADO, LADO, (px - caja[0]) / lado * LADO, (py - caja[1]) / lado * LADO);
  if (!b && !a) return { nadie: true };
  // Si nadie ha tocado y solo ha salido un trozo (un brazo, entre dos que chocan), van todos los que están juntos.
  if (mancha && detalle && (b ?? a).caja[3] / LADO * (b ? lado : h) < mancha * h * .5) return buscar({ clave, datos: d, w, h, punto: 'todos', detalle, detalleUno });
  if (b) [x, y, cw, ch] = [caja[0] + b.caja[0] / LADO * lado, caja[1] + b.caja[1] / LADO * lado, b.caja[2] / LADO * lado, b.caja[3] / LADO * lado];
  const aire = Math.max(cw, ch) * .1, x0 = Math.max(0, x - aire), y0 = Math.max(0, y - aire), x1 = Math.min(w, x + cw + aire), y1 = Math.min(h, y + ch + aire);
  const forma = b && detalleUno ? await contornoUno(m, d, w, h, { v: b.v, caja }, [x0, y0, x1 - x0, y1 - y0], punto, detalleUno) : null;
  avance('separar', 1);
  guias.set(clave, forma ? { forma } : { lejos: a?.v ?? lejos, medio: b?.v ?? medio, caja: caja.map((n, i) => n / (i % 2 ? h : w)), punto });
  if (guias.size > 8) guias.delete(guias.keys().next().value);
  return { caja: [x0 / w, y0 / h, (x1 - x0) / w, (y1 - y0) / h], punto, cuantos, ...(detalleUno && { duda: forma ? forma.duda : 1 }) }; // sin silueta, el recorte es el de antes, bastante peor
}
/** Después, con toda la resolución de ese trozo: el contorno. `caja`: el trozo, de 0 a 1 de la foto. `trazos`: lo corregido a mano. */
async function perfilar(d, w, h, { clave, caja, trazos }) {
  const g = guias.get(clave);
  if (g.forma) return perfilarGrupo(d, w, h, g.forma, caja, trazos);
  const m = await cargar(), lado = Math.max(w, h), ox = (w - lado) / 2, oy = (h - lado) / 2, px = (g.punto[0] - caja[0]) / caja[2] * w, py = (g.punto[1] - caja[1]) / caja[3] * h;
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
  const mano = quita => aMano(F, w, h, caja, trazos, quita);
  mano(true);
  // Solo lo que esté unido a él. Se mira en pequeño, que basta.
  const e = Math.min(1, 400 / lado), W = Math.max(1, Math.round(w * e)), H = Math.max(1, Math.round(h * e)), chico = new Float32Array(W * H);
  for (let i = 0; i < chico.length; i++) chico[i] = entre(F, w, h, (i % W + .5) / e - .5, (Math.floor(i / W) + .5) / e - .5);
  const s = suya(chico, W, H, px * e, py * e);
  if (!s) return false;
  const quita = borroso(s.v.map((a, i) => (chico[i] >= .5 && !a ? 1 : 0)), W, H, 1);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const t = entre(quita, W, H, (x + .5) * e - .5, (y + .5) * e - .5); if (t > .02) F[i] *= Math.max(0, 1 - t * 2.5); }
  mano(false);
  avance('contorno', .4);
  contorno(d, w, h, F);
  avance('contorno', .8);
  return true;
}
const aMano = (F, w, h, caja, trazos, quita) => (trazos ?? []).filter(t => !!t.quita === quita).forEach(({ r, ps }) => pincel(F, w, h, ps.map(([x, y]) => [(x - caja[0]) / caja[2] * w, (y - caja[1]) / caja[3] * h]), r / caja[2] * w, quita));
/** Lo mismo, con la silueta de un grupo: ya viene hecha y solo falta pasarla a la foto grande. */
function perfilarGrupo(d, w, h, { v, W, H, suya: suelto }, caja, trazos) {
  const F = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) F[i] = entre(v, W, H, (x + .5) / w * W - .5, (y + .5) / h * H - .5);
  aMano(F, w, h, caja, trazos, true);
  // Las motas sueltas, fuera: solo vale lo que está en una mancha grande o pegado a ella.
  const { g, grupos } = manchas(suelto ? v : v.map(a => a * .67), W, H), mayor = Math.max(0, ...grupos.map(c => c?.n ?? 0));
  if (!mayor) return false;
  const vale = borroso(v.map((_, i) => (g[i] && grupos[g[i]].n >= mayor * .03 ? 1 : 0)), W, H, 1.5);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (F[i]) F[i] *= suave(.02, .2, entre(vale, W, H, (x + .5) / w * W - .5, (y + .5) / h * H - .5));
  aMano(F, w, h, caja, trazos, false);
  avance('contorno', .4);
  contornoFino(d, w, h, F, suelto ? null : { desde: .4, hasta: .78, fia: .3 });
  avance('contorno', .8);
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
/** `fia`: cuánto se fía del color frente a la forma. El borde, punto a punto: cuánto hay de figura y cuánto de fondo según los colores de cada lado. Quita también el color que el fondo deja en el contorno. */
function contorno(d, w, h, F, fia = .55) {
  const n = w * h, r = Math.max(3, Math.max(w, h) / 260), liso = borroso(F, w, h, r);
  // El color de cada lado es una media ancha: se calcula a la mitad de tamaño, que tarda mucho menos y sale igual.
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2), lado = () => [0, 1, 2, 3].map(() => new Float32Array(W * H)), dentro = lado(), fuera = lado(); // rojo, verde, azul y cuántos
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const v = liso[i] > .96 ? dentro : liso[i] < .04 ? fuera : null;
    if (!v) continue;
    const q = (y >> 1) * W + (x >> 1), p = i * 4;
    v[0][q] += d[p]; v[1][q] += d[p + 1]; v[2][q] += d[p + 2]; v[3][q]++;
  }
  const media = v => v.map(c => borroso(c, W, H, r * 1.3)), M = media(dentro), N = media(fuera), f = [0, 0, 0], b = [0, 0, 0];
  const mirar = (v, a, x, y) => { const t = entre(v[3], W, H, x, y); if (t > .016) for (let c = 0; c < 3; c++) a[c] = entre(v[c], W, H, x, y) / t; return t > .016; };
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    let a = suave(.3, .85, F[i]);
    if (liso[i] >= .04 && liso[i] <= .96 && mirar(M, f, (i % w - .5) / 2, (Math.floor(i / w) - .5) / 2) && mirar(N, b, (i % w - .5) / 2, (Math.floor(i / w) - .5) / 2)) {
      let arriba = 0, abajo = 0;
      for (let c = 0; c < 3; c++) { const t = f[c] - b[c]; arriba += (d[p + c] - b[c]) * t; abajo += t * t; }
      const seguro = suave(900, 7000, abajo), k = Math.max(0, Math.min(1, arriba / Math.max(1, abajo)));
      a = a * (1 - seguro * fia) + suave(.18, .85, k) * seguro * fia;
      a = suave(.3, .98, a) * suave(.03, .22, F[i]);
      if (a > .003) for (let c = 0; c < 3; c++) { const limpio = (d[p + c] - (1 - a) * b[c]) / Math.max(.25, a), mio = f[c], q = suave(.75, 1, a); d[p + c] = Math.max(0, Math.min(255, limpio)) * q + mio * (1 - q); }
      // Lo que quede del verde del césped, fuera.
      const verde = Math.max(d[p], d[p + 2]) * .1 + (d[p] + d[p + 2]) * .45;
      if (b[1] > Math.max(b[0], b[2]) + 12 && d[p + 1] > verde) d[p + 1] = verde;
    }
    d[p + 3] = a * 255;
  }
}
/**
 * Lo mismo cuando la forma ya viene fina, de la silueta: el borde se queda blando, como en la foto. La forma dice entre qué valores puede
 * estar cada punto y el color, cuánto hay de verdad de la persona: así salen los pelos sueltos. Después se le quita al borde el color del campo.
 * `de`: con un grupo, donde la gente es más pequeña y la forma duda más, desde qué valor cuenta y cuánto se fía del color.
 */
function contornoFino(d, w, h, F, de) {
  const { desde, hasta, fia } = de ?? { desde: .08, hasta: .92, fia: .75 };
  const n = w * h, r = Math.max(3, Math.max(w, h) / 300), liso = borroso(F, w, h, r), lim = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2), lado = () => [0, 1, 2, 3].map(() => new Float32Array(W * H)), dentro = lado(), fuera = lado();
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const v = liso[i] > .97 ? dentro : liso[i] < .025 ? fuera : null;
    if (!v) continue;
    const q = (y >> 1) * W + (x >> 1), p = i * 4;
    v[0][q] += d[p]; v[1][q] += d[p + 1]; v[2][q] += d[p + 2]; v[3][q]++;
  }
  const media = v => v.map(c => borroso(c, W, H, r * 1.2)), M = media(dentro), N = media(fuera), f = [0, 0, 0], b = [0, 0, 0];
  const mirar = (v, a, x, y) => { const t = entre(v[3], W, H, x, y); if (t > .01) for (let c = 0; c < 3; c++) a[c] = entre(v[c], W, H, x, y) / t; return t > .01; };
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    let a = lim((F[i] - desde) / (hasta - desde));
    if (liso[i] < .025 || liso[i] > .995) { d[p + 3] = (liso[i] > .995 ? 1 : a * suave(.004, .025, liso[i])) * 255; continue; }
    const X = (i % w - .5) / 2, Y = (Math.floor(i / w) - .5) / 2, hayF = mirar(M, f, X, Y), hayB = mirar(N, b, X, Y);
    if (hayF && hayB) {
      let arriba = 0, abajo = 0;
      for (let c = 0; c < 3; c++) { const t = f[c] - b[c]; arriba += (d[p + c] - b[c]) * t; abajo += t * t; }
      const seguro = suave(700, 5200, abajo) * fia, k = lim((arriba / Math.max(1, abajo) - .1) / .72);
      a = Math.max(lim((F[i] - hasta + .32) / .36), Math.min(lim((F[i] - desde * .7) / .34), a * (1 - seguro) + k * seguro));
      if (a > .004 && a < .996) {
        const q = suave(.35, .95, a);
        for (let c = 0; c < 3; c++) d[p + c] = Math.max(0, Math.min(255, (d[p + c] - (1 - a) * b[c]) / Math.max(.3, a))) * q + f[c] * (1 - q);
      }
    }
    // El campo tiñe de verde el filo aunque sea suyo: se le quita, si él no va de verde.
    if (hayB && b[1] > Math.max(b[0], b[2]) + 10 && !(hayF && f[1] > Math.max(f[0], f[2]) * 1.06)) {
      const tope = Math.max(d[p], d[p + 2]) * .55 + (d[p] + d[p + 2]) * .225;
      if (d[p + 1] > tope) d[p + 1] += (tope - d[p + 1]) * suave(1, .9, liso[i]);
    }
    d[p + 3] = a * 255;
  }
}
/** Más grande, para que al ampliarla en el cartel aguante: suaviza los escalones y recupera el filo. */
function crecer({ d, w, h, blando }, e) {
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
  for (let i = 0, p = 0; i < L.length; i++, p += 4) { const a = Math.max(0, Math.min(1, A[i])), m = Math.max(-22, Math.min(22, (L[i] - B[i]) * fuerza)); if (a > .004) for (let c = 0; c < 3; c++) r[p + c] = (s[p + c] + m) / a; r[p + 3] = (blando ? Math.min(1, Math.max(0, (a * .55 + redondo[i] * .45 - .04) / .92)) : Math.min(1, a * 1.6) * suave(.32, .72, redondo[i])) * 255; }
  return { d: r, w: W, h: H };
}
/** Dónde pisa la figura: el centro y el ancho de lo más bajo, sobre su ancho. */
function pisada(d, w, h) {
  let a = w, b = 0;
  for (let y = Math.floor(h * .965); y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { a = Math.min(a, x); b = Math.max(b, x); }
  return b > a ? [(a + b) / 2 / w, (b - a) / w] : null;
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
    f = { d: cortar(datos, w, caja), w: caja[2], h: caja[3], hay, blando: !!guias.get(uno?.clave)?.forma, corta: { izquierda: ux < .004 && caja[0] < 3, arriba: uy < .004 && caja[1] < 3, derecha: ux + uw > .996 && caja[0] + caja[2] > w - 3, abajo: uy + uh > .996 && caja[1] + caja[3] > h - 3 },
      lugar: [ux + caja[0] / w * uw, uy + caja[1] / h * uh, caja[2] / w * uw, caja[3] / h * uh] };
    recortes.set(clave, f);
    if (recortes.size > 8) recortes.delete(recortes.keys().next().value);
  }
  const crece = alto && f.hay && f.h < alto ? Math.min(3, alto / f.h) : 1, { d, w: W, h: H } = crece > 1.15 ? crecer(f, crece) : menor(f, lado);
  // Al ampliar mucho no hay más detalle que sacar: se le pide menos, para que la cara no se endurezca, y un grano fino lo iguala todo.
  const poco = crece > 1.15 ? Math.max(.3, 1 - (crece - 1) * .5) : 1;
  if (efecto) tratar(d, W, H, { ...efecto, detalle: (efecto.detalle ?? 0) * poco, contraste: 1 + ((efecto.contraste ?? 1) - 1) * (.4 + .6 * poco) }, principal, acento);
  if (deshace) deshacer(d, W, H, f.hay ? { abajo: f.corta.abajo ? deshace : 0, izquierda: f.corta.izquierda ? deshace * .5 : 0, derecha: f.corta.derecha ? deshace * .5 : 0 } : { abajo: .22, arriba: .22, izquierda: .22, derecha: .22 });
  return { datos: d, w: W, h: H, recortada: f.hay, lugar: f.lugar, mide: f.h, pisa: f.pisa ??= pisada(f.d, f.w, f.h), entero: f.hay && !f.corta.abajo && H > W * 1.25 }; // entero: de pie, con las piernas
}
let turno = Promise.resolve();
onmessage = AYUDA ? async ({ data }) => { // solo pasa datos por los modelos
  try {
    if (data.f) { motor = await arrancar(data.f, data.cuales); return postMessage({ listo: true }); }
    const s = await pasarRed(motor, data.red, data.datos, data.forma), salida = s.slice();
    postMessage({ salida }, [salida.buffer]);
  } catch (e) { postMessage({ error: String(e?.message ?? e) }); }
} : ({ data }) => {
  if (data.que === 'calentar') return cargar().then(m => { postMessage({ id: data.id }); if (data.grupo) bajarGrupo().then(f => { m.silueta ??= f; }, () => {}); }, e => postMessage({ id: data.id, error: String(e?.message ?? e) })); // sin esperar turno ni hacer esperar
  turno = turno.then(async () => {
    try {
      if (data.que === 'buscar') return postMessage({ id: data.id, ...await buscar(data) });
      if (!data.datos && !recortes.has(data.clave)) return postMessage({ id: data.id, falta: true }); // que mande la foto
      avisa = data.uno?.clave ?? 0;
      if (!recortes.has(data.clave)) avance('contorno', 0);
      const r = await preparar(data);
      postMessage({ id: data.id, ...r }, [r.datos.buffer]);
    } catch (e) { postMessage({ id: data.id, error: String(e?.message ?? e) }); } finally { avisa = 0; }
  });
};
