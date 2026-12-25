// Ropa del club, en la sección Club. Cada uno ve su taquilla (sus tallas y lo que le toca), elige
// talla en los pedidos abiertos, confirma lo que recoge y valora lo que ya tiene. Los gestores
// preparan los pedidos, ven cuántas de cada talla pedir y marcan por dónde va cada prenda.
import { listos } from '../ropa/estilos.js';
import { estado, jugador, recogerRopa, valorarRopa, cambiarEstadoRopa, avisarTallas, repartirRopa, anularRopaPersonal, recogerRopaPersonal } from '../datos.js';
import { html, icono, avatar, aliasCorto, alias, dia, vacio, plural, mensaje, confirmar, euros } from '../ui.js';
import { listaPlegable, avisados, bloque, verBloque } from './comunes.js';
import { miJugador, elegirJugador } from '../identidad.js';
import { porPlantilla } from '../calculos.js';
import * as R from '../ropa/calculos.js';
import { ROPA } from '../config.js';
import { dibujo, probador, llevaDorsal } from '../ropa/dibujos.js';
import { estrellas, anillo } from '../ropa/piezas.js';

await listos;

const formularios = () => import('../ropa/formularios.js');
const soy = async () => miJugador() ?? elegirJugador({ texto: 'Para elegir tus tallas, pedir tu ropa y valorarla.', soloJugadores: true });
// Pestaña abierta (se recuerda al repintar). Sin elegir: «Mi ropa» al jugador y «Pedidos» al gestor.
const pestana = { v: null };
const porcentaje = ({ tiene, total }) => (total ? Math.round(tiene / total * 100) : 0);

// ---- Lo del jugador de este móvil ------------------------------------------------------------
function taquilla(yo) {
  if (!yo) {
    return html`<section class="ro-taquilla anonima"><div class="ro-escena">${probador(R.TIPO_CAMISETA, { dorsal: '?', clase: 'ro-heroe' })}</div>
      <div class="ro-taquilla-texto"><small>Tu taquilla</small><strong>Tu ropa y tus tallas</strong><p>Di quién eres para ver lo que te toca y elegir tu talla.</p>
      <button type="button" class="boton principal" data-accion="soy">${icono('usuario')}Soy yo</button></div></section>`;
  }
  const t = R.tallasDe(yo.id), cuenta = R.equipado(yo.id), faltan = R.tallasQueFaltan(yo.id);
  const titulo = !cuenta.total ? ROPA.sinRopa.titulo : cuenta.tiene === cuenta.total ? '¡Equipado al completo!' : `${cuenta.tiene} de ${cuenta.total} prendas`;
  const valor = p => (p === 'calzado' ? R.verCalzado(t?.calzado) : t?.[p]) ?? '—';
  return html`<section class="ro-taquilla ${!cuenta.total ? 'vacia' : cuenta.tiene === cuenta.total && 'completa'}">
    <div class="ro-escena">${probador(R.muestraDe(yo), { dorsal: yo.dorsal ?? '', clase: 'ro-heroe', probar: llevaDorsal(R.muestraDe(yo)) })}</div>
    <div class="ro-taquilla-texto"><small>Tu taquilla</small><strong>${titulo}</strong>
      <p>${!cuenta.total ? ROPA.sinRopa.texto : cuenta.tiene === cuenta.total ? 'Tienes todo lo de esta temporada.' : 'Lo que ya tienes, de todo lo que te toca.'}</p></div>
    ${cuenta.total > 0 && anillo(porcentaje(cuenta), 'ro-anillo')}
    <div class="ro-tallas">${['superior', 'inferior'].map(p => html`<span class="${faltan.includes(p) && 'falta'}"><small>${R.PARTES[p]}</small><b>${valor(p)}</b></span>`)}</div>
    <button type="button" class="boton ${faltan.length ? 'principal ro-latido' : 'ro-cristal'} ro-mis-tallas" data-accion="mis-tallas">${icono('editar')}${faltan.length ? 'Elige tus tallas' : 'Cambiar mis tallas'}</button>
  </section>`;
}

/** Lo que ha llegado y puede recoger. */
function paraRecoger(yo) {
  const listas = yo ? R.misEntregas(yo.id).filter(e => e.estado === 'LISTA') : [];
  return listas.length > 0 && html`<section class="ro-llegada"><div class="ro-llegada-dibujos">${listas.slice(0, 3).map(e => dibujo(e.prenda.tipo))}</div>
    <div><strong>${listas.length === 1 ? `Ya ha llegado: ${listas[0].prenda.nombre.toLowerCase()}` : `Tienes ${listas.length} prendas esperándote`}</strong><small>Recógela${listas.length > 1 ? 's' : ''} en el próximo entreno y confírmalo aquí.</small></div>
    <button type="button" class="boton principal" data-accion="recoger" data-ids="${listas.map(e => e.id).join(',')}">${icono('hecho')}Ya la${listas.length > 1 ? 's' : ''} tengo</button></section>`;
}

