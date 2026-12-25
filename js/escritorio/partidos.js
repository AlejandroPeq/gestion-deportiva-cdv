// Partidos en ordenador y tablet. Calendario: la temporada a la izquierda y, al lado, el partido elegido (js/escritorio/
// partido.js); o el mes en cuadrícula. Resultados: tabla con goleadores y balance, evolución y resto de equipos.
import { estado, config, jugador } from '../datos.js';
import { partidosTemporada, balance, jugados, deLiga, proximo, resultado, participacionesDe } from '../calculos.js';
import { html, vacio, dia, hora, aFecha, aliasCorto, fichas, plural } from '../ui.js';
import { flotante, nombreEquipo, equipos, marcaResultado, tipoPartido, racha, tablaLiga, chapaVivo } from '../vistas/comunes.js';
import { jornadas, accionesJornadas, centrarJornada } from '../vistas/jornadas.js';
import { MESES, mes, mesInicial, otroMes, evolucion } from '../vistas/temporada.js';
import { faltaEn } from '../pendientes.js';
import { cabeza, tabla, panel, maestro, montarMaestro, cifras } from './piezas.js';
import { detalle, accionesDetalle } from './partido.js';
import { liga } from './inicio.js';

const visto = { calendario: 'lista', resultados: 'lista' };
let mesVisto = null;

const donde = p => (p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera');
const marcador = p => { const [a, b] = equipos(p); return `${a[1]}-${b[1]}`; };
const goleadores = p => participacionesDe(estado, p.id).filter(x => x.goles > 0).sort((a, b) => b.goles - a.goles).map(x => `${aliasCorto(jugador(x.jugador_id))}${x.goles > 1 ? ` ${x.goles}` : ''}`).join(', ');

/** Toda la temporada, por meses. `actual`: el partido que se ve al lado. */
export function listaPartidos(actual) {
  let antes = '';
  return partidosTemporada(estado).map(p => {
    const m = MESES[aFecha(p.fecha).getMonth()], cambia = m !== antes, [n] = dia(p.fecha).split(' '), aviso = faltaEn(p.id);
    antes = m;
    return html`${cambia && html`<h3>${m}</h3>`}<a class="m-fila partido" href="#/partido/${p.id}" ${p.id === actual && html`aria-current="true"`}><span class="m-dia"><b>${n}</b>${p.jornada ? `J${p.jornada}` : ''}</span>
      <span><strong>${nombreEquipo(p.rival)}</strong><small>${aviso ? html`<span class="texto-aviso">${aviso}</span>` : html`${tipoPartido(p)}${donde(p)}`}</small></span>
      ${p.estado === 'JUGADO' ? html`<b class="m-marcador">${marcador(p)}</b>${marcaResultado(p)}` : chapaVivo(p) || html`<span class="m-chip">${p.estado === 'APLAZADO' ? 'Aplazado' : hora(p.fecha) === '00:00' ? 'Sin hora' : hora(p.fecha)}</span>`}</a>`;
  });
}

function calendario(ps) {
  if (visto.calendario === 'mes') { mesVisto ??= mesInicial(ps); return html`<div class="m-mes">${mes(ps, mesVisto)}</div>`; }
  const p = proximo(ps) ?? jugados(ps).at(-1) ?? ps[0];
  return maestro('partidos', listaPartidos(p.id), detalle(p.id));
}
function resultados(hechos, b) {
  if (visto.resultados === 'liga') return html`<div class="m-con-lado"><div class="m-panel m-jornadas">${jornadas()}</div>${panel({ titulo: 'Clasificación', ruta: 'clasificacion', enlace: 'Completa' }, liga(tablaLiga(estado, config()), config()?.rffm_equipo, 15))}</div>`;
  if (!hechos.length) return vacio('Aún no hay resultados', `Los partidos de la temporada ${estado.temporada} aparecerán aquí cuando se jueguen.`);
  if (visto.resultados === 'evolucion') return html`<div class="m-evolucion">${evolucion(deLiga(hechos))}</div>`;
  const mitad = (t, xs) => { const r = balance(xs); return { t, v: `${r.v}-${r.e}-${r.d}`, d: `${r.v * 3 + r.e} puntos · goles ${r.gf}-${r.gc}` }; }, suyos = deLiga(hechos);
  return html`${cifras([mitad('Balance de liga', suyos), mitad('En casa', suyos.filter(p => p.local_visitante === 'LOCAL')), mitad('Fuera', suyos.filter(p => p.local_visitante !== 'LOCAL')),
    b.pj > 0 && { t: 'Porterías a cero', v: b.cero, d: `en ${plural(b.pj, 'partido')}` }, b.racha.length > 0 && { t: 'Últimos partidos', v: racha(b.racha), d: 'de más antiguo a más reciente' }])}
  ${tabla({ clave: 'resultados', etiqueta: 'Partidos jugados', filas: [...hechos].reverse(), abrir: p => ({ ruta: `partido/${p.id}` }), columnas: [
    { c: 'rival', t: 'Rival', v: p => nombreEquipo(p.rival), h: p => html`<strong>${nombreEquipo(p.rival)}</strong>` },
    { c: 'jornada', t: 'Jornada', num: true, v: p => p.jornada ?? 0, h: p => (p.jornada ? `J${p.jornada}` : tipoPartido(p)) },
    { c: 'fecha', t: 'Fecha', num: true, v: p => p.fecha, h: p => dia(p.fecha) },
    { c: 'donde', t: 'Dónde', v: donde }, { c: 'marcador', t: 'Marcador', num: true, v: p => p.goles_favor - p.goles_contra || .1, h: p => html`<b class="m-marcador">${marcador(p)}</b>` },
    { c: 'resultado', t: 'Resultado', v: p => ({ V: 0, E: 1, D: 2 })[resultado(p)], h: marcaResultado },
    { c: 'goles', t: 'Goleadores', clase: 'media', v: goleadores, h: p => html`<span class="m-motivo">${goleadores(p) || '–'}</span>` }] })}`;
}

export default () => ({
  alEntrar() { mesVisto = null; },
  acciones: {
    ...accionesJornadas, ...accionesDetalle,
    'ver-como'(b) { visto[location.hash.includes('resultados') ? 'resultados' : 'calendario'] = b.dataset.valor; return 'repintar'; },
    'cambiar-mes'(b) { mesVisto = otroMes(mesVisto, Number(b.dataset.valor)); return 'repintar'; },
  },
  pintar([pestana]) {
    const ps = partidosTemporada(estado), hechos = jugados(ps), es = pestana === 'resultados', k = es ? 'resultados' : 'calendario';
    if (!ps.length) return html`${cabeza({ titulo: 'Partidos' })}${vacio('Calendario vacío', `Los partidos de la temporada ${estado.temporada} llegarán de la RFFM.`)}${flotante('nuevo-partido', 'Partido')}`;
    const modos = es ? [['lista', 'Nuestros'], ['evolucion', 'Evolución'], ['liga', 'Resto de equipos']] : [['lista', 'Temporada'], ['mes', 'Mes']];
    return html`${cabeza({ titulo: es ? 'Resultados' : 'Partidos', pie: `${hechos.length} jugados · ${ps.length - hechos.length} por jugar`, lado: fichas('ver-como', modos, visto[k], 'Forma de ver') })}
      ${es ? resultados(hechos, balance(deLiga(ps))) : calendario(ps)}${flotante('nuevo-partido', 'Partido')}`;
  },
  montar(el) { if (el.querySelector('.jr-chips')) centrarJornada(el); montarMaestro(el); },
});
