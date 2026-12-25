// Inicio en ordenador y tablet: un panel con el próximo partido, lo que hay que preparar, las cifras de
// la temporada, la tabla, los últimos partidos y quién debe. Todo a la vista, sin bajar.
import { estado, config, persona as quien } from '../datos.js';
import { participacionesDe, partidosTemporada, proximo, jugados, balance, morosos, multasTemporada, total, resultado, impedimentos, porPlantilla, deLiga, oficiales, sinHora, estadisticas, rutaFicha, multadoClave } from '../calculos.js';
import { html, icono, diaLargo, dia, hora, aliasCorto, plural, euros } from '../ui.js';
import { etiquetaPartido, lugar, racha, equipos, cuentaAtras, tablaLiga, nombreEquipo, destino, capitalizar, marcaResultado, tipoPartido } from '../vistas/comunes.js';
import { miPersona } from '../identidad.js';
import { tarjetaEntreno, tarjetaSemana, verTodos, admite, respuestaDe, repaso, cuantos } from '../disponibilidad.js';
import { hayCuotas, deudores, euros as eurosCuota } from '../cuotas/calculos.js';
import { lineaTiempo, dePartido } from '../tiempo.js';
import { tarjetaCumple } from '../cumples.js';
import { tarjetaWrapped } from '../wrapped.js';
import { planEquipo } from '../vistas/inicio.js';
import { tiraActivos } from '../activos.js';
import { tarjetaVivo } from '../directo/piezas.js';
import { tarjetaValorar } from '../valorar/inicio.js';
import { tarjetaReto } from '../juegos/inicio.js';
import { panel, cifras, chip, persona } from './piezas.js';

function siguiente(p) {
  if (!p) return html`<section class="m-panel m-proximo sin"><span class="luz" data-fluido></span><small>Temporada ${estado.temporada}</small><h2>Sin partidos a la vista</h2><p>Cuando haya fecha para el siguiente, aparecerá aquí.</p></section>`;
  const d = destino(p), sitio = d.nombre || capitalizar(lugar(p)), t = lineaTiempo(dePartido(p));
  return html`<section class="m-panel m-proximo"><span class="luz" data-fluido></span>
    <header><small>Próximo partido</small><small>${etiquetaPartido(p)}</small></header>
    <div class="m-rival"><h2><a href="#/partido/${p.id}">${nombreEquipo(p.rival)}</a></h2><p>${diaLargo(p.fecha)} · ${p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}</p></div>
    <dl><div><dt>Convocatoria</dt><dd>${p.hora_convocatoria?.slice(0, 5) ?? html`<i>Por confirmar</i>`}</dd></div><div><dt>Partido</dt><dd>${sinHora(p) ? html`<i>Por confirmar</i>` : hora(p.fecha)}</dd></div>
      <div class="m-falta"><dt>Faltan</dt><dd>${cuentaAtras(p.fecha)}</dd></div></dl>
    <footer>${d.ruta ? html`<a class="m-sitio" href="${d.ruta}" target="_blank" rel="noopener" aria-label="Cómo llegar a ${sitio} con Google Maps">${icono('mapa')}<span>${sitio}</span>${icono('ruta')}</a>` : html`<span class="m-sitio">${icono('mapa')}<span>${sitio}</span></span>`}${t}</footer></section>`;
}

/** Lo que le queda al gestor para el próximo partido, a un clic y con su estado. */
function preparar(p) {
  const citados = participacionesDe(estado, p.id), once = citados.filter(x => x.titular).length, r = verTodos() && admite(p) && cuantos(repaso(p)), publicada = !!p.convocatoria_publicada_at;
  const fila = (ruta, dibujo, titulo, texto, chapa, hecho) => html`<li><a class="m-fila" href="#/partido/${p.id}/${ruta}">${icono(dibujo)}<span><strong>${titulo}</strong><small>${texto}</small></span>${chip(chapa, hecho ? 'hecho' : 'falta')}</a></li>`;
  return html`<ul class="m-filas">
    ${r && fila('disponibilidad', 'disponible', 'Disponibilidad', `${plural(r.SI, 'puede', 'pueden')} · ${plural(r.NO, 'no puede', 'no pueden')}`, r.FALTA ? `Faltan ${r.FALTA}` : 'Completa', !r.FALTA)}
    ${fila('convocatoria', 'plantilla', 'Convocatoria', citados.length ? plural(citados.length, 'convocado') : 'Sin convocados', publicada ? 'Publicada' : 'Sin publicar', publicada)}
    ${fila('alineacion', 'campo', 'Alineación', once ? `${once} de 11 titulares` : 'Once por elegir', once === 11 ? 'Hecha' : 'Pendiente', once === 11)}
    ${!p.hora_convocatoria && html`<li><button type="button" class="m-fila" data-accion="editar-partido" data-id="${p.id}">${icono('reloj')}<span><strong>Hora de la convocatoria</strong><small>Todavía sin poner</small></span>${chip('Ponerla', 'falta')}</button></li>`}</ul>`;
}

