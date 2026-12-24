// Un evento: responder, votar el día y el menú, elegir platos, ver la mesa y la cuenta, y cómo llegar.
// Los gestores además lo publican, deciden las votaciones, avisan a los que faltan y cobran.
import { listos } from '../eventos/estilos.js';
import { estado, jugador, persona, esTecnico, guardar, responderEvento, apuntarTecnico, votarEvento, elegirPlatos, fijarOpcion, avisarEvento } from '../datos.js';
import { porPlantilla } from '../calculos.js';
import { html, icono, segmentos, alias, aliasCorto, avatar, aFecha, dia, diaLargo, hora, plural, vacio, mensaje, confirmar, traer } from '../ui.js';
import { volver, cuentaAtras, listaPlegable, estaAbierta, enlaceRuta, avisados, opciones } from './comunes.js';
import { miJugador, miTecnico, miPersona, elegirJugador } from '../identidad.js';
import { CARGOS, tipoDe } from '../eventos.js';
import * as ev from '../eventos/calculos.js';
import { cuando } from './eventos.js';

await listos;

const formulario = (n, ...a) => import('../eventos/formularios.js').then(m => m[n](...a));
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'short' });
let fijo = null; // en ordenador, el que se ve al lado de la lista de Eventos
export const fijarEvento = id => { fijo = id; };
const cual = () => fijo ?? location.hash.split('/')[2];
const actual = () => ev.evento(cual());

// Se conservan al repintar: por dónde iban los carruseles, cuánto medía cada barra y los platos a medio elegir.
const donde = { cartas: 0, mesa: 0 };
let asisten = null; // los que iban en el último dibujo
let pestana = null; // la que ha elegido quien mira; sin elegir, la primera
let medidas = new Map(), platos = {}, sillas = null; // sillas: dónde estaba cada una y cuánto medía la mesa

/** Un enlace o unas coordenadas no se enseñan como dirección. */
const { legible } = ev;
/** Enlace a Google Maps. Con una dirección escrita se añade el nombre del sitio, que ayuda a acertar. */
const rutaDe = s => (s.direccion ? enlaceRuta(legible(s.direccion) && s.lugar ? `${s.lugar}, ${s.direccion}` : s.direccion) : '');
const botonRuta = (s, clase = '') => rutaDe(s) && html`<a class="ir ${clase}" href="${rutaDe(s)}" target="_blank" rel="noopener" aria-label="Cómo llegar${s.lugar ? ` a ${s.lugar}` : ''} con Google Maps">${icono('ruta')}${clase ? 'Ruta' : 'Cómo llegar'}</a>`;

// ---- Cabecera ------------------------------------------------------------------------
function cabecera(e) {
  const s = ev.sitio(e), d = legible(s.direccion), n = ev.personas(e);
  const fase = e.cancelado ? 'Cancelado' : !e.publicado_at ? 'Borrador' : ev.terminado(e) ? 'Terminado' : ev.empezado(e) ? 'Ahora' : '';
  return html`<header class="cartel ev-cartel ev-cabecera">
    <span class="luz" data-fluido></span>
    <span class="cartel-arriba"><span>${[tipoDe(e).texto, fase].filter(Boolean).join(' · ')}</span>
      ${!e.cancelado && (n > 0 || (e.publicado_at && !ev.terminado(e))) && html`<span class="ev-asisten" data-van="${n}"><b>${n}</b><small>${n === 1 ? 'asistente' : 'asistentes'}</small></span>`}</span>
    <h1>${e.titulo}</h1>
    <p>${cuando(e)}${(s.lugar || d) && html`<br>${[s.lugar, d].filter(Boolean).join(' · ')}`}</p>
    <div class="ev-cabecera-pie">${e.fecha && !e.cancelado && !ev.empezado(e) && cuentaAtras(e.fecha)}${!ev.terminado(e) && !e.cancelado && botonRuta(s, 'corto')}</div>
    ${estado.esEditor && opcionesEvento(e)}
  </header>`;
}

// ---- Gestión ----------------------------------------------------------------------------
function gestion(e) {
  if (!estado.esEditor) return '';
  const mesa = tipoDe(e).mesa;
  const listo = !!e.fecha || ev.opciones(e.id, 'FECHA').length > 1;
  return html`
    ${!e.publicado_at && !e.cancelado && html`<div class="ev-borrador"><span><strong>Solo lo ven los gestores</strong>
      <small>${mesa && !ev.opciones(e.id, 'PLAN').length ? 'Añade los menús que quieras someter a votación y publícalo.' : 'Cuando esté listo, publícalo y se avisará al equipo.'}</small></span>
      <button type="button" class="boton principal" data-accion="publicar-evento" ${!listo && 'disabled'}>Publicar y avisar</button></div>`}
`;
}
/** Las opciones del gestor, en círculos sobre el cartel, como en un partido o un entreno. */
function opcionesEvento(e) {
  const mesa = tipoDe(e).mesa;
  return opciones([
    { icono: icono('editar'), texto: 'Editar', largo: 'Editar el evento', accion: 'editar-evento' },
    !ev.terminado(e) && !e.cancelado && { icono: icono('mas'), texto: mesa ? 'Menú' : 'Opción', largo: mesa ? 'Añadir un menú' : 'Añadir una opción', accion: 'nuevo-plan' },
    (ev.abierto(e) || (e.publicado_at && !ev.empezado(e) && !e.cancelado)) && { icono: icono('campana'), texto: 'Avisar', largo: 'Avisar a los que faltan', accion: 'avisar-evento' },
    e.publicado_at && { icono: icono('compartir'), texto: 'Compartir', largo: 'Compartir el evento', accion: 'compartir-evento' },
  ]);
}

