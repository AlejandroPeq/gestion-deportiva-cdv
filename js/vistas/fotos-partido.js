// Las fotos de un partido, para los gestores: añadir, cambiar, recortar, eliminar y ordenar.
import { listos } from '../fotos/estilos.js';
import { FOTOS } from '../config.js';
import { estado, partido, avisar } from '../datos.js';
import { html, icono, vacio, plural, dia, mensaje, confirmar } from '../ui.js';
import { volver, nombreEquipo } from './comunes.js';
import { cargarFotos, situacion, errorFotos, fotosDe, portadaDe, hueco, avisoLleno, foto, accionesFotos, eliminarFoto, ordenarFotos } from '../fotos.js';

await listos;

const elegidas = new Set();
let id = null, arrastre = null; // arrastre: la foto que se está moviendo, o null
const suave = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;

const seleccion = () => fotosDe(id).filter(f => elegidas.has(f.id));
const guardarOrden = ids => ordenarFotos(id, ids);
/** Quita de la selección las que ya no están. */
const limpiar = fotos => { const hay = new Set(fotos.map(f => f.id)); for (const x of elegidas) if (!hay.has(x)) elegidas.delete(x); };

/** «3 de 4 fotos»; si ya había más de las que se permiten, «6 fotos, máximo 4». */
const cuantas = n => {
  const max = FOTOS.porPartido;
  return max && n <= max ? html`<b>${n}</b> de ${max} fotos` : html`<b>${n}</b> ${n === 1 ? 'foto' : 'fotos'}${max > 0 && `, máximo ${max}`}`;
};
const ficha = (f, i, fotos) => {
  const elegida = elegidas.has(f.id), portada = f === portadaDe(fotos);
  return html`<button type="button" class="fo-ficha" data-accion="elegir-foto" data-id="${f.id}" aria-pressed="${String(elegida)}" style="--c:${f.color}"
    aria-label="Foto ${i + 1} de ${fotos.length}${portada && ', portada'}. Muévela con las flechas">${foto(f)}${portada && html`<span class="fo-es-portada">Portada</span>`}<i class="fo-marca">${icono('hecho')}</i></button>`;
};
const boton = (accion, ico, texto, clase = '') => html`<button type="button" class="${clase}" data-accion="${accion}">${icono(ico)}<span>${texto}</span></button>`;
function barra() {
  const n = elegidas.size;
  return n > 0 && html`<div class="fo-barra" role="group" aria-label="${plural(n, 'foto elegida', 'fotos elegidas')}">
    <button type="button" class="fo-barra-n" data-accion="ninguna-foto" aria-label="Quitar la selección"><b>${n}</b>${icono('cerrar')}</button>
    ${n === 1 && html`${boton('ampliar-foto', 'ojo', 'Ver')}${boton('otra-foto', 'cambiar', 'Cambiar')}${boton('recortar-foto', 'recortar', 'Recortar')}`}
    ${boton('foto-primera', 'portada', n === 1 ? 'Portada' : 'Al principio')}${boton('borrar-fotos', 'papelera', 'Eliminar', 'fo-borrar')}</div>`;
}

