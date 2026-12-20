// Hojas de la sección de entrenamientos: alta y edición de sesiones, elegir ejercicios,
// detalles de un ejercicio y valoración.
import { estado } from '../datos.js';
import { proximo, partidosTemporada, porFecha as porFechaPartido } from '../calculos.js';
import { html, hoja, mensaje, confirmar, aFecha, diaISO, paraCampo, diaLargo, hora, plural, sinTildes } from '../ui.js';
import { nombreEquipo } from '../vistas/comunes.js';
import { ENTRENOS, CATEGORIAS, INTENSIDAD, CATALOGO, SESIONES, montarSesion } from './catalogo.js';
import { dibujar, sanear } from './campo.js';
import { datos, crearEntreno, copiarEntreno, guardar, eliminar, anadir, porFecha } from './datos.js';
import { ico } from './iconos.js';
import { campoFecha, montarFechas } from '../fecha.js';

const campo = (texto, control, clase = '') => html`<label class="campo ${clase}"><span>${texto}</span>${control}</label>`;
const texto = v => v?.trim() || null;
const DURACIONES = ENTRENOS.duraciones;

// ---- Relación con los partidos ------------------------------------------------------
/** Partido más cercano antes y después de una fecha. */
export function alrededor(fecha) {
  const t = aFecha(fecha).getTime(), ps = estado.partidos.filter(p => p.estado !== 'APLAZADO').sort(porFechaPartido);
  return { antes: ps.filter(p => aFecha(p.fecha) < t).at(-1), despues: ps.find(p => aFecha(p.fecha) >= t) };
}
const dias = (a, b) => Math.round((aFecha(diaISO(aFecha(b))) - aFecha(diaISO(aFecha(a)))) / 864e5);
/** "A 3 días del Rayo" / "Día después del Moscardó". */
export function respectoPartido(fecha) {
  const { antes, despues } = alrededor(fecha);
  const d = despues && dias(fecha, despues.fecha), a = antes && dias(antes.fecha, fecha);
  if (d === 0) return `Día de partido: ${nombreEquipo(despues.rival)}`;
  if (a === 1 && !(d <= 2)) return `Día después de ${nombreEquipo(antes.rival)}`;
  if (d) return `A ${plural(d, 'día')} de ${nombreEquipo(despues.rival)}`;
  return '';
}
/** Días señalados en el calendario: partidos de la temporada y otros entrenos. */
function marcasCalendario(menos) {
  const m = {};
  for (const e of datos.entrenamientos) if (e.id !== menos && !e.cancelado) m[diaISO(aFecha(e.fecha))] = `Ya hay entreno a las ${hora(e.fecha)}`;
  for (const p of partidosTemporada(estado)) if (p.fecha) m[diaISO(aFecha(p.fecha))] = `Partido: ${nombreEquipo(p.rival)}`;
  return m;
}
/** Tipo de sesión que encaja con el calendario. */
function sugerido(fecha) {
  const { antes, despues } = alrededor(fecha);
  const d = despues ? dias(fecha, despues.fecha) : 9, a = antes ? dias(antes.fecha, fecha) : 9;
  if (a <= 1 && d > 2) return 'recuperacion';
  return d <= 1 ? 'previa' : d === 2 ? 'tactica' : 'intensidad';
}
/** Fecha propuesta para un entreno nuevo: el día pedido, o mañana, a la hora del último. */
function fechaPropuesta(dia) {
  const ultimo = [...datos.entrenamientos].sort(porFecha).at(-1);
  const h = ultimo ? hora(ultimo.fecha) : ENTRENOS.hora;
  let d = dia ?? diaISO(new Date(Date.now() + 864e5));
  if (!dia && proximo(partidosTemporada(estado))?.fecha && diaISO(aFecha(proximo(partidosTemporada(estado)).fecha)) === d) d = diaISO(new Date(Date.now() + 2 * 864e5));
  return `${d}T${h}`;
}

