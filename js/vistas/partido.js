import { conCamiseta } from '../camisetas.js';
import { amplia } from '../escritorio.js';
import { estado, partido, jugador } from '../datos.js';
import { participacionesDe, porPuesto, dorsales, APUNTES, FUNCION_ACTA, colocarOnce, esPropio, sinHora, expulsado, otraFechaRffm } from '../calculos.js';
import { html, plural, icono, alias, diaLargo, hora, vacio, aFecha, traer, mensaje } from '../ui.js';
import { equipos, etiquetaPartido, lugar, cuentaAtras, campo, filaMulta, volver, volverDe, opciones, nombreEquipo, convocatoria, capitalizar, bloque, verBloque, deslizarBloque, destino } from './comunes.js';
import { bloqueLecturas, accionesLectura, pideLectura } from './lecturas.js';
import { tarjetaPartido, accesoTodos, accionesDisponibilidad } from '../disponibilidad.js';
import { lineaTiempo, dePartido } from '../tiempo.js';
import { listos } from '../fotos/estilos.js';
import { listos as lista, pestanaPartido, accionesPartido, reiniciar } from '../lista.js';
import { enJuego, recienAcabado, fase } from '../directo.js';
import { enVivo, resultadoVivo, seguir, verCronica } from '../directo/piezas.js';
import { DIRECTO, PREVIA } from '../config.js';
import { conPrevia, opcionPrevia, rutaPrevia } from '../previa/boton.js';
import { enlacePartido } from '../valorar/inicio.js';
import { cargarFotos, seccionFotos, accionesFotos } from '../fotos.js';

await Promise.all([listos, lista]);

// Hasta la hora de inicio lo importante es la convocatoria y quién la ha leído;
// desde entonces (y con el partido jugado) se ve el once en el campo.

const ESTADO = { PROGRAMADO: 'Por jugar', JUGADO: 'Final', APLAZADO: 'Aplazado' };

// Dorsal y cambios según el acta de la RFFM cuando los hay.
const cambio = x => (x.titular ? x.minuto_salida != null && x.minuto_salida < 90 && `Sale en el ${x.minuto_salida}′`
  : x.minuto_entrada != null && `Entra en el ${x.minuto_entrada}′`);
