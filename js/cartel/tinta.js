// Los efectos de foto de las imágenes para redes: cuentas sobre los puntos de una imagen, sin tocar la pantalla.
// La usan la tarea que prepara las figuras (js/cartel/figuras-tarea.js) y las piezas. Se aplican siempre a la foto entera:
// cambian la luz y el color, nunca la forma de nadie. Los efectos que hay, en CARTEL.efectos (js/config.js).

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const tope = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const suave = (a, b, v) => { const t = tope((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Desenfoque de caja, en dos pasadas. `v`: Float32Array de w×h. */
export function borroso(v, w, h, r) {
  r = Math.max(1, Math.round(r));
  const una = (o, n, m, paso, salto) => {
    const s = new Float32Array(o.length), d = 2 * r + 1;
    for (let j = 0; j < m; j++) {
      const b = j * salto, en = i => o[b + (i < 0 ? 0 : i >= n ? n - 1 : i) * paso];
      let t = 0;
      for (let i = -r; i <= r; i++) t += en(i);
      for (let i = 0; i < n; i++) { s[b + i * paso] = t / d; t += en(i + r + 1) - en(i - r); }
    }
    return s;
  };
  for (let k = 0; k < 2; k++) v = una(una(v, w, h, 1, w), h, w, w, 1);
  return v;
}
/** Manchas al azar, siempre las mismas: de 0 a 1. */
const LADO = 256, tabla = (() => { let s = 7; return Float32Array.from({ length: LADO * LADO }, () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), en = (i, j) => tabla[(j & 255) * LADO + (i & 255)];
  return (en(xi, yi) * (1 - u) + en(xi + 1, yi) * u) * (1 - v) + (en(xi, yi + 1) * (1 - u) + en(xi + 1, yi + 1) * u) * v;
}
const manchas = (x, y) => ruido(x, y) * .5 + ruido(x * 2.3 + 40, y * 2.3) * .28 + ruido(x * 5.1, y * 5.1 + 90) * .22;

/** De qué color es cada luz, de lo más oscuro a lo más claro. `tonos`: ['#rrggbb'…]. */
function escalaDe(tonos) {
  const cs = tonos.map(rgb), t = new Float32Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const p = i / 255 * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(p)), f = p - k;
    for (let c = 0; c < 3; c++) t[i * 3 + c] = cs[k][c] * (1 - f) + cs[k + 1][c] * f;
  }
  return t;
}

/** Pasa una imagen a esos tonos, sin más. */
export function tenir(d, tonos) {
  const t = escalaDe(tonos);
  for (let p = 0; p < d.length; p += 4) { const l = Math.round(d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) * 3; d[p] = t[l]; d[p + 1] = t[l + 1]; d[p + 2] = t[l + 2]; }
}

/**
 * Aplica un efecto. `e`: { tonos, fuerza, contraste, detalle, conserva, grano, trama, contraluz }; `principal` y `acento`, los
 * colores del club: con `conserva`, la ropa azul y roja se queda con ellos y lo demás va en los tonos.
 */
export function tratar(d, w, h, e, principal, acento) {
  const n = w * h, L = new Float32Array(n), A = new Float32Array(n), cuantos = new Uint32Array(256);
  let dentro = 0;
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    A[i] = d[p + 3] / 255;
    L[i] = (d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) / 255;
    if (A[i] > .5) { cuantos[Math.round(L[i] * 255)]++; dentro++; }
  }
  if (!dentro) return;
  // La luz se reparte entera, del negro al blanco: así casan fotos hechas en sitios distintos.
  const corte = q => { let s = 0; for (let i = 0; i < 256; i++) if ((s += cuantos[i]) >= dentro * q) return i / 255; return 1; };
  const bajo = Math.min(.22, corte(.015)), alto = Math.max(.72, corte(.985)), medio = tope((corte(.5) - bajo) / (alto - bajo));
  const gamma = Math.min(1.25, Math.max(.72, Math.log(.46) / Math.log(Math.min(.8, Math.max(.2, medio)))));
  for (let i = 0; i < n; i++) L[i] = Math.pow(tope((L[i] - bajo) / (alto - bajo)), gamma);
  // Fuera de la figura no hay luz: se rellena con la media para que el contorno no se oscurezca.
  const B = e.detalle ? borroso(L.map((v, i) => v * A[i]), w, h, w * .022) : null, BA = e.detalle ? borroso(A, w, h, w * .022) : null;
  const tabla = e.tonos && escalaDe(e.tonos), P = rgb(principal), R = rgb(acento), k = e.contraste ?? 1, fuerza = e.fuerza ?? 1;
  const contra = e.contraluz ? borroso(A, w, h, Math.max(3, w * .013)) : null, luz = rgb(e.luz ?? '#ffffff'), lejos = Math.max(2, Math.round(w * .012));
  const paso = e.trama ? Math.max(5, w * e.trama) : 0;
  for (let y = 0, i = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, i++, p += 4) {
    if (!d[p + 3]) continue;
    let l = L[i];
    if (B) l = tope(l + (l - B[i] / Math.max(.05, BA[i])) * e.detalle);
    l = tope(.5 + (l - .5) * k + (l - .5) * (1 - Math.abs(l * 2 - 1)) * .35 * (k - 1));
    if (e.grano) l = tope(l + (tabla ? (ruido(x * .9, y * .9) - .5) * e.grano * (1.25 - l) : 0));
    let r = d[p], g = d[p + 1], b = d[p + 2];
    const antes = Math.max(.04, (r * .3 + g * .59 + b * .11) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), s = max ? (max - min) / max : 0;
    if (tabla) {
      let tr, tg, tb;
      if (paso) { // puntos de imprenta: más gordos cuanto más oscuro
        const u = (x + y) * .7071 / paso, v = (x - y) * .7071 / paso, du = u - Math.round(u), dv = v - Math.round(v), q = suave(-.10, .10, Math.sqrt(du * du + dv * dv) - Math.sqrt(1 - l) * .74);
        const t = Math.round(q * 255) * 3; tr = tabla[t]; tg = tabla[t + 1]; tb = tabla[t + 2];
      } else { const t = Math.round(l * 255) * 3; tr = tabla[t]; tg = tabla[t + 1]; tb = tabla[t + 2]; }
      if (e.conserva) {
        const azul = max === b && b > r * 1.25 ? suave(.26, .5, s) : 0, rojo = max === r && Math.abs(g - b) < (max - min) * .42 ? suave(.6, .78, s) : 0, m = (azul || rojo) * e.conserva;
        if (m) { const c = azul ? P : R, f = Math.min(1.35, .22 + l * 1.75), blanco = suave(.72, 1, l) * .5; const q = j => Math.min(255, c[j] * f) * (1 - blanco) + 255 * blanco; tr += (q(0) - tr) * m; tg += (q(1) - tg) * m; tb += (q(2) - tb) * m; }
      }
      const f = l / antes; // lo que ha cambiado la luz, para el color que se queda
      r = Math.min(255, r * f) * (1 - fuerza) + tr * fuerza; g = Math.min(255, g * f) * (1 - fuerza) + tg * fuerza; b = Math.min(255, b * f) * (1 - fuerza) + tb * fuerza;
    } else { const f = l / antes; r *= f; g *= f; b *= f; }
    if (contra) { // la luz de detrás perfila la figura por arriba y por los lados
      const arriba = contra[Math.max(0, y - lejos) * w + x], izq = contra[y * w + Math.max(0, x - lejos)], der = contra[y * w + Math.min(w - 1, x + lejos)];
      const m = Math.pow(tope(1 - Math.min(arriba, izq + .12, der) - .28), 1.4) * e.contraluz * (1 - y / h * .5);
      r += luz[0] * m; g += luz[1] * m; b += luz[2] * m;
    }
    d[p] = r; d[p + 1] = g; d[p + 2] = b;
  }
}

/** Deshace en tinta los lados por los que la foto está cortada. `lados`: { abajo, izquierda, derecha, arriba }, cuánto de cada uno (0 a 1). */
export function deshacer(d, w, h, lados, seco = 1) {
  const { abajo = 0, izquierda = 0, derecha = 0, arriba = 0 } = lados, z = 7 / Math.max(w, h);
  if (!abajo && !izquierda && !derecha && !arriba) return;
  for (let y = 0, p = 3; y < h; y++) for (let x = 0; x < w; x++, p += 4) {
    if (!d[p]) continue;
    const t = Math.min(abajo ? (h - y) / h / abajo : 9, arriba ? y / h / arriba : 9, izquierda ? x / w / izquierda : 9, derecha ? (w - x) / w / derecha : 9);
    if (t < 1.6) d[p] *= suave(0, .22 / seco, t * 1.25 - manchas(x * z, y * z) * (1 - t * .15)) * suave(0, .1, t);
  }
}