// ---- Entreno ------------------------------------------------------------------------
export function formEntreno(e, { dia } = {}) {
  const nuevo = !e;
  const ultimo = [...datos.entrenamientos].sort(porFecha).at(-1);
  const ini = e ?? { fecha: fechaPropuesta(dia), duracion: ultimo?.duracion ?? ENTRENOS.duracion, lugar: ultimo?.lugar ?? ENTRENOS.lugar };
  const fechaIni = e ? paraCampo(e.fecha) : ini.fecha;
  let tipo = nuevo ? sugerido(fechaIni) : null;
  hoja({
    titulo: nuevo ? 'Nuevo entreno' : 'Editar entreno',
    boton: nuevo ? 'Crear entreno' : 'Guardar',
    extra: e && html`<button type="button" class="boton discreto-peligro" data-borrar>Eliminar</button>`,
    cuerpo: html`
      ${campoFecha({ nombre: 'fecha', etiqueta: 'Fecha y hora', valor: fechaIni, hora: true, marcas: marcasCalendario(e?.id) })}
      <p class="en-contexto" data-contexto>${respectoPartido(fechaIni)}</p>
      <fieldset class="campo"><legend>Duración</legend>
        <div class="en-duracion"><div class="segmentos" role="group" aria-label="Duraciones habituales">${DURACIONES.map(m => html`<button type="button" data-min="${m}" aria-pressed="${String(m === ini.duracion)}">${m}</button>`)}</div>
          <label class="en-minutos"><input name="duracion" type="number" inputmode="numeric" min="15" max="240" step="5" required value="${ini.duracion}" aria-label="Minutos"><span>min</span></label></div></fieldset>
      ${nuevo && html`<fieldset class="campo"><legend>Plan</legend><div class="en-tipos">${Object.entries(SESIONES).map(([k, s]) => html`<label><input type="radio" name="tipo" value="${k}" ${k === tipo && 'checked'}><span><strong>${s.texto}</strong><small>${s.plan.length ? plural(s.plan.length, 'ejercicio') : 'Vacío'}</small></span></label>`)}</div>
        <p class="en-ayuda" data-ayuda></p></fieldset>`}
      ${campo('Título', html`<input name="titulo" maxlength="80" autocomplete="off" placeholder="${nuevo ? SESIONES[tipo].titulo : ''}" value="${e?.titulo}">`)}
      ${campo('Objetivo', html`<textarea name="objetivo" rows="2" maxlength="500" placeholder="Qué se quiere trabajar">${e?.objetivo ?? ''}</textarea>`)}
      ${campo('Lugar', html`<input name="lugar" maxlength="120" autocomplete="off" placeholder="Campo de entrenamiento" value="${ini.lugar}">`)}
      ${e && html`<label class="interruptor"><span>Suspendido</span><input type="checkbox" role="switch" name="cancelado" ${e.cancelado && 'checked'}></label>`}`,
    alMontar(form, { cerrar }) {
      montarFechas(form);
      const minutos = form.elements.duracion, ayuda = form.querySelector('[data-ayuda]');
      const ver = () => {
        form.querySelectorAll('[data-min]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.min) === Number(minutos.value))));
        if (!ayuda) return;
        const plan = montarSesion(tipo, Number(minutos.value) || 90);
        ayuda.textContent = SESIONES[tipo].plan.length ? plan.map(x => `${x.nombre} ${x.minutos}′`).join(' · ') : 'Sin ejercicios: los añades tú.';
        form.elements.titulo.placeholder = SESIONES[tipo].titulo;
      };
      form.addEventListener('click', ev => { const b = ev.target.closest('[data-min]'); if (b) { minutos.value = b.dataset.min; ver(); } });
      minutos.addEventListener('input', ver);
      form.addEventListener('change', ev => {
        if (ev.target.name === 'tipo') { tipo = ev.target.value; ver(); }
        if (ev.target.name === 'fecha') form.querySelector('[data-contexto]').textContent = respectoPartido(ev.target.value);
      });
      ver();
      form.querySelector('[data-borrar]')?.addEventListener('click', async () => {
        if (!await confirmar({ titulo: 'Eliminar entreno', texto: 'Se borran sus ejercicios, las pizarras y la asistencia. No se puede deshacer.', boton: 'Eliminar' })) return;
        try { await eliminar('entrenamientos', e.id); cerrar(); mensaje('Entreno eliminado'); location.hash = '#/entrenos'; }
        catch (err) { mensaje(err.message, { error: true }); }
      });
    },
    async alEnviar(d) {
      const duracion = Number(d.get('duracion'));
      if (!d.get('fecha')) throw new Error('Pon la fecha y la hora.');
      if (!(duracion >= 15 && duracion <= 240)) throw new Error('La duración va de 15 a 240 minutos.');
      const campos = {
        fecha: aFecha(d.get('fecha')).toISOString(), duracion, lugar: texto(d.get('lugar')), objetivo: texto(d.get('objetivo')),
        titulo: texto(d.get('titulo')) ?? (nuevo ? SESIONES[tipo].titulo : e.titulo),
      };
      if (nuevo) {
        if (!campos.objetivo && SESIONES[tipo].objetivo) campos.objetivo = SESIONES[tipo].objetivo;
        const fila = await crearEntreno(campos, montarSesion(tipo, duracion));
        mensaje('Entreno creado');
        location.hash = `#/entreno/${fila.id}`;
      } else {
        await guardar('entrenamientos', { id: e.id, ...campos, cancelado: d.has('cancelado') });
        mensaje('Entreno actualizado');
      }
    },
  });
}

export function formCopiar(e) {
  hoja({
    titulo: 'Repetir entreno', boton: 'Crear copia',
    cuerpo: html`<p>Mismos ejercicios, minutos y pizarras, con los jugadores que tenían. La asistencia empieza de cero.</p>
      ${campoFecha({ nombre: 'fecha', etiqueta: 'Nueva fecha', valor: `${diaISO(new Date(aFecha(e.fecha).getTime() + 7 * 864e5))}T${hora(e.fecha)}`, hora: true, marcas: marcasCalendario() })}`,
    alMontar: form => montarFechas(form),
    async alEnviar(d) {
      if (!d.get('fecha')) throw new Error('Pon la fecha y la hora.');
      const fila = await copiarEntreno(e, { fecha: aFecha(d.get('fecha')).toISOString() });
      mensaje('Entreno copiado');
      location.hash = `#/entreno/${fila.id}`;
    },
  });
}

// ---- Elegir ejercicios -----------------------------------------------------------------
const miniatura = tab => html([dibujar(sanear(tab), 0, { clase: 'mini' })]);
export function elegirEjercicios(entrenoId) {
  const elegidos = new Map();
  let filtro = '', categoria = '';
  const lista = () => [...datos.ejercicios.map(x => ({ ...x, propio: true })), ...CATALOGO]
    .filter(x => (!categoria || x.categoria === categoria) && (!filtro || sinTildes(`${x.nombre} ${x.descripcion ?? ''}`).includes(sinTildes(filtro))));
  const tarjetas = () => html`${lista().map(x => html`<li><button type="button" class="en-elegible" data-id="${x.id}" aria-pressed="${String(elegidos.has(x.id))}">
      <span class="en-mini">${miniatura(x.tablero)}</span><span class="cuerpo"><strong>${x.nombre}</strong><small><i class="en-punto" style="--c:${CATEGORIAS[x.categoria]?.[1]}"></i>${CATEGORIAS[x.categoria]?.[0]} · ${x.minutos} min${x.propio ? ' · tuyo' : ''}</small></span>
      <span class="en-check">${ico('lleno')}</span></button></li>`)}`;
  hoja({
    titulo: 'Añadir ejercicios', boton: 'Añadir',
    cuerpo: html`<div class="buscador" role="search"><input type="search" data-buscar placeholder="Buscar ejercicio" aria-label="Buscar ejercicio" autocomplete="off" enterkeyhint="search"></div>
      <div class="fichas en-cats" role="group" aria-label="Categoría"><button type="button" data-cat="" aria-pressed="true">Todos</button>${Object.entries(CATEGORIAS).map(([k, [t]]) => html`<button type="button" data-cat="${k}" aria-pressed="false">${t}</button>`)}</div>
      <ul class="en-elegibles" data-lista>${tarjetas()}</ul>`,
    alMontar(form) {
      const ul = form.querySelector('[data-lista]'), boton = form.closest('dialog').querySelector('[data-enviar]');
      const contar = () => { boton.textContent = elegidos.size ? `Añadir ${elegidos.size}` : 'Añadir'; boton.disabled = !elegidos.size; };
      const pintar = () => { ul.innerHTML = tarjetas(); };
      contar();
      form.querySelector('[data-buscar]').addEventListener('input', ev => { filtro = ev.target.value; pintar(); });
      form.addEventListener('click', ev => {
        const c = ev.target.closest('[data-cat]');
        if (c) { categoria = c.dataset.cat; form.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b === c))); pintar(); return; }
        const b = ev.target.closest('[data-id]');
        if (!b) return;
        const x = lista().find(y => y.id === b.dataset.id);
        if (elegidos.has(x.id)) elegidos.delete(x.id); else elegidos.set(x.id, x);
        b.setAttribute('aria-pressed', String(elegidos.has(x.id)));
        contar();
      });
    },
    async alEnviar() {
      if (!elegidos.size) throw new Error('Elige al menos un ejercicio.');
      await anadir(entrenoId, [...elegidos.values()].map(x => ({ ...x, ejercicio_id: x.propio ? x.id : null })));
      mensaje(`${plural(elegidos.size, 'ejercicio añadido', 'ejercicios añadidos')}`);
    },
  });
}

