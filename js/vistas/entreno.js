// Una sesión de entrenamiento: plan por tiempos, ejercicios con su pizarra, asistencia y carga.
import { listos } from '../entrenos/estilos.js';
import { estado } from '../datos.js';
import { html, icono, aFecha, diaLargo, hora, plural, vacio, mensaje, confirmar, avatar, alias, aliasCorto, hoja, segmentos, euros } from '../ui.js';
import { porPlantilla } from '../calculos.js';
import { porQue } from '../asistencia.js';
import { volver } from './comunes.js';
import { lineaTiempo, deEntreno } from '../tiempo.js';
import { ASISTENCIA, BAJA_ENTRENA } from '../config.js';
import { amplia } from '../escritorio.js';
import { ico } from '../entrenos/iconos.js';
import { dibujar } from '../entrenos/campo.js';
import { CATEGORIAS, INTENSIDAD, cuadrar } from '../entrenos/catalogo.js';
import { datos, cargar, puedeVer, entreno, bloquesDe, tableroDe, sumaMinutos, finDe, asistentes, disponibles, rotulos, traerTableros, planificar, vaciarCola,
  guardar, eliminar, marcar, repartir, sinSitio, conMotivos, multaRetraso } from '../entrenos/datos.js';
import { respectoPartido } from '../entrenos/formularios.js';
import { tiempos } from './entrenos.js';

await listos;

const formulario = (n, ...a) => import('../entrenos/formularios.js').then(m => m[n](...a));
const SIGUIENTE = { VIENE: 'MARGEN', MARGEN: 'FALTA', FALTA: 'VIENE' };
const ESTADO = { VIENE: 'Viene', MARGEN: 'Al margen', FALTA: 'No viene' };
// A un lesionado o enfermo, el primer toque lo pone aparte, que es lo normal.
const siguiente = a => (a.aparte ? { FALTA: 'MARGEN', MARGEN: 'VIENE', VIENE: 'FALTA' } : SIGUIENTE)[a.estado];
const diceQueVa = a => a.aparte && !a.marcado && a.aviso?.estado === 'SI';
/** Lo que se lee bajo su foto. El lesionado o enfermo lleva siempre el icono de su baja. */
function situacion(a) {
  if (a.tarde) return html`${icono('reloj')}Tarde`;
  // Lo que ha apuntado el gestor manda sobre la baja.
  if (a.estado === 'FALTA' && a.razon && a.razon !== a.motivo) return html`${porQue(a.razon)}`;
  if (a.aparte) return html`${icono(a.motivo)}${{ VIENE: ESTADO.VIENE, MARGEN: BAJA_ENTRENA.aparte, FALTA: diceQueVa(a) ? BAJA_ENTRENA.dice : a.baja }[a.estado]}`;
  if (a.baja && a.estado === 'FALTA') return html`${a.baja}`;
  return html`${(!a.marcado && { NO: 'No puede', DUDA: 'Duda' }[a.aviso?.estado]) || ESTADO[a.estado]}`;
}
// Qué hace un toque en Asistencia: [botón, explicación, a quién se puede tocar].
const MODOS = {
  viene: ['Quién viene', () => '', () => true],
  tarde: ['Retrasos', e => { const n = multaRetraso(e), t = ASISTENCIA.retraso; return n == null ? t.sinMulta : t.nota.replace('{importe}', euros(n)); }, a => a.estado === 'VIENE'],
  motivo: ['Motivos', () => 'Toca a quien faltó para decir por qué.', a => a.estado === 'FALTA'],
};
let id = null, pestana = null, pidiendo = false, modo = 'viene';

const conHora = (e, bs) => { let t = aFecha(e.fecha).getTime(); return bs.map(b => { const r = [b, t]; t += b.minutos * 6e4; return r; }); };
const hhmm = t => hora(new Date(t).toISOString());

function cuadre(e, bs) {
  const suma = sumaMinutos(bs), d = e.duracion - suma;
  return html`<section class="en-plan">
    <div class="en-plan-cifra"><strong>${suma}</strong><span>de ${e.duracion} min</span></div>
    <p class="${d < 0 ? 'texto-mal' : ''}">${!bs.length ? 'Añade ejercicios para planificar el tiempo.' : d === 0 ? 'El plan cuadra con la duración.' : d > 0 ? `Quedan ${plural(d, 'minuto')} por repartir.` : `Te pasas ${plural(-d, 'minuto')}.`}</p>
    ${tiempos(e, bs)}
    ${bs.length > 0 && d !== 0 && estado.esEditor && html`<button type="button" class="boton mini" data-accion="cuadrar">Ajustar a ${e.duracion} min</button>`}</section>`;
}