export default {
  seccion: 'partidos',
  titulo: () => FOTOS.textos.titulo,
  alEntrar([partidoId]) { id = partidoId; elegidas.clear(); },
  desmontar() { arrastre?.soltar(false); },
  acciones: {
    ...accionesFotos,
    'reintentar-fotos': () => cargarFotos(true),
    'elegir-foto'(b) { if (!elegidas.delete(b.dataset.id)) elegidas.add(b.dataset.id); return 'repintar'; },
    'ninguna-foto'() { elegidas.clear(); return 'repintar'; },
    async 'ampliar-foto'() { (await import('../fotos/visor.js')).abrirVisor(id, seleccion()[0].id); },
    async 'otra-foto'() { (await import('../fotos/subir.js')).elegirOtra(seleccion()[0]); },
    async 'recortar-foto'() { await (await import('../fotos/subir.js')).recortarSubida(seleccion()[0]); },
    async 'foto-primera'() {
      const suyas = seleccion(), resto = fotosDe(id).filter(f => !elegidas.has(f.id));
      elegidas.clear();
      await guardarOrden([...suyas, ...resto].map(f => f.id));
    },
    async 'borrar-fotos'() {
      const suyas = seleccion(), n = suyas.length;
      if (!await confirmar({ titulo: n === 1 ? 'Eliminar foto' : `Eliminar ${n} fotos`, texto: `Se ${n === 1 ? 'borra' : 'borran'} para todos y no se ${n === 1 ? 'puede' : 'pueden'} recuperar.`, boton: 'Eliminar' })) return;
      for (const f of suyas) await eliminarFoto(f); // si se corta, las que queden siguen elegidas
      mensaje(plural(n, 'foto eliminada', 'fotos eliminadas'));
    },
  },
  pintar([partidoId]) {
    // Con una foto en el aire no se rehace la pantalla: se pinta al soltarla.
    const actual = arrastre && document.querySelector('.fo-gestion');
    if (actual) return actual;
    const p = partido(id), atras = volver(`partido/${partidoId}`, 'Partido');
    if (!p) return html`${volver('partidos', 'Partidos')}${vacio('Partido no encontrado', 'Puede que se haya eliminado.')}`;
    if (!estado.esEditor) return html`${atras}${vacio('Solo para gestores', 'Entra con tu usuario para gestionar las fotos.')}`;
    cargarFotos();
    const fotos = fotosDe(id), como = situacion();
    limpiar(fotos);
    return html`<div class="fo-gestion">${atras}
      <header class="titulo-vista"><h1>${FOTOS.textos.titulo}</h1>${como === 'listas' && hueco(id) > 0 && html`<button type="button" class="boton principal" data-accion="subir-fotos" data-partido="${id}">${icono('mas')}Añadir</button>`}</header>
      <p class="fo-resumen">${nombreEquipo(p.rival)} · ${dia(p.fecha)}${como === 'listas' && html` · ${cuantas(fotos.length)}`}</p>
      ${como === 'listas' && !hueco(id) && html`<p class="fo-tope">${avisoLleno(id)}</p>`}
      ${como === 'cargando' ? html`<div class="cargando"><i></i><i></i><i></i></div>`
        : como === 'error' ? vacio('No se han podido cargar', errorFotos(), html`<button type="button" class="boton principal" data-accion="reintentar-fotos">Reintentar</button>`)
        : !fotos.length ? vacio(FOTOS.textos.vacia[0], 'Toca «Añadir» para subir las primeras.')
        : html`<div class="fo-fichas">${fotos.map(ficha)}</div><p class="nota fo-ayuda">${FOTOS.textos.ordenar}</p>`}
      ${barra()}</div>`;
  },
  montar(el) {
    const rejilla = el.querySelector('.fo-fichas');
    if (rejilla && !rejilla.dataset.lista) { rejilla.dataset.lista = ''; prepararOrden(rejilla); }
  },
};

// ---- Ordenar ----------------------------------------------------------------------
/** Las demás se apartan deslizándose hasta su nuevo sitio. */
function recolocar(rejilla, cambio) {
  const fichas = [...rejilla.children], antes = fichas.map(f => f.getBoundingClientRect());
  cambio();
  if (!suave()) return;
  fichas.forEach((f, i) => {
    const d = f.getBoundingClientRect(), x = antes[i].left - d.left, y = antes[i].top - d.top;
    if (x || y) f.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(.2, .9, .3, 1)' });
  });
}
const orden = rejilla => [...rejilla.children].map(f => f.dataset.id);
const llevar = (rejilla, f, i) => {
  const otras = [...rejilla.children].filter(x => x !== f);
  if (rejilla.children[i] !== f) recolocar(rejilla, () => rejilla.insertBefore(f, otras[i] ?? null));
};
const fallo = e => mensaje(e.message, { error: true });

