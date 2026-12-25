// Piezas que comparten varias vistas.
import { estado, campoRffm } from '../datos.js';
import { CLUB, FOTOS, MODO_VIAJE } from '../config.js';
import { CAMPOS } from '../campos.js';
import { fueraDePlazo, vecesDebidas, bloquea, resultado, multado, total, agrupar, expulsado, esPropio } from '../calculos.js';
import { textoMotivo, DEPORTIVAS } from '../normativa.js';
import { html, icono, euros, dia, hora, alias, aliasCorto, avatar, plural, aFecha, tono, segmentos, sinTildes } from '../ui.js';
import { colocarTiras } from '../tiras.js';
import { enJuego, conMarcador } from '../directo.js';

export const COMPETICION = { LIGA: 'Liga', COPA: 'Copa', AMISTOSO: 'Amistoso' };
const RESULTADO = { V: 'Victoria', E: 'Empate', D: 'Derrota' };
export const marcaResultado = p => html`<b class="marca-resultado ${resultado(p)}" title="${RESULTADO[resultado(p)]}">${resultado(p)}</b>`;
export const racha = ps => html`<span class="racha" role="img" aria-label="Últimos resultados: ${ps.map(p => RESULTADO[resultado(p)]).join(', ')}">${ps.map(marcaResultado)}</span>`;

export const equipos = p => (p.local_visitante === 'LOCAL'
  ? [[CLUB.siglas, p.goles_favor], [nombreEquipo(p.rival), p.goles_contra]]
  : [[nombreEquipo(p.rival), p.goles_contra], [CLUB.siglas, p.goles_favor]]);