function filaBloque(b, inicio, i, quien) {
  const cat = CATEGORIAS[b.categoria] ?? CATEGORIAS.TACTICA, tab = b.tablero && tableroDe(b);
  const fichas = tab ? tab.piezas.filter(p => p.t === 'j').length : 0, puestos = (b.jugadores ?? []).length;
  return html`<li class="en-bloque" data-bloque="${b.id}" style="--c:${cat[1]}">
    ${estado.esEditor && html`<button type="button" class="en-asa" data-asa aria-label="Mover ${b.nombre}. Usa las flechas arriba y abajo">${ico('asa')}</button>`}
    <a class="en-bloque-cuerpo" href="#/entreno/${id}/pizarra/${b.id}">
      <span class="en-mini">${tab ? html([dibujar(tab, 0, { quien, clase: 'mini' })]) : ico('imagen')}</span>
      <span class="cuerpo"><small><b>${hhmm(inicio)}</b> · ${cat[0]}</small><strong>${i + 1}. ${b.nombre}</strong>
        <small><span class="en-intensidad" aria-label="Intensidad ${b.intensidad} de 5: ${INTENSIDAD[b.intensidad]}">${[1, 2, 3, 4, 5].map(n => html`<i class="${n <= b.intensidad && 'si'}"></i>`)}</span>${fichas ? ` · ${puestos}/${fichas} jugadores` : puestos ? ` · ${plural(puestos, 'jugador', 'jugadores')}` : ''}</small></span></a>
    ${estado.esEditor ? html`<div class="en-paso"><button type="button" data-accion="minutos" data-id="${b.id}" data-valor="-5" aria-label="Cinco minutos menos" ${b.minutos <= 1 && 'disabled'}>−</button>
      <span><b>${b.minutos}</b>min</span><button type="button" data-accion="minutos" data-id="${b.id}" data-valor="5" aria-label="Cinco minutos más" ${b.minutos >= 120 && 'disabled'}>+</button></div>
      <button type="button" class="en-quitar" data-accion="quitar" data-id="${b.id}" aria-label="Quitar ${b.nombre}">${ico('papelera')}</button>`
      : html`<span class="en-paso solo"><span><b>${b.minutos}</b>min</span></span>`}
  </li>`;
}