// Lo apuntado a mano; las asistencias ya salen a la derecha.
const apuntes = x => APUNTES.slice(1).filter(a => x[a.campo] > 0).map(a => plural(x[a.campo], ...a.frase));
const fila = (x, jugado, empezado) => html`<li><a class="fila" href="#/jugador/${x.jugador.id}"><b class="puesto">${x.dorsal ?? '–'}</b><span class="cuerpo"><strong>${alias(x.jugador)}${empezado && x.capitan && html` <span class="etiqueta">C</span>`}</strong>${empezado && html`<small>${[jugado && cambio(x), ...apuntes(x)].filter(Boolean).join(' · ')}</small>`}</span>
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

// Los gestores lo ven en tres pestañas, como un entreno: lo que se prepara, quién viene y cómo fue. Los jugadores, todo seguido.
const PESTANAS = [['partido', 'Partido'], ['asistencia', 'Asistencia'], ['resumen', 'Resumen']];
const jugadoYa = p => p.estado === 'JUGADO';
/** La que se ve. La dirección del partido, sin más, abre en Partido o, si ya se ha jugado, en Resumen. */
const cual = (p, t) => (t === 'previa' ? 'partido' : t ?? (jugadoYa(p) ? 'resumen' : 'partido'));
const rutaDe = (p, k) => `partido/${p.id}${k === 'asistencia' ? '/asistencia' : k === 'resumen' ? (jugadoYa(p) ? '' : '/resumen') : jugadoYa(p) ? '/previa' : ''}`;
let visto = null; // el partido que se está viendo
/** Editar un partido: los de liga, por encima de la RFFM; los creados en la app, enteros. */
export const accionEditar = p => (esPropio(p) ? 'editar-partido-propio' : 'editar-partido-liga');
/** Aviso a los gestores: pusieron una fecha y la RFFM tiene ahora otra. */
export const avisoFecha = p => {
  const f = estado.esEditor && otraFechaRffm(p);
  return f && html`<button type="button" class="alerta otra-fecha" data-accion="editar-partido-liga" data-id="${p.id}">${icono('alerta')}<span><strong>La RFFM tiene otra fecha</strong><small>${diaLargo(f)}${!sinHora({ fecha: f }) && `, ${hora(f)}`}. Se ve la que pusisteis: toca para revisarla.</small></span></button>`;
};

export default {
  seccion: 'partidos',
  pestanas([id, t]) {
    const p = estado.esEditor && partido(id);
    return p ? PESTANAS.map(([k, nombre]) => [k === cual(p, t) ? `partido/${id}${t ? `/${t}` : ''}` : rutaDe(p, k), nombre]) : null;
  },
  titulo: ([id]) => nombreEquipo(partido(id)?.rival) || 'Partido',
  alEntrar([id]) { if (id !== visto) reiniciar(); visto = id; },
  acciones: {
    ...accionesPartido,
    ...accionesLectura,
    ...accionesDisponibilidad,
    ...accionesFotos,
    async informe(b) { await (await traer(() => import('../informe.js'))).abrirInforme(b.dataset.id); },
    'fotos-luego': () => mensaje('Podrás subir fotos cuando empiece el partido.'),
    'partido-panel'(b) { pestana.v = b.dataset.valor; verBloque(b.closest('.bloque'), pestana.v); },
  },
  pintar([id, t]) {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    cargarFotos();
    const dorsal = dorsales(estado);
    const lista = participacionesDe(estado, id).map(x => ({ ...x, jugador: jugador(x.jugador_id) })).filter(x => x.jugador)
      .map(x => ({ ...x, dorsal: x.dorsal ?? dorsal(x.jugador) }))
      .sort(porPuesto);
    const jugado = p.estado === 'JUGADO';
    // A las 00:00 figuran los partidos sin hora: hasta que la tengan no se enseña el once.
    const antes = !jugado && !fase(id) && (aFecha(p.fecha) > Date.now() || hora(p.fecha) === '00:00');
    const conLecturas = antes && pideLectura(p) && lista.length > 0;
    const once = antes ? [] : lista.filter(x => x.titular);
    const suplentes = antes ? lista : lista.filter(x => !x.titular);
    const { lista: puestos, formacion } = colocarOnce(once);
    const ul = xs => xs.length > 0 && html`<ul class="lista compacta">${xs.map(x => fila(x, jugado, !antes))}</ul>`;
    const multas = estado.sanciones.filter(s => s.partido_id === id);
    const [local, visitante] = equipos(p);
    if (pestana.id !== id) pestana = { id, v: 'once' };
    const ve = estado.esEditor ? cual(p, t) : 'todo';
    const paneles = [
      ['once', 'Once', once.length > 0 && html`${campo(puestos.map(x => ({ jugador: x.jugador, dorsal: x.dorsal, x: x.pos_x, y: x.pos_y, datos: x })), false, amplia(), conCamiseta(p))}
        ${formacion && html`<p class="nota">Colocación orientativa, según la posición de cada uno.</p>`}`],
      ['titulares', 'Titulares', ul(once)],
      ['suplentes', once.length ? 'Suplentes' : 'Convocados', !conLecturas && ul(suplentes)],
      ['banquillo', 'Técnicos', !antes && banquillo(id)],
      ['multas', 'Multas', ve === 'todo' && multas.length > 0 && html`<ul class="lista">${multas.map(m => filaMulta(m, true))}</ul>`],
    ].filter(([, , x]) => x);
    const contenido = html`${paneles.length === 1 && html`<header class="titulo-seccion"><h2>${paneles[0][1]}</h2></header>`}
      ${paneles.length > 0 && html`<div class="partido-bloque">${bloque({ accion: 'partido-panel', actual: pestana.v, etiqueta: 'Contenido del partido', paneles })}</div>`}`;
    const arriba = volverDe(`partido/${id}`, 'partidos', 'Partidos');
    const vivo = enJuego(p), acabado = recienAcabado(p), relato = !antes && ve !== 'partido' && verCronica(p);
    const cartel = html`<header class="cartel enfrentados">
        <span class="luz" data-fluido></span>
        <span class="cartel-arriba"><span>${etiquetaPartido(p)}</span>${vivo ? enVivo(p) : html`<span>${acabado ? DIRECTO.textos.fases.FINAL : ESTADO[p.estado]}</span>`}</span>
        <h1><span>${local[0]}</span><b>${jugado ? `${local[1]}-${visitante[1]}` : vivo || acabado ? resultadoVivo(p) : 'vs'}</b><span>${visitante[0]}</span></h1>
        <p>${diaLargo(p.fecha)}${sinHora(p) ? ' · Hora por confirmar' : `, ${hora(p.fecha)}`}<br>${destino(p).nombre || capitalizar(lugar(p))}</p>
        ${seguir(p)}
        ${!jugado && !acabado && destino(p).ruta && html`<a class="ir" href="${destino(p).ruta}" target="_blank" rel="noopener" aria-label="Cómo llegar con Google Maps">${icono('ruta')}Cómo llegar</a>`}
        ${convocatoria(p)}
        ${antes && p.estado === 'PROGRAMADO' && aFecha(p.fecha) > Date.now() && cuentaAtras(p.fecha)}
        ${estado.esEditor && opciones([
          opcionPrevia(p),
          { icono: icono('plantilla'), texto: 'Convocatoria', largo: jugado ? 'Convocatoria' : p.convocatoria_publicada_at ? 'Convocatoria, publicada' : 'Convocatoria, sin publicar', ruta: `partido/${id}/convocatoria`, hecha: !jugado && !!p.convocatoria_publicada_at },
          { icono: icono('campo'), texto: 'Alineación', ruta: `partido/${id}/alineacion` },
          { icono: icono('estadisticas'), texto: 'Datos', largo: 'Datos del partido', ruta: `partido/${id}/datos` },
          { icono: icono('multas'), texto: 'Multa', largo: 'Poner una multa de este partido', accion: 'nueva-multa', datos: html`data-partido="${id}"` },
          // Las fotos se suben desde que empieza. Hasta entonces, su sitio es de la previa si el partido la tiene.
          antes ? !conPrevia(p) && { icono: icono('camara'), texto: 'Fotos', accion: 'fotos-luego', apagada: true } : { icono: icono('camara'), texto: 'Fotos', largo: 'Fotos del partido', ruta: `partido/${id}/fotos` },
          { icono: icono('editar'), texto: 'Editar', largo: 'Editar el partido: fecha, campo y dirección', accion: accionEditar(p), datos: html`data-id="${id}"` },
        ])}
      </header>`;
    // Las opciones van en el cartel, como en un entreno. En Asistencia, y en Resumen hasta que empieza, basta una cabecera corta: el cartel grande es del partido.
    const corta = html`<header class="pl-titulo"><small>${diaLargo(p.fecha)}${!sinHora(p) && ` · ${hora(p.fecha)}`}</small><h1>${nombreEquipo(p.rival)}</h1></header>`;
    if (ve === 'asistencia') return html`${arriba}${corta}${pestanaPartido(p)}`;

    // Editar está en el cartel. Aparte, solo lo que corre prisa: el resultado de un amistoso ya jugado.
    const propio = estado.esEditor && esPropio(p) && !jugado && !antes && html`<button type="button" class="conv-once editar-propio" data-accion="editar-partido-propio" data-id="${id}">${icono('editar')}<span><strong>Poner el resultado</strong><small>Y pasará a estar jugado</small></span>${icono('siguiente')}</button>`;
    if (ve === 'resumen') {
      return html`${arriba}${antes ? corta : cartel}
      ${!antes && lista.length > 0 && html`<button type="button" class="conv-once informe-boton" data-accion="informe" data-id="${id}">${icono('informe')}<span><strong>Informe en PDF</strong><small>Once, números y jugadores</small></span>${icono('descargar')}</button>`}
      ${!antes && propio}
      ${!antes && enlacePartido(id)}
      ${relato && html`<section class="panel dv-cronica"><h2>${DIRECTO.textos.cronica}</h2>${relato}</section>`}
      ${antes ? vacio('Todavía no se ha jugado', 'Aquí saldrán la crónica, el once, los suplentes, las fotos y el informe en PDF.') : !lista.length && vacio('Sin jugadores', 'Elígelos en Alineación o espera al acta de la RFFM.')}
      ${!antes && contenido}
      ${seccionFotos(id)}`;
    }
    return html`
      ${arriba}
      ${cartel}
      ${avisoFecha(p)}
      ${lineaTiempo(dePartido(p), 'suelta')}
      ${tarjetaPartido(p)}
      ${accesoTodos(p)}
      ${!estado.esEditor && conPrevia(p) && html`<a class="conv-once" href="#/${rutaPrevia(p)}">${icono('ojo')}<span><strong>${PREVIA.boton}</strong><small>${PREVIA.entrada}</small></span>${icono('siguiente')}</a>`}
      ${!estado.esEditor && !jugado && !conLecturas && html`<a class="conv-once" href="#/partido/${id}/convocatoria">${icono('plantilla')}<span><strong>Convocatoria</strong><small>Los jugadores citados para este partido</small></span>${icono('siguiente')}</a>`}
      ${propio}
      ${ve === 'todo' && !antes && enlacePartido(id)}
      ${conLecturas && bloqueLecturas(p)}
      ${!lista.length && (ve === 'todo' || !jugado) && vacio('Sin convocatoria', estado.esEditor ? 'Prepara la convocatoria y publícala; el once se coloca el día del partido en Alineación.' : 'Todavía no se ha publicado la lista.')}
      ${ve === 'todo' && relato && html`<section class="panel dv-cronica"><h2>${DIRECTO.textos.cronica}</h2>${relato}</section>`}
      ${(ve === 'todo' || antes) && contenido}
      ${ve === 'todo' && seccionFotos(id)}`;
  },
  montar(el) { deslizarBloque(el.querySelector('.partido-bloque .bloque')); },
};
