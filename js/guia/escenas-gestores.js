// Escenas de la guía para los gestores: el partido, convocar, el once, Studio, multas, bajas, eventos y cuenta.
// Las de los datos del acta están en escenas-datos.js y las de Entrenos, en escenas-entrenos.js.
import { CARTEL, CLUB } from '../config.js';
import { linea } from '../escenas.js';
import {
  movil, texto, caja, ico, boton, cara, hecho, aparece, entre, nace, pulsa, pantalla, cabecera, titulo, menu, pestanas, enPestana, club, accion, selector, fila, aviso, hojita, tapa,
  BLANCO, TINTA, SUAVE, SUP2, SUP3, AZUL, CIELO, NOCHE, CLARO, GENTE,
} from './piezas.js';

const FUERA = [230, 250];
const centro = (x, y, s, o = {}) => texto(x, y, s, { ancla: 'middle', ...o });

// ---- Inteligencia deportiva ---------------------------------------------------------------
export function escenaInteligencia() {
  const t = linea(14.5);
  const barras = [30, 12, 12, 46, 46, 12, 46, 46].map((h, i) => nace(t, .4 + i * .12, 28 + i * 20.6, 168, `<rect x="-6" y="${-h}" width="12" height="${h}" rx="4" fill="#fff" fill-opacity="${i === 7 ? .5 : .2}"/>`)).join('');
  const equipo = `${caja(12, 66, 176, 124, { r: 16, f: AZUL })}${texto(24, 88, 'Primeros en defensa,', { t: 12.5, peso: 600 })}${texto(24, 102, 'décimos en ataque', { t: 12.5, peso: 600, color: CLARO })}${barras}<path d="M28 150L70 146 110 132 150 128 172 134" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1">${t.anim('stroke-dashoffset', [[0, 1], [1.4, 1], [2.6, 0]])}</path>`;
  const equipos = ['Racing', 'Cosmos', 'Nosotros', 'Atlético'], alto = 24;
  const sube = 5.6; // al ganar, pasamos del tercero al primero
  const tabla = equipos.map((n, i) => `<g>${t.mover([[sube, [0, 0]], [sube + .7, [0, i === 2 ? -2 * alto : i < 2 ? alto : 0]]])}${caja(12, 110 + i * alto, 176, 21, { r: 8, f: i === 2 ? NOCHE : SUP2 })}${texto(24, 124.5 + i * alto, n, { t: 9, peso: i === 2 ? 700 : 500 })}${i === 2 ? `${entre(t, 0, sube, texto(178, 124.5 + i * alto, '26', { t: 9.5, peso: 700, ancla: 'end' }))}${entre(t, sube, null, texto(178, 124.5 + i * alto, '29', { t: 9.5, peso: 700, ancla: 'end' }))}` : texto(178, 124.5 + i * alto, [28, 27, 0, 24][i], { t: 9.5, ancla: 'end' })}</g>`);
  const simulador = `${caja(12, 66, 176, 36, { r: 14, f: SUP2 })}${pulsa(t, 52, 84, 5.3, `${caja(16, 70, 70, 28, { r: 10, f: SUP3 })}${entre(t, 5.3, null, caja(16, 70, 70, 28, { r: 10, f: AZUL }))}${centro(51, 87.5, 'Nosotros', { t: 9 })}`)}${centro(149, 87.5, 'Racing', { t: 9 })}${entre(t, 0, 5.3, centro(100, 87.5, 'Empate', { t: 7.5, color: SUAVE }))}${entre(t, 5.3, null, centro(100, 88, '1 - 0', { t: 11, peso: 700 }))}${tabla.filter((_, i) => i !== 2).join('')}${tabla[2]}`;
  const aro = 2 * Math.PI * 36;
  const vestuario = `${caja(12, 66, 176, 128, { r: 16, f: CLARO })}<g transform="rotate(-90 62 130)"><circle cx="62" cy="130" r="36" fill="none" stroke="${TINTA}" stroke-opacity=".12" stroke-width="9"/><circle cx="62" cy="130" r="36" fill="none" stroke="${AZUL}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${aro}" stroke-dashoffset="${aro}">${t.anim('stroke-dashoffset', [[0, aro], [8.3, aro], [9.4, aro * .19]])}</circle></g>${centro(62, 139, '81', { t: 25, peso: 700, color: TINTA })}
    ${[['Entrenan', .81], ['Constantes', .68], ['Con minutos', .91]].map(([n, v], i) => aparece(t, 8.6 + i * .3, `${texto(112, 98 + i * 31, n, { t: 8, color: TINTA })}${caja(112, 103 + i * 31, 64, 5, { r: 2.5, f: '#c3ccec' })}${caja(112, 103 + i * 31, 64 * v, 5, { r: 2.5, f: AZUL })}`)).join('')}`;
  const onda = s => Array.from({ length: 49 }, (_, i) => `${i ? 'L' : 'M'}${(100 + s * 20 * Math.sin(Math.PI * i / 16)).toFixed(1)} ${(92 + i * 2.05).toFixed(1)}`).join('');
  const adn = `${caja(12, 65, 176, 133, { r: 16, f: NOCHE })}${centro(100, 82, 'Cerrojo', { t: 18, peso: 700 })}<path d="${onda(-1)}" fill="none" stroke="${AZUL}" stroke-width="2.6"/><path d="${onda(1)}" fill="none" stroke="${CIELO}" stroke-width="2.6"/>
    ${[['Defiende', 'Ataca', -1], ['En casa', 'Fuera', -1], ['1.ª parte', '2.ª parte', 1]].map(([a, b, m], i) => aparece(t, 11.5 + i * .4, `<path d="M80 ${108.4 + i * 32.8}H120" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle cx="${100 + m * 20}" cy="${108.4 + i * 32.8}" r="4.5" fill="#fff"/>${texto(72, 111.5 + i * 32.8, a, { t: 8.5, ancla: 'end', color: m < 0 ? BLANCO : SUAVE })}${texto(128, 111.5 + i * 32.8, b, { t: 8.5, color: m > 0 ? BLANCO : SUAVE })}`)).join('')}`;
  return movil(t, `${titulo('Inteligencia')}${entre(t, 0, 3.6, equipo)}${pantalla(t, 3.6, 8, simulador)}${pantalla(t, 8, 11, vestuario)}${pantalla(t, 11, null, adn)}${cabecera()}`, {
    texto: 'El rendimiento del equipo, el simulador de la clasificación, el estado del vestuario y el ADN', foto: 7,
    mano: [[[0, FUERA], [4.3, FUERA], [5.1, [52, 88]], [5.6, [52, 88]], [6.8, FUERA]], [5.3]],
  });
}

