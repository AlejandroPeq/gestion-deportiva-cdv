// Formularios de los eventos (solo gestores) y compartir. Se cargan cuando se usan.
import { estado, guardar, eliminar, refrescar, fijarOpcion, hayTabla, jugador, guardarInvitado, quitarInvitado, guardarRespuesta, guardarAcompanante } from '../datos.js';
import { html, icono, hoja, confirmar, mensaje, alias, avatar, aFecha, diaISO, diaLargo, hora, plural, paraCampo, sinTildes } from '../ui.js';
import { campoFecha, montarFechas, fijarFecha } from '../fecha.js';
import { TIPOS, CARGOS, GRUPOS, LIMITE, tipoDe } from '../eventos.js';
import * as ev from './calculos.js';

const campo = (texto, control, nota = '') => html`<label class="campo"><span>${texto}</span>${control}${nota && html`<small class="ev-nota">${nota}</small>`}</label>`;
const interruptor = (nombre, texto, activo) => html`<label class="interruptor"><span>${texto}</span><input type="checkbox" role="switch" name="${nombre}" ${activo && 'checked'}></label>`;
const radios = (nombre, texto, lista, actual) => html`<fieldset class="campo"><legend>${texto}</legend><div class="segmentos">${lista.map(([v, t]) =>
  html`<label><input type="radio" name="${nombre}" value="${v}" ${v === actual && 'checked'}><span>${t}</span></label>`)}</div></fieldset>`;
