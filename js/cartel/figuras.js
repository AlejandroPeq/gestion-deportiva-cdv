// Las fotos de una composición, ya recortadas y con su efecto. El trabajo lo hace js/cartel/figuras-tarea.js.
// Nada de esto se guarda ni se envía: vive mientras la pantalla está abierta.
import { CARTEL } from '../config.js';

let tarea, numero = 0;
const esperan = new Map(), hechas = new Map(); // clave+efecto → promesa de { img, recortada }
/** Un móvil o una tableta: el navegador cierra la página si se gasta mucha memoria. */
const justo = () => matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory ?? 8) < 4;
/** Cuántos hilos se reparten el recorte: la mitad de los que tiene el aparato, hasta CARTEL.hilos. Con poca memoria, menos. */
const hilos = () => { const memoria = navigator.deviceMemory ?? 4; return memoria < 4 ? 1 : Math.max(1, Math.min(CARTEL.hilos, justo() ? 2 : memoria < 8 ? 3 : 9, Math.floor((navigator.hardwareConcurrency || 2) / 2))); }; // no todos dicen su memoria
const miran = new Set();
let listo = false, bajando = false;
/** Avisa de por dónde va el recorte: `f` recibe { clave, paso, parte, cuantos }. Devuelve cómo dejar de escuchar. */
export function seguir(f) { miran.add(f); return () => miran.delete(f); }
/** Deja listo lo que necesita el recorte, para que la primera foto no espere a la descarga. */
export const calentar = () => mandar({ que: 'calentar', grupo: !justo() }).then(r => { listo = !r.error; });
/** Si ya está todo para recortar, y si se está descargando. */
export const preparado = () => ({ listo, baja: bajando });
/** Si ya se sabe quién hay en ese punto de la foto. */
export const buscada = (clave, punto) => buscadas.has(`${clave}|${punto ?? ''}`);
function contar(v) {
  if (v.paso === 'modelos') { bajando = v.baja && v.parte < 1; listo = v.parte >= 1; }
  miran.forEach(f => f({ ...v, clave: v.clave.slice(0, v.clave.lastIndexOf('|')) }));
}
function mandar(mensaje, mudar = []) {
  if (!tarea) {
    tarea = new Worker(new URL('./figuras-tarea.js', import.meta.url), { type: 'module', name: `${hilos()}${justo() ? '|justo' : ''}` });
    tarea.onmessage = ({ data }) => { if (data.avance) return contar(data.avance); esperan.get(data.id)?.(data); esperan.delete(data.id); };
    tarea.onerror = () => { tarea = null; listo = bajando = false; hechas.clear(); buscadas.clear(); for (const [id, f] of esperan) { esperan.delete(id); f({ error: 'sin tarea' }); } };
  }
  const id = ++numero;
  return new Promise(si => { esperan.set(id, si); tarea.postMessage({ ...mensaje, id }, mudar); });
}
/** Los puntos de una imagen o de un trozo suyo (`caja`, de 0 a 1), con `tope` como mucho de lado. */
function puntos(img, tope = CARTEL.fotoFigura, [cx, cy, cw, ch] = [0, 0, 1, 1]) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, w0 = cw * iw, h0 = ch * ih, e = Math.min(1, tope / Math.max(w0, h0)), l = document.createElement('canvas');
  l.width = Math.round(w0 * e); l.height = Math.round(h0 * e);
  const g = l.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, cx * iw, cy * ih, w0, h0, 0, 0, l.width, l.height);
  const d = g.getImageData(0, 0, l.width, l.height);
  l.width = 0; // libera memoria, que en el móvil es poca
  return d;
}
const buscadas = new Map();
/** Con qué detalle se busca el contorno en este aparato. Con muy poca memoria, sin la silueta. */
const detalle = d => ((navigator.deviceMemory ?? 4) >= 2 ? d[justo() ? 'movil' : 'ordenador'] : 0);
/** Dónde está la persona elegida en una foto: { caja, punto, cuantos, grupo, duda } o { nadie }. `duda`: cuánto duda el contorno (CARTEL.recorteDudoso). Sin `punto`, la que más destaca, o el grupo si están todos juntos; 'todos', el grupo. */
export function buscar(img, clave, punto) {
  const k = `${clave}|${punto ?? ''}`;
  if (!buscadas.has(k)) {
    if (buscadas.size > 20) buscadas.delete(buscadas.keys().next().value);
    buscadas.set(k, (async () => {
      const d = puntos(img, CARTEL.fotoTrozo), r = await mandar({ que: 'buscar', clave: k, datos: d.data, w: d.width, h: d.height, punto, detalle: detalle(CARTEL.detalleGrupo), detalleUno: detalle(CARTEL.detalleUno) }, [d.data.buffer]);
      if (r.error) throw new Error(r.error);
      // Lo que ha salido vale también cuando se pide por su punto, o por el grupo: no se busca dos veces.
      const s = { ...r, clave: k };
      if (!punto && s.punto) buscadas.set(`${clave}|${s.punto}`, Promise.resolve(s));
      return s;
    })().catch(e => { buscadas.delete(k); throw e; }));
  }
  return buscadas.get(k);
}
/** Solo por dónde anda la gente, sin recortarla: { caja, grupo } o { nadie }. Para una foto que va entera. */
export function localizar(img, clave) {
  const k = `${clave}|donde`;
  if (!buscadas.has(k)) buscadas.set(k, (async () => {
    const ya = buscadas.get(`${clave}|`);
    if (ya) return ya;
    const d = puntos(img, 1000), r = await mandar({ que: 'buscar', solo: true, clave: k, datos: d.data, w: d.width, h: d.height }, [d.data.buffer]);
    if (r.error) throw new Error(r.error);
    return r;
  })().catch(e => { buscadas.delete(k); throw e; }));
  return buscadas.get(k);
}
/**
 * Prepara una foto. `clave`: la que la distingue; `recorta`: true, false o 'ya' (viene sin fondo); `efecto`: uno de
 * CARTEL.efectos; `deshace`: cuánto se deshace por donde está cortada. `lado`: lo que mide como mucho, si basta con menos; `entera`: con el aire que tenía alrededor. Devuelve { img (un lienzo), recortada }.
 */
