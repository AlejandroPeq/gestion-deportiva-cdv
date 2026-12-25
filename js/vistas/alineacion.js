// Editor de convocatoria, once y datos de cada jugador en un partido.
// Trabaja sobre un borrador que solo se envía al pulsar Guardar.
import { conCamiseta } from '../camisetas.js';
import { estado, partido, jugador, guardarConvocatoria } from '../datos.js';
import { porPosicion, impedimentos, dorsales, FORMACIONES, huecoLibre, colocarOnce } from '../calculos.js';
import { FORMACION, CARTEL } from '../config.js';
import { amplia } from '../escritorio.js';
import { html, icono, alias, aliasCorto, avatar, vacio, mensaje, fichas, confirmar, traer } from '../ui.js';
import { campo, volver, nombreEquipo } from './comunes.js';

const NUEVO = { titular: false, minutos: 0, goles: 0, amarillas: 0, roja: false, capitan: false, pos_x: null, pos_y: null };
const CAMPOS = Object.keys(NUEVO);
const MAX_TITULARES = 11;

let formacion = FORMACION;
let id = null;
let borrador = null; // Map jugador_id -> datos
let original = null;
let sugerido = false; // hay titulares sin sitio guardado, puestos por su posición

const igual = (a, b) => CAMPOS.every(c => a[c] === b[c]);
const cambiado = () => !!borrador && (borrador.size !== original.size || [...borrador].some(([k, v]) => !original.has(k) || !igual(v, original.get(k))));
const titulares = () => [...borrador].filter(([, v]) => v.titular);
const redondear = n => Math.round(n * 10) / 10;
const limitar = (n, min, max) => Math.min(max, Math.max(min, n));

function leer() {
  const filas = estado.participaciones.filter(p => p.partido_id === id && p.convocado);
  const copia = () => new Map(filas.map(p => [p.jugador_id, Object.fromEntries(CAMPOS.map(c => [c, p[c]]))]));
  original = copia();
  borrador = copia();
  // El acta trae los titulares sin decir dónde jugaron: salen ya todos en el campo.
  const { lista, formacion: encaja } = colocarOnce(titulares().map(([k, v]) => ({ k, jugador: jugador(k), pos_x: v.pos_x, pos_y: v.pos_y })));
  sugerido = !!encaja;
  if (!encaja) return;
  formacion = encaja;
  // También en `original`: ver la pantalla no cuenta como un cambio sin guardar.
  lista.forEach(({ k, pos_x, pos_y }) => [original, borrador].forEach(m => Object.assign(m.get(k), { pos_x, pos_y })));
}

function colocar(jugadorId, v) {
  const ocupados = titulares().filter(([, t]) => t.pos_x != null).map(([, t]) => ({ x: t.pos_x, y: t.pos_y }));
  const h = huecoLibre(formacion, ocupados, jugador(jugadorId));
  Object.assign(v, { pos_x: redondear(h.x), pos_y: redondear(h.y) });
}

// [campo, texto, máximo, salto de los botones]
const PASOS = [['minutos', 'Minutos', 130, 5], ['goles', 'Goles', 30, 1], ['amarillas', 'Amarillas', 2, 1]];
function ponerValor(jugadorId, c, n) {
  const max = PASOS.find(([x]) => x === c)[2];
  borrador.get(jugadorId)[c] = limitar(Math.round(Number(n)) || 0, 0, max);
}

