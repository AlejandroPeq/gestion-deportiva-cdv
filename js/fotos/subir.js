// Subir fotos de un partido: se eligen, se recortan si hace falta y se suben ya reducidas (js/fotos/preparar.js).
import { FOTOS } from '../config.js';
import { partido, urlFotoPartido } from '../datos.js';
import { html, hoja, icono, mensaje, plural } from '../ui.js';
import { nombreEquipo } from '../vistas/comunes.js';
import { subirFoto, cambiarFoto, fotosDe, hueco, avisoLleno, ponerAlDia } from '../fotos.js';
import { preparar } from './preparar.js';
import { abrirRecorte } from './recortar.js';

/** Abre el selector de fotos del móvil y entrega las elegidas. */
function pedirFicheros(multiple, alElegir) {
  const campo = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple, className: 'oculto' });
  campo.tabIndex = -1;
  document.body.append(campo); // en iOS, fuera de la página a veces no avisa
  campo.addEventListener('change', () => {
    campo.remove();
    if (campo.files.length) alElegir([...campo.files]);
  });
  campo.addEventListener('cancel', () => campo.remove());
  campo.click();
}
/** Con las fotos elegidas se abre la ventana para revisarlas y subirlas. */
export function elegirFotos(partidoId) {
  if (!hueco(partidoId)) return mensaje(avisoLleno(partidoId));
  pedirFicheros(true, fs => revisar(partidoId, fs));
}

/** Pone otra foto en el sitio de `f`. Se puede recortar antes de guardarla. */
export const elegirOtra = f => pedirFicheros(false, ([fichero]) => abrirRecorte(fichero, {
  titulo: 'Cambiar la foto', boton: 'Cambiar',
  async alGuardar(recorte) { await cambiarFoto(f, await preparar(fichero, recorte ?? undefined)); mensaje('Foto cambiada'); },
}).catch(e => mensaje(e.message, { error: true })));

/** Recorta o gira una foto ya subida. */
export async function recortarSubida(f) {
  const r = await fetch(urlFotoPartido(f.ruta)).catch(() => null);
  if (!r?.ok) throw new Error('No se ha podido descargar la foto. Comprueba tu conexión.');
  const fichero = await r.blob();
  await abrirRecorte(fichero, {
    async alGuardar(recorte) {
      if (!recorte) return; // no ha tocado nada
      await cambiarFoto(f, await preparar(fichero, recorte));
      mensaje('Foto recortada');
    },
  });
}

const megas = b => `${(b / 1048576).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`;