// ---- Tu respuesta ---------------------------------------------------------------------------
const RESPUESTAS = [['VOY', 'Voy', 'hecho'], ['DUDA', 'Quizá', 'reloj'], ['NO', 'No voy', 'cerrar']];
function tuRespuesta(e) {
  if (!e.publicado_at || e.cancelado || ev.empezado(e)) return '';
  const yo = miPersona(), j = yo && persona(yo), a = yo && ev.respuesta(e.id, yo), si = ev.abierto(e);
  const f = ev.falta(e, yo), opciones = !miTecnico() ? RESPUESTAS : RESPUESTAS.filter(([v]) => v === 'VOY' || (a && v === 'NO')); // el cuerpo técnico, o va o no sale
  const titulo = !j ? '¿Te apuntas?' : !a ? `¿Te apuntas, ${aliasCorto(j)}?`
    : { VOY: 'Cuentan contigo', DUDA: 'Aún te lo estás pensando', NO: 'Esta vez no vas' }[a.estado];
  const pie = !si ? 'El plazo ha terminado. Si cambia algo, habla con quien lo organiza.'
    : miTecnico() && !a ? 'Si vas, apúntate y contarán contigo.'
    : f === 'votar' ? 'Te falta votar.'
    : f === 'platos' ? 'Ya hay menú: te falta elegir tus platos.'
    : e.limite ? `Puedes cambiarlo hasta el ${diaLargo(e.limite).toLowerCase()} a las ${hora(e.limite)}.` : 'Puedes cambiarlo cuando quieras.';
  const cabeza = html`${j && avatar(j)}<div><h2>${titulo}</h2><p>${pie}</p></div>`;
  const botones = html`<div class="ev-respuestas" style="grid-template-columns:repeat(${opciones.length}, 1fr)" role="group" aria-label="¿Vas?">${opciones.map(([v, t, i]) =>
    html`<button type="button" data-accion="responder" data-valor="${v}" aria-pressed="${String(a?.estado === v)}" ${!si && 'disabled'}>${icono(i)}${t}</button>`)}</div>`;
  if (!a) return html`<section class="ev-tu ${f && 'pendiente'}" aria-label="Tu respuesta"><header>${cabeza}</header>${botones}</section>`;
  // Ya respondido: una línea que se abre para cambiarlo. Al cambiar de respuesta, vuelve a cerrarse.
  const clave = `respuesta-${e.id}-${a.estado}`;
  return html`<details class="plegable ev-tu ya ${f && 'pendiente'}" data-plegable="${clave}" ${estaAbierta(clave) && 'open'} aria-label="Tu respuesta">
    <summary>${cabeza}${icono('abajo')}</summary>${botones}</details>`;
}

/** ¿Vienes con alguien? Va en la pestaña de la mesa. */
function tuCompania(e) {
  const yo = miJugador(), a = yo && ev.respuesta(e.id, yo), max = e.acompanantes_max, si = ev.abierto(e);
  if (a?.estado !== 'VOY' || e.cancelado || ev.empezado(e) || !(max > 0 || a.acompanantes)) return '';
  return html`<section class="ev-compania" aria-label="Tus acompañantes">
    <div class="ev-mas"><span>¿Vienes con alguien?</span>
      <div class="ev-contador"><button type="button" data-accion="acompanantes" data-valor="-1" aria-label="Quitar acompañante" ${(!si || !a.acompanantes) && 'disabled'}>−</button><b aria-live="polite">${a.acompanantes}</b>
        <button type="button" data-accion="acompanantes" data-valor="1" aria-label="Añadir acompañante" ${(!si || a.acompanantes >= max) && 'disabled'}>+</button></div></div>
    ${misAcompanantes(e, a)}
  </section>`;
}

/** Quién viene conmigo: se le pone nombre y se eligen sus platos. */
function misAcompanantes(e, a) {
  const suyos = ev.acompanantes(a).filter(i => !i.sinFicha), o = ev.decidida(e.id, 'PLAN');
  return suyos.length > 0 && html`<ul class="ev-conmigo">${suyos.map(i => {
    const platos = !ev.pedidoCompleto(o, i.platos) && !e.platos_cerrados;
    return html`<li><button type="button" data-accion="acompanante" data-id="${i.id}">${avatar(i.persona)}<span><strong>${i.nombre ?? 'Tu acompañante'}</strong>
      <small>${[!i.nombre && 'Pon su nombre', platos ? 'Elige sus platos' : ev.porElegir(o).map(g => i.platos?.[g.grupo]).filter(Boolean).join(', ')].filter(Boolean).join(' · ') || 'Apuntado'}</small></span>${icono('editar')}</button></li>`;
  })}</ul>`;
}

