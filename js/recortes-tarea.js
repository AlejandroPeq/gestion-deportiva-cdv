// Quita el fondo liso de las fotos de los jugadores, fuera del hilo de la pantalla. La usa js/recortes.js.
// Solo borra el fondo que toca los bordes de la imagen: al jugador no lo retoca.
const FORMATO = 1; // súbelo si cambia lo que se guarda en el móvil
const CABECERA = 'x-recortada';

/** Color del fondo si es liso; 'nada' si la foto ya viene sin fondo; null si es una foto normal. */
function fondoDe(d, w, h, tolerancia) {
  const borde = [];
  for (let x = 0; x < w; x += 3) borde.push(x);
  for (let y = 0; y < h * .35; y += 3) borde.push(y * w, y * w + w - 1);
  if (borde.filter(i => d[i * 4 + 3] < 20).length > borde.length * .6) return 'nada';
  const medio = k => borde.map(i => d[i * 4 + k]).sort((a, b) => a - b)[borde.length >> 1];
  const color = [medio(0), medio(1), medio(2)];
  const iguales = borde.filter(i => [0, 1, 2].every(k => Math.abs(d[i * 4 + k] - color[k]) <= tolerancia)).length;
  return iguales > borde.length * .85 ? color : null;
}

/** Vacía el fondo desde los bordes hacia dentro. Devuelve qué parte de la imagen era fondo. */
function vaciar(d, w, h, color, tolerancia) {
  const total = w * h, capa = new Uint8Array(total), cola = new Int32Array(total);
  const lejos = i => Math.max(Math.abs(d[i * 4] - color[0]), Math.abs(d[i * 4 + 1] - color[1]), Math.abs(d[i * 4 + 2] - color[2]));
  let fin = 0;
  const mete = i => { if (!capa[i] && lejos(i) <= tolerancia) { capa[i] = 1; cola[fin++] = i; } };
  const vecinos = (i, f) => { const x = i % w; if (x) f(i - 1); if (x < w - 1) f(i + 1); if (i >= w) f(i - w); if (i < total - w) f(i + w); };
  for (let x = 0; x < w; x++) mete(x);
  for (let y = 0; y < h; y++) { mete(y * w); mete(y * w + w - 1); }
  for (let i = 0; i < fin; i++) vecinos(cola[i], mete);
  const parte = fin / total;
  // El contorno, de fuera adentro (capas 2 a 5): se suaviza y se le quita el color del fondo.
  let desde = 0, hasta = fin;
  for (let n = 2; n <= 5; n++) {
    for (let k = desde; k < hasta; k++) vecinos(cola[k], i => { if (!capa[i]) { capa[i] = n; cola[fin++] = i; } });
    desde = hasta; hasta = fin;
  }
  const claro = color[0] + color[1] + color[2] > 600 ? 230 : 110; // sobre blanco, el pelo oscuro deja más halo
  for (let k = 0; k < fin; k++) {
    const i = cola[k], p = i * 4, n = capa[i] - 1;
    if (!n) { d[p + 3] = 0; continue; }
    const a = Math.min(1, Math.max(n / 5, lejos(i) / claro)) * Math.min(1, n / 2 + .15);
    for (let c = 0; c < 3; c++) d[p + c] = (d[p + c] - (1 - a) * color[c]) / a;
    d[p + 3] = a * 255;
  }
  return parte;
}

/** Primera fila con jugador: su coronilla. */
function coronilla(d, w, h) {
  for (let y = 0; y < h; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128 && ++n > 8) return y;
  }
  return 0;
}

async function recortar(blob, { tolerancia, aire, borde }) {
  const img = await createImageBitmap(blob);
  const s = Math.min(1, 640 / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
  const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const datos = g.getImageData(0, 0, w, h), color = fondoDe(datos.data, w, h, tolerancia);
  if (!color) return null;
  if (color !== 'nada') {
    const parte = vaciar(datos.data, w, h, color, tolerancia);
    if (parte < .08 || parte > .88) return null; // no era un fondo, o se ha llevado al jugador
    g.putImageData(datos, 0, 0);
  }
  // Todas las cabezas, a la misma altura. Nunca se encoge: dejaría un hueco abajo.
  const zoom = Math.max(1, Math.min(1.5, h * (1 - aire) / (h - coronilla(datos.data, w, h))));
  const fin = new OffscreenCanvas(w, h), f = fin.getContext('2d');
  f.imageSmoothingQuality = 'high';
  f.shadowColor = '#fff'; // el borde fino va ya en la imagen: con filtros de CSS, el móvil lo pagaría al pintar
  f.shadowBlur = borde;
  f.drawImage(g.canvas, (w - w * zoom) / 2, h - h * zoom, w * zoom, h * zoom);
  return fin;
}

// Se descargan a la vez, pero se recortan de una en una: un móvil modesto no puede con todas juntas.
let turno = Promise.resolve(), guardados = Promise.resolve(), enCola = 0;
function enTurno(trabajo) {
  enCola++;
  const suyo = turno.then(trabajo).finally(() => { enCola--; });
  turno = suyo.catch(() => {});
  return suyo;
}
const enPng = lienzo => lienzo?.convertToBlob({ type: 'image/png' }) ?? null; // cinco veces más rápido que WebP

/** Deja la foto en el móvil cuando ya no queda ninguna por enseñar: comprimirla es lo que más tarda. */
async function guardar(cache, nombre, url, lienzo, maximo) {
  while (enCola) await turno;
  // Safari no hace WebP y devuelve PNG: ocupa más, pero vale igual.
  const blob = lienzo && await lienzo.convertToBlob({ type: 'image/webp', quality: .9 });
  await cache.delete(url, { ignoreSearch: true }); // la foto anterior del jugador: misma dirección, otra fecha
  await cache.put(url, new Response(blob, { headers: { [CABECERA]: blob ? 'si' : 'no' } }));
  const claves = await cache.keys();
  await Promise.all(claves.slice(0, Math.max(0, claves.length - maximo)).map(k => cache.delete(k)));
  for (const c of await caches.keys()) if (c.startsWith('recortes-') && c !== nombre) await caches.delete(c); // con otros ajustes
}

async function preparar({ url, blob, ajustes }) {
  if (blob) return enTurno(async () => enPng(await recortar(blob, ajustes))); // aún sin subir: no se guarda
  const nombre = `recortes-${FORMATO}-${ajustes.tolerancia}-${ajustes.aire}-${ajustes.borde}`;
  const cache = await caches.open(nombre).catch(() => null);
  const guardada = await cache?.match(url);
  if (guardada) return guardada.headers.get(CABECERA) === 'si' ? guardada.blob() : null;
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status);
  const original = await r.blob();
  const { lienzo, png } = await enTurno(async () => { const l = await recortar(original, ajustes); return { lienzo: l, png: await enPng(l) }; });
  if (cache) guardados = guardados.then(() => guardar(cache, nombre, url, lienzo, ajustes.guardadas)).catch(() => {}); // sin espacio, se repetirá otro día
  return png;
}

onmessage = async ({ data }) => {
  let blob = null;
  try { blob = await preparar(data); } catch { /* sale la foto tal cual */ }
  postMessage({ url: data.url, blob, recortada: !!blob });
};
