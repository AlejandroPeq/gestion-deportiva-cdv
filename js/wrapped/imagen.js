// La imagen de «Tu temporada» para compartir, con el tamaño de una historia (1080 × 1920): la carta, el apodo y lo que ha hecho.
import { aliasCorto, partirNombre } from '../ui.js';
import { fotoLista } from '../recortes.js';
import { tono } from '../marca.js';
import { CLUB, MARCA, REGALOS } from '../config.js';
import { cifras } from './escenas.js';
import { datosCarta, SILUETA } from './carta.js';

const A = 1080, H = 1920, SANS = "'Google Sans', sans-serif", DORSAL = "'Dorsal CDV', sans-serif";
const cargar = src => new Promise(si => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => si(i); i.onerror = () => si(null); i.src = src; });
// Los mismos metales que en css/wrapped.css: [claro, medio, oscuro del marco, tres del fondo, letras].
const METALES = {
  especial: ['#fff6d6', '#ffc94d', MARCA.acento, '#3f68ff', '#16257c', '#060a26', '#ffe6a3'], oro: ['#ffe9a8', '#e0ab3b', '#8a5a12', '#fff3c4', '#e9bd55', '#a87420', '#1c1404'],
  plata: ['#ffffff', '#b9c4da', '#5e6b86', '#ffffff', '#cdd6e8', '#8290ad', '#0b1030'], azul: ['#dfe8ff', '#5b84ff', '#1b2a6b', '#6f95ff', '#2f55e0', '#101d66', '#ffffff'],
};
/** La silueta del escudo del club, en 100 × 154. La parte izquierda es la derecha en un espejo. */
const LADO = [[50, 0], [54.26, .8], [58.63, 1.54], [63.1, 2.23], [67.66, 2.87], [72.31, 3.49], [77.04, 4.09], [81.83, 4.69], [86.67, 5.3], [91.57, 5.93], [96.5, 6.6], [100, 8], [100, 86.5], [99.58, 88.1], [98.38, 89.48], [96.48, 90.67],
  [93.94, 91.71], [90.83, 92.63], [87.25, 93.44], [83.25, 94.19], [78.92, 94.9], [74.32, 95.6], [69.53, 96.32], [64.63, 97.09], [59.7, 97.94], [54.79, 98.9], [50, 100]];
const silueta = () => { const p = new Path2D(); [...LADO, ...LADO.slice(1, -1).reverse().map(([x, y]) => [100 - x, y])].forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y * 1.54)); p.closePath(); return p; };
/** Un número pequeño al azar, siempre el mismo dibujo para el mismo jugador. */
const sorteo = texto => { let s = [...texto].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7); return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

