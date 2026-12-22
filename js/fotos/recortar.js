// Recortar y girar una foto, a pantalla completa. Se usa al subir fotos y con las ya subidas.
import { FOTOS } from '../config.js';
import { html, icono } from '../ui.js';
import { abrirImagen, dibujar, soltar } from './preparar.js';

const LADOS = ['no', 'ne', 'so', 'se', 'n', 's', 'o', 'e']; // tiradores: esquinas y lados
const entre = (v, a, b) => Math.min(Math.max(v, a), b);

/**
 * Abre el recorte de `fichero`. `alGuardar(recorte)` recibe lo que espera preparar(), o null si se queda entera;
 * si falla, lo dice y la ventana sigue abierta. `recorte`: el de antes, para seguir con él.
 */
export async function abrirRecorte(fichero, { titulo = 'Recortar', boton = 'Guardar', recorte, alGuardar }) {
  const original = await abrirImagen(fichero).catch(() => { throw new Error('No se puede abrir esa foto.'); });
  const W = original.naturalWidth, H = original.naturalHeight;
  const base = dibujar(original, W, H, 1400); // para la pantalla sobra
  original.src = '';
  let giro = recorte?.giro ?? 0, r = recorte ? { x: recorte.x, y: recorte.y, w: recorte.w, h: recorte.h } : { x: 0, y: 0, w: 1, h: 1 };
  let forma = 'libre', vista = null, ocupado = false;
  const medidas = () => (giro % 2 ? [H, W] : [W, H]);
  /** Proporción que debe guardar el marco, o 0 si es libre. */
  const razon = () => { const [a, b] = medidas(); return forma === 'libre' ? 0 : forma === 'original' ? a / b : Number(forma); };

  const d = document.createElement('dialog');
  d.className = 'fo-recorte';
  d.setAttribute('aria-label', titulo);
  d.innerHTML = html`<header><button type="button" class="boton-icono" data-r="cerrar" aria-label="Cancelar">${icono('cerrar')}</button><h2>${titulo}</h2>
      <button type="button" class="boton-icono" data-r="girar" aria-label="Girar a la derecha">${icono('girar')}</button></header>
    <div class="rc-mesa"><div class="rc-foto"><div class="rc-marco" tabindex="0" role="group" aria-label="Recorte. Muévelo con las flechas; con Mayúsculas cambias su tamaño" autofocus>${LADOS.map(l => html`<i data-lado="${l}"></i>`)}</div></div></div>
    <footer><p class="rc-aviso" role="status"></p>
      <div class="rc-formas" role="group" aria-label="Forma del recorte">${[['Libre', 'libre'], ['Original', 'original'], ...FOTOS.formas].map(([t, v]) =>
        html`<button type="button" data-forma="${v}">${t}</button>`)}</div>
      <div class="rc-botones"><button type="button" class="boton" data-r="entera">Foto entera</button><button type="button" class="boton principal" data-r="guardar">${boton}</button></div></footer>`;
  const mesa = d.querySelector('.rc-mesa'), foto = d.querySelector('.rc-foto'), marco = d.querySelector('.rc-marco');
  const aviso = d.querySelector('.rc-aviso'), guardar = d.querySelector('[data-r=guardar]');

  const pintar = () => {
    Object.assign(marco.style, { left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%` });
    marco.classList.toggle('rc-fija', razon() > 0);
    d.querySelectorAll('[data-forma]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.forma === forma)));
    const [a, b] = medidas();
    aviso.classList.remove('error');
    aviso.textContent = Math.max(r.w * a, r.h * b) < Math.min(FOTOS.mini, Math.max(a, b) * .9) ? 'Con un recorte tan pequeño se verá borrosa.' : '';
  };
  /** La foto, girada y tan grande como quepa. */
  const colocar = () => {
    const [a, b] = medidas(), css = getComputedStyle(mesa);
    const escala = Math.min((mesa.clientWidth - 2 * parseFloat(css.paddingLeft)) / a, (mesa.clientHeight - 2 * parseFloat(css.paddingTop)) / b);
    Object.assign(foto.style, { width: `${a * escala}px`, height: `${b * escala}px` });
  };
  const girarVista = () => {
    if (vista) { vista.remove(); if (vista !== base) soltar(vista); }
    vista = giro ? dibujar(base, base.width, base.height, 1400, { x: 0, y: 0, w: 1, h: 1, giro }) : base;
    foto.prepend(vista);
    colocar();
  };
  /** El marco más grande de esa proporción, centrado donde estaba. */
  const encajar = () => {
    const q = razon();
    if (!q) return;
    const [a, b] = medidas(), k = q * b / a; // proporción entre r.w y r.h
    const w = Math.min(1, k), h = w / k, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    r = { w, h, x: entre(cx - w / 2, 0, 1 - w), y: entre(cy - h / 2, 0, 1 - h) };
  };
  /** Mueve un lado o una esquina hasta (x, y) sin salirse, sin hacerlo minúsculo y guardando la proporción. */
  const estirar = (lado, de, x, y) => {
    const minW = Math.min(1, 56 / foto.clientWidth), minH = Math.min(1, 56 / foto.clientHeight);
    const izq = lado.includes('o'), der = lado.includes('e'), arr = lado.includes('n'), aba = lado.includes('s');
    let x1 = de.x, y1 = de.y, x2 = de.x + de.w, y2 = de.y + de.h;
    if (izq) x1 = entre(x, 0, x2 - minW); if (der) x2 = entre(x, x1 + minW, 1);
    if (arr) y1 = entre(y, 0, y2 - minH); if (aba) y2 = entre(y, y1 + minH, 1);
    const q = razon();
    if (q) { // solo esquinas: manda el lado que más se ha movido y se recorta si no cabe
      const [a, b] = medidas(), k = q * b / a;
      let w = Math.max(x2 - x1, (y2 - y1) * k, minW, minH * k);
      w = Math.min(w, izq ? x2 : 1 - x1, (arr ? y2 : 1 - y1) * k);
      const h = w / k;
      if (izq) x1 = x2 - w; else x2 = x1 + w;
      if (arr) y1 = y2 - h; else y2 = y1 + h;
    }
    r = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  };
  const mover = (de, dx, dy) => { r = { ...de, x: entre(de.x + dx, 0, 1 - de.w), y: entre(de.y + dy, 0, 1 - de.h) }; };

  marco.addEventListener('pointerdown', e => {
    if (e.button || ocupado) return;
    e.preventDefault();
    marco.focus({ preventScroll: true });
    const caja = foto.getBoundingClientRect(), lado = e.target.dataset.lado, de = r;
    const en = ev => [(ev.clientX - caja.left) / caja.width, (ev.clientY - caja.top) / caja.height], [x0, y0] = en(e);
    // La distancia del dedo al borde se conserva, para que no dé un salto al tocar.
    const [gx, gy] = [x0 - (lado?.includes('o') ? de.x : de.x + de.w), y0 - (lado === 'n' || lado === 'no' || lado === 'ne' ? de.y : de.y + de.h)];
    marco.setPointerCapture(e.pointerId);
    marco.classList.add('rc-moviendo');
    const alMover = ev => {
      if (ev.pointerId !== e.pointerId) return;
      const [x, y] = en(ev);
      if (lado) estirar(lado, de, x - gx, y - gy); else mover(de, x - x0, y - y0);
      pintar();
    };
    marco.addEventListener('pointermove', alMover);
    marco.addEventListener('lostpointercapture', () => { marco.removeEventListener('pointermove', alMover); marco.classList.remove('rc-moviendo'); }, { once: true });
  });
  marco.addEventListener('keydown', e => {
    const [dx, dy] = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[e.key] ?? [];
    if (dx === undefined || ocupado) return;
    e.preventDefault();
    if (e.shiftKey) {
      // Con proporción fija el tamaño lo marca el ancho: se parte del marco sin alto para que pueda encoger.
      const q = razon(), paso = dx || dy, [a, b] = medidas();
      const w = r.w + (q ? paso : dx);
      if (q) { const k = q * b / a, w2 = entre(w, .15, Math.min(1 - r.x, (1 - r.y) * k)); r = { ...r, w: w2, h: w2 / k }; }
      else estirar('se', r, r.x + w, r.y + r.h + dy);
    } else mover(r, dx, dy);
    pintar();
  });

  const ACCIONES = {
    cerrar: () => d.close(),
    girar() {
      giro = (giro + 1) % 4;
      r = { x: 1 - r.y - r.h, y: r.x, w: r.h, h: r.w }; // lo elegido gira con la foto
      if (razon() && forma !== 'original') encajar();
      girarVista(); pintar();
    },
    entera() { forma = 'libre'; r = { x: 0, y: 0, w: 1, h: 1 }; pintar(); },
    async guardar() {
      ocupado = guardar.disabled = true;
      guardar.textContent = 'Guardando…';
      const entera = !giro && r.w > .995 && r.h > .995;
      try { await alGuardar(entera ? null : { ...r, giro }); d.close(); }
      catch (e) { aviso.textContent = e.message; aviso.classList.add('error'); }
      finally { ocupado = guardar.disabled = false; guardar.textContent = boton; }
    },
  };
  d.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || ocupado) return;
    if (b.dataset.forma) { forma = b.dataset.forma; encajar(); return pintar(); }
    ACCIONES[b.dataset.r]();
  });
  d.addEventListener('cancel', e => { if (ocupado) e.preventDefault(); });
  const alCambiarRuta = () => d.close();
  d.addEventListener('close', () => {
    removeEventListener('resize', colocar); removeEventListener('hashchange', alCambiarRuta);
    if (vista !== base) soltar(vista);
    soltar(base);
    d.remove();
  });
  addEventListener('resize', colocar);
  addEventListener('hashchange', alCambiarRuta);
  document.body.append(d);
  d.showModal();
  girarVista();
  pintar();
}
