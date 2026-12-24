// Piezas comunes de Inteligencia deportiva. Clases con prefijo in-, en css/inteligencia.css.
import { html, icono, dia } from '../ui.js';
import { estaAbierta, nombreEquipo } from '../vistas/comunes.js';
import { decimal } from '../insights.js';
import { CLUB } from '../config.js';
import { config } from '../datos.js';

export const pc = v => `${Math.round(v * 100)} %`;
export const cifra = (n, max = 2) => decimal(n, max);
export const goles = (n, max = 2) => `${cifra(n, max)} ${n === 1 ? 'gol' : 'goles'}`;
export const conSigno = (n, max = 2) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${decimal(Math.abs(n), max)}`;
export const jornadaDe = p => (p.jornada ? `J${p.jornada}` : dia(p.fecha));
export const enCampo = p => `${jornadaDe(p)} · ${p.goles_favor}-${p.goles_contra} ${p.local_visitante === 'LOCAL' ? 'en casa con' : 'fuera con'} ${nombreEquipo(p.rival)}`;

/** El nombre de un equipo del grupo. El nuestro, en corto. */
export const nombreDe = (k, nombre) => (k === config()?.rffm_equipo ? CLUB.medio : nombreEquipo(nombre));

/** Un panel con su título, algo a la derecha y una explicación que se despliega. */
export const panel = ({ titulo, lado = '', clase = '', nota, clave }, dentro) => html`<section class="panel in-panel ${clase}">
  <header><h2>${titulo}</h2>${lado}</header>${dentro}${nota && pliegue(`in-${clave}`, nota)}</section>`;
/** Lo complementario, discreto y plegado. */
export const pliegue = (clave, texto, titulo = 'Cómo se calcula') => html`<details class="in-pliegue" data-plegable="${clave}" ${estaAbierta(clave) && 'open'}><summary>${titulo}${icono('abajo')}</summary><div>${texto}</div></details>`;
/** Cuando aún no hay datos para decir nada. */
export const espera = (texto, simbolo = 'reloj') => html`<p class="in-espera">${icono(simbolo)}<span>${texto}</span></p>`;
export const bed = b => html`<span class="in-bed" role="img" aria-label="${b.v} victorias, ${b.e} empates y ${b.d} derrotas">${[['V', b.v], ['E', b.e], ['D', b.d]].filter(([, n]) => n).map(([k, n]) => html`<i class="${k}" style="flex:${n}">${n}</i>`)}</span>`;
export const barra = (parte, clase = '') => html`<span class="in-barra ${clase}"><i style="--v:${Math.max(0, Math.min(1, parte)) * 100}%"></i></span>`;
/** `va`: hacia dónde se mueve la cifra; `bien`: si eso es bueno (1), malo (-1) o da igual (0). */
export const flecha = (va, bien) => (bien ? html`<b class="in-flecha ${va > 0 ? 'sube' : 'baja'} ${bien < 0 && 'mala'}">${icono('abajo')}</b>` : html`<b class="in-flecha igual" aria-hidden="true"></b>`);
/** El escudo de un equipo, con su inicial mientras llega. */
export const escudo = f => html`<span class="in-escudo" aria-hidden="true">${nombreEquipo(f.nombre ?? f.equipo).charAt(0)}${(f.escudo ?? f.escudo_url) && html`<img src="${f.escudo ?? f.escudo_url}" alt="" width="24" height="24" loading="lazy" decoding="async" referrerpolicy="no-referrer">`}</span>`;
