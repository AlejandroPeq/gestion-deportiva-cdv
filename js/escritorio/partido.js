// Un partido en ordenador y tablet: la temporada a la izquierda y, al lado, el partido con todo a la vista
// (el once, los minutos de cada uno, la convocatoria, el rival, las multas y las fotos).
import { enlacePartido } from '../valorar/inicio.js';
import { conCamiseta } from '../camisetas.js';
import { estado, config, partido, jugador } from '../datos.js';
import { participacionesDe, porPuesto, dorsales, colocarOnce, esPropio, sinHora, expulsado, deLiga, jugados, POSICIONES, porFecha } from '../calculos.js';
import { html, icono, alias, avatar, diaLargo, dia, hora, vacio, aFecha, euros } from '../ui.js';
import { PESTANAS_LIGA, equipos, etiquetaPartido, lugar, cuentaAtras, campo, volver, capitalizar, destino, tablaLiga, rachaLiga, marcaResultado, filaMulta } from '../vistas/comunes.js';
import { bloqueLecturas, accionesLectura, pideLectura } from '../vistas/lecturas.js';
import { banquillo, accionEditar, avisoFecha } from '../vistas/partido.js';
import { tarjetaPartido, accionesDisponibilidad, verTodos, admite, repaso, cuantos, barra } from '../disponibilidad.js';
import { lineaTiempo, dePartido } from '../tiempo.js';
import { seccionPartido, accionesPartido } from '../lista.js';
import { cargarFotos, situacion, fotosDe, seccionFotos, accionesFotos } from '../fotos.js';
import { enJuego, recienAcabado, porEmpezar, fase } from '../directo.js';
import { enVivo, resultadoVivo, seguir, verCronica } from '../directo/piezas.js';
import { DIRECTO, PREVIA } from '../config.js';
import { conPrevia, rutaPrevia } from '../previa/boton.js';
import { amplia } from '../escritorio.js';
import { panel, tabla, montarMaestro } from './piezas.js';
import { listaPartidos } from './partidos.js';

const ESTADO = { PROGRAMADO: 'Por jugar', JUGADO: 'Final', APLAZADO: 'Aplazado' };