/** Una prenda de un pedido, como tarjeta. Al jugador le dice su talla; al gestor, cuántas hay pedidas. */
function tarjeta(pr, yo) {
  if (estado.esEditor) {
    const r = R.recuento(pr.id);
    return html`<li><button type="button" class="ro-prenda" data-accion="editar-prenda" data-id="${pr.id}">${dibujo(pr.tipo)}
      <span class="ro-prenda-nombre">${pr.nombre}</span><span class="ro-prenda-pie"><b class="ro-talla">${r.total}</b><small>${r.sinTalla ? `${r.sinTalla} sin talla` : R.paraQuien(pr)}</small></span>
      ${pr.precio && html`<i class="ro-precio">${euros(pr.precio)}</i>`}</button></li>`;
  }
  const e = yo && estado.ropa_entregas.find(x => x.prenda_id === pr.id && x.jugador_id === yo.id), talla = e && R.tallaDe(e);
  return html`<li><button type="button" class="ro-prenda ${e && 'pedida'} ${e && !talla && 'sin-talla'}" data-accion="elegir-prenda" data-id="${pr.id}">${dibujo(pr.tipo)}
    <span class="ro-prenda-nombre">${pr.nombre}</span>
    <span class="ro-prenda-pie">${e ? html`<b class="ro-talla">${talla ?? 'Elige'}</b><small>${e.estado === 'PEDIDA' ? (e.cantidad > 1 ? `${e.cantidad} unidades` : 'Talla') : R.ESTADOS[e.estado]}</small>`
      : html`<b class="ro-talla vacia">${icono('mas')}</b><small>${pr.precio ? euros(pr.precio) : 'Opcional'}</small>`}</span>
    ${e && html`<i class="ro-marca">${icono('hecho')}</i>`}${!e && pr.precio && html`<i class="ro-precio">${euros(pr.precio)}</i>`}</button></li>`;
}

function pedidoCaja(p, yo) {
  const prendas = R.prendasDe(p.id).filter(pr => estado.esEditor || !yo || R.leToca(pr, yo)), vivo = R.abierto(p);
  const todo = !vivo && prendas.length > 0 && prendas.every(pr => R.entregasDe(pr.id).every(e => e.estado === 'ENTREGADA'));
  if (!estado.esEditor && !vivo) return '';
  const quedan = p.cierra && Math.round((new Date(`${p.cierra}T00:00`) - new Date(new Date().toDateString())) / 864e5);
  return html`<section class="ro-pedido ${vivo && 'vivo'}">
    <header><span class="ro-estado-pedido">${vivo ? 'Abierto' : todo ? 'Entregado' : p.abierto ? 'Plazo acabado' : 'Cerrado'}</span><h2>${p.nombre}</h2>
      <p>${vivo ? (p.cierra ? html`Se puede elegir hasta el ${dia(p.cierra)}${quedan <= 7 && html` · <b>${quedan === 0 ? 'último día' : `quedan ${plural(quedan, 'día')}`}</b>`}` : 'Elige tu talla en cada prenda.') : todo ? 'Todos tienen ya lo suyo.' : 'Ya no se puede elegir talla.'}</p>
      ${estado.esEditor && html`<div class="ro-herramientas">
        <button type="button" class="boton-icono" data-accion="editar-pedido" data-id="${p.id}" aria-label="Editar el pedido" title="Editar el pedido">${icono('editar')}</button>
        <button type="button" class="boton-icono" data-accion="nueva-prenda" data-id="${p.id}" aria-label="Añadir una prenda" title="Añadir una prenda">${icono('mas')}</button>
        ${vivo && html`<button type="button" class="boton-icono" data-accion="avisar-tallas" data-id="${p.id}" aria-label="Avisar a quien no ha elegido talla" title="Avisar a quien no ha elegido talla">${icono('campana')}</button>`}
        ${faltanDeRepartir(p) > 0 && html`<button type="button" class="boton-icono" data-accion="repartir" data-id="${p.id}" aria-label="Apuntar a los que faltan" title="Apuntar a los que faltan">${icono('plantilla')}</button>`}
        ${prendas.length > 0 && html`<button type="button" class="boton ro-principal" data-accion="pdf-pedido" data-id="${p.id}">${icono('informe')}PDF</button>`}</div>`}</header>
    ${estado.esEditor && prendas.length > 0 && !todo && fasesPedido(p, prendas)}
    ${estado.esEditor && filaEntregada(p.id)}
    ${!prendas.length ? html`<p class="nota">Añade las prendas que entran en este pedido.</p>`
      : estado.esEditor ? vestidorGestor(prendas) : html`<ul class="ro-prendas">${prendas.map(pr => tarjeta(pr, yo))}</ul>`}
    ${!estado.esEditor && vivo && html`<p class="ro-pista">${icono('plantilla')}<span>Toca una prenda para elegir la talla. Las que tienen el <b>+</b> son opcionales: pídelas si las quieres.</span></p>`}
  </section>`;
}
/** Gestores: apuntar lo que ya tienen, sin fases ni avisos. En un pedido o, sin `id`, aparte. */
const filaEntregada = (id = '') => { const T = ROPA.entregada;
  return html`<button type="button" class="ro-ya-entregada ${id && 'dentro'}" data-accion="ya-entregada" data-id="${id}"><i>${icono('hecho')}</i>
    <span><strong>${id ? T.enPedido : T.boton}</strong><small>${id ? T.notaPedido : T.nota}</small></span>${icono('siguiente')}</button>`; };
