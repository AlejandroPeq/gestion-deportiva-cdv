// Enjambre de partículas en WebGL puro para la portada.
// Los mismos puntos forman el escudo, un balón, un campo con su once y, entre medias, a varios compañeros (js/retratos.js).
// Todo el movimiento se calcula en la GPU: cada fotograma solo envía unos pocos números.

import { tonoGl, acentoGl } from './marca.js';
import { PORTADA } from './config.js';
import { F } from './retratos.js';

const gl3 = c => `vec3(${c.map(x => x.toFixed(3)).join(', ')})`;
/** Un número de la configuración, como float de GLSL. */
const f = (x, otro = 0) => (Number.isFinite(+x) ? +x : otro).toFixed(3);
const P = { movil: 9000, ordenador: 20000, sueltas: .05, rojas: .3, humo: .035, cielo: .7, desenfoque: .12, titilan: .1,
  temblor: 1, latido: .09, borde: .8, reposo: 4.6, cambio: 1.9, ...PORTADA?.particulas }; // lo que falte en config.js
const VERTICES = `
attribute vec4 a, b;   // xyz en cada figura, w = brillo (2 rojo, 3 azul)
attribute vec4 r;      // azar por partícula; w = 1 si flota libre
uniform float t, mezcla, fuerza, salto, px, aspecto, bordeA, bordeB, retA, retB;
uniform vec2 giroA, giroB, centro, escala, dedo;
varying vec3 color;
varying float alfa, nitido; // nitido: 1 enfocada, 0 desenfocada

vec3 tinte(float w) {
  if (w > 7.) { w -= 8.; return vec3(floor(w / 1024.), floor(mod(w, 1024.) / 32.), mod(w, 32.)) / 31.; } // un color entero: los retratos
  return w > 2.5 ? ${gl3(tonoGl([.32, .42, 1]))} : w > 1.5 ? ${gl3(acentoGl())} : mix(${gl3(tonoGl([.62, .82, 1]))}, vec3(1.), w);
}
vec3 girar(vec3 p, vec2 g) {
  float c = cos(g.x), s = sin(g.x);
  p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
  c = cos(g.y); s = sin(g.y);
  return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
}
void main() {
  float k = smoothstep(0., 1., clamp(mezcla * 1.6 - r.z * .6, 0., 1.));
  vec3 pa = girar(a.xyz, giroA), pb = girar(b.xyz, giroB);
  vec3 p = mix(pa, pb, k);
  // Borde luminoso (el balón): más luz donde la esfera se ve de canto.
  float borde = mix(bordeA * smoothstep(.6, 1., 1. - abs(pa.z)), bordeB * smoothstep(.6, 1., 1. - abs(pb.z)), k);
  float vuelo = sin(k * 3.1416);
  p += vuelo * .5 * vec3(sin(r.x * 40. + p.y * 3.), cos(r.x * 70. + p.x * 3.), sin(r.x * 90.));
  float ret = mix(retA, retB, k), vivo = 1. - ret * .85; // los retratos se mueven menos: si no, la cara no se lee
  p += .012 * vivo * vec3(sin(t * .9 + r.x * 50.), cos(t * .7 + r.x * 80.), 0.);
  // Una de cada cinco se mece un poco más: la figura parece respirar sin dejar de leerse.
  p += step(.8, fract(r.x * 7.)) * ${f(P.temblor * .022)} * vivo * vec3(sin(t * .5 + r.z * 40.), cos(t * .43 + r.x * 60.), 0.);
  float d = 3.4 / (3.4 - min(p.z, 2.6));
  vec2 s = centro + p.xy * d * escala;
  color = mix(tinte(a.w), tinte(b.w), k);
  alfa = mix(.05, 1., smoothstep(-.75, .15, p.z));
  color = mix(color, vec3(.86, .94, 1.), borde * .6);
  alfa *= 1. + borde * .8;
  // Profundidad: unas pocas (r.y alto, un 5 %) más grandes y desenfocadas, como si pasaran por delante;
  // las del fondo de la figura, algo borrosas. El desenfoque lo da el borde suave, sin filtros.
  float cerca = smoothstep(${f(1 - P.desenfoque, .88)}, 1.0001, r.y) * (1. - ret * step(r.w, .5));
  nitido = 1. - max(cerca, smoothstep(-.1, -.8, p.z) * .7);
  float tam = 1. + cerca * 1.6;
  alfa *= 1. - cerca * .5;
  // Algunas titilan.
  alfa *= 1. - .4 * step(${f(1 - P.titilan, .9)}, fract(r.z * 13.)) * (.5 + .5 * sin(t * 2.1 + r.x * 90.));

  if (r.w > .5) {
    // Polvo que flota alrededor como humo: deriva despacio y ondula; las grandes, azules y muy suaves.
    s = fract(vec2(r.x + t * .012 * (r.y - .4), r.z + t * .014 * (r.y + .25))) * 2.3 - 1.15;
    s += ${f(P.humo)} * vec2(sin(s.y * 3. + t * .3 + r.x * 2.), cos(s.x * 2.5 - t * .25 + r.z * 2.));
    d = .7 + r.y * 1.5;
    alfa = (.25 + .5 * r.y * (.6 + .4 * sin(t * 1.3 + r.x * 60.))) * (1. - cerca * .75);
    color = mix(step(${f(P.rojas)}, fract(r.x * 11.)) > .5 ? tinte(r.y) : tinte(2.), tinte(3.), cerca * .7);
    nitido = 1. - cerca;
    tam = 1. + cerca * 2.6;
    alfa *= ${f(1 - P.cielo)} + ${f(P.cielo)} * smoothstep(-1.15, .5, s.y); // más cielo arriba, como la luz azul; se apagan hacia abajo
  }
  alfa *= ${f(1 - P.latido)} + ${f(P.latido)} * sin(t * 1.1); // la luz entera late, muy despacio
  vec2 v = (s - dedo) * vec2(aspecto, 1.);
  float l = length(v) + .0001;
  s += v / l / vec2(aspecto, 1.) * fuerza * .2 * exp(-l * l * 16.);
  s *= 1. + salto * salto * (3. + r.y * 6.);
  gl_Position = vec4(s, 0., 1.);
  gl_PointSize = px * (.8 + r.y * 1.1) * mix(1., d, 1. - ret * .5) * tam * (1. - ret * ${f(1 - (innerWidth < 700 ? F.punto : F.puntoGrande))} * step(r.w, .5)) * (1. + salto * 4.);
  alfa *= 1. - salto * salto * .6;
}`;
const FRAGMENTOS = `
precision mediump float;
varying vec3 color;
varying float alfa, nitido;
void main() {
  float d = length(gl_PointCoord - .5);
  float f = (1. - smoothstep(.32 * nitido, .5, d)) * alfa;
  gl_FragColor = vec4(color * f, f);
}`;

