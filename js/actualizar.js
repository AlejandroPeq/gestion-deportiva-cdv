// Versiones nuevas: el service worker, la ventana de novedades y la recarga.
// Lo que se cuenta está en js/novedades.js.
import { estado } from './datos.js';
import { VERSION_APP, ACTUALIZACION } from './config.js';
import { fluir } from './fluido.js';
import { html, icono, hoja, trazo, diaLargo, mensaje } from './ui.js';

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const DESARROLLO = 'desarrollo';
const novedades = () => import('./novedades.js'); // solo cuando hacen falta: es un fichero largo

// ---- Qué ha visto este móvil ---------------------------------------------------
const VISTAS = 'cdv:novedades'; // títulos ya enseñados
const puntosDe = lista => lista.flatMap(n => n.puntos);
const leerVistas = () => { try { return JSON.parse(localStorage.getItem(VISTAS)); } catch { return null; } };
/** Las de gestores no se dan por vistas sin sesión de gestor: le saldrán cuando entre. */
const guardarVistas = (lista, todas = false) => {
  const antes = leerVistas() ?? [];
  const vistas = puntosDe(lista).filter(p => todas || !p.gestores || estado.esEditor || antes.includes(p.titulo)).map(p => p.titulo);
  try { localStorage.setItem(VISTAS, JSON.stringify(vistas)); } catch { /* modo privado */ }
};
// Quien instala la app por primera vez no tiene novedades; quien ya la usaba, las de la última fecha.
let estrena = false;
try { estrena = !Object.keys(localStorage).some(k => k.startsWith('cdv:')); } catch { estrena = true; }

function sinVer(lista) {
  const vistas = leerVistas();
  const puntos = vistas ? puntosDe(lista).filter(p => !vistas.includes(p.titulo)) : estrena ? [] : lista[0]?.puntos ?? [];
  return puntos.filter(p => !p.gestores || estado.esEditor);
}

// ---- Ventana --------------------------------------------------------------------
const MEJORAS = [{ seccion: 'app', titulo: 'Mejoras y correcciones', texto: 'Pequeños ajustes para que todo vaya mejor.' }];

/** Los puntos agrupados por sección, en el orden de SECCIONES. */
function grupos(puntos, secciones) {
  const de = p => (secciones[p.seccion] ? p.seccion : 'app');
  return html`<div class="nov-grupos">${Object.entries(secciones).map(([k, [ic, nombre]]) => [ic, nombre, puntos.filter(p => de(p) === k)]).filter(([, , ps]) => ps.length)
    .map(([ic, nombre, ps], i) => html`<section class="nov-grupo" style="--i:${i}"><h3><span class="nov-icono">${icono(trazo(ic) ? ic : 'hecho')}</span>${nombre}</h3>
      <ul>${ps.map(p => html`<li><strong>${p.titulo}</strong><small>${p.texto}</small></li>`)}</ul></section>`)}</div>`;
}

/** Hoja con la cabecera animada: la misma luz de Inicio, que se le devuelve al cerrar. */
function ventana({ titulo, version, cuerpo, boton, extra, alEnviar }) {
  const d = hoja({ titulo, boton, extra, alEnviar, cuerpo });
  d.classList.add('novedades');
  const cab = d.querySelector('header');
  cab.insertAdjacentHTML('afterbegin', html`<span class="luz" data-fluido></span>`.toString());
  if (version && version !== DESARROLLO) cab.querySelector('h2').insertAdjacentHTML('beforeend', html`<small>Versión ${version}</small>`.toString());
  fluir(cab.querySelector('.luz'));
  d.addEventListener('close', () => fluir(document.querySelector('#vista [data-fluido]')));
  return d;
}

