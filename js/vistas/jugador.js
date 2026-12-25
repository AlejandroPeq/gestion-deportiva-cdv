import { enlaceJugador } from '../valorar/inicio.js';
import { estado, jugador, esTecnico } from '../datos.js';
import { oficiales, demarcacion, edad, estadisticas, partidosTemporada, jugados, resultado, multasTemporada, recientes, bloquea, participacionesDe, bajasVigentes, bajaEn, MOTIVOS_BAJA, APUNTES, dorsalesActas, expulsado, proximasSanciones, cicloAmarillas, esPortero, encajadosDe } from '../calculos.js';
import { html, icono, alias, vacio, dia, diaISO, plural } from '../ui.js';
import { bloque, verBloque, deslizarBloque, volver, nombreEquipo, equipos, marcaResultado, listaLarga, listaMultas, resumenMultas } from './comunes.js';
import { desbloquear, filaMovil } from '../identidad.js';
import { cromo, inclinar } from './cromo.js';
import { marcasDe, puedoVer, esDeGestor, temporadaDeEntreno } from '../asistencia.js';
import { persona as asistenciaDe } from '../asistencia-piezas.js';
import { anillo, leyenda, comparativa, barrasMinutos, huecosAmarillas } from '../graficos.js';
import { PORTEROS, PARTIDOS_DE, PARTIDOS_TITULO, PARTIDOS_NOTA } from '../config.js';
import { avisoFicha, accionesCumple, diaCumple, esHoy } from '../cumples.js';

/** Periodo de una baja en texto: "Del 3 dic al 10 ene" o "Desde el 3 dic". */
const periodo = b => (b.hasta ? `Del ${dia(b.desde)} al ${dia(b.hasta)}` : `Desde el ${dia(b.desde)}, sin fecha de vuelta`);
const filaBaja = b => html`<li><button type="button" class="fila cuerpo-boton" data-accion="editar-baja" data-id="${b.id}" aria-label="Editar baja: ${MOTIVOS_BAJA[b.motivo]}">
  <span class="cuerpo"><strong>${MOTIVOS_BAJA[b.motivo]}</strong><small>${periodo(b)}${b.nota ? ` · ${b.nota}` : ''}</small></span>${icono('editar')}</button></li>`;

/** Titular o suplente, con el minuto en que entró o salió si se sabe. */
const papel = x => (!x ? 'Sin convocar' : x.titular
  ? (x.minuto_salida != null && x.minuto_salida < 90 ? `Titular, sale en el ${x.minuto_salida}′` : 'Titular')
  : x.minuto_entrada != null ? `Suplente, entra en el ${x.minuto_entrada}′` : x.minutos > 0 ? 'Suplente' : 'Suplente, sin jugar');

// ---- Gráficos -----------------------------------------------------------------
const AZUL = 'var(--gana)', CLARO = 'var(--empata)', GRIS = 'var(--sup-3)';
const PESTANA = 'partidos';
let pestana = { id: null, v: PESTANA }; // se recuerda al volver de un partido, pero no de un jugador a otro
let puntos = []; // partidos del gráfico de minutos, para el detalle al tocar una barra

const marcador = p => equipos(p).map(([, g]) => g).join('-');
/** Lo que encajó un portero en un partido. Nada si no jugó. */
const encajo = n => (n === undefined ? '' : n === null ? PORTEROS.sinSaber : n ? plural(n, PORTEROS.uno, PORTEROS.varios) : PORTEROS.ninguno);
const logros = (x, encajados) => [encajo(encajados), x?.goles > 0 && plural(x.goles, 'gol', 'goles'), ...APUNTES.map(a => x?.[a.campo] > 0 && plural(x[a.campo], ...a.frase)),
  x?.amarillas > 0 && plural(x.amarillas, 'amarilla'), expulsado(x) && 'roja'].filter(Boolean).join(' · ');

const detalle = ({ p, x, encajados }) => html`<a class="fila" href="#/partido/${p.id}">${marcaResultado(p)}<span class="cuerpo"><strong>${nombreEquipo(p.rival)} <span class="detalle-marcador">${marcador(p)}</span></strong>
  <small>${[p.jornada && `Jornada ${p.jornada}`, dia(p.fecha), papel(x)].filter(Boolean).join(' · ')}</small>${logros(x, encajados) && html`<small class="detalle-logros">${logros(x, encajados)}</small>`}</span>
  <span class="importe"><strong>${x ? `${x.minutos}′` : '–'}</strong></span></a>`;

