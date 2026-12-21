// Cálculos puros a partir de las tablas en caché (sin red ni DOM).
import { MES_INICIO_TEMPORADA, HORAS_PARTIDO } from './config.js';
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
const ORDEN = Object.keys(POSICIONES);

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

const linea = j => (j.posicion ? ORDEN.indexOf(j.posicion) : ORDEN.length);
export const porPlantilla = (a, b) => linea(a) - linea(b) || (a.dorsal ?? 100) - (b.dorsal ?? 100) || alias(a).localeCompare(alias(b), 'es');

// ---- Multas -----------------------------------------------------------------
// Plazo (normativa, nota 1): se paga en las dos quedadas (entreno o partido) a las que va después de
// la multa. La base de datos cuenta las quedadas con la asistencia y las convocatorias, y da en
// `recargos_debidos` cuántos recargos tocan ya (supabase/39_plazo_multas.sql).
const debidos = s => Math.min(MAX_RECARGOS, s.recargos_debidos ?? 0);
export const fueraDePlazo = s => !s.pagada && debidos(s) > s.recargos;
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
// Una multa es de un jugador o de alguien del cuerpo técnico (supabase/18_carga_multas_excel.sql).
const multadoClave = s => (s.tecnico_id != null ? `t${s.tecnico_id}` : s.jugador_id);
/** Quién paga la multa. Los técnicos llevan `esTecnico` y el tono de su cromo. */
export function multado(e, s) {
  if (s.tecnico_id == null) return buscar(e, s.jugador_id);
  const t = e.cuerpo_tecnico.find(m => m.id === s.tecnico_id);
  return t && { ...t, esTecnico: true, posicion: t.cargo === 'DELEGADO' ? 'DLG' : 'TEC' };
}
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

/** Motivos por los que un jugador no debería ir convocado a un partido. */
export function impedimentos(e, jugadorId, p) {
  const avisos = [];
  const suyas = e.sanciones.filter(s => s.jugador_id === jugadorId);
  if (suyas.some(bloquea)) avisos.push('No convocable: debe pagar la multa');
  if (suyas.some(s => s.sancion_deportiva !== 'NINGUNA' && partidoDeSancion(e, s)?.id === p.id)) avisos.push('Sanción deportiva para este partido');
  const baja = bajaEn(e, jugadorId, diaISO(aFecha(p.fecha)));
  if (baja) avisos.push(`De baja: ${MOTIVOS_BAJA[baja.motivo].toLowerCase()}`);
  return avisos;
}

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

/** Totales por jugador en los partidos jugados que se pasen. */
export function estadisticas(e, ps) {
  const ids = new Set(jugados(ps).map(p => p.id));
  return agrupar(e.participaciones.filter(p => p.convocado && ids.has(p.partido_id)), 'jugador_id').map(([id, f]) => ({
    jugador: buscar(e, id),
    convocatorias: f.length,
    partidos: f.filter(p => p.minutos > 0 || p.titular).length,
    titular: f.filter(p => p.titular).length,
    suplente: f.filter(p => !p.titular).length, // convocado sin ser titular (como lo cuenta la RFFM)
    minutos: suma(f, 'minutos'), goles: suma(f, 'goles'),
    ...Object.fromEntries(APUNTES.map(({ campo }) => [campo, suma(f, campo)])), tiros: suma(f, 'disparos') + suma(f, 'disparos_fuera'),
    amarillas: suma(f, 'amarillas'), rojas: f.filter(p => p.roja).length,
  }));
}

// ---- Alineación -------------------------------------------------------------
// Coordenadas 0-100: x de izquierda a derecha; y desde la portería rival (0)
// hasta la propia (100).
export const FORMACIONES = ['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2'];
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
export function huecoLibre(formacion, ocupados, posicion) {
  const libres = huecos(formacion).filter(h => !ocupados.some(o => Math.hypot(o.x - h.x, o.y - h.y) < 8));
  return libres.find(h => h.posicion === posicion) ?? libres.find(h => h.posicion !== 'POR') ?? libres[0] ?? { x: 50, y: 50 };
}
/**
 * El once completo en el campo. El acta dice quién fue titular, pero no dónde jugó: a quien no tiene
 * sitio guardado se le da uno según su posición, en la formación que mejor encaja con los once.
 * `once`: [{ jugador, pos_x, pos_y, ... }]. Devuelve { lista, formacion }; sin huecos por llenar, formacion es null.
 */
const LINEA_Y = { POR: 92, DEF: 77, MED: 50, DEL: 15 };
export function colocarOnce(once) {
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
  for (const formacion of FORMACIONES) {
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
/** Roles que puede elegir un gestor (la misma lista que el check de supabase/11). */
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
    amarillas: lista.reduce((t, p) => t + (suyas.get(p.id).amarillas ?? 0), 0), rojas: lista.filter(p => suyas.get(p.id).roja).length,
    partidos: lista.map(p => ({ partido: p, funcion: suyas.get(p.id).funcion, detalle: suyas.get(p.id).detalle, amarillas: suyas.get(p.id).amarillas ?? 0, roja: !!suyas.get(p.id).roja })),
  };
}