function cartel(p) {
  const [a, b] = equipos(p), jugado = p.estado === 'JUGADO', vivo = enJuego(p), acabado = recienAcabado(p), d = destino(p), sitio = d.nombre || capitalizar(lugar(p));
  const escudos = new Map(estado.clasificacion.filter(f => f.escudo_url).map(f => [f.rffm_equipo, f.escudo_url])), nuestro = escudos.get(config()?.rffm_equipo), suyo = escudos.get(p.rffm_rival);
  const equipo = (nombre, url) => html`<span class="m-equipo"><span class="escudo" aria-hidden="true">${nombre.charAt(0)}${url && html`<img src="${url}" alt="" decoding="async" referrerpolicy="no-referrer">`}</span><span>${nombre}</span></span>`;
  const casa = p.local_visitante === 'LOCAL';
  return html`<header class="m-cartel"><span class="luz" data-fluido></span>
    <p class="m-cartel-arriba"><span>${etiquetaPartido(p)}</span>${vivo ? enVivo(p) : html`<span>${acabado ? DIRECTO.textos.fases.FINAL : ESTADO[p.estado]}</span>`}</p>
    <h1>${equipo(a[0], casa ? nuestro : suyo)}<b>${jugado ? `${a[1]}-${b[1]}` : vivo || acabado ? resultadoVivo(p) : sinHora(p) ? 'vs' : hora(p.fecha)}</b>${equipo(b[0], casa ? suyo : nuestro)}</h1>
    ${seguir(p)}
    <div class="m-cartel-pie"><span>${icono('partidos')}${diaLargo(p.fecha)}${sinHora(p) && ' · Hora por confirmar'}</span>
      ${d.ruta && !jugado ? html`<a href="${d.ruta}" target="_blank" rel="noopener" aria-label="Cómo llegar a ${sitio} con Google Maps">${icono('mapa')}${sitio}${icono('ruta')}</a>` : html`<span>${icono('mapa')}${sitio}</span>`}
      ${!jugado && p.hora_convocatoria && html`<span>${icono('reloj')}Convocatoria a las ${p.hora_convocatoria.slice(0, 5)}</span>`}
      ${p.estado === 'PROGRAMADO' && !fase(p.id) && aFecha(p.fecha) > Date.now() && cuentaAtras(p.fecha)}</div></header>`;
}
function botones(p, antes, hayGente) {
  const jugado = p.estado === 'JUGADO', ir = (ruta, i, t) => html`<a href="#/partido/${p.id}/${ruta}">${icono(i)}${t}</a>`, hacer = (accion, i, t, mas) => html`<button type="button" data-accion="${accion}" ${mas}>${icono(i)}${t}</button>`;
  if (!estado.esEditor) return !jugado && html`<nav class="m-barra-accion" aria-label="Del partido">${conPrevia(p) && ir('rival', 'ojo', PREVIA.boton)}${ir('convocatoria', 'plantilla', 'Convocatoria')}</nav>`;
  return html`<nav class="m-barra-accion" aria-label="Del partido">
    ${conPrevia(p) && ir('rival', 'ojo', PREVIA.boton)}${verTodos() && admite(p) && ir('disponibilidad', 'disponible', 'Disponibilidad')}${!jugado && ir('convocatoria', 'plantilla', 'Convocatoria')}${ir('alineacion', 'campo', 'Alineación')}
    ${(!antes || porEmpezar(p)) && ir('datos', 'estadisticas', 'Datos')}${hacer('nueva-multa', 'multas', 'Multa', html`data-partido="${p.id}"`)}
    ${!antes && (situacion() === 'listas' && !fotosDe(p.id).length ? hacer('subir-fotos', 'camara', 'Fotos', html`data-partido="${p.id}"`) : ir('fotos', 'camara', 'Fotos'))}
    ${hacer(accionEditar(p), 'editar', !esPropio(p) || jugado || antes ? 'Editar' : 'Resultado', html`data-id="${p.id}"`)}${!antes && hayGente && hacer('informe', 'informe', 'Informe PDF', html`data-id="${p.id}"`)}</nav>`;
}
/** Cómo va el rival en la liga y cómo quedó el partido de la otra vuelta. */
function rival(p) {
  const f = tablaLiga(estado, config()).find(x => x.rffm_equipo === p.rffm_rival);
  const otros = jugados(deLiga(estado.partidos)).filter(x => x.id !== p.id && x.rffm_rival != null && x.rffm_rival === p.rffm_rival).sort(porFecha).reverse().slice(0, 3);
  if (!f && !otros.length) return '';
  return panel({ titulo: 'El rival', ...(conPrevia(p) && { ruta: rutaPrevia(p), enlace: PREVIA.boton }) }, html`${f && html`<ul class="m-datos"><li><b>${f.posicion}º</b>Puesto</li><li><b>${f.puntos}</b>Puntos</li><li><b>${f.gf}</b>Goles a favor</li><li><b>${f.gc}</b>En contra</li></ul>${f.racha && html`<p class="m-linea"><span>Sus últimos partidos</span>${rachaLiga(f.racha)}</p>`}`}
    ${otros.map(x => { const [a, b] = equipos(x); return html`<a class="m-fila" href="#/partido/${x.id}"><span><strong>${x.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}, ${dia(x.fecha)}</strong><small>Nuestro partido anterior</small></span><b class="m-marcador">${a[1]}-${b[1]}</b>${marcaResultado(x)}</a>`; })}`);
}
/** Los citados, por líneas. */
const citados = lista => panel({ titulo: 'Convocados', n: lista.length }, html`<div class="m-citados">${Object.entries(POSICIONES).map(([k, t]) => { const xs = lista.filter(x => x.jugador.posicion === k); return xs.length > 0 && html`<section><h3>${t}</h3><ul>${xs.map(x => html`<li><a href="#/jugador/${x.jugador.id}">${avatar(x.jugador, 'mini')}<span>${alias(x.jugador)}</span><small>${x.dorsal ?? ''}</small></a></li>`)}</ul></section>`; })}</div>`);

