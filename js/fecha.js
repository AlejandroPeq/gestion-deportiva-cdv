// Campo de fecha (y hora) con el estilo de la app, en lugar del calendario del navegador.
// Se despliega dentro del formulario, como los selects: calendario del mes y, si lleva hora,
// una tira de horas. Guarda el valor en un <input type="hidden"> con el formato de siempre
// ('AAAA-MM-DD' o 'AAAA-MM-DDTHH:MM'), así que FormData y los listeners de 'change' no cambian.
//
// Uso:
//   import { campoFecha, montarFechas } from './fecha.js';
//   cuerpo: html`${campoFecha({ nombre: 'fecha', etiqueta: 'Fecha y hora', valor: '2026-12-21T20:30', hora: true,
//                               marcas: { '2026-12-20': 'Partido' } })}`,
//   alMontar: form => montarFechas(form)
//
// `marcas`: días con un punto debajo y su texto al elegirlos (partidos, otros entrenos…).
// `paso`: minutos entre horas de la tira (15 por defecto); `desde`/`hasta`: horas de la tira.
// hora: 'sola' (o campoHora) guarda solo 'HH:MM'. `min`/`max` ('AAAA-MM-DD') bloquean los días de fuera; también
// valen puestos después en el input (input.min = …). Tocando el mes y el año se elige el año rápido.
// fijarFecha(input, valor) cambia el valor desde código sin lanzar 'change'.
import { html } from './ui.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const dos = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const deIso = v => { const [a, m, d] = v.slice(0, 10).split('-').map(Number); return new Date(a, m - 1, d); };