// ---- Preparar y publicar la convocatoria ------------------------------------------------
export function escenaConvocar() {
  const t = linea(14);
  const marca = [1.6, 2.4, null, 3.2]; // el tercero está de baja
  const lista = marca.map((s, i) => {
    const y = 68 + i * 34;
    return `${fila(y, { i, uno: GENTE[i], dos: s ? ['Lateral', 'Medio', '', 'Delantero'][i] : ' ', h: 31 })}${s ? '' : texto(46, y + 24.5, 'De baja: lesión', { t: 8, color: '#ff7f98' })}
      <circle cx="172" cy="${y + 15.5}" r="8" fill="none" stroke="${SUP3}" stroke-width="2"/>${s ? nace(t, s, 172, y + 15.5, hecho(0, 0, 9)) : ''}`;
  }).join('');
  // Junto al título, cuánto falta para tenerla lista. Avanza al marcar.
  const progreso = `<circle cx="172" cy="50" r="11" fill="none" stroke="${SUP3}" stroke-width="4"/><circle cx="172" cy="50" r="11" fill="none" stroke="${AZUL}" stroke-width="4" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset=".5" transform="rotate(-90 172 50)">${t.anim('stroke-dashoffset', [[3.2, .5], [3.7, .25], [4, .25], [4.4, 0]])}</circle>${entre(t, 0, 3.4, centro(172, 53, '2', { t: 8.5, peso: 700 }))}${entre(t, 3.4, 4.2, centro(172, 53, '3', { t: 8.5, peso: 700 }))}${entre(t, 4.2, null, centro(172, 53, '4', { t: 8.5, peso: 700 }))}`;
  const publicar = `<circle cx="26" cy="219" r="14" fill="${SUP2}"/>${ico('papelera', 26, 219, 13, '#ff7f98')}${boton(82, 219, 84, 'Guardar borrador', { h: 28, t: 9, f: SUP2, tinta: BLANCO })}${pulsa(t, 158, 219, 5, boton(158, 219, 60, 'Publicar', { h: 28, t: 10.5 }))}`;
  // Publicada: sale un aviso a cada móvil y van llegando las lecturas.
  const movilillo = (x, i) => `<g>${caja(x, 74, 34, 58, { r: 9, f: SUP2 })}${caja(x + 3, 78, 28, 50, { r: 6, f: '#0b0d12' })}${nace(t, 6.6 + i * .25, x + 17, 90, `${caja(-12, -6, 24, 12, { r: 4, f: BLANCO })}<circle cx="-6" r="2.5" fill="${AZUL}"/>`)}${nace(t, [8, 9, 99, 8.6][i], x + 17, 114, hecho(0, 0, 8))}</g>`;
  const llegada = `${titulo('Publicada')}${[0, 1, 2, 3].map(i => movilillo(14 + i * 46, i)).join('')}
    ${[[6, 0], [8, 1], [8.6, 2], [9, 3]].map(([s, n], k, l) => entre(t, k ? s : 0, l[k + 1]?.[0], texto(12, 158, `${n} de 4 la han leído`, { t: 12, peso: 600 }))).join('')}
    ${caja(12, 170, 176, 56, { r: 16, f: NOCHE })}${pulsa(t, 60, 190, 10.7, accion(60, 190, 'campana', 'Avisar', { r: 14 }))}${accion(140, 190, 'compartir', 'Compartir', { r: 14 })}`;
  return movil(t, `${pantalla(t, 0, 5.4, `${titulo('Convocatoria')}${progreso}${lista}${publicar}`)}${pantalla(t, 5.8, null, llegada)}${tapa}${cabecera()}
    ${aviso(t, 11.2, null, 'Aviso enviado', 'A quien aún no la ha leído')}`, {
    texto: 'Marca a los convocados, publica y avisa a quien falte por leerla', foto: 9.8,
    mano: [[[0, FUERA], [1.4, [172, 86]], [1.8, [172, 86]], [2.2, [172, 120]], [2.6, [172, 120]], [3, [172, 188]], [3.5, [172, 188]], [4.6, [160, 221]], [5.3, [160, 221]], [6.4, FUERA], [9.6, FUERA], [10.4, [62, 192]], [11, [62, 192]], [12, FUERA]], [1.6, 2.4, 3.2, 5, 10.7]],
  });
}

