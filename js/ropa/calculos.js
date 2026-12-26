// Ropa del club e ideas: qué le toca a cada uno, sus tallas, por dónde va
// cada prenda, lo mejor valorado y las ideas que vota la plantilla. Sin pintar nada.
import { estado, jugador, dueno, hayTabla } from '../datos.js';
import { diaISO } from '../ui.js';
import { ROPA, CARTEL, MUSICA, INDUMENTARIA, CAMISETAS_ONCE } from '../config.js';
import { suPlantilla, esPortero } from '../calculos.js';

/** Pestañas de la sección Club, unidas al menú de abajo. Studio, solo para gestores. */
export const pestanasClub = () => [['cuotas', 'Cuotas'], ['ropa', 'Ropa'], ['ideas', 'Ideas'], ...(MUSICA.activo ? [['musica', MUSICA.textos.pestana]] : []), ...(CARTEL.activo && estado.esEditor ? [['imagenes', CARTEL.textos.pestana]] : [])];

export const TALLAS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
export const CALZADO = Array.from({ length: 27 }, (_, i) => 35 + i / 2).filter(n => n >= 36 && n <= 48);
/** Cada tipo de prenda: su nombre, qué talla lleva (superior, inferior o única) y sus imágenes.
 *  Vienen de js/config.js (ROPA.prendas), para que cada equipo ponga las suyas. */
export const TIPOS = ROPA.prendas;
/** La camiseta del club, la de la taquilla: la primera que lleva dorsal. */
export const TIPO_CAMISETA = Object.keys(TIPOS).find(k => TIPOS[k].dorsal) ?? 'CAMISETA';
// Para quién es cada prenda: TODOS, CAMPO o PORTEROS (ROPA.grupos, en js/config.js). La base de datos aplica la misma regla.
export const GRUPOS = ROPA.grupos;
export const grupoDe = j => (esPortero(j) ? 'PORTEROS' : 'CAMPO');
export const deGrupo = (j, grupo) => !grupo || grupo === 'TODOS' || grupo === grupoDe(j);
/** Si esa prenda le puede tocar a ese jugador. */
export const leToca = (pr, j) => deGrupo(j, pr.para);
/** «Para los porteros», «Opcional · solo porteros»... */
export const paraQuien = pr => { const g = GRUPOS[pr.para] ?? GRUPOS.TODOS; return pr.incluida ? g.para : ['Opcional', g.solo].filter(Boolean).join(' · '); };
/** La camiseta de muestra de un jugador: al portero, la suya, que no lleva dorsal en las imágenes. */
export const muestraDe = j => (esPortero(j) && TIPOS[CAMISETAS_ONCE.portero] ? CAMISETAS_ONCE.portero : TIPO_CAMISETA);

/** Qué talla lleva una prenda: la que se guardó con ella; si no, la de su tipo. */
export const parteDe = pr => pr?.parte ?? TIPOS[pr?.tipo]?.parte ?? 'unica';
export const PARTES = { superior: 'Arriba', inferior: 'Abajo', calzado: 'Pie' };
/** Por dónde va cada prenda, en orden. */
// Fases de cada prenda: Encargado, Recibido y Entregado. Antes de encargarse está «Sin encargar».
export const ESTADOS = { PEDIDA: 'Sin encargar', ENCARGADA: 'Encargado', LISTA: 'Recibido', ENTREGADA: 'Entregado' };
/** Las tres fases que se ven en las barras. Antes de encargarse, la prenda aún no está en ninguna. */
export const FASES = ['ENCARGADA', 'LISTA', 'ENTREGADA'];
export const PASOS = Object.keys(ESTADOS);
export const siguiente = e => PASOS[PASOS.indexOf(e) + 1];

export const hayRopa = () => estado.cargado && ['ropa_pedidos', 'ropa_prendas', 'ropa_tallas', 'ropa_entregas'].every(hayTabla);
export const hayIdeas = () => estado.cargado && hayTabla('club_ideas') && hayTabla('club_votos');

