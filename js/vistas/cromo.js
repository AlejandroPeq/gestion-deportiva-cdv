// Cromo del jugador: la carta de la plantilla y la cabecera de su ficha.
// La silueta sale del escudo del club. Todo se mide en `cqw` (ancho del propio
// cromo), así que se ve igual a cualquier tamaño.
import { DEMARCACION, demarcacion, funcionTecnico, esPortero } from '../calculos.js';
import { html, icono, imgFoto, tono, partirNombre, marcaDe } from '../ui.js';
import { MARCA, PORTEROS, PARTIDOS_DE, CROMO } from '../config.js';

// Sin foto: una silueta, como un cromo por descubrir.
const SILUETA = html`<svg class="cromo-silueta" viewBox="0 0 200 220" aria-hidden="true"><path d="M100 14c22 0 35 15 35 39 5 0 5 14-1 18-2 13-8 22-15 29v18c5 10 20 14 39 20 24 8 33 24 38 82H4c5-58 14-74 38-82 19-6 34-10 39-20v-18c-7-7-13-16-15-29-6-4-6-18-1-18 0-24 13-39 35-39z"/><path d="M76 126c4 13 13 20 24 20s20-7 24-20M36 172l-5 48M164 172l5 48"/></svg>`;

const cifra = (texto, valor) => html`<span><i>${texto}</i><b>${valor}</b></span>`;

/** Los datos que no son partidos: [nombre, valor]. Los partidos salen de PARTIDOS_DE. */
const DATOS = {
  goles: ['Goles', s => s?.goles ?? 0],
  encajados: [PORTEROS.corto, s => s?.encajados ?? '–'],
  asistencias: ['Asist.', s => s?.asistencias ?? 0],
  minutos: ['Minutos', s => s?.minutos ?? 0],
  tarjetas: ['Tarjetas', s => html`${s?.amarillas ?? 0}<i class="tarjeta amarilla"></i>${s?.rojas ?? 0}<i class="tarjeta roja"></i>`],
};
const dato = (k, s) => (PARTIDOS_DE[k] ? cifra(PARTIDOS_DE[k][0], s?.[k] ?? 0) : cifra(DATOS[k][0], DATOS[k][1](s)));

/** Qué datos lleva se elige en CROMO (js/config.js). `s`: sus estadísticas de la temporada. `dorsal`: el suyo o el que más usa en las actas. */
export function cromo(j, s, dorsal) {
  const { grande, pequeno } = partirNombre(j), datos = CROMO[esPortero(j) ? 'portero' : 'jugador'];
  return html`<span class="cromo ${tono(j)}" style="--filas:${Math.ceil(datos.length / 2)}" ${marcaDe(j)}>
    <span class="cromo-marco"></span>
    <span class="cromo-dentro">
      <b class="cromo-fondo" aria-hidden="true">${dorsal ?? ''}</b>
      ${j.foto_url ? imgFoto(j.foto_url, { clase: 'cromo-foto' }) : SILUETA}
    </span>
    <span class="cromo-lado">
      ${dorsal != null && html`<b class="cromo-dorsal"><span class="oculto">Dorsal </span>${dorsal}</b>`}
      ${j.posicion && html`<abbr title="${demarcacion(j)}">${DEMARCACION[j.posicion_detalle] ? j.posicion_detalle : j.posicion}</abbr>${icono(j.posicion)}`}
      <img src="${MARCA.logo}" alt="" width="30" height="34">
    </span>
    <span class="cromo-nombre" style="--letras:${Math.max(grande.length, 7)}"><strong>${grande}</strong>${pequeno && html`<small>${pequeno}</small>`}</span>
    <span class="cromo-datos">
      ${datos.map(k => dato(k, s))}
    </span>
    <span class="cromo-brillo"></span>
  </span>`;
}

/** Cromo reducido, sin nombre ni estadísticas, para podios. Sin jugador: silueta. */
export const miniCromo = (j, dorsal) => html`<span class="cromo cromo-mini ${tono(j)}" ${marcaDe(j)} aria-hidden="true">
  <span class="cromo-marco"></span><span class="cromo-dentro">${j?.foto_url ? imgFoto(j.foto_url, { clase: 'cromo-foto', perezosa: false }) : SILUETA}</span>
  ${dorsal != null && html`<span class="cromo-lado"><b class="cromo-dorsal">${dorsal}</b></span>`}<span class="cromo-brillo"></span></span>`;

