import { estado, config } from '../datos.js';
import { participacionesDe, partidosTemporada, proximo, jugados, balance, morosos, multasTemporada, total, resultado, impedimentos, porPlantilla, deLiga, esPropio, sinHora } from '../calculos.js';
import { html, icono, diaLargo, hora, alias, aliasCorto, avatar, vacio, plural } from '../ui.js';
import { etiquetaPartido, lugar, racha, equipos, cuentaAtras, caja, tablaLiga, nombreEquipo, destino, capitalizar } from './comunes.js';
import { pideLectura, lecturas } from './lecturas.js';
import { miJugador, miPersona } from '../identidad.js';
import { tipoDe } from '../eventos.js';
import { tarjetaEntreno, releerEntreno, tarjetaSemana, accionesDisponibilidad, verTodos, admite, respuestaDe } from '../disponibilidad.js';
import { proximos, falta, PENDIENTE, personas } from '../eventos/calculos.js';
import { lineaTiempo, dePartido } from '../tiempo.js';
import { tarjetaCumple, accionesCumple } from '../cumples.js';
import { tarjetaWrapped, accionesWrapped } from '../wrapped.js';
import { tiraActivos } from '../activos.js';
import { tarjetaVivo } from '../directo/piezas.js';
import { tarjetaValorar } from '../valorar/inicio.js';
import { tarjetaReto } from '../juegos/inicio.js';

// Las clases de esta tarjeta llevan el prefijo "prox-" para no chocar con las de la portada.
const mismoSitio = (a, b) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

/** Fila de la convocatoria (lista de citados) en la tarjeta: lleva a su vista. */
function filaConvocatoria(p) {
  const n = participacionesDe(estado, p.id).length;
  if (p.convocatoria_publicada_at && n) {
    // Al jugador que aún no la ha confirmado se le dice; a los demás, cuántos van citados.
    const pendiente = pideLectura(p) && miJugador() && !lecturas(p).has(miJugador());
    return html`<li><a class="prox-conv" href="#/partido/${p.id}/convocatoria">${icono('plantilla')}<span><strong>Convocatoria</strong><small>${plural(n, 'jugador convocado', 'jugadores convocados')}${pendiente && html` · <b class="prox-conv-pendiente">confírmala</b>`}</small></span>${icono('siguiente')}</a></li>`;
  }
  if (estado.esEditor) return html`<li><a class="prox-conv" href="#/partido/${p.id}/convocatoria">${icono('plantilla')}<span><strong>Convocatoria</strong><small>${n ? `Borrador con ${plural(n, 'jugador', 'jugadores')} · sin publicar` : 'Sin publicar · prepárala'}</small></span>${icono('siguiente')}</a></li>`;
  return html`<li class="prox-conv-espera">${icono('plantilla')}<span><strong>Convocatoria</strong><small>Se publicará antes del partido</small></span></li>`;
}

/** El tiempo, como una fila más de la tarjeta. */
function filaTiempo(p) {
  const t = lineaTiempo(dePartido(p));
  return t && html`<li class="prox-tiempo">${t}</li>`;
}

/** Próximo partido: rival, horas (la convocatoria destacada) y campo con su dirección. */
function cartel(p) {
  const d = destino(p);
  const cita = p.hora_convocatoria?.slice(0, 5);
  const sitio = d.nombre || lugar(p);
  // El lugar de la cita solo se dice si no es el propio campo.
  const otroSitio = p.lugar_convocatoria && !mismoSitio(p.lugar_convocatoria, p.campo) && !mismoSitio(p.lugar_convocatoria, d.nombre);
  return html`<article class="cartel prox">
  <span class="luz" data-fluido></span>
  <a class="prox-enlace" href="#/partido/${p.id}" aria-label="Ver el partido contra ${nombreEquipo(p.rival)}"></a>
  <span class="cartel-arriba"><span>Próximo partido</span><span>${etiquetaPartido(p)}</span></span>
  <div class="prox-rival"><h1>${nombreEquipo(p.rival)}</h1><p>${diaLargo(p.fecha)} · ${p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}</p></div>
  <div class="prox-horas">
    <div class="prox-hora prox-cita"><span class="prox-etiqueta">Convocatoria</span>
      ${cita ? html`<strong>${cita}</strong>` : html`<strong class="prox-pendiente">Por confirmar</strong>`}
      ${otroSitio && html`<small>En ${capitalizar(p.lugar_convocatoria)}</small>`}</div>
    <div class="prox-hora"><span class="prox-etiqueta">Partido</span>${sinHora(p) ? html`<strong class="prox-pendiente">Hora por confirmar</strong>` : html`<strong>${hora(p.fecha)}</strong>`}</div>
  </div>
  <ul class="prox-lugar">
    <li>${d.ruta
      ? html`<a class="prox-conv prox-ruta" href="${d.ruta}" target="_blank" rel="noopener" aria-label="Cómo llegar a ${sitio} con Google Maps">${icono('mapa')}<span><strong>${sitio}</strong>${d.direccion && html`<small>${d.direccion}</small>`}</span><b class="ir">${icono('ruta')}Ruta</b></a>`
      : html`${icono('mapa')}<span><strong>${sitio}</strong>${d.direccion && html`<small>${d.direccion}</small>`}</span>`}</li>
    ${filaConvocatoria(p)}
    ${filaTiempo(p)}
  </ul>
  ${cuentaAtras(p.fecha)}
</article>`;
}

