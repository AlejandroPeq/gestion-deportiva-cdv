// Escenas de la guía para todo el equipo: la app en pequeño, con un dedo que la va usando.
// Los segundos de cada paso (js/guia/temas.js) son los de estas líneas de tiempo.
import { dedo, linea } from '../escenas.js';
import { CLUB, MARCA, PRESENCIA, SELLO_PORTADA } from '../config.js';
import {
  lamina, movil, texto, caja, ico, boton, cara, hecho, aparece, entre, nace, pulsa, pantalla, cabecera, titulo, menu, pestanas, selector, enSelector, capsula, enCapsula, fila, aviso, hojita, tapa,
  BLANCO, TINTA, SUAVE, SUP, SUP2, SUP3, AZUL, CIELO, NOCHE, CLARO, GENTE, BOTON_MENU, enPanel, enPestana, panelMenu,
} from './piezas.js';

const FUERA = [230, 250]; // de donde sale y a donde vuelve el dedo
const RIVALES = ['Rayo Sur', 'Villa Norte', 'Atlético Este', 'Unión Oeste'];
const flecha = (x, y) => ico('siguiente', x, y, 10, SUAVE);
const derecha = (y, s) => texto(178, y, s, { t: 9, ancla: 'end' });

// ---- Valorar a los compañeros ---------------------------------------------------------
export function escenaValorar() {
  const t = linea(12), notas = [[4.2, 4], [5.1, 3], [6, 5]];
  const inicio = `${titulo('Inicio')}${caja(12, 68, 176, 70, { r: 16, f: NOCHE })}${texto(24, 94, RIVALES[1], { t: 15, peso: 600 })}${texto(24, 112, 'Final · 2-1', { t: 9, color: CLARO })}
    ${caja(12, 146, 176, 46, { r: 16, f: SUP2 })}${ico('valorar', 28, 169, 14, CIELO)}${texto(42, 166, 'Valora a tus', { t: 9.5, peso: 600 })}${texto(42, 178, 'compañeros', { t: 9.5, peso: 600 })}${pulsa(t, 157, 169, 2, boton(157, 169, 48, 'Valorar', { h: 24, t: 9 }))}`;
  const criterio = ([s, n], i) => {
    const y = 88 + i * 38;
    return `${texto(12, y, ['Defensa', 'Ataque', 'Esfuerzo'][i], { t: 9.5, peso: 600 })}${[1, 2, 3, 4, 5].map(k => { const x = 12 + (k - 1) * 35.6;
      return `${caja(x, y + 5, 33, 21, { r: 7, f: SUP2 })}${k <= n ? entre(t, s, null, caja(x, y + 5, 33, 21, { r: 7, f: k === n ? AZUL : NOCHE })) : ''}${texto(x + 16.500, y + 19, k, { t: 9, peso: 600, ancla: 'middle' })}`; }).join('')}`;
  };
  const ficha = `${cara(24, 60, 12, 2)}${texto(42, 64, GENTE[2], { t: 14, peso: 600 })}${notas.map(criterio).join('')}${pulsa(t, 100, 214, 8.4, boton(100, 214, 176, 'Enviar', { h: 28 }))}`;
  const fin = `${nace(t, 9.1, 100, 112, `<circle r="24" fill="${AZUL}"/>${ico('hecho', 0, 0, 24, BLANCO, 2.4)}`)}${texto(100, 164, 'Gracias', { t: 20, peso: 600, ancla: 'middle' })}${texto(100, 182, 'Solo lo ven los gestores', { t: 9, color: SUAVE, ancla: 'middle' })}`;
  return movil(t, `${entre(t, 0, 2.6, inicio)}${pantalla(t, 2.6, 8.8, ficha)}${pantalla(t, 8.8, null, fin)}${tapa}${cabecera()}`, {
    texto: 'Tras el partido, valora a unos compañeros del 1 al 5 y envía las notas', foto: 7,
    mano: [[[0, FUERA], [1.7, [157, 171]], [2.1, [157, 171]], [3.9, [136, 104]], [4.4, [136, 104]], [4.9, [100, 142]], [5.3, [100, 142]], [5.8, [171, 180]], [6.2, [171, 180]], [8, [100, 216]], [8.5, [100, 216]], [9.4, FUERA]], [2, 4.2, 5.1, 6, 8.4]],
  });
}

// ---- Moverte por la app -------------------------------------------------------------
export function escenaMoverse() {
  const t = linea(14);
  const inicio = `${titulo('Inicio')}${caja(12, 68, 176, 70, { r: 16, f: AZUL })}${texto(24, 88, 'Próximo partido', { t: 9 })}${texto(24, 110, 'Domingo, 12:00', { t: 16, peso: 600 })}${caja(12, 144, 84, 46, { r: 14 })}${caja(104, 144, 84, 46, { r: 14 })}`;
  const plantilla = `${titulo('Plantilla')}${[0, 1, 2, 3].map(i => fila(68 + i * 35, { i, uno: GENTE[i], dos: ['Lateral', 'Medio', 'Portero', 'Delantero'][i], lado: flecha(176, 84 + i * 35) })).join('')}`;
  const jugado = (i, m, gana) => fila(68 + i * 35, { ic: 'partidos', uno: RIVALES[(i + 3) % 4], dos: 'En casa', lado: `${texto(160, 88 + i * 35, m, { t: 11, peso: 700, ancla: 'end' })}<circle cx="172" cy="${84 + i * 35}" r="4" fill="${gana ? AZUL : SUP3}"/>` });
  const partidos = `${titulo('Partidos')}
    ${entre(t, 5.2, 7.3, [0, 1, 2].map(i => fila(68 + i * 35, { ic: 'partidos', uno: RIVALES[i], dos: 'Por jugar', lado: derecha(88 + i * 35, ['12:00', '18:30', '11:00'][i]) })).join(''))}
    <g opacity="0">${t.ver(7.4)}<g>${t.mover([[9.2, [0, 0]], [10, [0, -67]], [11, [0, -67]], [11.6, [0, 0]]])}${jugado(0, '2-1', 1)}${jugado(1, '3-0', 1)}${jugado(2, '1-1', 0)}${jugado(3, '2-0', 1)}</g></g>
    ${nace(t, 9.9, 176, 146, `<circle r="13" fill="${BLANCO}"/>${ico('subir', 0, 0, 13, TINTA)}`, 11.5)}`;
  return movil(t, `${pantalla(t, 0, 2.6, inicio)}${pantalla(t, 2.9, 5, plantilla)}${pantalla(t, 5.3, null, partidos)}${tapa}${cabecera()}
    <circle cx="180" cy="22" r="13" fill="none" stroke="${CIELO}" stroke-width="2" opacity="0">${t.anim('opacity', [[12, 0], [12.2, 1]])}${t.anim('r', [[12, 24], [12.4, 13]])}</circle>
    ${menu(t, [[0, 'inicio'], [2.6, 'plantilla'], [5, 'partidos']])}
    ${entre(t, 2.8, 5.1, pestanas(t, ['Jugadores', 'Cuerpo técnico'], [[0, 0]]))}${entre(t, 5.3, null, pestanas(t, ['Calendario', 'Resultados', 'Clasificación'], [[0, 0], [7.3, 1]]))}${panelMenu(t, 1.4, 2.6, 'inicio')}${panelMenu(t, 3.9, 5, 'plantilla')}`, {
    texto: 'El menú de abajo cambia de sección y las pestañas azules, lo que se ve dentro', foto: 8.5,
    mano: [[[0, FUERA], [1, BOTON_MENU], [1.6, BOTON_MENU], [2.2, enPanel('plantilla')], [2.8, enPanel('plantilla')], [3.5, BOTON_MENU], [4.1, BOTON_MENU], [4.7, enPanel('partidos')], [5.4, enPanel('partidos')], [6.8, enPestana(1, 3)], [8, enPestana(1, 3)], [9.1, [70, 160]], [10, [70, 95]], [10.8, [176, 146]], [11.4, [176, 146]], [12.2, [180, 24]], [13.2, [180, 24]]],
      [1.3, 3.8, 2.5, 4.9, 7.2, 11, 12.7], [[9.2, 10]]],
  });
}