// ---- Todo lo de un partido, desde su cartel ----------------------------------------------
export function escenaPartidoGestor() {
  const t = linea(14.5);
  const acciones = [['plantilla', 'Convocatoria'], ['campo', 'Alineación'], ['estadisticas', 'Datos'], ['multas', 'Multa'], ['camara', 'Fotos'], ['editar', 'Editar']];
  const donde = i => [44 + (i % 3) * 56, 117 + Math.floor(i / 3) * 37];
  const cartel = `${caja(12, 42, 176, 150, { r: 20, f: AZUL })}${texto(24, 58, 'Liga · Jornada 14', { t: 8 })}${centro(100, 78, 'Rival A', { t: 15, peso: 600 })}
    ${entre(t, 0, 8, centro(100, 94, 'Domingo, 12:00 · En casa', { t: 8.5, color: CLARO }))}${entre(t, 8, null, centro(100, 94, 'Domingo, 11:30 · En casa', { t: 8.5, peso: 700 }))}
    ${acciones.map(([i, s], k) => { const [x, y] = donde(k), b = accion(x, y, i, s); return aparece(t, .3 + k * .15, k === 5 ? pulsa(t, x, y, 3.4, b) : b); }).join('')}
    ${nace(t, 1.8, 54, 107, hecho(0, 0, 5.5, { f: BLANCO, color: TINTA }))}`;
  const dato = (y, nombre, valor) => `${texto(14, y, nombre, { t: 8, color: SUAVE })}${caja(12, y + 5, 176, 24, { r: 10, f: SUP2 })}${valor(y + 21)}`;
  const hoja = `${dato(90, 'Fecha y hora', y => `${entre(t, 0, 5.2, texto(22, y, 'Domingo 10 · 12:00', { peso: 600 }))}${entre(t, 5.2, null, texto(22, y, 'Domingo 10 · 11:30', { peso: 600 }))}`)}${dato(130, 'Campo', y => texto(22, y, 'Campo municipal', { peso: 600 }))}
    ${texto(14, 176, 'Lo tuyo manda sobre la RFFM', { t: 8, peso: 400, color: SUAVE })}${pulsa(t, 100, 209, 7.2, boton(100, 209, 172, 'Guardar', { h: 28, t: 11 }))}`;
  const marca = (y, tarde) => `${caja(121, y - 11, 62, 22, { r: 11, f: NOCHE })}${tarde ? `${entre(t, 0, 12, `<circle cx="132" cy="${y}" r="8.5" fill="${AZUL}"/>`)}${entre(t, 12, null, `<circle cx="152" cy="${y}" r="8.5" fill="${AZUL}"/>`)}` : `<circle cx="132" cy="${y}" r="8.5" fill="${AZUL}"/>`}${['hecho', 'reloj', 'cerrar'].map((i, k) => ico(i, 132 + k * 20, y, 10)).join('')}`;
  const asistencia = `${titulo('Asistencia')}${[0, 1, 3].map((g, i) => { const y = 84 + i * 32, tarde = i === 1; return `${cara(24, y, 10, g)}${texto(40, y - 1, GENTE[g], { t: 9.5, peso: 600 })}${tarde ? `${entre(t, 0, 12, texto(40, y + 9, 'Viene', { t: 7.5, color: SUAVE }))}${entre(t, 12, null, texto(40, y + 9, 'Tarde · 2 €', { t: 7.5, color: CIELO }))}` : texto(40, y + 9, 'Viene', { t: 7.5, color: SUAVE })}${marca(y, tarde)}`; }).join('')}
    ${nace(t, 12.4, 100, 176, boton(0, 0, 150, 'Multa puesta: llegar tarde', { h: 24, t: 9, f: NOCHE, tinta: CIELO }))}`;
  return movil(t, `${pantalla(t, 0, 10.2, cartel)}${pantalla(t, 10.5, null, asistencia)}${tapa}${cabecera()}${menu(t, [[0, 'partidos']])}${pestanas(t, ['Partido', 'Asistencia', 'Resumen'], [[0, 0], [10, 1]])}${hojita(t, 3.8, 7.7, 52, 'Editar partido', hoja)}`, {
    texto: 'Las acciones del partido, en círculos sobre su cartel, y sus tres pestañas', foto: 2.8,
    mano: [[[0, FUERA], [2.8, [158, 156]], [3.6, [158, 156]], [4.8, [110, 109]], [5.4, [110, 109]], [6.6, [110, 211]], [7.4, [110, 211]], [8.4, FUERA], [9.4, enPestana(1, 3)], [10.2, enPestana(1, 3)], [11.4, [152, 118]], [12.2, [152, 118]], [13.2, FUERA]], [3.4, 5.1, 7.2, 9.9, 12]],
  });
}

