// Escenas de la guía sobre la sección Club: la ropa (para todos y para los gestores) y las ideas.
// Los segundos de cada paso (js/guia/temas.js) son los de estas líneas de tiempo.
import { linea } from '../escenas.js';
import {
  movil, texto, caja, ico, boton, cara, hecho, aparece, entre, nace, pulsa, pantalla, cabecera, titulo, menu, hojita, tapa, aviso,
  BLANCO, TINTA, SUAVE, SUP, SUP2, SUP3, AZUL, CIELO, NOCHE, CLARO, GENTE,
} from './piezas.js';

const FUERA = [230, 250], LILA = '#c7cef5';
// Siluetas pequeñas de las prendas (las mismas formas que js/ropa/dibujos.js, en 24 × 24).
const CAMISETA = 'M8 3.2l2-.7c.5 1.2 3.5 1.2 4 0l2 .7 4.5 3.6-2.2 3.1-1.9-1.2V21H7.6V8.7L5.7 9.9 3.5 6.8z';
const PANTALON = 'M5.3 3.8h13.4l1.7 14.9-7.2 1.2-1.2-8.6-1.2 8.6-7.2-1.2z';
const MEDIAS = 'M8.6 1.9h5.8v12.9c0 1.900 1.400 2.600 3.400 3.400l2.400 1c1.900 1 1.400 3.100-.500 3.100h-8.200c-2.900 0-3.400-1.900-3.400-3.800z';
const prenda = (d, x, y, lado, f = AZUL) => `<path d="${d}" transform="translate(${x - lado / 2} ${y - lado / 2}) scale(${lado / 24})" fill="${f}"/>`;
const tallas = (t, y, elige, s) => ['S', 'M', 'L', 'XL'].map((n, i) => { const x = 37 + i * 42;
  return `${caja(x - 17, y - 13, 34, 26, { r: 9, f: SUP2 })}${texto(x, y + 4, n, { t: 10, peso: 600, ancla: 'middle' })}${i === elige ? nace(t, s, x, y, `${caja(-17, -13, 34, 26, { r: 9, f: BLANCO })}${texto(0, 4, n, { t: 10, peso: 600, ancla: 'middle', color: TINTA })}`) : ''}`; }).join('');
const estrella = (x, y, llena) => `<path d="M12 3.2l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.6l6-.9z" transform="translate(${x - 6} ${y - 6}) scale(.5)" fill="${llena ? CIELO : 'none'}" stroke="${llena ? CIELO : SUP3}" stroke-width="2"/>`;

