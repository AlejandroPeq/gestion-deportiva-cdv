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
import { estado, config, persona, entrenosPrivados, alCambiar, leerCache, refrescar, refrescarSiToca, elegirTemporada, guardar, fotoPerfil } from './datos.js';
import { temporadas } from './calculos.js';
import { SELLO_PORTADA, CLUB, JUEGOS } from './config.js';
import { aplicarMarca } from './marca.js';
import { latir, verMas, nombreEquipo } from './vistas/comunes.js';
import { fluir } from './fluido.js';
import { medirTiras, colocarTiras } from './tiras.js';
import { cerrarMenu, pintarBoton, ponerNumero } from './menu.js';
import { miPersona, unido } from './identidad.js';
import { aSuMedida, precargar } from './escritorio.js'; // y avisa con cdv:pantalla cuando cambia el sitio que hay
import { pendientes } from './pendientes.js';
import { cargarMia } from './disponibilidad.js';
import { verTiempo } from './tiempo.js';
import { vigilarVersion, yaSeVe } from './actualizar.js';
import { vigilarCumples } from './cumples.js';
import { vigilarWrapped } from './wrapped.js';
import { vigilarVisitas } from './visita.js';
import './directo/gol.js'; // el partido en directo: se pone al día solo y avisa de los goles
import './avisos.js'; // botón de ajustes y alta de este móvil
import { html, plantilla, icono, imgFoto, alias, mensaje, traer, vacio, confirmar, diaISO } from './ui.js';

// [dirección, cómo se carga, solo gestores, no se precarga]. Studio e Inteligencia pesan y se abren poco: se traen al entrar.
const RUTAS = [
  [/^$/, () => import('./vistas/portada.js')],
  [/^inicio$/, () => import('./vistas/inicio.js')],
  [/^plantilla(?:\/(tecnicos))?$/, () => import('./vistas/plantilla.js')],
  [/^jugador\/([\w-]+)$/, () => import('./vistas/jugador.js')],
  [/^regalos\/([\w-]+)$/, () => import('./vistas/regalos.js')],
  [/^tecnico\/([\w-]+)$/, () => import('./vistas/tecnico.js')],
  [/^multas(?:\/(historial|podio))?$/, () => import('./vistas/multas.js')],
  [/^partidos(?:\/(resultados))?$/, () => import('./vistas/partidos.js')],
  [/^clasificacion$/, () => import('./vistas/clasificacion.js')],
  [/^fotos$/, () => import('./vistas/fotos.js')],
  [/^partido\/([\w-]+)(?:\/(previa|asistencia|resumen))?$/, () => import('./vistas/partido.js')],
  [/^partido\/([\w-]+)\/alineacion$/, () => import('./vistas/alineacion.js')],
  [/^partido\/([\w-]+)\/rival$/, () => import('./vistas/previa.js'), false, true],
  [/^partido\/([\w-]+)\/fotos$/, () => import('./vistas/fotos-partido.js')],
  [/^partido\/([\w-]+)\/directo$/, () => import('./vistas/partido-directo.js')],
  [/^partido\/([\w-]+)\/datos$/, () => import('./vistas/apuntes.js')],
  [/^partido\/([\w-]+)\/convocatoria$/, () => import('./vistas/convocatoria.js')],
  [/^(?:partido\/([\w-]+)\/)?disponibilidad$/, () => import('./vistas/disponibilidad.js')],
  [/^cuotas$/, () => import('./vistas/cuotas.js')],
  // Club: cuotas, ropa e ideas, con las pestañas unidas (js/ropa/calculos.js, pestanasClub).
  [/^ropa$/, () => import('./vistas/ropa.js')],
  [/^ideas(?:\/([\w-]+))?$/, () => import('./vistas/ideas.js')],
  [/^musica$/, () => import('./vistas/musica.js')],
  // Desafíos: la sala, la clasificación entre jugadores y cada juego (JUEGOS en js/config.js).
  [/^desafios$/, () => import('./vistas/juegos.js')],
  [/^desafios\/clasificacion$/, () => import('./vistas/juegos-clasificacion.js')],
  [/^desafios\/(entrenador)$/, () => import('./vistas/juego-entrenador.js')],
  [/^desafios\/(pronostico)$/, () => import('./vistas/juego-pronostico.js')],
  [/^desafios\/(reto)$/, () => import('./vistas/juego-reto.js')],
  [/^desafios\/(quien)$/, () => import('./vistas/juego-quien.js')],
  [/^desafios\/(cara)$/, () => import('./vistas/juego-cara.js')],
  [/^imagenes$/, () => import('./vistas/imagenes.js'), true, true],
  [/^estadisticas(?:\/(jugadores))?$/, () => import('./vistas/estadisticas.js')],
  [/^estadisticas\/inteligencia(?:\/(simulador|vestuario|adn))?$/, () => import('./vistas/inteligencia.js'), true, true],
  [/^valorar$/, () => import('./vistas/valorar.js'), false, true],
  [/^estadisticas\/valoraciones(?:\/(partido|jugador)\/([\w-]+))?$/, () => import('./vistas/valoraciones.js'), true, true],
  [/^eventos$/, () => import('./vistas/eventos.js')],
  [/^evento\/([\w-]+)$/, () => import('./vistas/evento.js')],
  // Entrenos. Para la plantilla: sus entrenos de la semana y la estrategia (js/vistas/vestuario.js y jugada.js).
  // Lo demás, solo para gestores (el tercer valor marca las rutas privadas).
  [/^entrenos\/(estrategia)$/, () => import('./vistas/vestuario.js')],
  [/^jugada\/([\w-]+)$/, () => import('./vistas/jugada.js')],
  [/^entrenos$/, () => (gestor() ? import('./vistas/entrenos.js') : import('./vistas/vestuario.js'))],
  [/^entrenos\/(ejercicios|balance)$/, () => import('./vistas/entrenos.js'), true],
  [/^entreno\/([\w-]+)(?:\/(asistencia|resumen))?$/, () => import('./vistas/entreno.js'), true],
  [/^entreno\/([\w-]+)\/directo$/, () => import('./vistas/directo.js'), true],
  [/^entreno\/([\w-]+)\/pizarra\/([\w-]+)$/, () => import('./vistas/pizarra.js'), true],
  [/^ejercicio\/([\w-]+)$/, () => import('./vistas/pizarra.js'), true],
];
/** La parte de gestores de Entrenos: para ellos, y sin conexión si este móvil ya la tiene guardada. */
const gestor = () => estado.esEditor || entrenosPrivados();