/** Dibuja la carta en (x, y) con ese ancho. Dentro, 100 unidades de ancho y 154 de alto, como los cqw del CSS. */
function dibujarCarta(g, d, { x, y, ancho, foto, logo }) {
  const c = datosCarta(d), j = d.jugador, [a, b, o, f1, f2, f3, tinta] = METALES[c.metal].map(k => tono(k)), corte = silueta();
  const degradado = (pasos, ...ps) => { const q = ps.length === 4 ? g.createLinearGradient(...ps) : g.createRadialGradient(...ps); pasos.forEach(([n, k]) => q.addColorStop(n, k)); return q; };
  const pie = ['oro', 'plata'].includes(c.metal) ? f2 : f3;
  const texto = (t, px, py, fuente, max) => { g.font = fuente; g.fillText(t, px, py, max); };
  g.save();
  g.translate(x, y); g.scale(ancho / 100, ancho / 100);
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 70; g.shadowOffsetY = 30;
  g.fillStyle = degradado([[0, a], [.16, b], [.3, o], [.41, a], [.52, b], [.66, o], [.83, a], [1, b]], 0, 0, 100, 154); g.fill(corte); g.restore();
  g.save();
  g.translate(2.6, 2.6 * 1.54); g.scale(.948, .948); g.clip(corte);
  g.fillStyle = degradado([[0, f1], [.5, f2], [1, f3]], 62, 46, 0, 62, 46, 92); g.fillRect(0, 0, 100, 154);
  for (let i = 0; i < 15; i++) { const w = i * Math.PI / 7.5; g.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(58, 60); g.lineTo(58 + 200 * Math.cos(w), 60 + 200 * Math.sin(w)); g.lineTo(58 + 200 * Math.cos(w + .08), 60 + 200 * Math.sin(w + .08)); g.fill(); }
  g.fillStyle = degradado([[0, `${pie}00`], [.35, pie], [1, pie]], 0, 82, 0, 154); g.fillRect(0, 82, 100, 72); // las letras, sobre liso
  g.fillStyle = tinta; g.textBaseline = 'alphabetic'; g.textAlign = 'right';
  if (d.dorsal != null) { g.globalAlpha = .1; texto(String(d.dorsal), 97, 82, `400 98px ${DORSAL}`); g.globalAlpha = 1; }
  if (foto) { // aparte, para fundirla por abajo y por la izquierda
    const R = 8, w = 84, h = 88, l = Object.assign(document.createElement('canvas'), { width: w * R, height: h * R }), k = l.getContext('2d'), e = Math.min(w / foto.width, h / foto.height) * R;
    k.drawImage(foto, (w * R - foto.width * e) / 2, h * R - foto.height * e, foto.width * e, foto.height * e);
    k.globalCompositeOperation = 'destination-in';
    for (const [n, v] of [[[0, 0, 0, h * R], [[0, 1], [.76, 1], [.97, 0]]], [[0, 0, w * R, 0], [[.01, 0], [.2, 1]]]]) { const q = k.createLinearGradient(...n); v.forEach(([s, t]) => q.addColorStop(s, `rgba(0,0,0,${t})`)); k.fillStyle = q; k.fillRect(0, 0, w * R, h * R); }
    g.drawImage(l, 23, 6, w, h);
  } else { g.save(); g.translate(26, 16); g.scale(.36, .36); g.globalAlpha = .5; g.fillStyle = tinta; g.fill(new Path2D(SILUETA)); g.restore(); }
  g.restore();
  g.fillStyle = tinta; g.strokeStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  texto(String(c.media), 21, 46, `400 34px ${DORSAL}`);
  texto(c.sitio, 21, 56, `700 9px ${SANS}`);
  g.lineWidth = .5; g.beginPath(); g.moveTo(16, 59.5); g.lineTo(26, 59.5); g.stroke();
  if (logo) g.drawImage(logo, 15, 62.5, 12, 12 * logo.height / logo.width);
  const { grande } = partirNombre(j);
  texto(grande, 50, 105.5, `700 ${Math.min(13, 135 / Math.max(grande.length, 7))}px ${SANS}`, 84);
  g.globalAlpha = .45; g.beginPath(); g.moveTo(10, 110); g.lineTo(90, 110); g.stroke(); g.globalAlpha = 1;
  c.valores.forEach(([s, , n], i) => {
    const cx = 23.5 + i % 3 * 26.7, cy = 123.5 + Math.floor(i / 3) * 14;
    g.textAlign = 'right'; texto(String(n), cx - .6, cy, `400 13px ${DORSAL}`); g.textAlign = 'left'; texto(s, cx + 1, cy, `600 5.6px ${SANS}`);
  });
  // Un reflejo cruzado
  g.save(); g.clip(corte); g.globalCompositeOperation = 'soft-light';
  g.fillStyle = degradado([[.36, 'rgba(255,255,255,0)'], [.47, 'rgba(255,255,255,.55)'], [.58, 'rgba(255,255,255,0)']], 0, 20, 100, 90); g.fillRect(0, 0, 100, 154); g.restore();
  g.restore();
}

