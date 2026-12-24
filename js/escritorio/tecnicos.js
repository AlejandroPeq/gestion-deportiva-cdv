// Cuerpo técnico en ordenador y tablet: los cromos, en una fila, y su balance en una tabla.
import { estado, config } from '../datos.js';
import { deLiga, partidosTemporada, funcionTecnico, estadisticasTecnico, pesoTecnico } from '../calculos.js';
import { html, vacio, alias } from '../ui.js';
import { cromoTecnico } from '../vistas/cromo.js';
import { cabeza, tabla, persona } from './piezas.js';

export default () => ({
  pintar() {
    const ps = deLiga(partidosTemporada(estado));
    const todos = estado.cuerpo_tecnico.filter(m => m.rffm_equipo === config()?.rffm_equipo).sort((a, b) => pesoTecnico(a) - pesoTecnico(b) || a.orden - b.orden).map(m => ({ m, s: estadisticasTecnico(estado, m, ps) ?? {} }));
    const siguen = todos.filter(f => f.m.activo !== false), n = (c, t, largo, k) => ({ c, t, largo, num: true, v: f => f.s[k] ?? 0 });
    if (!todos.length) return html`${cabeza({ titulo: 'Cuerpo técnico' })}${vacio('Sin cuerpo técnico', 'Aparecerá con la próxima actualización desde la RFFM.')}`;
    return html`${cabeza({ titulo: 'Cuerpo técnico', n: siguen.length, que: 'personas' })}
      <ul class="mazo m-tecnicos" aria-label="Cromos del cuerpo técnico">${siguen.map(({ m, s }) => html`<li><a data-cromo href="#/tecnico/${m.id}">${cromoTecnico(m, s)}</a></li>`)}</ul>
      ${tabla({ clave: 'tecnicos', clase: 'm-balance', etiqueta: 'Balance del cuerpo técnico', filas: todos, abrir: f => ({ ruta: `tecnico/${f.m.id}` }), apagada: f => f.m.activo === false, columnas: [
        { c: 'nombre', t: 'Nombre', v: f => alias(f.m), h: f => persona(f.m, funcionTecnico(f.m)) }, { c: 'rol', t: 'Función', clase: 'media', v: f => funcionTecnico(f.m) },
        n('pj', 'Partidos', 'Partidos en el acta', 'pj'), n('v', 'Victorias', 'Victorias', 'v'), n('e', 'Empates', 'Empates', 'e'), n('d', 'Derrotas', 'Derrotas', 'd'), n('puntos', 'Puntos', 'Puntos', 'puntos'),
        { c: 'pct', t: '% puntos', num: true, v: f => f.s.porcentaje ?? 0, h: f => (f.s.porcentaje != null ? `${f.s.porcentaje}%` : '–') }] })}`;
  },
  montar() {},
});