export function figura({ img, clave, recorta, uno, efecto, deshace = 0, entera = false, lado = 0 }, color) {
  const base = `${clave}|${recorta}|${entera}`, todo = `${base}|${uno ? JSON.stringify([uno.punto, uno.trazos]) : ''}|${efecto}|${deshace}|${lado}`;
  if (!hechas.has(todo)) {
    // En el móvil hay poca memoria: se guardan muchas pequeñas y solo unas cuantas grandes.
    const grandes = [...hechas.keys()].filter(k => !k.endsWith('|240'));
    if (lado !== 240 && grandes.length > 9) hechas.delete(grandes[0]);
    if (hechas.size > 60) hechas.delete(hechas.keys().next().value);
    hechas.set(todo, (async () => {
      const e = CARTEL.efectos[efecto], pide = { clave: base, recorta, deshace, entera, lado, principal: CARTEL.colores.principal, acento: CARTEL.colores.acento, efecto: e?.contraste ? { ...e, tonos: e.tonos?.map(color), luz: e.luz && color(e.luz) } : null };
      if (!lado && uno) pide.alto = CARTEL.fotoFigura; // la buena se amplía aquí, antes del efecto: así el grano y la luz salen finos
      let trozo;
      if (uno) { // de una foto con más gente, solo ese trozo, con todo su detalle
        const s = await buscar(img, clave, uno.punto);
        if (!s.nadie) { pide.uno = { clave: s.clave, caja: s.caja, trazos: uno.trazos }; pide.clave = `${base}|${JSON.stringify([s.punto, uno.trazos ?? []])}`; trozo = s.caja; }
      }
      let r = await mandar(pide);
      if (r.falta) { const d = puntos(img, trozo ? CARTEL.fotoTrozo : recorta ? undefined : CARTEL.fotoEntera, trozo); r = await mandar({ ...pide, datos: d.data, w: d.width, h: d.height }, [d.data.buffer]); }
      if (r.error) throw new Error(r.error);
      const l = document.createElement('canvas');
      l.width = r.w; l.height = r.h;
      l.getContext('2d').putImageData(new ImageData(r.datos, r.w, r.h), 0, 0);
      return { img: l, recortada: !!r.recortada, entero: !!r.entero, lugar: r.lugar, mide: r.mide, pisa: r.pisa };
    })().catch(e => { hechas.delete(todo); throw e; }));
  }
  return hechas.get(todo);
}
/** Al salir de la pantalla: suelta los modelos y las fotos, que ocupan bastante memoria. */
export function soltar() { tarea?.terminate(); tarea = null; hechas.clear(); buscadas.clear(); esperan.clear(); listo = bajando = false; }