// ---- Votar el día: cada día es un vaso que se llena con los votos --------------------------------
function votarDia(e) {
  if (!ev.enVotacion(e.id, 'FECHA') || e.cancelado) return '';
  const os = ev.opciones(e.id, 'FECHA'), yo = miJugador(), mios = ev.misVotos(e.id, 'FECHA', yo), top = ev.lideres(os);
  const tope = Math.max(4, ...os.map(o => ev.votantes(o).length)) * 1.12, si = ev.abierto(e);
  return html`<section class="ev-votacion"><header class="titulo-seccion"><h2>¿Qué día puedes?</h2></header>
    <p class="ev-explica">${si ? (miTecnico() ? 'Lo votan los jugadores.' : 'Marca todos los que te vengan bien.') : 'Votación cerrada.'}</p>
    <div class="ev-vasos">${os.map(o => {
      const vs = ev.votantes(o), mio = mios.includes(o), d = aFecha(o.fecha);
      return html`<div class="ev-vaso-caja"><button type="button" class="ev-vaso ${top.includes(o) && 'gana'}" data-accion="votar-dia" data-id="${o.id}" aria-pressed="${String(mio)}" ${!si && 'disabled'}
        aria-label="${diaLargo(o.fecha)} a las ${hora(o.fecha)}, ${plural(vs.length, 'voto')}">
        <i class="ev-liquido" data-medida="${o.id}" data-eje="height" style="height:${vs.length / tope * 100}%"></i>
        <span class="ev-vaso-dia"><small>${fSemana.format(d)}</small><strong>${d.getDate()}</strong><small>${dia(o.fecha).split(' ')[1]}</small></span>
        <span class="ev-vaso-hora">${hora(o.fecha)}</span>
        <span class="ev-vaso-votos">${mio && icono('hecho')}${vs.length}</span></button>
        ${estado.esEditor && html`<button type="button" class="ev-decidir" data-accion="fijar" data-id="${o.id}">Elegir</button>`}</div>`;
    })}</div></section>`;
}

// ---- Votar el menú: la carrera y las cartas ----------------------------------------------------------
function carrera(e, os, top) {
  const tope = Math.max(5, ...os.map(o => ev.votantes(o).length)) * 1.05, yo = miJugador();
  return html`<ol class="ev-carrera">${os.map((o, i) => {
    const vs = ev.votantes(o), caras = vs.slice(-6);
    return html`<li class="${top.includes(o) && 'gana'}"><button type="button" data-accion="ver-carta" data-valor="${i}" aria-label="${o.titulo}: ${plural(vs.length, 'voto')}. Ver">
      <span class="ev-carrera-nombre"><strong>${o.titulo}</strong>${o.precio != null && html`<small>${ev.euros(o.precio)}</small>`}</span>
      <span class="ev-pista"><i data-medida="${o.id}" data-eje="width" style="width:${vs.length / tope * 100}%"></i>
        <span class="ev-corredores">${caras.map(j => html`<span ${j.id === yo && 'data-yo'}>${avatar(j)}</span>`)}</span></span>
      <b>${vs.length}</b></button></li>`;
  })}</ol>`;
}

/** Una carta de papel con el menú completo, su precio y su botón de votar. */
function carta(e, o, { votando, si, mio, gana }) {
  const s = { lugar: o.lugar, direccion: o.direccion }, d = legible(o.direccion);
  return html`<li class="ev-carta ${mio && 'mia'} ${gana && 'gana'}">
    ${mio && votando && html`<span class="ev-sello">Tu voto</span>`}${o.elegida && html`<span class="ev-sello">Elegido</span>`}
    <header><h3>${o.titulo}</h3>${(s.lugar || d) && html`<p>${[s.lugar, d].filter(Boolean).join(' · ')}</p>`}</header>
    ${o.descripcion && html`<p class="ev-carta-texto">${o.descripcion}</p>`}
    ${o.platos.map(g => html`<section><h4>${g.grupo}${g.elegir && g.platos.length > 1 && html`<small>a elegir</small>`}</h4><ul>${g.platos.map(p => html`<li>${p}</li>`)}</ul></section>`)}
    <footer>
      <div class="ev-carta-precio">${o.precio != null ? html`<span><strong>${ev.euros(o.precio)}</strong><small>por persona</small></span>` : html`<small>Precio por confirmar</small>`}</div>
      ${votando && !miTecnico() && html`<button type="button" class="ev-votar" data-accion="votar" data-id="${o.id}" aria-pressed="${String(mio)}" ${!si && 'disabled'}>${icono('hecho')}${mio ? 'Es mi favorito' : si ? 'Votar este' : 'Votación cerrada'}</button>`}
      ${estado.esEditor && html`<div class="ev-carta-gestion"><button type="button" data-accion="editar-plan" data-id="${o.id}">Editar</button>
        ${votando && html`<button type="button" data-accion="fijar" data-id="${o.id}">Elegir este</button>`}${o.elegida && html`<button type="button" data-accion="reabrir" data-id="${o.id}">Volver a votar</button>`}</div>`}
    </footer></li>`;
}

function menus(e) {
  const os = ev.opciones(e.id, 'PLAN');
  if (!os.length) return '';
  const votando = ev.enVotacion(e.id, 'PLAN') && !e.cancelado, elegida = ev.decidida(e.id, 'PLAN'), mesa = tipoDe(e).mesa;
  const yo = miJugador(), mios = ev.misVotos(e.id, 'PLAN', yo), top = ev.lideres(os), si = ev.abierto(e);
  if (!votando && elegida) {
    const una = html`<ul class="ev-cartas una">${carta(e, elegida, { mio: false })}</ul>`, elige = tusPlatos(e);
    // Con los platos por elegir delante, la carta entera se guarda en un desplegable.
    return elige ? html`${elige}<details class="plegable" data-plegable="carta-${e.id}" ${estaAbierta(`carta-${e.id}`) && 'open'}><summary>Ver el menú completo${icono('abajo')}</summary>${una}</details>`
      : html`<section class="ev-votacion"><header class="titulo-seccion"><h2>${mesa ? 'El menú' : 'El plan'}</h2></header>${una}</section>`;
  }
  return html`<section class="ev-votacion"><header class="titulo-seccion"><h2>${mesa ? '¿Qué menú te apetece?' : '¿Qué plan prefieres?'}</h2></header>
    <p class="ev-explica">${!e.publicado_at ? 'Así lo verá el equipo.' : si ? (miTecnico() ? 'Lo votan los jugadores.' : 'Un voto por jugador. Puedes cambiarlo.') : `Votación cerrada.${top.length > 1 ? ' Hay empate.' : ''}`}</p>
    ${carrera(e, os, top)}
    <ul class="ev-cartas" data-guarda="cartas">${os.map(o => carta(e, o, { votando, si, mio: mios.includes(o), gana: top.includes(o) }))}</ul></section>`;
}

