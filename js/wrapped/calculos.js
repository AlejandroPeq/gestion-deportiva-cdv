// «Tu temporada»: cuándo sale y qué ha hecho cada jugador. Solo cuentas: ni pantalla ni red.
// Los partidos son los oficiales, como en Datos. Lo que no favorece a nadie no se dice: aquí se viene a celebrar.
import { estado } from '../datos.js';
import { WRAPPED } from '../config.js';
import { temporadaDe, jugados, oficiales, deLiga, estadisticas, resultado, porFecha, participacionesDe, dorsales, total, agrupar } from '../calculos.js';
import { resumir, rachaDe, marcasDe } from '../asistencia.js';
import { textoMotivo } from '../normativa.js';
import { aFecha, diaISO } from '../ui.js';

const DIA = 864e5;
const masDias = (dia, n) => { const d = aFecha(dia); d.setDate(d.getDate() + n); return diaISO(d); };
const diaDe = p => diaISO(aFecha(p.fecha));

// ---- Cuándo sale -------------------------------------------------------------------------
/**
 * Una edición: { clave, id, titulo, pasado, desde, hasta, corte, partidos }. Sale desde `desde` hasta el día antes de `hasta`; cuenta lo hecho
 * hasta `corte`. null si aún no se puede saber (sin calendario de liga).
 */
export function edicion(clave) {
  const c = WRAPPED.ediciones[clave], temporada = temporadaDe(diaISO());
  const suyos = estado.partidos.filter(p => p.temporada === temporada), liga = deLiga(suyos).filter(p => p.jornada != null);
  const ultima = Math.max(0, ...liga.map(p => p.jornada)), hastaJornada = clave === 'MITAD' ? Math.floor(ultima / 2) : ultima;
  if (!c || ultima < 4) return null;
  // El día del partido que cierra esa vuelta. Los aplazados no la retrasan.
  const cierre = liga.filter(p => p.jornada <= hastaJornada && p.estado !== 'APLAZADO').sort((a, b) => b.jornada - a.jornada)[0];
  if (!cierre) return null;
  const desde = c.desde ?? masDias(diaDe(cierre), WRAPPED.espera), corte = clave === 'MITAD' ? diaDe(cierre) : '9999';
  return {
    clave, id: `${temporada}-${clave}`, temporada, titulo: c.titulo, pasado: c.pasado, desde, hasta: masDias(desde, c.dias ?? WRAPPED.dias), corte,
    activa: WRAPPED.activo && c.activo !== false, partidos: jugados(oficiales(suyos)).filter(p => diaDe(p) <= corte).sort(porFecha),
  };
}
/** La que toca enseñar hoy, o null. */
export function deHoy() {
  const hoy = diaISO();
  return Object.keys(WRAPPED.ediciones).map(edicion).find(e => e?.activa && hoy >= e.desde && hoy < e.hasta && e.partidos.length) ?? null;
}
/** Días que le quedan en Inicio, contando hoy. */
export const quedan = e => Math.round((aFecha(e.hasta) - aFecha(diaISO())) / DIA);

// ---- Qué ha hecho ---------------------------------------------------------------------------
const tramo = x => {
  if (!x || !(x.minutos > 0)) return null;
  const fin = x.minuto_salida ?? 90, ini = x.titular ? 0 : x.minuto_entrada ?? Math.max(0, fin - x.minutos);
  return [ini, Math.max(fin, ini)];
};
const PUNTOS = { V: 3, E: 1, D: 0 };
const media = ps => (ps.length ? ps.reduce((t, p) => t + PUNTOS[resultado(p)], 0) / ps.length : 0);
const puestoDe = (filas, id, f) => { const mio = filas.find(x => x.jugador?.id === id); return mio && f(mio) > 0 ? 1 + filas.filter(x => f(x) > f(mio)).length : null; };

