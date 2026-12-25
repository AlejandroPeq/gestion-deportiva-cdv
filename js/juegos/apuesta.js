// La pantalla de un desafío de la jornada: la apuesta, el resultado del último partido y la clasificación. Lo común de los tres está aquí;
// cada juego (js/vistas/juego-entrenador.js, juego-pronostico.js y juego-reto.js) pone cómo se apuesta y cómo se enseña.
import { JUEGOS } from '../config.js';
import { estado, partido, jugador } from '../datos.js';
import { miJugador, miTecnico, unido, elegirJugador } from '../identidad.js';
import { html, icono, avatar, aliasCorto, dia, plural, segmentos, vacio, mensaje } from '../ui.js';
import { equipos, nombreEquipo } from '../vistas/comunes.js';
import { amplia } from '../escritorio.js';
import { liga, situacion, falloLiga, cargarLiga, apostar, resultadoDe, partidoLiga, estadoLiga, cierre, deJornada, diario } from './liga.js';
import { borradorDe, guardarBorrador, marcarVisto, juegosDe } from './base.js';
import { cabeza, contar, fiesta } from './piezas.js';

const L = JUEGOS.jornada, X = L.textos;
const yo = () => (unido() && miJugador()) || null;

/** Cuánto sube o baja desde el partido anterior. */
const cambio = f => { const n = f.antes == null ? 0 : f.antes - f.puesto; return n !== 0 && html`<i class="ju-va ${n > 0 ? 'sube' : 'baja'}" aria-label="${n > 0 ? 'Sube' : 'Baja'} ${Math.abs(n)}">${icono('siguiente')}${Math.abs(n)}</i>`; };
/**
 * Una clasificación. `filas`: las de la base de datos. `debajo`: lo que va en pequeño; `columnas`: [[clave, título]], en pantallas anchas;
 * `cuantas`: solo las primeras y, si no está entre ellas, la de quien usa el móvil.
 */
export function clasificacion(filas, { debajo, columnas = [], cuantas = Infinity } = {}) {
  const mia = filas.findIndex(f => f.jugador_id === yo()), salen = filas.filter((f, i) => i < cuantas || i === mia);
  return html`<ol class="ju-tabla ${columnas.length > 0 && 'con-columnas'}">${columnas.length > 0 && html`<li class="ju-titulos" aria-hidden="true"><span></span><span></span><span>Jugador</span>${columnas.map(([, t]) => html`<span>${t}</span>`)}<span>Puntos</span></li>`}
    ${salen.map((f, i) => { const j = jugador(f.jugador_id), salta = i > 0 && filas.indexOf(f) !== filas.indexOf(salen[i - 1]) + 1;
      return html`<li class="p${f.puesto} ${f.jugador_id === yo() && 'yo'} ${salta && 'salta'}"><b class="ju-puestazo">${f.puesto}</b>${avatar(j)}<span class="cuerpo"><strong>${aliasCorto(j)}${cambio(f)}</strong>${debajo(f) && html`<small>${debajo(f)}</small>`}</span>
        ${columnas.map(([k]) => html`<span class="ju-col">${f[k]}</span>`)}<b class="ju-puntos">${f.puntos}</b></li>`; })}</ol>`;
}
/** De dónde salen los puntos de la general: lo de cada juego, con su icono. */
export const suma = f => html`<span class="ju-suma">${deJornada().map(j => html`<span aria-label="${L.corto[j.liga]}: ${f[j.liga]}">${icono(j.icono)}${f[j.liga]}</span>`)}</span>`;
/** De dónde salen los puntos de los desafíos diarios. */
export const sumaDiaria = f => html`<span class="ju-suma">${juegosDe('diario').map(j => html`<span aria-label="${j.nombre}: ${f[j.clave]}">${icono(j.icono)}${f[j.clave]}</span>`)}<span>${plural(f.dias, 'día')}</span></span>`;
/** Lo que han sacado hoy todos en un desafío diario, debajo del propio. */
export function hoyTodos(clave) {
  const l = diario()?.hoy[clave] ?? [], D = JUEGOS.diario.textos;
  return !yo() ? !miTecnico() && diario() && html`<p class="ju-nota">${D.quien}</p>` : l.length > 0 && html`<section class="panel ju-hoy"><h2>${D.hoy}</h2>${clasificacion(l.map(f => ({ ...f, antes: null })), { cuantas: 5, debajo: () => '' })}</section>`;
}
export const deCuantos = f => `${plural(f.partidos, 'partido')} · mejor, ${f.mejor}`;

