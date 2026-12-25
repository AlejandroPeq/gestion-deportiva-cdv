// La hoja blanca en PDF, para imprimir o enviar: el lápiz y el montaje que comparten la hoja del
// entreno (js/entrenos/hoja.js), el informe de los eventos (js/eventos/informe.js) y la previa del rival (js/previa/hoja.js).
import { CLUB, MARCA } from './config.js';
import { tono } from './marca.js';
import { html, hoja, entregar, plural } from './ui.js';
import { crearPdf, ANCHO, ALTO } from './pdf.js';

const ESCALA = 3;
export const M = 36, UTIL = ANCHO - 2 * M, FIN = ALTO - 46; // margen, ancho útil y dónde empieza el pie
export const C = { texto: '#0d1222', suave: '#5d6680', linea: '#e3e6ee', caja: '#f4f6fb', azul: tono('#2d56ff') };
export let g; // el lienzo de la página en la que se dibuja
let textos, paginas;

export function nuevaPagina() {
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO * ESCALA;
  lienzo.height = ALTO * ESCALA;
  g = lienzo.getContext('2d');
  g.scale(ESCALA, ESCALA);
  textos = [];
  paginas.push({ lienzo, textos });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, ANCHO, ALTO);
}
export function caja(x, y, w, h, r, relleno) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = relleno; g.fill(); }
function medir(t, cuerpo, peso) { g.font = `${peso} ${cuerpo}px "Google Sans", sans-serif`; return g.measureText(t).width; }
export function txt(t, x, y, { cuerpo = 10, peso = 400, color = C.texto, a = 'left', max } = {}) {
  t = String(t);
  let w = medir(t, cuerpo, peso);
  if (max && w > max) {
    while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
    t = `${t.trimEnd()}…`;
    w = g.measureText(t).width;
  }
  const izq = a === 'right' ? x - w : a === 'center' ? x - w / 2 : x;
  g.fillStyle = color;
  g.fillText(t, izq, y);
  textos.push({ t, x: izq, y, cuerpo });
  return w;
}
/** Parte en líneas que caben en `ancho`. */
export function lineas(t, ancho, cuerpo, peso = 400) {
  const sal = [];
  for (const parrafo of String(t ?? '').split('\n')) {
    let linea = '';
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = linea ? `${linea} ${palabra}` : palabra;
      if (medir(prueba, cuerpo, peso) > ancho && linea) { sal.push(linea); linea = palabra; } else linea = prueba;
    }
    if (linea) sal.push(linea);
  }
  return sal;
}

/** Escudo y club, con lo que es la hoja debajo, y dos líneas a la derecha. Devuelve dónde sigue la página. */
export function membrete(escudo, que, uno, dos) {
  g.drawImage(escudo, M, 28, 30, 34);
  txt(CLUB.nombre, M + 40, 42, { cuerpo: 12, peso: 600 });
  txt(`${CLUB.equipo} · ${que}`, M + 40, 55, { cuerpo: 9, color: C.suave });
  txt(uno, ANCHO - M, 42, { cuerpo: 10, peso: 600, a: 'right' });
  txt(dos, ANCHO - M, 55, { cuerpo: 9, color: C.suave, a: 'right', max: 240 });
  return 84;
}
export function pies(nota) {
  paginas.forEach((pag, i) => {
    g = pag.lienzo.getContext('2d');
    textos = pag.textos;
    g.fillStyle = C.linea;
    g.fillRect(M, ALTO - 32, UTIL, .8);
    txt(nota, M, ALTO - 17, { cuerpo: 8, color: C.suave, max: 380 });
    txt(`${i + 1} de ${paginas.length}`, ANCHO - M, ALTO - 17, { cuerpo: 8, color: C.suave, a: 'right' });
  });
}

const imagen = src => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = src; });

/** `dibujar(escudo)` pinta las páginas. Devuelve el fichero y la imagen de cada una. */
export async function componer(titulo, dibujar) {
  const [escudo] = await Promise.all([imagen(MARCA.logo), ...[400, 600].map(n => document.fonts.load(`${n} 12px "Google Sans"`).catch(() => null))]);
  paginas = [];
  await dibujar(escudo);
  const hojas = [];
  for (const { lienzo, textos: t } of paginas) {
    const blob = await new Promise(si => lienzo.toBlob(si, 'image/jpeg', .9));
    if (!blob) throw new Error('No se ha podido dibujar la hoja.');
    hojas.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), blob, ancho: lienzo.width, alto: lienzo.height, textos: t });
    lienzo.width = lienzo.height = 0; // libera memoria, que en el móvil es poca
  }
  paginas = g = null;
  return { fichero: new File([crearPdf(hojas, titulo)], `${titulo.replace(/[\\/:*?"<>|]/g, '')}.pdf`, { type: 'application/pdf' }), vistas: hojas.map(h => h.blob) };
}

/** Enseña las páginas y las entrega. `antes`: lo que va encima. El resto, como en hoja(). */
export function ensenar(titulo, { fichero, vistas }, { antes = '', ...mas } = {}) {
  const urls = vistas.map(v => URL.createObjectURL(v));
  hoja({
    ...mas, titulo, boton: matchMedia('(pointer: coarse)').matches ? 'Compartir o guardar' : 'Descargar PDF',
    cuerpo: html`${antes}<div class="informe-vista">${urls.map((u, i) => html`<img src="${u}" alt="Página ${i + 1} de la hoja" width="${ANCHO}" height="${ALTO}">`)}</div><p class="informe-nota">${plural(urls.length, 'página')} en A4</p>`,
    alEnviar: () => entregar(fichero),
  }).addEventListener('close', () => urls.forEach(u => URL.revokeObjectURL(u)));
}