const azar = Math.random;
const ROJO = 2, AZUL = 3; // valores de brillo reservados para los colores del club

// ---- Figuras: cada una devuelve [x, y, z, brillo] para la partícula i ---------

/** Balón de estrellas: 12 grandes en blanco y 20 pequeñas, rojas y azules, entre costuras tenues. */
function balon(n) {
  const f = (1 + Math.sqrt(5)) / 2;
  const vertices = [], caras = [];
  for (const i of [-1, 1]) for (const j of [-f, f]) vertices.push([0, i, j], [i, j, 0], [j, 0, i]);
  const punto = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const cruz = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const unidad = v => { const m = Math.hypot(...v); return v.map(x => x / m); };
  const lado = (p, q) => Math.abs(Math.hypot(...p.map((x, e) => x - q[e])) - 2) < .01;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
    const [p, q, s] = [vertices[i], vertices[j], vertices[k]];
    if (lado(p, q) && lado(q, s) && lado(p, s)) caras.push([unidad(p.map((x, e) => x + q[e] + s[e])), p]);
  }
  // Cada panel: centro, distancia de su cara en un icosaedro truncado, ejes para orientar la estrella, radio y color.
  const panel = (c, hacia, h, radio, color) => { const v = unidad(cruz(c, hacia)); return { c, h, u: cruz(v, c), v, radio, color }; };
  const paneles = [...vertices.map(v => panel(unidad(v), vertices.find(q => lado(v, q)), 2.32744, .45, 1)),
    ...caras.map(([c, p], i) => panel(c, p, 2.26728, .18, i % 2 ? ROJO : AZUL))];
  const GAJO = Math.PI / 5;
  /** Menor que 1 dentro de la estrella de cinco puntas del panel. */
  const estrella = (p, { c, u, v, radio }) => {
    const g = Math.abs(((Math.atan2(punto(p, v), punto(p, u)) + 4 * Math.PI) % (2 * GAJO)) - GAJO), hueco = radio * .42;
    return Math.acos(Math.min(1, punto(p, c))) * (radio * Math.sin(g) + hueco * Math.sin(GAJO - g)) / (radio * hueco * Math.sin(GAJO));
  };
  const lista = [];
  while (lista.length < n) {
    const z = azar() * 2 - 1, g = azar() * 6.2832, m = Math.sqrt(1 - z * z);
    const p = [m * Math.cos(g), z, m * Math.sin(g)];
    let uno = -9, dos = -9, cerca = null;
    for (const q of paneles) { const d = punto(p, q.c) / q.h; if (d > uno) { dos = uno; uno = d; cerca = q; } else if (d > dos) dos = d; }
    // La estrella grande sobresale de su panel, así que se mira también en los vecinos.
    const grande = Math.min(...paneles.slice(0, 12).map(q => estrella(p, q)));
    const [color, cuanto] = grande < 1 ? [1, grande > .87 ? 1 : .2]
      : cerca.color > 1 && estrella(p, cerca) < 1 ? [cerca.color, 1]
      : uno - dos < .006 ? [.2, .16] : [.5, .004];
    if (azar() < cuanto) lista.push([...p, color]);
  }
  return lista;
}

