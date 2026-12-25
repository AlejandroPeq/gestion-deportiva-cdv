// El reto del día en Inicio. Cuando ya se ha jugado todo, no sale.
import { JUEGOS } from '../config.js';
import { html, icono } from '../ui.js';
import { hayDatos, pendientesHoy, juegosDe, marcas } from './base.js';

export function tarjetaReto() {
  if (!JUEGOS.activo || !JUEGOS.inicio) return '';
  const faltan = pendientesHoy();
  if (!faltan.length || !hayDatos()) return '';
  const { racha } = marcas(), empezado = faltan.length < juegosDe('diario').length;
  return html`<a class="pieza ancha plan-equipo ju-reto" href="#/juegos${faltan.length === 1 && `/${faltan[0].clave}`}">${icono('juegos')}
    <span><strong>${JUEGOS.textos.reto}</strong><small>${faltan.map(j => j.nombre).join(' · ')}${racha > 1 && !empezado && html`<br>Llevas ${racha} ${JUEGOS.textos.marcas.racha[1]}`}</small></span><b>${JUEGOS.textos.jugar}</b></a>`;
}
