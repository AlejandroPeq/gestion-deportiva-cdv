// Las plantillas de las imágenes para redes. Cada una es un fichero de resources/carteles/ que dice qué se dibuja y dónde;
// cuáles hay lo dice js/cartel/indice.js. Una imagen suelta también vale: la monta js/cartel/suelta.js. Cómo se escribe una: resources/carteles/LEEME.md.
// Aquí se leen, se colorean sus fondos y se dibujan sus capas con las piezas de js/cartel/piezas.js.
import { CARTEL } from '../config.js';
import { C, con, mezcla, lapiz, conLetra } from './lienzo.js';
import { PIEZAS } from './piezas.js';
import { disenos } from './indice.js';
import { montar } from './suelta.js';

/** Un color de plantilla: 'acento', 'principal+claro.3' (un 30 % hacia el segundo), 'noche/.5' (transparente) o '#rrggbb'. */
export function color(t) {
  const [, a, b, n, op] = /^(#[\da-f]{6}|\w+)(?:\+(\w+?)(\.\d+))?(?:\/([\d.]+))?$/i.exec(t) ?? [], uno = C[a] ?? a;
  if (!uno?.startsWith('#')) throw new Error(`Color desconocido en una plantilla: ${t}`);
  const c = b ? mezcla(uno, C[b], Number(n)) : uno;
  return op ? con(c, Number(op)) : c;
}

// ---- Leer ---------------------------------------------------------------------------------
const imagenes = new Map(), leidas = new Map();
/** Una imagen, lista para el lienzo; null si no llega o no deja usarse. */
export function cargar(src) {
  if (!src) return Promise.resolve(null);
  if (!imagenes.has(src)) imagenes.set(src, (async () => {
    // En los dibujos de las plantillas, {principal} y los demás se cambian por los colores de la app.
    let url = src;
    if (src.startsWith(CARTEL.carpeta) && src.endsWith('.svg')) {
      const r = await fetch(src);
      if (!r.ok) return null;
      url = URL.createObjectURL(new Blob([(await r.text()).replace(/\{([\w+.#]+)\}/g, (_, t) => color(t))], { type: 'image/svg+xml' }));
    }
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.src = url;
    const llega = await Promise.race([new Promise(si => { i.onload = () => si(true); i.onerror = () => si(false); }), new Promise(si => setTimeout(si, 8000, false))]);
    if (url !== src) setTimeout(() => URL.revokeObjectURL(url), 1000);
    return llega ? i : null;
  })().catch(() => null).then(i => { if (!i) imagenes.delete(src); return i; }));
  return imagenes.get(src);
}
/** Todas las capas, también las de dentro de una pila. */
const todas = capas => capas.flatMap(c => [c, ...todas(c.capas ?? []), ...todas(c.ventana ?? []), ...todas(c.vacio ? [c.vacio].flat() : [])]);
/** Una imagen suelta de la carpeta, con sus ajustes. */
async function suelta(id) {
  const d = (await disenos()).find(x => x.id === id), de = f => f && cargar(CARTEL.carpeta + encodeURIComponent(f)), [img, alta] = await Promise.all([de(d?.imagen), de(d?.historia)]);
  if (!img) throw new Error(`No se puede abrir ${id}.`);
  await Promise.all([...new Set([BASE, d.letra ?? 'impacto', d.letraDatos ?? 'dato'])].map(cargarLetra));
  return { id, suelta: { d, img, alta }, capas: [], sinFoto: true, grupos: { 1: [[]], [CARTEL.fotos]: [[]] } };
}
/** La plantilla lista para dibujar con esos ajustes. */
export const lista = async (id, a) => { const p = await plantilla(id); return p.suelta ? montar(p, a) : p; };
/** La plantilla con sus imágenes: { capas, fondos: Map, grano }. */
export function plantilla(id) {
  if (!leidas.has(id)) leidas.set(id, (async () => {
    if (/\.(jpe?g|png|webp)$/i.test(id)) return suelta(id);
    const r = await fetch(`${CARTEL.carpeta}${id}.json`);
    if (!r.ok) throw new Error(`Falta la plantilla ${id}.`);
    const p = await r.json(), suyas = [p.letra, p.letraDatos, ...todas(p.capas).map(c => c.letra)].filter(Boolean), srcs = [...new Set(todas(p.capas).flatMap(c => [c.src, c.gasta]).filter(Boolean))];
    await Promise.all([...new Set([BASE, ...suyas])].map(cargarLetra));
    return { ...p, id, fondos: new Map(await Promise.all(srcs.map(async s => [s, await cargar(CARTEL.carpeta + s)]))) };
  })().catch(e => { leidas.delete(id); throw e; }));
  return leidas.get(id);
}
/** Si la plantilla usa esa pieza. */
export const lleva = (p, ...tipos) => todas(p.capas).some(c => tipos.includes(c.tipo));
/** Los logos que usa: claves de CARTEL.logos. */
export const logosDe = p => [...new Set(todas(p.capas).filter(c => c.tipo === 'logo').map(c => c.de))].filter(k => CARTEL.logos[k]);
/** Su sitio para una foto de fondo, si lo tiene. */
export const escenaDe = p => todas(p.capas).find(c => c.tipo === 'escena');
/** Para cuántas fotos vale: con `grupos`, para las que diga; con `sinFoto`, sin ninguna; con la pieza `foto`, para una. */
export function valeCon(p, n) {
  if (!n) return !!p.sinFoto || !(p.grupos || lleva(p, 'foto'));
  const k = Object.keys(p.grupos ?? {}).map(Number);
  return k.length ? n >= Math.min(...k) && n <= Math.max(...k) : n === 1 && lleva(p, 'foto');
}
/** Las colocaciones que tiene para `n` fotos: [[sitio…]…]. Con más fotos que sitios, sobran las últimas. */
export const colocaciones = (p, n) => { const g = p.grupos ?? {}, k = Object.keys(g).map(Number).filter(x => x <= n).sort((a, b) => b - a)[0]; return g[k] ?? [[]]; };
const BASE = Object.keys(CARTEL.letras)[0], letras = new Map();
/** Una letra de CARTEL.letras, lista para escribir con ella. */
function cargarLetra(cual) {
  const { familia, fichero } = CARTEL.letras[cual] ?? {};
  if (!familia) throw new Error(`Una plantilla pide una letra que no existe: ${cual}`);
  if (!letras.has(cual)) letras.set(cual, new FontFace(familia, `url("${new URL(fichero, document.baseURI)}")`).load().then(f => document.fonts.add(f)).catch(e => { letras.delete(cual); throw e; }));
  return letras.get(cual);
}

// ---- Dibujar ------------------------------------------------------------------------------
/** Dibuja la plantilla con sus datos (js/cartel/datos.js). `formato`: el de CARTEL.formatos; `escala`: 1 son 1080 de ancho. */
/** Las capas de la plantilla. Con una foto entera, lo que rodea a la gente va detrás del título y la gente, delante: así el título se lee. */
function capasDe({ capas }, datos) {
  const titula = c => c.tipo === 'titulo' || (c.tipo === 'texto' && [c.si].flat().includes('grupo')) || !!c.capas?.some(titula);
  const i = capas.findIndex(titula), j = capas.findIndex(c => c.tipo === 'composicion' && (c.capa ?? 'delante') === 'delante');
  if (!datos.fotos?.some(f => f.funde) || i < 0 || i > j) return capas;
  return [...capas.slice(0, i), { ...capas[j], pase: 'fondo' }, ...capas.slice(i, j), { ...capas[j], pase: 'gente' }, ...capas.slice(j + 1)];
}
export function dibujar(p, datos, formato, escala, lienzo = document.createElement('canvas')) {
  const [, A, H] = CARTEL.formatos[formato];
  lienzo.width = Math.round(A * escala);
  lienzo.height = Math.round(H * escala);
  const g = lienzo.getContext('2d'), alta = H / A > 1.5, ensayo = document.createElement('canvas').getContext('2d');
  ensayo.canvas.width = ensayo.canvas.height = 1;
  g.scale(escala, escala);
  g.imageSmoothingQuality = 'high';
  const l = lapiz(g, A, H);
  // Medidas: negativas, desde el otro lado; '50%', del total.
  const medida = (v, t) => (typeof v === 'string' ? parseFloat(v) / 100 * t : v < 0 ? t + v : v);
  const cx = { datos, p, color, alta, medida, ensayo: lapiz(ensayo, A, H), lapiz: k => lapiz(k, A, H), pieza };
  function pieza(lap, c, hueco) {
    c = alta && c.alta ? { ...c, ...c.alta } : c;
    if (datos.grupo && c.grupo) c = { ...c, ...c.grupo, ...(alta && c.grupo.alta) };
    if (c.si && ![c.si].flat().every(k => (k[0] === '!' ? !datos[k.slice(1)] : datos[k]))) return 0;
    const f = PIEZAS[c.tipo];
    if (!f) throw new Error(`La plantilla ${p.id} pide una pieza que no existe: ${c.tipo}`);
    lap.g.save();
    if (c.opacidad != null) lap.g.globalAlpha = c.opacidad;
    if (c.inclina || c.tumba) { // gira o tumba la pieza entera, desde el centro de su borde de arriba
      const px = hueco ? hueco.x + hueco.w / 2 : medida(c.x ?? 0, A) + medida(c.w ?? '100%', A) / 2, py = hueco?.y ?? medida(c.y ?? 0, H);
      lap.g.translate(px, py); lap.g.rotate((c.inclina ?? 0) * Math.PI / 180); lap.g.transform(1, 0, -(c.tumba ?? 0), 1, 0, 0); lap.g.translate(-px, -py);
    }
    try {
      const suya = { letra: c.letra ?? (['titulo', 'vertical'].includes(c.tipo) ? p.letra : p.letraDatos ?? p.letra) ?? BASE, minusculas: c.minusculas, espacio: c.espacio };
      return conLetra(suya, () => f(lap, datos, c, hueco ?? { x: medida(c.x ?? 0, A), y: medida(c.y ?? 0, H), w: medida(c.w ?? '100%', A), h: medida(c.h ?? '100%', H) }, cx) ?? 0);
    } finally { lap.g.restore(); }
  }
  capasDe(p, datos).forEach(c => pieza(l, c));
  l.grano(CARTEL.grano * (p.grano ?? 1));
  return lienzo;
}
