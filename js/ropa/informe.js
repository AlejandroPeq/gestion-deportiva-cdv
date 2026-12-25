// El pedido de ropa en PDF, para el proveedor: cuántas unidades de cada prenda y talla, y el detalle
// jugador a jugador con su talla y su dorsal. Y el pedido personal de un jugador, para la dirección. En hoja blanca, como la de los entrenos (js/papel.js).
import { alias, dia, diaISO, euros, plural } from '../ui.js';
import { ANCHO } from '../pdf.js';
import { g, M, UTIL, FIN, C, nuevaPagina, membrete, caja, txt, pies, componer, ensenar } from '../papel.js';
import { CLUB } from '../config.js';
import { estado } from '../datos.js';
import * as R from './calculos.js';

const IZQ = M + 16, DER = ANCHO - M - 14;

/** Las filas de una prenda: cada jugador con lo que lleva, por talla y dorsal. */
function filasDe(pr) {
  const orden = t => (R.TALLAS.includes(t) ? R.TALLAS.indexOf(t) : t ? 90 : 99);
  return R.entregasDe(pr.id).filter(e => e.jugador).map(e => ({
    dorsal: e.jugador.dorsal, jugador: alias(e.jugador),
    talla: R.tallaDe(e), cantidad: e.cantidad,
  })).sort((a, b) => orden(a.talla) - orden(b.talla) || (a.dorsal ?? 100) - (b.dorsal ?? 100));
}

function dibujar(p, escudo) {
  const prendas = R.prendasDe(p.id).map(pr => ({ pr, r: R.recuento(pr.id), filas: filasDe(pr) })).filter(x => x.filas.length);
  const unidades = prendas.reduce((s, x) => s + x.r.total, 0), sinTalla = prendas.reduce((s, x) => s + x.r.sinTalla, 0);
  const jugadores = new Set(prendas.flatMap(x => R.entregasDe(x.pr.id).map(e => e.jugador_id))).size;
  const importe = prendas.reduce((s, x) => s + (x.pr.precio ?? 0) * x.r.total, 0);
  const arriba = () => { nuevaPagina(); return membrete(escudo, 'Pedido de ropa', p.nombre, `Temporada ${p.temporada}${p.cierra ? ` · tallas hasta el ${dia(p.cierra)}` : ''}`); };
  const tarjeta = h => {
    if (y + h > FIN) y = arriba();
    caja(M, y, UTIL, h, 10, C.caja);
    caja(M, y + 12, 3, h - 24, 1.5, C.azul);
  };
  const rotulo = (t, yy) => txt(t.toUpperCase(), IZQ, yy, { cuerpo: 8, peso: 600, color: C.azul, max: UTIL - 160 });

  let y = arriba();
  txt(p.nombre, M, y + 18, { cuerpo: 24, peso: 600, max: UTIL });
  y += 38;
  txt([plural(prendas.length, 'prenda'), plural(unidades, 'unidad', 'unidades'), plural(jugadores, 'jugador', 'jugadores')].join(' · '), M, y, { cuerpo: 11, color: C.suave });
  y += 22;

  // El resumen: lo que hay que encargar de cada prenda, por tallas.
  for (const { pr, r } of prendas) {
    const chips = [...r.tallas, ...(r.sinTalla ? [['Sin talla', r.sinTalla]] : [])], porFila = 7, h = 50 + Math.ceil(chips.length / porFila) * 34;
    tarjeta(h);
    const tipo = R.TIPOS[pr.tipo]?.texto ?? 'Prenda';
    if (tipo.toLowerCase() !== pr.nombre.toLowerCase()) rotulo(tipo, y + 24);
    txt(pr.nombre, IZQ, y + 41, { cuerpo: 13, peso: 600, max: UTIL - 170 });
    txt([pr.dorsal && 'Con dorsal', pr.precio && `${euros(pr.precio)} la unidad`, (!pr.incluida || R.GRUPOS[pr.para]?.solo) && R.paraQuien(pr)].filter(Boolean).join(' · '), DER - 70, y + 24, { cuerpo: 8.5, color: C.suave, a: 'right' });
    txt(r.total, DER, y + 41, { cuerpo: 22, peso: 600, a: 'right' });
    txt('uds.', DER, y + 52, { cuerpo: 7.5, color: C.suave, a: 'right' });
    chips.forEach(([t, k], i) => {
      const x = IZQ + (i % porFila) * 62, yy = y + 54 + Math.floor(i / porFila) * 34, falta = t === 'Sin talla';
      caja(x, yy, 56, 28, 8, falta ? '#fde8ec' : '#fff');
      txt(t, x + 8, yy + 18, { cuerpo: falta ? 7.5 : 10, peso: 600, color: falta ? '#c4203a' : C.texto, max: 30 });
      txt(k, x + 49, yy + 18.5, { cuerpo: 12, peso: 600, color: falta ? '#c4203a' : C.azul, a: 'right' });
    });
    y += h + 10;
  }
  if (importe) {
    tarjeta(56);
    rotulo('Importe de las prendas con precio', y + 24);
    txt(euros(importe), DER, y + 36, { cuerpo: 20, peso: 600, a: 'right' });
    txt('Lo que pagan los jugadores por las opcionales', IZQ, y + 40, { cuerpo: 9.5, color: C.suave });
    y += 66;
  }

  // El detalle, prenda a prenda: quién, con qué talla, y lo que va a la espalda.
  for (const { pr, filas } of prendas) {
    const con = !!pr.dorsal, cols = con ? [[IZQ, 'Dorsal'], [IZQ + 46, 'Jugador']] : [[IZQ, 'Jugador']];
    const cabeza = () => {
      if (y + 64 > FIN) y = arriba();
      y += 14;
      txt(pr.nombre, M, y + 10, { cuerpo: 14, peso: 600, max: UTIL - 120 });
      txt(plural(filas.length, 'jugador', 'jugadores'), ANCHO - M, y + 10, { cuerpo: 9, color: C.suave, a: 'right' });
      y += 26;
      caja(M, y, UTIL, 20, 6, C.caja);
      for (const [x, t] of [...cols, [DER - 72, 'Talla']]) txt(t.toUpperCase(), x, y + 13.5, { cuerpo: 7.5, peso: 600, color: C.suave });
      txt('UDS.', DER, y + 13.5, { cuerpo: 7.5, peso: 600, color: C.suave, a: 'right' });
      y += 20;
    };
    cabeza();
    filas.forEach((f, i) => {
      if (y + 19 > FIN) { y = arriba(); cabeza(); }
      if (i) { g.fillStyle = C.linea; g.fillRect(IZQ, y, DER - IZQ, .6); }
      const base = y + 13;
      if (con) {
        txt(f.dorsal ?? '—', IZQ, base, { cuerpo: 10, peso: 600, color: C.azul });
        txt(f.jugador, IZQ + 46, base, { cuerpo: 10, max: 300 });
      } else txt(f.jugador, IZQ, base, { cuerpo: 10, max: 300 });
      txt(f.talla ?? 'Falta', DER - 72, base, { cuerpo: 10, peso: 600, color: f.talla ? C.texto : '#c4203a', max: 50 });
      txt(f.cantidad, DER, base, { cuerpo: 10, peso: 600, a: 'right' });
      y += 19;
    });
    y += 8;
  }
  pies(`${CLUB.siglas} · ${sinTalla ? `Faltan ${plural(sinTalla, 'talla')} por elegir · ` : ''}Generado el ${dia(diaISO())}`);
}