/** Próxima comida, cena o plan del equipo, con lo que le falta por hacer a quien lo mira. */
export function planEquipo() {
  const todos = proximos().filter(e => e.publicado_at), yo = miPersona();
  const e = todos.find(x => falta(x, yo)) ?? todos[0];
  if (!e) return '';
  const f = falta(e, yo), n = personas(e);
  return html`<a class="pieza ancha plan-equipo ${f && 'pendiente'}" href="#/evento/${e.id}">${icono(tipoDe(e).icono)}
    <span><strong>${e.titulo}</strong><small>${[e.fecha ? `${diaLargo(e.fecha)}, ${hora(e.fecha)}` : 'Se está votando el día', n > 0 && (n === 1 ? 'va 1' : `van ${n}`)].filter(Boolean).join(' · ')}</small></span>
    ${f ? html`<b>${PENDIENTE[f]}</b>` : icono('siguiente')}</a>`;
}

/** Último partido. */
function ultimo(p, b) {
  const [a, z] = equipos(p);
  return html`<a class="pieza ancha ini-ultimo" href="#/partido/${p.id}"><span class="pieza-fila"><span class="pieza-titulo">Último partido</span>${!esPropio(p) && racha(b.racha)}</span>
    <span class="duelo"><span>${a[0]}</span><strong>${a[1]}<i>-</i>${z[1]}</strong><span>${z[0]}</span></span>
    <span class="pieza-pie prox-fecha">${diaLargo(p.fecha)} · ${etiquetaPartido(p)}</span></a>`;
}

/** V/E/D en casa y fuera, con barra proporcional y puntos. */
function casaFuera(ps) {
  const r = jugados(ps);
  const fila = (titulo, lista) => {
    const n = x => lista.filter(p => resultado(p) === x).length;
    const [v, e, d] = [n('V'), n('E'), n('D')];
    const pts = v * 3 + e, gf = lista.reduce((t, p) => t + p.goles_favor, 0), gc = lista.reduce((t, p) => t + p.goles_contra, 0);
    const ancho = x => lista.length ? `${x / lista.length * 100}%` : '0';
    return html`<div class="cf-fila">
      <span class="cf-cabeza"><strong>${titulo}</strong><span>${pts} de ${lista.length * 3} pts</span></span>
      <span class="cf-barra" role="img" aria-label="${titulo}: ${plural(v, 'victoria')}, ${plural(e, 'empate')}, ${plural(d, 'derrota')}">
        ${v > 0 && html`<i class="V" style="width:${ancho(v)}">${v}</i>`}${e > 0 && html`<i class="E" style="width:${ancho(e)}">${e}</i>`}${d > 0 && html`<i class="D" style="width:${ancho(d)}">${d}</i>`}
        ${!lista.length && html`<i class="vacia">Sin partidos</i>`}</span>
      <span class="cf-pie">${lista.length ? `${v}V · ${e}E · ${d}D · goles ${gf}-${gc}` : ' '}</span>
    </div>`;
  };
  return html`<a class="pieza ancha casa-fuera" href="#/partidos"><span class="pieza-fila"><span class="pieza-titulo">Casa y fuera</span>
    <span class="cf-leyenda"><b class="V"></b>Victoria<b class="E"></b>Empate<b class="D"></b>Derrota</span></span>
    ${fila('En casa', r.filter(p => p.local_visitante === 'LOCAL'))}
    ${fila('Fuera', r.filter(p => p.local_visitante !== 'LOCAL'))}</a>`;
}

