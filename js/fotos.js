// Fotos de los partidos. Las suben los gestores desde el partido y se ven ahí y en Partidos > Fotos.
//
// Pueden salir menores, así que la lista solo la reciben los gestores y quien ha dicho quién es, con la
// llave de su móvil: la da fotos_partidos(). Los ficheros están en el almacén `partidos`, con nombres
// imposibles de adivinar. De cada foto hay dos: la grande y `mini`, la de los mosaicos.
import { estado, avisar, pedir, rpc, rpcLlave, quienEs, subirFotoPartido, borrarFotosPartido, urlFotoPartido as url } from './datos.js';
import { FOTOS } from './config.js';
import { miPersona, unido } from './identidad.js';
import { html, icono } from './ui.js';

const COLUMNAS = 'id,partido_id,ruta,mini,ancho,alto,color,created_at';

// ---- Lectura ----------------------------------------------------------------------
let datos = { de: null, fotos: [], error: '' }; // `de`: para quién se leyeron
let ultima = 0, enCurso = null, cambios = 0;
const quien = () => (estado.esEditor ? 'gestor' : (unido() && miPersona()) || null);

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
  try { nuevas = { de: yo, fotos: await rpcLlave('fotos_partidos', quienEs(miPersona())), error: '' }; }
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
/** Fotos de un partido: en el orden elegido por un gestor y, detrás, las subidas después. */
export const fotosDe = partidoId => todas().filter(f => f.partido_id === partidoId);

/** Cuántas fotos más caben en un partido (FOTOS.porPartido). */
export const hueco = partidoId => (FOTOS.porPartido ? Math.max(0, FOTOS.porPartido - fotosDe(partidoId).length) : Infinity);
/** Qué hacer cuando no cabe ninguna más. Si ya había de sobra, eliminar una no basta. */
export function avisoLleno(partidoId) {
  const sobran = fotosDe(partidoId).length - FOTOS.porPartido;
  return sobran > 0 ? `Caben ${FOTOS.porPartido} por partido y este ya tenía más. Se quedan todas, pero para añadir otra hay que eliminar ${sobran + 1}.` : FOTOS.textos.completo;
}
/** Vuelve a leer la lista y espera: puede que otro gestor acabe de subir alguna. */
export async function ponerAlDia() { await enCurso; cargarFotos(true); await enCurso; }

/** La portada del álbum: la primera si alguien las ha ordenado; si no, la primera apaisada, que llena mejor el ancho. */
export const portadaDe = fotos => (fotos[0]?.orden != null ? fotos[0] : fotos.find(f => proporcion(f) >= 1.2) ?? fotos[0]);

// ---- Escritura --------------------------------------------------------------------
const poner = fotos => { cambios++; datos = { ...datos, de: quien(), fotos }; avisar(); };

/** Sube los dos ficheros de una foto ya preparada (js/fotos/preparar.js) y, con sus nombres, hace `apuntar(ficha)`. */
async function subirFicheros(partidoId, f, apuntar) {
  const nombre = `${partidoId}/${crypto.randomUUID()}`, ext = f.grande.type === 'image/webp' ? 'webp' : 'jpg';
  const ruta = `${nombre}.${ext}`, mini = `${nombre}-m.${ext}`;
  try {
    await Promise.all([subirFotoPartido(ruta, f.grande), subirFotoPartido(mini, f.mini)]);
    return await apuntar({ ruta, mini, ancho: f.ancho, alto: f.alto, color: f.color });
  } catch (e) {
    borrarFotosPartido([ruta, mini]).catch(() => {}); // que no queden ficheros sin ficha
    throw e;
  }
}
export async function subirFoto(partidoId, f) {
  const fila = await subirFicheros(partidoId, f, ficha => pedir('partido_fotos', t => t.insert({ partido_id: partidoId, ...ficha }).select(COLUMNAS).single()));
  poner([...todas(), fila]);
}
/** Otra imagen en la misma ficha: conserva su sitio y no avisa a nadie. */
export async function cambiarFoto(f, nueva) {
  const fila = await subirFicheros(f.partido_id, nueva, ficha => pedir('partido_fotos', t => t.update(ficha).eq('id', f.id).select(COLUMNAS).single()));
  poner(todas().map(x => (x.id === f.id ? { ...x, ...fila } : x)));
  borrarFotosPartido([f.ruta, f.mini]).catch(e => console.warn('Foto anterior sin borrar', e));
}
let guardado = Promise.resolve(); // de uno en uno: gana siempre el último orden
/** Guarda el orden de las fotos de un partido. En pantalla cambia al momento; si no se puede guardar, vuelve atrás. */
export function ordenarFotos(partidoId, ids) {
  const puesto = new Map(ids.map((id, i) => [id, i + 1])), fin = f => puesto.get(f.id) ?? Infinity;
  const suyas = fotosDe(partidoId).map(f => ({ ...f, orden: puesto.get(f.id) ?? null })).sort((a, b) => (fin(a) === fin(b) ? 0 : fin(a) - fin(b)));
  poner([...todas().filter(f => f.partido_id !== partidoId), ...suyas]);
  guardado = guardado.catch(() => {}).then(() => rpc('ordenar_fotos', { p_partido: partidoId, p_ids: ids }));
  return guardado.then(() => { cambios++; }, e => { cambios++; ultima = 0; cargarFotos(true); throw e; });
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
    ${estado.esEditor && html`<a class="boton mini" href="#/partido/${partidoId}/fotos">${icono('editar')}Gestionar</a>`}</header>
    ${mosaico(fotos.slice(0, FOTOS.enPartido), Math.max(0, sobran))}</section>`;
}
