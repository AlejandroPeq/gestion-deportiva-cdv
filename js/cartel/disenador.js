// El diseñador de imágenes para redes: elegir la clase de imagen, el partido, el diseño, la foto y qué datos lleva, viéndolo al momento.
// Es la pantalla de Club > Studio (js/vistas/imagenes.js) y la ventana del once de Alineación (js/cartel.js).
// Las plantillas y todo lo demás se ajustan en CARTEL (js/config.js). Estilos en css/cartel.css, con prefijo ct-.
import { estado, urlFotoPartido } from '../datos.js';
import { CARTEL } from '../config.js';
import { html, icono, alias, avatar, segmentos, fichas, mensaje, entregar } from '../ui.js';
import { abrirPersonas, campoPersona, montarCampoPersona } from '../personas.js';
import { cargarFotos, fotosDe } from '../fotos.js';
import { abrirImagen, dibujar as reducir } from '../fotos/preparar.js';
import { cargar, plantilla, lista, dibujar, valeCon, colocaciones, escenaDe, logosDe } from './disenos.js';
import { disenos as todos, olvidar } from './indice.js';
import { buscar, buscada, localizar, calentar, soltar } from './figuras.js';
import { crearAvance, pasosDe } from './avance.js';
import { abrirRecorte } from './recorte.js';
import * as D from './datos.js';

export const estilos = new Promise(si => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/cartel.css' });
  l.onload = l.onerror = si;
  document.head.append(l);
});
const T = CARTEL.textos, CLAVE = 'cdv:cartel'; // lo último elegido, en este móvil
const raton = matchMedia('(pointer: fine)').matches;
// Mientras se recorta queda una marca: si al volver sigue ahí, el navegador cerró la página por falta de memoria.
const MARCA = 'cdv:cartel-recortando', marca = si => { try { if (si) localStorage.setItem(MARCA, '1'); else localStorage.removeItem(MARCA); } catch { /* modo privado */ } };
const recordado = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) ?? {}; } catch { return {}; } };

