// Valorar a los compañeros tras un partido. En el móvil, uno a uno; en pantalla grande, todos a la vez.
// Lo que se va poniendo no se guarda en ningún sitio hasta enviarlo, y al enviarlo se suma a las notas de los demás.
import { VALORACIONES } from '../config.js';
import { partido, jugador } from '../datos.js';
import { DEMARCACION, demarcacion } from '../calculos.js';
import { html, icono, avatar, alias, vacio, mensaje, confirmar, plural } from '../ui.js';
import { escritorio } from '../escritorio.js';
import { miJugador, unido } from '../identidad.js';
import { volver, nombreEquipo } from './comunes.js';
import { cargarMia, miaLeida, miValoracion, empezar, enviar } from '../valorar/datos.js';
import { hasta } from '../valorar/inicio.js';
import { poner, privacidad } from '../valorar/piezas.js';
import { listos } from '../valorar/estilos.js';

await listos;
let notas = {}, paso = -1, para = null, ocupado = false; // paso -1: la entrada

const puestas = () => Object.values(notas).reduce((t, x) => t + Object.keys(x).length, 0);
const puesto = j => (DEMARCACION[j.posicion_detalle] ? demarcacion(j) : '');
const ficha = (v, c) => {
  const j = jugador(c.id);
  return html`<article class="vl-ficha"><header>${avatar(j, 'vl-foto')}<div><h2>${alias(j)}</h2><p>${puesto(j)}</p></div></header>
    ${v.criterios[c.portero ? 'portero' : 'campo'].map(k => poner({ c: k, id: c.id, nota: notas[c.id]?.[k] ?? null, accion: 'vl-nota', max: v.nota }))}</article>`;
};

export default {
  seccion: 'partidos',
  titulo: () => VALORACIONES.tarjeta.titulo,
  alEntrar() { notas = {}; paso = -1; para = null; ocupado = false; },
  sucio: () => puestas() > 0,
  descartar() { notas = {}; paso = -1; },

  pintar() {
    cargarMia();
    const v = miValoracion(), p = v && partido(v.partido), atras = volver(p ? `partido/${p.id}` : 'inicio', p ? nombreEquipo(p.rival) : 'Inicio');
    if (!miJugador() || !unido()) return html`${atras}${vacio('Primero, di quién eres', 'Toca tu círculo, arriba, y elige tu nombre.')}`;
    if (!v) return miaLeida() ? html`${atras}${vacio('Nada que valorar', 'Se abre cuando acaba un partido en el que has estado convocado.')}` : html`${atras}<div class="cargando" aria-busy="true"><i></i><i></i></div>`;
    if (para !== v.partido) { para = v.partido; notas = {}; paso = -1; }
    if (v.hecha) return html`${atras}<section class="vl-gracias">${icono('hecho')}<h1>${VALORACIONES.gracias[0]}</h1><p>${VALORACIONES.gracias[1]}</p><a class="boton" href="#/partido/${p.id}">Volver al partido</a></section>`;
    if (paso < 0 || !v.companeros.length) return html`${atras}<div class="vl-entrada"><header class="titulo-vista"><h1>${VALORACIONES.tarjeta.titulo}</h1></header>
      <p class="vl-lema">${nombreEquipo(p.rival)}, ${hasta(v.cierra)}. ${VALORACIONES.entrada.replace('{n}', v.companeros.length || v.cuantos)}</p>
      ${privacidad()}<button type="button" class="boton principal ancho" data-accion="vl-empezar" ${ocupado && 'disabled'}>Empezar</button></div>`;
    const n = v.companeros.length, todos = escritorio(), i = Math.min(paso, n - 1), hechos = v.companeros.filter(c => Object.keys(notas[c.id] ?? {}).length).length;
    const mandar = html`<button type="button" class="boton principal" data-accion="vl-enviar" ${(ocupado || !puestas()) && 'disabled'}>${icono('hecho')}Enviar</button>`;
    if (todos) return html`${atras}<header class="titulo-vista"><h1>${VALORACIONES.tarjeta.titulo}</h1></header><p class="vl-lema">${hechos} de ${n} valorados. Lo que dejes en blanco no cuenta.</p>
      <div class="vl-todos" style="--n:${n}">${v.companeros.map(c => ficha(v, c))}</div><div class="barra-guardar">${mandar}</div>`;
    return html`${atras}<ol class="vl-pasos" aria-label="Compañero ${i + 1} de ${n}">${v.companeros.map((c, k) => html`<li><button type="button" data-accion="vl-ir" data-valor="${k}" ${k === i && html`aria-current="step"`} class="${Object.keys(notas[c.id] ?? {}).length > 0 && 'con'}" aria-label="${alias(jugador(c.id))}"></button></li>`)}</ol>
      ${ficha(v, v.companeros[i])}
      <div class="barra-guardar vl-barra">${i > 0 && html`<button type="button" class="boton" data-accion="vl-ir" data-valor="${i - 1}" aria-label="Anterior">${icono('atras')}</button>`}
        ${i < n - 1 ? html`<button type="button" class="boton principal" data-accion="vl-ir" data-valor="${i + 1}">${Object.keys(notas[v.companeros[i].id] ?? {}).length ? 'Siguiente' : 'Pasar'}</button>` : mandar}</div>`;
  },

  acciones: {
    async 'vl-empezar'(b) {
      ocupado = true; b.disabled = true;
      try { await empezar(); paso = 0; scrollTo({ top: 0, behavior: 'instant' }); } finally { ocupado = false; }
      if (!miValoracion()?.companeros.length) { paso = -1; mensaje('No hay compañeros que valorar en este partido.'); }
      return 'repintar';
    },
    'vl-ir'(b) { paso = Number(b.dataset.valor); scrollTo({ top: 0, behavior: 'instant' }); return 'repintar'; },
    'vl-nota'(b) {
      const { id, criterio: c } = b.dataset, n = Number(b.dataset.valor), suyas = { ...notas[id] };
      if (suyas[c] === n) delete suyas[c]; else suyas[c] = n;
      notas = { ...notas, [id]: suyas };
      return 'repintar';
    },
    async 'vl-enviar'() {
      const v = miValoracion();
      if (!v || ocupado) return;
      const faltan = v.companeros.reduce((t, c) => t + v.criterios[c.portero ? 'portero' : 'campo'].length, 0) - puestas();
      if (!await confirmar({ titulo: '¿Enviar tus notas?', texto: `${faltan ? `${plural(faltan, 'nota se queda', 'notas se quedan')} en blanco y no ${faltan === 1 ? 'cuenta' : 'cuentan'}. ` : ''}Después no se pueden cambiar.`, boton: 'Enviar', peligro: false })) return;
      ocupado = true;
      try { await enviar(v.partido, Object.fromEntries(Object.entries(notas).filter(([, x]) => Object.keys(x).length))); notas = {}; paso = -1; } finally { ocupado = false; }
      return 'repintar';
    },
  },
};
