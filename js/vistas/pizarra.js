// Pizarra: dibuja un ejercicio sobre el campo y lo anima por fases.
//   #/ejercicio/nuevo            ejercicio nuevo para la biblioteca
//   #/ejercicio/<id>             uno de la biblioteca (o del catálogo, cat-...: al guardar se copia)
//   #/entreno/<id>/pizarra/<b>   el de una sesión, con los jugadores que vienen para colocarlos
// Se trabaja sobre una copia; solo se envía al pulsar Guardar. Lo que se dibuja se guarda
// también en el móvil, por si la app se cierra antes de guardar.
import { listos } from '../entrenos/estilos.js';
import { html, icono, mensaje, confirmar, entregar, avatar, aliasCorto, plural, sinTildes, hoja } from '../ui.js';
import { ico } from '../entrenos/iconos.js';
import {
  CAMPOS, EQUIPOS, MATERIAL, GIRAN, TRAZOS, COLOR_ZONA, altoDe, nuevoId, redondo, dist, copia, sanear, simplificar,
  fondo, dibujarPiezas, dibujarTrazos, dibujarRastro, cajaVista, dibujar, avanzar, seMueve, reproducir, aLienzo, iconoPieza, iconoTrazo, radioDe, radioToque, nombrePieza,
} from '../entrenos/campo.js';
import { CATEGORIAS, delCatalogo } from '../entrenos/catalogo.js';
import { datos, cargar, puedeVer, entreno, bloque, traerTableros, guardar, disponibles, rotulos, repartir, sinSitio } from '../entrenos/datos.js';

await listos;

const BORRADOR = 'cdv:pizarra:borrador';
const LIMITE = 80; // pasos de deshacer
const HERRAMIENTAS = [['jugadores', 'Jugadores', 'repartir'], ['fichas', 'Fichas', 'ficha'], ['material', 'Material', 'cono'], ['flechas', 'Flechas', 'flecha'], ['campo', 'Campo', 'campo']];

let ruta = null;      // { clave, tipo: 'nuevo' | 'catalogo' | 'ejercicio' | 'bloque', id, entrenoId }
let tab = null, meta = null, guardado = null;
let fase = 0, elegida = null, panel = 'fichas', util = null, equipo = 0;
let pasado = [], futuro = [];
let juego = null, tres = false, gesto = null, quien = rotulos();

const clave = () => JSON.stringify([tab, meta]);
const cambiado = () => !!tab && clave() !== guardado;
const pieza = id => tab.piezas.find(p => p.id === id);
const trazoDe = id => tab.fases[fase].trazos.find(t => t.id === id);
const posDe = id => tab.fases[fase].pos[id];
const enSesion = () => ruta?.tipo === 'bloque';
const jugadoresSesion = () => (enSesion() ? disponibles(entreno(ruta.entrenoId)) : []);
const limitar = (n, a, b) => Math.min(b, Math.max(a, n));
const $ = s => document.querySelector(s);

// ---- Origen -------------------------------------------------------------------
function origen() {
  if (ruta.tipo === 'bloque') return bloque(ruta.id);
  if (ruta.tipo === 'catalogo') return delCatalogo(ruta.id);
  if (ruta.tipo === 'ejercicio') return datos.ejercicios.find(e => e.id === ruta.id);
  return { nombre: 'Ejercicio nuevo', categoria: 'TACTICA', minutos: 15, intensidad: 3, descripcion: '', tablero: { campo: 'medio' } };
}
function abrir() {
  const o = origen();
  if (!o || (ruta.tipo === 'bloque' && !o.tablero)) return false;
  tab = sanear(copia(o.tablero));
  meta = { nombre: o.nombre, categoria: o.categoria, minutos: o.minutos, intensidad: o.intensidad, descripcion: o.descripcion ?? '' };
  guardado = ruta.tipo === 'ejercicio' || ruta.tipo === 'bloque' ? clave() : null; // lo nuevo y lo del catálogo, sin guardar aún
  fase = 0; elegida = null; util = null; pasado = []; futuro = [];
  panel = enSesion() ? 'jugadores' : 'fichas';
  try {
    const b = JSON.parse(localStorage.getItem(BORRADOR));
    if (b?.clave === ruta.clave && Date.now() - b.ts < 7 * 864e5) {
      tab = sanear(b.tab);
      meta = b.meta;
      setTimeout(() => mensaje('Recuperado el dibujo que no se guardó', { accion: 'Descartar', alPulsar: () => { olvidar(); abrir(); repintar(); } }), 300);
    }
  } catch { /* borrador ilegible */ }
  return true;
}
let temporizador = 0;
function anotarBorrador() {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => {
    try { if (cambiado()) localStorage.setItem(BORRADOR, JSON.stringify({ clave: ruta.clave, tab, meta, ts: Date.now() })); } catch { /* sin espacio */ }
  }, 400);
}
const olvidar = () => { clearTimeout(temporizador); try { localStorage.removeItem(BORRADOR); } catch { /* nada */ } };

// ---- Historial ------------------------------------------------------------------
/** Anota el estado de antes de un cambio, para deshacerlo. */
function antes() {
  pasado.push(JSON.stringify({ tab, fase }));
  if (pasado.length > LIMITE) pasado.shift();
  futuro = [];
}
function volverA(de, a) {
  if (!de.length) return;
  a.push(JSON.stringify({ tab, fase }));
  ({ tab, fase } = JSON.parse(de.pop()));
  fase = Math.min(fase, tab.fases.length - 1);
  if (elegida && !pieza(elegida) && !trazoDe(elegida)) elegida = null;
  repintar();
}

