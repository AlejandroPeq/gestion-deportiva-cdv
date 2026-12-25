// Quién del rival se pierde nuestro partido por tarjetas (sin DOM). La RFFM no publica las resoluciones del Comité: sale de las tarjetas de
// sus actas y del Reglamento Disciplinario y Competicional (artículos 40, 41 y 54). Las reglas, en SANCION_TARJETAS; los textos, en PREVIA.
// Lo que las actas no dicen se prueba de todas las formas posibles: solo es seguro lo que sale igual en todas.
import { PREVIA, SANCION_TARJETAS as R } from '../config.js';

const S = PREVIA.sanciones, MAX_ACTAS = 3; // con más actas sin leer, las posibilidades son demasiadas: se prueban las últimas
const jota = p => `J${p.jornada}`;
export const enumerar = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l.join(''));
export const rellenar = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, k) => datos[k]);

/** Qué se dice cuando no hay ninguno seguro. */
export const sinNadie = s => rellenar(s.faltan.length ? S.nadieFaltan : S.nadie, { n: s.actas, total: s.actas + s.faltan.length });

/** Sus partidos por orden, con lo que se sabe de un jugador, en uno de los casos posibles. Devuelve { fuera: Map de partido a motivo, ciclo, choca }. */
function recorrer(orden, suyas, caso) {
  const fuera = new Map(), cola = [];
  let ciclo = [], dobles = 0, choca = false;
  const seguras = (n, motivo) => { const i = cola.findIndex(x => x.tipo === 'ROJA'); cola.splice(i < 0 ? cola.length : i, 0, ...Array.from({ length: n }, () => motivo)); };
  orden.forEach((p, i) => {
    const x = suyas.get(p.id);
    if (cola.length && (!p.sinJugar || caso.sinJugarCuenta)) {
      if (!x) fuera.set(p, cola.shift());
      else if (cola[0].tipo === 'ROJA') cola.length = 0; // ya ha vuelto: la cumplió, o no la hubo
      else { choca = true; cola.shift(); }
    }
    if (!x) { if (caso.actas.has(p) && !fuera.has(p)) ciclo.push(p); }
    else if (x.amarillas >= 2) {
      dobles++;
      if (caso.reinicia) ciclo = [];
      const n = dobles >= R.reincidencia.dobles ? R.reincidencia.partidos : R.partidosDoble;
      seguras(n, { tipo: 'DOBLE', texto: rellenar(n > 1 ? S.textos.reincide : S.textos.doble, { jornada: jota(p), n: dobles, partidos: n }) });
    } else {
      // La expulsión por una infracción técnica no se sanciona y cuenta como una amarilla (artículo 40.3). El acta no dice cuál lo es.
      const vuelve = x.roja && orden.slice(i + 1).find(q => q.acta), tecnica = vuelve && suyas.has(vuelve.id);
      if (x.roja) for (let n = 1; n <= S.rojaPartidos; n++) cola.push({ tipo: 'ROJA', n, de: p });
      if (x.amarillas === 1 || (tecnica && caso.tecnica)) ciclo.push(p);
    }
    if (ciclo.length >= R.amarillas) {
      seguras(R.partidosAmarillas, { tipo: 'AMARILLAS', texto: rellenar(S.textos.amarillas, { n: R.amarillas, jornadas: enumerar(ciclo.map(jota)) }) });
      ciclo = [];
    }
  });
  return { fuera, ciclo, choca };
}

/**
 * `partidos`: todos los de liga del rival, con `acta` (se ha leído) y `sinJugar` (dado por ganado o perdido). `nuestro`: el que se juega contra nosotros.
 * `filas`: sus jugadores en cada acta. `dia`: el de hoy, o el del partido si ya pasó.
 * Devuelve { seguros, posibles, antes, alLimite, faltan, previos, actas }; las cuatro primeras, listas de { id, texto }.
 */
export function sancionesRival({ partidos, nuestro, filas, dia }) {
  const orden = partidos.filter(p => p.fecha < nuestro.fecha && p.estado !== 'APLAZADO'), hechos = orden.filter(p => p.fecha < dia || p.estado === 'JUGADO');
  const conActa = hechos.filter(p => p.acta), faltan = hechos.filter(p => !p.acta && !p.sinJugar), previos = orden.filter(p => !hechos.includes(p) && !p.sinJugar);
  const r = { seguros: [], posibles: [], antes: [], alLimite: [], faltan, previos, actas: conActa.length };
  if (!conActa.length) return r;
  const de = new Map(), recientes = new Set(conActa.slice(-PREVIA.ultimos).map(p => p.id)), leidas = new Set(conActa.map(p => p.id));
  for (const x of filas) if (leidas.has(x.partido_liga_id)) { if (!de.has(x.rffm_jugador)) de.set(x.rffm_jugador, new Map()); de.get(x.rffm_jugador).set(x.partido_liga_id, x); }
  // Los casos que las actas no aclaran. El primero es el que sale con lo que se sabe y el reglamento tal cual.
  let casos = [{ actas: new Set(), reinicia: false, tecnica: false, sinJugarCuenta: false }];
  const abrir = f => { casos = [...casos, ...casos.map(f)]; };
  if (orden.some(p => p.sinJugar)) abrir(c => ({ ...c, sinJugarCuenta: true }));
  for (const p of faltan.slice(-MAX_ACTAS)) abrir(c => ({ ...c, actas: new Set([...c.actas, p]) }));
  abrir(c => ({ ...c, reinicia: true }));
  abrir(c => ({ ...c, tecnica: true }));

  for (const [id, suyas] of de) {
    if (![...suyas.values()].some(x => x.amarillas > 0 || x.roja)) continue;
    const todos = casos.map(c => ({ caso: c, ...recorrer([...orden, nuestro], suyas, c) })), caben = todos.filter(x => !x.choca), l = caben.length ? caben : todos;
    const base = l[0], suyo = x => x.fuera.get(nuestro), falta = l.filter(x => suyo(x) && suyo(x).tipo !== 'ROJA'), roja = l.map(suyo).find(x => x?.tipo === 'ROJA'), sigue = [...suyas.keys()].some(k => recientes.has(k));
    if (falta.length === l.length) { r.seguros.push({ id, texto: suyo(base).texto }); continue; }
    if (falta.length) {
      const porActa = falta.every(x => x.caso.actas.size) || l.some(x => !x.caso.reinicia && !x.caso.tecnica && !x.caso.sinJugarCuenta && !suyo(x));
      r.posibles.push({ id, texto: porActa && faltan.length ? rellenar(suyo(base) ? S.textos.quizaCumplida : S.textos.quizaActa, { motivo: suyo(falta[0]).texto, n: base.ciclo.length, actas: enumerar(faltan.map(jota)) }) : rellenar(S.textos.quizaCuenta, { motivo: suyo(falta[0]).texto }) });
      continue;
    }
    if (roja) { r.posibles.push({ id, texto: rellenar(roja.n === 1 ? S.textos.roja : S.textos.rojaSigue, { jornada: jota(roja.de) }) }); continue; }
    if (!sigue) continue; // hace tiempo que no va con el equipo
    const cumple = previos.map(p => [p, base.fuera.get(p)]).findLast(([, m]) => m && m.tipo !== 'ROJA');
    if (cumple) r.antes.push({ id, texto: cumple[1].texto, partido: cumple[0] });
    else if (base.ciclo.length === R.amarillas - 1) r.alLimite.push({ id, texto: enumerar(base.ciclo.map(jota)) });
  }
  return r;
}
