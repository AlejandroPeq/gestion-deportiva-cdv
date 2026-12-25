// Seguir un partido en directo (#/partido/:id/directo): el marcador, el minuto a minuto, quién está en el campo y los números.
// Se pone al día solo (js/directo.js). Al terminar se queda como el minuto a minuto de ese partido. En pantalla ancha, todo a la vez.
import { DIRECTO, CLUB } from '../config.js';
import { estado, partido, jugador } from '../datos.js';
import { APUNTES, dorsales, porPuesto } from '../calculos.js';
import { html, icono, aliasCorto, avatar, vacio, compartirTexto, diaLargo, hora } from '../ui.js';
import { volver, nombreEquipo, bloque, verBloque, deslizarBloque, campo } from './comunes.js';
import { conCamiseta } from '../camisetas.js';
import { amplia } from '../escritorio.js';
import { directoDe, enJuego, recienAcabado, enCampo, participacionesVivas, textoReloj } from '../directo.js';
import { momentos } from '../directo/momentos.js';
import { cartelDirecto, lineaMomento, resultadoVivo } from '../directo/piezas.js';
import { viendolo, verViendo } from '../directo/viendo.js';

const T = DIRECTO.textos;
let pestana = 'minuto', menores = false;
let vistos = null; // los momentos ya pintados: los que lleguen después entran con su animación

/** Lo último, arriba mientras se juega; terminado, se lee de principio a fin. */
function minuto(p) {
  const todos = momentos(p, { hitos: true }), hay = todos.some(m => m.menor), ver = todos.filter(m => menores || !m.menor);
  const orden = enJuego(p) ? [...ver].reverse() : ver;
  return html`${hay && html`<button type="button" class="dv-menores" data-accion="menores" aria-pressed="${String(menores)}"><i aria-hidden="true"></i>${T.menores}</button>`}
    ${ver.filter(m => m.tipo !== 'hito').length === 0 && enJuego(p) && html`<p class="nota">${T.sinNadaAun}</p>`}
    <ol class="dv-lista">${orden.map(m => lineaMomento(m, p))}</ol>`;
}

/** Los once de ahora con lo que lleva hecho cada uno y, debajo, el banquillo. */
function campoAhora(p) {
  const { dentro, fuera } = enCampo(p.id), dorsal = dorsales(estado), n = x => x.dorsal ?? dorsal(x.jugador);
  if (!dentro.length) return html`<p class="nota">${fuera.length ? 'El once saldrá aquí en cuanto esté puesto en Alineación.' : 'Todavía no hay convocatoria publicada.'}</p>`;
  const entro = new Map(momentos(p).filter(m => m.tipo === 'cambio').map(m => [m.suceso.jugador_id, m.cuando]));
  return html`${campo(dentro.map(x => ({ jugador: x.jugador, dorsal: n(x), x: x.pos_x, y: x.pos_y, datos: x })), false, amplia(), conCamiseta(p))}
    ${fuera.length > 0 && html`<h2 class="dv-banquillo-titulo">Banquillo</h2><ul class="dv-banquillo">${fuera.map(x => ({ ...x, dorsal: n(x) })).sort(porPuesto).map(x => html`<li><a href="#/jugador/${x.jugador.id}">${avatar(x.jugador, 'mini')}<span><strong>${aliasCorto(x.jugador)}</strong>${entro.has(x.jugador_id) && html`<small>Salió en el ${entro.get(x.jugador_id)}</small>`}</span></a></li>`)}</ul>`}`;
}

