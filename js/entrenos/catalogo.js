// Catálogo: monta los ejercicios de serie (con su animación) a partir de js/ejercicios.js,
// que es la configuración: categorías, sesiones tipo y lista de ejercicios.
import { avanzar, sanear, dist, redondo } from './campo.js';
import { ENTRENOS, CATEGORIAS as BASE, INTENSIDAD, SESIONES, CATALOGO as DEFINICIONES } from '../ejercicios.js';
import { tono } from '../marca.js';

/** Tipos de trabajo con su color pasado al de la marca (con la marca original quedan igual). */
const CATEGORIAS = Object.fromEntries(Object.entries(BASE).map(([k, [nombre, color]]) => [k, [nombre, tono(color)]]));

export { ENTRENOS, CATEGORIAS, INTENSIDAD, SESIONES };

/**
 * `pasos`: una lista de flechas por fase. Cada flecha es [tipo, desde, hasta, ...puntos intermedios],
 * donde desde y hasta son una pieza o un punto. Las posiciones de la fase siguiente salen de las flechas.
 */
function ejercicio({ id, nombre, categoria, minutos = 15, intensidad = 3, campo = 'medio', descripcion = '', tablero, piezas = [], pasos = [[]] }) {
  const base = { id: `cat-${id}`, nombre, categoria: CATEGORIAS[categoria] ? categoria : Object.keys(CATEGORIAS)[0], minutos, intensidad, descripcion, catalogo: true };
  if (tablero) return { ...base, tablero: sanear(tablero) }; // copiado de la pizarra
  const lista = piezas.map((p, i) => ({ ...p, id: p.id ?? `m${i}` }));
  const tab = sanear({ campo, piezas: lista.map(({ x, y, ...p }) => p), fases: [{ pos: Object.fromEntries(lista.map(p => [p.id, [p.x, p.y]])) }] });
  const hacia = (a, b, d) => { const l = dist(a, b) || 1; return l < d * 2 ? a : [a[0] + (b[0] - a[0]) / l * d, a[1] + (b[1] - a[1]) / l * d].map(redondo); };
  pasos.forEach((flechas, k) => {
    const fase = tab.fases[k], futuro = { ...fase.pos };
    // Antes los desmarques: el pase va a donde llega el compañero.
    const orden = [...flechas].sort((a, b) => /pase|tiro/.test(a[0]) - /pase|tiro/.test(b[0]));
    for (const [t, desde, hasta, ...medio] of orden) {
      const a = typeof desde === 'string' ? fase.pos[desde] : desde, b = typeof hasta === 'string' ? futuro[hasta] : hasta;
      if (/carrera|conduccion/.test(t) && typeof desde === 'string') futuro[desde] = b;
      const inicio = typeof desde === 'string' && t !== 'carrera' && t !== 'conduccion' ? hacia(a, medio[0] ?? b, 3) : a;
      fase.trazos.push({ id: `t${k}${fase.trazos.length}`, t, p: [inicio, ...medio, typeof hasta === 'string' ? hacia(b, medio.at(-1) ?? a, 5.5) : b] });
    }
    if (pasos[k + 1]) tab.fases.push({ pos: avanzar(tab, k), trazos: [] });
  });
  return { ...base, tablero: tab };
}

/** Un ejercicio mal escrito en la configuración se salta, sin romper la app. */
export const CATALOGO = ENTRENOS.catalogo === false ? [] : DEFINICIONES.flatMap(d => {
  try { return [ejercicio(d)]; } catch (e) { console.warn(`Ejercicio ${d?.id} mal definido en js/ejercicios.js`, e); return []; }
});
export const delCatalogo = id => CATALOGO.find(e => e.id === id);

/** Reparte `total` minutos en proporción a `pesos`, en múltiplos de 5 si se puede. */
export function cuadrar(pesos, total) {
  if (!pesos.length) return [];
  const salto = total % 5 === 0 && total >= pesos.length * 5 ? 5 : 1, suma = pesos.reduce((a, b) => a + b, 0) || 1;
  const ideal = pesos.map(p => p / suma * total);
  const r = ideal.map(x => Math.min(120, Math.max(salto, Math.round(x / salto) * salto)));
  for (let resto = total - r.reduce((a, b) => a + b, 0), vueltas = 0; resto && vueltas < 500; vueltas++) {
    // Lo que sobra o falta lo absorbe el ejercicio más alejado de lo que le tocaba.
    const s = Math.sign(resto) * Math.min(salto, Math.abs(resto));
    const d = r.map((m, i) => (r[i] + s >= 1 && r[i] + s <= 120 ? (ideal[i] - m) * Math.sign(s) : -Infinity));
    const k = d.indexOf(Math.max(...d));
    if (d[k] === -Infinity) break;
    r[k] += s;
    resto -= s;
  }
  return r;
}
/** Ejercicios de una sesión tipo con sus minutos. */
export function montarSesion(tipo, duracion) {
  const plan = SESIONES[tipo].plan.slice(0, Math.max(1, Math.floor(duracion / 5)));
  const minutos = cuadrar(plan.map(p => p[1]), duracion);
  return plan.map(([id], i) => delCatalogo(`cat-${id}`) && { ...delCatalogo(`cat-${id}`), minutos: minutos[i] }).filter(Boolean);
}