function filaJugador(j, p, dorsal) {
  const v = borrador.get(j.id);
  const papel = !v ? 'FUERA' : v.titular ? 'TITULAR' : 'SUPLENTE';
  return html`<li class="convocable ${v && 'dentro'}">
    <div class="convocable-arriba"><b class="puesto">${dorsal ?? '–'}</b><span class="cuerpo"><strong>${alias(j)}</strong>${j.juvenil && html`<small>Juvenil</small>`}
      ${impedimentos(estado, j.id, p).map(a => html`<small class="texto-mal">${a}</small>`)}</span>
      <div class="segmentos mini" role="group" aria-label="Papel de ${alias(j)}">${[['FUERA', 'No'], ['SUPLENTE', 'Supl.'], ['TITULAR', 'Once']].map(([k, t]) =>
        html`<button type="button" data-accion="papel" data-id="${j.id}" data-valor="${k}" aria-pressed="${String(k === papel)}">${t}</button>`)}</div></div>
    ${v && p.estado === 'JUGADO' && html`<div class="pasos">${PASOS.map(([c, t, max, salto]) => html`<div class="paso"><span>${t}</span><div>
        <button type="button" data-accion="paso" data-id="${j.id}" data-campo="${c}" data-salto="-${salto}" aria-label="Restar ${t.toLowerCase()}" ${v[c] <= 0 && 'disabled'}>−</button>
        <input type="number" inputmode="numeric" min="0" max="${max}" value="${v[c]}" data-id="${j.id}" data-campo="${c}" aria-label="${t} de ${alias(j)}">
        <button type="button" data-accion="paso" data-id="${j.id}" data-campo="${c}" data-salto="${salto}" aria-label="Sumar ${t.toLowerCase()}" ${v[c] >= max && 'disabled'}>+</button></div></div>`)}
      <button type="button" class="conmutador-roja" data-accion="roja" data-id="${j.id}" aria-pressed="${String(v.roja)}"><i class="tarjeta roja"></i>Roja</button></div>`}
  </li>`;
}

function actualizarBarra(el) {
  const b = el.querySelector('[data-accion="guardar"]');
  if (b) b.disabled = !cambiado();
}

/** Arrastre con el dedo o el ratón, y flechas del teclado. */
function montarCampo(el) {
  const tablero = el.querySelector('.campo-futbol');
  if (!tablero) return;
  const tumbado = tablero.matches('.tumbado');
  const mover = (ficha, x, y) => {
    const v = borrador.get(ficha.dataset.jugador);
    v.pos_x = redondear(limitar(x, 6, 94));
    v.pos_y = redondear(limitar(y, 5, 93));
    ficha.style.left = `${tumbado ? redondear(100 - v.pos_y) : v.pos_x}%`;
    ficha.style.top = `${tumbado ? v.pos_x : v.pos_y}%`;
    actualizarBarra(el);
  };
  tablero.addEventListener('pointerdown', e => {
    const ficha = e.target.closest('.ficha');
    if (!ficha || e.button) return;
    const caja = tablero.getBoundingClientRect();
    const enCampo = ev => {
      const x = (ev.clientX - caja.left) / caja.width * 100, y = (ev.clientY - caja.top) / caja.height * 100;
      return tumbado ? [y, 100 - x] : [x, y];
    };
    const v = borrador.get(ficha.dataset.jugador);
    // Se conserva la distancia entre el dedo y el centro para que la ficha no salte.
    const [x0, y0] = enCampo(e);
    const [dx, dy] = [v.pos_x - x0, v.pos_y - y0];
    ficha.setPointerCapture(e.pointerId);
    ficha.classList.add('moviendo');
    const alMover = ev => { const [x, y] = enCampo(ev); mover(ficha, x + dx, y + dy); };
    const fin = () => { ficha.classList.remove('moviendo'); ficha.removeEventListener('pointermove', alMover); };
    ficha.addEventListener('pointermove', alMover);
    ficha.addEventListener('lostpointercapture', fin, { once: true });
  });
  tablero.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    const ficha = e.target.closest('.ficha');
    if (!d || !ficha) return;
    e.preventDefault();
    const v = borrador.get(ficha.dataset.jugador);
    const [x, y] = tumbado ? [d[1], -d[0]] : d; // la flecha manda en la pantalla
    mover(ficha, v.pos_x + x, v.pos_y + y);
  });
}

/** Ordenador y tablet: el banquillo, debajo del campo. Un toque los pone en el once. */
function banco(dorsal) {
  const xs = [...borrador].filter(([, v]) => !v.titular).map(([k]) => jugador(k)).filter(Boolean).sort(porPosicion(dorsal));
  return html`<div class="m-panel m-banco"><header><h2>Banquillo<span class="m-n">${xs.length}</span></h2>${xs.length > 0 && html`<small>Toca a uno para ponerlo en el once</small>`}</header>
    ${xs.length ? html`<ul>${xs.map(j => html`<li><button type="button" data-accion="papel" data-id="${j.id}" data-valor="TITULAR" aria-label="Poner a ${alias(j)} en el once">${avatar(j, 'mini')}<span>${alias(j)}</span></button></li>`)}</ul>` : html`<p class="m-aviso">Los suplentes aparecerán aquí.</p>`}</div>`;
}