/** `fijo`: { tipo, partido, gente } para hacer solo esa. Devuelve { el, compartir, alDia, cerrar }. */
export function crearDisenador(fijo) {
  const el = document.createElement('div');
  el.className = `ct ${fijo ? 'ct-corto' : ''}`;
  const tipos = Object.entries(CARTEL.tipos), formatos = Object.entries(CARTEL.formatos), antes = recordado();
  const a = { disenos: antes.disenos ?? {}, disenosGrupo: {}, formato: CARTEL.formatos[antes.formato] ? antes.formato : formatos[0][0], fotos: [], colocacion: 0, efecto: '', suelta: {}, escudoRival: CARTEL.escudosRival[antes.escudoRival] ? antes.escudoRival : CARTEL.escudoRival, logos: { ...antes.logos }, frase: '' };
  let p, gente = [], turno = 0, hechas = '', firma = '', tocada = false, datos = null, vivo = true, sel = 0, subidas = 0, plantillas = new Map(), indice = null, subiendo = 0;
  const barra = crearAvance();
  const $ = s => el.querySelector(s), tipo = () => CARTEL.tipos[a.tipo], disenos = () => (indice ?? []).filter(d => d.para.includes(a.tipo)).map(d => [d.id, d.nombre]);
  /** Los diseños que valen para las fotos que hay: varias, una o ninguna. */
  const enGrupo = () => a.fotos.length === 1 && !!a.fotos[0].grupo, elegidos = () => (enGrupo() ? a.disenosGrupo : a.disenos); // con una foto del equipo se elige aparte
  const puesto = k => { const i = (CARTEL.primeroGrupo ?? []).indexOf(k); return i < 0 ? Infinity : i; }, primero = ds => (enGrupo() ? [...ds].sort((x, y) => (puesto(x[0]) === puesto(y[0]) ? 0 : puesto(x[0]) - puesto(y[0]))) : ds);
  const valen = () => primero(queValen());
  const queValen = () => { const n = a.fotos.length, ds = disenos().filter(([k]) => !plantillas.has(k) || valeCon(plantillas.get(k), n)); return ds.length ? ds : disenos().filter(([k]) => plantillas.get(k)?.grupos || !n); };
  const diseno = () => { const ds = valen(); return (ds.find(([k]) => k === elegidos()[a.tipo]) ?? ds[0] ?? disenos()[0])?.[0]; };
  const suelto = () => !!plantillas.get(diseno())?.suelta; // una imagen de la carpeta, sin plantilla
  const fotos = () => (p ? fotosDe(p.id) : []);

  // ---- Elegir ---------------------------------------------------------------------------
  function ponerTipo(t) {
    a.tipo = t;
    a.titulo = tipo().titulo.join('\n');
    a.datos = { ...tipo().datos };
    a.frase = tipo().frase ?? '';
    const ps = D.partidosDe(t);
    ponerPartido(fijo?.partido ?? ps.find(x => x.id === p?.id) ?? D.partidoInicial(t));
  }
  function ponerPartido(nuevo) {
    p = nuevo;
    if (!p) return;
    gente = fijo?.gente ?? D.genteDe(p);
    a.capitan = D.capitanDe(p, gente.filter(x => x.titular));
    a.marcador = D.marcadorInicial(p);
    a.goleadores = D.goleadoresDe(gente);
    if (a.tipo === 'JUGADOR') a.jugador = proponer(1)[0]?.id ?? D.gentePortada(a, gente)[0]?.id ?? '';
    cargarFotos();
    a.fotos = a.fotos.filter(f => f.de !== 'partido' || fotos().some(x => urlFotoPartido(x.ruta) === f.url)); // las de otro partido, fuera
    if (!tocada || a.tipo === 'JUGADOR') { a.fotos = proponer(tipo().fotos ?? 1); tocada = false; }
    sel = 0;
  }
  const deJugador = id => ({ de: 'jugador', id, clave: id, zoom: 1, x: 0, y: 0 });
  /** Quien más hizo en el partido y el capitán; antes de jugarse, el capitán y los demás del once. */
  function proponer(n) {
    const suyos = new Set(D.gentePortada(a, gente).map(j => j.id)), otros = estado.jugadores.filter(j => suyos.has(j.id)).map(jugador => ({ jugador }));
    return D.propuesta(gente.some(x => suyos.has(x.jugador.id)) ? gente : otros, a.capitan || D.capitanDe(p, otros), tipo().partidos !== 'porJugar' && a.tipo !== 'ONCE', n).map(deJugador);
  }
  const recolocar = (todas = true) => { (todas ? a.fotos : a.fotos.slice(sel, sel + 1)).forEach(f => Object.assign(f, { zoom: 1, x: 0, y: 0 })); ponerMandos(); };
  const ponerMandos = () => { for (const k of ['zoom', 'x', 'y']) { const m = $(`[name=${k}]`); if (m && a.fotos[sel]) m.value = a.fotos[sel][k]; } };
  /** Añade fotos. Con `pinta` a false, quien la llama hace después la imagen. */
  function sumar(nuevas, pinta = true) {
    const caben = CARTEL.fotos - (!tocada && nuevas.some(f => f.de !== 'jugador') ? 0 : a.fotos.length);
    if (nuevas.length > caben) mensaje(`Caben ${CARTEL.fotos} fotos.`);
    if (caben < 1) return;
    if (!tocada && nuevas.some(f => f.de !== 'jugador')) a.fotos = []; // las propuestas dejan sitio a las suyas
    a.fotos.push(...nuevas.slice(0, caben));
    cambian(a.fotos.length - 1, pinta);
  }
  /** Las fotos son otras, o van en otro orden. */
  function cambian(cual = 0, pinta = true) { tocada = true; sel = Math.max(0, Math.min(cual, a.fotos.length - 1)); a.colocacion = 0; pintarPanel(); if (pinta) pintar(); }
  const unaMas = () => a.fotos.filter(f => f.de === 'jugador').map(f => f.id);
  const cara = f => (f.de === 'jugador' ? avatar(estado.jugadores.find(j => j.id === f.id)) : html`<img src="${f.mini ?? f.url}" alt="">`);
  const quien = f => (f.de === 'jugador' ? alias(estado.jugadores.find(j => j.id === f.id)) : f.de === 'partido' ? 'Foto del partido' : 'Tu foto');

  // ---- Los mandos -----------------------------------------------------------------------
  let leida = null;
  /** Los mandos, por pasos: qué cartel es, sus fotos, el diseño y los textos. Se ve uno cada vez; en una pantalla ancha, todos. */
  function panel() {
    const ps = D.partidosDe(a.tipo), hay = D.hayDatos(a, p, gente), f = a.fotos[sel], conMarcador = a.datos.resultado != null;
    const pl = plantillas.get(diseno()) ?? { capas: [] }, modo = f && modoDe(f), suyas = a.fotos.some(x => x.de === 'movil'), paso = (k, clase, cuerpo) => html`<section class="ct-bloque ${clase}" data-paso="${k}" role="group" aria-label="${T.pasos[k]}">${cuerpo}</section>`;
    const nota = T.antes[a.tipo] && D.porEmpezar(p) && (a.tipo !== 'CONVOCATORIA' || !p.convocatoria_publicada_at) && html`<p class="ct-nota">${icono('ojo')}<span>${T.antes[a.tipo]}</span></p>`;
    const cartel = !fijo && paso('cartel', '', html`<h2>${T.pasos.cartel}</h2>
        ${losTipos()}
        <label class="campo"><span>Partido</span><select name="partido">${ps.toReversed().map(x => html`<option value="${x.id}" ${x.id === p.id && 'selected'}>${D.nombrePartido(x)}</option>`)}</select></label>
        ${a.tipo === 'JUGADOR' && html`<div>${campoPersona('jugador', 'Jugador', a.jugador)}</div>`}
`);
    const lasFotos = paso('fotos', '', html`<h2>${T.pasos.fotos}</h2>
        ${!suyas && html`<label class="ct-soltar">${icono('compartir')}<span><strong>${T.subir.titulo}</strong><small>${raton ? T.subir.raton : T.subir.dedo}</small></span><input type="file" accept="image/*" name="subida" multiple></label>`}
        <div class="ct-mias">${f && html`<div class="ct-tira" role="group" aria-label="Fotos elegidas">${a.fotos.map((x, i) => html`<button type="button" data-foto="${i}" aria-pressed="${String(i === sel)}" aria-label="${quien(x)}${!i && a.fotos.length > 1 && ', protagonista'}">${cara(x)}${!i && a.fotos.length > 1 && html`<i>${icono('trofeo')}</i>`}</button>`)}</div>`}<div class="ct-datos">
          ${suyas && html`<label class="ct-otras">${icono('mas')}${T.subir.mas}<input type="file" accept="image/*" name="subida" multiple></label>`}
          <button type="button" data-sumar="jugador">${icono('mas')}Jugador</button>
          ${fotos().length > 0 && html`<button type="button" data-sumar="partido" aria-expanded="${String(abierta)}">${icono('mas')}Del partido</button>`}</div></div>
        ${abierta && fotos().length > 0 && html`<div class="ct-fotos">${fotos().map((x, i) => { const u = urlFotoPartido(x.ruta); return html`<button type="button" data-elegir="${u}" data-mini="${urlFotoPartido(x.mini)}" aria-pressed="${String(a.fotos.some(y => y.url === u))}" aria-label="Foto ${i + 1}"><img src="${urlFotoPartido(x.mini)}" alt="" decoding="async"></button>`; })}</div>`}
        ${!f && html`<p class="ct-ayuda">${T.sinFotos}</p>`}
        ${f && html`
        <div class="ct-ajuste"><div class="ct-cual"><strong>${quien(f)}</strong>
            ${sel > 0 && html`<button type="button" data-hacer="protagonista">Protagonista</button>`}<button type="button" data-hacer="quitar">Quitar</button></div>
          ${f.de !== 'jugador' && html`${segmentos('modo', Object.entries(T.modos).filter(([k]) => k !== 'fondo' || (escenaDe(pl) && !pl.profundo)).map(([k, [t]]) => [k, t]), modo, 'Cómo sale la foto')}<p class="ct-ayuda">${T.modos[modo][1]}</p>`}
          ${f.de !== 'jugador' && modo === 'recorta' && f.duda > CARTEL.recorteDudoso && !f.trazos?.length && html`<p class="ct-nota">${icono('alerta')}<span>${T.dudoso}</span></p>`}
          ${f.de !== 'jugador' && modo === 'recorta' && html`<button type="button" class="ct-elegir" data-hacer="recortar">${icono('recortar')}<span><strong>${f.punto ? T.recorte.corregir : T.recorte.elegir}</strong><small>${f.varias && !f.punto && !f.grupo ? T.recorte.varias : T.recorte.ayuda}</small></span></button>`}
          <label class="campo"><span>Tamaño</span><input type="range" name="zoom" min=".5" max="2.4" step="0.01" value="${f.zoom}"></label>
          <div class="ct-dos">${[['x', 'A los lados'], ['y', 'Arriba y abajo']].map(([k, t]) => html`<label class="campo"><span>${t}</span><input type="range" name="${k}" min="-600" max="600" step="1" value="${f[k]}"></label>`)}</div>
          <p class="ct-ayuda">${raton && 'También puedes arrastrarla sobre la imagen. '}<button type="button" data-hacer="recolocar">Dejarla como estaba</button></p></div>
        <div class="ct-efectos"><h3>Efecto</h3>${fichas('efecto', [['', 'El del diseño'], ...Object.entries(CARTEL.efectos).map(([k, e]) => [k, e.nombre])], a.efecto, 'Efecto de las fotos')}</div>`}`);
    const elDiseno = paso('diseno', '', html`<div class="ct-cabeza"><h2>${T.pasos.diseno}</h2><button type="button" class="ct-otra" data-hacer="otra" hidden>${icono('relevo')}Otra composición</button></div>
        ${formatos.length > 1 && html`<div class="campo">${segmentos('formato', formatos.map(([k, [t]]) => [k, t]), a.formato, 'Formato')}</div>`}
        <div class="ct-disenos" role="group" aria-label="Diseño">${valen().map(([k, t]) => html`<button type="button" data-diseno="${k}" aria-pressed="${String(k === diseno())}"><span></span>${t}</button>`)}</div>
        ${suelto() && html`<div class="ct-efectos"><h3>Dónde van los textos</h3>${fichas('sitio', Object.entries(T.sitios), a.suelta.posicion ?? '', 'Dónde van los textos')}</div>
          <div class="ct-efectos"><h3>Color de los textos</h3>${fichas('tono', Object.entries(T.tonos), a.suelta.texto ?? '', 'Color de los textos')}</div>
          <label class="campo"><span>Sombra detrás de los textos</span><input type="range" name="velo" min="0" max="1" step=".01" value="${a.suelta.velo ?? leida?.automatico?.velo ?? .5}"></label>`}`);
    const losTextos = paso('textos', '', html`<h2>${T.pasos.textos}</h2>
        ${conMarcador && html`<div class="ct-marcador" role="group" aria-label="Resultado">${[0, 1].map(i => html`<label class="campo"><span>${(p.local_visitante === 'LOCAL') === !i ? 'Nosotros' : 'Rival'}</span><input name="gol${i}" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" value="${a.marcador[i]}"></label>`)}</div>
          <label class="campo"><span>Goleadores, separados por comas</span><input name="goleadores" maxlength="160" autocomplete="off" value="${a.goleadores}"></label>`}
        <label class="campo"><span>Título</span><textarea name="titulo" rows="${Math.max(1, a.titulo.split('\n').length)}" maxlength="60">${a.titulo}</textarea></label>
        <label class="campo"><span>Frase</span><input name="frase" maxlength="90" autocomplete="off" placeholder="Opcional" value="${a.frase}"></label>
        ${a.tipo === 'ONCE' && html`<div data-capitan>${campoPersona('capitan', 'Capitán', a.capitan)}</div>`}
        <div class="ct-efectos"><h3>Qué sale</h3><div class="ct-datos">${Object.keys(tipo().datos).filter(k => hay[k]).map(k => html`<button type="button" data-dato="${k}" aria-pressed="${String(!!a.datos[k])}">${icono('hecho')}${CARTEL.datos[k]}</button>`)}${logosDe(pl).map(k => html`<button type="button" data-logo="${k}" aria-pressed="${String(a.logos[k] ?? CARTEL.logos[k].sale)}">${icono('hecho')}${CARTEL.logos[k].nombre}</button>`)}</div></div>
        <div class="ct-efectos"><h3>Escudo del rival</h3>${fichas('escudo', Object.entries(CARTEL.escudosRival), a.escudoRival, 'Escudo del rival')}</div>`);
    return html`<div class="ct-columna">${cartel}${losTextos}</div><div class="ct-columna">${lasFotos}${elDiseno}${nota}<p class="ct-nota" data-menor hidden>${icono('alerta')}<span></span></p></div>`;
  }
  const losTipos = () => html`<div class="ct-tipos" role="group" aria-label="Clase de cartel">${tipos.map(([k, t]) => html`<button type="button" data-accion="tipo" data-valor="${k}" aria-pressed="${String(k === a.tipo)}">${t.nombre}</button>`)}</div>`;
  /** Qué cartel se está haciendo y de qué partido: siempre a la vista, encima de la imagen. */
  const contexto = () => html`<strong>${tipo().nombre}</strong><small>${p ? D.nombrePartido(p) : T.sinPartidos}</small>`;
  /** Pasa a otro paso. */
  function ir(k) {
    a.paso = k;
    el.dataset.paso = k;
    el.querySelectorAll('.ct-pasos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.valor === k)));
    if (seVe('diseno')) miniaturas();
  }
  const ancha = matchMedia('(min-width: 1240px) and (min-height: 500px)'), seVe = k => a.paso === k || (!fijo && ancha.matches); // la misma medida que en css/cartel.css
  const alCambiarAncho = () => { if (vivo && p && seVe('diseno')) miniaturas(); };
  ancha.addEventListener('change', alCambiarAncho);
  let abierta = false; // las fotos del partido
  /** `otras`: rehacer también las miniaturas de los diseños. */
  function pintarPanel(otras = true) {
    if (!p) return;
    if (!fijo) $('.ct-que button').innerHTML = html`${contexto()}`;
    const minis = new Map([...el.querySelectorAll('[data-diseno]')].map(b => [b.dataset.diseno, b.querySelector('canvas')]));
    $('.ct-panel').innerHTML = html`${panel()}`;
    for (const b of el.querySelectorAll('[data-diseno]')) if (minis.get(b.dataset.diseno)) b.firstElementChild.append(minis.get(b.dataset.diseno));
    if (otras) hechas = '';
    const suyos = D.gentePortada(a, gente), once = gente.filter(x => x.titular).map(x => x.jugador);
    if ($('[data-campo-persona=jugador]')) montarCampoPersona(el, 'jugador', { titulo: 'Jugador', pista: 'Elige uno', jugadores: suyos });
    repasar();
    if ($('[data-campo-persona=capitan]')) montarCampoPersona(el, 'capitan', { titulo: 'Capitán', pista: 'Sin capitán', opcional: true, jugadores: once });
  }
  const conSuFondo = f => f.entera || (f.fondo ?? !(plantillas.get(diseno())?.grupos ?? true));
  /** Cómo sale una foto: 'recorta', 'entera' (fundida con el diseño) o 'fondo' (en los diseños que tienen sitio para ella). */
  const modoDe = f => { const pl = plantillas.get(diseno()); return !conSuFondo(f) ? 'recorta' : !f.entera && pl && escenaDe(pl) && !pl.profundo ? 'fondo' : 'entera'; };
  const ponerModo = (f, modo) => { const pl = plantillas.get(diseno()), grupos = pl?.grupos ?? true; Object.assign(f, { entera: modo === 'entera' && !!grupos, fondo: modo === 'fondo' || (modo === 'entera' && !grupos) }); };
  /** Lo que se ve u oculta según el diseño y las fotos, sin rehacer los mandos. */
  function repasar() {
    const pl = plantillas.get(diseno()), hay = !!a.fotos.length, suelta = a.fotos.some(f => f.de !== 'jugador'), sale = a.tipo === 'ONCE' ? gente.filter(x => x.titular || a.datos.suplentes) : a.tipo === 'CONVOCATORIA' ? gente : [];
    $('.ct-vista').classList.toggle('mueve', hay);
    $('[data-hacer=otra]').hidden = !(pl?.grupos && (a.fotos.length > 1 || colocaciones(pl, a.fotos.length).length > 1));
    const ids = new Set([...unaMas(), a.tipo === 'JUGADOR' ? a.jugador : '']), menor = sale.some(x => D.esMenor(x.jugador)) || estado.jugadores.some(j => ids.has(j.id) && D.esMenor(j)), nota = $('[data-menor]');
    nota.hidden = !menor && !suelta;
    nota.querySelector('span').textContent = menor ? T.menor : T.fotos;
    el.querySelectorAll('.ct-disenos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.diseno === diseno())));
  }
  function entero() {
    if (!T.pasos[a.paso] || (fijo && a.paso === 'cartel')) a.paso = fijo ? 'fotos' : 'cartel';
    el.dataset.paso = a.paso;
    el.innerHTML = p ? html`<div class="ct-mesa"><div class="ct-lado">
        ${!fijo && html`<div class="ct-que"><button type="button" data-ir="cartel" aria-label="Cambiar de cartel o de partido">${contexto()}</button><button type="button" class="ct-llevar" data-compartir aria-label="${botonTexto()}">${icono('compartir')}</button></div>`}
        <div class="ct-vista espera"><div class="cargando"><i></i><i></i><i></i></div><canvas role="img" hidden></canvas><p class="ct-trabajo" role="status" hidden></p></div>
        ${!fijo && html`<button type="button" class="boton principal ct-compartir" data-compartir>${icono('compartir')}<span>${botonTexto()}</span></button>`}
        <div class="ct-pasos">${segmentos('paso', Object.entries(T.pasos).filter(([k]) => !fijo || k !== 'cartel'), a.paso, 'Pasos')}</div></div>
        <div class="ct-panel"></div></div>`
      : html`<div class="ct-bloque">${losTipos()}</div><div class="vacio"><h2>Todavía no</h2><p>${T.sinPartido[a.tipo] ?? T.sinPartidos}</p></div>`;
    $('.ct-vista')?.append(barra.el);
    pintarPanel();
    if (p) pintar();
  }

  const avisadas = new Set();
  /** Las plantillas de esta clase, para saber cuáles valen con las fotos que hay. */
  async function leerPlantillas() {
    indice ??= await todos();
    const faltan = disenos().filter(([k]) => !plantillas.has(k));
    if (!faltan.length) return;
    await Promise.all(faltan.map(async ([k]) => { try { plantillas.set(k, await plantilla(k)); } catch (e) { console.error(e); indice = indice.filter(d => d.id !== k); } })); // uno con errores no estropea los demás
    if (vivo) pintarPanel();
  }
  // ---- La imagen ------------------------------------------------------------------------
  /** `rapida`: solo se ha movido la foto; valen los mismos datos y se dibuja con menos detalle. */
  async function pintar(rapida = false) {
    const mio = ++turno, vista = $('.ct-vista'), lienzo = $('.ct-vista canvas'), aviso = $('.ct-trabajo');
    // Recortar tarda unos segundos por foto: se dice por dónde va. Al subir una, la barra ya está en marcha.
    const tarda = rapida ? 0 : setTimeout(() => { if (mio === turno && !barra.activo && !vista.classList.contains('espera')) barra.empezar(pasosDe(a.fotos.filter(f => f.de !== 'jugador' && !f.lista && !conSuFondo(f)).map(f => f.clave), [], ['montar'])); }, 350);
    if (!rapida) aviso.hidden = true;
    try {
      let pl = leida;
      if (!rapida) {
        await leerPlantillas();
        if (!diseno()) { vista.classList.remove('espera'); vista.querySelector('.cargando')?.remove(); lienzo.hidden = true; aviso.textContent = T.sinDisenos; aviso.hidden = false; clearTimeout(tarda); return; }
        pl = await lista(diseno(), a);
        const nuevos = await D.reunir(a, p, gente, pl, 1000);
        if (mio !== turno || !vivo) return;
        barra.poner('montar', .3);
        datos = nuevos;
        a.fotos.forEach(f => { f.lista = true; });
        leida = pl;
        repasar();
        const falla = datos.fotos.find(f => f.falla && !avisadas.has(f.clave));
        if (falla) {
          avisadas.add(falla.clave);
          const f = a.fotos.find(x => x.clave === falla.clave);
          // Un estadio, una grada… Si el diseño tiene sitio de fondo, va ahí.
          if (f && f.de !== 'jugador') { const fondo = escenaDe(pl) && !a.fotos.some(x => x.fondo); ponerModo(f, fondo ? 'fondo' : 'entera'); mensaje(fondo ? T.deFondo : T.sinRecorte); pintarPanel(false); return pintar(); }
          mensaje(T.sinRecorte);
        }
      } else { await new Promise(requestAnimationFrame); if (mio !== turno || !datos) return; for (const d of [...datos.fotos, datos.foto].filter(Boolean)) { const f = a.fotos.find(x => x.clave === d.clave); if (f) Object.assign(d, { zoom: f.zoom, x: f.x, y: f.y }); } }
      const ancho = Math.min(1.1, Math.max(320, lienzo.clientWidth || 400) * Math.min(2.5, devicePixelRatio) / 1080);
      dibujar(pl, datos, a.formato, rapida ? ancho * .6 : ancho, lienzo);
      lienzo.hidden = false;
      lienzo.setAttribute('aria-label', D.textoAlternativo(a, p));
      vista.querySelector('.cargando')?.remove();
      vista.classList.remove('espera');
      if (!rapida && seVe('diseno')) miniaturas(); // si no se ven, no se hacen: con fotos grandes gastan mucha memoria
    } catch (e) {
      console.error(e);
      if (mio === turno && vivo) mensaje('No se ha podido crear la imagen. Comprueba tu conexión y prueba otra vez.', { error: true });
    } finally { clearTimeout(tarda); if (mio === turno && !rapida && !subiendo) barra.acabar(); }
  }
  /** Cada diseño, en pequeño y con lo que va a salir. De uno en uno, para no parar la pantalla. */
  async function miniaturas() {
    const clave = JSON.stringify([a, p.id], (k, v) => (k === 'disenos' || k === 'disenosGrupo' || k === 'paso' || k === 'modo' || k === 'img' || k === 'lista' ? undefined : v));
    if (clave === hechas) return;
    hechas = clave;
    await new Promise(si => setTimeout(si, 250));
    for (const [k] of valen()) {
      if (clave !== hechas || !vivo) return;
      if (!seVe('diseno') || subiendo) { hechas = ''; return; } // mientras se prepara una foto, todo para ella
      try {
        const pl = await lista(k, a), l = dibujar(pl, await D.reunir(a, p, gente, pl, 240), a.formato, .2), sitio = $(`[data-diseno="${k}"] span`);
        if (clave !== hechas || !sitio) return;
        sitio.replaceChildren(l);
      } catch (e) { console.error(e); }
      await new Promise(si => setTimeout(si, 30));
    }
  }
  let espera;
  const luego = (ms = 180) => { clearTimeout(espera); espera = setTimeout(pintar, ms); };
  const recordar = () => { try { localStorage.setItem(CLAVE, JSON.stringify({ tipo: fijo ? antes.tipo : a.tipo, formato: a.formato, disenos: a.disenos, escudoRival: a.escudoRival, logos: a.logos })); } catch { /* modo privado */ } };
  async function compartir() {
    clearTimeout(espera);
    const pl = await lista(diseno(), a), d = await D.reunir(a, p, gente, pl);
    const lienzo = dibujar(pl, d, a.formato, CARTEL.escala), blob = await new Promise(si => lienzo.toBlob(si, 'image/jpeg', CARTEL.calidad));
    lienzo.width = lienzo.height = 0; // libera memoria, que en el móvil es poca
    if (!blob) throw new Error('No se ha podido crear la imagen. Prueba otra vez.');
    return entregar(new File([blob], `${D.nombreFichero(a, p)}.jpg`, { type: 'image/jpeg' }));
  }

  // ---- Lo que se toca -------------------------------------------------------------------
  el.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    const { accion, valor } = b.dataset, marcar = () => b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (accion === 'tipo') { if (valor === a.tipo) return; ponerTipo(valor); recordar(); entero(); }
    else if (accion === 'paso') { ir(valor); alPrincipio(); }
    else if (accion === 'modo') { const f = a.fotos[sel]; if (!f || modoDe(f) === valor) return; ponerModo(f, valor); a.modo = valor; recolocar(false); pintarPanel(false); if (valor === 'recorta') { if (!buscada(f.clave)) barra.empezar(pasosDe([f.clave], [], ['montar'])); marca(true); await mirar([f]); pintarPanel(false); } if (vivo) await pintar(); quitarMarca(); }
    else if (accion === 'formato') { a.formato = valor; marcar(); recordar(); pintar(); }
    else if (accion === 'sitio') { a.suelta.posicion = valor || undefined; delete a.suelta.velo; marcar(); pintar(); }
    else if (accion === 'tono') { a.suelta.texto = valor || undefined; delete a.suelta.velo; marcar(); pintar(); }
    else if (accion === 'efecto') { a.efecto = valor; marcar(); pintar(); }
    else if (accion === 'escudo') { a.escudoRival = valor; marcar(); recordar(); pintar(); }
    else if (b.dataset.ir) { ir(b.dataset.ir); alPrincipio(); }
    else if (b.dataset.diseno) { elegidos()[a.tipo] = b.dataset.diseno; a.colocacion = 0; a.suelta = {}; recolocar(); recordar(); const y = scrollY, tira = b.parentElement.scrollLeft; pintarPanel(false); $('.ct-disenos').scrollLeft = tira; scrollTo(0, y); pintar(); }
    else if (b.dataset.foto) { sel = Number(b.dataset.foto); pintarPanel(false); }
    else if (b.dataset.sumar === 'jugador') { const ya = unaMas(); abrirPersonas({ titulo: 'Añadir jugador', soloJugadores: true, jugadores: estado.jugadores.filter(j => j.activo && j.foto_url && !ya.includes(j.id)), nadie: 'No quedan jugadores con foto.', alElegir: id => sumar([deJugador(id)]) }); }
    else if (b.dataset.sumar === 'partido') { abierta = !abierta; pintarPanel(false); }
    else if (b.dataset.elegir) { const url = b.dataset.elegir, i = a.fotos.findIndex(f => f.url === url); if (i < 0) sumar([{ de: 'partido', url, mini: b.dataset.mini, clave: url, zoom: 1, x: 0, y: 0 }]); else { a.fotos.splice(i, 1); cambian(); } }
    else if (b.dataset.hacer) hacer(b.dataset.hacer);
    else if (b.dataset.dato) { const k = b.dataset.dato; a.datos[k] = !a.datos[k]; b.setAttribute('aria-pressed', String(a.datos[k])); pintar(); }
    else if (b.dataset.logo) { const k = b.dataset.logo; a.logos[k] = !(a.logos[k] ?? CARTEL.logos[k].sale); b.setAttribute('aria-pressed', String(a.logos[k])); recordar(); pintar(); }
    else if ('compartir' in b.dataset) {
      if (b.getAttribute('aria-busy') === 'true') return;
      b.setAttribute('aria-busy', 'true');
      try { await compartir(); } catch (err) { console.error(err); mensaje(err.message, { error: true }); } finally { b.removeAttribute('aria-busy'); }
    }
  });
  /** Al cambiar de paso, el principio de sus mandos queda justo debajo de la imagen. */
  function alPrincipio() { const caja = el.closest('.hoja, dialog'), lado = $('.ct-lado'), panel = $('.ct-panel'); if (ancha.matches || caja) return; const sobra = lado.getBoundingClientRect().bottom - panel.getBoundingClientRect().top; if (sobra > 4) scrollBy(0, -sobra); }
  const quitarMarca = () => marca(false);
  addEventListener('pagehide', quitarMarca); // salir a mitad no es quedarse sin memoria
  /** Mira quién sale en unas fotos que se van a recortar: de eso depende el diseño. Devuelve lo visto. */
  async function mirar(nuevas) {
    const vistos = await Promise.all(nuevas.map(async f => {
      if (!a.fotos.includes(f)) return { nadie: true };
      try { return await (conSuFondo(f) ? localizar : buscar)(f.img ?? await cargar(f.url), f.clave); } catch (e) { console.error(e); return { nadie: true }; }
    }));
    nuevas.forEach((f, i) => { const s = vistos[i]; if (!s.nadie && !f.punto) Object.assign(f, { varias: s.cuantos > 1, grupo: !!s.grupo, duda: s.duda }); });
    return vistos;
  }
  function hacer(que) {
    const f = a.fotos[sel];
    if (que === 'protagonista') { a.fotos.splice(sel, 1); a.fotos.unshift(f); cambian(); }
    else if (que === 'quitar') { a.fotos.splice(sel, 1); cambian(sel); }
    else if (que === 'recortar') hacerRecorte(f);
    else if (que === 'recolocar') { recolocar(false); pintar(); }
    else if (que === 'otra') { // primero, las colocaciones de la plantilla; después, cambia quién va delante
      recolocar();
      a.colocacion++;
      if (a.colocacion >= colocaciones(leida, a.fotos.length).length) { a.colocacion = 0; a.fotos.push(a.fotos.shift()); sel = 0; pintarPanel(false); }
      pintar();
    }
  }
  el.addEventListener('input', e => {
    const { name, value } = e.target;
    if (['zoom', 'x', 'y'].includes(name)) { if (a.fotos[sel]) a.fotos[sel][name] = Number(value); pintar(true); return; }
    if (name === 'velo') a.suelta.velo = Number(value);
    else if (['titulo', 'frase', 'goleadores'].includes(name)) a[name] = value;
    else if (/^gol\d$/.test(name)) { a.marcador[name[3]] = e.target.value = value.replace(/\D/g, ''); if (a.marcador.every(n => n !== '') && !a.datos.resultado) { a.datos.resultado = true; $('[data-dato=resultado]')?.setAttribute('aria-pressed', 'true'); } }
    else return;
    luego();
  });
  el.addEventListener('change', async e => {
    const { name, value, files } = e.target;
    if (['zoom', 'x', 'y'].includes(name)) return pintar();
    if (name === 'partido') { ponerPartido(estado.partidos.find(x => x.id === value)); pintarPanel(); pintar(); }
    else if (name === 'jugador') { a.jugador = value; a.fotos = [estado.jugadores.find(j => j.id === value)?.foto_url && deJugador(value), ...a.fotos.slice(1).filter(f => f.id !== value)].filter(Boolean); cambian(); }
    else if (name === 'capitan') { a.capitan = value; pintar(); }
    else if (name === 'subida' && files.length) { const fs = [...files]; e.target.value = ''; subir(fs); }
  });
  /** Fotos del móvil o del ordenador: solo viven aquí, mientras la pantalla está abierta. */
  async function subir(ficheros) {
    const nuevas = [], fs = ficheros.slice(0, CARTEL.fotos), claves = fs.map(() => `movil-${++subidas}`);
    subiendo++;
    ir('fotos');
    const entera = a.modo === 'entera';
    barra.empezar(pasosDe(entera ? [] : claves, ['abrir'], ['montar']));
    try {
      for (const [i, fichero] of fs.entries()) {
        try {
          const o = await abrirImagen(fichero), img = reducir(o, o.naturalWidth, o.naturalHeight, CARTEL.fotoGrande);
          o.src = ''; // suelta la original cuanto antes
          nuevas.push({ de: 'movil', img, mini: reducir(img, img.width, img.height, 160).toDataURL('image/jpeg', .8), clave: claves[i], entera, zoom: 1, x: 0, y: 0 });
          if (nuevas.length === 1) barra.foto(reducir(img, img.width, img.height, 900)); // se ve la suya desde el primer momento
        } catch { mensaje('Alguna foto no se puede abrir. Prueba con otra en JPG o PNG.', { error: true }); }
      }
      if (!nuevas.length) return;
      barra.poner('abrir', 1);
      sumar(nuevas, false);
      // Antes de montar la imagen se mira quién sale: de eso depende el diseño, y así se hace una sola vez.
      marca(!entera);
      const vistos = await mirar(nuevas);
      if (!vivo) return;
      subiendo--;
      pintarPanel(false);
      await pintar();
      quitarMarca();
      subiendo++;
      // Un equipo entero ya sale puesto. Si son varias personas sueltas, o alguien que sale lejos, se pregunta quién.
      const [f] = nuevas, [s] = vistos;
      if (vivo && nuevas.length === 1 && a.fotos.includes(f) && !s.nadie && !s.grupo && !f.punto && !conSuFondo(f) && (s.cuantos > 1 || s.caja[2] * s.caja[3] <= .3)) hacerRecorte(f);
    } finally { subiendo--; quitarMarca(); if (!subiendo && !nuevas.length) { barra.acabar(false); } }
  }
  const hacerRecorte = f => abrirRecorte(f, r => { Object.assign(f, r, { grupo: r.punto === 'todos' }); avisadas.delete(f.clave); pintarPanel(false); pintar(); });
  // Con ratón, las fotos también se sueltan encima.
  for (const t of ['dragover', 'dragleave', 'drop']) el.addEventListener(t, e => {
    if (!e.dataTransfer?.types.includes('Files') || !p) return;
    e.preventDefault();
    el.classList.toggle('ct-encima', t === 'dragover');
    if (t === 'drop') { const fs = [...e.dataTransfer.files].filter(x => x.type.startsWith('image/')); if (fs.length) subir(fs); }
  });
  // Con ratón, la foto se mueve también arrastrándola. Con el dedo no: sobre la imagen se desliza la pantalla.
  let agarre = null;
  el.addEventListener('pointerdown', e => {
    if (!e.target.closest('.ct-vista.mueve canvas') || !e.isPrimary || e.pointerType === 'touch') return;
    const f = a.fotos[sel];
    agarre = { id: e.pointerId, x: e.clientX - f.x * escala(), y: e.clientY - f.y * escala() };
    e.target.setPointerCapture(e.pointerId);
  });
  const escala = () => $('.ct-vista canvas').clientWidth / 1080;
  el.addEventListener('pointermove', e => {
    if (agarre?.id !== e.pointerId) return;
    const f = a.fotos[sel];
    if (!f) return;
    f.x = Math.max(-600, Math.min(600, (e.clientX - agarre.x) / escala()));
    f.y = Math.max(-600, Math.min(600, (e.clientY - agarre.y) / escala()));
    ponerMandos();
    pintar(true);
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { if (agarre?.id === e.pointerId) { agarre = null; pintar(); } });

  /** Han cambiado los datos de la app (un resultado, unas fotos): se recoge sin perder lo que se estaba haciendo. */
  function alDia() {
    const nueva = JSON.stringify([D.partidosDe(a.tipo).map(x => [x.id, x.estado, x.goles_favor, x.goles_contra, x.fecha]), fotos().map(f => f.ruta)]);
    if (nueva === firma) return;
    const primera = !firma;
    firma = nueva;
    if (primera || el.contains(document.activeElement) && document.activeElement.matches('input, textarea, select')) return;
    if (!p) { ponerTipo(a.tipo); return entero(); }
    p = estado.partidos.find(x => x.id === p.id) ?? p;
    pintarPanel();
    pintar();
  }
  // Lo que necesita el recorte se va abriendo mientras se elige la foto: en Studio, al entrar; en Alineación, al ir a subirla.
  const adelantar = () => calentar().catch(() => {});
  el.addEventListener('pointerdown', e => { if (e.target.closest('.ct-soltar, .ct-otras')) adelantar(); });
  if (!fijo && !navigator.connection?.saveData) setTimeout(() => { if (vivo) adelantar(); }, 1200);
  olvidar();
  ponerTipo(fijo?.tipo ?? (CARTEL.tipos[antes.tipo] ? antes.tipo : tipos[0][0]));
  entero();
  if (!fijo) alDia();
  try { if (localStorage.getItem(MARCA)) { quitarMarca(); a.modo = 'entera'; mensaje(T.sinMemoria); } } catch { /* modo privado */ }
  return { el, compartir, alDia, cerrar() { vivo = false; turno++; quitarMarca(); removeEventListener('pagehide', quitarMarca); ancha.removeEventListener('change', alCambiarAncho); clearTimeout(espera); barra.cerrar(); soltar(); } };
}
export const botonTexto = () => (matchMedia('(pointer: coarse)').matches ? 'Compartir o guardar' : 'Descargar imagen');