export const pedido = id => estado.ropa_pedidos.find(p => p.id === id);
export const prenda = id => estado.ropa_prendas.find(p => p.id === id);
export const entrega = id => estado.ropa_entregas.find(e => e.id === id);
export const abierto = p => !!p?.abierto && (!p.cierra || p.cierra >= diaISO());
const porOrden = (a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es');
export const prendasDe = pedidoId => estado.ropa_prendas.filter(p => p.pedido_id === pedidoId).sort(porOrden);

/** Los pedidos de la temporada que se ve y los de antes con algo sin entregar. Los más nuevos primero. */
export const vigentes = () => estado.ropa_pedidos.filter(p => p.temporada === estado.temporada
  || estado.ropa_entregas.some(e => e.estado !== 'ENTREGADA' && prenda(e.prenda_id)?.pedido_id === p.id))
  .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));

// ---- Tallas -----------------------------------------------------------------------
export const tallasDe = id => estado.ropa_tallas.find(t => t.jugador_id === id);
export const verCalzado = n => (n == null ? null : String(Number(n)).replace('.', ','));
/** La talla que le toca a un jugador para una parte (superior, inferior o única), según su ficha. */
export function tallaPara(jugadorId, parte) {
  const t = tallasDe(jugadorId);
  if (parte === 'unica') return 'Única';
  if (parte === 'calzado') return verCalzado(t?.calzado);
  return t?.[parte] ?? null;
}
/** La de la prenda si se eligió; si no, la de su ficha. */
export const tallaDe = e => (e.talla ? (parteDe(prenda(e.prenda_id)) === 'calzado' ? verCalzado(e.talla) : e.talla) : tallaPara(e.jugador_id, parteDe(prenda(e.prenda_id))));
/** Las partes que le faltan por rellenar: las de lo que está por encargar y las de lo que ya tiene sin talla. */
export function tallasQueFaltan(jugadorId) {
  const t = tallasDe(jugadorId), partes = new Set(estado.ropa_entregas.filter(e => e.jugador_id === jugadorId && ['PEDIDA', 'ENTREGADA'].includes(e.estado) && !e.talla)
    .map(e => parteDe(prenda(e.prenda_id))).filter(p => p && p !== 'unica'));
  return [...partes].filter(p => t?.[p] == null);
}

// ---- Entregas ---------------------------------------------------------------------
const con = e => ({ ...e, jugador: jugador(e.jugador_id), prenda: prenda(e.prenda_id) });
export const entregasDe = prendaId => estado.ropa_entregas.filter(e => e.prenda_id === prendaId).map(con)
  .sort((a, b) => PASOS.indexOf(a.estado) - PASOS.indexOf(b.estado) || suPlantilla(a, b));
/** Lo del jugador en los pedidos vigentes, en el orden de cada pedido. */
export function misEntregas(jugadorId) {
  const ps = vigentes();
  return estado.ropa_entregas.filter(e => e.jugador_id === jugadorId).map(con).filter(e => e.prenda && ps.some(p => p.id === e.prenda.pedido_id))
    .sort((a, b) => ps.findIndex(p => p.id === a.prenda.pedido_id) - ps.findIndex(p => p.id === b.prenda.pedido_id) || porOrden(a.prenda, b.prenda));
}
/** Cuántas de cada talla hay que pedir de una prenda. [[talla, unidades]] y las que no tienen talla aún. */
export function recuento(prendaId) {
  const cuenta = new Map();
  let sinTalla = 0;
  for (const e of entregasDe(prendaId)) {
    const t = tallaDe(e);
    if (!t) { sinTalla += e.cantidad; continue; }
    cuenta.set(t, (cuenta.get(t) ?? 0) + e.cantidad);
  }
  const orden = t => (TALLAS.includes(t) ? TALLAS.indexOf(t) : 50 + (parseFloat(String(t).replace(',', '.')) || 0));
  return { tallas: [...cuenta].sort((a, b) => orden(a[0]) - orden(b[0])), sinTalla, total: [...cuenta.values()].reduce((s, n) => s + n, sinTalla) };
}
/** Prendas entregadas sobre el total, de un jugador o de todos, en los pedidos vigentes. */
export function equipado(jugadorId = null) {
  const ps = new Set(vigentes().map(p => p.id));
  const es = estado.ropa_entregas.filter(e => (!jugadorId || e.jugador_id === jugadorId) && ps.has(prenda(e.prenda_id)?.pedido_id) && (jugadorId || jugador(e.jugador_id)?.activo));
  return { tiene: es.filter(e => e.estado === 'ENTREGADA').length, total: es.length };
}