// ---- El jugador: su taquilla, su talla y lo que recoge ----------------------------------------
export function escenaRopa() {
  const t = linea(14);
  const tile = (x, d, nombre, talla, s) => `${caja(x, 128, 84, 64, { r: 14, f: SUP2 })}${prenda(d, x + 42, 150, 30)}${texto(x + 9, 180, nombre, { t: 8, peso: 600 })}
    ${s == null ? caja(x + 58, 172, 18, 12, { r: 6, f: SUP3 }) : `${caja(x + 54, 171, 24, 13, { r: 6.5, f: SUP3 })}${aparece(t, s, `${caja(x + 54, 171, 24, 13, { r: 6.5, f: BLANCO })}${texto(x + 66, 180.5, talla, { t: 7.5, peso: 600, ancla: 'middle', color: TINTA })}`, { dy: 0 })}${nace(t, s, x + 76, 134, hecho(0, 0, 6))}`}`;
  const taquilla = `${titulo('Ropa')}${caja(12, 64, 176, 58, { r: 18, f: NOCHE })}${prenda(CAMISETA, 46, 93, 44, AZUL)}${texto(46, 90, '10', { t: 11, peso: 700, ancla: 'middle' })}
    ${texto(78, 84, 'Tu taquilla', { t: 7.5, color: CLARO })}${entre(t, 0, 7.4, texto(78, 100, '1 de 3 prendas', { t: 12, peso: 600 }))}${entre(t, 7.4, null, texto(78, 100, '¡Equipado!', { t: 12, peso: 600 }))}
    ${['L', 'M', '42'].map((v, i) => `${caja(78 + i * 34, 106, 30, 12, { r: 6, f: '#0b1133' })}${texto(93 + i * 34, 115, v, { t: 7.5, peso: 600, ancla: 'middle' })}`).join('')}
    ${tile(12, CAMISETA, 'Camiseta', 'L', 0)}${tile(104, PANTALON, 'Pantalón', 'M', 4.6)}`;
  const elegir = `${prenda(PANTALON, 100, 86, 40, NOCHE)}${texto(100, 120, 'Tu talla', { t: 9, color: SUAVE, ancla: 'middle' })}${tallas(t, 142, 1, 3.4)}${pulsa(t, 100, 186, 4.2, boton(100, 186, 172, 'Guardar', { h: 28, t: 11 }))}`;
  const llegada = `${caja(12, 64, 176, 66, { r: 18, f: BLANCO })}${prenda(MEDIAS, 36, 92, 30, '#8fb4ff')}${texto(58, 86, 'Tus medias ya han llegado', { t: 9.5, peso: 600, color: TINTA })}${texto(58, 98, 'Recógelas y confírmalo', { t: 7.5, color: '#4a5170' })}
    ${pulsa(t, 100, 116, 7.2, boton(100, 116, 152, 'Ya las tengo', { h: 20, t: 9, f: TINTA, tinta: BLANCO }))}
    ${caja(12, 138, 176, 40, { r: 14 })}${prenda(MEDIAS, 32, 158, 22, '#8fb4ff')}${texto(48, 155, 'Medias', { t: 9, peso: 600 })}${texto(48, 167, 'Entregadas', { t: 7.5, color: SUAVE })}
    ${[0, 1, 2, 3, 4].map(i => `${estrella(124 + i * 13, 158, false)}${i < 4 ? aparece(t, 9.6 + i * .08, estrella(124 + i * 13, 158, true), { dy: 0 }) : ''}`).join('')}`;
  return movil(t, `${pantalla(t, 0, 6.5, taquilla)}${pantalla(t, 6.8, null, llegada)}${tapa}${cabecera()}${menu(t, [[0, 'cuotas']])}
    ${hojita(t, 2.4, 4.6, 58, 'Pantalón', elegir)}${aviso(t, 5.8, 6.8, 'Tu ropa ya ha llegado', 'Tus medias están listas')}`, {
    texto: 'Tu taquilla con tus tallas, la talla de cada prenda y la ropa que recoges', foto: 5.2,
    mano: [[[0, FUERA], [1.6, [146, 160]], [2.2, [146, 160]], [2.8, [79, 146]], [3.6, [79, 146]], [4, [110, 188]], [4.5, [110, 188]], [5.4, FUERA], [6.6, [120, 118]], [7.4, [120, 118]], [8.6, [164, 160]], [9.8, [164, 160]], [10.6, FUERA]], [2, 3.4, 4.2, 7.2, 9.6]],
  });
}

