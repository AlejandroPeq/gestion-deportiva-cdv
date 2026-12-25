// Cara a cara: las reglas. Sin pantalla.
import { JUEGOS } from '../config.js';
import { esPortero } from '../calculos.js';
import { plantel, azarDe, barajar, hoy, partidaDe, guardarPartida } from './base.js';

const K = JUEGOS.cara;
const DISTINTOS = 3; // valores diferentes que tiene que haber en la plantilla para que una pregunta dé juego

/** Los duelos de una partida: [{ k, a, b, va, vb }]. Llevan sus números: aunque lleguen datos nuevos, la partida no cambia a medias. */
function sortear(azar) {
  const todos = plantel(), quienes = k => todos.filter(s => s[k] != null && !(K.preguntas[k].sinPorteros && esPortero(s.jugador)));
  const claves = Object.keys(K.preguntas).filter(k => new Set(quienes(k).map(s => s[k])).size >= DISTINTOS);
  const cola = [], duelos = [], veces = new Map();
  for (let i = 0; i < K.duelos && claves.length; i++) {
    if (!cola.length) cola.push(...barajar(claves, azar));
    const k = cola.shift(), l = quienes(k), meta = .75 - .6 * i / Math.max(1, K.duelos - 1); // cuánta diferencia se busca: cada vez menos
    let mejor = null;
    for (let n = 0; n < 60; n++) {
      const a = l[Math.floor(azar() * l.length)], b = l[Math.floor(azar() * l.length)];
      if (a[k] === b[k]) continue;
      const usados = (veces.get(a.id) ?? 0) + (veces.get(b.id) ?? 0), nota = Math.abs(Math.abs(a[k] - b[k]) / Math.max(a[k], b[k]) - meta) + usados * .35;
      if (!mejor || nota < mejor.nota) mejor = { nota, a, b };
    }
    if (!mejor) continue;
    const { a, b } = mejor;
    [a, b].forEach(s => veces.set(s.id, (veces.get(s.id) ?? 0) + 1));
    duelos.push({ k, a: a.id, b: b.id, va: a[k], vb: b[k] });
  }
  return duelos;
}
const nueva = (azar, dia) => ({ dia, duelos: sortear(azar), dichos: [], fin: null, puntos: 0 });
export function deHoy() { const dia = hoy(); return partidaDe('cara', dia) ?? nueva(azarDe(`cara-${dia}`), dia); }
export const libre = () => ({ ...nueva(Math.random, hoy()), libre: true });

export const ganador = d => (d.va > d.vb ? d.a : d.b);
export const aciertos = p => p.dichos.filter((id, i) => id === ganador(p.duelos[i])).length;
/** Contesta el duelo que toca. Devuelve si ha acertado. */
export function contestar(p, id) {
  const d = p.duelos[p.dichos.length];
  if (!d || p.fin) return false;
  p.dichos.push(id);
  if (p.dichos.length === p.duelos.length) { p.fin = 'si'; p.puntos = aciertos(p) * K.puntos; }
  if (!p.libre) guardarPartida('cara', p);
  return id === ganador(d);
}
export const notaDe = p => K.textos.notas.find(([n]) => aciertos(p) / p.duelos.length >= n)?.[1] ?? '';
