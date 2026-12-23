// «Tu temporada» a pantalla completa. Debajo hay un solo campo y la cámara viaja por él de una escena a otra.
// Se pasa tocando a los lados (o con las flechas), se para manteniendo pulsado y el último es el resumen, para compartir.
import { html, icono, entregar, mensaje } from '../ui.js';
import { WRAPPED, MARCA } from '../config.js';
import { confeti } from '../cumples.js';
import { escenasDe } from './escenas.js';
import { crearImagen } from './imagen.js';
import { particulas } from './particulas.js';
import { inclinarCarta } from './carta.js';

/** Las líneas de un campo de 68 × 105 m. */
export const CAMPO = 'M0 0h68v105H0zM0 52.5h68M24.85 52.5a9.15 9.15 0 1 0 18.3 0a9.15 9.15 0 1 0-18.3 0M13.84 0v16.5h40.32V0M24.84 0v5.5h18.32V0M26.7 16.5a9.15 9.15 0 0 0 14.6 0M13.84 105V88.5h40.32V105M24.84 105v-5.500h18.32V105M26.7 88.5a9.15 9.15 0 0 1 14.6 0M0 1a1 1 0 0 0 1-1M67 0a1 1 0 0 0 1 1M1 105a1 1 0 0 0-1-1M68 104a1 1 0 0 0-1 1M30.34 0v-2.400h7.32V0M30.34 105v2.400h7.32V105';
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function abrirVisor(d) {
  const escenas = escenasDe(d), ultima = escenas.length - 1;
  let actual = -1, imagen = null, pulsado = 0, reloj;
  const v = document.createElement('dialog');
  v.className = 'wr-visor';
  v.setAttribute('aria-label', d.edicion.titulo);
  v.style.setProperty('--wr-rojo', MARCA.acento);
  v.style.setProperty('--wr-dura', `${WRAPPED.segundos}s`);
  v.innerHTML = html`<div class="wr-marco" tabindex="-1">
    <svg class="wr-campo" viewBox="0 0 100 178" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g><path d="${CAMPO}"/><g class="wr-puntos"><circle cx="34" cy="52.5" r=".4"/><circle cx="34" cy="11" r=".3"/><circle cx="34" cy="94" r=".3"/></g></g></svg>
    <div class="wr-luces" aria-hidden="true"></div><canvas class="wr-puntos-lienzo" aria-hidden="true"></canvas>
    <div class="wr-escena"></div>
    <button type="button" class="wr-lado antes" data-wr="antes" aria-label="Anterior"></button><button type="button" class="wr-lado luego" data-wr="luego" aria-label="Siguiente"></button>
    <header><div class="wr-barras" aria-hidden="true">${escenas.map(() => html`<i><b></b></i>`)}</div><button type="button" class="boton-icono" data-wr="cerrar" aria-label="Cerrar">${icono('cerrar')}</button></header>
    <p class="oculto" role="status"></p></div>`;
  const marco = v.firstElementChild, zona = v.querySelector('.wr-escena'), campo = v.querySelector('.wr-campo > g'), barras = [...v.querySelectorAll('.wr-barras i')];

  let polvo = null, soltarCarta = () => {};
  const fuentes = Promise.all(["400 100px 'Dorsal CDV'", "400 100px 'Rotulo CDV'"].map(f => document.fonts.load(f, '0123 Aa'))).catch(() => {});

  /** Las cifras suben desde cero. */
  function contar() {
    cancelAnimationFrame(reloj);
    const cs = [...zona.querySelectorAll('[data-sube]')].map(el => [el, Number(el.dataset.sube)]).filter(([, n]) => n > 1);
    if (!cs.length || quieto()) return;
    cs.forEach(([el]) => { el.textContent = 0; });
    const inicio = performance.now() + 350;
    const paso = t => {
      const x = Math.min(1, Math.max(0, (t - inicio) / 1300)), k = 1 - (1 - x) ** 4;
      cs.forEach(([el, n]) => { el.textContent = Math.round(n * k); });
      if (x < 1) reloj = requestAnimationFrame(paso);
    };
    reloj = requestAnimationFrame(paso);
  }
  function ir(i) {
    if (i > ultima) return;
    i = Math.max(0, i);
    const e = escenas[actual = i], [x, y, zoom, giro] = e.camara;
    marco.dataset.fondo = e.fondo;
    campo.style.transform = `translate(50px, 89px) rotate(${giro}deg) scale(${zoom}) translate(${-x}px, ${-y}px)`;
    zona.className = `wr-escena es-${e.clave}`;
    zona.innerHTML = e.cuerpo;
    v.querySelector('[role=status]').textContent = e.texto;
    barras.forEach((b, k) => { b.className = k < i ? 'hecha' : ''; });
    void marco.offsetWidth; // la barra vuelve a empezar de cero
    if (i < ultima && !quieto()) barras[i].className = 'va'; else barras[i].className = 'hecha';
    marco.classList.toggle('final', i === ultima);
    marco.classList.toggle('con-luces', !!e.luces);
    contar();
    // Con las letras ya cargadas, para que el foco esté en su sitio.
    fuentes.then(() => { if (v.open && actual === i) polvo?.ir(e.puntos, e.fondo, e.puntos.foco && zona.querySelector(e.puntos.foco)); });
    soltarCarta(); soltarCarta = inclinarCarta(zona);
    if (e.fiesta) setTimeout(() => v.open && actual === i && confeti(zona.querySelector('.wr-titulo')), 700);
    // Se dibuja ya: en el móvil, compartir solo funciona justo después de tocar el botón.
    if (i >= ultima - 1) (imagen ??= crearImagen(d)).catch(() => { imagen = null; });
  }
  const ACCIONES = {
    cerrar: () => v.close(), antes: () => ir(actual - 1), luego: () => ir(actual + 1), otra: () => ir(0),
    async compartir(b) {
      b.disabled = true;
      try { await entregar(await (imagen ??= crearImagen(d))); } catch (e) { imagen = null; console.error(e); mensaje('No se ha podido crear la imagen. Prueba otra vez.', { error: true }); }
      b.disabled = false;
    },
  };
  // Mantener pulsado para la escena; al soltar sigue donde estaba, sin pasar.
  marco.addEventListener('pointerdown', () => { pulsado = performance.now(); marco.classList.add('parado'); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) marco.addEventListener(ev, () => marco.classList.remove('parado'));
  marco.addEventListener('contextmenu', e => e.preventDefault());
  v.addEventListener('click', e => {
    const b = e.target.closest('[data-wr]'), largo = e.detail > 0 && performance.now() - pulsado > 350;
    if (b && !(largo && b.classList.contains('wr-lado'))) ACCIONES[b.dataset.wr](b);
  });
  v.addEventListener('animationend', e => { if (e.animationName === 'wr-barra') ir(actual + 1); });
  v.addEventListener('keydown', e => {
    const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (n) { e.preventDefault(); ir(actual + n); }
  });
  const alCambiarRuta = () => v.close(), alOcultar = () => marco.classList.toggle('oculta', document.hidden);
  addEventListener('hashchange', alCambiarRuta);
  document.addEventListener('visibilitychange', alOcultar);
  v.addEventListener('close', () => { cancelAnimationFrame(reloj); polvo?.parar(); soltarCarta(); removeEventListener('hashchange', alCambiarRuta); document.removeEventListener('visibilitychange', alOcultar); v.remove(); });
  document.body.append(v);
  v.showModal();
  try { polvo = particulas(v.querySelector('.wr-puntos-lienzo')); } catch (e) { console.warn(e); }
  marco.focus({ preventScroll: true });
  ir(0);
  return v;
}
