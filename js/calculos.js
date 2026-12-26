// Cálculos puros a partir de las tablas en caché (sin red ni DOM).
import { MES_INICIO_TEMPORADA, HORAS_PARTIDO, SANCION_TARJETAS, ORDEN_POSICIONES, MINUTOS_A_CERO } from './config.js';
import { MAX_RECARGOS } from './normativa.js';
import { aFecha, diaISO, hora, alias } from './ui.js';

export const POSICIONES = { POR: 'Porteros', DEF: 'Defensas', MED: 'Centrocampistas', DEL: 'Delanteros' };
export const POSICION = { POR: 'Portero', DEF: 'Defensa', MED: 'Centrocampista', DEL: 'Delantero' };
/** Posición exacta: [nombre, línea, x, y]; x e y la sitúan en el campo del formulario (0-100). */
export const DEMARCACION = {
  DC: ['Delantero centro', 'DEL', 50, 8], EI: ['Extremo izquierdo', 'DEL', 14, 16], ED: ['Extremo derecho', 'DEL', 86, 16],
  MPA: ['Mediapunta', 'MED', 50, 32], MI: ['Interior izquierdo', 'MED', 22, 46], MC: ['Mediocentro', 'MED', 50, 49], MD: ['Interior derecho', 'MED', 78, 46], MCD: ['Pivote', 'MED', 50, 63],
  LI: ['Lateral izquierdo', 'DEF', 10, 71], DCI: ['Central izquierdo', 'DEF', 30, 79], DFC: ['Defensa central', 'DEF', 50, 79], DCD: ['Central derecho', 'DEF', 70, 79], LD: ['Lateral derecho', 'DEF', 90, 71],
  POR: ['Portero', 'POR', 50, 92],
};
/** Posición exacta en texto o, si no se sabe, la línea. */
export const demarcacion = j => DEMARCACION[j.posicion_detalle]?.[0] ?? POSICION[j.posicion] ?? '';

const suma = (filas, campo) => filas.reduce((t, f) => t + Number(f[campo] ?? 0), 0);
export const total = filas => suma(filas, 'importe_total');

/** 'AAAA-MM-DD' -> '2026/27' */
export function temporadaDe(dia) {
  const [a, m] = dia.split('-').map(Number);
  const inicio = m >= MES_INICIO_TEMPORADA ? a : a - 1;
  return `${inicio}/${String((inicio + 1) % 100).padStart(2, '0')}`;
}
export const temporadas = e => [...new Set([temporadaDe(diaISO()), e.temporada,
  ...e.partidos.map(p => p.temporada), ...e.sanciones.map(s => temporadaDe(s.fecha))])].sort().reverse();

export const edad = nacimiento => {
  const [a, m, d] = nacimiento.split('-').map(Number), h = new Date();
  const cumplidos = h.getMonth() + 1 > m || (h.getMonth() + 1 === m && h.getDate() >= d);
  return h.getFullYear() - a - (cumplidos ? 0 : 1);
};

/** Menor de edad: por su fecha de nacimiento o, si no la hay, por ser juvenil. */
export const esMenor = j => !!j.juvenil || (!!j.fecha_nacimiento && edad(j.fecha_nacimiento) < 18);

