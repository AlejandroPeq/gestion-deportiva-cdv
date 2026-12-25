// La ventana para elegir a quién se recorta de una foto y corregir el contorno: se toca a la persona y, si hace falta, se
// borra o se recupera con el dedo o el ratón. Todo queda en la foto mientras la pantalla está abierta: no se guarda ni se envía.
import { CARTEL } from '../config.js';
import { html, hoja, segmentos } from '../ui.js';
import { buscar, buscada, figura } from './figuras.js';
import { crearAvance, pasosDe } from './avance.js';
import { color } from './disenos.js';

const T = CARTEL.textos.recorte, GROSOR = [.004, .05]; // del pincel, sobre el ancho de la foto

/** `f`: la foto elegida ({ img, clave, punto, trazos }). Al terminar llama a `alListo` con { punto, trazos, duda }. */
export function abrirRecorte(f, alListo) {
  const { img } = f, W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, el = document.createElement('div');
  let modo = f.punto ? 'quita' : 'elige', duda = f.duda, punto = f.punto, trazos = [...(f.trazos ?? [])], recorte = null, turno = 0, vista = null, trazo = null, vivo = true, tocado = !!f.punto;
  el.className = 'ct-recorte';
  el.innerHTML = html`<div class="ct-lienzo"><canvas role="img" aria-label="${T.foto}"></canvas><p class="ct-trabajo" role="status" hidden></p>
      <div class="ct-lupa"><button type="button" data-lupa="1.6" aria-label="Acercar">+</button><button type="button" data-lupa=".625" aria-label="Alejar">−</button></div></div>
    ${segmentos('modo', Object.entries(T.modos), modo, 'Qué hacer')}
    <p class="ct-ayuda" data-pista></p>
    <button type="button" class="ct-todos" data-todos>${T.todos}</button>
    <div class="ct-pincel"><label class="campo"><span>Grosor</span><input type="range" name="grosor" min="0" max="1" step=".01" value=".25"></label><button type="button" data-atras-trazo>Deshacer</button></div>`;
  const $ = s => el.querySelector(s), lienzo = $('canvas'), g = lienzo.getContext('2d'), aviso = $('.ct-trabajo'), barra = crearAvance();
  $('.ct-lienzo').append(barra.el);
  const R = () => lienzo.width / lienzo.clientWidth, grosor = () => GROSOR[0] * Math.pow(GROSOR[1] / GROSOR[0], Number($('[name=grosor]').value));

  // ---- Ver ------------------------------------------------------------------------------
  /** Encuadra un trozo de la foto, de 0 a 1. */
  function encuadrar([x, y, w, h] = [0, 0, 1, 1]) {
    const e = Math.min(lienzo.width / (w * W), lienzo.height / (h * H));
    vista = { e, x: lienzo.width / 2 - (x + w / 2) * W * e, y: lienzo.height / 2 - (y + h / 2) * H * e };
    pintar();
  }
  function acercar(k, cx = lienzo.width / 2, cy = lienzo.height / 2) {
    const todo = Math.min(lienzo.width / W, lienzo.height / H), e = Math.max(todo, Math.min(todo * 24, vista.e * k)), r = e / vista.e;
    vista = { e, x: cx - (cx - vista.x) * r, y: cy - (cy - vista.y) * r };
    pintar();
  }
  function pintar() {
    if (!vista) return;
    // Nunca se pierde de vista: si sobra sitio, centrada; si no, hasta el borde.
    for (const [k, lado, foto] of [['x', lienzo.width, W], ['y', lienzo.height, H]]) { const n = foto * vista.e; vista[k] = n <= lado ? (lado - n) / 2 : Math.max(lado - n, Math.min(0, vista[k])); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, lienzo.width, lienzo.height);
    g.setTransform(vista.e, 0, 0, vista.e, vista.x, vista.y);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, W, H);
    if (recorte) { // lo que no sale, apagado
      g.fillStyle = `rgb(9 13 28 / ${tocado ? .8 : .5})`;
      g.fillRect(0, 0, W, H);
      const [x, y, w, h] = recorte.lugar;
      g.drawImage(recorte.img, x * W, y * H, w * W, h * H);
    }
    if (trazo) {
      Object.assign(g, { lineCap: 'round', lineJoin: 'round', lineWidth: trazo.r * W * 2, strokeStyle: trazo.quita ? 'rgb(9 13 28 / .7)' : 'rgb(255 255 255 / .55)' });
      g.beginPath(); trazo.ps.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * W, y * H)); if (trazo.ps.length < 2) g.lineTo(trazo.ps[0][0] * W + .1, trazo.ps[0][1] * H); g.stroke();
    }
  }
  function decir(t) { aviso.textContent = t ?? ''; aviso.hidden = !t; }
  function mandos() {
    el.querySelectorAll('[data-accion=modo]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.valor === modo)); b.disabled = b.dataset.valor !== 'elige' && !recorte; });
    $('[data-pista]').textContent = `${T.pistas[modo]} ${modo === 'elige' ? '' : T.acercar[matchMedia('(pointer: fine)').matches ? 'raton' : 'dedo']}`;
    $('.ct-pincel').hidden = modo === 'elige';
    $('.ct-todos').hidden = modo !== 'elige';
    $('.ct-todos').setAttribute('aria-pressed', String(punto === 'todos'));
    $('[data-atras-trazo]').disabled = !trazos.length;
  }
  /** Vuelve a recortar con lo elegido. `encuadra`: acerca la vista a la persona. */
  async function recortar(encuadra) {
    const mio = ++turno, tarda = setTimeout(() => { if (mio === turno) barra.empezar(buscada(f.clave, punto) ? ['contorno'].map(paso => ({ paso, de: f.clave })) : pasosDe([f.clave])); }, 250);
    decir();
    try {
      const s = await buscar(img, f.clave, punto);
      if (mio !== turno || !vivo) return;
      if (s.nadie) { recorte = null; mandos(); pintar(); clearTimeout(tarda); return decir(T.nadie); }
      duda = s.duda;
      if (!punto || punto === 'todos') punto = s.punto; // si no hay grupo, quien más destaca
      const r = await figura({ img, clave: f.clave, recorta: true, uno: { punto, trazos }, efecto: 'natural', lado: 1200 }, color);
      if (mio !== turno || !vivo) return;
      recorte = r.recortada ? r : null;
      trazo = null;
      decir(recorte ? '' : T.nadie);
      if (recorte && encuadra) { const [x, y, w, h] = r.lugar, m = Math.max(w, h) * .12; encuadrar([x - m, y - m, w + 2 * m, h + 2 * m]); } else pintar();
    } catch (e) { console.error(e); if (mio === turno) decir(T.fallo); } finally { clearTimeout(tarda); if (mio === turno) barra.acabar(); mandos(); }
  }

  // ---- Tocar ----------------------------------------------------------------------------
  const dedos = new Map(), aFoto = e => { const c = lienzo.getBoundingClientRect(); return [((e.clientX - c.left) * R() - vista.x) / vista.e / W, ((e.clientY - c.top) * R() - vista.y) / vista.e / H]; };
  const pareja = () => { const [a, b] = [...dedos.values()], c = lienzo.getBoundingClientRect(); return { x: ((a.x + b.x) / 2 - c.left) * R(), y: ((a.y + b.y) / 2 - c.top) * R(), d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  let antes = null, movido = false;
  lienzo.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault();
    lienzo.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 2) { trazo = null; antes = pareja(); movido = true; return pintar(); } // con dos dedos se mueve y se acerca
    if (dedos.size > 2) return;
    movido = false;
    if (modo !== 'elige' && recorte) { trazo = { quita: modo === 'quita', r: grosor() * Math.min(1, Math.min(lienzo.width / W, lienzo.height / H) / vista.e * 3), ps: [aFoto(e)] }; pintar(); }
  });
  lienzo.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId);
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (dedos.size === 2) {
      Object.assign(d, { x: e.clientX, y: e.clientY });
      const p = pareja();
      vista.x += p.x - antes.x; vista.y += p.y - antes.y;
      acercar(p.d / Math.max(1, antes.d), p.x, p.y);
      antes = p;
    } else if (trazo) { for (const x of e.getCoalescedEvents?.() ?? [e]) trazo.ps.push(aFoto(x)); pintar(); }
    else if (modo === 'elige' && (movido || Math.hypot(dx, dy) > 8)) { movido = true; Object.assign(d, { x: e.clientX, y: e.clientY }); vista.x += dx * R(); vista.y += dy * R(); pintar(); }
  });
  const soltar = e => {
    if (!dedos.delete(e.pointerId) || dedos.size) return;
    if (e.type === 'pointercancel') { trazo = null; return pintar(); }
    if (trazo) { trazos = [...trazos, trazo]; recortar(); }
    else if (modo === 'elige' && !movido) {
      const p = aFoto(e);
      if (p.some(n => n < 0 || n > 1)) return;
      punto = p; tocado = true; trazos = []; recorte = null; pintar();
      recortar(true);
    }
  };
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);
  lienzo.addEventListener('wheel', e => { e.preventDefault(); const c = lienzo.getBoundingClientRect(); acercar(Math.exp(-e.deltaY * .0016), (e.clientX - c.left) * R(), (e.clientY - c.top) * R()); }, { passive: false });
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.accion === 'modo') { modo = b.dataset.valor; if (modo === 'elige') { tocado = false; encuadrar(); } else { tocado = true; pintar(); } mandos(); }
    else if (b.dataset.lupa) acercar(Number(b.dataset.lupa));
    else if ('todos' in b.dataset) { punto = 'todos'; tocado = true; trazos = []; recorte = null; pintar(); recortar(true); }
    else if ('atrasTrazo' in b.dataset) { trazos = trazos.slice(0, -1); recortar(); }
  });

  hoja({ titulo: T.titulo, cuerpo: el, boton: T.listo, alEnviar: () => { alListo({ punto: recorte ? punto : f.punto, trazos: recorte ? trazos : f.trazos, duda }); } }).addEventListener('close', () => { vivo = false; barra.cerrar(); medida.disconnect(); });
  const medida = new ResizeObserver(() => {
    const k = Math.min(2, devicePixelRatio), w = Math.round(lienzo.clientWidth * k), h = Math.round(lienzo.clientHeight * k);
    if (!w || (w === lienzo.width && h === lienzo.height)) return;
    lienzo.width = w; lienzo.height = h;
    if (recorte) { const [x, y, a, b] = recorte.lugar, m = Math.max(a, b) * .12; encuadrar([x - m, y - m, a + 2 * m, b + 2 * m]); } else encuadrar();
  });
  medida.observe(lienzo);
  mandos();
  recortar(!!f.punto);
}
