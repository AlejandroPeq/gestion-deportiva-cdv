// Escenas de la guía sobre los entrenos de la plantilla: la semana y las jugadas de estrategia.
// Los segundos de cada paso (js/guia/temas.js) son los de estas líneas de tiempo.
import { linea } from '../escenas.js';
import { movil, texto, caja, ico, boton, aparece, entre, nace, pantalla, cabecera, titulo, hecho, menu, pestanas, enPestana, BLANCO, TINTA, SUAVE, SUP, SUP2, SUP3, AZUL, CIELO, NOCHE, CLARO } from './piezas.js';

const FUERA = [230, 250], CAMPO = '#0f1a47', FRANJA = '#132154', NARANJA = '#ff7a4d';

/** Un trozo de campo con su área, como el de la pizarra. */
const campo = (x, y, w, h) => `${caja(x, y, w, h, { r: 12, f: CAMPO })}${[0, 2, 4].map(i => `<rect x="${x}" y="${y + i * h / 6}" width="${w}" height="${h / 6}" fill="${FRANJA}"/>`).join('')}
  <path d="M${x + w * .2} ${y}V${y + h * .38}H${x + w * .8}V${y}M${x + w * .36} ${y}V${y + h * .14}H${x + w * .64}V${y}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1"/>`;
const ficha = (x, y, f, tinta, n, r = 6) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${f}"/>${texto(0, r * .45, String(n), { t: r * 1.15, peso: 700, color: tinta, ancla: 'middle' })}</g>`;
/** El halo de «Tú» que late alrededor de la ficha del jugador. */
const halo = t => `<circle r="9" fill="#fff" fill-opacity=".16"/><circle r="8" fill="none" stroke="#fff" stroke-width="1.2">${t.anim('r', [[0, 7], [1.2, 13], [1.21, 7], [2.4, 13], [2.41, 7], [3.6, 13], [3.61, 7], [4.8, 13], [4.81, 7], [6, 13], [6.01, 7], [7.2, 13], [7.21, 7], [8.4, 13], [8.41, 7], [9.6, 13], [9.61, 7], [10.8, 13], [10.81, 7], [12, 13]])}${t.anim('opacity', [[0, 1], [1.2, 0], [1.21, 1], [2.4, 0], [2.41, 1], [3.6, 0], [3.61, 1], [4.8, 0], [4.81, 1], [6, 0], [6.01, 1], [7.2, 0], [7.21, 1], [8.4, 0], [8.41, 1], [9.6, 0], [9.61, 1], [10.8, 0], [10.81, 1], [12, 0]])}</circle>`;

// ---- El jugador: su entreno y la estrategia ---------------------------------------------
export function escenaEstrategia() {
  const t = linea(13);
  const tres = ['Puedo', 'No lo sé', 'No puedo'].map((s, i) => boton(47 + i * 53, 172, 48, s, { f: '#2b3a7a', tinta: BLANCO, h: 30, t: 8 })).join('')
    + nace(t, 1.8, 47, 172, boton(0, 0, 48, 'Puedo', { f: AZUL, tinta: BLANCO, h: 30, t: 8 }));
  const semana = `${titulo('Entrenos')}${caja(12, 66, 176, 128, { r: 20, f: NOCHE })}${texto(24, 84, 'Próximo entreno', { t: 8.5, color: CLARO })}
    ${texto(24, 108, 'Martes 22', { t: 19, peso: 600 })}${texto(24, 123, '20:30 – 22:00 · Campo 2', { t: 8.5, color: CLARO })}
    ${[['1', 'días'], ['04', 'horas'], ['32', 'min']].map(([n, u], i) => `${texto(24 + i * 34, 145, n, { t: 15, peso: 600 })}${texto(24 + i * 34, 154, u, { t: 6.5, color: CLARO })}`).join('')}${tres}`;
  const tarjeta = (x, nombre, sabida) => `${caja(x, 108, 84, 92, { r: 14, f: SUP })}${campo(x, 108, 84, 54)}
    ${ficha(x + 22, 132, BLANCO, TINTA, 4, 4.5)}${ficha(x + 56, 124, AZUL, '#fff', 9, 4.5)}${ficha(x + 44, 146, BLANCO, TINTA, 7, 4.5)}
    ${texto(x + 8, 176, nombre, { t: 8.5, peso: 600 })}${texto(x + 8, 188, 'Balón parado', { t: 7, color: SUAVE })}
    ${sabida ? `${caja(x + 6, 113, 42, 13, { r: 6.5, f: AZUL })}${texto(x + 27, 122.5, 'Me la sé', { t: 6.5, peso: 600, ancla: 'middle' })}` : ''}`;
  const lista = `${titulo('Estrategia')}${caja(12, 64, 176, 36, { r: 14, f: NOCHE })}
    <circle cx="32" cy="82" r="11" fill="none" stroke="${SUP3}" stroke-width="4"/><circle cx="32" cy="82" r="11" fill="none" stroke="${AZUL}" stroke-width="4" stroke-linecap="round" stroke-dasharray="69" stroke-dashoffset="46" transform="rotate(-90 32 82)"/>
    ${texto(50, 80, '2 de 6', { t: 11, peso: 600 })}${texto(50, 91, 'Te sabes 2 jugadas', { t: 7.5, color: CLARO })}
    ${tarjeta(12, 'Córner corto', true)}${tarjeta(104, 'Falta lateral', false)}`;
  // La jugada: el centro al primer palo y tú, con tu halo, atacando el balón.
  const yo = `<g transform="translate(118 150)"><g>${t.mover([[8.6, [0, 0]], [9.8, [-34, -52]], [11.6, [-34, -52]], [12.2, [0, 0]]])}${halo(t)}${ficha(0, 0, BLANCO, TINTA, 9)}</g></g>`;
  const balon = `<g transform="translate(178 70)"><g>${t.mover([[8.6, [0, 0]], [9.8, [-94, 22]], [11.6, [-94, 22]], [12.2, [0, 0]]])}<circle r="3.2" fill="#fff" stroke="${TINTA}" stroke-width=".8"/></g></g>`;
  const jugada = `${texto(12, 52, 'Córner al primer palo', { t: 13, peso: 600 })}${campo(12, 60, 176, 120)}
    ${ficha(60, 140, BLANCO, TINTA, 4)}${ficha(150, 120, BLANCO, TINTA, 5)}${ficha(98, 78, NARANJA, TINTA, 1)}${ficha(140, 92, NARANJA, TINTA, 3)}${ficha(76, 104, NARANJA, TINTA, 6)}${yo}${balon}
    ${caja(12, 186, 176, 34, { r: 14, f: SUP })}<circle cx="30" cy="203" r="9" fill="#fff"/>${texto(30, 206, 'Tú', { t: 7, peso: 700, color: TINTA, ancla: 'middle' })}${texto(46, 200, 'Sales con peto blanco', { t: 8.5, peso: 600 })}${texto(46, 211, 'Con Leo y Nico', { t: 7.5, color: SUAVE })}
    ${caja(12, 226, 176, 32, { r: 14, f: SUP2 })}${entre(t, 7.8, 10.9, `<circle cx="30" cy="242" r="9" fill="none" stroke="${SUP3}" stroke-width="2"/>${texto(46, 245, '¿Te la sabes?', { t: 9.5, peso: 600 })}`)}
    ${aparece(t, 10.9, `${caja(12, 226, 176, 32, { r: 14, f: AZUL })}${hecho(30, 242, 9, { f: BLANCO, color: AZUL })}${texto(46, 245, 'Me la sé', { t: 9.5, peso: 600 })}`, { dy: 0 })}`;
  return movil(t, `${pantalla(t, 0, 3.8, semana)}${pantalla(t, 4.1, 7.6, lista)}${pantalla(t, 7.9, null, jugada)}${cabecera()}${entre(t, 0, 7.7, `${menu(t, [[0, 'entrenos']])}${pestanas(t, ['Semana', 'Estrategia'], [[0, 0], [3.7, 1]])}`)}`, {
    texto: 'Dices si vas al entreno, abres una jugada y la repasas hasta sabértela', foto: 9.9,
    mano: [[[0, FUERA], [1.2, [56, 174]], [2, [56, 174]], [3.3, enPestana(1, 2)], [4, enPestana(1, 2)], [6, [150, 150]], [7, [150, 150]], [8, FUERA], [10.2, [120, 242]], [11.1, [120, 242]], [12, FUERA]], [1.8, 3.7, 6.8, 10.9]],
  });
}