// ---- Studio: imágenes para redes ---------------------------------------------------------------
export function escenaStudio() {
  const t = linea(17.5), T = CARTEL.textos, nombres = ['PREVIA', 'RESULTADO', 'ONCE'].map(k => CARTEL.tipos[k].nombre);
  /** Una persona de pie hasta la cintura, sin fondo. `f`: camiseta. */
  const figura = (x, y, k, f = '#dfe6ff', piel = '#c98f6b') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-17 34V12Q-17 2 -7 0L0 3 7 0Q17 2 17 12V34z" fill="${f}"/><path d="M-17 20h34v5h-34z" fill="${AZUL}"/><circle cy="-10" r="8.5" fill="${piel}"/><path d="M-8.5 -11Q-8 -20 0 -20T8.5 -11Q4 -15 -2 -15T-8.5 -11z" fill="${TINTA}"/></g>`;
  /** Un cartel de 88 × 110. `f`: fondo; `foto`: con el jugador; `marco`: el diseño con línea alrededor. */
  let van = 0;
  const cartel = (x, y, k, { f = AZUL, foto = false, marco = false, tinta = BLANCO } = {}) => `<g transform="translate(${x} ${y}) scale(${k})"><clipPath id="guia-cartel${++van}"><rect width="88" height="110" rx="6"/></clipPath><g clip-path="url(#guia-cartel${van})"><rect width="88" height="110" fill="${f}"/><path d="M50 0H88V110H14z" fill="#fff" fill-opacity=".08"/>
    ${CARTEL.tipos.PREVIA.titulo.map((s, i) => centro(44, 26 + i * 22, s.toUpperCase(), { t: 21, peso: 700, color: tinta })).join('')}${foto ? figura(44, 66, 1.3) : `<circle cx="44" cy="69" r="13" fill="none" stroke="${tinta}" stroke-width="2"/>${centro(44, 73, 'VS', { t: 11, peso: 700, color: tinta })}`}
    <rect y="88" width="88" height="22" fill="${NOCHE}" fill-opacity=".82"/>${centro(44, 96, `${CLUB.medio} - Rival A`, { t: 7, peso: 600 })}${centro(44, 103, 'Domingo, 12:00', { t: 5.5, color: CLARO })}${marco ? `<rect x="4" y="4" width="80" height="102" fill="none" stroke="#fff" stroke-width="1.5"/>` : ''}</g></g>`;
  const tipos = `<g>${caja(12, 66, 54, 19, { r: 9.5, f: AZUL })}${nombres.map((s, i) => centro([39, 98, 158][i], 78.5, s, { t: 8, peso: i ? 500 : 600, color: i ? SUAVE : BLANCO })).join('')}</g>`;
  const compartir = (y, s) => { const b = `${caja(12, y - 12, 176, 24, { r: 12, f: BLANCO })}${ico('compartir', 58, y, 11, TINTA)}${texto(68, y + 3.5, 'Compartir o guardar', { t: 9, peso: 600, color: TINTA })}`; return s ? pulsa(t, 100, y, s, b) : b; };
  const subir = `${caja(12, 236, 176, 38, { r: 13, f: SUP2, extra: `stroke="${AZUL}" stroke-width="1.5"` })}${ico('compartir', 32, 255, 14, CIELO)}${texto(48, 252, T.subir.titulo, { t: 10, peso: 600 })}${texto(48, 264, 'Una o varias. No se guardan', { t: 7.5, color: SUAVE })}`;
  const antes = `<g>${t.mover([[1.4, [0, 0]], [2.4, [0, -82]]])}${titulo(T.pestana)}${tipos}${cartel(56, 92, 1)}${compartir(217)}${pulsa(t, 100, 255, 3.2, subir)}</g>`;
  // Quién sale: tres personas en la foto; se toca a la del centro y las demás se apagan.
  const foto = `<clipPath id="guia-studio-foto"><rect x="12" y="66" width="176" height="104" rx="12"/></clipPath><g clip-path="url(#guia-studio-foto)"><rect x="12" y="66" width="176" height="104" fill="#25508a"/><rect x="12" y="132" width="176" height="38" fill="#2d6b4a"/>
    ${figura(50, 130, 1.2, '#7f9be0', '#a8714f')}${figura(152, 130, 1.2, '#7f9be0', '#e0b08c')}<rect x="12" y="66" width="176" height="104" fill="${NOCHE}" opacity="0">${t.anim('opacity', [[5.8, 0], [6.3, .82]])}</rect>${figura(100, 124, 1.45)}</g>
    <circle cx="100" cy="122" r="40" fill="none" stroke="#fff" stroke-width="2" opacity="0">${t.anim('opacity', [[5.8, 0], [6, .9], [6.8, 0]])}${t.anim('r', [[5.8, 14], [6.8, 48]])}</circle>`;
  const M = T.recorte.modos, quien = `${foto}${selector(t, [M.elige, M.quita, M.pone], [[0, 0], [7.2, 1]], 176)}${pulsa(t, 100, 215, 8.6, boton(100, 215, 172, T.recorte.listo, { h: 24, t: 10.5 }))}`;
  // Con la foto: se cambia de diseño y el cartel se rehace.
  const estilos = [{ f: AZUL, foto: true }, { f: '#dfe6ff', foto: true, marco: true, tinta: NOCHE }, { f: NOCHE, foto: true, marco: true }];
  const muestras = estilos.map((o, i) => cartel(24 + i * 54, 176, .5, o)).join('');
  const despues = `${entre(t, 0, 11.4, cartel(48, 42, 1.18, estilos[0]))}${entre(t, 11.4, null, cartel(48, 42, 1.18, estilos[2]))}
    ${muestras}<g>${t.mover([[11.2, [0, 0]], [11.6, [108, 0]]])}<rect x="22" y="174" width="48" height="59" rx="5" fill="none" stroke="${CIELO}" stroke-width="2"/></g>`;
  const final = `${cartel(41, 44, 1.34, estilos[2])}${compartir(212, 14.4)}`;
  return movil(t, `${pantalla(t, 0, 3.7, antes)}${pantalla(t, 9.2, 13.2, despues)}${pantalla(t, 13.4, null, final)}${tapa}${cabecera()}${entre(t, 0, 9, club(t, -1, true))}${hojita(t, 4, 9, 32, T.recorte.titulo, quien)}
    ${aviso(t, 15, null, 'Imagen lista', 'Para tus historias o para el grupo')}`, {
    texto: 'Sube una foto, toca a quien quieras recortar, elige un diseño y comparte la imagen', foto: 12.4,
    mano: [[[0, FUERA], [1.3, [150, 170]], [2.4, [150, 88]], [2.9, [110, 175]], [3.5, [110, 175]], [5.4, [100, 124]], [6, [100, 124]], [6.8, [100, 188]], [7.4, [100, 188]], [8.2, [110, 217]], [8.8, [110, 217]], [10.8, [154, 206]], [11.6, [154, 206]], [13.8, [110, 214]], [14.6, [110, 214]], [15.6, FUERA]], [3.2, 5.8, 7.1, 8.6, 11.3, 14.4], [[1.4, 2.4]]],
  });
}