// ---- Cromo del cuerpo técnico ---------------------------------------------------
// Mismo cromo que el de los jugadores. En vez del dorsal lleva el puesto (1º o 2º
// entrenador) y unas siglas; los datos son su balance en los partidos de su acta.
const SIGLAS = {
  'Primer entrenador': ['1º', 'ENT'], 'Segundo entrenador': ['2º', 'ENT'], 'Entrenador de porteros': [null, 'POR'],
  'Preparador físico': [null, 'PF'], Delegado: [null, 'DEL'], 'Encargado de material': [null, 'MAT'], Fisioterapeuta: [null, 'FIS'], Auxiliar: [null, 'AUX'],
};
const SIGLAS_CARGO = { TECNICO: 'TÉC', DELEGADO: 'DEL', AUXILIAR: 'AUX' };
const ENTRENADORES = ['Primer entrenador', 'Segundo entrenador', 'Entrenador de porteros', 'Preparador físico'];
/** Color del cromo según el rol: entrenadores, delegado y el resto. */
function tonoTecnico(m) {
  const f = funcionTecnico(m);
  if (ENTRENADORES.includes(f)) return 'p-TEC';
  if (f === 'Delegado') return 'p-DLG';
  return m.funcion_manual ? 'p-X' : m.cargo === 'TECNICO' ? 'p-TEC' : m.cargo === 'DELEGADO' ? 'p-DLG' : 'p-X';
}

/** `s`: su balance (estadisticasTecnico). */
export function cromoTecnico(m, s) {
  const { grande, pequeno } = partirNombre({ nombre: m.nombre, apodo: m.apodo });
  const [puesto, siglas] = SIGLAS[funcionTecnico(m)] ?? [null, SIGLAS_CARGO[m.cargo] ?? 'STAFF'];
  return html`<span class="cromo cromo-tecnico ${tonoTecnico(m)}" ${marcaDe(m)}>
    <span class="cromo-marco"></span>
    <span class="cromo-dentro">
      <b class="cromo-fondo" aria-hidden="true">${puesto ?? ''}</b>
      ${m.foto_url ? imgFoto(m.foto_url, { clase: 'cromo-foto' }) : SILUETA}
    </span>
    <span class="cromo-lado">
      ${puesto && html`<b class="cromo-dorsal">${puesto}</b>`}
      <abbr title="${funcionTecnico(m)}">${siglas}</abbr>${icono('pizarra')}
      <img src="${MARCA.logo}" alt="" width="30" height="34">
    </span>
    <span class="cromo-nombre" style="--letras:${Math.max(grande.length, 7)}"><strong>${grande}</strong><small>${m.apodo ? funcionTecnico(m) : `${funcionTecnico(m)}${pequeno ? ` · ${pequeno}` : ''}`}</small></span>
    <span class="cromo-datos">
      ${cifra('Partidos', s?.pj ?? 0)}${cifra('% puntos', s?.porcentaje != null ? `${s.porcentaje}%` : '–')}
      ${cifra('Victorias', s?.v ?? 0)}${cifra('Empates', s?.e ?? 0)}
      ${cifra('Derrotas', s?.d ?? 0)}${cifra('Puntos', s?.puntos ?? 0)}
    </span>
    <span class="cromo-brillo"></span>
  </span>`;
}

/** Inclina el cromo siguiendo el puntero (ficha del jugador). */
export function inclinar(zona) {
  const c = zona?.querySelector('.cromo');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  zona.addEventListener('pointermove', e => {
    const r = zona.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.setProperty('--gx', `${x * 26}deg`);
    c.style.setProperty('--gy', `${y * -18}deg`);
    c.style.setProperty('--luz', `${50 + x * 110}%`);
  });
  zona.addEventListener('pointerleave', () => ['--gx', '--gy', '--luz'].forEach(p => c.style.removeProperty(p)));
}