// ---- Ropa ya entregada ---------------------------------------------------------------
const DE_PORTERO = new Set(Object.values(INDUMENTARIA.portero?.zonas ?? {}).flat());
/** Lo que se puede apuntar como ya entregado a un grupo: las prendas del pedido que le valen, si se añade a uno, y las del catálogo que
 *  no están entre ellas. Salen todas, para que elija el gestor; las de portero, delante para los porteros y al final para los demás.
 *  Cada una: { valor, id, tipo, nombre, parte, dorsal }. Las del catálogo aún no tienen id. */
export function paraEntregar(pedidoId = null, grupo = 'TODOS') {
  const suyas = pedidoId ? prendasDe(pedidoId).filter(p => ['TODOS', grupo].includes(p.para)) : [];
  const puesto = k => (k === 'OTRA' ? 2 : DE_PORTERO.has(k) === (grupo === 'PORTEROS') ? 0 : 1);
  return [...suyas.map(p => ({ valor: p.id, id: p.id, tipo: p.tipo, nombre: p.nombre })),
    ...Object.entries(TIPOS).filter(([k, t]) => !t.soloConvocatoria && (k === 'OTRA' || !suyas.some(p => p.tipo === k)))
      .sort(([a], [b]) => puesto(a) - puesto(b))
      .map(([k, t]) => ({ valor: k, tipo: k, nombre: t.texto, parte: t.parte ?? 'unica', dorsal: !!t.dorsal }))];
}
/** La entrega de esa prenda que el jugador ya tiene apuntada: en el pedido o, si no, la misma en otro de la temporada.
 *  Es la misma regla de registrar_ropa_entregada(), para contarlo antes de guardar. */
export function yaApuntada(jugadorId, x, temporada) {
  const suyas = estado.ropa_entregas.filter(e => e.jugador_id === jugadorId);
  const igual = p => p && p.tipo === x.tipo && pedido(p.pedido_id)?.temporada === temporada && (p.tipo !== 'OTRA' || p.nombre.trim().toLowerCase() === x.nombre.trim().toLowerCase());
  const otras = suyas.filter(e => igual(prenda(e.prenda_id)));
  return suyas.find(e => x.id && e.prenda_id === x.id) ?? otras.find(e => e.estado === 'ENTREGADA') ?? otras[0];
}

// ---- Valoraciones -------------------------------------------------------------------
export function valoracion(prendaId) {
  const notas = estado.ropa_entregas.filter(e => e.prenda_id === prendaId && e.nota).map(e => e.nota);
  return { n: notas.length, media: notas.length ? notas.reduce((s, x) => s + x, 0) / notas.length : 0 };
}
/** Las prendas de los pedidos vigentes con alguna nota, de la mejor a la peor. */
export const masValoradas = () => vigentes().flatMap(p => prendasDe(p.id)).map(p => ({ prenda: p, ...valoracion(p.id) }))
  .filter(x => x.n > 0).sort((a, b) => b.media - a.media || b.n - a.n);