// ---- Orden de las listas ----------------------------------------------------------
// De portero a delantero, según ORDEN_POSICIONES (js/config.js), y en el mismo puesto por dorsal. Hay tres maneras de pedirlo:
// porPlantilla y suPlantilla (listas de la plantilla), porPosicion (con el dorsal de las actas) y porPuesto (por donde juega ese partido).
// Quien solo tiene la línea va detrás de los de su línea; sin posición, al final.
const puesto = (detalle, posicion) => {
  const i = ORDEN_POSICIONES.indexOf(detalle);
  if (i >= 0) return i;
  const ultimo = ORDEN_POSICIONES.findLastIndex(d => DEMARCACION[d]?.[1] === posicion);
  return ultimo >= 0 ? ultimo + .5 : ORDEN_POSICIONES.length;
};
/** La demarcación que corresponde a un sitio del campo: la más cercana. Los de arriba pegados a la banda son extremos. */
export function sitioDe(x, y) {
  if (y < 40 && Math.abs(x - 50) > 20) return x > 50 ? 'ED' : 'EI';
  const lejos = d => Math.hypot(DEMARCACION[d][2] - x, DEMARCACION[d][3] - y);
  // En la línea de atrás solo hay defensas y portero: el central de una defensa de tres o de cinco no es un pivote.
  return Object.keys(DEMARCACION).filter(d => y < 66 || DEMARCACION[d][1] !== 'MED').reduce((a, b) => (lejos(b) < lejos(a) ? b : a));
}
/** Ordena participaciones ({ jugador, dorsal, pos_x, pos_y }): por donde juega ese partido o, si no se sabe, por la posición de su ficha. */
export function porPuesto(a, b) {
  const p = x => (x.pos_x != null ? puesto(sitioDe(Number(x.pos_x), Number(x.pos_y))) : puesto(x.jugador?.posicion_detalle, x.jugador?.posicion));
  return p(a) - p(b) || (a.pos_x != null && b.pos_x != null ? b.pos_x - a.pos_x : 0) // dos en el mismo puesto: primero el de la derecha
    || (a.dorsal ?? 100) - (b.dorsal ?? 100) || alias(a.jugador).localeCompare(alias(b.jugador), 'es');
}
/** Lo mismo para una lista de jugadores, por la posición de su ficha. `dorsal`: lo que devuelve dorsales(). */
export const porPosicion = dorsal => (a, b) => porPuesto({ jugador: a, dorsal: dorsal(a) }, { jugador: b, dorsal: dorsal(b) });
/** Una lista de jugadores, con el dorsal de su ficha. Es el orden de cualquier lista que no tenga un motivo para llevar otro. */
export const porPlantilla = porPosicion(j => j?.dorsal);
/** Lo mismo para filas que llevan dentro a su jugador: { jugador }. */
export const suPlantilla = (a, b) => porPlantilla(a.jugador, b.jugador);

// ---- Multas -----------------------------------------------------------------
// Plazo (normativa, nota 1): se paga en las primeras quedadas (entreno o partido) a las que va después de
// la multa. La base de datos cuenta las quedadas con la asistencia y las convocatorias, y da en
// `recargos_debidos` cuántos recargos tocan ya.
/**
 * El plazo que usa la base de datos, para contarlo. `c`: config(). null si aún no se ha leído.
 * pagar: quedadas sin recargo. tramos: [{ de, a, veces }], por cuánto se multiplica la multa en cada quedada; después, no convocable.
 */
export function plazo(c) {
  const pagar = c?.quedadas_para_pagar, entre = c?.quedadas_entre_recargos;
  if (!pagar || !entre) return null;
  return { pagar, tramos: [{ de: 1, a: pagar, veces: 1 }, ...Array.from({ length: MAX_RECARGOS }, (_, i) => ({ de: pagar + i * entre + 1, a: pagar + (i + 1) * entre, veces: 2 ** (i + 1) }))] };
}
const debidos = s => Math.min(MAX_RECARGOS, s.recargos_debidos ?? 0);
export const fueraDePlazo = s => !s.pagada && debidos(s) > s.recargos;
/** El recargo que ya le toca: 2 (se duplica) o 4. Lo pone el gestor al editar la multa. */
export const vecesDebidas = s => 2 ** debidos(s);
/** Nota 1: agotados los recargos, el jugador no puede ir convocado hasta que pague. */
export const bloquea = s => !s.pagada && s.recargos >= MAX_RECARGOS && (s.no_convocable ?? true);
/** Las que ya deben llevar un recargo más según la normativa. */
export const recargables = e => e.sanciones.filter(fueraDePlazo);
export const multasTemporada = e => e.sanciones.filter(s => temporadaDe(s.fecha) === e.temporada);
export const recientes = (a, b) => b.fecha.localeCompare(a.fecha);