/** «Vs. Madrid Sur» y hasta cuándo se puede apostar. */
export const rotuloPartido = a => html`<p class="ju-rotulo"><strong>${nombreEquipo(a.p.rival)}</strong><span class="${!a.abierto && 'cerrado'}">${icono(a.abierto ? 'reloj' : 'candado')}${cierre(a)}</span></p>`;
const cuantosHan = n => X.han[Math.min(n, 2)].replace('{n}', n);
const marcador = p => { const [a, b] = equipos(p); return `${a[0]} ${a[1]}-${b[1]} ${b[0]}`; };

/**
 * La vista de un juego de la jornada. `v`:
 *   vacia(d)                    una apuesta por hacer
 *   abrir(mio)                  la guardada, lista para cambiarla; con null, null
 *   editor(b, c)                los controles. `b`: la apuesta; `c`: { cambiar() } para guardarla a medias y repintar
 *   lista(b, d)                 true si ya se puede guardar
 *   enviar(b)                   [función de la base de datos, sus datos, cómo queda guardada]
 *   resumen(apuesta, d, p)        cómo se ve ya hecha
 *   resultado(r, t, d)          la de `t` (una fila de r.todos, o null) comparada con lo que pasó
 *   detalle(t, r)               lo que va en pequeño bajo cada uno, en el resultado
 *   titular(t, r)               la frase grande de su resultado y, si hace falta, su número: [frase, número, detrás]
 *   entrada(d, b)               opcional: la tarjeta de antes de empezar, si el editor ocupa toda la pantalla
 */
