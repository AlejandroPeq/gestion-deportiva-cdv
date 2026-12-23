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
import { quienesDentro, conConexion } from './presencia.js';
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
let dueno = null; // de quién son: si se cambia de nombre, se borran
let deAntes = { id: null, hasta: 0 }; // el nombre que se acaba de dejar: sigue conectado unos segundos y no es otra persona
function mirarDueno() {
  const yo = miPersona();
  if (dueno === yo) return;
  if (dueno) {
    const dura = PRESENCIA.margen * 1000 + 3000;
    deAntes = { id: dueno, hasta: Date.now() + dura };
    setTimeout(repintar, dura + 50); // si de verdad hay otro con ese nombre, sale entonces
  }
  dueno = yo;
  charlas.clear();
  quitarAviso();
}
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
    c.cuando = Date.now();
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

/** Los que se enseñan, nunca uno mismo: primero con mensajes sin leer, luego los que están y al final con quien se habló y se ha ido. */
export function gente() {
  mirarDueno(); // antes de pintar: al cambiar de nombre, la vista se repinta en el acto
  const mios = [dueno, Date.now() < deAntes.hasta && deAntes.id], dentro = quienesDentro().filter(id => !mios.includes(id));
  const idos = [...charlas].filter(([id, c]) => c.mensajes.length && !dentro.includes(id) && persona(id)).map(([id]) => id);
  const orden = (a, b) => (b.sinLeer > 0) - (a.sinLeer > 0) || b.esta - a.esta || alias(a.p).localeCompare(alias(b.p), 'es');
  return [...dentro, ...idos].map(id => ({ id, p: persona(id), esta: dentro.includes(id), sinLeer: charlas.get(id)?.sinLeer ?? 0, escribe: puedeEscribir(id) })).sort(orden);
}
export const numero = n => n > 0 && html`<b class="charla-numero"><i aria-hidden="true">${n > 9 ? '9+' : n}</i><em class="oculto">, ${plural(n, 'mensaje sin leer', 'mensajes sin leer')}</em></b>`;

// ---- La tira de Inicio y el botón de la cabecera -------------------------------------------------------
/** La ve quien ha dicho quién es y, solo para mirar, el gestor que no lo ha dicho. */
const seVe = () => !!CHAT.entrada && PRESENCIA.activo && (!!miPersona() || (CHAT.gestorSinNombre && estado.esEditor));
export const textoNadie = () => (miPersona() ? CHAT.nadie.yo : CHAT.nadie.gestor);
// Solo los círculos: sin título, sin contador y, si no hay nadie más, sin hueco. Quien entra y quien sale lo hace animado.
const enTira = () => gente().filter(x => x.esta || x.sinLeer); // quien se ha ido solo sigue si ha dejado algo sin leer
const fotos = new Map(); // id -> su foto tal como está pintada, para no tocarla si no cambia
const foto = x => { const f = avatar(x.p).toString(); fotos.set(x.id, f); return f; };
const circulo = x => html`<li data-id="${x.id}"><button type="button" data-tocar="${x.id}" title="${alias(x.p)}" class="${!x.esta && 'ido'}"><span data-foto>${avatar(x.p)}</span><span data-numero>${numero(x.sinLeer)}</span><span class="${!CHAT.nombres && 'oculto'}">${aliasCorto(x.p)}</span></button></li>`;
/** La tira, para la vista de Inicio. Está siempre, pero escondida del todo mientras no haya nadie. Se pone al día sola. */
export function tiraActivos() {
  if (CHAT.entrada !== 'INICIO' || !seVe()) return '';
  const g = ocultos ? [] : enTira();
  g.forEach(foto);
  return html`<section class="tira-activos" data-activos aria-label="Quién está en la app" ${!g.length && 'hidden'}><ul data-tira>${g.map(circulo)}</ul></section>`;
}