function asistencia(e, bs) {
  const lista = asistentes(e), n = k => lista.filter(a => a.estado === k).length;
  const dicen = lista.filter(a => a.aviso && a.aviso.estado !== 'SI');
  const libres = new Set(disponibles(e).map(j => j.id));
  bs.forEach(b => (b.jugadores ?? []).forEach(j => libres.delete(j)));
  const m = estado.esEditor && conMotivos() ? modo : 'viene', [, explica, puede] = MODOS[m];
  const fuera = e.lista_cerrada && estado.esEditor ? estado.jugadores.filter(j => j.activo && !lista.some(a => a.jugador.id === j.id)).sort(porPlantilla) : [];
  const tarde = lista.filter(a => a.tarde).length;
  const fichasLibres = bs.some(b => b.tablero && tableroDe(b).piezas.some(p => p.t === 'j' && !p.j));
  return html`<section class="panel en-lista-asistencia"><header class="titulo-seccion"><h2>Asistencia</h2><span>${n('VIENE')} de ${lista.length}${tarde ? ` · ${tarde} tarde` : ''}</span></header>
    ${estado.esEditor && conMotivos() && segmentos('modo-asistencia', Object.entries(MODOS).map(([k, [t]]) => [k, t]), m, 'Qué apuntar')}
    <p class="panel-nota"><s></s>${explica(e) || html`Toca para cambiar: viene, al margen o no viene. Las bajas salen como «no viene».${lista.some(a => a.aparte) && ` ${BAJA_ENTRENA.nota}`}`}</p>
    <ul class="en-caras">${lista.map(a => html`<li><button type="button" class="en-cara ${a.estado} ${a.aparte && 'aparte'}" data-accion="asistencia" data-id="${a.jugador.id}" ${(!estado.esEditor || !puede(a)) && 'disabled'} aria-label="${aliasCorto(a.jugador)}: ${ESTADO[a.estado]}${a.tarde ? ', tarde' : ''}${a.razon && a.razon !== a.motivo ? `, ${porQue(a.razon).toLowerCase()}` : ''}${a.baja ? `, de baja por ${a.baja.toLowerCase()}` : ''}${diceQueVa(a) ? ', dice que va' : ''}">
      ${avatar(a.jugador, 'mini')}<span>${aliasCorto(a.jugador)}</span><small>${situacion(a)}</small></button></li>`)}</ul>
    ${fuera.length > 0 && html`<div class="en-fuera"><p><strong>Sin apuntar</strong><small>No están en la lista de ese día y no cuentan. Toca a uno para añadirlo.</small></p>
      <ul>${fuera.map(j => html`<li><button type="button" data-accion="meter" data-id="${j.id}" aria-label="Añadir a ${alias(j)}">${avatar(j, 'mini')}<span>${aliasCorto(j)}</span>${icono('mas')}</button></li>`)}</ul></div>`}
    ${dicen.length > 0 && html`<div class="en-dicen"><h3>Han avisado</h3><ul class="lista compacta">${dicen.map(a => html`<li class="fila">${avatar(a.jugador, 'mini')}<span class="cuerpo"><strong>${aliasCorto(a.jugador)}</strong><small>${a.aviso.nota ?? 'Sin motivo'}</small></span><span class="dsp-mini ${a.aviso.estado}">${icono(a.aviso.estado === 'NO' ? 'cerrar' : 'duda')}${a.aviso.estado === 'NO' ? 'No puede' : 'Duda'}</span></li>`)}</ul></div>`}
    ${libres.size > 0 && bs.length > 0 && html`<div class="en-sin-sitio"><p><strong>${plural(libres.size, 'jugador', 'jugadores')} sin ejercicio asignado</strong><small>${[...libres].map(j => aliasCorto(estado.jugadores.find(x => x.id === j))).join(', ')}</small></p>
      ${estado.esEditor && fichasLibres && html`<button type="button" class="boton mini" data-accion="repartir-todo">${ico('repartir')}Repartir</button>`}</div>`}</section>`;
}

/** Qué ha pasado con la multa al apuntar o quitar un retraso. «Cambiar» sirve si avisó o si llegó más de 30 min tarde. */
function contarMulta({ multa, quitada, ya, sigue, sinPoner }, j) {
  if (multa) mensaje(`Multa de ${euros(multa.importe_total)} a ${aliasCorto(j)}`, { accion: 'Cambiar', alPulsar: () => {
    const s = estado.sanciones.find(x => x.id === multa.id);
    if (s) import('../formularios.js').then(m => m.formMulta(s)).catch(e => mensaje(e.message, { error: true }));
  } });
  else if (quitada) mensaje(`Retraso y multa de ${aliasCorto(j)}, quitados`);
  else if (ya) mensaje(`${aliasCorto(j)} ya tenía una multa por llegar tarde ese día. No se pone otra.`);
  else if (sigue) mensaje(`Retraso quitado. La multa de ${aliasCorto(j)} sigue, porque está pagada o alguien la cambió. Puedes borrarla en Multas.`);
  else if (sinPoner && multaRetraso(entreno(id)) != null) mensaje('Retraso apuntado, pero sin multa: falta poner al día la base de datos.', { error: true });
}

/** Por qué faltó. Vale también para un entreno que aún no ha pasado. */
function formMotivo(a) {
  hoja({
    titulo: `Por qué falta ${aliasCorto(a.jugador)}`,
    cuerpo: html`<div class="en-motivos" role="radiogroup" aria-label="Motivo">${Object.entries(ASISTENCIA.motivos).map(([k, [t, i]]) => html`<label><input type="radio" name="motivo" value="${k}" ${a.razon === k && 'checked'}>${icono(i)}<span>${t}</span></label>`)}</div>
      <p class="cita-nota">Las lesiones y enfermedades no bajan su porcentaje. Él ve su motivo; los demás jugadores, no.</p>`,
    async alEnviar(d) { await marcar(id, a.jugador.id, 'FALTA', { motivo: d.get('motivo') || null }); mensaje('Motivo guardado'); },
  });
}

