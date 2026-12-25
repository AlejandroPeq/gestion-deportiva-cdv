// La ventana con la imagen de un juego para compartir. La imagen se prepara antes de tocar «Compartir»: el iPhone solo deja
// abrir su menú justo después del toque.
import { JUEGOS, CARTEL } from '../config.js';
import { html, hoja, segmentos, entregar } from '../ui.js';
import { esMenor } from '../calculos.js';
import { estado } from '../datos.js';
import { crearImagen } from './imagen.js';

export function compartir(clave, partida) {
  const formatos = JUEGOS.imagen.formatos.filter(f => CARTEL.formatos[f]), listas = new Map();
  let ahora = formatos[0], vista = null;
  const pedir = f => { if (!listas.has(f)) listas.set(f, crearImagen(clave, partida, f)); return listas.get(f); };
  const menores = clave === 'entrenador' && estado.jugadores.some(j => partida.puestos.includes(j.id) && esMenor(j));
  const d = hoja({
    titulo: JUEGOS.lista[clave]?.nombre ?? JUEGOS.jornada.clasificacion, boton: JUEGOS.textos.compartir,
    cuerpo: html`<div class="ju-previa">${formatos.length > 1 && segmentos('formato', formatos.map(f => [f, CARTEL.formatos[f][0]]), ahora, 'Formato')}<span class="ju-hueco"></span>${menores && html`<p>${JUEGOS.textos.menor}</p>`}</div>`,
    alMontar(form) {
      const enviar = form.querySelector('[data-enviar]');
      const ver = async f => {
        ahora = f;
        enviar.disabled = true;
        form.querySelectorAll('.segmentos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.valor === f)));
        const fichero = await pedir(f).catch(e => { console.error(e); listas.delete(f); return null; });
        if (ahora !== f || !form.isConnected) return;
        const hueco = form.querySelector('.ju-previa > :is(img, .ju-hueco)');
        if (!fichero) { hueco.replaceWith(Object.assign(document.createElement('p'), { className: 'ju-hueco', textContent: 'No se ha podido hacer la imagen. Cierra y prueba otra vez.' })); return; }
        if (vista) URL.revokeObjectURL(vista);
        vista = URL.createObjectURL(fichero);
        hueco.replaceWith(Object.assign(new Image(), { src: vista, alt: 'La imagen que vas a compartir' }));
        enviar.disabled = false;
      };
      form.addEventListener('click', e => { const b = e.target.closest('[data-accion=formato]'); if (b) ver(b.dataset.valor); });
      ver(ahora);
    },
    async alEnviar() { if (await entregar(await pedir(ahora)) === false) throw new Error('No se ha compartido. Puedes intentarlo otra vez.'); },
  });
  d.addEventListener('close', () => { if (vista) URL.revokeObjectURL(vista); });
}
