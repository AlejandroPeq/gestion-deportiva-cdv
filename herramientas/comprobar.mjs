// Revisa la app antes de publicarla. Se usa sola en .github/workflows/publicar.yml y a mano con:
//   node herramientas/comprobar.mjs
// Un fallo (✗) impide publicar, porque la app no arrancaría o quedaría insegura. Un aviso (!) solo se enseña.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = f => readFileSync(join(RAIZ, f), 'utf8');
const hay = f => existsSync(join(RAIZ, f));
const fallos = [], avisos = [];

/** Todos los ficheros de una carpeta, con la ruta desde la raíz y barras normales. */
const ficheros = carpeta => readdirSync(join(RAIZ, carpeta), { withFileTypes: true })
  .flatMap(x => (x.isDirectory() ? ficheros(`${carpeta}/${x.name}`) : [`${carpeta}/${x.name}`]));
const codigo = [...ficheros('js').filter(f => f.endsWith('.js')), ...ficheros('css').filter(f => f.endsWith('.css'))];
const propio = codigo.filter(f => f.endsWith('.js') && !f.startsWith('js/vendor/'));

// ---- La copia que se guarda en el móvil (ARCHIVOS de sw.js) ---------------------------
const guardados = [...leer('sw.js').match(/const ARCHIVOS = \[([\s\S]*?)\n\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
for (const f of guardados) if (f !== './' && !hay(f)) fallos.push(`sw.js guarda ${f}, que no existe: la app no se instalaría.`);
for (const f of codigo) if (!guardados.includes(f)) fallos.push(`Falta ${f} en ARCHIVOS de sw.js: esa parte no funcionaría sin conexión.`);

// ---- Importaciones ------------------------------------------------------------------------
for (const f of propio) {
  const texto = leer(f);
  for (const [, ruta] of texto.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
    if (!hay(posix.join(posix.dirname(f), ruta))) fallos.push(`${f} importa ${ruta}, que no existe.`);
  }
}

// ---- Claves -----------------------------------------------------------------------------
const secreto = /sb_secret_[\w-]{8,}|eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY/;
for (const f of [...propio, 'index.html', 'sw.js', 'avisos.json', 'manifest.webmanifest']) {
  if (secreto.test(leer(f))) fallos.push(`${f} parece llevar una clave secreta. Quítala y cámbiala en Supabase.`);
}

// ---- index.html y js/config.js dicen lo mismo ----------------------------------------------
const index = leer('index.html'), config = leer('js/config.js');
const valor = nombre => config.match(new RegExp(`\\b${nombre}(?:: | = )'([^']*)'`))?.[1];
const supabase = valor('SUPABASE_URL');
const politica = index.match(/Content-Security-Policy" content="([^"]*)"/)?.[1] ?? '';
if (!politica.includes(`${supabase} `)) fallos.push(`La dirección de Supabase de index.html no es la de js/config.js (${supabase}): la app no podría leer los datos.`);
for (const [, script] of index.replaceAll('\r\n', '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  const huella = `'sha256-${createHash('sha256').update(script).digest('base64')}'`;
  if (!politica.includes(huella)) fallos.push(`Ha cambiado un <script> de index.html. Pon su huella en script-src: ${huella}`);
}
for (const nombre of ['nombre', 'corto', 'equipo']) {
  if (!index.includes(valor(nombre))) avisos.push(`index.html no lleva «${valor(nombre)}» (CLUB.${nombre} de js/config.js): se vería el nombre antiguo un instante al abrir.`);
}

// ---- Ficheros JSON --------------------------------------------------------------------------
for (const f of ['manifest.webmanifest', 'avisos.json']) {
  try { JSON.parse(leer(f)); } catch (e) { fallos.push(`${f} tiene un error: ${e.message}`); }
}
if (!fallos.length) {
  const siglas = JSON.parse(leer('avisos.json')).siglas;
  if (siglas !== valor('siglas')) avisos.push(`Las siglas de avisos.json (${siglas}) no son las de js/config.js (${valor('siglas')}).`);
}

avisos.forEach(x => console.log(`! ${x}`));
fallos.forEach(x => console.log(`✗ ${x}`));
console.log(fallos.length ? `\n${fallos.length} fallos: no se puede publicar así.` : `✓ Todo en orden: ${codigo.length} ficheros revisados.`);
process.exitCode = fallos.length ? 1 : 0;
