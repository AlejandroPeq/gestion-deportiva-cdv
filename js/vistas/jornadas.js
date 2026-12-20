// Resto de equipos: los resultados de todo el grupo, jornada a jornada (supabase/25_jornadas_liga.sql).
// Es una forma de ver la pestaña Resultados (js/vistas/partidos.js).
// Se elige la jornada en una fila deslizable; nuestro partido sale el primero y destacado.
// La sincronización saca los resultados de las actas cerradas, antes de que la RFFM los
// ponga en su calendario.
import { estado, config } from '../datos.js';
import { html, vacio, dia, diaISO } from '../ui.js';
import { nombreEquipo } from './comunes.js';
import { CLUB } from '../config.js';

let vista = null; // jornada elegida; se recuerda al volver de un partido

const escudos = () => new Map(estado.clasificacion.filter(f => f.escudo_url).map(f => [f.rffm_equipo, f.escudo_url]));
const escudo = (url, nombre) => html`<span class="escudo" aria-hidden="true">${nombre.charAt(0)}${url
  && html`<img src="${url}" alt="" width="24" height="24" loading="lazy" decoding="async" referrerpolicy="no-referrer">`}</span>`;
/** Jornada que se abre: la última que ya ha empezado, o la primera si aún no ha empezado ninguna. */
function actual(js, porJornada) {
  // Por la fecha y no por el resultado: la RFFM adjudica de antemano los partidos de un equipo retirado.
  const hoy = diaISO();
  const empezadas = js.filter(j => porJornada.get(j).some(p => p.fecha && p.fecha <= hoy));
  return empezadas.at(-1) ?? js[0];
}

export const accionesJornadas = {
  // Sin repintar la vista: la marca se desliza hasta la jornada pulsada, como en las pestañas
  // de abajo, y los partidos entran desde el lado hacia el que se va.
  'ver-jornada'(b) {
    const antes = vista, nueva = Number(b.dataset.valor);
    if (nueva === antes) return;
    vista = nueva;
    const fila = b.parentElement, caja = fila.parentElement.querySelector('.jr-cuerpo');
    fila.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    marcar(fila);
    fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    caja.innerHTML = cuerpo(agrupar()).s;
    caja.classList.remove('jr-entra-izq', 'jr-entra-der');
    void caja.offsetWidth; // reinicia la animación
    caja.classList.add(nueva > antes ? 'jr-entra-der' : 'jr-entra-izq');
  },
};

function agrupar() {
  const porJornada = new Map();
  for (const p of estado.partidos_liga.filter(x => x.temporada === estado.temporada)) porJornada.set(p.jornada, [...porJornada.get(p.jornada) ?? [], p]);
  return porJornada;
}
/** Lleva la marca de la fila de jornadas bajo el botón elegido. */
function marcar(fila, animar = true) {
  const b = fila.querySelector('[aria-pressed="true"]'), m = fila.querySelector('.jr-marca');
  if (!b || !m) return;
  m.classList.toggle('quieta', !animar);
  m.style.transform = `translateX(${b.offsetLeft}px)`;
  m.style.width = `${b.offsetWidth}px`;
}

export function jornadas() {
  const porJornada = agrupar();
  if (!porJornada.size) return vacio('Sin resultados del grupo', 'Los partidos de todos los equipos llegarán con la próxima actualización desde la RFFM.');
  const js = [...porJornada.keys()].sort((a, b) => a - b);
  if (!porJornada.has(vista)) vista = actual(js, porJornada);
  return html`
    <div class="jr-chips" role="group" aria-label="Jornada"><span class="jr-marca quieta" aria-hidden="true"></span>${js.map(j => html`<button type="button" data-accion="ver-jornada" data-valor="${j}" aria-pressed="${String(j === vista)}">J${j}</button>`)}</div>
    <div class="jr-cuerpo">${cuerpo(porJornada)}</div>`;
}

/** Cabecera y partidos de la jornada elegida. */
function cuerpo(porJornada) {
    const mio = config()?.rffm_equipo, logos = escudos();
    const nuestro = p => p.rffm_local === mio || p.rffm_visitante === mio;
    const partidos = [...porJornada.get(vista)].sort((a, b) => nuestro(b) - nuestro(a)
      || (a.fecha ?? '').localeCompare(b.fecha ?? '') || (a.hora ?? '99').localeCompare(b.hora ?? '99'));
    const fechas = [...new Set(partidos.map(p => p.fecha).filter(Boolean))].sort();
    // Nuestro partido abre su ficha.
    const enlace = () => estado.partidos.find(x => x.competicion === 'LIGA' && x.temporada === estado.temporada && x.jornada === vista)?.id;

    const equipo = (p, lado) => {
      const cod = p[`rffm_${lado}`], nombre = cod === mio ? CLUB.siglas : nombreEquipo(p[lado]);
      const gana = p.goles_local != null && (lado === 'local' ? p.goles_local > p.goles_visitante : p.goles_visitante > p.goles_local);
      return html`<span class="jr-eq ${lado === 'visitante' && 'v'} ${gana && 'gana'}">${escudo(logos.get(cod), nombre)}<span>${nombre}</span></span>`;
    };
    const fila = p => {
      const centro = p.goles_local != null ? html`<span class="jr-m">${p.goles_local} - ${p.goles_visitante}</span>`
        : html`<span class="jr-m jr-hora">${p.hora ? p.hora.slice(0, 5) : p.fecha ? dia(p.fecha) : '–'}</span>`;
      const dentro = html`${equipo(p, 'local')}${centro}${equipo(p, 'visitante')}`;
      const id = nuestro(p) && enlace();
      return html`<li>${id ? html`<a class="jr-p nuestro" href="#/partido/${id}">${dentro}</a>` : html`<div class="jr-p ${nuestro(p) && 'nuestro'}">${dentro}</div>`}</li>`;
    };

    return html`
      <header class="jr-cab"><h2>Jornada ${vista}</h2><span>${fechas.length ? fechas.map(f => dia(f)).join(' y ') : ''}</span></header>
      <ul class="jr-lista">${partidos.map(fila)}</ul>`;
}

/** Deja a la vista la jornada elegida en la fila de jornadas. */
export function centrarJornada(el) {
  const fila = el.querySelector('.jr-chips'), b = fila?.querySelector('[aria-pressed="true"]');
  if (!b) return;
  marcar(fila, false);
  fila.scrollLeft = b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2;
}
