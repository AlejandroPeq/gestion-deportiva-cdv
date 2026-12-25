// Las actas de los partidos de un rival (liga_jugadores y liga_goles). Las guarda sync-rffm.
// No van con el resto de los datos: se piden al ver el botón «Previa» de un partido, para que al pulsarlo ya estén.
import { estado, config, pedir } from '../datos.js';

const FRESCO = 5 * 60_000, REINTENTO = 60_000; // lo que valen unas actas leídas y lo que se espera tras un fallo
const guardado = new Map(); // `temporada código` -> { cuando, actas, error }
const enCurso = new Map();  // `temporada código` -> la lectura que está en marcha
const claveDe = rival => `${estado.temporada} ${rival}`;

/** Lo que ya se ha leído de un rival, sin esperar: { actas, error }, o undefined si no hay nada. Las actas valen aunque no sean de ahora. */
export function actasLeidas(rival) {
  const g = guardado.get(claveDe(rival));
  return g && (g.actas || Date.now() - g.cuando < REINTENTO) ? g : undefined;
}
/** Lee las actas de un rival si hace falta. Nunca falla: devuelve { actas, error }. `otraVez`: aunque acabe de fallar. */
export function leerActas(rival, otraVez = false) {
  const clave = claveDe(rival), antes = guardado.get(clave);
  if (enCurso.has(clave)) return enCurso.get(clave);
  if (antes && !(otraVez && antes.error) && Date.now() - antes.cuando < (antes.error ? REINTENTO : FRESCO)) return Promise.resolve(antes);
  const lectura = pedirActas(rival).then(actas => ({ actas, error: '' }), e => ({ actas: antes?.actas ?? null, error: e.message }))
    .then(r => { const nuevo = { cuando: Date.now(), ...r }; guardado.set(clave, nuevo); enCurso.delete(clave); return nuevo; });
  enCurso.set(clave, lectura);
  return lectura;
}

/** { jugadores, goles, dibujos, nuestras }. `nuestras`: la edad media de nuestros onces. `dibujos`: los partidos con el acta leída, con el dibujo y la edad media de cada equipo. */
async function pedirActas(rival) {
  const yo = config()?.rffm_equipo, edades = pedir('partidos_liga', t => t.select('fecha,rffm_local,edad_local,edad_visitante').eq('temporada', estado.temporada).or(`rffm_local.eq.${yo},rffm_visitante.eq.${yo}`));
  edades.catch(() => {}); // si falla, lo dice el await de abajo
  const dibujos = await pedir('partidos_liga', t => t.select('id,rffm_local,esquema_local,esquema_visitante,edad_local,edad_visitante').eq('temporada', estado.temporada)
    .not('acta_cargada_at', 'is', null).or(`rffm_local.eq.${rival},rffm_visitante.eq.${rival}`));
  const ids = dibujos.map(x => x.id);
  const [nuestras, jugadores, goles] = !ids.length ? [await edades, [], []] : await Promise.all([
    edades,
    pedir('liga_jugadores', t => t.select('partido_liga_id,rffm_jugador,nombre,dorsal,titular,portero,minutos,goles,goles_penalti,amarillas,roja').eq('rffm_equipo', rival).in('partido_liga_id', ids)),
    pedir('liga_goles', t => t.select('partido_liga_id,rffm_equipo,orden,minuto,tipo,rffm_jugador').in('partido_liga_id', ids)),
  ]);
  return { jugadores, goles, dibujos, nuestras: nuestras.map(x => ({ fecha: x.fecha, edad: x.rffm_local === yo ? x.edad_local : x.edad_visitante })) };
}
