// Convocatoria de un partido: la lista de citados, sin once ni suplentes (eso se
// decide el día del partido, en la Alineación). Los gestores la preparan y la
// publican; hasta entonces solo la ven ellos.
// Publicada, toda la plantilla confirma que la ha leído (lecturas.js), y los
// gestores pueden avisar a los que faltan y compartirla por WhatsApp.
// Clases con prefijo conv-.
import { estado, partido, jugador, guardar, guardarConvocatoria, avisarLecturas, refrescar, hayConvocatoria } from '../datos.js';
import { POSICIONES, porPosicion, impedimentos, demarcacion, dorsales, participacionesDe } from '../calculos.js';
import { html, icono, alias, avatar, vacio, mensaje, confirmar, diaLargo, dia, hora, aFecha, compartirTexto, traer } from '../ui.js';
import { volver, nombreEquipo, lugar, capitalizar, avisados } from './comunes.js';
import { ESTADOS, verTodos, admite, respuestaDe, repaso, accesoTodos } from '../disponibilidad.js';
import { seGuarda, indumentariaDe, proponer, misma, textoIndumentaria, verIndumentaria, editarIndumentaria, accionesEditor } from '../indumentaria.js';
import { bloqueLecturas, accionesLectura, pideLectura, sinLeer, enPestanas, primeraPestana } from './lecturas.js';

let id = null;
let seleccion = null; // Set de jugador_id (solo gestores, mientras editan)
let ropa = null; // la indumentaria que está eligiendo el gestor; null si no la ha tocado
let editando = false; // gestores: publicada, se ve como la plantilla hasta pulsar Modificar

const publicada = p => !!p.convocatoria_publicada_at;
const convocados = () => participacionesDe(estado, id).map(x => x.jugador_id);
const cambiado = () => {
  const antes = new Set(convocados());
  return seleccion.size !== antes.size || [...seleccion].some(j => !antes.has(j));
};
const grupos = lista => [...Object.entries(POSICIONES), ['', 'Sin posición']]
  .map(([pos, titulo]) => [titulo, lista.filter(j => (j.posicion ?? '') === pos)]).filter(([, js]) => js.length);

/** A las 00:00 figuran los partidos sin hora. */
const sinHora = p => hora(p.fecha) === '00:00';
const empezado = p => +aFecha(p.fecha) + (sinHora(p) ? 864e5 : 0) <= Date.now();
const donde = p => capitalizar(p.lugar_convocatoria || lugar(p));
const enlace = p => `${location.origin}${location.pathname}#/partido/${p.id}/convocatoria`;

/** Lo que se manda al grupo: partido, cita, indumentaria, convocados por posición y el enlace para confirmarla. */
function textoConvocatoria(p) {
  const lista = convocados().map(jugador).filter(Boolean).sort(porPosicion(dorsales(estado)));
  return [
    `Convocatoria: ${nombreEquipo(p.rival)} (${p.local_visitante === 'LOCAL' ? 'en casa' : 'fuera'})`,
    `${diaLargo(p.fecha)}${sinHora(p) ? '' : `, partido a las ${hora(p.fecha)}`}`,
    `Convocatoria: ${p.hora_convocatoria?.slice(0, 5) ?? 'hora por confirmar'}${donde(p) ? ` · ${donde(p)}` : ''}`,
    ...textoIndumentaria(p),
    '', `Convocados (${lista.length})`,
    ...grupos(lista).map(([titulo, js]) => `${titulo}: ${js.map(alias).join(', ')}`),
    '', pideLectura(p) ? 'Entra y confirma que la has leído:' : 'Ver en la app:', enlace(p),
  ].join('\n');
}

/** Avisar a los que no la han leído y compartirla. Solo gestores, con la convocatoria publicada. */
const difundir = p => html`<div class="partido-gestion">
  ${pideLectura(p) && p.estado === 'PROGRAMADO' && !empezado(p) && html`<button type="button" data-accion="avisar-convocatoria">${icono('campana')}Avisar</button>`}
  <button type="button" data-accion="compartir-convocatoria">${icono('compartir')}Compartir</button></div>`;

