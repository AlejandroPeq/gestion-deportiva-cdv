// Lo que ha pasado en un partido, contado: el minuto a minuto de quien lo sigue y la crónica de Resumen. Sin nada de pantalla.
// Mientras se juega sale de lo que apuntan los gestores. Con el acta de la RFFM, los goles y los cambios son los del acta,
// y las asistencias y el minuto de las tarjetas, los apuntados.
import { DIRECTO } from '../config.js';
import { estado, jugador } from '../datos.js';
import { participacionesDe, expulsado } from '../calculos.js';
import { alias } from '../ui.js';
import { nombreEquipo } from '../vistas/comunes.js';
import { directoDe, sucesosDe, marcador, textoMinuto, fase } from '../directo.js';

const NUESTROS = ['goles', 'propia'], GOLES = [...NUESTROS, 'gol_rival'];
const poner = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? '');
const nombre = id => alias(jugador(id));
/** «Ruiz, Mora y Díaz» */
const enumerar = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
const conActa = id => participacionesDe(estado, id).some(x => x.origen === 'RFFM');

/** Lo del acta con la misma forma que un suceso. Sin acta, null. */
function delActa(id, apuntado) {
  if (!conActa(id)) return null;
  const xs = participacionesDe(estado, id), parte = m => (m > DIRECTO.parte ? 2 : 1);
  const goles = (estado.goles_partido ?? []).filter(g => g.partido_id === id).map(g => ({
    id: g.id, tipo: !g.a_favor ? 'gol_rival' : g.tipo === 'PROPIA' ? 'propia' : 'goles', parte: parte(g.minuto), minuto: g.minuto, orden: g.orden, jugador_id: g.jugador_id, penalti: g.tipo === 'PENALTI' }));
  // Quien entra y quien sale en el mismo minuto son un cambio.
  const salen = xs.filter(x => x.minuto_salida != null && !expulsado(x)), cambios = xs.filter(x => x.minuto_entrada > 0 && !x.titular).sort((a, b) => a.minuto_entrada - b.minuto_entrada).map(x => {
    const i = salen.findIndex(y => y.minuto_salida === x.minuto_entrada && y.jugador_id !== x.jugador_id), [s] = i < 0 ? [] : salen.splice(i, 1);
    return { id: `c${x.jugador_id}`, tipo: 'cambio', parte: parte(x.minuto_entrada), minuto: x.minuto_entrada, jugador_id: s?.jugador_id ?? null, otro_id: x.jugador_id };
  });
  // El acta no trae el minuto de las tarjetas: vale el apuntado, si coincide con ella.
  const tarjetas = xs.flatMap(x => {
    const suyas = t => apuntado.filter(s => s.tipo === t && s.jugador_id === x.jugador_id);
    const vacia = (t, i) => ({ id: `${t}${i}${x.jugador_id}`, tipo: t, parte: null, minuto: null, jugador_id: x.jugador_id });
    return [...Array.from({ length: x.amarillas ?? 0 }, (_, i) => suyas('amarillas')[i] ?? vacia('amarillas', i)), ...(x.roja ? [suyas('roja')[0] ?? vacia('roja', 0)] : [])];
  });
  const deMano = apuntado.filter(s => !GOLES.includes(s.tipo) && !['cambio', 'amarillas', 'roja'].includes(s.tipo));
  return [...goles, ...cambios, ...tarjetas, ...deMano].sort((a, b) => (a.minuto == null) - (b.minuto == null) || (a.parte ?? 1) - (b.parte ?? 1) || a.minuto - b.minuto || (a.orden ?? 0) - (b.orden ?? 0));
}

/**
 * Los momentos de un partido, por orden: [{ clave, tipo, minuto, cuando ("34′"), texto, detalle, gol, nuestro, marcador ([nosotros, ellos], en los goles), menor, suceso }].
 * Con `hitos`, también el comienzo, el descanso y el final. La asistencia va dentro de su gol si se apuntó a la vez; con `sueltas`, no.
 */
