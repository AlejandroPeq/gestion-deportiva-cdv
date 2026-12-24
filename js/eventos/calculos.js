// Lo que se deduce de los eventos: votaciones, asistentes, cuentas y qué le falta a cada jugador.
import { estado, jugador, esTecnico } from '../datos.js';
import { temporadaDe, total, porPlantilla } from '../calculos.js';
import { HORAS_EVENTO } from '../eventos.js';
import { aFecha, diaISO, euros as sinCentimos } from '../ui.js';

export const evento = id => estado.eventos.find(e => e.id === id);
const ms = v => aFecha(v).getTime();

// ---- Situación -----------------------------------------------------------------
export const empezado = e => !!e.fecha && ms(e.fecha) <= Date.now();
export const terminado = e => !!e.fecha && ms(e.fecha) + HORAS_EVENTO * 36e5 <= Date.now();
/** Se puede responder y votar: publicado, sin empezar y dentro del plazo. */
export const abierto = e => !!e.publicado_at && !e.cancelado && !empezado(e) && (!e.limite || ms(e.limite) > Date.now());
/** Los que quedan por delante, del más cercano al más lejano; los que aún no tienen día, al final. */
export const proximos = () => estado.eventos.filter(e => !terminado(e) && !e.cancelado)
  .sort((a, b) => (a.fecha ? ms(a.fecha) : Infinity) - (b.fecha ? ms(b.fecha) : Infinity) || a.id.localeCompare(b.id));
export const anteriores = () => estado.eventos.filter(e => terminado(e) || e.cancelado)
  .sort((a, b) => (b.fecha ? ms(b.fecha) : 0) - (a.fecha ? ms(a.fecha) : 0));

// ---- Opciones y votos ------------------------------------------------------------
/** clase: 'PLAN' (menús o planes) o 'FECHA' (días). */
export const opciones = (id, clase) => estado.evento_opciones.filter(o => o.evento_id === id && o.clase === clase)
  .sort((a, b) => (clase === 'FECHA' ? ms(a.fecha) - ms(b.fecha) : a.orden - b.orden) || a.id.localeCompare(b.id));
/** La opción decidida. Con un único menú no hay votación: es ese. */
export function decidida(id, clase) {
  const os = opciones(id, clase);
  return os.find(o => o.elegida) ?? (clase === 'PLAN' && os.length === 1 ? os[0] : null);
}
export const enVotacion = (id, clase) => { const os = opciones(id, clase); return os.length > 1 && !os.some(o => o.elegida); };
/** Jugadores que han votado una opción, por orden. Los que luego han dicho que no van no cuentan. */
export const votantes = o => estado.evento_votos.filter(v => v.opcion_id === o.id && respuesta(o.evento_id, v.jugador_id)?.estado !== 'NO')
  .sort((a, b) => ms(a.votado_at) - ms(b.votado_at)).map(v => jugador(v.jugador_id)).filter(Boolean);
export const misVotos = (id, clase, yo) => opciones(id, clase).filter(o => estado.evento_votos.some(v => v.opcion_id === o.id && v.jugador_id === yo));
/** Las más votadas (varias si empatan). */
export function lideres(os) {
  const n = os.map(o => votantes(o).length), max = Math.max(0, ...n);
  return max ? os.filter((_, i) => n[i] === max) : [];
}

// ---- Asistencia ---------------------------------------------------------------------
export const respuesta = (id, jugadorId) => (esTecnico(jugadorId) ? deTecnico(id, jugadorId)
  : estado.evento_asistencia.find(a => a.evento_id === id && a.jugador_id === jugadorId) ?? null);