/** Volver: las pestañas del mismo entreno no cuentan como pantalla anterior. */
function atras() {
  const rastro = history.state?.rastro ?? [], propia = r => r.ruta.startsWith(`entreno/${id}`);
  if (!rastro.length || !propia(rastro.at(-1))) return volver('entrenos', 'Entrenos');
  const o = rastro.findLast(r => !propia(r));
  return html`<a class="volver" href="#/${o?.ruta ?? 'entrenos'}">${icono('atras')}<span>${o?.titulo ?? 'Entrenos'}</span></a>`;
}

function carga(bs) {
  if (!bs.length) return '';
  const total = bs.reduce((t, b) => t + b.minutos * b.intensidad, 0), minutos = sumaMinutos(bs) || 1;
  const media = total / minutos, nivel = media >= 4 ? 'Alta' : media >= 3 ? 'Media' : 'Suave';
  const porCat = Object.keys(CATEGORIAS).map(k => [k, sumaMinutos(bs.filter(b => b.categoria === k))]).filter(([, m]) => m);
  return html`<section class="panel"><header class="titulo-seccion"><h2>Carga</h2><span>${nivel} · ${total} UA</span></header>
    <ul class="en-leyenda">${porCat.map(([k, m]) => html`<li><i class="en-punto" style="--c:${CATEGORIAS[k][1]}"></i><span>${CATEGORIAS[k][0]}</span><b>${m} min</b><small>${Math.round(m / minutos * 100)}%</small></li>`)}</ul>
    <p class="panel-pie">Minutos por intensidad (1 a 5) de cada ejercicio.</p></section>`;
}

function resumen(e, bs, lugarTexto) {
  const lista = asistentes(e), vienen = lista.filter(a => a.estado === 'VIENE').length;
  const colocados = new Set(bs.flatMap(b => b.jugadores ?? [])).size;
  return html`<div class="en-resumen"><div><strong>${sumaMinutos(bs)}<small>/${e.duracion}</small></strong><small>minutos</small></div><div><strong>${bs.length}</strong><small>ejercicios</small></div><div><strong>${vienen}</strong><small>vienen</small></div></div>
    ${(e.objetivo || lugarTexto.length > 0) && html`<section class="panel">${e.objetivo && html`<h2>Objetivo</h2><p>${e.objetivo}</p>`}${lugarTexto.length > 0 && html`<p class="en-datos">${lugarTexto.map(t => html`<span>${t}</span>`)}</p>`}</section>`}
    ${bs.length > 0 && html`<p class="nota">${colocados ? `${plural(colocados, 'jugador', 'jugadores')} colocados en la pizarra de algún ejercicio.` : 'Aún no hay jugadores colocados en las pizarras.'}</p>`}`;
}

function valoracion(e) {
  if (finDe(e) > Date.now() || e.cancelado) return '';
  return html`<section class="panel en-valoracion"><header class="titulo-seccion"><h2>Cómo fue</h2>${estado.esEditor && html`<button type="button" class="boton mini" data-accion="valorar">${e.valoracion ? 'Cambiar' : 'Valorar'}</button>`}</header>
    ${e.valoracion ? html`<p class="en-estrellas fijas" aria-label="${plural(e.valoracion, 'estrella')} de 5">${[1, 2, 3, 4, 5].map(n => html`<span class="${n <= e.valoracion && 'si'}">${ico('estrella')}</span>`)}</p>` : html`<p class="nota">Sin valorar todavía.</p>`}
    ${e.notas && html`<p class="en-notas">${e.notas}</p>`}</section>`;
}

