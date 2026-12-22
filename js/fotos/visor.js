// Las fotos de un partido a pantalla completa: se pasan con el dedo, con la tira de abajo o con las flechas.
import { estado, partido, urlFotoPartido as url } from '../datos.js';
import { html, icono, entregar, confirmar, mensaje, dia } from '../ui.js';
import { nombreEquipo, equipos } from '../vistas/comunes.js';
import { fotosDe, eliminarFoto, foto } from '../fotos.js';

export function abrirVisor(partidoId, id) {
  let fotos = fotosDe(partidoId), actual = Math.max(0, fotos.findIndex(f => f.id === id));
  if (!fotos.length) return;
  const p = partido(partidoId), [local, visitante] = p ? equipos(p) : [];
  const suave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const d = document.createElement('dialog');
  d.className = 'fo-visor';
  d.setAttribute('aria-label', 'Fotos del partido');
  d.innerHTML = html`<div class="fo-carril" tabindex="-1"></div>
    <header><span class="fo-cuenta" role="status"></span><span class="fo-botones">
      ${estado.esEditor && html`<button type="button" class="boton-icono" data-v="borrar" aria-label="Eliminar esta foto">${icono('papelera')}</button>`}
      <button type="button" class="boton-icono" data-v="compartir" aria-label="Compartir o guardar esta foto">${icono('compartir')}</button>
      <button type="button" class="boton-icono" data-v="cerrar" aria-label="Cerrar" autofocus>${icono('cerrar')}</button></span></header>
    <footer><p>${p && html`<strong>${p.estado === 'JUGADO' ? `${local[0]} ${local[1]}-${visitante[1]} ${visitante[0]}` : nombreEquipo(p.rival)}</strong><small>${dia(p.fecha)}</small>`}</p><div class="fo-tira"></div></footer>`;
  const carril = d.querySelector('.fo-carril'), tira = d.querySelector('.fo-tira');

  const llenar = () => {
    carril.innerHTML = html`${fotos.map((f, i) => html`<figure aria-label="Foto ${i + 1} de ${fotos.length}"></figure>`)}`;
    tira.hidden = fotos.length < 2;
    tira.innerHTML = html`${fotos.map((f, i) => html`<button type="button" data-ir="${i}" style="--c:${f.color}" aria-label="Foto ${i + 1}">${foto(f)}</button>`)}`;
  };
  /** Solo tienen imagen la que se ve y las de al lado: la mini al momento y la grande encima en cuanto llega. */
  const mostrar = (i, modo = suave) => {
    actual = i;
    [...carril.children].forEach((el, k) => {
      if (Math.abs(k - i) > 1) { if (Math.abs(k - i) > 3) el.replaceChildren(); return; }
      if (!el.firstChild) el.innerHTML = html`<img src="${url(fotos[k].mini)}" alt=""><img src="${url(fotos[k].ruta)}" alt="Foto ${k + 1} de ${fotos.length}" decoding="async">`;
    });
    d.querySelector('.fo-cuenta').textContent = `${i + 1} de ${fotos.length}`;
    [...tira.children].forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const b = tira.children[i];
    if (b) tira.scrollTo({ left: b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2, behavior: modo });
  };
  const ir = (i, modo = suave) => {
    if (i < 0 || i >= fotos.length) return;
    // De lejos no se pasan todas por delante: se salta.
    carril.scrollTo({ left: i * carril.clientWidth, behavior: Math.abs(i - actual) > 2 ? 'instant' : modo });
    mostrar(i, modo);
  };
  let espera;
  carril.addEventListener('scroll', () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      const i = Math.round(carril.scrollLeft / carril.clientWidth);
      if (i !== actual && fotos[i]) mostrar(i);
    }, 60);
  }, { passive: true });
  const girar = () => ir(actual, 'instant');
  const alCambiarRuta = () => d.close();

  const ACCIONES = {
    cerrar: () => d.close(),
    async compartir() {
      const f = fotos[actual], r = await fetch(url(f.ruta)).catch(() => null);
      if (!r?.ok) throw new Error('No se ha podido descargar la foto. Comprueba tu conexión.');
      const blob = await r.blob();
      await entregar(new File([blob], `${nombreEquipo(p?.rival) || 'partido'} ${actual + 1}.${f.ruta.split('.').pop()}`, { type: blob.type }));
    },
    async borrar() {
      const f = fotos[actual];
      if (!await confirmar({ titulo: 'Eliminar foto', texto: 'Se borra para todos y no se puede recuperar.', boton: 'Eliminar' })) return;
      await eliminarFoto(f);
      fotos = fotos.filter(x => x !== f);
      if (!fotos.length) return d.close();
      llenar();
      actual = Math.min(actual, fotos.length - 1);
      ir(actual, 'instant');
    },
  };
  d.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) { if (e.target.closest('.fo-carril')) d.classList.toggle('fo-limpio'); return; } // tocar la foto deja solo la foto
    if (b.dataset.ir) return ir(Number(b.dataset.ir));
    if (b.disabled) return;
    b.disabled = true;
    try { await ACCIONES[b.dataset.v](); } catch (err) { d.close(); mensaje(err.message, { error: true }); }
    finally { b.disabled = false; }
  });
  d.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') ir(actual + 1); else if (e.key === 'ArrowLeft') ir(actual - 1); else return;
    e.preventDefault();
  });
  d.addEventListener('close', () => { clearTimeout(espera); removeEventListener('resize', girar); removeEventListener('hashchange', alCambiarRuta); d.remove(); });
  addEventListener('resize', girar);
  addEventListener('hashchange', alCambiarRuta);
  document.body.append(d);
  llenar();
  d.showModal();
  ir(actual, 'instant');
}
