// Avisos push: alta, preferencias y baja de este móvil.
// El envío está en supabase/functions/enviar-push y en los SQL 13 (equipo) y 15 (personales).
import { estado, alCambiar, refrescar, rpc, rpcJugador, hayTabla, hayColumna, tablaLeida } from './datos.js';
import { SUPABASE_URL } from './config.js';
import { html, hoja, plantilla, mensaje } from './ui.js';
import { miJugador, ponerJugador, campoJugador, montarJugador, revisarEleccion, pinesDe, avisoUnaVez, unido } from './identidad.js';

const TIPOS = [
  ['convocatoria', 'Partidos y convocatoria', 'Al subirla o cambiarla, si te falta confirmarla, para decir si puedes ir y si hay un amistoso nuevo'],
  ['recordatorio', 'Recordatorio de la convocatoria', 'Unas 2 horas antes de la hora de convocatoria'],
  ['eventos', 'Comidas y eventos', 'Al publicar un plan, si te falta responder o votar, y ese mismo día'],
  ['entrenos', 'Entrenos y estrategia', 'Al poner un entreno y al compartir una jugada. Solo si has dicho quién eres'],
  ['club', 'Ideas y pedidos de ropa', 'Cuando alguien propone una idea o se abre un pedido'],
  ['cumples', 'Cumpleaños', 'El día del cumple de un compañero, para felicitarle'],
];
// Avisos que llegaron después: cada uno con la tabla (o tabla.columna) de su SQL: 26_eventos.sql, 36_cumpleanos.sql y
// 41_avisos_novedades.sql. Sin ella, la base de datos no los admite. Los móviles que ya tenían avisos los estrenan una vez.
const NUEVOS = { eventos: 'eventos', cumples: 'felicitaciones', entrenos: 'configuracion.avisos_novedades', club: 'configuracion.avisos_novedades' };
/** true si en esta visita se ha comprobado que la base de datos lo admite. */
const admitido = t => { const [tabla, columna] = NUEVOS[t].split('.'); return tablaLeida(tabla) && (!columna || hayColumna(tabla, columna)); };
const tipos = () => TIPOS.filter(([t]) => !NUEVOS[t] || (NUEVOS[t].includes('.') ? admitido(t) : hayTabla(NUEVOS[t])));
/** Los nuevos que este móvil aún no ha estrenado. */
const porEstrenar = g => Object.keys(NUEVOS).filter(t => !!g && !g[t] && admitido(t));
/** Los que quedan estrenados al guardar: los de antes y los que se han enseñado o añadido ahora (`vistos`). */
const estrenados = vistos => Object.fromEntries(Object.keys(NUEVOS).map(t => [t, vistos.includes(t) || !!leer()?.[t]]));
// Solo llegan al móvil de ese jugador: hay que decir quién es.
const PERSONALES = [
  ['multas', 'Mis multas, cuotas y ropa', 'Al ponerte una multa, si se duplica, si te falta algo por pagar o elegir talla y cuando tu ropa ha llegado'],
  ['sanciones', 'Sanción por amarillas', 'Al llegar a 5 y perderte un partido'],
  ['hazanas', 'Mis logros', 'Goles, portería a cero y partidos jugados'],
];
const esPersonal = t => PERSONALES.some(([p]) => p === t);
const GUARDADO = 'cdv:avisos'; // { avisos, personales, endpoint, visto, usuario, jugador, eventos... } de este móvil
const INVITADO = 'cdv:avisos:invitado'; // { veces, cuando }: las veces que se le ha ofrecido activarlos
const UN_DIA = 86_400_000;

const soportado = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch { return null; } };
const anotar = v => { try { v ? localStorage.setItem(GUARDADO, JSON.stringify(v)) : localStorage.removeItem(GUARDADO); } catch { /* modo privado */ } };
const activos = () => { const a = soportado && Notification.permission === 'granted' && leer()?.avisos; return a?.length ? a : null; };