function texto(valor, modo) {
  if (modo === 'sola') return valor ? valor.slice(0, 5) : 'Elige la hora';
  if (!valor) return 'Elige el día';
  const d = deIso(valor), dia = `${LARGOS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
  const anio = d.getFullYear() !== new Date().getFullYear() ? ` de ${d.getFullYear()}` : '';
  return `${dia[0].toUpperCase()}${dia.slice(1)}${anio}${modo && valor.length > 10 ? ` · ${valor.slice(11, 16)}` : ''}`;
}
const RELOJ = 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2';
const CALENDARIO = 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4';

/**
 * El campo, listo para meter en `html`. Hay que llamar a montarFechas(form) al montar la hoja.
 * hora: false (solo día), true (día y hora) o 'sola' (solo hora, guarda 'HH:MM').
 * min / max: 'AAAA-MM-DD'; los días de fuera no se pueden elegir.
 */
export function campoFecha({ nombre, etiqueta, valor = '', hora = false, marcas = {}, paso = 15, desde = 7, hasta = 23, min = '', max = '', requerido = true }) {
  estilos();
  const id = `fecha-${nombre}-${Math.random().toString(36).slice(2, 7)}`, modo = hora === 'sola' ? 'sola' : hora ? '1' : '';
  return html`<div class="campo cf" data-campo-fecha data-hora="${modo}" data-paso="${paso}" data-desde="${desde}" data-hasta="${hasta}" data-marcas="${JSON.stringify(marcas)}">
    <span id="${id}-t">${etiqueta}</span>
    <input type="hidden" name="${nombre}" value="${valor}" min="${min}" max="${max}" ${requerido && 'data-requerido'}>
    <button type="button" class="cf-boton" aria-expanded="false" aria-controls="${id}" aria-labelledby="${id}-t ${id}-v"><span id="${id}-v">${texto(valor, modo)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${modo === 'sola' ? RELOJ : CALENDARIO}"/></svg></button>
    <div class="cf-panel" id="${id}" hidden></div></div>`;
}

/** Solo hora ('HH:MM'): atajo de campoFecha con hora: 'sola'. */
export const campoHora = opciones => campoFecha({ ...opciones, hora: 'sola' });

/**
 * Cambia el valor desde código y actualiza el texto del botón, sin lanzar 'change'.
 * `input`: el input oculto (form.elements.fecha) o su nombre dentro de `raiz`.
 */
export function fijarFecha(input, valor, raiz = document) {
  const el = typeof input === 'string' ? raiz.querySelector(`[data-campo-fecha] input[name="${input}"]`) : input;
  if (!el) return;
  el.value = valor ?? '';
  el.closest('[data-campo-fecha]')?.cfActualizar?.();
}

/** Activa los campos de fecha que haya dentro de `raiz`. */
export function montarFechas(raiz) {
  raiz.querySelectorAll('[data-campo-fecha]:not([data-listo])').forEach(montar);
}

function montar(caja) {
  caja.dataset.listo = '';
  const input = caja.querySelector('input'), boton = caja.querySelector('.cf-boton'), panel = caja.querySelector('.cf-panel');
  const modo = caja.dataset.hora, sola = modo === 'sola', conHora = !!modo, marcas = JSON.parse(caja.dataset.marcas || '{}');
  const paso = Number(caja.dataset.paso), desde = Number(caja.dataset.desde), hasta = Number(caja.dataset.hasta);
  const hoy = iso(new Date());
  // min y max se leen del input cada vez: se pueden cambiar después de montar (input.min = …).
  let min = '', max = '', anioMin, anioMax;
  const limites = () => {
    min = input.getAttribute('min') || ''; max = input.getAttribute('max') || '';
    anioMin = min ? Number(min.slice(0, 4)) : new Date().getFullYear() - 90; anioMax = max ? Number(max.slice(0, 4)) : new Date().getFullYear() + 5;
  };
  const valido = v => (!min || v >= min) && (!max || v <= max);
  const inicio = () => { limites(); const v = dia() || (valido(hoy) ? hoy : max || min || hoy), m = deIso(v); m.setDate(1); return m; };
  let mes, vista = 'dias';

  const dia = () => (sola ? '' : input.value.slice(0, 10));
  const hh = () => (sola ? input.value.slice(0, 5) : input.value.slice(11, 16)) || `${dos(Math.min(Math.max(desde, 20), hasta))}:00`;
  const poner = (d, h = hh()) => {
    input.value = sola ? h : conHora ? `${d}T${h}` : d;
    boton.firstElementChild.textContent = texto(input.value, modo);
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const tiraHoras = () => {
    const horas = [];
    for (let m = desde * 60; m <= hasta * 60 + 59; m += paso) horas.push(`${dos(Math.floor(m / 60))}:${dos(m % 60)}`);
    if (input.value && !horas.includes(hh())) horas.push(hh()), horas.sort();
    return `<div class="cf-horas" role="listbox" aria-label="Hora">${horas.map(h => `<button type="button" role="option" data-h="${h}" aria-selected="${!!input.value && h === hh()}">${h}</button>`).join('')}</div>`;
  };
  const pintar = () => {
    limites();
    if (sola) { panel.innerHTML = `${tiraHoras()}<button type="button" class="cf-listo" data-listo>Listo</button>`; return; }
    const primero = new Date(mes), ultimo = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);
    const puedeAtras = !min || iso(new Date(mes.getFullYear(), mes.getMonth(), 0)) >= min, puedeAdelante = !max || iso(new Date(mes.getFullYear(), mes.getMonth() + 1, 1)) <= max;
    const cabeza = `<div class="cf-cabeza"><button type="button" data-mes="-1" aria-label="Mes anterior" ${vista === 'dias' && puedeAtras ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" class="cf-titulo" data-vista aria-expanded="${vista === 'anios'}" aria-label="Elegir año">${MESES[mes.getMonth()]} ${mes.getFullYear()}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg></button>
        <button type="button" data-mes="1" aria-label="Mes siguiente" ${vista === 'dias' && puedeAdelante ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
    if (vista === 'anios') {
      const anios = []; for (let a = anioMax; a >= anioMin; a--) anios.push(a);
      const meses = MESES.map((m, i) => { const fuera = (min && iso(new Date(mes.getFullYear(), i + 1, 0)) < min) || (max && iso(new Date(mes.getFullYear(), i, 1)) > max); return `<button type="button" data-m="${i}" aria-pressed="${i === mes.getMonth()}" ${fuera ? 'disabled' : ''}>${m.slice(0, 3)}</button>`; }).join('');
      panel.innerHTML = `${cabeza}<div class="cf-meses">${meses}</div><div class="cf-anios" role="listbox" aria-label="Año">${anios.map(a => `<button type="button" role="option" data-a="${a}" aria-selected="${a === mes.getFullYear()}">${a}</button>`).join('')}</div>
        <button type="button" class="cf-listo" data-vista>Ver los días</button>`;
      return;
    }
    const ini = new Date(primero); ini.setDate(1 - ((primero.getDay() + 6) % 7));
    const celdas = Array.from({ length: 42 }, (_, i) => { const d = new Date(ini); d.setDate(ini.getDate() + i); return d; });
    const semanas = celdas.at(35) <= ultimo ? 6 : 5, marca = marcas[dia()];
    panel.innerHTML = `${cabeza}
      <div class="cf-semana" aria-hidden="true">${DIAS.map(d => `<span>${d}</span>`).join('')}</div>
      <div class="cf-dias" role="grid">${celdas.slice(0, semanas * 7).map(d => {
        const v = iso(d), fuera = d.getMonth() !== mes.getMonth();
        return `<button type="button" data-dia="${v}" class="${fuera ? 'fuera' : ''} ${v === hoy ? 'hoy' : ''} ${marcas[v] ? 'marca' : ''}" aria-pressed="${v === dia()}" aria-label="${texto(v, '')}${marcas[v] ? ` · ${marcas[v]}` : ''}" tabindex="${v === (dia() || hoy) ? 0 : -1}" ${valido(v) ? '' : 'disabled'}>${d.getDate()}</button>`;
      }).join('')}</div>
      <p class="cf-marca"${marca ? '' : ' hidden'}>${marca ?? ''}</p>
      ${conHora ? `<div class="cf-horas-titulo">Hora</div>${tiraHoras()}` : ''}
      <button type="button" class="cf-listo" data-listo>Listo</button>`;
  };

  const centrar = (sel, suave = false) => {
    const lista = panel.querySelector(sel), b = lista?.querySelector('[aria-selected="true"]');
    if (!b) return;
    if (lista.scrollWidth > lista.clientWidth) lista.scrollTo({ left: b.offsetLeft - lista.clientWidth / 2 + b.offsetWidth / 2, behavior: suave ? 'smooth' : 'instant' });
    else lista.scrollTo({ top: b.offsetTop - lista.clientHeight / 2 + b.offsetHeight / 2, behavior: suave ? 'smooth' : 'instant' });
  };
  const repintar = () => { pintar(); centrar('.cf-horas'); centrar('.cf-anios'); };
  const abrir = si => {
    if (si === !panel.hidden) return;
    if (si) { mes = inicio(); vista = 'dias'; pintar(); }
    panel.hidden = !si;
    boton.setAttribute('aria-expanded', String(si));
    caja.classList.toggle('abierto', si);
    if (si) requestAnimationFrame(() => { centrar('.cf-horas'); panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  };

  // Para fijarFecha: pone el texto y, si está abierto, repinta.
  caja.cfActualizar = () => { boton.firstElementChild.textContent = texto(input.value, modo); if (!panel.hidden) { mes = inicio(); repintar(); } };
  boton.addEventListener('click', () => abrir(panel.hidden));
  panel.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if ('vista' in b.dataset) { vista = vista === 'dias' ? 'anios' : 'dias'; repintar(); return; }
    if (b.dataset.mes) { mes.setMonth(mes.getMonth() + Number(b.dataset.mes)); repintar(); return; }
    if (b.dataset.a) {
      mes.setFullYear(Number(b.dataset.a));
      if (min && iso(new Date(mes.getFullYear(), mes.getMonth() + 1, 0)) < min) mes = deIso(min), mes.setDate(1);
      if (max && iso(mes) > max) mes = deIso(max), mes.setDate(1);
      repintar(); return;
    }
    if (b.dataset.m) { mes.setMonth(Number(b.dataset.m)); vista = 'dias'; repintar(); return; }
    if (b.dataset.dia) {
      const d = b.dataset.dia;
      if (deIso(d).getMonth() !== mes.getMonth()) mes = deIso(d), mes.setDate(1);
      poner(d); repintar();
      if (!conHora) abrir(false);
      else panel.querySelector(`[data-dia="${d}"]`)?.focus();
      return;
    }
    if (b.dataset.h) { poner(dia() || hoy, b.dataset.h); panel.querySelectorAll('[data-h]').forEach(x => x.setAttribute('aria-selected', String(x === b))); centrar('.cf-horas', true); if (sola) abrir(false); return; }
    if ('listo' in b.dataset) { abrir(false); boton.focus(); }
  });
  // Flechas para moverse por los días; Escape cierra.
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); abrir(false); boton.focus(); return; }
    const b = e.target.closest('[data-dia]'), salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!b || !salto) return;
    e.preventDefault();
    const d = deIso(b.dataset.dia); d.setDate(d.getDate() + salto);
    limites();
    if (!valido(iso(d))) return;
    if (d.getMonth() !== mes.getMonth()) { mes = new Date(d); mes.setDate(1); pintar(); }
    const destino = panel.querySelector(`[data-dia="${iso(d)}"]`);
    panel.querySelectorAll('[data-dia]').forEach(x => (x.tabIndex = x === destino ? 0 : -1));
    destino?.focus();
  });
}

