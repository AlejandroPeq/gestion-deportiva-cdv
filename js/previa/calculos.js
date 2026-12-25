// Qué se sabe de un rival (sin DOM). Se ajusta en PREVIA (js/config.js).
// Sus partidos se ponen con la misma forma que los nuestros, vistos desde su lado: así valen las cuentas de Inteligencia deportiva.
// Regla de todo el fichero: sin partidos bastantes, o si la diferencia es pequeña, no se saca ninguna conclusión.
import { PREVIA as P, INTELIGENCIA as I } from '../config.js';
import { config } from '../datos.js';
import { deLiga, jugados, expulsado, porFecha } from '../calculos.js';
import { capitalizar, tablaLiga } from '../vistas/comunes.js';
import { diaISO, aFecha, plural } from '../ui.js';
import { decimal } from '../insights.js';
import { partidosGrupo, nuestros, facetas, balanceFacetas, cronicas, porTramos, marcador, identidad, decidirGoles, sumar } from '../inteligencia/calculos.js';
import { detalle, planteamiento } from './detalle.js';
import { sancionesRival } from './sanciones.js';

/** 'DE LA FUENTE PEREZ, JUAN CARLOS' -> 'Juan de la Fuente'. `largo`: con los dos apellidos. */
export function nombreCorto(nombre, largo = false) {
  const [apellidos, propio] = nombre.split(',').map(t => t.trim());
  if (!propio) return capitalizar(nombre);
  const palabras = apellidos.split(/\s+/), fin = palabras.findIndex(p => !/^(de|del|la|las|los|y|san|el|al|ben|ait)$/i.test(p));
  return capitalizar(`${propio.split(/\s+/)[0]} ${largo || fin < 0 ? apellidos : palabras.slice(0, fin + 1).join(' ')}`);
}

/** Sus partidos de liga, vistos desde su lado. Los ya jugados llevan estado JUGADO. */
function suyos(e, k) {
  return partidosGrupo(e).filter(p => p.fecha && (p.rffm_local === k || p.rffm_visitante === k)).map(p => {
    const casa = p.rffm_local === k;
    return { id: p.id, temporada: p.temporada, competicion: 'LIGA', jornada: p.jornada, fecha: p.fecha, estado: p.hecho ? 'JUGADO' : 'PROGRAMADO', local_visitante: casa ? 'LOCAL' : 'VISITANTE',
      rival: casa ? p.visitante : p.local, rffm_rival: casa ? p.rffm_visitante : p.rffm_local, goles_favor: casa ? p.goles_local : p.goles_visitante, goles_contra: casa ? p.goles_visitante : p.goles_local };
  }).sort(porFecha);
}

/** Sus jugadores, con lo que han hecho en los partidos con acta. `recientes`: los ids de los últimos. */
function plantilla(filas, ps, recientes) {
  const orden = new Map(ps.map((p, i) => [p.id, i])), de = new Map();
  for (const x of filas) if (orden.has(x.partido_liga_id)) de.set(x.rffm_jugador, [...(de.get(x.rffm_jugador) ?? []), x]);
  const lista = [...de].map(([id, xs]) => {
    xs.sort((a, b) => orden.get(a.partido_liga_id) - orden.get(b.partido_liga_id));
    const juega = xs.filter(x => x.titular || x.minutos > 0), suma = c => sumar(xs, x => x[c]);
    return { id, completo: xs.at(-1).nombre, nombre: nombreCorto(xs.at(-1).nombre), dorsal: xs.findLast(x => x.titular && x.dorsal != null)?.dorsal ?? xs.at(-1).dorsal, portero: xs.some(x => x.portero),
      partidos: juega.length, titular: xs.filter(x => x.titular).length, minutos: suma('minutos'), ultimos: xs.filter(x => x.titular && recientes.has(x.partido_liga_id)).length,
      goles: suma('goles'), penaltis: suma('goles_penalti'), marca: sumar(xs.filter(x => recientes.has(x.partido_liga_id)), x => x.goles),
      amarillas: sumar(xs, x => (x.amarillas === 1 ? 1 : 0)), rojas: xs.filter(expulsado).length };
  });
  // Dos que se quedan con el mismo nombre corto, con los dos apellidos.
  const veces = new Map();
  lista.forEach(x => veces.set(x.nombre, (veces.get(x.nombre) ?? 0) + 1));
  lista.forEach(x => { if (veces.get(x.nombre) > 1) x.nombre = nombreCorto(x.completo, true); });
  return lista;
}
/** El portero y los diez que más salen de inicio en los últimos partidos; a igualdad, los de más minutos. */
function habituales(gente) {
  const mas = (a, b) => b.ultimos - a.ultimos || b.titular - a.titular || b.minutos - a.minutos, salen = gente.filter(x => x.ultimos > 0).sort(mas);
  return [...salen.filter(x => x.portero).slice(0, 1), ...salen.filter(x => !x.portero).slice(0, 10)];
}
/** Quién se pierde nuestro partido por tarjetas, y quién está cerca (js/previa/sanciones.js). Cada uno, con su jugador. */
function tarjetas(gente, filas, todos, leidas, tabla, p, dia) {
  const nuestro = todos.find(x => x.rffm_rival === config()?.rffm_equipo && x.jornada === p.jornada), hoy = diaISO(), de = new Map(gente.map(j => [j.id, j]));
  if (!nuestro) return null;
  // Contra un equipo retirado no hay partido, aunque la RFFM le ponga resultado.
  const partidos = todos.map(x => ({ ...x, acta: leidas.has(x.id), sinJugar: !leidas.has(x.id) && !tabla.some(f => f.rffm_equipo === x.rffm_rival) }));
  const r = sancionesRival({ partidos, nuestro, filas, dia: hoy < dia ? hoy : dia }), con = l => l.map(x => ({ ...x, jugador: de.get(x.id) })).sort((x, y) => y.jugador.titular - x.jugador.titular);
  return { ...r, seguros: con(r.seguros), posibles: con(r.posibles), antes: con(r.antes), alLimite: con(r.alLimite) };
}

