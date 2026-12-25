// Disponibilidad. El jugador dice si puede ir a los partidos y a los entrenos; los gestores ven lo
// que ha contestado cada uno, avisan a los que faltan y apuntan lo que les digan de palabra.
import { estado, partido, jugador, hayTabla, apuntarDisponibilidad, avisarDisponibilidad, avisar } from '../datos.js';
import { POSICIONES, demarcacion } from '../calculos.js';
import { html, icono, avatar, alias, vacio, hoja, mensaje, confirmar, diaLargo, dia, hora, fichas, compartirTexto, plural } from '../ui.js';
import { volver, nombreEquipo, avisados, opciones } from './comunes.js';
import { miJugador, miTecnico, elegirJugador } from '../identidad.js';
import { ESTADOS, cargarMia, contesto, partidosAbiertos, admite, misEntrenos, filasMias, tarjetaPartido, accionesDisponibilidad,
  verTodos, repaso, respuestaDe, barra, cuantos, cuandoEs } from '../disponibilidad.js';

let id = null;        // partido de la dirección, si la lleva
let elegido = null;   // partido que miran los gestores
let entrenos = null, pidiendo = false;  // js/entrenos/datos.js, solo para gestores y al entrar aquí

const GRUPOS = [['FALTA', 'Sin responder'], ['NO', 'No pueden'], ['DUDA', 'Dudan'], ['SI', 'Pueden']];
export const miPartido = () => (id ? partido(id) : partidosAbiertos().find(p => p.id === elegido) ?? partidosAbiertos()[0]);

