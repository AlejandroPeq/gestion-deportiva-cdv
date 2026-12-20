// Arranque, rutas por hash y acciones comunes a todas las vistas.
//
// Cada vista exporta por defecto:
//   seccion              apartado del menú que se marca como activo
//   titulo(params)       título de la página
//   pestanas             opcional: [[ruta, texto]], o una función de params que las da; van unidas al menú de abajo
//   pintar(params)       devuelve el contenido con `html`
//   acciones             { nombre(elemento) } para los [data-accion]
//   montar(el, params)   opcional, tras pintar
//   sucio()              opcional, true si hay cambios sin guardar
//   completa             opcional: pantalla completa; se pinta una vez y luego actualizar(el)
//   desmontar()          opcional, al salir de la vista
import { estado, entrenosPrivados, alCambiar, leerCache, refrescar, refrescarSiToca, elegirTemporada, guardar, fotoPerfil } from './datos.js';
import { temporadas } from './calculos.js';
import { CLUB } from './config.js';
import { aplicarMarca } from './marca.js';
import { latir, verMas } from './vistas/comunes.js';
import { fluir } from './fluido.js';
import './avisos.js'; // botón de ajustes y alta de este móvil
import { html, icono, mensaje, traer, vacio, confirmar, diaISO, aFecha } from './ui.js';

const RUTAS = [
  [/^$/, () => import('./vistas/portada.js')],
  [/^inicio$/, () => import('./vistas/inicio.js')],
  [/^plantilla$/, () => import('./vistas/plantilla.js')],
  [/^jugador\/([\w-]+)$/, () => import('./vistas/jugador.js')],
  [/^tecnico\/([\w-]+)$/, () => import('./vistas/tecnico.js')],
  [/^multas(?:\/(historial|podio))?$/, () => import('./vistas/multas.js')],
  [/^partidos(?:\/(resultados))?$/, () => import('./vistas/partidos.js')],
  [/^clasificacion$/, () => import('./vistas/clasificacion.js')],
  [/^partido\/([\w-]+)$/, () => import('./vistas/partido.js')],
  [/^partido\/([\w-]+)\/alineacion$/, () => import('./vistas/alineacion.js')],
  [/^partido\/([\w-]+)\/datos$/, () => import('./vistas/apuntes.js')],
  [/^partido\/([\w-]+)\/convocatoria$/, () => import('./vistas/convocatoria.js')],
  [/^estadisticas(?:\/(jugadores))?$/, () => import('./vistas/estadisticas.js')],
  // Entrenos: solo para gestores (el tercer valor marca las rutas privadas).
  [/^entrenos(?:\/(ejercicios|balance))?$/, () => import('./vistas/entrenos.js'), true],
  [/^entreno\/([\w-]+)(?:\/(asistencia|resumen))?$/, () => import('./vistas/entreno.js'), true],
  [/^entreno\/([\w-]+)\/directo$/, () => import('./vistas/directo.js'), true],
  [/^entreno\/([\w-]+)\/pizarra\/([\w-]+)$/, () => import('./vistas/pizarra.js'), true],
  [/^ejercicio\/([\w-]+)$/, () => import('./vistas/pizarra.js'), true],
];
const MENU = [['inicio', 'inicio', 'Inicio'], ['plantilla', 'plantilla', 'Plantilla'], ['multas', 'multas', 'Multas'], ['partidos', 'partidos', 'Partidos'], ['estadisticas', 'estadisticas', 'Datos']];
const ENTRENOS = ['entrenos', 'entrenos', 'Entrenos'];
/** Entrenos sale en el menú para los gestores, y sin conexión si este móvil ya los tiene guardados. */
const gestor = () => estado.esEditor || entrenosPrivados();
const menu = () => (gestor() ? [...MENU.slice(0, 4), ENTRENOS, MENU[4]] : MENU);

const $ = id => document.getElementById(id);
const el = $('vista');
let vista = null;
let params = [];
let rutaActual = null;
let turno = 0;
let finEntrada = 0;

// ---- Pintado ----------------------------------------------------------------
const ESQUELETO = '<div class="cargando"><i></i><i></i><i></i></div>';

