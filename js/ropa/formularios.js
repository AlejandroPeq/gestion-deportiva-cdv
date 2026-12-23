// Ventanas de la ropa y de las ideas. Las del jugador piden la llave de su móvil (js/datos.js);
// las de los gestores escriben directamente, con su sesión.
import { estado, jugador, guardar, guardarMisTallas, guardarTallas, pedirRopa, cambiarEstadoRopa, repartirRopa, eliminar,
  eliminarPedido, eliminarPrenda, proponerIdea, eliminarIdea, pedirRopaPersonal, estadoRopaPersonal, guardarPrecio } from '../datos.js';
import { html, hoja, confirmar, mensaje, alias, aliasCorto, avatar, euros, dia, icono, plural } from '../ui.js';
import { campoFecha, montarFechas } from '../fecha.js';
import { temporadas } from '../calculos.js';
import * as R from './calculos.js';
import { dibujo, probador, tieneEspalda, llevaDorsal } from './dibujos.js';

const campo = (texto, control) => html`<label class="campo"><span>${texto}</span>${control}</label>`;
const interruptor = (nombre, texto, activo, nota = '') => html`<label class="interruptor"><span>${texto}${nota && html`<small>${nota}</small>`}</span><input type="checkbox" role="switch" name="${nombre}" ${activo && 'checked'}></label>`;
const radios = (nombre, texto, lista, actual, clase = '') => html`<fieldset class="campo"><legend>${texto}</legend><div class="segmentos ${clase}">${lista.map(([v, t]) =>
  html`<label><input type="radio" name="${nombre}" value="${v}" ${v === actual && 'checked'}><span>${t}</span></label>`)}</div></fieldset>`;
const botonEliminar = (texto = 'Eliminar') => html`<button type="button" class="boton discreto-peligro" data-eliminar>${texto}</button>`;
function montarEliminar(form, { cerrar, fallo }, texto, borrar) {
  form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
    if (!await confirmar({ titulo: 'Eliminar', texto, boton: 'Eliminar' })) return;
    try { await borrar(); cerrar(); mensaje('Eliminado'); } catch (e) { fallo(e.message); }
  });
}

// ---- Tallas ----------------------------------------------------------------------------
/** Botones de talla para una parte del cuerpo. `vacia`: con la opción de dejarla sin poner. */
function elegirTalla(nombre, parte, actual, { vacia = false } = {}) {
  const lista = parte === 'calzado' ? R.CALZADO.map(n => [String(n), R.verCalzado(n)]) : R.TALLAS.map(t => [t, t]);
  const valor = parte === 'calzado' && actual != null ? String(Number(String(actual).replace(',', '.'))) : actual;
  return html`<div class="ro-elegir-talla ${parte === 'calzado' && 'calzado'}" role="radiogroup">${vacia && html`<label class="nada"><input type="radio" name="${nombre}" value="" ${!valor && 'checked'}><span>—</span></label>`}
    ${lista.map(([v, t]) => html`<label><input type="radio" name="${nombre}" value="${v}" ${v === valor && 'checked'}><span>${t}</span></label>`)}</div>`;
}
const leerTallas = d => ({
  superior: d.get('superior') || null, inferior: d.get('inferior') || null,
  calzado: d.get('calzado') ? Number(d.get('calzado')) : null, nombre_espalda: d.get('nombre_espalda')?.trim() || null,
});
function cuerpoTallas(j) {
  const t = R.tallasDe(j.id);
  return html`<div class="ro-hoja-cabeza">${dibujo(R.TIPO_CAMISETA, { dorsal: j.dorsal ?? '', clase: 'ro-hoja-dibujo' })}</div>
    <fieldset class="campo"><legend>Arriba · camisetas, sudaderas y chaquetas</legend>${elegirTalla('superior', 'superior', t?.superior, { vacia: true })}</fieldset>
    <fieldset class="campo"><legend>Abajo · pantalón y medias</legend>${elegirTalla('inferior', 'inferior', t?.inferior, { vacia: true })}</fieldset>`;
}
/** Al abrir, la talla elegida queda a la vista. */
function montarEspalda(form) {
  form.querySelectorAll('.ro-elegir-talla.calzado :checked').forEach(x => x.closest('label').scrollIntoView({ inline: 'center', block: 'nearest' }));
}
export function formMisTallas(jugadorId) {
  const j = jugador(jugadorId);
  hoja({ titulo: 'Mis tallas', boton: 'Guardar', cuerpo: cuerpoTallas(j),
    alMontar: form => montarEspalda(form, j),
    async alEnviar(d) { await guardarMisTallas(jugadorId, leerTallas(d)); mensaje('Tallas guardadas'); } });
}
export function formTallas(jugadorId) {
  const j = jugador(jugadorId);
  hoja({ titulo: `Tallas de ${alias(j)}`, boton: 'Guardar', cuerpo: cuerpoTallas(j),
    alMontar: form => montarEspalda(form, j),
    async alEnviar(d) { await guardarTallas(jugadorId, leerTallas(d)); mensaje('Tallas guardadas'); } });
}