// ---- Gestores ---------------------------------------------------------------------
function fila({ jugador: j, r, baja, sancion }, k) {
  const detalle = [sancion, r?.nota, baja && `De baja: ${baja.toLowerCase()}`, r?.por_gestor && 'apuntado por un gestor'].filter(Boolean).join(' · ') || demarcacion(j) || 'Jugador';
  return html`<li><button type="button" class="conv-jugador" data-accion="apuntar" data-id="${j.id}" aria-label="${alias(j)}: ${sancion ? sancion : r ? ESTADOS[r.estado][2] : baja ? 'de baja' : 'sin responder'}. Cambiar">${avatar(j)}
    <span class="cuerpo"><strong>${alias(j)}</strong><small class="${r?.nota && 'dsp-dice'}">${detalle}</small></span>
    <span class="dsp-sello ${k}">${k !== 'FALTA' && icono(ESTADOS[k][0])}</span></button></li>`;
}
/** Con cuántos se cuenta en cada línea: enseña de un vistazo si falta un portero o un central. */
export function lineas(g) {
  const todos = Object.values(g).flat();
  return html`<ul class="dsp-lineas">${Object.entries(POSICIONES).map(([k, t]) => {
    const total = todos.filter(x => x.jugador.posicion === k).length, si = g.SI.filter(x => x.jugador.posicion === k).length;
    return total > 0 && html`<li>${icono(k)}<b>${si}<small>/${total}</small></b><span>${k === 'MED' ? 'Medios' : t}</span></li>`;
  })}</ul>`;
}
function deTodos(p, lista) {
  const g = repaso(p), n = cuantos(g);
  return html`${lista.length > 1 && fichas('partido-elegido', lista.map(x => [x.id, `${dia(x.fecha)} · ${nombreEquipo(x.rival)}`]), p.id, 'Partido')}
    <section class="panel dsp-panel"><p class="dsp-cifra"><strong>${n.SI}</strong><span>${n.SI === 1 ? 'puede ir' : 'pueden ir'}<small>de ${Object.values(n).reduce((a, b) => a + b, 0)} en la plantilla</small></span></p>
      ${barra(n)}
      <ul class="dsp-leyenda">${[...GRUPOS].reverse().map(([k, t]) => html`<li><i class="${k}"></i>${t}<b>${n[k]}</b></li>`)}</ul>
      ${lineas(g)}
      ${opciones([ // en círculos, como en el cartel de un partido
        n.FALTA > 0 && { icono: icono('campana'), texto: 'Avisar', largo: 'Avisar a los que no han respondido', accion: 'avisar-disponibles' },
        { icono: icono('compartir'), texto: 'Compartir', largo: 'Compartir la disponibilidad', accion: 'compartir-disponibles' },
        { icono: icono('plantilla'), texto: 'Convocar', largo: 'Hacer la convocatoria', ruta: `partido/${p.id}/convocatoria` },
      ])}</section>
    ${GRUPOS.map(([k, t]) => g[k].length > 0 && html`<section class="conv-grupo"><header class="titulo-seccion"><h2>${t}</h2><span>${g[k].length}</span></header>
      <ul class="lista compacta">${g[k].map(x => fila(x, k))}</ul></section>`)}`;
}
/** Los próximos entrenos y con cuántos se cuenta en cada uno. Al tocar, su asistencia. */
export function deLosEntrenos() {
  entrenos?.cargar();
  const es = entrenos?.datos.entrenamientos.filter(e => !e.cancelado && new Date(e.fecha) > Date.now()).sort(entrenos.porFecha).slice(0, 4) ?? [];
  return es.length > 0 && html`<section class="panel dsp-lista"><h2>Próximos entrenos</h2><ul class="lista">${es.map(e => {
    const xs = entrenos.asistentes(e), [n, mes] = dia(e.fecha).split(' '), vienen = xs.filter(a => a.estado === 'VIENE'), margen = xs.filter(a => a.estado === 'MARGEN').length;
    const DUDA = vienen.filter(a => a.aviso?.estado === 'DUDA').length, c = { SI: vienen.length - DUDA, DUDA, NO: xs.length - vienen.length - margen, FALTA: 0 };
    return html`<li><a class="fila" href="#/entreno/${e.id}/asistencia"><span class="cuando"><strong>${n}</strong><small>${mes}</small></span>
      <span class="cuerpo"><strong>${e.titulo}</strong><small>${cuandoEs(e.fecha)} · ${plural(vienen.length, 'viene', 'vienen')}${DUDA > 0 && `, ${DUDA} con dudas`}${margen > 0 && ` · ${margen} al margen`}${c.NO > 0 && ` · ${c.NO} no`}</small>${barra(c)}</span>${icono('siguiente')}</a></li>`;
  })}</ul></section>`;
}
function formRespuesta(p, j) {
  const r = respuestaDe(p, j.id);
  hoja({
    titulo: alias(j), boton: 'Guardar',
    extra: r && html`<button type="button" class="boton discreto-peligro" data-quitar>Quitar respuesta</button>`,
    cuerpo: html`<p>${nombreEquipo(p.rival)} · ${diaLargo(p.fecha)}</p>
      <fieldset class="campo"><legend>¿Puede ir?</legend><div class="segmentos">${Object.entries(ESTADOS).map(([k, x]) =>
        html`<label><input type="radio" name="estado" value="${k}" ${k === r?.estado && 'checked'}><span>${x[2]}</span></label>`)}</div></fieldset>
      <label class="campo"><span>Nota</span><input name="nota" maxlength="120" autocomplete="off" placeholder="Opcional" value="${r?.nota}"></label>
      <p class="cita-nota">La leen los gestores y el propio jugador.</p>`,
    alMontar(form, { cerrar, fallo }) {
      form.querySelector('[data-quitar]')?.addEventListener('click', async () => {
        try { await apuntarDisponibilidad(p.id, j.id, null); cerrar(); mensaje('Respuesta quitada'); } catch (e) { fallo(e.message); }
      });
    },
    async alEnviar(d) {
      if (!d.get('estado')) throw new Error('Di si puede ir o no.');
      await apuntarDisponibilidad(p.id, j.id, d.get('estado'), d.get('nota').trim());
      mensaje('Respuesta guardada');
    },
  });
}
/** Para el grupo: cuántos pueden y quién falta por contestar. Ni notas ni motivos. */
function textoGrupo(p) {
  const g = repaso(p), n = cuantos(g);
  return [`¿Puedes ir? ${nombreEquipo(p.rival)}, ${diaLargo(p.fecha)}${hora(p.fecha) === '00:00' ? '' : ` a las ${hora(p.fecha)}`}`,
    `De momento, ${n.SI} ${n.SI === 1 ? 'puede' : 'pueden'} ir.`,
    ...(n.FALTA ? ['', `Faltan por contestar (${n.FALTA}): ${g.FALTA.map(x => alias(x.jugador)).join(', ')}`] : []),
    '', 'Contesta en la app:', `${location.origin}${location.pathname}#/partido/${p.id}/disponibilidad`].join('\n');
}