function pintar() {
  pintarMarco();
  if (!vista) return;
  if (vista.completa && el.querySelector('.cubierta')) return vista.actualizar(el);
  if (!estado.cargado && !vista.completa) {
    el.innerHTML = estado.sinConexion
      ? vacio('No se han podido cargar los datos', 'Comprueba tu conexión y vuelve a intentarlo.', html`<button type="button" class="boton principal" data-accion="reintentar">Reintentar</button>`)
      : ESQUELETO;
    return;
  }
  document.title = `${vista.titulo(params)} · ${CLUB.siglas} ${CLUB.equipo}`;
  // Al repintar se conserva el foco del control que se acaba de usar.
  const foco = el.contains(document.activeElement) ? document.activeElement.closest('[data-accion]') : null;
  const selector = foco && Object.entries(foco.dataset).map(([k, v]) =>
    `[data-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}="${CSS.escape(v)}"]`).join('');
  el.innerHTML = vista.pintar(params);
  fluir(el.querySelector('[data-fluido]'));
  vista.montar?.(el, params);
  if (selector) el.querySelector(selector)?.focus({ preventScroll: true });
}

function pintarMarco() {
  const lista = temporadas(estado);
  const sel = $('temporada');
  sel.innerHTML = html`${lista.map(t => html`<option ${t === estado.temporada && 'selected'}>${t}</option>`)}`;
  sel.parentElement.hidden = lista.length < 2;
  const cuenta = $('cuenta');
  const foto = fotoPerfil();
  if (cuenta.dataset.foto !== foto) { // solo si cambia, para que la imagen no parpadee
    cuenta.dataset.foto = foto;
    cuenta.innerHTML = html`${icono('usuario')}${foto && html`<img src="${foto}" alt="" decoding="async">`}`;
  }
  cuenta.classList.toggle('activo', estado.esEditor);
  cuenta.setAttribute('aria-label', estado.usuario ? 'Tu cuenta' : 'Gestión del equipo');
  const aviso = $('aviso');
  aviso.hidden = !(estado.sinConexion && estado.cargado);
  if (!aviso.hidden) {
    aviso.textContent = 'Sin conexión. Estás viendo los últimos datos guardados.';
  }
}

function pintarMenu() {
  const pestanas = typeof vista?.pestanas === 'function' ? vista.pestanas(params) : vista?.pestanas, caja = document.querySelector('.pestanas');
  document.body.classList.toggle('con-pestanas', !!pestanas); // sube lo que flota sobre el menú
  caja.hidden = !pestanas;
  caja.innerHTML = html`${pestanas?.map(([ruta, texto]) => html`<a href="#/${ruta}" ${ruta === rutaActual && html`aria-current="page"`}>${texto}</a>`)}`;
  const nav = document.querySelector('.navegacion');
  nav.classList.toggle('seis', gestor());
  nav.innerHTML = html`${menu().map(([ruta, nombre, texto]) =>
    html`<a href="#/${ruta}" ${vista?.seccion === nombre && html`aria-current="page"`}>${icono(nombre)}<span>${texto}</span></a>`)}`;
}

