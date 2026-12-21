// Ropa del club, en la sección Club. Cada uno ve su taquilla (sus tallas y lo que le toca), elige
// talla en los pedidos abiertos, confirma lo que recoge y valora lo que ya tiene. Los gestores
// preparan los pedidos, ven cuántas de cada talla pedir y marcan por dónde va cada prenda.
import { listos } from '../ropa/estilos.js';
import { estado, jugador, recogerRopa, valorarRopa, cambiarEstadoRopa, avisarTallas, repartirRopa, anularRopaPersonal } from '../datos.js';
import { html, icono, avatar, aliasCorto, alias, dia, vacio, plural, mensaje, confirmar, euros } from '../ui.js';
import { listaPlegable, avisados } from './comunes.js';
import { miJugador, elegirJugador } from '../identidad.js';
import * as R from '../ropa/calculos.js';
import { dibujo, probador } from '../ropa/dibujos.js';
import { estrellas, anillo } from '../ropa/piezas.js';

await listos;

const formularios = () => import('../ropa/formularios.js');
const soy = async () => miJugador() ?? elegirJugador({ texto: 'Para elegir tus tallas, pedir tu ropa y valorarla.' });
const porcentaje = ({ tiene, total }) => (total ? Math.round(tiene / total * 100) : 0);