const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const SUAVE = { duration: 480, easing: 'cubic-bezier(.45, 0, .2, 1)' };
/** Abre o cierra el hueco de la tira sin que salte lo de debajo. */
function moverHueco(caja, abrir) {
  if (!caja.hidden === abrir && !caja.dataset.va) return;
  if (caja.dataset.va === String(abrir)) return; // ya va hacia ahí
  const medidas = () => { const c = getComputedStyle(caja); return { height: c.height, marginTop: c.marginTop, marginBottom: c.marginBottom, opacity: c.opacity }; };
  const rejilla = getComputedStyle(caja.parentElement), hueco = rejilla.display === 'grid' ? parseFloat(rejilla.rowGap) || 0 : 0;
  const cerrada = { height: '0px', marginTop: '0px', marginBottom: `${-hueco}px`, opacity: 0 };
  const desde = caja.hidden ? cerrada : medidas();
  caja.getAnimations().forEach(a => a.cancel());
  caja.hidden = false;
  const abierta = medidas(), arriba = caja.getBoundingClientRect().bottom < 0;
  const fin = () => { delete caja.dataset.va; if (!abrir) { caja.hidden = true; caja.firstElementChild.replaceChildren(); } };
  if (arriba || quieto.matches || document.hidden) { // si queda por encima de lo que se ve, tampoco se mueve lo que se está leyendo
    const antes = document.documentElement.scrollHeight - (abrir ? caja.offsetHeight : 0);
    fin();
    if (arriba && !CSS.supports('overflow-anchor', 'auto')) scrollBy({ top: document.documentElement.scrollHeight - antes, behavior: 'instant' });
    return;
  }
  caja.dataset.va = abrir;
  caja.animate([desde, abrir ? abierta : cerrada], SUAVE).onfinish = fin;
}

function entrar(li, orden) {
  if (quieto.matches) return;
  li.style.setProperty('--orden', orden);
  li.classList.add('entra');
  setTimeout(() => li.classList.remove('entra'), 2400 + orden * 90);
}
function salir(li) {
  li.dataset.sale = '1';
  if (quieto.matches) return li.remove();
  const hueco = parseFloat(getComputedStyle(li.parentElement).columnGap) || 0;
  li.animate([{ width: `${li.offsetWidth}px`, marginRight: '0px', scale: 1, opacity: 1 }, { scale: .3, opacity: 0, offset: .6 }, { width: '0px', marginRight: `${-hueco}px`, scale: .3, opacity: 0 }], { ...SUAVE, fill: 'forwards' }).onfinish = () => li.remove();
}
/** Pone al día los círculos sin rehacerlos: entra uno, sale otro o cambia de sitio. */
function ponerTira(caja) {
  const ul = caja.querySelector('[data-tira]'), g = ocultos ? [] : enTira();
  const hay = new Map([...ul.children].filter(li => !li.dataset.sale).map(li => [li.dataset.id, li]));
  const estaba = new Map([...hay.values()].map(li => [li, li.offsetLeft]));
  hay.forEach((li, id) => { if (!g.some(x => x.id === id)) salir(li); });
  let sitio = ul.firstElementChild, nuevos = 0;
  for (const x of g) {
    let li = hay.get(x.id);
    if (!li) {
      ul.insertAdjacentHTML('beforeend', circulo(x));
      li = ul.lastElementChild;
      foto(x);
      entrar(li, nuevos++);
    } else {
      const b = li.firstElementChild, n = html`${numero(x.sinLeer)}`.toString(), f = fotos.get(x.id);
      b.classList.toggle('ido', !x.esta);
      if (b.querySelector('[data-numero]').innerHTML !== n) b.querySelector('[data-numero]').innerHTML = n;
      if (foto(x) !== f) b.querySelector('[data-foto]').innerHTML = fotos.get(x.id);
    }
    while (sitio?.dataset.sale) sitio = sitio.nextElementSibling;
    if (li === sitio) sitio = sitio.nextElementSibling; else ul.insertBefore(li, sitio);
  }
  moverHueco(caja, g.length > 0);
  if (!quieto.matches) estaba.forEach((x, li) => { const d = x - li.offsetLeft; if (d && !li.dataset.sale) li.animate([{ translate: `${d}px` }, { translate: '0px' }], SUAVE); });
}