/** Gestores: las tres fases de todo el pedido, a la vista y con un toque cada una. Cada botón dice cuántas
 *  prendas esperan ese paso; prenda a prenda, en su carta, y jugador a jugador, en «Entregas». */
const POR = { PEDIDA: 'sin encargar', ENCARGADA: 'por recibir', LISTA: 'por entregar' };
function fasesPedido(p, prendas) {
  const es = prendas.flatMap(pr => R.entregasDe(pr.id)), n = s => es.filter(e => e.estado === s).length;
  const hechas = n('ENTREGADA');
  return html`<div class="ro-fases-pedido"><p><strong>Fases del pedido</strong><small>${es.length ? `${hechas} de ${es.length} entregadas` : 'Nadie ha pedido nada todavía'}</small></p>
    <div class="ro-fases-botones">${['PEDIDA', 'ENCARGADA', 'LISTA'].map(s => html`<button type="button" class="ro-fase-boton ${n(s) > 0 && 'toca'}" data-accion="avanzar-pedido" data-id="${p.id}" data-desde="${s}" ${!n(s) && 'disabled'}>
      <b>${n(s)}</b><span>${BOTON[s]}</span><small>${POR[s]}</small></button>`)}</div>
    <p class="ro-fases-pista">${icono('plantilla')}<span>Jugador a jugador: pestaña <b>Entregas</b>, toca su cara.</span></p></div>`;
}
/** Jugadores activos a los que aún no se les han apuntado las prendas para todos (altas a mitad de temporada). */
function faltanDeRepartir(p) {
  const incluidas = R.prendasDe(p.id).filter(pr => pr.incluida);
  return estado.jugadores.filter(j => j.activo && incluidas.some(pr => R.leToca(pr, j) && !estado.ropa_entregas.some(e => e.prenda_id === pr.id && e.jugador_id === j.id))).length;
}

/** «Mi ropa», como un vestidor: una tarjeta grande por prenda que se pasa con el dedo, con su talla, por dónde
 *  va y lo que toca hacer (recogerla, valorarla, elegir talla), y debajo una tira para saltar a cualquiera. */
const PASO_CORTO = { PEDIDA: 'Pedida', ENCARGADA: 'Encargado', LISTA: 'Recibido', ENTREGADA: 'Entregado' };
const ORDEN_VESTIDOR = e => (e.estado === 'LISTA' ? 0 : e.estado === 'ENTREGADA' && !e.nota ? 1 : e.estado === 'ENCARGADA' ? 2 : e.estado === 'PEDIDA' ? 3 : 4);
function cartaVestidor(e, i) {
  const k = R.FASES.indexOf(e.estado), talla = R.tallaDe(e), vivo = e.estado === 'PEDIDA' && R.abierto(R.pedido(e.prenda.pedido_id));
  const pie = {
    LISTA: html`<button type="button" class="boton principal ro-vs-accion" data-accion="recoger" data-ids="${e.id}">${icono('hecho')}Ya la tengo</button>`,
    ENTREGADA: !talla ? html`<button type="button" class="boton principal ro-vs-accion" data-accion="talla-mia" data-id="${e.id}">${icono('editar')}¿Qué talla es?</button>` : html`<div class="ro-vs-valora">${estrellas(e.nota, { accion: 'valorar', id: e.id })}<small>${e.nota ? 'Tu valoración' : 'Valórala'}</small></div>`,
    // Si ya la tiene aunque nadie lo haya marcado, lo confirma él y quedan hechas todas las fases.
    ENCARGADA: html`<button type="button" class="boton ro-vs-accion" data-accion="recoger" data-ids="${e.id}">${icono('hecho')}Ya la tengo</button>`,
    PEDIDA: vivo ? html`<button type="button" class="boton ro-vs-accion" data-accion="elegir-prenda" data-id="${e.prenda_id}">${icono('editar')}${talla ? 'Cambiar talla' : 'Elige tu talla'}</button>`
      : html`<button type="button" class="boton ro-vs-accion" data-accion="recoger" data-ids="${e.id}">${icono('hecho')}Ya la tengo</button>`,
  }[e.estado];
  return html`<li class="ro-vs-carta ${e.estado.toLowerCase()}" data-vs="${i}" aria-label="${e.prenda.nombre}: ${R.ESTADOS[e.estado]}">
    <div class="ro-vs-dibujo">${dibujo(e.prenda.tipo)}</div>
    <div class="ro-vs-fila"><strong>${e.prenda.nombre}</strong>${e.estado === 'ENTREGADA' && talla && R.parteDe(e.prenda) !== 'unica'
      ? html`<button type="button" class="ro-vs-talla" data-accion="talla-mia" data-id="${e.id}" aria-label="Talla ${talla}. Cambiarla">${talla}</button>` : html`<b class="ro-vs-talla ${!talla && 'falta'}">${talla ?? '¿?'}</b>`}</div>
    ${e.cantidad > 1 && html`<small class="ro-vs-uds">${e.cantidad} unidades</small>`}
    <div class="ro-vs-pasos" role="img" aria-label="${R.ESTADOS[e.estado]}">${R.FASES.map((p, n) => html`<span class="${n <= k && 'hecho'} ${n === k && 'ahora'}"><i></i><small>${PASO_CORTO[p]}</small>${e[R.FECHAS[p]] && html`<em>${dia(e[R.FECHAS[p]])}</em>`}</span>`)}</div>
    ${pie}</li>`;
}
function miRopa(yo) {
  const lista = yo ? R.misEntregas(yo.id).sort((a, b) => ORDEN_VESTIDOR(a) - ORDEN_VESTIDOR(b)) : [];
  if (!lista.length) return '';
  const tuyas = lista.filter(e => e.estado === 'ENTREGADA').length;
  const punto = e => ({ ENTREGADA: 'tuya', LISTA: 'lista' }[e.estado] ?? '');
  return html`<section class="ro-vestidor"><header class="titulo-seccion"><h2>Mi ropa</h2><span><b>${tuyas}</b> de ${plural(lista.length, 'prenda')}</span></header>
    <ul class="ro-vs-carril" data-vestidor>${lista.map(cartaVestidor)}</ul>
    ${lista.length > 1 && html`<div class="ro-vs-puntos" aria-hidden="true">${lista.map((_, i) => html`<i class="${i === 0 && 'activo'}"></i>`)}</div>
    <div class="ro-vs-tira" role="tablist" aria-label="Tus prendas">${lista.map((e, i) => html`<button type="button" role="tab" class="${i === 0 && 'activo'}" data-vs-ir="${i}" aria-label="${e.prenda.nombre}" aria-selected="${String(i === 0)}">${dibujo(e.prenda.tipo)}<b class="${punto(e)}"></b></button>`)}</div>`}
  </section>`;
}
/** Gestores: las prendas del pedido en el mismo carrusel, cada una con su recuento de tallas, por dónde
 *  va la entrega (cuántas en cada paso) y el siguiente paso a un toque. */