// ---- Lo del jugador de este móvil ------------------------------------------------------------
function taquilla(yo) {
  if (!yo) {
    return html`<section class="ro-taquilla anonima"><div class="ro-escena">${probador(R.TIPO_CAMISETA, { dorsal: '?', clase: 'ro-heroe' })}</div>
      <div class="ro-taquilla-texto"><small>Tu taquilla</small><strong>Tu ropa y tus tallas</strong><p>Di quién eres para ver lo que te toca y elegir tu talla.</p>
      <button type="button" class="boton principal" data-accion="soy">${icono('usuario')}Soy yo</button></div></section>`;
  }
  const t = R.tallasDe(yo.id), cuenta = R.equipado(yo.id), faltan = R.tallasQueFaltan(yo.id);
  const titulo = !cuenta.total ? 'Aún sin ropa' : cuenta.tiene === cuenta.total ? '¡Equipado al completo!' : `${cuenta.tiene} de ${cuenta.total} prendas`;
  const valor = p => (p === 'calzado' ? R.verCalzado(t?.calzado) : t?.[p]) ?? '—';
  return html`<section class="ro-taquilla ${cuenta.total && cuenta.tiene === cuenta.total && 'completa'}">
    <div class="ro-escena">${probador(R.TIPO_CAMISETA, { dorsal: yo.dorsal ?? '', clase: 'ro-heroe', probar: true })}</div>
    <div class="ro-taquilla-texto"><small>Tu taquilla</small><strong>${titulo}</strong>
      ${cuenta.total > 0 && html`<p>${cuenta.tiene === cuenta.total ? 'Tienes todo lo de esta temporada.' : 'Lo que ya tienes, de todo lo que te toca.'}</p>`}</div>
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
      <span class="ro-prenda-nombre">${pr.nombre}</span><span class="ro-prenda-pie"><b class="ro-talla">${r.total}</b><small>${r.sinTalla ? `${r.sinTalla} sin talla` : pr.incluida ? 'Para todos' : 'Opcional'}</small></span>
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
  const prendas = R.prendasDe(p.id), vivo = R.abierto(p);
  if (!estado.esEditor && !vivo) return '';
  const quedan = p.cierra && Math.round((new Date(`${p.cierra}T00:00`) - new Date(new Date().toDateString())) / 864e5);
  return html`<section class="ro-pedido ${vivo && 'vivo'}">
    <header><span class="ro-estado-pedido">${vivo ? 'Abierto' : p.abierto ? 'Plazo acabado' : 'Cerrado'}</span><h2>${p.nombre}</h2>
      <p>${vivo ? (p.cierra ? html`Se puede elegir hasta el ${dia(p.cierra)}${quedan <= 7 && html` · <b>${quedan === 0 ? 'último día' : `quedan ${plural(quedan, 'día')}`}</b>`}` : 'Elige tu talla en cada prenda.') : 'Ya no se puede elegir talla.'}</p>
      ${estado.esEditor && html`<div class="ro-herramientas">
        <button type="button" class="boton-icono" data-accion="editar-pedido" data-id="${p.id}" aria-label="Editar el pedido" title="Editar el pedido">${icono('editar')}</button>
        <button type="button" class="boton-icono" data-accion="nueva-prenda" data-id="${p.id}" aria-label="Añadir una prenda" title="Añadir una prenda">${icono('mas')}</button>
        ${vivo && html`<button type="button" class="boton-icono" data-accion="avisar-tallas" data-id="${p.id}" aria-label="Avisar a quien no ha elegido talla" title="Avisar a quien no ha elegido talla">${icono('campana')}</button>`}
        ${faltanDeRepartir(p) > 0 && html`<button type="button" class="boton-icono" data-accion="repartir" data-id="${p.id}" aria-label="Apuntar a los que faltan" title="Apuntar a los que faltan">${icono('plantilla')}</button>`}
        ${prendas.length > 0 && html`<button type="button" class="boton ro-principal" data-accion="pdf-pedido" data-id="${p.id}">${icono('informe')}PDF</button>`}</div>`}</header>
    ${prendas.length ? html`<ul class="ro-prendas">${prendas.map(pr => tarjeta(pr, yo))}</ul>` : html`<p class="nota">Añade las prendas que entran en este pedido.</p>`}
    ${!estado.esEditor && vivo && html`<p class="ro-pista">${icono('plantilla')}<span>Toca una prenda para elegir la talla. Las que tienen el <b>+</b> son opcionales: pídelas si las quieres.</span></p>`}
  </section>`;
}
/** Jugadores activos a los que aún no se les han apuntado las prendas para todos (altas a mitad de temporada). */
function faltanDeRepartir(p) {
  const incluidas = R.prendasDe(p.id).filter(pr => pr.incluida);
  return estado.jugadores.filter(j => j.activo && incluidas.some(pr => !estado.ropa_entregas.some(e => e.prenda_id === pr.id && e.jugador_id === j.id))).length;
}

/** Lo suyo que ya no se elige: encargado, por recoger o entregado. */
function miRopa(yo) {
  const lista = yo ? R.misEntregas(yo.id).filter(e => !(e.estado === 'PEDIDA' && R.abierto(R.pedido(e.prenda.pedido_id)))) : [];
  return lista.length > 0 && html`<section><header class="titulo-seccion"><h2>Mi ropa</h2><span>${plural(lista.filter(e => e.estado === 'ENTREGADA').length, 'entregada', 'entregadas')}</span></header>
    <ul class="ro-mia">${lista.map(e => { const k = R.PASOS.indexOf(e.estado);
      return html`<li class="${e.estado.toLowerCase()}">${dibujo(e.prenda.tipo, { clase: 'mini' })}
        <span class="cuerpo"><strong>${e.prenda.nombre}</strong><small>Talla ${R.tallaDe(e) ?? 'por elegir'}${e.cantidad > 1 ? ` · ${e.cantidad} unidades` : ''}</small>
          <span class="ro-pasos" role="img" aria-label="${R.ESTADOS[e.estado]}">${R.PASOS.map((_, i) => html`<i class="${i <= k && 'hecho'}"></i>`)}</span></span>
        <span class="ro-lado">${e.estado === 'ENTREGADA' ? estrellas(e.nota, { accion: 'valorar', id: e.id }) : html`<b class="ro-chapa ${e.estado.toLowerCase()}">${R.ESTADOS[e.estado]}</b>`}</span></li>`; })}</ul>
    ${lista.some(e => e.estado === 'ENTREGADA' && !e.nota) && html`<p class="nota">Valora lo que ya tienes: las estrellas ayudan a elegir mejor la ropa del año que viene.</p>`}</section>`;
}

// ---- Pedido personal: lo que pide cada uno por su cuenta ----------------------------------------
const CHAPA = { PEDIDO: 'pedida', ENCARGADO: 'encargada', ENTREGADO: 'entregada', ANULADO: 'anulada' };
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
      <span class="ro-personal-botones">${p.estado === 'PEDIDO' && !R.pagado(p) && html`<button type="button" class="boton-icono" data-accion="anular-personal" data-id="${p.id}" aria-label="Anular el pedido" title="Anular">${icono('cerrar')}</button>`}
        ${p.estado !== 'ANULADO' && html`<button type="button" class="boton-icono" data-accion="pdf-personal" data-id="${p.id}" aria-label="PDF del pedido" title="PDF">${icono('informe')}</button>`}</span></li>`)}</ul>`}
  </section>`;
}
/** Gestores: los pedidos personales, aparte. Se ven sin tener que hacer nada; tocarlos deja marcar por dónde van. */
function personalesEquipo() {
  if (!estado.esEditor || !R.hayPersonal()) return '';
  const todos = R.personales(), vivos = todos.filter(p => ['PEDIDO', 'ENCARGADO'].includes(p.estado));
  const total = vivos.reduce((s, p) => s + Number(p.importe ?? 0), 0);
  return html`<section class="ro-personal gestor"><header class="titulo-seccion"><h2>Pedidos personales</h2>
      <button type="button" class="boton-icono" data-accion="precios" aria-label="Lista de precios" title="Lista de precios">${icono('cuotas')}</button></header>
    ${!todos.length ? html`<p class="nota">Cuando un jugador pida ropa por su cuenta, aparece aquí con su PDF.${estado.ropa_precios.length ? '' : ' Pon la lista de precios para que el importe se le apunte en Cuotas.'}</p>`
      : html`${vivos.length > 0 && html`<p class="ro-recuento"><span><b>${vivos.length}</b>en marcha</span>${total > 0 && html`<span><b>${euros(total)}</b>en cargos</span>`}</p>`}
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
const BOTON = { PEDIDA: 'Encargar', ENCARGADA: 'Ha llegado', LISTA: 'Entregar' };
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
    ${estado.esEditor && html`<p class="nota ro-leyenda">${Object.entries(R.ESTADOS).map(([k, t]) => html`<span><i class="${CARA[k]}"></i>${t}</span>`)}</p>`}
    ${ps.flatMap(p => R.prendasDe(p.id)).map(prendaEquipo)}</section>`;
}
/** Gestores: las tallas de todos, para rellenar las que faltan. */
function tallasPlantilla() {
  if (!estado.esEditor) return '';
  const js = estado.jugadores.filter(j => j.activo).sort((a, b) => (a.dorsal ?? 100) - (b.dorsal ?? 100));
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
  pestanas: R.PESTANAS_CLUB,
  acciones: {
    soy: async () => { await soy(); return 'repintar'; },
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
    async avanzar(b) {
      const pr = R.prenda(b.dataset.id), desde = b.dataset.desde, hacia = R.siguiente(desde);
      const es = R.entregasDe(pr.id).filter(e => e.estado === desde);
      const que = { ENCARGADA: `Las ${es.length} pasan a encargadas y su talla queda fijada.`, LISTA: `Las ${es.length} pasan a «para recoger» y a cada uno le llega un aviso.`, ENTREGADA: `Las ${es.length} pasan a entregadas.` }[hacia];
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
    const yo = !estado.usuario ? jugador(miJugador()) : null, ps = R.vigentes();
    const abiertos = ps.filter(p => estado.esEditor || R.abierto(p));
    return html`${cabeza}${paraRecoger(yo)}${!estado.esEditor && taquilla(yo)}
      ${abiertos.map(p => pedidoCaja(p, yo))}
      ${!ps.length && vacio('Sin pedidos', estado.esEditor ? 'Crea el pedido de la temporada: eliges las prendas y cada uno pone su talla desde el móvil.' : 'Cuando los gestores abran el pedido de la temporada, aquí eliges tus tallas.')}
      ${pedidoPersonalCaja(yo)}${miRopa(yo)}${podio()}${plantillaEquipada()}${personalesEquipo()}${tallasPlantilla()}
      ${estado.esEditor && html`<button type="button" class="flotante" data-accion="nuevo-pedido">${icono('mas')}<span>Pedido</span></button>`}`;
  },
};