// Cada uno puede quitar los círculos desde su cuenta. Se guarda en este dispositivo y solo cambia lo que ve él.
const OCULTOS = 'cdv:activos:ocultos';
let ocultos = false;
try { ocultos = !!localStorage.getItem(OCULTOS); } catch { /* modo privado */ }
export const activosOcultos = () => ocultos;
export const sePuedenOcultar = () => CHAT.entrada === 'INICIO' && seVe();
export function ocultarActivos(si) {
  ocultos = si;
  try { si ? localStorage.setItem(OCULTOS, '1') : localStorage.removeItem(OCULTOS); } catch { /* dura esta visita */ }
  repintar();
}

/** En la cabecera: el botón de CHAT.entrada = 'CABECERA' o, con los círculos ocultos, un punto vivo con cuántos hay. Sin nadie, nada. */
let boton = null;
function pintarBotonActivos() {
  const punto = ocultos && sePuedenOcultar(), g = punto ? enTira() : gente(), si = (punto || CHAT.entrada === 'CABECERA') && seVe() && g.length > 0;
  document.querySelector('.cabecera').classList.toggle('con-activos', si && !punto);
  document.querySelector('.cabecera').classList.toggle('con-punto', si && punto);
  if (!si) { boton?.remove(); boton = null; return; }
  if (!boton) {
    boton = Object.assign(document.createElement('button'), { type: 'button', className: punto ? 'activos-punto' : 'activos-boton' });
    if (punto) boton.innerHTML = '<i></i><span class="activos-cara"></span><b class="activos-globo"></b>';
    boton.addEventListener('click', () => { // si te escribe uno solo, a su conversación
      const de = punto ? quienEscribe() : [];
      if (de.length === 1) tocar(de[0].id); else ventana('verActivos');
    });
    document.querySelector('.cabecera-acciones').prepend(boton);
  }
  const n = g.filter(x => x.esta).length, sin = g.reduce((s, x) => s + x.sinLeer, 0);
  if (!punto) { boton.innerHTML = html`<i class="${n > 0 && 'viva'}"></i>${n}<span class="oculto"> activos ahora</span>${numero(sin)}`; return; }
  // Cuántos hay. Si te han escrito, sale del punto la cara del último, con un globo y cuántos mensajes hay sin leer.
  const [bola, cara, globo] = boton.children, de = quienEscribe()[0], poner = (e, v) => { if (e.dataset.v === v) return false; e.dataset.v = v; return true; };
  boton.classList.toggle('mensajes', !!de);
  boton.setAttribute('aria-label', [plural(n, 'activo ahora', 'activos ahora'), sin && `${plural(sin, 'mensaje sin leer', 'mensajes sin leer')}, de ${alias(de.p)}`].filter(Boolean).join('. '));
  // Solo lo que cambia: que las ondas no vuelvan a empezar.
  const bota = (e, escala) => { if (!quieto.matches) e.animate([{ scale: 1 }, { scale: escala }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); };
  if (n && poner(bola, String(n))) { if (bola.textContent) bota(bola, 1.3); bola.textContent = n; }
  if (de && poner(cara, de.id)) cara.innerHTML = avatar(de.p);
  if (de && poner(globo, String(sin))) { if (globo.textContent) bota(globo, 1.35); globo.textContent = sin > 9 ? '9+' : sin; }
  if (!de) { cara.dataset.v = globo.dataset.v = ''; globo.textContent = ''; }
}
/** Los que tienen mensajes sin leer, el último en escribir primero. */
const quienEscribe = () => gente().filter(x => x.sinLeer).sort((a, b) => charlas.get(b.id).cuando - charlas.get(a.id).cuando);
function repintar() {
  pintarBotonActivos();
  const caja = document.querySelector('[data-activos]');
  if (caja) ponerTira(caja);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-activos] [data-tocar]'); if (b) tocar(b.dataset.tocar); });

function alDia() {
  mirarDueno();
  mirarPermiso();
  ajustarCanales();
  repintar();
}
alCambiar(() => setTimeout(alDia)); // después de que js/app.js repinte la vista
addEventListener('cdv:jugador', () => setTimeout(alDia));
addEventListener('cdv:dentro', () => { mirarPermiso(); repintar(); });
addEventListener('cdv:charla', repintar);
addEventListener('cdv:edades', () => mirarPermiso(true));
document.addEventListener('visibilitychange', () => { if (!document.hidden) mirarPermiso(); });