// ---- El jugador elige talla en una prenda --------------------------------------------------
const cantidadCampo = n => html`<div class="campo ro-cantidad"><span>Unidades</span><div class="ro-paso-a-paso"><button type="button" data-menos aria-label="Una menos">−</button>
  <input name="cantidad" inputmode="numeric" readonly value="${n}" aria-label="Unidades"><button type="button" data-mas aria-label="Una más">${icono('mas')}</button></div></div>`;
function montarCantidad(form, max = 5) {
  const c = form.elements.cantidad;
  if (!c) return;
  form.querySelector('[data-menos]').addEventListener('click', () => { c.value = Math.max(1, Number(c.value) - 1); });
  form.querySelector('[data-mas]').addEventListener('click', () => { c.value = Math.min(max, Number(c.value) + 1); });
}
export function formElegir(pr, jugadorId) {
  const p = R.pedido(pr.pedido_id), e = estado.ropa_entregas.find(x => x.prenda_id === pr.id && x.jugador_id === jugadorId);
  const vista = tieneEspalda(pr.tipo) ? probador(pr.tipo, { dorsal: pr.dorsal ? jugador(jugadorId)?.dorsal ?? '' : '', clase: 'ro-hoja-dibujo', probar: !!pr.dorsal && llevaDorsal(pr.tipo) }) : dibujo(pr.tipo, { clase: 'ro-hoja-dibujo' });
  const cabeza = html`<div class="ro-hoja-cabeza">${vista}<p>${pr.incluida ? 'Para toda la plantilla' : 'Opcional'}${pr.precio ? ` · ${euros(pr.precio)}` : pr.incluida ? '' : ' · gratis'}${pr.dorsal ? ' · con tu dorsal' : ''}</p></div>`;
  if ((e && e.estado !== 'PEDIDA') || !R.abierto(p)) {
    const t = e && R.tallaDe(e);
    return hoja({ titulo: pr.nombre, boton: 'Entendido', cuerpo: html`${cabeza}<p>${e ? `Va en talla ${t ?? 'por elegir'}: ${R.ESTADOS[e.estado].toLowerCase()}.` : 'No la has pedido.'} El pedido ya está cerrado: si necesitas cambiar algo, díselo a un gestor.</p>`, alEnviar() {} });
  }
  const parte = R.parteDe(pr), propia = R.tallaPara(jugadorId, parte), actual = e?.talla ?? propia;
  hoja({
    titulo: pr.nombre, boton: e || pr.incluida ? 'Guardar' : `Pedir${pr.precio ? ` · ${euros(pr.precio)}` : ''}`, extra: e && !pr.incluida && botonEliminar('No la quiero'),
    cuerpo: html`${cabeza}
      ${parte === 'unica' ? html`<p class="nota">Talla única.</p>` : html`<fieldset class="campo"><legend>Tu talla</legend>${elegirTalla('talla', parte, actual)}</fieldset>
        ${propia && html`<p class="nota">En tu ficha tienes la ${propia}. Si eliges otra, solo cambia para esta prenda.</p>`}`}
      ${!pr.incluida && cantidadCampo(e?.cantidad ?? 1)}`,
    alMontar(form, { cerrar, fallo }) {
      montarCantidad(form);
      form.querySelectorAll('.ro-elegir-talla.calzado :checked').forEach(x => x.closest('label').scrollIntoView({ inline: 'center', block: 'nearest' }));
      form.querySelector('[data-eliminar]')?.addEventListener('click', async () => {
        try { await pedirRopa(pr.id, jugadorId, null, 0); cerrar(); mensaje('Quitada de tu pedido'); } catch (err) { fallo(err.message); }
      });
    },
    async alEnviar(d) {
      const talla = parte === 'unica' ? 'Única' : d.get('talla');
      if (!talla) throw new Error('Elige tu talla.');
      // Si coincide con la de su ficha, se deja sin fijar: si cambia la ficha, cambia también aquí.
      const fijar = talla === (parte === 'calzado' ? String(Number(String(propia ?? '').replace(',', '.'))) : propia) ? null : talla;
      await pedirRopa(pr.id, jugadorId, fijar, Number(d.get('cantidad') ?? 1));
      // La primera vez que elige talla de esa parte, se queda en su ficha.
      if (parte !== 'unica' && !propia) {
        const t = R.tallasDe(jugadorId) ?? {};
        await guardarMisTallas(jugadorId, { superior: t.superior, inferior: t.inferior, calzado: t.calzado, nombre_espalda: t.nombre_espalda, [parte]: parte === 'calzado' ? Number(talla) : talla }).catch(() => {});
      }
      mensaje(e || pr.incluida ? `${pr.nombre}: talla ${parte === 'calzado' ? R.verCalzado(talla) : talla}` : `${pr.nombre} añadida a tu pedido`);
    },
  });
}

