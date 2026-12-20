// Estado de la aplicación: caché local + Supabase.
// La app pinta al instante con lo guardado en el móvil y refresca por detrás.
import { SUPABASE_URL, SUPABASE_CLAVE, SUPABASE_JS } from './config.js';
import { temporadaDe } from './calculos.js';
import { diaISO } from './ui.js';

const CLAVE_CACHE = 'cdv:datos:v2';
const PAGINA = 1000; // máximo de filas por respuesta de Supabase
const COLUMNAS = {
  jugadores: 'id,nombre,apodo,dorsal,posicion,fecha_nacimiento,foto_url,activo,posicion_detalle',
  partidos: 'id,temporada,fecha,jornada,rival,local_visitante,competicion,goles_favor,goles_contra,campo,estado,rffm_acta,hora_convocatoria,lugar_convocatoria,rffm_campo,convocatoria_publicada_at',
  sanciones: 'id,jugador_id,partido_id,fecha,contexto,motivo,importe_base,recargos,importe_total,sancion_deportiva,pagada,fecha_pago,observaciones,tecnico_id',
  participaciones: 'id,partido_id,jugador_id,convocado,titular,minutos,goles,asistencias,amarillas,roja,pos_x,pos_y,minuto_entrada,minuto_salida,dorsal,capitan,goles_penalti,origen,disparos,faltas,fueras_juego,disparos_fuera,corners,saques_puerta',
  // Datos de la RFFM (los escribe la sincronización semanal, ver supabase/03_sincronizacion_rffm.sql)
  configuracion: 'id,activa,rffm_grupo,rffm_equipo,temporada,equipo,competicion,grupo,escudo_url,jornada_actual,sincronizado_at',
  clasificacion: 'id,temporada,rffm_grupo,jornada,posicion,rffm_equipo,equipo,escudo_url,pj,pg,pe,pp,gf,gc,puntos,puntos_sancion,racha,actualizado_at',
  goleadores: 'id,temporada,rffm_equipo,rffm_jugador,jugador_id,nombre,partidos,goles,goles_penalti',
  cuerpo_tecnico: 'id,rffm_equipo,rffm_codigo,cargo,funcion,nombre,orden,apodo,foto_url,funcion_manual,activo',
  // Quién del cuerpo técnico figura en cada acta (supabase/10_tecnicos_partido.sql)
  tecnicos_partido: 'id,partido_id,rffm_tecnico,nombre,funcion,detalle,amarillas,roja',
  // Todos los partidos del grupo, para la pestaña Jornadas (supabase/25_jornadas_liga.sql)
  partidos_liga: 'id,temporada,jornada,fecha,hora,rffm_local,local,rffm_visitante,visitante,goles_local,goles_visitante,rffm_acta,origen',
  // Campos con dirección (supabase/06_campos_escudos.sql)
  campos: 'rffm_codigo,nombre,direccion,localidad,codigo_postal,latitud,longitud',
  // Bajas de jugadores (supabase/08_bajas.sql). Solo las ven los editores.
  bajas: 'id,jugador_id,motivo,desde,hasta,nota',
  // Quién ha leído cada convocatoria (supabase/14_lecturas_convocatoria.sql)
  convocatoria_lecturas: 'partido_id,jugador_id,leida_at',
};
// Clave de cada tabla (las de la RFFM sin id usan el código de la RFFM).
const CLAVE = { campos: 'rffm_codigo', convocatoria_lecturas: 'partido_id' };
const clave = t => CLAVE[t] ?? 'id';
const TABLAS = Object.keys(COLUMNAS);
// Columnas que añaden los SQL nuevos. Si alguno aún no se ha ejecutado, se prueba
// quitando las más recientes, de una en una, hasta llegar a las de siempre.
const RESERVA = {
  jugadores: [COLUMNAS.jugadores.replace(/,posicion_detalle$/, '')], // sin 09
  partidos: [
    COLUMNAS.partidos.replace(/,convocatoria_publicada_at$/, ''), // sin 12
    COLUMNAS.partidos.replace(/,rffm_campo.*$/, ''),          // sin 06
    COLUMNAS.partidos.replace(/,hora_convocatoria.*$/, ''),   // sin 05
    COLUMNAS.partidos.replace(/,rffm_acta.*$/, ''),           // sin 03
  ],
  sanciones: [COLUMNAS.sanciones.replace(/,tecnico_id$/, '')], // sin 18
  participaciones: [COLUMNAS.participaciones.replace(/,disparos_fuera.*$/, ''), // sin 21
    COLUMNAS.participaciones.replace(/,disparos.*$/, ''), // sin 20
    COLUMNAS.participaciones.replace(/,minuto_entrada.*$/, '')],
  cuerpo_tecnico: [COLUMNAS.cuerpo_tecnico.replace(/,apodo.*$/, '')], // sin 11
  tecnicos_partido: [COLUMNAS.tecnicos_partido.replace(/,amarillas,roja$/, '')], // sin 24
};
// Si aún no se ha ejecutado el SQL de la RFFM, la app funciona igual sin ellas.
const OPCIONALES = new Set(['configuracion', 'clasificacion', 'goleadores', 'cuerpo_tecnico', 'tecnicos_partido', 'partidos_liga', 'campos', 'bajas', 'convocatoria_lecturas']);
// Tablas opcionales que no estaban en la última lectura (su SQL aún no se ha ejecutado).
const faltan = new Set();
export const hayTabla = t => !faltan.has(t);