// ---- Crear un amistoso ------------------------------------------------------------------------
export function escenaCrearPartido() {
  const t = linea(13);
  const etiqueta = (x, y) => boton(x, y, 48, 'Amistoso', { h: 14, t: 7.5, f: NOCHE, tinta: CIELO });
  const liga = (y, uno, dos, lado) => fila(y, { ic: 'partidos', uno, dos, h: 38, lado: texto(178, y + 23, lado, { t: 9.5, peso: 600, ancla: 'end' }) });
  const nuevo = lado => `${fila(70, { ic: 'partidos', uno: 'Rival B', dos: ' ', h: 38, lado: etiqueta(70, 98) })}${lado}`;
  const lista = `${titulo('Partidos')}${liga(70, 'Rival A', 'Jornada 14', '12:00')}${liga(114, 'Rival C', 'Jornada 15', '11:30')}
    ${pulsa(t, 146, 200, 1.4, `${caja(108, 184, 78, 32, { r: 16, f: AZUL })}${ico('mas', 125, 200, 13)}${texto(136, 203.5, 'Partido', { peso: 600 })}`)}`;
  const dato = (y, nombre, valor, s) => `${texto(14, y, nombre, { t: 8, color: SUAVE })}${caja(12, y + 5, 176, 24, { r: 10, f: SUP2 })}${aparece(t, s, texto(22, y + 21, valor, { peso: 600 }), { dy: 6 })}`;
  const hoja = `${caja(12, 62, 176, 26, { r: 13, f: SUP2 })}${caja(15, 65, 85, 20, { r: 10, f: BLANCO })}${centro(57, 78.5, 'Amistoso', { t: 9.5, peso: 600, color: TINTA })}${centro(144, 78.5, 'Copa', { t: 9.5 })}
    ${dato(102, 'Rival', 'Rival B', 2.9)}${dato(140, 'Fecha y hora', 'Sábado 9 · 18:00', 3.9)}${pulsa(t, 100, 206, 5.6, boton(100, 206, 172, 'Crear partido', { h: 28, t: 11 }))}`;
  const creado = `${titulo('Partidos')}${nuevo(`${entre(t, 0, 10.6, texto(178, 93, '18:00', { t: 9.5, peso: 600, ancla: 'end' }))}${nace(t, 10.7, 166, 89, centro(0, 5, '3-1', { t: 14, peso: 700 }))}`)}${liga(114, 'Rival A', 'Jornada 14', '12:00')}
    ${aparece(t, 8.8, pulsa(t, 100, 186, 10.2, boton(100, 186, 172, 'Poner el resultado', { h: 30, t: 11 })))}`;
  return movil(t, `${pantalla(t, 0, 6, lista)}${pantalla(t, 6.5, null, creado)}${tapa}${cabecera()}${hojita(t, 1.9, 6, 30, 'Nuevo partido', hoja)}`, {
    texto: 'Crea un amistoso con su rival y su fecha: sale en el calendario y luego le pones el resultado', foto: 8,
    mano: [[[0, FUERA], [1, [146, 202]], [1.7, [146, 202]], [2.6, [90, 120]], [3.1, [90, 120]], [3.6, [90, 158]], [4.1, [90, 158]], [5.2, [110, 208]], [5.9, [110, 208]], [6.8, FUERA], [9.6, [110, 188]], [10.4, [110, 188]], [11.4, FUERA]], [1.4, 2.8, 3.8, 5.6, 10.2]],
  });
}