/** Todas las novedades (js/novedades.js), por fecha: desde la ventana de Datos de la app. */
export const verNovedades = ({ NOVEDADES, SECCIONES }) => ventana({
  titulo: 'Novedades', version: VERSION_APP, boton: 'Entendido', alEnviar: () => {},
  cuerpo: html`${NOVEDADES.map(n => ({ ...n, puntos: n.puntos.filter(p => !p.gestores || estado.esEditor) })).filter(n => n.puntos.length)
    .map(n => html`<div><p class="nov-fecha">${diaLargo(n.fecha)}</p>${grupos(n.puntos, SECCIONES)}</div>`)}`,
});

// ---- Cuándo se enseña --------------------------------------------------------------
let sucio = () => false;
const ocupada = () => sucio() || !!document.querySelector('dialog[open]') || /\/directo$/.test(location.hash);
/** Espera a que no haya nada a medias (cambios sin guardar, otra ventana o un entreno en marcha). */
const cuandoSePueda = (f, vale = () => true) => {
  if (!document.hidden && !ocupada() && vale()) return f();
  setTimeout(() => cuandoSePueda(f, vale), 1500);
};

// La pantalla de carga (js/carga.js). Tras recargar la sigue la versión nueva.
const carga = window.cdvCarga;
let recargando = false, insistir = 0;
/** Abre la versión nueva. Si el móvil no atiende la recarga, se insiste con otra dirección. */
function recargar() {
  if (recargando) return;
  recargando = true;
  if (!document.hidden) carga?.abrir(ACTUALIZACION, VERSION_APP);
  carga?.avanzar(.35);
  location.reload();
  insistir = setTimeout(() => location.replace(`${location.pathname}?v=${Date.now()}${location.hash}`), 3000);
}

let ofrecida = false;
/** Ofrece la versión nueva contando lo que trae. `aplicar` la pone en marcha. */
async function ofrecer(aplicar) {
  if (ofrecida) return;
  ofrecida = true;
  // La app abierta es la antigua: las novedades y el número se piden a la publicada.
  const t = Date.now();
  await carga?.preparar(ACTUALIZACION);
  const [nov, conf] = await Promise.all([import(`./novedades.js?${t}`).catch(novedades), import(`./config.js?${t}`)].map(p => p.catch(() => null)));
  cuandoSePueda(() => {
    const todas = nov?.NOVEDADES ?? [], puntos = sinVer(todas);
    guardarVistas(todas);
    const d = ventana({
      titulo: 'Hay una versión nueva', version: conf?.VERSION_APP, boton: 'Actualizar',
      cuerpo: html`${grupos(puntos.length ? puntos : MEJORAS, nov?.SECCIONES ?? { app: ['hecho', 'La app'] })}`,
      extra: html`<button type="button" class="boton" data-cerrar>Luego</button>`,
      alEnviar() {
        d.classList.add('actualizando');
        d.querySelector('[data-enviar]').innerHTML = html`<i class="nov-giro"></i>Actualizando…`.toString();
        carga?.abrir(ACTUALIZACION, VERSION_APP);
        aplicar();
        // La ventana sigue debajo hasta que la página se recarga. Si se sale de la pantalla de carga sin haber cambiado, se cierra y se queda la app.
        return new Promise(seguir => addEventListener('cdv:carga-fuera', seguir, { once: true }));
      },
    });
  });
}

