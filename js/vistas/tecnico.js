// Ficha de un miembro del cuerpo técnico: su cromo y su balance en los partidos
// en que figura en el acta. Los gestores
// editan foto, nombre a mostrar, rol y si sigue.
import { estado } from '../datos.js';
import { deLiga, partidosTemporada, funcionTecnico, estadisticasTecnico, FUNCION_ACTA, multasTemporada, recientes } from '../calculos.js';
import { html, vacio, plural, dia, icono, alias } from '../ui.js';
import { listaMultas, resumenMultas, bloque, verBloque, deslizarBloque, listaLarga, volver, racha, equipos, marcaResultado, nombreEquipo } from './comunes.js';
import { anillo, leyenda } from '../graficos.js';
import { cromoTecnico, inclinar } from './cromo.js';
import { filaMovil, desbloquear } from '../identidad.js';

const AZUL = 'var(--gana)', CLARO = 'var(--empata)', ROJO = 'var(--pierde)', GRIS = 'var(--sup-3)';
const tecnico = id => estado.cuerpo_tecnico.find(m => String(m.id) === id); // id numérico
const decimal = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });

/** Un partido de su acta: rival, fecha, con qué función figuraba y el resultado. */
function fila(p, funcion, x = {}) {
  const [numero, mes] = dia(p.fecha).split(' ');
  const [a, b] = equipos(p);
  return html`<li><a class="fila partido" href="#/partido/${p.id}">
    <span class="cuando"><strong>${numero}</strong><small>${mes}</small></span>
    <span class="cuerpo"><strong>${nombreEquipo(p.rival)}</strong><small>${funcion} · ${p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}</small></span>
    <span class="jugadas">${Array.from({ length: x.amarillas ?? 0 }, () => html`<i class="tarjeta amarilla" title="Amarilla"></i>`)}${x.roja && html`<i class="tarjeta roja" title="Roja"></i>`}</span>
    <span class="marcador">${a[1]}-${b[1]}</span>${marcaResultado(p)}</a></li>`;
}

/** Dos paneles como los de la ficha del jugador: puntos sumados y resultados. */
function balance(s) {
  const resultados = [{ texto: 'Victorias', valor: s.v, color: AZUL }, { texto: 'Empates', valor: s.e, color: CLARO }, { texto: 'Derrotas', valor: s.d, color: ROJO }];
  return html`<div class="podio-anillos">
    <section><h2>Puntos</h2>
      ${anillo([{ valor: s.v * 3, color: AZUL }, { valor: s.e, color: CLARO }], s.posibles, `${s.porcentaje}%`, `${s.puntos} de ${s.posibles}`)}
      ${leyenda([{ texto: 'Sumados', valor: s.puntos, color: AZUL }, { texto: 'Perdidos', valor: s.posibles - s.puntos, color: GRIS }])}
      <p class="panel-pie">${decimal(s.puntos / s.pj)} puntos por partido</p></section>
    <section><h2>Resultados</h2>
      ${anillo(resultados, s.pj, s.pj, plural(s.pj, 'partido').replace(/^\d+\s/, ''))}
      ${leyenda(resultados)}
      <p class="panel-pie">${s.v ? `Gana el ${Math.round(s.v / s.pj * 100)}% de los partidos` : 'Aún sin victorias'}</p></section>
  </div>`;
}

let pestana = { id: null, v: 'partidos' }; // se recuerda al volver de un partido, pero no de un técnico a otro

export default {
  seccion: 'plantilla',
  titulo: ([id]) => { const m = tecnico(id); return m ? alias(m) : 'Cuerpo técnico'; },
  acciones: {
    async 'desbloquear-jugador'(b) { if (await desbloquear(b.dataset.id)) return 'repintar'; },
    'ficha-panel'(b) { pestana.v = b.dataset.valor; verBloque(b.closest('.bloque'), pestana.v); },
  },
  pintar([id]) {
    const m = tecnico(id);
    if (!m) return html`${volver('plantilla/tecnicos', 'Cuerpo técnico')}${vacio('No encontrado', 'Puede que ya no esté en la ficha del equipo en la RFFM.')}`;
    const s = estadisticasTecnico(estado, m, deLiga(partidosTemporada(estado)));
    const chips = [funcionTecnico(m), m.activo === false && 'Ya no está en el equipo',
      s.totales > 0 && `En el acta de ${s.pj} de ${plural(s.totales, 'partido')}`,
      (s.amarillas > 0 || s.rojas > 0) && [s.amarillas > 0 && plural(s.amarillas, 'amarilla'), s.rojas > 0 && plural(s.rojas, 'roja')].filter(Boolean).join(' y ')].filter(Boolean);
    // Sus multas: las de la temporada y las pendientes de cualquiera.
    const deTemporada = new Set(multasTemporada(estado).map(x => x.id));
    const multas = estado.sanciones.filter(x => x.tecnico_id === m.id && (deTemporada.has(x.id) || !x.pagada)).sort(recientes);
    const otraFuncion = x => x.funcion === 'OTRO' ? x.detalle ?? 'Técnico' : FUNCION_ACTA[x.funcion];

    if (pestana.id !== id) pestana = { id, v: 'partidos' };
    const filas = [...s.partidos ?? []].reverse().map(x => fila(x.partido, otraFuncion(x), x)), lista = xs => html`<ul class="lista">${xs}</ul>`;
    const aviso = !estado.tecnicos_partido.length ? 'Las estadísticas del cuerpo técnico aparecerán tras la próxima actualización desde la RFFM.'
      : !s.pj && `No figura en ninguna acta de la temporada ${estado.temporada}.`;

    return html`
      ${volver('plantilla/tecnicos', 'Cuerpo técnico')}
      <div class="ficha-completa">
        <header class="escenario"><div class="luz" data-fluido></div>
          <h1 class="oculto">${alias(m)}</h1>
          <div class="escenario-cromo">${cromoTecnico(m, s)}</div>
          <p class="escenario-datos">${chips.map(t => html`<span>${t}</span>`)}</p>
          ${estado.esEditor && html`<button type="button" class="boton-icono" data-accion="editar-tecnico" data-id="${m.id}" aria-label="Editar">${icono('editar')}</button>`}
        </header>
        <div class="ficha-cuerpo">
          ${bloque({ accion: 'ficha-panel', actual: pestana.v, etiqueta: 'Contenido de la ficha', paneles: [
            ['partidos', 'Partidos', !aviso && html`<section><header class="titulo-seccion"><h2 class="con-contador">Partidos<span class="contador"><b>${s.pj}</b><span class="oculto"> partidos</span></span></h2>${racha(s.racha)}</header>
              ${filas.length > 6 ? listaLarga({ clave: `tecnico-${id}`, primeros: lista(filas.slice(0, 5)), resto: lista(filas.slice(5)), texto: `Ver ${plural(filas.length - 5, 'partido')} más` }) : lista(filas)}</section>`],
            ['estadisticas', 'Estadísticas', aviso ? html`<p class="nota">${aviso}</p>` : balance(s)],
            ['multas', 'Multas', multas.length > 0 && html`<section>${resumenMultas(multas)}
              ${listaMultas(multas, id)}</section>`]] })}
          ${filaMovil(`t${m.id}`)}
        </div>
      </div>`;
  },
  montar(el) { inclinar(el.querySelector('.escenario')); deslizarBloque(el.querySelector('.bloque')); },
};