/** El tramo que de verdad destaca: el único máximo, y por encima de lo que daría el azar (PREVIA.desvios). */
function destaca(tramos, lado) {
  const total = sumar(tramos, x => x[lado]), n = tramos.length, max = Math.max(...tramos.map(x => x[lado])), l = tramos.filter(x => x[lado] === max);
  if (total < I.golesMinimos || l.length > 1 || max < total / n + P.desvios * Math.sqrt(total * (n - 1)) / n) return null;
  return { ...l[0], n: max, total };
}
const PARTES = { cero: 'Sin encajar', seco: 'Sin marcar' };
/** '2,1 goles por partido. La media del grupo es 1,9.' */
const detalleDe = f => (PARTES[f.k] ? `${PARTES[f.k]} en el ${decimal(f.valor, 0)}\u00a0% de sus partidos. La media del grupo es el ${decimal(f.media, 0)}\u00a0%.` : `${decimal(f.valor)} ${f.unidad}. La media del grupo es ${decimal(f.media)}.`);
const FAMILIA = { cero: 'defensa', seco: 'ataque' }; // dicen casi lo mismo: solo salen si no sale la principal

/** Qué pedirle al equipo según el tramo en que destaca: al empezar, al volver del descanso, al final o en otro momento. */
const CUANDO = t => (t.desde === 1 ? 'Inicio' : t.desde === 46 ? 'Descanso' : t.hasta >= 90 ? 'Final' : 'Tramo');
/** Las facetas que dicen algo para plantear el partido: [si es de los mejores, si es de los peores]. */
const PLAN = { ataque: ['junta'], defensa: ['paciencia', 'ataca'], igualados: ['cierra', 'aguanta'] };

/**
 * Lo que se le puede atacar y lo que hay que vigilar: { dano, cuidado }, cada uno [{ titulo, detalle, cifra, peso }], y `hechos`, todo lo
 * que se sostiene, para el planteamiento (`plan`: su clave en PREVIA.plan).
 */