function cartaGestor(pr, i) {
  const r = R.recuento(pr.id), es = R.entregasDe(pr.id), cuantas = s => es.filter(e => e.estado === s).reduce((t, e) => t + e.cantidad, 0);
  const siguiente = ['PEDIDA', 'ENCARGADA', 'LISTA'].find(s => cuantas(s) > 0), hechas = cuantas('ENTREGADA');
  const pie = siguiente ? html`<button type="button" class="boton principal ro-vs-accion" data-accion="avanzar" data-id="${pr.id}" data-desde="${siguiente}">${BOTON[siguiente]} <b>${cuantas(siguiente)}</b></button>`
    : html`<p class="ro-vs-nota">${r.total ? 'Todo entregado' : 'Nadie la ha pedido todavía'}</p>`;
  return html`<li class="ro-vs-carta gestor ${!siguiente && r.total > 0 && 'entregada'}" data-vs="${i}" aria-label="${pr.nombre}: ${plural(r.total, 'unidad', 'unidades')}">
    <button type="button" class="ro-vs-icono" data-accion="editar-prenda" data-id="${pr.id}" aria-label="Editar ${pr.nombre}" title="Editar">${icono('editar')}</button>
    <div class="ro-vs-dibujo">${dibujo(pr.tipo)}</div>
    <div class="ro-vs-fila"><strong>${pr.nombre}</strong><b class="ro-vs-talla">${r.total}</b></div>
    <small class="ro-vs-uds">${[R.paraQuien(pr), pr.precio && euros(pr.precio), r.sinTalla > 0 && `${r.sinTalla} sin talla`].filter(Boolean).join(' · ')}</small>
    ${r.tallas.length > 0 && html`<p class="ro-vs-tallas" aria-label="Unidades por talla">${r.tallas.map(([t, n]) => html`<span><b>${n}</b>${t}</span>`)}</p>`}
    <div class="ro-vs-pasos cuenta" role="img" aria-label="${R.FASES.map(s => `${R.ESTADOS[s]}: ${cuantas(s)}`).join(', ')}">${R.FASES.map(s => html`<span class="${cuantas(s) > 0 && 'hecho'} ${siguiente && s === R.siguiente(siguiente) && 'ahora'}"><i></i><small><b>${cuantas(s)}</b>${PASO_CORTO[s]}</small></span>`)}</div>
    ${pie}<small class="ro-vs-uds ro-vs-hechas">${hechas} de ${r.total} entregadas</small></li>`;
}
function vestidorGestor(prendas) {
  return html`<div class="ro-vestidor gestor"><ul class="ro-vs-carril" data-vestidor>${prendas.map(cartaGestor)}</ul>
    ${prendas.length > 1 && html`<div class="ro-vs-puntos" aria-hidden="true">${prendas.map((_, i) => html`<i class="${i === 0 && 'activo'}"></i>`)}</div>
    <div class="ro-vs-tira" role="tablist" aria-label="Prendas del pedido">${prendas.map((pr, i) => html`<button type="button" role="tab" class="${i === 0 && 'activo'}" data-vs-ir="${i}" aria-label="${pr.nombre}" aria-selected="${String(i === 0)}">${dibujo(pr.tipo)}</button>`)}</div>`}</div>`;
}
// El vestidor se mueve con el dedo; la tira y los puntos siguen a la tarjeta que está a la vista.
function marcarVestidor(carril, n) {
  const caja = carril.closest('.ro-vestidor');
  caja.querySelectorAll('.ro-vs-puntos i').forEach((p, i) => p.classList.toggle('activo', i === n));
  caja.querySelectorAll('[data-vs-ir]').forEach((b, i) => { b.classList.toggle('activo', i === n); b.setAttribute('aria-selected', String(i === n)); if (i === n) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vs-ir]'), carril = b?.closest('.ro-vestidor')?.querySelector('[data-vestidor]');
  if (!carril) return;
  const carta = carril.children[Number(b.dataset.vsIr)];
  carril.scrollTo({ left: carta.offsetLeft - carril.offsetLeft - (carril.clientWidth - carta.clientWidth) / 2, behavior: 'smooth' });
});
document.addEventListener('scroll', e => {
  const carril = e.target.closest?.('[data-vestidor]');
  if (!carril) return;
  const centro = carril.scrollLeft + carril.clientWidth / 2;
  const n = [...carril.children].reduce((m, c, i, l) => (Math.abs(c.offsetLeft - carril.offsetLeft + c.clientWidth / 2 - centro) < Math.abs(l[m].offsetLeft - carril.offsetLeft + l[m].clientWidth / 2 - centro) ? i : m), 0);
  if (carril.dataset.actual !== String(n)) { carril.dataset.actual = n; marcarVestidor(carril, n); }
}, true);

