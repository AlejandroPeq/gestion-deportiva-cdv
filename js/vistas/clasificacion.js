// Clasificación del grupo, tal y como la publica la RFFM (sincronización semanal).
// Dos formas de verla: nuestro puesto con la tabla (cada equipo se despliega con su
// detalle) y los goles a favor y en contra de todo el grupo.
// Clases propias con prefijo cla-.
import { estado, config } from '../datos.js';
import { html, icono, vacio, dia, hora, plural } from '../ui.js';
import { PESTANAS_LIGA, nombreEquipo, tablaLiga, rachaLiga } from './comunes.js';

// La inicial queda debajo del escudo: si la imagen no carga, app.js la quita y se ve la inicial.
const escudo = f => html`<span class="escudo" aria-hidden="true">${nombreEquipo(f.equipo).charAt(0)}${f.escudo_url
  && html`<img src="${f.escudo_url}" alt="" width="24" height="24" loading="lazy" decoding="async" referrerpolicy="no-referrer">`}</span>`;

const signo = d => (d > 0 ? `+${d}` : String(d));
const diferencia = f => signo(f.gf - f.gc);
const media = (n, pj) => (pj ? (n / pj).toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : '–');
/** Puesto de cada equipo en una cifra (1 = el mejor). `menos`: mejor cuanto más baja. */
function puestos(filas, campo, menos = false) {
  const orden = [...filas].sort((a, b) => (menos ? a[campo] - b[campo] : b[campo] - a[campo]));
  return new Map(filas.map(f => [f, orden.findIndex(o => o[campo] === f[campo]) + 1]));
}

const VISTAS = [['tabla', 'Tabla'], ['goles', 'Goles']];
let vista = 'tabla';

/** Tarjeta grande con la posición del equipo. */
function miPuesto(f, filas, ataque, defensa) {
  const lider = filas[0];
  const distancia = lider.puntos - f.puntos;
  const texto = f.posicion === 1
    ? (filas[1] ? `${plural(f.puntos - filas[1].puntos, 'punto')} de ventaja sobre el segundo` : 'Líder')
    : `A ${plural(distancia, 'punto')} del líder`;
  return html`<section class="mi-puesto">
    <span class="luz" data-fluido></span>
    <span class="mi-puesto-arriba"><span>${nombreEquipo(f.equipo)}</span>${rachaLiga(f.racha)}</span>
    <strong class="mi-puesto-cifra">${f.posicion}<sup>º</sup></strong>
    <span class="mi-puesto-pie"><b>${f.puntos}</b> puntos · ${texto}</span>
    <span class="mi-puesto-datos cla-datos">
      <span><b>${f.pj}</b>Jugados</span><span><b>${f.pg}</b>Ganados</span><span><b>${f.pe}</b>Empates</span><span><b>${f.pp}</b>Perdidos</span>
      <span><b>${f.gf}</b>A favor · ${ataque}º</span><span><b>${f.gc}</b>En contra · ${defensa}º</span>
    </span>
  </section>`;
}

/** Goles a favor (derecha) y en contra (izquierda) de cada equipo, en el orden de la tabla. */
function goles(filas, nuestro) {
  const max = Math.max(...filas.flatMap(f => [f.gf, f.gc]), 1);
  return html`<section class="panel cla-goles"><h2>Goles en el grupo</h2>
    <p class="cla-goles-leyenda"><span><i class="contra"></i>En contra</span><span><i class="favor"></i>A favor</span></p>
    <ol>${filas.map(f => html`<li class="${f.rffm_equipo === nuestro && 'nuestro'}" title="${nombreEquipo(f.equipo)}: ${f.gf} a favor, ${f.gc} en contra">
      <span class="cla-goles-nombre"><b>${f.posicion}</b>${nombreEquipo(f.equipo)}</span>
      <span class="cla-barra contra"><i style="width:${f.gc / max * 100}%"></i><small>${f.gc}</small></span>
      <span class="cla-barra favor"><i style="width:${f.gf / max * 100}%"></i><small>${f.gf}</small></span>
    </li>`)}</ol></section>`;
}