/** Escudo del club: perfil y letras muy marcados, franjas con sus colores. */
function escudo(n, imagen) {
  const c = document.createElement('canvas');
  const w = c.width = 370, h = c.height = 420;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(imagen, 0, 0, w, h);
  const { data } = x.getImageData(0, 0, w, h);
  const fuera = (i, j) => i < 0 || j < 0 || i >= w || j >= h || data[(j * w + i) * 4 + 3] < 128;
  const lista = [];
  for (let k = 0; lista.length < n && k < n * 60; k++) {
    const i = Math.floor(azar() * w), j = Math.floor(azar() * h);
    if (fuera(i, j)) continue;
    const [rojo, verde, azul] = data.subarray((j * w + i) * 4);
    const perfil = fuera(i - 5, j) || fuera(i + 5, j) || fuera(i, j - 5) || fuera(i, j + 5);
    const [color, cuanto] = perfil || rojo + verde + azul < 120 ? [1, 1] : rojo - azul > 60 ? [ROJO, .4] : azul - rojo > 30 ? [AZUL, .4] : [.6, .03];
    if (azar() < cuanto) lista.push([(i - w / 2) / h * 1.86, (h / 2 - j) / h * 1.86, (azar() - .5) * .14, color]);
  }
  return lista;
}

/** Campo en perspectiva con un 4-3-3 hecho de columnas de luz. */
function campo(n) {
  const recta = (x1, y1, x2, y2) => [Math.hypot(x2 - x1, y2 - y1), k => [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k]];
  const caja = (x, y1, y2) => [recta(-x, y1, -x, y2), recta(x, y1, x, y2), recta(-x, y2, x, y2)];
  const trazos = [...caja(.72, -1, 1), recta(-.72, -1, .72, -1), recta(-.72, 0, .72, 0),
    ...caja(.42, -1, -.7), ...caja(.2, -1, -.89), ...caja(.42, 1, .7), ...caja(.2, 1, .89),
    [1.25, k => [.2 * Math.cos(k * 6.2832), .2 * Math.sin(k * 6.2832)]]];
  const largo = trazos.reduce((s, [l]) => s + l, 0);
  const once = [[0, -.88], [-.52, -.5], [-.18, -.58], [.18, -.58], [.52, -.5], [-.32, -.12], [0, -.24], [.32, -.12], [-.46, .36], [0, .48], [.46, .36]];
  return Array.from({ length: n }, (_, i) => {
    let x, v, alto = 0, luz = .35;
    if (i % 10 < 4) {
      const [jx, jy] = once[i % 11], g = azar() * 6.2832, m = Math.sqrt(azar());
      const cabeza = azar() < .45;
      const radio = (cabeza ? .05 : .022) * m;
      x = jx + radio * Math.cos(g);
      v = jy + (cabeza ? 0 : radio * Math.sin(g));
      alto = cabeza ? .27 + .05 * m * Math.sin(g) : azar() * .24;
      luz = 1;
    } else {
      let k = azar() * largo, e = 0;
      while (k > trazos[e][0]) k -= trazos[e++][0];
      [x, v] = trazos[e][1](k / trazos[e][0]);
    }
    return [x * .98, v * .58 - .12 + alto, -v * .85, luz];
  });
}

// ---- Motor --------------------------------------------------------------------
const REPOSO = +P.reposo || 4.6, MORFOSIS = +P.cambio || 1.9; // segundos

