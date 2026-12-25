// El entrenador eres tú: el once de quien juega, el del míster y en qué se parecen. Sin pantalla.
import { estado } from '../datos.js';
import { JUEGOS, FORMACION } from '../config.js';
import { huecos, sitioDe, DEMARCACION, colocarOnce, dorsales, estadisticas, porPlantilla, esPortero, FORMACIONES } from '../calculos.js';
import { partidosJuego, miOnce, guardarOnce } from './base.js';

const E = JUEGOS.entrenador;
export { FORMACIONES };
/** Los sitios del campo de una formación: { x, y, sitio }, con la demarcación que les toca. */
export const sitios = formacion => huecos(formacion).map(h => ({ ...h, sitio: sitioDe(h.x, h.y) }));
/** Los que se pueden elegir: los que están en el equipo, con las veces que han sido titulares. */
export function elegibles() {
  const s = new Map(estadisticas(estado, partidosJuego()).map(x => [x.jugador?.id, x])), dorsal = dorsales(estado);
  return estado.jugadores.filter(j => j.activo).sort(porPlantilla)
    .map(j => ({ id: j.id, jugador: j, dorsal: dorsal(j) ?? null, titular: s.get(j.id)?.titular ?? 0, minutos: s.get(j.id)?.minutos ?? 0 }));
}
/** El guardado, sin quien ya no esté; o uno por hacer. `puestos`: el id de cada sitio, en el orden de sitios(). */
export function once() {
  const o = miOnce(), hay = new Set(estado.jugadores.filter(j => j.activo).map(j => j.id));
  if (!o || !FORMACIONES.includes(o.formacion)) return { formacion: FORMACION, puestos: Array(11).fill(null), capitan: null, hecho: false };
  const puestos = Array.from({ length: 11 }, (_, i) => (hay.has(o.puestos?.[i]) ? o.puestos[i] : null)), capitan = puestos.includes(o.capitan) ? o.capitan : null;
  return { formacion: o.formacion, puestos, capitan, hecho: !!o.hecho && !puestos.includes(null) && !!capitan };
}
export const guardar = guardarOnce;
/** Al cambiar de dibujo, los elegidos pasan al sitio que mejor les va. */
export function cambiarFormacion(o, formacion) {
  const dentro = o.puestos.filter(Boolean).map(id => estado.jugadores.find(j => j.id === id)), hs = huecos(formacion);
  o.formacion = formacion;
  o.puestos = Array(11).fill(null);
  if (!dentro.length) return;
  colocarOnce(dentro.map(jugador => ({ jugador, pos_x: null, pos_y: null })), [formacion]).lista
    .forEach(x => { o.puestos[hs.findIndex(h => Math.abs(h.x - x.pos_x) < .2 && Math.abs(h.y - x.pos_y) < .2)] = x.jugador.id; });
}
/** Lo bien que le va un sitio a un jugador: cuanto menos, mejor. */
export function encaje(h, j) {
  const d = DEMARCACION[j.posicion_detalle];
  if ((h.posicion === 'POR') !== esPortero(j)) return 1e3;
  return j.posicion_detalle === h.sitio ? 0 : d ? 1 + Math.hypot(d[2] - h.x, d[3] - h.y) : j.posicion === h.posicion ? 20 : 60;
}

/** El once que más ha usado el míster: el portero y los diez de campo con más titularidades. `valen`: también los empatados con el último. */
export function mister() {
  const l = elegibles().filter(x => x.titular > 0).sort((a, b) => b.titular - a.titular || b.minutos - a.minutos);
  const porteros = l.filter(x => esPortero(x.jugador)), campo = l.filter(x => !esPortero(x.jugador)), diez = campo.slice(0, 10);
  const valen = new Set([...porteros.filter(x => x.titular === porteros[0].titular), ...campo.filter(x => x.titular >= (diez.at(-1)?.titular ?? 1))].map(x => x.id));
  // El capitán, el que más veces lo ha sido en las actas.
  const ids = new Set(partidosJuego().map(p => p.id)), hay = new Set(l.map(x => x.id)), veces = new Map();
  estado.participaciones.forEach(x => { if (x.capitan && ids.has(x.partido_id) && hay.has(x.jugador_id)) veces.set(x.jugador_id, (veces.get(x.jugador_id) ?? 0) + 1); });
  const tope = Math.max(0, ...veces.values()), once = [porteros[0], ...diez].filter(Boolean);
  return { once, valen, capitanes: [...veces].filter(([, n]) => n === tope).map(([id]) => id), partidos: ids.size,
    formacion: colocarOnce(once.map(x => ({ jugador: x.jugador, pos_x: null, pos_y: null }))).formacion };
}
/** { coinciden: Set, puntos, capitan, faltan: los del míster que no están, apuesta: el tuyo que menos ha sido titular } */
export function resultado(o, m = mister()) {
  const coinciden = new Set(o.puestos.filter(id => m.valen.has(id))), capitan = m.capitanes.includes(o.capitan), dentro = new Set(o.puestos);
  const mios = elegibles().filter(x => dentro.has(x.id)).sort((a, b) => a.titular - b.titular || a.minutos - b.minutos);
  return { m, coinciden, capitan, puntos: coinciden.size * E.puntos.jugador + (capitan ? E.puntos.capitan : 0),
    faltan: coinciden.size === 11 ? [] : m.once.filter(x => !dentro.has(x.id)).slice(0, 11 - coinciden.size), apuesta: mios[0] && !m.valen.has(mios[0].id) ? mios[0] : null };
}
export const notaDe = puntos => E.textos.notas.find(([n]) => puntos >= n)?.[1] ?? '';