/** Nuestro puesto con los que tenemos cerca. */
export function liga(filas, nuestro, cuantas = 6) {
  const i = Math.max(filas.findIndex(f => f.rffm_equipo === nuestro), 0), desde = Math.min(Math.max(i - Math.floor(cuantas / 2), 0), Math.max(filas.length - cuantas, 0));
  return html`<ol class="m-liga">${filas.slice(desde, desde + cuantas).map(f => html`<li ${f.rffm_equipo === nuestro && html`aria-current="true"`}><b>${f.posicion}</b><span>${nombreEquipo(f.equipo)}</span><small>${f.pj} PJ</small><strong>${f.puntos}</strong></li>`)}</ol>`;
}
const jugado = p => {
  const [a, b] = equipos(p), [n, mes] = dia(p.fecha).split(' ');
  return html`<li><a class="m-fila partido" href="#/partido/${p.id}"><span class="m-dia"><b>${n}</b>${mes}</span><span><strong>${nombreEquipo(p.rival)}</strong><small>${tipoPartido(p) || (p.jornada ? `J${p.jornada} · ` : '')}${p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}</small></span>${p.estado === 'JUGADO' ? html`<b class="m-marcador">${a[1]}-${b[1]}</b>${marcaResultado(p)}` : chip(sinHora(p) ? 'Sin hora' : hora(p.fecha))}</a></li>`;
};
/** Quién debe, sumando multas y cuotas. */
function deudas() {
  const todos = new Map();
  for (const m of morosos(estado)) todos.set(multadoClave(m.multas[0]), { j: m.jugador, multas: m.total, cuotas: 0, bloqueado: m.bloqueado });
  if (hayCuotas()) for (const d of deudores()) { const x = todos.get(d.jugador?.id) ?? { j: d.jugador, multas: 0, cuotas: 0 }; x.cuotas = d.total; todos.set(d.jugador?.id, x); }
  return [...todos.values()].filter(x => x.j).sort((a, b) => b.multas + b.cuotas - a.multas - a.cuotas);
}

