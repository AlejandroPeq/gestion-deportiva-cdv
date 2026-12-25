// Datos de un partido apuntados a mano. Se elige un dato y se va sumando
// a cada jugador de un toque. Trabaja sobre un borrador que se envía al pulsar Guardar.
// Goles y tarjetas también se pueden apuntar mientras no llega el acta de la RFFM: la
// sincronización los sustituye por los del acta y desde entonces ya no se tocan aquí.
//
// Si un gestor da el comienzo (js/directo/mando.js), se apunta en directo: no hay borrador ni botón de guardar, cada toque se guarda
// con su minuto y los demás lo ven al momento. Entonces hay además cambios, goles en propia puerta y goles del rival.
import { estado, partido, jugador, guardarConvocatoria } from '../datos.js';
import { participacionesDe, dorsales, porPuesto, APUNTES, DEL_ACTA, esPropio } from '../calculos.js';
import { html, icono, alias, avatar, vacio, mensaje, aFecha } from '../ui.js';
import { fase, porEmpezar, cuenta, sucesosDe, enCampo, apuntar, quitar } from '../directo.js';
import { mando, accionesMando } from '../directo/mando.js';
import { volver, nombreEquipo, buscador, montarBuscador, borrarBusqueda, coincide } from './comunes.js';

const MAX = 50;
let id = null, dato = 'goles', tira = 0; // `tira`: desplazamiento de las cajas, se conserva al repintar
let busqueda = '';
let sale = null; // en un cambio, quién sale, mientras se elige quién entra
let borrador = new Map(); // `${jugador}:${dato}` -> valor cambiado

const CAMBIO = { campo: 'cambio', texto: 'Cambios', icono: 'relevo', uno: 'un cambio' };
const vivo = () => !!fase(id);
const conCambios = () => vivo() && fase(id) !== 'FINAL' && !conActa();
const campos = () => [DEL_ACTA[0], ...(conCambios() ? [DEL_ACTA[1], CAMBIO] : []), ...APUNTES, ...DEL_ACTA.slice(conCambios() ? 2 : 1)];
const conActa = () => participacionesDe(estado, id).some(x => x.origen === 'RFFM');
const fijo = a => DEL_ACTA.includes(a) && conActa();
const filas = () => participacionesDe(estado, id).map(x => ({ x, j: jugador(x.jugador_id) })).filter(f => f.j);
const valor = (x, c) => (vivo() ? cuenta(x, c) : borrador.get(`${x.jugador_id}:${c}`) ?? Number(x[c] ?? 0));
const cambiado = () => borrador.size > 0;
const deTipo = t => sucesosDe(id).filter(s => s.tipo === t), propias = () => deTipo('propia');
// Los goles que no son de ningún convocado, con las cajas y no con los jugadores.
const OTROS = [['gol_rival', 'Del rival', 'un gol del rival'], ['propia', 'En propia', 'un gol del rival en su portería']];
const suma = c => (c === 'cambio' ? sucesosDe(id).filter(s => s.tipo === c).length : filas().reduce((t, { x }) => t + valor(x, c), 0) + (c === 'goles' ? propias().length : 0));

