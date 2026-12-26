// Estado de la aplicación: caché local + Supabase.
// La app pinta al instante con lo guardado en el móvil y refresca por detrás.
import { SUPABASE_URL, SUPABASE_CLAVE } from './config.js';
import { temporadaDe, comoTecnico } from './calculos.js';
import { diaISO } from './ui.js';

const CLAVE_CACHE = 'cdv:datos:v2';
const PAGINA = 1000; // máximo de filas por respuesta de Supabase
const COLUMNAS = {
  jugadores: 'id,nombre,apodo,dorsal,posicion,fecha_nacimiento,foto_url,activo,posicion_detalle,juvenil',
  partidos: 'id,temporada,fecha,jornada,rival,local_visitante,competicion,goles_favor,goles_contra,campo,estado,rffm_acta,hora_convocatoria,lugar_convocatoria,rffm_rival,rffm_campo,convocatoria_publicada_at,indumentaria,campo_manual,direccion_manual,fecha_manual,fecha_rffm',
  // quedadas, recargos_debidos y no_convocable los calcula la base de datos: el plazo de pago.
  sanciones: 'id,jugador_id,partido_id,fecha,contexto,motivo,importe_base,recargos,importe_total,sancion_deportiva,pagada,fecha_pago,observaciones,tecnico_id,entrenamiento_id,de_lista,quedadas,recargos_debidos,no_convocable',
  participaciones: 'id,partido_id,jugador_id,convocado,titular,minutos,goles,asistencias,amarillas,roja,pos_x,pos_y,minuto_entrada,minuto_salida,dorsal,capitan,goles_penalti,origen,disparos,faltas,fueras_juego,disparos_fuera,corners,saques_puerta',
  // Datos de la RFFM (los escribe la sincronización semanal, ver supabase/1_base_de_datos.sql)
  configuracion: 'id,activa,rffm_grupo,rffm_equipo,temporada,equipo,competicion,grupo,escudo_url,jornada_actual,sincronizado_at,avisos_novedades,quedadas_para_pagar,quedadas_entre_recargos',
  clasificacion: 'id,temporada,rffm_grupo,jornada,posicion,rffm_equipo,equipo,escudo_url,pj,pg,pe,pp,gf,gc,puntos,puntos_sancion,racha,actualizado_at',
  goleadores: 'id,temporada,rffm_equipo,rffm_jugador,jugador_id,nombre,partidos,goles,goles_penalti',
  cuerpo_tecnico: 'id,rffm_equipo,rffm_codigo,cargo,funcion,nombre,orden,apodo,foto_url,funcion_manual,activo',
  // Quién del cuerpo técnico figura en cada acta
  tecnicos_partido: 'id,partido_id,rffm_tecnico,nombre,funcion,detalle,amarillas,roja',
  // Todos los partidos del grupo, para la pestaña Jornadas
  partidos_liga: 'id,temporada,jornada,fecha,hora,rffm_local,local,rffm_visitante,visitante,goles_local,goles_visitante,rffm_acta,origen',
  // Campos con dirección
  campos: 'rffm_codigo,nombre,direccion,localidad,codigo_postal,latitud,longitud',
  // Bajas de jugadores. Solo las ven los editores.
  bajas: 'id,jugador_id,motivo,desde,hasta,nota',
  // Quién ha leído cada convocatoria
  convocatoria_lecturas: 'partido_id,jugador_id,leida_at',
  // Comidas, cenas y otros eventos
  eventos: 'id,titulo,tipo,fecha,lugar,direccion,descripcion,precio,bote,acompanantes_max,limite,tecnicos,platos_cerrados,cancelado,publicado_at,created_at',
  evento_opciones: 'id,evento_id,clase,orden,titulo,descripcion,precio,lugar,direccion,platos,fecha,elegida',
  evento_votos: 'id,evento_id,opcion_id,jugador_id,votado_at',
  evento_asistencia: 'id,evento_id,jugador_id,estado,acompanantes,platos,pagado,respondido_at',
  evento_invitados: 'id,evento_id,cargo,nombre,de_jugador,tecnico_id,platos,paga,pagado,created_at', 
  // Quién está ya elegido en un móvil (un jugador o alguien del cuerpo técnico) y cuándo puso su PIN
  jugador_moviles: 'jugador_id,tecnico_id,reclamado_at,pin_at',
  // Quién entra con su usuario de gestor: solo quién es, sin su correo
  editores: 'jugador_id,tecnico_id,vinculado_at',
  // Quién puede ir a cada partido. Solo lo leen los editores; cada jugador, lo suyo (js/disponibilidad.js).
  disponibilidad: 'id,partido_id,jugador_id,estado,nota,por_gestor,respondido_at',
  // La lista de los convocados el día del partido (js/lista.js). Solo la ven los editores.
  // El minuto de cada gol, nuestro y del rival, de las actas
  goles_partido: 'id,partido_id,a_favor,orden,minuto,jugador_id,tipo',
  partido_asistencia: 'id,partido_id,jugador_id,tecnico_id,estado,motivo,tarde',
  // El partido en directo: su reloj y cada suceso con su minuto (js/directo.js)
  partido_directo: 'partido_id,inicio_1,fin_1,inicio_2,fin_2,parte',
  partido_sucesos: 'id,partido_id,tipo,parte,minuto,jugador_id,otro_id,cuando',
  // Cuotas
  cuotas: 'id,concepto,importe,fecha',
  cuota_pagos: 'id,cuota_id,jugador_id,importe,pagado,fecha_pago',
  // Quién ha felicitado a quién por su cumpleaños
  felicitaciones: 'id,jugador_id,de_jugador,de_tecnico,anio,created_at',
  // Ropa del club e ideas de la plantilla
  ropa_pedidos: 'id,nombre,temporada,abierto,cierra,created_at',
  ropa_prendas: 'id,pedido_id,nombre,tipo,parte,para,incluida,precio,dorsal,orden',
  ropa_tallas: 'jugador_id,superior,inferior,calzado,nombre_espalda,updated_at',
  ropa_entregas: 'id,prenda_id,jugador_id,talla,cantidad,estado,encargada_el,recibida_el,entregada_el,nota',
  club_ideas: 'id,titulo,detalle,tema,jugador_id,tecnico_id,estado,created_at',
  club_votos: 'idea_id,jugador_id,tecnico_id,created_at',
  // La lista de música del vestuario (js/musica.js)
  club_canciones: 'id,jugador_id,tecnico_id,cuenta_id,titulo,artista,spotify_id,pasada,created_at',
  ropa_precios: 'tipo,precio',
  ropa_personales: 'id,jugador_id,estado,nota,importe,cuota_id,created_at,encargado_el,recibido_el,entregado_el',
  ropa_personal_lineas: 'id,personal_id,tipo,nombre,talla,cantidad,dorsal,precio',
};
// Clave de cada tabla (las de la RFFM sin id usan el código de la RFFM).
const CLAVE = { campos: 'rffm_codigo', convocatoria_lecturas: 'partido_id', jugador_moviles: 'reclamado_at', editores: 'vinculado_at', ropa_tallas: 'jugador_id', club_votos: 'idea_id', ropa_precios: 'tipo', partido_directo: 'partido_id' };
const clave = t => CLAVE[t] ?? 'id';
// Datos privados: solo los leen los gestores, y a los demás ni se les piden.
const DE_GESTORES = new Set(['bajas', 'disponibilidad', 'partido_asistencia']);
const TABLAS = Object.keys(COLUMNAS);
// Sin las básicas (jugadores, partidos, sanciones y participaciones) no hay app. Las demás pueden faltar: la parte
// de la app que las usa se queda vacía, y el resto funciona igual.
const BASICAS = new Set(['jugadores', 'partidos', 'sanciones', 'participaciones']);
// Las que no estaban en la última lectura, o que no se dejan leer a quien no es gestor.
const faltan = new Set();
// Las que existen pero no se han podido leer (un corte de red, el servidor ocupado): se conserva lo que había.
const dudosas = new Set();
/** Códigos que dicen que la tabla o una columna no existe, o que es privada. Cualquier otro fallo es pasajero. */
const NO_ESTA = new Set(['42P01', 'PGRST205', '42703', '42501']);
export const hayTabla = t => !faltan.has(t);
/** true si en esta visita ya se ha leído esa tabla, así que seguro que existe. */
export const tablaLeida = t => ultima > 0 && !faltan.has(t) && !dudosas.has(t);
/** true si la última vez no se ha podido leer. */
export const tablaDudosa = t => dudosas.has(t);