function claves({ fs, juegaEnCasa, arriba, cs, tramos, m, goleadores, goles, expulsiones, nuestrosTramos }) {
  const dano = [], cuidado = [], V = P.ventaja;
  const vale = f => !{ casa: !juegaEnCasa, fuera: juegaEnCasa, alta: !arriba, resto: arriba }[f.k];
  const { fuertes, flojas, medias } = balanceFacetas(fs.filter(vale)), dichas = new Set();
  for (const [l, lista, i] of [[cuidado, fuertes, 0], [dano, flojas, 1]]) {
    for (const f of lista) {
      dichas.add(f.k);
      if (lista.some(x => x.k === FAMILIA[f.k])) continue;
      l.push({ titulo: P.facetas[f.k][i], cifra: `${f.puesto}.º`, detalle: detalleDe(f), peso: Math.abs(f.parte - .5) * 2, plan: PLAN[f.k]?.[i], porque: `${f.texto}: ${detalleDe(f)}` });
    }
  }
  if (cs.length >= I.muestra) {
    for (const [l, lado, verbo, otro, nosotros] of [[dano, 'contra', 'encaja', 'favor', 'marcamos'], [cuidado, 'favor', 'marca', 'contra', 'encajamos']]) {
      const t = destaca(tramos.tramos, lado), suyo = nuestrosTramos && destaca(nuestrosTramos.tramos, otro), va = decidirGoles(tramos[lado]), total = tramos[lado][0] + tramos[lado][1];
      if (t) l.push({ titulo: `Cuando más ${verbo}, del ${t.desde} al ${t.hasta}`, cifra: `${t.n}`, detalle: `De los ${t.total} goles que ${verbo} con minuto conocido.${suyo?.hasta === t.hasta ? ` También es cuando más ${nosotros} nosotros.` : ''}`, peso: .95, plan: `${verbo}${CUANDO(t)}`, nombre: `del ${t.desde} al ${t.hasta}`, porque: `${verbo === 'marca' ? 'Marca' : 'Encaja'} ${t.n} de sus ${t.total} goles del ${t.desde} al ${t.hasta}.` });
      else if (va && total >= I.golesMinimos * 2) l.push({ titulo: `${verbo === 'marca' ? 'Marca' : 'Encaja'} más en la ${va > 0 ? 'primera' : 'segunda'} parte`, cifra: `${tramos[lado][va > 0 ? 0 : 1]}`, detalle: `De los ${total} goles que ${verbo} con minuto conocido.`, peso: .7 });
    }
    const { primero: a, segundo: b } = m, puntos = x => `${plural(Math.round(x.puntos * x.n), 'punto')} de ${x.n * 3} posibles`;
    if (a.n >= V.partidos && a.puntos >= V.seguro) cuidado.push({ titulo: 'Si marca primero, no lo suelta', cifra: `${a.v}/${a.n}`, detalle: `Ganó ${a.v} de los ${a.n} partidos en los que se adelantó.`, peso: .85, plan: 'noEncajar' });
    if (a.n >= V.partidos && a.puntos <= V.escapa) dano.push({ titulo: 'Se le escapan las ventajas', cifra: `${a.v}/${a.n}`, detalle: `Marcó primero en ${a.n} partidos y sacó ${puntos(a)}.`, peso: .8, plan: 'insiste' });
    if (b.n >= V.partidos && b.puntos <= V.hundido) dano.push({ titulo: 'Si encaja primero, no se levanta', cifra: `${b.d}/${b.n}`, detalle: `Perdió ${b.d} de los ${b.n} partidos en los que encajó antes.`, peso: .97, plan: 'primerGol' });
    if (b.n >= V.partidos && b.puntos >= V.remonta) cuidado.push({ titulo: 'Sabe darle la vuelta', cifra: `${b.v + b.e}/${b.n}`, detalle: `Encajó primero en ${b.n} partidos y aun así sacó ${puntos(b)}.`, peso: .85, plan: 'noRelajarse' });
  }
  const [g] = goleadores;
  if (g && g.goles >= P.goleador.goles && g.goles / goles >= P.goleador.parte) cuidado.push({ titulo: `Su goleador, ${g.nombre}`, cifra: `${g.goles}`, detalle: `De los ${goles} goles de su equipo${g.dorsal != null ? `. Suele llevar el ${g.dorsal}` : ''}.`, peso: .92, plan: 'goleador', nombre: g.nombre, porque: `Marca ${g.goles} de los ${goles} goles de su equipo${g.dorsal != null ? ` y suele llevar el ${g.dorsal}` : ''}.` });
  if (expulsiones >= P.expulsiones) dano.push({ titulo: 'Ve muchas rojas', cifra: `${expulsiones}`, detalle: 'Partidos en los que vio alguna roja.', peso: .75, plan: 'calma', porque: `Vio alguna roja en ${expulsiones} partidos.` });
  const hechos = [...dano, ...cuidado];
  const top = (l, k) => {
    l.sort((x, y) => y.peso - x.peso);
    // Si hay pocas, lo que no llega a debilidad ni a fortaleza pero se acerca: con el nombre de la faceta y diciendo dónde está.
    const cerca = medias.filter(f => (k === 'dano' ? f.puesto > (f.de + 1) / 2 : f.puesto < (f.de + 1) / 2) && !dichas.has(FAMILIA[f.k]) && !medias.some(x => x.k === FAMILIA[f.k])).sort((a, b) => (k === 'dano' ? a.parte - b.parte : b.parte - a.parte));
    for (const f of cerca.slice(0, Math.max(0, P.relleno - l.length))) l.push({ titulo: f.texto, cifra: `${f.puesto}.º`, detalle: `${P.mitad[k]}. ${detalleDe(f)}`, peso: 0 });
    return l.slice(0, P.claves);
  };
  return { dano: top(dano, 'dano'), cuidado: top(cuidado, 'cuidado'), hechos };
}