export default {
  seccion: 'inicio',
  titulo: () => 'Inicio',
  acciones: { ...accionesDisponibilidad, ...accionesCumple, ...accionesWrapped },
  alEntrar: releerEntreno,
  pintar() {
    if (!estado.jugadores.length && !estado.partidos.length) {
      return vacio('Todo listo para empezar', estado.esEditor
        ? 'Añade a los jugadores y el calendario. Las multas y las estadísticas salen a partir de ahí.'
        : 'Todavía no hay datos del equipo. Cuando los editores los añadan, los verás aquí.',
      estado.esEditor && html`<button type="button" class="boton principal" data-accion="nuevo-jugador">Añadir jugador</button>`);
    }
    const ps = partidosTemporada(estado);
    const sig = proximo(ps);
    const ult = jugados(ps).at(-1);
    const liga = deLiga(ps), b = balance(liga); // puntos y goles, sin amistosos
    const deudas = morosos(estado);
    const bloqueados = deudas.filter(m => m.bloqueado);
    const pendiente = total(estado.sanciones.filter(s => !s.pagada));
    const cobrado = total(multasTemporada(estado).filter(s => s.pagada));
    const puesto = tablaLiga(estado, config()).find(f => f.rffm_equipo === config()?.rffm_equipo);
    const activos = estado.jugadores.filter(j => j.activo).sort(porPlantilla);
    const conRespuestas = sig && verTodos() && admite(sig);
    const fuera = sig ? activos.filter(j => impedimentos(estado, j.id, sig).length || (conRespuestas && respuestaDe(sig, j.id)?.estado === 'NO')) : [];
    const dif = b.gf - b.gc;
    const puntos5 = b.racha.reduce((t, p) => t + { V: 3, E: 1, D: 0 }[resultado(p)], 0);
    const faltaCita = sig && estado.esEditor && !sig.hora_convocatoria;

    return html`${tiraActivos()}<div class="bento">
      ${tarjetaVivo() || (sig ? cartel(sig) : html`<div class="cartel"><span class="luz" data-fluido></span><span class="cartel-arriba"><span>Temporada ${estado.temporada}</span></span><h1>Sin partidos a la vista</h1><p>Cuando haya fecha para el siguiente, aparecerá aquí.</p></div>`)}
      ${tarjetaWrapped()}
      ${tarjetaCumple()}
      ${tarjetaEntreno()}
      ${tarjetaSemana()}
      ${planEquipo()}
      ${tarjetaValorar()}
      ${tarjetaReto()}
      ${faltaCita && html`<div class="pieza ancha aviso-cita"><span class="pieza-fila"><span><span class="pieza-titulo">Falta la hora de convocatoria</span>
        <span class="pieza-pie">${nombreEquipo(sig.rival)} · ${diaLargo(sig.fecha)}</span></span>
        <a class="boton mini" href="#/partido/${sig.id}/convocatoria">Ponerla</a></span></div>`}
      ${bloqueados.length > 0 && html`<a class="pieza ancha roja" href="#/multas"><span class="pieza-fila"><span><span class="pieza-titulo">No convocables hasta que paguen</span>
        <strong class="pieza-nombres">${bloqueados.map(m => alias(m.jugador)).join(', ')}</strong></span><span class="montón">${bloqueados.slice(0, 3).map(m => avatar(m.jugador))}</span></span></a>`}
      ${ult && ultimo(ult, b)}
      ${b.pj > 0 && casaFuera(liga)}
      <a class="pieza clara" href="#/multas">${caja(pendiente, cobrado, deudas.length ? `${plural(deudas.length, 'jugador', 'jugadores')} por pagar` : 'Nadie debe nada')}</a>
      ${puesto && html`<a class="pieza puesto-liga" href="#/clasificacion"><span class="pieza-titulo">Clasificación</span>
        <strong class="pieza-cifra">${puesto.posicion}<sup>º</sup></strong><span class="pieza-pie">${plural(puesto.puntos, 'punto')}</span></a>`}
      ${sig && estado.esEditor && activos.length > 0 && html`<a class="pieza" href="#/partido/${sig.id}${conRespuestas && '/disponibilidad'}"><span class="pieza-titulo">Disponibles${sig.jornada ? ` para la J${sig.jornada}` : ''}</span>
        <strong class="pieza-cifra">${activos.length - fuera.length}<small>/${activos.length}</small></strong>
        <span class="pieza-pie ${fuera.length ? 'texto-mal' : ''}">${fuera.length ? `${fuera.length === 1 ? 'No puede' : 'No pueden'} ${fuera.length}: ${fuera.slice(0, 3).map(aliasCorto).join(', ')}${fuera.length > 3 ? '…' : ''}` : 'Toda la plantilla'}</span></a>`}
      ${!estado.esEditor && b.racha.length > 0 && html`<a class="pieza" href="#/partidos"><span class="pieza-titulo">Últimos ${b.racha.length} de liga</span>
        <strong class="pieza-cifra">${puntos5}<small>/${b.racha.length * 3}</small></strong>
        <span class="pieza-pie">puntos sumados</span></a>`}
      ${b.pj > 0 && html`<a class="pieza" href="#/estadisticas"><span class="pieza-titulo">Goles en liga</span>
        <strong class="pieza-cifra">${dif > 0 ? `+${dif}` : dif}</strong>
        <span class="pieza-pie">${b.gf} a favor · ${b.gc} en contra<br>${plural(b.cero, 'portería a cero', 'porterías a cero')}</span></a>`}
    </div>`;
  },
};