export const estado = {
  ...Object.fromEntries(TABLAS.map(t => [t, []])), // una lista de filas por tabla: estado.jugadores, estado.partidos...
  cargado: false, sinConexion: false, actualizado: null,
  usuario: null, esEditor: false,
  cuenta: null, // con sesión de gestor: { usuario, persona, superusuario }. persona: quién es en el equipo, o null si aún no lo ha dicho
  comprobando: false, // hay una sesión guardada y aún no se sabe de quién es
  temporada: temporadaDe(diaISO()),
};

// Quién es la cuenta de gestor de esta sesión. Se recuerda para saberlo desde el primer momento, antes de que responda el servidor.
const CUENTA = 'cdv:cuenta';
try { if (Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k))) { estado.cuenta = JSON.parse(localStorage.getItem(CUENTA)); estado.comprobando = !estado.cuenta; } } catch { /* sin almacenamiento */ }
function ponerCuenta(c) {
  if (JSON.stringify(c) === JSON.stringify(estado.cuenta)) return;
  estado.cuenta = c;
  try { c ? localStorage.setItem(CUENTA, JSON.stringify(c)) : localStorage.removeItem(CUENTA); } catch { /* solo dura esta visita */ }
  avisar();
}
const deCuenta = d => ({ usuario: estado.usuario.id, persona: dueno(d), superusuario: d.superusuario === true });

const oyentes = new Set();
export const alCambiar = f => oyentes.add(f);
export const avisar = () => oyentes.forEach(f => f());
/** Como alCambiar, pero tras cada lectura buena, aunque no traiga nada nuevo: entonces ya se sabe qué dice hoy la base de datos. */
const lectores = new Set();
export const alLeer = f => lectores.add(f);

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
// Quien usa un móvil es un jugador (su id, un uuid) o alguien del cuerpo técnico ('t12': una t y su número).
export const esTecnico = id => /^t\d+$/.test(id ?? '');
/** Un jugador o alguien del cuerpo técnico, por ese id. */
export const persona = id => (esTecnico(id) ? comoTecnico(estado.cuerpo_tecnico.find(m => `t${m.id}` === id)) : jugador(id));
/** De quién es una fila que puede ser de unos o de otros; null si de nadie. */
export const dueno = f => f.jugador_id ?? (f.tecnico_id != null ? `t${f.tecnico_id}` : null);
/** Quién es, para las funciones de la base de datos y para las columnas de una tabla. */
export const quienEs = id => (esTecnico(id) ? { p_tecnico: Number(id.slice(1)) } : { p_jugador: id });
const columnaDe = id => (esTecnico(id) ? ['tecnico_id', Number(id.slice(1))] : ['jugador_id', id]);
const deQuien = id => ({ jugador_id: null, tecnico_id: null, [columnaDe(id)[0]]: columnaDe(id)[1] });
/** false si a la base de datos le falta lo necesario para que el cuerpo técnico diga quién es. */
export const hayTecnicos = () => tablaLeida('jugador_moviles') && COLUMNAS.jugador_moviles.includes('tecnico_id');
export const partido = id => estado.partidos.find(p => p.id === id);
export function elegirTemporada(t) { estado.temporada = t; avisar(); }
/** Equipo y grupo de la RFFM que sigue la app (fila activa de `configuracion`). */
export const config = () => estado.configuracion.find(c => c.activa) ?? null;
/** Campo de la RFFM de un partido. */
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
    // Las tablas que ha añadido una versión nueva aún no están en lo guardado: se empieza con ellas vacías.
    if (!c || !TABLAS.every(t => Array.isArray(c[t]) || !BASICAS.has(t))) return;
    TABLAS.forEach(t => { estado[t] = c[t] ?? []; });
    estado.actualizado = c.actualizado;
    estado.cargado = true;
  } catch { /* caché ilegible: se ignora */ }
}