export default base => ({
  pintar() {
    if (!estado.jugadores.length && !estado.partidos.length) return base.pintar();
    const ps = partidosTemporada(estado), sig = proximo(ps), hechos = jugados(ps), b = balance(deLiga(ps)), yo = quien(miPersona());
    const filas = tablaLiga(estado, config()), puesto = filas.find(f => f.rffm_equipo === config()?.rffm_equipo);
    const pendiente = total(estado.sanciones.filter(s => !s.pagada)), cobrado = total(multasTemporada(estado).filter(s => s.pagada));
    const activos = estado.jugadores.filter(j => j.activo).sort(porPlantilla), conRespuestas = sig && verTodos() && admite(sig);
    const fuera = sig ? activos.filter(j => impedimentos(estado, j.id, sig).length || (conRespuestas && respuestaDe(sig, j.id)?.estado === 'NO')) : [];
    const deben = deudas(), entreno = tarjetaEntreno(), semana = tarjetaSemana(), evento = planEquipo(), cumple = tarjetaCumple();
    const despues = ps.filter(p => sig && p !== sig && p.estado === 'PROGRAMADO' && p.fecha > sig.fecha), agenda = [tarjetaWrapped(), tarjetaValorar(), cumple, entreno, semana, evento].filter(x => String(x)), gestor = estado.esEditor && sig;
    const top = campo => estadisticas(estado, oficiales(ps)).filter(s => s.jugador && s[campo] > 0).sort((x, y) => y[campo] - x[campo]).slice(0, 6);
    const goleadores = top('goles'), dif = b.gf - b.gc;
    const local = deLiga(hechos).filter(p => p.local_visitante === 'LOCAL'), visita = deLiga(hechos).filter(p => p.local_visitante !== 'LOCAL');
    const enCorto = xs => ['V', 'E', 'D'].map(r => `${xs.filter(p => resultado(p) === r).length}${r}`).join(' · ');
    return html`<header class="m-cabeza m-saludo"><div class="m-titulo"><h1>${yo ? `Hola, ${aliasCorto(yo)}` : 'Hola'}</h1><p>${diaLargo(new Date().toISOString())}</p></div>${tiraActivos()}</header>
      <div class="m-inicio ${!gestor && 'equipo'}">
        ${tarjetaVivo('m-panel m-proximo') || siguiente(sig)}
        ${gestor && panel({ titulo: 'Para preparar', clase: 'preparar' }, preparar(sig))}
        ${agenda.length > 0 ? panel({ titulo: 'Lo que viene', clase: 'agenda' }, html`<div class="m-agenda">${agenda}${tarjetaReto()}</div>${agenda.length < 3 && html`<ul class="m-filas">${despues.slice(0, 3 - agenda.length).map(jugado)}</ul>`}`)
          : panel({ titulo: 'Casa y fuera', ruta: 'estadisticas', enlace: 'Datos', clase: 'agenda' }, html`<ul class="m-filas"><li><div class="m-fila"><span><strong>En casa</strong><small>${plural(local.length, 'partido')}</small></span>${chip(enCorto(local))}</div></li><li><div class="m-fila"><span><strong>Fuera</strong><small>${plural(visita.length, 'partido')}</small></span>${chip(enCorto(visita))}</div></li></ul><div class="m-agenda">${tarjetaReto()}</div>`)}
        ${cifras([
          puesto && { t: 'Clasificación', v: `${puesto.posicion}º`, d: plural(puesto.puntos, 'punto'), ruta: 'clasificacion' },
          b.pj > 0 && { t: 'En casa', v: `${local.reduce((s, p) => s + { V: 3, E: 1, D: 0 }[resultado(p)], 0)}`, d: `puntos · ${enCorto(local)}`, ruta: 'estadisticas' },
          b.pj > 0 && { t: 'Fuera', v: `${visita.reduce((s, p) => s + { V: 3, E: 1, D: 0 }[resultado(p)], 0)}`, d: `puntos · ${enCorto(visita)}`, ruta: 'estadisticas' },
          b.pj > 0 && { t: 'Diferencia de goles', v: dif > 0 ? `+${dif}` : dif, d: `${b.gf} a favor · ${b.gc} en contra`, ruta: 'estadisticas' },
          gestor && { t: 'Disponibles', v: html`${activos.length - fuera.length}<small>/${activos.length}</small>`, d: fuera.length ? `Sin ${fuera.slice(0, 2).map(aliasCorto).join(', ')}${fuera.length > 2 ? ` y ${fuera.length - 2} más` : ''}` : 'Toda la plantilla', ruta: conRespuestas ? `partido/${sig.id}/disponibilidad` : 'plantilla' },
          { t: 'Multas por cobrar', v: euros(pendiente), d: `${euros(cobrado)} cobrados`, ruta: 'multas' },
        ])}
        ${filas.length > 0 && panel({ titulo: 'Clasificación', ruta: 'clasificacion', enlace: 'Tabla', clase: 'liga' }, liga(filas, config()?.rffm_equipo))}
        ${hechos.length > 0 && panel({ titulo: 'Últimos partidos', lado: b.racha.length > 0 && racha(b.racha), clase: 'ultimos' }, html`<ul class="m-filas">${hechos.slice(-5).reverse().map(jugado)}</ul>`)}
        ${deben.length > 0 && estado.esEditor ? panel({ titulo: 'Por cobrar', n: deben.length, ruta: 'multas', enlace: 'Multas', clase: 'deben' }, html`<ul class="m-filas">${deben.slice(0, 5).map(x => html`<li><a class="m-fila" href="${rutaFicha(x.j)}">${persona(x.j, [x.multas > 0 && `${euros(x.multas)} en multas`, x.cuotas > 0 && `${eurosCuota(x.cuotas)} en cuotas`].filter(Boolean).join(' · '))}<b class="m-marcador">${eurosCuota(x.multas + x.cuotas)}</b></a></li>`)}</ul>`)
          : goleadores.length > 0 && panel({ titulo: 'Goleadores', ruta: 'estadisticas/jugadores', enlace: 'Datos', clase: 'deben' }, html`<ul class="m-filas">${goleadores.slice(0, 5).map(s => html`<li><a class="m-fila" href="#/jugador/${s.jugador.id}">${persona(s.jugador, plural(s.partidos, 'partido'))}<b class="m-marcador">${s.goles}</b></a></li>`)}</ul>`)}
      </div>`;
  },
});
