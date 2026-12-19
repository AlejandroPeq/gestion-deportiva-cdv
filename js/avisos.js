// Avisos push: alta, preferencias y baja de este móvil.
// El envío está en supabase/functions/enviar-push y en los SQL 13 (equipo) y 15 (personales).
import { estado, alCambiar, refrescar, rpc } from './datos.js';
import { SUPABASE_URL } from './config.js';
import { html, icono, hoja, mensaje } from './ui.js';
import { miJugador, ponerJugador, campoJugador } from './identidad.js';

const TIPOS = [
  ['convocatoria', 'Convocatoria publicada', 'Al subirla o cambiarla, y si te falta confirmarla'],
  ['recordatorio', 'Recordatorio de la cita', 'Unas 2 horas antes de la hora de convocatoria'],
];
// Solo llegan al móvil de ese jugador: hay que decir quién es.
const PERSONALES = [
  ['multas', 'Mis multas', 'Al ponerte una, si se duplica y si está sin pagar'],
  ['sanciones', 'Sanción por amarillas', 'Al llegar a 5 y perderte un partido'],
  ['hazanas', 'Mis logros', 'Goles, portería a cero y partidos jugados'],
];
const esPersonal = t => PERSONALES.some(([p]) => p === t);
const GUARDADO = 'cdv:avisos'; // { avisos, endpoint, visto, usuario, jugador } de este móvil
const UN_DIA = 86_400_000;

const soportado = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch { return null; } };
const anotar = v => { try { v ? localStorage.setItem(GUARDADO, JSON.stringify(v)) : localStorage.removeItem(GUARDADO); } catch { /* modo privado */ } };
const activos = () => (soportado && Notification.permission === 'granted' && leer()?.avisos) || null;

// ---- Clave del servidor -------------------------------------------------------
// Sin ella (función sin desplegar, sin red) no se ofrece activar nada.
let clave = null, pidiendo = null;
const pedirClave = () => pidiendo ??= fetch(`${SUPABASE_URL}/functions/v1/enviar-push`)
  .then(r => (r.ok ? r.json() : {})).then(r => { clave = r.clave ?? null; })
  .catch(() => { pidiendo = null; }).finally(repintar);

const aBytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const aTexto = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// ---- Suscripción --------------------------------------------------------------
async function suscribir(avisos) {
  const registro = await navigator.serviceWorker.getRegistration();
  if (!registro) throw new Error('La app aún se está preparando. Recarga la página e inténtalo de nuevo.');
  await navigator.serviceWorker.ready;
  let s = await registro.pushManager.getSubscription();
  // Si las claves del servidor han cambiado, la suscripción antigua ya no sirve.
  const suya = s?.options.applicationServerKey;
  if (s && suya && aTexto(suya) !== clave) { await s.unsubscribe(); s = null; }
  try { s ??= await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clave) }); }
  catch (e) { console.warn(e); throw new Error('Este navegador no ha podido activar los avisos. Comprueba tu conexión o prueba con Chrome.'); }
  const { endpoint, keys } = s.toJSON();
  await rpc('guardar_suscripcion_push', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_avisos: avisos, p_jugador: miJugador() });
  anotar({ avisos, jugador: miJugador(), endpoint, visto: Date.now(), usuario: estado.usuario?.id ?? leer()?.usuario ?? null });
}

async function desactivar() {
  const s = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  const endpoint = s?.endpoint ?? leer()?.endpoint;
  if (endpoint) await rpc('borrar_suscripcion_push', { p_endpoint: endpoint });
  await s?.unsubscribe();
  anotar(null);
}

/** Una vez al día (o al entrar un gestor) se confirma que el móvil sigue dado de alta. */
let revisado = null; // usuario y jugador con los que ya se ha intentado
let guardando = false;
async function revisar() {
  const g = leer();
  const u = estado.usuario?.id ?? '';
  const quien = `${u}|${miJugador() ?? ''}`;
  if (guardando || revisado === quien || !g || !soportado || !navigator.onLine) return;
  if (Notification.permission !== 'granted') { anotar(null); return repintar(); } // lo ha quitado en los ajustes
  if (Date.now() - g.visto < UN_DIA && (!u || u === g.usuario) && (g.jugador ?? null) === miJugador()) return;
  revisado = quien;
  try {
    await pedirClave();
    if (!clave) return;
    const avisos = miJugador() ? g.avisos : g.avisos.filter(t => !esPersonal(t));
    if (avisos.length) await suscribir(avisos); else await desactivar();
    repintar();
  } catch (e) { console.warn('Avisos sin confirmar', e); }
}

// ---- Tarjeta de Inicio --------------------------------------------------------
const resumen = a => {
  const equipo = a.filter(t => !esPersonal(t)).length, mios = a.length - equipo;
  return [equipo && 'Convocatoria', mios && 'Personales'].filter(Boolean).join(' · ');
};
const contenido = () => {
  const a = activos();
  return html`${icono('campana')}<span class="avisos-texto"><strong>${a ? 'Avisos activados' : 'Avisos en el móvil'}</strong>
    <small>${a ? resumen(a) : 'Convocatoria, multas y logros'}</small></span>
    <button type="button" class="boton mini" data-avisos-abrir>${a ? 'Ajustar' : 'Activar'}</button>`;
};
// En un iPhone sin la app instalada también se ofrece: la hoja explica cómo instalarla.
const visible = () => !!activos() || (!!clave && (soportado || esIOS));

