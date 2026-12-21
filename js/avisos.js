// Avisos push: alta, preferencias y baja de este móvil.
// El envío está en supabase/functions/enviar-push y en los SQL 13 (equipo) y 15 (personales).
import { estado, alCambiar, refrescar, rpc, rpcJugador, hayTabla, tablaLeida } from './datos.js';
import { SUPABASE_URL } from './config.js';
import { html, hoja, plantilla, mensaje } from './ui.js';
import { miJugador, ponerJugador, campoJugador, montarJugador, revisarEleccion, pinesDe, avisoUnaVez, unido } from './identidad.js';

const TIPOS = [
  ['convocatoria', 'Convocatoria publicada', 'Al subirla o cambiarla, si te falta confirmarla y para decir si puedes ir'],
  ['recordatorio', 'Recordatorio de la convocatoria', 'Unas 2 horas antes de la hora de convocatoria'],
  ['eventos', 'Comidas y eventos', 'Al publicar un plan, si te falta responder o votar, y ese mismo día'],
  ['cumples', 'Cumpleaños', 'El día del cumple de un compañero, para felicitarle'],
];
// Avisos que llegaron después: cada uno con la tabla de su SQL (26_eventos.sql, 36_cumpleanos.sql).
// Sin ella, la base de datos no los admite. Los móviles que ya tenían avisos los estrenan una vez.
const NUEVOS = { eventos: 'eventos', cumples: 'felicitaciones' };
const tipos = () => TIPOS.filter(([t]) => !NUEVOS[t] || hayTabla(NUEVOS[t]));
/** Los nuevos que este móvil aún no ha estrenado. */
const porEstrenar = g => Object.keys(NUEVOS).filter(t => !!g && !g[t] && tablaLeida(NUEVOS[t]));
const estrenados = () => Object.fromEntries(Object.entries(NUEVOS).map(([t, tabla]) => [t, tablaLeida(tabla) || !!leer()?.[t]]));
// Solo llegan al móvil de ese jugador: hay que decir quién es.
const PERSONALES = [
  ['multas', 'Mis multas, cuotas y ropa', 'Al ponerte una multa, si se duplica, si te falta algo por pagar o elegir talla y cuando tu ropa ha llegado'],
  ['sanciones', 'Sanción por amarillas', 'Al llegar a 5 y perderte un partido'],
  ['hazanas', 'Mis logros', 'Goles, portería a cero y partidos jugados'],
];
const esPersonal = t => PERSONALES.some(([p]) => p === t);
const GUARDADO = 'cdv:avisos'; // { avisos, endpoint, visto, usuario, jugador, eventos } de este móvil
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
  await rpcJugador('guardar_suscripcion_push', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_avisos: avisos, p_jugador: miJugador() });
  anotar({ avisos, jugador: miJugador(), endpoint, visto: Date.now(), usuario: estado.usuario?.id ?? leer()?.usuario ?? null, ...estrenados() });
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
  // Los móviles que ya tenían avisos estrenan los nuevos (eventos, cumpleaños), una sola vez: después manda lo que elija cada uno.
  const estrena = porEstrenar(g);
  const quien = `${u}|${miJugador() ?? ''}|${estrena}`;
  if (guardando || revisado === quien || !g || !soportado || !navigator.onLine || !unido()) return;
  if (Notification.permission !== 'granted') { anotar(null); return repintar(); } // lo ha quitado en los ajustes
  if (Date.now() - g.visto < UN_DIA && (!u || u === g.usuario) && (g.jugador ?? null) === miJugador() && !estrena.length) return;
  revisado = quien;
  try {
    await pedirClave();
    if (!clave) return;
    const suyos = [...new Set([...g.avisos, ...estrena])];
    const avisos = miJugador() ? suyos : suyos.filter(t => !esPersonal(t));
    if (avisos.length) await suscribir(avisos); else await desactivar();
    repintar();
  } catch (e) { console.warn('Avisos sin confirmar', e); }
}