// ---- Tus platos -----------------------------------------------------------------------------------------
function tusPlatos(e) {
  const yo = miPersona(), a = yo && ev.respuesta(e.id, yo), o = ev.decidida(e.id, 'PLAN'), grupos = ev.porElegir(o);
  if (!grupos.length || a?.estado !== 'VOY' || !e.publicado_at || e.cancelado || ev.empezado(e)) return '';
  const p = { ...a.platos, ...platos }, hecho = ev.pedidoCompleto(o, a.platos);
  return html`<section class="ev-platos"><header><h2>Tus platos</h2>${hecho && html`<span class="conv-yo-ok">${icono('hecho')}</span>`}</header>
    <p class="ev-explica">${e.platos_cerrados ? 'El pedido ya está hecho.' : hecho ? 'Guardado. Puedes cambiarlo hasta que se haga el pedido.' : 'Toca uno de cada. Se guarda solo.'}</p>
    ${grupos.map((g, i) => html`<div role="group" aria-label="${g.grupo}"><h3>${g.grupo}</h3><div class="ev-opciones">${g.platos.map((x, k) =>
      html`<button type="button" data-accion="plato" data-valor="${i}-${k}" aria-pressed="${String(p[g.grupo] === x)}" ${e.platos_cerrados && 'disabled'}>${x}</button>`)}</div></div>`)}</section>`;
}

// ---- La mesa ----------------------------------------------------------------------------------------------
// La mesa crece con cada persona: hay sitio para quien va y uno o dos libres, no para toda la plantilla.
const MESA_MINIMA = 4;
function mesa(e) {
  const { van, dudan, faltan, sinResponder } = ev.asistentes(e.id), yo = miPersona(), n = ev.personas(e);
  const sitios = [
    ...van.flatMap(a => [{ id: a.jugador_id, j: a.jugador, clase: a.jugador_id === yo ? 'yo' : '' }, ...ev.acompanantes(a).map(i => (i.nombre ? { id: i.id, j: i.persona } : { id: i.id, de: a.jugador }))]),
    ...ev.otros(e).map(i => ({ id: i.id, j: i.persona, clase: `t${i.tecnico_id}` === yo ? 'yo' : '' })),
  ];
  const libres = ev.terminado(e) || e.cancelado ? 0 : Math.min(sinResponder.length, Math.max(MESA_MINIMA, 2 * Math.ceil((sitios.length + 1) / 2)) - sitios.length);
  sitios.push(...Array.from({ length: libres }, (_, i) => ({ id: `libre${i}`, libre: true })));
  const silla = s => html`<li class="${s.clase} ${s.libre && 'libre'}" data-silla="${s.id}">${s.libre ? html`<span class="avatar">?</span>` : s.de ? html`<span class="avatar">+1</span><small>de ${aliasCorto(s.de)}</small>` : html`${avatar(s.j)}<small>${aliasCorto(s.j)}</small>`}</li>`;
  const texto = n ? (n === 1 ? 'Va 1 persona' : `Van ${n} personas`) : 'Aún no se ha apuntado nadie';
  const filas = [['Va', van], ['Quizá', dudan], ['No va', faltan], ['Sin responder', [...sinResponder].sort(porPlantilla).map(j => ({ jugador: j, jugador_id: j.id }))]];
  const o = ev.decidida(e.id, 'PLAN');
  const total = van.length + dudan.length + faltan.length;
  return html`<section class="ev-gente"><header class="titulo-seccion"><h2>${tipoDe(e).mesa ? 'La mesa' : 'Quién va'}</h2></header>
    ${sitios.length > 0 && (tipoDe(e).mesa
      ? html`<div class="ev-mesa" data-guarda="mesa" tabindex="0" role="group" aria-label="${texto}"><ul style="--n:${Math.ceil(sitios.length / 2)}">${sitios.map(silla)}<li class="ev-tablero" aria-hidden="true"></li></ul></div>`
      : html`<ul class="ev-corro">${sitios.filter(s => !s.libre).map(silla)}</ul>`)}
    ${listaPlegable({ clave: `evento-${e.id}`, titulo: 'Todas las respuestas', detalle: `${total} de ${total + sinResponder.length} han respondido${n > van.length ? ` · ${plural(n - van.length, 'persona')} más` : ''}`, jugadores: (sinResponder.length ? sinResponder : van.map(a => a.jugador)),
      contenido: html`<ul class="lista compacta ev-lista">${filas.flatMap(([t, xs]) => xs.map(a => {
        const detalle = [t === 'Va' && a.acompanantes > 0 && `con ${a.acompanantes} más`, t === 'Va' && ev.porElegir(o).map(g => a.platos?.[g.grupo]).filter(Boolean).join(', ')].filter(Boolean).join(' · ');
        const dentro = html`${avatar(a.jugador)}<span class="cuerpo"><strong>${alias(a.jugador)}</strong>${detalle && html`<small>${detalle}</small>`}</span>`;
        return html`<li class="fila">${estado.esEditor ? html`<button type="button" class="ev-persona" data-accion="editar-respuesta" data-id="${a.jugador_id}" aria-label="Cambiar la respuesta de ${alias(a.jugador)}">${dentro}</button>` : dentro}
          <span class="etiqueta ${t === 'Va' && 'bien'}">${t}</span></li>${t === 'Va' && ev.acompanantes(a).map(i => filaInvitado(i, o, a.jugador))}`;
      }).concat(t === 'Va' ? ev.otros(e).map(i => filaInvitado(i, o)) : []))}</ul>` })}
    ${estado.esEditor && !ev.terminado(e) && !e.cancelado && html`<button type="button" class="boton ancho" data-accion="invitar">${icono('mas')}Añadir a alguien</button>`}</section>`;
}
/** Acompañante, técnico, directivo…: cada uno con sus platos. */
function filaInvitado(i, o, de) {
  const detalle = [de ? `Con ${alias(de)}` : CARGOS[i.cargo] ?? CARGOS.OTRO, ev.porElegir(o).map(g => i.platos?.[g.grupo]).filter(Boolean).join(', ')].filter(Boolean).join(' · ');
  const dentro = html`${avatar(i.persona)}<span class="cuerpo"><strong>${alias(i.persona)}</strong><small>${detalle}</small></span>`;
  const editable = estado.esEditor && !i.sinFicha;
  return html`<li class="fila ${de && 'ev-con'}">${editable ? html`<button type="button" class="ev-persona" data-accion="editar-invitado" data-id="${i.id}" aria-label="Editar a ${alias(i.persona)}">${dentro}</button>` : dentro}
    <span class="etiqueta ${i.paga && 'bien'}">${i.paga ? 'Va' : 'No paga'}</span></li>`;
}

