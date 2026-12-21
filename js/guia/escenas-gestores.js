// Escenas de la guía para los gestores: convocar, el once, multas, bajas, eventos y cuenta.
// Las de los datos del acta están en escenas-datos.js y las de Entrenos, en escenas-entrenos.js.
import { linea } from '../escenas.js';
import {
  movil, texto, caja, ico, boton, cara, hecho, aparece, entre, nace, pulsa, pantalla, cabecera, titulo, menu, fila, aviso, hojita, tapa,
  BLANCO, TINTA, SUAVE, SUP2, SUP3, AZUL, CIELO, NOCHE, CLARO, GENTE,
} from './piezas.js';

const FUERA = [230, 250];
const centro = (x, y, s, o = {}) => texto(x, y, s, { ancla: 'middle', ...o });

// ---- Preparar y publicar la convocatoria ------------------------------------------------
export function escenaConvocar() {
  const t = linea(14);
  const marca = [1.6, 2.4, null, 3.2]; // el tercero está de baja
  const lista = marca.map((s, i) => {
    const y = 68 + i * 34;
    return `${fila(y, { i, uno: GENTE[i], dos: s ? ['Portero', 'Defensa', '', 'Delantero'][i] : ' ', h: 31 })}${s ? '' : texto(46, y + 24.5, 'De baja: lesión', { t: 8, color: '#ff7f98' })}
      <circle cx="172" cy="${y + 15.5}" r="8" fill="none" stroke="${SUP3}" stroke-width="2"/>${s ? nace(t, s, 172, y + 15.5, hecho(0, 0, 9)) : ''}`;
  }).join('');
  const veces = [0, 1.6, 2.4, 3.2];
  const publicar = pulsa(t, 100, 219, 5, `${caja(14, 205, 172, 28, { r: 14, f: BLANCO })}${veces.map((s, n) => entre(t, s, veces[n + 1] ?? null, centro(100, 223, n ? `Publicar · ${n}` : 'Publicar', { t: 11, peso: 600, color: TINTA }))).join('')}`);
  // Publicada: sale un aviso a cada móvil y van llegando las lecturas.
  const movilillo = (x, i) => `<g>${caja(x, 74, 34, 58, { r: 9, f: SUP2 })}${caja(x + 3, 78, 28, 50, { r: 6, f: '#0b0d12' })}${nace(t, 6.6 + i * .25, x + 17, 90, `${caja(-12, -6, 24, 12, { r: 4, f: BLANCO })}<circle cx="-6" r="2.5" fill="${AZUL}"/>`)}${nace(t, [8, 9, 99, 8.6][i], x + 17, 114, hecho(0, 0, 8))}</g>`;
  const llegada = `${titulo('Publicada')}${[0, 1, 2, 3].map(i => movilillo(14 + i * 46, i)).join('')}
    ${[[6, 0], [8, 1], [8.6, 2], [9, 3]].map(([s, n], k, l) => entre(t, k ? s : 0, l[k + 1]?.[0], texto(12, 158, `${n} de 4 la han leído`, { t: 12, peso: 600 }))).join('')}
    ${pulsa(t, 55, 190, 10.7, `${caja(12, 174, 84, 32, { r: 16, f: SUP2 })}${ico('campana', 32, 190, 13, CIELO)}${texto(43, 193.5, 'Avisar')}`)}${caja(104, 174, 84, 32, { r: 16, f: SUP2 })}${ico('compartir', 121, 190, 13, CIELO)}${texto(131, 193.5, 'Compartir')}`;
  return movil(t, `${pantalla(t, 0, 5.4, `${titulo('Convocatoria')}${lista}${publicar}`)}${pantalla(t, 5.8, null, llegada)}${tapa}${cabecera()}
    ${aviso(t, 11.2, null, 'Aviso enviado', 'A quien aún no la ha leído')}`, {
    texto: 'Marca a los citados, publica y avisa a quien falte por leerla', foto: 9.8,
    mano: [[[0, FUERA], [1.4, [172, 86]], [1.8, [172, 86]], [2.2, [172, 120]], [2.6, [172, 120]], [3, [172, 188]], [3.5, [172, 188]], [4.6, [120, 220]], [5.3, [120, 220]], [6.4, FUERA], [9.6, FUERA], [10.4, [55, 192]], [11, [55, 192]], [12, FUERA]], [1.6, 2.4, 3.2, 5, 10.7]],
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
  // Dos dibujos: 4-4-2 y 4-3-3. Al cambiar de formación, cada ficha va a su sitio.
  const A = [[100, 190], [36, 160], [78, 165], [122, 165], [164, 160], [36, 126], [78, 131], [122, 131], [164, 126], [78, 97], [122, 97]];
  const B = [[100, 190], [36, 160], [78, 165], [122, 165], [164, 160], [62, 130], [100, 136], [138, 130], [156, 98], [44, 98], [100, 91]];
  const fichas = A.map(([x, y], i) => {
    const dx = B[i][0] - x, dy = B[i][1] - y, ultimo = i === 10;
    return `<g>${t.mover([[5.6, [0, 0]], [6.4, [dx, dy]], ...(ultimo ? [[8.3, [dx, dy]], [9.1, [dx + 22, dy + 14]]] : [])])}${nace(t, 1 + i * .22, x, y, `<circle r="9" fill="${i ? BLANCO : CIELO}"/>${centro(0, 3.5, i + 1, { t: 9, peso: 700, color: TINTA })}`)}</g>`;
  }).join('');
  const chip = (x, s, pasos, tintas) => `${caja(x, 48, 54, 22, { r: 11, f: SUP2, dentro: t.anim('fill', pasos, { saltos: true }) })}${centro(x + 27, 62.5, s, { t: 9.5, peso: 600, extra: t.anim('fill', tintas, { saltos: true }) })}`;
  return movil(t, `${chip(12, '4-4-2', [[0, BLANCO], [5.6, SUP2]], [[0, TINTA], [5.6, BLANCO]])}${chip(73, '4-3-3', [[0, SUP2], [5.6, BLANCO]], [[0, BLANCO], [5.6, TINTA]])}${chip(134, '3-5-2', [[0, SUP2]], [[0, BLANCO]])}
    ${caja(12, 78, 176, 126, { r: 14, f: NOCHE })}<path d="M12 141H188M100 157a16 16 0 1 0 0-32 16 16 0 0 0 0 32zM64 204v-18h72v18M64 78v18h72V78" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="1.3"/>${fichas}
    ${pulsa(t, 100, 222, 11, boton(100, 222, 172, 'Guardar alineación', { h: 26, t: 10.5 }))}${cabecera()}${nace(t, 11.4, 176, 222, hecho(0, 0, 9))}`, {
    texto: 'Elige a los titulares, cambia la formación y arrastra a cada uno a su sitio', foto: 7.5,
    mano: [[[0, FUERA], [4.8, [100, 61]], [5.9, [100, 61]], [7.8, [100, 93]], [8.3, [100, 93]], [9.1, [122, 107]], [9.7, [122, 107]], [10.7, [110, 223]], [11.3, [110, 223]], [12.2, FUERA]], [5.6, 11], [[8.2, 9.2]]],
  });
}

// ---- Multas: poner y cobrar ----------------------------------------------------------------------------
export function escenaPonerMulta() {
  const t = linea(14);
  const campo = (y, nombre, valor, s) => `${texto(14, y, nombre, { t: 8, color: SUAVE })}${caja(12, y + 5, 176, 26, { r: 10, f: SUP2 })}${aparece(t, s, texto(22, y + 22, valor, { t: 10.5, peso: 600 }), { dy: 6 })}`;
  const hoja = `${campo(76, 'Quién', GENTE[1], 1.6)}${campo(116, 'Motivo', 'Llegar tarde', 2.6)}${texto(14, 168, 'Total', { t: 10, color: SUAVE })}${entre(t, 0, 2.8, texto(186, 170, '0 €', { t: 18, peso: 700, ancla: 'end' }))}${nace(t, 2.85, 172, 164, centro(0, 6, '2 €', { t: 18, peso: 700 }))}
    ${pulsa(t, 100, 209, 4.4, boton(100, 209, 172, 'Poner multa', { h: 28, t: 11 }))}`;
  const pendiente = `${titulo('Multas')}${fila(70, { i: 1, uno: GENTE[1], dos: 'Llegar tarde', h: 40, lado: `${entre(t, 0, 7.1, pulsa(t, 156, 90, 7, boton(156, 90, 50, 'Cobrar', { h: 22, t: 9 })))}${nace(t, 7.2, 156, 90, boton(0, 0, 52, 'Pagada', { h: 22, t: 9, f: NOCHE, tinta: CIELO }))}` })}`;
  const plazo = `${aparece(t, 8.7, `${caja(12, 118, 176, 52, { r: 16, f: '#d9d0ff' })}${ico('alerta', 32, 144, 17, TINTA)}${texto(48, 141, '2 multas', { peso: 700, color: TINTA })}${texto(48, 153, 'Fuera de plazo', { t: 8.5, peso: 400, color: TINTA })}${pulsa(t, 153, 144, 10.4, boton(153, 144, 56, 'Recargar', { h: 22, t: 9, f: TINTA, tinta: '#fff' }))}`)}
    ${nace(t, 10.8, 100, 192, boton(0, 0, 90, '2 € → 4 €', { h: 28, t: 13, f: AZUL, tinta: '#fff' }))}`;
  return movil(t, `${titulo('Multas')}${caja(12, 68, 176, 50, { r: 16, f: CLARO })}<g opacity="0">${t.ver(5.1)}${caja(0, 36, 200, 200, { r: 0, f: '#0b0d12' })}${pendiente}${plazo}</g>${tapa}${cabecera()}${hojita(t, .6, 4.8, 36, 'Nueva multa', hoja)}`, {
    texto: 'Elige a quién y el motivo: el importe sale solo. Después, cobra o recarga', foto: 9.8,
    mano: [[[0, FUERA], [1.3, [90, 84]], [1.8, [90, 84]], [2.3, [90, 126]], [2.8, [90, 126]], [4, [110, 210]], [4.7, [110, 210]], [5.6, FUERA], [6.6, [156, 92]], [7.3, [156, 92]], [8.4, FUERA], [10, [153, 146]], [10.7, [153, 146]], [11.6, FUERA]], [1.5, 2.5, 4.4, 7, 10.4]],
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
  const votos = `${titulo('Votación')}${voto(80, 'Asador', 140, 1)}${voto(116, 'Italiano', 70)}${pulsa(t, 100, 168, 8, boton(100, 168, 110, 'Elegir este', { h: 26, t: 11 }))}`;
  const paga = (y, i, s) => fila(y, { i, uno: GENTE[i], dos: 'Ensalada y entrecot', lado: s ? `${entre(t, 0, s, boton(158, y + 16, 50, 'Marcar', { h: 19, t: 8.5, f: SUP3, tinta: BLANCO }))}${entre(t, s, null, boton(158, y + 16, 50, 'Pagado', { h: 19, t: 8.5, f: AZUL, tinta: '#fff' }))}` : boton(158, y + 16, 50, 'Marcar', { h: 19, t: 8.5, f: SUP3, tinta: BLANCO }) });
  const cuenta = `${titulo('La cuenta')}${paga(68, 0, 10.2)}${paga(104, 1, 11)}${paga(140, 4)}${caja(12, 180, 176, 34, { r: 17, f: BLANCO })}${ico('informe', 34, 197, 15, TINTA)}${texto(48, 200.5, 'PDF para el restaurante', { t: 10.5, peso: 600, color: TINTA })}`;
  return movil(t, `${pantalla(t, 0, 4.6, pegado)}${pantalla(t, 5, 8.8, votos)}${pantalla(t, 9.2, null, cuenta)}${tapa}${cabecera()}
    ${aviso(t, 4.4, 6.4, 'Cena del equipo', 'Di si vas y vota el menú')}`, {
    texto: 'Pega el menú del restaurante, publica, elige lo más votado y apunta los pagos', foto: 11.6,
    mano: [[[0, FUERA], [.8, [158, 130]], [1.4, [158, 130]], [2.6, FUERA], [7.2, FUERA], [7.7, [100, 170]], [8.3, [100, 170]], [9, FUERA], [9.9, [158, 86]], [10.4, [158, 86]], [10.8, [158, 122]], [11.3, [158, 122]], [12.3, FUERA]], [1.1, 8, 10.2, 11]],
  });
}

// ---- Tu cuenta de gestor ---------------------------------------------------------------------------------------------
export function escenaCuenta() {
  const t = linea(11);
  const acceso = `${texto(14, 88, 'Email', { t: 8, color: SUAVE })}${caja(12, 93, 176, 26, { r: 10, f: SUP2 })}<rect x="22" y="103" height="5" rx="2.5" width="0" fill="${BLANCO}">${t.anim('width', [[1, 0], [1.8, 92]])}</rect>${texto(14, 134, 'Contraseña', { t: 8, color: SUAVE })}${caja(12, 139, 176, 26, { r: 10, f: SUP2 })}${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${25 + i * 10}" cy="152" r="2.6" fill="${BLANCO}" opacity="0">${t.ver(2 + i * .09, null, .05)}</circle>`).join('')}${pulsa(t, 100, 209, 3.4, boton(100, 209, 172, 'Entrar', { h: 28, t: 11 }))}`;
  const opcion = (y, i, a, b) => fila(y, { ic: i, uno: a, dos: b, h: 36, f: SUP2 });
  const cuenta = `${opcion(76, 'movil', 'Móviles de los jugadores', 'Desbloquea a quien cambie de móvil')}${opcion(118, 'descargar', 'Exportar datos a Excel', 'Plantilla, partidos y multas')}${opcion(160, 'candado', 'Cambiar contraseña', 'Cuando quieras')}
    ${[[76, 5.6], [118, 7.2], [160, 8.8]].map(([y, s]) => `<rect x="12" y="${y}" width="176" height="36" rx="11" fill="none" stroke="${CIELO}" stroke-width="2" opacity="0">${t.ver(s, s + 1.4)}</rect>`).join('')}`;
  return movil(t, `${titulo('Inicio')}${caja(12, 68, 176, 80, { r: 18, f: AZUL })}${cabecera()}${entre(t, 4, null, `<circle cx="180" cy="22" r="11" fill="#fff"/>${ico('usuario', 180, 22, 12, TINTA)}`)}${menu(t, [[0, 'inicio']])}
    ${hojita(t, .5, 3.9, 48, 'Gestión del equipo', acceso)}${hojita(t, 5, null, 40, 'Tu cuenta', cuenta)}`, {
    texto: 'Con tu usuario, el botón de arriba se pone blanco y puedes editar', foto: 7.6,
    mano: [[[0, FUERA], [3, [110, 211]], [3.7, [110, 211]], [4.4, [180, 24]], [5, [180, 24]], [5.6, [150, 96]], [7, [150, 96]], [7.3, [150, 138]], [8.6, [150, 138]], [8.9, [150, 180]], [10.2, [150, 180]]], [3.4, 4.7]],
  });
}