// ---- En ordenador y tablet --------------------------------------------------------------
export function escenaGrande() {
  const t = linea(13), X = 12, Y = 24; // la pantalla ocupa toda la lámina: menú, tabla y ficha a la vez
  const secciones = [['inicio', 'Inicio'], ['plantilla', 'Plantilla'], ['multas', 'Multas'], ['club', 'Club'], ['partidos', 'Partidos'], ['entrenos', 'Entrenos'], ['eventos', 'Eventos'], ['estadisticas', 'Datos']];
  const alto = i => Y + 40 + i * 17;
  const lateral = `${caja(X, Y, 64, 202, { r: 0, f: '#12141b' })}${texto(X + 23, Y + 19, CLUB.siglas, { t: 8, peso: 600 })}<image href="${MARCA.logo}" x="${X + 7}" y="${Y + 8}" width="12" height="14"/>
    <g>${t.mover([[2.2, [0, 0]], [2.6, [0, 17]]])}${caja(X + 4, alto(0) - 8, 56, 16, { r: 6, f: NOCHE })}</g>
    ${secciones.map(([i, s], k) => `${ico(i, X + 13, alto(k), 9)}${texto(X + 23, alto(k) + 2.8, s, { t: 7.5 })}`).join('')}${cara(X + 13, Y + 187, 7, 0)}${texto(X + 24, Y + 190, GENTE[0], { t: 7.5 })}`;
  const inicio = `${texto(86, Y + 22, `Hola, ${GENTE[0]}`, { t: 13, peso: 600 })}${caja(86, Y + 32, 214, 58, { r: 9, f: AZUL })}${texto(96, Y + 48, 'Próximo partido', { t: 7 })}${texto(96, Y + 64, RIVALES[0], { t: 13, peso: 600 })}${texto(96, Y + 78, 'Domingo, 12:00', { t: 8, color: CLARO })}
    ${[0, 1, 2].map(i => caja(86 + i * 73, Y + 98, 68, 42, { r: 9 })).join('')}${caja(86, Y + 148, 104, 46, { r: 9 })}${caja(196, Y + 148, 104, 46, { r: 9 })}`;
  // La tabla: al tocar «Goles» se ordena, y al elegir a uno sale su ficha al lado.
  const goles = [1, 3, 0, 8, 2], puesto = [3, 1, 4, 0, 2], y = i => Y + 62 + i * 26;
  const filas = goles.map((n, i) => `<g>${t.mover([[4.8, [0, 0]], [5.4, [0, (puesto[i] - i) * 26]]])}${i === 3 ? entre(t, 8, null, caja(88, y(3) - 11, 126, 22, { r: 6, f: NOCHE })) : ''}${cara(100, y(i), 7.5, i)}${texto(113, y(i) + 3, GENTE[i], { t: 8.5, peso: 600 })}${texto(166, y(i) + 3, [12, 10, 14, 13, 9][i], { t: 8.5, ancla: 'end', color: SUAVE })}${texto(203, y(i) + 3, n, { t: 8.5, peso: 700, ancla: 'end' })}</g>`).join('');
  const cabeza = (x, s) => texto(x, Y + 44, s, { t: 7, color: SUAVE, ancla: 'end' });
  const tabla = `${boton(110, Y + 14, 48, 'Jugadores', { h: 17, t: 7.5 })}${texto(170, Y + 16.8, 'Cuerpo técnico', { t: 7.5, color: SUAVE, ancla: 'middle' })}${caja(84, Y + 31, 134, 162, { r: 9 })}${texto(92, Y + 44, 'Jugador', { t: 7, color: SUAVE })}${cabeza(166, 'Partidos')}
    ${entre(t, 0, 4.8, cabeza(203, 'Goles'))}${entre(t, 4.8, null, `${texto(196, Y + 44, 'Goles', { t: 7, peso: 700, ancla: 'end' })}${ico('abajo', 203, Y + 41.5, 8, CIELO, 2.6)}`)}${filas}`;
  const cromo = `<g transform="translate(226 ${Y + 31})"><path d="M0 7Q24 7 37 0Q50 7 74 7V92Q62 101 37 108Q12 101 0 92z" fill="${AZUL}" stroke="${CIELO}"/>${cara(42, 37, 17, 3)}${texto(13, 27, 9, { t: 12, peso: 700, ancla: 'middle' })}${texto(13, 36, 'DC', { t: 6.5, ancla: 'middle' })}${texto(37, 70, GENTE[3], { t: 10, peso: 700, ancla: 'middle' })}${texto(37, 84, '13 partidos · 8 goles', { t: 6, ancla: 'middle', color: CLARO })}</g>${boton(263, Y + 153, 74, 'Ver su ficha', { h: 19, t: 8 })}`;
  const vista = `<rect x="${X}" y="${Y}" width="296" height="202" fill="#0b0d12"/>${entre(t, 0, 2.5, inicio)}${pantalla(t, 2.7, null, tabla)}${aparece(t, 8.2, cromo, { dx: 14, dy: 0 })}`;
  return lamina(`<rect x="${X - 5}" y="${Y - 5}" width="306" height="212" rx="12" fill="${SUP3}"/><g>${t.anim('opacity', [[0, 0], [.3, 1], [t.dur - .4, 1], [t.dur, 0]])}${vista}${lateral}</g>
    ${dedo(t, [[0, [330, 240]], [1.6, [46, alto(1) + 2]], [2.5, [46, alto(1) + 2]], [4.2, [194, Y + 43]], [5, [194, Y + 43]], [7.2, [126, y(0) + 2]], [8.1, [126, y(0) + 2]], [9.8, [330, 240]]], [2.1, 4.7, 7.8])}`, {
    texto: 'En pantallas grandes, el menú a la izquierda, tablas que se ordenan y el detalle al lado', foto: 9.5 });
}

// ---- ¿Quién eres? ---------------------------------------------------------------------
export function escenaQuien() {
  const t = linea(12);
  const opcion = i => `${fila(90 + i * 36, { i, uno: GENTE[i], dos: ['Defensa', 'Medio', 'Portero'][i], f: SUP2 })}${entre(t, 0, 3.2, texto(176, 110 + i * 36, [4, 8, 1][i], { t: 11, color: SUAVE, ancla: 'end' }))}`;
  const enBoton = s => texto(100, 221, s, { t: 11, peso: 600, color: TINTA, ancla: 'middle' });
  const elegir = `${[0, 1, 2].map(opcion).join('')}
    ${entre(t, 3.2, null, `<rect x="12" y="90" width="176" height="32" rx="11" fill="none" stroke="${CIELO}" stroke-width="2"/>${hecho(172, 106, 8)}`)}
    ${entre(t, 3.2, null, pulsa(t, 100, 217, 5, `${caja(14, 203, 172, 28, { r: 14, f: BLANCO })}${enBoton(`Soy ${GENTE[0]}`)}`))}`;
  // Ya elegido: su cara vuela al botón de la cuenta y queda con su check.
  const tuya = `<g transform="translate(29 106)" opacity="0">${t.anim('opacity', [[5.3, 0], [5.35, 1]])}${t.mover([[5.4, [0, 0]], [6.3, [151, -84]]])}${cara(0, 0, 11, 0)}</g>
    ${aparece(t, 7, `${caja(12, 70, 176, 62, { r: 18, f: NOCHE })}${cara(42, 101, 20, 0)}${texto(72, 98, GENTE[0], { t: 14, peso: 600 })}${texto(72, 112, 'Es el jugador de este móvil', { t: 8, peso: 400, color: CLARO })}`)}
    ${nace(t, 7.8, 187, 30, `<circle r="5.5" fill="${SELLO_PORTADA.color}" stroke="#0b0d12" stroke-width="1.5"/>${ico('hecho', 0, 0, 7, TINTA, 3.4)}`)}
    ${nace(t, 9.6, 57, 116, `<circle r="9" fill="${AZUL}" stroke="${NOCHE}" stroke-width="2"/>${ico('camara', 0, 0, 10)}`)}
    ${aparece(t, 8.2, `${fila(142, { ic: 'partidos', uno: 'Confirmas la convocatoria' })}${fila(178, { ic: 'eventos', uno: 'Votas en los eventos' })}`)}`;
  return movil(t, `${titulo('Tu app')}${cabecera()}${hojita(t, .6, 5.3, 52, '¿Quién eres?', elegir)}${tuya}`, {
    texto: 'Elige tu nombre una vez y la app ya sabe quién eres', foto: 10,
    mano: [[[0, FUERA], [2.6, [130, 108]], [3.8, [130, 108]], [4.6, [110, 217]], [5.4, [110, 217]], [6.4, FUERA], [9.6, FUERA], [10.4, [57, 118]], [11.3, [57, 118]]], [3.1, 5, 10.7]],
  });
}