/** Enseña el PDF del pedido, listo para mandarlo al proveedor. */
export async function abrirInformePedido(p) {
  const nombre = `${CLUB.siglas} ${p.nombre} ${p.temporada.replace('/', '-')}`;
  ensenar('Pedido para el proveedor', await componer(nombre, escudo => dibujar(p, escudo)));
}

// ---- Pedido personal: el que hace un jugador por su cuenta, para dárselo a la dirección ----------
function dibujarPersonal(p, escudo) {
  const j = estado.jugadores.find(x => x.id === p.jugador_id), quien = j ? alias(j) : 'Jugador';
  const lineas = R.lineasDe(p.id), unidades = R.unidadesDe(p.id);
  const sinPrecio = lineas.filter(l => !l.precio).length;
  const arriba = () => { nuevaPagina(); return membrete(escudo, 'Pedido personal de ropa', quien, `${j?.dorsal != null ? `Dorsal ${j.dorsal} · ` : ''}${dia(p.created_at.slice(0, 10))}`); };
  let y = arriba();
  txt(`Pedido de ${quien}`, M, y + 18, { cuerpo: 24, peso: 600, max: UTIL });
  y += 38;
  txt([plural(lineas.length, 'prenda'), plural(unidades, 'unidad', 'unidades'), R.ESTADOS_PERSONAL[p.estado]].join(' · '), M, y, { cuerpo: 11, color: C.suave });
  y += 22;

  // Cada prenda, como una tarjeta: qué es, talla, dorsal, unidades y lo que cuesta.
  for (const l of lineas) {
    const h = 62;
    if (y + h > FIN) y = arriba();
    caja(M, y, UTIL, h, 10, C.caja);
    caja(M, y + 12, 3, h - 24, 1.5, C.azul);
    const tipo = R.TIPOS[l.tipo]?.texto ?? 'Prenda';
    if (tipo.toLowerCase() !== l.nombre.toLowerCase()) txt(tipo.toUpperCase(), IZQ, y + 22, { cuerpo: 8, peso: 600, color: C.azul });
    txt(l.nombre, IZQ, y + 37, { cuerpo: 13, peso: 600, max: 190 });
    txt(l.precio ? `${euros(l.precio)} la unidad` : 'Sin precio', IZQ, y + 51, { cuerpo: 8.5, color: C.suave });
    // Fichas: talla y dorsal.
    const fichas = [['Talla', l.talla ?? 'Única'], ...(l.dorsal != null ? [['Dorsal', String(l.dorsal)]] : [])];
    fichas.forEach(([t, v], i) => {
      const x = IZQ + 210 + i * 76;
      caja(x, y + 14, 68, 34, 8, '#fff');
      txt(t.toUpperCase(), x + 9, y + 26, { cuerpo: 6.5, peso: 600, color: C.suave });
      txt(v, x + 9, y + 42, { cuerpo: 12, peso: 600, color: t === 'Dorsal' ? '#c4203a' : C.texto, max: 52 });
    });
    txt(`×${l.cantidad}`, DER - 92, y + 38, { cuerpo: 15, peso: 600, a: 'right' });
    txt(l.precio ? euros(l.precio * l.cantidad) : '—', DER, y + 38, { cuerpo: 15, peso: 600, a: 'right', color: l.precio ? C.texto : C.suave });
    y += h + 8;
  }

  // El total, y lo que queda por saber.
  if (y + 74 > FIN) y = arriba();
  caja(M, y, UTIL, 64, 10, C.azul);
  txt('TOTAL', IZQ, y + 25, { cuerpo: 8, peso: 600, color: '#fff' });
  txt(p.importe ? (R.pagado(p) ? 'Pagado en Cuotas' : 'Apuntado como cargo en Cuotas') : 'Sin importe: la dirección dirá el precio', IZQ, y + 44, { cuerpo: 10, color: '#fff', max: 300 });
  txt(p.importe ? euros(p.importe) : '—', DER, y + 42, { cuerpo: 24, peso: 600, color: '#fff', a: 'right' });
  y += 74;
  if (p.importe && sinPrecio) { txt(`${plural(sinPrecio, 'prenda', 'prendas')} sin precio todavía: no ${sinPrecio === 1 ? 'entra' : 'entran'} en el total.`, M, y + 4, { cuerpo: 9, color: C.suave }); y += 18; }

  if (p.nota) {
    if (y + 60 > FIN) y = arriba();
    y += 8;
    txt('NOTA PARA LA DIRECCIÓN', M, y + 6, { cuerpo: 8, peso: 600, color: C.azul });
    y = renglonesNota(p.nota, y + 22);
  }
  // Para firmar al recibirlo.
  if (y + 70 > FIN) y = arriba();
  y += 16;
  [['Recibido por la dirección', M], ['Entregado al jugador', M + UTIL / 2 + 6]].forEach(([t, x]) => {
    caja(x, y, UTIL / 2 - 6, 52, 8, C.caja);
    txt(t.toUpperCase(), x + 12, y + 16, { cuerpo: 7, peso: 600, color: C.suave });
    txt('Fecha y firma', x + 12, y + 42, { cuerpo: 8, color: C.suave });
  });
  pies(`${CLUB.siglas} · Pedido personal de ${quien} · Generado el ${dia(diaISO())}`);
}
// La nota, partida en renglones.
function renglonesNota(texto, y) {
  const palabras = String(texto).split(/\s+/), renglones = [];
  let r = '';
  for (const w of palabras) { if ((r + ' ' + w).trim().length > 95) { renglones.push(r); r = w; } else r = (r + ' ' + w).trim(); }
  if (r) renglones.push(r);
  renglones.forEach(t => { txt(t, M, y, { cuerpo: 10.5, max: UTIL }); y += 15; });
  return y;
}

/** Enseña el PDF del pedido personal, a nombre del jugador y con el total. */
export async function abrirInformePersonal(p) {
  const j = estado.jugadores.find(x => x.id === p.jugador_id);
  const nombre = `${CLUB.siglas} Pedido de ropa ${j ? alias(j) : ''} ${p.created_at.slice(0, 10)}`.trim();
  ensenar('Pedido para la dirección', await componer(nombre, escudo => dibujarPersonal(p, escudo)));
}