export const estado = {
  jugadores: [], partidos: [], sanciones: [], participaciones: [],
  configuracion: [], clasificacion: [], goleadores: [], cuerpo_tecnico: [], tecnicos_partido: [], partidos_liga: [], campos: [], bajas: [], convocatoria_lecturas: [],
  cargado: false, sinConexion: false, actualizado: null,
  usuario: null, esEditor: false,
  temporada: temporadaDe(diaISO()),
};

const oyentes = new Set();
export const alCambiar = f => oyentes.add(f);
export const avisar = () => oyentes.forEach(f => f());

// Entrenamientos (js/entrenos/datos.js): solo para editores. Se recuerda si este móvil los tiene
// guardados para poder abrirlos sin conexión, y se borran al salir o al dejar de ser editor.
const PRIVADOS = 'cdv:entrenos:v1';
export function entrenosPrivados(hay) {
  try {
    if (hay === undefined) return localStorage.getItem(PRIVADOS) !== null;
    if (!hay) localStorage.removeItem(PRIVADOS);
  } catch { return false; }
  return hay;
}

export const jugador = id => estado.jugadores.find(j => j.id === id);
export const partido = id => estado.partidos.find(p => p.id === id);
export function elegirTemporada(t) { estado.temporada = t; avisar(); }
/** true si la base de datos ya tiene esa columna (los SQL nuevos pueden no estar ejecutados aún). */
export const hayColumna = (tabla, columna) => COLUMNAS[tabla].split(',').includes(columna);
/** Equipo y grupo de la RFFM que sigue la app (fila activa de `configuracion`). */
export const config = () => estado.configuracion.find(c => c.activa) ?? null;
/** Campo de la RFFM de un partido (06_campos_escudos.sql). */
export const campoRffm = cod => cod == null ? null : estado.campos.find(c => c.rffm_codigo === cod) ?? null;

// ---- Caché ------------------------------------------------------------------
function guardarCache() {
  try {
    const c = { actualizado: estado.actualizado };
    TABLAS.forEach(t => { c[t] = estado[t]; });
    localStorage.setItem(CLAVE_CACHE, JSON.stringify(c));
  } catch { /* sin espacio o modo privado: la app funciona igual, sin caché */ }
}
export function leerCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE_CACHE));
    if (!c || !TABLAS.every(t => Array.isArray(c[t]))) return;
    TABLAS.forEach(t => { estado[t] = c[t]; });
    estado.actualizado = c.actualizado;
    estado.cargado = true;
  } catch { /* caché ilegible: se ignora */ }
}

// ---- Cliente ----------------------------------------------------------------
let cliente;
let fallos = 0;
async function supabase() {
  if (cliente) return cliente;
  let modulo;
  // El navegador puede recordar un import fallido; al reintentar se cambia la URL.
  try { modulo = await import(SUPABASE_JS + (fallos ? `?r=${fallos}` : '')); } catch (e) { fallos++; throw e; }
  if (cliente) return cliente;
  cliente = modulo.createClient(SUPABASE_URL, SUPABASE_CLAVE);
  cliente.auth.onAuthStateChange((_, sesion) => {
    const usuario = sesion?.user ?? null;
    if (usuario?.id === estado.usuario?.id) return;
    estado.usuario = usuario;
    // Fuera del callback: dentro no se pueden hacer llamadas al cliente.
    setTimeout(async () => {
      await comprobarEditor();
      if (!usuario) return;
      // La foto puede haberse cambiado desde otro dispositivo.
      const { data } = await cliente.auth.getUser().catch(() => ({}));
      if (data?.user && data.user.id === estado.usuario?.id) ponerUsuario(data.user);
    });
  });
  return cliente;
}