// ---- Mensajes entre activos ------------------------------------------------------------------
export function escenaMensajes() {
  const t = linea(11.5), VERDE = PRESENCIA.color;
  const activo = (x, i) => `<circle cx="${x}" cy="86" r="15.5" fill="none" stroke="${VERDE}" stroke-width="1.6"/>${cara(x, 86, 13.5, i)}`;
  const inicio = `${titulo('Inicio')}${[0, 1, 2].map(i => aparece(t, .5 + i * .35, activo(29 + i * 42, i))).join('')}${caja(12, 114, 176, 62, { r: 16, f: AZUL })}${texto(24, 134, 'Próximo partido', { t: 9 })}${texto(24, 156, 'Domingo, 12:00', { t: 16, peso: 600 })}`;
  const globo = (y, w, s, mio) => `${caja(mio ? 188 - w : 12, y, w, 24, { r: 12, f: mio ? AZUL : SUP2 })}${texto(mio ? 188 - w / 2 : 12 + w / 2, y + 15.5, s, { t: 9, ancla: 'middle' })}`;
  const charla = `${aparece(t, 5, `${globo(116, 104, '¿Vas en coche?', 1)}`)}${aparece(t, 5.6, texto(186, 151, 'Le ha llegado', { t: 7.5, color: SUAVE, ancla: 'end' }), { hasta: 6.3 })}${aparece(t, 6.4, globo(148, 78, 'Sí, a las 8'))}
    ${caja(12, 200, 146, 28, { r: 14, f: SUP2 })}${entre(t, 0, 4, texto(24, 217.5, 'Escribe un mensaje', { t: 9, color: SUAVE }))}${entre(t, 4, 4.9, texto(24, 217.5, '¿Vas en coche?', { t: 9 }))}${entre(t, 4.9, null, texto(24, 217.5, 'Escribe un mensaje', { t: 9, color: SUAVE }))}
    ${pulsa(t, 175, 214, 4.8, `<circle cx="175" cy="214" r="13.5" fill="${BLANCO}"/>${ico('subir', 175, 214, 13, TINTA)}`)}`;
  const plantilla = `${titulo('Plantilla')}${[3, 4, 5].map((i, k) => fila(68 + k * 35, { i, uno: GENTE[i], dos: ['Delantero', 'Central', 'Medio'][k], lado: flecha(176, 84 + k * 35) })).join('')}`;
  return movil(t, `${pantalla(t, 0, 7.4, inicio)}${pantalla(t, 7.6, null, plantilla)}${tapa}${cabecera()}${hojita(t, 3, 7.3, 58, GENTE[1], charla)}
    ${aparece(t, 8.6, `${caja(8, 10, 184, 38, { r: 19, f: BLANCO })}${cara(28, 29, 11, 1)}${texto(46, 26.5, GENTE[1], { t: 9.5, peso: 700, color: TINTA })}${texto(46, 38, '¿Te recojo?', { t: 8.5, peso: 400, color: '#5a5f70' })}${pulsa(t, 158, 29, 10.4, boton(158, 29, 56, 'Responder', { f: AZUL, tinta: BLANCO, h: 22, t: 9 }))}`, { dy: -30 })}`, {
    texto: 'Toca la foto de quien está en la app, escríbele y sabrás si le ha llegado', foto: 6.8,
    mano: [[[0, FUERA], [1.8, [71, 88]], [2.8, [71, 88]], [4.3, [175, 216]], [5, [175, 216]], [6, FUERA], [9.4, FUERA], [10.2, [160, 31]], [10.9, [160, 31]]], [2.6, 4.8, 10.4]],
  });
}

// ---- Avisos -------------------------------------------------------------------------------
export function escenaAvisos() {
  const t = linea(13);
  const interruptor = (y, uno, dos, s) => `${caja(12, y, 176, 34, { r: 12, f: SUP2 })}${texto(22, y + 14.5, uno, { t: 9.5, peso: 600 })}${texto(22, y + 25.5, dos, { t: 7.5, peso: 400, color: SUAVE })}
    ${caja(152, y + 9, 28, 16, { r: 8, f: SUP3, dentro: t.anim('fill', [[0, SUP3], [s, AZUL]], { saltos: true }) })}<circle cx="160" cy="${y + 17}" r="6" fill="#fff">${t.mover([[s - .1, [0, 0]], [s + .15, [12, 0]]])}</circle>`;
  const hoja = `${interruptor(76, 'Convocatoria publicada', 'Y si te falta confirmarla', 1.6)}${interruptor(114, 'Recordatorio de la convocatoria', 'Unas 2 horas antes', 2.4)}${interruptor(152, 'Comidas y eventos', 'Planes, votos y resultados', 3.2)}
    ${pulsa(t, 100, 209, 4.7, boton(100, 209, 172, 'Activar avisos', { h: 28, t: 11 }))}`;
  const bloqueo = `<rect width="200" height="270" fill="${NOCHE}"/><rect width="200" height="270" fill="#060709" fill-opacity=".45"/>${texto(100, 64, '12:30', { t: 40, peso: 600, ancla: 'middle' })}${texto(100, 80, 'viernes, 9 de enero', { t: 9, peso: 400, ancla: 'middle', color: CLARO })}`;
  return movil(t, `${titulo('Inicio')}${cabecera(true)}${hojita(t, .5, 5.2, 40, 'Avisos', hoja)}
    <g opacity="0">${t.ver(5.7)}${bloqueo}</g>
    ${aviso(t, 6.6, null, 'Convocatoria publicada', 'Entra y confirma que la has leído', 96)}
    ${aviso(t, 8.2, null, 'Cena del equipo', 'Te falta votar el menú', 140)}
    ${aviso(t, 9.8, null, 'Tus multas', 'Tienes una multa sin pagar', 184)}`, {
    texto: 'Activa lo que quieras recibir y llegará al móvil, también con la app cerrada', foto: 10.5,
    mano: [[[0, FUERA], [1.4, [166, 94]], [1.9, [166, 94]], [2.3, [166, 132]], [2.7, [166, 132]], [3.1, [166, 170]], [3.6, [166, 170]], [4.4, [110, 210]], [5, [110, 210]], [5.9, FUERA]], [1.6, 2.4, 3.2, 4.7]],
  });
}