const texto = v => v?.trim() || null;
/** Importe escrito con coma o con punto. */
function dinero(v, nombre) {
  if (!v?.trim()) return null;
  const n = Number(v.trim().replace(/\s|€/g, '').replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 9999) throw new Error(`${nombre}: escribe solo el importe, por ejemplo 27,50.`);
  return Math.round(n * 100) / 100;
}
const importe = (nombre, valor, ejemplo = '') => html`<input name="${nombre}" inputmode="decimal" autocomplete="off" maxlength="9" placeholder="${ejemplo}" value="${valor == null ? '' : String(valor).replace('.', ',')}">`;
const aIso = v => new Date(v).toISOString();
const DIRECCION = 'Dirección, coordenadas o enlace de Compartir de Google Maps';
/** Un enlace que no sea https no abriría nada. */
function direccion(v) {
  const t = texto(v);
  if (t && /^[a-z]+:/i.test(t) && !/^https:\/\//i.test(t)) throw new Error('El enlace del sitio tiene que empezar por https://');
  return t;
}
/** Partidos en el calendario, para no poner una cena la noche antes. */
const marcas = () => Object.fromEntries(estado.partidos.filter(p => p.estado === 'PROGRAMADO').map(p => [diaISO(aFecha(p.fecha)), 'Hay partido ese día']));

// ---- Evento -------------------------------------------------------------------------
export function formEvento(e) {
  const nuevo = !e, dias = e ? ev.opciones(e.id, 'FECHA') : [], votando = e && ev.enVotacion(e.id, 'FECHA');
  const conHora = (n, h) => { const d = new Date(); d.setDate(d.getDate() + n); return `${diaISO(d)}T${h}`; };
  const fecha = (nombre, valor, etiqueta) => campoFecha({ nombre, etiqueta, valor, hora: true, desde: 8, marcas: marcas(), min: nuevo ? diaISO() : '' });
  const filaDia = (id, valor) => html`<div class="ev-dia-fila" data-dia-id="${id ?? ''}">${fecha('dia', valor, 'Día propuesto')}<button type="button" class="boton-icono" data-quitar-dia aria-label="Quitar este día">${icono('cerrar')}</button></div>`;
  const inicial = e?.fecha ? paraCampo(e.fecha) : conHora(14, TIPOS[e?.tipo ?? 'CENA']?.hora ?? '21:00');
  const libre = ev.boteLibre(e);
  let formulario;
  hoja({
    titulo: nuevo ? 'Nuevo evento' : 'Editar evento', boton: nuevo ? 'Crear borrador' : 'Guardar',
    extra: e && html`<button type="button" class="boton discreto-peligro" data-eliminar>Eliminar</button>`,
    cuerpo: html`
      <fieldset class="campo"><legend>¿Qué es?</legend><div class="ev-tipos">${Object.entries(TIPOS).map(([k, t]) =>
        html`<label><input type="radio" name="tipo" value="${k}" ${k === (e?.tipo ?? 'CENA') && 'checked'}><span>${icono(t.icono)}${t.texto}</span></label>`)}</div></fieldset>
      ${campo('Nombre', html`<input name="titulo" required maxlength="80" autocomplete="off" placeholder="${TIPOS.CENA?.titulo ?? ''}" value="${e?.titulo}">`)}
      ${radios('modo', '¿Cuándo?', [['fija', 'Fecha fija'], ['votar', 'Que voten el día']], votando ? 'votar' : 'fija')}
      <div data-modo="fija">${fecha('fecha', inicial, 'Día y hora')}</div>
      <div data-modo="votar" class="ev-dias"><div data-dias>${(votando ? dias.map(o => filaDia(o.id, paraCampo(o.fecha))) : [filaDia(null, inicial), filaDia(null, '')])}</div>
        <button type="button" class="boton ancho" data-otro-dia>${icono('mas')}Otro día</button></div>
      ${campo('Sitio', html`<input name="lugar" maxlength="120" autocomplete="off" placeholder="Nombre del restaurante o del lugar" value="${e?.lugar}">`)}
      ${campo('Cómo llegar', html`<input name="direccion" maxlength="500" autocomplete="off" placeholder="Calle, número y ciudad" value="${e?.direccion}">`, `${DIRECCION}. Con esto sale el botón de la ruta. Si cada menú es de un sitio distinto, ponlo en cada menú.`)}
      <div class="fila-campos">${campo('Precio por persona', importe('precio', e?.precio, 'Si no hay menús'))}${campo('Pone el bote', importe('bote', Number(e?.bote) || null, '0'))}</div>
      <p class="ev-nota">${libre > 0 ? `En multas cobradas esta temporada quedan ${ev.euros(libre)}. Lo que ponga el bote se descuenta a partes iguales.` : 'Lo que ponga el bote de multas se descuenta a partes iguales.'}</p>
      ${campo('Acompañantes por jugador', html`<select name="acompanantes_max">${[0, 1, 2, 3, 4, 5].map(n => html`<option value="${n}" ${n === (e?.acompanantes_max ?? 0) && 'selected'}>${n ? `Hasta ${n}` : 'Solo el equipo'}</option>`)}</select>`)}
      ${interruptor('con_limite', 'Fecha límite para responder y votar', nuevo || !!e?.limite)}
      <div data-limite>${campoFecha({ nombre: 'limite', etiqueta: 'Hasta cuándo', valor: e?.limite ? paraCampo(e.limite) : '', hora: true, desde: 8 })}</div>
      ${campo('Detalles', html`<textarea name="descripcion" maxlength="1000" placeholder="Lo que haya que saber: qué llevar, dónde quedar, cómo se paga…">${e?.descripcion}</textarea>`)}
      ${e?.publicado_at && interruptor('cancelado', 'Evento cancelado', e.cancelado)}`,
    alMontar(form, { cerrar, fallo }) {
      formulario = form;
      montarFechas(form);
      const x = form.elements;
      let limiteTocado = !!e?.limite;
      const primera = () => (x.modo.value === 'fija' ? x.fecha.value : [...form.querySelectorAll('[data-dias] input[name=dia]')].map(i => i.value).filter(Boolean).sort()[0]);
      const proponer = () => {
        if (limiteTocado || !primera()) return;
        const d = aFecha(primera()); d.setDate(d.getDate() - LIMITE.dias);
        const v = `${diaISO(d)}T${LIMITE.hora}`;
        // Muy justo: se deja hasta la hora del evento.
        fijarFecha(x.limite, aFecha(v) > new Date() ? v : primera());
      };
      const ver = () => {
        form.querySelectorAll('[data-modo]').forEach(d => { d.hidden = d.dataset.modo !== x.modo.value; });
        form.querySelector('[data-limite]').hidden = !x.con_limite.checked;
        x.titulo.placeholder = TIPOS[x.tipo.value]?.titulo ?? '';
      };
      form.addEventListener('change', c => {
        if (c.target.name === 'limite') limiteTocado = true;
        // Al cambiar de comida a cena, se propone su hora si aún no se ha tocado.
        if (c.target.name === 'tipo' && nuevo && !form.dataset.hora) {
          const h = TIPOS[x.tipo.value].hora;
          if (x.fecha.value) fijarFecha(x.fecha, `${x.fecha.value.slice(0, 10)}T${h}`);
          form.querySelectorAll('[data-dias] input[name=dia]').forEach(i => { if (i.value) fijarFecha(i, `${i.value.slice(0, 10)}T${h}`); });
        }
        if (['fecha', 'dia'].includes(c.target.name)) form.dataset.hora = '1';
        ver(); proponer();
      });
      form.querySelector('[data-otro-dia]').addEventListener('click', () => {
        const caja = form.querySelector('[data-dias]'), ultima = [...caja.querySelectorAll('input[name=dia]')].map(i => i.value).filter(Boolean).sort().at(-1);
        let valor = '';
        if (ultima) { const d = aFecha(ultima); d.setDate(d.getDate() + 1); valor = `${diaISO(d)}T${ultima.slice(11, 16)}`; }
        caja.insertAdjacentHTML('beforeend', html`${filaDia(null, valor)}`);
        montarFechas(caja);
      });
      form.querySelector('[data-dias]').addEventListener('click', c => {
        if (!c.target.closest('[data-quitar-dia]')) return;
        if (form.querySelectorAll('.ev-dia-fila').length <= 2) return fallo('Para votar hacen falta al menos dos días.');
        c.target.closest('.ev-dia-fila').remove();
      });
      form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
        if (!await confirmar({ titulo: 'Eliminar evento', boton: 'Eliminar', texto: 'Se borrarán también sus menús, los votos y las respuestas, y no se puede deshacer. Si al final no se hace, es mejor marcarlo como cancelado: así se avisa al equipo.' })) return;
        try { await eliminar('eventos', e.id); cerrar(); location.hash = '#/eventos'; mensaje('Evento eliminado'); refrescar(); } catch (err) { fallo(err.message); }
      });
      ver(); proponer();
    },
    async alEnviar(d) {
      const form = formulario, votar = d.get('modo') === 'votar';
      const titulo = texto(d.get('titulo'));
      if (!titulo) throw new Error('Ponle un nombre.');
      const filas = [...form.querySelectorAll('.ev-dia-fila')].map(f => ({ id: f.dataset.diaId, valor: f.querySelector('input').value })).filter(f => f.valor);
      if (votar && new Set(filas.map(f => f.valor)).size < 2) throw new Error('Para votar hacen falta al menos dos días distintos.');
      if (!votar && !d.get('fecha')) throw new Error('Elige el día y la hora.');
      const limite = d.has('con_limite') ? d.get('limite') : '';
      if (d.has('con_limite') && !limite) throw new Error('Elige hasta cuándo se puede responder.');
      const ultimo = votar ? filas.map(f => f.valor).sort().at(-1) : d.get('fecha');
      if (limite && limite > ultimo) throw new Error('La fecha límite tiene que ser anterior al evento.');
      const campos = {
        titulo, tipo: d.get('tipo'), fecha: votar ? null : aIso(d.get('fecha')), lugar: texto(d.get('lugar')), direccion: direccion(d.get('direccion')),
        precio: dinero(d.get('precio'), 'Precio'), bote: dinero(d.get('bote'), 'Bote') ?? 0, acompanantes_max: Number(d.get('acompanantes_max')),
        limite: limite ? aIso(limite) : null, descripcion: texto(d.get('descripcion')), ...(e?.publicado_at && { cancelado: d.has('cancelado') }),
      };
      // Volver a votar un día ya decidido.
      const fijada = dias.find(o => o.elegida);
      if (votar && fijada) await fijarOpcion(fijada, false);
      const fila = await guardar('eventos', { id: e?.id, ...campos });
      const primeraVez = !e;
      e = fila; // si falla algo después y se reintenta, no se crea dos veces
      const quedan = votar ? new Set(filas.map(f => f.id).filter(Boolean)) : new Set();
      // Con fecha fija, los días que se estaban votando sobran; si ya se había decidido, se conservan.
      if (votar || !fijada) for (const o of ev.opciones(e.id, 'FECHA')) if (!quedan.has(o.id)) await eliminar('evento_opciones', o.id);
      if (votar) {
        for (const f of filas) {
          const antes = estado.evento_opciones.find(o => o.id === f.id), cuando = aIso(f.valor);
          if (antes && aFecha(antes.fecha).getTime() === new Date(cuando).getTime()) continue;
          const nueva = await guardar('evento_opciones', { id: f.id || undefined, ...(!f.id && { evento_id: e.id, clase: 'FECHA' }), fecha: cuando });
          const caja = [...form.querySelectorAll('.ev-dia-fila')].find(c => !c.dataset.diaId && c.querySelector('input').value === f.valor);
          if (caja) caja.dataset.diaId = nueva.id;
        }
      }
      if (primeraVez) { location.hash = `#/evento/${e.id}`; mensaje('Borrador creado'); } else mensaje('Evento actualizado');
    },
  });
}