// ---- Gestores: pedidos, prendas y entregas -------------------------------------------------
export function formPedido(p) {
  const anteriores = estado.ropa_pedidos.filter(x => x.id !== p?.id && estado.ropa_prendas.some(pr => pr.pedido_id === x.id))
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
  const lista = temporadas(estado);
  const cuenta = p ? estado.ropa_entregas.filter(e => R.prenda(e.prenda_id)?.pedido_id === p.id).length : 0;
  hoja({
    titulo: p ? 'Editar pedido' : 'Nuevo pedido', boton: p ? 'Guardar' : 'Crear pedido', extra: p && botonEliminar(),
    cuerpo: html`${campo('Nombre', html`<input name="nombre" required maxlength="60" autocomplete="off" value="${p?.nombre ?? `Equipación ${estado.temporada}`}">`)}
      ${lista.length > 1 ? radios('temporada', 'Temporada', lista.map(t => [t, t]), p?.temporada ?? estado.temporada) : html`<input type="hidden" name="temporada" value="${p?.temporada ?? estado.temporada}">`}
      ${interruptor('abierto', 'Abierto', p?.abierto ?? true, 'La plantilla puede elegir talla y pedir lo opcional')}
      ${campoFecha({ nombre: 'cierra', etiqueta: 'Último día para elegir (opcional)', valor: p?.cierra ?? '', requerido: false })}
      ${!p && anteriores.length > 0 && html`<fieldset class="campo"><legend>Prendas</legend><div class="segmentos ro-copiar">
        <label><input type="radio" name="copiar" value="" checked><span>Empezar de cero</span></label>
        <label><input type="radio" name="copiar" value="${anteriores[0].id}"><span>Copiar de ${anteriores[0].nombre}</span></label></div></fieldset>`}`,
    alMontar(form, ctx) {
      montarFechas(form);
      montarEliminar(form, ctx, cuenta ? `Se borran sus prendas y lo apuntado de ${cuenta} entregas. No se puede deshacer.` : 'Se borra con sus prendas. No se puede deshacer.', () => eliminarPedido(p.id));
    },
    async alEnviar(d) {
      const fila = await guardar('ropa_pedidos', { id: p?.id, nombre: d.get('nombre').trim(), temporada: d.get('temporada'), abierto: d.has('abierto'), cierra: d.get('cierra') || null });
      const origen = d.get('copiar');
      if (origen) {
        for (const pr of R.prendasDe(origen)) await guardar('ropa_prendas', { pedido_id: fila.id, nombre: pr.nombre, tipo: pr.tipo, parte: R.parteDe(pr), incluida: pr.incluida, precio: pr.precio, dorsal: pr.dorsal, orden: pr.orden });
        await repartirRopa(fila.id);
      }
      mensaje(p ? 'Pedido actualizado' : origen ? 'Pedido creado con sus prendas' : 'Pedido creado. Añade sus prendas.');
    },
  });
}

