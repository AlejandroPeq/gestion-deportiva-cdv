// La lista de música del vestuario: qué canciones hay, de quién son y cuántas le quedan a cada uno. Sin pintar nada.
// La lista vive en la base de datos (club_canciones). Spotify va detrás: se pasa a mano o, con MUSICA.spotify.activo, la lleva la
// función musica de Supabase. Si Spotify falla, aquí todo sigue igual y la función lo repite más tarde.
import { MUSICA } from './config.js';
import { estado, persona, dueno, hayTabla, tablaLeida, tablaDudosa, alLeer, refrescar, avisar, ponerCancion, editarCancion, quitarCancion, funcionMusica } from './datos.js';
import { sinTildes } from './ui.js';
import { miJugador, porCuenta } from './identidad.js';

export const hay = () => estado.cargado && hayTabla('club_canciones');
// Una lista que no se ha podido leer no es una lista vacía.
/** 'leida', 'leyendo' o 'fallo'. */
export const lectura = () => (tablaLeida('club_canciones') ? 'leida' : estado.sinConexion || tablaDudosa('club_canciones') ? 'fallo' : 'leyendo');
let ultima = lectura();
alLeer(() => { if (lectura() !== ultima) { ultima = lectura(); avisar(); } });
export const releer = refrescar;
export const canciones = () => [...estado.club_canciones].sort((a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? ''));
export const cancion = id => estado.club_canciones.find(c => c.id === id);
/** De quién es, para pintarla. Un gestor que no ha dicho quién es sale sin nombre. */
export const quien = c => persona(dueno(c)) ?? (c.cuenta_id ? { nombre: 'Gestor', apodo: 'un gestor' } : undefined);
/** Un gestor, también mientras se comprueba su sesión al abrir: si no, sus huecos entrarían y saldrían. */
export const gestor = () => estado.esEditor || !!estado.cuenta || estado.comprobando;
/** Los jugadores ponen canciones y los gestores también: a su nombre o, si no han dicho quiénes son, al de su cuenta. */
export const puedoPoner = () => !!miJugador() || gestor();
export const mia = c => { const yo = miJugador() ?? porCuenta(); return yo ? dueno(c) === yo : gestor() && !!c.cuenta_id && c.cuenta_id === (estado.cuenta?.usuario ?? estado.usuario?.id); };
export const mias = () => canciones().filter(mia);
export const quedan = () => Math.max(0, MUSICA.maximo - mias().length);
export const puedoCambiar = c => estado.esEditor || mia(c);
export const porPasar = () => canciones().filter(c => !c.pasada);

const llano = t => sinTildes(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** La misma canción, aunque se escriba con otras tildes o mayúsculas. */
/** `menos`: la que se está corrigiendo. */
export const repetida = (titulo, artista, menos) => estado.club_canciones.find(c => c.id !== menos?.id && llano(c.titulo) === llano(titulo) && llano(c.artista) === llano(artista));
/** El código de la canción en un enlace de Spotify, o null. */
export const codigoDe = enlace => (enlace.match(/^\s*https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/([A-Za-z0-9]{22})(?:[/?#]|\s*$)/) ?? [])[1] ?? null;
/** Dónde escucharla: su enlace o, si no lo tiene, la búsqueda ya hecha. */
export const enlaceDe = c => (c.spotify_id ? `https://open.spotify.com/track/${c.spotify_id}` : `https://open.spotify.com/search/${encodeURIComponent(`${c.titulo} ${c.artista}`)}`);
/** Para pegarla en un mensaje o en unas notas. */
export const comoTexto = lista => lista.map((c, i) => `${i + 1}. ${c.titulo} · ${c.artista}${c.spotify_id ? `\n${enlaceDe(c)}` : ''}`).join('\n');

// ---- La conexión con Spotify --------------------------------------------------------------
/** Cómo está, para los gestores: { conectada, configurada, hasta, fallo, sin_encontrar, sin_llegar }, o null si aún no se sabe. */
export let conexion = null;
let mirando = null;
/** Pone al día Spotify, sin esperar ni molestar: si falla, se repite la próxima vez que alguien abra la lista. */
export async function alDia() {
  if (!MUSICA.spotify.activo || !navigator.onLine) return;
  try { await funcionMusica('sincronizar'); } catch (e) { console.warn('Spotify', e.message); }
  mirar();
}
export const mirar = () => {
  if (!MUSICA.spotify.activo || !estado.esEditor) return;
  mirando ??= funcionMusica('estado').catch(e => ({ conectada: false, configurada: false, fallo: e.message }))
    .then(r => { conexion = r; avisar(); }).finally(() => { mirando = null; });
};
/** Un gestor no espera al siguiente intento. */
export async function reintentar() { conexion = await funcionMusica('reintentar'); avisar(); }
/** Lleva a la página de Spotify donde se da el permiso. Al terminar, vuelve a la app. */
export async function conectar() { location.href = (await funcionMusica('autorizar')).url; }
/** true si las canciones llegan solas a Spotify. */
export const sola = () => MUSICA.spotify.activo && !!conexion?.conectada;

export async function poner(datos) { await ponerCancion(miJugador(), datos); alDia(); }
export async function editar(c, datos) { const fila = await editarCancion(c, datos); alDia(); return fila; }
export async function quitar(c) { await quitarCancion(c, miJugador()); alDia(); }