// ---- En la pantalla de inicio ------------------------------------------------------------------
export function escenaInstalar() {
  const t = linea(11.5);
  const compartir = `${[['compartir', 'Copiar'], ['mas', 'Añadir a pantalla de inicio'], ['buscar', 'Buscar en la página']].map(([i, s], k) => `${caja(12, 118 + k * 36, 176, 32, { r: 11, f: SUP2 })}${texto(24, 137.5 + k * 36, s)}${ico(i, 172, 134 + k * 36, 14, k === 1 ? CIELO : SUAVE)}`).join('')}
    <rect x="12" y="154" width="176" height="32" rx="11" fill="none" stroke="${CIELO}" stroke-width="2" opacity="0">${t.anim('opacity', [[3.4, 0], [3.7, 1]])}</rect>`;
  const portada = `${titulo('Inicio')}${caja(12, 68, 176, 66, { r: 16, f: AZUL })}${caja(12, 140, 84, 46, { r: 14 })}${caja(104, 140, 84, 46, { r: 14 })}`;
  const navegador = `${caja(8, 194, 184, 34, { r: 12, f: '#23262f' })}${caja(20, 203, 116, 16, { r: 8, f: SUP3 })}${ico('compartir', 166, 211, 15, CIELO)}`;
  // El escritorio del móvil: la app cae en su hueco.
  const hueco = i => caja(22 + (i % 4) * 42, 55 + Math.floor(i / 4) * 48, 30, 30, { r: 9, f: 'rgba(255,255,255,.14)' });
  const escritorio = `<rect width="200" height="270" fill="${NOCHE}"/><rect width="200" height="270" fill="#060709" fill-opacity=".35"/>${[0, 1, 2, 3, 4, 6, 7].map(hueco).join('')}`;
  const icono = `<clipPath id="guia-icono"><rect x="-17" y="-17" width="34" height="34" rx="9"/></clipPath><image href="resources/iconos/icono-180.png" x="-17" y="-17" width="34" height="34" clip-path="url(#guia-icono)"/>`;
  return movil(t, `<g>${t.anim('opacity', [[5, 1], [5.4, 0]])}${portada}${cabecera()}${navegador}</g>${hojita(t, 2, 5, 84, 'Compartir', compartir)}
    <g opacity="0">${t.ver(5.4)}${escritorio}${nace(t, 6.1, 79, 118, icono)}</g>
    <g opacity="0">${t.ver(8.6, null, .15)}<g transform="translate(79 118)"><g>${t.escala([[8.5, .2], [9.1, 1]])}<g transform="translate(-79 -118)"><rect width="200" height="270" rx="24" fill="#0b0d12"/>${cabecera()}${portada}${menu(t, [[0, 'inicio']])}</g></g></g></g>`, {
    texto: 'Desde Compartir, añade la app a la pantalla de inicio y ábrela como cualquier otra', foto: 7.5,
    mano: [[[0, FUERA], [1.4, [166, 211]], [2.4, [166, 211]], [3.8, [120, 170]], [5, [120, 170]], [6.2, FUERA], [7.6, [79, 120]], [8.7, [79, 120]], [9.6, FUERA]], [1.8, 4.5, 8.3]],
  });
}

// ---- Inicio -----------------------------------------------------------------------------------------
export function escenaInicio() {
  const t = linea(13);
  const cifra = (x, n) => texto(x, 131, n, { t: 15, peso: 600, ancla: 'middle' }), unidad = (x, s) => texto(x, 141, s, { t: 7, peso: 400, ancla: 'middle', color: CLARO });
  const segundos = [0, 1, 2, 3, 4, 5].map(i => entre(t, i, i === 5 ? null : i + 1, cifra(160, 42 - i))).join('');
  const cartel = `${caja(12, 46, 176, 146, { r: 20, f: AZUL })}${texto(24, 64, 'Próximo partido', { t: 8.5 })}${texto(24, 86, RIVALES[0], { t: 19, peso: 600 })}${texto(24, 99, 'Domingo, 12:00 · En casa', { t: 8, peso: 400, color: CLARO })}
    ${[['4', 'días'], ['18', 'h'], ['07', 'min']].map(([n, s], i) => cifra(40 + i * 40, n) + unidad(40 + i * 40, s)).join('')}${segundos}${unidad(160, 's')}
    ${caja(20, 150, 160, 32, { r: 12, f: 'rgba(6,7,9,.28)' })}${ico('mapa', 34, 166, 13)}${texto(46, 163.5, 'Campo municipal', { t: 9, peso: 600 })}${texto(46, 174, 'Convocatoria 10:45', { t: 7.5, peso: 400, color: CLARO })}
    ${pulsa(t, 158, 166, 4, boton(158, 166, 36, 'Ruta', { h: 18, t: 8 }))}`;
  const plan = `${caja(12, 200, 176, 46, { r: 16, f: NOCHE })}${ico('cubiertos', 30, 223, 16, CIELO)}${texto(46, 220, 'Cena del equipo', { peso: 600 })}${texto(46, 231, 'Van 12', { t: 8, peso: 400, color: CLARO })}${pulsa(t, 160, 223, 7.4, boton(160, 223, 44, 'Votar', { h: 20, t: 8.5 }))}`;
  const pieza = (x, y, a, b, c, clara) => `${caja(x, y, 84, 70, { r: 16, f: clara ? CLARO : SUP })}${texto(x + 11, y + 17, a, { t: 8, color: clara ? TINTA : SUAVE })}${texto(x + 11, y + 45, b, { t: 24, peso: 600, color: clara ? TINTA : BLANCO })}${texto(x + 11, y + 59, c, { t: 7.5, peso: 400, color: clara ? TINTA : SUAVE })}`;
  return movil(t, `<g>${t.mover([[5.2, [0, 0]], [6.2, [0, -96]], [8.4, [0, -96]], [9.2, [0, -205]]])}${cartel}${plan}
      ${pieza(12, 256, 'Clasificación', '3º', '27 puntos')}${pieza(104, 256, 'Por cobrar', '14 €', '4 jugadores', true)}${pieza(12, 334, 'Goles', '+12', '31 a favor')}${pieza(104, 334, 'Últimos 5', '11', 'puntos sumados')}</g>
    ${tapa}${cabecera()}${menu(t, [[0, 'inicio']])}`, {
    texto: 'El próximo partido, lo que te falta por hacer y cómo va el equipo', foto: 3,
    mano: [[[0, FUERA], [2.6, FUERA], [3.6, [158, 168]], [4.4, [158, 168]], [5.1, [70, 190]], [6.2, [70, 94]], [7, [160, 128]], [7.8, [160, 128]], [8.3, [70, 180]], [9.2, [70, 70]], [10.2, FUERA]], [4, 7.4], [[5.2, 6.2], [8.4, 9.2]]],
  });
}

// ---- Plantilla ----------------------------------------------------------------------------------------
export function escenaPlantilla() {
  const t = linea(13);
  const cromo = i => `<g transform="translate(${52 + i * 106} 66)"><path d="M0 9Q30 9 48 0Q66 9 96 9V104Q80 116 48 124Q16 116 0 104z" fill="${i % 2 ? NOCHE : AZUL}" stroke="${CIELO}" stroke-width="1.5"/>${cara(54, 41, 22, i)}
    ${texto(18, 32, [4, 8, 1, 9][i], { t: 15, peso: 700, ancla: 'middle' })}${texto(18, 42, ['LD', 'MC', 'POR', 'DC'][i], { t: 7.5, peso: 600, ancla: 'middle' })}${texto(48, 79, GENTE[i], { t: 13, peso: 700, ancla: 'middle' })}<path d="M10 84H86M48 88V108" stroke="${CIELO}" stroke-opacity=".4"/>
    ${[['Jugados', [12, 10, 11, 13][i]], ['Minutos', [860, 540, 990, 780][i]], [i === 2 ? 'Encajados' : 'Goles', [1, 3, 9, 8][i]], ['Asist.', [4, 6, 0, 2][i]]].map(([s, n], k) => `${texto(k < 2 ? 8 : 52, 95 + (k % 2) * 10, s, { t: 6, peso: 400, color: CLARO })}${texto(k < 2 ? 45 : 89, 95 + (k % 2) * 10, n, { t: 7, peso: 700, ancla: 'end' })}`).join('')}</g>`;
  const lista = `${titulo('Plantilla')}<g>${t.mover([[1.6, [0, 0]], [2.3, [-106, 0]], [3.2, [-106, 0]], [3.9, [-212, 0]]])}${[0, 1, 2, 3].map(cromo).join('')}</g>`;
  const barras = [90, 90, 45, 0, 72, 90, 30, 90].map((m, i) => {
    const h = Math.max(3, m * .58), s = 5.6 + i * .08;
    return `<rect x="${22 + i * 20}" width="13" rx="4" y="${188 - h}" height="${h}" fill="${m === 0 ? SUP3 : m < 60 ? CLARO : AZUL}">${t.anim('height', [[s, 0], [s + .7, h]])}${t.anim('y', [[s, 188], [s + .7, 188 - h]])}</rect>`;
  }).join('');
  const anillo = (cx, p, s, nombre, color) => `<circle cx="${cx}" cy="156" r="24" fill="none" stroke="${SUP3}" stroke-width="7"/><circle cx="${cx}" cy="156" r="24" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90 ${cx} 156)">${t.anim('stroke-dashoffset', [[9.4, 1], [10.4, 1 - p]])}</circle>${texto(cx, 160, s, { t: 11, peso: 700, ancla: 'middle' })}${texto(cx, 194, nombre, { t: 8, ancla: 'middle', color: SUAVE })}`;
  const nombre = (s, x, pasos) => texto(x, 118, s, { t: 8.5, ancla: 'middle', color: SUAVE, extra: pasos ? t.anim('fill', pasos, { saltos: true }) : '' });
  const ficha = `${caja(0, 36, 200, 62, { r: 0, f: NOCHE })}${cara(40, 68, 21, 2)}${texto(72, 66, GENTE[2], { t: 18, peso: 600 })}${texto(72, 80, 'Portero · 24 años', { t: 8.5, peso: 400, color: CLARO })}
    ${caja(10, 104, 180, 22, { r: 11 })}<g>${t.mover([[9.1, [0, 0]], [9.4, [60, 0]]])}${caja(12, 106, 56, 18, { r: 9, f: BLANCO })}</g>${nombre('Partidos', 40, [[0, TINTA], [9.2, SUAVE]])}${nombre('Estadísticas', 100, [[0, SUAVE], [9.2, TINTA]])}${nombre('Multas', 160)}
    <g>${t.anim('opacity', [[9.1, 1], [9.3, 0]])}${barras}</g><g opacity="0">${t.ver(9.4)}${anillo(58, .82, '82%', 'Minutos', AZUL)}${anillo(142, .64, '11', 'Convocatorias', CIELO)}</g>`;
  return movil(t, `${pantalla(t, 0, 5, lista)}${pantalla(t, 5.3, null, ficha)}${tapa}${cabecera()}${menu(t, [[0, 'plantilla'], [5, 'plantilla', false]])}${entre(t, 0, 5, pestanas(t, ['Jugadores', 'Cuerpo técnico'], [[0, 0]]))}`, {
    texto: 'Pasa los cromos con el dedo y toca uno para abrir su ficha', foto: 7.5,
    mano: [[[0, FUERA], [1.5, [150, 130]], [2.3, [50, 130]], [3.1, [150, 130]], [3.9, [50, 130]], [4.5, [100, 130]], [5.1, [100, 130]], [6, FUERA], [8, FUERA], [8.9, [100, 116]], [9.6, [100, 116]], [10.6, FUERA]], [4.8, 9.1], [[1.6, 2.3], [3.2, 3.9]]],
  });
}

