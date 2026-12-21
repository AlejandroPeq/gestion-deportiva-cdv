// Lo que le queda por hacer al jugador de este móvil, por secciones. De aquí salen el número del
// menú (js/menu.js), el aviso de cada partido en el calendario y los de la cuenta (js/formularios.js).
import { estado, jugador, hayTabla } from './datos.js';
import { miJugador } from './identidad.js';
import { meFalta, deLaSemana, partidosAbiertos } from './disponibilidad.js';
import { faltas } from './eventos/calculos.js';
import { hayCuotas, pendientesDe } from './cuotas/calculos.js';
import { pendientesRopa } from './ropa/calculos.js';
import { pideLectura, lecturas } from './vistas/lecturas.js';

/**
 * [{ seccion, atajo, texto, ruta, partido }]. `seccion` es la del menú; `atajo`, la cajita de la cuenta, si no se llama igual;
 * `partido`, su id si es de un partido. Un evento cuenta una vez, aunque le falten varias cosas.
 */
export function pendientes() {
  const yo = estado.cargado && jugador(miJugador());
  if (!yo) return [];
  const lista = [];
  if (yo.activo) {
    for (const p of partidosAbiertos()) {
      if (pideLectura(p) && !lecturas(p).has(yo.id)) lista.push({ seccion: 'partidos', atajo: 'convocatoria', texto: 'Confirma la convocatoria', ruta: `partido/${p.id}/convocatoria`, partido: p.id });
    }
  }
  if (meFalta()) { const p = deLaSemana(); lista.push({ seccion: 'partidos', atajo: 'disponibilidad', texto: 'Di si puedes ir', ruta: `partido/${p.id}`, partido: p.id }); }
  if (hayTabla('eventos')) {
    for (const e of estado.eventos) { const f = faltas(e, yo.id); if (f.length) lista.push({ seccion: 'eventos', texto: f.join(' · '), ruta: `evento/${e.id}` }); }
  }
  for (const s of estado.sanciones) if (s.jugador_id === yo.id && !s.pagada) lista.push({ seccion: 'multas', texto: 'Multa por pagar', ruta: 'multas' });
  if (hayCuotas()) for (const c of pendientesDe(yo.id)) lista.push({ seccion: 'cuotas', texto: `Cuota por pagar: ${c.cuota.concepto}`, ruta: 'cuotas' });
  lista.push(...pendientesRopa(yo.id)); // tallas por elegir y ropa por recoger (40_ropa.sql)
  return lista;
}
/** Lo que falta en un partido, en una línea; vacío si nada. */
export const faltaEn = partidoId => pendientes().filter(x => x.partido === partidoId).map(x => x.texto).join(' · ');