/** Alguien del cuerpo técnico, si va: solo se apunta quien va, así que no hay «quizá» ni «no». */
function deTecnico(id, quien) {
  const i = evento(id) && otros(evento(id)).find(x => `t${x.tecnico_id}` === quien);
  return i ? { ...i, estado: 'VOY', acompanantes: 0 } : null;
}
/** Plantilla repartida por respuesta. Quien ya no está en la plantilla solo sale si respondió. */
export function asistentes(id) {
  const todas = estado.evento_asistencia.filter(a => a.evento_id === id).map(a => ({ ...a, jugador: jugador(a.jugador_id) })).filter(a => a.jugador)
    .sort((a, b) => ms(a.respondido_at) - ms(b.respondido_at));
  const con = new Set(todas.map(a => a.jugador_id));
  return {
    van: todas.filter(a => a.estado === 'VOY'), dudan: todas.filter(a => a.estado === 'DUDA'), faltan: todas.filter(a => a.estado === 'NO'),
    sinResponder: estado.jugadores.filter(j => j.activo && !con.has(j.id)).sort(porPlantilla),
  };
}
/** Quien va sin ser jugador: { id, cargo, persona, paga, pagado, platos… }. `sinFicha`: aún no tiene registro propio. */
const conPersona = i => ({ ...i, persona: (i.tecnico_id != null && estado.cuerpo_tecnico.find(m => m.id === i.tecnico_id)) || { nombre: i.nombre || 'Acompañante' } });
const porLlegada = (a, b) => ms(a.created_at) - ms(b.created_at) || a.id.localeCompare(b.id);
/** Los que trae un jugador. Siempre tantos como ha dicho, tengan ya registro o no. */
export function acompanantes(a) {
  const suyos = estado.evento_invitados.filter(i => i.evento_id === a.evento_id && i.de_jugador === a.jugador_id).sort(porLlegada);
  return Array.from({ length: a.estado === 'VOY' ? a.acompanantes : 0 }, (_, n) => conPersona(suyos[n]
    ?? { id: `${a.jugador_id}+${n}`, sinFicha: true, evento_id: a.evento_id, cargo: 'ACOMPANANTE', de_jugador: a.jugador_id, paga: true, pagado: a.pagado }));
}
/** Cuerpo técnico, dirección y demás. En los eventos más antiguos, el cuerpo técnico está en el propio evento. */
export const otros = e => [
  ...(e.tecnicos ?? []).filter(id => !estado.evento_invitados.some(i => i.evento_id === e.id && i.tecnico_id === id)).map(id => ({ id: `t${id}`, sinFicha: true, cargo: 'TECNICO', tecnico_id: id, paga: true })),
  ...estado.evento_invitados.filter(i => i.evento_id === e.id && !i.de_jugador).sort(porLlegada),
].map(conPersona);
export const invitados = e => [...asistentes(e.id).van.flatMap(acompanantes), ...otros(e)];
/** Cuánta gente va, con todos los que no son jugadores. */
export const personas = e => asistentes(e.id).van.length + invitados(e).length;

// ---- Platos -----------------------------------------------------------------------------
/** Grupos en los que cada uno pide el suyo. */
export const porElegir = o => (o?.platos ?? []).filter(g => g.elegir && g.platos.length > 1);
export const pedidoCompleto = (o, platos) => porElegir(o).every(g => g.platos.includes(platos?.[g.grupo]));
/** Para el restaurante: cuántos de cada plato, y quién no ha elegido todavía. */
export function pedido(e) {
  const o = decidida(e.id, 'PLAN');
  const van = [...asistentes(e.id).van, ...invitados(e).filter(i => !i.sinFicha).map(i => ({ ...i, jugador: i.persona }))];
  return {
    grupos: porElegir(o).map(g => ({ grupo: g.grupo, platos: g.platos.map(p => [p, van.filter(a => a.platos?.[g.grupo] === p).length]) })),
    sinPedir: van.filter(a => !pedidoCompleto(o, a.platos)),
  };
}
/** Cuántos de los que van no han elegido todavía, tengan ya registro propio o no. */
export const sinElegir = e => pedido(e).sinPedir.length + invitados(e).filter(i => i.sinFicha).length;

const conCentimos = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
/** 30 € o 24,50 €: los céntimos, siempre con dos cifras. */
export const euros = n => (Number.isInteger(Number(n)) ? sinCentimos(n) : conCentimos.format(n));