/** Filas de la comparación con los compañeros convocados alguna vez. Sin las que nadie ha sumado. */
function frenteAlEquipo(s, todos) {
  // Los partidos, iguales para todos. Los encajados de un portero no se comparan: los demás no paran.
  return [...Object.entries(PARTIDOS_DE).map(([k, [, , texto]]) => [texto, x => x[k], '']), ['Minutos', x => x.minutos, '′'], ...(esPortero(s.jugador) ? [] : [['Goles', x => x.goles, '']]), ['Asistencias', x => x.asistencias, ''], ['Disparos', x => x.tiros, ''], ['Tarjetas', x => x.amarillas + x.rojas, '']]
    .map(([texto, f, unidad]) => {
      const valores = todos.map(f), valor = f(s), media = valores.reduce((a, b) => a + b, 0) / valores.length;
      return { texto, unidad, valor, max: Math.max(...valores), media, mediaTexto: unidad ? Math.round(media) : media.toFixed(1).replace('.', ',').replace(',0', ''),
        puesto: valor > 0 && valores.filter(v => v > valor).length + 1, de: todos.length };
    }).filter(f => f.max > 0);
}

/** Contenido de las pestañas Partidos y Estadísticas. */
function graficos(id, ps, todos) {
  const s = todos.find(x => x.jugador?.id === id);
  const jugadosT = jugados(ps), portero = esPortero(jugador(id));
  puntos = jugadosT.map(p => {
    const x = participacionesDe(estado, p.id).find(y => y.jugador_id === id) ?? null;
    const encajados = portero ? encajadosDe(estado, p, x) : undefined;
    return { p, x, encajados, bola: portero ? encajados : x?.goles, etiqueta: p.jornada ? `J${p.jornada}` : dia(p.fecha).split(' ')[0],
      texto: [nombreEquipo(p.rival), papel(x), x && `${x.minutos} minutos`, logros(x, encajados)].filter(Boolean).join(', ') };
  });
  if (!s) return { estadisticas: html`<p class="nota">Todavía no ha ido convocado en la temporada ${estado.temporada}.</p>` };

  const n = jugadosT.length, ciclo = cicloAmarillas(estado, id);
  const papeles = [{ texto: 'Titular', valor: s.titular, color: AZUL }, { texto: 'Suplente', valor: s.suplente, color: CLARO }, { texto: 'Sin convocar', valor: n - s.convocatorias, color: GRIS }];
  const posibles = n * 90, pct = Math.round(Math.min(s.minutos / posibles, 1) * 100);
  const conEl = puntos.filter(({ x }) => x && (x.minutos > 0 || x.titular)).map(({ p }) => resultado(p));
  const serie = [['V', 'Victorias', AZUL], ['E', 'Empates', CLARO], ['D', 'Derrotas', 'var(--pierde)']].map(([r, texto, color]) => ({ r, texto, color, valor: conEl.filter(y => y === r).length }));
  const ultimo = puntos.findLastIndex(({ x }) => x);

  // El último ya sale arriba, en el detalle: la lista desplegable trae los anteriores.
  const suyos = puntos.filter(({ x }, i) => x && i !== ultimo).reverse().map(y => html`<li>${detalle(y)}</li>`);
  return { partidos: html`
    <section><h2>${PARTIDOS_TITULO}</h2><ul class="su-juego">${Object.entries(PARTIDOS_DE).map(([k, [, texto, , ic]]) => casilla(ic, s[k], texto))}</ul>
      <p class="panel-pie">${PARTIDOS_NOTA}</p></section>
    <section><h2>Minutos por partido</h2>
      ${leyenda([{ texto: 'Titular', color: AZUL }, { texto: 'Suplente', color: CLARO }, { texto: 'Sin convocar', color: GRIS }, ...((portero ? s.encajados : s.goles) ? [{ texto: portero ? PORTEROS.largo : 'Goles', color: '#fff' }] : []), ...(s.amarillas ? [{ texto: 'Amarillas', color: 'var(--amarilla)' }] : [])])}
      ${barrasMinutos(puntos, ultimo)}
      <div class="detalle" data-detalle aria-live="polite">${detalle(puntos[ultimo])}</div></section>
    ${suyos.length > 0 && listaLarga({ clave: `partidos-${id}`, primeros: '', resto: html`<ul class="lista">${suyos}</ul>`, texto: `Ver ${suyos.length === 1 ? 'el partido anterior' : `sus ${suyos.length} partidos anteriores`}` })}`,
  estadisticas: html`
    <div class="podio-anillos">
      <section><h2>Convocatorias</h2>${anillo(papeles.slice(0, 2), n, s.convocatorias, `de ${n}`)}${leyenda(papeles)}</section>
      <section><h2>Minutos jugados</h2>${anillo([{ valor: s.minutos, color: AZUL }], posibles, `${pct}%`, 'del total')}
        ${leyenda([{ texto: 'Jugados', valor: `${s.minutos}′`, color: AZUL }, { texto: 'Sin jugar', valor: `${Math.max(posibles - s.minutos, 0)}′`, color: GRIS }])}
        ${s.partidos > 0 && html`<p class="panel-pie">${Math.round(s.minutos / s.partidos)}′ de media por partido${portero && ' jugado'}</p>`}</section>
    </div>
    ${((portero && s.partidos > 0) || s.goles > 0 || APUNTES.some(a => s[a.campo] > 0) || s.amarillas > 0 || s.rojas > 0) && html`<section><h2>Su juego</h2><ul class="su-juego nueve">
      ${portero ? casilla('POR', s.encajados ?? '–', PORTEROS.largo) : casilla('gol', s.goles, 'Goles')}${casilla(APUNTES[0].icono, s[APUNTES[0].campo], APUNTES[0].texto)}
      <li class="su-tarjetas ${!s.amarillas && !s.rojas && 'cero'}" aria-label="${plural(s.amarillas, 'amarilla')} y ${plural(s.rojas, 'roja')}"><span class="su-tarjetas-iconos" aria-hidden="true"><i class="tarjeta amarilla"></i><i class="tarjeta roja"></i></span>
        <b aria-hidden="true">${s.amarillas}<small>·</small>${s.rojas}</b><span aria-hidden="true">Tarjetas</span></li>
      ${APUNTES.slice(1).map(a => casilla(a.icono, s[a.campo], a.texto))}</ul>
      ${s.sinSaber > 0 && html`<p class="panel-pie">${PORTEROS.largo}: ${s.sinSaber === 1 ? PORTEROS.nota.uno : PORTEROS.nota.varios.replace('#', s.sinSaber)}</p>`}
      ${s.amarillas > 0 && html`<p class="su-ciclo"><span aria-hidden="true">${huecosAmarillas(ciclo)}</span>${ciclo.texto}</p>`}</section>`}
    <section><h2>Frente al equipo</h2><p class="panel-nota"><s></s>Media de los ${todos.length} jugadores convocados esta temporada</p>${comparativa(frenteAlEquipo(s, todos))}</section>
    ${conEl.length > 0 && html`<section><h2>El equipo, cuando juega</h2>
      <div class="cf-barra">${serie.map(f => f.valor > 0 && html`<i class="${f.r}" style="flex:${f.valor}" title="${f.texto}">${f.valor}</i>`)}</div>
      ${leyenda(serie)}</section>`}` };
}