// ---- Service worker -----------------------------------------------------------------
function conServiceWorker() {
  const sw = navigator.serviceWorker;
  let controlada = !!sw.controller, espera = null, pedida = false, registro = null;
  const activar = () => {
    pedida = true;
    const nueva = registro?.waiting ?? espera; // puede haber salido otra desde que se ofreció
    nueva?.addEventListener('statechange', () => {
      if (nueva.state === 'activating') carga?.avanzar(.2);
      if (nueva.state === 'activated' && pedida) recargar(); // algún móvil no avisa del cambio (controllerchange)
    });
    // Si justo ahora la versión de antes estaba sirviendo algo, el navegador puede dejar el cambio en espera: se le insiste.
    const pedir = () => { if (nueva?.state === 'installed' && pedida) { nueva.postMessage('activar'); setTimeout(pedir, 250); } };
    pedir();
    const tope = setTimeout(recargar, 3000); // si el cambio no llega, se recarga igual
    // Ha preferido entrar sin esperar: no se le recarga la app por sorpresa.
    addEventListener('cdv:carga-fuera', () => { clearTimeout(tope); clearTimeout(insistir); pedida = recargando = false; }, { once: true });
  };
  const hayNueva = r => {
    if (!r.waiting || !sw.controller) return;
    espera = r.waiting;
    // Con el móvil en otra cosa se cambia de versión sin molestar; las novedades salen al volver.
    if (document.hidden && !ocupada()) espera.postMessage('activar');
    else ofrecer(activar);
  };
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => {
    registro = r;
    hayNueva(r);
    r.addEventListener('updatefound', () => {
      const nuevo = r.installing;
      nuevo?.addEventListener('statechange', () => { if (nuevo.state === 'installed') hayNueva(r); });
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) r.update().catch(() => {});
      else if (espera && !ocupada()) espera.postMessage('activar');
    });
  }).catch(e => console.warn('Sin modo sin conexión', e));
  // Cambia la versión: se recarga entera para no mezclar ficheros de las dos. Se espera a que la
  // nueva esté activa del todo: recargando a medias, algún móvil puede quedarse sin pintar nada.
  sw.addEventListener('controllerchange', () => {
    if (!controlada) { controlada = true; return; } // primera visita
    const seguir = () => (pedida || !ocupada() ? recargar() : ofrecer(recargar));
    const nuevo = sw.controller;
    if (!nuevo || nuevo.state === 'activated') return seguir();
    nuevo.addEventListener('statechange', () => { if (nuevo.state === 'activated') seguir(); });
  });
}

/** En desarrollo no hay service worker: se compara su VERSION. */
function enLocal() {
  const version = () => fetch('sw.js', { cache: 'no-store' }).then(r => r.text()).then(t => t.match(/VERSION = '(.+?)'/)?.[1]).catch(() => null);
  version().then(inicial => {
    const mirar = async () => { const v = await version(); if (inicial && v && v !== inicial) { inicial = v; ofrecer(recargar); } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) mirar(); });
    setInterval(mirar, 30000);
  });
}

/** La primera pantalla ya está pintada: si se venía de actualizar, se quita la de carga. */
export function yaSeVe() {
  if (!carga?.puesta) return;
  const igual = carga.anterior === VERSION_APP && VERSION_APP !== DESARROLLO;
  if (igual) { carga.cerrar(); mensaje(ACTUALIZACION.fallo, { error: true }); return; }
  // Dos fotogramas: lo pintado ya está en la pantalla. Con la app en segundo plano no hay fotogramas y va por tiempo.
  const lista = () => carga.lista();
  if (document.hidden) lista(); else requestAnimationFrame(() => requestAnimationFrame(lista));
}

/** Arranca todo. `haySucio` dice si la vista abierta tiene cambios sin guardar. */
export function vigilarVersion(haySucio) {
  sucio = haySucio;
  if ('serviceWorker' in navigator && (!local || location.search.startsWith('?sw'))) conServiceWorker();
  else if (local) enLocal();
  // Si se actualizó sin preguntar, las novedades se cuentan al entrar (no sobre la portada).
  if (estrena) { novedades().then(n => guardarVistas(n.NOVEDADES, true)).catch(() => {}); return; }
  setTimeout(() => novedades().then(({ NOVEDADES, SECCIONES }) => cuandoSePueda(() => {
    const puntos = sinVer(NOVEDADES);
    guardarVistas(NOVEDADES);
    if (puntos.length) ventana({ titulo: 'Novedades', version: VERSION_APP, boton: 'Entendido', alEnviar: () => {}, cuerpo: grupos(puntos, SECCIONES) });
  }, () => estado.cargado && /^#\/\w/.test(location.hash))).catch(() => {}), 1200); // si no llega, la próxima vez
}