// ---- Menú o plan ------------------------------------------------------------------------
/** Títulos habituales de una carta: con cuál se quedan y si cada uno elige el suyo. */
const TITULOS = [
  [/^(entrantes?|entradas?|aperitivos?|para (compartir|picar)|al centro|picoteo)/, false], [/^primeros?( platos?)?/, true], [/^segundos?( platos?)?/, true],
  [/^(principal(es)?|platos? (principal(es)?|fuertes?))/, true], [/^postres?/, true], [/^(bebidas?|bodega|vinos?|incluye|incluido)/, false],
];
/** Lee un menú pegado de WhatsApp o de una web y lo reparte en grupos. Devuelve también el precio si aparece. */
function leerMenu(pegado) {
  const grupos = [];
  let precio = null, nombreMenu = '';
  const enFrase = x => (x === x.toUpperCase() ? x[0] + x.slice(1).toLowerCase() : x);
  for (const cruda of pegado.split(/\r?\n/)) {
    const m = cruda.match(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i);
    if (m) precio ??= m[1];
    let t = cruda.replace(/^[\s\-–—•·*_▪✓>]+|[\s*_]+$/g, '').replace(/^\d{1,2}[.)]\s+/, '').trim();
    // Una línea que solo dice el precio no es un plato.
    const resto = m && sinTildes(t.replace(m[0], '')).replace(/precio|menu|total|cubierto|por persona|persona|p\.?\s?p\b|iva|incluido|incl|inc|\d+\s*%/g, '').replace(/[^a-z]/g, '');
    if (!t || resto === '') continue;
    // «Menú de Navidad», en la primera línea, es el nombre.
    if (!grupos.length && !nombreMenu && /^menu\b/.test(sinTildes(t)) && !/:.+/.test(t)) { nombreMenu = enFrase(t.replace(/:$/, '').replace(m?.[0] ?? '', '').trim()).slice(0, 80); continue; }
    const limpio = sinTildes(t), titulo = TITULOS.find(([r]) => r.test(limpio));
    const [cabeza, ...cola] = t.split(':');
    // Es un título si lo parece y va solo en la línea, o si acaba en dos puntos.
    if ((titulo && (cola.length || t.split(/\s+/).length <= 4)) || /:$/.test(t)) {
      const nombre = enFrase(cabeza.replace(/\(.*\)|\s+a elegir.*$/gi, '').trim());
      grupos.push({ grupo: nombre.slice(0, 40), elegir: /elegir/.test(limpio) || (titulo?.[1] ?? false), platos: [] });
      t = cola.join(':').trim();
      if (!t) continue;
    }
    if (!grupos.length) grupos.push({ grupo: 'Menú', elegir: false, platos: [] });
    grupos.at(-1).platos.push(t.slice(0, 120));
  }
  return { grupos: grupos.filter(g => g.platos.length), precio, nombre: nombreMenu };
}