const formularios = () => traer(() => import('../formularios.js'));
const olvidar = () => { seleccion = null; ropa = null; editando = false; };
const eligeRopa = p => ropa ?? proponer(p);
/** Si la indumentaria no es la guardada. En un borrador, la propuesta no cuenta hasta que se toca. */
const otraRopa = p => seGuarda(p) && (ropa || publicada(p)) && !misma(eligeRopa(p), indumentariaDe(p));
/** En la barra fija, al lado de publicar. Pide confirmación antes de borrar. */
const botonEliminar = p => hayConvocatoria(p) && html`<button type="button" class="boton conv-eliminar" data-accion="eliminar-convocatoria" aria-label="Eliminar convocatoria" title="Eliminar convocatoria">${icono('papelera')}</button>`;

/** Hora y lugar de la convocatoria, y el estado de la publicación. Los gestores los cambian aquí mismo. */
function cita(p, gestiona) {
  const h = p.hora_convocatoria?.slice(0, 5);
  return html`<section class="conv-cita">
    <span class="conv-cita-hora"><small>Hora</small><strong>${h ?? 'Por confirmar'}</strong></span>
    <span class="conv-cita-lugar">${icono('mapa')}<span>${donde(p) || 'Lugar por confirmar'}</span></span>
    <span class="conv-estado ${publicada(p) ? 'publicada' : 'borrador'}">${publicada(p)
      ? `Publicada el ${dia(p.convocatoria_publicada_at)} a las ${hora(p.convocatoria_publicada_at)}`
      : 'Sin publicar · solo la ven los gestores'}</span>
    ${gestiona && html`<button type="button" class="conv-cita-editar" data-accion="editar-partido" data-id="${p.id}">${icono('editar')}${h ? 'Cambiar hora y lugar' : 'Poner hora y lugar'}</button>`}
  </section>`;
}

function filaVer(j, dorsal) {
  return html`<li><a class="conv-jugador" href="#/jugador/${j.id}">${avatar(j)}
    <span class="cuerpo"><strong>${alias(j)}</strong><small>${demarcacion(j) || 'Jugador'}</small></span>
    <b class="numero">${dorsal ?? ''}</b></a></li>`;
}

/** Los que han dicho que pueden y no tienen nada que lo impida. */
const libres = p => (verTodos() && admite(p) ? repaso(p).SI.map(x => x.jugador.id).filter(j => !impedimentos(estado, j, p).length) : []);
/** Lo que ha contestado un jugador, en pequeño: "✓ Puede". */
function dicho(p, j) {
  const r = verTodos() && admite(p) && respuestaDe(p, j.id);
  return r && html`<span class="dsp-mini ${r.estado}">${icono(ESTADOS[r.estado][0])}${ESTADOS[r.estado][2]}${r.nota && `: ${r.nota}`}</span>`;
}

function filaEditar(j, dorsal, p) {
  const dentro = seleccion.has(j.id);
  const avisos = impedimentos(estado, j.id, p);
  const dice = dicho(p, j);
  return html`<li><button type="button" class="conv-jugador conv-elegible ${dentro && 'dentro'}" data-accion="convocar" data-id="${j.id}" aria-pressed="${String(dentro)}">
    ${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong>
      <small>${avisos.length ? html`<span class="texto-mal">${avisos.join(' · ')}</span>` : !dice && (demarcacion(j) || 'Jugador')}${avisos.length > 0 && dice && html`<br>`}${dice}</small></span>
    <b class="numero">${dorsal ?? ''}</b><span class="conv-check" aria-hidden="true">${dentro && icono('hecho')}</span></button></li>`;
}

/** Aviso a los gestores: hay convocados que han dicho que no pueden. */
function noPueden(p, lista) {
  const caidos = verTodos() && admite(p) ? lista.filter(j => respuestaDe(p, j.id)?.estado === 'NO') : [];
  return caidos.length > 0 && html`<a class="alerta" href="#/partido/${p.id}/disponibilidad">${icono('alerta')}<span><strong>${caidos.length === 1 ? 'Un convocado no puede ir' : `${caidos.length} convocados no pueden ir`}</strong><small>${caidos.map(alias).join(', ')}</small></span></a>`;
}