export default {
  seccion: 'partidos',
  titulo: () => 'Datos del partido',
  alEntrar([partidoId]) { id = partidoId; busqueda = ''; tira = 0; sale = null; dato = conActa() ? 'asistencias' : 'goles'; borrador = new Map(); },
  sucio: cambiado,
  descartar() { borrador = new Map(); },

  pintar() {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    // Sin cobertura no se puede comprobar que es gestor: si este móvil ya lo era, puede seguir apuntando un partido en directo.
    if (!estado.esEditor && !cambiado() && !(vivo() && estado.sinConexion && estado.cuenta)) return html`${volver(`partido/${id}`, 'Partido')}${vacio('Solo para gestores', 'Entra con tu usuario para apuntar los datos.')}`;
    const lista = campos(), directo = vivo(), dorsal = dorsales(estado);
    if (!lista.some(a => a.campo === dato)) dato = lista[0].campo;
    const actual = lista.find(a => a.campo === dato), bloqueado = fijo(actual);
    // Primero quienes están en el campo o han jugado; dentro, por posición.
    const dentro = new Set(directo ? enCampo(id).dentro.map(x => x.jugador_id) : filas().filter(f => f.x.titular).map(f => f.j.id));
    const orden = filas().map(f => ({ ...f, n: f.x.dorsal ?? dorsal(f.j) }))
      .sort((a, b) => (dentro.has(b.j.id) - dentro.has(a.j.id)) || ((b.x.minutos > 0) - (a.x.minutos > 0)) || porPuesto({ ...a.x, jugador: a.j, dorsal: a.n }, { ...b.x, jugador: b.j, dorsal: b.n }));
    return html`
      ${volver(`partido/${id}`, nombreEquipo(p.rival))}
      <header class="titulo-vista"><h1>Apuntar datos</h1></header>
      ${mando(p, conActa())}
      ${aFecha(p.fecha) > Date.now() && !directo ? !porEmpezar(p) && vacio('Aún no ha empezado', 'Aquí apuntarás goles, asistencias, disparos, faltas y más de cada convocado desde la hora del partido.')
        : !orden.length ? vacio('Sin jugadores', 'Elige antes la convocatoria del partido.') : html`
      <div class="apuntes-datos" role="group" aria-label="Dato que se apunta">${lista.map(a => html`<button type="button" data-accion="dato" data-valor="${a.campo}" aria-pressed="${String(a === actual)}">${a.tarjeta ? html`<i class="tarjeta ${a.tarjeta}"></i>` : icono(a.icono)}<b>${suma(a.campo)}</b><span>${a.texto}</span></button>`)}</div>
      ${DEL_ACTA.includes(actual) && !esPropio(p) && (bloqueado || !directo) && html`<p class="apuntes-acta"><b>RFFM</b><span>${bloqueado ? 'Datos del acta oficial, ya consolidados.' : 'Provisional hasta que llegue el acta.'}</span></p>`}
      ${directo && dato === 'goles' && !bloqueado && html`<div class="dv-otros">${OTROS.map(([t, texto, uno]) => { const n = deTipo(t).length; return html`<div class="${n > 0 && 'con'}"><button type="button" class="apuntes-mas" data-accion="otro" data-valor="${t}" aria-label="Sumar ${uno}"><strong>${texto}</strong><b>${n}</b></button><button type="button" class="apuntes-menos" data-accion="otro-menos" data-valor="${t}" aria-label="Quitar ${uno}" ${!n && 'disabled'}>−</button></div>`; })}</div>`}
      ${dato === 'cambio' ? cambio(orden, dentro) : html`${buscador(busqueda)}
      <ul class="apuntes">${orden.map(({ x, j, n }) => { const v = valor(x, dato); return html`<li class="${v > 0 && 'con'}" data-busca="${[j.nombre, j.apodo, n].filter(x => x != null).join(' ')}">
        <button type="button" class="apuntes-mas" data-accion="sumar" data-id="${j.id}" aria-label="${bloqueado ? `${alias(j)}: ${v}` : `Sumar ${actual.uno} a ${alias(j)}`}" ${bloqueado && 'disabled'}>${avatar(j)}<span class="cuerpo"><strong>${alias(j)}</strong><small>${[n != null && `Dorsal ${n}`, !directo ? (x.titular ? 'Titular' : 'Suplente') : dentro.has(j.id) ? 'En el campo' : 'Banquillo'].filter(Boolean).join(' · ')}</small></span><b>${v}</b></button>
        ${!bloqueado && html`<button type="button" class="apuntes-menos" data-accion="restar" data-id="${j.id}" aria-label="Quitar ${actual.uno} a ${alias(j)}" ${!v && 'disabled'}>−</button>`}</li>`; })}</ul>
      <p class="nota" data-nadie hidden>No hay ningún convocado que coincida.</p>
      ${!bloqueado && html`<p class="nota">Toca a un jugador para sumarle uno.</p>`}`}
      ${!directo && html`<div class="barra-guardar"><button type="button" class="boton principal ancho" data-accion="guardar" ${!cambiado() && 'disabled'}>${icono('hecho')}Guardar datos</button></div>`}`}`;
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
    'borrar-busqueda': borrarBusqueda,
    dato(b) { dato = b.dataset.valor; sale = null; return 'repintar'; },
    ...accionesMando(() => id),
    otro(b) { apuntar(id, b.dataset.valor); },
    'otro-menos'(b) { quitar(deTipo(b.dataset.valor).at(-1)); },
    sale(b) { sale = sale === b.dataset.id ? null : b.dataset.id; return 'repintar'; },
    entra(b) {
      if (!sale) return mensaje('Elige antes quién sale.');
      apuntar(id, 'cambio', sale, b.dataset.id);
      sale = null;
      return 'repintar';
    },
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

/** Un cambio en dos toques: quién sale, de los que están en el campo, y quién entra, del banquillo. */
function cambio(orden, dentro) {
  if (!dentro.size) return html`<p class="nota">Para apuntar cambios, pon antes el once en Alineación.</p>`;
  const cambios = sucesosDe(id).filter(s => s.tipo === 'cambio'), salieron = new Set(cambios.map(s => s.jugador_id));
  const fila = (f, accion, texto) => html`<li class="${sale === f.j.id && 'con'}"><button type="button" class="apuntes-mas" data-accion="${accion}" data-id="${f.j.id}" ${accion === 'sale' && html`aria-pressed="${String(sale === f.j.id)}"`}>${avatar(f.j)}<span class="cuerpo"><strong>${alias(f.j)}</strong><small>${[f.n != null && `Dorsal ${f.n}`, texto].filter(Boolean).join(' · ')}</small></span>${sale === f.j.id && html`<em>Sale</em>`}</button></li>`;
  // Un expulsado no puede volver a entrar. Quien ya ha salido va al final.
  const banquillo = orden.filter(f => !dentro.has(f.j.id) && !valor(f.x, 'roja') && valor(f.x, 'amarillas') < 2).sort((a, b) => salieron.has(a.j.id) - salieron.has(b.j.id));
  return html`<div class="dv-cambio ${sale && 'eligiendo'}"><section><h2>Sale</h2><ul class="apuntes">${orden.filter(f => dentro.has(f.j.id)).map(f => fila(f, 'sale', ''))}</ul></section>
    <section><h2>Entra</h2>${banquillo.length ? html`<ul class="apuntes">${banquillo.map(f => fila(f, 'entra', salieron.has(f.j.id) && 'Ya ha salido'))}</ul>` : html`<p class="nota">No queda nadie en el banquillo.</p>`}</section></div>`;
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
  const x = filas().find(f => f.j.id === jid).x;
  if (vivo()) return enDirecto(x, a, n);
  const v = Math.min(a.max ?? MAX, Math.max(0, valor(x, dato) + n));
  if (v === Number(x[dato] ?? 0)) borrador.delete(`${jid}:${dato}`); else borrador.set(`${jid}:${dato}`, v);
  return 'repintar';
}

/** Cada toque, guardado con su minuto. Al restar se quita lo último que se le apuntó de eso. */
async function enDirecto(x, a, n) {
  if (n > 0) { if (valor(x, dato) < (a.max ?? MAX)) apuntar(id, dato, x.jugador_id); return; }
  const ultimo = sucesosDe(id).findLast(s => s.tipo === dato && s.jugador_id === x.jugador_id);
  if (ultimo) quitar(ultimo);
  // Se apuntó antes de dar el comienzo: no tiene minuto, solo la cifra.
  else await guardarConvocatoria([{ partido_id: id, jugador_id: x.jugador_id, [dato]: dato === 'roja' ? false : Number(x[dato]) - 1 }], []);
}