export function agrupar(filas, clave) {
  const m = new Map(), k = typeof clave === 'function' ? clave : f => f[clave];
  filas.forEach(f => { if (m.has(k(f))) m.get(k(f)).push(f); else m.set(k(f), [f]); });
  return [...m];
}
const buscar = (e, id) => e.jugadores.find(j => j.id === id);
// Una multa es de un jugador o de alguien del cuerpo técnico.
export const multadoClave = s => (s.tecnico_id != null ? `t${s.tecnico_id}` : s.jugador_id);
/** Alguien del cuerpo técnico, con `esTecnico` y el tono de su cromo. */
export const comoTecnico = t => t && { ...t, esTecnico: true, posicion: t.cargo === 'DELEGADO' ? 'DLG' : 'TEC' };
/** Quién paga la multa. */
export const multado = (e, s) => (s.tecnico_id == null ? buscar(e, s.jugador_id) : comoTecnico(e.cuerpo_tecnico.find(m => m.id === s.tecnico_id)));
/** Ficha de quien sea: jugador o técnico. */
export const rutaFicha = p => (p?.esTecnico ? `#/tecnico/${p.id}` : `#/jugador/${p?.id}`);

/** Deudas por jugador, de mayor a menor. Cuentan las de cualquier temporada. */
export const morosos = e => agrupar(e.sanciones.filter(s => !s.pagada), multadoClave)
  .map(([, multas]) => ({ jugador: multado(e, multas[0]), multas: multas.sort(recientes), total: total(multas), bloqueado: multas.some(bloquea) }))
  .sort((a, b) => b.total - a.total);

/** Ordena por valor y añade el puesto respetando empates: 1, 1, 3... */
export function clasificar(lista) {
  const orden = lista.filter(f => f.valor > 0).sort((a, b) => b.valor - a.valor || alias(a.jugador).localeCompare(alias(b.jugador), 'es'));
  return orden.map(f => ({ ...f, puesto: orden.findIndex(o => o.valor === f.valor) + 1 }));
}
const rankingMultas = (e, multas, valor) => clasificar(agrupar(multas, multadoClave)
  .map(([, m]) => ({ jugador: multado(e, m[0]), valor: valor(m), multas: m.length })));

export const podioPagadores = e => rankingMultas(e, multasTemporada(e).filter(s => s.pagada), total);
export const podioMotivo = (e, esDelMotivo) => rankingMultas(e, multasTemporada(e).filter(s => esDelMotivo(s.motivo)), m => m.length);
export const sinMultas = e => {
  const con = new Set(multasTemporada(e).map(s => s.jugador_id));
  return e.jugadores.filter(j => j.activo && !con.has(j.id)).sort(porPlantilla);
};

/** Si esa multa le deja fuera de ese partido, por su sanción deportiva. */
export const dejaFuera = (e, s, p) => s.sancion_deportiva !== 'NINGUNA' && partidoDeSancion(e, s)?.id === p.id;
/** Motivos por los que un jugador no debería ir convocado a un partido. */
export function impedimentos(e, jugadorId, p) {
  const avisos = [];
  const suyas = e.sanciones.filter(s => s.jugador_id === jugadorId);
  if (suyas.some(bloquea)) avisos.push('No convocable: debe pagar la multa');
  if (suyas.some(s => dejaFuera(e, s, p))) avisos.push('Sanción deportiva para este partido');
  const baja = bajaEn(e, jugadorId, diaISO(aFecha(p.fecha)));
  if (baja) avisos.push(`De baja: ${MOTIVOS_BAJA[baja.motivo].toLowerCase()}`);
  const tarjetas = baja?.motivo !== 'SANCION' && sancionEn(e, jugadorId, p); // la baja apuntada por un gestor ya lo dice
  if (tarjetas) avisos.push(tarjetas.texto);
  return avisos;
}

// ---- Sanciones por tarjetas ---------------------------------------------------
// Reglas en SANCION_TARJETAS (js/config.js). Son las de la federación: no tienen que ver con las multas.
/** Expulsado en un partido: roja directa o doble amarilla, que en el acta llega como dos amarillas. */
export const expulsado = x => !!x?.roja || (x?.amarillas ?? 0) >= 2;
const rellenar = (texto, datos) => texto.replace(/\{(\w+)\}/g, (_, k) => datos[k]);
/** Suma para el ciclo: una sola amarilla en el partido. */
const paraCiclo = x => x?.amarillas === 1;

/**
 * Partidos que un jugador se pierde por tarjetas: Map de id de partido a { motivo, texto, segura }.
 * Se cumplen por orden de fecha en la misma competición; los amistosos no valen y los aplazados esperan a su nueva fecha.
 * De la roja directa solo se sabe que hay que mirarla (`segura: false`): los partidos los decide el Comité.
 */