// ---- Partidos --------------------------------------------------------------------------------------------
const ONCE = [[100, 158], [40, 138], [80, 142], [120, 142], [160, 138], [40, 114], [80, 118], [120, 118], [160, 114], [80, 93], [120, 93]];
export function escenaPartidos() {
  const t = linea(14);
  const formas = `${texto(12, 77, '9 jugados · 5 por jugar', { t: 8.5, color: SUAVE })}${capsula(t, ['lista', 'cronologia', 'partidos'], [[0, 0], [2.6, 1]])}`;
  const lista = `<g>${t.anim('opacity', [[2.6, 1], [2.8, 0]])}${[0, 1].map(i => fila(96 + i * 35, { ic: 'partidos', uno: RIVALES[i], dos: ['En casa', 'Fuera'][i], lado: derecha(116 + i * 35, ['12:00', '18:30'][i]) })).join('')}</g>`;
  const cronologia = `<g opacity="0">${t.ver(2.9)}<path d="M24 104V188" stroke="${SUP3}" stroke-width="2"/><path d="M24 104V160" stroke="${AZUL}" stroke-width="2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1">${t.trazar(3, 3.7)}</path>
    ${[['V', '3-0', AZUL, BLANCO], ['E', '1-1', '#c7cef5', TINTA], ['V', '2-1', AZUL, BLANCO], ['', '12:00', SUP2, BLANCO]].map(([s, m, f, c], i) => { const y = 104 + i * 27;
      return `${nace(t, 3.1 + i * .15, 24, y, `<circle r="9" fill="${f}" stroke="#0b0d12" stroke-width="2"/>${texto(0, 3, s, { t: 8, peso: 700, ancla: 'middle', color: c })}`)}${aparece(t, 3.2 + i * .15, `${texto(42, y - 1, RIVALES[i], { t: 9.5, peso: 600 })}${texto(42, y + 9, i % 2 ? 'Fuera' : 'En casa', { t: 7.5, peso: 400, color: SUAVE })}${derecha(y + 3, m)}`, { dy: 0 })}`; }).join('')}</g>`;
  // Detalle: el once entra en el campo por líneas y salen sus goles.
  const detalle = `${texto(100, 54, RIVALES[0], { t: 11, peso: 600, ancla: 'middle' })}${texto(100, 74, '3-0', { t: 19, peso: 700, ancla: 'middle' })}
    ${caja(12, 80, 176, 92, { r: 12, f: NOCHE })}<path d="M12 126H188M100 138a12 12 0 1 0 0-24 12 12 0 0 0 0 24zM70 172v-14h60v14" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>
    ${ONCE.map(([x, y], i) => nace(t, 5.9 + i * .07, x, y, `<circle r="7.5" fill="${BLANCO}"/>${texto(0, 3, i + 1, { t: 7.5, peso: 700, color: TINTA, ancla: 'middle' })}`)).join('')}
    ${[[88, 87], [128, 87], [168, 108]].map(([x, y], i) => nace(t, 7.4 + i * .25, x, y, `<circle r="5.5" fill="${AZUL}"/>${ico('gol', 0, 0, 8)}`)).join('')}`;
  const tabla = `${titulo('Clasificación', 58)}${[['Villa Norte', 30], ['Unión Oeste', 28], ['Nosotros', 27], ['Rayo Sur', 24]].map(([n, p], i) => {
    const y = 68 + i * 24, nos = i === 2, dy = nos ? -24 : i === 1 ? 24 : 0, puntos = v => texto(178, y + 14, v, { peso: 700, ancla: 'end' });
    return `<g>${dy ? t.mover([[11.2, [0, 0]], [11.9, [0, dy]]]) : ''}${caja(12, y, 176, 21, { r: 9, f: nos ? AZUL : SUP })}${texto(40, y + 14, n, { t: 9.5, peso: nos ? 700 : 500 })}${nos ? entre(t, 0, 11.2, puntos(p)) + entre(t, 11.2, null, puntos(p + 3)) : puntos(p)}</g>`;
  }).join('')}${[1, 2, 3, 4].map((n, i) => texto(24, 82 + i * 24, n, { t: 9, ancla: 'middle' })).join('')}`;
  return movil(t, `${pantalla(t, 0, 5.2, `${titulo('Partidos')}${formas}${lista}${cronologia}`)}${pantalla(t, 5.5, 9.3, detalle)}${pantalla(t, 9.7, null, tabla)}
    ${tapa}${cabecera()}${menu(t, [[0, 'partidos'], [5.2, 'partidos', false], [9.3, 'partidos']])}<g>${t.anim('opacity', [[5.2, 1], [5.4, 0], [9.3, 0], [9.5, 1]])}${pestanas(t, ['Calendario', 'Resultados', 'Clasificación'], [[0, 0], [9.6, 2]])}</g>`, {
    texto: 'Calendario, detalle de cada partido con su once y clasificación del grupo', foto: 8.6,
    mano: [[[0, FUERA], [2.2, enCapsula(1, 3)], [3, enCapsula(1, 3)], [4.6, [110, 106]], [5.2, [110, 106]], [6, FUERA], [10, FUERA]], [2.6, 4.9]],
  });
}

