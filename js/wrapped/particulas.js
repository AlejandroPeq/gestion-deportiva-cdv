// Las partículas de fondo de «Tu temporada», en WebGL puro. Los mismos puntos se reordenan en cada escena: forman el dorsal,
// giran alrededor de los minutos, estallan con los goles… El movimiento lo calcula la GPU. Sin WebGL, sencillamente no hay.
import { MARCA, WRAPPED } from '../config.js';
import { tono } from '../marca.js';

const VERTICES = `
attribute vec4 a, b;  // x, y (en anchos de pantalla: x de -1 a 1), tamaño, color (+10 si flota libre)
attribute vec4 r;
uniform float mezcla, sa, sb, alto, px;
uniform vec4 ma, mb;  // cómo se mueve cada figura: deriva x, deriva y, giro, segundos del estallido
uniform vec2 ca, cb;
uniform vec3 c1, c2, c3;
varying vec4 color;
vec3 mover(vec4 q, vec4 m, vec2 c, float s) {
  vec2 p = q.xy; float luz = 1.;
  if (q.w > 5.) m = vec4(.012, .05, 0., 0.);
  if (m.w > 0.) {
    float u = fract(s / m.w + r.x);
    p = c + (p - c) * (1. - pow(1. - u, 2.6)) * 1.25; p.y -= u * u * .35;
    luz = (1. - u) * smoothstep(0., .06, u) * step(r.x * .999, s / m.w + r.x - .0001);
  }
  if (m.z != 0.) {
    float g = s * m.z * (.55 + .9 * r.y), k = cos(g), w = sin(g);
    vec2 d = p - c; p = c + vec2(k * d.x - w * d.y, w * d.x + k * d.y);
  }
  if (m.x != 0. || m.y != 0.) {
    vec2 caja = vec2(1.15, alto + .15);
    p = mod(p + m.xy * s * (.35 + 1.3 * r.z) + caja, 2. * caja) - caja;
    p.x += .03 * sin(s * .7 + r.x * 40.);
  }
  p += .007 * vec2(sin(s * 1.3 + r.x * 60.), cos(s * 1.1 + r.y * 60.));
  return vec3(p, luz);
}
void main() {
  float k = smoothstep(0., 1., clamp(mezcla * 1.7 - r.w * .7, 0., 1.));
  vec3 p = mix(mover(a, ma, ca, sa), mover(b, mb, cb, sb), k);
  float vuelo = sin(k * 3.1416);
  p.xy += vuelo * .55 * vec2(sin(r.x * 40. + p.y * 3.), cos(r.y * 70. + p.x * 3.));
  float w = mod(mix(a.w, b.w, step(.5, k)), 10.);
  float tam = mix(a.z, b.z, k), lejos = smoothstep(3.5, 9., tam);
  float brillo = .72 + .28 * sin(sb * 2.2 + r.x * 80.);
  color = vec4(w < .5 ? c1 : w < 1.5 ? c2 : c3, p.z * brillo * mix(1., .16, lejos));
  gl_Position = vec4(p.x, p.y / alto, 0., 1.);
  gl_PointSize = max(1.5, tam * px * (1. + vuelo * .6));
}`;
const FRAGMENTOS = `
precision mediump float;
varying vec4 color;
uniform float opaco;
void main() {
  float d = length(gl_PointCoord - .5), f = (smoothstep(.5, .12, d) * .75 + smoothstep(.2, .02, d) * .5) * color.a;
  gl_FragColor = vec4(color.rgb * f, f * opaco);
}`;
const azar = Math.random, deHex = h => [1, 3, 5].map(i => parseInt(tono(h).slice(i, i + 2), 16) / 255);
// Los tres colores sobre cada fondo y cuánto tapan (0, suman luz; 1, pintan encima).
const COLORES = { noche: ['#8fb4ff', '#ffffff', MARCA.acento, .15], azul: ['#ffffff', '#b9d0ff', '#ffffff', .2], blanco: ['#3d6bff', '#8fb4ff', MARCA.acento, .9], rojo: ['#ffffff', '#ffc9b8', '#ffd66b', .2], oro: ['#ffd66b', '#ffffff', '#ff9d3d', .1] };

