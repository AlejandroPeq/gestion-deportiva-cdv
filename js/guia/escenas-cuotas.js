// Escenas de la guía sobre la disponibilidad y las cuotas, para el equipo y para los gestores.
// Los segundos de cada paso (js/guia/temas.js) son los de estas líneas de tiempo.
import { linea } from '../escenas.js';
import {
  movil, texto, caja, ico, boton, cara, hecho, aparece, entre, nace, pulsa, pantalla, cabecera, titulo, menu, pestanas, club, accion, fila, aviso, hojita, tapa,
  BLANCO, TINTA, SUAVE, SUP2, SUP3, AZUL, NOCHE, CLARO, GENTE, BOTON_MENU, enPanel, panelMenu,
} from './piezas.js';

const FUERA = [230, 250], ROSA = '#ff7f98', LILA = '#c7cef5';
const MARCAS = [['hecho', AZUL, BLANCO], ['duda', LILA, TINTA], ['cerrar', ROSA, TINTA]];
/** Los tres botones de una fila. `elige`: [cuál, segundo]. */
const tres = (t, y, elige) => MARCAS.map(([i, f, tinta], k) => { const x = 122 + k * 25;
  return `<circle cx="${x}" cy="${y}" r="10.5" fill="${SUP3}"/>${ico(i, x, y, 10)}${elige?.[0] === k ? nace(t, elige[1], x, y, `<circle r="10.5" fill="${f}"/>${ico(i, 0, 0, 10, tinta, 2.6)}`) : ''}`; }).join('');