// ---- Leer la convocatoria --------------------------------------------------------------------------------------
export function escenaConvocatoria() {
  const t = linea(12);
  const sello = (y, s, f, tinta) => boton(164, y, 40, s, { h: 17, t: 8, f, tinta });
  const filas = [1, 0, 3].map((i, k) => { const y = 160 + k * 35; return fila(y, { i, uno: GENTE[i], dos: ['Medio', 'Lateral', 'Delantero'][k],
    lado: i ? sello(y + 16, i === 1 ? '18:02' : '18:15', NOCHE, CIELO) : entre(t, 0, 6.2, sello(y + 16, 'Sin leer', SUP3, SUAVE)) + entre(t, 6.2, null, sello(y + 16, 'Ahora', AZUL, '#fff')) }); }).join('');
  const dice = (a, b) => `${texto(54, 82, `${a}, ${GENTE[0]}`, { peso: 700 })}${texto(54, 93, b, { t: 8, peso: 400, color: CLARO })}`;
  const yo = `${caja(12, 66, 176, 60, { r: 16, f: NOCHE, dentro: t.anim('height', [[6.2, 60], [6.6, 36]]) })}${cara(34, 84, 12, 0)}
    ${entre(t, 0, 6.2, `${dice('Estás convocado', 'Confirma que la has leído')}${pulsa(t, 100, 111, 6, boton(100, 111, 160, 'La he leído', { h: 20, t: 9 }))}`)}${entre(t, 6.2, null, dice('Leída', 'Estás convocado'))}${nace(t, 6.3, 174, 84, hecho(0, 0, 9, { f: BLANCO, color: TINTA }))}`;
  const cuantos = n => texto(12, 143, n, { t: 14, peso: 700 });
  const barra = `${entre(t, 0, 6.3, cuantos(14))}${entre(t, 6.3, null, cuantos(15))}${texto(33, 143, 'de 20 la han leído', { t: 9, peso: 400, color: SUAVE })}${caja(12, 149, 176, 6, { r: 3, f: SUP3 })}<rect x="12" y="149" height="6" rx="3" fill="${CIELO}" width="123">${t.anim('width', [[6.3, 123], [6.9, 132]])}</rect>`;
  return movil(t, `<g>${t.anim('opacity', [[2.6, 1], [2.9, 0]])}${titulo('Inicio')}${caja(12, 68, 176, 80, { r: 18, f: AZUL })}${texto(24, 90, RIVALES[0], { t: 16, peso: 600 })}${caja(12, 156, 176, 38, { r: 14 })}</g>
    ${pantalla(t, 3, null, `${titulo('Convocatoria')}${yo}<g>${t.mover([[6.2, [0, 0]], [6.6, [0, -24]]])}${barra}${filas}</g>`)}${tapa}${cabecera()}
    ${aviso(t, .9, 2.7, 'Convocatoria publicada', `${RIVALES[0]} · Domingo, 12:00`)}`, {
    texto: 'Llega el aviso, la abres y confirmas con un toque', foto: 7.5,
    mano: [[[0, FUERA], [1.9, [110, 32]], [2.7, [110, 32]], [4.2, FUERA], [5.5, [110, 113]], [6.3, [110, 113]], [7.5, FUERA]], [2.4, 6]],
  });
}

// ---- Multas ----------------------------------------------------------------------------------------------------------
export function escenaMultas() {
  const t = linea(13);
  const total = `${caja(12, 66, 176, 54, { r: 18, f: CLARO })}${texto(24, 82, 'Multas por cobrar', { t: 8.5, color: TINTA })}${texto(24, 102, '14 €', { t: 19, peso: 700, color: TINTA })}${caja(24, 109, 152, 5, { r: 2.5, f: 'rgba(10,11,14,.15)' })}<rect x="24" y="109" height="5" rx="2.5" fill="${AZUL}" width="0">${t.anim('width', [[.6, 0], [1.6, 104]])}</rect>`;
  const deuda = fila(126, { i: 1, uno: GENTE[1], dos: '2 multas', lado: texto(178, 146, '3 €', { t: 12, peso: 700, ancla: 'end' }) });
  // Un plazo que se agota: la multa se duplica.
  const plazo = `${caja(12, 66, 176, 92, { r: 18, f: NOCHE })}${texto(24, 86, 'Llegar tarde', { t: 11, peso: 600 })}${texto(24, 98, 'Sin pagar', { t: 8, peso: 400, color: CLARO })}
    ${entre(t, 0, 7.3, texto(160, 94, '2 €', { t: 20, peso: 700, ancla: 'middle' }))}${nace(t, 7.35, 160, 87, texto(0, 7, '4 €', { t: 20, peso: 700, ancla: 'middle' }))}
    ${[['A tiempo', 5.2], ['Sin plazo', 6.2], ['Recargo', 7.2]].map(([s, a], i) => `${caja(22 + i * 53, 112, 50, 34, { r: 11, f: 'rgba(255,255,255,.08)' })}<rect x="${22 + i * 53}" y="112" width="50" height="34" rx="11" fill="${i === 2 ? BLANCO : AZUL}" opacity="0">${t.ver(a)}</rect>${texto(47 + i * 53, 132, s, { t: 8.5, peso: 600, ancla: 'middle', extra: i === 2 ? t.anim('fill', [[0, BLANCO], [a, TINTA]], { saltos: true }) : '' })}`).join('')}`;
  const columna = (x, h, i, s, p) => `<rect x="${x}" width="44" rx="10" fill="${p === 1 ? AZUL : SUP2}" y="${146 - h}" height="${h + 14}">${t.anim('height', [[s, 0], [s + .7, h + 14]])}${t.anim('y', [[s, 160], [s + .7, 146 - h]])}</rect>${nace(t, s + .6, x + 22, 131 - h, cara(0, 0, 11, i))}${aparece(t, s + .5, texto(x + 22, 154, `${p}º`, { t: 12, peso: 700, ancla: 'middle' }))}`;
  const podio = `${titulo('Podio')}${columna(30, 30, 3, 9.7, 2)}${columna(78, 52, 1, 10.1, 1)}${columna(126, 18, 4, 9.5, 3)}`;
  return movil(t, `${pantalla(t, 0, 4.5, `${titulo('Multas')}${total}${deuda}`)}${pantalla(t, 4.8, 8.8, `${titulo('Multas')}${plazo}`)}${pantalla(t, 9.2, null, podio)}
    ${tapa}${cabecera()}${menu(t, [[0, 'multas']])}${pestanas(t, ['Pendientes', 'Historial', 'Podio'], [[0, 0], [8.9, 2]])}`, {
    texto: 'Quién debe, cuánto tiempo hay para pagar y el podio de la temporada', foto: 7.9,
    mano: [[[0, FUERA], [7.8, FUERA], [8.5, enPestana(2, 3)], [9.2, enPestana(2, 3)], [10.2, FUERA]], [8.8]],
  });
}