// ---- Pintado --------------------------------------------------------------------
function repintar() {
  if (!$('.pz')) return;
  quien = rotulos();
  dibujarTablero();
  $('.pz-fases').innerHTML = html`${barraFases()}`;
  $('.pz-contexto').innerHTML = html`${contexto()}`;
  $('.pz-herramientas').innerHTML = html`${herramientas()}`;
  $('.pz-barra').innerHTML = html`${barra()}`;
  anotarBorrador();
}
function dibujarTablero() {
  const svg = $('.pz-lienzo svg');
  if (!svg) return;
  svg.setAttribute('viewBox', cajaVista(tab));
  const op = { quien, elegida, editor: true };
  svg.querySelector('g').innerHTML = fondo(tab);
  svg.querySelector('[data-capa="rastro"]').innerHTML = dibujarRastro(tab, fase);
  svg.querySelector('[data-capa="trazos"]').innerHTML = dibujarTrazos(tab, fase, op);
  svg.querySelector('[data-capa="piezas"]').innerHTML = dibujarPiezas(tab, fase, op);
  svg.querySelector('[data-capa="guias"]').innerHTML = '';
  svg.classList.toggle('pz-sello', !!util);
}
const barra = () => html`
  <a class="boton-icono" data-volver href="#/${enSesion() ? `entreno/${ruta.entrenoId}` : 'entrenos/ejercicios'}" aria-label="Volver">${icono('atras')}</a>
  <button type="button" class="pz-titulo" data-accion="detalles"><strong>${meta.nombre}</strong><small><i style="--c:${CATEGORIAS[meta.categoria]?.[1]}"></i>${CATEGORIAS[meta.categoria]?.[0]} · ${meta.minutos} min${ruta.tipo === 'catalogo' ? ' · catálogo' : ''}</small></button>
  <button type="button" class="boton-icono" data-accion="deshacer" aria-label="Deshacer" ${!pasado.length && 'disabled'}>${ico('deshacer')}</button>
  <button type="button" class="boton-icono" data-accion="rehacer" aria-label="Rehacer" ${!futuro.length && 'disabled'}>${ico('rehacer')}</button>
  <button type="button" class="boton mini pz-guardar" data-accion="guardar" ${ruta.tipo !== 'catalogo' && ruta.tipo !== 'nuevo' && !cambiado() && 'disabled'}>${ruta.tipo === 'catalogo' ? 'Copiar' : 'Guardar'}</button>`;

function barraFases() {
  const anima = seMueve(tab);
  return html`<button type="button" class="pz-play ${juego && 'activo'}" data-accion="play" aria-label="${juego ? 'Parar' : 'Ver la animación'}" ${!anima && !juego && 'disabled'}>${ico(juego ? 'parar' : 'play')}</button>
    <ol class="pz-pasos" aria-label="Fases">${tab.fases.map((_, i) => html`<li><button type="button" data-accion="fase" data-valor="${i}" aria-pressed="${String(i === fase)}" aria-label="Fase ${i + 1}">${i + 1}</button></li>`)}
      <li><button type="button" class="pz-mas" data-accion="nueva-fase" aria-label="Añadir fase: las piezas siguen sus flechas" ${!!juego && 'disabled'}>+</button></li></ol>
    ${juego ? html`<button type="button" class="pz-chip ${tres && 'activo'}" data-accion="tres" aria-pressed="${String(tres)}">${ico('tres')}3D</button>`
      : tab.fases.length > 1 && html`<button type="button" class="pz-chip" data-accion="quitar-fase" aria-label="Quitar la fase ${fase + 1}">${ico('papelera')}</button>`}`;
}