async function comprobarEditor() {
  const antes = estado.esEditor;
  if (estado.usuario) {
    const { data, error } = await cliente.rpc('es_editor');
    if (!error) estado.esEditor = data === true;
    if (!error && !estado.esEditor) entrenosPrivados(false);
  } else estado.esEditor = false;
  if (!estado.esEditor) estado.bajas = []; // datos privados: fuera en cuanto no hay editor
  avisar();
  // Al entrar un editor se vuelve a leer: hay tablas (bajas) que solo él puede ver.
  if (estado.esEditor && !antes) refrescar();
}

const esDeRed = t => /fetch|network|load failed|import/i.test(t);
function traducir(e, tabla) {
  const t = `${e.message ?? ''} ${e.details ?? ''}`;
  if (esDeRed(t)) return 'No hay conexión. Inténtalo de nuevo cuando la recuperes.';
  if (e.code === '23505' && tabla === 'jugadores') return 'Ese dorsal ya lo tiene otro jugador activo.';
  if (e.code === '23503' && tabla === 'jugadores') return 'Tiene multas o partidos registrados y no se puede eliminar. Dale de baja en su lugar.';
  if (e.code === '23503') return 'Tiene multas o una convocatoria asociadas. Quítalas antes de eliminarlo.';
  if (/JWT/.test(t) || e.code === 'PGRST301') return 'Tu sesión ha caducado. Vuelve a entrar.';
  if (e.code === '42501' || e.code === 'PGRST116') return 'No se ha guardado: tu usuario no tiene permiso de edición o el registro ya no existe.';
  if (e.code === '22P02' && tabla === 'bajas') return 'Para usar ese motivo falta ejecutar 19_motivos_baja.sql en Supabase.';
  if (e.code === 'PGRST204' && tabla === 'participaciones') return 'Falta ejecutar 20_estadisticas_partido.sql y 21_mas_estadisticas.sql en Supabase.';
  if (e.code === '23514') return 'Hay algún dato que no es válido. Revísalo.';
  return `No se ha podido guardar (${e.message || e.code || 'error desconocido'}).`;
}
export async function pedir(tabla, consulta) {
  let r;
  try { r = await consulta((await supabase()).from(tabla)); } catch (e) { r = { error: e }; }
  if (r.error) throw new Error(traducir(r.error, tabla));
  return r.data;
}

/** Llama a una función de la base de datos. */
export async function rpc(nombre, args) {
  let r;
  try { r = await (await supabase()).rpc(nombre, args); } catch (e) { r = { error: e }; }
  if (r.error) throw new Error(traducir(r.error));
  return r.data;
}

// ---- Lectura ----------------------------------------------------------------
async function leerTabla(sb, tabla) {
  const filas = [];
  for (;;) {
    const { data, error } = await sb.from(tabla).select(COLUMNAS[tabla]).order(clave(tabla)).range(filas.length, filas.length + PAGINA - 1);
    if (error?.code === '42703' && RESERVA[tabla]?.length) {
      COLUMNAS[tabla] = RESERVA[tabla].shift(); // columna inexistente: se repite sin las más nuevas
      return leerTabla(sb, tabla);
    }
    if (error) throw error;
    filas.push(...data);
    if (data.length < PAGINA) return filas;
  }
}
const huella = () => JSON.stringify(TABLAS.map(t => [...estado[t]].sort((a, b) => (a[clave(t)] < b[clave(t)] ? -1 : 1))));

let enCurso = null;
let escrituras = 0;
let ultima = 0;
async function leerTodo() {
  try {
    // Sin red se avisa al momento, sin esperar a los reintentos del cliente.
    if (!navigator.onLine) throw new Error('sin red');
    const sb = await supabase();
    let antes, tablas;
    // Si se guarda algo mientras se lee, lo leído puede estar anticuado: se repite.
    do {
      antes = escrituras;
      tablas = await Promise.all(TABLAS.map(t => leerTabla(sb, t).then(f => { faltan.delete(t); return f; }).catch(e => {
        if (OPCIONALES.has(t)) { faltan.add(t); return []; }
        throw e;
      })));
    } while (antes !== escrituras);
    const previa = huella();
    const estabaBien = estado.cargado && !estado.sinConexion;
    TABLAS.forEach((t, i) => { estado[t] = tablas[i]; });
    ultima = Date.now();
    Object.assign(estado, { cargado: true, sinConexion: false, actualizado: ultima });
    guardarCache();
    if (!estabaBien || previa !== huella()) avisar();
  } catch (e) {
    console.warn('No se han podido cargar los datos', e);
    estado.sinConexion = true;
    avisar();
  }
}
export const refrescar = () => enCurso ??= leerTodo().finally(() => { enCurso = null; });
export const refrescarSiToca = () => { if (Date.now() - ultima > 60_000) refrescar(); };