// ---- Clave del servidor -------------------------------------------------------
// Sin ella (función sin desplegar, sin red) no se ofrece activar nada.
let clave = null, pidiendo = null;
const pedirClave = () => pidiendo ??= fetch(`${SUPABASE_URL}/functions/v1/enviar-push`)
  .then(r => (r.ok ? r.json() : {})).then(r => { clave = r.clave ?? null; })
  .catch(() => { pidiendo = null; }).finally(repintar);

const aBytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const aTexto = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// ---- Suscripción --------------------------------------------------------------
async function suscribir(avisos, vistos, personales = leer()?.personales) {
  const yo = miJugador(); // el mismo en la base de datos y aquí, aunque cambie mientras se guarda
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
  await rpcJugador('guardar_suscripcion_push', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth, p_avisos: avisos, p_jugador: yo });
  anotar({ avisos, personales, jugador: yo, endpoint, visto: Date.now(), usuario: estado.usuario?.id ?? leer()?.usuario ?? null, ...estrenados(vistos) });
}

async function desactivar() {
  const s = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  const endpoint = s?.endpoint ?? leer()?.endpoint;
  if (endpoint) await rpc('borrar_suscripcion_push', { p_endpoint: endpoint });
  await s?.unsubscribe();
  anotar(null);
  anotarInvitado({ veces: VECES, cuando: Date.now() }); // los ha quitado él: no se le vuelven a ofrecer
}

/**
 * Qué avisos tocan según quién es este móvil. Sin jugador, los personales no se mandan, pero se guardan en
 * `personales` y vuelven en cuanto dice quién es. Si los activó sin ser nadie, entonces los recibe todos.
 */
function deAhora(g, estrena) {
  const generales = [...new Set([...g.avisos.filter(t => !esPersonal(t)), ...estrena])];
  const personales = g.jugador ? g.avisos.filter(esPersonal) : g.personales ?? PERSONALES.map(([t]) => t);
  return { personales, avisos: miJugador() ? [...generales, ...personales] : generales };
}

/** Una vez al día, al entrar un gestor o al cambiar de jugador se confirma que el móvil sigue dado de alta. */
let revisado = null; // usuario y jugador con los que ya se ha intentado
let guardando = false, revisando = false, pendiente = false;
async function revisar(cambio = false) {
  if (revisando) { pendiente ||= cambio; return; } // de uno en uno: el último cambio de jugador es el que queda
  const g = leer();
  const u = estado.usuario?.id ?? '';
  // Los móviles que ya tenían avisos estrenan los nuevos (eventos, cumpleaños...), una sola vez: después manda lo que elija cada uno.
  const estrena = porEstrenar(g);
  const quien = `${u}|${miJugador() ?? ''}|${estrena}`;
  if (guardando || (!cambio && revisado === quien) || !g || !soportado || !navigator.onLine || !unido()) return;
  if (Notification.permission !== 'granted') { anotar(null); return repintar(); } // lo ha quitado en los ajustes
  if (!cambio && Date.now() - g.visto < UN_DIA && (!u || u === g.usuario) && (g.jugador ?? null) === miJugador() && !estrena.length) return;
  revisado = quien;
  revisando = true;
  try {
    await pedirClave();
    if (!clave) throw new Error('sin la clave del servidor');
    const { avisos, personales } = deAhora(g, estrena);
    if (avisos.length) await suscribir(avisos, estrena, personales);
    else { // solo quería los personales y ya no hay jugador: se guardan para cuando vuelva a decir quién es
      if (g.endpoint) await rpc('borrar_suscripcion_push', { p_endpoint: g.endpoint });
      anotar({ ...g, avisos, personales, jugador: null, visto: Date.now() });
    }
    repintar();
  } catch (e) {
    console.warn('Avisos sin confirmar', e);
    setTimeout(() => { if (revisado === quien) revisado = null; }, 5 * 60_000); // se vuelve a probar sin tener que cerrar la app
  } finally {
    revisando = false;
    if (pendiente) { pendiente = false; revisar(true); }
  }
}