// ---- Vista ----------------------------------------------------------------------------
export default {
  seccion: 'partidos',
  titulo: () => 'Disponibilidad',
  alEntrar([partidoId]) { id = partidoId ?? null; },
  acciones: {
    ...accionesDisponibilidad,
    'decir-quien': async () => { await elegirJugador({ texto: 'Para decir si puedes ir a los partidos y a los entrenos.', soloJugadores: true }); },
    'partido-elegido'(b) { elegido = b.dataset.valor; return 'repintar'; },
    apuntar: b => formRespuesta(miPartido(), jugador(b.dataset.id)),
    'compartir-disponibles': () => compartirTexto(textoGrupo(miPartido()), `¿Puedes ir? ${nombreEquipo(miPartido().rival)}`),
    async 'avisar-disponibles'() {
      const p = miPartido(), faltan = repaso(p).FALTA.map(x => alias(x.jugador));
      if (!await confirmar({ titulo: 'Avisar a los que faltan', boton: 'Enviar aviso', peligro: false,
        texto: `Llegará una notificación al móvil de quien no ha contestado: ${faltan.join(', ')}.` })) return;
      const r = await avisarDisponibilidad(p.id);
      mensaje(r.pendientes ? avisados(r) : 'No falta nadie: ya han contestado todos.');
    },
  },
  pintar() {
    cargarMia();
    if (!pidiendo && verTodos()) { // al entrar con la sesión aún por comprobar, se pide después
      pidiendo = true;
      import('../entrenos/datos.js').then(m => { entrenos = m; avisar(); }).catch(() => { pidiendo = false; });
    }
    const p = miPartido(), todos = verTodos(), yo = contesto();
    const cabeza = html`${volver(id ? `partido/${id}` : 'inicio', id ? 'Partido' : 'Inicio')}<header class="titulo-vista"><h1>Disponibilidad</h1></header>`;
    if (id && !p) return html`${cabeza}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    if (id && !admite(p)) return html`${cabeza}${vacio('Ya no se puede contestar', 'El partido ha empezado o se ha aplazado.')}`;
    if (!todos && !yo) {
      if (estado.esEditor && !hayTabla('disponibilidad')) return html`${cabeza}${vacio('No se ha podido leer', 'Falta poner al día la base de datos.')}`;
      if (miTecnico()) return html`${cabeza}${vacio('Es para los jugadores', 'Aquí dicen si pueden ir a los partidos y a los entrenos. Las respuestas las ven los gestores.')}`;
      if (!miJugador()) return html`${cabeza}${vacio('¿Quién eres?', 'Di tu nombre y podrás contestar si vas a los partidos y a los entrenos.', html`<button type="button" class="boton principal" data-accion="decir-quien">Elegir mi nombre</button>`)}`;
      if (jugador(miJugador())?.activo === false) return html`${cabeza}${vacio('Ya no estás en la plantilla', 'Solo contestan los jugadores en activo.')}`;
      return html`${cabeza}${estado.sinConexion ? vacio('Sin conexión', 'Cuando la recuperes podrás contestar.') : html`<div class="cargando"><i></i><i></i></div>`}`;
    }
    const abiertos = partidosAbiertos(), otros = id || todos ? [] : abiertos.filter(x => x !== p).slice(0, 5), es = id ? [] : misEntrenos();
    return html`${cabeza}
      ${id && html`<p class="conv-partido">${nombreEquipo(p.rival)} · ${diaLargo(p.fecha)}</p>`}
      ${yo && html`${p && tarjetaPartido(p, !id)}
        ${es.length > 0 && html`<section class="panel dsp-lista"><h2>Entrenos</h2><p class="panel-nota"><s></s>Si no dices nada, cuentan contigo</p>${filasMias('entreno', es)}</section>`}
        ${otros.length > 0 && html`<section class="panel dsp-lista"><h2>Más partidos</h2>${filasMias('partido', otros)}</section>`}`}
      ${!p && html`<p class="nota">No hay partidos a la vista.</p>`}
      ${todos && html`${yo && html`<header class="titulo-seccion dsp-equipo"><h2>El equipo</h2></header>`}
        ${p && deTodos(p, id ? [] : abiertos.slice(0, 4))}${!id && deLosEntrenos()}`}`;
  },
};
