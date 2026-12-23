// Mensajes entre quienes tienen la app abierta: a quién se puede escribir, los mensajes de esta visita y la tira de Inicio
// (o el botón de la cabecera). La ventana de la conversación está en js/charla.js y lo de los gestores en js/charla-gestores.js.
//
//   · Un mensaje no se guarda en ningún sitio: solo en la memoria de los dos móviles, hasta que se cierra la app.
//   · Las reglas las aplica el servidor (autorizar_mensaje, en supabase/1_base_de_datos.sql): solo mayores de edad confirmados por
//     un gestor, quién puede escribir y cuántos mensajes. Aquí solo se decide qué se enseña.
//   · A quien no se puede escribir no se le explica a nadie por qué: su foto lleva a su ficha y ya está.
//   · Lo envía la función enviar-mensaje al buzón del otro, un canal que solo conoce su móvil. Va por la conexión de js/presencia.js.
//
// La entrada y el tamaño de los mensajes se ajustan en CHAT, en js/config.js. Lo demás, los gestores en la app.
import { CHAT, PRESENCIA } from './config.js';
import { estado, persona, config, alCambiar, miChat, miBuzon, enviarMensaje, acusarRecibo } from './datos.js';
import { miPersona, unido } from './identidad.js';
import { quienesDentro, presenciaLista, conConexion } from './presencia.js';
import { html, icono, avatar, alias, aliasCorto, mensaje, plural, traer } from './ui.js';

const estilos = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/charla.css' });
document.head.append(estilos);
document.documentElement.style.setProperty('--activo', PRESENCIA.color); // el mismo verde del halo

const avisar = () => dispatchEvent(new Event('cdv:charla'));

// ---- A quién se puede escribir --------------------------------------------------------
const NADIE = { activo: false, yo: false, con: [] };
let permiso = NADIE, pedido = '', pedidoAt = 0;
/** Lo que cambia la respuesta del servidor: quién soy, si soy gestor y los ajustes. */
const situacion = () => { const c = config(); return JSON.stringify([miPersona(), estado.esEditor, c?.chat_activo, c?.chat_escriben]); };
/** Pregunta al servidor si toca: algo ha cambiado o han pasado unos minutos. */
async function mirarPermiso(ya = false) {
  // Sin la columna, la base de datos aún no tiene los mensajes: ni se pregunta.
  if (!CHAT.activo || !miPersona() || !unido() || !config()?.chat_activo) { pedido = ''; if (permiso !== NADIE) { permiso = NADIE; avisar(); } return; }
  const s = situacion();
  if (!ya && s === pedido && Date.now() - pedidoAt < 5 * 60_000) return;
  if (s !== pedido) permiso = NADIE;
  pedido = s;
  pedidoAt = Date.now();
  try {
    const r = await miChat(miPersona());
    if (s === pedido) { permiso = r; avisar(); }
  } catch (e) { if (s === pedido) pedido = ''; console.warn(`Mensajes: ${e.message}`); }
}
const paseVale = c => !!c?.pase && Number(c.pase.split('.')[0]) > Date.now();
/** Si se le puede escribir: lo dice el servidor, o ha escrito un gestor y se le puede responder. */
export const puedeEscribir = id => permiso.con.includes(id) || (permiso.yo && paseVale(charlas.get(id)));

// ---- Las conversaciones de esta visita ------------------------------------------------------
const charlas = new Map(); // id -> { mensajes: [{ id, mio, texto, estado }], sinLeer, pase }
let duenoCharlas = null; // de quién son: si el móvil cambia de nombre, se borran
export const charla = id => { if (!charlas.has(id)) charlas.set(id, { mensajes: [], sinLeer: 0, pase: null }); return charlas.get(id); };
export const vaciar = id => { charlas.delete(id); avisar(); };
export const leida = id => { const c = charlas.get(id); if (c?.sinLeer) { c.sinLeer = 0; avisar(); } };
let abierta = null; // con quién está abierta la ventana: sus mensajes no avisan aparte
export const ponerAbierta = id => { abierta = id; if (id) leida(id); };

// Silenciados y bloqueados: solo lo sabe este móvil.
const lista = k => { try { return JSON.parse(localStorage.getItem(k)) ?? []; } catch { return []; } };
const alternar = k => id => {
  const l = lista(k), esta = l.includes(id);
  try { localStorage.setItem(k, JSON.stringify(esta ? l.filter(x => x !== id) : [...l, id])); } catch { /* modo privado */ }
  avisar();
  return !esta;
};
export const silenciado = id => lista('cdv:charla:mudos').includes(id);
export const bloqueado = id => lista('cdv:charla:vetados').includes(id);
export const silenciar = alternar('cdv:charla:mudos');
export const bloquear = alternar('cdv:charla:vetados');