// ---- El once -------------------------------------------------------------------------------------
export function escenaOnce() {
  const t = linea(13);
  // Dos dibujos: 4-2-3-1 y 4-4-2. Al cambiar de formación, cada ficha va a su sitio.
  const A = [[100, 190], [36, 160], [78, 165], [122, 165], [164, 160], [78, 140], [122, 140], [40, 114], [100, 117], [160, 114], [100, 91]];
  const B = [[100, 190], [36, 160], [78, 165], [122, 165], [164, 160], [78, 131], [122, 131], [36, 126], [78, 97], [164, 126], [122, 97]];
  const fichas = A.map(([x, y], i) => {
    const dx = B[i][0] - x, dy = B[i][1] - y, ultimo = i === 10;
    return `<g>${t.mover([[5.6, [0, 0]], [6.4, [dx, dy]], ...(ultimo ? [[8.3, [dx, dy]], [9.1, [dx + 20, dy + 12]]] : [])])}${nace(t, 1 + i * .22, x, y, `<circle r="9" fill="${i ? BLANCO : CIELO}"/>${centro(0, 3.5, i + 1, { t: 9, peso: 700, color: TINTA })}`)}</g>`;
  }).join('');
  return movil(t, `${selector(t, ['4-2-3-1', '4-4-2', '4-3-3'], [[0, 0], [5.6, 1]], 50, { suelto: true })}
    ${caja(12, 78, 176, 126, { r: 14, f: NOCHE })}<path d="M12 141H188M100 157a16 16 0 1 0 0-32 16 16 0 0 0 0 32zM64 204v-18h72v18M64 78v18h72V78" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="1.3"/>${fichas}
    ${pulsa(t, 100, 222, 11, boton(100, 222, 172, 'Guardar alineación', { h: 26, t: 10.5 }))}${cabecera()}${nace(t, 11.4, 176, 222, hecho(0, 0, 9))}`, {
    texto: 'Elige a los titulares, cambia la formación y arrastra a cada uno a su sitio', foto: 7.5,
    mano: [[[0, FUERA], [4.8, [100, 61]], [5.9, [100, 61]], [7.8, [122, 99]], [8.3, [122, 99]], [9.1, [142, 111]], [9.7, [142, 111]], [10.7, [110, 223]], [11.3, [110, 223]], [12.2, FUERA]], [5.6, 11], [[8.2, 9.2]]],
  });
}

// ---- Multas: poner y cobrar ----------------------------------------------------------------------------
export function escenaPonerMulta() {
  const t = linea(14);
  const campo = (y, nombre, valor, s) => `${texto(14, y, nombre, { t: 8, color: SUAVE })}${caja(12, y + 5, 176, 26, { r: 10, f: SUP2 })}${aparece(t, s, texto(22, y + 22, valor, { t: 10.5, peso: 600 }), { dy: 6 })}`;
  const hoja = `${campo(76, 'Quién', GENTE[1], 1.6)}${campo(116, 'Motivo', 'Llegar tarde', 2.6)}${texto(14, 168, 'Total', { t: 10, color: SUAVE })}${entre(t, 0, 2.8, texto(186, 170, '0 €', { t: 18, peso: 700, ancla: 'end' }))}${nace(t, 2.85, 172, 164, centro(0, 6, '2 €', { t: 18, peso: 700 }))}
    ${pulsa(t, 100, 209, 4.4, boton(100, 209, 172, 'Poner multa', { h: 28, t: 11 }))}`;
  const pendiente = `${titulo('Multas')}${fila(70, { i: 1, uno: GENTE[1], dos: 'Llegar tarde', h: 40, lado: `${entre(t, 0, 7.1, pulsa(t, 156, 90, 7, boton(156, 90, 50, 'Cobrar', { h: 22, t: 9 })))}${nace(t, 7.2, 156, 90, boton(0, 0, 52, 'Pagada', { h: 22, t: 9, f: NOCHE, tinta: CIELO }))}` })}`;
  const plazo = `${aparece(t, 8.7, `${fila(118, { i: 2, uno: GENTE[2], dos: ' ', h: 40, lado: boton(156, 138, 50, 'Cobrar', { h: 22, t: 9 }) })}${pulsa(t, 74, 146, 10.4, texto(46, 147, 'Fuera de plazo: ×2', { t: 8, color: '#d9d0ff' }))}`)}
    ${nace(t, 10.8, 100, 192, boton(0, 0, 90, '2 € → 4 €', { h: 28, t: 13, f: AZUL, tinta: '#fff' }))}`;
  return movil(t, `${titulo('Multas')}${caja(12, 68, 176, 50, { r: 16, f: CLARO })}<g opacity="0">${t.ver(5.1)}${caja(0, 36, 200, 200, { r: 0, f: '#0b0d12' })}${pendiente}${plazo}</g>${tapa}${cabecera()}${hojita(t, .6, 4.8, 36, 'Nueva multa', hoja)}`, {
    texto: 'Elige a quién y el motivo: el importe sale solo. Después, cóbrala o tócala para poner el recargo', foto: 9.8,
    mano: [[[0, FUERA], [1.3, [90, 84]], [1.8, [90, 84]], [2.3, [90, 126]], [2.8, [90, 126]], [4, [110, 210]], [4.7, [110, 210]], [5.6, FUERA], [6.6, [156, 92]], [7.3, [156, 92]], [8.4, FUERA], [10, [80, 142]], [10.7, [80, 142]], [11.6, FUERA]], [1.5, 2.5, 4.4, 7, 10.4]],
  });
}

