// Partidos de la temporada en dos pestañas, cada una con varias formas de verla:
//   Calendario: lista de lo que queda, línea de tiempo de la temporada o mes en cuadrícula.
//   Resultados: lista de lo jugado, evolución de puntos y goles, tarjetas de marcador o,
//   aparte, los resultados del resto de equipos jornada a jornada.
// La tercera pestaña, Clasificación, es otra vista.
import { estado } from '../datos.js';
import { partidosTemporada, balance, jugados } from '../calculos.js';
import { html, vacio, plural } from '../ui.js';
import { filaPartido, racha, PESTANAS_LIGA } from './comunes.js';
import { jornadas, accionesJornadas, centrarJornada } from './jornadas.js';
import { lineaTiempo, centrarLinea, mes, mesInicial, otroMes, evolucion, marcadores } from './temporada.js';

const VISTAS = {
  calendario: [['lista', 'Lista'], ['linea', 'Cronología'], ['mes', 'Mes']],
  resultados: [['lista', 'Lista'], ['evolucion', 'Evolución'], ['marcadores', 'Marcadores']],
};
// Separado de las vistas del equipo por una raya.
const APARTE = { resultados: [['liga', 'Resto de equipos']] };
const elegida = { calendario: 'lista', resultados: 'lista' };
let mesVisto = null;   // AAAA-MM del calendario mensual
let centrar = false;   // la línea de tiempo se centra en "hoy" solo al llegar

const titulo = (texto, n) => html`<header class="titulo-seccion"><h2 class="con-contador">${texto}<span class="contador"><b>${n}</b><span class="oculto"> partidos</span></span></h2></header>`;
const boton = (pestana, [v, t]) => html`<button type="button" data-accion="ver-como" data-valor="${v}" aria-pressed="${String(elegida[pestana] === v)}">${t}</button>`;
const selector = (pestana) => html`<div class="partidos-vista" role="group" aria-label="Forma de ver">${VISTAS[pestana].map(x => boton(pestana, x))}${APARTE[pestana] && html`<span class="partidos-raya" aria-hidden="true"></span>${APARTE[pestana].map(x => boton(pestana, x))}`}</div>`;

export default {
  seccion: 'partidos',
  pestanas: PESTANAS_LIGA,
  titulo: ([pestana]) => (pestana === 'resultados' ? 'Resultados' : 'Calendario'),
  acciones: {
    ...accionesJornadas,
    'ver-como'(b) {
      const pestana = location.hash.includes('resultados') ? 'resultados' : 'calendario';
      elegida[pestana] = b.dataset.valor;
      centrar = b.dataset.valor === 'linea';
      return 'repintar';
    },
    'cambiar-mes'(b) { mesVisto = otroMes(mesVisto, Number(b.dataset.valor)); return 'repintar'; },
  },
  alEntrar() { centrar = true; mesVisto = null; },
  pintar([pestana]) {
    const ps = partidosTemporada(estado);
    const b = balance(ps);
    const hechos = jugados(ps);
    // Un resultado con fecha futura (adjudicado por la RFFM) sigue en el calendario hasta su día.
    const porJugar = ps.filter(p => !hechos.includes(p));
    const resultados = pestana === 'resultados';
    const clave = resultados ? 'resultados' : 'calendario';
    const vista = elegida[clave];
    mesVisto ??= mesInicial(ps);

    let cuerpo;
    if (!ps.length) cuerpo = vacio('Calendario vacío', `Los partidos de la temporada ${estado.temporada} llegarán de la RFFM.`);
    else if (vista === 'liga') cuerpo = jornadas();
    else if (resultados && !hechos.length) cuerpo = vacio('Aún no hay resultados', `Los partidos de la temporada ${estado.temporada} aparecerán aquí cuando se jueguen.`);
    else if (vista === 'linea') cuerpo = lineaTiempo(ps);
    else if (vista === 'mes') cuerpo = mes(ps, mesVisto);
    else if (vista === 'evolucion') cuerpo = evolucion(ps);
    else if (vista === 'marcadores') cuerpo = marcadores(ps);
    else if (resultados) cuerpo = html`<section>${titulo('Jugados', hechos.length)}<ul class="lista">${[...hechos].reverse().map(filaPartido)}</ul></section>`;
    else cuerpo = porJugar.length
      ? html`<section>${titulo('Por jugar', porJugar.length)}<ul class="lista">${porJugar.map(filaPartido)}</ul></section>`
      : vacio('Temporada terminada', `Ya se han jugado los ${plural(ps.length, 'partido')} de la temporada ${estado.temporada}.`);

    return html`
      <header class="titulo-vista"><h1>Partidos</h1>${b.racha.length > 0 && racha(b.racha)}</header>
      ${ps.length > 0 && selector(clave)}
      <div class="partidos-cuerpo">${cuerpo}</div>`;
  },
  montar(el) {
    // "Resto de equipos" queda a la derecha de la fila: se deja a la vista la forma elegida.
    const elegido = el.querySelector('.partidos-vista [aria-pressed="true"]');
    if (elegido) elegido.parentElement.scrollLeft = Math.max(0, elegido.offsetLeft + elegido.offsetWidth - elegido.parentElement.clientWidth + 20);
    // La fila de jornadas se repinta al elegir una: se vuelve a dejar a la vista la elegida.
    if (elegida.resultados === 'liga' && location.hash.includes('resultados')) { centrarJornada(el); return; }
    if (!centrar) return;
    centrar = false;
    requestAnimationFrame(() => centrarLinea(el));
  },
};