// ---- Eventos: di si vas ----------------------------------------------------------------------------------------------------
export function escenaAsistir() {
  const t = linea(12);
  const cartel = `${caja(12, 40, 176, 42, { r: 16, f: AZUL })}${texto(24, 59, 'Cena del equipo', { t: 14, peso: 600 })}${texto(24, 72, 'Sábado · 21:00', { t: 9, peso: 400, color: CLARO })}`;
  const respuestas = [['hecho', 'Voy'], ['reloj', 'Quizá'], ['cerrar', 'No voy']].map(([i, s], k) => {
    const x = 41 + k * 59, dentro = tinta => `${ico(i, x - 16, 102, 11, tinta)}${texto(x - 7, 105.5, s, { t: 9.5, peso: 600, color: tinta })}`;
    if (k) return caja(x - 28, 88, 56, 28, { r: 14, f: SUP2 }) + dentro(BLANCO);
    return pulsa(t, x, 102, 2.2, `${caja(x - 28, 88, 56, 28, { r: 14, f: SUP2, dentro: t.anim('fill', [[0, SUP2], [2.3, BLANCO]], { saltos: true }) })}${entre(t, 0, 2.3, dentro(BLANCO))}${entre(t, 2.3, null, dentro(TINTA))}`);
  }).join('');
  const partes = ['Menú', 'Mesa', 'Cuenta'];
  // La mesa crece con cada uno que se apunta; el quinto es un acompañante.
  const llegan = [2.7, 4, 4.4, 4.8, 6.6, 5.2], orden = [...llegan].sort((a, b) => a - b);
  const mesa = `${caja(30, 173, 140, 28, { r: 14, f: SUP3 })}${llegan.map((s, i) => {
    const x = 56 + (i % 3) * 44, y = i < 3 ? 162 : 212;
    return `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${SUP3}" stroke-width="1.5" stroke-dasharray="3 3"/>${nace(t, s, x, y, i === 4 ? `<circle r="11" fill="${CIELO}"/>${texto(0, 3.5, '+1', { peso: 700, color: TINTA, ancla: 'middle' })}` : cara(0, 0, 11, i))}`;
  }).join('')}${orden.map((s, k) => entre(t, s, orden[k + 1] ?? null, texto(100, 191, k ? `Van ${k + 1}` : 'Va 1', { t: 11, peso: 600, ancla: 'middle' }))).join('')}`;
  const linea2 = (y, a, b) => `${texto(42, y, a, { t: 9, peso: 400, color: '#5a6070' })}${texto(158, y, b, { t: 9, color: TINTA, ancla: 'end' })}`;
  const cuenta = `<g opacity="0">${t.ver(8.3)}<g>${t.mover([[8.1, [0, 80]], [8.7, [0, 0]]])}<path d="M30 156l7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7 7-7 7 7V250H30z" fill="${BLANCO}"/>
    ${linea2(172, '6 menús', '150 €')}${linea2(187, 'Pone el bote', '-30 €')}<path d="M42 195H158" stroke="#c9cede" stroke-dasharray="3 3"/>${texto(42, 217, 'Por persona', { peso: 600, color: TINTA })}${nace(t, 9.3, 138, 212, texto(0, 7, '20 €', { t: 19, peso: 700, color: AZUL, ancla: 'middle' }))}</g></g>`;
  return movil(t, `${cabecera()}${cartel}${respuestas}<g>${t.anim('opacity', [[8, 1], [8.25, 0]])}${mesa}</g>${cuenta}${selector(t, partes, [[0, 1], [8, 2]], 123)}`, {
    texto: 'Di si vas, mira quién se apunta y cuánto toca por persona', foto: 5.8,
    mano: [[[0, FUERA], [1.7, [41, 106]], [2.9, [41, 106]], [4, FUERA], [5.8, FUERA], [6.3, [100, 214]], [7, [100, 214]], [7.7, enSelector(2, 3, 123)], [8.4, enSelector(2, 3, 123)], [9.4, FUERA]], [2.2, 6.5, 8]],
  });
}

// ---- Eventos: vota ------------------------------------------------------------------------------------------------------------
export function escenaVotar() {
  const t = linea(13);
  const vaso = (x, s, a, b, cuando) => `<clipPath id="guia-vaso${x}"><rect x="${x}" y="68" width="50" height="72" rx="14"/></clipPath><g clip-path="url(#guia-vaso${x})">${caja(x, 68, 50, 72, { r: 0, f: SUP2 })}<rect x="${x}" width="50" fill="${AZUL}" y="${140 - a}" height="80">${cuando ? t.anim('y', [[cuando, 140 - a], [cuando + .6, 140 - b]]) : ''}</rect></g>
    ${texto(x + 25, 92, s, { t: 15, peso: 700, ancla: 'middle' })}${texto(x + 25, 104, 'enero', { t: 8, peso: 400, ancla: 'middle' })}${cuando ? nace(t, cuando + .1, x + 42, 72, hecho(0, 0, 8, { f: BLANCO, color: TINTA })) : ''}`;
  const partes = ['Día', 'Menú', 'Mesa', 'Cuenta'], punto = `<circle cx="96" cy="43" r="3.2" fill="${CIELO}"/>`; // lo que falta por hacer
  const dias = `${texto(12, 56, '¿Qué día puedes?', { t: 16, peso: 600 })}${vaso(14, 16, 26, 44, 1.8)}${vaso(75, 17, 12)}${vaso(136, 23, 36, 54, 2.8)}${texto(100, 160, 'Marca todos los que puedas', { t: 9, peso: 400, color: SUAVE, ancla: 'middle' })}`;
  const barra = (y, s, a, b, color) => `${texto(14, y + 8, s, { t: 9 })}${caja(62, y, 124, 10, { r: 5, f: SUP3 })}<rect x="62" y="${y}" height="10" rx="5" fill="${color}" width="${a}">${t.anim('width', [[6.2, a], [6.9, b]])}</rect>`;
  const carta = (x, s, p) => `${caja(x, 100, 82, 88, { r: 13, f: BLANCO })}${texto(x + 11, 117, s, { t: 11, peso: 700, color: TINTA })}${[56, 44, 50, 38].map((w, i) => caja(x + 11, 125 + i * 8, w, 4, { r: 2, f: '#c9cede' })).join('')}${texto(x + 11, 180, p, { t: 13, peso: 700, color: TINTA })}`;
  const menus = `${barra(66, 'Asador', 50, 92, AZUL)}${barra(82, 'Italiano', 62, 62, CIELO)}${carta(14, 'Asador', '32 €')}${carta(104, 'Italiano', '24 €')}
    ${nace(t, 6.2, 62, 146, `<g transform="rotate(-9)">${boton(0, 0, 60, 'Tu voto', { f: AZUL, tinta: '#fff', t: 10.5 })}</g>`)}`;
  const plato = (x, y, w, s, cuando) => `${caja(x, y, w, 24, { r: 12, f: SUP2, dentro: cuando ? t.anim('fill', [[0, SUP2], [cuando, BLANCO]], { saltos: true }) : '' })}${texto(x + w / 2, y + 15.5, s, { t: 9, ancla: 'middle', extra: cuando ? t.anim('fill', [[0, BLANCO], [cuando, TINTA]], { saltos: true }) : '' })}`;
  const platos = `${titulo('Tus platos')}${texto(14, 78, 'Primero', { t: 9, color: SUAVE })}${plato(12, 84, 76, 'Ensalada', 9.6)}${plato(94, 84, 82, 'Croquetas')}${texto(14, 128, 'Segundo', { t: 9, color: SUAVE })}${plato(12, 134, 76, 'Lubina')}${plato(94, 134, 82, 'Entrecot', 10.6)}${nace(t, 11.1, 172, 51, hecho(0, 0, 10))}`;
  return movil(t, `${pantalla(t, 0, 4.2, `<g transform="translate(0 26)">${dias}</g>`)}${pantalla(t, 4.5, 8.2, menus)}${pantalla(t, 8.5, null, `<g transform="translate(0 26)">${platos}</g>`)}${tapa}${cabecera()}${selector(t, partes, [[0, 0], [4.2, 1]])}${entre(t, 0, 6.2, punto)}${entre(t, 8.6, 10.7, punto)}${menu(t, [[0, 'eventos']])}`, {
    texto: 'Marca los días que puedes, vota tu menú favorito y elige tus platos', foto: 7,
    mano: [[[0, FUERA], [1.4, [39, 142]], [2, [39, 142]], [2.5, [161, 142]], [3.1, [161, 142]], [3.9, enSelector(1, 4)], [4.5, enSelector(1, 4)], [5.5, [60, 156]], [6.5, [60, 156]], [7.5, FUERA], [9.2, [50, 120]], [9.8, [50, 120]], [10.3, [135, 170]], [10.9, [135, 170]], [11.8, FUERA]], [1.8, 2.8, 4.2, 6.1, 9.6, 10.6]],
  });
}

// ---- Datos ---------------------------------------------------------------------------------------------------------------------------
export function escenaDatos() {
  const t = linea(14);
  const trazo = (d, color, ancho, a, b) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1">${t.trazar(a, b)}</path>`;
  const equipo = `${[70, 100, 130, 156].map(y => `<path d="M16 ${y}H184" stroke="${SUP2}"/>`).join('')}${trazo('M18 152L46 144 74 138 102 124 130 120 158 108 182 100', SUP3, 3, .4, 1.8)}${trazo('M18 152L46 148 74 130 102 126 130 102 158 90 182 74', CIELO, 4, .8, 2.6)}
    ${nace(t, 2.6, 182, 74, `<circle r="6" fill="${BLANCO}"/>`)}${aparece(t, 2.8, boton(144, 56, 60, '27 puntos', { h: 19, t: 8.5 }))}`;
  const punta = (r, k, i) => [r * k * Math.sin(i * 2 * Math.PI / 5), -r * k * Math.cos(i * 2 * Math.PI / 5)].map(v => v.toFixed(1));
  const red = ks => `M${ks.map((k, i) => punta(42, k, i).join(' ')).join('L')}z`;
  const perfil = (s, ks, relleno, borde) => `<g opacity="0">${t.ver(s)}<g>${t.escala([[s - .1, .1], [s + .6, 1.08], [s + .9, 1]])}<path d="${red(ks)}" fill="${relleno}" stroke="${borde}" stroke-width="2" stroke-linejoin="round"/></g></g>`;
  const jugadores = `${[0, 1, 2, 3].map(i => cara(22 + i * 26, 50, 10, i)).join('')}${[[22, 5.2, CIELO], [74, 7.3, '#fff']].map(([x, s, c]) => `<circle cx="${x}" cy="50" r="12.5" fill="none" stroke="${c}" stroke-width="2" opacity="0">${t.ver(s)}</circle>`).join('')}
    <g transform="translate(100 118)">${[1, .66, .33].map(k => `<path d="${red(Array(5).fill(k))}" fill="none" stroke="${SUP3}"/>`).join('')}${perfil(5.5, [.9, .6, .75, .5, .8], `${AZUL}99`, CIELO)}${perfil(7.6, [.55, .95, .5, .85, .6], '#ffffff2e', '#fff')}
    ${['Goles', 'Minutos', 'Asistencias', 'Tiros', 'Partidos'].map((s, i) => { const [x, y] = punta(50, 1, i); return texto(x, +y + 3, s, { t: 7.5, color: SUAVE, ancla: ['middle', 'start', 'start', 'end', 'end'][i] }); }).join('')}</g>`;
  const ranking = `${titulo('Ranking')}${[[3, 9, 128], [0, 7, 100], [2, 4, 60]].map(([i, n, w], k) => `${cara(24, 82 + k * 30, 10, i)}<rect x="40" y="${74 + k * 30}" height="16" rx="8" fill="${k ? NOCHE : AZUL}" width="0">${t.anim('width', [[10.3 + k * .25, 0], [11.2 + k * .25, w]])}</rect>${aparece(t, 11 + k * .25, texto(48 + w, 86.5 + k * 30, n, { t: 12, peso: 700 }), { dy: 0, dx: -8 })}`).join('')}`;
  return movil(t, `${pantalla(t, 0, 4.5, equipo)}${pantalla(t, 4.8, 9.6, jugadores)}${pantalla(t, 9.9, null, ranking)}${tapa}${cabecera()}
    ${menu(t, [[0, 'estadisticas']])}${pestanas(t, ['Equipo', 'Jugadores'], [[0, 0], [4.5, 1]])}`, {
    texto: 'La marcha del equipo, los jugadores cara a cara y los rankings', foto: 8.8,
    mano: [[[0, FUERA], [3.3, FUERA], [4.2, enPestana(1, 2)], [4.8, enPestana(1, 2)], [6.2, FUERA], [6.9, [74, 52]], [7.6, [74, 52]], [8.8, FUERA]], [4.4, 7.2]],
  });
}