// ---- Figuras: rellenan [x, y, tamaño, color] y dicen cómo se mueven ----
const nube = (v, i, alto, claro = .1) => { v.set([(azar() * 2 - 1) * 1.15, (azar() * 2 - 1) * (alto + .15), azar() < .025 ? 9 + azar() * 14 : 1 + azar() * 2, 10 + (azar() < claro ? 2 : azar() < .4 ? 1 : 0)], i * 4); };
const FIGURAS = {
  /** Un número hecho de puntos, dentro del foco. */
  texto(v, n, alto, f, { texto }) {
    const c = Object.assign(document.createElement('canvas'), { width: 260, height: 260 }), g = c.getContext('2d', { willReadFrequently: true });
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "400 250px 'Dorsal CDV', sans-serif"; g.fillText(texto, 130, 138, 250);
    const d = g.getImageData(0, 0, 260, 260).data, dentro = [], filo = [], hay = (x, y) => d[(y * 260 + x) * 4 + 3] > 128;
    for (let y = 2; y < 258; y++) for (let x = 2; x < 258; x++) if (hay(x, y)) (hay(x - 2, y) && hay(x + 2, y) && hay(x, y - 2) && hay(x, y + 2) ? dentro : filo).push([x, y]);
    const lado = Math.min(f.w, f.h) * 1.02;
    for (let i = 0; i < n; i++) {
      if (!filo.length || i > n * .82) { nube(v, i, alto); continue; }
      const enFilo = azar() < .42 || !dentro.length, l = enFilo ? filo : dentro, [x, y] = l[Math.floor(azar() * l.length)];
      v.set([f.x + (x - 130 + azar()) / 260 * lado, f.y - (y - 130 + azar()) / 260 * lado, enFilo ? 2.2 + azar() * 1.6 : 1.2 + azar() * 1.6, enFilo ? 1 : azar() < .05 ? 2 : 0], i * 4);
    }
    return { m: [0, 0, 0, 0] };
  },
  /** Órbita alrededor del foco. */
  anillo(v, n, alto, f, { giro = .22, ancho = .12, estira = 1 }) {
    for (let i = 0; i < n; i++) {
      if (i > n * .7) { nube(v, i, alto); continue; }
      const g = azar() * 6.2832, R = f.w / 2 * (1.03 + Math.abs(azar() + azar() - 1) * ancho * 3);
      v.set([f.x + Math.cos(g) * R, f.y + Math.sin(g) * R * estira, 1 + azar() * 2.6, azar() < .12 ? 2 : azar() < .5 ? 1 : 0], i * 4);
    }
    return { m: [0, 0, giro, 0] };
  },
  /** Explosión que se repite desde el foco. */
  estallido(v, n, alto, f, { cada = 3 }) {
    for (let i = 0; i < n; i++) {
      if (i > n * .75) { nube(v, i, alto); continue; }
      const g = azar() * 6.2832, R = .25 + azar() ** .6 * 1.5;
      v.set([f.x + Math.cos(g) * R, f.y + Math.sin(g) * R, 1.4 + azar() * 3.4, Math.floor(azar() * 3)], i * 4);
    }
    return { m: [0, 0, 0, cada] };
  },
  /** Polvo que va en una dirección: sube, cae o cruza. */
  deriva(v, n, alto, f, { x = 0, y = .16, grande = 1 }) {
    for (let i = 0; i < n; i++) { nube(v, i, alto); v[i * 4 + 3] -= 10; if (v[i * 4 + 2] < 5) v[i * 4 + 2] *= grande; }
    return { m: [x, y || .001, 0, 0] };
  },
};