/**
 * Arranca la animación sobre un canvas. Devuelve null si no hay WebGL.
 * `encuadre(ancho, alto)` da { x, y, radio } del centro de la figura en píxeles.
 * `imagen` es el escudo ya cargado; sin él se empieza por el balón.
 * `pedirRetrato(n)` da los puntos de la siguiente figura de futbolistas, o null si no hay. `alCambiar(sonCaras)` avisa al pasar de figura.
 */
export function enjambre(canvas, { encuadre, imagen, pedirRetrato, alCambiar }) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const chico = innerWidth < 700, BASE = (chico ? P.movil : P.ordenador) || 9000;
  const N = pedirRetrato ? Math.max(BASE, chico ? F.movil : F.ordenador) : BASE; // las caras llevan más puntos y más finos
  const cadaSuelta = Math.max(2, Math.round(1 / (P.sueltas || .05)));
  let nivel = 1; // qué parte se dibuja: baja si el móvil va justo
  const cuantas = q => (q.ret ? N : BASE);

  const prog = gl.createProgram();
  for (const [tipo, codigo] of [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, FRAGMENTOS]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = Object.fromEntries(['t', 'mezcla', 'fuerza', 'salto', 'px', 'aspecto', 'bordeA', 'bordeB', 'retA', 'retB', 'giroA', 'giroB', 'centro', 'escala', 'dedo'].map(n => [n, gl.getUniformLocation(prog, n)]));
  const sitio = Object.fromEntries(['a', 'b', 'r'].map(n => [n, gl.getAttribLocation(prog, n)]));

  const subir = datos => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
    return b;
  };
  const figura = (lista, giro, borde = 0) => {
    const d = new Float32Array(N * 4);
    if (lista instanceof Float32Array) for (let i = 0; i < d.length; i += lista.length) d.set(lista.subarray(0, Math.min(lista.length, d.length - i)), i);
    else for (let i = 0; i < N; i++) d.set(lista[i % lista.length], i * 4);
    return { b: subir(d), giro, borde };
  };
  const unir = (nombre, b) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(sitio[nombre]);
    gl.vertexAttribPointer(sitio[nombre], 4, gl.FLOAT, false, 0, 0);
  };
  const sueltas = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) sueltas.set([azar(), azar() ** 2, azar(), i % cadaSuelta === 0 ? 1 : 0], i * 4);
  unir('r', subir(sueltas));

  let arrastre = 0, inercia = 0;
  const vaiven = (t, amplitud, cabeceo) => [Math.sin(t * .6) * amplitud + arrastre, cabeceo];
  const nube = figura(Array.from({ length: BASE }, () => [(azar() - .5) * 7, (azar() - .5) * 7, (azar() - .5) * 5, azar()]), t => [t * .1, 0]);
  const figuras = [
    ...(imagen ? [figura(escudo(BASE, imagen), t => vaiven(t, .3, 0))] : []),
    figura(balon(BASE), t => [t * .35 + arrastre, .35], +P.borde || 0),
    figura(campo(BASE), t => vaiven(t, .22, .05)),
  ];

  // ---- Futbolistas: entre figura y figura. Se preparan mientras se ve lo anterior; si no llegan a tiempo, se saltan.
  const seguidos = F.forma === 'seguidos', tanda = seguidos ? F.cuantos : 1;
  const cola = [];
  let pidiendo = false, faltan = tanda, otra = 0; // otra: cuándo se vuelve a pedir si no había
  const preparar = async () => {
    if (cola.length >= tanda || pidiendo || !pedirRetrato || t < otra || N * nivel < F.minimo) return;
    pidiendo = true;
    const lista = await pedirRetrato(N).catch(() => null);
    pidiendo = false;
    if (!lista) otra = t + 1;
    else if (!gl.isContextLost()) cola.push({ ...figura(lista, t => vaiven(t, seguidos ? .2 : .13, 0)), ret: 1 });
  };
  let desde = nube, actual = figuras[0], base = 0, mezcla = quieto ? 1 : 0, descanso = 0, salto = 0, saltando = null;
  let fuerza = 0, pulsado = false;
  const dedo = [5, 5];
  const medir = () => {
    const dpr = Math.min(devicePixelRatio, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const { x, y, radio } = encuadre(w, h);
    gl.uniform2f(u.centro, x / w * 2 - 1, 1 - y / h * 2);
    gl.uniform2f(u.escala, radio / w * 2, radio / h * 2);
    gl.uniform1f(u.aspecto, w / h);
    gl.uniform1f(u.px, dpr * (w < 700 ? 1.7 : 2.2));
    if (quieto) pintar(0);
  };
  const siguiente = () => {
    if (mezcla < 1) return;
    if (desde.ret) gl.deleteBuffer(desde.b);
    desde = actual;
    if (faltan && cola.length && N * nivel >= F.minimo) { actual = cola.shift(); faltan--; }
    else { base = (base + 1) % figuras.length; actual = figuras[base]; faltan = tanda; }
    mezcla = 0;
    descanso = 0;
    alCambiar?.(!!actual.ret);
  };

  function pintar(t) {
    unir('a', desde.b);
    unir('b', actual.b);
    gl.uniform1f(u.t, t);
    gl.uniform1f(u.mezcla, mezcla);
    gl.uniform1f(u.salto, salto);
    gl.uniform1f(u.fuerza, fuerza);
    gl.uniform2fv(u.dedo, dedo);
    gl.uniform1f(u.bordeA, desde.borde || 0);
    gl.uniform1f(u.bordeB, actual.borde || 0);
    gl.uniform1f(u.retA, desde.ret || 0);
    gl.uniform1f(u.retB, actual.ret || 0);
    gl.uniform2fv(u.giroA, desde.giro(t));
    gl.uniform2fv(u.giroB, actual.giro(t));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, Math.round(nivel * (cuantas(desde) + (cuantas(actual) - cuantas(desde)) * mezcla)));
  }

  let marco = 0, antes = 0, t = 0, media = 16;
  function paso(ahora) {
    marco = requestAnimationFrame(paso);
    const real = ahora - antes;
    const dt = Math.min(real, 50) / 1000;
    antes = ahora;
    t += dt;
    // Si el móvil no llega a unos 45 fotogramas por segundo, se dibujan menos puntos.
    if (real < 200) media += (real - media) * .04;
    if (media > 22 && BASE * nivel > 2500) { nivel *= .75; media = 16; }
    if (mezcla < 1) mezcla = Math.min(1, mezcla + dt / (seguidos && (actual.ret || desde.ret) ? F.cambio : MORFOSIS));
    else if ((preparar(), !pulsado) && (descanso += dt) > (seguidos && actual.ret ? F.reposo : REPOSO)) siguiente();
    arrastre += inercia;
    if (!pulsado) inercia *= .95;
    fuerza += ((pulsado || dedo[0] < 2 ? 1 : 0) - fuerza) * .1;
    if (saltando) {
      salto = Math.min(1, salto + dt / .6);
      if (salto === 1) { const fin = saltando; saltando = null; fin(); }
    }
    pintar(t);
  }
  const marchar = () => { cancelAnimationFrame(marco); if (!quieto && !document.hidden) { antes = performance.now(); marco = requestAnimationFrame(paso); } };

  // ---- Dedo y ratón: apartan las partículas, giran la figura y, al tocar, la cambian
  let x0 = 0, recorrido = 0;
  const apuntar = e => {
    const c = canvas.getBoundingClientRect();
    dedo[0] = (e.clientX - c.left) / c.width * 2 - 1;
    dedo[1] = 1 - (e.clientY - c.top) / c.height * 2;
  };
  const oir = (n, f) => canvas.addEventListener(n, f);
  oir('pointerdown', e => { pulsado = true; x0 = e.clientX; recorrido = 0; canvas.setPointerCapture(e.pointerId); apuntar(e); });
  oir('pointermove', e => {
    apuntar(e);
    if (!pulsado) return;
    inercia = (e.clientX - x0) * .006;
    recorrido += Math.abs(e.clientX - x0);
    x0 = e.clientX;
  });
  const soltar = e => { pulsado = false; if (e.pointerType !== 'mouse') dedo[0] = 5; };
  oir('pointerup', e => { soltar(e); if (recorrido < 8) siguiente(); });
  oir('pointercancel', soltar);
  oir('pointerleave', () => { if (!pulsado) dedo[0] = 5; });
  oir('webglcontextlost', () => cancelAnimationFrame(marco));

  const tamano = new ResizeObserver(medir);
  tamano.observe(canvas);
  document.addEventListener('visibilitychange', marchar);
  medir();
  marchar();

  return {
    /** Las partículas salen hacia el espectador; después se llama a `fin`. */
    atravesar(fin) { if (quieto || document.hidden) fin(); else saltando = fin; },
    parar() {
      cancelAnimationFrame(marco);
      tamano.disconnect();
      document.removeEventListener('visibilitychange', marchar);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