export function formPrenda(pr, pedidoId = pr?.pedido_id) {
  const cuenta = pr ? estado.ropa_entregas.filter(e => e.prenda_id === pr.id).length : 0;
  const orden = Math.max(0, ...R.prendasDe(pedidoId).map(x => x.orden)) + 1;
  hoja({
    titulo: pr ? 'Editar prenda' : 'Nueva prenda', boton: pr ? 'Guardar' : 'Añadir', extra: pr && botonEliminar(),
    cuerpo: html`<fieldset class="campo"><legend>Qué es</legend><div class="ro-tipos">${Object.entries(R.TIPOS).filter(([k, t]) => !t.soloConvocatoria || k === pr?.tipo).map(([k, t]) =>
        html`<label><input type="radio" name="tipo" value="${k}" ${k === (pr?.tipo ?? Object.keys(R.TIPOS)[0]) && 'checked'}>${dibujo(k)}<span>${t.texto}</span></label>`)}</div></fieldset>
      ${campo('Nombre', html`<input name="nombre" required maxlength="40" autocomplete="off" placeholder="Camiseta de juego" value="${pr?.nombre}">`)}
      ${interruptor('incluida', 'Para toda la plantilla', pr?.incluida ?? true, 'Si no, la pide quien la quiera')}
      ${campo('Precio para el jugador (opcional, €)', html`<input name="precio" inputmode="decimal" autocomplete="off" maxlength="7" placeholder="Gratis" value="${pr?.precio == null ? '' : String(Number(pr.precio)).replace('.', ',')}">`)}
      ${interruptor('dorsal', 'Lleva dorsal', pr?.dorsal ?? false)}`,
    alMontar(form, ctx) {
      // El nombre se propone solo al cambiar el tipo, mientras no se haya escrito otro.
      const nombre = form.elements.nombre;
      form.querySelector('.ro-tipos').addEventListener('change', e => { if (!pr && (!nombre.value || nombre.dataset.solo)) { nombre.value = R.TIPOS[e.target.value].texto; nombre.dataset.solo = '1'; } });
      nombre.addEventListener('input', () => { delete nombre.dataset.solo; });
      montarEliminar(form, ctx, cuenta ? `Se borra lo apuntado a ${cuenta} jugadores. No se puede deshacer.` : 'No se puede deshacer.', () => eliminarPrenda(pr.id));
    },
    async alEnviar(d) {
      const texto = d.get('precio').trim().replace(/\s|€/g, '').replace(',', '.'), precio = texto ? Number(texto) : null;
      if (precio !== null && !(precio > 0 && precio < 10000)) throw new Error('Pon un precio mayor que cero o déjalo vacío si es gratis.');
      const fila = await guardar('ropa_prendas', { id: pr?.id, pedido_id: pedidoId, tipo: d.get('tipo'), parte: R.TIPOS[d.get('tipo')]?.parte ?? 'unica', nombre: d.get('nombre').trim(), incluida: d.has('incluida'), precio, dorsal: d.has('dorsal'), orden: pr?.orden ?? orden });
      const n = fila.incluida ? await repartirRopa(pedidoId) : 0;
      mensaje(n ? `${fila.nombre}: apuntada a ${n} jugadores` : pr ? 'Prenda actualizada' : 'Prenda añadida');
    },
  });
}

/** Las fechas de las fases ya hechas, en una línea: «Encargado 12 dic · Recibido 20 dic». */
const fases = lista => { const hechas = lista.filter(([, f]) => f);
  return hechas.length > 0 && html`<p class="nota ro-fases">${hechas.map(([t, f]) => `${t} el ${dia(f)}`).join(' · ')}.</p>`; };