// ---- Cliente ----------------------------------------------------------------
let cliente;
let fallos = 0;
/** El cliente de Supabase, para el tiempo real (js/directo/canal.js). Lo demás va con pedir() y rpc(). */
export const conexion = () => supabase();
async function supabase() {
  if (cliente) return cliente;
  let modulo;
  // El navegador puede recordar un import fallido; al reintentar se cambia la URL.
  try { modulo = await import(`./vendor/supabase.js${fallos ? `?r=${fallos}` : ''}`); } catch (e) { fallos++; throw e; }
  if (cliente) return cliente;
  cliente = modulo.createClient(SUPABASE_URL, SUPABASE_CLAVE);
  cliente.auth.onAuthStateChange((_, sesion) => {
    const usuario = sesion?.user ?? null;
    if (!usuario && estado.comprobando) { estado.comprobando = false; setTimeout(avisar); } // la sesión guardada ya no vale
    if (estado.cuenta && estado.cuenta.usuario !== usuario?.id) setTimeout(() => { if (estado.cuenta?.usuario !== estado.usuario?.id) ponerCuenta(null); });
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

let porComprobar = false; // no se ha podido preguntar si es gestor (sin red): se repite al volver
async function comprobarEditor() {
  const antes = estado.esEditor;
  if (estado.usuario) {
    const quien = estado.usuario.id;
    let { data, error } = await cliente.rpc('mi_cuenta'), cuenta = !error && data;
    // Una base de datos sin las cuentas unidas: los gestores siguen con la llave del móvil, como los demás.
    if (error?.code === 'PGRST202') ({ data, error } = await cliente.rpc('es_editor'));
    if (quien !== estado.usuario?.id) return; // ha salido mientras tanto
    porComprobar = !!error;
    if (!error) {
      estado.comprobando = false;
      estado.esEditor = !!data;
      ponerCuenta(cuenta ? deCuenta(cuenta) : null);
    }
    if (!error && !estado.esEditor) entrenosPrivados(false);
  } else estado.esEditor = false;
  if (!estado.esEditor) DE_GESTORES.forEach(t => { estado[t] = []; }); // datos privados: fuera en cuanto no hay editor
  avisar();
  // Al entrar un editor se vuelve a leer: hay tablas (bajas) que solo él puede ver.
  // Si hay una lectura a medias, se hizo sin permiso: se espera a que acabe y se repite.
  if (estado.esEditor && !antes) (enCurso ?? Promise.resolve()).then(refrescar);
}

// Solo los fallos de la red; un error de la base de datos puede llevar «importe» y no es falta de conexión.
const esDeRed = t => /failed to fetch|fetch failed|networkerror|network request failed|load failed|imported module|importing a module/i.test(t);
function traducir(e, tabla) {
  const t = `${e.message ?? ''} ${e.details ?? ''}`;
  if (esDeRed(t)) return 'No hay conexión. Inténtalo de nuevo cuando la recuperes.';
  if (/^CDV0/.test(e.code)) return e.message; // lo explica la propia base de datos 
  if (e.code === '23505' && tabla === 'jugadores') return 'Ese dorsal ya lo tiene otro jugador activo.';
  if (e.code === '23503' && tabla === 'jugadores') return 'Tiene multas o partidos registrados y no se puede eliminar. Dale de baja en su lugar.';
  if (e.code === '23503') return 'Tiene multas o una convocatoria asociadas. Quítalas antes de eliminarlo.';
  if (/JWT/.test(t) || e.code === 'PGRST301') return 'Tu sesión ha caducado. Vuelve a entrar.';
  if (e.code === '42501' && !estado.usuario) return 'No se ha podido guardar. Cierra la app, ábrela otra vez y, si te ofrece actualizar, acepta. Si sigue igual, díselo a un gestor.';
  if (e.code === '42501' || e.code === 'PGRST116') return 'No se ha guardado: tu usuario no tiene permiso de edición o el registro ya no existe.';
  // A la base de datos le falta algo que esta versión de la app necesita.
  if (['42703', '42P01', 'PGRST202', 'PGRST204', 'PGRST205'].includes(e.code) || /value for enum/.test(t)) return 'Falta poner al día la base de datos. Díselo a un gestor.';
  if (e.code === '23514') return 'Hay algún dato que no es válido. Revísalo.';
  return `No se ha podido guardar (${e.message || e.code || 'error desconocido'}).`;
}
export async function pedir(tabla, consulta) {
  let r;
  try { r = await consulta((await supabase()).from(tabla)); } catch (e) { r = { error: e }; }
  if (r.error) throw Object.assign(new Error(traducir(r.error, tabla)), { codigo: r.error.code });
  return r.data;
}

/** Llama a una función de la base de datos. */
export async function rpc(nombre, args) {
  let r;
  try { r = await (await supabase()).rpc(nombre, args); } catch (e) { r = { error: e }; }
  if (r.error) throw Object.assign(new Error(traducir(r.error)), { codigo: r.error.code });
  return r.data;
}

// ---- Llave de este móvil --------------------------------
// Un secreto que se crea una vez y no sale de aquí salvo para demostrar de quién es este móvil.
const LLAVE = 'cdv:llave';
const llaveSiHay = () => { try { return localStorage.getItem(LLAVE) ?? ''; } catch { return ''; } };
/** La de este móvil. Un gestor unido a su nombre no la necesita, porque vale su sesión: solo se da si ya la había. */
function llave() {
  if (estado.cuenta?.persona) return llaveSiHay();
  try {
    let l = localStorage.getItem(LLAVE);
    if (!l) {
      l = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(LLAVE, l);
    }
    return l;
  } catch { throw new Error('Este navegador no deja guardar quién eres. Sal del modo privado y prueba otra vez.'); }
}
/** Como rpc(), con la llave de este móvil (o la sesión del gestor, que va sola): para todo lo que hace un jugador. */
export async function rpcLlave(nombre, args) {
  try { return await rpc(nombre, { ...args, p_llave: llave() }); } catch (e) {
    if (e.codigo === 'CDV02') alDiaDeQuien();
    throw e;
  }
}
/** El servidor dice que este móvil ya no es de quien cree: se vuelve a mirar. */
function alDiaDeQuien() {
  refrescar();
  if (estado.usuario) comprobarEditor();
}
/** Un gestor une su cuenta a su nombre, una sola vez. `pin`: solo si ese nombre ya está en otro móvil. */
export async function vincularCuenta(id, pin) {
  const r = await rpc('vincular_cuenta', { p_jugador: null, p_tecnico: null, ...quienEs(id), p_pin: pin ?? null, p_llave: llaveSiHay() });
  if (r?.error) throw new Error(r.error); // PIN incorrecto o en espera: el intento ya ha contado
  ponerCuenta(deCuenta(r));
  refrescar();
}
/** Vuelve a mirar quién es esta sesión: puede haberla cambiado el superusuario. */
export const mirarCuenta = () => (estado.usuario ? comprobarEditor() : null);
/** Gestores: todas las cuentas. [{ cuenta, nombre, persona, mia }] */
export const cuentasGestores = async () => (await rpc('cuentas_gestores')).map(c => ({ ...c, persona: dueno(c) }));
/** Si esta sesión es la del superusuario: el único que da y quita gestores (js/gestores.js). */
export const esSuperusuario = () => estado.esEditor && !!estado.cuenta?.superusuario;
/** Superusuario: dice quién es una cuenta, o la deja sin nadie (`id` vacío). */
export async function corregirCuenta(cuenta, id) {
  await rpc('corregir_cuenta', { p_cuenta: cuenta, p_jugador: null, p_tecnico: null, ...(id && quienEs(id)) });
  if (cuenta === estado.usuario?.id) await comprobarEditor(); // la suya: que la app le reconozca ya
  refrescar();
}
/** Superusuario: da permiso a ese correo. Si no tenía usuario, lo crea y devuelve su contraseña provisional; si lo tenía, null. */
export async function darGestor(correo, nombre) {
  if (await rpc('dar_gestor', { p_correo: correo, p_nombre: nombre })) return null;
  return (await funcionGestores({ accion: 'alta', correo, nombre })).clave;
}
/** Superusuario: pone a un gestor otra contraseña provisional, y la devuelve. */
export const claveGestor = async cuenta => (await funcionGestores({ accion: 'clave', cuenta })).clave;
/** Superusuario: le quita el permiso. Su usuario y lo que hizo se conservan. */
export async function quitarGestor(cuenta) {
  await rpc('quitar_gestor', { p_cuenta: cuenta });
  refrescar();
}
/** Crear usuarios y cambiar la contraseña de otro solo se puede en el servidor: lo hace la función gestores. */
const funcionGestores = cuerpo => llamarFuncion('gestores', cuerpo);
/** Llama a una Edge Function con la sesión de quien usa la app, si la hay. */
async function llamarFuncion(nombre, cuerpo) {
  const token = (await (await supabase()).auth.getSession()).data.session?.access_token;
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/${nombre}`, {
      method: 'POST', headers: { apikey: SUPABASE_CLAVE, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(cuerpo),
    });
  } catch { // sin desplegar, Supabase contesta sin permiso para leerlo y el navegador da el mismo error que sin red
    throw new Error(navigator.onLine ? `No se ha podido llegar a la función «${nombre}». Comprueba que está desplegada en Supabase.` : 'No hay conexión.');
  }
  const d = await r.json().catch(() => ({}));
  if (r.status === 404) throw new Error(`Falta desplegar la función «${nombre}» en Supabase.`);
  if (!r.ok || !d) throw new Error(d?.error ?? 'No se ha podido hacer. Prueba otra vez.');
  return d;
}
/** Entra con su usuario de gestor, y no es quien tiene abierta esta sesión. */
export const conUsuario = id => estado.cuenta?.persona !== id && estado.editores.some(e => dueno(e) === id);
/** El móvil de alguien, si ya lo ha elegido. */
export const movil = id => estado.jugador_moviles.find(m => dueno(m) === id);
/** Gestores: quién tiene los avisos activados. Map de id a si también recibe los personales. */
export const movilesConAvisos = async () => new Map((await rpc('moviles_con_avisos')).map(f => [dueno(f), f.personales]));
/**
 * Une este móvil a un jugador o a alguien del cuerpo técnico, para siempre salvo que un gestor lo desbloquee, y guarda su PIN.
 * Sin PIN no une a nadie: solo confirma que ese nombre ya era de este móvil. Devuelve desde cuándo.
 */
export async function reclamarJugador(id, pin) {
  const r = pin ? await rpc('reclamar_jugador', { ...quienEs(id), p_llave: llave(), p_pin: pin })
    : { reclamado_at: await rpc('reclamar_jugador', { p_jugador: id, p_llave: llave() }), pin_at: movil(id)?.pin_at ?? null };
  ponerMovil(id, { ...deQuien(id), ...r });
  return r.reclamado_at;
}
/** Pasa a este móvil a quien está unido a otro, con su PIN. La llave anterior deja de valer. Devuelve desde cuándo. */
export async function recuperarJugador(id, pin) {
  const r = await rpc('recuperar_jugador', { ...quienEs(id), p_pin: pin, p_llave: llave() });
  if (r?.error) throw new Error(r.error); // PIN incorrecto o en espera: el intento ya ha contado
  ponerMovil(id, { ...deQuien(id), ...r });
  return r.reclamado_at;
}
/** Quien usa este móvil crea su PIN, o lo cambia si sabe el actual: el servidor no lo cambia sin él. */
export async function ponerPin(id, pin, actual) {
  const r = await rpcLlave('poner_pin', { ...quienEs(id), p_pin: pin, ...(actual && { p_actual: actual }) });
  if (r?.error) throw new Error(r.error); // PIN incorrecto o en espera: el intento ya ha contado
  ponerMovil(id, { ...movil(id), pin_at: r?.pin_at ?? r });
}
/** Quien usa este móvil dice que no es esa persona: su nombre queda libre. Solo si aún no tiene PIN; con él, lo desbloquea un gestor. */
export async function soltarNombre(id) {
  if (!await rpc('soltar_nombre', { p_jugador: null, p_tecnico: null, ...quienEs(id), p_llave: llave() })) {
    throw new Error('No se ha podido dejar libre ese nombre. Pide a un gestor que lo desbloquee.');
  }
  ponerMovil(id, null);
}
/** Apunta que quien usa este móvil, o esta cuenta, acaba de abrir la app (js/visita.js). */
export const apuntarVisita = () => rpc('apuntar_visita', { p_llave: llaveSiHay() });
/** Gestores: la última vez que entró cada uno. Map de id a { cuando, exacta }. */
export const ultimasVisitas = async () => new Map((await rpc('ultimas_visitas')).map(f => [dueno(f), { cuando: f.visto_at, exacta: f.exacta }]));
/** Un gestor deja libre a alguien para que se elija en otro móvil. */
export async function desbloquearJugador(id) {
  await rpc('desbloquear_movil', { p_jugador: null, p_tecnico: null, ...quienEs(id) }); // si ya estaba libre, también vale
  ponerMovil(id, null);
}
function ponerMovil(id, fila) {
  escrituras++;
  estado.jugador_moviles = estado.jugador_moviles.filter(m => dueno(m) !== id).concat(fila ? [fila] : []);
  guardarCache();
  avisar();
}

// ---- Lectura ----------------------------------------------------------------
/** Quita de COLUMNAS la que la base de datos dice que no existe, para seguir sin ella. false si no la reconoce. */
function sinColumna(tabla, error) {
  const falta = /column (?:\w+\.)?"?(\w+)"? does not exist/.exec(error.message)?.[1];
  const quedan = COLUMNAS[tabla].split(',').filter(c => c !== falta);
  if (!falta || quedan.length === COLUMNAS[tabla].split(',').length) return false;
  console.warn(`La base de datos no tiene ${tabla}.${falta}: ejecuta supabase/1_base_de_datos.sql`);
  COLUMNAS[tabla] = quedan.join(',');
  return true;
}
async function leerTabla(sb, tabla) {
  const filas = [];
  for (;;) {
    const { data, error } = await sb.from(tabla).select(COLUMNAS[tabla]).order(clave(tabla)).range(filas.length, filas.length + PAGINA - 1);
    if (error?.code === '42703' && sinColumna(tabla, error)) return leerTabla(sb, tabla);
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
      tablas = await Promise.all(TABLAS.map(t => (DE_GESTORES.has(t) && !estado.esEditor ? Promise.resolve([]) : leerTabla(sb, t)).then(f => { faltan.delete(t); dudosas.delete(t); return f; }).catch(e => {
        if (BASICAS.has(t)) throw e;
        if (NO_ESTA.has(e.code)) { faltan.add(t); dudosas.delete(t); return []; }
        dudosas.add(t);
        return estado[t];
      })));
    } while (antes !== escrituras);
    const previa = huella();
    const estabaBien = estado.cargado && !estado.sinConexion;
    TABLAS.forEach((t, i) => { estado[t] = tablas[i]; });
    ultima = Date.now();
    Object.assign(estado, { cargado: true, sinConexion: false, actualizado: ultima });
    guardarCache();
    if (!estabaBien || previa !== huella()) avisar();
    lectores.forEach(f => f());
  } catch (e) {
    console.warn('No se han podido cargar los datos', e);
    estado.sinConexion = true;
    avisar();
  }
}
export const refrescar = () => enCurso ??= Promise.resolve(porComprobar && navigator.onLine && comprobarEditor()).then(leerTodo).finally(() => { enCurso = null; });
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

/** Refleja la multa que ha puesto o quitado la base de datos al pasar lista (js/lista.js). */
export function multaDeLista({ multa, quitada }) {
  if (multa || quitada) aplicar('sanciones', multa ? [multa] : [], quitada ? [quitada] : []);
}

/** true si en los partidos se puede pasar lista al cuerpo técnico. */
export const tecnicosEnLista = () => hayTabla('partido_asistencia') && COLUMNAS.partido_asistencia.includes('tecnico_id');
/** Refleja lo que se ha marcado de un convocado o de un técnico. */
export const apuntarEnPartido = fila => aplicar('partido_asistencia', [fila]);

export async function eliminar(tabla, id) {
  // Sin permiso la base de datos no da error, simplemente no borra nada: por eso single().
  await pedir(tabla, t => t.delete().eq('id', id).select('id').single());
  aplicar(tabla, [], [id]);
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

/** true si la base de datos guarda lo que un gestor cambia de un partido de liga (campo, dirección y fecha). */
export const sePuedeCorregir = () => ['campo_manual', 'direccion_manual', 'fecha_manual', 'fecha_rffm'].every(c => COLUMNAS.partidos.split(',').includes(c));
/** Si hay algo que eliminar: citados, hora, lugar, indumentaria o publicación. */
export const hayConvocatoria = p => !!(p.hora_convocatoria || p.lugar_convocatoria || p.indumentaria || p.convocatoria_publicada_at)
  || estado.participaciones.some(x => x.partido_id === p.id);
/** Deja el partido como si nunca se hubiera convocado: sin citados, hora, lugar, indumentaria ni publicación. */
export async function borrarConvocatoria(p) {
  await guardarConvocatoria([], estado.participaciones.filter(x => x.partido_id === p.id).map(x => x.id));
  const campos = ['hora_convocatoria', 'lugar_convocatoria', 'indumentaria', 'convocatoria_publicada_at'].filter(c => p[c]);
  if (campos.length) await guardar('partidos', { id: p.id, ...Object.fromEntries(campos.map(c => [c, null])) });
}

/** Borra un partido creado en la app, con su convocatoria y sus datos. Sus multas se conservan, sin partido. */
export async function eliminarPartido(p) {
  if (p.competicion === 'LIGA') throw new Error('Los partidos de liga vienen de la RFFM y no se pueden eliminar.');
  aplicar('sanciones', await pedir('sanciones', t => t.update({ partido_id: null }).eq('partido_id', p.id).select(COLUMNAS.sanciones)));
  aplicar('participaciones', [], (await pedir('participaciones', t => t.delete().eq('partido_id', p.id).select('id'))).map(x => x.id));
  await eliminar('partidos', p.id);
  vaciarFotosPartido(p.id).catch(e => console.warn('Fotos del partido sin borrar', e));
}

// ---- El partido en directo (js/directo.js) ----------------------------------
/** Lee solo lo que cambia mientras se juega un partido. Repinta si trae algo nuevo. */
export async function leerDirecto(id) {
  const de = (tabla, clave = 'partido_id') => pedir(tabla, t => t.select(COLUMNAS[tabla]).eq(clave, id));
  const TABLAS_VIVAS = { partido_directo: 'partido_id', partido_sucesos: 'partido_id', participaciones: 'partido_id', partidos: 'id' };
  let antes, leidas;
  do { // si mientras tanto se ha guardado algo, lo leído puede ser anterior
    antes = escrituras;
    leidas = await Promise.all(Object.entries(TABLAS_VIVAS).map(([t, c]) => de(t, c)));
  } while (antes !== escrituras);
  const orden = (t, filas) => JSON.stringify([...filas].sort((a, b) => (a[clave(t)] < b[clave(t)] ? -1 : 1)));
  let cambia = false;
  Object.entries(TABLAS_VIVAS).forEach(([t, c], i) => {
    if (orden(t, estado[t].filter(f => f[c] === id)) === orden(t, leidas[i])) return;
    cambia = true;
    estado[t] = estado[t].filter(f => f[c] !== id).concat(leidas[i]);
  });
  if (!cambia) return;
  escrituras++; // una lectura completa que estuviera a medias se repite
  guardarCache();
  avisar();
}
/** Manda una operación de la cola del directo. Repetirla no hace nada: se puede reintentar sin miedo. */
export function mandarDirecto({ op, fila }) {
  if (op === 'reloj') return pedir('partido_directo', t => t.upsert(fila, { onConflict: 'partido_id' }));
  if (op === 'sin-reloj') return pedir('partido_directo', t => t.delete().eq('partido_id', fila.partido_id));
  if (op === 'poner') return pedir('partido_sucesos', t => t.upsert(fila, { onConflict: 'id', ignoreDuplicates: true }));
  if (op === 'quitar') return pedir('partido_sucesos', t => t.delete().eq('id', fila.id));
  return pedir('partido_sucesos', t => t.update({ minuto: fila.minuto }).eq('id', fila.id));
}

/** El jugador confirma que ha leído la convocatoria publicada. */
export async function confirmarLectura(partidoId, jugadorId) {
  const leida_at = await rpcLlave('confirmar_convocatoria', { p_jugador: jugadorId, p_partido: partidoId });
  ponerLectura(partidoId, jugadorId, { partido_id: partidoId, jugador_id: jugadorId, leida_at });
}
/** El propio jugador deshace una confirmación hecha por error. */
export async function desmarcarLectura(partidoId, jugadorId) {
  await rpcLlave('desmarcar_convocatoria', { p_jugador: jugadorId, p_partido: partidoId });
  ponerLectura(partidoId, jugadorId, null);
}
/** Un gestor avisa ahora a los que no la han leído. Devuelve { pendientes, con_avisos }. */
export const avisarLecturas = partidoId => rpc('avisar_lecturas', { p_partido: partidoId });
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

// ---- Disponibilidad ------------------------------------
/** Un gestor apunta lo que le ha dicho un jugador. Con `situacion` null, borra su respuesta. */
export async function apuntarDisponibilidad(partidoId, jugadorId, situacion, nota) {
  const antes = estado.disponibilidad.find(d => d.partido_id === partidoId && d.jugador_id === jugadorId);
  if (!situacion) return antes && eliminar('disponibilidad', antes.id);
  const filas = await pedir('disponibilidad', t => t.upsert({ partido_id: partidoId, jugador_id: jugadorId, estado: situacion, nota: nota || null, por_gestor: true, respondido_at: new Date().toISOString() },
    { onConflict: 'partido_id,jugador_id' }).select(COLUMNAS.disponibilidad));
  if (!filas.length) throw new Error(traducir({ code: '42501' }));
  aplicar('disponibilidad', filas, antes && antes.id !== filas[0].id ? [antes.id] : []);
}
/** Un gestor pide respuesta ahora a los que faltan. Devuelve { pendientes, con_avisos }. */
export const avisarDisponibilidad = partidoId => rpc('avisar_disponibilidad', { p_partido: partidoId });

// ---- Cuotas ----------------------------------------------------
/** Crea o cambia una cuota y a quién le toca. A quien ya ha pagado no se le toca. */
export async function guardarCuota({ id = null, concepto, importe, fecha, jugadores }) {
  const cuotaId = await rpc('guardar_cuota', { p_id: id, p_concepto: concepto, p_importe: importe, p_fecha: fecha, p_jugadores: jugadores });
  const [cuotas, pagos] = await Promise.all([
    pedir('cuotas', t => t.select(COLUMNAS.cuotas).eq('id', cuotaId)),
    pedir('cuota_pagos', t => t.select(COLUMNAS.cuota_pagos).eq('cuota_id', cuotaId))]);
  estado.cuota_pagos = estado.cuota_pagos.filter(p => p.cuota_id !== cuotaId).concat(pagos);
  aplicar('cuotas', cuotas);
}
/** Notificación a quien no la ha pagado. Devuelve { pendientes, con_avisos }. */
export const avisarCuota = id => rpc('avisar_cuota', { p_cuota: id });
export async function eliminarCuota(id) {
  await pedir('cuotas', t => t.delete().eq('id', id).select('id').single());
  estado.cuota_pagos = estado.cuota_pagos.filter(p => p.cuota_id !== id); // la base de datos los borra con ella
  aplicar('cuotas', [], [id]);
}

// ---- Eventos -------------------------------------------------
/** Pinta el cambio al momento y lo confirma después. Si la base de datos no lo acepta, vuelve atrás. */
async function alMomento(cambios, operacion) {
  const poner = lista => { escrituras++; lista.forEach(([t, mia, filas]) => { estado[t] = estado[t].filter(f => !mia(f)).concat(filas); }); guardarCache(); };
  const antes = cambios.map(([t, mia]) => [t, mia, estado[t].filter(mia)]);
  poner(cambios);
  avisar();
  try {
    const [[t, mia]] = cambios;
    poner([[t, mia, await operacion()]]); // las filas de verdad, con su id
  } catch (e) { poner(antes); avisar(); throw e; }
}
const provisional = () => `provisional-${Math.random().toString(36).slice(2)}`;
export function responderEvento(eventoId, jugadorId, situacion, acompanantes = 0) {
  const mia = f => f.evento_id === eventoId && f.jugador_id === jugadorId;
  const antes = estado.evento_asistencia.find(mia), traia = antes?.acompanantes ?? 0;
  return alMomento([
    ['evento_asistencia', mia, [{ id: provisional(), platos: null, pagado: false, ...antes, evento_id: eventoId, jugador_id: jugadorId, estado: situacion, acompanantes, respondido_at: antes?.respondido_at ?? new Date().toISOString() }]],
    ...(situacion === 'NO' ? [['evento_votos', mia, []]] : []), // quien no va, no vota
  ], () => rpcLlave('responder_evento', { p_jugador: jugadorId, p_evento: eventoId, p_estado: situacion, p_acompanantes: acompanantes }))
    .then(() => { if (traia !== acompanantes) return leerGente(eventoId); });
}
/** Alguien del cuerpo técnico se apunta a un evento o se borra. Va con los invitados: ni vota ni trae acompañantes. */
export async function apuntarTecnico(eventoId, id, voy) {
  const n = Number(id.slice(1)), mia = f => f.evento_id === eventoId && f.tecnico_id === n, antes = estado.evento_invitados.find(mia);
  await alMomento([['evento_invitados', mia, voy ? [antes ?? { id: provisional(), evento_id: eventoId, cargo: 'TECNICO', nombre: null, de_jugador: null, tecnico_id: n, platos: null, paga: true, pagado: false, created_at: new Date().toISOString() }] : []]],
    async () => filasDe('evento_invitados', await rpcLlave('responder_evento', { ...quienEs(id), p_evento: eventoId, p_voy: voy })));
  // En los eventos más antiguos, el cuerpo técnico estaba en el propio evento.
  if (estado.eventos.some(e => e.id === eventoId && e.tecnicos?.includes(n))) {
    ponerFilas('eventos', e => e.id === eventoId, estado.eventos.filter(e => e.id === eventoId).map(e => ({ ...e, tecnicos: e.tecnicos.filter(x => x !== n) })));
  }
}
/** Los acompañantes los apunta y los quita la base de datos : tras cambiarlos se vuelven a leer. */
async function leerGente(eventoId) {
  const tablas = ['evento_asistencia', 'evento_invitados'], n = escrituras;
  try {
    const leidas = await Promise.all(tablas.map(t => pedir(t, x => x.select(COLUMNAS[t]).eq('evento_id', eventoId))));
    if (n !== escrituras) return leerGente(eventoId); // ha cambiado algo mientras
    escrituras++;
    tablas.forEach((t, i) => { estado[t] = estado[t].filter(f => f.evento_id !== eventoId).concat(leidas[i]); });
    guardarCache();
    avisar();
  } catch { /* el cambio está guardado; se verá en la siguiente lectura */ }
}
/** Un gestor apunta, cambia o quita a alguien que no es jugador. */
export async function guardarInvitado(fila) {
  const r = await guardar('evento_invitados', fila);
  if (r.de_jugador) await leerGente(r.evento_id);
}
export async function quitarInvitado(i) {
  await eliminar('evento_invitados', i.id);
  if (i.de_jugador) await leerGente(i.evento_id);
}
/** Un gestor cambia la respuesta de un jugador, con sus acompañantes. */
export async function guardarRespuesta(fila) {
  const r = await guardar('evento_asistencia', fila);
  await leerGente(r.evento_id);
}
/** El jugador pone nombre a su acompañante y elige sus platos. */
export async function guardarAcompanante(i, nombre, platos) {
  const filas = await rpcLlave('acompanante_evento', { p_jugador: i.de_jugador, p_invitado: i.id, p_nombre: nombre, p_platos: platos });
  escrituras++;
  estado.evento_invitados = estado.evento_invitados.filter(x => x.id !== i.id).concat(filas);
  guardarCache();
  avisar();
}
/** Sustituye los votos del jugador en esa votación ('PLAN' o 'FECHA'). */
export function votarEvento(eventoId, clase, opciones, jugadorId) {
  const suyas = new Set(estado.evento_opciones.filter(o => o.evento_id === eventoId && o.clase === clase).map(o => o.id));
  const mia = f => f.jugador_id === jugadorId && suyas.has(f.opcion_id);
  const previos = estado.evento_votos.filter(mia);
  return alMomento([['evento_votos', mia, opciones.map(id => previos.find(v => v.opcion_id === id)
    ?? { id: provisional(), evento_id: eventoId, opcion_id: id, jugador_id: jugadorId, votado_at: new Date().toISOString() })]],
  () => rpcLlave('votar_evento', { p_jugador: jugadorId, p_evento: eventoId, p_clase: clase, p_opciones: opciones }));
}
export function elegirPlatos(eventoId, quien, platos) {
  const tabla = esTecnico(quien) ? 'evento_invitados' : 'evento_asistencia', mia = f => f.evento_id === eventoId && dueno(f) === quien;
  return alMomento([[tabla, mia, estado[tabla].filter(mia).map(f => ({ ...f, platos }))]],
    async () => filasDe(tabla, await rpcLlave('elegir_platos_evento', { ...quienEs(quien), p_evento: eventoId, p_platos: platos })));
}
/** Un gestor cierra una votación con esa opción, o la vuelve a abrir. Si es un día, pasa a ser la fecha del evento. */
export async function fijarOpcion(o, fijar) {
  await rpc('fijar_opcion_evento', { p_opcion: o.id, p_fijar: fijar });
  escrituras++;
  estado.evento_opciones = estado.evento_opciones.map(x => (x.evento_id === o.evento_id && x.clase === o.clase ? { ...x, elegida: fijar && x.id === o.id } : x));
  if (o.clase === 'FECHA') estado.eventos = estado.eventos.map(e => (e.id === o.evento_id ? { ...e, fecha: fijar ? o.fecha : null } : e));
  guardarCache();
  avisar();
}
/** Aviso a los que no han respondido, votado o elegido platos. Devuelve { pendientes, con_avisos }. */
export const avisarEvento = id => rpc('avisar_evento', { p_evento: id });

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
// ---- Foto de perfil (bucket `avatares`, ver supabase/1_base_de_datos.sql) ---------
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
async function almacen(bucket, operacion) {
  let error;
  try { ({ error } = await operacion((await supabase()).storage.from(bucket))); } catch (e) { error = e; }
  if (error) falloFoto(error);
}
function falloFoto(error) {
  const t = error.message ?? '';
  if (/bucket not found/i.test(t)) throw new Error(`Falta poner al día la base de datos. Díselo a un gestor.`);
  if (/row-level security|unauthorized/i.test(t)) throw new Error('Tu usuario no tiene permiso para cambiar la foto.');
  if (/jwt|session/i.test(t)) throw new Error('Tu sesión ha caducado. Vuelve a entrar.');
  throw new Error(esDeRed(t) ? 'No hay conexión.' : `No se ha podido cambiar la foto (${t}).`);
}
async function cambiarFoto(operacion, avatar) {
  await almacen(BUCKET, b => operacion(b, estado.usuario.id));
  let r;
  try { r = await (await supabase()).auth.updateUser({ data: { avatar } }); } catch (e) { r = { error: e }; }
  if (r.error) falloFoto(r.error);
  ponerUsuario(r.data.user);
}
export const guardarFoto = blob => cambiarFoto((b, id) => subir(b, id, blob), Date.now());
export const quitarFoto = () => cambiarFoto((b, id) => b.remove([id]), null);

// ---- Fotos de los jugadores (bucket `jugadores`, ver supabase/1_base_de_datos.sql) -
const FOTOS = 'jugadores';
const urlFoto = ruta => `${SUPABASE_URL}/storage/v1/object/public/${FOTOS}/${ruta}`;
/** Los ficheros de un jugador: el que sube un gestor y, si la puso él desde su móvil, ese también. */
const ficherosDe = (id, url) => [id, ...(url?.startsWith(urlFoto('moviles/')) ? [url.slice(urlFoto('').length)] : [])];
/** Al eliminar a un jugador: borra su foto del almacén, que es público. */
export const borrarFotoJugador = j => almacen(FOTOS, b => b.remove(ficherosDe(j.id, j.foto_url)));
/** Sube la foto, o la quita si `blob` es null, y la anota en su ficha. */
export async function fotoJugador(id, blob) {
  const [, suya] = ficherosDe(id, jugador(id)?.foto_url);
  await almacen(FOTOS, b => (blob ? subir(b, id, blob) : b.remove([id])));
  await guardar('jugadores', { id, foto_url: blob ? `${urlFoto(id)}?v=${Date.now()}` : null });
  if (suya) almacen(FOTOS, b => b.remove([suya])).catch(e => console.warn('Foto anterior sin borrar', e));
}
/** El propio jugador cambia o quita (`blob` null) su foto, con la llave de su móvil. */
export async function miFotoJugador(id, blob) {
  let url = null;
  if (blob) {
    const ruta = await rpcLlave('pedir_foto_jugador', { p_jugador: id });
    await almacen(FOTOS, b => b.upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' }));
    url = urlFoto(ruta);
  }
  const anterior = await rpcLlave('poner_foto_jugador', { p_jugador: id, p_url: url });
  if (anterior) almacen(FOTOS, b => b.remove([anterior])).catch(e => console.warn('Foto anterior sin borrar', e));
  escrituras++;
  estado.jugadores = estado.jugadores.map(j => (j.id === id ? { ...j, foto_url: url } : j));
  guardarCache();
  avisar();
}
// ---- Fotos de los partidos (bucket `partidos`; la lista la lleva js/fotos.js) ------
const FOTOS_PARTIDOS = 'partidos';
export const urlFotoPartido = ruta => `${SUPABASE_URL}/storage/v1/object/public/${FOTOS_PARTIDOS}/${ruta}`;
/** Una semana en caché: el nombre no se repite, pero una foto borrada no debe seguir viéndose meses. */
export const subirFotoPartido = (ruta, blob) => almacen(FOTOS_PARTIDOS, b => b.upload(ruta, blob, { contentType: blob.type, cacheControl: '604800' }));
export const borrarFotosPartido = rutas => almacen(FOTOS_PARTIDOS, b => b.remove(rutas));
/** Los ficheros de un partido ya eliminado (sus fichas las borra la base de datos con él). */
async function vaciarFotosPartido(id) {
  const { data } = await (await supabase()).storage.from(FOTOS_PARTIDOS).list(id, { limit: 1000 });
  if (data?.length) await borrarFotosPartido(data.map(f => `${id}/${f.name}`));
}
// ---- Cumpleaños ---------------------------------------------
/** El propio jugador pone su fecha de nacimiento, con la llave de su móvil. Una vez: cambiarla es cosa de un gestor. */
export async function miNacimiento(id, fecha) {
  const f = await rpcLlave('poner_mi_nacimiento', { p_jugador: id, p_fecha: fecha || null });
  escrituras++;
  estado.jugadores = estado.jugadores.map(j => (j.id === id ? { ...j, fecha_nacimiento: f } : j));
  guardarCache();
  avisar();
}
/** Quien usa este móvil (`de`) felicita a un jugador por su cumpleaños. Repetirlo no hace nada. */
export async function felicitarA(de, cumple) {
  const fila = await rpcLlave('felicitar', { ...quienEs(de), p_cumple: cumple });
  escrituras++;
  estado.felicitaciones = estado.felicitaciones.filter(f => f.id !== fila.id).concat(fila);
  guardarCache();
  avisar();
  return fila;
}

/** Igual para el cuerpo técnico: mismo bucket, en la carpeta tecnicos/. */
export async function fotoTecnico(id, blob) {
  const ruta = `tecnicos/${id}`;
  await almacen(FOTOS, b => (blob ? subir(b, ruta, blob) : b.remove([ruta])));
  await guardar('cuerpo_tecnico', { id, foto_url: blob ? `${urlFoto(ruta)}?v=${Date.now()}` : null });
}

// ---- Ropa del club e ideas -------------------------------------------------
const filasDe = (tabla, filas) => filas.map(f => Object.fromEntries(COLUMNAS[tabla].split(',').map(c => [c, f[c] ?? null])));
function ponerFilas(tabla, mia, filas) {
  escrituras++;
  estado[tabla] = estado[tabla].filter(f => !mia(f)).concat(filas);
  guardarCache();
  avisar();
}
/** El jugador de este móvil pone sus tallas. Las que no tenga van vacías: si faltara alguna, la base de datos no encontraría la función. */
export async function guardarMisTallas(jugadorId, t) {
  const filas = await rpcLlave('guardar_mis_tallas', { p_jugador: jugadorId, p_superior: t.superior ?? null, p_inferior: t.inferior ?? null, p_calzado: t.calzado ?? null, p_nombre: t.nombre_espalda ?? null });
  ponerFilas('ropa_tallas', f => f.jugador_id === jugadorId, filasDe('ropa_tallas', filas));
  completarTallas(jugadorId);
}
/** Un gestor pone las tallas de cualquiera. */
export async function guardarTallas(jugadorId, t) {
  const fila = await pedir('ropa_tallas', x => x.upsert({ jugador_id: jugadorId, ...t }).select(COLUMNAS.ropa_tallas).single());
  ponerFilas('ropa_tallas', f => f.jugador_id === jugadorId, [fila]);
  completarTallas(jugadorId);
}
/** Refleja lo que hace la base de datos al poner sus tallas: la ropa que ya tenía sin talla se queda con ella. */
function completarTallas(jugadorId) {
  const t = estado.ropa_tallas.find(f => f.jugador_id === jugadorId), suya = f => t?.[estado.ropa_prendas.find(p => p.id === f.prenda_id)?.parte];
  const mia = f => f.jugador_id === jugadorId && f.estado === 'ENTREGADA' && !f.talla && !!suya(f), filas = estado.ropa_entregas.filter(mia);
  if (filas.length) ponerFilas('ropa_entregas', mia, filas.map(f => ({ ...f, talla: suya(f) })));
}
/** El jugador dice qué talla es una prenda que ya tiene. */
export function ponerTallaRopa(jugadorId, entregaId, talla) {
  const mia = f => f.id === entregaId;
  return alMomento([['ropa_entregas', mia, estado.ropa_entregas.filter(mia).map(f => ({ ...f, talla }))]],
    async () => filasDe('ropa_entregas', await rpcLlave('poner_talla_ropa', { p_jugador: jugadorId, p_entrega: entregaId, p_talla: talla })));
}
/** El jugador pide una prenda, o cambia su talla o cuántas. Cantidad 0: la quita (solo las opcionales). */
export function pedirRopa(prendaId, jugadorId, talla, cantidad) {
  const mia = f => f.prenda_id === prendaId && f.jugador_id === jugadorId, antes = estado.ropa_entregas.find(mia);
  return alMomento([['ropa_entregas', mia, cantidad ? [{ id: provisional(), estado: 'PEDIDA', entregada_el: null, nota: null, ...antes, prenda_id: prendaId, jugador_id: jugadorId, talla: talla || null, cantidad }] : []]],
    async () => filasDe('ropa_entregas', await rpcLlave('pedir_ropa', { p_jugador: jugadorId, p_prenda: prendaId, p_talla: talla || null, p_cantidad: cantidad })));
}
/** «Ya la tengo»: en cualquier fase pasa a entregada, y las fases que faltaban quedan hechas hoy. */
export function recogerRopa(jugadorId, ids) {
  const mia = f => ids.includes(f.id), hoy = diaISO();
  return alMomento([['ropa_entregas', mia, estado.ropa_entregas.filter(mia).map(f => ({ ...f, estado: 'ENTREGADA', encargada_el: f.encargada_el ?? hoy, recibida_el: f.recibida_el ?? hoy, entregada_el: hoy }))]],
    async () => filasDe('ropa_entregas', await rpcLlave('recoger_ropa', { p_jugador: jugadorId, p_entregas: ids })));
}
export function valorarRopa(jugadorId, entregaId, nota) {
  const mia = f => f.id === entregaId;
  return alMomento([['ropa_entregas', mia, estado.ropa_entregas.filter(mia).map(f => ({ ...f, nota }))]],
    async () => filasDe('ropa_entregas', await rpcLlave('valorar_ropa', { p_jugador: jugadorId, p_entrega: entregaId, p_nota: nota })));
}
const leerEntregas = async prendas => { if (prendas.length) ponerFilas('ropa_entregas', f => prendas.includes(f.prenda_id), await pedir('ropa_entregas', x => x.select(COLUMNAS.ropa_entregas).in('prenda_id', prendas))); };
/** Gestores: apunta las prendas incluidas a toda la plantilla activa que aún no las tenga. */
export async function repartirRopa(pedidoId) {
  const n = await rpc('repartir_ropa', { p_pedido: pedidoId });
  await leerEntregas(estado.ropa_prendas.filter(p => p.pedido_id === pedidoId).map(p => p.id));
  return n;
}
/** Gestores: cambia el estado de varias entregas a la vez. Devuelve { cambiadas, avisados }. */
export async function cambiarEstadoRopa(ids, situacion) {
  const r = await rpc('cambiar_estado_ropa', { p_entregas: ids, p_estado: situacion });
  const filas = await pedir('ropa_entregas', x => x.select(COLUMNAS.ropa_entregas).in('id', ids));
  ponerFilas('ropa_entregas', f => ids.includes(f.id), filas);
  return r;
}
/** Gestores: apunta ropa que ya tienen, sin fases ni avisos. Sin `pedido`, crea uno cerrado con `nombre`. No duplica lo que
 *  ya tengan, salvo con `repetir`. Devuelve { pedido, apuntadas, pendientes, ya }. */
export async function registrarRopaEntregada({ pedido = null, nombre = null, temporada, prendas, jugadores, fecha, repetir = false }) {
  const r = await rpc('registrar_ropa_entregada', { p_pedido: pedido, p_nombre: nombre, p_temporada: temporada, p_prendas: prendas, p_jugadores: jugadores, p_fecha: fecha, p_repetir: repetir });
  if (r.pedido) {
    ponerFilas('ropa_pedidos', f => f.id === r.pedido, await pedir('ropa_pedidos', x => x.select(COLUMNAS.ropa_pedidos).eq('id', r.pedido)));
    ponerFilas('ropa_prendas', f => f.pedido_id === r.pedido, await pedir('ropa_prendas', x => x.select(COLUMNAS.ropa_prendas).eq('pedido_id', r.pedido)));
  }
  // Las del pedido y las del mismo tipo en otros, que han podido pasar de pendientes a entregadas.
  const tipos = new Set(prendas.map(x => x.tipo ?? estado.ropa_prendas.find(p => p.id === x.id)?.tipo));
  await leerEntregas(estado.ropa_prendas.filter(p => p.pedido_id === r.pedido || tipos.has(p.tipo)).map(p => p.id));
  return r;
}
/** Gestores: aviso a quien le falta elegir talla en un pedido abierto. Devuelve { faltan, con_avisos }. */
export const avisarTallas = id => rpc('avisar_tallas_ropa', { p_pedido: id });
/** Gestores: borra un pedido con sus prendas y lo apuntado (la base de datos los borra con él). */
export async function eliminarPedido(id) {
  const prendas = estado.ropa_prendas.filter(p => p.pedido_id === id).map(p => p.id);
  await eliminar('ropa_pedidos', id);
  ponerFilas('ropa_prendas', f => f.pedido_id === id, []);
  ponerFilas('ropa_entregas', f => prendas.includes(f.prenda_id), []);
}
export async function eliminarPrenda(id) {
  await eliminar('ropa_prendas', id);
  ponerFilas('ropa_entregas', f => f.prenda_id === id, []);
}
/** Quien usa este móvil propone una idea. La base de datos le pone su voto si le queda alguno. */
export async function proponerIdea(quien, { titulo, detalle, tema }) {
  const [fila] = await rpcLlave('proponer_idea', { ...quienEs(quien), p_titulo: titulo, p_detalle: detalle || null, p_tema: tema });
  ponerFilas('club_ideas', f => f.id === fila.id, filasDe('club_ideas', [fila]));
  ponerFilas('club_votos', f => f.idea_id === fila.id, await pedir('club_votos', x => x.select(COLUMNAS.club_votos).eq('idea_id', fila.id)));
  return fila;
}
/** Da o quita su voto. Devuelve los votos que le quedan. */
export async function votarIdea(quien, ideaId, si) {
  const mia = f => f.idea_id === ideaId && dueno(f) === quien;
  let quedan;
  await alMomento([['club_votos', mia, si ? [{ idea_id: ideaId, ...deQuien(quien), created_at: new Date().toISOString() }] : []]], async () => {
    quedan = await rpcLlave('votar_idea', { ...quienEs(quien), p_idea: ideaId, p_voto: si });
    return estado.club_votos.filter(mia);
  });
  return quedan;
}
// ---- La lista de música del vestuario (js/musica.js) ------------
/** Pone una canción: de un jugador, con la llave de su móvil, o de un gestor (`jugadorId` vacío), con su sesión. `enlace`: el de Spotify, si lo tiene. El máximo lo aplica la base de datos. */
export async function ponerCancion(jugadorId, { titulo, artista, enlace }) {
  const datos = { p_titulo: titulo, p_artista: artista, p_enlace: enlace || null };
  const [fila] = await (jugadorId ? rpcLlave('poner_cancion', { p_jugador: jugadorId, ...datos }) : rpc('poner_cancion_gestor', datos));
  ponerFilas('club_canciones', f => f.id === fila.id, filasDe('club_canciones', [fila]));
}
/** Corrige una sin quitarla: quien la puso o un gestor. Si pasa a ser otra canción, la base de datos le da otro id (y Spotify la cambia). */
export async function editarCancion(c, { titulo, artista, enlace }) {
  const [fila] = await rpcLlave('editar_cancion', { p_cancion: c.id, p_titulo: titulo, p_artista: artista, p_enlace: enlace || null });
  ponerFilas('club_canciones', f => f.id === c.id || f.id === fila.id, filasDe('club_canciones', [fila]));
  return fila;
}
/** Cada uno quita las suyas, con la llave de su móvil. Un gestor, cualquiera. */
export async function quitarCancion(c, jugadorId) {
  if (jugadorId && c.jugador_id === jugadorId) await rpcLlave('quitar_cancion', { p_jugador: jugadorId, p_cancion: c.id });
  else await pedir('club_canciones', x => x.delete().eq('id', c.id).select('id').single());
  ponerFilas('club_canciones', f => f.id === c.id, []);
}
/** Gestores: apunta que esas canciones ya están, o no, en la lista de Spotify. */
export async function pasarCanciones(ids, pasada) {
  const filas = await pedir('club_canciones', x => x.update({ pasada }).in('id', ids).select(COLUMNAS.club_canciones));
  ponerFilas('club_canciones', f => filas.some(x => x.id === f.id), filas);
}
/** La conexión con Spotify: accion es sincronizar, reintentar, estado o autorizar (supabase/functions/musica). */
export const funcionMusica = accion => llamarFuncion('musica', { accion });

// ---- Pedido personal y precios ----------------------------------
/** Vuelve a leer un cargo de Cuotas (o lo quita, si la base de datos lo ha borrado). */
async function leerCargo(cuotaId) {
  if (!cuotaId) return;
  const [cuotas, pagos] = await Promise.all([pedir('cuotas', x => x.select(COLUMNAS.cuotas).eq('id', cuotaId)),
    pedir('cuota_pagos', x => x.select(COLUMNAS.cuota_pagos).eq('cuota_id', cuotaId))]);
  ponerFilas('cuotas', f => f.id === cuotaId, cuotas);
  ponerFilas('cuota_pagos', f => f.cuota_id === cuotaId, pagos);
}
const leerPersonal = async id => ponerFilas('ropa_personales', f => f.id === id, await pedir('ropa_personales', x => x.select(COLUMNAS.ropa_personales).eq('id', id)));
/** El jugador pide ropa por su cuenta. Los precios los pone la base de datos y, si hay importe, el cargo en Cuotas. */
export async function pedirRopaPersonal(jugadorId, lineas, nota) {
  const fila = await rpcLlave('pedir_ropa_personal', { p_jugador: jugadorId, p_lineas: lineas, p_nota: nota || null });
  ponerFilas('ropa_personales', f => f.id === fila.id, filasDe('ropa_personales', [fila]));
  ponerFilas('ropa_personal_lineas', f => f.personal_id === fila.id, await pedir('ropa_personal_lineas', x => x.select(COLUMNAS.ropa_personal_lineas).eq('personal_id', fila.id)));
  await leerCargo(fila.cuota_id);
  return estado.ropa_personales.find(f => f.id === fila.id);
}
/** El jugador anula el suyo (si nadie lo ha encargado ni está pagado); su cargo desaparece. */
export async function anularRopaPersonal(jugadorId, id) {
  const cuota = estado.ropa_personales.find(f => f.id === id)?.cuota_id;
  await rpcLlave('anular_ropa_personal', { p_jugador: jugadorId, p_id: id });
  await leerPersonal(id);
  await leerCargo(cuota);
}
/** «Ya lo tengo» del pedido personal: queda entregado, con todas sus fases hechas. */
export function recogerRopaPersonal(jugadorId, id) {
  const mio = f => f.id === id, hoy = diaISO();
  return alMomento([['ropa_personales', mio, estado.ropa_personales.filter(mio).map(f => ({ ...f, estado: 'ENTREGADO', encargado_el: f.encargado_el ?? hoy, recibido_el: f.recibido_el ?? hoy, entregado_el: hoy }))]],
    async () => filasDe('ropa_personales', [await rpcLlave('recoger_ropa_personal', { p_jugador: jugadorId, p_id: id })]));
}
/** Gestores: por dónde va un pedido personal. Al anularlo, su cargo sin pagar se quita. */
export async function estadoRopaPersonal(id, situacion) {
  const cuota = estado.ropa_personales.find(f => f.id === id)?.cuota_id;
  await guardar('ropa_personales', { id, estado: situacion });
  if (situacion === 'ANULADO') { await leerPersonal(id); await leerCargo(cuota); }
}
/** Gestores: el precio de un tipo de prenda. Vacío: sin precio. */
export async function guardarPrecio(tipo, precio) {
  if (precio == null) await pedir('ropa_precios', x => x.delete().eq('tipo', tipo));
  const filas = precio == null ? [] : [await pedir('ropa_precios', x => x.upsert({ tipo, precio }).select(COLUMNAS.ropa_precios).single())];
  ponerFilas('ropa_precios', f => f.tipo === tipo, filas);
}
export async function eliminarIdea(id) {
  await pedir('club_ideas', x => x.delete().eq('id', id).select('id').single());
  ponerFilas('club_ideas', f => f.id === id, []);
  ponerFilas('club_votos', f => f.idea_id === id, []);
}

export async function salir() {
  await (await supabase()).auth.signOut({ scope: 'local' });
  estado.usuario = null;
  estado.esEditor = false;
  ponerCuenta(null);
  entrenosPrivados(false);
  avisar();
}