export function formPlan(e, o) {
  const mesa = tipoDe(e).mesa, nombre = mesa ? 'menú' : 'opción';
  let formulario;
  const grupo = g => html`<fieldset class="ev-grupo"><div class="ev-grupo-cabeza"><input data-grupo aria-label="Nombre del grupo" maxlength="40" value="${g.grupo}" placeholder="Grupo"><button type="button" class="boton-icono" data-quitar-grupo aria-label="Quitar ${g.grupo || 'grupo'}">${icono('cerrar')}</button></div>
    <div class="campo"><textarea data-platos aria-label="Platos, uno por línea" placeholder="${g.ejemplo ?? 'Un plato por línea'}">${(g.platos ?? []).join('\n')}</textarea></div>
    <label class="interruptor"><span>Cada uno elige el suyo</span><input type="checkbox" data-elegir ${g.elegir && 'checked'}></label></fieldset>`;
  hoja({
    titulo: o ? `Editar ${nombre}` : mesa ? 'Añadir menú' : 'Añadir opción', boton: 'Guardar',
    extra: o && html`<button type="button" class="boton discreto-peligro" data-eliminar>Eliminar</button>`,
    cuerpo: html`
      ${campo('Nombre', html`<input name="titulo" required maxlength="80" autocomplete="off" placeholder="${mesa ? 'Menú asador' : 'Karting'}" value="${o?.titulo}">`)}
      ${campo('Precio por persona', importe('precio', o?.precio, '30'))}
      ${mesa && html`<details class="ev-pegar"><summary>${icono('informe')}Pegar el menú entero${icono('abajo')}</summary><div class="campo"><textarea data-pegado aria-label="Menú completo" placeholder="Pégalo tal como te lo pasa el restaurante. Se separa solo en entrantes, principales, postres…"></textarea></div>
        <button type="button" class="boton ancho" data-repartir>Repartir en grupos</button></details>
        <div data-grupos class="ev-grupos">${(o ? o.platos : GRUPOS).map(grupo)}</div><button type="button" class="boton ancho" data-otro-grupo>${icono('mas')}Otro grupo</button>`}
      ${campo('Detalles', html`<textarea name="descripcion" maxlength="500" placeholder="${mesa ? 'Opciones sin gluten, copa incluida…' : 'En qué consiste y qué incluye'}">${o?.descripcion}</textarea>`)}
      ${campo('Sitio', html`<input name="lugar" maxlength="120" autocomplete="off" placeholder="${e.lugar || 'Solo si es distinto del sitio del evento'}" value="${o?.lugar}">`)}
      ${campo('Cómo llegar', html`<input name="direccion" maxlength="500" autocomplete="off" value="${o?.direccion}">`, DIRECCION)}`,
    alMontar(form, { cerrar, fallo }) {
      formulario = form;
      const caja = form.querySelector('[data-grupos]');
      form.querySelector('[data-otro-grupo]')?.addEventListener('click', () => { caja.insertAdjacentHTML('beforeend', html`${grupo({ grupo: '', elegir: false })}`); caja.lastElementChild.querySelector('input').focus(); });
      caja?.addEventListener('click', c => c.target.closest('[data-quitar-grupo]')?.closest('.ev-grupo').remove());
      form.querySelector('[data-repartir]')?.addEventListener('click', () => {
        const { grupos, precio, nombre: propuesto } = leerMenu(form.querySelector('[data-pegado]').value);
        if (!grupos.length) return fallo('No hay nada que repartir: pega antes el menú.');
        caja.innerHTML = html`${grupos.map(grupo)}`;
        if (precio && !form.elements.precio.value) form.elements.precio.value = precio.replace('.', ',');
        if (propuesto && !form.elements.titulo.value) form.elements.titulo.value = propuesto;
        form.querySelector('.ev-pegar').open = false;
        caja.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
        const votos = ev.votantes(o).length;
        if (!await confirmar({ titulo: `Eliminar ${o.titulo}`, boton: 'Eliminar', texto: votos ? `Se perderán ${plural(votos, 'voto')}.` : 'No tiene votos.' })) return;
        try { await eliminar('evento_opciones', o.id); cerrar(); mensaje('Eliminado'); } catch (err) { fallo(err.message); }
      });
    },
    async alEnviar(d) {
      const form = formulario;
      const platos = mesa ? [...form.querySelectorAll('.ev-grupo')].map(g => ({
        grupo: g.querySelector('[data-grupo]').value.trim(), elegir: g.querySelector('[data-elegir]').checked,
        platos: [...new Set(g.querySelector('[data-platos]').value.split('\n').map(x => x.trim()).filter(Boolean))],
      })).filter(g => g.platos.length) : o?.platos ?? [];
      if (platos.some(g => !g.grupo)) throw new Error('Pon nombre a cada grupo de platos.');
      if (new Set(platos.map(g => g.grupo)).size < platos.length) throw new Error('Hay dos grupos con el mismo nombre.');
      const titulo = texto(d.get('titulo'));
      if (!titulo) throw new Error('Ponle un nombre.');
      const orden = Math.max(-1, ...ev.opciones(e.id, 'PLAN').map(x => x.orden)) + 1;
      await guardar('evento_opciones', {
        id: o?.id, ...(!o && { evento_id: e.id, clase: 'PLAN', orden }), titulo, precio: dinero(d.get('precio'), 'Precio'), descripcion: texto(d.get('descripcion')),
        lugar: texto(d.get('lugar')), direccion: direccion(d.get('direccion')), platos,
      });
      mensaje(o ? 'Cambios guardados' : mesa ? 'Menú añadido' : 'Opción añadida');
    },
  });
}

