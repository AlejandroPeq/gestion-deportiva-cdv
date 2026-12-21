// Modo campo: el entreno en marcha. Cuenta atrás de cada ejercicio con aviso de sonido y
// vibración, la pizarra animada, quién va en cada peto y lo que viene después. La pantalla no
// se apaga y el reloj sigue aunque se cierre la app (se guarda la hora de fin, no lo que queda).
import { listos } from '../entrenos/estilos.js';
import { html, icono, plural, mensaje, confirmar, hora } from '../ui.js';
import { ico } from '../entrenos/iconos.js';
import { dibujar, reproducir, seMueve, EQUIPOS } from '../entrenos/campo.js';
import { CATEGORIAS, INTENSIDAD } from '../entrenos/catalogo.js';
import { datos, cargar, puedeVer, entreno, bloquesDe, tableroDe, sumaMinutos, rotulos, traerTableros } from '../entrenos/datos.js';

await listos;

const CLAVE = 'cdv:directo';
let id = null, reloj = null, juego = null, bloqueo = null, sonido = null, avisado = {}, pidiendo = false;

// ---- Estado del reloj -------------------------------------------------------------
// { id, i, fin, resta, pausa, empezado }: con el reloj en marcha manda `fin` (hora a la que
// acaba el ejercicio); en pausa, `resta` (milisegundos que quedan).
function leer() {
  try { const s = JSON.parse(localStorage.getItem(CLAVE)); return s?.id === id ? s : null; } catch { return null; }
}
const escribir = s => { try { localStorage.setItem(CLAVE, JSON.stringify(s)); } catch { /* sin espacio: sigue en memoria */ } return s; };
let st = null;
const restante = () => (st.pausa ? st.resta : st.fin - Date.now());
const bloques = () => bloquesDe(id);

function empezar(i, minutos) {
  avisado = {};
  return (st = escribir({ id, i, fin: Date.now() + minutos * 6e4, resta: minutos * 6e4, pausa: !st || st.pausa === undefined ? false : st.pausa, empezado: st?.empezado ?? Date.now() }));
}

// ---- Avisos -------------------------------------------------------------------------
function pitar(veces = 1, largo = false) {
  try {
    sonido ??= new AudioContext();
    sonido.resume();
    for (let k = 0; k < veces; k++) {
      const o = sonido.createOscillator(), v = sonido.createGain(), t = sonido.currentTime + k * .32;
      o.type = 'square';
      o.frequency.value = largo && k === veces - 1 ? 660 : 880;
      v.gain.setValueAtTime(.0001, t);
      v.gain.exponentialRampToValueAtTime(.35, t + .02);
      v.gain.exponentialRampToValueAtTime(.0001, t + (largo && k === veces - 1 ? .7 : .2));
      o.connect(v).connect(sonido.destination);
      o.start(t);
      o.stop(t + .8);
    }
  } catch { /* sin audio */ }
  navigator.vibrate?.(largo ? [300, 120, 300, 120, 500] : [120]);
}
async function despierto(si) {
  try {
    if (si && !bloqueo && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      bloqueo = await navigator.wakeLock.request('screen');
      bloqueo.addEventListener('release', () => { bloqueo = null; });
    } else if (!si) { await bloqueo?.release(); bloqueo = null; }
  } catch { bloqueo = null; }
}
const alVolver = () => { if (document.visibilityState === 'visible' && st) despierto(true); };