/** Ordenar arrastrando el asa (o con las flechas del teclado). */
function montarOrden(el) {
  const ul = el.querySelector('.en-bloques');
  if (!ul) return;
  const aplicar = () => planificar(id, [...ul.children].map(li => bloquesDe(id).find(b => b.id === li.dataset.bloque)));
  ul.addEventListener('keydown', e => {
    const asa = e.target.closest('[data-asa]'), li = asa?.closest('li');
    if (!li || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const otro = e.key === 'ArrowUp' ? li.previousElementSibling : li.nextElementSibling;
    if (!otro) return;
    if (e.key === 'ArrowUp') otro.before(li); else otro.after(li);
    aplicar();
    requestAnimationFrame(() => el.querySelector(`[data-bloque="${li.dataset.bloque}"] [data-asa]`)?.focus());
  });
  ul.addEventListener('pointerdown', e => {
    const asa = e.target.closest('[data-asa]');
    if (!asa || e.button > 0) return;
    e.preventDefault();
    const li = asa.closest('li'), y0 = e.clientY, alto = li.getBoundingClientRect().height + 8;
    asa.setPointerCapture(e.pointerId);
    li.classList.add('moviendo');
    let desplazado = 0;
    const mueve = ev => {
      const dy = ev.clientY - y0 - desplazado * alto;
      li.style.translate = `0 ${dy}px`;
      const otro = dy > alto / 2 ? li.nextElementSibling : dy < -alto / 2 ? li.previousElementSibling : null;
      if (otro) {
        if (dy > 0) otro.after(li); else otro.before(li);
        desplazado += dy > 0 ? 1 : -1;
        li.style.translate = `0 ${ev.clientY - y0 - desplazado * alto}px`;
        navigator.vibrate?.(8);
      }
    };
    const fin = () => {
      asa.removeEventListener('pointermove', mueve);
      li.classList.remove('moviendo');
      li.style.translate = '';
      if (desplazado) aplicar();
    };
    asa.addEventListener('pointermove', mueve);
    asa.addEventListener('lostpointercapture', fin, { once: true });
  });
}

export default {
  seccion: 'entrenos',
  // Plan, asistencia y resumen en pestañas, como el resto de secciones. En ordenador salen a la vez y no hacen falta.
  pestanas: ([e]) => amplia() ? null : [[`entreno/${e}`, 'Plan'], [`entreno/${e}/asistencia`, 'Asistencia'], [`entreno/${e}/resumen`, 'Resumen']],
  titulo: () => entreno(id)?.titulo ?? 'Entreno',
  alEntrar([e, p]) { if (e !== id) { pidiendo = false; modo = 'viene'; } id = e; pestana = p ?? null; },
  desmontar: () => { vaciarCola(); },
  pintar() {
    cargar();
    if (!puedeVer()) return vacio('Solo para gestores', 'Entra con tu usuario para preparar los entrenos.');
    const e = entreno(id);
    if (!e) return datos.cargado ? html`${volver('entrenos', 'Entrenos')}${vacio('Entreno no encontrado', 'Puede que se haya eliminado.')}` : html`<div class="cargando"><i></i><i></i></div>`;
    const bs = bloquesDe(id), quien = rotulos();
    if (!pidiendo && bs.some(b => !b.tablero)) { pidiendo = true; traerTableros(id).catch(err => mensaje(err.message, { error: true })); }
    const lugarTexto = [e.lugar, respectoPartido(e.fecha)].filter(Boolean);
    const arriba = atras();
    // En Asistencia y Resumen basta una cabecera corta: el cartel grande es del plan.
    const corta = html`<header class="en-titulo ${e.cancelado && 'cancelado'}"><small>${diaLargo(e.fecha)} · ${hora(e.fecha)} – ${hhmm(finDe(e))}</small><h1>${e.titulo}</h1></header>`;
    if (pestana === 'asistencia' && !amplia()) return html`${arriba}${corta}${asistencia(e, bs)}`;
    if (pestana === 'resumen' && !amplia()) return html`${arriba}${corta}${resumen(e, bs, lugarTexto)}${carga(bs)}${valoracion(e)}`;
    return html`
      ${arriba}
      <article class="en-cabeza ${e.cancelado && 'cancelado'}">
        <span class="cartel-arriba"><span>${diaLargo(e.fecha)}</span><span>${hora(e.fecha)} – ${hhmm(finDe(e))}</span></span>
        <h1>${e.titulo}</h1>
        ${e.objetivo && html`<p class="en-objetivo">${e.objetivo}</p>`}
        ${lugarTexto.length > 0 && html`<p class="en-datos">${lugarTexto.map(t => html`<span>${t}</span>`)}</p>`}
        ${e.cancelado && html`<p class="etiqueta mal">Suspendido</p>`}
        <div class="en-acciones">${!e.cancelado && bs.length > 0 && html`<a class="boton principal" href="#/entreno/${id}/directo">${ico('play')}Al campo</a>`}
          ${estado.esEditor && html`<button type="button" class="en-accion" data-accion="editar" aria-label="Editar el entreno" title="Editar">${icono('editar')}</button>`}
          <button type="button" class="en-accion" data-accion="hoja" aria-label="Hoja del entreno en PDF" title="PDF">${ico('pdf')}</button>
          ${estado.esEditor && html`<button type="button" class="en-accion" data-accion="copiar" aria-label="Repetir este entreno otro día" title="Repetir">${ico('copiar')}</button>`}</div>
      </article>
      ${lineaTiempo(deEntreno(e), 'suelta')}
      ${cuadre(e, bs)}
      <section><header class="titulo-seccion"><h2>Ejercicios</h2><span>${bs.length || ''}</span></header>
        ${bs.length ? html`<ol class="en-bloques">${conHora(e, bs).map(([b, t], i) => filaBloque(b, t, i, quien))}</ol>` : html`<p class="nota">Todavía no hay ejercicios.</p>`}
        ${estado.esEditor && html`<button type="button" class="boton ancho en-anadir" data-accion="anadir">${icono('mas')}Añadir ejercicio</button>`}</section>
      ${amplia() && html`<aside class="en-lateral">${asistencia(e, bs)}${carga(bs)}${valoracion(e)}</aside>`}`;
  },
  montar: montarOrden,
  acciones: {
    minutos(b) {
      const bs = bloquesDe(id), x = bs.find(y => y.id === b.dataset.id), d = Number(b.dataset.valor);
      // De 5 en 5, pero desde un valor suelto primero se redondea (13 → 15 o 10).
      const m = d > 0 ? Math.floor(x.minutos / 5) * 5 + 5 : Math.ceil(x.minutos / 5) * 5 - 5;
      planificar(id, bs.map(y => (y === x ? { ...y, minutos: Math.min(120, Math.max(1, m)) } : y)));
    },
    cuadrar() {
      const e = entreno(id), bs = bloquesDe(id), m = cuadrar(bs.map(b => b.minutos), e.duracion);
      planificar(id, bs.map((b, i) => ({ ...b, minutos: m[i] })));
      mensaje(`Minutos ajustados a ${e.duracion}`);
    },
    'modo-asistencia'(b) { modo = b.dataset.valor; return 'repintar'; },
    async meter(b) { await marcar(id, b.dataset.id, 'VIENE'); },
    async asistencia(b) {
      const a = asistentes(entreno(id)).find(x => x.jugador.id === b.dataset.id), nuevo = siguiente(a);
      if (modo === 'tarde') { contarMulta(await marcar(id, a.jugador.id, 'VIENE', { tarde: !a.tarde }), a.jugador); return; }
      if (modo === 'motivo') { formMotivo(a); return; }
      b.classList.replace(a.estado, nuevo); // se ve al momento
      b.querySelector('small').innerHTML = situacion({ ...a, estado: nuevo, razon: nuevo === 'VIENE' ? null : a.motivo, tarde: false, marcado: true }).toString();
      contarMulta(await marcar(id, b.dataset.id, nuevo), a.jugador);
    },
    async 'repartir-todo'() {
      const e = entreno(id), lista = disponibles(e);
      let n = 0;
      for (const b of bloquesDe(id)) {
        const tab = tableroDe(b);
        if (!tab.piezas.some(p => p.t === 'j' && !p.j) || !sinSitio(tab, lista).length) continue;
        if (repartir(tab, lista)) { await guardar('entrenamiento_ejercicios', { id: b.id, tablero: tab }); n++; }
      }
      mensaje(n ? `Jugadores repartidos en ${plural(n, 'ejercicio')}` : 'No quedaban fichas libres');
    },
    editar: () => formulario('formEntreno', entreno(id)),
    copiar: () => formulario('formCopiar', entreno(id)),
    anadir: () => formulario('elegirEjercicios', id),
    valorar: () => formulario('formValoracion', entreno(id)),
    async hoja() {
      await traerTableros(id);
      const { hojaEntreno } = await import('../entrenos/hoja.js');
      await hojaEntreno(entreno(id));
    },
    async quitar(b) {
      if (!await confirmar({ titulo: 'Quitar ejercicio', texto: 'Se quita de este entreno con su pizarra.', boton: 'Quitar' })) return;
      await eliminar('entrenamiento_ejercicios', b.dataset.id);
    },
  },
};
