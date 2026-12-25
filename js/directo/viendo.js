// Quién está viendo el partido en directo ahora: sus fotos y cuántos son, solo dentro de esa pantalla. Se ajusta en DIRECTO.viendo.
//
// Mientras se tiene abierta la pantalla de un partido que se está jugando, el móvil se apunta en el canal de ese partido (Presence, de
// Supabase Realtime). No se guarda nada en la base de datos: al salir de la pantalla o de la app, se borra solo.
//
// OJO: el canal es público y lo que dice un móvil se puede falsear. No sirve para dar permisos, ni debe llevar más que de quién se trata.
import { DIRECTO } from '../config.js';
import { estado, partido, persona, esTecnico, alCambiar } from '../datos.js';
import { miPersona, confirmado } from '../identidad.js';
import { porPlantilla, demarcacion, funcionTecnico } from '../calculos.js';
import { html, icono, avatar, alias, hoja } from '../ui.js';
import { enJuego } from '../directo.js';
import { canal } from './canal.js';

const V = DIRECTO.viendo, T = DIRECTO.textos.viendo;
const dentro = new Map(); // quién -> hasta cuándo se le ve; Infinity mientras siga conectado
let reloj = 0;

/** Los demás que lo están viendo, por el orden de la plantilla y al final el cuerpo técnico. Solo gente del equipo, venga lo que venga por el canal. */
function otros() {
  const ids = [...dentro.keys()].filter(id => id !== miPersona() && persona(id));
  return [...ids.filter(id => !esTecnico(id)).sort((a, b) => porPlantilla(persona(a), persona(b))), ...ids.filter(esTecnico)];
}
function repasar() {
  const ahora = Date.now();
  dentro.forEach((hasta, id) => { if (hasta <= ahora) dentro.delete(id); });
  clearTimeout(reloj);
  const siguiente = Math.min(...dentro.values());
  if (siguiente < Infinity) reloj = setTimeout(repasar, siguiente - ahora + 50);
  repintar();
  dispatchEvent(new Event('cdv:viendo'));
}
/** Los conectados ahora. Quien se acaba de ir se queda un momento: puede haber mirado otra app y volver. */
function poner(ids) {
  const hasta = Date.now() + V.margen * 1000;
  dentro.forEach((h, id) => { if (h === Infinity && !ids.includes(id)) dentro.set(id, hasta); });
  ids.forEach(id => dentro.set(id, Infinity));
  repasar();
}

// ---- El canal ---------------------------------------------------------------------------
/** A nombre de quién hay que estar: su id, '' para mirar sin salir, o null para no estar. */
function quien() {
  // Solo sale con su nombre cuando el servidor confirma que es suyo: este móvil puede recordar uno que ya se ha liberado.
  if (miPersona()) return confirmado() ? miPersona() : null;
  return estado.esEditor || V.ven === 'TODOS' ? '' : null;
}
const ajustar = canal({
  cual() {
    const id = /^#\/partido\/([\w-]+)\/directo\/?$/.exec(location.hash)?.[1], yo = quien();
    return V.activo && !document.hidden && estado.cargado && yo !== null && id && enJuego(partido(id)) ? `${id}|${yo}` : null;
  },
  abrir(cliente, cual) {
    const [id, yo] = cual.split('|'), c = cliente.channel(`viendo:${id}`, { config: { presence: { enabled: true, ...(yo && { key: yo }) } } });
    c.on('presence', { event: 'sync' }, () => poner(Object.keys(c.presenceState())));
    // Si se corta la red, la librería vuelve a entrar sola y pasa otra vez por SUBSCRIBED.
    return c.subscribe(s => { if (s === 'SUBSCRIBED') { if (yo) c.track({}).catch(() => {}); } else poner([]); });
  },
  cerrar() { dentro.clear(); repasar(); },
});
if (DIRECTO.activo && V.activo) {
  alCambiar(ajustar); // empieza o acaba el partido, llegan los datos, o entra o sale un gestor
  for (const cuando of ['hashchange', 'cdv:jugador', 'online', 'pageshow']) addEventListener(cuando, ajustar);
  document.addEventListener('visibilitychange', ajustar);
  ajustar();
}

// ---- Lo que se ve -----------------------------------------------------------------------
const cara = id => html`<li data-id="${id}">${avatar(persona(id))}</li>`;
const cuenta = n => html`<b>${n}</b> ${miPersona() ? T.contigo : T.otros}`;
/** Las fotos y cuántos son. Está siempre, escondido mientras no haya nadie más, y se pone al día solo. */
export function viendolo() {
  if (!V.activo) return '';
  const ids = otros();
  return html`<button type="button" class="dv-viendo" data-accion="viendo" data-viendo ${!ids.length && 'hidden'}><ul>${ids.slice(0, V.caras).map(cara)}</ul><span>${cuenta(ids.length)}</span></button>`;
}
/** Cambia solo quien entra o sale, para que las demás fotos no se muevan. */
function repintar() {
  const caja = document.querySelector('[data-viendo]');
  if (!caja) return;
  const ids = otros(), [ul, texto] = caja.children, hay = new Map([...ul.children].map(li => [li.dataset.id, li]));
  ul.replaceChildren(...ids.slice(0, V.caras).map(id => {
    if (hay.has(id)) return hay.get(id);
    const t = document.createElement('template');
    t.innerHTML = cara(id);
    t.content.firstElementChild.classList.add('entra');
    return t.content.firstElementChild;
  }));
  if (ids.length) texto.innerHTML = cuenta(ids.length);
  caja.hidden = !ids.length;
}

/** Quiénes son, con su nombre. Se pone al día mientras está abierta. */
export function verViendo() {
  hoja({
    titulo: T.titulo, boton: 'Cerrar', cuerpo: html`<p>${T.nota}</p><ul class="lista" data-gente></ul>`, alEnviar() {},
    alMontar(form, { cerrar }) {
      const pintar = () => {
        form.querySelector('[data-gente]').innerHTML = html`${otros().map(id => html`<li><a class="fila" href="#/${esTecnico(id) ? `tecnico/${id.slice(1)}` : `jugador/${id}`}">${avatar(persona(id))}<span class="cuerpo"><strong>${alias(persona(id))}</strong>
          <small>${(esTecnico(id) ? funcionTecnico(persona(id)) : demarcacion(persona(id))) || (esTecnico(id) ? 'Cuerpo técnico' : 'Jugador')}</small></span>${icono('siguiente')}</a></li>`)}`;
      };
      addEventListener('cdv:viendo', pintar);
      form.closest('dialog').addEventListener('close', () => removeEventListener('cdv:viendo', pintar));
      form.addEventListener('click', e => { if (e.target.closest('a')) cerrar(); });
      pintar();
    },
  });
}