export const etiquetaPartido = p => [COMPETICION[p.competicion], p.jornada && `Jornada ${p.jornada}`].filter(Boolean).join(' · ');
/** Etiqueta de los partidos que no son de liga: Amistoso o Copa. */
export const tipoPartido = p => p.competicion !== 'LIGA' && html`<span class="tipo-partido">${COMPETICION[p.competicion]}</span>`;
export const lugar = p => sitioEscrito(p.campo_manual || p.campo).nombre || (p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera');

/** Resultado publicado antes de la fecha del partido: la RFFM lo ha adjudicado (rival retirado...). */
export const adjudicado = p => p.estado === 'JUGADO' && aFecha(p.fecha) > Date.now();
/** Un partido que se está jugando, en una lista: su marcador y el punto que late. '' si no. */
export const chapaVivo = p => { if (!enJuego(p)) return ''; const [a, b] = equipos(conMarcador(p)); return html`<span class="etiqueta dv-chapa"><i class="dv-punto"></i>${a[1]}-${b[1]}<span class="oculto"> en directo</span></span>`; };
/** `aviso`: lo que le falta por hacer en él al jugador de este móvil. */
export const filaPartido = (p, aviso = '') => {
  const [numero, mes] = dia(p.fecha).split(' ');
  return html`<li><a class="fila partido" href="#/partido/${p.id}">
    <span class="cuando"><strong>${numero}</strong><small>${mes}</small></span>
    <span class="cuerpo"><strong>${nombreEquipo(p.rival)}</strong><small>${tipoPartido(p) || `${etiquetaPartido(p)} · `}${p.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}${adjudicado(p) && ' · Adjudicado'}</small>${aviso && html`<small class="falta-hacer">${aviso}</small>`}</span>
    ${p.estado === 'JUGADO' ? html`<span class="marcador">${equipos(p)[0][1]}-${equipos(p)[1][1]}</span>${marcaResultado(p)}`
      : chapaVivo(p) || html`<span class="etiqueta">${p.estado === 'APLAZADO' ? 'Aplazado' : hora(p.fecha) === '00:00' ? 'Sin hora' : hora(p.fecha)}</span>`}
  </a></li>`;
};

// ---- Cuenta atrás: app.js la actualiza cada segundo ----------------------------
function falta(fecha) {
  const s = Math.ceil((aFecha(fecha) - Date.now()) / 1000); // llega a cero justo a la hora
  if (s <= 0) return null;
  const dos = n => String(n).padStart(2, '0');
  return [[Math.floor(s / 86400), 'días'], [dos(Math.floor(s / 3600) % 24), 'horas'], [dos(Math.floor(s / 60) % 60), 'min'], [dos(s % 60), 'seg']];
}
const cifras = fecha => falta(fecha)?.map(([n, u]) => html`<span><b>${n}</b><small>${u}</small></span>`) ?? html`<b>Es hoy</b>`;
export const cuentaAtras = fecha => html`<span class="cuenta-atras" role="timer" data-cuenta="${fecha}">${cifras(fecha)}</span>`;
export function latir() {
  document.querySelectorAll('[data-cuenta]').forEach(el => {
    const f = falta(el.dataset.cuenta), b = el.querySelectorAll('b');
    if (f && b.length === f.length) b.forEach((x, i) => { if (x.textContent !== String(f[i][0])) x.textContent = f[i][0]; });
    else {
      el.innerHTML = html`${cifras(el.dataset.cuenta)}`;
      if (!f && b.length > 1) dispatchEvent(new Event('empieza')); // acaba de llegar a cero: app.js repinta
    }
  });
}

/** Una multa. `conJugador` muestra de quién es. */
export function filaMulta(s, conJugador = false) {
  const j = multado(estado, s);
  const situacion = s.pagada ? html`<span class="etiqueta bien">Pagada</span>`
    : bloquea(s) ? html`<span class="etiqueta mal">No convocable</span>`
    : fueraDePlazo(s) ? html`<span class="etiqueta aviso">Fuera de plazo</span>`
    : html`<span class="etiqueta">Pendiente</span>`;
  const detalle = [dia(s.fecha), s.contexto === 'PARTIDO' ? 'Partido' : 'Entrenamiento', s.recargos > 0 && plural(s.recargos, 'recargo')].filter(Boolean).join(' · ');
  const centro = html`<span class="cuerpo"><strong>${conJugador ? alias(j) : textoMotivo(s)}</strong>
    <small>${conJugador && html`${textoMotivo(s)}<br>`}${detalle}</small>
    ${s.sancion_deportiva !== 'NINGUNA' && html`<small class="texto-aviso">${DEPORTIVAS[s.sancion_deportiva]}</small>`}
    ${estado.esEditor && fueraDePlazo(s) && html`<small class="texto-aviso">Fuera de plazo: le toca ×${vecesDebidas(s)}</small>`}
    ${s.observaciones && html`<small>${s.observaciones}</small>`}</span>`;
  return html`<li class="fila multa">
    ${conJugador && avatar(j)}
    ${estado.esEditor ? html`<button type="button" class="cuerpo-boton" data-accion="editar-multa" data-id="${s.id}" aria-label="Editar multa: ${textoMotivo(s)}">${centro}</button>` : centro}
    <span class="importe"><strong>${euros(s.importe_total)}</strong>${!(estado.esEditor && !s.pagada) && situacion}</span>
    ${estado.esEditor && !s.pagada && html`<button type="button" class="boton mini" data-accion="cobrar" data-id="${s.id}">Cobrar</button>`}
  </li>`;
}

/** Cuánto se debe y cuánto se ha cobrado, con su barra. */
export const caja = (pendiente, cobrado, pie) => html`<span class="caja-titulo">Multas por cobrar</span>
  <strong class="caja-cifra">${euros(pendiente)}</strong>
  <span class="caja-barra"><i style="width:${pendiente + cobrado ? cobrado / (pendiente + cobrado) * 100 : 0}%"></i></span>
  <span class="caja-pie">${pie}</span>`;

export const flotante = (accion, texto) => estado.esEditor && html`<button type="button" class="flotante" data-accion="${accion}">${icono('mas')}<span>${texto}</span></button>`;

/** Botón de volver a la pantalla de la que se viene. Si no hay ninguna (enlace directo), a la indicada. */
export function volver(ruta, texto) {
  const origen = history.state?.rastro?.at(-1);
  if (origen) {
    ruta = origen.ruta;
    texto = ruta.startsWith('jugador/') ? `Ficha de ${origen.titulo}` : origen.titulo;
  }
  return html`<a class="volver" data-volver href="#/${ruta}">${icono('atras')}<span>${texto}</span></a>`;
}

/**
 * Las opciones del cartel de un partido o un entreno, iguales en los dos: círculo con su icono y su nombre debajo.
 * Cada una: { icono (ya pintado), texto, largo, ruta | accion, datos, apagada }. `apagada`: aún no se puede; se ve más tenue y al tocarla lo explica.
 */
export const opciones = lista => html`<nav class="ops ${lista.filter(Boolean).length > 4 && 'dos-filas'}" aria-label="Opciones">${lista.filter(Boolean).map(o => {
  const dentro = html`<span>${o.icono}${o.hecha && html`<i class="op-hecha">${icono('hecho')}</i>`}</span><small>${o.texto}</small>`;
  return o.ruta ? html`<a class="op" href="#/${o.ruta}" aria-label="${o.largo ?? o.texto}" title="${o.texto}">${dentro}</a>`
    : html`<button type="button" class="op ${o.apagada && 'apagada'}" data-accion="${o.accion}" ${o.datos} aria-label="${o.largo ?? o.texto}" title="${o.texto}">${dentro}</button>`;
})}</nav>`;

/** Igual, en una pantalla con pestañas propias (un entreno, un partido): pasar de una a otra no cuenta como pantalla anterior. `propia`: cómo empiezan sus rutas. */
export function volverDe(propia, ruta, texto) {
  const rastro = history.state?.rastro ?? [], suya = r => r.ruta.startsWith(propia);
  if (!rastro.length || !suya(rastro.at(-1))) return volver(ruta, texto);
  const o = rastro.findLast(r => !suya(r));
  return html`<a class="volver" href="#/${o?.ruta ?? ruta}">${icono('atras')}<span>${o?.titulo ?? texto}</span></a>`;
}

// Lo que hizo cada uno, alrededor de su dorsal: goles y asistencias a la izquierda, tarjetas a la derecha.
const insignia = (clase, dibujo, n) => n > 0 && html`<i class="insignia ${clase}">${icono(dibujo)}${n > 1 && html`<em>${n}</em>`}</i>`;
const insignias = d => html`${insignia('goles', 'gol', d.goles)}${insignia('asistencias', 'asistencia', d.asistencias)}
  ${(d.amarillas > 0 || expulsado(d)) && html`<i class="cartulinas">${Array.from({ length: d.amarillas ?? 0 }, () => html`<i class="tarjeta amarilla"></i>`)}${expulsado(d) && html`<i class="tarjeta roja"></i>`}</i>`}${d.capitan && html`<i class="insignia brazalete">C</i>`}`;
const enPalabras = d => [d.capitan && 'capitán', d.goles > 0 && plural(d.goles, 'gol', 'goles'), d.asistencias > 0 && plural(d.asistencias, 'asistencia'),
  d.amarillas > 0 && plural(d.amarillas, 'amarilla'), expulsado(d) && 'roja'].filter(Boolean).join(', ');

/** Campo de fútbol con jugadores. `fichas`: [{ jugador, dorsal, x, y, datos }]; `datos`: { goles, asistencias, amarillas, roja, capitan } del partido. */
/** `tumbado`: atacando hacia la derecha, para pantallas anchas. Las posiciones se guardan siempre de pie. */
/** `pinta`: cómo se ve cada uno, `({ jugador, dorsal }) => html`; sin ella, un círculo con su dorsal. El once usa camiseta(), de js/camisetas.js. */
export const campo = (fichas, editable = false, tumbado = false, pinta = null) => html`<div class="campo-futbol ${editable && 'editable'} ${tumbado && 'tumbado'}">
  <svg viewBox="${tumbado ? '0 0 88 68' : '0 0 68 88'}" aria-hidden="true"><path ${tumbado && html`transform="rotate(90) translate(0 -88)"`} d="M2 2h64v84H2zM2 44h64M34 53a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 2v13h38V2M25 2v5h18V2M15 86V73h38v13M25 86v-5h18v5"/></svg>
  ${fichas.map(({ jugador: j, dorsal, x: a, y: b, datos = {} }) => {
    const [x, y] = tumbado ? [100 - b, a] : [a, b];
    const dentro = html`${pinta ? html`<b class="vestida">${pinta({ jugador: j, dorsal })}</b>` : html`<b class="${tono(j)}">${dorsal ?? '–'}</b>`}<span>${aliasCorto(j)}</span>${insignias(datos)}`;
    const nombre = [alias(j), enPalabras(datos)].filter(Boolean).join(': ');
    return editable
      ? html`<button type="button" class="ficha" data-jugador="${j.id}" style="left:${x}%;top:${y}%;z-index:${100 - Math.round(y)}" aria-label="${nombre}. Mueve con las flechas">${dentro}</button>`
      : html`<a class="ficha" href="#/jugador/${j?.id}" style="left:${x}%;top:${y}%;z-index:${100 - Math.round(y)}" aria-label="${dorsal ? `${dorsal}, ` : ''}${nombre}">${dentro}</a>`;
  })}
</div>`;

// ---- Datos de la RFFM ----------------------------------------------------------
/** Pestañas comunes a Partidos, Clasificación y Fotos: [ruta, texto]. */
export const PESTANAS_LIGA = [['partidos', 'Calendario'], ['partidos/resultados', 'Resultados'], ['clasificacion', 'Clasificación'], ['fotos', FOTOS.textos.titulo]];

const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e']);
// La RFFM escribe sin tildes: se corrigen las palabras más habituales en nombres de clubes.
const TILDES = {
  atletico: 'Atlético', huracan: 'Huracán', fermin: 'Fermín', seccion: 'Sección', union: 'Unión', olimpico: 'Olímpico',
  alcala: 'Alcalá', leganes: 'Leganés', mostoles: 'Móstoles', tetuan: 'Tetuán', chamartin: 'Chamartín', vicalvaro: 'Vicálvaro',
  sebastian: 'Sebastián', martin: 'Martín', maria: 'María', jose: 'José', angel: 'Ángel', america: 'América',
};
/** "RAYO VALLECANO DE MADRID S.A.D. 'D'" -> "Rayo Vallecano de Madrid D" */
export const nombreEquipo = nombre => (nombre ?? '').trim().split(/\s+/)
  .filter(p => !/^[A-Z]\.([A-Z]\.)+$/.test(p))              // C.D., A.D.C., S.A.D....
  .map((p, i) => /^'.'$/.test(p) ? p.slice(1, 2)             // 'B' -> B
    : /^(CF|FC|CD|CDV|AD|ADC|UD|SD|SAD|RSD|EF|ED|EMF|AF)$/.test(p) ? p // siglas
    : MINUSCULAS.has(p.toLowerCase()) && i > 0 ? p.toLowerCase()
    : TILDES[p.toLowerCase()] ?? p.charAt(0) + p.slice(1).toLowerCase())
  .join(' ') || nombre;

/** Clasificación de la temporada elegida, del grupo configurado si lo hay. */
export function tablaLiga(e, c) {
  const filas = e.clasificacion.filter(f => f.temporada === e.temporada);
  const grupo = filas.some(f => f.rffm_grupo === c?.rffm_grupo) ? c.rffm_grupo : filas[0]?.rffm_grupo;
  return filas.filter(f => f.rffm_grupo === grupo).sort((a, b) => a.posicion - b.posicion);
}

const RACHA_TEXTO = { V: 'Victoria', E: 'Empate', D: 'Derrota' };
export const rachaLiga = (r = '') => r && html`<span class="racha mini" role="img" aria-label="Últimos resultados: ${[...r].map(x => RACHA_TEXTO[x]).join(', ')}">${[...r].map(x => html`<b class="marca-resultado ${x}">${x}</b>`)}</span>`;

/** Cita de los jugadores (la ponen los entrenadores en la app). Solo en partidos por jugar. */
/** Cita en la cabecera del partido, como texto: "Convocatoria 09:45 · lugar" (el lugar, solo si no es el campo). */
export const convocatoria = p => {
  if (!p.hora_convocatoria || p.estado === 'JUGADO') return '';
  const sitio = p.lugar_convocatoria && p.lugar_convocatoria.trim().toLowerCase() !== (p.campo ?? '').trim().toLowerCase() ? capitalizar(p.lugar_convocatoria) : '';
  return html`<p class="convocatoria"><span class="convocatoria-titulo">Convocatoria</span><strong>${p.hora_convocatoria.slice(0, 5)}</strong>${sitio && html`<span class="convocatoria-lugar">${sitio}</span>`}</p>`;
};

// ---- Listas plegables ---------------------------------------------------------
// Se recuerda cuáles están abiertas para que no se cierren al repintar la vista.
const abiertas = new Map();
document.addEventListener('toggle', e => { const k = e.target.dataset?.plegable; if (k) abiertas.set(k, e.target.open); }, true);
/** true si el desplegable con esa clave (data-plegable) está abierto. `deEntrada`: cómo sale si aún no se ha tocado. */
export const estaAbierta = (clave, deEntrada = false) => abiertas.get(clave) ?? deEntrada;
/** Lista que se abre al pulsar. Cerrada enseña el título, un detalle y las caras de los primeros. */
export const listaPlegable = ({ clave, titulo, detalle, jugadores, abierta = false, contenido }) => html`
  <details class="plegable plegable-lista" data-plegable="${clave}" ${(abiertas.get(clave) ?? abierta) && 'open'}>
    <summary><span class="plegable-texto"><strong>${titulo}</strong><small>${detalle}</small></span>
      <span class="plegable-caras" aria-hidden="true">${jugadores.slice(0, 4).map(j => avatar(j))}</span>${icono('abajo')}</summary>${contenido}</details>`;

/**
 * Bloque con pestañas dentro de una vista: consulta varios contenidos sin bajar por la página.
 * `paneles`: [clave, título, contenido]; los que no tienen contenido no salen.
 */
export function bloque({ accion, paneles, actual, etiqueta }) {
  const hay = paneles.filter(([, , x]) => x), v = hay.some(([k]) => k === actual) ? actual : hay[0]?.[0];
  return html`<section class="panel bloque">${hay.length > 1 && segmentos(accion, hay.map(([k, t]) => [k, t]), v, etiqueta)}
    ${hay.map(([k, , x]) => html`<div data-panel="${k}" data-titulo="${hay.find(([c]) => c === k)[1]}" ${k !== v && 'hidden'}>${x}</div>`)}</section>`;
}
/** Cambia de pestaña sin repintar la vista. */
export function verBloque(caja, v) {
  caja.querySelectorAll('.segmentos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.valor === v)));
  caja.querySelectorAll('[data-panel]').forEach(d => {
    const abre = d.hidden && d.dataset.panel === v;
    d.hidden = d.dataset.panel !== v;
    if (abre) colocarTiras(d); // escondidas no se podían centrar
  });
  caja.classList.add('estrena');
  encuadrarBloque(caja);
}
/** Si no cabe entero, se sube lo justo para verlo entre la cabecera y el menú. */
export function encuadrarBloque(caja) {
  const { top, bottom } = caja.getBoundingClientRect(), sobra = bottom + 12 - document.querySelector('.muelle').getBoundingClientRect().top;
  if (sobra > 0) scrollBy({ top: Math.min(sobra, top - 96), behavior: 'smooth' });
}
/** Deslizar el dedo pasa a la pestaña siguiente o a la anterior, salvo sobre algo que ya se desliza. */
export function deslizarBloque(caja) {
  let x0 = null, y0;
  caja?.addEventListener('touchstart', e => { x0 = e.target.closest('.minutero, .fichas, .segmentos, .dt-titulares, .dt-caras, .dt-matriz, .dt-tarjetas, .grafica, .as-columnas, .as-cuadro') ? null : e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  caja?.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    const actual = caja.querySelector('.segmentos [aria-pressed=true]');
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) (dx < 0 ? actual?.nextElementSibling : actual?.previousElementSibling)?.click();
  }, { passive: true });
}

/**
 * Lista larga: se ven los primeros y un botón al final abre el resto. Abierta, el botón
 * queda debajo del último y la vuelve a plegar. `resto` es el contenido que se esconde;
 * `envolver`, opcional, recibe el resto ya preparado para meterlo en otra caja.
 */
export function listaLarga({ clave, primeros, resto, texto, envolver = x => x }) {
  const abierta = !!abiertas.get(clave);
  return html`<div class="mas">${envolver(html`${primeros}<div class="mas-resto" ${!abierta && 'hidden'}>${resto}</div>`)}
    <button type="button" class="mas-boton" data-accion="ver-mas" data-clave="${clave}" data-texto="${texto}" aria-expanded="${String(abierta)}"><span>${abierta ? 'Ver menos' : texto}</span>${icono('abajo')}</button></div>`;
}
/** Totales de una persona: si debe algo, cuánto lleva pagado y qué repite más. */
export function resumenMultas(multas, boton) {
  const debe = total(multas.filter(m => !m.pagada)), todo = total(multas), pagado = todo - debe;
  const [repe] = agrupar(multas, 'motivo').sort((a, b) => b[1].length - a[1].length);
  const partido = multas.filter(m => m.contexto === 'PARTIDO').length;
  return html`<div class="resumen-multas ${debe > 0 && 'debe'}">
    <header><div><small>${debe ? 'Debe' : multas.length ? 'No debe nada' : 'Esta temporada'}</small><strong>${debe ? euros(debe) : multas.length ? 'Al día' : 'Sin multas'}</strong></div>${boton || (!debe && html`<span class="resumen-sello">${icono('hecho')}</span>`)}</header>
    ${multas.length > 0 && html`<span class="resumen-barra"><i style="width:${todo ? pagado / todo * 100 : 100}%"></i></span>
      <p><span><b>${euros(pagado)}</b> pagados</span><span>${debe > 0 ? `de ${euros(todo)}` : plural(multas.length, 'multa')}</span></p>
      <dl><div><dt>Entreno</dt><dd>${multas.length - partido}</dd></div><div><dt>Partido</dt><dd>${partido}</dd></div>
        ${repe[1].length > 1 && html`<div><dt>Repite más</dt><dd>${textoMotivo(repe[1][0])} · ${repe[1].length}</dd></div>`}</dl>`}</div>`;
}
/** Multas de una persona: las cinco más recientes y el resto al pulsar. */
export function listaMultas(multas, id) {
  const lista = xs => html`<ul class="lista">${xs.map(m => filaMulta(m))}</ul>`;
  return multas.length > 6
    ? listaLarga({ clave: `multas-${id}`, primeros: lista(multas.slice(0, 5)), resto: lista(multas.slice(5)), texto: `Ver ${plural(multas.length - 5, 'multa')} más` })
    : lista(multas);
}
export function verMas(b) {
  const abierta = !abiertas.get(b.dataset.clave), antes = b.getBoundingClientRect().top;
  abiertas.set(b.dataset.clave, abierta);
  b.closest('.mas').querySelector('.mas-resto').hidden = !abierta;
  b.setAttribute('aria-expanded', String(abierta));
  b.firstElementChild.textContent = abierta ? 'Ver menos' : b.dataset.texto;
  // Al plegar, el botón se queda bajo el dedo en vez de perderse por arriba.
  if (!abierta) scrollBy({ top: b.getBoundingClientRect().top - antes, behavior: 'instant' });
}

/** Lo que se dice tras avisar a los que faltan: { pendientes, con_avisos }. */
export const avisados = r => {
  const sin = r.pendientes - r.con_avisos;
  return r.con_avisos ? `Aviso enviado a ${plural(r.con_avisos, 'jugador', 'jugadores')}.${sin ? ` ${sin} no ${sin === 1 ? 'tiene' : 'tienen'} los avisos activados.` : ''}`
    : 'Ninguno de los que faltan tiene los avisos activados. Prueba a compartirlo por WhatsApp.';
};

// ---- Campo del partido --------------------------------------------------------
const MAYUS = new Set(['S/N', 'IDB', 'PVO.', 'CDM', 'IDM']);
/** "CALLE PUERTO DE BALBARÁN 18" -> "Calle Puerto de Balbarán 18" */
export const capitalizar = t => (t ?? '').trim().split(/\s+/).map((p, i) => MAYUS.has(p) ? p
  : MINUSCULAS.has(p.toLowerCase()) && i > 0 ? p.toLowerCase() : p.charAt(0) + p.slice(1).toLowerCase()).join(' ');
// ---- Cómo llegar ------------------------------------------------------------------
const PUNTO = /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/;
const rutaA = lugar => `https://www.google.com/maps/dir/?${new URLSearchParams({ api: 1, destination: lugar, travelmode: MODO_VIAJE })}`;
/** Dirección de Google Maps de una `ruta` de js/campos.js: coordenadas, enlace o dirección. */
export function enlaceRuta(ruta) {
  const t = ruta.trim();
  if (/^https:\/\//i.test(t)) return t;
  const m = t.match(PUNTO);
  return rutaA(m ? `${m[1]},${m[2]}` : t);
}
/**
 * Lo que un gestor escribe como campo: un nombre, una dirección, unas coordenadas o un enlace de Google Maps, solos o
 * detrás del nombre («La Mina https://maps.app.goo.gl/...»). `nombre` es lo que se enseña: nunca el enlace ni los números.
 */
function sitioEscrito(texto) {
  const t = (texto ?? '').trim();
  const enlace = t.match(/https?:\/\/\S+/i)?.[0], m = !enlace && t.match(/\(?(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\)?/);
  const punto = m ? `${m[1]}, ${m[2]}` : '', quitar = enlace ?? m?.[0];
  const nombre = quitar ? t.replace(quitar, ' ').replace(/^[\s,:;·-]+|[\s,:;·-]+$/g, '') : t;
  return { nombre, ruta: t && enlaceRuta(enlace ?? (punto || t)), punto };
}
/**
 * Campo de un partido: nombre, dirección, `ruta` para llegar con Google Maps y `punto`, sus coordenadas ('' si no se sabe).
 * Manda js/campos.js; después, las coordenadas de la RFFM y, si no hay, su dirección. En los partidos creados en la app,
 * lo último es lo que se escribió en su campo. Por encima de todo está lo que un gestor cambie en un partido de liga:
 * `campo_manual` pone otro campo y `direccion_manual`, otra forma de llegar.
 */
export function destino(p) {
  const igual = t => sinTildes(t ?? '').trim(), otro = p.campo_manual?.trim();
  const { rffm_campo, campo } = otro ? { campo: otro, rffm_campo: CAMPOS.find(x => igual(x.campo) === igual(otro))?.rffm
    ?? estado.campos.find(x => igual(x.nombre) === igual(otro))?.rffm_codigo ?? null } : p;
  const c = campoRffm(rffm_campo);
  const propio = CAMPOS.find(x => x.rffm != null && x.rffm === rffm_campo)
    ?? (rffm_campo == null && campo ? CAMPOS.find(x => igual(x.campo) === igual(campo)) : null);
  const escrito = sitioEscrito(campo), mano = !!otro || esPropio(p);
  const nombre = propio?.campo || (otro && !c ? escrito.nombre : capitalizar(c?.nombre ?? escrito.nombre));
  if (p.direccion_manual?.trim()) {
    const suya = sitioEscrito(p.direccion_manual);
    return { nombre, direccion: suya.nombre, ruta: suya.ruta, punto: suya.punto };
  }
  const deRffm = c?.direccion ? [capitalizar(c.direccion), c.localidad].filter(Boolean).join(', ') : '';
  const ruta = propio?.ruta?.trim() ? enlaceRuta(propio.ruta)
    : c?.latitud && c?.longitud ? rutaA(`${c.latitud},${c.longitud}`)
    : deRffm ? rutaA(`${nombre}, ${deRffm}`) : mano ? escrito.ruta : '';
  const punto = PUNTO.test(propio?.ruta ?? '') ? propio.ruta : c?.latitud && c?.longitud ? `${c.latitud}, ${c.longitud}` : mano && !deRffm ? escrito.punto : '';
  return { nombre, direccion: propio?.direccion || deRffm, ruta, punto };
}

/** Campo para buscar personas. La vista lo conecta con `montarBuscador`. */
export const buscador = (texto, pista = 'Nombre, apellido o dorsal', etiqueta = 'Buscar jugador') => html`<div class="buscador" role="search">${icono('buscar')}
  <input type="search" data-accion="buscar" value="${texto}" placeholder="${pista}" aria-label="${etiqueta}" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search">
  <button type="button" data-accion="borrar-busqueda" aria-label="Borrar búsqueda" ${!texto && 'hidden'}>${icono('cerrar')}</button></div>`;
/** Llama a `alEscribir` con cada cambio. Al volver al campo se selecciona lo escrito, para buscar a otro sin borrar. */
export function montarBuscador(el, alEscribir) {
  const campo = el.querySelector('.buscador input');
  if (!campo) return;
  campo.addEventListener('focus', () => campo.select());
  campo.addEventListener('input', () => { campo.nextElementSibling.hidden = !campo.value; alEscribir(campo.value); });
  campo.addEventListener('keydown', e => { if (e.key === 'Enter') campo.blur(); });
}
export function borrarBusqueda(b) {
  const campo = b.parentElement.querySelector('input');
  campo.value = '';
  campo.dispatchEvent(new Event('input'));
  campo.focus();
}
/** Cada palabra buscada tiene que empezar alguna palabra de los textos (nombre, apellidos, mote o dorsal). */
export function coincide(textos, busqueda) {
  const palabras = sinTildes(textos.filter(x => x != null && x !== '').join(' ')).split(/\s+/);
  return sinTildes(busqueda).split(/\s+/).filter(Boolean).every(b => palabras.some(p => p.startsWith(b)));
}