// ---- Plantilla: ficha y bajas -------------------------------------------------------------------------------
export function escenaGestionPlantilla() {
  const t = linea(13);
  const puesto = (x, y, s, elegido) => `${caja(x - 13, y - 8, 26, 16, { r: 8, f: SUP3, dentro: elegido ? t.anim('fill', [[0, SUP3], [2.4, BLANCO]], { saltos: true }) : '' })}${centro(x, y + 3, s, { t: 8, peso: 700, extra: elegido ? t.anim('fill', [[0, BLANCO], [2.4, TINTA]], { saltos: true }) : '' })}`;
  const editar = `${cara(38, 76, 22, 3)}${nace(t, 1.2, 54, 92, `<circle r="9" fill="${AZUL}"/>${ico('camara', 0, 0, 10)}`)}${caja(72, 56, 116, 20, { r: 8, f: SUP2 })}${texto(80, 69.5, GENTE[3], { peso: 600 })}${caja(72, 80, 52, 20, { r: 8, f: SUP2 })}${texto(80, 93.5, '9', { peso: 600 })}
    ${caja(28, 108, 144, 116, { r: 12, f: NOCHE })}<path d="M28 166H172M100 178a12 12 0 1 0 0-24 12 12 0 0 0 0 24zM70 224v-14h60v14M70 108v14h60v-14" fill="none" stroke="#fff" stroke-opacity=".22"/>
    ${puesto(100, 214, 'POR')}${puesto(48, 194, 'LI')}${puesto(100, 192, 'DFC')}${puesto(152, 194, 'LD')}${puesto(100, 158, 'MC')}${puesto(52, 132, 'EI')}${puesto(100, 128, 'DC', true)}${puesto(148, 132, 'ED')}`;
  const motivos = [['LESION', 'Lesión'], ['TRABAJO', 'Trabajo'], ['VACACIONES', 'Viaje']].map(([i, s], k) => { const x = 41 + k * 59, elegido = k === 0;
    return `${caja(x - 27, 84, 54, 50, { r: 14, f: SUP2, dentro: elegido ? t.anim('fill', [[0, SUP2], [6.4, AZUL]], { saltos: true }) : '' })}${ico(i, x, 102, 17)}${centro(x, 125, s, { t: 8.5 })}`; }).join('');
  const baja = `${motivos}${texto(14, 154, 'Desde', { t: 8, color: SUAVE })}${caja(12, 159, 84, 24, { r: 10, f: SUP2 })}${texto(22, 174.5, '9 ene')}${texto(106, 154, 'Hasta', { t: 8, color: SUAVE })}${caja(104, 159, 84, 24, { r: 10, f: SUP2 })}${aparece(t, 7.2, texto(114, 174.5, '23 ene'), { dy: 5 })}${pulsa(t, 100, 210, 8.2, boton(100, 210, 172, 'Guardar', { h: 26, t: 11 }))}`;
  const convocar = `${titulo('Convocatoria')}${fila(70, { i: 0, uno: GENTE[0], dos: 'Defensa' })}${fila(106, { i: 3, uno: GENTE[3], dos: ' ' })}${texto(46, 131, 'De baja: lesión', { t: 8, color: '#ff7f98' })}${nace(t, 10, 170, 122, `<circle r="10" fill="#ff7f98"/>${ico('alerta', 0, -.5, 12, TINTA)}`)}${fila(142, { i: 4, uno: GENTE[4], dos: 'Medio' })}`;
  return movil(t, `${titulo('Plantilla')}${cabecera()}${hojita(t, .5, 4.4, 26, '', editar)}${hojita(t, 5, 8.6, 46, 'Apuntar baja', baja)}<g opacity="0">${t.ver(9.1)}${caja(0, 36, 200, 210, { r: 0, f: '#0b0d12' })}${convocar}</g>`, {
    texto: 'Completa la ficha tocando el campo y apunta las bajas: la app avisa al convocar', foto: 10.8,
    mano: [[[0, FUERA], [2, [100, 130]], [2.8, [100, 130]], [4.2, FUERA], [6, [41, 110]], [6.7, [41, 110]], [7.7, [120, 211]], [8.4, [120, 211]], [9.4, FUERA]], [2.4, 6.4, 8.2]],
  });
}