export async function crearImagen(d) {
  const j = d.jugador;
  const [foto, escudo, logo] = await Promise.all([j.foto_url ? fotoLista(j.foto_url).then(cargar).catch(() => null) : null, cargar(REGALOS.escudo.imagen), cargar(MARCA.logo),
    ...[`400 100px ${DORSAL}`, "400 100px 'Rotulo CDV'", `600 40px ${SANS}`].map(f => document.fonts.load(f, '0123 Aá').catch(() => {}))]);
  const c = Object.assign(document.createElement('canvas'), { width: A, height: H }), g = c.getContext('2d'), azar = sorteo(j.id);
  const X = A / 2, Y = 820;
  // Fondo: luz detrás de la carta, rayos y partículas.
  const luz = g.createRadialGradient(X, Y, 60, X, Y, 1250);
  [[0, '#4a78ff'], [.42, '#1a2f9c'], [1, '#04071a']].forEach(([n, k]) => luz.addColorStop(n, tono(k)));
  g.fillStyle = luz; g.fillRect(0, 0, A, H);
  g.fillStyle = 'rgba(255,255,255,.055)';
  for (let i = 0; i < 18; i++) { const w = i * Math.PI / 9 + azar() * .1, e = .05 + azar() * .07; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + 1700 * Math.cos(w), Y + 1700 * Math.sin(w)); g.lineTo(X + 1700 * Math.cos(w + e), Y + 1700 * Math.sin(w + e)); g.fill(); }
  for (let i = 0; i < 900; i++) {
    const cerca = i < 560, w = azar() * 6.283, R = 1 + Math.abs(azar() + azar() - 1) * .55, px = cerca ? X + Math.cos(w) * 440 * R : azar() * A, py = cerca ? Y + Math.sin(w) * 660 * R : azar() * H, r = azar() < .04 ? 9 + azar() * 16 : 1 + azar() * 3.4;
    const q = g.createRadialGradient(px, py, 0, px, py, r * 1.6), k = azar() < .1 ? MARCA.acento : azar() < .5 ? '#ffffff' : tono('#8fb4ff');
    q.addColorStop(0, k); q.addColorStop(1, `${k}00`); g.globalAlpha = r > 8 ? .16 : .35 + azar() * .6; g.fillStyle = q; g.fillRect(px - r * 2, py - r * 2, r * 4, r * 4);
  }
  g.globalAlpha = 1;
  const ancho = 760;
  dibujarCarta(g, d, { x: (A - ancho) / 2, y: Y - ancho * .77, ancho, foto, logo });
  // Debajo: el apodo y lo que ha hecho.
  const cabe = (texto, fuente, cuerpo, max) => { let n = cuerpo; do g.font = fuente(n); while (g.measureText(texto).width > max && (n -= 4) > 24); };
  g.textAlign = 'center'; g.fillStyle = '#fff';
  cabe(d.titulo.nombre, n => `400 ${n}px 'Rotulo CDV', cursive`, 116, 900); g.fillText(d.titulo.nombre, X, 1570);
  const hecho = cifras(d).join('  ·  ');
  cabe(hecho, n => `600 ${n}px ${SANS}`, 42, 940); g.fillStyle = tono('#dfe6ff'); g.fillText(hecho, X, 1660);
  if (escudo) g.drawImage(escudo, 84, H - 128, 57, 64);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `600 34px ${SANS}`; g.fillText(CLUB.corto, 164, H - 84);
  g.textAlign = 'right'; g.fillStyle = tono('#8fb4ff'); g.font = `500 34px ${SANS}`; g.fillText(`${d.edicion.titulo} · ${d.edicion.temporada}`, A - 84, H - 84);
  const blob = await new Promise(si => c.toBlob(si, 'image/png'));
  if (!blob) throw new Error('sin imagen');
  return new File([blob], `${d.edicion.titulo} - ${aliasCorto(j)}.png`.replace(/[\\/:*?"<>|]/g, ''), { type: 'image/png' });
}