// ---- Cumpleaños -------------------------------------------------------------------------------------
export function escenaCumple() {
  const t = linea(14);
  // 1. Tu cuenta: pones tu fecha.
  const fecha = `${caja(12, 132, 176, 34, { r: 12, f: SUP2 })}${texto(22, 146, 'Fecha de nacimiento', { t: 7.5, peso: 400, color: SUAVE })}
    ${entre(t, 0, 2.2, texto(22, 159, 'Elige el día', { t: 10, peso: 600, color: SUAVE }))}${entre(t, 2.2, null, texto(22, 159, '14 de marzo de 1999', { t: 10, peso: 600 }))}
    ${ico('partidos', 172, 149, 13, CIELO)}`;
  const tuya = `${ico('tarta', 100, 102, 30, CIELO)}${texto(100, 124, 'Sale en tu ficha y el equipo te felicita', { t: 8, peso: 400, color: SUAVE, ancla: 'middle' })}${fecha}
    ${pulsa(t, 100, 209, 3.4, boton(100, 209, 172, 'Guardar', { h: 28, t: 11 }))}`;
  // 2. El día: llega el aviso.
  const bloqueo = `<rect width="200" height="270" fill="${NOCHE}"/><rect width="200" height="270" fill="#060709" fill-opacity=".45"/>${texto(100, 64, '9:00', { t: 40, peso: 600, ancla: 'middle' })}${texto(100, 80, 'sábado, 14 de marzo', { t: 9, peso: 400, ancla: 'middle', color: CLARO })}`;
  // 3. La ventana del cumple, con globos, y el botón de felicitar.
  const globo = (x, c, s, d) => `<g transform="translate(${x} 0)"><g>${t.mover([[s, [0, 150]], [s + d, [6, -30]]])}<path d="M0 13q-3 7 1 13" stroke="${CLARO}" stroke-opacity=".6" fill="none"/><ellipse rx="9" ry="11" fill="${c}"/></g></g>`;
  const papel = (x, y, c, s) => `<rect x="-2.5" y="-1.5" width="5" height="3" rx="1" fill="${c}" opacity="0" transform="translate(100 200)">${t.mover([[s, [0, 0]], [s + 1.2, [x, y]]])}${t.anim('opacity', [[s, 0], [s + .05, 1], [s + 1, 1], [s + 1.4, 0]])}</rect>`;
  const ventana = `${caja(0, 30, 200, 240, { r: 20, f: '#171a20' })}<rect x="0" y="30" width="200" height="86" rx="20" fill="${AZUL}" fill-opacity=".55"/>
    ${[[26, CIELO, 7.4, 3.4], [70, BLANCO, 7.9, 3], [124, AZUL, 7.2, 3.6], [168, CLARO, 8.1, 3.2]].map(g => globo(...g)).join('')}
    ${texto(14, 58, '¡Hoy es el cumple de Leo!', { t: 13, peso: 700 })}
    <circle cx="100" cy="118" r="27" fill="${CIELO}"/>${cara(100, 118, 24, 1)}
    ${texto(100, 166, '27', { t: 24, peso: 700, ancla: 'middle' })}${texto(100, 178, 'años', { t: 8, peso: 400, color: SUAVE, ancla: 'middle' })}
    ${caja(12, 184, 176, 18, { r: 9, f: SUP2 })}${entre(t, 7, 9.7, texto(100, 196, 'Sé el primero en felicitarle', { t: 7.5, peso: 400, color: SUAVE, ancla: 'middle' }))}
    ${entre(t, 9.7, null, `${cara(26, 193, 6, 0)}${cara(36, 193, 6, 2)}${cara(46, 193, 6, 4)}${texto(58, 196, 'Le han felicitado tú, Nico y 4 más', { t: 7, peso: 500 })}`)}
    ${pulsa(t, 100, 220, 9.4, `${caja(14, 207, 172, 26, { r: 13, f: BLANCO })}${entre(t, 0, 9.6, texto(100, 224, 'Felicitar a Leo', { t: 10.5, peso: 600, color: TINTA, ancla: 'middle' }))}${entre(t, 9.6, null, texto(100, 224, '¡Felicitado!', { t: 10.5, peso: 600, color: TINTA, ancla: 'middle' }))}`)}
    ${[[-70, -120, AZUL], [-40, -150, BLANCO], [-10, -130, CIELO], [20, -160, CLARO], [50, -125, AZUL], [75, -140, BLANCO], [-60, -90, CIELO], [60, -95, CLARO], [-25, -170, BLANCO], [35, -110, CIELO]].map(([x, y, c], i) => papel(x, y, c, 9.5 + i * .03)).join('')}`;
  return movil(t, `${titulo('Tu app')}${cabecera()}${hojita(t, .4, 4.3, 60, 'Tu cumpleaños', tuya)}
    <g opacity="0">${t.ver(4.6, 7, .2)}${bloqueo}</g>
    ${aviso(t, 5.2, 6.9, '¡Hoy es el cumple de Leo!', 'Cumple 27 años. Entra y felicítale.', 96)}
    <g opacity="0">${t.ver(7)}<g>${t.mover([[6.8, [0, 70]], [7.3, [0, 0]]])}${ventana}</g></g>`, {
    texto: 'Pon tu cumpleaños en tu cuenta. Ese día el equipo recibe un aviso y te felicita con un toque', foto: 10.2,
    mano: [[[0, FUERA], [1.4, [120, 150]], [2.1, [120, 150]], [2.9, [110, 210]], [3.6, [110, 210]], [4.4, FUERA], [8.4, FUERA], [9.1, [110, 222]], [9.8, [110, 222]], [10.8, FUERA]], [2, 3.4, 9.4]],
  });
}
