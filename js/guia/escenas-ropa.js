// Escenas de la guía sobre la sección Club: la ropa (para todos y para los gestores) y las ideas.
// Los segundos de cada paso (js/guia/temas.js) son los de estas líneas de tiempo.
import { JUEGOS } from '../config.js';
import { linea } from '../escenas.js';
import {
  movil, texto, caja, ico, boton, cara, hecho, aparece, entre, nace, pulsa, pantalla, cabecera, titulo, club, hojita, tapa, aviso,
  BLANCO, TINTA, SUAVE, SUP2, SUP3, AZUL, CIELO, NOCHE, CLARO, GENTE,
} from './piezas.js';

const FUERA = [230, 250];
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
  return movil(t, `${pantalla(t, 0, 6.5, taquilla)}${pantalla(t, 6.8, null, llegada)}${tapa}${cabecera()}${club(t, 1)}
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
  return movil(t, `${pantalla(t, 0, 7.6, lista)}${pantalla(t, 7.9, null, logro)}${tapa}${cabecera()}${club(t, 2)}${hojita(t, 4.6, 7.2, 50, 'Nueva idea', nueva)}`, {
    texto: 'Apoya las ideas que más te gustan con tus 3 votos y propón las tuyas', foto: 3.6,
    mano: [[[0, FUERA], [2.2, [167, 118]], [3.4, [167, 118]], [4.2, FUERA], [6.2, [110, 162]], [7, [110, 162]], [7.6, FUERA]], [3.2, 6.8]],
  });
}

// ---- El Game Center ----------------------------------------------------------------------------
export function escenaJuegos() {
  const t = linea(13), ROJO = JUEGOS.colores.acento;
  const persona = (x, y, k, f) => `<g fill="${f}" transform="translate(${x} ${y}) scale(${k})"><circle cy="-9" r="8"/><path d="M-17 19c0-13 7-18 17-18s17 5 17 18z"/></g>`;
  const pista = (x, nombre, v) => `${caja(x, 118, 54, 30, { r: 9, f: '#16245e' })}${texto(x + 8, 129, nombre, { t: 6.5, color: CLARO })}${texto(x + 8, 142, v, { t: 11, peso: 700 })}`;
  const quien = `${titulo('¿Quién es?')}${caja(12, 62, 176, 50, { r: 16, f: AZUL })}${caja(20, 68, 38, 38, { r: 10, f: NOCHE })}${persona(39, 90, .8, AZUL)}${texto(39, 93, '?', { t: 20, peso: 700, ancla: 'middle' })}
    ${entre(t, 0, 1.9, texto(72, 92, '100', { t: 26, peso: 700 }))}${entre(t, 1.9, null, texto(72, 92, '89', { t: 26, peso: 700 }))}${texto(72, 104, 'puntos en juego', { t: 7.5 })}
    ${pista(12, 'Partidos', '11')}${pulsa(t, 100, 133, 1.8, `${caja(73, 118, 54, 30, { r: 9, f: BLANCO })}${texto(100, 136, 'Otra pista', { t: 7.5, peso: 600, ancla: 'middle', color: TINTA })}`)}${aparece(t, 1.9, pista(73, 'Goles', '3'), { dy: 0 })}
    ${[0, 1, 2, 3, 4].map(i => `${i === 2 ? aparece(t, 3.3, `<circle cx="100" cy="168" r="15" fill="none" stroke="${CIELO}" stroke-width="2.5"/>`, { dy: 0 }) : ''}${cara(28 + i * 36, 168, 12, i)}`).join('')}${nace(t, 4.1, 111, 158, hecho(0, 0, 6))}`;
  const lado = (x, f, i, n, gana) => `${caja(x, 86, 86, 74, { r: 14, f })}${cara(x + 43, 112, 17, i)}${aparece(t, 6.6, texto(x + 43, 152, n, { t: 17, peso: 700, ancla: 'middle' }), { dy: 6 })}${gana ? nace(t, 6.8, x + 76, 94, hecho(0, 0, 7)) : ''}`;
  const duelo = `${titulo('Cara a cara')}${texto(12, 77, '¿Quién lleva más goles?', { t: 10.5, peso: 600 })}${lado(12, AZUL, 1, '2', false)}${lado(102, ROJO, 3, '4', true)}<circle cx="100" cy="123" r="12" fill="${BLANCO}"/>${texto(100, 126.5, 'VS', { t: 9, peso: 700, ancla: 'middle', color: TINTA })}
    ${aparece(t, 7, `${caja(12, 170, 74, 5, { r: 2.5, f: SUP3 })}${caja(49, 170, 37, 5, { r: 2.5, f: AZUL })}${caja(114, 170, 74, 5, { r: 2.5, f: ROJO })}`, { dy: 0 })}`;
  const puestos = [[100, 80], [54, 94], [100, 96], [146, 94], [78, 113], [122, 113], [36, 130], [78, 133], [122, 133], [164, 130], [100, 150]];
  const once = `${titulo('Tu once')}${caja(12, 62, 176, 98, { r: 14, f: '#1a37bd' })}<path d="M20 111h160M66 160v-14h68v14M66 62v12h68V62" fill="none" stroke="#fff" stroke-opacity=".35"/>
    ${puestos.map(([x, y], i) => nace(t, 8.9 + i * .12, x, y, prenda(CAMISETA, 0, 0, 18, i === 10 ? ROJO : BLANCO))).join('')}${pulsa(t, 100, 176, 11.4, boton(100, 176, 172, JUEGOS.textos.compartir, { h: 22, t: 10 }))}`;
  return movil(t, `${pantalla(t, 0, 4.6, quien)}${pantalla(t, 4.8, 8.4, duelo)}${pantalla(t, 8.6, null, once)}${tapa}${cabecera()}${club(t, 3)}`, {
    texto: 'Adivina al jugador con pistas, elige quién gana en Cara a cara y haz tu once para compartirlo', foto: 4.3,
    mano: [[[0, FUERA], [1.2, [102, 138]], [1.9, [102, 138]], [2.8, [102, 172]], [3.6, [102, 172]], [4.4, FUERA], [5.8, [147, 126]], [6.6, [147, 126]], [7.6, FUERA], [10.6, [110, 179]], [11.6, [110, 179]], [12.4, FUERA]], [1.8, 3.3, 6.5, 11.4]],
  });
}

// ---- Los gestores llevan el pedido ---------------------------------------------------------------
export function escenaLlevarRopa() {
  const t = linea(13);
  const gente = `${[0, 1, 2, 3, 4, 5].map(i => { const x = 34 + (i % 3) * 66, y = 140 + Math.floor(i / 3) * 34;
    return `${caja(x - 28, y - 14, 56, 30, { r: 10, f: SUP2 })}${cara(x - 14, y, 9, i)}${texto(x - 2, y + 3, GENTE[i], { t: 7.5 })}`; }).join('')}`;
  const recuento = `${titulo('Ropa')}${caja(12, 64, 176, 56, { r: 16 })}${prenda(CAMISETA, 32, 82, 22)}${texto(48, 86, 'Camiseta', { t: 10, peso: 600 })}
    ${[['S', 3], ['M', 8], ['L', 9], ['XL', 3]].map(([s, n], i) => `${caja(20 + i * 40, 98, 36, 16, { r: 8, f: BLANCO })}${texto(38 + i * 40, 109.5, `${n} ${s}`, { t: 8, peso: 600, ancla: 'middle', color: TINTA })}`).join('')}${gente}`;
  // Las fases: el botón blanco es el que toca. Al pulsarlo, las 23 pasan al siguiente.
  const fase = (i, s, nota, desde, hasta) => { const x = 20 + i * 54.5, dentro = (n, si) => `${caja(x, 96, 51, 52, { r: 11, f: si ? BLANCO : SUP3 })}${texto(x + 25.5, 113, n, { t: 13, peso: 700, ancla: 'middle', color: si ? TINTA : SUAVE })}${texto(x + 25.5, 126, s, { t: 8.5, peso: 600, ancla: 'middle', color: si ? TINTA : SUAVE })}${texto(x + 25.5, 138, nota, { t: 6, peso: 400, ancla: 'middle', color: si ? '#5a6070' : SUAVE })}`;
    return `${desde == null ? dentro(0, false) : `${desde ? entre(t, 0, desde, dentro(0, false)) : ''}${entre(t, desde, hasta, dentro(23, true))}${hasta ? entre(t, hasta, null, dentro(0, false)) : ''}`}`; };
  const fases = `${titulo('Ropa')}${caja(12, 66, 176, 92, { r: 16 })}${texto(22, 85, 'Fases del pedido', { t: 9.5, peso: 600 })}${fase(0, 'Encargar', 'sin encargar')}${pulsa(t, 100, 122, 5.6, fase(1, 'Recibir', 'por recibir', 0, 5.8))}${fase(2, 'Entregar', 'por entregar', 5.8)}`;
  const uno = `${titulo('Entregas')}${caja(12, 66, 176, 48, { r: 16 })}${prenda(CAMISETA, 34, 90, 28)}${texto(54, 88, 'Camiseta', { t: 11, peso: 600 })}${texto(54, 100, 'Toca a cada uno', { t: 8, color: SUAVE })}${gente}${nace(t, 11.6, 122, 128, hecho(0, 0, 6))}`;
  const suya = `${texto(16, 106, 'Talla', { t: 8, color: SUAVE })}${tallas(t, 126, 2, 0)}${['Encargado', 'Recibido', 'Entregado'].map((s, i) => boton(43 + i * 57, 164, 54, s, { h: 24, t: 8.5, f: SUP2, tinta: BLANCO })).join('')}${pulsa(t, 157, 164, 10.4, `${entre(t, 9, 10.5, boton(100, 164, 54, 'Recibido', { h: 24, t: 8.5, f: AZUL, tinta: BLANCO }))}${entre(t, 10.5, null, boton(157, 164, 54, 'Entregado', { h: 24, t: 8.5, f: AZUL, tinta: BLANCO }))}`)}`;
  return movil(t, `${pantalla(t, 0, 4.1, recuento)}${pantalla(t, 4.4, 7.7, fases)}${pantalla(t, 8, null, uno)}${tapa}${cabecera()}${club(t, 1, true)}
    ${hojita(t, 9.2, 11.2, 66, GENTE[1], suya)}${aviso(t, 6.2, 7.8, 'Tu ropa ya ha llegado', 'Tu camiseta está lista')}`, {
    texto: 'Cuántas de cada talla pedir, un toque para pasar de fase y el detalle de cada uno', foto: 5.2,
    mano: [[[0, FUERA], [1.2, [100, 106]], [2.6, [100, 106]], [3.6, FUERA], [5, [104, 124]], [5.8, [104, 124]], [6.8, FUERA], [8.4, [100, 142]], [9, [100, 142]], [10, [157, 166]], [10.7, [157, 166]], [11.8, FUERA]], [5.6, 8.8, 10.4]],
  });
}
