// El entrenador eres tú: el once de quien juega, a medias o guardado, y los sitios del campo. Sin pantalla.
// Los aciertos y los puntos los cuenta la base de datos (once_puntos, en supabase/1_base_de_datos.sql).
import { estado } from '../datos.js';
import { JUEGOS, FORMACION } from '../config.js';
import { huecos, sitioDe, DEMARCACION, colocarOnce, dorsales, porPlantilla, esPortero, FORMACIONES } from '../calculos.js';
import { miOnce, guardarOnce } from './base.js';

const E = JUEGOS.entrenador;
export { FORMACIONES };
/** Los sitios del campo de una formación: { x, y, sitio }, con la demarcación que les toca. */
export const sitios = formacion => huecos(formacion).map(h => ({ ...h, sitio: sitioDe(h.x, h.y) }));
/** Todos los jugadores que pueden salir en un once, también los que ya no están: { id, jugador, dorsal }. */
export function todos() { const dorsal = dorsales(estado); return new Map(estado.jugadores.map(j => [j.id, { id: j.id, jugador: j, dorsal: dorsal(j) ?? null }])); }
/** Los que se pueden elegir: los que están en el equipo. */
export const elegibles = () => { const t = todos(); return estado.jugadores.filter(j => j.activo).sort(porPlantilla).map(j => t.get(j.id)); };
/** Con el que se empieza: el guardado, el que se dejó a medias o uno por hacer, sin quien ya no esté. `puestos`: el id de cada sitio, en el orden de sitios(). */
export function once(guardado) {
  const o = guardado ?? miOnce(), hay = new Set(estado.jugadores.filter(j => j.activo).map(j => j.id));
  if (!o || !FORMACIONES.includes(o.formacion)) return { formacion: FORMACION, puestos: Array(11).fill(null), capitan: null };
  const puestos = Array.from({ length: 11 }, (_, i) => (hay.has(o.puestos?.[i]) ? o.puestos[i] : null));
  return { formacion: o.formacion, puestos, capitan: puestos.includes(o.capitan) ? o.capitan : null };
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
/** Un once apostado, sobre el campo: [{ id, jugador, dorsal, x, y, capitan }]. */
export function colocado(o) {
  const l = todos();
  return sitios(o.formacion).map((h, i) => l.has(o.puestos[i]) && { ...l.get(o.puestos[i]), x: h.x, y: h.y, capitan: o.capitan === o.puestos[i] }).filter(Boolean);
}
/** El del míster en ese partido, como en su ficha: donde los puso o, si no se sabe, según la posición de cada uno. */
export function delMister({ partido_id: id, once: ids, capitan }) {
  const l = todos(), suyo = new Map(estado.participaciones.filter(x => x.partido_id === id).map(x => [x.jugador_id, x]));
  return colocarOnce(ids.filter(x => l.has(x)).map(x => ({ jugador: l.get(x).jugador, pos_x: suyo.get(x)?.pos_x ?? null, pos_y: suyo.get(x)?.pos_y ?? null }))).lista
    .map(x => ({ ...l.get(x.jugador.id), x: Number(x.pos_x), y: Number(x.pos_y), capitan: x.jugador.id === capitan }));
}
export const notaDe = puntos => E.textos.notas.find(([n]) => puntos >= n)?.[1] ?? '';
