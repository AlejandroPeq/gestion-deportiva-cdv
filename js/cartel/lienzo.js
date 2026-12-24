// El lápiz de las imágenes para redes: letra, luces, trozos de color, fotos y escudos sobre un lienzo.
// Las medidas son siempre sobre 1080 de ancho; el tamaño real lo pone CARTEL.escala (js/config.js).
import { CARTEL } from '../config.js';

/** Con qué se escribe ahora: la letra (una de CARTEL.letras), si respeta las minúsculas y la separación entre letras, sobre su alto. */
const base = { letra: Object.keys(CARTEL.letras)[0], minusculas: false, espacio: 0 };
let ahora = base;
/** Escribe con esa letra lo que haga `f`. */
export function conLetra(cual, f) { const antes = ahora; ahora = { letra: cual.letra ?? base.letra, minusculas: cual.minusculas ?? false, espacio: cual.espacio ?? 0 }; try { return f(); } finally { ahora = antes; } }
export const C = CARTEL.colores;
/** El mismo color con otra opacidad. `color`: '#rrggbb'. */
export const con = (color, a) => { const n = parseInt(color.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
/** Mezcla de dos colores: 0, el primero; 1, el segundo. */
export const mezcla = (a, b, t) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
/** Números al azar que salen siempre iguales: el mismo cartel, cada vez que se dibuja. */
export const azarDe = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

export function lapiz(g, A, H) {
  const lineal = (x0, y0, x1, y1, pasos) => { const d = g.createLinearGradient(x0, y0, x1, y1); pasos.forEach(([n, c]) => d.addColorStop(n, c)); return d; };
  const trozo = (puntos, relleno) => { g.beginPath(); puntos.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = relleno; g.fill(); };
  const caja = (x, y, w, h, relleno) => { g.fillStyle = relleno; g.fillRect(x, y, w, h); };
  function luz(x, y, r, color, a = 1) {
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    [[0, a], [.35, a * .55], [.7, a * .14], [1, 0]].forEach(([n, k]) => d.addColorStop(n, con(color, k)));
    g.fillStyle = d;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /** Escribe con la letra del cartel. `alto`: lo que miden las mayúsculas; `y`: su base. Si no cabe en `max`, se encoge. `medio`: `y` es la mitad de las letras. `contorno`: solo la línea, con ese grosor. Devuelve [ancho, alto]. */
  function texto(t, x, y, { alto = 40, color = C.claro, a = 'left', max = Infinity, medio = false, contorno = 0 } = {}) {
    const { letra, minusculas, espacio } = ahora, F = CARTEL.letras[letra];
    t = minusculas === 'todo' ? String(t).toLocaleLowerCase('es') : minusculas ? String(t) : String(t).toLocaleUpperCase('es');
    const poner = n => { g.font = `400 ${n / F.mayuscula}px "${F.familia}", "Google Sans", sans-serif`; return g.measureText(t).width + Math.max(0, t.length - 1) * espacio * n; };
    let w = poner(alto);
    if (w > max) { alto *= max / w; w = poner(alto); }
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    const cx = a === 'right' ? x - w : a === 'center' ? x - w / 2 : x, cy = medio ? y + alto / 2 : y;
    if (contorno) Object.assign(g, { strokeStyle: color, lineWidth: contorno, lineJoin: 'miter', miterLimit: 3 }); else g.fillStyle = color;
    const pinta = (s, x) => (contorno ? g.strokeText(s, x, cy) : g.fillText(s, x, cy));
    if (espacio) [...t].forEach((s, i, ts) => pinta(s, cx + g.measureText(ts.slice(0, i).join('')).width + i * espacio * alto)); else pinta(t, cx);
    return [w, alto];
  }
  /** Varios trozos seguidos en la misma línea: [[texto, color]…]. Devuelve el ancho. */
  function seguido(trozos, x, y, { alto, max = Infinity, hueco = .42 }) {
    const medir = n => trozos.reduce((s, [t]) => s + texto(t, -9999, -9999, { alto: n })[0], 0) + hueco * n * (trozos.length - 1);
    const w = medir(alto);
    if (w > max) alto *= max / w;
    let cx = x;
    trozos.forEach(([t, color]) => { cx += texto(t, cx, y, { alto, color })[0] + hueco * alto; });
    return cx - x - hueco * alto;
  }
  /** Trozos seguidos, en las líneas que hagan falta: [[texto, color]…]. `y`: por arriba. `union`: lo que va entre dos de la misma línea, [texto, color]. Devuelve [alto, líneas]. */
  function parrafo(trozos, x, y, w, { alto, a = 'left', hueco = .55, paso = 1.65, union }) {
    const lineas = [[]], sep = alto * hueco, une = union ? texto(union[0], -9999, -9999, { alto })[0] + sep : 0;
    let va = 0;
    for (const t of trozos) {
      const n = texto(t[0], -9999, -9999, { alto })[0];
      if (va && va + une + n > w) { lineas.push([]); va = 0; }
      if (va && union) { lineas.at(-1).push(union); va += une; }
      lineas.at(-1).push(t);
      va += n + sep;
    }
    lineas.forEach((l, i) => {
      const n = Math.min(w, l.reduce((s, [t]) => s + texto(t, -9999, -9999, { alto })[0] + sep, -sep));
      seguido(l, a === 'center' ? x + (w - n) / 2 : a === 'right' ? x + w - n : x, y + alto + alto * paso * i, { alto, max: w, hueco });
    });
    return [alto + alto * paso * (lineas.length - 1), lineas.length];
  }
  /** Una foto que llena su hueco. `ajuste`: { zoom, x, y }, lo que se ha acercado y movido. */
  function cubrir(img, x, y, w, h, { zoom = 1, x: dx = 0, y: dy = 0 } = {}) {
    const e = Math.max(w / img.width, h / img.height) * Math.max(1, zoom), iw = img.width * e, ih = img.height * e, tope = (v, m) => Math.max(-m, Math.min(m, v));
    g.drawImage(img, x + (w - iw) / 2 + tope(dx, (iw - w) / 2), y + (h - ih) / 2 + tope(dy, (ih - h) / 2), iw, ih);
  }
  /** Una imagen entera dentro de un hueco, centrada. `abajo`: apoyada en el suelo del hueco. */
  function dentro(img, x, y, w, h, { abajo = false } = {}) {
    const e = Math.min(w / img.width, h / img.height), iw = img.width * e, ih = img.height * e;
    g.drawImage(img, x + (w - iw) / 2, abajo ? y + h - ih : y + (h - ih) / 2, iw, ih);
  }
  /** El jugador, apoyado abajo. `funde`: cuánto se deshace por abajo (0 a 1). Una foto con su fondo se deshace por todos lados. */
  function jugador({ img, recortada }, x, y, w, { funde = 0, sombra } = {}) {
    const h = w * img.height / img.width, R = Math.min(3, g.getTransform().a), l = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * R), height: Math.ceil(h * R) }), k = l.getContext('2d');
    k.imageSmoothingQuality = 'high';
    k.drawImage(img, 0, 0, l.width, l.height);
    k.globalCompositeOperation = 'destination-in';
    const tapa = (x0, y0, x1, y1, pasos) => { const d = k.createLinearGradient(x0, y0, x1, y1); pasos.forEach(([n, a]) => d.addColorStop(n, `rgba(0,0,0,${a})`)); k.fillStyle = d; k.fillRect(0, 0, l.width, l.height); };
    if (funde) tapa(0, 0, 0, l.height, [[1 - funde, 1], [1, 0]]);
    if (!recortada) { tapa(0, 0, l.width, 0, [[0, 0], [.22, 1], [.78, 1], [1, 0]]); tapa(0, 0, 0, l.height, [[0, 0], [.16, 1]]); }
    g.save();
    if (sombra && recortada) Object.assign(g, { shadowColor: sombra, shadowBlur: 60 * R });
    g.drawImage(l, x, y - h, w, h);
    g.restore();
    l.width = 0; // libera memoria, que en el móvil es poca
    return h;
  }
  /** Un lienzo aparte del tamaño de un hueco, para retocar algo antes de ponerlo: `pinta(lápiz, g, w, h)` en las medidas de siempre. */
  function aparte(x, y, w, h, pinta, { sombra, desenfoque = 40, mezcla, giro = 0, opacidad = 1 } = {}) {
    if (g.canvas.width < 2) return; // solo se está midiendo
    const R = Math.min(3, Math.abs(g.getTransform().a) || 1), l = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * R), height: Math.ceil(h * R) }), k = l.getContext('2d');
    k.imageSmoothingQuality = 'high';
    k.scale(R, R);
    pinta(lapiz(k, w, h), k, w, h);
    g.save();
    if (mezcla) g.globalCompositeOperation = mezcla;
    g.globalAlpha *= opacidad;
    if (sombra) Object.assign(g, { shadowColor: sombra, shadowBlur: desenfoque * R, shadowOffsetY: desenfoque * .25 * R });
    g.translate(x + w / 2, y + h / 2);
    g.rotate(giro * Math.PI / 180);
    g.drawImage(l, -w / 2, -h / 2, w, h);
    g.restore();
    l.width = 0;
  }
  /** Escudo de un equipo; sin imagen, uno sencillo con sus iniciales. */
  function escudo(img, nombre, x, y, lado, color = C.claro, letras = C.noche) {
    if (img) return dentro(img, x, y, lado, lado);
    const p = (a, b) => [x + lado * a, y + lado * b];
    trozo([p(.12, .08), p(.5, 0), p(.88, .08), p(.88, .6), p(.5, 1), p(.12, .6)], color);
    const palabras = nombre.split(/\s+/).filter(n => n.length > 2), siglas = palabras.length > 1 ? palabras.slice(0, 3).map(n => n[0]).join('') : nombre.slice(0, 3);
    texto(siglas, x + lado / 2, y + lado * .6, { alto: lado * .3, color: letras, a: 'center', max: lado * .56 });
  }
  /** Grano fino de imprenta, para que los degradados no salgan lisos. */
  function grano(fuerza = CARTEL.grano) {
    if (!fuerza) return;
    const L = 220, l = Object.assign(document.createElement('canvas'), { width: L, height: L }), k = l.getContext('2d'), d = k.createImageData(L, L), azar = azarDe(11);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = azar() * 255; d.data[i + 3] = 255; }
    k.putImageData(d, 0, 0);
    g.save();
    g.globalCompositeOperation = 'overlay';
    g.globalAlpha = fuerza;
    g.fillStyle = g.createPattern(l, 'repeat');
    g.fillRect(0, 0, A, H);
    g.restore();
  }
  return { g, A, H, lineal, trozo, caja, luz, texto, seguido, parrafo, dentro, cubrir, jugador, aparte, escudo, grano };
}
