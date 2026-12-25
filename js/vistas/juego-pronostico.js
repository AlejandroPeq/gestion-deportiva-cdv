// Pronosticador: el resultado, quién marca y qué va a pasar en el próximo partido. Lo común de las apuestas, en js/juegos/apuesta.js.
import { listos } from '../juegos/estilos.js';
import { JUEGOS, CLUB } from '../config.js';
import { jugador, partido } from '../datos.js';
import { html, icono, aliasCorto } from '../ui.js';
import { nombreEquipo } from './comunes.js';
import * as E from '../juegos/entrenador.js';
import { liga, partidoLiga } from '../juegos/liga.js';
import { vistaApuesta } from '../juegos/apuesta.js';
import { caras } from '../juegos/piezas.js';

await listos;
const P = JUEGOS.pronostico, X = P.textos, SUCESOS = Object.entries(P.sucesos);
const tope = b => Math.min(b.favor, liga().reglas.pronostico.goleadores);
const nombres = ids => ids.map(id => jugador(id)).filter(Boolean).map(aliasCorto);
/** Los dos marcadores, en el orden en que se dicen: primero, el de casa. */
const lados = (p, x) => { const l = [['favor', CLUB.siglas, x.favor], ['contra', nombreEquipo(p.rival), x.contra]]; return p.local_visitante === 'LOCAL' ? l : l.reverse(); };
const tanteo = (p, x) => lados(p, x).map(([, , n]) => n).join('-');
const cartel = (p, x) => html`<div class="ju-tanteo">${lados(p, x).map(([, n, g]) => html`<div><strong>${g}</strong><span>${n}</span></div>`)}</div>`;

function resumen(x, p, real) {
  const marca = bien => real && html`<i class="ju-sello ${bien ? 'bien' : 'mal'}">${icono(bien ? 'hecho' : 'cerrar')}</i>`, g = x.goleadores.filter(id => jugador(id));
  return html`${cartel(p, x)}<ul class="ju-dichos">
    <li><span class="cuerpo"><small>${X.goleadores}</small><strong>${g.length ? g.map(id => html`<span class="ju-nombre-si ${real && !real.goleadores.includes(id) && 'no'}">${aliasCorto(jugador(id))}</span>`) : X.nadie}</strong></span></li>
    ${SUCESOS.map(([k, t]) => { const dice = x.sucesos.includes(k), fue = real?.sucesos[k]; return html`<li><span class="cuerpo"><small>${t}</small><strong>${dice ? X.si : X.no}</strong></span>${real && fue != null && marca(fue === dice)}</li>`; })}</ul>`;
}

export default vistaApuesta('pronostico', {
  vacia: () => ({ favor: 1, contra: 0, goleadores: [], sucesos: [] }),
  abrir: mio => mio && { ...mio, goleadores: mio.goleadores.filter(id => jugador(id)?.activo), sucesos: [...mio.sucesos] },
  lista: () => true,
  editor(b) {
    const { p } = partidoLiga('pronostico'), n = tope(b);
    return html`<section class="ju-paso"><h2>${X.resultado}</h2><div class="ju-tanteo hacer">${lados(p, b).map(([k, equipo, g]) => html`<div><span>${equipo}</span><button type="button" data-accion="ju-gol" data-k="${k}" data-n="1" aria-label="Un gol más: ${equipo}">${icono('mas')}</button><strong aria-live="polite">${g}</strong><button type="button" data-accion="ju-gol" data-k="${k}" data-n="-1" aria-label="Un gol menos: ${equipo}" ${g === 0 && 'disabled'}>${icono('menos')}</button></div>`)}</div></section>
      <section class="ju-paso"><h2>${X.goleadores}</h2><p class="ju-nota">${n ? X.hasta.replace('{n}', n) : X.sinGoles}</p>${n > 0 && caras(E.elegibles().filter(x => x.jugador.posicion !== 'POR'), { accion: 'ju-marca', elegidos: b.goleadores, fuera: b.goleadores.length >= n ? new Set(E.elegibles().map(x => x.id).filter(id => !b.goleadores.includes(id))) : undefined })}</section>
      <section class="ju-paso"><h2>${X.sucesos}</h2><ul class="ju-sinos">${SUCESOS.map(([k, t]) => html`<li><span>${t}</span><span role="group" aria-label="${t}">${[[true, X.si], [false, X.no]].map(([v, s]) => html`<button type="button" data-accion="ju-suceso" data-k="${k}" data-v="${v ? 1 : ''}" aria-pressed="${String(b.sucesos.includes(k) === v)}">${s}</button>`)}</span></li>`)}</ul></section>`;
  },
  enviar: b => ['guardar_pronostico', { p_favor: b.favor, p_contra: b.contra, p_goleadores: b.goleadores, p_sucesos: b.sucesos }, { ...b }],
  resumen: (x, d, p) => resumen(x, p),
  titular(t, r) {
    const signo = Math.sign(t.favor - t.contra) === Math.sign(r.favor - r.contra);
    return [t.favor === r.favor && t.contra === r.contra ? X.exacto : signo ? (r.favor === r.contra ? X.empate : X.ganador) : X.fallo, t.puntos, ''];
  },
  detalle: (t, r) => [tanteo(partido(r.partido_id), t), ...nombres(t.goleadores)].join(' · '),
  resultado(r, t) {
    const p = partido(r.partido_id), g = nombres(r.goleadores);
    return html`<section class="panel ju-mio">${resumen(t, p, r)}</section>
      <section class="ju-paso"><h3>${X.real}</h3>${cartel(p, r)}<p class="ju-nota">${g.length ? g.join(', ') : X.nadie}</p></section>`;
  },
  acciones: ({ leer, cambiar }) => ({
    'ju-gol'(q) { const b = leer(), k = q.dataset.k; b[k] = Math.max(0, Math.min(15, b[k] + Number(q.dataset.n))); b.goleadores = b.goleadores.slice(0, tope(b)); cambiar(); return 'repintar'; },
    'ju-marca'(q) { const b = leer(), id = q.dataset.id; if (b.goleadores.includes(id)) b.goleadores = b.goleadores.filter(x => x !== id); else if (b.goleadores.length < tope(b)) b.goleadores = [...b.goleadores, id]; cambiar(); return 'repintar'; },
    'ju-suceso'(q) { const b = leer(), k = q.dataset.k; b.sucesos = q.dataset.v ? [...new Set([...b.sucesos, k])] : b.sucesos.filter(x => x !== k); cambiar(); return 'repintar'; },
  }),
});