const dia = (y, n, uno, dos) => `${texto(27, y + 1, n, { t: 15, peso: 600, ancla: 'middle' })}${texto(27, y + 10, 'dic', { t: 7, color: SUAVE, ancla: 'middle' })}${texto(44, y - 1, uno, { t: 9.5, peso: 600 })}${texto(44, y + 9, dos, { t: 7.5, peso: 400, color: SUAVE })}`;
const barra = (t, y, x, w, color, s, h = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${color}">${t.anim('width', [[s, 0], [s + .7, w]])}</rect>`;

// ---- El jugador dice si puede ir -------------------------------------------------------
export function escenaDisponibilidad() {
  const t = linea(13);
  const semana = `${titulo('Inicio')}${caja(12, 66, 176, 124, { r: 18, f: NOCHE })}${texto(24, 84, '¿Puedes ir?', { t: 11, peso: 600 })}
    ${[[106, '22', 'Entreno', 'Martes, 21:00'], [136, '24', 'Entreno', 'Jueves, 21:00'], [166, '26', 'Partido', 'Sábado, 12:00']].map(a => dia(...a)).join('')}
    ${tres(t, 106, [2, 4.5])}${tres(t, 136)}${tres(t, 166, [0, 2.6])}`;
  const nota = `${texto(16, 126, 'Cuéntales el motivo', { t: 9, color: SUAVE })}${caja(14, 134, 172, 30, { r: 11, f: SUP2 })}${aparece(t, 7.4, texto(26, 153, 'Turno de tarde'), { dy: 0 })}${pulsa(t, 100, 198, 9, boton(100, 198, 172, 'Guardar', { h: 28, t: 11 }))}`;
  const listo = `${titulo('Disponibilidad')}${caja(12, 68, 176, 70, { r: 18, f: NOCHE })}${texto(24, 87, 'Sábado, 12:00', { t: 11, peso: 600 })}
    ${[['Puedo', AZUL, BLANCO], ['No lo sé', SUP3, BLANCO], ['No puedo', SUP3, BLANCO]].map(([s, f, c], i) => boton(47 + i * 53, 114, 48, s, { f, tinta: c, h: 30, t: 8.5 })).join('')}
    ${fila(146, { ic: 'entrenos', uno: 'Entreno del martes', dos: 'Turno de tarde', lado: `<circle cx="172" cy="162" r="9" fill="${ROSA}"/>${ico('cerrar', 172, 162, 9, TINTA, 2.6)}` })}`;
  return movil(t, `${pantalla(t, 0, 9.4, semana)}${pantalla(t, 9.7, null, listo)}${cabecera()}${menu(t, [[0, 'inicio']])}${hojita(t, 6, 9.4, 86, 'Entreno del martes', nota)}
    ${aparece(t, 5, `${boton(100, 183, 150, 'Anotado: no vas · Añadir motivo', { h: 22, t: 8 })}`, { hasta: 6 })}`, {
    texto: 'Un toque para decir si puedes ir a cada entreno y al partido', foto: 5.5,
    mano: [[[0, FUERA], [2, [122, 168]], [3, [122, 168]], [4, [172, 108]], [4.8, [172, 108]], [5.5, [140, 184]], [6.2, [140, 184]], [8.4, [110, 200]], [9.2, [110, 200]], [10.2, FUERA]], [2.6, 4.5, 5.8, 9]],
  });
}

// ---- El gestor ve con quién cuenta -------------------------------------------------------
export function escenaQuienPuede() {
  const t = linea(13.5);
  const bola = (x, c, s, n) => `<circle cx="${x}" cy="128" r="3" fill="${c}"/>${texto(x + 6, 131, `${s} ${n}`, { t: 7.5, peso: 400, color: SUAVE })}`;
  const recuento = `${titulo('Disponibilidad')}${caja(12, 68, 176, 126, { r: 18 })}
    ${entre(t, 0, 5.2, texto(24, 101, '11', { t: 28, peso: 600 }))}${entre(t, 5.2, null, texto(24, 101, '14', { t: 28, peso: 600 }))}${texto(64, 100, 'pueden ir', { t: 10, color: SUAVE })}
    ${caja(24, 110, 152, 8, { r: 3, f: SUP3 })}<g>${barra(t, 110, 24, 84, AZUL, .4, 8)}</g>${aparece(t, 5.2, caja(108, 110, 22, 8, { r: 0, f: AZUL }), { dy: 0 })}${aparece(t, 1, `${caja(132, 110, 9, 8, { r: 0, f: LILA })}${caja(143, 110, 14, 8, { r: 0, f: ROSA })}`, { dy: 0 })}
    ${bola(26, AZUL, 'Pueden', '')}${bola(72, LILA, 'Dudan', '1')}${bola(116, ROSA, 'No', '2')}
    ${pulsa(t, 45, 158, 3.2, accion(45, 158, 'campana', 'Avisar'))}${accion(100, 158, 'compartir', 'Compartir')}${pulsa(t, 155, 158, 6.5, accion(155, 158, 'plantilla', 'Convocar'))}`;
  const convocar = `${titulo('Convocatoria')}${pulsa(t, 100, 82, 8.5, boton(100, 82, 176, 'Marcar a los que pueden', { h: 28, f: SUP2, tinta: BLANCO }))}
    ${[0, 1, 2].map(i => fila(102 + i * 35, { i, uno: GENTE[i], dos: ['Puede', 'No puede: trabaja', 'Puede'][i], lado: `<circle cx="172" cy="${118 + i * 35}" r="8" fill="none" stroke="${SUP3}" stroke-width="2"/>${i === 1 ? '' : nace(t, 8.7 + i * .15, 172, 118 + i * 35, hecho(0, 0, 9))}` })).join('')}`;
  return movil(t, `${pantalla(t, 0, 6.6, recuento)}${pantalla(t, 6.9, null, convocar)}${cabecera()}${menu(t, [[0, 'partidos', false]])}${aviso(t, 3.8, 6.4, '¿Puedes ir el sábado?', 'Dilo con un toque')}`, {
    texto: 'Cuántos pueden ir, un aviso a los que faltan y la convocatoria medio hecha', foto: 5.8,
    mano: [[[0, FUERA], [2.4, [47, 160]], [3.6, [47, 160]], [4.4, FUERA], [5.4, FUERA], [6.1, [157, 160]], [6.7, [157, 160]], [8, [130, 84]], [9, [130, 84]], [10.2, FUERA]], [3.2, 6.5, 8.5]],
  });
}

// ---- Las cuotas, para todos --------------------------------------------------------------
/** Las caras de una cuota. `cuando(i)`: segundo en el que paga, 0 si ya ha pagado o null si debe. */
const caras = (t, cuando) => [0, 1, 2, 3, 4, 5].map(i => { const x = 42 + (i % 3) * 58, y = 86 + Math.floor(i / 3) * 40, s = cuando(i);
  const pagado = `${caja(x - 26, y - 14, 52, 36, { r: 11, f: '#1a2650' })}${cara(x, y, 10, i)}${texto(x, y + 18, GENTE[i], { t: 7, ancla: 'middle' })}${hecho(x + 9, y + 6, 5)}`;
  return `${caja(x - 26, y - 14, 52, 36, { r: 11, f: SUP2 })}${cara(x, y, 10, i)}${texto(x, y + 18, GENTE[i], { t: 7, ancla: 'middle', color: ROSA })}${s == null ? '' : s ? entre(t, s, null, pagado) : pagado}`; }).join('');

export function escenaCuotas() {
  const t = linea(12);
  const inicio = `${titulo('Inicio')}${caja(12, 68, 176, 70, { r: 16, f: AZUL })}${texto(24, 88, 'Próximo partido', { t: 9 })}${texto(24, 110, 'Domingo, 12:00', { t: 16, peso: 600 })}${caja(12, 144, 84, 46, { r: 14 })}${caja(104, 144, 84, 46, { r: 14 })}`;
  const total = `${titulo('Cuotas')}${caja(12, 66, 176, 74, { r: 18, f: NOCHE })}${texto(24, 82, 'Por cobrar', { t: 8.5, color: CLARO })}${texto(24, 108, '120 €', { t: 24, peso: 600 })}
    ${caja(24, 119, 152, 8, { r: 4, f: SUP3 })}${barra(t, 119, 24, 104, AZUL, 3.4, 8)}
    ${caja(12, 146, 176, 40, { r: 14, f: '#d9d0ff' })}${cara(32, 166, 11, 1)}${texto(50, 163, 'Debes 20 €', { t: 11, peso: 600, color: TINTA })}${texto(50, 175, 'Cuota de enero, hasta el 31 ene', { t: 7.5, color: '#4a5170' })}`;
  const quien = `${texto(14, 56, 'Cuota de enero', { t: 13, peso: 600 })}${texto(186, 56, '4 de 6', { t: 9, color: SUAVE, ancla: 'end' })}${caras(t, i => (i === 1 || i === 4 ? null : 0))}${caja(14, 162, 172, 8, { r: 4, f: SUP3 })}${barra(t, 162, 14, 115, AZUL, 7, 8)}`;
  return movil(t, `${pantalla(t, 0, 2.8, inicio)}${pantalla(t, 3.1, 6.4, total)}${pantalla(t, 6.7, null, quien)}${tapa}${cabecera()}${menu(t, [[0, 'inicio'], [2.5, 'cuotas']])}${entre(t, 2.9, null, pestanas(t, ['Cuotas', 'Ropa', 'Ideas'], [[0, 0]]))}${panelMenu(t, 1.4, 2.5, 'inicio')}`, {
    texto: 'Lo que debes, lo que falta por cobrar y quién ha pagado cada cuota', foto: 5,
    mano: [[[0, FUERA], [1, BOTON_MENU], [1.6, BOTON_MENU], [2.1, enPanel('cuotas')], [2.7, enPanel('cuotas')], [3.8, FUERA], [5, [150, 160]], [5.6, [150, 160]], [6.4, [150, 90]], [7.4, FUERA]], [1.3, 2.4], [[5.6, 6.4]]],
  });
}

// ---- Llevar las cuotas ---------------------------------------------------------------------
export function escenaLlevarCuotas() {
  const t = linea(12.5);
  const alta = `${caja(14, 82, 172, 30, { r: 11, f: SUP2 })}${texto(26, 101, 'Cuota de enero')}${caja(14, 118, 172, 30, { r: 11, f: SUP2 })}${texto(26, 137, '20 € cada uno')}${GENTE.map((_, i) => nace(t, 1.4 + i * .1, 30 + i * 28, 170, cara(0, 0, 11, i))).join('')}${pulsa(t, 100, 207, 3, boton(100, 207, 172, 'Crear cuota', { h: 28, t: 11 }))}`;
  const pagan = { 0: 5, 2: 6, 4: 7 }, cobrado = [[0, 4.99, '0 de 6'], [5, 5.99, '1 de 6'], [6, 6.99, '2 de 6'], [7, null, '3 de 6']];
  const cuotas = `${texto(14, 56, 'Cuota de enero', { t: 13, peso: 600 })}${pulsa(t, 174, 52, 8.6, `<circle cx="174" cy="52" r="11" fill="${SUP2}"/>${ico('campana', 174, 52, 12)}`)}${cobrado.map(([a, b, s]) => entre(t, a, b, texto(156, 56, s, { t: 9, color: SUAVE, ancla: 'end' }))).join('')}${caras(t, i => pagan[i] ?? null)}`;
  const bloqueo = `<rect width="200" height="270" fill="${NOCHE}"/><rect width="200" height="270" fill="#060709" fill-opacity=".45"/>${texto(100, 70, '18:30', { t: 40, peso: 600, ancla: 'middle' })}${texto(100, 88, 'lunes, 11 de enero', { t: 9, peso: 400, ancla: 'middle', color: CLARO })}`;
  return movil(t, `${pantalla(t, 0, 9.2, cuotas)}${tapa}${cabecera()}${club(t, 0, true)}${hojita(t, .5, 3.5, 44, 'Nueva cuota', alta)}<g opacity="0">${t.ver(9.5)}${bloqueo}</g>${aviso(t, 10.1, null, 'Cuota de 20 € por pagar', 'Cuota de enero, hasta el 31 de enero', 112)}`, {
    texto: 'Crea una cuota, marca quién paga y avisa a los demás', foto: 7.6,
    mano: [[[0, FUERA], [2.3, [110, 209]], [3.3, [110, 209]], [4.6, [42, 90]], [5.2, [42, 90]], [5.7, [158, 90]], [6.2, [158, 90]], [6.7, [100, 130]], [7.4, [100, 130]], [8.2, [174, 54]], [9, [174, 54]], [10, FUERA]], [3, 5, 6, 7, 8.6]],
  });
}