// ---- El gestor comparte una jugada --------------------------------------------------------
export function escenaCompartir() {
  const t = linea(9);
  const tarjeta = (x, nombre, s) => `${caja(x, 74, 84, 118, { r: 14, f: SUP })}${campo(x, 74, 84, 54)}
    ${ficha(x + 22, 98, BLANCO, TINTA, 4, 4.5)}${ficha(x + 56, 90, AZUL, '#fff', 9, 4.5)}
    ${texto(x + 8, 142, nombre, { t: 8.5, peso: 600 })}${texto(x + 8, 154, 'Balón parado', { t: 7, color: SUAVE })}
    ${boton(x + 21, 176, 32, 'Editar', { h: 20, t: 7 })}
    ${s ? `${boton(x + 60, 176, 42, 'Compartir', { f: SUP2, tinta: BLANCO, h: 20, t: 7 })}${nace(t, s, x + 60, 176, boton(0, 0, 42, 'Compartida', { f: NOCHE, tinta: CIELO, h: 20, t: 7 }))}`
      : boton(x + 60, 176, 42, 'Compartida', { f: NOCHE, tinta: CIELO, h: 20, t: 7 })}`;
  const gestor = `${titulo('Estrategia')}${tarjeta(12, 'Córner cerrado')}${tarjeta(104, 'Falta frontal', 2.4)}
    ${caja(12, 200, 176, 26, { r: 12, f: SUP })}${ico('candado', 26, 213, 11, CIELO)}${texto(38, 216, 'Nunca ven los entrenos', { t: 8, color: SUAVE })}`;
  const jugador = `${titulo('Estrategia')}${caja(12, 64, 176, 36, { r: 14, f: NOCHE })}${texto(24, 86, 'Ya la tiene toda la plantilla', { t: 9.5, peso: 600 })}
    ${caja(12, 108, 176, 112, { r: 16, f: SUP })}${campo(12, 108, 176, 76)}${ficha(60, 140, BLANCO, TINTA, 4)}${ficha(130, 128, AZUL, '#fff', 9)}${ficha(100, 160, BLANCO, TINTA, 7)}
    ${texto(22, 202, 'Falta frontal', { t: 10, peso: 600 })}${texto(22, 213, 'Balón parado', { t: 7.5, color: SUAVE })}`;
  return movil(t, `${pantalla(t, 0, 4.8, gestor)}${pantalla(t, 5.1, null, jugador)}${cabecera()}`, {
    texto: 'Comparte una jugada y la plantilla la tiene en su móvil para repasarla', foto: 3,
    mano: [[[0, FUERA], [1.6, [164, 176]], [2.6, [164, 176]], [3.6, FUERA]], [2.4]],
  });
}