let puestos = false;
function estilos() {
  if (puestos || typeof document === 'undefined') return;
  puestos = true;
  const s = document.createElement('style');
  s.dataset.fecha = '';
  s.textContent = `
.cf-boton { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 12px 18px; border: 2px solid transparent; border-radius: 20px; background: var(--sup-2); font-size: 16px; text-align: left; cursor: pointer; }
.cf-boton span { flex: 1; min-width: 0; font-weight: 500; }
.cf-boton svg { flex: none; width: 21px; height: 21px; fill: none; stroke: var(--cielo); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.cf-boton:focus-visible, .cf.abierto .cf-boton { border-color: var(--cielo); outline: none; }
.cf-panel { margin-top: 8px; padding: 14px 12px 12px; border-radius: 26px; background: #2a2e3b; box-shadow: 0 24px 60px rgb(0 0 0 / .5), inset 0 0 0 1px rgb(255 255 255 / .09); animation: cf-entra .4s var(--muelle, ease-out); }
@keyframes cf-entra { from { opacity: 0; translate: 0 -10px; } }
.cf-panel[hidden] { display: none; }
.cf-cabeza { display: flex; align-items: center; justify-content: space-between; padding: 0 2px 10px; }
.cf-cabeza button { display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 50%; background: rgb(255 255 255 / .07); cursor: pointer; }
.cf-cabeza svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.cf-semana, .cf-dias { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; }
.cf-semana span { padding: 4px 0 6px; color: var(--suave); font-size: .75rem; font-weight: 600; }
.cf-dias button { position: relative; display: grid; place-items: center; justify-self: center; width: min(100%, 44px); aspect-ratio: 1; padding: 0; border: 0; border-radius: 50%; background: none; font-size: .95rem; font-weight: 500; font-variant-numeric: tabular-nums; cursor: pointer; transition: background .15s, scale .35s var(--muelle, ease-out); }
.cf-dias button:hover { background: rgb(255 255 255 / .08); }
.cf-dias button:active { scale: .9; }
.cf-dias .fuera { color: rgb(255 255 255 / .28); }
.cf-dias .hoy { box-shadow: inset 0 0 0 1.5px var(--cielo); }
.cf-dias .marca::after { content: ''; position: absolute; left: 50%; bottom: 4px; width: 5px; height: 5px; margin-left: -2.5px; border-radius: 50%; background: var(--cielo, #8fb4ff); }
.cf-dias [aria-pressed="true"] { background: var(--azul); color: #fff; box-shadow: none; }
.cf-dias [aria-pressed="true"]::after { background: #fff; }
.cf-dias button:focus-visible { outline: 2px solid var(--cielo); outline-offset: 1px; }
.cf-marca { margin: 8px 4px 0; padding: 8px 12px; border-radius: 14px; background: color-mix(in srgb, var(--cielo, #8fb4ff) 14%, transparent); color: var(--cielo, #8fb4ff); font-size: .85rem; font-weight: 500; }
.cf-horas-titulo { margin: 14px 4px 8px; color: var(--suave); font-size: .8rem; font-weight: 600; }
/* width 0: la tira de horas no ensancha la hoja, esté dentro de lo que esté. */
.cf-horas { position: relative; width: 0; min-width: 100%; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 2px; scroll-snap-type: x proximity; mask: linear-gradient(90deg, transparent, #000 18px, #000 calc(100% - 18px), transparent); }
.cf-horas::-webkit-scrollbar { display: none; }
.cf-horas button { flex: none; min-width: 66px; height: 42px; border: 0; border-radius: 99px; background: rgb(255 255 255 / .07); font-weight: 500; font-variant-numeric: tabular-nums; scroll-snap-align: center; cursor: pointer; transition: background .15s; }
.cf-horas [aria-selected="true"] { background: var(--azul); color: #fff; }
.cf-cabeza button:disabled { opacity: .3; cursor: default; }
.cf-cabeza .cf-titulo { display: flex; align-items: center; gap: 4px; width: auto; height: 40px; padding: 0 12px; border-radius: 99px; background: none; font-size: 1.02rem; font-weight: 600; text-transform: capitalize; }
.cf-titulo svg { width: 18px; height: 18px; transition: rotate .3s; }
.cf-titulo[aria-expanded=true] svg { rotate: 180deg; }
.cf-dias button:disabled { color: rgb(255 255 255 / .18); cursor: default; background: none; }
.cf-meses { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
.cf-meses button, .cf-anios button { height: 40px; border: 0; border-radius: 99px; background: rgb(255 255 255 / .07); font-weight: 500; text-transform: capitalize; font-variant-numeric: tabular-nums; cursor: pointer; }
.cf-meses [aria-pressed=true], .cf-anios [aria-selected=true] { background: var(--azul); color: #fff; }
.cf-meses button:disabled { opacity: .3; cursor: default; }
.cf-anios { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; max-height: 188px; overflow-y: auto; scrollbar-width: none; padding: 2px; mask: linear-gradient(transparent, #000 14px, #000 calc(100% - 14px), transparent); }
.cf-listo { display: block; width: 100%; height: 46px; margin-top: 12px; border: 0; border-radius: 99px; background: var(--texto, #f5f6f8); color: var(--tinta, #0a0b0e); font-weight: 600; cursor: pointer; }`;
  document.head.append(s);
}