function revisar(partidoId, elegidos) {
  const sobran = elegidos.length - FOTOS.porTanda;
  // Por fecha del fichero: así la galería cuenta el partido en orden.
  const fotos = elegidos.slice(0, FOTOS.porTanda).sort((a, b) => a.lastModified - b.lastModified).map(fichero => ({ fichero, estado: 'preparando' }));
  let cerrada = false, form, enviar, cuadricula, estadoTexto, tope;
  const quedan = () => fotos.filter(f => f.estado === 'lista');
  const pintar = () => {
    const preparando = fotos.filter(f => f.estado === 'preparando').length, listas = quedan().length;
    const caben = hueco(partidoId), demas = Math.max(0, listas + preparando - caben);
    tope.hidden = !demas;
    if (demas) tope.textContent = caben ? `${fotosDe(partidoId).length ? `Solo ${caben === 1 ? 'cabe 1 foto' : `caben ${caben} fotos`} más en este partido` : `En cada partido ${caben === 1 ? 'cabe 1 foto' : `caben ${caben} fotos`}`}. Quita ${demas === 1 ? 'la que menos te guste' : `las ${demas} que menos te gusten`}.` : avisoLleno(partidoId);
    enviar.disabled = preparando > 0 || !listas || demas > 0;
    enviar.textContent = preparando ? 'Preparando…' : demas ? `Quita ${plural(demas, 'foto')} para subir` : listas ? `Subir ${plural(listas, 'foto')}` : 'Subir';
    const suma = de => quedan().reduce((s, f) => s + de(f), 0), antes = suma(f => f.fichero.size), peso = suma(f => f.datos.grande.size + f.datos.mini.size);
    estadoTexto.textContent = preparando ? `Preparando ${fotos.length - preparando + 1} de ${fotos.length}`
      : listas ? `${plural(listas, 'foto lista', 'fotos listas')} · ${antes > peso * 1.2 ? `de ${megas(antes)} a ${megas(peso)}` : megas(peso)}` : 'No queda ninguna foto por subir';
  };
  const casilla = f => {
    f.el.dataset.estado = f.estado;
    if (f.estado === 'mala') f.el.querySelector('span').innerHTML = html`${icono('alerta')}<small>No se puede abrir</small>`;
  };
  const alistar = async (f, recorte) => {
    const datos = await preparar(f.fichero, recorte ?? undefined);
    if (f.url) URL.revokeObjectURL(f.url);
    Object.assign(f, { datos, recorte, url: URL.createObjectURL(datos.mini) });
    if (cerrada) URL.revokeObjectURL(f.url);
    f.el.querySelector('span').innerHTML = html`<img src="${f.url}" alt="">`;
  };
  // Siempre desde la original: se puede deshacer y no pierde calidad por recortarla varias veces.
  const recortar = f => f.estado === 'lista' && abrirRecorte(f.fichero, { boton: 'Hecho', recorte: f.recorte, async alGuardar(r) { await alistar(f, r); pintar(); } })
    .catch(e => mensaje(e.message, { error: true }));
  const quitar = f => {
    fotos.splice(fotos.indexOf(f), 1);
    if (f.url) URL.revokeObjectURL(f.url);
    f.el.remove();
    pintar();
  };
  const ventana = hoja({
    titulo: 'Subir fotos', boton: 'Subir',
    cuerpo: html`<p class="fo-destino">${nombreEquipo(partido(partidoId)?.rival)}<span data-cuenta-fotos role="status"></span></p>
      <p class="fo-tope" role="status" hidden></p>
      <div class="fo-elegidas"></div>
      <p class="encuadre-ayuda">Toca una foto para recortarla o girarla.</p>
      ${sobran > 0 && html`<p class="encuadre-ayuda">Has elegido ${elegidos.length}. Aquí están las ${FOTOS.porTanda} primeras.</p>`}
      <p class="fo-quien">${icono('candado')}<span>${FOTOS.textos.permiso}</span></p>`,
    alMontar(f) {
      form = f;
      enviar = form.querySelector('[data-enviar]');
      cuadricula = form.querySelector('.fo-elegidas');
      estadoTexto = form.querySelector('[data-cuenta-fotos]');
      tope = form.querySelector('.fo-tope');
      for (const x of fotos) {
        x.el = Object.assign(document.createElement('div'), { className: 'fo-elegida' });
        x.el.innerHTML = html`<span></span><button type="button" class="fo-tocar" aria-label="Recortar esta foto">${icono('recortar')}</button><button type="button" class="fo-quitar" aria-label="Quitar esta foto">${icono('cerrar')}</button>`;
        x.el.querySelector('.fo-quitar').addEventListener('click', () => quitar(x));
        x.el.querySelector('.fo-tocar').addEventListener('click', () => recortar(x));
        casilla(x);
        cuadricula.append(x.el);
      }
      pintar();
    },
    async alEnviar() {
      const tanda = quedan(), total = tanda.length;
      cuadricula.inert = true;
      await ponerAlDia();
      if (total > hueco(partidoId)) {
        cuadricula.inert = false;
        setTimeout(pintar);
        throw new Error('Otro gestor acaba de subir fotos a este partido y ya no caben todas.');
      }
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
        await alistar(f);
        f.estado = 'lista';
      } catch (e) { console.warn('Foto sin preparar', e); f.estado = 'mala'; }
      casilla(f);
      pintar();
    }
  })();
}