const ESPERA = 7000; // lo que se espera el «le ha llegado»
/** Envía un mensaje y va cambiando su estado: 'enviando', 'llegado', 'perdido' (no estaba) o 'fallo' (con su motivo). */
export async function escribir(para, texto, repetido) {
  const c = charla(para);
  if (repetido) c.mensajes = c.mensajes.filter(m => m !== repetido);
  const m = { id: crypto.randomUUID(), mio: true, texto, estado: 'enviando' };
  c.mensajes.push(m);
  avisar();
  try {
    await enviarMensaje({ de: miPersona(), para, id: m.id, texto, acuse, pase: paseVale(c) ? c.pase : undefined });
    setTimeout(() => { if (m.estado === 'enviando') { m.estado = 'perdido'; avisar(); } }, ESPERA);
  } catch (e) {
    Object.assign(m, { estado: 'fallo', motivo: e.message });
    mirarPermiso(true); // puede que algo haya cambiado: apagado, solo gestores…
  }
  avisar();
}

function recibir({ id, de, texto, acuse: suyo, pase }) {
  if (typeof texto !== 'string' || !persona(de) || bloqueado(de)) return; // al bloqueado no se le dice: le sale que no ha llegado
  const c = charla(de);
  if (c.mensajes.some(m => m.id === id)) return;
  c.mensajes.push({ id, mio: false, texto });
  if (pase) c.pase = pase;
  acusarRecibo(suyo, id).catch(() => {});
  if (abierta !== de) {
    c.sinLeer++;
    if (!silenciado(de)) avisoMensaje(de, texto);
  }
  avisar();
}

// ---- La conexión: mi buzón y mis «le ha llegado» ----------------------------------------------
const acuse = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
let canales = [], conexion = null; // conexion: { cliente } mientras la de js/presencia.js está abierta a mi nombre
async function ajustarCanales() {
  const con = conexion, debe = !!con && CHAT.activo && !!config()?.chat_activo;
  if (!debe && canales.length) { // apagados por un gestor: se deja de escuchar
    canales.forEach(c => con?.cliente.removeChannel(c).catch(() => {}));
    canales = [];
  }
  if (!debe || canales.length || con.abriendo) return;
  con.abriendo = true;
  try {
    const buzon = await miBuzon(), { cliente } = con;
    if (con !== conexion) return;
    const oir = (tema, evento, f) => { const c = cliente.channel(tema).on('broadcast', { event: evento }, ({ payload }) => f(payload ?? {})); c.subscribe(); return c; };
    canales = [oir(buzon, 'mensaje', recibir), oir(`acuse:${acuse}`, 'recibido', ({ id }) => {
      for (const c of charlas.values()) for (const m of c.mensajes) if (m.id === id && m.mio) m.estado = 'llegado';
      avisar();
    })];
  } catch (e) { console.warn(`Mensajes: ${e.message}`); } finally { con.abriendo = false; }
}
conConexion({
  abrir(cliente, quien) { conexion = quien ? { cliente } : null; ajustarCanales(); },
  cerrar() {
    for (const c of canales) { c.unsubscribe().catch(() => {}); c.teardown(); }
    canales = [];
    conexion = null;
  },
});

// ---- Aviso de un mensaje, en cualquier pantalla --------------------------------------------------
let aviso = null, finAviso = 0;
const quitarAviso = () => { clearTimeout(finAviso); aviso?.remove(); aviso = null; };
function avisoMensaje(de, texto) {
  quitarAviso();
  const a = aviso = document.createElement('button');
  a.type = 'button';
  a.className = 'charla-aviso';
  a.innerHTML = html`${avatar(persona(de))}<span><strong>${alias(persona(de))}</strong><small>${texto}</small></span><b class="boton mini">Responder</b>`;
  a.setAttribute('aria-label', `Mensaje de ${alias(persona(de))}: ${texto}`);
  a.addEventListener('click', () => { quitarAviso(); abrirCharla(de); });
  // Si hay una ventana abierta, dentro de ella: lo de fuera queda debajo y no se puede tocar. Como popover sale por encima de todo.
  ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body).append(a);
  if (a.showPopover) { a.popover = 'manual'; a.showPopover(); }
  finAviso = setTimeout(quitarAviso, 7000);
}

// ---- Abrir ------------------------------------------------------------------------------------------
const ventana = (nombre, ...args) => traer(() => import('./charla.js')).then(m => m[nombre](...args)).catch(e => mensaje(e.message, { error: true }));
export const abrirCharla = id => ventana('verCharla', id);
/** Al tocar a alguien: su conversación, o su ficha si no se le puede escribir. */
export function tocar(id) {
  if (puedeEscribir(id) || charlas.get(id)?.mensajes.length) return abrirCharla(id);
  location.hash = id.startsWith('t') ? `#/tecnico/${id.slice(1)}` : `#/jugador/${id}`;
}

