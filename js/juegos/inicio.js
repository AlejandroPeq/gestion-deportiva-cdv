// El aviso de Desafíos en Inicio, uno solo: lo que falta por apostar para el próximo partido; si no, un resultado nuevo; si no, el reto del día.
import { JUEGOS } from '../config.js';
import { html, icono } from '../ui.js';
import { hayDatos, pendientesHoy, juegosDe, marcas } from './base.js';
import { cargarLiga, pendientesLiga, partidoLiga, cierre } from './liga.js';

const X = JUEGOS.jornada.textos.inicio;
const pieza = (ruta, titulo, texto, boton) => html`<a class="pieza ancha plan-equipo ju-reto" href="#/desafios${ruta}">${icono('juegos')}<span><strong>${titulo}</strong><small>${texto}</small></span><b>${boton}</b></a>`;
export function tarjetaReto() {
  if (!JUEGOS.activo || !JUEGOS.inicio) return '';
  cargarLiga();
  const { faltan, nuevos } = pendientesLiga(), nombres = l => l.map(j => (l.length > 1 && JUEGOS.jornada.corto[j.liga]) || j.nombre).join(' · ');
  if (faltan.length) return pieza(faltan.length === 1 ? `/${faltan[0].clave}` : '', X.hacer, html`${nombres(faltan)}<br>${cierre(partidoLiga(faltan[0].clave))}`, JUEGOS.textos.jugar);
  if (nuevos.length) return pieza(nuevos.length === 1 ? `/${nuevos[0].clave}` : '', X.nuevo, nuevos.map(j => `${j.nombre}: ${j.mio.puntos}`).join(' · '), X.ver);
  const hoy = pendientesHoy();
  if (!hoy.length || !hayDatos()) return '';
  const { racha } = marcas(), empezado = hoy.length < juegosDe('diario').length;
  return pieza(hoy.length === 1 ? `/${hoy[0].clave}` : '', JUEGOS.textos.reto, html`${nombres(hoy)}${racha > 1 && !empezado && html`<br>Llevas ${racha} ${JUEGOS.textos.marcas.racha[1]}`}`, JUEGOS.textos.jugar);
}
