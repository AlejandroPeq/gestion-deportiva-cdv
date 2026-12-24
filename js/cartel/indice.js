// Qué diseños hay: los ficheros de resources/carteles/. Nada de esto se escribe a mano: basta con poner o quitar ficheros.
// Publicada, la app lee indice.json, que hace herramientas/indice-carteles.mjs al publicar. Mientras se trabaja en el
// ordenador mira la carpeta directamente, si el servidor enseña su contenido. Un diseño es un .json o una imagen suelta.
import { CARTEL, VERSION_APP } from '../config.js';
import { ordenar } from './indice-reglas.js';

const pedir = async (f, tipo) => { const r = await fetch(CARTEL.carpeta + f, { cache: 'no-store' }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r[tipo](); };
/** Los ficheros que enseña el servidor del ordenador; null si no los enseña. */
async function mirar() {
  if (VERSION_APP !== 'desarrollo') return null;
  try {
    const d = new DOMParser().parseFromString(await pedir('', 'text'), 'text/html'), base = new URL(CARTEL.carpeta, document.baseURI);
    const fs = [...d.querySelectorAll('a[href]')].map(a => new URL(a.getAttribute('href'), base)).filter(u => u.pathname.startsWith(base.pathname)).map(u => decodeURIComponent(u.pathname.slice(base.pathname.length))).filter(f => f && !f.includes('/'));
    if (!fs.length) return null;
    const jsons = await Promise.all(fs.filter(f => f.endsWith('.json') && f !== 'indice.json').map(async f => [f, await pedir(f, 'json').catch(e => { console.error(`${f} tiene un error`, e); return null; })]));
    return ordenar(fs, new Map(jsons), Object.keys(CARTEL.tipos));
  } catch { return null; }
}
let lista;
/** Todos los diseños: [{ id, nombre, para: [tipos], imagen?, historia?, … }], ya en orden. */
export const disenos = () => (lista ??= (async () => (await mirar()) ?? (await pedir('indice.json', 'json')).disenos)().catch(e => { lista = null; throw e; }));
export const olvidar = () => { lista = null; }; // para volver a mirar la carpeta al entrar otra vez
