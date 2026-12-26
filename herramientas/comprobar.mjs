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
const tiempo = valor('servicio');
if (!politica.match(/connect-src [^;]*/)?.[0].split(' ').includes(tiempo)) fallos.push(`index.html no permite ${tiempo} (TIEMPO.servicio de js/config.js) en connect-src: no saldría la previsión del tiempo.`);
if (!/^-?\d{1,2}\.\d+, *-?\d{1,3}\.\d+$/.test(valor('punto'))) fallos.push('SEDE.punto, en js/config.js, no son unas coordenadas: no saldría la previsión del tiempo.');
// supabase/ solo está en local: al publicar no se compara.
if (hay('supabase/2_tu_equipo.sql')) {
  const enBase = leer('supabase/2_tu_equipo.sql').match(/v_equipo\s+integer := (\d+)/)?.[1], aqui = config.match(/rffmEquipo: (\d+)/)?.[1];
  if (enBase !== aqui) avisos.push(`SEDE.rffmEquipo de js/config.js (${aqui}) no es el equipo de supabase/2_tu_equipo.sql (${enBase}).`);
}
if (hay('supabase/1_base_de_datos.sql')) {
  const enBase = leer('supabase/1_base_de_datos.sql').match(/canciones_max\(\)[\s\S]*?as \$function\$ select (\d+)/)?.[1], aqui = config.match(/export const MUSICA = \{[\s\S]*?maximo: (\d+)/)?.[1];
  if (enBase !== aqui) avisos.push(`MUSICA.maximo de js/config.js (${aqui}) no es canciones_max() de supabase/1_base_de_datos.sql (${enBase}).`);
}
// Las multas: lo que dice js/normativa.js y lo que admite la base de datos.
{
  const N = await import(`data:text/javascript,${encodeURIComponent(leer('js/normativa.js'))}`);
  const claves = Object.values(N.NORMATIVA).flatMap(Object.keys);
  for (const m of new Set(claves)) if (!N.MOTIVOS[m]) avisos.push(`Al motivo ${m} le falta su nombre en MOTIVOS (js/normativa.js).`);
  if (!N.NORMATIVA[N.SECCION.ejemplo[0]]?.[N.SECCION.ejemplo[1]]) fallos.push('SECCION.ejemplo, en js/normativa.js, no es un motivo de NORMATIVA: «Normativa de multas» no se abriría.');
  if (hay('supabase/1_base_de_datos.sql')) {
    const sql = leer('supabase/1_base_de_datos.sql');
    const enBase = [...sql.match(/create type public\.motivo_sancion as enum \(([^)]*)\)/)[1].matchAll(/'(\w+)'/g), ...sql.matchAll(/^\s*alter type public\.motivo_sancion add value (?:if not exists )?'(\w+)'/gm)].map(m => m[1]);
    for (const m of new Set(claves)) if (!enBase.includes(m)) avisos.push(`El motivo ${m} de js/normativa.js no está en 1_base_de_datos.sql. Si no lo has añadido en Supabase con alter type, no se podrá poner esa multa.`);
    const tope = Number(sql.match(/'sanciones_recargos_check'.*?recargos <= (\d+)/)?.[1]);
    if (tope !== N.MAX_RECARGOS) avisos.push(`MAX_RECARGOS de js/normativa.js (${N.MAX_RECARGOS}) no es el de la base de datos (${tope}).`);
  }
}
for (const [, script] of index.replaceAll('\r\n', '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  const huella = `'sha256-${createHash('sha256').update(script).digest('base64')}'`;
  if (!politica.includes(huella)) fallos.push(`Ha cambiado un <script> de index.html. Pon su huella en script-src: ${huella}`);
}
for (const nombre of ['nombre', 'corto', 'equipo']) {
  if (!index.includes(valor(nombre))) avisos.push(`index.html no lleva «${valor(nombre)}» (CLUB.${nombre} de js/config.js): se vería el nombre antiguo un instante al abrir.`);
}

for (const [, f] of index.matchAll(/rel="modulepreload" href="([^"]+)"/g)) if (!hay(f)) avisos.push(`index.html adelanta ${f}, que no existe.`);

// La vista previa de los enlaces: sin su imagen, saldrían sin nada.
const previa = index.match(/property="og:image" content="([^"]*)"/)?.[1] ?? '', imagenPrevia = previa.match(/^https:\/\/.+?\/(resources\/.+)$/)?.[1];
if (!imagenPrevia) avisos.push('index.html no lleva og:image con su dirección completa: los enlaces compartidos saldrían sin imagen.');
else if (!hay(imagenPrevia)) avisos.push(`Falta ${imagenPrevia}: los enlaces compartidos saldrían sin imagen.`);

