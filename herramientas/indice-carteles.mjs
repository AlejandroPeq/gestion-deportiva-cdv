// Hace resources/carteles/indice.json: la lista de diseños de las imágenes para redes, según los ficheros que haya en la carpeta.
// Se ejecuta solo al publicar (.github/workflows/publicar.yml). A mano solo hace falta si el servidor de tu ordenador no
// enseña el contenido de las carpetas:   node herramientas/indice-carteles.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), config = readFileSync(join(RAIZ, 'js/config.js'), 'utf8');
// Se lee así y no con un import normal para que valga con cualquier versión de Node.
const { ordenar } = await import(`data:text/javascript,${encodeURIComponent(readFileSync(join(RAIZ, 'js/cartel/indice-reglas.js'), 'utf8'))}`);
const cartel = config.match(/export const CARTEL = \{([\s\S]*?)\n\};/)[1], carpeta = join(RAIZ, cartel.match(/carpeta: '([^']*)'/)[1]);
const tipos = [...cartel.match(/\n  tipos: \{\r?\n([\s\S]*?)\n  \},/)[1].matchAll(/^    (\w+): \{/gm)].map(m => m[1]);
const ficheros = readdirSync(carpeta, { withFileTypes: true }).filter(x => x.isFile()).map(x => x.name);
const jsons = new Map(ficheros.filter(f => /\.json$/i.test(f) && f !== 'indice.json').map(f => {
  try { return [f, JSON.parse(readFileSync(join(carpeta, f), 'utf8'))]; } catch (e) { console.log(`! ${f} tiene un error y no saldrá: ${e.message}`); return [f, null]; }
}));
const disenos = ordenar(ficheros, jsons, tipos);
writeFileSync(join(carpeta, 'indice.json'), `${JSON.stringify({ disenos }, null, 1)}\n`);
console.log(`✓ ${disenos.length} diseños: ${disenos.map(d => d.nombre).join(', ')}.`);