// ---- Rutas ------------------------------------------------------------------
const rutaDe = () => location.hash.replace(/^#\/?/, '').replace(/\/$/, '');

// Cada entrada del historial guarda en `history.state` de dónde se venía:
//   id       identifica la entrada, para recuperar su posición al volver
//   rastro   [{ ruta, titulo }] de pantallas anteriores, sin repetir; la última es el origen
//   atras    true si el origen es justo la entrada anterior del historial
let entrada = null;
const posiciones = new Map(); // id -> { y, mazo, abiertos }
history.scrollRestoration = 'manual';

/** Prepara la entrada a la que se llega. Devuelve su posición si ya se había visitado. */
function anotarEntrada(ruta) {
  if (entrada) posiciones.set(entrada.id, { y: scrollY, mazo: el.querySelector('.mazo')?.scrollLeft, abiertos: [...el.querySelectorAll('details')].map(d => d.open) });
  if (!history.state?.id) {
    let rastro = [], atras = false;
    if (vista && !vista.completa) {
      const previo = entrada?.rastro ?? [];
      const k = previo.findIndex(x => x.ruta === ruta); // ya se pasó por ella: no se dan vueltas
      atras = k < 0;
      rastro = atras ? [...previo, { ruta: rutaActual, titulo: vista.titulo(params) }].slice(-10) : previo.slice(0, k);
    }
    history.replaceState({ id: `${Date.now()}-${turno}`, rastro, atras }, '');
  }
  entrada = history.state;
  return posiciones.get(entrada.id);
}
function recuperar(p) {
  el.classList.add('sin-animar'); // los desplegables aparecen ya abiertos, con su altura final
  el.querySelectorAll('details').forEach((d, i) => { if (p?.abiertos[i]) d.open = true; });
  if (p?.mazo) el.querySelector('.mazo')?.scrollTo({ left: p.mazo, behavior: 'instant' });
  scrollTo({ top: p?.y ?? 0, behavior: 'instant' });
  setTimeout(() => el.classList.remove('sin-animar'), 100);
}
el.addEventListener('click', e => {
  if (!e.target.closest('[data-volver]') || !entrada?.atras || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  history.back();
});

async function navegar() {
  const ruta = rutaDe();
  if (ruta === rutaActual) return;
  if (vista?.sucio?.()) {
    // Se vuelve a la pantalla con cambios mientras se pregunta.
    const destino = history.state;
    history.replaceState({ ...entrada, atras: false }, '', `#/${rutaActual}`);
    if (!await confirmar({ titulo: 'Cambios sin guardar', texto: 'Si sales ahora se perderán los cambios de esta pantalla.', boton: 'Salir sin guardar' })) {
      entrada = history.state; // la anterior del historial ya no es su origen
      return;
    }
    vista.descartar();
    history.replaceState(destino, '', `#/${ruta}`);
  }
  const mio = ++turno;
  const [patron, cargar] = RUTAS.find(([r]) => r.test(ruta)) ?? [];
  if (!patron) { location.replace('#/'); return; }
  let modulo;
  try { modulo = await traer(cargar); } catch (e) { mensaje(e.message, { error: true }); return; }
  if (mio !== turno) return;
  const primera = rutaActual === null;
  const cambiar = () => {
    const posicion = anotarEntrada(ruta);
    vista?.desmontar?.();
    vista = modulo.default;
    document.body.classList.toggle('en-portada', !!vista.completa);
    params = patron.exec(ruta).slice(1);
    rutaActual = ruta;
    vista.alEntrar?.(params);
    el.classList.toggle('entra', !primera && !vista.completa);
    clearTimeout(finEntrada);
    finEntrada = setTimeout(() => el.classList.remove('entra'), 1200); // al repintar ya no se anima
    pintar();
    pintarMenu();
    if (primera) return;
    recuperar(posicion);
    el.focus({ preventScroll: true });
  };
  // La carta del jugador se transforma en la cabecera de su ficha (View Transitions).
  if (primera || vista.completa || modulo.default.completa || !document.startViewTransition || document.hidden
    || matchMedia('(prefers-reduced-motion: reduce)').matches) return cambiar();
  const t = document.startViewTransition(() => { if (mio === turno) cambiar(); });
  t.ready.catch(() => {}); // si el navegador se salta la animación, la pantalla cambia igual
}
el.addEventListener('click', e => {
  const cromo = e.target.closest('[data-cromo]');
  if (cromo) cromo.style.viewTransitionName = 'cromo';
});
setInterval(latir, 1000);

// ---- Acciones comunes -------------------------------------------------------
const formulario = (nombre, ...args) => import('./formularios.js').then(m => m[nombre](...args));
const buscar = (tabla, id) => estado[tabla].find(f => f.id === id);

const COMUNES = {
  'ver-mas': verMas,
  reintentar: () => { estado.sinConexion = false; pintar(); return refrescar(); },
  'nuevo-jugador': () => formulario('formJugador'),
  'editar-jugador': b => formulario('formJugador', buscar('jugadores', b.dataset.id)),
  'editar-partido': b => formulario('formPartido', buscar('partidos', b.dataset.id)),
  'nueva-multa': b => formulario('formMulta', null, { jugador_id: b.dataset.jugador, partido_id: b.dataset.partido }),
  'editar-multa': b => formulario('formMulta', buscar('sanciones', b.dataset.id)),
  'nueva-baja': b => formulario('formBaja', null, { jugador_id: b.dataset.jugador }),
  'editar-baja': b => formulario('formBaja', buscar('bajas', b.dataset.id)),
  'editar-tecnico': b => formulario('formTecnico', estado.cuerpo_tecnico.find(m => String(m.id) === b.dataset.id)), // id numérico
  async cobrar(b) {
    const s = buscar('sanciones', b.dataset.id);
    // Una multa con fecha futura no puede tener un pago anterior a ella.
    const hoy = diaISO();
    await guardar('sanciones', { id: s.id, pagada: true, fecha_pago: hoy < s.fecha ? s.fecha : hoy });
    mensaje('Multa pagada', {
      accion: 'Deshacer',
      alPulsar: () => guardar('sanciones', { id: s.id, pagada: false, fecha_pago: null }).catch(e => mensaje(e.message, { error: true })),
    });
  },
};

el.addEventListener('click', async e => {
  const b = e.target.closest('[data-accion]');
  if (!b || b.getAttribute('aria-busy') === 'true') return;
  const accion = vista?.acciones?.[b.dataset.accion] ?? COMUNES[b.dataset.accion];
  if (!accion) return;
  b.setAttribute('aria-busy', 'true');
  try { if (await accion(b) === 'repintar') pintar(); }
  catch (err) { console.error(err); mensaje(err.message, { error: true }); }
  finally { b.removeAttribute('aria-busy'); }
});
$('cuenta').addEventListener('click', () => formulario('formCuenta').catch(() => mensaje('No hay conexión.', { error: true })));
// Volver arriba: aparece al bajar casi una pantalla, para tener las pestañas a un toque.
const subir = $('subir');
subir.innerHTML = html`${icono('subir')}`;
const verSubir = () => { subir.inert = scrollY < innerHeight * .8; }; // el estilo depende de [inert]
addEventListener('scroll', verSubir, { passive: true });
addEventListener('resize', verSubir);
const irArriba = () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
subir.addEventListener('click', () => {
  el.focus({ preventScroll: true }); // el botón va a desaparecer
  irArriba();
});
// Pulsar la pestaña en la que ya se está también lleva arriba.
document.querySelector('.pestanas').addEventListener('click', e => { if (e.target.closest('[aria-current]')) irArriba(); });
$('temporada').addEventListener('change', e => elegirTemporada(e.target.value));
// Escudos de la RFFM que no cargan: se quita la imagen y queda la inicial del equipo.
addEventListener('error', e => { if (e.target instanceof HTMLImageElement && e.target.closest('.escudo, #cuenta, .perfil-foto, .cromo-dentro, .avatar')) e.target.remove(); }, true);
$('saltar').addEventListener('click', e => { e.preventDefault(); el.focus(); });

// ---- Arranque ---------------------------------------------------------------
alCambiar(() => { if (vista?.sucio?.()) pintarMarco(); else pintar(); pintarMenu(); });
addEventListener('cdv:jugador', () => { if (!vista?.sucio?.()) pintar(); }); // «¿Quién eres?» desde la cuenta
addEventListener('hashchange', navegar);
addEventListener('online', refrescar);
addEventListener('empieza', () => { if (!vista?.sucio?.()) pintar(); refrescar(); }); // empieza el partido: ya se ve el once
document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescarSiToca(); });
addEventListener('beforeunload', e => { if (vista?.sucio?.()) e.preventDefault(); });