function fila(f, nuestro, ataque, defensa, total) {
  const pts = f.pj ? Math.round(f.puntos / (f.pj * 3) * 100) : 0;
  return html`<li class="${nuestro && 'nuestro'}" ${nuestro && html`aria-current="true"`}><details>
    <summary class="cla-fila">
      <b class="puesto">${f.posicion}</b>${escudo(f)}
      <span class="equipo">${nombreEquipo(f.equipo)}${f.puntos_sancion > 0 && html`<small class="texto-mal"> −${f.puntos_sancion} sanción</small>`}</span>
      <span class="ancho">${rachaLiga(f.racha)}</span>
      <span>${f.pj}</span><span class="ancho">${f.pg}</span><span class="ancho">${f.pe}</span><span class="ancho">${f.pp}</span>
      <span>${f.gf}</span><span>${f.gc}</span><span class="ancho">${diferencia(f)}</span><b class="puntos">${f.puntos}</b>${icono('abajo')}
    </summary>
    <div class="cla-detalle">
      <span><b>${f.pg}-${f.pe}-${f.pp}</b>Ganados, empates y perdidos</span>
      <span><b>${diferencia(f)}</b>Diferencia de goles</span>
      <span><b>${media(f.gf, f.pj)}</b>Goles a favor por partido · ${ataque}º de ${total}</span>
      <span><b>${media(f.gc, f.pj)}</b>Goles en contra por partido · ${defensa}º de ${total}</span>
      <span><b>${pts}%</b>De los puntos posibles</span>
      ${f.racha && html`<span class="cla-racha">${rachaLiga(f.racha)}Últimos partidos</span>`}
    </div>
  </details></li>`;
}

export default {
  seccion: 'partidos',
  pestanas: PESTANAS_LIGA,
  titulo: () => 'Clasificación',
  acciones: { 'ver-como'(b) { vista = b.dataset.valor; return 'repintar'; } },
  pintar() {
    const c = config();
    const filas = tablaLiga(estado, c);
    const nuestra = filas.find(f => f.rffm_equipo === c?.rffm_equipo);
    const jornada = filas[0]?.jornada;
    const cuando = filas[0]?.actualizado_at;
    const ataque = puestos(filas, 'gf'), defensa = puestos(filas, 'gc', true);
    const cuerpo = () => (vista === 'goles' ? goles(filas, c?.rffm_equipo) : html`
        ${nuestra && miPuesto(nuestra, filas, ataque.get(nuestra), defensa.get(nuestra))}
        <section>
          <header class="titulo-seccion"><h2>${nombreEquipo(c?.grupo) || 'Liga'}</h2><span>${plural(filas.length, 'equipo')}</span></header>
          <div class="cla-tabla">
            <div class="cla-cabeza" aria-hidden="true"><span>#</span><span></span><span>Equipo</span><span class="ancho">Racha</span><span title="Jugados">PJ</span><span class="ancho" title="Ganados">G</span><span class="ancho" title="Empatados">E</span><span class="ancho" title="Perdidos">P</span><span title="Goles a favor">GF</span><span title="Goles en contra">GC</span><span class="ancho" title="Diferencia de goles">DG</span><span>Pts</span><span></span></div>
            <ol aria-label="Clasificación">${filas.map(f => fila(f, f.rffm_equipo === c?.rffm_equipo, ataque.get(f), defensa.get(f), filas.length))}</ol>
          </div>
          <p class="nota">Toca un equipo para ver su detalle.${cuando && ` ${c?.competicion ? `${nombreEquipo(c.competicion)}. ` : ''}Datos de la RFFM, actualizados el ${dia(cuando)} a las ${hora(cuando)}.`}</p>
        </section>`);
    return html`
      <header class="titulo-vista"><h1>Clasificación</h1>${jornada && html`<span>J${jornada}</span>`}</header>
      ${!filas.length ? vacio('Aún no hay clasificación', `La clasificación de la temporada ${estado.temporada} aparecerá con la próxima actualización desde la RFFM.`) : html`
        <div class="partidos-vista" role="group" aria-label="Forma de ver">${VISTAS.map(([v, t]) =>
          html`<button type="button" data-accion="ver-como" data-valor="${v}" aria-pressed="${String(v === vista)}">${t}</button>`)}</div>
        <div class="partidos-cuerpo">${cuerpo()}</div>`}`;
  },
};