export default {
  seccion: 'partidos',
  titulo: () => 'Convocatoria',
  alEntrar([partidoId]) { id = partidoId; olvidar(); primeraPestana(); },
  acciones: {
    ...accionesLectura,
    ...accionesEditor(() => eligeRopa(partido(id)), x => { ropa = x; }),
    modificar() { olvidar(); editando = true; return 'repintar'; },
    cancelar() { olvidar(); return 'repintar'; },
    convocar(b) {
      const j = b.dataset.id;
      if (seleccion.has(j)) seleccion.delete(j); else seleccion.add(j);
      return 'repintar';
    },
    'marcar-libres'() { libres(partido(id)).forEach(j => seleccion.add(j)); return 'repintar'; },
    'compartir-convocatoria': () => compartirTexto(textoConvocatoria(partido(id))),
    async 'avisar-convocatoria'() {
      const p = partido(id), faltan = sinLeer(p);
      if (!faltan.length) return mensaje('No falta nadie: toda la plantilla la ha leído.');
      if (!await confirmar({
        titulo: 'Avisar a los que faltan', boton: 'Enviar aviso', peligro: false,
        texto: `Llegará una notificación al móvil de quien aún no la ha leído: ${faltan.map(alias).join(', ')}.`,
      })) return;
      const r = await avisarLecturas(p.id);
      if (!r.pendientes) refrescar(); // la han leído todos mientras tanto
      mensaje(r.pendientes ? avisados(r) : 'No falta nadie: toda la plantilla la ha leído.');
    },
    // La ventana de hora y lugar también deja eliminarla, y hay que olvidar lo que se estaba marcando.
    'editar-partido': async () => (await formularios()).formPartido(partido(id), olvidar),
    'eliminar-convocatoria': async () => (await formularios()).eliminarConvocatoria(partido(id), olvidar),
    async 'guardar-convocatoria'(b) {
      const p = partido(id);
      const publicar = b.dataset.valor === 'publicar';
      seleccion ??= new Set(convocados()); // «Retirar» se pulsa sin estar editando
      const antes = new Set(convocados());
      const nuevos = [...seleccion].filter(j => !antes.has(j));
      const vetados = nuevos.filter(j => impedimentos(estado, j, p).length || (verTodos() && respuestaDe(p, j)?.estado === 'NO')).map(j => alias(jugador(j)));
      if (vetados.length && !await confirmar({
        titulo: 'Jugadores con impedimentos', boton: 'Convocar igualmente',
        texto: `Por la normativa, por una baja o porque han dicho que no pueden, no deberían ir convocados: ${vetados.join(', ')}.`,
      })) return;
      if (publicar && !seleccion.size) { mensaje('Elige al menos a un jugador antes de publicar.', { error: true }); return; }
      b.disabled = true;
      try {
        const filas = estado.participaciones.filter(x => x.partido_id === id);
        const quitar = filas.filter(x => !seleccion.has(x.jugador_id)).map(x => x.id);
        // Solo se dan de alta los nuevos: a los que ya estaban no se les toca nada (once, datos...).
        await guardarConvocatoria(nuevos.map(j => ({ partido_id: id, jugador_id: j, convocado: true })), quitar);
        const lleva = seGuarda(p) && { indumentaria: eligeRopa(p) };
        if (publicar) await guardar('partidos', { id, ...lleva, convocatoria_publicada_at: new Date().toISOString() });
        else if (b.dataset.valor === 'retirar') await guardar('partidos', { id, convocatoria_publicada_at: null });
        else if (lleva) await guardar('partidos', { id, ...lleva });
        olvidar();
        mensaje(publicar ? (publicada(p) ? 'Convocatoria actualizada' : 'Convocatoria publicada') : b.dataset.valor === 'retirar' ? 'Publicación retirada' : 'Borrador guardado');
        return 'repintar';
      } catch (e) { mensaje(e.message, { error: true }); b.disabled = false; }
    },
  },
  pintar([partidoId]) {
    const p = partido(partidoId);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    const dorsal = dorsales(estado);
    const gestiona = estado.esEditor && p.estado !== 'JUGADO';
    const editar = gestiona && (editando || !publicada(p));
    if (editar) seleccion ??= new Set(convocados());
    const lista = convocados().map(jugador).filter(Boolean).sort(porPosicion(dorsal));
    const visible = estado.esEditor || publicada(p) || p.estado === 'JUGADO';

    const cabecera = html`${volver(`partido/${p.id}`, 'Partido')}
      <header class="titulo-vista conv-titulo"><h1 class="con-contador">Convocatoria${(editar ? seleccion.size : lista.length) > 0
        && html`<span class="contador"><b>${editar ? seleccion.size : lista.length}</b><span class="oculto"> convocados</span></span>`}</h1></header>
      <p class="conv-partido">${nombreEquipo(p.rival)} · ${diaLargo(p.fecha)} · ${p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}</p>
      ${p.estado !== 'JUGADO' && cita(p, gestiona)}`;

    if (!editar) {
      return html`${cabecera}
        ${gestiona && publicada(p) && lista.length > 0 && difundir(p)}
        ${noPueden(p, lista)}
        ${estado.esEditor && html`<a class="conv-once" href="#/partido/${p.id}/alineacion">${icono('campo')}<span><strong>Alineación y datos</strong><small>Once, suplentes y estadísticas del partido</small></span>${icono('siguiente')}</a>`}
        ${!visible || !lista.length ? vacio('Aún no hay convocatoria', 'Aparecerá aquí en cuanto los entrenadores la publiquen.')
          : pideLectura(p) ? bloqueLecturas(p, { abierta: true })
          : enPestanas(grupos(lista).map(([titulo, js]) => html`<section class="conv-grupo"><header class="titulo-seccion"><h2>${titulo}</h2><span>${js.length}</span></header>
            <ul class="lista compacta">${js.map(j => filaVer(j, dorsal(j)))}</ul></section>`), verIndumentaria(p))}
        ${gestiona && html`<div class="barra-guardar conv-barra">${botonEliminar(p)}
          <button type="button" class="boton" data-accion="guardar-convocatoria" data-valor="retirar">Retirar</button>
          <button type="button" class="boton principal" data-accion="modificar">${icono('editar')}Modificar</button></div>`}`;
    }

    const plantilla = estado.jugadores.filter(j => !j.juvenil && (j.activo || seleccion.has(j.id))).sort(porPosicion(dorsal));
    const juveniles = estado.jugadores.filter(j => j.juvenil).sort(porPosicion(dorsal)); // sin ficha, pero se les puede citar
    const hayCambios = cambiado() || otraRopa(p), pueden = libres(p), porMarcar = pueden.filter(j => !seleccion.has(j)).length;
    return html`${cabecera}
      ${enPestanas(html`<div class="conv-atajos">${accesoTodos(p)}
        <a class="conv-once" href="#/partido/${p.id}/alineacion">${icono('campo')}<span><strong>Preparar el once</strong><small>${hayCambios ? 'Guarda antes los cambios' : 'Titulares y suplentes'}</small></span>${icono('siguiente')}</a></div>
      ${porMarcar > 0 && html`<button type="button" class="boton ancho dsp-marcar" data-accion="marcar-libres">${icono('hecho')}${pueden.length === porMarcar ? `Marcar a los ${porMarcar} que pueden` : `Marcar a los ${porMarcar} que faltan y pueden`}</button>`}
      <p class="nota conv-ayuda">${publicada(p) ? 'Al publicar los cambios, toda la plantilla tendrá que volver a confirmar que la ha leído.' : 'Marca a los citados. El once y los suplentes se eligen el día del partido, en la alineación.'}</p>
      ${[...grupos(plantilla), ...(juveniles.length ? [['Juveniles', juveniles]] : [])].map(([titulo, js]) => html`<section class="conv-grupo"><header class="titulo-seccion"><h2>${titulo}</h2>
        <span>${js.filter(j => seleccion.has(j.id)).length} de ${js.length}</span></header>
        <ul class="lista compacta">${js.map(j => filaEditar(j, dorsal(j), p))}</ul></section>`)}`,
      seGuarda(p) ? editarIndumentaria(eligeRopa(p)) : html`<p class="nota conv-ayuda">Para elegir la indumentaria falta poner al día la base de datos.</p>`)}
      <div class="barra-guardar conv-barra ${!publicada(p) && 'con-borrador'}">${botonEliminar(p)}
        ${!publicada(p)
          ? html`<button type="button" class="boton" data-accion="guardar-convocatoria" data-valor="borrador" ${!hayCambios && 'disabled'}>Guardar borrador</button>
            <button type="button" class="boton principal" data-accion="guardar-convocatoria" data-valor="publicar" ${!seleccion.size && 'disabled'}>${icono('hecho')}Publicar · ${seleccion.size}</button>`
          : html`<button type="button" class="boton" data-accion="cancelar">Cancelar</button>
            <button type="button" class="boton principal" data-accion="guardar-convocatoria" data-valor="publicar" ${!hayCambios && 'disabled'}>${icono('hecho')}Publicar cambios</button>`}
      </div>`;
  },
};