/** Arranca en `lienzo`. Devuelve { ir(escena, fondo, foco), parar() } o null si no hay WebGL. */
export function particulas(lienzo) {
  if (!WRAPPED.particulas) return null;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = lienzo.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, FRAGMENTOS]]) { const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const n = WRAPPED.particulas, u = Object.fromEntries(['mezcla', 'sa', 'sb', 'alto', 'px', 'ma', 'mb', 'ca', 'cb', 'c1', 'c2', 'c3', 'opaco'].map(k => [k, gl.getUniformLocation(prog, k)]));
  const memoria = k => { const m = gl.createBuffer(), i = gl.getAttribLocation(prog, k); gl.bindBuffer(gl.ARRAY_BUFFER, m); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0); return x => { gl.bindBuffer(gl.ARRAY_BUFFER, m); gl.bufferData(gl.ARRAY_BUFFER, x, gl.DYNAMIC_DRAW); }; };
  const ponA = memoria('a'), ponB = memoria('b');
  memoria('r')(Float32Array.from({ length: n * 4 }, azar));
  let A = null, B = null, vA = new Float32Array(n * 4), vB = new Float32Array(n * 4), alto = 1, marco = 0, color = null, desde = null;

  function medir() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight, p = Math.min(2, devicePixelRatio || 1);
    if (lienzo.width !== Math.round(w * p) || lienzo.height !== Math.round(h * p)) { lienzo.width = Math.round(w * p); lienzo.height = Math.round(h * p); gl.viewport(0, 0, lienzo.width, lienzo.height); }
    alto = h / Math.max(1, w);
    gl.uniform1f(u.alto, alto); gl.uniform1f(u.px, p * Math.max(1, w / 390));
  }
  function dibujar(t) {
    const s = t / 1000, k = quieto ? 1 : Math.min(1, (s - B.t) / 1.5);
    // Los colores cambian con el fondo, sin saltos.
    color = color ? color.map((x, i) => x + (B.color[i] - x) * (quieto ? 1 : .08)) : B.color;
    gl.uniform3fv(u.c1, color.slice(0, 3)); gl.uniform3fv(u.c2, color.slice(3, 6)); gl.uniform3fv(u.c3, color.slice(6, 9)); gl.uniform1f(u.opaco, color[9]);
    gl.uniform1f(u.mezcla, k); gl.uniform1f(u.sa, s - A.t); gl.uniform1f(u.sb, quieto ? 1 : s - B.t);
    gl.uniform4fv(u.ma, A.m); gl.uniform4fv(u.mb, B.m); gl.uniform2fv(u.ca, A.c); gl.uniform2fv(u.cb, B.c);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, n);
  }
  const paso = t => { marco = 0; if (!lienzo.isConnected) return; if (B && !document.hidden) dibujar(t); if (!quieto) marco = requestAnimationFrame(paso); };
  addEventListener('resize', medir);
  return {
    ir({ tipo, ...op }, fondo, foco) {
      medir();
      const R = lienzo.getBoundingClientRect(), q = foco?.getBoundingClientRect() ?? R;
      // El foco, en las medidas de las partículas.
      const f = { x: (q.left + q.width / 2 - R.left) / R.width * 2 - 1, y: -((q.top + q.height / 2 - R.top) / R.width * 2 - alto), w: (foco?.offsetWidth ?? q.width) / R.width * 2, h: (foco?.offsetHeight ?? q.height) / R.width * 2 }; // su tamaño final, aunque esté entrando
      const t = performance.now() / 1000;
      if (desde !== null) [vA, vB, A] = [vB, vA, B];
      const { m } = FIGURAS[tipo](vB, n, alto, f, op), [a, b, c, o] = COLORES[op.color ?? fondo];
      B = { m, c: [f.x, f.y], t, color: [...deHex(a), ...deHex(b), ...deHex(c), o] };
      if (desde === null) { vA.forEach((_, i) => { if (i % 4 === 0) nube(vA, i / 4, alto); }); A = { m: [0, .05, 0, 0], c: [0, 0], t }; }
      desde = t;
      ponA(vA); ponB(vB);
      marco ||= requestAnimationFrame(paso);
    },
    parar() { cancelAnimationFrame(marco); removeEventListener('resize', medir); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
