// Ficha de un miembro del cuerpo técnico: su cromo y su balance en los partidos
// en que figura en el acta (supabase/10_tecnicos_partido.sql). Los gestores
// editan foto, nombre a mostrar, rol y si sigue (supabase/11_cuerpo_tecnico_editable.sql).
import { estado } from '../datos.js';
import { partidosTemporada, funcionTecnico, estadisticasTecnico, FUNCION_ACTA, multasTemporada, recientes, total } from '../calculos.js';
import { html, vacio, plural, dia, icono, alias, euros } from '../ui.js';
import { volver, racha, equipos, marcaResultado, nombreEquipo, filaMulta, dato } from './comunes.js';
import { anillo, leyenda } from '../graficos.js';
import { cromoTecnico, inclinar } from './cromo.js';

const AZUL = 'var(--gana)', CLARO = 'var(--empata)', ROJO = 'var(--pierde)', GRIS = 'var(--sup-3)';
const tecnico = id => estado.cuerpo_tecnico.find(m => String(m.id) === id); // id numérico
const decimal = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });

/** Un partido de su acta: rival, fecha, con qué función figuraba y el resultado. */
function fila(p, funcion) {
  const [numero, mes] = dia(p.fecha).split(' ');
  const [a, b] = equipos(p);
  return html`<li><a class="fila partido" href="#/partido/${p.id}">
    <span class="cuando"><strong>${numero}</strong><small>${mes}</small></span>
    <span class="cuerpo"><strong>${nombreEquipo(p.rival)}</strong><small>${funcion} · ${p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}</small></span>
    <span class="marcador">${a[1]}-${b[1]}</span>${marcaResultado(p)}</a></li>`;
}

/** Dos paneles como los de la ficha del jugador: puntos sumados y resultados. */
function balance(s) {
  const resultados = [{ texto: 'Victorias', valor: s.v, color: AZUL }, { texto: 'Empates', valor: s.e, color: CLARO }, { texto: 'Derrotas', valor: s.d, color: ROJO }];
  return html`<div class="paneles">
    <section class="panel"><h2>Puntos</h2>
      ${anillo([{ valor: s.v * 3, color: AZUL }, { valor: s.e, color: CLARO }], s.posibles, `${s.porcentaje}%`, `${s.puntos} de ${s.posibles}`)}
      ${leyenda([{ texto: 'Sumados', valor: s.puntos, color: AZUL }, { texto: 'Perdidos', valor: s.posibles - s.puntos, color: GRIS }])}
      <p class="panel-pie">${decimal(s.puntos / s.pj)} puntos por partido</p></section>
    <section class="panel"><h2>Resultados</h2>
      ${anillo(resultados, s.pj, s.pj, plural(s.pj, 'partido').replace(/^\d+\s/, ''))}
      ${leyenda(resultados)}
      <p class="panel-pie">${s.v ? `Gana el ${Math.round(s.v / s.pj * 100)}% de los partidos` : 'Aún sin victorias'}</p></section>
  </div>`;
}

export default {
  seccion: 'plantilla',
  titulo: ([id]) => { const m = tecnico(id); return m ? alias(m) : 'Cuerpo técnico'; },
  pintar([id]) {
    const m = tecnico(id);
    if (!m) return html`${volver('plantilla', 'Plantilla')}${vacio('No encontrado', 'Puede que ya no esté en la ficha del equipo en la RFFM.')}`;
    const s = estadisticasTecnico(estado, m, partidosTemporada(estado));
    const chips = [funcionTecnico(m), m.activo === false && 'Ya no está en el equipo',
      s.totales > 0 && `En el acta de ${s.pj} de ${plural(s.totales, 'partido')}`].filter(Boolean);
    // Sus multas (supabase/18): las de la temporada y las pendientes de cualquiera.
    const deTemporada = new Set(multasTemporada(estado).map(x => x.id));
    const multas = estado.sanciones.filter(x => x.tecnico_id === m.id && (deTemporada.has(x.id) || !x.pagada)).sort(recientes);
    const pendientes = multas.filter(x => !x.pagada);
    const otraFuncion = x => x.funcion === 'OTRO' ? x.detalle ?? 'Técnico' : FUNCION_ACTA[x.funcion];

    return html`
      ${volver('plantilla', 'Plantilla')}
      <div class="ficha-completa">
        <header class="escenario"><div class="luz" data-fluido></div>
          <h1 class="oculto">${alias(m)}</h1>
          <div class="escenario-cromo">${cromoTecnico(m, s)}</div>
          <p class="escenario-datos">${chips.map(t => html`<span>${t}</span>`)}</p>
          ${estado.esEditor && html`<button type="button" class="boton-icono" data-accion="editar-tecnico" data-id="${m.id}" aria-label="Editar">${icono('editar')}</button>`}
        </header>
        <div class="ficha-cuerpo">
          ${!estado.tecnicos_partido.length
            ? html`<p class="nota">Las estadísticas del cuerpo técnico aparecerán tras la próxima actualización desde la RFFM.</p>`
            : !s.pj ? html`<p class="nota">No figura en ninguna acta de la temporada ${estado.temporada}.</p>`
            : html`
          <section><header class="titulo-seccion"><h2>Temporada ${estado.temporada}</h2>${racha(s.racha)}</header>
            ${balance(s)}
          </section>
          <section><header class="titulo-seccion"><h2 class="con-contador">Partidos<span class="contador"><b>${s.pj}</b><span class="oculto"> partidos</span></span></h2></header>
            <ul class="lista">${[...s.partidos].reverse().map(x => fila(x.partido, otraFuncion(x)))}</ul>
          </section>`}
          ${multas.length > 0 && html`<section><header class="titulo-seccion"><h2>Multas</h2></header>
            <div class="datos dos">${dato(euros(total(pendientes)), 'Debe', pendientes.length ? 'azul' : '')}${dato(euros(total(multas.filter(x => x.pagada))), 'Ha pagado')}</div>
            <ul class="lista">${multas.map(x => filaMulta(x))}</ul>
          </section>`}
        </div>
      </div>`;
  },
  montar(el) { inclinar(el.querySelector('.escenario')); },
};
