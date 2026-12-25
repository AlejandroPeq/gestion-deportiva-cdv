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

/** { jugadores, goles, dibujos, edades }. `dibujos`: los partidos con el acta leída, con el dibujo de cada equipo. `edades`: la edad media de su plantilla y de la nuestra. */
async function pedirActas(rival) {
  const yo = config()?.rffm_equipo, medias = pedir('equipos', t => t.select('rffm_codigo,edad_media,edad_jugadores').in('rffm_codigo', [rival, yo]).not('edad_media', 'is', null))
    .catch(() => []); // sin ella, la previa sale igual
  const dibujos = await pedir('partidos_liga', t => t.select('id,rffm_local,esquema_local,esquema_visitante').eq('temporada', estado.temporada)
    .not('acta_cargada_at', 'is', null).or(`rffm_local.eq.${rival},rffm_visitante.eq.${rival}`));
  const ids = dibujos.map(x => x.id);
  const [edades, jugadores, goles] = !ids.length ? [await medias, [], []] : await Promise.all([
    medias,
    pedir('liga_jugadores', t => t.select('partido_liga_id,rffm_jugador,nombre,dorsal,titular,portero,minutos,goles,goles_penalti,amarillas,roja').eq('rffm_equipo', rival).in('partido_liga_id', ids)),
    pedir('liga_goles', t => t.select('partido_liga_id,rffm_equipo,orden,minuto,tipo,rffm_jugador').in('partido_liga_id', ids)),
  ]);
  return { jugadores, goles, dibujos, edades: { suya: edades.find(x => x.rffm_codigo === rival), nuestra: edades.find(x => x.rffm_codigo === yo) } };
}
