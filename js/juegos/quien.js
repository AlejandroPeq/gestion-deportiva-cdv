// ¿Quién es el jugador?: las reglas. Sin pantalla.
import { JUEGOS } from '../config.js';
import { plantel, azarDe, barajar, hoy, numeroDe, partidaDe, guardarPartida } from './base.js';
import { aliasCorto } from '../ui.js';

const Q = JUEGOS.quien;
/** Lo que dice cada pista de un jugador; null si no se sabe o no dice nada. */
const VALOR = {
  partidos: s => s.partidos, titular: s => s.titular, minutos: s => s.minutos, goles: s => s.goles, asistencias: s => s.asistencias || null,
  tarjetas: s => s.amarillas, edad: s => s.edad, linea: s => s.linea, puesto: s => s.puesto, dorsal: s => s.dorsal, inicial: s => aliasCorto(s.jugador)[0]?.toUpperCase() ?? null,
};
export const valorPista = (k, s) => VALOR[k]?.(s) ?? null;
export const buscado = p => plantel().find(s => s.id === p.id);

function nueva(s, dia) { return { dia, id: s.id, pistas: Object.keys(Q.pistas).filter(k => valorPista(k, s) != null), vistas: 1, intentos: [], fin: null, puntos: 0 }; }
/** La de hoy: la guardada o una nueva. Cada día toca otro, y nadie repite hasta que han salido todos. */
export function deHoy() {
  const dia = hoy(), p = partidaDe('quien', dia), l = plantel();
  if (p && (p.fin || l.some(s => s.id === p.id))) return p;
  const n = numeroDe(dia);
  return nueva(barajar(l, azarDe(`quien-${Math.floor(n / l.length)}`))[n % l.length], dia);
}
/** Otra, sin puntos. `menos`: a quién no repetir. */
export function libre(menos = []) { const l = plantel().filter(s => !menos.includes(s.id)); return { ...nueva(l[Math.floor(Math.random() * l.length)], hoy()), libre: true }; }

/** Los puntos que se llevaría ahora. */
export function enJuego(p) {
  const [alto, bajo] = Q.puntos, n = p.pistas.length;
  return n < 2 ? alto : Math.round(alto - (p.vistas - 1) * (alto - bajo) / (n - 1));
}
const guardar = p => { if (!p.libre) guardarPartida('quien', p); };
export function otraPista(p) { if (!p.fin && p.vistas < p.pistas.length) { p.vistas++; guardar(p); } }
/** Dice un nombre. Devuelve si ha acertado. */
export function decir(p, id) {
  if (p.fin || p.intentos.includes(id)) return false;
  p.intentos.push(id);
  const bien = id === p.id;
  if (bien) { p.fin = 'si'; p.puntos = enJuego(p); } else if (p.vistas < p.pistas.length) p.vistas++; else p.fin = 'no';
  guardar(p);
  return bien;
}
/** Un fallo, comparado con el que se busca: [{ clave, que: 'igual' | 'otra' | 'mas' | 'menos' }]. */
export function comparar(id, p) {
  const l = plantel(), a = l.find(s => s.id === id), b = l.find(s => s.id === p.id);
  return a && b ? Object.keys(Q.compara).map(clave => {
    const x = valorPista(clave, a), y = valorPista(clave, b);
    return { clave, que: x === y ? 'igual' : typeof y !== 'number' ? 'otra' : y > x ? 'mas' : 'menos' };
  }) : [];
}