const $ = id => document.getElementById(id);
const el = $('vista');
let vista = null; // la que se ve: la del móvil o su versión para pantallas grandes
let base = null;  // la del móvil
let params = [];
let rutaActual = null;
let comoGestor = null; // si la pantalla de Entrenos que se ve es la de los gestores
let turno = 0;
let finEntrada = 0;
let portadaLista = false; // ya tiene sus partículas y sus botones

// ---- Pintado ----------------------------------------------------------------

/** Las fotos ya cargadas pasan tal cual al nuevo dibujo: si se crearan otra vez, parpadearían. */
function conservarFotos(antes) {
  if (!antes.length) return;
  const libres = new Map();
  antes.forEach(i => libres.set(i.outerHTML, [...(libres.get(i.outerHTML) ?? []), i]));
  el.querySelectorAll('img').forEach(i => { const vieja = libres.get(i.outerHTML)?.shift(); if (vieja) i.replaceWith(vieja); });
}

/** Las piezas de la pantalla entran animadas, y solo al llegar. */
function animarEntrada() {
  el.classList.add('entra');
  clearTimeout(finEntrada);
  finEntrada = setTimeout(() => el.classList.remove('entra'), 1200); // al repintar ya no se anima
}
/** Las del CSS que van con el reloj; las que van con el desplazamiento no se tocan. */
const animaciones = () => el.getAnimations({ subtree: true }).filter(a => a instanceof CSSAnimation && a.timeline === document.timeline);
/**
 * Si llega un dato (el tiempo, los entrenos…) mientras las piezas aún están entrando, las nuevas siguen por donde iban las que
 * sustituyen: si empezaran otra vez desde el principio, la pantalla parpadearía. Devuelve lo que hay que llamar tras repintar.
 */
