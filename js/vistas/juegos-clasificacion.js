// Desafíos > Clasificación: la general entre jugadores, que suma los tres juegos de la jornada, y la de cada uno.
import { listos } from '../juegos/estilos.js';
import { JUEGOS } from '../config.js';
import { jugador, estado } from '../datos.js';
import { miJugador } from '../identidad.js';
import { html, icono, avatar, aliasCorto, fichas, segmentos, vacio } from '../ui.js';
import { liga, situacion, falloLiga, cargarLiga, deJornada } from '../juegos/liga.js';
import { clasificacion, suma, sumaDiaria, deCuantos } from '../juegos/apuesta.js';
import { juegosDe } from '../juegos/base.js';
import { pestanasJuegos } from './juegos.js';

await listos;
const L = JUEGOS.jornada, X = L.textos, D = JUEGOS.diario.textos;
let cual = 'general', siempre = false, semana = true; // `siempre`: con todas las temporadas; `semana`: la de los diarios, desde el lunes

const podio = filas => { const tres = filas.slice(0, 3); return tres.length === 3 && html`<ol class="ju-podio">${[1, 0, 2].map(i => { const f = tres[i], j = jugador(f.jugador_id);
  return html`<li class="p${i + 1}">${avatar(j)}<strong>${aliasCorto(j)}</strong><span><b>${f.puntos}</b><i>${f.puesto}</i></span></li>`; })}</ol>`; };

export default {
  seccion: 'desafios',
  titulo: () => `${L.clasificacion} · ${JUEGOS.titulo}`,
  pestanas: pestanasJuegos,
  alEntrar([que]) { cual = que === 'diario' ? 'diario' : 'general'; siempre = false; semana = true; cargarLiga(); },
  acciones: {
    'ju-cual'(b) { cual = b.dataset.valor; return 'repintar'; },
    'ju-siempre'(b) { siempre = b.dataset.valor === 'si'; return 'repintar'; },
    'ju-semana'(b) { semana = b.dataset.valor === 'si'; return 'repintar'; },
    async 'ju-compartir'() { const d = liga(); (await import('../juegos/compartir.js')).compartir('clasificacion', { filas: filasDe(d), nombre: cual === 'general' ? L.general : cual === 'diario' ? D.nombre : JUEGOS.lista[cual].nombre, temporada: cual === 'diario' && semana ? D.semana : siempre ? X.historico : d.temporada, yo: miJugador() }); },
  },
  pintar() {
    cargarLiga();
    const d = liga(), titulo = html`<header class="titulo-vista ju-sala menor"><h1>${L.clasificacion}</h1>${d && html`<span>${d.temporada}</span>`}</header>`;
    if (!d) return html`${titulo}${situacion() === 'cargando' ? html`<div class="cargando"><i></i><i></i><i></i></div>` : vacio(X.noDisponible[0], estado.esEditor || situacion() === 'error' ? falloLiga() : X.noDisponible[1])}`;
    const filas = filasDe(d), general = cual === 'general', diario = cual === 'diario';
    return html`${titulo}<div class="ju-clasifica">${fichas('ju-cual', [['general', L.general], ...deJornada().map(j => [j.clave, L.corto[j.liga]]), ...(d.diario ? [['diario', D.corto]] : [])], cual, 'Clasificación')}
      ${general && d.historico && segmentos('ju-siempre', [['no', X.temporada], ['si', X.historico]], siempre ? 'si' : 'no', 'Desde cuándo')}
      ${diario && segmentos('ju-semana', [['si', D.semana], ['no', X.temporada]], semana ? 'si' : 'no', 'Desde cuándo')}
      ${filas.length ? html`${podio(filas)}<section class="panel">${clasificacion(filas, { debajo: general ? suma : diario ? sumaDiaria : deCuantos, columnas: diario ? [...juegosDe('diario').map(j => [j.clave, D.columnas[j.clave]]), ['dias', 'Días']] : general ? Object.entries(L.corto) : [['partidos', 'Partidos'], ['aciertos', 'Aciertos'], ['mejor', 'Mejor']] })}</section>
        ${(general || diario) && html`<p class="ju-nota">${general ? X.nota : D.nota}</p>`}<div class="ju-botones una"><button type="button" class="boton principal" data-accion="ju-compartir">${icono('compartir')}${JUEGOS.textos.compartir}</button></div>`
        : vacio(...(diario ? D.sinRanking : X.sinRanking))}</div>`;
  },
};
function filasDe(d) { return cual === 'diario' ? d.diario[semana ? 'semana' : 'temporada'] : cual === 'general' ? (siempre && d.historico) || d.general : d.juegos[JUEGOS.lista[cual].liga].ranking; }
