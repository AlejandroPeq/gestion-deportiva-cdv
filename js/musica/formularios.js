// Ventanas de la lista de música: poner una canción y, para los gestores, pasarlas a mano a Spotify.
import { MUSICA } from '../config.js';
import { estado, pasarCanciones } from '../datos.js';
import { html, icono, hoja, mensaje, confirmar, alias, aliasCorto, compartirTexto } from '../ui.js';
import * as M from '../musica.js';

/** Nueva o, con `c`, para corregir una que ya está. */
export function formCancion(c) {
  hoja({
    titulo: c ? 'Editar canción' : 'Tu canción', boton: c ? 'Guardar' : 'Añadir',
    extra: c && html`<button type="button" class="boton discreto-peligro" data-quitar>Quitar</button>`,
    alMontar: (form, { cerrar }) => form.querySelector('[data-quitar]')?.addEventListener('click', () => { cerrar(); quitarCancion(c); }),
    cuerpo: html`<label class="campo"><span>Canción</span><input name="titulo" required maxlength="100" autocomplete="off" placeholder="Freed from Desire" value="${c?.titulo}"></label>
      <label class="campo"><span>Artista</span><input name="artista" required maxlength="100" autocomplete="off" placeholder="Gala" value="${c?.artista}"></label>
      <label class="campo"><span>Enlace de Spotify (opcional)</span><input name="enlace" type="text" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Compartir > Copiar enlace" value="${c?.spotify_id && M.enlaceDe(c)}"></label>
      <p class="mu-pista">Con el enlace seguro que suena esa versión y no otra.</p>`,
    async alEnviar(d) {
      const datos = Object.fromEntries(['titulo', 'artista', 'enlace'].map(k => [k, d.get(k).trim()]));
      if (!datos.titulo || !datos.artista) throw new Error('Escribe la canción y el artista.');
      if (datos.enlace && !M.codigoDe(datos.enlace)) throw new Error('Ese enlace no es de una canción de Spotify. En Spotify, toca los tres puntos de la canción, «Compartir» y «Copiar enlace».');
      const ya = M.repetida(datos.titulo, datos.artista, c);
      if (ya) throw new Error(`Ya está en la lista: la puso ${alias(M.quien(ya))}.`);
      if (c) {
        const fila = await M.editar(c, datos);
        return mensaje(c.pasada && !fila.pasada && !M.sola() && estado.esEditor ? 'Guardada. Cámbiala también en Spotify.' : 'Canción guardada');
      }
      await M.poner(datos);
      const q = M.quedan();
      mensaje(q ? `Añadida. Te ${q === 1 ? 'queda 1' : `quedan ${q}`}.` : `Añadida. Ya tienes tus ${MUSICA.maximo}.`);
    },
  });
}

export async function quitarCancion(c) {
  if (!await confirmar({ titulo: 'Quitar canción', texto: M.mia(c) ? `«${c.titulo}» sale de la lista y puedes poner otra.` : `«${c.titulo}» la puso ${alias(M.quien(c))}. Sale de la lista y puede poner otra.`, boton: 'Quitar' })) return;
  try { await M.quitar(c); } catch (e) { return mensaje(e.message); }
  mensaje(c.pasada && !M.sola() && estado.esEditor ? 'Quitada. Acuérdate de quitarla también en Spotify.' : 'Canción quitada');
}

/** Las que faltan por poner en Spotify: se abre cada una, se añade allí y se marca aquí. */
export function formPasar() {
  const todas = M.canciones();
  hoja({
    titulo: 'Pasar a Spotify', boton: 'Listo', alEnviar: () => {},
    extra: html`<button type="button" class="boton" data-copiar>${icono('compartir')}Copiar</button>`,
    cuerpo: html`<p>Abre cada canción, añádela a la lista en Spotify y márcala aquí.</p><div class="mu-pasar-cabeza"><strong aria-live="polite"></strong><button type="button" class="boton mini" data-todas></button></div>
      <ul class="mu-lista pasar"></ul>`,
    alMontar(form, { fallo }) {
      const zona = form.querySelector('.pasar'), cuenta = form.querySelector('.mu-pasar-cabeza strong'), todasBoton = form.querySelector('[data-todas]');
      const estan = () => todas.map(c => M.cancion(c.id)).filter(Boolean); // alguna puede haberse quitado mientras tanto
      const pintar = () => {
        const lista = estan(), n = lista.filter(c => !c.pasada).length;
        cuenta.textContent = n ? `${n === 1 ? 'Falta 1' : `Faltan ${n}`} de ${lista.length}` : 'Están todas en Spotify';
        todasBoton.textContent = n ? 'Marcar todas' : 'Desmarcar todas';
        zona.innerHTML = html`${lista.map(c => html`<li class="${c.pasada && 'ya'}"><a class="boton-icono" href="${M.enlaceDe(c)}" target="_blank" rel="noopener" aria-label="Abrir «${c.titulo}» en Spotify">${icono('tocar')}</a>
          <span class="mu-datos"><strong>${c.titulo}</strong><small>${c.artista} · ${aliasCorto(M.quien(c))}</small></span>
          <button type="button" class="mu-marca" data-id="${c.id}" aria-pressed="${String(c.pasada)}" aria-label="«${c.titulo}» ya está en Spotify">${icono('hecho')}</button></li>`)}`;
      };
      const marcar = async (ids, si) => { try { await pasarCanciones(ids, si); } catch (e) { fallo(e.message); } pintar(); };
      zona.addEventListener('click', e => { const b = e.target.closest('.mu-marca'); if (b) { b.disabled = true; marcar([b.dataset.id], b.getAttribute('aria-pressed') !== 'true'); } });
      todasBoton.addEventListener('click', () => { const l = estan(), si = l.some(c => !c.pasada); marcar(l.filter(c => c.pasada !== si).map(c => c.id), si); });
      form.querySelector('[data-copiar]').addEventListener('click', () => { const l = estan(), faltan = l.filter(c => !c.pasada); compartirTexto(M.comoTexto(faltan.length ? faltan : l), MUSICA.textos.titulo).catch(e => fallo(e.message)); });
      pintar();
    },
  });
}