// ---- Acceso -------------------------------------------------------------------
// Desde la ventana del botón de la cuenta (formularios.js), con sesión o sin ella.
// Sin sesión y sin avisos, ese botón lleva un punto para que se descubran.
const boton = document.getElementById('cuenta');
// Supabase tarda en confirmar la sesión: si hay una guardada, el botón no llega a aparecer.
const conSesion = () => { try { return !!estado.usuario || Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch { return !!estado.usuario; } };
function repintar() {
  const a = activos();
  boton.classList.toggle('pendiente', !a && !conSesion());
}
export const avisosActivos = () => !!activos();

// ---- Hojas --------------------------------------------------------------------
/** Ventana de texto fijo: <template id="…"> de index.html. */
const explicar = (titulo, id) => hoja({ titulo, boton: 'Entendido', alEnviar() {}, cuerpo: plantilla(id) });

export function abrirAvisos() {
  pedirClave(); // para tenerla lista al pulsar Activar
  if (esIOS && !instalada) return explicar('Instala la app', 'avisos-instalar');
  if (!soportado && !esIOS) return explicar('Avisos no disponibles', 'avisos-otro-navegador');
  if (!soportado) return explicar('Actualiza tu iPhone', 'avisos-ios-antiguo');
  if (Notification.permission === 'denied') return explicar('Avisos bloqueados', esIOS ? 'avisos-bloqueados-ios' : 'avisos-bloqueados');
  const a = activos();
  const interruptor = ([t, nombre, detalle], marcado) => html`<label class="interruptor"><span>${nombre}<br><small>${detalle}</small></span><input type="checkbox" name="avisos" value="${t}" ${marcado && 'checked'}></label>`;
  hoja({
    titulo: 'Avisos', boton: a ? 'Guardar' : 'Activar avisos',
    extra: a && html`<button type="button" class="boton discreto-peligro" data-desactivar>Desactivar</button>`,
    cuerpo: html`${campoJugador('No soy jugador')}${avisoUnaVez()}
      <p>Elige qué quieres recibir en este móvil. Puedes cambiarlo cuando quieras.</p>
      <div class="avisos-grupo">${tipos().map(t => interruptor(t, !a || a.includes(t[0])))}</div>
      <div class="avisos-grupo" data-personales>${PERSONALES.map(t => interruptor(t, !a || a.includes(t[0]) || !miJugador()))}</div>`,
    alMontar(form, { cerrar, fallo }) {
      const personales = form.querySelector('[data-personales]');
      const ver = () => {
        personales.hidden = !form.elements.jugador.value;
        personales.querySelectorAll('input').forEach(i => { i.disabled = personales.hidden; }); // desactivados no se envían
      };
      form.elements.jugador.addEventListener('change', ver);
      ver();
      montarJugador(form); // crear o meter su PIN
      form.querySelector('[data-desactivar]')?.addEventListener('click', async e => {
        e.target.disabled = true;
        try { await desactivar(); cerrar(); repintar(); mensaje('Avisos desactivados'); }
        catch (err) { fallo(err.message); e.target.disabled = false; }
      });
    },
    async alEnviar(d) {
      const avisos = d.getAll('avisos');
      if (!avisos.length) throw new Error(a ? 'Elige al menos uno o pulsa Desactivar.' : 'Elige al menos un aviso.');
      revisarEleccion(d); // el PIN, antes de pedir permiso
      // Lo primero, sin esperas antes: el iPhone solo pregunta justo después de pulsar.
      if (await Notification.requestPermission() !== 'granted') throw new Error('No has dado permiso, así que no se pueden enviar avisos a este móvil.');
      await pedirClave();
      if (!clave) throw new Error('No hay conexión. Inténtalo de nuevo cuando la recuperes.');
      guardando = true; // que el cambio de jugador no lance otra alta a la vez
      try { await ponerJugador(d.get('jugador'), pinesDe(d)); await suscribir(avisos); } finally { guardando = false; }
      repintar();
      mensaje(a ? 'Avisos actualizados' : 'Avisos activados');
    },
  });
}

// ---- Arranque -----------------------------------------------------------------
// Al llegar un aviso con la app abierta, se actualizan los datos.
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'aviso') refrescar(); });
alCambiar(() => { repintar(); revisar(); });
repintar();
addEventListener('cdv:jugador', revisar); // se ha elegido en otra pantalla
revisar();