// ---- La cuenta -----------------------------------------------------------------------------------------------
/** Cuánta gente ha elegido cada plato, para pasárselo al restaurante. */
function recuento(e, o) {
  if (!ev.porElegir(o).length || !ev.personas(e)) return '';
  const { grupos } = ev.pedido(e), faltan = ev.sinElegir(e);
  return html`<div class="ev-recuento">${grupos.map(g => html`<section><h3>${g.grupo}</h3><ul>${g.platos.map(([p, n]) => html`<li class="${!n && 'nadie'}"><span>${p}</span><b aria-label="${plural(n, 'persona')}">${n}</b></li>`)}</ul></section>`)}
    ${faltan > 0 && html`<p class="ev-ticket-nota">${faltan === 1 ? 'Falta 1 persona' : `Faltan ${faltan} personas`} por elegir.</p>`}</div>`;
}
/** Quién ha pagado ya. Los gestores lo marcan aquí con un toque; el resto solo lo ve. */
function pagos(e) {
  const { van } = ev.asistentes(e.id);
  const fila = (x, quien, accion, detalle) => html`<li class="fila ${accion === 'pagado-invitado' && x.de_jugador && 'ev-con'}">${avatar(quien)}<span class="cuerpo"><strong>${alias(quien)}</strong>${detalle && html`<small>${detalle}</small>`}</span>
    ${estado.esEditor && !x.sinFicha ? html`<button type="button" class="ev-pago" data-accion="${accion}" data-id="${x.id}" aria-pressed="${String(!!x.pagado)}" aria-label="${alias(quien)} ha pagado">${x.pagado && icono('hecho')}${x.pagado ? 'Pagado' : 'Marcar pagado'}</button>`
      : html`<span class="etiqueta ${x.pagado && 'bien'}">${x.pagado ? 'Pagado' : 'Pendiente'}</span>`}</li>`;
  const filas = [
    ...van.flatMap(a => [[a, a.jugador, 'pagado'], ...ev.acompanantes(a).filter(i => i.paga).map(i => [i, i.persona, 'pagado-invitado', i.sinFicha ? `Se marca con ${alias(a.jugador)}` : `Con ${alias(a.jugador)}`])]),
    ...ev.otros(e).filter(i => i.paga).map(i => [i, i.persona, 'pagado-invitado', CARGOS[i.cargo] ?? CARGOS.OTRO]),
  ];
  const faltan = filas.filter(([x]) => !x.pagado);
  return filas.length > 0 && listaPlegable({ clave: `pagos-${e.id}`, titulo: 'Pagos', abierta: estado.esEditor, jugadores: faltan.map(([, q]) => q),
    detalle: !faltan.length ? 'Han pagado todos' : faltan.length === 1 ? 'Falta 1 persona' : `Faltan ${faltan.length} personas`,
    contenido: html`<ul class="lista compacta ev-lista">${filas.map(f => fila(...f))}</ul>` });
}
function ticket(e) {
  if (e.cancelado) return '';
  const c = ev.cuenta(e), o = ev.decidida(e.id, 'PLAN'), { van } = ev.asistentes(e.id), yo = miPersona(), a = yo && ev.respuesta(e.id, yo);
  const boton = estado.esEditor && (o || c.precio != null) && c.n > 0 && html`<button type="button" class="boton ancho" data-accion="pedido">${icono('informe')}PDF para ${tipoDe(e).mesa ? 'el restaurante' : 'el sitio'}</button>`;
  const platos = recuento(e, o);
  if (c.precio == null && c.desde == null) return platos || boton ? html`<section class="ev-cuenta"><header class="titulo-seccion"><h2>La cuenta</h2></header>${platos && html`<div class="ev-ticket">${platos}</div>`}${boton}</section>` : '';
  if (c.precio == null || !c.precio) {
    if (c.precio === 0) return html`<section class="ev-cuenta"><header class="titulo-seccion"><h2>La cuenta</h2></header><div class="ev-ticket">${platos}<p class="ev-ticket-total"><span>Por persona</span><strong>Gratis</strong></p></div>${boton}</section>`;
    return html`<section class="ev-cuenta"><header class="titulo-seccion"><h2>La cuenta</h2></header><div class="ev-ticket">
      <p class="ev-ticket-total rango"><span>Por persona, según lo que gane</span><strong>${c.desde === c.hasta ? ev.euros(c.desde) : `${ev.euros(c.desde)} a ${ev.euros(c.hasta)}`}</strong></p>
      ${c.bote > 0 && html`<p class="ev-ticket-nota">El bote de multas pone ${ev.euros(c.bote)}, así que saldrá por menos.</p>`}</div></section>`;
  }
  const pagan = [...van, ...ev.invitados(e).filter(i => i.paga)], cobrados = pagan.filter(x => x.pagado).length, mio = a?.estado === 'VOY' && a.paga !== false && a;
  const mios = mio ? [mio, ...ev.acompanantes(mio).filter(i => i.paga)] : [], debo = mios.filter(x => !x.pagado).length;
  return html`<section class="ev-cuenta"><header class="titulo-seccion"><h2>La cuenta</h2></header>
    <div class="ev-ticket">
      ${platos}
      ${c.n > 0 && html`<dl><div><dt>${o?.precio != null ? o.titulo : e.titulo}<small>${plural(c.n, 'persona')} a ${ev.euros(c.precio)}</small></dt><dd>${ev.euros(c.todo)}</dd></div>
        ${c.bote > 0 && html`<div><dt>Bote de multas<small>Lo pone el equipo</small></dt><dd>−${ev.euros(Math.min(c.bote, c.todo))}</dd></div>`}</dl>`}
      <p class="ev-ticket-total"><span>Por persona</span><strong>${ev.euros(c.cada)}</strong></p>
      ${mio && c.cada > 0 && html`<p class="ev-ticket-tuyo">${!debo ? html`${icono('hecho')}Ya has pagado` : mios.length > 1 ? `${debo < mios.length ? 'Te falta' : `Lo tuyo, con ${plural(mios.length - 1, 'acompañante')}`}: ${ev.euros(c.cada * debo)}` : `Te toca pagar ${ev.euros(c.cada)}`}</p>`}
      ${pagan.length > 0 && c.cada > 0 && html`<div class="ev-ticket-pagos"><span class="caja-barra"><i style="width:${cobrados / pagan.length * 100}%"></i></span><small>Han pagado ${cobrados} de ${pagan.length}</small></div>`}
      ${c.gratis > 0 && html`<p class="ev-ticket-nota">${c.gratis === 1 ? 'Hay 1 persona que no paga: su parte se reparte' : `Hay ${c.gratis} personas que no pagan: su parte se reparte`} entre los demás.</p>`}
      ${c.bote > 0 && !ev.terminado(e) && html`<p class="ev-ticket-nota">Si se apunta o se borra gente, cambia el reparto del bote.</p>`}
    </div>${c.cada > 0 && pagos(e)}${boton}</section>`;
}

