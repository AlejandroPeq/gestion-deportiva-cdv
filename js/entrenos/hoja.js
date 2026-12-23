// La hoja del entreno en PDF: blanca, para imprimir y llevar al campo. Cada ejercicio con su
// pizarra, tiempos, intensidad, explicación y quién va en cada sitio.
import { CLUB } from '../config.js';
import { diaLargo, hora, plural, aliasCorto, diaISO, aFecha } from '../ui.js';
import { g, M, UTIL, FIN, C, nuevaPagina, membrete, caja, txt, lineas, pies, componer, ensenar } from '../papel.js';
import { aLienzo, altoDe } from './campo.js';
import { CATEGORIAS, INTENSIDAD } from './catalogo.js';
import { bloquesDe, tableroDe, sumaMinutos, finDe, asistentes, rotulos } from './datos.js';

const hhmm = t => hora(new Date(t).toISOString());

const cabecera = (e, escudo) => membrete(escudo, 'Entrenamiento', diaLargo(e.fecha), `${hora(e.fecha)} – ${hhmm(finDe(e))}${e.lugar ? ` · ${e.lugar}` : ''}`);

async function dibujarHoja(e, escudo) {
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
    .map(([n, k]) => [n, lista.filter(a => a.estado === k).map(a => aliasCorto(a.jugador) + (a.baja && k !== 'VIENE' ? ` (${a.baja.toLowerCase()})` : ''))]).filter(([, l]) => l.length);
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

  pies(`${CLUB.siglas} · ${e.titulo}`);
}

export async function hojaEntreno(e) {
  ensenar('Hoja del entreno', await componer(`${CLUB.siglas} Entreno ${diaISO(aFecha(e.fecha))} ${e.titulo}`, escudo => dibujarHoja(e, escudo)));
}