function sancionesTarjetas(e, jugadorId) {
  const suyas = new Map(e.participaciones.filter(x => x.jugador_id === jugadorId && x.convocado).map(x => [x.partido_id, x]));
  const fuera = new Map(), R = SANCION_TARJETAS;
  if (![...suyas.values()].some(x => x.amarillas > 0 || x.roja)) return fuera;
  for (const [competicion, lista] of agrupar(oficiales(e.partidos), 'competicion')) {
    const orden = lista.filter(p => p.estado !== 'APLAZADO').sort(porFecha), cola = [];
    const poner = (motivo, partidos) => { for (let i = 0; i < partidos; i++) cola.push({ motivo, texto: rellenar(R.textos[motivo], { n: R.amarillas }), segura: motivo !== 'ROJA' }); };
    let temporada, amarillas, dobles;
    for (const p of orden) {
      if (p.temporada !== temporada) { temporada = p.temporada; amarillas = dobles = 0; }
      if (cola.length) fuera.set(p.id, cola.shift());
      const x = suyas.get(p.id);
      if (!x || !jugados([p]).length) continue;
      if (x.amarillas >= 2) { dobles++; poner('DOBLE', dobles >= R.reincidencia.dobles ? R.reincidencia.partidos : R.partidosDoble); }
      else if (x.roja) poner('ROJA', 1);
      // En el último partido de la temporada, completar el ciclo no tiene sanción.
      const quedan = () => lista.some(o => o.temporada === p.temporada && o !== p && (o.estado === 'APLAZADO' || aFecha(o.fecha) > aFecha(p.fecha)));
      if (competicion === 'LIGA' && paraCiclo(x) && ++amarillas % R.amarillas === 0 && quedan()) poner('AMARILLAS', R.partidosAmarillas);
    }
  }
  return fuera;
}
/** La sanción por tarjetas que cumple en ese partido, si la hay. */
export const sancionEn = (e, jugadorId, p) => sancionesTarjetas(e, jugadorId).get(p.id) ?? null;
/** Los próximos partidos que se pierde: [{ partido, motivo, texto, segura }]. */
export function proximasSanciones(e, jugadorId) {
  const s = sancionesTarjetas(e, jugadorId);
  return s.size ? e.partidos.filter(p => s.has(p.id) && p.estado === 'PROGRAMADO' && proximo([p])).sort(porFecha).map(p => ({ partido: p, ...s.get(p.id) })) : [];
}
/** Por dónde va el ciclo de amarillas en la liga de esa temporada: { van, tope, texto }. */
export function cicloAmarillas(e, jugadorId) {
  const orden = jugados(deLiga(partidosTemporada(e))), tope = SANCION_TARJETAS.amarillas;
  const suyas = new Map(e.participaciones.filter(x => x.jugador_id === jugadorId && x.convocado).map(x => [x.partido_id, x]));
  const van = orden.filter(p => paraCiclo(suyas.get(p.id))).length % tope;
  return { van, tope, texto: rellenar(SANCION_TARJETAS.textos.ciclo, { van, n: tope }) };
}
export const notaCiclo = () => rellenar(SANCION_TARJETAS.textos.nota, { n: SANCION_TARJETAS.amarillas });

// ---- Bajas (solo las ven los editores) ----------------------------------------
export const MOTIVOS_BAJA = { LESION: 'Lesión', ENFERMEDAD: 'Enfermedad', SANCION: 'Sanción', VACACIONES: 'Vacaciones', TRABAJO: 'Trabajo', ESTUDIOS: 'Estudios', PERSONAL: 'Motivos personales', OTRO: 'Otro' };
/** Baja de un jugador que cubre ese día (AAAA-MM-DD), si la hay. */
export const bajaEn = (e, jugadorId, dia) => (e.bajas ?? []).find(b => b.jugador_id === jugadorId && b.desde <= dia && (!b.hasta || b.hasta >= dia));
/** Bajas de un jugador que siguen vigentes o están por venir, de la más próxima a la más lejana. */
export const bajasVigentes = (e, jugadorId) => (e.bajas ?? []).filter(b => b.jugador_id === jugadorId && (!b.hasta || b.hasta >= diaISO()))
  .sort((a, b) => a.desde.localeCompare(b.desde));