// ---- Acciones ---------------------------------------------------------------------------------------------------
/** Quién soy en este móvil; si no se sabe, se pregunta. */
const soy = async () => miPersona() ?? elegirJugador({ texto: 'Para apuntarte, votar y elegir tus platos.' });
/** Lo mismo para votar, que es cosa de los jugadores. */
async function votante() {
  const yo = await soy();
  if (esTecnico(yo)) { mensaje('Esto lo votan los jugadores.'); return null; }
  return yo;
}
/** Mi cara vuela desde el botón hasta mi sitio en la carrera. */
function volar(desde) {
  const cara = document.querySelector('.ev-carrera [data-yo]');
  if (!cara || !desde || quieto()) return;
  const b = cara.getBoundingClientRect();
  cara.animate([{ transform: `translate(${desde.x + desde.width / 2 - b.x - b.width / 2}px, ${desde.y - b.y}px) scale(1.9)`, zIndex: 5 }, { transform: 'none', zIndex: 5 }],
    { duration: 650, easing: 'cubic-bezier(.3, 1.25, .45, 1)' });
}

const invitado = b => estado.evento_invitados.find(i => i.id === b.dataset.id);
const acciones = {
  'ver-pestana'(b) {
    pestana = b.dataset.valor;
    const caja = b.closest('.ev-pestanas'), vista = caja.parentElement;
    caja.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    vista.querySelectorAll(':scope > [data-panel]').forEach(p => { p.hidden = p.dataset.panel !== pestana; });
    // Si las pestañas están pegadas arriba, el contenido nuevo empieza por su principio.
    const panel = vista.querySelector(`:scope > [data-panel="${pestana}"]`), sobra = panel.getBoundingClientRect().top - caja.getBoundingClientRect().bottom;
    if (sobra < 0) scrollBy({ top: sobra - 16, behavior: 'instant' });
    montarPanel(panel);
  },
  async responder(b) {
    const e = actual(), valor = b.dataset.valor, yo = await soy();
    if (!yo) return;
    const a = ev.respuesta(e.id, yo);
    if (a?.estado === valor) return;
    if (esTecnico(yo)) { // sin decirlo de antemano, puede haber tocado «Quizá» antes de elegir quién es
      if (valor === 'DUDA' || (valor === 'NO' && !a)) return mensaje('Cuando sepas que vas, apúntate.');
      await apuntarTecnico(e.id, yo, valor === 'VOY');
      return navigator.vibrate?.(12);
    }
    await responderEvento(e.id, yo, valor, valor === 'VOY' ? a?.acompanantes ?? 0 : 0);
    navigator.vibrate?.(12);
  },
  async acompanantes(b) {
    const e = actual(), yo = miJugador(), a = ev.respuesta(e.id, yo);
    await responderEvento(e.id, yo, 'VOY', Math.min(e.acompanantes_max, Math.max(0, a.acompanantes + Number(b.dataset.valor))));
  },
  async votar(b) {
    const e = actual(), id = b.dataset.id, desde = b.getBoundingClientRect(), yo = await votante();
    if (!yo) return;
    if (ev.respuesta(e.id, yo)?.estado === 'NO') return mensaje('Has dicho que no vas. Cambia tu respuesta para votar.', { error: true });
    const quitar = ev.misVotos(e.id, 'PLAN', yo).some(o => o.id === id);
    const espera = votarEvento(e.id, 'PLAN', quitar ? [] : [id], yo); // se pinta ya, sin esperar a la red
    if (!quitar) {
      // El voto se ve subir en la carrera, que puede haber quedado arriba.
      const pista = document.querySelector('.ev-carrera');
      if (pista && pista.getBoundingClientRect().top < 80) pista.scrollIntoView({ block: 'center', behavior: quieto() ? 'instant' : 'smooth' });
      volar(desde);
      navigator.vibrate?.(12);
    }
    await espera;
  },
  async 'votar-dia'(b) {
    const e = actual(), id = b.dataset.id, yo = await votante();
    if (!yo) return;
    if (ev.respuesta(e.id, yo)?.estado === 'NO') return mensaje('Has dicho que no vas. Cambia tu respuesta para votar.', { error: true });
    const mios = ev.misVotos(e.id, 'FECHA', yo).map(o => o.id);
    await votarEvento(e.id, 'FECHA', mios.includes(id) ? mios.filter(x => x !== id) : [...mios, id], yo);
  },
  'ver-carta'(b) {
    const caja = document.querySelector('.ev-cartas'), c = caja.children[Number(b.dataset.valor)];
    caja.scrollTo({ left: c.offsetLeft - (caja.clientWidth - c.offsetWidth) / 2, behavior: quieto() ? 'instant' : 'smooth' });
    if (c.getBoundingClientRect().top > innerHeight * .7) c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: quieto() ? 'instant' : 'smooth' });
  },
  async plato(b) {
    const e = actual(), yo = miPersona(), o = ev.decidida(e.id, 'PLAN'), [i, k] = b.dataset.valor.split('-').map(Number), g = ev.porElegir(o)[i];
    platos[g.grupo] = g.platos[k];
    const p = { ...ev.respuesta(e.id, yo).platos, ...platos };
    if (!ev.pedidoCompleto(o, p)) return 'repintar'; // faltan grupos: aún no se guarda
    platos = {};
    if (ev.respuesta(e.id, yo).sinFicha) await apuntarTecnico(e.id, yo, true); // en los eventos más antiguos aún no tenía su registro
    await elegirPlatos(e.id, yo, Object.fromEntries(ev.porElegir(o).map(x => [x.grupo, p[x.grupo]])));
  },
  // ---- Gestores
  'editar-evento': () => formulario('formEvento', actual()),
  'nuevo-plan': () => formulario('formPlan', actual()),
  'editar-plan': b => formulario('formPlan', actual(), estado.evento_opciones.find(o => o.id === b.dataset.id)),
  'editar-respuesta': b => formulario('formRespuesta', actual(), jugador(b.dataset.id)),
  invitar: () => formulario('formInvitado', actual()),
  'editar-invitado': b => formulario('formInvitado', actual(), invitado(b)),
  acompanante: b => formulario('formAcompanante', actual(), invitado(b)),
  async 'pagado-invitado'(b) { const i = invitado(b); await guardar('evento_invitados', { id: i.id, pagado: !i.pagado }); },
  async pedido() { await (await traer(() => import('../eventos/informe.js'))).abrirInformeEvento(actual()); },
  'compartir-evento': () => formulario('compartir', actual()),
  async 'publicar-evento'() {
    const e = actual();
    if (!await confirmar({ titulo: 'Publicar el evento', boton: 'Publicar y avisar', peligro: false, texto: 'Lo verá todo el equipo y llegará un aviso a los móviles que los tienen activados. Después podrás seguir cambiándolo.' })) return;
    await guardar('eventos', { id: e.id, publicado_at: new Date().toISOString() });
    mensaje('Evento publicado');
  },
  async 'avisar-evento'() {
    const e = actual(), faltan = estado.jugadores.filter(j => ev.falta(e, j.id));
    if (!faltan.length) return mensaje('No falta nadie: todos han respondido y votado.');
    if (!await confirmar({ titulo: 'Avisar a los que faltan', boton: 'Enviar aviso', peligro: false, texto: `${faltan.length === 1 ? 'Le falta' : 'Les falta'} responder, votar o elegir platos a ${faltan.map(alias).join(', ')}.` })) return;
    mensaje(avisados(await avisarEvento(e.id)));
  },
  async fijar(b) {
    const o = estado.evento_opciones.find(x => x.id === b.dataset.id), e = actual();
    const nombre = o.clase === 'FECHA' ? `${diaLargo(o.fecha)}, ${hora(o.fecha)}` : o.titulo;
    if (!await confirmar({ titulo: nombre, boton: 'Elegir y cerrar la votación', peligro: false, texto: `Tiene ${plural(ev.votantes(o).length, 'voto')}. Se cerrará la votación${e.publicado_at ? ' y se avisará al equipo' : ''}.` })) return;
    await fijarOpcion(o, true);
    mensaje('Votación cerrada');
  },
  async reabrir(b) { await fijarOpcion(estado.evento_opciones.find(x => x.id === b.dataset.id), false); mensaje('Votación abierta de nuevo'); },
  async pagado(b) {
    const a = estado.evento_asistencia.find(x => x.id === b.dataset.id);
    await guardar('evento_asistencia', { id: a.id, pagado: !a.pagado });
  },
};