export const verNota = n => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// ---- Ideas -----------------------------------------------------------------------------
export const MAX_VOTOS = 3;
export const TEMAS = { ROPA: ['Ropa', 'plantilla'], MATERIAL: ['Material', 'gol'], VESTUARIO: ['Vestuario', 'inicio'], EVENTOS: ['Planes', 'eventos'], OTRO: ['Otra cosa', 'duda'] };
export const ESTADOS_IDEA = { ABIERTA: 'Se vota', EN_MARCHA: 'En marcha', HECHA: 'Conseguida', DESCARTADA: 'Descartada' };
export const idea = id => estado.club_ideas.find(i => i.id === id);
export const votosDe = ideaId => estado.club_votos.filter(v => v.idea_id === ideaId);
/** Votos que tiene ocupados: los de ideas que aún no se han decidido (como en la base de datos). */
export const votosUsados = quien => estado.club_votos.filter(v => dueno(v) === quien && ['ABIERTA', 'EN_MARCHA'].includes(idea(v.idea_id)?.estado)).length;
export const heVotado = (ideaId, quien) => estado.club_votos.some(v => v.idea_id === ideaId && dueno(v) === quien);
const porVotos = (a, b) => votosDe(b.id).length - votosDe(a.id).length || (a.created_at ?? '').localeCompare(b.created_at ?? '');
export const ideasEn = situacion => estado.club_ideas.filter(i => i.estado === situacion).sort(porVotos);

// ---- Lo pendiente del jugador (js/pendientes.js) ------------------------------------------
export function pendientesRopa(jugadorId) {
  if (!hayRopa()) return [];
  const lista = [];
  const suya = estado.ropa_entregas.some(e => e.jugador_id === jugadorId && e.estado === 'ENTREGADA' && !e.talla);
  if ((suya || vigentes().some(abierto)) && tallasQueFaltan(jugadorId).length) lista.push({ seccion: 'cuotas', atajo: 'ropa', texto: 'Elige tus tallas', ruta: 'ropa' });
  const listas = estado.ropa_entregas.filter(e => e.jugador_id === jugadorId && e.estado === 'LISTA').length;
  if (listas) lista.push({ seccion: 'cuotas', atajo: 'ropa', texto: listas === 1 ? 'Tienes ropa para recoger' : `Tienes ${listas} prendas para recoger`, ruta: 'ropa' });
  return lista;
}

// ---- Pedido personal: lo que un jugador pide por su cuenta --------
export const hayPersonal = () => hayRopa() && ['ropa_precios', 'ropa_personales', 'ropa_personal_lineas'].every(hayTabla);
export const ESTADOS_PERSONAL = { PEDIDO: 'Sin encargar', ENCARGADO: 'Encargado', RECIBIDO: 'Recibido', ENTREGADO: 'Entregado', ANULADO: 'Anulado' };
/** Fecha en que se hizo cada fase (las pone la base de datos, también si el jugador se salta alguna). */
export const FECHAS = { ENCARGADA: 'encargada_el', LISTA: 'recibida_el', ENTREGADA: 'entregada_el' };
export const MAX_LINEAS = 12;
/** Lo que se puede pedir: todo el catálogo menos «Otra», que no dice qué es. */
export const catalogo = () => Object.keys(TIPOS).filter(k => k !== 'OTRA' && !TIPOS[k].sinPedir);
export const precioDe = tipo => { const p = estado.ropa_precios.find(x => x.tipo === tipo)?.precio; return p == null ? null : Number(p); };
export const personal = id => estado.ropa_personales.find(p => p.id === id);
export const lineasDe = id => estado.ropa_personal_lineas.filter(l => l.personal_id === id)
  .sort((a, b) => Object.keys(TIPOS).indexOf(a.tipo) - Object.keys(TIPOS).indexOf(b.tipo));
export const unidadesDe = id => lineasDe(id).reduce((s, l) => s + l.cantidad, 0);
const recientes = (a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '');
export const personalesDe = jugadorId => estado.ropa_personales.filter(p => p.jugador_id === jugadorId).sort(recientes);
/** Para los gestores: primero lo que está en marcha, luego lo entregado y al final lo anulado. */
export const personales = () => [...estado.ropa_personales].sort((a, b) =>
  Object.keys(ESTADOS_PERSONAL).indexOf(a.estado) - Object.keys(ESTADOS_PERSONAL).indexOf(b.estado) || recientes(a, b));
/** Si el cargo del pedido ya está pagado (en Cuotas). */
export const pagado = p => !!p.cuota_id && estado.cuota_pagos.some(x => x.cuota_id === p.cuota_id && x.pagado);