aplicarMarca();
for (const [k, t] of [['.marca-larga', CLUB.nombre], ['.marca-corta', CLUB.corto], ['.marca small', CLUB.equipo]]) document.querySelector(k).textContent = t;
leerCache();
pintarMenu();
pintarMarco();
navegar();
refrescar().then(() => {
  // Con la app ya en pantalla se precargan las demás vistas para que abran al instante.
  (window.requestIdleCallback ?? setTimeout)(() => RUTAS.forEach(([, cargar, privada]) => (!privada || gestor()) && cargar().catch(() => {})));
});

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
// Una pestaña o la app instalada pueden pasar horas abiertas: al volver a ellas se
// mira si hay versión nueva y se ofrece actualizar.
const avisarVersion = () => mensaje('Hay una versión nueva de la app', { accion: 'Actualizar', alPulsar: () => location.reload() });
const alVolver = f => document.addEventListener('visibilitychange', () => { if (!document.hidden) f(); });
if ('serviceWorker' in navigator && (!local || location.search === '?sw')) {
  const sw = navigator.serviceWorker;
  const ocupada = () => !!vista?.sucio?.() || !!document.querySelector('dialog[open]');
  let controlada = !!sw.controller, espera = null;
  // Con el móvil en otra cosa se cambia de versión sin molestar; si no, se ofrece.
  const activar = () => espera?.postMessage('activar');
  const ofrecer = r => {
    if (!r.waiting || !sw.controller) return;
    espera = r.waiting;
    if (document.hidden && !ocupada()) activar();
    else mensaje('Hay una versión nueva de la app', { accion: 'Actualizar', alPulsar: activar });
  };
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => {
    ofrecer(r);
    r.addEventListener('updatefound', () => {
      const nuevo = r.installing;
      nuevo?.addEventListener('statechange', () => { if (nuevo.state === 'installed') ofrecer(r); });
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) r.update().catch(() => {});
      else if (espera && !ocupada()) activar();
    });
  }).catch(e => console.warn('Sin modo sin conexión', e));
  // Cambia la versión: se recarga entera para no mezclar ficheros de las dos.
  sw.addEventListener('controllerchange', () => {
    if (!controlada) controlada = true; // primera visita
    else if (ocupada()) avisarVersion();
    else location.reload();
  });
} else if (local) {
  // En desarrollo no hay service worker: se compara su VERSION.
  const version = () => fetch('sw.js', { cache: 'no-store' }).then(r => r.text()).then(t => t.match(/VERSION = '(.+?)'/)?.[1]).catch(() => null);
  version().then(inicial => {
    const mirar = async () => { const v = await version(); if (inicial && v && v !== inicial) { inicial = v; avisarVersion(); } };
    alVolver(mirar);
    setInterval(mirar, 30000);
  });
}