function contexto() {
  if (juego) return html`<p class="pz-ayuda">${tab.fases.length > 1 ? `Fase ${Math.min(juego.paso + 1, tab.fases.length)} de ${tab.fases.length}` : 'Las piezas siguen sus flechas'}. Toca el campo para parar.</p>`;
  const p = elegida && pieza(elegida), t = elegida && !p && trazoDe(elegida);
  if (p) return html`<div class="pz-fila">${p.t === 'j' ? fichaElegida(p) : p.t === 'zona' ? html`${COLOR_ZONA.map((c, i) => html`<button type="button" class="pz-color ${p.c === i || (!p.c && !i) ? 'activo' : ''}" style="--c:${c}" data-accion="color-zona" data-valor="${i}" aria-label="Color ${i + 1}"></button>`)}`
    : p.t === 'txt' ? html`<button type="button" class="pz-chip" data-accion="editar-texto">${ico('texto')}Cambiar texto</button>`
    : GIRAN.has(p.t) ? html`<button type="button" class="pz-chip" data-accion="girar">${ico('girar')}Girar</button>` : html`<span class="pz-nombre">${nombrePieza(p)}</span>`}
    <span class="pz-hueco"></span>
    <button type="button" class="pz-chip" data-accion="duplicar" aria-label="Duplicar">${ico('copiar')}</button>
    <button type="button" class="pz-chip peligro" data-accion="borrar" aria-label="Borrar">${ico('papelera')}</button></div>`;
  if (t) return html`<div class="pz-fila">${Object.entries(TRAZOS).map(([k, [texto]]) => html`<button type="button" class="pz-trazo ${t.t === k && 'activo'}" data-accion="tipo-trazo" data-valor="${k}" aria-label="${texto}">${html([iconoTrazo(k)])}<span>${texto}</span></button>`)}
    <span class="pz-hueco"></span><button type="button" class="pz-chip peligro" data-accion="borrar" aria-label="Borrar la flecha">${ico('papelera')}</button></div>`;
  return bandeja();
}
function fichaElegida(p) {
  const real = p.j && quien(p.j);
  return html`${EQUIPOS.map(([n, c], i) => html`<button type="button" class="pz-color ${p.e === i && 'activo'}" style="--c:${c}" data-accion="equipo-ficha" data-valor="${i}" aria-label="Peto ${n.toLowerCase()}"></button>`)}
    ${real ? html`<button type="button" class="pz-chip" data-accion="soltar" aria-label="Quitar a ${real.nombre} de la ficha">${real.nombre} ×</button>`
      : html`<button type="button" class="pz-chip" data-accion="numero">${p.n ? `Nº ${p.n}` : 'Número'}</button>`}
    <button type="button" class="pz-chip" data-accion="linea">${{ POR: 'Portero', DEF: 'Defensa', MED: 'Medio', DEL: 'Delantero' }[p.r] ?? 'Cualquiera'}</button>`;
}
function bandeja() {
  if (panel === 'jugadores') {
    if (!enSesion()) return html`<p class="pz-ayuda">Los jugadores se colocan desde un entreno: así se usa quién viene ese día. Aquí las fichas llevan número.</p>`;
    const lista = jugadoresSesion(), libres = new Set(sinSitio(tab, lista).map(j => j.id));
    const huecos = tab.piezas.filter(p => p.t === 'j' && !p.j).length;
    return html`<div class="pz-fila"><button type="button" class="pz-chip claro" data-accion="repartir" ${!huecos || !libres.size ? 'disabled' : ''}>${ico('repartir')}Repartir</button>
        <button type="button" class="pz-chip" data-accion="mezclar" ${!lista.length && 'disabled'}>${ico('barajar')}Mezclar</button>
        <button type="button" class="pz-chip" data-accion="vaciar" ${!tab.piezas.some(p => p.j) && 'disabled'} aria-label="Quitar a todos">${ico('vaciar')}</button>
        <span class="pz-cuenta">${libres.size ? `${libres.size} sin sitio` : 'Todos colocados'}</span></div>
      <div class="pz-fila pz-caras" role="list">${lista.length ? lista.map(j => html`<button type="button" role="listitem" class="pz-cara ${!libres.has(j.id) && 'puesto'} ${util?.jugador === j.id && 'activo'}" data-accion="jugador" data-id="${j.id}" data-sello="jugador" aria-pressed="${String(util?.jugador === j.id)}">${avatar(j, 'mini')}<span>${aliasCorto(j)}</span></button>`)
        : html`<p class="pz-ayuda">No hay nadie disponible en este entreno.</p>`}</div>`;
  }
  if (panel === 'fichas') return html`<div class="pz-fila">${EQUIPOS.map(([n, c, tinta], i) => html`<button type="button" class="pz-sello ${util?.tipo === 'ficha' && util.e === i && 'activo'}" data-accion="sello" data-sello="ficha" data-valor="${i}" aria-label="Ficha con peto ${n.toLowerCase()}"><b style="background:${c};color:${tinta}">${numeroLibre(i)}</b><span>${n}</span></button>`)}
    <button type="button" class="pz-sello ${util?.tipo === 'zona' && 'activo'}" data-accion="sello" data-sello="zona">${ico('zona')}<span>Zona</span></button>
    <button type="button" class="pz-sello ${util?.tipo === 'texto' && 'activo'}" data-accion="sello" data-sello="texto">${ico('texto')}<span>Texto</span></button></div>`;
  if (panel === 'material') return html`<div class="pz-fila">${Object.entries(MATERIAL).map(([k, t]) => html`<button type="button" class="pz-sello ${util?.tipo === 'material' && util.t === k && 'activo'}" data-accion="sello" data-sello="material" data-valor="${k}">${html([iconoPieza(k)])}<span>${t}</span></button>`)}</div>`;
  if (panel === 'flechas') return html`<div class="pz-fila">${Object.entries(TRAZOS).map(([k, [t]]) => html`<button type="button" class="pz-trazo ${util?.tipo === 'trazo' && util.t === k && 'activo'}" data-accion="sello" data-sello="trazo" data-valor="${k}">${html([iconoTrazo(k)])}<span>${t}</span></button>`)}</div>
    <p class="pz-ayuda">${util?.tipo === 'trazo' ? 'Dibuja con el dedo desde la pieza. Con + en las fases, cada uno va a donde marca su flecha.' : 'Elige un tipo y dibuja la flecha con el dedo.'}</p>`;
  return html`<div class="pz-fila">${Object.entries(CAMPOS).map(([k, { texto }]) => html`<button type="button" class="pz-chip ${tab.campo === k && 'activo'}" data-accion="campo" data-valor="${k}">${texto}</button>`)}</div>
    <div class="pz-fila pz-envuelve"><button type="button" class="pz-chip" data-accion="imagen">${ico('imagen')}Imagen</button>
      ${enSesion() && html`<button type="button" class="pz-chip" data-accion="a-biblioteca">${ico('copiar')}Guardar en mis ejercicios</button>`}
      <button type="button" class="pz-chip" data-accion="a-config" aria-label="Copiar para el catálogo de js/ejercicios.js">${ico('codigo')}Copiar para el catálogo</button>
      <button type="button" class="pz-chip peligro" data-accion="limpiar" ${!tab.piezas.length && 'disabled'}>${ico('papelera')}Vaciar</button></div>`;
}
const herramientas = () => html`${HERRAMIENTAS.filter(([k]) => k !== 'jugadores' || enSesion()).map(([k, t, i]) => html`<button type="button" data-accion="panel" data-valor="${k}" aria-pressed="${String(panel === k)}">${ico(i)}<span>${t}</span></button>`)}`;
/** Siguiente número libre para una ficha de ese peto. */
function numeroLibre(e) {
  const usados = new Set(tab.piezas.filter(p => p.t === 'j' && p.e === e).map(p => Number(p.n)));
  let n = 1;
  while (usados.has(n)) n++;
  return n;
}