// ---- Pedido personal: lo que pide cada uno por su cuenta ----------------------------------------
const CHAPA = { PEDIDO: 'pedida', ENCARGADO: 'encargada', RECIBIDO: 'lista', ENTREGADO: 'entregada', ANULADO: 'anulada' };
const resumen = p => { const ls = R.lineasDe(p.id);
  return ls.length === 1 ? `${ls[0].nombre}${ls[0].talla && ls[0].talla !== 'Única' ? ` · ${ls[0].talla}` : ''}` : `${ls.length} prendas · ${R.unidadesDe(p.id)} uds.`; };
const importe = p => (p.importe ? html`<b class="ro-importe ${R.pagado(p) && 'pagado'}">${euros(p.importe)}</b>` : html`<b class="ro-importe sin">Sin precio</b>`);
function pedidoPersonalCaja(yo) {
  if (estado.esEditor || !R.hayPersonal()) return '';
  const mios = yo ? R.personalesDe(yo.id) : [];
  return html`<section class="ro-personal">
    <div class="ro-personal-cabeza"><div class="ro-personal-dibujos" aria-hidden="true">${['SUDADERA', R.TIPO_CAMISETA, 'MOCHILA'].filter(k => R.TIPOS[k]).map(k => dibujo(k))}</div>
      <div><strong>Pedido personal</strong><small>¿Quieres algo más? Pídelo por tu cuenta y llévale el PDF a la dirección.${estado.ropa_precios.length ? ' Si tiene precio, se te apunta en Cuotas.' : ''}</small></div>
      <button type="button" class="boton principal" data-accion="pedido-personal">${icono('mas')}Hacer un pedido</button></div>
    ${mios.length > 0 && html`<ul class="ro-personales">${mios.map(p => html`<li class="${p.estado.toLowerCase()}">
      <span class="ro-personal-mini">${R.lineasDe(p.id).slice(0, 2).map(l => dibujo(l.tipo, { clase: 'chico' }))}</span>
      <span class="cuerpo"><strong>${resumen(p)}</strong><small>${dia(p.created_at.slice(0, 10))} · <b class="ro-chapa ${CHAPA[p.estado]}">${R.ESTADOS_PERSONAL[p.estado]}</b></small></span>
      ${importe(p)}
      <span class="ro-personal-botones">${['ENCARGADO', 'RECIBIDO'].includes(p.estado) && html`<button type="button" class="boton-icono ro-ya" data-accion="recoger-personal" data-id="${p.id}" aria-label="Ya lo tengo" title="Ya lo tengo">${icono('hecho')}</button>`}
        ${p.estado === 'PEDIDO' && !R.pagado(p) && html`<button type="button" class="boton-icono" data-accion="anular-personal" data-id="${p.id}" aria-label="Anular el pedido" title="Anular">${icono('cerrar')}</button>`}
        ${p.estado !== 'ANULADO' && html`<button type="button" class="boton-icono" data-accion="pdf-personal" data-id="${p.id}" aria-label="PDF del pedido" title="PDF">${icono('informe')}</button>`}</span></li>`)}</ul>`}
  </section>`;
}
/** Gestores: los pedidos personales, aparte. Se ven sin tener que hacer nada; tocarlos deja marcar por dónde van. */
function personalesEquipo() {
  if (!estado.esEditor || !R.hayPersonal()) return '';
  const todos = R.personales(), vivos = todos.filter(p => ['PEDIDO', 'ENCARGADO', 'RECIBIDO'].includes(p.estado));
  const total = vivos.reduce((s, p) => s + Number(p.importe ?? 0), 0);
  return html`<section class="ro-personal gestor"><header class="titulo-seccion"><h2>Pedidos personales</h2>
      <button type="button" class="boton-icono" data-accion="precios" aria-label="Lista de precios" title="Lista de precios">${icono('cuotas')}</button></header>
    ${!todos.length ? html`<p class="nota">Cuando un jugador pida ropa por su cuenta, aparece aquí con su PDF.${estado.ropa_precios.length ? '' : ' Pon la lista de precios para que el importe se le apunte en Cuotas.'}</p>`
      : html`<p class="ro-fases-pista">${icono('editar')}<span><b>Toca un pedido</b> para marcar si está encargado, recibido o entregado.</span></p>
        ${vivos.length > 0 && html`<p class="ro-recuento"><span><b>${vivos.length}</b>en marcha</span>${total > 0 && html`<span><b>${euros(total)}</b>en cargos</span>`}</p>`}
        <ul class="ro-personales">${todos.map(p => { const j = jugador(p.jugador_id);
          return html`<li class="${p.estado.toLowerCase()}"><button type="button" class="ro-personal-fila" data-accion="ver-personal" data-id="${p.id}">${avatar(j, 'mini')}
            <span class="cuerpo"><strong>${j ? aliasCorto(j) : 'Jugador'}</strong><small>${resumen(p)} · ${dia(p.created_at.slice(0, 10))}</small></span>
            <span class="ro-lado">${importe(p)}<b class="ro-chapa ${CHAPA[p.estado]}">${R.ESTADOS_PERSONAL[p.estado]}</b></span></button></li>`; })}</ul>`}
  </section>`;
}

