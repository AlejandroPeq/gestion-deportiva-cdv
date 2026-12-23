import { amplia } from '../escritorio.js';
import { estado, partido, jugador } from '../datos.js';
import { participacionesDe, porPuesto, dorsales, APUNTES, FUNCION_ACTA, colocarOnce, esPropio, sinHora, expulsado } from '../calculos.js';
import { html, plural, icono, alias, diaLargo, hora, vacio, aFecha, traer } from '../ui.js';
import { equipos, etiquetaPartido, lugar, cuentaAtras, campo, filaMulta, volver, nombreEquipo, convocatoria, capitalizar, bloque, verBloque, deslizarBloque, destino } from './comunes.js';
import { bloqueLecturas, accionesLectura, pideLectura } from './lecturas.js';
import { tarjetaPartido, accesoTodos, accionesDisponibilidad } from '../disponibilidad.js';
import { lineaTiempo, dePartido } from '../tiempo.js';
import { listos } from '../fotos/estilos.js';
import { listos as lista, seccionPartido, accionesPartido, reiniciar } from '../lista.js';
import { cargarFotos, situacion, fotosDe, seccionFotos, accionesFotos } from '../fotos.js';

await Promise.all([listos, lista]);

// Hasta la hora de inicio lo importante es la convocatoria y quién la ha leído;
// desde entonces (y con el partido jugado) se ve el once en el campo.

const ESTADO = { PROGRAMADO: 'Por jugar', JUGADO: 'Final', APLAZADO: 'Aplazado' };

// Dorsal y cambios según el acta de la RFFM cuando los hay.
const cambio = x => (x.titular ? x.minuto_salida != null && x.minuto_salida < 90 && `Sale en el ${x.minuto_salida}′`
  : x.minuto_entrada != null && `Entra en el ${x.minuto_entrada}′`);
// Lo apuntado a mano; las asistencias ya salen a la derecha.
const apuntes = x => APUNTES.slice(1).filter(a => x[a.campo] > 0).map(a => plural(x[a.campo], ...a.frase));
const fila = (x, jugado, empezado) => html`<li><a class="fila" href="#/jugador/${x.jugador.id}"><b class="puesto">${x.dorsal ?? '–'}</b><span class="cuerpo"><strong>${alias(x.jugador)}${x.capitan && html` <span class="etiqueta">C</span>`}</strong>${empezado && html`<small>${[jugado && cambio(x), ...apuntes(x)].filter(Boolean).join(' · ')}</small>`}</span>
  ${empezado && html`<span class="jugadas">${x.goles > 0 && html`<span>${x.goles} G</span>`}${x.asistencias > 0 && html`<span>${x.asistencias} A</span>`}
    ${Array.from({ length: x.amarillas }, () => html`<i class="tarjeta amarilla" title="Amarilla"></i>`)}${expulsado(x) && html`<i class="tarjeta roja" title="Roja"></i>`}</span>
    ${jugado && html`<span class="minutos">${x.minutos}′</span>`}`}</a></li>`;

// El banquillo según el acta, con sus tarjetas.
const CARGOS = Object.keys(FUNCION_ACTA);
const tarjetas = x => html`${Array.from({ length: x.amarillas ?? 0 }, () => html`<i class="tarjeta amarilla" title="Amarilla"></i>`)}${expulsado(x) && html`<i class="tarjeta roja" title="Roja"></i>`}`;
export function banquillo(id) {
  const ficha = new Map(estado.cuerpo_tecnico.map(m => [m.rffm_codigo, m]));
  const xs = (estado.tecnicos_partido ?? []).filter(t => t.partido_id === id)
    .sort((a, b) => CARGOS.indexOf(a.funcion) - CARGOS.indexOf(b.funcion));
  return xs.length > 0 && html`<ul class="lista compacta">${xs.map(t => {
    const m = t.rffm_tecnico != null && ficha.get(t.rffm_tecnico);
    const dentro = html`<span class="cuerpo"><strong>${alias(m || t)}</strong><small>${t.funcion === 'OTRO' ? t.detalle ?? 'Técnico' : FUNCION_ACTA[t.funcion]}</small></span>
      <span class="jugadas">${tarjetas(t)}</span>`;
    return html`<li>${m ? html`<a class="fila" href="#/tecnico/${m.id}">${dentro}</a>` : html`<div class="fila">${dentro}</div>`}</li>`;
  })}</ul>`;
}

let pestana = { id: null, v: 'once' }; // se recuerda al volver de una ficha, pero no de un partido a otro