export function vistaApuesta(clave, v) {
  const J = JUEGOS.lista[clave] ?? {}, j = J.liga, alEsperar = j === 'once' ? X.esperaOnce : X.espera;
  let pestana = null, editando = false, b = null, de = null, sel = null, visto = null, nuevo = false, enviando = false;
  const datos = () => { const d = liga(); return { d, a: partidoLiga(clave, d), e: estadoLiga(clave), x: d?.juegos[j] }; };
  /** La apuesta que se está haciendo: la guardada o la que se dejó a medias en este partido. */
  function preparar({ a, x, d }) {
    const k = `${a.id}:${yo()}`;
    if (b && de === k) return;
    de = k;
    b = v.abrir(x.mio) ?? borradorDe(clave, a.id) ?? v.vacia(d);
  }
  const cambiar = () => { const { a } = datos(); if (a) guardarBorrador(clave, a.id, b); };
  const resultado = x => (visto ? visto : x?.resultado);

  function apuesta(t) {
    const { d, a, e, x } = t;
    if (!a) return x?.espera ? espera(x.espera, d) : vacio(...X.sinPartido);
    if (miTecnico()) return html`${rotuloPartido(a)}<p class="ju-nota">${X.soloJugadores}</p>`;
    if (!yo()) return html`${rotuloPartido(a)}<section class="ju-aviso"><h2>${X.quien[0]}</h2><p>${X.quien[1]}</p><button type="button" class="boton principal" data-accion="ju-soy">${X.quien[2]}</button></section>`;
    if (j === 'reto' && !d.preguntas.length) return html`${rotuloPartido(a)}${vacio(...JUEGOS.reto.textos.pronto)}`;
    const cerrada = !e.abierta, han = html`<p class="ju-nota ju-han">${cuantosHan(x.hechos.filter(id => id !== yo()).length)}</p>`;
    if (x.mio && !editando) {
      return html`${rotuloPartido(a)}<section class="ju-hecha"><header><span class="ju-sello">${icono('hecho')}</span><h2>${X.apostada}</h2></header>${v.resumen(x.mio, d, a.p)}</section>
        <div class="ju-botones ${cerrada && 'una'}"><button type="button" class="boton principal" data-accion="ju-compartir">${icono('compartir')}${JUEGOS.textos.compartir}</button>${!cerrada && html`<button type="button" class="boton" data-accion="ju-editar">${icono('editar')}${X.cambiar}</button>`}</div>
        <p class="ju-nota">${a.visto && a.abierto && j !== 'pronostico' ? X.visto : alEsperar}</p>${han}`;
    }
    if (cerrada) return html`${rotuloPartido(a)}<p class="ju-aviso">${a.visto && a.abierto ? X.visto : X.pasado}</p>${han}`;
    preparar(t);
    if (v.entrada && !editando) return html`${rotuloPartido(a)}${v.entrada(d, b)}${han}`;
    return html`${rotuloPartido(a)}${v.editor(b, d)}${!v.entrada && html`<div class="ju-botones ${!x.mio && 'una'}"><button type="button" class="boton principal" data-accion="ju-guardar" ${(!v.lista(b, d) || enviando) && 'disabled'}>${X.guardar}</button>${x.mio && html`<button type="button" class="boton" data-accion="ju-dejar">Cancelar</button>`}</div>`}${han}`;
  }
  const espera = (s, d) => { const p = partido(s.partido_id);
    return html`<p class="ju-rotulo"><strong>${p && nombreEquipo(p.rival)}</strong><span>${icono('reloj')}${X.cerrado}</span></p><p class="ju-nota">${alEsperar}</p>${s.mio && p && j !== 'reto' && html`<section class="ju-hecha">${v.resumen(s.mio, d, p)}</section>`}`; };

  function pantallaResultado({ d, x }) {
    const r = resultado(x), pendiente = x.espera && html`<p class="ju-aviso">${partido(x.espera.partido_id) && `${nombreEquipo(partido(x.espera.partido_id).rival)}: `}${alEsperar}</p>`;
    if (!r) return html`${pendiente}${vacio(...X.sinResultado)}`;
    const p = partido(r.partido_id), mia = r.todos.find(t => t.jugador_id === yo()), t = r.todos.find(q => q.jugador_id === sel) ?? mia ?? r.todos[0];
    const [frase, numero, detras] = v.titular(t, r);
    return html`${pendiente}
      ${x.partidos.length > 1 && html`<div class="fichas ju-partidos" role="group" aria-label="Partido">${x.partidos.map(id => { const q = partido(id); return q && html`<button type="button" data-accion="ju-partido" data-valor="${id}" aria-pressed="${String(id === r.partido_id)}">${nombreEquipo(q.rival)}</button>`; })}</div>`}
      <section class="ju-total ${nuevo && t === mia && 'estrena'}"><h2>${t === mia ? frase : aliasCorto(jugador(t.jugador_id))}</h2><strong><span ${nuevo && html`data-hasta="${numero}"`}>${numero}</span><i>${detras}</i></strong><span>${t.puntos} puntos · ${t.puesto}.º de ${r.todos.length}</span><small>${p && html`${marcador(p)} · ${dia(p.fecha)}`}</small></section>
      ${!mia && yo() && html`<p class="ju-nota">${X.noHecha}</p>`}
      <div class="ju-resultado"><div>${v.resultado(r, t, d)}
      ${t === mia && html`<div class="ju-botones una"><button type="button" class="boton principal" data-accion="ju-compartir" data-de="resultado">${icono('compartir')}${JUEGOS.textos.compartir}</button></div>`}</div>
      <section class="panel ju-todos"><h2>${X.todos}</h2><ul>${r.todos.map(q => html`<li><button type="button" class="${q.jugador_id === yo() && 'yo'}" data-accion="ju-ver" data-id="${q.jugador_id}" aria-pressed="${String(q === t)}"><b class="ju-puestazo">${q.puesto}</b>${avatar(jugador(q.jugador_id))}<span class="cuerpo"><strong>${aliasCorto(jugador(q.jugador_id))}</strong><small>${v.detalle(q, r)}</small></span><b class="ju-puntos">${q.puntos}</b></button></li>`)}</ul></section></div>`;
  }
  const ranking = x => html`<section class="panel ju-ranking"><h2>${L.clasificacion}</h2>${x.ranking.length ? clasificacion(x.ranking, { debajo: deCuantos }) : html`<p class="ju-nota">${X.sinRanking[1]}</p>`}</section>`;

  return {
    seccion: 'desafios',
    titulo: () => J.nombre ?? JUEGOS.titulo,
    alEntrar() { pestana = null; editando = false; b = null; sel = null; visto = null; nuevo = false; enviando = false; v.alEntrar?.(); cargarLiga(); },
    acciones: {
      'ju-pestana'(q) { pestana = q.dataset.valor; editando = false; return 'repintar'; },
      'ju-soy': async () => { await elegirJugador({ texto: X.quien[1], soloJugadores: true }); cargarLiga(true); return 'repintar'; },
      'ju-reintentar': async () => { await cargarLiga(true); return 'repintar'; },
      'ju-editar'() { const t = datos(); b = null; if (!t.a) return; preparar(t); editando = true; v.alEditar?.(b); scrollTo({ top: 0 }); return 'repintar'; },
      'ju-dejar'() { editando = false; b = null; return 'repintar'; },
      async 'ju-guardar'() {
        const [funcion, args, mio] = v.enviar(b);
        enviando = true;
        try { await apostar(clave, funcion, args, mio); } finally { enviando = false; }
        editando = false; b = null;
        cambiarFin();
        mensaje(X.guardada);
        return 'repintar';
      },
      'ju-ver'(q) { sel = q.dataset.id; v.alVer?.(); document.querySelector('.ju-total')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return 'repintar'; },
      async 'ju-partido'(q) { const r = await resultadoDe(clave, q.dataset.valor); visto = r?.partido_id === datos().x?.resultado?.partido_id ? null : r; sel = null; v.alVer?.(); return 'repintar'; },
      async 'ju-compartir'(q) {
        const { d, a, x } = datos(), r = q.dataset.de === 'resultado' && resultado(x), mia = r && r.todos.find(t => t.jugador_id === yo());
        (await import('./compartir.js')).compartir(clave, { ...(mia ?? x.mio), ...(mia && { real: r }), partido: partido(r ? r.partido_id : a.id), preguntas: r?.preguntas ?? d.preguntas, de: jugador(yo()) });
      },
      ...v.acciones?.({ leer: () => b, cambiar }),
    },
    montar(el) {
      el.querySelectorAll('[data-hasta]').forEach(contar);
      const { x } = datos(), mia = x?.resultado?.todos.find(t => t.jugador_id === yo());
      if (nuevo && mia?.puntos >= 70) setTimeout(() => fiesta(document.querySelector('.ju-total'), 110), 500);
      if (el.querySelector('.ju-todos') && mia) marcarVisto(clave, x.resultado.partido_id);
      nuevo = false;
      v.montar?.(el);
    },
    pintar() {
      const t = datos(), { d, x, e } = t;
      cargarLiga();
      if (!JUEGOS.activo || !x) {
        return html`${cabeza(clave)}${situacion() === 'cargando' ? html`<div class="cargando"><i></i><i></i><i></i></div>` : situacion() === 'falta' ? vacio(X.noDisponible[0], estado.esEditor ? falloLiga() : X.noDisponible[1])
          : vacio('No se ha podido cargar', falloLiga(), html`<button type="button" class="boton" data-accion="ju-reintentar">Reintentar</button>`)}`;
      }
      if (!pestana) { pestana = e.nuevo || (!t.a?.abierto && x.resultado && !x.mio && !x.espera) ? 'resultado' : 'apuesta'; nuevo = e.nuevo; }
      if (editando && !e.abierta) editando = false;
      if (editando && v.entrada) { preparar(t); return html`${cabeza(clave)}<div class="ju-partida ju-p-once">${v.editor(b, d)}</div>`; }
      const grande = amplia(), actual = grande && pestana === 'ranking' ? 'apuesta' : pestana;
      return html`${cabeza(clave)}<div class="ju-liga ju-l-${j}">
        <div class="ju-centro">${segmentos('ju-pestana', Object.entries(L.pestanas).filter(([k]) => !grande || k !== 'ranking'), actual, 'Apartado')}
          ${actual === 'apuesta' ? apuesta(t) : actual === 'resultado' ? pantallaResultado(t) : ranking(x)}</div>
        ${grande && html`<aside>${ranking(x)}</aside>`}</div>`;
    },
  };
  function cambiarFin() { scrollTo({ top: 0, behavior: 'smooth' }); }
}
