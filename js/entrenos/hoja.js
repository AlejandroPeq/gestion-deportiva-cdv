// La hoja del entreno en PDF: blanca, para imprimir y llevar al campo. Cada ejercicio con su
// pizarra, tiempos, intensidad, explicación y quién va en cada sitio.
import { CLUB, MARCA } from '../config.js';
import { tono } from '../marca.js';
import { html, hoja, entregar, diaLargo, hora, plural, aliasCorto, diaISO, aFecha } from '../ui.js';
import { crearPdf, ANCHO, ALTO } from '../pdf.js';
import { aLienzo, altoDe } from './campo.js';
import { CATEGORIAS, INTENSIDAD } from './catalogo.js';
import { bloquesDe, tableroDe, sumaMinutos, finDe, asistentes, rotulos } from './datos.js';

const ESCALA = 3, M = 36, UTIL = ANCHO - 2 * M, FIN = ALTO - 46;
const C = { texto: '#0d1222', suave: '#5d6680', linea: '#e3e6ee', caja: '#f4f6fb', azul: tono('#2d56ff') };
let g, textos, paginas;

function nuevaPagina() {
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
function caja(x, y, w, h, r, relleno) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = relleno; g.fill(); }
function medir(t, cuerpo, peso) { g.font = `${peso} ${cuerpo}px "Google Sans", sans-serif`; return g.measureText(t).width; }
function txt(t, x, y, { cuerpo = 10, peso = 400, color = C.texto, a = 'left', max } = {}) {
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
function lineas(t, ancho, cuerpo, peso = 400) {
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
const hhmm = t => hora(new Date(t).toISOString());

function cabecera(e, escudo) {
  g.drawImage(escudo, M, 28, 30, 34);
  txt(CLUB.nombre, M + 40, 42, { cuerpo: 12, peso: 600 });
  txt(`${CLUB.equipo} · Entrenamiento`, M + 40, 55, { cuerpo: 9, color: C.suave });
  txt(diaLargo(e.fecha), ANCHO - M, 42, { cuerpo: 10, peso: 600, a: 'right' });
  txt(`${hora(e.fecha)} – ${hhmm(finDe(e))}${e.lugar ? ` · ${e.lugar}` : ''}`, ANCHO - M, 55, { cuerpo: 9, color: C.suave, a: 'right', max: 240 });
  return 84;
}

async function dibujarHoja(e, escudo) {
  paginas = [];
  nuevaPagina();
  let y = cabecera(e, escudo);
  const bs = bloquesDe(e.id), quien = rotulos();
  txt(e.titulo, M, y + 18, { cuerpo: 24, peso: 600, max: UTIL });
  y += 30;
  if (e.objetivo) for (const l of lineas(e.objetivo, UTIL, 11).slice(0, 3)) { y += 15; txt(l, M, y, { cuerpo: 11, color: C.suave }); }
  y += 18;

  // Tiempos: barra con un tramo por ejercicio.
  const total = Math.max(e.duracion, sumaMinutos(bs)) || 1;
  let x = M;
  bs.forEach(b => {
    const w = UTIL * b.minutos / total;
    caja(x, y, Math.max(1, w - 2), 8, 2, (CATEGORIAS[b.categoria] ?? CATEGORIAS.TACTICA)[1]);
    x += w;
  });
  if (x < M + UTIL - 2) caja(x, y, M + UTIL - x, 8, 2, C.linea);
  y += 22;
  const vienen = asistentes(e).filter(a => a.estado === 'VIENE');
  txt(`${plural(bs.length, 'ejercicio')} · ${sumaMinutos(bs)} de ${e.duracion} min · ${plural(vienen.length, 'jugador', 'jugadores')}`, M, y, { cuerpo: 9.5, color: C.suave });
  y += 18;

  let t = aFecha(e.fecha).getTime();
  for (const [i, b] of bs.entries()) {
    const tab = b.tablero && tableroDe(b), cat = CATEGORIAS[b.categoria] ?? CATEGORIAS.TACTICA;
    const altoImg = tab ? Math.min(172, 164 * (altoDe(tab) + 10) / 110) : 0, anchoImg = tab ? altoImg * 110 / (altoDe(tab) + 10) : 0;
    const izq = M + 14 + (tab ? anchoImg + 14 : 0), ancho = M + UTIL - 14 - izq;
    const desc = lineas(b.descripcion, ancho, 9.5);
    const nombres = (b.jugadores ?? []).map(j => quien(j)?.nombre).filter(Boolean);
    const lineasJug = nombres.length ? lineas(nombres.join(', '), ancho, 9) : [];
    const altoTexto = 58 + Math.min(desc.length, 9) * 13 + (lineasJug.length ? 18 + Math.min(lineasJug.length, 3) * 12 : 0);
    const h = Math.max(altoImg + 28, altoTexto);
    if (y + h > FIN) { nuevaPagina(); y = cabecera(e, escudo); }
    caja(M, y, UTIL, h, 10, C.caja);
    caja(M, y + 12, 3, h - 24, 1.5, cat[1]);
    if (tab) {
      const lienzo = await aLienzo(tab, 0, { quien }, 720);
      g.save();
      g.beginPath();
      g.roundRect(M + 14, y + 14, anchoImg, altoImg, 6);
      g.clip();
      g.drawImage(lienzo, M + 14, y + 14, anchoImg, altoImg);
      g.restore();
      lienzo.width = lienzo.height = 0;
    }
    let yy = y + 26;
    txt(`${hhmm(t)} · ${cat[0].toUpperCase()}`, izq, yy, { cuerpo: 8, peso: 600, color: cat[1] === '#ffd84d' ? '#a88400' : C.azul });
    txt(`${b.minutos} min`, M + UTIL - 14, yy + 6, { cuerpo: 16, peso: 600, a: 'right' });
    yy += 18;
    txt(`${i + 1}. ${b.nombre}`, izq, yy, { cuerpo: 13, peso: 600, max: ancho - 60 });
    yy += 15;
    txt(`Intensidad ${b.intensidad}/5 · ${INTENSIDAD[b.intensidad]}`, izq, yy, { cuerpo: 8.5, color: C.suave });
    yy += 6;
    for (const l of desc.slice(0, 9)) { yy += 13; txt(l, izq, yy, { cuerpo: 9.5 }); }
    if (lineasJug.length) {
      yy += 18;
      txt('JUGADORES', izq, yy, { cuerpo: 7.5, peso: 600, color: C.suave });
      for (const l of lineasJug.slice(0, 3)) { yy += 12; txt(l, izq, yy, { cuerpo: 9 }); }
    }
    y += h + 10;
    t += b.minutos * 6e4;
  }

  // Asistencia al final.
  const lista = asistentes(e), grupos = [['Vienen', 'VIENE'], ['Al margen', 'MARGEN'], ['No vienen', 'FALTA']]
    .map(([n, k]) => [n, lista.filter(a => a.estado === k).map(a => aliasCorto(a.jugador) + (a.baja && k === 'FALTA' ? ` (${a.baja.toLowerCase()})` : ''))]).filter(([, l]) => l.length);
  const bloquesAsist = grupos.map(([n, l]) => [n, lineas(l.join(', '), UTIL - 100, 9)]);
  const altoAsist = 30 + bloquesAsist.reduce((s, [, l]) => s + l.length * 12 + 8, 0);
  if (y + altoAsist > FIN) { nuevaPagina(); y = cabecera(e, escudo); }
  y += 14;
  txt('Asistencia', M, y, { cuerpo: 12, peso: 600 });
  y += 8;
  for (const [n, ls] of bloquesAsist) {
    y += 12;
    txt(n, M, y, { cuerpo: 9, peso: 600, color: C.suave });
    ls.forEach((l, k) => txt(l, M + 100, y + k * 12, { cuerpo: 9 }));
    y += (ls.length - 1) * 12 + 8;
  }

  paginas.forEach((pag, i) => {
    g = pag.lienzo.getContext('2d');
    textos = pag.textos;
    g.fillStyle = C.linea;
    g.fillRect(M, ALTO - 32, UTIL, .8);
    txt(`${CLUB.siglas} · ${e.titulo}`, M, ALTO - 17, { cuerpo: 8, color: C.suave, max: 380 });
    txt(`${i + 1} de ${paginas.length}`, ANCHO - M, ALTO - 17, { cuerpo: 8, color: C.suave, a: 'right' });
  });
}

const imagen = src => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = src; });

