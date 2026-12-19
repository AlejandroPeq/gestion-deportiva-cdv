// Quién ha leído la convocatoria publicada (supabase/14_lecturas_convocatoria.sql).
// Toda la plantilla confirma, convocados y no convocados; aparece junto a cada
// nombre. Cada jugador dice quién es una vez (js/identidad.js) y confirma con un
// toque. Lo usan la vista Convocatoria y la del partido. Clases con prefijo conv-.
import { estado, jugador, hayTabla, confirmarLectura, desmarcarLectura, anularLectura } from '../datos.js';
import { participacionesDe, porPlantilla, demarcacion, dorsales } from '../calculos.js';
import { html, icono, alias, avatar, confirmar, mensaje, hora, dia, diaISO } from '../ui.js';
import { listaPlegable } from './comunes.js';
import { miJugador, elegirJugador } from '../identidad.js';

const publicada = p => !!p.convocatoria_publicada_at;
/** Se pide confirmar mientras la convocatoria está publicada y el partido no se ha jugado. */
export const pideLectura = p => publicada(p) && p.estado !== 'JUGADO' && hayTabla('convocatoria_lecturas');

/** jugador_id → fecha de lectura, solo las posteriores a la última publicación. */
export function lecturas(p) {
  const desde = new Date(p.convocatoria_publicada_at);
  return new Map(estado.convocatoria_lecturas
    .filter(l => l.partido_id === p.id && new Date(l.leida_at) >= desde)
    .map(l => [l.jugador_id, l.leida_at]));
}

/** Convocados y no convocados (toda la plantilla activa) con su lectura. */
export function plantillaLectura(p) {
  const dentro = new Set(participacionesDe(estado, p.id).map(x => x.jugador_id));
  const leidas = lecturas(p);
  const todos = estado.jugadores.filter(j => j.activo || dentro.has(j.id)).sort(porPlantilla)
    .map(j => ({ j, convocado: dentro.has(j.id), leida: leidas.get(j.id) ?? null }));
  return { convocados: todos.filter(x => x.convocado), fuera: todos.filter(x => !x.convocado), todos };
}

const cuando = v => (diaISO(new Date(v)) === diaISO() ? hora(v) : `${dia(v)} · ${hora(v)}`);

/** Tarjeta del propio jugador: confirmar, o ver que ya lo hizo. */
function miTarjeta(p, todos) {
  const yo = miJugador();
  const mio = todos.find(x => x.j.id === yo);
  if (!mio) {
    if (estado.esEditor) return '';
    return html`<button type="button" class="conv-yo conv-yo-quien" data-accion="leer-convocatoria" data-partido="${p.id}">
      <span class="conv-yo-texto"><strong>¿Eres de la plantilla?</strong><small>Di quién eres y confirma que la has leído</small></span>${icono('siguiente')}</button>`;
  }
  const { j, convocado, leida } = mio;
  if (leida) {
    return html`<div class="conv-yo hecha">${avatar(j)}<span class="conv-yo-texto"><strong>Leída, ${alias(j)}</strong>
      <small>${convocado ? 'Estás convocado' : 'Esta vez no vas convocado'} · confirmada ${cuando(leida)}</small>
      <small class="conv-yo-acciones"><button type="button" class="conv-yo-otro" data-accion="desmarcar-lectura" data-partido="${p.id}">Desmarcar</button> · <button type="button" class="conv-yo-otro" data-accion="cambiar-jugador">No soy yo</button></small></span>
      <span class="conv-yo-ok">${icono('hecho')}</span></div>`;
  }
  return html`<div class="conv-yo">${avatar(j)}<span class="conv-yo-texto"><strong>${convocado ? `Estás convocado, ${alias(j)}` : `Esta vez no vas convocado, ${alias(j)}`}</strong>
      <small>Confirma que la has leído · <button type="button" class="conv-yo-otro" data-accion="cambiar-jugador">No soy yo</button></small></span>
    <button type="button" class="boton principal" data-accion="leer-convocatoria" data-partido="${p.id}">${icono('hecho')}La he leído</button></div>`;
}

