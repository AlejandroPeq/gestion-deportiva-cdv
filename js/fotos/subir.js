// Subir fotos de un partido. Se preparan en el móvil antes de subirlas: se reducen (de unos 5 MB a unos
// 300 KB) y, al volver a dibujarlas, pierden los datos ocultos, como el sitio donde se hicieron.
import { FOTOS } from '../config.js';
import { partido } from '../datos.js';
import { html, hoja, icono, mensaje, plural } from '../ui.js';
import { nombreEquipo } from '../vistas/comunes.js';
import { subirFoto } from '../fotos.js';

async function abrir(fichero) {
  const imagen = new Image(), url = URL.createObjectURL(fichero);
  imagen.src = url;
  try { await imagen.decode(); return imagen; } finally { URL.revokeObjectURL(url); }
}
function dibujar(origen, w, h, lado) {
  const escala = Math.min(1, lado / Math.max(w, h)), lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(w * escala));
  lienzo.height = Math.max(1, Math.round(h * escala));
  const ctx = lienzo.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff'; // las que tengan transparencia
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(origen, 0, 0, lienzo.width, lienzo.height);
  return lienzo;
}
const aBlob = (lienzo, tipo, calidad) => new Promise(r => lienzo.toBlob(r, tipo, calidad));
async function comprimir(lienzo) {
  const webp = await aBlob(lienzo, 'image/webp', FOTOS.calidad);
  const blob = webp?.type === 'image/webp' ? webp : await aBlob(lienzo, 'image/jpeg', FOTOS.calidad); // Safari no genera WebP
  if (!blob) throw new Error('sin memoria');
  return blob;
}
async function preparar(fichero) {
  const imagen = await abrir(fichero);
  const g = dibujar(imagen, imagen.naturalWidth, imagen.naturalHeight, FOTOS.grande);
  imagen.src = ''; // suelta la original cuanto antes
  const m = dibujar(g, g.width, g.height, FOTOS.mini), punto = dibujar(m, 1, 1, 1);
  const [r, v, a] = punto.getContext('2d').getImageData(0, 0, 1, 1).data;
  const lista = { grande: await comprimir(g), mini: await comprimir(m), ancho: g.width, alto: g.height,
    color: `#${[r, v, a].map(x => x.toString(16).padStart(2, '0')).join('')}` };
  for (const l of [g, m, punto]) l.width = l.height = 0; // en iOS la memoria de los lienzos tarda en soltarse
  return lista;
}

/** Abre el selector del móvil y, con las fotos elegidas, la ventana para revisarlas y subirlas. */
export function elegirFotos(partidoId) {
  const campo = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true, className: 'oculto' });
  campo.tabIndex = -1;
  document.body.append(campo); // en iOS, fuera de la página a veces no avisa
  campo.addEventListener('change', () => {
    campo.remove();
    if (campo.files.length) revisar(partidoId, [...campo.files]);
  });
  campo.addEventListener('cancel', () => campo.remove());
  campo.click();
}

function revisar(partidoId, elegidos) {
  const sobran = elegidos.length - FOTOS.porTanda;
  // Por fecha del fichero: así la galería cuenta el partido en orden.
  const fotos = elegidos.slice(0, FOTOS.porTanda).sort((a, b) => a.lastModified - b.lastModified).map(fichero => ({ fichero, estado: 'preparando' }));
  let cerrada = false, form, enviar, cuadricula, estadoTexto;
  const quedan = () => fotos.filter(f => f.estado === 'lista');
  const pintar = () => {
    const preparando = fotos.filter(f => f.estado === 'preparando').length, listas = quedan().length;
    enviar.disabled = preparando > 0 || !listas;
    enviar.textContent = preparando ? 'Preparando…' : listas ? `Subir ${plural(listas, 'foto')}` : 'Subir';
    const peso = quedan().reduce((s, f) => s + f.datos.grande.size + f.datos.mini.size, 0) / 1048576;
    estadoTexto.textContent = preparando ? `Preparando ${fotos.length - preparando + 1} de ${fotos.length}`
      : listas ? `${plural(listas, 'foto lista', 'fotos listas')} · ${peso.toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB` : 'No queda ninguna foto por subir';
  };
  const casilla = f => {
    f.el.dataset.estado = f.estado;
    if (f.estado === 'mala') f.el.querySelector('span').innerHTML = html`${icono('alerta')}<small>No se puede abrir</small>`;
  };
  const quitar = f => {
    fotos.splice(fotos.indexOf(f), 1);
    if (f.url) URL.revokeObjectURL(f.url);
    f.el.remove();
    pintar();
  };
  const ventana = hoja({
    titulo: 'Subir fotos', boton: 'Subir',
    cuerpo: html`<p class="fo-destino">${nombreEquipo(partido(partidoId)?.rival)}<span data-cuenta-fotos role="status"></span></p>
      <div class="fo-elegidas"></div>
      ${sobran > 0 && html`<p class="encuadre-ayuda">Van de ${FOTOS.porTanda} en ${FOTOS.porTanda}. Quedan ${sobran} para la siguiente tanda.</p>`}
      <p class="fo-quien">${icono('candado')}<span>${FOTOS.textos.permiso}</span></p>`,
    alMontar(f) {
      form = f;
      enviar = form.querySelector('[data-enviar]');
      cuadricula = form.querySelector('.fo-elegidas');
      estadoTexto = form.querySelector('[data-cuenta-fotos]');
      for (const x of fotos) {
        x.el = Object.assign(document.createElement('div'), { className: 'fo-elegida' });
        x.el.innerHTML = html`<span></span><button type="button" aria-label="Quitar esta foto">${icono('cerrar')}</button>`;
        x.el.querySelector('button').addEventListener('click', () => quitar(x));
        casilla(x);
        cuadricula.append(x.el);
      }
      pintar();
    },
    async alEnviar() {
      const tanda = quedan(), total = tanda.length;
      cuadricula.inert = true;
      let hechas = 0;
      try {
        // De una en una: se guardan en orden y, si se corta la conexión, no se pierde lo ya subido.
        for (const f of tanda) {
          enviar.textContent = `Subiendo ${hechas + 1} de ${total}`;
          f.estado = 'subiendo'; casilla(f);
          try { await subirFoto(partidoId, f.datos); } catch (e) { f.estado = 'lista'; casilla(f); throw e; }
          f.estado = 'subida'; casilla(f);
          hechas++;
        }
      } catch (e) {
        cuadricula.inert = false;
        fotos.filter(f => f.estado === 'subida').forEach(quitar);
        setTimeout(pintar); // cuando la ventana vuelva a activar el botón
        throw new Error(hechas ? `Se han subido ${hechas} de ${total}. ${e.message} Toca otra vez para seguir con el resto.` : e.message);
      }
      mensaje(`${plural(total, 'foto subida', 'fotos subidas')}`);
    },
  });
  ventana.addEventListener('close', () => { cerrada = true; fotos.forEach(f => f.url && URL.revokeObjectURL(f.url)); });
  (async () => {
    for (const f of [...fotos]) {
      if (cerrada) return;
      if (!fotos.includes(f)) continue; // la ha quitado
      try {
        f.datos = await preparar(f.fichero);
        f.url = URL.createObjectURL(f.datos.mini);
        f.el.querySelector('span').innerHTML = html`<img src="${f.url}" alt="">`;
        f.estado = 'lista';
      } catch (e) { console.warn('Foto sin preparar', e); f.estado = 'mala'; }
      f.fichero = null;
      casilla(f);
      pintar();
    }
  })();
}