// ---- Edición ------------------------------------------------------------------------
/** Coloca una pieza en todas las fases (en la actual y las siguientes, en el punto dado). */
function poner(p, xy) {
  antes();
  tab.piezas.push(p);
  tab.fases.forEach(f => { f.pos[p.id] = xy.map(redondo); });
  elegida = p.t === 'j' || p.t === 'zona' || p.t === 'txt' ? p.id : elegida;
  return p;
}
function crear(xy) {
  if (!util) return;
  if (util.tipo === 'ficha') poner({ id: nuevoId(), t: 'j', e: util.e, n: String(numeroLibre(util.e)) }, xy);
  else if (util.tipo === 'material') { poner({ id: nuevoId(), t: util.t }, xy); elegida = null; }
  else if (util.tipo === 'jugador') {
    const j = util.jugador;
    poner({ id: nuevoId(), t: 'j', e: equipo, n: '', j }, xy);
    siguienteJugador(j);
  } else if (util.tipo === 'texto') return pedirTexto('').then(s => { if (s) { poner({ id: nuevoId(), t: 'txt', s }, xy); repintar(); } });
  repintar();
}
/** Tras colocar a uno, queda preparado el siguiente que no tiene sitio. */
function siguienteJugador(previo) {
  const libres = sinSitio(tab, jugadoresSesion()).filter(j => j.id !== previo);
  util = libres.length ? { tipo: 'jugador', jugador: libres[0].id } : null;
}
function asignar(p, jugadorId) {
  antes();
  tab.piezas.forEach(x => { if (x.j === jugadorId) delete x.j; }); // un jugador, una ficha
  p.j = jugadorId;
  equipo = p.e;
  elegida = p.id;
}
/** Mueve una pieza en la fase actual. Las fases siguientes en las que no se había movido la siguen. */
function mover(id, xy) {
  const viejo = posDe(id);
  for (let i = fase + 1; i < tab.fases.length; i++) {
    if (dist(tab.fases[i].pos[id], viejo) < .05) tab.fases[i].pos[id] = xy; else break;
  }
  tab.fases[fase].trazos.forEach(t => { if (dist(t.p[0], viejo) < 2.5) t.p[0] = [t.p[0][0] + xy[0] - viejo[0], t.p[0][1] + xy[1] - viejo[1]].map(redondo); });
  tab.fases[fase].pos[id] = xy;
}
function borrar(id) {
  antes();
  if (pieza(id)) {
    tab.piezas = tab.piezas.filter(p => p.id !== id);
    tab.fases.forEach(f => { delete f.pos[id]; });
  } else tab.fases[fase].trazos = tab.fases[fase].trazos.filter(t => t.id !== id);
  elegida = null;
}
const pedirTexto = (actual, titulo = 'Texto en la pizarra', etiqueta = 'Texto', max = 24) => new Promise(resolver => {
  let valor = null;
  import('../ui.js').then(({ hoja }) => hoja({
    titulo, boton: 'Aceptar',
    cuerpo: html`<label class="campo"><span>${etiqueta}</span><input name="t" maxlength="${max}" autocomplete="off" value="${actual}"></label>`,
    alMontar: f => setTimeout(() => f.elements.t.focus(), 50),
    alEnviar: d => { valor = d.get('t').trim(); },
  }).addEventListener('close', () => resolver(valor)));
});