/** Una casilla de «Participación» o de «Su juego»: partidos, goles, asistencias y lo apuntado en cada partido. */
const casilla = (ic, n, texto) => html`<li class="${!n && 'cero'}">${icono(ic)}<b>${n ?? 0}</b><span>${texto}</span></li>`;

/** El gráfico de minutos, desplazado hasta el último partido. */
const alFinal = el => { const m = el.querySelector('.minutero'); if (m) m.scrollLeft = m.scrollWidth; };

/** Su asistencia a los entrenos. Sale a los gestores y a él mismo en su móvil. */
function entrenos(id) {
  const marcas = puedoVer(id) && marcasDe(id)?.filter(m => temporadaDeEntreno(m) === estado.temporada);
  return marcas && marcas.length > 0 && asistenciaDe(marcas, { enlazar: esDeGestor() });
}

export default {
  seccion: 'plantilla',
  titulo: ([id]) => alias(jugador(id)),
  acciones: {
    ...accionesCumple,
    async 'desbloquear-jugador'(b) { if (await desbloquear(b.dataset.id)) return 'repintar'; },
    'ficha-panel'(b) {
      pestana.v = b.dataset.valor;
      verBloque(b.closest('.bloque'), pestana.v);
      alFinal(document);
    },
    'ver-minutos'(b) {
      b.closest('ol').querySelectorAll('[aria-pressed=true]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      document.querySelector('[data-detalle]').innerHTML = detalle(puntos[b.dataset.valor]);
    },
  },
  pintar([id]) {
    const j = jugador(id);
    if (esTecnico(id)) { location.replace(`#/tecnico/${id.slice(1)}`); return ''; } // así llegan los avisos de multas del cuerpo técnico
    if (!j) return html`${volver('plantilla', 'Plantilla')}${vacio('Jugador no encontrado', 'Puede que se haya eliminado.')}`;
    const ps = oficiales(partidosTemporada(estado));
    const todos = estadisticas(estado, ps);
    const dorsal = j.dorsal ?? dorsalesActas(estado).get(id);
    const deTemporada = new Set(multasTemporada(estado).map(m => m.id));
    // Las pendientes se ven siempre, aunque sean de otra temporada.
    const multas = estado.sanciones.filter(m => m.jugador_id === id && (deTemporada.has(m.id) || !m.pagada)).sort(recientes);
    const pendientes = multas.filter(m => !m.pagada);
    const bajas = estado.esEditor ? bajasVigentes(estado, id) : [];
    const hoy = bajaEn(estado, id, diaISO());
    const sancion = hoy?.motivo !== 'SANCION' ? proximasSanciones(estado, id) : [];
    if (pestana.id !== id) pestana = { id, v: PESTANA };
    const contenido = graficos(id, ps, todos);
    const datos = [demarcacion(j), j.fecha_nacimiento && `${edad(j.fecha_nacimiento)} años`, j.fecha_nacimiento && !esHoy(j) && `Cumple el ${diaCumple(j)}`, j.juvenil ? 'Juvenil sin ficha' : !j.activo && 'Ya no está en el equipo'].filter(Boolean);

    return html`
      ${volver('plantilla', 'Plantilla')}
      <div class="ficha-completa">
        <header class="escenario"><div class="luz" data-fluido></div>
          <h1 class="oculto">${alias(j)}</h1>
          <div class="escenario-cromo">${cromo(j, todos.find(x => x.jugador?.id === id), dorsal)}</div>
          ${datos.length > 0 && html`<p class="escenario-datos">${datos.map(t => html`<span>${t}</span>`)}</p>`}
          ${estado.esEditor && html`<button type="button" class="boton-icono" data-accion="editar-jugador" data-id="${j.id}" aria-label="Editar jugador">${icono('editar')}</button>`}
        </header>
        <div class="ficha-cuerpo">
          ${avisoFicha(j)}
          ${pendientes.some(bloquea) && html`<p class="alerta">${icono('alerta')}<span><strong>No convocable</strong><small>Debe pagar la multa para volver a la convocatoria.</small></span></p>`}
          ${hoy && html`<p class="alerta">${icono('alerta')}<span><strong>De baja: ${MOTIVOS_BAJA[hoy.motivo].toLowerCase()}</strong><small>${periodo(hoy)}</small></span></p>`}
          ${sancion.length > 0 && html`<p class="alerta">${icono('alerta')}<span><strong>${sancion[0].texto}</strong><small>${sancion[0].segura ? 'Se pierde' : 'Afecta a'} ${sancion.map(s => `${nombreEquipo(s.partido.rival)}, ${dia(s.partido.fecha)}`).join(' · ')}</small></span></p>`}
          ${bloque({ accion: 'ficha-panel', actual: pestana.v, etiqueta: 'Contenido de la ficha', paneles: [
            ['partidos', 'Partidos', contenido.partidos],
            ['estadisticas', 'Estadísticas', contenido.estadisticas],
            ['entrenos', 'Entrenos', entrenos(id)],
            ['multas', 'Multas', (!j.juvenil || multas.length > 0) && html`<section>${resumenMultas(multas, estado.esEditor && !j.juvenil && html`<button type="button" class="boton mini" data-accion="nueva-multa" data-jugador="${j.id}">Poner multa</button>`)}
              ${multas.length > 0 && listaMultas(multas, id)}</section>`],
            ['bajas', 'Bajas', estado.esEditor && (!j.juvenil || bajas.length > 0) && html`<section><header class="titulo-seccion"><h2>Disponibilidad</h2><button type="button" class="boton mini" data-accion="nueva-baja" data-jugador="${j.id}">Apuntar baja</button></header>
            ${bajas.length ? html`<ul class="lista">${bajas.map(filaBaja)}</ul>` : html`<p class="nota">Disponible. Si se lesiona o no puede venir, apúntalo aquí y la app avisará al convocar.</p>`}
            </section>${filaMovil(id)}`]] })}
          ${enlaceJugador(id)}
        </div>
      </div>`;
  },
  montar(el) {
    inclinar(el.querySelector('.escenario'));
    alFinal(el);
    deslizarBloque(el.querySelector('.bloque'));
  },
};