/** La mesa se alarga, los que estaban se recolocan y quien llega aparece en su silla. */
function crecerMesa(caja) {
  const lista = caja.querySelector('ul'), tablero = caja.querySelector('.ev-tablero'), ancho = tablero.offsetWidth;
  const ahora = new Map([...caja.querySelectorAll('[data-silla]')].map(li => [li.dataset.silla, lista.offsetLeft + li.offsetLeft])), antes = sillas;
  sillas = { ancho, sitios: ahora };
  if (!antes) return;
  const nuevas = [...ahora.keys()].filter(id => !antes.sitios.has(id) && !id.startsWith('libre'));
  const suave = !quieto();
  if (nuevas.length) { // si la mesa no cabe, que se vea a quien acaba de llegar
    const x = ahora.get(nuevas.at(-1)) - caja.clientWidth / 2 + 28;
    caja.scrollTo({ left: x, behavior: suave ? 'smooth' : 'instant' });
  }
  if (!suave) return;
  const forma = { duration: 650, easing: 'cubic-bezier(.3, 1.2, .4, 1)', fill: 'backwards' };
  if (antes.ancho !== ancho) tablero.animate([{ width: `${antes.ancho}px` }, { width: `${ancho}px` }], forma);
  caja.querySelectorAll('[data-silla]').forEach(li => {
    const x = antes.sitios.get(li.dataset.silla), d = x - ahora.get(li.dataset.silla);
    if (x === undefined) li.animate([{ opacity: 0, scale: .3 }, { opacity: 1, scale: 1 }], { ...forma, delay: 180 });
    else if (d) li.animate([{ translate: `${d}px` }, { translate: '0px' }], forma);
  });
}

