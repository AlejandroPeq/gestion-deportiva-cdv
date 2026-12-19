import { estado, partido, jugador } from '../datos.js';
import { participacionesDe, porPlantilla } from '../calculos.js';
import { html, icono, alias, diaLargo, hora, vacio, aFecha } from '../ui.js';
import { equipos, etiquetaPartido, lugar, cuentaAtras, campo, filaMulta, volver, nombreEquipo, convocatoria, capitalizar } from './comunes.js';
import { bloqueLecturas, accionesLectura, pideLectura } from './lecturas.js';

// Hasta una hora antes del partido lo importante es la convocatoria y quién la ha
// leído; desde entonces (y con el partido jugado) se ve el once en el campo.
const ANTES_DEL_ONCE = 60 * 60 * 1000;

const ESTADO = { PROGRAMADO: 'Por jugar', JUGADO: 'Final', APLAZADO: 'Aplazado' };

// Dorsal y cambios según el acta de la RFFM cuando los hay.
const cambio = x => (x.titular ? x.minuto_salida != null && x.minuto_salida < 90 && `Sale en el ${x.minuto_salida}′`
  : x.minuto_entrada != null && `Entra en el ${x.minuto_entrada}′`);
const fila = (x, jugado) => html`<li><a class="fila" href="#/jugador/${x.jugador.id}"><b class="puesto">${x.dorsal ?? x.jugador.dorsal ?? '–'}</b><span class="cuerpo"><strong>${alias(x.jugador)}${x.capitan && html` <span class="etiqueta">C</span>`}</strong>${jugado && cambio(x) && html`<small>${cambio(x)}</small>`}</span>
  ${jugado && html`<span class="jugadas">${x.goles > 0 && html`<span>${x.goles} G</span>`}${x.asistencias > 0 && html`<span>${x.asistencias} A</span>`}
    ${Array.from({ length: x.amarillas }, () => html`<i class="tarjeta amarilla" title="Amarilla"></i>`)}${x.roja && html`<i class="tarjeta roja" title="Roja"></i>`}</span>
    <span class="minutos">${x.minutos}′</span>`}</a></li>`;

export default {
  seccion: 'partidos',
  titulo: ([id]) => nombreEquipo(partido(id)?.rival) || 'Partido',
  acciones: { ...accionesLectura },
  pintar([id]) {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    const lista = participacionesDe(estado, id).map(x => ({ ...x, jugador: jugador(x.jugador_id) })).filter(x => x.jugador)
      .sort((a, b) => (a.dorsal ?? 100) - (b.dorsal ?? 100) || porPlantilla(a.jugador, b.jugador));
    const jugado = p.estado === 'JUGADO';
    const antes = !jugado && aFecha(p.fecha) - Date.now() > ANTES_DEL_ONCE;
    const conLecturas = antes && pideLectura(p) && lista.length > 0;
    const once = antes ? [] : lista.filter(x => x.titular);
    const suplentes = antes ? lista : lista.filter(x => !x.titular);
    const multas = estado.sanciones.filter(s => s.partido_id === id);
    const [local, visitante] = equipos(p);

    return html`
      ${volver('partidos', 'Partidos')}
      <header class="cartel enfrentados">
        <span class="luz" data-fluido></span>
        <span class="cartel-arriba"><span>${etiquetaPartido(p)}</span><span>${ESTADO[p.estado]}</span></span>
        <h1><span>${local[0]}</span><b>${jugado ? `${local[1]}-${visitante[1]}` : 'vs'}</b><span>${visitante[0]}</span></h1>
        <p>${diaLargo(p.fecha)}, ${hora(p.fecha)}<br>${capitalizar(lugar(p))}</p>
        ${convocatoria(p)}
        ${p.estado === 'PROGRAMADO' && aFecha(p.fecha) > Date.now() && cuentaAtras(p.fecha)}
      </header>
      ${!jugado && (estado.esEditor || !conLecturas) && html`<a class="conv-once" href="#/partido/${id}/convocatoria">${icono('plantilla')}<span><strong>Convocatoria</strong><small>${estado.esEditor ? (p.convocatoria_publicada_at ? 'Publicada · modificarla o retirarla' : 'Elegir a los citados y publicarla') : 'Los jugadores citados para este partido'}</small></span>${icono('siguiente')}</a>`}
      ${conLecturas && bloqueLecturas(p)}
      ${estado.esEditor && html`<div class="acciones"><a class="boton principal" href="#/partido/${id}/alineacion">${icono('campo')}${jugado ? 'Alineación y datos' : 'Alineación'}</a>
        <button type="button" class="boton" data-accion="editar-partido" data-id="${id}">${icono('editar')}Editar</button>
        <button type="button" class="boton" data-accion="nueva-multa" data-partido="${id}">${icono('multas')}Multa</button></div>`}
      ${!lista.length && vacio('Sin convocatoria', estado.esEditor ? 'Prepara la convocatoria y publícala; el once se coloca el día del partido en Alineación.' : 'Todavía no se ha publicado la lista.')}
      <div class="columnas">
        ${once.some(x => x.pos_x != null) && html`<section><header class="titulo-seccion"><h2>Once inicial</h2></header>
          ${campo(once.filter(x => x.pos_x != null).map(x => ({ jugador: x.jugador, x: x.pos_x, y: x.pos_y })))}</section>`}
        ${lista.length > 0 && !conLecturas && html`<section>
          ${once.length > 0 && html`<header class="titulo-seccion"><h2>Titulares</h2></header><ul class="lista compacta">${once.map(x => fila(x, jugado))}</ul>`}
          ${suplentes.length > 0 && html`<header class="titulo-seccion"><h2>${once.length ? 'Suplentes' : 'Convocados'}</h2></header><ul class="lista compacta">${suplentes.map(x => fila(x, jugado))}</ul>`}</section>`}
        ${multas.length > 0 && html`<section><header class="titulo-seccion"><h2>Multas del partido</h2></header><ul class="lista">${multas.map(s => filaMulta(s, true))}</ul></section>`}
      </div>`;
  },
};