// "Sin convocar" afecta al partido de la multa; "1 partido de sanción", al siguiente. Un amistoso no sirve para cumplirla.
function partidoDeSancion(e, s) {
  const mismo = s.sancion_deportiva === 'SIN_CONVOCAR';
  if (mismo && s.partido_id) return e.partidos.find(p => p.id === s.partido_id);
  return e.partidos.filter(p => {
    const d = diaISO(aFecha(p.fecha));
    return p.estado !== 'APLAZADO' && !esAmistoso(p) && p.id !== s.partido_id && (mismo ? d >= s.fecha : d > s.fecha);
  }).sort(porFecha)[0];
}

// ---- Partidos ---------------------------------------------------------------
export const porFecha = (a, b) => aFecha(a.fecha) - aFecha(b.fecha);
/** Los de liga llegan de la RFFM; los demás los crean los gestores en la app y la sincronización no los toca. */
export const esPropio = p => p.competicion !== 'LIGA';
export const esAmistoso = p => p.competicion === 'AMISTOSO';
/** Para puntos y rachas: solo liga. */
export const deLiga = ps => ps.filter(p => !esPropio(p));
/** Para los datos de los jugadores: todo menos los amistosos, que se consultan aparte en Datos. */
export const oficiales = ps => ps.filter(p => !esAmistoso(p));
export const partidosTemporada = e => e.partidos.filter(p => p.temporada === e.temporada).sort(porFecha);
// Un resultado con fecha futura (p. ej. un rival retirado) no cuenta hasta que llegue su fecha.
export const jugados = ps => ps.filter(p => p.estado === 'JUGADO' && aFecha(p.fecha) <= Date.now());
export const resultado = p => (p.goles_favor > p.goles_contra ? 'V' : p.goles_favor < p.goles_contra ? 'D' : 'E');
/** A las 00:00 figuran los partidos que aún no tienen hora. */
export const sinHora = p => hora(p.fecha) === '00:00';
/** La fecha de la RFFM cuando un gestor puso otra y conviene revisarla: otro día u otra hora. Si la RFFM aún no tiene hora, no cuenta. */
export function otraFechaRffm(p) {
  if (!p.fecha_manual || !p.fecha_rffm || p.estado === 'JUGADO' || +aFecha(p.fecha_rffm) === +aFecha(p.fecha)) return null;
  return sinHora({ fecha: p.fecha_rffm }) && diaISO(aFecha(p.fecha_rffm)) === diaISO(aFecha(p.fecha)) ? null : p.fecha_rffm;
}
/** Próximo partido: sigue siéndolo hasta HORAS_PARTIDO después de empezar o, si no tiene hora, todo su día. */
export const proximo = ps => ps.find(p => p.estado === 'PROGRAMADO' && aFecha(p.fecha) > Date.now() - (sinHora(p) ? 24 : HORAS_PARTIDO) * 36e5);

export function balance(ps) {
  const r = jugados(ps);
  const n = x => r.filter(p => resultado(p) === x).length;
  return { pj: r.length, v: n('V'), e: n('E'), d: n('D'), gf: suma(r, 'goles_favor'), gc: suma(r, 'goles_contra'),
    cero: r.filter(p => p.goles_contra === 0).length, racha: r.slice(-5) };
}

export const participacionesDe = (e, partidoId) => e.participaciones.filter(p => p.partido_id === partidoId && p.convocado);

/** Dorsal que más ha llevado cada jugador según las actas: se usa si no tiene uno asignado. */
export function dorsalesActas(e) {
  const m = new Map();
  for (const [id, filas] of agrupar(e.participaciones.filter(p => p.dorsal != null), 'jugador_id')) {
    m.set(id, agrupar(filas, 'dorsal').sort((a, b) => b[1].length - a[1].length)[0][0]);
  }
  return m;
}

/** Función jugador → su dorsal: el de su ficha o, si no tiene, el que más usa en las actas. */
export function dorsales(e) {
  const usados = dorsalesActas(e);
  return j => j?.dorsal ?? usados.get(j?.id);
}