// ---- Las ideas ---------------------------------------------------------------------------------
export function escenaIdeas() {
  const t = linea(12);
  const idea = (y, n, uno, dos, votos, mas, s) => `${caja(12, y, 176, 40, { r: 14 })}${texto(22, y + 24, n, { t: 10, peso: 600, color: SUAVE })}${texto(36, y + 17, uno, { t: 9, peso: 600 })}${texto(36, y + 29, dos, { t: 7, color: SUAVE })}
    ${caja(152, y + 5, 30, 30, { r: 10, f: SUP2 })}${entre(t, 0, s, texto(167, y + 24, String(votos), { t: 11, peso: 600, ancla: 'middle' }))}
    ${s ? aparece(t, s, `${caja(152, y + 5, 30, 30, { r: 10, f: AZUL })}${texto(167, y + 24, String(votos + mas), { t: 11, peso: 600, ancla: 'middle' })}`, { dy: 0 }) : ''}`;
  const fichas = s => [0, 1, 2].map(i => `<circle cx="${160 + i * 10}" cy="78" r="4" fill="${SUP3}"/>${i === 2 && s ? entre(t, 0, s, `<circle cx="${160 + i * 10}" cy="78" r="4" fill="${CIELO}"/>`) : `<circle cx="${160 + i * 10}" cy="78" r="4" fill="${CIELO}"/>`}`).join('');
  const lista = `${titulo('Ideas')}${caja(12, 64, 176, 28, { r: 12, f: NOCHE })}${texto(22, 81, 'Tus votos', { t: 8.5, color: CLARO })}${fichas(3.2)}
    ${idea(98, '1', 'Medias antideslizantes', 'Idea de Leo', 7, 1, 3.2)}${idea(142, '2', 'Chaqueta de invierno', 'Idea de Nico', 4, 0, 0)}`;
  const logro = `${titulo('Ideas')}${caja(12, 70, 176, 50, { r: 16, f: '#1a2650' })}<circle cx="36" cy="95" r="13" fill="${BLANCO}"/>${ico('trofeo', 36, 95, 14, TINTA)}
    ${texto(58, 92, 'Medias antideslizantes', { t: 9.5, peso: 600 })}${texto(58, 104, 'Conseguida · 8 votos', { t: 7.5, color: SUAVE })}${nace(t, 8.4, 176, 76, hecho(0, 0, 7))}`;
  const nueva = `${texto(16, 74, 'La idea', { t: 8, color: SUAVE })}${caja(14, 80, 172, 28, { r: 10, f: SUP2 })}${aparece(t, 5.8, texto(24, 98, 'Botellas con el escudo', { t: 9 }), { dy: 0 })}
    ${['Ropa', 'Material', 'Vestuario'].map((s, i) => `${caja(14 + i * 58, 116, 54, 20, { r: 10, f: i === 1 ? BLANCO : SUP2 })}${texto(41 + i * 58, 129.5, s, { t: 7.5, peso: 600, ancla: 'middle', color: i === 1 ? TINTA : BLANCO })}`).join('')}
    ${pulsa(t, 100, 160, 6.8, boton(100, 160, 172, 'Proponer', { h: 26, t: 10 }))}`;
  return movil(t, `${pantalla(t, 0, 7.6, lista)}${pantalla(t, 7.9, null, logro)}${tapa}${cabecera()}${menu(t, [[0, 'cuotas']])}${hojita(t, 4.6, 7.2, 50, 'Nueva idea', nueva)}`, {
    texto: 'Apoya las ideas que más te gustan con tus 3 votos y propón las tuyas', foto: 3.6,
    mano: [[[0, FUERA], [2.2, [167, 118]], [3.4, [167, 118]], [4.2, FUERA], [6.2, [110, 162]], [7, [110, 162]], [7.6, FUERA]], [3.2, 6.8]],
  });
}

// ---- Los gestores llevan el pedido ---------------------------------------------------------------
export function escenaLlevarRopa() {
  const t = linea(13);
  const recuento = `${titulo('Ropa')}${caja(12, 64, 176, 56, { r: 16 })}${prenda(CAMISETA, 32, 82, 22)}${texto(48, 86, 'Camiseta', { t: 10, peso: 600 })}
    ${[['S', 3], ['M', 8], ['L', 9], ['XL', 3]].map(([s, n], i) => `${caja(20 + i * 40, 98, 36, 16, { r: 8, f: BLANCO })}${texto(38 + i * 40, 109.5, `${n} ${s}`, { t: 8, peso: 600, ancla: 'middle', color: TINTA })}`).join('')}
    ${[0, 1, 2, 3, 4, 5].map(i => { const x = 34 + (i % 3) * 66, y = 140 + Math.floor(i / 3) * 34;
      return `${caja(x - 28, y - 14, 56, 30, { r: 10, f: SUP2 })}${cara(x - 14, y, 9, i)}${texto(x - 2, y + 3, GENTE[i], { t: 7.5 })}${entre(t, 6.4 + i * .06, null, caja(x - 28, y - 14, 56, 30, { r: 10, f: 'none', extra: `stroke="${CIELO}" stroke-width="1.5"` }))}`; }).join('')}`;
  const botones = `${pulsa(t, 100, 82, 5.6, boton(100, 82, 172, 'Ha llegado · 23', { h: 26, t: 10 }))}`;
  return movil(t, `${pantalla(t, 0, null, recuento)}${tapa}${cabecera()}${menu(t, [[0, 'cuotas']])}
    ${hojita(t, 4.4, 6.2, 54, 'Camiseta', `${texto(100, 72, 'Pasan a «para recoger»', { t: 9, ancla: 'middle', color: SUAVE })}${botones}`)}
    ${aviso(t, 8, 10.5, 'Tu ropa ya ha llegado', 'Tu camiseta está lista', 112)}`, {
    texto: 'Cuántas de cada talla pedir y un toque para avisar de que ha llegado', foto: 3,
    mano: [[[0, FUERA], [1.2, [100, 106]], [2.6, [100, 106]], [3.6, FUERA], [5, [110, 84]], [5.8, [110, 84]], [6.8, FUERA]], [5.6]],
  });
}
