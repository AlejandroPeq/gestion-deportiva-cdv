// Fotos de los jugadores sin su fondo: si es liso (negro, blanco…), el móvil lo quita al enseñarlas.
//
// La foto guardada en Supabase no cambia. El recorte se hace una vez por foto, fuera del hilo de la
// pantalla (js/recortes-tarea.js), y se queda en este móvil. Mientras tanto su hueco va vacío; si el
// fondo no es liso o el móvil no puede recortar, sale la foto tal cual.
//
// Las imágenes las crea imgFoto() de js/ui.js. Se ajusta en RECORTE, en js/config.js.
import { RECORTE } from './config.js';

const VACIA = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const puede = RECORTE.activo && typeof Worker === 'function' && typeof OffscreenCanvas === 'function';
const listas = new Map();    // dirección de la foto → { src, recortada }
const pedidas = new Map();   // las que se están preparando → { promesa, resolver }
let tarea;

function resolver(url, src, recortada) {
  listas.set(url, { src, recortada });
  pedidas.get(url)?.resolver(listas.get(url));
  pedidas.delete(url);
  document.querySelectorAll('img[data-foto]').forEach(img => { if (img.dataset.foto === url) poner(img); });
}
/** Si la tarea falla entera, todas las fotos salen como están. */
function rendirse() {
  tarea = null;
  for (const url of [...pedidas.keys()]) resolver(url, url, false);
}
function pedir(url, blob, ajustes = RECORTE) {
  if (listas.has(url)) return Promise.resolve(listas.get(url));
  if (pedidas.has(url)) return pedidas.get(url).promesa;
  const p = {};
  p.promesa = new Promise(r => { p.resolver = r; });
  pedidas.set(url, p);
  try {
    if (!puede) throw new Error('sin recorte');
    if (!tarea) {
      tarea = new Worker(new URL('./recortes-tarea.js', import.meta.url));
      tarea.onmessage = ({ data }) => resolver(data.url, data.blob ? URL.createObjectURL(data.blob) : data.url, data.recortada);
      tarea.onerror = rendirse;
    }
    tarea.postMessage({ url, blob, ajustes });
  } catch { rendirse(); }
  return p.promesa;
}
function poner(img) {
  const f = listas.get(img.dataset.foto);
  img.removeAttribute('data-foto');
  img.classList.remove('en-espera');
  img.classList.toggle('recortada', f.recortada);
  img.loading = 'eager'; // ya está en el móvil
  img.src = f.src;
}
// Cada hueco avisa al cargarse, que con loading="lazy" es al acercarse a la pantalla: solo se prepara lo que se ve.
document.addEventListener('load', e => {
  const img = e.target, url = img.dataset?.foto;
  if (url) pedir(url).then(() => { if (img.dataset.foto) poner(img); });
}, true);

/** Lo que necesita imgFoto(): si la foto ya está lista, sale a la primera. */
export function comoVa(url) {
  const f = listas.get(url) ?? (puede ? null : { src: url, recortada: false });
  return f ? { src: f.src, clase: f.recortada ? 'recortada' : '', espera: null } : { src: VACIA, clase: 'en-espera', espera: url };
}
/** Dirección de la foto ya preparada, para dibujarla en un lienzo. */
export const fotoLista = async url => (await pedir(url)).src;
/** Prepara una foto que aún no se ha subido. `url` es la de URL.createObjectURL(blob). */
export const prepararFoto = (url, blob) => pedir(url, blob);
/** La foto para una imagen grande: igual, pero sin el borde de luz. No se guarda en el móvil. Devuelve { src, recortada }. */
export async function fotoLimpia(url) {
  const clave = `limpia:${url}`;
  let f = listas.get(clave);
  if (!f) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    f = await pedir(clave, await r.blob(), { ...RECORTE, borde: 0 });
  }
  return f.recortada ? f : { src: url, recortada: false };
}
