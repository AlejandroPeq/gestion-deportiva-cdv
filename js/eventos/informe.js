// Informe de un evento en PDF, para el restaurante: cuántos van, qué comen y cuánto es. En hoja blanca,
// como la de los entrenos (js/papel.js). No lleva nombres, pagos ni el bote: son cosa del equipo.
import { guardar } from '../datos.js';
import { alias, avatar, aFecha, dia, diaISO, diaLargo, hora, html, mensaje, plural } from '../ui.js';
import { ANCHO } from '../pdf.js';
import { g, M, UTIL, FIN, C, nuevaPagina, membrete, caja, txt, lineas, pies, componer, ensenar } from '../papel.js';
import { CLUB } from '../config.js';
import { tipoDe } from '../eventos.js';
import * as ev from './calculos.js';

const IZQ = M + 16, DER = ANCHO - M - 14;

function dibujar(e, escudo) {
  const o = ev.decidida(e.id, 'PLAN'), c = ev.cuenta(e), n = c.n, elegir = ev.porElegir(o), faltan = elegir.length ? ev.sinElegir(e) : 0;
  const s = ev.sitio(e), direccion = ev.legible(s.direccion);
  const arriba = () => {
    nuevaPagina();
    return membrete(escudo, tipoDe(e).texto, e.fecha ? diaLargo(e.fecha) : 'Día por confirmar', [e.fecha && hora(e.fecha), s.lugar].filter(Boolean).join(' · '));
  };
  /** Fondo de una tarjeta de alto `h`, con su filo azul. Si no cabe, pasa de página. */
  const tarjeta = h => {
    if (y + h > FIN) y = arriba();
    caja(M, y, UTIL, h, 10, C.caja);
    caja(M, y + 12, 3, h - 24, 1.5, C.azul);
  };
  const rotulo = (t, yy) => txt(t.toUpperCase(), IZQ, yy, { cuerpo: 8, peso: 600, color: C.azul, max: UTIL - 120 });

  let y = arriba();
  lineas(e.titulo, UTIL, 24, 600).slice(0, 3).forEach((l, i) => { y += i ? 28 : 18; txt(l, M, y, { cuerpo: 24, peso: 600 }); });
  y += 12;
  const donde = [s.lugar, direccion].filter(Boolean).join(' · ');
  if (donde) for (const l of lineas(donde, UTIL, 11).slice(0, 3)) { y += 15; txt(l, M, y, { cuerpo: 11, color: C.suave }); }
  y += 18;
  // La barra: cuántos han elegido ya
  if (elegir.length && n) {
    const w = UTIL * (n - faltan) / n;
    caja(M, y, UTIL, 8, 2, C.linea);
    if (w) caja(M, y, w, 8, 2, C.azul);
    y += 22;
  }
  txt([plural(n, 'persona'), elegir.length && (faltan ? `${n - faltan} de ${n} han elegido sus platos` : 'todos han elegido sus platos'), c.precio != null && `${ev.euros(c.precio)} por persona`].filter(Boolean).join(' · '), M, y, { cuerpo: 9.5, color: C.suave });
  y += 18;

  // Platos a elegir: cuántos de cada uno
  for (const { grupo, platos } of elegir.length ? ev.pedido(e).grupos : []) {
    const filas = platos.map(([p, k]) => [lineas(p, UTIL - 90, 11, 600), k]), h = 38 + filas.reduce((t, [ls]) => t + 11 + ls.length * 14, 0);
    tarjeta(h);
    rotulo(grupo, y + 24);
    let yy = y + 30;
    filas.forEach(([ls, k], i) => {
      const alto = 11 + ls.length * 14, color = k ? C.texto : C.suave;
      if (i) { g.fillStyle = C.linea; g.fillRect(IZQ, yy, DER - IZQ, .8); }
      ls.forEach((l, j) => txt(l, IZQ, yy + 16.5 + j * 14, { cuerpo: 11, peso: k ? 600 : 400, color }));
      txt(k, DER, yy + alto / 2 + 5.6, { cuerpo: 16, peso: 600, a: 'right', color });
      yy += alto;
    });
    y += h + 10;
  }

  // Lo que es igual para todos: entrantes al centro, bebida…
  for (const { grupo, platos } of (o?.platos ?? []).filter(x => !elegir.includes(x) && x.platos.length)) {
    const ls = platos.flatMap(p => lineas(p, UTIL - 30, 11)), h = 40 + ls.length * 15;
    tarjeta(h);
    rotulo(grupo, y + 24);
    txt('Para todos', DER, y + 24, { cuerpo: 8.5, color: C.suave, a: 'right' });
    ls.forEach((l, i) => txt(l, IZQ, y + 42 + i * 15, { cuerpo: 11 }));
    y += h + 10;
  }

  // La cuenta
  tarjeta(72);
  rotulo('La cuenta', y + 24);
  txt(o?.titulo ?? e.titulo, IZQ, y + 42, { cuerpo: 13, peso: 600, max: UTIL - 170 });
  txt(c.precio == null ? 'Precio por confirmar' : `${plural(n, 'persona')} × ${ev.euros(c.precio)}`, IZQ, y + 57, { cuerpo: 9.5, color: C.suave });
  if (c.precio != null) {
    txt('Total', DER, y + 24, { cuerpo: 8.5, color: C.suave, a: 'right' });
    txt(ev.euros(c.todo), DER, y + 50, { cuerpo: 24, peso: 600, a: 'right' });
  }
  pies(`${CLUB.siglas} · ${faltan ? 'Datos provisionales: queda gente por elegir · ' : ''}Generado el ${dia(diaISO())}`);
}

/** Enseña el informe. Desde aquí también se cierra el pedido, para que ya nadie cambie sus platos. */
export async function abrirInformeEvento(e) {
  const o = ev.decidida(e.id, 'PLAN'), hayPlatos = ev.porElegir(o).length > 0, sin = hayPlatos ? ev.pedido(e).sinPedir : [];
  const sinNombre = hayPlatos ? ev.sinElegir(e) - sin.length : 0; // acompañantes que aún no tienen registro
  const nombre = `${CLUB.siglas} ${e.titulo}${e.fecha ? ` ${diaISO(aFecha(e.fecha))}` : ''}`;
  ensenar(`Informe para ${tipoDe(e).mesa ? 'el restaurante' : 'el sitio'}`, await componer(nombre, escudo => dibujar(e, escudo)), {
    antes: sin.length + sinNombre > 0 && html`<div class="ev-sin-pedir"><span class="ev-caras">${sin.slice(0, 5).map(a => avatar(a.jugador))}</span><p>${sin.length + sinNombre === 1 ? 'Falta' : 'Faltan'} por elegir: ${[...sin.map(a => alias(a.jugador)), ...(sinNombre ? [`${plural(sinNombre, 'acompañante')} sin apuntar`] : [])].join(', ')}.</p></div>`,
    extra: hayPlatos && html`<button type="button" class="boton" data-cerrar-pedido>${e.platos_cerrados ? 'Reabrir pedido' : 'Cerrar pedido'}</button>`,
    alMontar(form, { cerrar, fallo }) {
      form.querySelector('[data-cerrar-pedido]')?.addEventListener('click', async () => {
        try { await guardar('eventos', { id: e.id, platos_cerrados: !e.platos_cerrados }); cerrar(); mensaje(e.platos_cerrados ? 'Pedido abierto' : 'Pedido cerrado: ya nadie puede cambiar sus platos'); } catch (err) { fallo(err.message); }
      });
    },
  });
}