/** Lo que se apunta a mano en cada partido (js/vistas/apuntes.js). La columna `disparos` son los que van a puerta. */
export const APUNTES = [
  { campo: 'asistencias', texto: 'Asistencias', icono: 'asistencia', uno: 'una asistencia', frase: ['asistencia', 'asistencias'] },
  { campo: 'disparos', texto: 'Disparos a puerta', icono: 'apuerta', uno: 'un disparo a puerta', frase: ['disparo a puerta', 'disparos a puerta'] },
  { campo: 'disparos_fuera', texto: 'Disparos fuera', icono: 'fuera', uno: 'un disparo fuera', frase: ['disparo fuera', 'disparos fuera'] },
  { campo: 'corners', texto: 'Córners', icono: 'corner', uno: 'un córner', frase: ['córner', 'córners'] },
  { campo: 'saques_puerta', texto: 'Saques de puerta', icono: 'saque', uno: 'un saque de puerta', frase: ['saque de puerta', 'saques de puerta'] },
  { campo: 'faltas', texto: 'Faltas', icono: 'silbato', uno: 'una falta', frase: ['falta', 'faltas'] },
  { campo: 'fueras_juego', texto: 'Fueras de juego', icono: 'banderin', uno: 'un fuera de juego', frase: ['fuera de juego', 'fueras de juego'] },
];
/** Lo que trae el acta de la RFFM. Se puede apuntar a mano hasta que llega; entonces manda el acta. */
export const DEL_ACTA = [
  { campo: 'goles', texto: 'Goles', icono: 'gol', uno: 'un gol', max: 30 },
  { campo: 'amarillas', texto: 'Amarillas', tarjeta: 'amarilla', uno: 'una amarilla', max: 2 },
  { campo: 'roja', texto: 'Rojas', tarjeta: 'roja', uno: 'una roja', max: 1 },
];

export const esPortero = j => j?.posicion === 'POR';
const jugo = x => x.minutos > 0 || x.titular;
/**
 * Goles que encajó un portero en un partido, con `x` su participación. Ni la app ni el acta que se guarda tienen el minuto de los
 * goles del rival, así que solo son seguros si no recibió ninguno el equipo o si estuvo él solo todo el partido.
 * undefined: no jugó. null: no se sabe, porque jugó otro portero o él se fue antes del final.
 */
export function encajadosDe(e, p, x) {
  if (!x || !jugo(x)) return undefined;
  if (p.goles_contra === 0) return 0;
  const solo = !(x.minuto_salida < 90 && x.minuto_salida != null)
    && !participacionesDe(e, p.id).some(o => o.jugador_id !== x.jugador_id && jugo(o) && esPortero(buscar(e, o.jugador_id)));
  return solo ? p.goles_contra : null;
}
/** Los de una temporada: `encajados` (null si no hay ningún partido que contar) y `sinSaber`, los partidos que se quedan fuera. */
function totalEncajados(e, partidos, filas) {
  const n = filas.map(x => encajadosDe(e, partidos.get(x.partido_id), x)).filter(v => v !== undefined), seguros = n.filter(v => v !== null);
  return { encajados: seguros.length ? seguros.reduce((a, b) => a + b, 0) : null, sinSaber: n.length - seguros.length };
}

/** Portería a cero de un jugador: jugó al menos MINUTOS_A_CERO (js/config.js) y el equipo no encajó en todo el partido. */
export const aCero = (p, x) => Boolean(x) && x.minutos >= MINUTOS_A_CERO && p.goles_contra === 0;

/** Totales por jugador en los partidos jugados que se pasen. Los porteros llevan además `encajados` y `sinSaber`. */
export function estadisticas(e, ps) {
  const ids = new Map(jugados(ps).map(p => [p.id, p]));
  return agrupar(e.participaciones.filter(p => p.convocado && ids.has(p.partido_id)), 'jugador_id').map(([id, f]) => ({
    jugador: buscar(e, id), ...(esPortero(buscar(e, id)) && totalEncajados(e, ids, f)),
    convocatorias: f.length,
    partidos: f.filter(jugo).length,
    titular: f.filter(p => p.titular).length,
    cero: f.filter(x => aCero(ids.get(x.partido_id), x)).length,
    suplente: f.filter(p => !p.titular).length, // convocado sin ser titular (como lo cuenta la RFFM)
    minutos: suma(f, 'minutos'), goles: suma(f, 'goles'),
    ...Object.fromEntries(APUNTES.map(({ campo }) => [campo, suma(f, campo)])), tiros: suma(f, 'disparos') + suma(f, 'disparos_fuera'),
    amarillas: suma(f, 'amarillas'), rojas: f.filter(expulsado).length,
  }));
}