// ---- Gestos sobre el campo -------------------------------------------------------------
function enCampo(svg, e) {
  const m = svg.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
  return [q.x, q.y];
}
/** Lo que hay bajo el dedo: el asa de la zona elegida, una pieza o una flecha. */
function tocado(xy) {
  const p = elegida && pieza(elegida);
  if (p?.t === 'zona') {
    const [x, y] = posDe(p.id);
    if (dist(xy, [x + p.w / 2, y + p.h / 2]) < 5) return { asa: p.id };
  }
  const cerca = tab.piezas.filter(x => x.t !== 'zona').map(x => [x, dist(posDe(x.id), xy)]).filter(([x, d]) => d < radioToque(x, tab.campo)).sort((a, b) => a[1] - b[1])[0];
  if (cerca) return { pieza: cerca[0].id };
  for (const t of [...tab.fases[fase].trazos].reverse()) {
    if (t.p.some((q, i) => i && distSegmento(xy, t.p[i - 1], q) < 2.8)) return { trazo: t.id };
  }
  const zona = [...tab.piezas].reverse().find(x => x.t === 'zona' && Math.abs(posDe(x.id)[0] - xy[0]) < x.w / 2 && Math.abs(posDe(x.id)[1] - xy[1]) < x.h / 2);
  return zona ? { pieza: zona.id, zona: true } : {};
}
function distSegmento(p, a, b) {
  const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  const t = l ? limitar(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l, 0, 1) : 0;
  return dist(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
}
/** Guías de alineación con las demás piezas al arrastrar. */
function alinear(id, [x, y]) {
  const otras = tab.piezas.filter(p => p.id !== id && p.t !== 'zona').map(p => posDe(p.id));
  const gx = otras.find(q => Math.abs(q[0] - x) < 1.2), gy = otras.find(q => Math.abs(q[1] - y) < 1.2);
  const alto = altoDe(tab);
  return { xy: [gx ? gx[0] : x, gy ? gy[1] : y].map(redondo),
    guias: `${gx ? `<path d="M${gx[0]} -5V${alto + 5}" stroke="#8fb4ff" stroke-width=".35" stroke-dasharray="1 1"/>` : ''}${gy ? `<path d="M-5 ${gy[1]}H105" stroke="#8fb4ff" stroke-width=".35" stroke-dasharray="1 1"/>` : ''}` };
}

function montarGestos(svg) {
  const guias = svg.querySelector('[data-capa="guias"]');
  svg.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    if (juego) { parar(); return; }
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    const xy = enCampo(svg, e);
    gesto = { id: e.pointerId, inicio: xy, ultimo: xy, golpe: tocado(xy), accion: null, puntos: [xy] };
  });
  svg.addEventListener('pointermove', e => {
    if (!gesto || e.pointerId !== gesto.id) return;
    const xy = enCampo(svg, e), alto = altoDe(tab);
    gesto.ultimo = xy;
    if (!gesto.accion) {
      if (dist(xy, gesto.inicio) < 1.6) return;
      const { golpe } = gesto;
      if (util?.tipo === 'trazo' && !golpe.asa) gesto.accion = 'trazo';
      else if (util?.tipo === 'zona' && !golpe.asa) gesto.accion = 'zona';
      else if (golpe.asa) { antes(); gesto.accion = 'asa'; }
      else if (golpe.pieza) { antes(); gesto.accion = 'arrastre'; gesto.desfase = [posDe(golpe.pieza)[0] - gesto.inicio[0], posDe(golpe.pieza)[1] - gesto.inicio[1]]; svg.querySelector(`[data-p="${golpe.pieza}"]`)?.classList.add('moviendo'); }
      else return;
    }
    if (gesto.accion === 'arrastre') {
      const id = gesto.golpe.pieza, p = pieza(id);
      let q = [limitar(xy[0] + gesto.desfase[0], -3, 103), limitar(xy[1] + gesto.desfase[1], -3, alto + 3)];
      if (p.t !== 'zona') { const a = alinear(id, q); q = a.xy; guias.innerHTML = a.guias; }
      mover(id, q.map(redondo));
      svg.querySelector(`[data-p="${id}"]`)?.setAttribute('transform', `translate(${q[0]} ${q[1]})`);
      svg.querySelector('[data-capa="trazos"]').innerHTML = dibujarTrazos(tab, fase, { elegida });
    } else if (gesto.accion === 'asa') {
      const p = pieza(gesto.golpe.asa), [x, y] = posDe(p.id);
      // La esquina contraria se queda quieta.
      const x0 = x - p.w / 2, y0 = y - p.h / 2;
      p.w = redondo(Math.max(6, xy[0] - x0));
      p.h = redondo(Math.max(6, xy[1] - y0));
      mover(p.id, [x0 + p.w / 2, y0 + p.h / 2].map(redondo));
      svg.querySelector('[data-capa="piezas"]').innerHTML = dibujarPiezas(tab, fase, { quien, elegida, editor: true });
    } else {
      if (dist(xy, gesto.puntos.at(-1)) > .8) gesto.puntos.push(xy);
      const [a, b] = [gesto.inicio, xy];
      guias.innerHTML = gesto.accion === 'zona'
        ? `<rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(b[0] - a[0])}" height="${Math.abs(b[1] - a[1])}" fill="#8fb4ff" fill-opacity=".12" stroke="#8fb4ff" stroke-width=".5" stroke-dasharray="2 1.5"/>`
        : `<path d="M${gesto.puntos.map(q => q.map(redondo).join(' ')).join('L')}" fill="none" stroke="${TRAZOS[util.t][1]}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".8"/>`;
    }
  });
  const fin = e => {
    if (!gesto || e.pointerId !== gesto.id) return;
    const g = gesto;
    gesto = null;
    guias.innerHTML = '';
    if (e.type === 'pointercancel') { repintar(); return; }
    if (g.accion === 'trazo') {
      const p = simplificar(g.puntos.map(q => q.map(redondo)), 1.2);
      if (dist(p[0], p.at(-1)) + p.length > 5) { antes(); const t = { id: nuevoId(), t: util.t, p }; tab.fases[fase].trazos.push(t); elegida = null; }
    } else if (g.accion === 'zona') {
      const [a, b] = [g.inicio, g.ultimo], w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
      if (w > 4 && h > 4) { poner({ id: nuevoId(), t: 'zona', w: redondo(w), h: redondo(h), c: 0 }, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); util = null; }
    } else if (!g.accion) tocar(g);
    repintar();
  };
  svg.addEventListener('pointerup', fin);
  svg.addEventListener('pointercancel', fin);
  // Teclado: flechas para mover lo elegido, Supr para borrarlo.
  svg.tabIndex = 0;
  svg.addEventListener('keydown', e => {
    const p = elegida && pieza(elegida);
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (p && d) { e.preventDefault(); antes(); const q = posDe(p.id); mover(p.id, [q[0] + d[0], q[1] + d[1]].map(redondo)); repintar(); }
    else if (elegida && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); borrar(elegida); repintar(); }
    else if (e.key === 'Escape') { elegida = null; util = null; repintar(); }
  });
}
function tocar({ golpe, inicio }) {
  const p = golpe.pieza && pieza(golpe.pieza);
  // La zona de toque es mayor que la pieza: con un sello en la mano, tocar justo al lado pone otra pegada.
  const alLado = p && ['ficha', 'material', 'texto'].includes(util?.tipo) && dist(posDe(p.id), inicio) > radioDe(p, tab.campo) + .8;
  if (util?.tipo === 'jugador' && p?.t === 'j') { asignar(p, util.jugador); siguienteJugador(util.jugador); return; }
  if (util && util.tipo !== 'trazo' && util.tipo !== 'zona' && (!p || golpe.zona || alLado)) { crear(inicio); return; }
  if (p) { elegida = elegida === p.id && !golpe.zona ? null : p.id; return; }
  if (golpe.trazo) { elegida = elegida === golpe.trazo ? null : golpe.trazo; return; }
  elegida = null;
}