/** Todo lo de un jugador en una edición. */
export function datosDe(j, e) {
  const ps = e.partidos, filas = estadisticas(estado, ps).filter(f => f.jugador), s = filas.find(f => f.jugador.id === j.id)
    ?? { convocatorias: 0, partidos: 0, titular: 0, suplente: 0, minutos: 0, goles: 0, asistencias: 0, amarillas: 0, rojas: 0 };
  const suyas = new Map(estado.participaciones.filter(x => x.jugador_id === j.id && x.convocado).map(x => [x.partido_id, x]));
  const juega = ps.filter(p => suyas.get(p.id)?.minutos > 0), sin = ps.filter(p => !(suyas.get(p.id)?.minutos > 0));
  const con = { V: 0, E: 0, D: 0 };
  juega.forEach(p => { con[resultado(p)]++; });

  // Con quién ha compartido más minutos en el campo.
  const juntos = new Map();
  juega.forEach(p => {
    const [a, b] = tramo(suyas.get(p.id));
    participacionesDe(estado, p.id).forEach(x => {
      const t = x.jugador_id !== j.id && tramo(x);
      if (t) { const n = Math.min(b, t[1]) - Math.max(a, t[0]); if (n > 0) juntos.set(x.jugador_id, (juntos.get(x.jugador_id) ?? 0) + n); }
    });
  });
  const [socio] = [...juntos].map(([id, minutos]) => ({ jugador: estado.jugadores.find(x => x.id === id), minutos })).filter(x => x.jugador).sort((a, b) => b.minutos - a.minutos);

  // Su partido: donde más hizo y, a igualdad, el de mejor resultado.
  const nota = p => { const x = suyas.get(p.id), dif = p.goles_favor - p.goles_contra; return (x.goles ?? 0) * 5 + (x.asistencias ?? 0) * 3 + PUNTOS[resultado(p)] + Math.min(dif, 4) * .4 + (p.goles_contra === 0 && ['POR', 'DEF'].includes(j.posicion) ? 2.5 : 0) + x.minutos / 90; };
  const mejor = juega.length ? [...juega].sort((a, b) => nota(b) - nota(a) || porFecha(b, a))[0] : null;

  // A quién ha marcado: un rival, una línea, aunque se juegue contra él dos veces.
  const goleadas = agrupar(juega.filter(p => suyas.get(p.id).goles > 0), 'rival').map(([rival, l]) => ({ rival, goles: l.reduce((t, p) => t + suyas.get(p.id).goles, 0) })).sort((a, b) => b.goles - a.goles);
  const cero = juega.filter(p => p.goles_contra === 0 && suyas.get(p.id).minutos >= 45).length;

  const marcas = (marcasDe(j.id) ?? []).filter(m => { const d = diaISO(aFecha(m.fecha)); return temporadaDe(d) === e.temporada && d <= e.corte; });
  const entrenos = marcas.length ? { ...resumir(marcas), marcas, racha: rachaDe(marcas).mejor } : null;

  const multas = estado.sanciones.filter(m => m.jugador_id === j.id && temporadaDe(m.fecha) === e.temporada && m.fecha <= e.corte);
  const motivos = agrupar(multas, 'motivo').map(([, l]) => ({ texto: textoMotivo(l[0]), n: l.length, euros: total(l) })).sort((a, b) => b.n - a.n);

  // La segunda vuelta frente a la primera, solo al final.
  const mitad = e.clave === 'FINAL' ? edicion('MITAD') : null, enDos = mitad && [ps.filter(p => diaDe(p) <= mitad.corte), ps.filter(p => diaDe(p) > mitad.corte)]
    .map(l => { const f = estadisticas(estado, l).find(x => x.jugador?.id === j.id); return { minutos: f?.minutos ?? 0, goles: f?.goles ?? 0, asistencias: f?.asistencias ?? 0, titular: f?.titular ?? 0 }; });

  const d = {
    ...s, jugador: j, edicion: e, dorsal: dorsales(estado)(j), total: ps.length, juega, resultados: juega.map(resultado), con,
    parte: ps.length ? Math.min(1, s.minutos / (ps.length * 90)) : 0, puestoMinutos: puestoDe(filas, j.id, f => f.minutos), puestoGoles: puestoDe(filas, j.id, f => f.goles), puestoAsistencias: puestoDe(filas, j.id, f => f.asistencias),
    goleadas, cero, cada: s.goles ? Math.round(s.minutos / s.goles) : null, mejor, enMejor: mejor && suyas.get(mejor.id),
    efecto: juega.length >= 3 && sin.length >= 3 ? media(juega) - media(sin) : 0, capitan: juega.filter(p => suyas.get(p.id).capitan).length,
    golesSuplente: juega.reduce((t, p) => { const x = suyas.get(p.id); return t + (x.titular ? 0 : x.goles ?? 0); }, 0),
    socio: socio?.minutos >= 45 ? socio : null, entrenos, multas: { n: multas.length, euros: total(multas), motivos }, enDos,
    topes: { minutos: Math.max(0, ...filas.map(f => f.minutos)), goles: Math.max(0, ...filas.map(f => f.goles)), asistencias: Math.max(0, ...filas.map(f => f.asistencias)), cero: ps.filter(p => p.goles_contra === 0).length },
    amarillasTope: Math.max(0, ...filas.map(f => f.amarillas)),
  };
  return { ...d, titulo: tituloDe(d) };
}
/** true si tiene algo que contar. */
export const hayDatos = d => d.convocatorias > 0 || d.entrenos?.vino > 0;

/** El apodo que le toca: la primera regla que cumple, de lo más suyo a lo más general. */
function tituloDe(d) {
  const p = d.jugador.posicion, asiste = d.entrenos?.parte ?? 0;
  const reglas = [
    ['CERROJO', p === 'POR' && d.cero >= 3], ['GUARDIAN', p === 'POR' && d.minutos > 0],
    ['REVULSIVO', d.golesSuplente >= 2 && d.golesSuplente >= d.goles / 2],
    ['KILLER', d.goles >= 3 && d.puestoGoles <= 3], ['CEREBRO', d.asistencias >= 2 && d.puestoAsistencias <= 2],
    ['INCOMBUSTIBLE', d.puestoMinutos && d.puestoMinutos <= 2 && d.parte >= .75],
    ['MURO', p === 'DEF' && d.parte >= .5 && d.cero >= 3], ['TALISMAN', d.efecto >= .5],
    ['PROFESIONAL', asiste >= .9 && d.entrenos.cuenta >= 10], ['GUERRERO', d.amarillas >= 3 && d.amarillas === d.amarillasTope],
    ['MOTOR', d.parte >= .6], ['PROFESIONAL', asiste >= .75 && d.entrenos.cuenta >= 5],
    ['CABALLERO', d.parte >= .25 && !d.amarillas && !d.rojas], ['PULMON', d.partidos - d.titular >= 4],
  ];
  const clave = reglas.find(([, si]) => si)?.[0] ?? 'COMODIN', [nombre, frase] = WRAPPED.titulos[clave];
  return { clave, nombre, frase };
}