/** Los que se enseñan: primero con mensajes sin leer, luego los que están y al final con quien se habló y se ha ido. */
export function gente() {
  const yo = miPersona(), dentro = quienesDentro().filter(id => id !== yo);
  const idos = [...charlas].filter(([id, c]) => c.mensajes.length && !dentro.includes(id) && persona(id)).map(([id]) => id);
  const orden = (a, b) => (b.sinLeer > 0) - (a.sinLeer > 0) || b.esta - a.esta || alias(a.p).localeCompare(alias(b.p), 'es');
  return [...dentro, ...idos].map(id => ({ id, p: persona(id), esta: dentro.includes(id), sinLeer: charlas.get(id)?.sinLeer ?? 0, escribe: puedeEscribir(id) })).sort(orden);
}
export const numero = n => n > 0 && html`<b class="charla-numero"><i aria-hidden="true">${n > 9 ? '9+' : n}</i><em class="oculto">, ${plural(n, 'mensaje sin leer', 'mensajes sin leer')}</em></b>`;

// ---- La tira de Inicio y el botón de la cabecera -------------------------------------------------------
const seVe = () => CHAT.entrada && PRESENCIA.activo && !!miPersona();
function dentroTira() {
  const g = gente(), n = g.filter(x => x.esta).length;
  const solo = estado.sinConexion ? 'Sin conexión' : presenciaLista() ? 'Ahora mismo solo estás tú' : 'Mirando quién está';
  return html`<p><i class="${n > 0 && 'viva'}"></i>Ahora en la app<small>${n > 0 && plural(n, 'activo')}</small></p>
    ${g.length ? html`<ul data-tira>${g.map(x => html`<li><button type="button" data-tocar="${x.id}" class="${!x.esta && 'ido'}">${avatar(x.p)}${numero(x.sinLeer)}<span>${aliasCorto(x.p)}</span></button></li>`)}</ul>`
      : html`<div class="tira-solo">${avatar(persona(miPersona()))}<span>${solo}</span></div>`}`;
}
/** El hueco de la tira, para la vista de Inicio. Se rellena y se repinta solo. */
export const tiraActivos = () => CHAT.entrada === 'INICIO' && seVe() && html`<section class="tira-activos" data-activos aria-label="Ahora en la app">${dentroTira()}</section>`;

let boton = null;
function pintarBotonActivos() {
  const si = CHAT.entrada === 'CABECERA' && seVe();
  document.querySelector('.cabecera').classList.toggle('con-activos', si);
  if (!si) { boton?.remove(); boton = null; return; }
  if (!boton) {
    boton = Object.assign(document.createElement('button'), { type: 'button', className: 'activos-boton' });
    boton.addEventListener('click', () => ventana('verActivos'));
    document.querySelector('.cabecera-acciones').prepend(boton);
  }
  const g = gente(), n = g.filter(x => x.esta).length;
  boton.innerHTML = html`<i class="${n > 0 && 'viva'}"></i>${n}<span class="oculto"> activos ahora</span>${numero(g.reduce((s, x) => s + x.sinLeer, 0))}`;
}
let antes = '';
function repintar() {
  pintarBotonActivos();
  const caja = document.querySelector('[data-activos]');
  if (!caja) return;
  const nuevo = dentroTira().toString();
  if (nuevo === antes && caja.dataset.lista) return; // sin cambios: que no parpadeen las fotos
  antes = nuevo;
  caja.dataset.lista = '1';
  const x = caja.querySelector('[data-tira]')?.scrollLeft, foco = caja.contains(document.activeElement) && document.activeElement.dataset.tocar;
  caja.innerHTML = nuevo;
  if (x) caja.querySelector('[data-tira]')?.scrollTo({ left: x, behavior: 'instant' });
  if (foco) caja.querySelector(`[data-tocar="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-activos] [data-tocar]'); if (b) tocar(b.dataset.tocar); });

function alDia() {
  if (duenoCharlas !== miPersona()) { duenoCharlas = miPersona(); charlas.clear(); quitarAviso(); }
  mirarPermiso();
  ajustarCanales();
  repintar();
}
alCambiar(() => setTimeout(alDia)); // después de que js/app.js repinte la vista
addEventListener('cdv:jugador', () => setTimeout(alDia));
addEventListener('cdv:dentro', () => { mirarPermiso(); repintar(); });
addEventListener('cdv:charla', repintar);
document.addEventListener('visibilitychange', () => { if (!document.hidden) mirarPermiso(); });