// ---- Animación ---------------------------------------------------------------------------
function parar() {
  juego?.control.parar();
  juego = null;
  $('.pz-lienzo')?.classList.remove('en-3d');
  repintar();
}
function jugar() {
  const svg = $('.pz-lienzo svg');
  elegida = null;
  util = null;
  dibujarTablero();
  juego = { paso: 0, control: null };
  juego.control = reproducir(svg, tab, { bucle: true, alPaso: k => { if (juego) { juego.paso = k; document.querySelectorAll('.pz-pasos [data-valor]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.valor) === k))); $('.pz-contexto').innerHTML = html`${contexto()}`; } } });
  $('.pz-lienzo').classList.toggle('en-3d', tres);
  $('.pz-fases').innerHTML = html`${barraFases()}`;
  $('.pz-contexto').innerHTML = html`${contexto()}`;
}

// ---- Guardar -----------------------------------------------------------------------------
const sinJugadores = t => ({ ...copia(t), piezas: t.piezas.map(({ j, ...p }) => p) });
async function guardarTodo() {
  if (ruta.tipo === 'bloque') {
    await guardar('entrenamiento_ejercicios', { id: ruta.id, ...meta, descripcion: meta.descripcion || null, tablero: tab });
    guardado = clave();
    olvidar();
    mensaje('Ejercicio guardado');
    return repintar();
  }
  if (ruta.tipo === 'ejercicio') {
    await guardar('ejercicios', { id: ruta.id, ...meta, descripcion: meta.descripcion || null, tablero: sinJugadores(tab) });
    guardado = clave();
    olvidar();
    mensaje('Ejercicio guardado');
    return repintar();
  }
  // Nuevo o del catálogo: se crea en la biblioteca.
  if (!await detalles(ruta.tipo === 'catalogo' ? 'Copiar a mis ejercicios' : 'Guardar ejercicio')) return;
  const fila = await guardar('ejercicios', { ...meta, descripcion: meta.descripcion || null, tablero: sinJugadores(tab) });
  olvidar();
  guardado = clave(); // la vista no se queja al salir
  mensaje('Ejercicio guardado en tu biblioteca');
  location.replace(`#/ejercicio/${fila.id}`);
}
/** Nombre, categoría, minutos, intensidad y explicación. Devuelve true si se aceptan. */
function detalles(boton = 'Aceptar') {
  return import('../entrenos/formularios.js').then(m => m.formDetalles(meta, boton)).then(nuevo => {
    if (!nuevo) return false;
    meta = nuevo;
    repintar();
    return true;
  });
}

// ---- Vista ---------------------------------------------------------------------------------
function leerRuta(params) {
  const [a, b] = params;
  if (b) return { clave: `b:${b}`, tipo: 'bloque', id: b, entrenoId: a };
  if (a === 'nuevo') return { clave: 'nuevo', tipo: 'nuevo' };
  return { clave: `e:${a}`, tipo: a.startsWith('cat-') ? 'catalogo' : 'ejercicio', id: a };
}

export default {
  seccion: 'entrenos',
  titulo: () => meta?.nombre ?? 'Pizarra',
  alEntrar(params) {
    juego?.control.parar();
    juego = null;
    ruta = leerRuta(params);
    tab = null;
    document.body.classList.add('en-pizarra');
  },
  desmontar() {
    juego?.control.parar();
    juego = null;
    gesto = null;
    document.body.classList.remove('en-pizarra');
  },
  sucio: () => cambiado() || !!gesto,
  descartar() { olvidar(); tab = null; },

  pintar() {
    cargar();
    if (!puedeVer()) return html`<div class="pz-vacia"><h2>Solo para gestores</h2><p>Entra con tu usuario para preparar los entrenos.</p><a class="boton principal" href="#/inicio">Ir al inicio</a></div>`;
    if (!tab && !abrir()) {
      const o = origen();
      if (ruta.tipo === 'bloque' && o && !o.tablero) traerTableros(ruta.entrenoId).catch(e => mensaje(e.message, { error: true }));
      else if (datos.cargado && !o) return html`<div class="pz-vacia"><h2>No está</h2><p>Puede que se haya eliminado.</p><a class="boton principal" href="#/entrenos">Volver a entrenos</a></div>`;
      return html`<div class="cargando"><i></i></div>`;
    }
    return html`<div class="pz">
      <header class="pz-barra"></header>
      <div class="pz-lienzo">${html([dibujar(tab, fase, { quien, elegida, editor: true })])}</div>
      <div class="pz-fases"></div>
      <div class="pz-contexto"></div>
      <nav class="pz-herramientas" aria-label="Herramientas"></nav>
    </div>`;
  },
  montar(el) {
    const svg = el.querySelector('.pz-lienzo svg');
    if (!svg) return;
    juego = null;
    montarGestos(svg);
    repintar();
    // Arrastrar desde la bandeja hasta el campo.
    el.querySelector('.pz-contexto').addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-sello]');
      if (!b || e.button > 0 || ['trazo', 'zona', 'texto'].includes(b.dataset.sello)) return;
      const x0 = e.clientX, y0 = e.clientY;
      let fantasma = null;
      const mueve = ev => {
        if (!fantasma && Math.abs(ev.clientY - y0) > 14 && Math.abs(ev.clientY - y0) > Math.abs(ev.clientX - x0)) {
          fantasma = document.createElement('div');
          fantasma.className = 'pz-fantasma';
          fantasma.innerHTML = b.querySelector('svg, b, .avatar')?.outerHTML ?? '';
          document.body.append(fantasma);
          b.setPointerCapture(ev.pointerId);
        }
        if (fantasma) fantasma.style.translate = `${ev.clientX}px ${ev.clientY}px`;
      };
      const suelta = ev => {
        b.removeEventListener('pointermove', mueve);
        if (!fantasma) return;
        fantasma.remove();
        const r = svg.getBoundingClientRect();
        if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) return;
        b.dataset.soltado = '1'; // el clic que sigue no debe volver a activarlo
        elegirSello(b);
        const xy = enCampo(svg, ev), golpe = tocado(xy), p = golpe.pieza && pieza(golpe.pieza);
        if (util?.tipo === 'jugador' && p?.t === 'j') { asignar(p, util.jugador); siguienteJugador(util.jugador); repintar(); }
        else { crear(xy); if (util?.tipo !== 'jugador') util = null; repintar(); }
      };
      b.addEventListener('pointermove', mueve);
      b.addEventListener('lostpointercapture', suelta, { once: true });
      b.addEventListener('pointerup', suelta, { once: true });
    });
  },

  acciones: {
    panel(b) { panel = b.dataset.valor; util = null; elegida = null; repintar(); },
    sello(b) { if (b.dataset.soltado) { delete b.dataset.soltado; return; } elegirSello(b); repintar(); },
    jugador(b) {
      if (b.dataset.soltado) { delete b.dataset.soltado; return; }
      const p = elegida && pieza(elegida);
      if (p?.t === 'j') { asignar(p, b.dataset.id); siguienteJugador(b.dataset.id); }
      else util = util?.jugador === b.dataset.id ? null : { tipo: 'jugador', jugador: b.dataset.id };
      repintar();
    },
    repartir() { antes(); const n = repartir(tab, jugadoresSesion()); mensaje(n ? `${plural(n, 'jugador colocado', 'jugadores colocados')}` : 'No quedan fichas libres'); repintar(); },
    mezclar() {
      antes();
      if (!tab.piezas.some(p => p.t === 'j')) mensaje('Pon primero las fichas de cada equipo en Fichas.', { error: true });
      else repartir(tab, jugadoresSesion(), true);
      repintar();
    },
    vaciar() { antes(); tab.piezas.forEach(p => { delete p.j; }); repintar(); },
    soltar() { antes(); delete pieza(elegida).j; repintar(); },
    'equipo-ficha'(b) { antes(); const p = pieza(elegida); p.e = equipo = Number(b.dataset.valor); if (!p.j) p.n = String(numeroLibre(p.e)); repintar(); },
    'color-zona'(b) { antes(); pieza(elegida).c = Number(b.dataset.valor); repintar(); },
    async numero() { const p = pieza(elegida), s = await pedirTexto(p.n ?? '', 'Número de la ficha', 'Número o letras', 3); if (s !== null) { antes(); p.n = s; repintar(); } },
    linea() {
      antes();
      const p = pieza(elegida), orden = [undefined, 'POR', 'DEF', 'MED', 'DEL'];
      const r = orden[(orden.indexOf(p.r) + 1) % orden.length];
      if (r) p.r = r; else delete p.r;
      mensaje(r ? 'En el reparto irá un jugador de esa línea' : 'En el reparto vale cualquiera');
      repintar();
    },
    async 'editar-texto'() { const p = pieza(elegida), s = await pedirTexto(p.s); if (s) { antes(); p.s = s; repintar(); } },
    girar() { antes(); const p = pieza(elegida); p.a = ((p.a ?? 0) + 45) % 360; repintar(); },
    duplicar() {
      const p = pieza(elegida);
      if (!p) return;
      const [x, y] = posDe(p.id), n = { ...copia(p), id: nuevoId() };
      delete n.j;
      if (n.t === 'j') n.n = String(numeroLibre(n.e));
      poner(n, [limitar(x + 7, 0, 100), limitar(y + 4, 0, altoDe(tab))]);
      elegida = n.id;
      repintar();
    },
    borrar() { if (elegida) { borrar(elegida); repintar(); } },
    'tipo-trazo'(b) { antes(); trazoDe(elegida).t = b.dataset.valor; repintar(); },
    fase(b) { if (juego) parar(); fase = Number(b.dataset.valor); elegida = null; repintar(); },
    'nueva-fase'() {
      antes();
      tab.fases.splice(fase + 1, 0, { pos: avanzar(tab, fase), trazos: [] });
      fase++;
      elegida = null;
      mensaje(tab.fases[fase - 1].trazos.length ? 'Cada pieza ha ido a donde marcaba su flecha' : 'Fase nueva: mueve las piezas a su sitio');
      repintar();
    },
    async 'quitar-fase'() {
      if (tab.fases.length < 2) return;
      antes();
      tab.fases.splice(fase, 1);
      fase = Math.max(0, fase - 1);
      repintar();
    },
    play() { if (juego) parar(); else jugar(); },
    tres() { tres = !tres; $('.pz-lienzo').classList.toggle('en-3d', tres); $('.pz-fases').innerHTML = html`${barraFases()}`; },
    campo(b) {
      if (b.dataset.valor === tab.campo) return;
      antes();
      // Se conserva la proporción vertical: las piezas no se salen del campo.
      const k = CAMPOS[b.dataset.valor].alto / altoDe(tab);
      tab.fases.forEach(f => { for (const id in f.pos) f.pos[id] = [f.pos[id][0], redondo(f.pos[id][1] * k)]; f.trazos.forEach(t => { t.p = t.p.map(([x, y]) => [x, redondo(y * k)]); }); });
      tab.campo = b.dataset.valor;
      repintar();
    },
    async limpiar() {
      if (!await confirmar({ titulo: 'Vaciar la pizarra', texto: 'Se quitan todas las piezas y flechas de todas las fases. Puedes deshacerlo.', boton: 'Vaciar' })) return;
      antes();
      tab = sanear({ campo: tab.campo });
      fase = 0;
      elegida = null;
      repintar();
    },
    async 'a-config'() {
      // Listo para pegar al final de CATALOGO en js/ejercicios.js.
      const id = sinTildes(meta.nombre).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ejercicio';
      const texto = `  {\n    id: '${id}', nombre: ${JSON.stringify(meta.nombre)}, categoria: '${meta.categoria}', minutos: ${meta.minutos}, intensidad: ${meta.intensidad},\n    descripcion: ${JSON.stringify(meta.descripcion ?? '')},\n    tablero: ${JSON.stringify(sinJugadores(tab))},\n  },\n`;
      try { await navigator.clipboard.writeText(texto); mensaje('Copiado: pégalo al final del catálogo en js/ejercicios.js'); }
      catch { // sin permiso para el portapapeles: se enseña para copiarlo a mano
        hoja({ titulo: 'Para el catálogo', boton: 'Cerrar', alEnviar: () => {},
          cuerpo: html`<p class="pz-ayuda">Cópialo y pégalo al final de CATALOGO en js/ejercicios.js.</p><label class="campo"><span>Ejercicio</span><textarea rows="10" readonly spellcheck="false">${texto}</textarea></label>`,
          alMontar: form => { const t = form.querySelector('textarea'); t.focus(); t.select(); } });
      }
    },
    async imagen() {
      const lienzo = await aLienzo(tab, fase, { quien }, 1400);
      const blob = await new Promise(r => lienzo.toBlob(r, 'image/png'));
      await entregar(new File([blob], `${meta.nombre.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'pizarra'}.png`, { type: 'image/png' }));
    },
    async 'a-biblioteca'() {
      await guardar('ejercicios', { ...meta, descripcion: meta.descripcion || null, tablero: sinJugadores(tab) });
      mensaje('Copiado a tus ejercicios, sin los jugadores');
    },
    deshacer() { volverA(pasado, futuro); },
    rehacer() { volverA(futuro, pasado); },
    detalles: () => detalles(),
    guardar: guardarTodo,
  },
};

function elegirSello(b) {
  const { sello, valor } = b.dataset;
  elegida = null;
  const igual = util?.tipo === sello && (util.e ?? util.t) === (sello === 'ficha' ? Number(valor) : valor);
  if (sello === 'jugador') { util = { tipo: 'jugador', jugador: b.dataset.id }; return; }
  util = igual ? null : { tipo: sello, ...(sello === 'ficha' && { e: Number(valor) }), ...(['material', 'trazo'].includes(sello) && { t: valor }) };
  if (sello === 'ficha') equipo = Number(valor);
}
function atajos(e) {
  if (!$('.pz') || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea')) return;
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); volverA(e.shiftKey ? futuro : pasado, e.shiftKey ? pasado : futuro); }
  else if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); volverA(futuro, pasado); }
}
addEventListener('keydown', atajos);