function seguirEntrada() {
  if (!el.classList.contains('entra')) return () => {};
  if (el.querySelector(':scope > .cargando')) { animarEntrada(); return () => {}; } // eran los puntos de carga: lo de ahora sí acaba de llegar
  const van = animaciones().map(a => a.currentTime ?? 0);
  if (!van.length) { el.classList.remove('entra'); return () => {}; } // ya habían entrado
  const por = Math.max(...van);
  return () => animaciones().forEach(a => { a.currentTime = por; });
}

/** `nueva`: se acaba de llegar a la vista, no es un repintado. */
function pintar(nueva = false) {
  pintarMarco();
  if (!vista) return;
  const portada = vista.completa && el.querySelector('.cubierta');
  if (portada && portadaLista) return vista.actualizar(el);
  if (!estado.cargado && !vista.completa) {
    if (!estado.sinConexion) el.replaceChildren(plantilla('cargando'));
    else el.innerHTML = vacio('No se han podido cargar los datos', 'Comprueba tu conexión y vuelve a intentarlo.', html`<button type="button" class="boton principal" data-accion="reintentar">Reintentar</button>`);
    return;
  }
  document.title = `${vista.titulo(params)} · ${CLUB.siglas} ${CLUB.equipo}`;
  // Al repintar se conserva el foco del control que se acaba de usar.
  const foco = el.contains(document.activeElement) ? document.activeElement.closest('[data-accion]') : null;
  const selector = foco && Object.entries(foco.dataset).map(([k, v]) =>
    `[data-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}="${CSS.escape(v)}"]`).join('');
  const tiras = nueva ? undefined : medirTiras(el);
  const fotos = portada ? [] : [...el.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth);
  portadaLista = !!vista.completa;
  const seguir = nueva ? null : seguirEntrada();
  const contenido = portada || vista.pintar(params); // la portada de index.html se aprovecha tal cual
  if (contenido instanceof Node) { if (!portada) el.replaceChildren(contenido); } else el.innerHTML = contenido;
  conservarFotos(fotos);
  fluir(el.querySelector('[data-fluido]'));
  vista.montar?.(el, params);
  seguir?.();
  colocarTiras(el, tiras); // la opción pulsada sigue a la vista y su marca se desliza
  if (selector) el.querySelector(selector)?.focus({ preventScroll: true });
}