export function momentos(p, { hitos = false, sueltas = false } = {}) {
  const d = directoDe(p.id), ss = delActa(p.id, sucesosDe(p.id)) ?? sucesosDe(p.id), rival = nombreEquipo(p.rival);
  const usadas = new Set(), amarillas = new Map(), van = [0, 0];
  const asistencia = g => {
    if (sueltas || g.tipo !== 'goles') return null;
    const a = ss.filter(s => s.tipo === 'asistencias' && !usadas.has(s.id) && s.minuto != null && g.minuto != null && s.jugador_id !== g.jugador_id && Math.abs(s.minuto - g.minuto) <= 2).sort((x, y) => Math.abs(x.minuto - g.minuto) - Math.abs(y.minuto - g.minuto))[0];
    if (a) usadas.add(a.id);
    return a?.jugador_id ?? null;
  };
  const conPase = new Map(ss.filter(s => s.tipo === 'goles').map(s => [s.id, asistencia(s)]));
  const lista = ss.filter(s => !usadas.has(s.id)).map(s => {
    let tipo = s.tipo;
    if (tipo === 'amarillas') { amarillas.set(s.jugador_id, (amarillas.get(s.jugador_id) ?? 0) + 1); if (amarillas.get(s.jugador_id) === 2) tipo = 'segunda'; }
    const gol = GOLES.includes(tipo), nuestro = NUESTROS.includes(tipo);
    if (gol) van[nuestro ? 0 : 1]++;
    const c = DIRECTO.sucesos[tipo], pase = conPase.get(s.id), datos = { j: s.jugador_id && nombre(s.jugador_id), o: pase ? nombre(pase) : s.otro_id && nombre(s.otro_id), rival };
    const detalle = [s.penalti && 'De penalti', c.detalle && (tipo === 'goles' ? pase : tipo !== 'cambio' || s.jugador_id) && poner(c.detalle, datos)].filter(Boolean).join(' · ');
    return { clave: s.id, tipo, parte: s.parte, minuto: s.minuto, cuando: textoMinuto(s, d), texto: poner(c.texto, datos), detalle, gol, nuestro, marcador: gol ? [...van] : null, menor: !!c.menor, suceso: s };
  });
  if (!hitos || !d) return lista;
  // Los hitos cierran o abren su parte; lo que no tiene minuto va detrás de todo.
  const h = Object.entries(DIRECTO.textos.hitos).filter(([k]) => d[k]).map(([k, texto]) => ({ clave: k, tipo: 'hito', hito: k, cuando: '', texto, parte: k.endsWith('1') ? 1 : 2 }));
  const de = (k, n) => h.filter(x => x.hito === k).concat(n ?? []);
  return [...de('inicio_1'), ...lista.filter(m => m.minuto != null && m.parte !== 2), ...de('fin_1'), ...de('inicio_2'), ...lista.filter(m => m.minuto != null && m.parte === 2), ...de('fin_2'), ...lista.filter(m => m.minuto == null)];
}

/** Nuestros goleadores y los minutos del rival: { nuestros: ["Ruiz 12′, 40′"], suyos: ["23′"] }. */
export function goleadores(p) {
  const goles = momentos(p).filter(m => m.gol), quienes = new Map();
  for (const m of goles.filter(x => x.nuestro)) { const q = m.tipo === 'propia' ? 'En propia' : nombre(m.suceso.jugador_id); quienes.set(q, [...(quienes.get(q) ?? []), m.cuando]); }
  return { nuestros: [...quienes].map(([q, ms]) => [q, ms.filter(Boolean).join(', ')].filter(Boolean).join(' ')), suyos: goles.filter(m => !m.nuestro).map(m => m.cuando).filter(Boolean) };
}

/**
 * La crónica de un partido terminado: { frase, momentos } con los goles, cambios y tarjetas que tienen minuto; null si no hay nada que contar.
 * La frase no dice más de lo que se sabe: si los goles con minuto no suman el resultado, solo cuenta el resultado.
 */
export function cronica(p) {
  const jugado = p.estado === 'JUGADO';
  if (!jugado && fase(p.id) !== 'FINAL') return null;
  const [f, c] = jugado ? [p.goles_favor, p.goles_contra] : marcador(p.id), todos = momentos(p).filter(m => !m.menor), goles = todos.filter(m => m.gol && m.minuto != null);
  const completos = goles.length === f + c && goles.filter(m => m.nuestro).length === f, C = DIRECTO.cronica;
  const dif = completos ? goles.map(m => m.marcador[0] - m.marcador[1]) : [], detras = dif.some(n => n < 0), delante = dif.some(n => n > 0);
  const decide = completos && f === c + 1 && goles.at(-1).nuestro && goles.at(-1).tipo === 'goles' && goles.at(-1).minuto >= C.agonicoDesde ? goles.at(-1) : null;
  const cual = f > c ? (decide ? 'agonico' : detras ? 'remontada' : 'victoria') : f === c ? (detras ? 'igualada' : delante ? 'escapado' : 'empate') : delante ? 'remontados' : 'derrota';
  const frase = [poner(C[cual], { m: `${Math.max(f, c)}-${Math.min(f, c)}`, n: f, j: decide && nombre(decide.suceso.jugador_id), t: decide?.cuando })];
  const autores = participacionesDe(estado, p.id).filter(x => x.goles > 0 && jugador(x.jugador_id)).sort((a, b) => b.goles - a.goles).map(x => `${nombre(x.jugador_id)}${x.goles > 1 ? ` (${x.goles})` : ''}`);
  if (autores.length && !(decide && f === 1)) frase.push(poner(C.goles, { g: enumerar(autores) }));
  if (c === 0) frase.push(C.porteria);
  return { frase: frase.join(' '), momentos: todos.filter(m => m.minuto != null) };
}