function prepararOrden(rejilla) {
  let espera = 0, pulsada = null, sinClic = false;
  const olvidar = () => { clearTimeout(espera); pulsada = null; };

  function levantar(f, e) {
    const c = f.getBoundingClientRect(), dx = e.x - c.left, dy = e.y - c.top, inicial = orden(rejilla);
    const copia = f.cloneNode(true);
    copia.className = 'fo-ficha fo-aire';
    copia.removeAttribute('data-accion');
    copia.setAttribute('aria-hidden', 'true');
    Object.assign(copia.style, { width: `${c.width}px`, height: `${c.height}px` });
    document.body.append(copia);
    f.classList.add('fo-hueco');
    document.body.classList.add('fo-ordenando');
    navigator.vibrate?.(12);
    let x = e.x, y = e.y, cuadro = 0;
    const seguir = () => {
      copia.style.translate = `${x - dx}px ${y - dy}px`;
      // Cerca del borde, la página se desliza sola.
      const arriba = 120 - y, abajo = y - (innerHeight - 120);
      if (arriba > 0) scrollBy(0, -Math.min(14, arriba / 6)); else if (abajo > 0) scrollBy(0, Math.min(14, abajo / 6));
      // El sitio sale de la cuadrícula y no de lo que hay debajo, que puede estar moviéndose.
      const r = rejilla.getBoundingClientRect(), hueco = parseFloat(getComputedStyle(rejilla).columnGap), paso = c.width + hueco;
      const columnas = Math.round((r.width + hueco) / paso), limite = (v, n) => Math.min(Math.max(Math.floor(v), 0), n);
      const i = limite((y - r.top) / paso, 999) * columnas + limite((x - r.left) / paso, columnas - 1);
      llevar(rejilla, f, Math.min(i, rejilla.children.length - 1));
      cuadro = requestAnimationFrame(seguir);
    };
    arrastre = {
      mover(ev) { x = ev.clientX; y = ev.clientY; },
      soltar(guardar) {
        cancelAnimationFrame(cuadro);
        arrastre = null;
        document.body.classList.remove('fo-ordenando');
        if (!guardar) for (const k of inicial) rejilla.append([...rejilla.children].find(h => h.dataset.id === k));
        const fin = () => { copia.remove(); f.classList.remove('fo-hueco'); };
        const h = f.getBoundingClientRect();
        if (suave() && f.isConnected) copia.animate([{ translate: `${h.left}px ${h.top}px`, scale: 1 }], { duration: 200, easing: 'cubic-bezier(.2, .9, .3, 1)' }).finished.then(fin, fin); else fin();
        const ids = orden(rejilla);
        // Al guardar se repinta; si no hay cambios, se pinta lo que haya llegado mientras tanto.
        if (guardar && ids.join() !== inicial.join()) guardarOrden(ids).catch(fallo); else avisar();
      },
    };
    seguir();
  }

  rejilla.addEventListener('pointerdown', e => {
    const f = e.target.closest('.fo-ficha');
    if (!f || e.button || !e.isPrimary || arrastre) return;
    sinClic = false;
    pulsada = { f, x: e.clientX, y: e.clientY, id: e.pointerId, raton: e.pointerType === 'mouse' };
    const empezar = () => { if (!pulsada) return; const p = pulsada; olvidar(); sinClic = true; levantar(p.f, p); };
    // Con el dedo hay que mantener pulsado, para poder deslizar la página; con el ratón basta con arrastrar.
    if (!pulsada.raton) espera = setTimeout(empezar, 260);
    const mover = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (arrastre) return arrastre.mover(ev);
      if (!pulsada) return;
      if (Math.hypot(ev.clientX - pulsada.x, ev.clientY - pulsada.y) < 7) return;
      if (pulsada.raton) { empezar(); arrastre.mover(ev); } else olvidar();
    };
    const acabar = (guardar, ev) => {
      if (ev.pointerId !== e.pointerId) return;
      olvidar();
      quitar.abort();
      arrastre?.soltar(guardar);
    };
    // En la página y no en la foto: así sigue aunque la foto cambie de sitio mientras se arrastra.
    const quitar = new AbortController(), con = { signal: quitar.signal };
    addEventListener('pointermove', mover, con);
    addEventListener('pointerup', ev => acabar(true, ev), con);
    addEventListener('pointercancel', ev => acabar(false, ev), con);
    addEventListener('keydown', ev => { if (ev.key === 'Escape' && arrastre) { quitar.abort(); arrastre.soltar(false); } }, con);
  });
  // Con la foto en el aire, el dedo ya no desliza la página.
  rejilla.addEventListener('touchmove', e => { if (arrastre) e.preventDefault(); }, { passive: false });
  rejilla.addEventListener('contextmenu', e => e.preventDefault());
  rejilla.addEventListener('dragstart', e => e.preventDefault());
  // Soltarla no cuenta como tocarla.
  rejilla.addEventListener('click', e => { if (sinClic) { e.stopPropagation(); sinClic = false; } }, true);
  rejilla.addEventListener('keydown', e => {
    const f = e.target.closest('.fo-ficha'), columnas = getComputedStyle(rejilla).gridTemplateColumns.split(' ').length;
    const salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columnas, ArrowDown: columnas }[e.key];
    if (!f || !salto || arrastre) return;
    e.preventDefault();
    const i = [...rejilla.children].indexOf(f), j = i + salto;
    if (j < 0 || j >= rejilla.children.length) return;
    llevar(rejilla, f, j);
    f.focus();
    guardarOrden(orden(rejilla)).catch(fallo);
  });
}