export function formEntrega(e) {
  const pr = R.prenda(e.prenda_id), j = jugador(e.jugador_id), parte = R.parteDe(pr);
  hoja({
    titulo: `${aliasCorto(j)} · ${pr.nombre}`, boton: 'Guardar', extra: botonEliminar('Quitar'),
    cuerpo: html`<div class="ro-hoja-cabeza fila">${avatar(j)}${dibujo(pr.tipo, { clase: 'ro-hoja-dibujo chico' })}</div>
      ${parte !== 'unica' && html`<fieldset class="campo"><legend>Talla</legend>${elegirTalla('talla', parte, e.talla ?? R.tallaPara(j.id, parte))}</fieldset>`}
      ${cantidadCampo(e.cantidad)}
      ${radios('estado', 'Cómo va', Object.entries(R.ESTADOS), e.estado, 'ro-estados')}
      ${fases([['Encargado', e.encargada_el], ['Recibido', e.recibida_el], ['Entregado', e.entregada_el]])}`,
    alMontar(form, ctx) {
      montarCantidad(form);
      form.querySelectorAll('.ro-elegir-talla.calzado :checked').forEach(x => x.closest('label').scrollIntoView({ inline: 'center', block: 'nearest' }));
      montarEliminar(form, ctx, `${alias(j)} deja de tener ${pr.nombre.toLowerCase()} en este pedido.`, () => eliminar('ropa_entregas', e.id));
    },
    async alEnviar(d) {
      const talla = parte === 'unica' ? 'Única' : d.get('talla') || null, cantidad = Number(d.get('cantidad')), nuevo = d.get('estado');
      if (talla !== e.talla || cantidad !== e.cantidad) await guardar('ropa_entregas', { id: e.id, talla, cantidad });
      if (nuevo !== e.estado) {
        const r = await cambiarEstadoRopa([e.id], nuevo);
        if (nuevo === 'LISTA' && r.avisados) return mensaje(`Aviso enviado a ${aliasCorto(j)}`);
      }
      mensaje('Guardado');
    },
  });
}

// ---- Pedido personal: el jugador elige del catálogo, por su cuenta -----------------------------
const sumaLineas = lineas => lineas.reduce((s, l) => s + (R.precioDe(l.tipo) ?? 0) * l.cantidad, 0);
/** Una prenda dentro del pedido: su talla (si la lleva), cuántas y quitarla. */
function lineaPersonal(n, tipo, jugadorId) {
  const t = R.TIPOS[tipo], parte = t.parte ?? 'unica', precio = R.precioDe(tipo);
  return html`<li class="ro-linea" data-linea="${n}" data-tipo="${tipo}">
    <div class="ro-linea-cabeza">${dibujo(tipo, { clase: 'mini' })}<span><strong>${t.texto}</strong><small>${precio ? `${euros(precio)} la unidad` : 'Sin precio todavía'}</small></span>
      <div class="ro-paso-a-paso"><button type="button" data-menos aria-label="Una menos">−</button>
        <input name="cantidad-${n}" inputmode="numeric" readonly value="1" aria-label="Unidades"><button type="button" data-mas aria-label="Una más">${icono('mas')}</button></div>
      <button type="button" class="boton-icono ro-quitar" data-quitar aria-label="Quitar ${t.texto.toLowerCase()}">${icono('cerrar')}</button></div>
    ${parte === 'unica' ? '' : elegirTalla(`talla-${n}`, parte, R.tallaPara(jugadorId, parte))}
    ${llevaDorsal(tipo) && html`<div class="ro-linea-probador">${probador(tipo, { dorsal: jugador(jugadorId)?.dorsal ?? '', clase: 'ro-linea-dibujo', probar: true, nombre: `dorsal-${n}`, detras: true })}</div>`}</li>`;
}
export function formPedidoPersonal(jugadorId, { alTerminar } = {}) {
  const j = jugador(jugadorId);
  let n = 0;
  hoja({
    titulo: 'Pedido personal', boton: 'Pedir y sacar el PDF',
    cuerpo: html`<p class="ro-intro">Ropa para ti, aparte del pedido del club. Elige prendas, tallas y unidades: te queda un PDF a tu nombre para dárselo a la dirección.</p>
      <fieldset class="campo"><legend>Toca lo que quieras</legend><div class="ro-catalogo">${R.catalogo().map(k => { const precio = R.precioDe(k);
        return html`<button type="button" data-anadir="${k}">${dibujo(k)}<span>${R.TIPOS[k].texto}</span><small>${precio ? euros(precio) : 'Sin precio'}</small></button>`; })}</div></fieldset>
      <ul class="ro-lineas" aria-live="polite"></ul>
      <p class="ro-vacio-lineas">Aún no has elegido nada.</p>
      ${campo('Nota para la dirección (opcional)', html`<textarea name="nota" maxlength="280" placeholder="Es para regalar, la necesito antes del torneo…"></textarea>`)}
      <div class="ro-total"><span><small>Total</small><b data-total>—</b></span><p data-detalle></p></div>`,
    alMontar(form) {
      const lista = form.querySelector('.ro-lineas'), vacio = form.querySelector('.ro-vacio-lineas');
      const lineas = () => [...lista.children].map(li => ({ tipo: li.dataset.tipo, cantidad: Number(li.querySelector('input[name^="cantidad"]').value) }));
      const contar = () => {
        const ls = lineas(), total = sumaLineas(ls), sin = ls.filter(l => !R.precioDe(l.tipo)).length;
        vacio.hidden = ls.length > 0;
        form.querySelector('[data-total]').textContent = total ? euros(total) : '—';
        form.querySelector('[data-detalle]').textContent = !ls.length ? 'Elige al menos una prenda.'
          : sin === ls.length ? 'Sin precio todavía: la dirección te dirá el importe.'
          : `Se te apuntará como cargo en Cuotas${sin ? `, y ${sin === 1 ? 'una prenda va' : `${sin} prendas van`} sin precio todavía` : ''}.`;
      };
      form.querySelector('.ro-catalogo').addEventListener('click', e => {
        const b = e.target.closest('[data-anadir]');
        if (!b) return;
        if (lista.children.length >= R.MAX_LINEAS) return mensaje(`Como mucho, ${R.MAX_LINEAS} prendas por pedido.`);
        lista.insertAdjacentHTML('beforeend', html`${lineaPersonal(++n, b.dataset.anadir, jugadorId)}`);
        lista.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        contar();
      });
      lista.addEventListener('click', e => {
        const li = e.target.closest('.ro-linea'), c = li?.querySelector('input[name^="cantidad"]');
        if (!li) return;
        if (e.target.closest('[data-quitar]')) li.remove();
        else if (e.target.closest('[data-menos]')) c.value = Math.max(1, Number(c.value) - 1);
        else if (e.target.closest('[data-mas]')) c.value = Math.min(10, Number(c.value) + 1);
        else return;
        contar();
      });
      contar();
    },
    async alEnviar(d) {
      const lineas = [...document.querySelectorAll('dialog.hoja .ro-linea')].map(li => {
        const k = li.dataset.linea, tipo = li.dataset.tipo, parte = R.TIPOS[tipo].parte ?? 'unica';
        const dorsal = d.get(`dorsal-${k}`);
        return { tipo, nombre: R.TIPOS[tipo].texto, parte, talla: parte === 'unica' ? 'Única' : d.get(`talla-${k}`), cantidad: Number(d.get(`cantidad-${k}`)), dorsal: dorsal ? Number(dorsal) : null };
      });
      if (!lineas.length) throw new Error('Elige al menos una prenda.');
      const falta = lineas.find(l => !l.talla);
      if (falta) throw new Error(`Elige la talla de: ${falta.nombre.toLowerCase()}.`);
      const p = await pedirRopaPersonal(jugadorId, lineas.map(({ parte, ...l }) => l), d.get('nota').trim());
      mensaje(p.importe ? `Pedido hecho: ${euros(p.importe)} apuntados en Cuotas` : 'Pedido hecho');
      alTerminar?.(p, j);
    },
  });
}