// ---- Ofrecerlos -----------------------------------------------------------------
// Decir quién eres no activa los avisos: el móvil exige pulsar un botón y dar permiso. A quien ya se ha
// identificado y no los tiene se le abre la ventana, como mucho tres veces y con tres días entre una y otra.
const VECES = 3;
const invitado = () => { try { return JSON.parse(localStorage.getItem(INVITADO)) ?? { veces: 0, cuando: 0 }; } catch { return { veces: 0, cuando: 0 }; } };
const anotarInvitado = v => { try { localStorage.setItem(INVITADO, JSON.stringify(v)); } catch { /* modo privado */ } };
let ofreciendo = false;
function faltaActivar() {
  if (!estado.cargado || !miJugador() || !unido() || leer() || (!soportado && !esIOS)) return false;
  if (soportado && Notification.permission === 'denied') return false; // ya ha dicho que no
  const { veces, cuando } = invitado();
  return veces < VECES && Date.now() - cuando > 3 * UN_DIA;
}
function ofrecer() {
  if (ofreciendo || !faltaActivar()) return;
  ofreciendo = true;
  setTimeout(() => {
    ofreciendo = false;
    // Con otra ventana abierta (el PIN, las novedades...), en cuanto se cierre.
    if (document.hidden || document.querySelector('dialog[open]')) return ofrecer();
    if (!faltaActivar()) return;
    anotarInvitado({ veces: invitado().veces + 1, cuando: Date.now() });
    abrirAvisos({ titulo: 'Activa tus avisos' });
  }, 3000);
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

export function abrirAvisos({ titulo = 'Avisos' } = {}) { // desde «Notificaciones» se llama «Preferencias»
  pedirClave(); // para tenerla lista al pulsar Activar
  if (esIOS && !instalada) return explicar('Instala la app', 'avisos-instalar');
  if (!soportado && !esIOS) return explicar('Avisos no disponibles', 'avisos-otro-navegador');
  if (!soportado) return explicar('Actualiza tu iPhone', 'avisos-ios-antiguo');
  if (Notification.permission === 'denied') return explicar('Avisos bloqueados', esIOS ? 'avisos-bloqueados-ios' : 'avisos-bloqueados');
  const a = activos(), ensenados = tipos().map(([t]) => t);
  const interruptor = ([t, nombre, detalle], marcado) => html`<label class="interruptor"><span>${nombre}<br><small>${detalle}</small></span><input type="checkbox" name="avisos" value="${t}" ${marcado && 'checked'}></label>`;
  hoja({
    titulo, boton: a ? 'Guardar' : 'Activar avisos',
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
      if (a && avisos.length) avisos.push(...a.filter(t => NUEVOS[t] && !ensenados.includes(t))); // los que hoy no se han podido enseñar siguen igual
      if (!avisos.length) throw new Error(a ? 'Elige al menos uno o pulsa Desactivar.' : 'Elige al menos un aviso.');
      revisarEleccion(d); // el PIN, antes de pedir permiso
      // Lo primero, sin esperas antes: el iPhone solo pregunta justo después de pulsar.
      if (await Notification.requestPermission() !== 'granted') throw new Error('No has dado permiso, así que no se pueden enviar avisos a este móvil.');
      await pedirClave();
      if (!clave) throw new Error('No hay conexión. Inténtalo de nuevo cuando la recuperes.');
      guardando = true; // que el cambio de jugador no lance otra alta a la vez
      try { await ponerJugador(d.get('jugador'), pinesDe(d)); await suscribir(avisos, ensenados); } finally { guardando = false; }
      repintar();
      mensaje(a ? 'Avisos actualizados' : 'Avisos activados');
    },
  });
}

// ---- Arranque -----------------------------------------------------------------
// Al llegar un aviso con la app abierta, se actualizan los datos.
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'aviso') refrescar(); });
alCambiar(() => { repintar(); revisar(); ofrecer(); });
repintar();
addEventListener('cdv:jugador', () => { revisar(true); ofrecer(); }); // se ha elegido en otra pantalla
revisar();
