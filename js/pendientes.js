// Lo que le queda por hacer a quien usa este móvil, por secciones. Al cuerpo técnico, sus multas y sus platos. De aquí salen el número del
// menú (js/menu.js), el aviso de cada partido en el calendario y los de la cuenta (js/formularios.js).
import { estado, jugador, dueno } from './datos.js';
import { miJugador, miTecnico } from './identidad.js';
import { meFalta, deLaSemana, partidosAbiertos } from './disponibilidad.js';
import { faltas } from './eventos/calculos.js';
import { hayCuotas, pendientesDe } from './cuotas/calculos.js';
import { pendientesRopa } from './ropa/calculos.js';
import { cargarMia, porValorar } from './valorar/datos.js';
import { VALORACIONES } from './config.js';
import { pideLectura, lecturas } from './vistas/lecturas.js';

const deEventos = id => estado.eventos.map(e => [e, faltas(e, id)]).filter(([, f]) => f.length).map(([e, f]) => ({ seccion: 'eventos', texto: f.join(' · '), ruta: `evento/${e.id}` }));
const deMultas = id => estado.sanciones.filter(s => dueno(s) === id && !s.pagada).map(() => ({ seccion: 'multas', texto: 'Multa por pagar', ruta: 'multas' }));
/**
 * [{ seccion, atajo, texto, ruta, partido }]. `seccion` es la del menú; `atajo`, la cajita de la cuenta, si no se llama igual;
 * `partido`, su id si es de un partido. Un evento cuenta una vez, aunque le falten varias cosas.
 */
export function pendientes() {
  if (!estado.cargado) return [];
  if (miTecnico()) return [...deEventos(miTecnico()), ...deMultas(miTecnico())];
  const yo = jugador(miJugador());
  if (!yo) return [];
  const lista = [];
  if (yo.activo) {
    for (const p of partidosAbiertos()) {
      if (pideLectura(p) && !lecturas(p).has(yo.id)) lista.push({ seccion: 'partidos', atajo: 'convocatoria', texto: 'Confirma la convocatoria', ruta: `partido/${p.id}/convocatoria`, partido: p.id });
    }
  }
  if (meFalta()) { const p = deLaSemana(); lista.push({ seccion: 'partidos', atajo: 'disponibilidad', texto: 'Di si puedes ir', ruta: `partido/${p.id}`, partido: p.id }); }
  cargarMia();
  const v = porValorar();
  if (v) lista.push({ seccion: 'partidos', atajo: 'valorar', texto: VALORACIONES.tarjeta.titulo, ruta: 'valorar', partido: v.partido });
  lista.push(...deEventos(yo.id), ...deMultas(yo.id));
  if (hayCuotas()) for (const c of pendientesDe(yo.id)) lista.push({ seccion: 'cuotas', texto: `Cuota por pagar: ${c.cuota.concepto}`, ruta: 'cuotas' });
  lista.push(...pendientesRopa(yo.id)); // tallas por elegir y ropa por recoger
  return lista;
}
/** Lo que falta en un partido, en una línea; vacío si nada. */
export const faltaEn = partidoId => pendientes().filter(x => x.partido === partidoId).map(x => x.texto).join(' · ');