// ---- Dinero ---------------------------------------------------------------------------------
/** Lo que sale por cabeza. Sin decidir el menú, el precio va de `desde` a `hasta`. */
export function cuenta(e) {
  const o = decidida(e.id, 'PLAN'), n = personas(e), gratis = invitados(e).filter(i => !i.paga).length, pagan = n - gratis, bote = Number(e.bote) || 0;
  const precio = o?.precio ?? e.precio;
  if (precio == null) {
    const ps = opciones(e.id, 'PLAN').map(x => x.precio).filter(p => p != null).map(Number);
    return { precio: null, n, bote, desde: ps.length ? Math.min(...ps) : null, hasta: ps.length ? Math.max(...ps) : null };
  }
  const todo = Number(precio) * n;
  // Hacia arriba en céntimos, para que no falte dinero al juntarlo.
  const cada = pagan ? Math.ceil(Math.max(0, todo - bote) / pagan * 100 - 1e-6) / 100 : Number(precio);
  return { precio: Number(precio), n, gratis, bote, todo, cada };
}
/** Multas cobradas esta temporada que no se han gastado ya en otro evento. */
export function boteLibre(e) {
  const t = temporadaDe(diaISO(e?.fecha ? aFecha(e.fecha) : new Date()));
  const cobrado = total(estado.sanciones.filter(s => s.pagada && temporadaDe(s.fecha) === t));
  const gastado = estado.eventos.filter(x => x.id !== e?.id && !x.cancelado && temporadaDe(diaISO(aFecha(x.fecha ?? x.created_at))) === t)
    .reduce((s, x) => s + Number(x.bote), 0);
  return Math.max(0, cobrado - gastado);
}

// ---- Sitio -----------------------------------------------------------------------------------
/** La dirección, si se puede leer: un enlace o unas coordenadas solo sirven para la ruta. */
export const legible = d => (d && !/^\s*(https?:|-?\d+\.\d+\s*,)/i.test(d) ? d : '');
/** El del menú o plan decidido y, si no tiene, el del evento. */
export function sitio(e) {
  const o = decidida(e.id, 'PLAN');
  return o?.lugar || o?.direccion ? { lugar: o.lugar, direccion: o.direccion } : { lugar: e.lugar, direccion: e.direccion };
}

// ---- Qué le falta a un jugador -------------------------------------------------------------------
/** 'responder', 'votar', 'platos' o null. La misma regla que falta_evento() en supabase/1_base_de_datos.sql. */
export function falta(e, yo) {
  if (!yo || !e.publicado_at || e.cancelado || empezado(e) || !(esTecnico(yo) || jugador(yo)?.activo)) return null;
  const a = respuesta(e.id, yo), si = abierto(e);
  if (esTecnico(yo)) return a && !e.platos_cerrados && !pedidoCompleto(decidida(e.id, 'PLAN'), a.platos) ? 'platos' : null; // no vota, ni se le pide que conteste
  if (!a) return si ? 'responder' : null;
  if (a.estado === 'NO') return null;
  if (si && ['FECHA', 'PLAN'].some(c => enVotacion(e.id, c) && !misVotos(e.id, c, yo).length)) return 'votar';
  if (a.estado === 'VOY' && !e.platos_cerrados && !pedidoCompleto(decidida(e.id, 'PLAN'), a.platos)) return 'platos';
  return null;
}
/** Todo lo que le queda en un evento, para la ventana de pendientes: se puede votar sin haber dicho aún si se va. */
export function faltas(e, yo) {
  const f = falta(e, yo);
  if (!f) return [];
  if (f === 'platos') return ['Elige tus platos'];
  const vota = c => enVotacion(e.id, c) && !misVotos(e.id, c, yo).length;
  return [f === 'responder' && 'Di si vas', vota('FECHA') && 'Vota el día', vota('PLAN') && 'Vota el menú o plan'].filter(Boolean);
}
export const PENDIENTE = { responder: 'Di si vas', votar: 'Te falta votar', platos: 'Elige tus platos' };