/** Todo lo que se sabe del rival de `p`. `actas`: lo que da actasDe() (js/previa/datos.js), o null si no se han podido leer. */
export function analizar(e, p, actas) {
  const k = p.rffm_rival, dia = diaISO(aFecha(p.fecha)), tabla = tablaLiga(e, config()), ficha = tabla.find(f => f.rffm_equipo === k), mio = tabla.find(f => f.rffm_equipo === config()?.rffm_equipo);
  const todos = suyos(e, k), ps = todos.filter(x => x.estado === 'JUGADO' && x.fecha < dia), ultimos = ps.slice(-P.ultimos).reverse();
  const leidas = new Set((actas?.dibujos ?? []).map(x => x.id)), conActa = ps.filter(x => leidas.has(x.id)), recientes = new Set(conActa.slice(-P.ultimos).map(x => x.id));
  const cs = cronicas({ goles_partido: (actas?.goles ?? []).map(g => ({ partido_id: g.partido_liga_id, a_favor: g.rffm_equipo === k, orden: g.orden, minuto: g.minuto, tipo: g.tipo })) }, conActa);
  const tramos = porTramos(cs), m = marcador(cs), fs = facetas(e, tabla, ficha), nuestras = facetas(e, tabla, mio), mias = cronicas(e, nuestros(e));
  const filas = (actas?.jugadores ?? []).filter(x => leidas.has(x.partido_liga_id)), gente = plantilla(filas, conActa, recientes);
  const goleadores = gente.filter(x => x.goles > 0).sort((a, b) => b.goles - a.goles || a.minutos - b.minutos), goles = sumar(conActa, x => x.goles_favor);
  const expulsiones = new Set(filas.filter(expulsado).map(x => x.partido_liga_id)).size, puesto = tabla.indexOf(mio);
  // El dibujo que más se repite en sus últimas actas. Es solo lo que alguien anotó, no un cálculo: '1-4-3-3' -> '4-3-3'.
  const dibujos = new Map();
  for (const x of actas?.dibujos ?? []) { const d = (conActa.find(y => y.id === x.id)?.local_visitante === 'LOCAL' ? x.esquema_local : x.esquema_visitante)?.replace(/^1-/, ''); if (d && recientes.has(x.id)) dibujos.set(d, (dibujos.get(d) ?? 0) + 1); }
  const [dibujo] = [...dibujos].sort((a, b) => b[1] - a[1]);
  const compara = ['ataque', 'defensa', 'cero', p.local_visitante === 'LOCAL' ? 'fuera' : 'casa', 'forma', 'igualados'].flatMap(c => {
    const suya = fs.find(f => f.k === c), otra = c === 'casa' ? 'fuera' : c === 'fuera' ? 'casa' : c, nuestra = nuestras.find(f => f.k === otra);
    return suya && nuestra ? [{ k: c, suya, nuestra }] : [];
  });
  const sanciones = tarjetas(gente, filas, todos, leidas, tabla, p, dia), bastantes = ps.length >= I.muestra;
  const lista = claves({ fs, juegaEnCasa: p.local_visitante === 'VISITANTE', arriba: puesto >= 0 && puesto < I.zonaAlta, cs, tramos, m, goleadores, goles, expulsiones, nuestrosTramos: mias.length >= I.muestra ? porTramos(mias) : null });
  const mas = detalle({ p, ps, conActa, cs, tramos, filas, gente, goles: actas?.goles ?? [], tabla, recientes: recientes.size, nuestro: config()?.rffm_equipo,
    grupo: partidosGrupo(e).filter(x => x.hecho), edades: actas?.edades,
    mios: nuestros(e).filter(x => x.id !== p.id && aFecha(x.fecha) < aFecha(p.fecha)) });
  return {
    ficha, mio, tabla, ps, ultimos, conActa, cs, tramos, m, fs, gente, goles, goleadores: goleadores.slice(0, P.goleadores), compara, recientes: recientes.size,
    habituales: habituales(gente), dibujo: dibujo && { nombre: dibujo[0], n: dibujo[1], de: recientes.size },
    sanciones, identidad: fs.length ? identidad(fs, tramos) : null, bastantes, claves: lista, mas,
    plan: bastantes ? planteamiento(lista.hechos, { sancionados: sanciones?.seguros ?? [], cambios: mas.cambios, goles, gente }) : [],
    anteriores: jugados(deLiga(e.partidos)).filter(x => x.id !== p.id && x.rffm_rival === k && aFecha(x.fecha) < aFecha(p.fecha)).sort(porFecha).reverse().slice(0, 3),
  };
}