export function tarjetaAvisos() {
  if (soportado || esIOS) pedirClave();
  return html`<div class="pieza ancha avisos" data-avisos ${!visible() && 'hidden'}>${contenido()}</div>`;
}
function repintar() {
  document.querySelectorAll('[data-avisos]').forEach(d => { d.hidden = !visible(); d.innerHTML = contenido(); });
}
document.addEventListener('click', e => { if (e.target.closest('[data-avisos-abrir]')) abrir(); });

// ---- Hojas --------------------------------------------------------------------
const explicar = (titulo, texto, pasos) => hoja({
  titulo, boton: 'Entendido', alEnviar() {},
  cuerpo: html`<p>${texto}</p><ol class="pasos">${pasos.map(p => html`<li>${p}</li>`)}</ol>`,
});

function abrir() {
  if (esIOS && !instalada) {
    return explicar('Instala la app', 'En el iPhone, los avisos solo llegan si la app está en la pantalla de inicio. Hace falta iOS 16.4 o posterior.', [
      'Abre esta página en Safari y pulsa Compartir.', 'Elige "Añadir a pantalla de inicio".', 'Abre la app desde su icono y vuelve a pulsar Activar.']);
  }
  if (!soportado) return explicar('Actualiza tu iPhone', 'Los avisos necesitan iOS 16.4 o posterior.', ['Abre Ajustes > General > Actualización de software.']);
  if (Notification.permission === 'denied') {
    return explicar('Avisos bloqueados', 'Este dispositivo tiene bloqueados los avisos de la app.', esIOS
      ? ['Abre Ajustes > Notificaciones > CDV A.', 'Activa "Permitir notificaciones".', 'Vuelve aquí y pulsa Activar.']
      : ['Abre los ajustes del sitio: icono junto a la dirección o, en la app instalada, mantén pulsado su icono > Información.', 'Permite las notificaciones.', 'Vuelve aquí y pulsa Activar.']);
  }
  const a = activos();
  const interruptor = ([t, nombre, detalle], marcado) => html`<label class="interruptor"><span>${nombre}<br><small>${detalle}</small></span><input type="checkbox" name="avisos" value="${t}" ${marcado && 'checked'}></label>`;
  hoja({
    titulo: 'Avisos', boton: a ? 'Guardar' : 'Activar avisos',
    extra: a && html`<button type="button" class="boton discreto-peligro" data-desactivar>Desactivar</button>`,
    cuerpo: html`<p>Elige qué quieres recibir en este móvil. Puedes cambiarlo cuando quieras.</p>
      <div class="avisos-grupo">${TIPOS.map(t => interruptor(t, !a || a.includes(t[0])))}</div>
      ${campoJugador('No soy jugador')}
      <div class="avisos-grupo" data-personales>${PERSONALES.map(t => interruptor(t, !a || a.includes(t[0]) || !miJugador()))}</div>`,
    alMontar(form, { cerrar, fallo }) {
      const personales = form.querySelector('[data-personales]');
      const ver = () => {
        personales.hidden = !form.elements.jugador.value;
        personales.querySelectorAll('input').forEach(i => { i.disabled = personales.hidden; }); // desactivados no se envían
      };
      form.elements.jugador.addEventListener('change', ver);
      ver();
      form.querySelector('[data-desactivar]')?.addEventListener('click', async e => {
        e.target.disabled = true;
        try { await desactivar(); cerrar(); repintar(); mensaje('Avisos desactivados'); }
        catch (err) { fallo(err.message); e.target.disabled = false; }
      });
    },
    async alEnviar(d) {
      const avisos = d.getAll('avisos');
      if (!avisos.length) throw new Error(a ? 'Elige al menos uno o pulsa Desactivar.' : 'Elige al menos un aviso.');
      // Lo primero, sin esperas antes: el iPhone solo pregunta justo después de pulsar.
      if (await Notification.requestPermission() !== 'granted') throw new Error('No has dado permiso, así que no se pueden enviar avisos a este móvil.');
      await pedirClave();
      if (!clave) throw new Error('No hay conexión. Inténtalo de nuevo cuando la recuperes.');
      guardando = true; // que el cambio de jugador no lance otra alta a la vez
      try { ponerJugador(d.get('jugador')); await suscribir(avisos); } finally { guardando = false; }
      repintar();
      mensaje(a ? 'Avisos actualizados' : 'Avisos activados');
    },
  });
}

// ---- Arranque -----------------------------------------------------------------
// Al llegar un aviso con la app abierta, se actualizan los datos.
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'aviso') refrescar(); });
alCambiar(revisar);
addEventListener('cdv:jugador', revisar); // se ha elegido en otra pantalla
revisar();
