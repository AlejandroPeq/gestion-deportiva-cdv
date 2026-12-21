// Luz líquida: un degradado vivo en WebGL para la portada y los partidos.
// Hay un solo lienzo en toda la app, que se mueve al hueco [data-fluido] de la
// pantalla actual. Se dibuja a muy baja resolución y el navegador lo suaviza al
// ampliarlo, así que apenas gasta batería.

import { tonoGl } from './marca.js';

/** Un color del diseño (azul) en el de la marca, como vec3. */
const gl3 = (...c) => `vec3(${tonoGl(c).map(x => x.toFixed(3)).join(', ')})`;
const VERTICES = 'attribute vec2 p; varying vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const FRAGMENTOS = `
precision highp float;
varying vec2 v;
uniform float t, aspecto;
uniform vec2 dedo;
void main() {
  vec2 p = (v - .5) * vec2(aspecto, 1.) * 2.1;
  vec2 d = p - (dedo - .5) * vec2(aspecto, 1.) * 2.1;
  p += d * .35 * exp(-dot(d, d) * 2.2);
  for (float i = 1.; i < 5.; i++) {
    p.x += .62 / i * sin(i * 1.5 * p.y + t * .33 + i * 1.3);
    p.y += .52 / i * cos(i * 1.3 * p.x - t * .27 + i * 2.1);
  }
  float a = .5 + .5 * sin(p.x * 1.5 + p.y);
  float b = .5 + .5 * cos(p.y * 1.9 - p.x * .6 + t * .15);
  vec3 c = mix(${gl3(.012, .02, .06)}, ${gl3(.10, .22, 1)}, smoothstep(.12, .85, a));
  c = mix(c, ${gl3(.30, .62, 1)}, smoothstep(.55, 1., a * b) * .9);
  c = mix(c, ${gl3(.86, .95, 1)}, smoothstep(.80, 1., a * b) * .75);
  c = mix(c, ${gl3(.012, .02, .05)}, smoothstep(.55, 1., 1. - b) * .8);
  gl_FragColor = vec4(c, 1.);
}`;

const quieto = matchMedia('(prefers-reduced-motion: reduce)');
let lienzo, gl, u, marco = 0, ultimo = 0, hueco = null;
const dedo = [.5, .5], meta = [.5, .5];

function preparar() {
  lienzo = document.createElement('canvas');
  lienzo.width = 96;
  lienzo.height = 96;
  gl = lienzo.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, FRAGMENTOS]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sitio = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(sitio);
  gl.vertexAttribPointer(sitio, 2, gl.FLOAT, false, 0, 0);
  u = Object.fromEntries(['t', 'aspecto', 'dedo'].map(n => [n, gl.getUniformLocation(prog, n)]));
  lienzo.addEventListener('webglcontextlost', () => { gl = null; lienzo.remove(); });
  addEventListener('pointermove', e => {
    if (!hueco) return;
    const c = hueco.getBoundingClientRect();
    meta[0] = (e.clientX - c.left) / c.width;
    meta[1] = 1 - (e.clientY - c.top) / c.height;
  }, { passive: true });
  document.addEventListener('visibilitychange', () => fluir(hueco));
}

function dibujar(ahora) {
  dedo[0] += (meta[0] - dedo[0]) * .06;
  dedo[1] += (meta[1] - dedo[1]) * .06;
  gl.uniform1f(u.t, ahora / 1000 + 20);
  gl.uniform2fv(u.dedo, dedo);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function paso(ahora) {
  if (!gl || !lienzo.isConnected) { marco = 0; return; }
  marco = requestAnimationFrame(paso);
  if (ahora - ultimo < 30) return; // unos 30 fotogramas por segundo bastan
  ultimo = ahora;
  dibujar(ahora);
}

/** Coloca la luz en un hueco, o la detiene si no hay ninguno. Una ventana abierta con hueco propio manda. */
export function fluir(nuevo) {
  hueco = document.querySelector('dialog[open] [data-fluido]') ?? nuevo;
  cancelAnimationFrame(marco);
  if (!hueco) { lienzo?.remove(); return; }
  if (!lienzo) preparar();
  if (!gl) return; // sin WebGL queda el degradado del CSS
  if (lienzo.parentNode !== hueco) hueco.append(lienzo);
  gl.uniform1f(u.aspecto, hueco.clientWidth / hueco.clientHeight || 1);
  if (quieto.matches) dibujar(0);
  else if (!document.hidden) marco = requestAnimationFrame(paso);
}
