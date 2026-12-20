// Datos de un partido apuntados a mano (supabase/20 y 21). Se elige un dato y se va sumando
// a cada jugador de un toque. Trabaja sobre un borrador que se envía al pulsar Guardar.
// Goles y tarjetas también se pueden apuntar mientras no llega el acta de la RFFM: la
// sincronización los sustituye por los del acta y desde entonces ya no se tocan aquí.
import { estado, partido, jugador, guardarConvocatoria, hayColumna, config } from '../datos.js';
import { participacionesDe, dorsales, porPlantilla, APUNTES, DEL_ACTA } from '../calculos.js';
import { html, icono, alias, avatar, vacio, mensaje, aFecha, hoja, diaLargo, hora } from '../ui.js';
import { volver, nombreEquipo, buscador, montarBuscador, borrarBusqueda, coincide } from './comunes.js';

const MAX = 50;
let id = null, dato = 'goles', tira = 0; // `tira`: desplazamiento de las cajas, se conserva al repintar
let busqueda = '';
let borrador = new Map(); // `${jugador}:${dato}` -> valor cambiado

const campos = () => [DEL_ACTA[0], ...APUNTES, ...DEL_ACTA.slice(1)].filter(a => hayColumna('participaciones', a.campo));
const conActa = () => participacionesDe(estado, id).some(x => x.origen === 'RFFM');
const fijo = a => DEL_ACTA.includes(a) && conActa();
const filas = () => participacionesDe(estado, id).map(x => ({ x, j: jugador(x.jugador_id) })).filter(f => f.j);
const valor = (x, c) => borrador.get(`${x.jugador_id}:${c}`) ?? Number(x[c] ?? 0);
const cambiado = () => borrador.size > 0;
const suma = c => filas().reduce((t, { x }) => t + valor(x, c), 0);