// ---- Alineación -------------------------------------------------------------
// Coordenadas 0-100: x de izquierda a derecha; y desde la portería rival (0)
// hasta la propia (100).
export const FORMACIONES = ['4-2-3-1', '4-4-2', '4-3-3', '3-5-2', '5-3-2'];
export function huecos(formacion) {
  const lineas = formacion.split('-').map(Number);
  const lista = [{ x: 50, y: 90, posicion: 'POR' }];
  lineas.forEach((n, l) => {
    const borde = n >= 4 ? 12 : n === 3 ? 22 : 34;
    for (let i = 0; i < n; i++) {
      lista.push({
        x: n === 1 ? 50 : borde + i * ((100 - 2 * borde) / (n - 1)),
        y: 71 - l * (57 / (lineas.length - 1)),
        posicion: l === 0 ? 'DEF' : l === lineas.length - 1 ? 'DEL' : 'MED',
      });
    }
  });
  return lista;
}
/** El sitio libre para un jugador: el de su posición exacta, el más cercano a ella o, si solo se sabe la línea, uno de su línea. */
export function huecoLibre(formacion, ocupados, j) {
  const posicion = j?.posicion, d = DEMARCACION[j?.posicion_detalle];
  const libres = huecos(formacion).filter(h => !ocupados.some(o => Math.hypot(o.x - h.x, o.y - h.y) < 8));
  if (d) {
    const atras = l => (l === 'POR' ? 2 : l === 'DEF' ? 1 : 0); // un defensa no sube al medio ni al revés mientras quede sitio
    const coste = h => (sitioDe(h.x, h.y) === j.posicion_detalle ? 0 : 1 + Math.hypot(d[2] - h.x, d[3] - h.y) + 1e3 * Math.abs(atras(d[1]) - atras(h.posicion)));
    if (libres.length) return libres.reduce((a, b) => (coste(b) < coste(a) ? b : a));
  }
  return libres.find(h => h.posicion === posicion) ?? libres.find(h => h.posicion !== 'POR') ?? libres[0] ?? { x: 50, y: 50 };
}
/**
 * El once completo en el campo. El acta dice quién fue titular, pero no dónde jugó: a quien no tiene
 * sitio guardado se le da uno según su posición, en la formación que mejor encaja con los once.
 * `once`: [{ jugador, pos_x, pos_y, ... }]. Devuelve { lista, formacion }; sin huecos por llenar, formacion es null.
 * `formaciones`: entre cuáles se elige; con una sola, se colocan en esa.
 */
const LINEA_Y = { POR: 92, DEF: 77, MED: 50, DEL: 15 };
export function colocarOnce(once, formaciones = FORMACIONES) {
  if (once.every(x => x.pos_x != null)) return { lista: once, formacion: null };
  // Por orden fijo: a igual encaje, el reparto sale siempre el mismo en todas las pantallas.
  const xs = [...once].sort((a, b) => (a.jugador?.id < b.jugador?.id ? -1 : 1)).slice(0, 11);
  // Lo lejos que queda un hueco de donde está o de donde suele jugar cada uno.
  const coste = (x, h) => {
    if (x.pos_x != null) return 4 * ((x.pos_x - h.x) ** 2 + (x.pos_y - h.y) ** 2);
    const j = x.jugador, d = DEMARCACION[j?.posicion_detalle], linea = d?.[1] ?? j?.posicion;
    return (d ? (d[2] - h.x) ** 2 + (d[3] - h.y) ** 2 : LINEA_Y[linea] ? (LINEA_Y[linea] - h.y) ** 2 : 0)
      + (linea && (linea === 'POR') !== (h.posicion === 'POR') ? 1e5 : 0);
  };
  let mejor = null;
  for (const formacion of formaciones) {
    const hs = huecos(formacion);
    // Reparto óptimo: para cada grupo de huecos ya usados, lo mínimo que cuesta colocar a los primeros.
    const minimo = new Float64Array(1 << hs.length).fill(Infinity), puesto = new Int8Array(1 << hs.length);
    minimo[0] = 0;
    let fin = 0;
    const usados = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
    const c = xs.map(x => hs.map(h => coste(x, h)));
    for (let m = 0; m < minimo.length; m++) {
      const i = usados(m);
      if (minimo[m] === Infinity || i > xs.length) continue;
      if (i === xs.length) { if (!fin || minimo[m] < minimo[fin]) fin = m; continue; }
      for (let k = 0; k < hs.length; k++) {
        const s = m | (1 << k);
        if (s !== m && minimo[m] + c[i][k] < minimo[s]) { minimo[s] = minimo[m] + c[i][k]; puesto[s] = k; }
      }
    }
    if (!mejor || minimo[fin] < mejor.total) mejor = { total: minimo[fin], formacion, hs, puesto: puesto.slice(), fin };
  }
  const sitio = [];
  for (let m = mejor.fin, i = xs.length - 1; i >= 0; i--) { sitio[i] = mejor.hs[mejor.puesto[m]]; m ^= 1 << mejor.puesto[m]; }
  const r = n => Math.round(n * 10) / 10;
  return { formacion: mejor.formacion, lista: xs.map((x, i) => (x.pos_x != null ? x : { ...x, pos_x: r(sitio[i].x), pos_y: r(sitio[i].y) })) };
}