export async function crearHoja(e) {
  const [escudo] = await Promise.all([imagen(MARCA.logo), ...[400, 600].map(n => document.fonts.load(`${n} 12px "Google Sans"`).catch(() => null))]);
  await dibujarHoja(e, escudo);
  const hojas = [];
  for (const { lienzo, textos: t } of paginas) {
    const blob = await new Promise(si => lienzo.toBlob(si, 'image/jpeg', .9));
    if (!blob) throw new Error('No se ha podido dibujar la hoja.');
    hojas.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), blob, ancho: lienzo.width, alto: lienzo.height, textos: t });
    lienzo.width = lienzo.height = 0;
  }
  paginas = g = null;
  const titulo = `${CLUB.siglas} Entreno ${diaISO(aFecha(e.fecha))} ${e.titulo}`;
  return { fichero: new File([crearPdf(hojas, titulo)], `${titulo.replace(/[\\/:*?"<>|]/g, '')}.pdf`, { type: 'application/pdf' }), vistas: hojas.map(h => h.blob) };
}

export async function hojaEntreno(e) {
  const { fichero, vistas } = await crearHoja(e);
  const urls = vistas.map(v => URL.createObjectURL(v));
  hoja({
    titulo: 'Hoja del entreno', boton: matchMedia('(pointer: coarse)').matches ? 'Compartir o guardar' : 'Descargar PDF',
    cuerpo: html`<div class="informe-vista">${urls.map((u, i) => html`<img src="${u}" alt="Página ${i + 1} de la hoja" width="${ANCHO}" height="${ALTO}">`)}</div><p class="informe-nota">${plural(urls.length, 'página')} en A4</p>`,
    alEnviar: () => entregar(fichero),
  }).addEventListener('close', () => urls.forEach(u => URL.revokeObjectURL(u)));
}