// ---- Ficheros JSON --------------------------------------------------------------------------
for (const f of ['manifest.webmanifest', 'avisos.json']) {
  try { JSON.parse(leer(f)); } catch (e) { fallos.push(`${f} tiene un error: ${e.message}`); }
}
if (!fallos.length) {
  const siglas = JSON.parse(leer('avisos.json')).siglas;
  if (siglas !== valor('siglas')) avisos.push(`Las siglas de avisos.json (${siglas}) no son las de js/config.js (${valor('siglas')}).`);
}

// ---- Las plantillas de las imágenes para redes (CARTEL de js/config.js) ------------------------
const cartel = config.match(/export const CARTEL = \{([\s\S]*?)\n\};/)?.[1] ?? '', carpeta = cartel.match(/carpeta: '([^']*)'/)?.[1];
if (carpeta) {
  // Un diseño que falte o tenga un error no sale en la app, pero no impide publicar: se ponen y se quitan ficheros con libertad.
  for (const f of readdirSync(join(RAIZ, carpeta)).filter(x => x.endsWith('.json')).map(x => carpeta + x)) {
    try { JSON.parse(leer(f)); } catch (e) { avisos.push(`${f} tiene un error y no saldrá: ${e.message}`); continue; }
    for (const [, src] of leer(f).matchAll(/"(?:src|gasta)":\s*"([^"]+)"/g)) if (!hay(carpeta + src)) avisos.push(`${f} usa ${src}, que no está en ${carpeta}.`);
    for (const [, e] of leer(f).matchAll(/"efecto":\s*"([^"]+)"/g)) if (!new RegExp(`^    ${e}: \\{ nombre`, 'm').test(cartel)) avisos.push(`${f} usa el efecto ${e}, que no está en CARTEL.efectos.`);
    for (const [, l] of leer(f).matchAll(/"(?:letra|letraDatos)":\s*"([^"]+)"/g)) if (!new RegExp(`^    ${l}: \\{ familia`, 'm').test(cartel)) avisos.push(`${f} pide la letra ${l}, que no está en CARTEL.letras: no saldrá.`);
  }
  for (const [, f] of cartel.matchAll(/fichero: '([^']+)'/g)) if (!hay(f)) fallos.push(`Falta ${f}, una letra de CARTEL.letras.`);
  for (const f of ['onnx.js', 'onnx.wasm', 'personas.onnx', 'figura.onnx', 'toque.onnx', 'silueta.onnx']) if (!hay(`resources/recorte/${f}`)) fallos.push(`Falta resources/recorte/${f}: no se podría quitar el fondo de las fotos.`);
  for (const [, f] of cartel.matchAll(/'(resources\/rivales\/[^']+)'/g)) if (!hay(f)) avisos.push(`Falta ${f}: ese rival saldrá con sus iniciales.`);
}

avisos.forEach(x => console.log(`! ${x}`));
fallos.forEach(x => console.log(`✗ ${x}`));
console.log(fallos.length ? `\n${fallos.length} fallos: no se puede publicar así.` : `✓ Todo en orden: ${codigo.length} ficheros revisados.`);
process.exitCode = fallos.length ? 1 : 0;