function pintarMarco() {
  const lista = temporadas(estado);
  const sel = $('temporada');
  sel.innerHTML = html`${lista.map(t => html`<option ${t === estado.temporada && 'selected'}>${t}</option>`)}`;
  sel.parentElement.hidden = lista.length < 2;
  // El grupo sale de la tabla `configuracion`; en otra temporada no se sabe cuál era.
  const c = config(), grupo = c?.grupo && (!c.temporada || c.temporada === estado.temporada) && nombreEquipo(c.grupo);
  document.querySelector('.marca small').textContent = [CLUB.equipo, grupo].filter(Boolean).join(' · ');
  const cuenta = $('cuenta');
  // Sin sesión, la foto de quien usa este móvil, si la tiene.
  const yo = !estado.usuario && persona(miPersona());
  const foto = estado.usuario ? fotoPerfil() : yo?.foto_url || '';
  if (cuenta.dataset.foto !== foto) { // solo si cambia, para que la imagen no parpadee
    cuenta.dataset.foto = foto;
    cuenta.innerHTML = html`${icono('usuario')}${foto && (yo ? imgFoto(foto, { perezosa: false }) : html`<img src="${foto}" alt="" decoding="async" referrerpolicy="no-referrer">`)}`;
    cuenta.classList.toggle('con-jugador', !!yo && !!foto);
  }
  cuenta.classList.toggle('activo', estado.esEditor);
  // En la portada, encajado en la foto: un check si la app sabe quién eres; un círculo vacío si aún no lo has dicho.
  const soy = !!miPersona() && unido();
  let sello = cuenta.querySelector('.sello-quien');
  if (SELLO_PORTADA.activo && (!sello || cuenta.classList.contains('identificado') !== soy)) {
    if (!sello) { sello = document.createElement('span'); sello.className = 'sello-quien'; cuenta.append(sello); }
    sello.style.setProperty('--sello', SELLO_PORTADA.color);
    sello.innerHTML = soy ? icono('hecho').toString() : '';
  }
  cuenta.classList.toggle('identificado', soy);
  const quien = persona(miPersona());
  cuenta.parentElement.dataset.nombre = quien ? alias(quien) : estado.usuario ? 'Tu cuenta' : 'Entrar'; // junto a la foto, en ordenador
  cargarMia();
  const n = pendientes().length; // el mismo número que el menú; también se ve en la portada
  ponerNumero(cuenta, n);
  cuenta.setAttribute('aria-label', `${estado.usuario ? 'Tu cuenta' : `${yo ? `Tu app, ${alias(yo)}` : 'Gestión del equipo'}`}. ${soy ? 'Identificado' : 'Sin identificar'}${n ? `. Tienes ${n} ${n === 1 ? 'pendiente' : 'pendientes'}` : ''}`);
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
  const faltan = pendientes();
  for (const a of document.querySelector('.navegacion').children) {
    const seccion = a.hash.slice(2);
    if ('gestores' in a.dataset) a.hidden = !gestor();
    if (seccion === 'desafios') a.hidden = !JUEGOS.activo;
    if (vista?.seccion === seccion) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    ponerNumero(a, faltan.filter(x => x.seccion === seccion).length); // lo que le queda por hacer ahí
  }
  pintarBoton(faltan.length);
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
    cerrarMenu();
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
  // Los enlaces de cuando los juegos estaban en Club.
  if (/^juegos(\/|$)/.test(ruta)) { location.replace(`#/desafios${ruta.slice(6)}`); return; }
  const mio = ++turno;
  // La asistencia está dentro de Datos: los gestores, en Equipo; un jugador, la suya en Jugadores.
  if (ruta === 'estadisticas/entrenos') {
    try { (await traer(() => import('./vistas/estadisticas.js'))).abrirEntrenos(); } catch (e) { mensaje(e.message, { error: true }); return; }
    if (mio === turno) location.replace(`#/estadisticas${gestor() ? '' : '/jugadores'}`);
    return;
  }
  const [patron, cargar] = RUTAS.find(([r]) => r.test(ruta)) ?? [];
  if (!patron) { location.replace('#/'); return; }
  // La pantalla en la que se está, sin identificadores (partido-convocatoria): css/escritorio.css compone cada una.
  const nombre = ruta.split('/').filter(x => /^[a-z]+$/.test(x)).join('-') || 'portada';
  let modulo, suya;
  const deGestor = gestor();
  try { modulo = await traer(cargar); suya = await traer(() => aSuMedida(nombre, modulo.default)); } catch (e) { cerrarMenu(); mensaje(e.message, { error: true }); return; }
  if (mio !== turno) return;
  const primera = rutaActual === null;
  const cambiar = () => {
    const posicion = anotarEntrada(ruta);
    vista?.desmontar?.();
    base = modulo.default;
    vista = suya;
    cerrarMenu(true);
    document.body.classList.toggle('en-portada', !!vista.completa);
    document.body.dataset.vista = nombre;
    params = patron.exec(ruta).slice(1);
    rutaActual = ruta;
    comoGestor = deGestor;
    vista.alEntrar?.(params);
    el.classList.remove('entra');
    if (!primera && !vista.completa) animarEntrada();
    pintar(true);
    pintarMenu();
    if (gestor() !== comoGestor) revisarEntrenos();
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
  'ver-tiempo': verTiempo,
  reintentar: () => { estado.sinConexion = false; pintar(); return refrescar(); },
  'nuevo-jugador': () => formulario('formJugador'),
  'editar-jugador': b => formulario('formJugador', buscar('jugadores', b.dataset.id)),
  'editar-partido': b => formulario('formPartido', buscar('partidos', b.dataset.id)),
  'nuevo-partido': () => formulario('formPartidoPropio'),
  'editar-partido-propio': b => formulario('formPartidoPropio', buscar('partidos', b.dataset.id)),
  'editar-partido-liga': b => formulario('formPartidoLiga', buscar('partidos', b.dataset.id)),
  'nueva-multa': b => formulario('formMulta', null, { jugador_id: b.dataset.jugador, partido_id: b.dataset.partido, fecha: b.dataset.fecha }),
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
addEventListener('error', e => { if (e.target instanceof HTMLImageElement && e.target.closest('.escudo, .in-escudo, #cuenta, .perfil-foto, .cromo-dentro, .avatar')) e.target.remove(); }, true);
$('saltar').addEventListener('click', e => { e.preventDefault(); el.focus(); });

// ---- Arranque ---------------------------------------------------------------
/** Entrenos tiene una pantalla para gestores y otra para la plantilla. Si se abre antes de saber quién es (un móvil nuevo) o se entra o se sale con la cuenta, se cambia por la suya. */
function revisarEntrenos() {
  if (rutaActual !== 'entrenos' || comoGestor === gestor()) return;
  comoGestor = gestor(); // una sola vez por cambio
  rutaActual = '';
  navegar();
}
// Con el dedo puesto en algo se espera un momento: si se repintara justo entonces, ese toque se perdería.
let bajado = 0, enEspera = 0;
for (const [tipo, pon] of [['pointerdown', () => { bajado = performance.now(); }], ['click', () => { bajado = 0; }], ['pointercancel', () => { bajado = 0; }]]) addEventListener(tipo, pon, { capture: true, passive: true });
function ponerAlDia() {
  clearTimeout(enEspera);
  if (bajado && performance.now() - bajado < 500) { enEspera = setTimeout(ponerAlDia, 60); return; }
  revisarEntrenos();
  if (vista?.sucio?.()) pintarMarco(); else pintar();
  pintarMenu();
}
alCambiar(ponerAlDia);
addEventListener('cdv:jugador', () => { if (vista?.sucio?.()) pintarMarco(); else pintar(); pintarMenu(); }); // «¿Quién eres?» desde la cuenta
addEventListener('cdv:pantalla', async () => { // se gira la tablet o se estira la ventana
  if (!base || vista.sucio?.()) return pintarMenu();
  const de = base, suya = await aSuMedida(document.body.dataset.vista, de).catch(() => de);
  if (base !== de) return; // mientras, se ha ido a otra pantalla
  vista = suya;
  pintar();
  pintarMenu();
});
addEventListener('hashchange', navegar);
addEventListener('online', refrescar);
addEventListener('empieza', () => { if (!vista?.sucio?.()) pintar(); refrescar(); }); // empieza el partido: ya se ve el once
document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescarSiToca(); });
addEventListener('beforeunload', e => { if (vista?.sucio?.()) e.preventDefault(); });

aplicarMarca();
for (const [k, t] of [['.marca-larga', CLUB.nombre], ['.marca-corta', CLUB.corto]]) document.querySelector(k).textContent = t;
leerCache();
pintarMenu();
pintarMarco();
window.cdvCarga?.avanzar(.9);
const abierta = navegar();
const puesta = refrescar();
// La pantalla de carga de una actualización se quita con la app ya pintada: con lo guardado o, si no hay nada, cuando lleguen los datos.
abierta.then(() => (estado.cargado || vista?.completa ? null : puesta)).catch(() => {}).then(yaSeVe);
puesta.then(() => {
  // Con la app ya en pantalla se precargan las demás vistas para que abran al instante.
  (window.requestIdleCallback ?? setTimeout)(() => RUTAS.forEach(([, cargar, privada, alEntrar]) => !alEntrar && (!privada || gestor()) && cargar().catch(() => {})));
  precargar();
});

window.cdvLista = true; // la app ha arrancado: lo mira index.html
vigilarVersion(() => !!vista?.sucio?.());
vigilarCumples(); // la ventana del cumpleaños de un compañero, una vez al día
vigilarWrapped(); // «Tu temporada», cuando toca
vigilarVisitas(); // la última conexión de cada uno, para los gestores