export default {
  seccion: 'partidos',
  titulo: () => 'Alineación',
  alEntrar([partidoId]) { id = partidoId; borrador = null; formacion = FORMACION; },
  sucio: cambiado,
  descartar() { borrador = null; },

  pintar() {
    const p = partido(id);
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    if (!estado.esEditor && !cambiado()) return html`${volver(`partido/${id}`, 'Partido')}${vacio('Solo para gestores', 'Entra con tu usuario para cambiar la alineación.')}`;
    // Sin cambios propios se muestra siempre lo último que haya en la base de datos.
    if (!cambiado()) leer();
    const dorsal = dorsales(estado), orden = porPosicion(dorsal);
    const jugadores = estado.jugadores.filter(j => j.activo || j.juvenil || borrador.has(j.id))
      .sort((a, b) => !!a.juvenil - !!b.juvenil || orden(a, b)); // los juveniles, al final
    const once = titulares(), capitan = once.find(([, v]) => v.capitan)?.[0];
    const jugado = p.estado === 'JUGADO';
    // Las asistencias se apuntan en Datos: aquí solo se enseñan.
    const asistencias = new Map(estado.participaciones.filter(x => x.partido_id === id).map(x => [x.jugador_id, x.asistencias]));
    const goles = [...borrador.values()].reduce((t, v) => t + v.goles, 0);
    return html`
      ${volver(`partido/${id}`, nombreEquipo(p.rival))}
      <header class="titulo-vista"><h1>Alineación</h1><span>${borrador.size} convocados</span></header>
      <div class="columnas editor">
        <section><header class="titulo-seccion"><h2>Once</h2><span>${once.length} de ${MAX_TITULARES}</span></header>
          ${fichas('formacion', FORMACIONES.map(f => [f, f]), formacion, 'Formación')}
          ${campo(once.filter(([, v]) => v.pos_x != null).map(([k, v]) => ({ jugador: jugador(k), dorsal: dorsal(jugador(k)), x: v.pos_x, y: v.pos_y, datos: jugado ? { ...v, asistencias: asistencias.get(k) } : { capitan: v.capitan } })), true, amplia(), conCamiseta(p))}
          <p class="nota">${once.length ? sugerido ? 'El acta no dice dónde jugó cada uno: están puestos según su posición habitual. Arrástralos si hace falta y guarda.' : 'Arrastra a los jugadores para ajustar su posición. Al tocar una formación se recolocan todos.' : 'Marca "Once" en los titulares y aparecerán en el campo.'}</p>
          ${once.length > 0 && html`<header class="titulo-seccion titulo-capitan"><h2>Capitán</h2><span>${capitan ? alias(jugador(capitan)) : 'Sin elegir'}</span></header>
            ${fichas('capitan', once.map(([k]) => jugador(k)).sort(porPosicion(dorsal)).map(j => [j.id, aliasCorto(j)]), capitan, 'Capitán')}`}
          ${CARTEL.activo && once.length > 0 && html`<button type="button" class="conv-once informe-boton" data-accion="cartel">${icono('compartir')}<span><strong>${CARTEL.textos.boton[0]}</strong><small>${CARTEL.textos.boton[1]}</small></span>${icono('siguiente')}</button>`}
          ${amplia() && banco(dorsal)}</section>
        <section><header class="titulo-seccion"><h2>Jugadores</h2>${jugado && html`<span class="${goles > p.goles_favor && 'texto-mal'}">${goles} de ${p.goles_favor} goles</span>`}</header>
          ${jugado && once.some(([, v]) => !v.minutos) && html`<button type="button" class="boton ancho" data-accion="noventa">Poner 90 minutos a los titulares</button>`}
          ${jugado && html`<a class="boton ancho" href="#/partido/${id}/datos">${icono('estadisticas')}Apuntar más datos</a>`}
          ${!jugado && html`<p class="nota">Los minutos, goles y tarjetas se rellenan cuando el partido esté marcado como jugado.</p>`}
          ${jugadores.length ? html`<ul class="convocables">${jugadores.map(j => filaJugador(j, p, dorsal(j)))}</ul>` : vacio('Sin jugadores', 'Añádelos primero en Plantilla.')}</section>
      </div>
      <div class="barra-guardar"><button type="button" class="boton principal ancho" data-accion="guardar" ${!cambiado() && 'disabled'}>${icono('hecho')}Guardar alineación</button></div>`;
  },

  montar(el) {
    montarCampo(el);
    el.querySelectorAll('.paso input').forEach(i => {
      i.addEventListener('focus', () => i.select());
      i.addEventListener('input', () => { ponerValor(i.dataset.id, i.dataset.campo, i.value); actualizarBarra(el); });
      i.addEventListener('blur', () => { i.value = borrador?.get(i.dataset.id)?.[i.dataset.campo] ?? 0; });
    });
  },

  acciones: {
    papel(b) {
      const { id: jid, valor } = b.dataset;
      if (valor === 'FUERA') { borrador.delete(jid); return 'repintar'; }
      const v = borrador.get(jid) ?? { ...NUEVO };
      if (valor === 'TITULAR' && !v.titular) {
        if (titulares().length >= MAX_TITULARES) { mensaje('Ya hay once titulares. Quita a uno antes.', { error: true }); return; }
        colocar(jid, v);
        v.titular = true;
      } else if (valor === 'SUPLENTE') Object.assign(v, { titular: false, capitan: false, pos_x: null, pos_y: null });
      borrador.set(jid, v);
      return 'repintar';
    },
    paso(b) {
      const { id: jid, campo: c, salto } = b.dataset;
      ponerValor(jid, c, borrador.get(jid)[c] + Number(salto));
      return 'repintar';
    },
    roja(b) { const v = borrador.get(b.dataset.id); v.roja = !v.roja; return 'repintar'; },
    /** Uno solo, y del once. Otro toque lo quita. */
    capitan(b) { const ya = borrador.get(b.dataset.valor).capitan; borrador.forEach((v, k) => { v.capitan = !ya && k === b.dataset.valor; }); return 'repintar'; },
    noventa() { titulares().forEach(([, v]) => { v.minutos ||= 90; }); return 'repintar'; },
    formacion(b) {
      formacion = b.dataset.valor;
      const { lista } = colocarOnce(titulares().map(([k]) => ({ k, jugador: jugador(k) })), [formacion]);
      lista.forEach(({ k, pos_x, pos_y }) => Object.assign(borrador.get(k), { pos_x, pos_y }));
      return 'repintar';
    },
    /** Con lo que se ve en la pantalla, aunque no se haya guardado. */
    async cartel(b) {
      const faltan = MAX_TITULARES - titulares().length;
      if (faltan) return mensaje(`Completa el once para crear el cartel: ${faltan === 1 ? 'falta uno' : `faltan ${faltan}`}.`);
      const dorsal = dorsales(estado), acta = new Map(estado.participaciones.filter(x => x.partido_id === id).map(x => [x.jugador_id, x.dorsal]));
      const gente = [...borrador].map(([k, v]) => ({ jugador: jugador(k), dorsal: acta.get(k) ?? dorsal(jugador(k)), titular: v.titular, capitan: v.capitan, x: v.pos_x, y: v.pos_y })).filter(x => x.jugador);
      b.disabled = true;
      try { await (await traer(() => import('../cartel.js'))).abrirCartel(partido(id), gente); } finally { b.disabled = false; }
    },
    async guardar() {
      const p = partido(id);
      const vetados = [...borrador.keys()].filter(k => !original.has(k) && impedimentos(estado, k, p).length).map(k => alias(jugador(k)));
      if (vetados.length && !await confirmar({
        titulo: 'Jugadores con impedimentos', boton: 'Convocar igualmente',
        texto: `Según la normativa no deberían ir convocados: ${vetados.join(', ')}.`,
      })) return;
      const guardadas = new Map(estado.participaciones.filter(x => x.partido_id === id).map(x => [x.jugador_id, x]));
      const quitar = [...original.keys()].filter(k => !borrador.has(k)).map(k => guardadas.get(k)?.id).filter(Boolean);
      const filas = [...borrador].filter(([k, v]) => !original.has(k) || !igual(v, guardadas.get(k) ?? original.get(k)))
        .map(([k, v]) => ({ partido_id: id, jugador_id: k, convocado: true, ...v }));
      await guardarConvocatoria(filas, quitar);
      borrador = null;
      mensaje('Alineación guardada');
      location.hash = `#/partido/${id}`;
    },
  },
};