// ---- Platos de una persona -------------------------------------------------------------------------
const selectPlatos = (grupos, platos) => grupos.map((g, i) => campo(g.grupo, html`<select name="plato-${i}"><option value="">Sin elegir</option>${g.platos.map(p =>
  html`<option ${p === platos?.[g.grupo] && 'selected'}>${p}</option>`)}</select>`));
function leerPlatos(grupos, d) {
  const xs = grupos.map((g, i) => [g.grupo, d.get(`plato-${i}`)]).filter(([, p]) => p);
  return xs.length ? Object.fromEntries(xs) : null;
}

// ---- Respuesta de un jugador, puesta por un gestor -----------------------------------------------
export function formRespuesta(e, j) {
  const a = ev.respuesta(e.id, j.id), o = ev.decidida(e.id, 'PLAN'), grupos = ev.porElegir(o), max = Math.max(e.acompanantes_max, a?.acompanantes ?? 0);
  hoja({
    titulo: alias(j),
    cuerpo: html`${radios('estado', '¿Va?', [['VOY', 'Va'], ['DUDA', 'Quizá'], ['NO', 'No va']], a?.estado)}
      ${max > 0 && campo('Acompañantes', html`<select name="acompanantes">${Array.from({ length: max + 1 }, (_, n) => html`<option value="${n}" ${n === (a?.acompanantes ?? 0) && 'selected'}>${n || 'Ninguno'}</option>`)}</select>`)}
      ${selectPlatos(grupos, a?.platos)}
      ${interruptor('pagado', 'Ha pagado', a?.pagado)}`,
    async alEnviar(d) {
      const va = d.get('estado');
      if (!va) throw new Error('Elige si va, quizá o no va.');
      await guardarRespuesta({
        id: a?.id, ...(!a && { evento_id: e.id, jugador_id: j.id }), estado: va, acompanantes: va === 'VOY' ? Number(d.get('acompanantes') ?? 0) : 0,
        pagado: d.has('pagado'), ...(grupos.length && { platos: leerPlatos(grupos, d) }),
      });
      mensaje('Respuesta guardada');
    },
  });
}