// ---- De todos ----------------------------------------------------------------------------
function podio() {
  const top = R.masValoradas().slice(0, 3);
  if (!top.length) return '';
  const orden = [top[1], top[0], top[2]].map((x, i) => x && [x, [2, 1, 3][i]]).filter(Boolean);
  return html`<section class="ro-podio-caja"><header class="titulo-seccion"><h2>Lo mejor valorado</h2><span>Según la plantilla</span></header>
    <ol class="ro-podio">${orden.map(([x, n]) => html`<li class="puesto-${n}">${dibujo(x.prenda.tipo)}<strong>${x.prenda.nombre}</strong>
      <span class="ro-media">${estrellas(Math.round(x.media), { mini: true })}<b>${R.verNota(x.media)}</b></span><small>${plural(x.n, 'voto')}</small><i class="ro-peana">${n}</i></li>`)}</ol></section>`;
}

const CARA = { PEDIDA: 'pedida', ENCARGADA: 'encargada', LISTA: 'lista', ENTREGADA: 'entregada' };
const BOTON = { PEDIDA: 'Encargar', ENCARGADA: 'Recibir', LISTA: 'Entregar' };
function prendaEquipo(pr) {
  const es = R.entregasDe(pr.id).filter(e => e.jugador), dadas = es.filter(e => e.estado === 'ENTREGADA').length;
  if (!es.length) return '';
  const r = R.recuento(pr.id);
  const cara = e => { const dentro = html`${avatar(e.jugador, 'mini')}<span>${aliasCorto(e.jugador)}</span><small>${R.tallaDe(e) ?? 'Sin talla'}${e.cantidad > 1 ? ` ×${e.cantidad}` : ''}</small>`;
    return html`<li>${estado.esEditor ? html`<button type="button" class="ro-cara ${CARA[e.estado]}" data-accion="entrega" data-id="${e.id}" aria-label="${alias(e.jugador)}: ${R.ESTADOS[e.estado]}">${dentro}</button>`
      : html`<span class="ro-cara ${CARA[e.estado]}">${dentro}</span>`}</li>`; };
  const por = s => es.filter(e => e.estado === s);
  return html`<div class="ro-equipo-prenda">${listaPlegable({
    clave: `ropa-${pr.id}`, titulo: html`<span class="ro-titulo-prenda">${dibujo(pr.tipo, { clase: 'chico' })}${pr.nombre}</span>`, jugadores: es.filter(e => e.estado !== 'ENTREGADA').map(e => e.jugador),
    detalle: dadas === es.length ? 'Entregada a todos' : `${dadas}/${es.length} entregadas`,
    contenido: html`${estado.esEditor && html`<p class="ro-recuento" aria-label="Unidades por talla">${r.tallas.map(([t, n]) => html`<span><b>${n}</b>${t}</span>`)}${r.sinTalla > 0 && html`<span class="falta"><b>${r.sinTalla}</b>sin talla</span>`}</p>`}
      <ul class="ro-caras">${es.map(cara)}</ul>
      ${estado.esEditor && html`<div class="ro-botones">${['PEDIDA', 'ENCARGADA', 'LISTA'].map(s => por(s).length > 0 && html`<button type="button" class="boton" data-accion="avanzar" data-id="${pr.id}" data-desde="${s}">${BOTON[s]} <b>${por(s).length}</b></button>`)}</div>`}`,
  })}${dadas > 0 && dadas < es.length && html`<span class="ro-pista" aria-hidden="true"><i style="width:${dadas / es.length * 100}%"></i></span>`}</div>`;
}
function plantillaEquipada() {
  const ps = R.vigentes(), cuenta = R.equipado();
  if (!cuenta.total) return '';
  return html`<section class="panel ro-equipo"><header class="titulo-seccion"><h2>La plantilla</h2><span><b>${porcentaje(cuenta)}%</b> equipada</span></header>
    ${estado.esEditor && html`<p class="ro-fases-pista">${icono('editar')}<span>Abre una prenda y <b>toca la cara</b> de un jugador para cambiar su fase, su talla o sus unidades.</span></p>
      <p class="nota ro-leyenda">${Object.entries(R.ESTADOS).map(([k, t]) => html`<span><i class="${CARA[k]}"></i>${t}</span>`)}</p>`}
    ${ps.flatMap(p => R.prendasDe(p.id)).map(prendaEquipo)}</section>`;
}
/** Gestores: las tallas de todos, para rellenar las que faltan. */
function tallasPlantilla() {
  if (!estado.esEditor) return '';
  const js = estado.jugadores.filter(j => j.activo).sort(porPlantilla);
  const sin = js.filter(j => !R.tallasDe(j.id)?.superior || !R.tallasDe(j.id)?.inferior);
  return html`<section class="ro-tallas-equipo">${listaPlegable({
    clave: 'ropa-tallas', titulo: 'Tallas de la plantilla', jugadores: sin,
    detalle: sin.length ? `${plural(sin.length, 'jugador', 'jugadores')} sin todas sus tallas` : 'Están todas',
    contenido: html`<ul class="ro-caras">${js.map(j => { const t = R.tallasDe(j.id);
      return html`<li><button type="button" class="ro-cara ${!t?.superior || !t?.inferior ? 'pedida' : 'entregada'}" data-accion="tallas-jugador" data-id="${j.id}">${avatar(j, 'mini')}<span>${aliasCorto(j)}</span>
        <small>${[t?.superior, t?.inferior].map(x => x ?? '—').join(' · ')}</small></button></li>`; })}</ul>`,
  })}</section>`;
}