// ---- Escritura --------------------------------------------------------------
function aplicar(tabla, filas, borradas = []) {
  escrituras++;
  const porId = new Map(estado[tabla].map(f => [f.id, f]));
  filas.forEach(f => porId.set(f.id, f));
  borradas.forEach(id => porId.delete(id));
  estado[tabla] = [...porId.values()];
  guardarCache();
  avisar();
}

/** Crea (sin id) o modifica (con id) una fila. Solo se envían los campos dados. */
export async function guardar(tabla, { id, ...campos }) {
  const fila = await pedir(tabla, t => (id ? t.update(campos).eq('id', id) : t.insert(campos)).select(COLUMNAS[tabla]).single());
  aplicar(tabla, [fila]);
  return fila;
}

export async function eliminar(tabla, id) {
  // Sin permiso la base de datos no da error, simplemente no borra nada: por eso single().
  await pedir(tabla, t => t.delete().eq('id', id).select('id').single());
  aplicar(tabla, [], [id]);
}

/** Suma un recargo a varias multas. La condición evita duplicarlo si otro editor ya lo aplicó. */
export async function recargar(multas) {
  let hechas = 0;
  for (const n of [1, 0]) {
    const ids = multas.filter(s => s.recargos === n).map(s => s.id);
    if (!ids.length) continue;
    const filas = await pedir('sanciones', t => t.update({ recargos: n + 1 })
      .in('id', ids).eq('recargos', n).eq('pagada', false).select(COLUMNAS.sanciones));
    aplicar('sanciones', filas);
    hechas += filas.length;
  }
  return hechas;
}

export async function guardarConvocatoria(filas, quitar) {
  if (quitar.length) {
    const fuera = await pedir('participaciones', t => t.delete().in('id', quitar).select('id'));
    if (!fuera.length) throw new Error(traducir({ code: '42501' }));
    aplicar('participaciones', [], quitar);
  }
  if (filas.length) {
    aplicar('participaciones', await pedir('participaciones', t => t
      .upsert(filas, { onConflict: 'partido_id,jugador_id' }).select(COLUMNAS.participaciones)));
  }
}

/** El jugador confirma que ha leído la convocatoria publicada (14_lecturas_convocatoria.sql). */
export async function confirmarLectura(partidoId, jugadorId) {
  const leida_at = await rpc('confirmar_convocatoria', { p_jugador: jugadorId, p_partido: partidoId });
  ponerLectura(partidoId, jugadorId, { partido_id: partidoId, jugador_id: jugadorId, leida_at });
}
/** El propio jugador deshace una confirmación hecha por error (16_desmarcar_lectura.sql). */
export async function desmarcarLectura(partidoId, jugadorId) {
  await rpc('desmarcar_convocatoria', { p_jugador: jugadorId, p_partido: partidoId });
  ponerLectura(partidoId, jugadorId, null);
}
/** Un gestor borra una lectura que no es buena (alguien confirmó por otro). */
export async function anularLectura(partidoId, jugadorId) {
  await pedir('convocatoria_lecturas', t => t.delete().eq('partido_id', partidoId).eq('jugador_id', jugadorId).select('jugador_id').single());
  ponerLectura(partidoId, jugadorId, null);
}
function ponerLectura(partidoId, jugadorId, fila) {
  escrituras++;
  estado.convocatoria_lecturas = estado.convocatoria_lecturas
    .filter(l => l.partido_id !== partidoId || l.jugador_id !== jugadorId).concat(fila ? [fila] : []);
  guardarCache();
  avisar();
}

