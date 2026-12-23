// Disponibilidad en ordenador y tablet: una fila por jugador con su respuesta y su nota, y al lado con cuántos se cuenta.
// Quien no es gestor ve lo suyo, como en el móvil.
import { html, icono, diaLargo, fichas, dia, plural, alias } from '../ui.js';
import { demarcacion, POSICIONES } from '../calculos.js';
import { volver, nombreEquipo } from '../vistas/comunes.js';
import { verTodos, admite, repaso, cuantos, barra, partidosAbiertos, contesto, tarjetaPartido } from '../disponibilidad.js';
import { miPartido, lineas, deLosEntrenos } from '../vistas/disponibilidad.js';
import { cabeza, tabla, persona, chip, panel } from './piezas.js';

const TONO = { SI: 'bien', DUDA: 'aviso', NO: 'mal', FALTA: 'falta' }, TEXTO = { SI: 'Puede', DUDA: 'Duda', NO: 'No puede', FALTA: 'Sin responder' }, ORDEN = ['FALTA', 'NO', 'DUDA', 'SI'];
let ver = 'TODOS';

export default base => ({
  acciones: { 'm-ver-respuestas': b => { ver = b.dataset.valor; return 'repintar'; } },
  pintar(params) {
    const p = miPartido();
    const otro = base.pintar(params); // también pide los entrenos la primera vez
    if (!verTodos() || !p || !admite(p)) return otro;
    const [id] = params, g = repaso(p), n = cuantos(g), abiertos = id ? [] : partidosAbiertos().slice(0, 4);
    const filas = ORDEN.flatMap(k => g[k].map(x => ({ ...x, k }))).filter(f => ver === 'TODOS' || f.k === ver);
    const nota = f => [f.sancion, f.r?.nota, f.baja && `De baja: ${f.baja.toLowerCase()}`, f.r?.por_gestor && 'Apuntado por un gestor'].filter(Boolean).join(' · ');
    return html`${volver(id ? `partido/${id}` : 'inicio', id ? 'Partido' : 'Inicio')}
      ${cabeza({ titulo: 'Disponibilidad', pie: `${nombreEquipo(p.rival)} · ${diaLargo(p.fecha)}`, medio: abiertos.length > 1 && fichas('partido-elegido', abiertos.map(x => [x.id, `${dia(x.fecha)} · ${nombreEquipo(x.rival)}`]), p.id, 'Partido') })}
      <div class="m-con-lado"><div>${fichas('m-ver-respuestas', [['TODOS', 'Todos'], ...ORDEN.filter(k => n[k]).map(k => [k, `${TEXTO[k]} · ${n[k]}`])], ver, 'Respuesta')}
        ${tabla({ clave: 'disponibles', etiqueta: 'Respuestas', filas, abrir: f => ({ accion: 'apuntar', id: f.jugador.id }), columnas: [
          { c: 'nombre', t: 'Jugador', v: f => alias(f.jugador), h: f => persona(f.jugador) },
          { c: 'posicion', t: 'Posición', v: f => Object.keys(POSICIONES).indexOf(f.jugador.posicion), h: f => demarcacion(f.jugador) || '–' },
          { c: 'respuesta', t: 'Respuesta', v: f => ORDEN.indexOf(f.k), h: f => chip(TEXTO[f.k], TONO[f.k]) },
          { c: 'nota', t: 'Nota', v: nota, h: f => html`<span class="m-motivo">${nota(f) || '–'}</span>` },
          { c: 'editar', t: '', largo: 'Cambiar', clase: 'boton-col', h: () => html`<span class="m-icono">${icono('editar')}</span>` }] })}</div>
        <div class="m-pila">${panel({ titulo: `${plural(n.SI, 'puede', 'pueden')} ir`, clase: 'dsp-panel' }, html`<div class="m-hueco">${barra(n)}</div>${lineas(g)}`)}
          <div class="m-panel m-hacer"><a class="boton principal ancho" href="#/partido/${p.id}/convocatoria">${icono('plantilla')}Convocar</a>
            ${n.FALTA > 0 && html`<button type="button" class="boton ancho" data-accion="avisar-disponibles">${icono('campana')}Avisar a los ${n.FALTA} que faltan</button>`}<button type="button" class="boton ancho" data-accion="compartir-disponibles">${icono('compartir')}Compartir</button></div>
          ${contesto() && tarjetaPartido(p, true)}${!id && deLosEntrenos()}</div></div>`;
  },
});