export default {
  seccion: 'partidos',
  titulo: ([id]) => nombreEquipo(partido(id)?.rival) || 'Partido',
  alEntrar: reiniciar,
  acciones: {
    ...accionesPartido,
    ...accionesLectura,
    ...accionesDisponibilidad,
    ...accionesFotos,
    async informe(b) { await (await traer(() => import('../informe.js'))).abrirInforme(b.dataset.id); },
    'partido-panel'(b) { pestana.v = b.dataset.valor; verBloque(b.closest('.bloque'), pestana.v); },
  },
  pintar([id]) {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    cargarFotos();
    const dorsal = dorsales(estado);
    const lista = participacionesDe(estado, id).map(x => ({ ...x, jugador: jugador(x.jugador_id) })).filter(x => x.jugador)
      .map(x => ({ ...x, dorsal: x.dorsal ?? dorsal(x.jugador) }))
      .sort(porPuesto);
    const jugado = p.estado === 'JUGADO';
    // A las 00:00 figuran los partidos sin hora: hasta que la tengan no se enseña el once.
    const antes = !jugado && (aFecha(p.fecha) > Date.now() || hora(p.fecha) === '00:00');
    const conLecturas = antes && pideLectura(p) && lista.length > 0;
    const once = antes ? [] : lista.filter(x => x.titular);
    const suplentes = antes ? lista : lista.filter(x => !x.titular);
    const { lista: puestos, formacion } = colocarOnce(once);
    const ul = xs => xs.length > 0 && html`<ul class="lista compacta">${xs.map(x => fila(x, jugado, !antes))}</ul>`;
    const multas = estado.sanciones.filter(s => s.partido_id === id);
    const [local, visitante] = equipos(p);
    if (pestana.id !== id) pestana = { id, v: 'once' };
    const paneles = [
      ['once', 'Once', once.length > 0 && html`${campo(puestos.map(x => ({ jugador: x.jugador, dorsal: x.dorsal, x: x.pos_x, y: x.pos_y, datos: x })), false, amplia())}
        ${formacion && html`<p class="nota">Colocación orientativa, según la posición de cada uno.</p>`}`],
      ['titulares', 'Titulares', ul(once)],
      ['suplentes', once.length ? 'Suplentes' : 'Convocados', !conLecturas && ul(suplentes)],
      ['banquillo', 'Técnicos', !antes && banquillo(id)],
      ['multas', 'Multas', multas.length > 0 && html`<ul class="lista">${multas.map(m => filaMulta(m, true))}</ul>`],
    ].filter(([, , x]) => x);

    return html`
      ${volver('partidos', 'Partidos')}
      <header class="cartel enfrentados">
        <span class="luz" data-fluido></span>
        <span class="cartel-arriba"><span>${etiquetaPartido(p)}</span><span>${ESTADO[p.estado]}</span></span>
        <h1><span>${local[0]}</span><b>${jugado ? `${local[1]}-${visitante[1]}` : 'vs'}</b><span>${visitante[0]}</span></h1>
        <p>${diaLargo(p.fecha)}${sinHora(p) ? ' · Hora por confirmar' : `, ${hora(p.fecha)}`}<br>${destino(p).nombre || capitalizar(lugar(p))}</p>
        ${!jugado && destino(p).ruta && html`<a class="ir" href="${destino(p).ruta}" target="_blank" rel="noopener" aria-label="Cómo llegar con Google Maps">${icono('ruta')}Cómo llegar</a>`}
        ${convocatoria(p)}
        ${p.estado === 'PROGRAMADO' && aFecha(p.fecha) > Date.now() && cuentaAtras(p.fecha)}
      </header>
      ${lineaTiempo(dePartido(p), 'suelta')}
      ${tarjetaPartido(p)}
      ${accesoTodos(p)}
      ${!jugado && (estado.esEditor || !conLecturas) && html`<a class="conv-once" href="#/partido/${id}/convocatoria">${icono('plantilla')}<span><strong>Convocatoria</strong><small>${estado.esEditor ? (p.convocatoria_publicada_at ? 'Publicada · citados, hora y lugar' : 'Citados, hora y lugar, y publicarla') : 'Los jugadores citados para este partido'}</small></span>${icono('siguiente')}</a>`}
      ${estado.esEditor && html`<div class="partido-gestion"><a href="#/partido/${id}/alineacion">${icono('campo')}Alineación</a>
        <button type="button" data-accion="nueva-multa" data-partido="${id}">${icono('multas')}Multa</button>
        <a href="#/partido/${id}/datos">${icono('estadisticas')}Datos</a>
        ${!antes && (situacion() === 'listas' && !fotosDe(id).length ? html`<button type="button" data-accion="subir-fotos" data-partido="${id}">${icono('camara')}Fotos</button>`
          : html`<a href="#/partido/${id}/fotos">${icono('camara')}Fotos</a>`)}</div>
        ${esPropio(p) && html`<button type="button" class="conv-once editar-propio" data-accion="editar-partido-propio" data-id="${id}">${icono('editar')}<span><strong>${jugado || antes ? 'Editar partido' : 'Poner el resultado'}</strong><small>Rival, fecha, campo y resultado</small></span>${icono('siguiente')}</button>`}
        ${!antes && lista.length > 0 && html`<button type="button" class="conv-once informe-boton" data-accion="informe" data-id="${id}">${icono('informe')}<span><strong>Informe en PDF</strong><small>Once, números y jugadores</small></span>${icono('descargar')}</button>`}`}
      ${seccionPartido(p)}
      ${conLecturas && bloqueLecturas(p)}
      ${!lista.length && vacio('Sin convocatoria', estado.esEditor ? 'Prepara la convocatoria y publícala; el once se coloca el día del partido en Alineación.' : 'Todavía no se ha publicado la lista.')}
      ${paneles.length === 1 && html`<header class="titulo-seccion"><h2>${paneles[0][1]}</h2></header>`}
      ${paneles.length > 0 && html`<div class="partido-bloque">${bloque({ accion: 'partido-panel', actual: pestana.v, etiqueta: 'Contenido del partido', paneles })}</div>`}
      ${seccionFotos(id)}`;
  },
  montar(el) { deslizarBloque(el.querySelector('.partido-bloque .bloque')); },
};