export function detalle(id) {
  const p = partido(id);
  if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
  cargarFotos();
  const dorsal = dorsales(estado), jugado = p.estado === 'JUGADO', antes = !jugado && !fase(id) && (aFecha(p.fecha) > Date.now() || hora(p.fecha) === '00:00');
  const lista = participacionesDe(estado, id).map(x => ({ ...x, jugador: jugador(x.jugador_id) })).filter(x => x.jugador).map(x => ({ ...x, dorsal: x.dorsal ?? dorsal(x.jugador) })).sort(porPuesto);
  const conLecturas = antes && pideLectura(p) && lista.length > 0, once = antes ? [] : lista.filter(x => x.titular), { lista: puestos, formacion } = colocarOnce(once);
  const multas = estado.sanciones.filter(s => s.partido_id === id), tecnicos = !antes && banquillo(id), relato = !antes && verCronica(p), n = (c, t, largo, k) => ({ c, t, largo, num: true, v: x => x[k] ?? 0 });
  const r = verTodos() && admite(p) && cuantos(repaso(p));
  const jugadores = xs => tabla({ clave: `partido`, etiqueta: 'Jugadores del partido', clase: 'compacta', filas: xs, abrir: x => ({ ruta: `jugador/${x.jugador.id}` }), apagada: x => !x.titular && !x.minutos, columnas: [
    { c: 'nombre', t: 'Jugador', v: x => alias(x.jugador), h: x => html`<span class="m-jugador"><b>${x.dorsal ?? '–'}</b><strong>${alias(x.jugador)}</strong>${x.capitan && html`<span class="m-chip">C</span>`}</span>` },
    { c: 'papel', t: 'Papel', v: x => (x.titular ? 0 : 1), h: x => (x.titular ? (x.minuto_salida != null && x.minuto_salida < 90 ? `Sale ${x.minuto_salida}′` : 'Titular') : x.minuto_entrada != null ? `Entra ${x.minuto_entrada}′` : 'Suplente') },
    { c: 'min', t: 'Min', largo: 'Minutos', num: true, v: x => x.minutos }, n('g', 'G', 'Goles', 'goles'), n('a', 'A', 'Asistencias', 'asistencias'),
    { c: 't', t: 'Tarj.', largo: 'Tarjetas', num: true, v: x => (x.amarillas ?? 0) + (expulsado(x) ? 3 : 0), h: x => html`<span class="m-tarjetas">${Array.from({ length: x.amarillas ?? 0 }, () => html`<i class="tarjeta amarilla"></i>`)}${expulsado(x) && html`<i class="tarjeta roja"></i>`}${!x.amarillas && !expulsado(x) && '–'}</span>` }] });
  return html`${volver('partidos', 'Partidos')}${cartel(p)}${botones(p, antes, lista.length > 0)}${avisoFecha(p)}
    ${antes ? html`<div class="m-partes"><div>${tarjetaPartido(p)}${seccionPartido(p)}${conLecturas ? bloqueLecturas(p, { abierta: true }) : lista.length ? citados(lista) : panel({ titulo: 'Convocados' }, html`<p class="m-aviso">${estado.esEditor ? 'Todavía no has elegido a nadie. Prepárala en Convocatoria.' : 'Todavía no se ha publicado la lista.'}</p>`)}</div>
        <div>${r && panel({ titulo: 'Disponibilidad', ruta: `partido/${id}/disponibilidad`, enlace: 'Ver todos' }, html`<ul class="m-datos"><li><b>${r.SI}</b>Pueden</li><li><b>${r.DUDA}</b>Dudan</li><li><b>${r.NO}</b>No pueden</li><li><b>${r.FALTA}</b>Sin responder</li></ul><div class="m-hueco">${barra(r)}</div>`)}${lineaTiempo(dePartido(p), 'suelta')}${rival(p)}</div></div>`
      : !lista.length ? vacio('Sin jugadores', estado.esEditor ? 'Elígelos en Alineación o espera al acta de la RFFM.' : 'Aparecerán con el acta de la RFFM.')
      : html`<div class="m-partes jugado"><div>${once.length > 0 && panel({ titulo: 'El once', lado: formacion && html`<small>Colocación orientativa</small>`, clase: 'once' }, campo(puestos.map(x => ({ jugador: x.jugador, dorsal: x.dorsal, x: x.pos_x, y: x.pos_y, datos: x })), false, amplia(), conCamiseta(p)))}
          ${tecnicos && panel({ titulo: 'En el banquillo' }, tecnicos)}${multas.length > 0 && panel({ titulo: 'Multas', n: multas.length, lado: html`<small>${euros(multas.reduce((t, m) => t + Number(m.importe_total), 0))}</small>` }, html`<ul class="lista">${multas.map(m => filaMulta(m, true))}</ul>`)}${rival(p)}</div>
        <div>${enlacePartido(id)}${relato && panel({ titulo: DIRECTO.textos.cronica, clase: 'dv-cronica' }, html`<div class="dv-cronica-cuerpo">${relato}</div>`)}${seccionPartido(p)}${jugadores(lista)}</div></div>`}
    ${seccionFotos(id)}`;
}
export const accionesDetalle = { ...accionesPartido, ...accionesLectura, ...accionesDisponibilidad, ...accionesFotos };

export default () => ({
  acciones: accionesDetalle,
  pintar: ([id]) => html`<div class="m-dos solo-detalle"><nav class="m-lista" data-lista="partidos" aria-label="Partidos de la temporada">${listaPartidos(id)}</nav><div class="m-detalle">${detalle(id)}</div></div>`,
  montar: montarMaestro,
  pestanas: PESTANAS_LIGA, // sigue a mano el resto de la sección
});