// ---- Pestañas: el día y el menú que se votan, quién va, la cuenta y el resto --------------------------------------
/** Pestañas donde al jugador le queda algo por hacer: llevan un punto. */
function porHacer(e) {
  const yo = miPersona(), f = ev.falta(e, yo), sinVoto = c => ev.enVotacion(e.id, c) && !ev.misVotos(e.id, c, yo).length;
  return f === 'platos' ? ['plan'] : f === 'votar' ? [sinVoto('FECHA') && 'dia', sinVoto('PLAN') && 'plan'].filter(Boolean) : [];
}
function pestanas(e) {
  const conMesa = tipoDe(e).mesa, faltan = porHacer(e);
  const hay = [
    ['dia', 'Día', votarDia(e)],
    ['plan', conMesa ? 'Menú' : 'Plan', menus(e)],
    ['gente', conMesa ? 'Mesa' : 'Quién va', html`${mesa(e)}${tuCompania(e)}`],
    ['cuenta', 'Cuenta', ticket(e)],
    ['info', 'Info', e.descripcion && html`<section><header class="titulo-seccion"><h2>Detalles</h2></header><p class="ev-descripcion">${e.descripcion}</p></section>`],
  ].filter(([, , x]) => x);
  const v = hay.some(([k]) => k === pestana) ? pestana : hay[0]?.[0];
  return html`${hay.length > 1 && html`<div class="ev-pestanas ${faltan.map(k => `falta-${k}`).join(' ')}">${segmentos('ver-pestana', hay.map(([k, t]) => [k, t]), v, 'Contenido del evento')}</div>`}
    ${hay.map(([k, , x]) => html`<div class="ev-panel" data-panel="${k}" ${k !== v && 'hidden'}>${x}</div>`)}`;
}

/** El número de asistentes de la tarjeta sube cuando alguien se apunta. */
function contarAsistentes() {
  const x = document.querySelector('.ev-asisten'), antes = asisten;
  asisten = x ? Number(x.dataset.van) : null;
  if (!x || antes === null || antes === asisten || quieto()) return;
  x.querySelector('b').animate([{ translate: `0 ${asisten > antes ? 60 : -60}%`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2, .8, .3, 1)' });
}

/** Coloca y anima lo que se ve. Un panel oculto no tiene medidas: se prepara al abrirlo. */
export function montarPanel(panel) {
  // Los carruseles siguen por donde iban.
  panel.querySelectorAll('[data-guarda]').forEach(c => {
    const k = c.dataset.guarda;
    c.scrollTo({ left: donde[k], behavior: 'instant' });
    if (c.dataset.sigue) return;
    c.dataset.sigue = '1';
    c.addEventListener('scroll', () => { if (c.offsetWidth) donde[k] = c.scrollLeft; }, { passive: true });
  });
  const caja = panel.querySelector('.ev-mesa');
  if (caja) crecerMesa(caja);
  // Las barras y los vasos crecen desde lo que medían antes.
  panel.querySelectorAll('[data-medida]').forEach(x => {
    const eje = x.dataset.eje, ahora = x.style[eje], antes = medidas.get(x.dataset.medida) ?? '0%';
    medidas.set(x.dataset.medida, ahora);
    if (antes !== ahora && !quieto()) x.animate([{ [eje]: antes }, { [eje]: ahora }], { duration: 800, easing: 'cubic-bezier(.3, 1.2, .4, 1)' });
  });
}

export default {
  seccion: 'eventos',
  titulo: ([id]) => ev.evento(id)?.titulo ?? 'Evento',
  acciones,
  alEntrar() { donde.cartas = donde.mesa = 0; medidas = new Map(); platos = {}; sillas = null; pestana = null; asisten = null; },
  pintar([id]) {
    const e = ev.evento(id);
    if (!e) return html`${volver('eventos', 'Eventos')}${vacio('Evento no encontrado', 'Puede que se haya eliminado o que aún no esté publicado.')}`;
    return html`
      ${volver('eventos', 'Eventos')}
      ${cabecera(e)}
      ${gestion(e)}
      ${tuRespuesta(e)}
      ${pestanas(e)}`;
  },
  montar(el) {
    contarAsistentes();
    const panel = el.querySelector('.ev-panel:not([hidden])');
    if (panel) montarPanel(panel);
  },
};