export default {
  seccion: 'cuotas',
  titulo: () => 'Ropa',
  pestanas: R.pestanasClub,
  acciones: {
    soy: async () => { await soy(); return 'repintar'; },
    'ropa-panel'(b) { pestana.v = b.dataset.valor; verBloque(b.closest('.bloque'), pestana.v); },
    async 'mis-tallas'() { const id = await soy(); if (id) (await formularios()).formMisTallas(id); },
    async 'elegir-prenda'(b) {
      const id = await soy(); if (!id) return;
      (await formularios()).formElegir(R.prenda(b.dataset.id), id);
    },
    async recoger(b) {
      const id = await soy(); if (!id) return;
      await recogerRopa(id, b.dataset.ids.split(','));
      mensaje('¡A estrenarla! Cuando la uses, valórala con estrellas.');
    },
    async 'recoger-personal'(b) {
      const id = await soy(); if (!id) return;
      await recogerRopaPersonal(id, b.dataset.id);
      mensaje('Pedido entregado. ¡A estrenarlo!');
    },
    async 'talla-mia'(b) {
      const id = await soy(); if (!id) return;
      (await formularios()).formTallaMia(R.entrega(b.dataset.id), id);
    },
    'ya-entregada': async b => (await formularios()).formYaEntregada(b.dataset.id || null),
    async valorar(b) {
      const id = await soy(); if (!id) return;
      const e = R.entrega(b.dataset.id), nota = Number(b.dataset.nota);
      await valorarRopa(id, e.id, e.nota === nota ? null : nota);
    },
    async 'pedido-personal'() {
      const id = await soy(); if (!id) return;
      (await formularios()).formPedidoPersonal(id, { alTerminar: p => setTimeout(async () => (await import('../ropa/informe.js')).abrirInformePersonal(p), 380) });
    },
    async 'pdf-personal'(b) { await (await import('../ropa/informe.js')).abrirInformePersonal(R.personal(b.dataset.id)); },
    async 'anular-personal'(b) {
      const id = await soy(); if (!id) return;
      const p = R.personal(b.dataset.id);
      if (!await confirmar({ titulo: 'Anular el pedido', boton: 'Anular', texto: p.importe ? `Se anula y se te quita el cargo de ${euros(p.importe)} en Cuotas.` : 'Se anula y deja de verse en la lista de la dirección.' })) return;
      await anularRopaPersonal(id, p.id);
      mensaje('Pedido anulado');
    },
    'ver-personal': async b => (await formularios()).formPersonal(R.personal(b.dataset.id)),
    precios: async () => (await formularios()).formPrecios(),
    async 'pdf-pedido'(b) { await (await import('../ropa/informe.js')).abrirInformePedido(R.pedido(b.dataset.id)); },
    'nuevo-pedido': async () => (await formularios()).formPedido(),
    'editar-pedido': async b => (await formularios()).formPedido(R.pedido(b.dataset.id)),
    'nueva-prenda': async b => (await formularios()).formPrenda(null, b.dataset.id),
    'editar-prenda': async b => (await formularios()).formPrenda(R.prenda(b.dataset.id)),
    entrega: async b => (await formularios()).formEntrega(R.entrega(b.dataset.id)),
    'tallas-jugador': async b => (await formularios()).formTallas(b.dataset.id),
    async 'avanzar-pedido'(b) {
      const p = R.pedido(b.dataset.id), desde = b.dataset.desde, hacia = R.siguiente(desde);
      const es = R.prendasDe(p.id).flatMap(pr => R.entregasDe(pr.id)).filter(e => e.estado === desde);
      const que = { ENCARGADA: `Las ${es.length} pasan a «Encargado» y su talla queda fijada.`, LISTA: `Las ${es.length} pasan a «Recibido» y a cada uno le llega un aviso para recogerla.`, ENTREGADA: `Las ${es.length} pasan a «Entregado».` }[hacia];
      if (!await confirmar({ titulo: `${p.nombre}: ${BOTON[desde].toLowerCase()} todo`, texto: que, boton: BOTON[desde], peligro: false })) return;
      const r = await cambiarEstadoRopa(es.map(e => e.id), hacia);
      mensaje(hacia === 'LISTA' && r.avisados ? `Hecho. Aviso enviado a ${plural(r.avisados, 'jugador', 'jugadores')}.` : `${plural(r.cambiadas, 'prenda actualizada', 'prendas actualizadas')}`);
    },
    async avanzar(b) {
      const pr = R.prenda(b.dataset.id), desde = b.dataset.desde, hacia = R.siguiente(desde);
      const es = R.entregasDe(pr.id).filter(e => e.estado === desde);
      const que = { ENCARGADA: `Las ${es.length} pasan a «Encargado» y su talla queda fijada.`, LISTA: `Las ${es.length} pasan a «Recibido» y a cada uno le llega un aviso para recogerla.`, ENTREGADA: `Las ${es.length} pasan a «Entregado».` }[hacia];
      if (!await confirmar({ titulo: `${pr.nombre}: ${BOTON[desde].toLowerCase()}`, texto: que, boton: BOTON[desde], peligro: false })) return;
      const r = await cambiarEstadoRopa(es.map(e => e.id), hacia);
      mensaje(hacia === 'LISTA' && r.avisados ? `Hecho. Aviso enviado a ${plural(r.avisados, 'jugador', 'jugadores')}.` : `${plural(r.cambiadas, 'prenda actualizada', 'prendas actualizadas')}`);
    },
    async 'avisar-tallas'(b) {
      const p = R.pedido(b.dataset.id);
      if (!await confirmar({ titulo: 'Avisar a los que faltan', boton: 'Enviar aviso', peligro: false, texto: `Llegará una notificación a quien aún no ha elegido talla en «${p.nombre}».` })) return;
      const r = await avisarTallas(p.id);
      mensaje(!r.faltan ? 'No falta nadie: todos tienen talla.' : avisados({ pendientes: r.faltan, con_avisos: r.con_avisos }));
    },
    async repartir(b) {
      const n = await repartirRopa(b.dataset.id);
      mensaje(n ? `${plural(n, 'prenda apuntada', 'prendas apuntadas')} a los que faltaban.` : 'Ya lo tenían todos.');
    },
  },
  pintar() {
    const cabeza = html`<header class="titulo-vista"><h1>Ropa</h1></header>`;
    if (!R.hayRopa()) return html`${cabeza}${vacio('Todavía no', estado.esEditor ? 'Falta activar la ropa en la base de datos.' : 'Los gestores aún no la han activado.')}`;
    const yo = jugador(miJugador()) ?? null, ps = R.vigentes();
    // Un jugador no ve los pedidos que solo llevan ropa del otro grupo (porteros o jugadores de campo).
    const suyo = p => { const prendas = R.prendasDe(p.id); return !yo || !prendas.length || prendas.some(pr => R.leToca(pr, yo)); };
    const abiertos = ps.filter(p => estado.esEditor || (R.abierto(p) && suyo(p)));
    const pedidos = html`${estado.esEditor && filaEntregada()}${abiertos.map(p => pedidoCaja(p, yo))}
      ${!abiertos.length && vacio(ps.length ? 'Nada que pedir ahora' : 'Sin pedidos', estado.esEditor ? 'Crea el pedido de la temporada: eliges las prendas y cada uno pone su talla desde el móvil.' : 'Cuando los gestores abran un pedido, aquí eliges tus tallas.')}`;
    // Tres pestañas cortas en lugar de una página larga. Jugador: lo suyo, lo que puede pedir y el equipo.
    // Gestor: los pedidos, las entregas de la plantilla y los pedidos personales (y su ropa, si juega).
    const paneles = estado.esEditor
      ? [['mia', 'Mi ropa', yo && R.misEntregas(yo.id).length > 0 && html`${paraRecoger(yo)}${miRopa(yo)}`],
        ['pedidos', 'Pedidos', pedidos],
        ['entregas', 'Entregas', html`${plantillaEquipada()}${tallasPlantilla()}${podio()}`],
        ['personales', 'Personales', R.hayPersonal() && personalesEquipo()]]
      : [['mia', 'Mi ropa', html`${paraRecoger(yo)}${taquilla(yo)}${miRopa(yo)}`],
        ['pedir', 'Pedir', html`${pedidos}${pedidoPersonalCaja(yo)}`],
        ['equipo', 'Equipo', html`${podio()}${plantillaEquipada()}`]];
    const actual = pestana.v ?? (estado.esEditor ? 'pedidos' : 'mia');
    return html`${cabeza}<div class="ro-bloque">${bloque({ accion: 'ropa-panel', actual, etiqueta: 'Partes de la ropa', paneles })}</div>
      ${estado.esEditor && html`<button type="button" class="flotante" data-accion="nuevo-pedido">${icono('mas')}<span>Pedido</span></button>`}`;
  },
};