function fila({ j, leida }, dorsal, p) {
  const estadoLectura = leida
    ? (estado.esEditor
      ? html`<button type="button" class="conv-leida si" data-accion="anular-lectura" data-partido="${p.id}" data-id="${j.id}" title="Quitar esta confirmación">${icono('hecho')}${cuando(leida)}</button>`
      : html`<span class="conv-leida si">${icono('hecho')}${cuando(leida)}</span>`)
    : html`<span class="conv-leida no">Sin leer</span>`;
  return html`<li class="conv-lectura-fila ${j.id === miJugador() && 'soy-yo'}"><a class="conv-jugador" href="#/jugador/${j.id}">${avatar(j)}
    <span class="cuerpo"><strong>${alias(j)}</strong><small>${[dorsal && `${dorsal}`, demarcacion(j) || 'Jugador'].filter(Boolean).join(' · ')}</small></span></a>
    ${estadoLectura}</li>`;
}

const grupo = (titulo, filas, p, dorsal, abierta) => filas.length > 0 && listaPlegable({
  clave: `${abierta === undefined ? 'partido' : 'convocatoria'}-${p.id}-${titulo}`, titulo, abierta, jugadores: filas.map(x => x.j),
  detalle: `Leída por ${filas.filter(x => x.leida).length} de ${filas.length}`,
  contenido: html`<ul class="lista compacta conv-lecturas">${filas.map(x => fila(x, dorsal(x.j), p))}</ul>`,
});

/** Resumen, tarjeta propia y las dos listas plegables. En la vista Convocatoria la de convocados sale abierta. */
export function bloqueLecturas(p, { abierta } = {}) {
  const { convocados, fuera, todos } = plantillaLectura(p);
  const leidas = todos.filter(x => x.leida).length;
  const dorsal = dorsales(estado);
  const pct = todos.length ? Math.round(leidas / todos.length * 100) : 0;
  return html`
    ${miTarjeta(p, todos)}
    <section class="conv-resumen" aria-label="Lecturas de la convocatoria">
      <p><strong>${leidas}</strong><span> de ${todos.length} la han leído</span></p>
      <span class="conv-barra-lectura" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></span>
    </section>
    ${grupo('Convocados', convocados, p, dorsal, abierta)}
    ${grupo('No convocados', fuera, p, dorsal, abierta && false)}`;
}

/** Acciones para las vistas que muestran el bloque. */
export const accionesLectura = {
  async 'leer-convocatoria'(b) {
    let yo = miJugador();
    yo ??= await elegirJugador({ titulo: '¿Quién eres?', texto: 'Elige tu nombre para confirmar la convocatoria. Se recordará en este móvil.' });
    if (!yo) return;
    await confirmarLectura(b.dataset.partido, yo);
    mensaje('Convocatoria confirmada');
    return 'repintar';
  },
  async 'desmarcar-lectura'(b) {
    const j = jugador(miJugador());
    if (!await confirmar({ titulo: 'Desmarcar la lectura', boton: 'Desmarcar', texto: `Se quitará la confirmación de ${alias(j)}. Si la marcaste con otro nombre por error, elige después el tuyo con «No soy yo».` })) return;
    await desmarcarLectura(b.dataset.partido, j.id);
    mensaje('Lectura desmarcada');
    return 'repintar';
  },
  async 'cambiar-jugador'() {
    if (await elegirJugador({ titulo: '¿Quién eres?', texto: 'Se recordará en este móvil.' })) return 'repintar';
  },
  async 'anular-lectura'(b) {
    const j = jugador(b.dataset.id);
    if (!await confirmar({ titulo: 'Quitar confirmación', boton: 'Quitar', texto: `${alias(j)} tendrá que volver a confirmar que ha leído la convocatoria.` })) return;
    await anularLectura(b.dataset.partido, b.dataset.id);
    mensaje('Confirmación quitada');
    return 'repintar';
  },
};