// ---- Organizar un evento ----------------------------------------------------------------------------------------
export function escenaOrganizar() {
  const t = linea(14);
  const lineas = [84, 60, 74, 50, 68];
  const pegado = `${titulo('Menús')}${caja(12, 68, 176, 74, { r: 14, f: SUP2 })}${lineas.map((w, i) => `<rect x="24" y="${80 + i * 11}" height="5" rx="2.5" width="0" fill="${SUAVE}">${t.anim('width', [[1.2 + i * .12, 0], [1.6 + i * .12, w]])}</rect>`).join('')}${boton(158, 128, 44, 'Pegar', { h: 18, t: 8.5 })}
    ${nace(t, 2.8, 100, 178, `${caja(-88, -26, 176, 52, { r: 14, f: BLANCO })}${texto(-74, -6, 'Menú asador', { t: 12, peso: 700, color: TINTA })}${texto(-74, 10, '3 primeros · 3 segundos', { t: 8.5, peso: 400, color: '#5a6070' })}${texto(76, 5, '32 €', { t: 15, peso: 700, color: AZUL, ancla: 'end' })}`)}`;
  const voto = (y, s, w, a) => `${texto(14, y, s)}${caja(12, y + 6, 176, 14, { r: 7, f: SUP2 })}<rect x="12" y="${y + 6}" height="14" rx="7" fill="${a ? AZUL : NOCHE}" width="0">${t.anim('width', [[5.6, 0], [7, w]])}</rect>`;
  const partes = ['Menú', 'Mesa', 'Cuenta'];
  const votos = `${voto(80, 'Asador', 140, 1)}${voto(116, 'Italiano', 70)}${pulsa(t, 100, 168, 8, boton(100, 168, 110, 'Elegir este', { h: 26, t: 11 }))}`;
  const paga = (y, i, s) => fila(y, { i, uno: GENTE[i], dos: 'Menú asador', lado: s ? `${entre(t, 0, s, boton(152, y + 16, 62, 'Marcar pagado', { h: 19, t: 7.5, f: SUP3, tinta: BLANCO }))}${entre(t, s, null, boton(152, y + 16, 50, 'Pagado', { h: 19, t: 8.5, f: AZUL, tinta: '#fff' }))}` : boton(152, y + 16, 62, 'Marcar pagado', { h: 19, t: 7.5, f: SUP3, tinta: BLANCO }) });
  const cuenta = `${paga(68, 0, 10.2)}${paga(104, 1, 11)}${paga(140, 4)}${caja(12, 180, 176, 34, { r: 17, f: BLANCO })}${ico('informe', 34, 197, 15, TINTA)}${texto(48, 200.5, 'PDF para el restaurante', { t: 10.5, peso: 600, color: TINTA })}`;
  return movil(t, `${pantalla(t, 0, 4.6, pegado)}${pantalla(t, 5, 8.8, votos)}${pantalla(t, 9.2, null, cuenta)}${tapa}${cabecera()}${aparece(t, 5, selector(t, partes, [[0, 0], [9, 2]]), { dy: 0 })}
    ${aviso(t, 4.4, 6.4, 'Cena del equipo', 'Di si vas y vota el menú')}`, {
    texto: 'Pega el menú del restaurante, publica, elige lo más votado y apunta los pagos', foto: 11.6,
    mano: [[[0, FUERA], [.8, [158, 130]], [1.4, [158, 130]], [2.6, FUERA], [7.2, FUERA], [7.7, [100, 170]], [8.3, [100, 170]], [9, FUERA], [9.9, [152, 86]], [10.4, [152, 86]], [10.8, [152, 122]], [11.3, [158, 122]], [12.3, FUERA]], [1.1, 8, 10.2, 11]],
  });
}

// ---- Tu cuenta de gestor ---------------------------------------------------------------------------------------------
export function escenaCuenta() {
  const t = linea(11);
  const acceso = `${texto(14, 88, 'Email', { t: 8, color: SUAVE })}${caja(12, 93, 176, 26, { r: 10, f: SUP2 })}<rect x="22" y="103" height="5" rx="2.5" width="0" fill="${BLANCO}">${t.anim('width', [[1, 0], [1.8, 92]])}</rect>${texto(14, 134, 'Contraseña', { t: 8, color: SUAVE })}${caja(12, 139, 176, 26, { r: 10, f: SUP2 })}${ico('ojo', 174, 152, 12, SUAVE)}${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${25 + i * 10}" cy="152" r="2.6" fill="${BLANCO}" opacity="0">${t.ver(2 + i * .09, null, .05)}</circle>`).join('')}${pulsa(t, 100, 209, 3.4, boton(100, 209, 172, 'Entrar', { h: 28, t: 11 }))}`;
  const opcion = (y, i, a, b) => fila(y, { ic: i, uno: a, dos: b, h: 36, f: SUP2 });
  const cuenta = `${opcion(76, 'movil', 'Móviles del equipo', 'Quién es cada uno y desbloquear')}${opcion(118, 'descargar', 'Exportar datos a Excel', 'Elige las hojas y el formato')}${opcion(160, 'candado', 'Cambiar contraseña', 'La de tu usuario')}
    ${[[76, 5.6], [118, 7.2], [160, 8.8]].map(([y, s]) => `<rect x="12" y="${y}" width="176" height="36" rx="11" fill="none" stroke="${CIELO}" stroke-width="2" opacity="0">${t.ver(s, s + 1.4)}</rect>`).join('')}`;
  return movil(t, `${titulo('Inicio')}${caja(12, 68, 176, 80, { r: 18, f: AZUL })}${cabecera()}${entre(t, 4, null, `<circle cx="180" cy="22" r="11" fill="#fff"/>${ico('usuario', 180, 22, 12, TINTA)}`)}${menu(t, [[0, 'inicio']])}
    ${hojita(t, .5, 3.9, 48, 'Gestión administrativa', acceso)}${hojita(t, 5, null, 40, 'Tu cuenta', cuenta)}`, {
    texto: 'Con tu usuario, el botón de arriba se pone blanco y puedes editar', foto: 7.6,
    mano: [[[0, FUERA], [3, [110, 211]], [3.7, [110, 211]], [4.4, [180, 24]], [5, [180, 24]], [5.6, [150, 96]], [7, [150, 96]], [7.3, [150, 138]], [8.6, [150, 138]], [8.9, [150, 180]], [10.2, [150, 180]]], [3.4, 4.7]],
  });
}