export default {
  seccion: 'partidos',
  titulo: () => 'Datos del partido',
  alEntrar([partidoId]) { id = partidoId; busqueda = ''; tira = 0; dato = conActa() ? 'asistencias' : 'goles'; borrador = new Map(); },
  sucio: cambiado,
  descartar() { borrador = new Map(); },

  pintar() {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    if (!estado.esEditor && !cambiado()) return html`${volver(`partido/${id}`, 'Partido')}${vacio('Solo para gestores', 'Entra con tu usuario para apuntar los datos.')}`;
    const lista = campos(), dorsal = dorsales(estado);
    if (!lista.some(a => a.campo === dato)) dato = lista[0].campo;
    const actual = lista.find(a => a.campo === dato), bloqueado = fijo(actual);
    // Primero quienes han jugado; dentro, por dorsal.
    const orden = filas().map(f => ({ ...f, n: f.x.dorsal ?? dorsal(f.j) }))
      .sort((a, b) => (b.x.titular - a.x.titular) || ((b.x.minutos > 0) - (a.x.minutos > 0)) || (a.n ?? 100) - (b.n ?? 100) || porPlantilla(a.j, b.j));
    return html`
      <div class="volver-info">${volver(`partido/${id}`, nombreEquipo(p.rival))}<button type="button" class="boton-icono" data-accion="explicar" aria-label="De dónde sale cada dato">${icono('info')}</button></div>
      <header class="titulo-vista"><h1>Apuntar datos</h1></header>
      ${aFecha(p.fecha) > Date.now() ? vacio('Aún no ha empezado', 'Aquí apuntarás goles, asistencias, disparos, faltas y más de cada convocado desde la hora del partido.')
        : !orden.length ? vacio('Sin jugadores', 'Elige antes la convocatoria del partido.') : html`
      <div class="apuntes-datos" role="group" aria-label="Dato que se apunta">${lista.map(a => html`<button type="button" data-accion="dato" data-valor="${a.campo}" aria-pressed="${String(a === actual)}">${a.tarjeta ? html`<i class="tarjeta ${a.tarjeta}"></i>` : icono(a.icono)}<b>${suma(a.campo)}</b><span>${a.texto}</span></button>`)}</div>
      ${DEL_ACTA.includes(actual) && html`<button type="button" class="apuntes-acta" data-accion="explicar"><b>RFFM</b><span>${bloqueado ? 'Datos del acta oficial, ya consolidados.' : 'Provisional hasta que llegue el acta.'} <u>Cómo funciona</u></span></button>`}
      ${lista.length < APUNTES.length + DEL_ACTA.length && html`<p class="nota">Para apuntar todos los datos falta ejecutar ${hayColumna('participaciones', 'disparos') ? '' : '20_estadisticas_partido.sql y '}21_mas_estadisticas.sql en Supabase.</p>`}
      ${buscador(busqueda)}
      <ul class="apuntes">${orden.map(({ x, j, n }) => { const v = valor(x, dato); return html`<li class="${v > 0 && 'con'}" data-busca="${[j.nombre, j.apodo, n].filter(x => x != null).join(' ')}">
        <button type="button" class="apuntes-mas" data-accion="sumar" data-id="${j.id}" aria-label="${bloqueado ? `${alias(j)}: ${v}` : `Sumar ${actual.uno} a ${alias(j)}`}" ${bloqueado && 'disabled'}>${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong><small>${[n != null && `Dorsal ${n}`, x.titular ? 'Titular' : 'Suplente'].filter(Boolean).join(' · ')}</small></span><b>${v}</b></button>
        ${!bloqueado && html`<button type="button" class="apuntes-menos" data-accion="restar" data-id="${j.id}" aria-label="Quitar ${actual.uno} a ${alias(j)}" ${!v && 'disabled'}>−</button>`}</li>`; })}</ul>
      <p class="nota" data-nadie hidden>No hay ningún convocado que coincida.</p>
      ${!bloqueado && html`<p class="nota">Toca a un jugador para sumarle uno.</p>`}
      <div class="barra-guardar"><button type="button" class="boton principal ancho" data-accion="guardar" ${!cambiado() && 'disabled'}>${icono('hecho')}Guardar datos</button></div>`}`;
  },

  montar(el) {
    const cajas = el.querySelector('.apuntes-datos');
    if (cajas) {
      cajas.scrollLeft = tira;
      cajas.addEventListener('scroll', () => { tira = cajas.scrollLeft; }, { passive: true });
      // La caja elegida se centra, y así asoman las siguientes.
      const b = cajas.querySelector('[aria-pressed=true]');
      cajas.scrollTo({ left: b.offsetLeft - (cajas.clientWidth - b.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
    filtrar(el); montarBuscador(el, texto => { busqueda = texto; filtrar(el); });
  },

  acciones: {
    explicar,
    'borrar-busqueda': borrarBusqueda,
    dato(b) { dato = b.dataset.valor; return 'repintar'; },
    sumar: b => mover(b.dataset.id, 1),
    restar: b => mover(b.dataset.id, -1),
    async guardar() {
      const ids = new Set([...borrador.keys()].map(k => k.split(':')[0]));
      // Solo viajan los datos tocados, para no pisar lo que haya cambiado mientras (el acta u otro gestor).
      const lista = [...new Set([...borrador.keys()].map(k => k.split(':')[1]))].filter(c => !fijo(campos().find(a => a.campo === c)));
      if (!lista.length) { borrador = new Map(); mensaje('Ya está el acta de la RFFM: se quedan sus datos.'); return 'repintar'; }
      await guardarConvocatoria(filas().filter(({ j }) => ids.has(j.id)).map(({ x }) => ({
        partido_id: id, jugador_id: x.jugador_id, ...Object.fromEntries(lista.map(c => [c, c === 'roja' ? valor(x, c) > 0 : valor(x, c)])) })), []);
      borrador = new Map();
      mensaje('Datos guardados');
      location.hash = `#/partido/${id}`;
    },
  },
};

/** Qué manda en cada dato: lo apuntado aquí o el acta de la RFFM. Los horarios son los de supabase/03. */
function explicar() {
  const lista = (titulo, pie, datos) => html`<section><h3>${titulo}</h3><ul>${datos.map(a => html`<li>${a.tarjeta ? html`<i class="tarjeta ${a.tarjeta}"></i>` : icono(a.icono)}${a.texto}</li>`)}</ul><p>${pie}</p></section>`;
  const leida = config()?.sincronizado_at;
  hoja({
    titulo: 'De dónde sale cada dato', boton: 'Entendido', alEnviar: () => {},
    cuerpo: html`<div class="origen">
      <ol><li><b>Durante el partido</b><span>Apuntas lo que quieras. Los goles y las tarjetas quedan como provisionales.</span></li>
        <li><b>Domingo a las 23:00 y lunes a las 9:00</b><span>La app consulta la RFFM y recoge el acta, si ya está publicada.</span></li>
        <li><b>Cuando llega el acta</b><span>Goles y tarjetas pasan a ser los oficiales y aquí ya no se pueden cambiar.</span></li></ol>
      ${lista('Manda la RFFM', 'También decide quién fue convocado. Lo que hubieras puesto a mano se sustituye.', [...DEL_ACTA, { texto: 'Minutos', icono: 'reloj' }, { texto: 'Once', icono: 'plantilla' }])}
      ${lista('Manda lo que apuntas tú', 'La RFFM no da estos datos, así que nunca se borran y puedes corregirlos cuando quieras.', APUNTES)}
      <p class="origen-nota">Si la RFFM corrige un acta, la app lo recoge durante las tres semanas siguientes al partido.${leida && html` Última consulta: ${diaLargo(leida)}, ${hora(leida)}.`}</p></div>`,
  });
}

/** Solo oculta filas, así el teclado no se cierra mientras se escribe. */
function filtrar(el) {
  const li = [...el.querySelectorAll('.apuntes li')];
  li.forEach(x => { x.hidden = !coincide([x.dataset.busca], busqueda); });
  const nadie = el.querySelector('[data-nadie]');
  if (nadie) nadie.hidden = li.some(x => !x.hidden);
}

function mover(jid, n) {
  const a = campos().find(c => c.campo === dato);
  if (fijo(a)) return; // ha llegado el acta con la pantalla abierta
  const x = filas().find(f => f.j.id === jid).x, v = Math.min(a.max ?? MAX, Math.max(0, valor(x, dato) + n));
  if (v === Number(x[dato] ?? 0)) borrador.delete(`${jid}:${dato}`); else borrador.set(`${jid}:${dato}`, v);
  return 'repintar';
}
