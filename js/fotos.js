// Fotos de los partidos. Las suben los gestores desde el partido y se ven ahí y en Partidos > Fotos.
//
// Pueden salir menores, así que la lista solo la reciben los gestores y quien ha dicho quién es, con la
// llave de su móvil: la da fotos_partidos(). Los ficheros están en el almacén `partidos`, con nombres
// imposibles de adivinar. De cada foto hay dos: la grande y `mini`, la de los mosaicos.
import { estado, avisar, pedir, rpcLlave, subirFotoPartido, borrarFotosPartido, urlFotoPartido as url } from './datos.js';
import { FOTOS } from './config.js';
import { miJugador, unido } from './identidad.js';
import { html, icono } from './ui.js';

const COLUMNAS = 'id,partido_id,ruta,mini,ancho,alto,color,created_at';

// ---- Lectura ----------------------------------------------------------------------
let datos = { de: null, fotos: [], error: '' }; // `de`: para quién se leyeron
let ultima = 0, enCurso = null, cambios = 0;
const quien = () => (estado.esEditor ? 'gestor' : (unido() && miJugador()) || null);

/** Pide las fotos si hace falta. Se puede llamar en cada pintado: solo actúa cada minuto. */
export function cargarFotos(ya = false) {
  const yo = quien();
  if (!yo || !estado.cargado || enCurso || (!ya && datos.de === yo && Date.now() - ultima < 60_000)) return;
  ultima = Date.now();
  enCurso = leer(yo).finally(() => { enCurso = null; if (quien() !== yo) cargarFotos(); });
}
async function leer(yo) {
  const antes = cambios;
  let nuevas;
  try { nuevas = { de: yo, fotos: await rpcLlave('fotos_partidos', { p_jugador: miJugador() }), error: '' }; }
  catch (e) { nuevas = { de: yo, fotos: datos.de === yo ? datos.fotos : [], error: e.message }; }
  if (antes !== cambios) { ultima = 0; return; } // se ha subido o borrado alguna mientras: se pide otra vez
  const cambia = JSON.stringify(nuevas) !== JSON.stringify(datos);
  datos = nuevas;
  if (cambia) avisar();
}

/** 'nadie' (falta decir quién es), 'cargando', 'error' o 'listas'. */
export const situacion = () => (!quien() ? 'nadie' : datos.de !== quien() ? 'cargando' : datos.error && !datos.fotos.length ? 'error' : 'listas');
export const errorFotos = () => datos.error;
const todas = () => (datos.de === quien() ? datos.fotos : []);
/** Fotos de un partido, en el orden en que se subieron. */
export const fotosDe = partidoId => todas().filter(f => f.partido_id === partidoId);

// ---- Escritura --------------------------------------------------------------------
const poner = fotos => { cambios++; datos = { ...datos, de: quien(), fotos }; avisar(); };

/** Sube una foto ya preparada (js/fotos/subir.js): { grande, mini, ancho, alto, color }. */
export async function subirFoto(partidoId, f) {
  const nombre = `${partidoId}/${crypto.randomUUID()}`, ext = f.grande.type === 'image/webp' ? 'webp' : 'jpg';
  const ruta = `${nombre}.${ext}`, mini = `${nombre}-m.${ext}`;
  try {
    await Promise.all([subirFotoPartido(ruta, f.grande), subirFotoPartido(mini, f.mini)]);
    const fila = await pedir('partido_fotos', t => t.insert({ partido_id: partidoId, ruta, mini, ancho: f.ancho, alto: f.alto, color: f.color }).select(COLUMNAS).single());
    poner([...todas(), fila]);
  } catch (e) {
    borrarFotosPartido([ruta, mini]).catch(() => {}); // que no queden ficheros sin ficha
    throw e;
  }
}
/** Primero los ficheros: si fallan, la foto sigue en la lista y se puede volver a intentar. */
export async function eliminarFoto(f) {
  await borrarFotosPartido([f.ruta, f.mini]);
  await pedir('partido_fotos', t => t.delete().eq('id', f.id).select('id').single());
  poner(todas().filter(x => x.id !== f.id));
}

// ---- Mosaico ----------------------------------------------------------------------
export const proporcion = f => f.ancho / f.alto;
export const foto = (f, grande = false) => html`<img src="${url(grande ? f.ruta : f.mini)}" alt="" loading="lazy" decoding="async">`;
/** Filas que cuadran solas con la proporción de cada foto. `mas`: cuántas quedan sin enseñar; lo dice la última. */
export const mosaico = (fotos, mas = 0, accionMas = 'ver-foto') => html`<div class="fo-mosaico ${mas > 0 && 'fo-corta'}">${fotos.map((f, i) => {
  const ultima = mas > 0 && i === fotos.length - 1;
  return html`<button type="button" class="fo-foto" data-accion="${ultima ? accionMas : 'ver-foto'}" data-id="${f.id}" data-partido="${f.partido_id}" style="--r:${proporcion(f).toFixed(3)};--c:${f.color}"
    aria-label="${ultima ? `Ver ${mas + 1} fotos más` : 'Ver la foto en grande'}">${foto(f)}${ultima && html`<span class="fo-mas">+${mas}</span>`}</button>`;
})}</div>`;

/** Acciones comunes del partido y de la galería. */
export const accionesFotos = {
  async 'ver-foto'(b) { (await import('./fotos/visor.js')).abrirVisor(b.dataset.partido, b.dataset.id); },
  async 'subir-fotos'(b) { (await import('./fotos/subir.js')).elegirFotos(b.dataset.partido); },
};

/** La sección de fotos dentro de un partido. Sin fotos no ocupa nada. */
export function seccionFotos(partidoId) {
  const fotos = fotosDe(partidoId), sobran = fotos.length - FOTOS.enPartido;
  return fotos.length > 0 && html`<section class="fo-partido"><header class="titulo-seccion"><h2 class="con-contador">Fotos<span class="contador"><b>${fotos.length}</b></span></h2>
    ${estado.esEditor && html`<button type="button" class="boton mini" data-accion="subir-fotos" data-partido="${partidoId}">${icono('mas')}Añadir</button>`}</header>
    ${mosaico(fotos.slice(0, FOTOS.enPartido), Math.max(0, sobran))}</section>`;
}