// ---- Cuerpo técnico -------------------------------------------------------------
export const CARGO = { TECNICO: 'Técnico', DELEGADO: 'Delegado', AUXILIAR: 'Auxiliar' };
export const FUNCION_ACTA = { PRIMER_ENTRENADOR: 'Primer entrenador', SEGUNDO_ENTRENADOR: 'Segundo entrenador', DELEGADO: 'Delegado', OTRO: 'Técnico' };
/** Roles que puede elegir un gestor (la misma lista que el check de la base de datos). */
export const ROLES_TECNICO = ['Primer entrenador', 'Segundo entrenador', 'Entrenador de porteros', 'Preparador físico',
  'Delegado', 'Encargado de material', 'Fisioterapeuta', 'Auxiliar'];
/** Función en el equipo: la elegida por un gestor, la del acta (primer entrenador...) o, si no, su cargo. */
export const funcionTecnico = m => m.funcion_manual ?? m.funcion ?? CARGO[m.cargo];
/** Tiene un rol concreto. Quien en la RFFM es solo «Técnico» sale en «Otros» hasta que un gestor le ponga uno. */
export const conRol = m => ROLES_TECNICO.includes(funcionTecnico(m));
/** Orden del cuerpo técnico: primero los entrenadores. */
export const pesoTecnico = m => {
  const i = ROLES_TECNICO.indexOf(funcionTecnico(m));
  return i >= 0 ? i : ROLES_TECNICO.length + ({ TECNICO: 0, DELEGADO: 1, AUXILIAR: 2 }[m.cargo] ?? 3);
};
/** El cuerpo técnico que sigue en el equipo, por su función. */
export function cuerpoActivo(e) {
  const equipo = e.configuracion.find(c => c.activa)?.rffm_equipo;
  return e.cuerpo_tecnico.filter(m => m.activo !== false && (equipo == null || m.rffm_equipo === equipo)).sort((a, b) => pesoTecnico(a) - pesoTecnico(b) || a.orden - b.orden);
}
/** Balance de un miembro del cuerpo técnico en los partidos jugados en que figura en el acta. */
export function estadisticasTecnico(e, m, ps) {
  const suyas = new Map((e.tecnicos_partido ?? []).filter(t => t.rffm_tecnico != null && t.rffm_tecnico === m.rffm_codigo).map(t => [t.partido_id, t]));
  const lista = jugados(ps).filter(p => suyas.has(p.id));
  const b = balance(lista);
  const puntos = b.v * 3 + b.e;
  return {
    ...b, puntos, posibles: b.pj * 3, porcentaje: b.pj ? Math.round(puntos / (b.pj * 3) * 100) : null,
    totales: jugados(ps).length,
    primero: lista.filter(p => suyas.get(p.id).funcion === 'PRIMER_ENTRENADOR').length,
    amarillas: lista.reduce((t, p) => t + (suyas.get(p.id).amarillas ?? 0), 0), rojas: lista.filter(p => expulsado(suyas.get(p.id))).length,
    partidos: lista.map(p => ({ partido: p, funcion: suyas.get(p.id).funcion, detalle: suyas.get(p.id).detalle, amarillas: suyas.get(p.id).amarillas ?? 0, roja: expulsado(suyas.get(p.id)) })),
  };
}
