// Eventos del equipo: el próximo en grande, los que vienen y los que ya han sido.
import { listos } from '../eventos/estilos.js';
import { estado, hayTabla } from '../datos.js';
import { html, icono, dia, diaLargo, hora, plural, vacio, avatar } from '../ui.js';
import { flotante, cuentaAtras, listaLarga } from './comunes.js';
import { miJugador } from '../identidad.js';
import { tipoDe } from '../eventos.js';
import { euros, proximos, anteriores, asistentes, personas, falta, PENDIENTE, enVotacion, opciones, sitio, empezado, cuenta } from '../eventos/calculos.js';

await listos;

const formulario = (n, ...a) => import('../eventos/formularios.js').then(m => m[n](...a));
export const cuando = e => (e.fecha ? `${diaLargo(e.fecha)} · ${hora(e.fecha)}` : enVotacion(e.id, 'FECHA') ? 'Se está votando el día' : 'Día por decidir');

/** Qué hay que votar ahora: «3 menús y 2 días». */
function enJuego(e) {
  const n = c => (enVotacion(e.id, c) ? opciones(e.id, c).length : 0), p = n('PLAN'), f = n('FECHA');
  const lista = [p && plural(p, tipoDe(e).mesa ? 'menú' : 'opción', tipoDe(e).mesa ? 'menús' : 'opciones'), f && plural(f, 'día')].filter(Boolean);
  return lista.length ? `Se votan ${lista.join(' y ')}` : '';
}
/** Lo más importante para quien lo mira: su tarea pendiente o cómo va el evento. */
export function situacion(e) {
  if (e.cancelado) return html`<span class="etiqueta mal">Cancelado</span>`;
  if (!e.publicado_at) return html`<span class="etiqueta aviso">Borrador</span>`;
  const f = falta(e, miJugador());
  return f ? html`<span class="etiqueta ev-pendiente">${PENDIENTE[f]}</span>` : '';
}

function cartel(e) {
  const { van } = asistentes(e.id), n = personas(e), f = falta(e, miJugador()), c = cuenta(e), s = sitio(e);
  return html`<article class="cartel ev-cartel"><span class="luz" data-fluido></span>
    <a class="prox-enlace" href="#/evento/${e.id}" aria-label="Abrir ${e.titulo}"></a>
    <span class="cartel-arriba"><span>${tipoDe(e).texto}</span><span>${empezado(e) ? 'Ahora' : !e.publicado_at ? 'Borrador' : enJuego(e)}</span></span>
    <h1>${e.titulo}</h1>
    <p>${cuando(e)}${s.lugar && html`<br>${s.lugar}`}</p>
    <div class="ev-cartel-pie">
      ${n > 0 ? html`<span class="ev-caras" aria-hidden="true">${van.slice(0, 5).map(a => avatar(a.jugador))}</span><span>${n === 1 ? 'Va 1' : `Van ${n}`}</span>` : html`<span>Aún no se ha apuntado nadie</span>`}
      ${(c.cada ?? c.desde) != null && html`<b>${c.cada != null ? euros(c.cada) : c.desde === c.hasta ? euros(c.desde) : `${euros(c.desde)} a ${euros(c.hasta)}`}</b>`}</div>
    ${f && html`<span class="boton principal ev-cartel-boton">${PENDIENTE[f]}${icono('siguiente')}</span>`}
    ${!f && e.fecha && !empezado(e) && cuentaAtras(e.fecha)}
  </article>`;
}

function fila(e) {
  const [n, mes] = e.fecha ? dia(e.fecha).split(' ') : ['?', 'día'], cuantos = personas(e);
  return html`<li><a class="fila" href="#/evento/${e.id}">
    <span class="cuando"><strong>${n}</strong><small>${mes}</small></span>
    <span class="cuerpo"><strong>${e.titulo}</strong><small>${[tipoDe(e).texto, e.fecha && hora(e.fecha), cuantos > 0 && plural(cuantos, 'persona')].filter(Boolean).join(' · ')}</small></span>
    ${situacion(e)}${icono('siguiente')}</a></li>`;
}

export default {
  seccion: 'eventos',
  titulo: () => 'Eventos',
  acciones: {
    'nuevo-evento': () => formulario('formEvento'),
    'ayuda-eventos': () => import('../eventos/ayuda.js').then(m => m.ayuda()),
  },
  pintar() {
    if (!hayTabla('eventos')) {
      return estado.esEditor ? vacio('Falta un paso', 'Para usar los eventos, ejecuta 26_eventos.sql en Supabase y vuelve a abrir la app.')
        : vacio('Muy pronto', 'Aquí verás las comidas, cenas y planes del equipo, y podrás votar lo que más te apetezca.');
    }
    const [primero, ...resto] = proximos(), pasados = anteriores();
    const lista = xs => html`<ul class="lista">${xs.map(fila)}</ul>`;
    return html`
      <header class="titulo-vista"><h1>Eventos</h1><button type="button" class="boton-icono ev-info" data-accion="ayuda-eventos" aria-label="Cómo funciona">${icono('info')}</button></header>
      ${primero ? cartel(primero) : vacio('Nada en la agenda', estado.esEditor
        ? 'Crea una comida, una cena o cualquier plan. El equipo dice si va, vota el menú y ve lo que cuesta.'
        : 'Cuando haya una comida, una cena o un plan, podrás apuntarte y votar aquí.',
      estado.esEditor && html`<button type="button" class="boton principal" data-accion="nuevo-evento">${icono('mas')}Crear evento</button>`)}
      ${resto.length > 0 && html`<section><header class="titulo-seccion"><h2>Más adelante</h2></header>${lista(resto)}</section>`}
      ${pasados.length > 0 && html`<section><header class="titulo-seccion"><h2>Anteriores</h2></header>${pasados.length > 6
        ? listaLarga({ clave: 'eventos-pasados', primeros: lista(pasados.slice(0, 5)), resto: lista(pasados.slice(5)), texto: `Ver ${plural(pasados.length - 5, 'evento')} más` })
        : lista(pasados)}</section>`}
      ${(primero || pasados.length > 0) && flotante('nuevo-evento', 'Evento')}`;
  },
};
