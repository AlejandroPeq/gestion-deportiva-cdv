// «Tu temporada», el resumen de cada jugador: la ventana que lo anuncia, su botón en Inicio y la vista previa del gestor.
// Sale dos veces por temporada y unos días cada una: se ajusta en WRAPPED (js/config.js). Las cuentas están en js/wrapped/calculos.js
// y las escenas, en js/wrapped/escenas.js. Estilos en css/wrapped.css, con prefijo wr-.
import { estado, alCambiar } from './datos.js';
import { html, icono, hoja, avatar, aliasCorto, mensaje, traer, dia, plural } from './ui.js';
import { miJugador, miTecnico, unido, elegirJugador } from './identidad.js';
import { porPlantilla, dorsales } from './calculos.js';
import { campoPersona, montarCampoPersona } from './personas.js';
import { deHoy, edicion, quedan, datosDe, hayDatos } from './wrapped/calculos.js';
import { WRAPPED } from './config.js';

if (!document.querySelector('link[data-wrapped]')) {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/wrapped.css' });
  l.dataset.wrapped = '';
  document.head.append(l);
}
const jugador = id => estado.jugadores.find(j => j.id === id);
const yo = () => (unido() ? jugador(miJugador()) : null);

async function abrir(j, e) {
  const d = datosDe(j, e);
  if (!hayDatos(d)) return mensaje(`${aliasCorto(j)} aún no tiene partidos ni entrenos esta temporada.`);
  try { (await traer(() => import('./wrapped/visor.js'))).abrirVisor(d); } catch (err) { mensaje(err.message, { error: true }); }
}

// ---- Inicio --------------------------------------------------------------------------------
/** El botón de Inicio, mientras dura. A quien no ha dicho quién es se lo pregunta; el cuerpo técnico no tiene. */
export function tarjetaWrapped() {
  const e = deHoy(), j = yo();
  if (!e || miTecnico() || (j && !hayDatos(datosDe(j, e)))) return '';
  const n = quedan(e), hasta = n <= 1 ? 'Último día para verlo' : `Te quedan ${plural(n, 'día')} para verlo`;
  return html`<button type="button" class="pieza ancha wr-tarjeta" data-accion="ver-wrapped"><b class="wr-tarjeta-dorsal" aria-hidden="true">${j ? dorsales(estado)(j) ?? '' : ''}</b>
    <span class="wr-tarjeta-texto"><span class="pieza-titulo">${e.titulo}</span><strong>${j ? `${aliasCorto(j)}, mira todo lo que has hecho` : 'Di quién eres y mira lo que has hecho'}</strong><small>${hasta}</small></span>
    <b class="wr-cta">Ver</b></button>`;
}
export const accionesWrapped = {
  async 'ver-wrapped'() {
    const e = deHoy();
    if (!e) return;
    if (!yo()) await elegirJugador({ texto: 'Para ver lo tuyo, di quién eres. Solo se elige una vez.', soloJugadores: true });
    if (yo()) { anotar(e, yo()); abrir(yo(), e); }
  },
};

// ---- La ventana que lo anuncia, una vez por edición -----------------------------------------
const VISTO = 'cdv:wrapped', marca = (e, j) => `${e.id}:${j.id}`;
const visto = (e, j) => { try { return localStorage.getItem(VISTO) === marca(e, j); } catch { return true; } };
const anotar = (e, j) => { try { localStorage.setItem(VISTO, marca(e, j)); } catch { /* modo privado */ } };
let esperando = false;
function mirar() {
  const e = estado.cargado && !esperando && deHoy(), j = e && yo();
  if (!j || visto(e, j)) return;
  // Sin molestar, igual que los cumpleaños: ni sobre la portada, ni con otra ventana abierta, ni en un entreno en directo.
  if (document.hidden || document.querySelector('dialog[open]') || !/^#\/\w/.test(location.hash) || /\/directo$/.test(location.hash)) {
    esperando = true;
    setTimeout(() => { esperando = false; mirar(); }, 2500);
    return;
  }
  if (!hayDatos(datosDe(j, e))) return;
  anotar(e, j);
  const d = hoja({
    titulo: `${aliasCorto(j)}, ${e.pasado}`, boton: 'Verlo', extra: html`<button type="button" class="boton" data-cerrar>Luego</button>`,
    cuerpo: html`<p>Tus minutos, tu mejor partido, tu socio en el campo y, al final, tu carta. Dura un minuto.</p><p>Lo tienes en Inicio ${quedan(e) <= 1 ? 'solo hoy' : `${plural(quedan(e), 'día')}`}.</p>`,
    alEnviar() { setTimeout(() => abrir(j, e)); },
  });
  d.classList.add('novedades', 'wr-aviso');
  d.querySelector('header').insertAdjacentHTML('afterbegin', html`<span class="wr-aviso-fondo" aria-hidden="true"><b>${dorsales(estado)(j) ?? ''}</b>${avatar(j)}</span>`.toString());
}
/** Arranca el aviso dentro de la app (lo llama app.js). */
export function vigilarWrapped() {
  if (!WRAPPED.activo) return;
  setTimeout(() => { alCambiar(mirar); addEventListener('hashchange', mirar); addEventListener('cdv:jugador', mirar); document.addEventListener('visibilitychange', mirar); mirar(); }, 3400);
}

// ---- Vista previa del gestor, desde su cuenta -------------------------------------------------
export function vistaPrevia() {
  const claves = Object.keys(WRAPPED.ediciones), listas = claves.map(edicion).filter(Boolean);
  if (!listas.length) return hoja({ titulo: 'Tu temporada', boton: 'Entendido', cuerpo: html`<p>Se podrá ver cuando esté el calendario de la liga.</p>`, alEnviar() {} });
  const cuando = e => (!e.activa ? 'Desactivada en la configuración' : `Sale del ${dia(e.desde)} al ${dia(ultimo(e))}`);
  hoja({
    titulo: 'Tu temporada: vista previa', boton: 'Ver',
    cuerpo: html`<p>Lo que verá cada jugador en Inicio, con los datos de hoy.</p>
      <fieldset class="campo"><legend>Edición</legend><div class="wr-ediciones">${listas.map((e, i) => html`<label><input type="radio" name="edicion" value="${e.clave}" ${i === 0 && 'checked'}><span><b>${e.titulo}</b><small>${cuando(e)}</small></span></label>`)}</div></fieldset>
      ${campoPersona('jugador', 'Jugador', miJugador() ?? '')}`,
    alMontar(form) { montarCampoPersona(form, 'jugador', { titulo: 'Jugador', pista: 'Elige un jugador', jugadores: estado.jugadores.filter(j => j.activo).sort(porPlantilla) }); },
    alEnviar(f) {
      const j = jugador(f.get('jugador')), e = edicion(f.get('edicion'));
      if (!j) throw new Error('Elige un jugador.');
      if (!hayDatos(datosDe(j, e))) throw new Error(`${aliasCorto(j)} aún no tiene partidos ni entrenos esta temporada.`);
      setTimeout(() => abrir(j, e));
    },
  });
}
const ultimo = e => { const d = new Date(`${e.hasta}T12:00`); d.setDate(d.getDate() - 1); return d.toISOString(); };