// ---- Pintado ------------------------------------------------------------------------
const mmss = ms => {
  const s = Math.ceil(Math.abs(ms) / 1000);
  return `${ms < 0 ? '+' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const ARCO = 2 * Math.PI * 46;

function equipos(b, quien) {
  const tab = b.tablero && tableroDe(b);
  if (!tab) return (b.jugadores ?? []).length ? html`<p class="dr-nombres">${b.jugadores.map(j => quien(j)?.nombre).filter(Boolean).join(' · ')}</p>` : '';
  const grupos = new Map();
  tab.piezas.filter(p => p.t === 'j' && p.j && quien(p.j)).forEach(p => { if (!grupos.has(p.e)) grupos.set(p.e, []); grupos.get(p.e).push(quien(p.j).nombre); });
  if (!grupos.size) return '';
  return html`<ul class="dr-petos">${[...grupos].sort((a, b) => a[0] - b[0]).map(([e, ns]) => { const [n, c, t] = EQUIPOS[e] ?? EQUIPOS[0];
    return html`<li style="--c:${c};--t:${t}"><b>${n}</b><span>${ns.join(' · ')}</span></li>`; })}</ul>`;
}

function pantalla(e, bs) {
  const quien = rotulos();
  if (!st || st.i >= bs.length) {
    const total = sumaMinutos(bs);
    return html`<div class="dr dr-inicio">
      <a class="dr-cerrar" href="#/entreno/${id}" aria-label="Salir del modo campo">${icono('cerrar')}</a>
      <div class="dr-portada"><span class="dr-eti">Modo campo</span><h1>${e.titulo}</h1>
        <p>${plural(bs.length, 'ejercicio')} · ${total} min · empieza a las ${hora(e.fecha)}</p>
        <ol class="dr-indice">${bs.map((b, i) => html`<li style="--c:${(CATEGORIAS[b.categoria] ?? CATEGORIAS.TACTICA)[1]}"><span>${i + 1}</span><strong>${b.nombre}</strong><b>${b.minutos}′</b></li>`)}</ol>
        <button type="button" class="dr-grande" data-accion="arrancar">${ico('play')}Empezar</button>
        <p class="dr-nota">La pantalla no se apagará. Pitará al quedar un minuto y al acabar cada ejercicio.</p></div></div>`;
  }
  const b = bs[st.i], sig = bs[st.i + 1], cat = CATEGORIAS[b.categoria] ?? CATEGORIAS.TACTICA, tab = b.tablero && tableroDe(b);
  const hecho = sumaMinutos(bs.slice(0, st.i));
  return html`<div class="dr ${st.pausa && 'en-pausa'}" style="--c:${cat[1]}">
    <header class="dr-barra">
      <a class="dr-cerrar" href="#/entreno/${id}" aria-label="Salir del modo campo">${icono('cerrar')}</a>
      <div class="dr-progreso" aria-label="Ejercicio ${st.i + 1} de ${bs.length}">${bs.map((x, k) => html`<i class="${k < st.i ? 'hecho' : k === st.i ? 'ahora' : ''}" style="flex:${x.minutos}"></i>`)}</div>
      <span class="dr-total" data-total>${hecho}′</span>
    </header>
    <section class="dr-reloj" aria-live="off">
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="dr-pista"/><circle cx="50" cy="50" r="46" class="dr-arco" data-arco stroke-dasharray="${ARCO}" stroke-dashoffset="0"/></svg>
      <div><strong data-reloj role="timer">${mmss(restante())}</strong><small>${st.pausa ? 'En pausa' : `de ${b.minutos} min`}</small></div>
    </section>
    <section class="dr-ejercicio"><span class="dr-eti"><i class="dr-punto" aria-hidden="true"></i>${st.i + 1} de ${bs.length} · ${cat[0]} · ${INTENSIDAD[b.intensidad]}</span><h1>${b.nombre}</h1></section>
    ${tab ? html`<div class="dr-pizarra">${html([dibujar(tab, 0, { quien, clase: 'dr-svg' })])}</div>` : ''}
    ${equipos(b, quien)}
    ${b.descripcion && html`<details class="dr-texto"><summary>Explicación</summary><p>${b.descripcion}</p></details>`}
    ${sig ? html`<p class="dr-luego"><small>Después</small><strong>${sig.nombre}</strong><b>${sig.minutos}′</b></p>` : html`<p class="dr-luego"><small>Después</small><strong>Fin del entreno</strong></p>`}
    <nav class="dr-mandos" aria-label="Reloj">
      <button type="button" data-accion="anterior" aria-label="Ejercicio anterior" ${st.i === 0 && 'disabled'}>${ico('deshacer')}</button>
      <button type="button" data-accion="mas" aria-label="Un minuto más">+1′</button>
      <button type="button" class="dr-play" data-accion="pausa" aria-label="${st.pausa ? 'Seguir' : 'Pausa'}">${ico(st.pausa ? 'play' : 'pausa')}</button>
      <button type="button" data-accion="siguiente" class="${sig ? '' : 'dr-fin'}" aria-label="${sig ? 'Siguiente ejercicio' : 'Terminar el entreno'}">${sig ? ico('flecha') : ico('parar')}</button>
    </nav>
  </div>`;
}

function latido(el) {
  if (!st || st.i >= bloques().length || !el.isConnected) return;
  const b = bloques()[st.i], ms = restante(), total = b.minutos * 6e4;
  const cuenta = el.querySelector('[data-reloj]'), arco = el.querySelector('[data-arco]'), caja = el.querySelector('.dr');
  if (cuenta) cuenta.textContent = mmss(ms);
  if (arco) arco.setAttribute('stroke-dashoffset', (ms <= 0 ? 0 : ARCO * Math.min(1, 1 - ms / total)).toFixed(1));
  caja?.classList.toggle('ultimo', ms > 0 && ms <= 60e3);
  caja?.classList.toggle('pasado', ms <= 0);
  if (st.pausa) return;
  if (ms <= 60e3 && ms > 55e3 && total > 120e3 && !avisado.minuto) { avisado.minuto = true; pitar(2); }
  if (ms <= 0 && ms > -5e3 && !avisado.fin) { avisado.fin = true; pitar(3, true); }
}

export default {
  seccion: 'entrenos',
  titulo: () => `En el campo · ${entreno(id)?.titulo ?? 'Entreno'}`,
  alEntrar([e]) {
    id = e;
    st = leer();
    pidiendo = false;
    avisado = st && restante() <= 0 ? { minuto: true, fin: true } : {};
    document.body.classList.add('en-directo');
    document.addEventListener('visibilitychange', alVolver);
    if (st) despierto(true);
  },
  desmontar() {
    clearInterval(reloj);
    juego?.parar();
    juego = null;
    despierto(false);
    document.body.classList.remove('en-directo');
    document.removeEventListener('visibilitychange', alVolver);
  },
  pintar() {
    cargar();
    if (!puedeVer()) return html`<div class="pz-vacia"><h2>Solo para gestores</h2><p>Entra con tu usuario para usar el modo campo.</p><a class="boton principal" href="#/inicio">Ir al inicio</a></div>`;
    const e = entreno(id);
    if (!e) return datos.cargado ? html`<div class="pz-vacia"><h2>No está</h2><p>Puede que se haya eliminado.</p><a class="boton principal" href="#/entrenos">Volver a entrenos</a></div>` : html`<div class="cargando"><i></i></div>`;
    const bs = bloques();
    if (!pidiendo && bs.some(b => !b.tablero)) { pidiendo = true; traerTableros(id).catch(err => mensaje(err.message, { error: true })); }
    if (!bs.length) return html`<div class="pz-vacia"><h2>Sin ejercicios</h2><p>Añade ejercicios al entreno para usar el modo campo.</p><a class="boton principal" href="#/entreno/${id}">Volver al entreno</a></div>`;
    return pantalla(e, bs);
  },
  montar(el) {
    clearInterval(reloj);
    juego?.parar();
    juego = null;
    const svg = el.querySelector('.dr-pizarra svg'), b = st && bloques()[st.i];
    if (svg && b) {
      const tab = tableroDe(b);
      if (seMueve(tab) && !matchMedia('(prefers-reduced-motion: reduce)').matches) juego = reproducir(svg, tab, { bucle: true, velocidad: .85 });
    }
    latido(el);
    reloj = setInterval(() => latido(el), 250);
  },
  acciones: {
    arrancar() {
      st = null;
      pitar(1);
      empezar(0, bloques()[0].minutos);
      despierto(true);
      return 'repintar';
    },
    pausa() {
      st = escribir(st.pausa ? { ...st, pausa: false, fin: Date.now() + st.resta } : { ...st, pausa: true, resta: restante() });
      return 'repintar';
    },
    mas() {
      st = escribir(st.pausa ? { ...st, resta: st.resta + 6e4 } : { ...st, fin: st.fin + 6e4 });
      if (restante() > 60e3) avisado = {};
      mensaje('Un minuto más');
      return 'repintar';
    },
    anterior() {
      const i = Math.max(0, st.i - 1);
      empezar(i, bloques()[i].minutos);
      return 'repintar';
    },
    async siguiente() {
      const bs = bloques(), i = st.i + 1;
      if (i < bs.length) { pitar(1); empezar(i, bs[i].minutos); return 'repintar'; }
      if (!await confirmar({ titulo: 'Terminar el entreno', texto: 'Se cierra el modo campo. Después puedes valorar cómo ha ido.', boton: 'Terminar', peligro: false })) return;
      try { localStorage.removeItem(CLAVE); } catch { /* nada */ }
      st = null;
      location.hash = `#/entreno/${id}`;
      const { formValoracion } = await import('../entrenos/formularios.js');
      formValoracion(entreno(id));
    },
  },
};
