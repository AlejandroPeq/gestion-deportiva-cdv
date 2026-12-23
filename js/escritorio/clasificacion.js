// Clasificación en ordenador y tablet: la tabla completa, que se ordena, y al lado los goles de cada equipo.
import { estado, config } from '../datos.js';
import { html, vacio, plural } from '../ui.js';
import { nombreEquipo, tablaLiga, rachaLiga } from '../vistas/comunes.js';
import { cabeza, cifras, tabla, panel } from './piezas.js';

const signo = d => (d > 0 ? `+${d}` : String(d));
const media = (n, pj) => (pj ? (n / pj).toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : '–');

export default () => ({
  pintar() {
    const c = config(), filas = tablaLiga(estado, c), f = filas.find(x => x.rffm_equipo === c?.rffm_equipo);
    if (!filas.length) return html`${cabeza({ titulo: 'Clasificación' })}${vacio('Aún no hay clasificación', `La clasificación de la temporada ${estado.temporada} aparecerá con la próxima actualización desde la RFFM.`)}`;
    const puesto = (k, menos) => filas.filter(x => (menos ? x[k] < f[k] : x[k] > f[k])).length + 1, max = Math.max(...filas.flatMap(x => [x.gf, x.gc]), 1);
    const escudo = x => html`<span class="escudo" aria-hidden="true">${nombreEquipo(x.equipo).charAt(0)}${x.escudo_url && html`<img src="${x.escudo_url}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`}</span>`;
    const n = (k, t, largo, clase) => ({ c: k, t, largo, num: true, clase, v: x => x[k] });
    return html`${cabeza({ titulo: 'Clasificación', pie: [nombreEquipo(c?.grupo), filas[0].jornada && `Jornada ${filas[0].jornada}`].filter(Boolean).join(' · ') })}
      ${f && cifras([
        { t: 'Nuestro puesto', v: `${f.posicion}º`, d: f.posicion === 1 ? 'Líder' : `A ${plural(filas[0].puntos - f.puntos, 'punto')} del líder` },
        { t: 'Puntos', v: f.puntos, d: `${f.pj ? Math.round(f.puntos / (f.pj * 3) * 100) : 0}% de los posibles` },
        { t: 'Goles por partido', v: media(f.gf, f.pj), d: `${puesto('gf')}º ataque de ${filas.length}` },
        { t: 'Encajados por partido', v: media(f.gc, f.pj), d: `${puesto('gc', true)}ª defensa de ${filas.length}` },
        f.racha && { t: 'Últimos partidos', v: rachaLiga(f.racha), d: `${f.pg}G · ${f.pe}E · ${f.pp}P` }])}
      <div class="m-con-lado">${tabla({ clave: 'clasificacion', etiqueta: 'Clasificación', filas, elegida: x => x === f, columnas: [
        { c: 'equipo', t: 'Equipo', v: x => x.posicion, h: x => html`<span class="m-equipo-fila"><b>${x.posicion}</b>${escudo(x)}<strong>${nombreEquipo(x.equipo)}</strong>${x.puntos_sancion > 0 && html`<small class="texto-mal">−${x.puntos_sancion} sanción</small>`}</span>` },
        { c: 'racha', t: 'Racha', clase: 'media', h: x => rachaLiga(x.racha) }, n('pj', 'PJ', 'Partidos jugados'), n('pg', 'G', 'Ganados'), n('pe', 'E', 'Empatados'), n('pp', 'P', 'Perdidos'), n('gf', 'GF', 'Goles a favor'), n('gc', 'GC', 'Goles en contra'),
        { c: 'dg', t: 'DG', largo: 'Diferencia de goles', num: true, v: x => x.gf - x.gc, h: x => signo(x.gf - x.gc) }, { c: 'puntos', t: 'Puntos', num: true, v: x => x.puntos, h: x => html`<b>${x.puntos}</b>` }] })}
        ${panel({ titulo: 'Goles', clase: 'm-goles', lado: html`<small><i></i>A favor <i class="contra"></i>En contra</small>` }, html`<ol class="m-filas">${filas.map(x => html`<li ${x === f && html`aria-current="true"`}><span>${nombreEquipo(x.equipo)}</span><span class="m-doble"><i style="width:${x.gf / max * 100}%"></i><b>${x.gf}</b></span><span class="m-doble contra"><i style="width:${x.gc / max * 100}%"></i><b>${x.gc}</b></span></li>`)}</ol>`)}</div>`;
  },
});