// ---- Quien va sin ser jugador ------------------------------------------------------------------------
/** Apunta a alguien o cambia su registro. El cuerpo técnico se marca en su lista; los demás, con su nombre. */
export function formInvitado(e, i) {
  const grupos = ev.porElegir(ev.decidida(e.id, 'PLAN')), { van } = ev.asistentes(e.id), nuevo = !i, tecnico = i?.tecnico_id != null;
  const quien = i && ev.invitados(e).find(x => x.id === i.id)?.persona;
  const yaVan = new Map(estado.evento_invitados.filter(x => x.evento_id === e.id && x.tecnico_id != null).map(x => [x.tecnico_id, x]));
  const staff = estado.cuerpo_tecnico.filter(m => m.activo !== false || yaVan.has(m.id));
  const cargos = Object.entries(CARGOS).filter(([k]) => k !== 'TECNICO' || (nuevo && staff.length));
  // Quien ya vino a otro evento se propone al escribir su nombre.
  const conocidos = [...new Set(estado.evento_invitados.map(x => x.nombre).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  hoja({
    titulo: nuevo ? 'Añadir a alguien' : alias(quien), boton: 'Guardar',
    extra: !nuevo && html`<button type="button" class="boton" data-quitar>Quitar</button>`,
    cuerpo: html`${!tecnico && !i?.de_jugador && campo('Quién es', html`<select name="cargo">${cargos.map(([k, t]) => html`<option value="${k}" ${k === (i?.cargo ?? 'DIRECCION') && 'selected'}>${t}</option>`)}</select>`)}
      ${nuevo && html`<div class="avisos-grupo" data-si="TECNICO" hidden>${staff.map(m => html`<label class="interruptor"><span>${alias(m)}</span><input type="checkbox" name="tecnico" value="${m.id}" ${yaVan.has(m.id) && 'checked'}></label>`)}</div>`}
      <div class="ev-ficha" data-si="persona">
        ${!tecnico && campo('Nombre', html`<input name="nombre" maxlength="60" autocomplete="off" list="ev-conocidos" value="${i?.nombre}"><datalist id="ev-conocidos">${conocidos.map(n => html`<option value="${n}"></option>`)}</datalist>`)}
        ${nuevo && html`<div data-si="ACOMPANANTE" hidden>${campo('Viene con', html`<select name="de"><option value="">Nadie en concreto</option>${van.map(a => html`<option value="${a.jugador_id}">${alias(a.jugador)}</option>`)}</select>`)}</div>`}
        ${i?.de_jugador && html`<p class="ev-nota">Viene con ${alias(jugador(i.de_jugador))}.</p>`}
        ${selectPlatos(grupos, i?.platos)}
        ${interruptor('paga', 'Paga su parte', i?.paga ?? true)}
        ${interruptor('pagado', 'Ha pagado', i?.pagado)}
        ${i && html`<p class="ev-nota">Apuntado el ${diaLargo(i.created_at).toLowerCase()} a las ${hora(i.created_at)}.</p>`}
      </div>`,
    alMontar(form, { cerrar, fallo }) {
      const cargo = form.elements.cargo, pinta = () => {
        const v = cargo?.value;
        form.querySelectorAll('[data-si]').forEach(x => { x.hidden = x.dataset.si === 'persona' ? v === 'TECNICO' : x.dataset.si !== v; });
        form.elements.pagado.closest('label').hidden = !form.elements.paga.checked;
      };
      cargo?.addEventListener('change', pinta);
      form.elements.paga.addEventListener('change', pinta);
      pinta();
      form.querySelector('[data-quitar]')?.addEventListener('click', async () => {
        if (!await confirmar({ titulo: `Quitar a ${alias(quien)}`, boton: 'Quitar', texto: `Se borrará su registro en este evento${i.pagado ? ', también que ha pagado' : ''}.` })) return;
        try { await quitarInvitado(i); cerrar(); mensaje('Ya no está apuntado'); } catch (err) { fallo(err.message); }
      });
    },
    async alEnviar(d) {
      if (d.get('cargo') === 'TECNICO') {
        const van = new Set(d.getAll('tecnico').map(Number)), fuera = [...yaVan.values()].filter(x => !van.has(x.tecnico_id));
        if (fuera.some(x => x.pagado)) throw new Error('Has desmarcado a alguien que ya ha pagado. Quítalo desde la lista de respuestas.');
        for (const x of fuera) await quitarInvitado(x);
        for (const id of van) if (!yaVan.has(id)) await guardarInvitado({ evento_id: e.id, cargo: 'TECNICO', tecnico_id: id });
        return mensaje('Guardado');
      }
      const nombre = texto(d.get('nombre')), de = (d.get('cargo') === 'ACOMPANANTE' && d.get('de')) || null;
      if (!tecnico && !nombre && !i?.de_jugador) throw new Error('Escribe su nombre.');
      await guardarInvitado({
        ...(nuevo ? { evento_id: e.id, de_jugador: de } : { id: i.id }), ...(d.has('cargo') && { cargo: d.get('cargo') }), ...(!tecnico && { nombre }),
        paga: d.has('paga'), pagado: d.has('paga') && d.has('pagado'), ...(grupos.length && { platos: leerPlatos(grupos, d) }),
      });
      mensaje(nuevo ? `${nombre} está en la lista` : 'Cambios guardados');
    },
  });
}

/** Lo que el jugador dice de quien viene con él. */
export function formAcompanante(e, i) {
  const grupos = e.platos_cerrados ? [] : ev.porElegir(ev.decidida(e.id, 'PLAN'));
  hoja({
    titulo: 'Tu acompañante', boton: 'Guardar',
    cuerpo: html`${campo('Nombre', html`<input name="nombre" maxlength="60" autocomplete="off" value="${i.nombre}">`, 'Basta con el nombre de pila: lo verá el equipo.')}${selectPlatos(grupos, i.platos)}`,
    async alEnviar(d) {
      const platos = leerPlatos(grupos, d);
      if (platos && Object.keys(platos).length < grupos.length) throw new Error('Elige un plato de cada grupo.');
      await guardarAcompanante(i, d.get('nombre').trim(), platos);
      mensaje('Guardado');
    },
  });
}

// ---- Cuerpo técnico que va, sin el SQL 29 --------------------------------------------------------------------------
export const formTecnicos = e => hoja({
  titulo: 'Cuerpo técnico',
  cuerpo: html`<p>Marca quién va. Cuentan para la mesa y para la cuenta.</p><div class="avisos-grupo">${estado.cuerpo_tecnico.filter(m => m.activo !== false || e.tecnicos.includes(m.id)).map(m =>
    html`<label class="interruptor"><span>${alias(m)}</span><input type="checkbox" name="tecnico" value="${m.id}" ${e.tecnicos.includes(m.id) && 'checked'}></label>`)}</div>`,
  async alEnviar(d) { await guardar('eventos', { id: e.id, tecnicos: d.getAll('tecnico').map(Number) }); mensaje('Guardado'); },
});

// ---- Pedido para el restaurante ------------------------------------------------------------------------
export function formPedido(e) {
  const { grupos, sinPedir } = ev.pedido(e), o = ev.decidida(e.id, 'PLAN'), tope = Math.max(1, ...grupos.flatMap(g => g.platos.map(p => p[1])));
  const resumen = [`${e.titulo}${e.fecha ? `, ${diaLargo(e.fecha).toLowerCase()} a las ${hora(e.fecha)}` : ''}`, `${plural(ev.personas(e), 'persona')}, ${o.titulo}`,
    ...grupos.flatMap(g => ['', g.grupo, ...g.platos.filter(p => p[1]).map(([p, n]) => `${n} x ${p}`)])].join('\n');
  hoja({
    titulo: 'El pedido', boton: 'Enviar al restaurante',
    extra: html`<button type="button" class="boton" data-cerrar-pedido>${e.platos_cerrados ? 'Reabrir' : 'Cerrar pedido'}</button>`,
    cuerpo: html`${sinPedir.length > 0 && html`<div class="ev-sin-pedir"><span class="ev-caras">${sinPedir.slice(0, 5).map(a => avatar(a.jugador))}</span><p>${sinPedir.length === 1 ? 'Falta' : 'Faltan'} por elegir: ${sinPedir.map(a => alias(a.jugador)).join(', ')}.</p></div>`}
      ${grupos.map(g => html`<section class="ev-pedido"><h3>${g.grupo}</h3><ul>${g.platos.map(([p, n]) => html`<li><b>${n}</b><span>${p}<i style="width:${n / tope * 100}%"></i></span></li>`)}</ul></section>`)}
      <p class="ev-nota">${!hayTabla('evento_invitados') && 'Los acompañantes y el cuerpo técnico cuentan como personas, pero sus platos hay que añadirlos aparte. '}Al cerrar el pedido, los jugadores ya no pueden cambiar sus platos.</p>`,
    alMontar(form, { cerrar, fallo }) {
      form.querySelector('[data-cerrar-pedido]').addEventListener('click', async () => {
        try { await guardar('eventos', { id: e.id, platos_cerrados: !e.platos_cerrados }); cerrar(); mensaje(e.platos_cerrados ? 'Pedido abierto' : 'Pedido cerrado'); } catch (err) { fallo(err.message); }
      });
    },
    alEnviar: () => enviar(resumen, 'Pedido copiado'),
  });
}

// ---- Compartir --------------------------------------------------------------------------------------------
/** En el móvil abre el menú de compartir; en el ordenador, copia el texto. */
async function enviar(t, copiado) {
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    try { return await navigator.share({ text: t }); } catch (err) { if (err.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(t); } catch { throw new Error('No se ha podido copiar en este navegador.'); }
  mensaje(copiado);
}
export function compartir(e) {
  const s = ev.sitio(e), vota = ['FECHA', 'PLAN'].some(c => ev.enVotacion(e.id, c));
  return enviar([e.titulo, e.fecha ? `${diaLargo(e.fecha)}, ${hora(e.fecha)}` : 'Estamos votando el día', s.lugar,
    ev.abierto(e) && `${vota ? 'Di si vas y vota' : 'Di si vas'}${e.limite ? ` antes del ${diaLargo(e.limite).toLowerCase()}` : ''}:`,
    `${location.origin}${location.pathname}#/evento/${e.id}`].filter(Boolean).join('\n'), 'Texto copiado: pégalo en el grupo');
}