// ---- Detalles de un ejercicio ---------------------------------------------------------
/** Devuelve los datos nuevos o null si se cierra sin aceptar. */
export function formDetalles(meta, boton = 'Aceptar') {
  return new Promise(resolver => {
    let nuevo = null;
    hoja({
      titulo: 'Ejercicio', boton,
      cuerpo: html`${campo('Nombre', html`<input name="nombre" required maxlength="80" autocomplete="off" value="${meta.nombre}">`)}
        ${campo('Categoría', html`<select name="categoria">${Object.entries(CATEGORIAS).map(([k, [t]]) => html`<option value="${k}" ${k === meta.categoria && 'selected'}>${t}</option>`)}</select>`)}
        <div class="fila-campos">${campo('Minutos', html`<input name="minutos" type="number" inputmode="numeric" min="1" max="120" required value="${meta.minutos}">`)}
          ${campo('Intensidad', html`<select name="intensidad">${INTENSIDAD.slice(1).map((t, i) => html`<option value="${i + 1}" ${i + 1 === meta.intensidad && 'selected'}>${i + 1} · ${t}</option>`)}</select>`)}</div>
        ${campo('Explicación, consignas y variantes', html`<textarea name="descripcion" rows="6" maxlength="2000">${meta.descripcion}</textarea>`)}`,
      alEnviar(d) {
        const nombre = texto(d.get('nombre')), minutos = Number(d.get('minutos'));
        if (!nombre) throw new Error('Ponle un nombre.');
        if (!(minutos >= 1 && minutos <= 120)) throw new Error('Los minutos van de 1 a 120.');
        nuevo = { nombre, categoria: d.get('categoria'), minutos, intensidad: Number(d.get('intensidad')), descripcion: d.get('descripcion').trim() };
      },
    }).addEventListener('close', () => resolver(nuevo));
  });
}

// ---- Valoración ----------------------------------------------------------------------------
export function formValoracion(e) {
  hoja({
    titulo: '¿Cómo fue?', boton: 'Guardar',
    cuerpo: html`<fieldset class="campo"><legend>${diaLargo(e.fecha)} · ${e.titulo}</legend><div class="en-estrellas">${[1, 2, 3, 4, 5].map(n => html`<label><input type="radio" name="valoracion" value="${n}" ${e.valoracion === n && 'checked'} aria-label="${plural(n, 'estrella')}">${ico('estrella')}</label>`)}</div></fieldset>
      ${campo('Notas', html`<textarea name="notas" rows="5" maxlength="2000" placeholder="Qué salió bien, qué corregir, quién destacó…">${e.notas ?? ''}</textarea>`)}`,
    async alEnviar(d) {
      await guardar('entrenamientos', { id: e.id, valoracion: Number(d.get('valoracion')) || null, notas: texto(d.get('notas')) });
      mensaje('Valoración guardada');
    },
  });
}