/** Los totales del equipo y quién los lleva. */
function numeros(p) {
  const xs = participacionesVivas(p.id).map(x => ({ ...x, jugador: jugador(x.jugador_id) })).filter(x => x.jugador);
  const filas = APUNTES.map(a => ({ a, suyos: xs.filter(x => x[a.campo] > 0).sort((x, y) => y[a.campo] - x[a.campo] || porPuesto(x, y)) })).map(f => ({ ...f, n: f.suyos.reduce((t, x) => t + x[f.a.campo], 0) })).filter(f => f.n > 0);
  return filas.length ? html`<ul class="dv-numeros">${filas.map(({ a, n, suyos }) => html`<li>${icono(a.icono)}<span><strong>${a.texto}</strong><small>${suyos.slice(0, 4).map(x => `${aliasCorto(x.jugador)}${x[a.campo] > 1 ? ` ${x[a.campo]}` : ''}`).join(', ')}${suyos.length > 4 && ` y ${suyos.length - 4} más`}</small></span><b>${n}</b></li>`)}</ul>`
    : html`<p class="nota">Aquí se irán sumando los disparos, los córners, las faltas y lo demás que apunten los gestores.</p>`;
}

export default {
  seccion: 'partidos',
  titulo: () => 'Partido en directo',
  alEntrar() { pestana = 'minuto'; vistos = null; },
  pintar([id]) {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    const arriba = html`<div class="dv-cabeza">${volver(`partido/${id}`, 'Partido')}${directoDe(id) && html`<button type="button" class="boton-icono" data-accion="compartir-directo" data-id="${id}" aria-label="Compartir el partido">${icono('compartir')}</button>`}</div>`;
    if (!directoDe(id)) {
      const jugado = p.estado === 'JUGADO';
      return html`${arriba}${cartelDirecto(p)}${jugado ? vacio('Este partido no se siguió en directo', 'En su ficha tienes la crónica y los números.', html`<a class="boton principal" href="#/partido/${id}">Ver el partido</a>`) : vacio(T.sinEmpezar[0], `${diaLargo(p.fecha)}, ${hora(p.fecha)}. ${T.sinEmpezar[1]}`)}`;
    }
    const paneles = [['minuto', T.pestanas.minuto, minuto(p)], ['campo', T.pestanas.campo, campoAhora(p)], ['datos', T.pestanas.datos, numeros(p)]];
    return html`${arriba}${cartelDirecto(p)}${enJuego(p) && viendolo()}${recienAcabado(p) && html`<p class="nota">${T.provisional}.</p>`}
      ${amplia() ? html`<div class="dv-mesa">${paneles.map(([k, t, x]) => html`<section class="panel dv-${k}"><h2>${t}</h2>${x}</section>`)}</div>`
        : html`<div class="dv-bloque">${bloque({ accion: 'directo-panel', actual: pestana, etiqueta: 'Contenido del partido', paneles })}</div>`}`;
  },
  montar(el, [id]) {
    deslizarBloque(el.querySelector('.dv-bloque .bloque'));
    const filas = [...el.querySelectorAll('.dv-lista > li')];
    if (vistos) filas.filter(li => !vistos.has(li.dataset.m) && !(menores && li.classList.contains('menor'))).forEach(li => li.classList.add('nuevo'));
    vistos = new Set([...(vistos ?? []), ...momentos(partido(id) ?? {}, { hitos: true }).map(m => m.clave)]);
  },
  acciones: {
    'directo-panel'(b) { pestana = b.dataset.valor; verBloque(b.closest('.bloque'), pestana); },
    viendo() { verViendo(); },
    menores() { menores = !menores; return 'repintar'; },
    async 'compartir-directo'(b) {
      const p = partido(b.dataset.id), vivo = enJuego(p), rival = nombreEquipo(p.rival), casa = p.local_visitante === 'LOCAL', duelo = casa ? `${CLUB.siglas} ${resultadoVivo(p)} ${rival}` : `${rival} ${resultadoVivo(p)} ${CLUB.siglas}`;
      await compartirTexto(`${duelo} (${textoReloj(p.id)})\n${vivo ? `${T.seguir[0]}:` : `${T.pestanas.minuto}:`} ${location.origin}${location.pathname}#/partido/${p.id}/directo`, vivo ? T.seguir[0] : T.pestanas.minuto);
    },
  },
};
