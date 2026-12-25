// Los futbolistas en partículas de la portada. La foto es la que cada uno tenga en ese momento, ya sin fondo
// (js/recortes.js). Los puntos se calculan en este móvil, aparte de la pantalla (js/retratos-tarea.js).
import { PORTADA } from './config.js';
import { fotoLista } from './recortes.js';

export const F = { activos: true, ven: 'identificados', estilo: 'luz', forma: 'juntos', cuantos: 5, movil: 14000, ordenador: 26000, punto: .74, puntoGrande: 1.05, reposo: 1.1, cambio: .9, minimo: 8000, relieve: .34, ...PORTADA?.futbolistas };
const ajustes = { estilo: F.estilo, relieve: F.relieve, corte: 1.72, realce: .9, hombros: .78 };
let tarea, numero = 0, visita = 0;
const esperan = new Map();

async function abrir(url) {
  const src = await fotoLista(url).catch(() => url);
  if (src === url) return null; // el fondo no es liso: no se distinguiría al jugador
  const img = new Image();
  img.src = src;
  await img.decode();
  return createImageBitmap(img);
}
/** Los puntos de `cuantos` jugadores en una figura, y las direcciones de los que salen. `urls` puede traer alguno de más. */
export async function caras(urls, cuantos, n) {
  const mia = visita;
  const fotos = await Promise.all(urls.map(u => abrir(u).catch(() => null))), van = urls.filter((_, i) => fotos[i]), buenas = fotos.filter(Boolean);
  if (!buenas.length || mia !== visita) return null; // sin fotos que valgan, o ya se ha salido de la portada
  if (!tarea) {
    tarea = new Worker(new URL('./retratos-tarea.js', import.meta.url), { type: 'module' });
    tarea.onmessage = ({ data }) => { esperan.get(data.id)?.(data); esperan.delete(data.id); };
    tarea.onerror = () => { tarea = null; esperan.forEach(f => f({})); esperan.clear(); };
  }
  const id = ++numero;
  const { puntos, usadas } = await new Promise(r => { esperan.set(id, r); tarea.postMessage({ id, fotos: buenas, cuantos, n, ajustes }, buenas); });
  return puntos ? { puntos, urls: usadas.map(i => van[i]) } : null;
}
/** Al salir de la portada. */
export function cerrar() {
  visita++;
  tarea?.terminate();
  tarea = null;
  esperan.clear();
}