// ---- Gestores: lista de precios y pedidos personales -----------------------------------------
const leerPrecio = texto => {
  const t = String(texto ?? '').trim().replace(/\s|€/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  if (!(n > 0 && n < 10000)) throw new Error('Pon precios mayores que cero, o déjalos vacíos.');
  return Math.round(n * 100) / 100;
};
export function formPrecios() {
  hoja({
    titulo: 'Lista de precios', boton: 'Guardar',
    cuerpo: html`<p class="ro-intro">Lo que paga el jugador por cada prenda en su pedido personal. Al pedir, el importe se le apunta como cargo en Cuotas. Lo que dejes vacío sale sin precio.</p>
      <ul class="ro-precios">${R.catalogo().map(k => { const p = R.precioDe(k);
        return html`<li>${dibujo(k, { clase: 'mini' })}<span>${R.TIPOS[k].texto}</span>
          <label class="ro-euros"><input name="precio-${k}" inputmode="decimal" autocomplete="off" maxlength="7" placeholder="—" aria-label="Precio de ${R.TIPOS[k].texto.toLowerCase()}" value="${p == null ? '' : String(p).replace('.', ',')}"><i>€</i></label></li>`; })}</ul>`,
    async alEnviar(d) {
      const cambios = R.catalogo().map(k => [k, leerPrecio(d.get(`precio-${k}`))]).filter(([k, v]) => v !== R.precioDe(k));
      for (const [k, v] of cambios) await guardarPrecio(k, v);
      mensaje(cambios.length ? 'Precios guardados' : 'Sin cambios');
    },
  });
}
export function formPersonal(p) {
  const j = jugador(p.jugador_id), ls = R.lineasDe(p.id);
  hoja({
    titulo: `Pedido de ${aliasCorto(j)}`, boton: 'Guardar',
    extra: html`<button type="button" class="boton" data-pdf>${icono('informe')}PDF</button>`,
    cuerpo: html`<div class="ro-hoja-cabeza fila">${avatar(j)}<p>${dia(p.created_at.slice(0, 10))} · ${plural(R.unidadesDe(p.id), 'unidad', 'unidades')}${p.importe ? ` · ${euros(p.importe)}${R.pagado(p) ? ' pagados' : ' por pagar'}` : ' · sin importe'}</p></div>
      <ul class="ro-lineas leer">${ls.map(l => html`<li class="ro-linea"><div class="ro-linea-cabeza">${dibujo(l.tipo, { clase: 'mini' })}<span><strong>${l.nombre}</strong><small>Talla ${l.talla ?? 'única'}${l.dorsal != null ? ` · dorsal ${l.dorsal}` : ''}${l.precio ? ` · ${euros(l.precio)}` : ''}</small></span><b class="ro-talla">×${l.cantidad}</b></div></li>`)}</ul>
      ${p.nota && html`<p class="ro-nota-pedido">«${p.nota}»</p>`}
      ${radios('estado', 'Cómo va', Object.entries(R.ESTADOS_PERSONAL), p.estado, 'ro-estados')}
      ${fases([['Encargado', p.encargado_el], ['Recibido', p.recibido_el], ['Entregado', p.entregado_el]])}
      ${p.importe && !R.pagado(p) && html`<p class="nota">Si lo anulas, se le quita el cargo de Cuotas.</p>`}`,
    alMontar(form) {
      form.closest('dialog').querySelector('[data-pdf]').addEventListener('click', async () => (await import('./informe.js')).abrirInformePersonal(p));
    },
    async alEnviar(d) {
      const nuevo = d.get('estado');
      if (nuevo !== p.estado) await estadoRopaPersonal(p.id, nuevo);
      mensaje('Guardado');
    },
  });
}

// ---- Ideas ---------------------------------------------------------------------------------
export function formIdea(jugadorId, i = null) {
  const gestor = estado.esEditor && !jugadorId;
  hoja({
    titulo: i ? 'Editar idea' : 'Nueva idea', boton: i ? 'Guardar' : 'Proponer', extra: i && botonEliminar(),
    cuerpo: html`${!i && html`<p>Lo que harías mejor: una prenda, el material, el vestuario… La plantilla la apoya con sus votos y los gestores deciden.</p>`}
      <fieldset class="campo"><legend>Tema</legend><div class="ro-temas">${Object.entries(R.TEMAS).map(([k, [t, ic]]) =>
        html`<label><input type="radio" name="tema" value="${k}" ${k === (i?.tema ?? 'ROPA') && 'checked'}>${icono(ic)}<span>${t}</span></label>`)}</div></fieldset>
      ${campo('La idea', html`<input name="titulo" required minlength="3" maxlength="70" autocomplete="off" placeholder="Medias antideslizantes para los partidos" value="${i?.titulo}">`)}
      ${campo('Por qué (opcional)', html`<textarea name="detalle" maxlength="280" placeholder="Cuéntalo en una o dos frases">${i?.detalle}</textarea>`)}
      ${i && radios('estado', 'Situación', Object.entries(R.ESTADOS_IDEA), i.estado, 'ro-estados')}`,
    alMontar(form, ctx) {
      montarEliminar(form, ctx, 'Se borra con todos sus votos. No se puede deshacer.', () => eliminarIdea(i.id));
    },
    async alEnviar(d) {
      const datos = { titulo: d.get('titulo').trim(), detalle: d.get('detalle').trim() || null, tema: d.get('tema') };
      if (i) {
        await guardar('club_ideas', { id: i.id, ...datos, estado: d.get('estado') });
        return mensaje(d.get('estado') === 'HECHA' && i.estado !== 'HECHA' ? '¡Conseguida! Ya sale en lo logrado.' : 'Idea actualizada');
      }
      if (gestor) await guardar('club_ideas', datos); else await proponerIdea(jugadorId, datos);
      mensaje(gestor ? 'Idea publicada' : 'Idea propuesta. Ya tiene tu voto.');
    },
  });
}
