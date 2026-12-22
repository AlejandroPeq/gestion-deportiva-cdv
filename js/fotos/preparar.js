// Prepara una foto en el móvil antes de subirla: recorta, gira, reduce y ajusta el peso. Al volver a dibujarla
// pierde los datos ocultos, como el sitio donde se hizo. Tamaños y pesos: FOTOS, en js/config.js.
import { FOTOS } from '../config.js';

/** Abre un fichero de imagen, ya derecho aunque el móvil lo guardara girado. */
export async function abrirImagen(fichero) {
  const imagen = new Image(), url = URL.createObjectURL(fichero);
  imagen.src = url;
  try { await imagen.decode(); return imagen; } finally { URL.revokeObjectURL(url); }
}

const ENTERA = { x: 0, y: 0, w: 1, h: 1, giro: 0 };
/**
 * Dibuja la parte elegida, con `lado` píxeles como mucho. `recorte`: { x, y, w, h, giro }, en tantos por uno de la
 * foto ya girada; `giro`, en cuartos de vuelta a la derecha.
 */
export function dibujar(origen, w, h, lado, { x, y, w: rw, h: rh, giro } = ENTERA) {
  const [W, H] = giro % 2 ? [h, w] : [w, h], ancho = W * rw, alto = H * rh;
  const escala = Math.min(1, lado / Math.max(ancho, alto)), lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(ancho * escala));
  lienzo.height = Math.max(1, Math.round(alto * escala));
  const ctx = lienzo.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff'; // las que tengan transparencia
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.scale(lienzo.width / ancho, lienzo.height / alto);
  ctx.translate(-x * W, -y * H);
  if (giro) { ctx.translate(...[, [h, 0], [w, h], [0, w]][giro]); ctx.rotate(giro * Math.PI / 2); }
  ctx.drawImage(origen, 0, 0, w, h);
  return lienzo;
}
/** En iOS la memoria de los lienzos tarda en soltarse: se vacían a mano. */
export const soltar = (...lienzos) => { for (const l of lienzos) l.width = l.height = 0; };

const aBlob = (lienzo, tipo, calidad) => new Promise(r => lienzo.toBlob(r, tipo, calidad));
async function codificar(lienzo, calidad) {
  const webp = await aBlob(lienzo, 'image/webp', calidad);
  const blob = webp?.type === 'image/webp' ? webp : await aBlob(lienzo, 'image/jpeg', calidad); // Safari no genera WebP
  if (!blob) throw new Error('sin memoria');
  return blob;
}
/** La mejor calidad que cabe en `tope` bytes. Nunca baja de calidadMinima, aunque entonces pese algo más. */
async function comprimir(lienzo, tope) {
  let alta = FOTOS.calidad, baja = FOTOS.calidadMinima;
  const buena = await codificar(lienzo, alta);
  if (buena.size <= tope || baja >= alta) return buena;
  let mejor = await codificar(lienzo, baja);
  if (mejor.size > tope) return mejor;
  for (let i = 0; i < 3; i++) {
    const media = (alta + baja) / 2, b = await codificar(lienzo, media);
    if (b.size <= tope) { mejor = b; baja = media; } else alta = media;
  }
  return mejor;
}

/** De un fichero, lo que se sube: { grande, mini, ancho, alto, color }. */
export async function preparar(fichero, recorte = ENTERA) {
  const imagen = await abrirImagen(fichero);
  const g = dibujar(imagen, imagen.naturalWidth, imagen.naturalHeight, FOTOS.grande, recorte);
  imagen.src = ''; // suelta la original cuanto antes
  const m = dibujar(g, g.width, g.height, FOTOS.mini), punto = dibujar(m, 1, 1, 1);
  const [r, v, a] = punto.getContext('2d').getImageData(0, 0, 1, 1).data;
  // Una foto que ya venía ligera (de WhatsApp, por ejemplo) no debe acabar pesando más.
  const grande = await comprimir(g, Math.min(FOTOS.peso * 1024, fichero.size));
  const lista = { grande, mini: await comprimir(m, FOTOS.pesoMini * 1024), ancho: g.width, alto: g.height,
    color: `#${[r, v, a].map(x => x.toString(16).padStart(2, '0')).join('')}` };
  soltar(g, m, punto);
  return lista;
}
