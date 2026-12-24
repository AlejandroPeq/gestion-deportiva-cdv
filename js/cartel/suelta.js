// Una imagen suelta de resources/carteles/ hecha diseño: ella de fondo y, encima, las fotos y los textos de cada clase de
// imagen. Dónde van los textos, su color y cuánto se oscurece detrás salen solos de la propia imagen, y se cambian en la
// pantalla o en un .json con su mismo nombre: { "nombre", "para", "orden", "texto", "posicion", "velo", "letra", "efecto" }.
import { CARTEL } from '../config.js';

const P = 'center', DIA = ['{competicion}', '{fecha}', '{hora}', '{campo}'];
/** Mira la imagen, ya encajada en el formato, y elige: { posicion, texto, velo }. Los textos van donde hay menos dibujo. */
function mirar(img, A, H) {
  const w = 40, h = Math.round(w * H / A), l = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = l.getContext('2d', { willReadFrequently: true }), iw = img.naturalWidth, ih = img.naturalHeight, e = Math.max(w / iw, h / ih);
  g.drawImage(img, (w - iw * e) / 2, (h - ih * e) / 2, iw * e, ih * e);
  const d = g.getImageData(0, 0, w, h).data, luz = (x, y) => { const p = (y * w + x) * 4; return (d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11) / 255; };
  const zona = (a, b) => { let s = 0, n = 0, borde = 0; for (let y = Math.floor(a * h); y < Math.floor(b * h) - 1; y++) for (let x = 2; x < w - 3; x++) { const v = luz(x, y); s += v; n++; borde += Math.abs(v - luz(x + 1, y)) + Math.abs(v - luz(x, y + 1)); } return { media: s / n, lio: borde / n }; };
  const zonas = { abajo: zona(.58, 1), arriba: zona(0, .42), centro: zona(.3, .72) };
  const posicion = Object.entries(zonas).sort((a, b) => a[1].lio * (a[0] === 'abajo' ? .8 : a[0] === 'centro' ? 1.15 : 1) - b[1].lio * (b[0] === 'abajo' ? .8 : b[0] === 'centro' ? 1.15 : 1))[0][0];
  return { posicion, zonas };
}
const miradas = new WeakMap();
/** `base`: lo que devuelve plantilla(); `a`: los ajustes de la pantalla. Devuelve una plantilla como las demás. */
export function montar(base, a) {
  const { d, img, alta } = base.suelta, esAlta = CARTEL.formatos[a.formato][2] / CARTEL.formatos[a.formato][1] > 1.5, suya = (esAlta && alta) || img, mano = a.suelta ?? {};
  const clave = suya, [, A, H] = CARTEL.formatos[a.formato];
  if (!miradas.has(clave)) miradas.set(clave, {});
  const ve = (miradas.get(clave)[a.formato] ??= mirar(suya, A, H)), posicion = mano.posicion || d.posicion || ve.posicion, z = ve.zonas[posicion] ?? ve.zonas.abajo;
  const texto = mano.texto || d.texto || (z.media > .6 ? 'oscuro' : 'claro'), c = texto === 'oscuro' ? 'noche' : 'claro', fondo = texto === 'oscuro' ? 'claro' : 'noche', seg = c;
  const velo = mano.velo ?? d.velo ?? Math.min(.85, .15 + z.lio * 5 + Math.max(0, texto === 'claro' ? z.media - .25 : .75 - z.media) * .9);
  const titulo = { tipo: 'titulo', apilado: true, junto: true, max: 230, a: P, colores: [c] }, linea = { tipo: 'linea', partes: DIA, alto: 27, a: P, color: c, antes: 26 }, frase = { tipo: 'frase', alto: 28, a: P, color: seg, antes: 20 };
  const equipos = { tipo: 'equipos', alto: 42, a: P, color: c, antes: 26 }, lista = { tipo: 'lista', estira: true, antes: 34, casilla: `${c}/.16`, numero: c, color: c, columnas: 2, tope: 96 };
  const textos = {
    ONCE: [titulo, equipos, linea, frase, { ...lista, tope: 92 }, { tipo: 'nombres', de: 'suplentes', alto: 26, cabeza: .75, a: P, color: c, antes: 26 }],
    CONVOCATORIA: [titulo, equipos, linea, frase, { ...lista, de: 'convocados', columnas: 3, tope: 84 }],
    JUGADOR: [{ tipo: 'texto', texto: '{titular}', alto: 34, a: P, color: seg, espacio: .16 }, { tipo: 'texto', texto: '{jugador}', letra: d.letra ?? 'impacto', alto: 190, a: P, color: c, antes: 26 }, { tipo: 'cifras', alto: 84, a: P, color: c, segundo: c, antes: 34 }, { ...equipos, alto: 36 }, { ...linea, partes: ['{competicion}', '{fecha}'], antes: 18 }, frase],
  }[a.tipo] ?? [titulo, { tipo: 'marcador', alto: 116, escudo: 134, a: P, color: c, dibujo: c, letras: fondo, letra: d.letra ?? 'impacto', antes: 32 }, equipos, { tipo: 'nombres', de: 'goleadores', alto: 30, cabeza: .7, a: P, color: c, antes: 22 }, linea, frase];
  const listado = a.tipo === 'ONCE' || a.tipo === 'CONVOCATORIA', arriba = posicion === 'arriba', pie = arriba ? 1 : listado ? .56 : .7, alto = listado ? .46 : .6, n = Math.max(1, a.fotos.length);
  const sitio = (x, k = 1, m = {}) => ({ x, y: pie, h: alto * k, deshace: arriba ? 0 : .12, ...m }), S = { 1: [[sitio(.5)], [sitio(.68)], [sitio(.32)]], 2: [[sitio(.33, .92), sitio(.68, .9)]], 3: [[sitio(.5, .95), sitio(.2, .84, { orden: -9 }), sitio(.8, .84, { orden: -9 })]] };
  const anchos = k => [[...Array(k).keys()].map(i => sitio(i ? (i % 2 ? .5 - .16 * Math.ceil(i / 2) : .5 + .16 * Math.ceil(i / 2)) : .5, .84 - .05 * Math.ceil(i / 2), { orden: -i }))];
  const caja = listado ? { arriba: arriba ? 60 : a.fotos.length ? 540 : 90, abajo: arriba && a.fotos.length ? 520 : 56, alta: { arriba: arriba ? 190 : a.fotos.length ? 830 : 230, abajo: arriba && a.fotos.length ? 700 : 200 } }
    : { arriba: 62, abajo: arriba && a.fotos.length ? 800 : 62, alinea: posicion, alta: { arriba: 200, abajo: arriba && a.fotos.length ? 830 : 200 } }; // sin pisar las caras
  return {
    ...base, claro: texto === 'oscuro', letra: d.letra ?? 'impacto', letraDatos: d.letraDatos ?? 'dato', sinFoto: true, efecto: d.efecto ?? 'color', grano: .6, automatico: { posicion, texto, velo },
    grupos: { ...S, ...(n > 3 && { [n]: anchos(n) }) },
    fondos: new Map([['fondo', img], ['alta', alta ?? img]]),
    capas: [{ tipo: 'imagen', src: 'fondo', llena: true, alta: { src: 'alta' } }, { tipo: 'composicion', sombra: 'noche/.6' }, { tipo: 'velo', de: listado && !a.fotos.length ? 'todo' : posicion, color: fondo, fuerza: listado && !a.fotos.length && mano.velo == null ? Math.max(.55, velo) : velo },
      { tipo: 'pila', x: 64, w: 952, ...caja, alta: { ...caja.alta }, capas: textos }],
  };
}