// ---- Sesión -----------------------------------------------------------------
export async function entrar(email, password) {
  let r;
  try { r = await (await supabase()).auth.signInWithPassword({ email, password }); } catch (e) { r = { error: e }; }
  const { error } = r;
  if (error) {
    if (error.code === 'invalid_credentials') throw new Error('El email o la contraseña no son correctos.');
    if (error.code === 'email_not_confirmed') throw new Error('Falta confirmar tu email en Supabase.');
    if (error.status === 429) throw new Error('Demasiados intentos. Espera un momento.');
    throw new Error(esDeRed(error.message) ? 'No hay conexión.' : `No se ha podido entrar (${error.message}).`);
  }
  estado.usuario = r.data.user;
  await comprobarEditor();
}
/** Cambia la contraseña de quien tiene la sesión abierta. Antes comprueba la actual. */
export async function cambiarClave(actual, nueva) {
  const { email } = estado.usuario;
  try { await entrar(email, actual); }
  catch (e) { throw /no son correctos/.test(e.message) ? new Error('La contraseña actual no es correcta.') : e; }
  let error;
  try { ({ error } = await (await supabase()).auth.updateUser({ password: nueva })); } catch (e) { error = e; }
  if (!error) return;
  if (error.code === 'same_password') throw new Error('La contraseña nueva tiene que ser distinta de la actual.');
  if (error.code === 'weak_password') throw new Error('Esa contraseña es demasiado débil. Prueba con una más larga.');
  if (error.status === 429) throw new Error('Demasiados intentos. Espera un momento.');
  throw new Error(esDeRed(error.message) ? 'No hay conexión.' : `No se ha podido cambiar (${error.message}).`);
}
// ---- Foto de perfil (bucket `avatares`, ver supabase/07_avatares.sql) ---------
// El fichero se llama como el usuario; en sus metadatos queda cuándo se cambió,
// que sirve para saber si hay foto y para no mostrar una copia antigua.
const BUCKET = 'avatares';
function ponerUsuario(u) {
  const antes = fotoPerfil();
  estado.usuario = u;
  if (antes !== fotoPerfil()) avisar();
}
/** Dirección de la foto de quien tiene la sesión abierta, o '' si no tiene. */
export function fotoPerfil() {
  const u = estado.usuario, v = u?.user_metadata?.avatar;
  return v ? `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${u.id}?v=${encodeURIComponent(v)}` : '';
}
const subir = (b, id, blob) => b.upload(id, blob, { upsert: true, contentType: blob.type, cacheControl: '31536000' });
async function almacen(bucket, sql, operacion) {
  let error;
  try { ({ error } = await operacion((await supabase()).storage.from(bucket))); } catch (e) { error = e; }
  if (error) falloFoto(error, sql);
}
function falloFoto(error, sql) {
  const t = error.message ?? '';
  if (/bucket not found/i.test(t)) throw new Error(`Falta activar las fotos en Supabase (${sql}).`);
  if (/row-level security|unauthorized/i.test(t)) throw new Error('Tu usuario no tiene permiso para cambiar la foto.');
  if (/jwt|session/i.test(t)) throw new Error('Tu sesión ha caducado. Vuelve a entrar.');
  throw new Error(esDeRed(t) ? 'No hay conexión.' : `No se ha podido cambiar la foto (${t}).`);
}
async function cambiarFoto(operacion, avatar) {
  await almacen(BUCKET, '07_avatares.sql', b => operacion(b, estado.usuario.id));
  let r;
  try { r = await (await supabase()).auth.updateUser({ data: { avatar } }); } catch (e) { r = { error: e }; }
  if (r.error) falloFoto(r.error);
  ponerUsuario(r.data.user);
}
export const guardarFoto = blob => cambiarFoto((b, id) => subir(b, id, blob), Date.now());
export const quitarFoto = () => cambiarFoto((b, id) => b.remove([id]), null);

// ---- Fotos de los jugadores (bucket `jugadores`, ver supabase/09_plantilla.sql) -
const FOTOS = 'jugadores';
/** Al eliminar a un jugador: borra su foto del almacén, que es público. */
export const borrarFotoJugador = id => almacen(FOTOS, '09_plantilla.sql', b => b.remove([id]));
/** Sube la foto, o la quita si `blob` es null, y la anota en su ficha. */
export async function fotoJugador(id, blob) {
  await almacen(FOTOS, '09_plantilla.sql', b => (blob ? subir(b, id, blob) : b.remove([id])));
  await guardar('jugadores', { id, foto_url: blob ? `${SUPABASE_URL}/storage/v1/object/public/${FOTOS}/${id}?v=${Date.now()}` : null });
}
/** Igual para el cuerpo técnico: mismo bucket, en la carpeta tecnicos/ (supabase/11_cuerpo_tecnico_editable.sql). */
export async function fotoTecnico(id, blob) {
  const ruta = `tecnicos/${id}`;
  await almacen(FOTOS, '09_plantilla.sql', b => (blob ? subir(b, ruta, blob) : b.remove([ruta])));
  await guardar('cuerpo_tecnico', { id, foto_url: blob ? `${SUPABASE_URL}/storage/v1/object/public/${FOTOS}/${ruta}?v=${Date.now()}` : null });
}

export async function salir() {
  await (await supabase()).auth.signOut({ scope: 'local' });
  estado.usuario = null;
  estado.esEditor = false;
  entrenosPrivados(false);
  avisar();
}
