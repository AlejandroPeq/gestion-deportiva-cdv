// Cumpleaños: quién cumple hoy o pronto, la ventana para felicitarle (con globos y confeti),
// la tarjeta de Inicio, el aviso en la ficha y la fecha de nacimiento en tu cuenta.
//
// La fecha la pone el propio jugador desde su cuenta (con la llave de su móvil) o un gestor desde
// la ficha. Las felicitaciones y el aviso push son de la base de datos.
// Estilos en css/cumples.css. Clases con prefijo cumple-.
import { estado, persona, alCambiar, felicitarA, miNacimiento, rpc } from './datos.js';
import { html, icono, hoja, avatar, alias, aliasCorto, mensaje, diaISO, plural } from './ui.js';
import { miJugador, miPersona, unido, elegirJugador } from './identidad.js';
import { campoFecha, montarFechas } from './fecha.js';
import { escena, montarEscenas } from './escenas.js';
import { fluir } from './fluido.js';
import { tono as deMarca } from './marca.js';
import { REGALOS } from './config.js';

// Estilos: se piden al cargar este módulo (lo carga Inicio, que es lo primero que se ve).
if (!document.querySelector('link[data-cumples]')) {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/cumples.css' });
  l.dataset.cumples = '';
  document.head.append(l);
}

// ---- Fechas -----------------------------------------------------------------------------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const bisiesto = a => new Date(a, 1, 29).getMonth() === 1;
/** ¿Es su cumpleaños ese día? Quien nació un 29 de febrero lo celebra el 28 los años no bisiestos (igual que la base de datos). */
function cumpleEn(nacimiento, d) {
  if (!nacimiento || nacimiento.slice(0, 10) > diaISO(d)) return false;
  const [, m, n] = nacimiento.split('-').map(Number);
  if (m === d.getMonth() + 1 && n === d.getDate()) return true;
  return m === 2 && n === 29 && d.getMonth() === 1 && d.getDate() === 28 && !bisiesto(d.getFullYear());
}
const dentroDe = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
/** Días que faltan para su próximo cumpleaños: 0 si es hoy. */
function faltan(nacimiento) {
  for (let n = 0; n <= 366; n++) if (cumpleEn(nacimiento, dentroDe(n))) return n;
  return Infinity;
}
/** Los años que cumple (o ha cumplido) este año. */
const anos = j => new Date().getFullYear() - Number(j.fecha_nacimiento.slice(0, 4));
/** «14 de marzo». */
export const diaCumple = j => { const [, m, d] = j.fecha_nacimiento.split('-').map(Number); return `${d} de ${MESES[m - 1]}`; };

const conFecha = () => estado.jugadores.filter(j => j.activo && j.fecha_nacimiento);
/** Los que cumplen hoy, el de este móvil primero. */
const cumplenHoy = () => conFecha().filter(j => cumpleEn(j.fecha_nacimiento, new Date())).sort((a, b) => (b.id === miJugador()) - (a.id === miJugador()));
/** Próximos cumpleaños (sin los de hoy) en los `dias` siguientes: [{ j, n }]. */
const proximosCumples = (dias = 7) => conFecha().map(j => ({ j, n: faltan(j.fecha_nacimiento) })).filter(x => x.n > 0 && x.n <= dias).sort((a, b) => a.n - b.n);
export const esHoy = j => !!j?.activo && cumpleEn(j.fecha_nacimiento, new Date());
const cuando = n => (n === 1 ? 'Mañana' : `El ${DIAS[dentroDe(n).getDay()]}`);
/**
 * El cumpleaños de sus regalos (js/vistas/regalos.js): el de los días de REGALOS (js/config.js), como en la base de
 * datos; si no hay, el último que pasó. { anio, faltan (negativo si ya pasó), abierta (se pueden dejar) }.
 */
export function temporadaRegalos(j) {
  const nac = j?.fecha_nacimiento;
  if (!nac) return null;
  for (let n = -REGALOS.diasDespues; n <= REGALOS.diasAntes; n++) if (cumpleEn(nac, dentroDe(n))) return { anio: dentroDe(n).getFullYear(), faltan: n, abierta: true };
  for (let n = REGALOS.diasDespues + 1; n <= 366; n++) if (cumpleEn(nac, dentroDe(-n))) return { anio: dentroDe(-n).getFullYear(), faltan: -n, abierta: false };
  return null;
}

// ---- Felicitaciones ---------------------------------------------------------------------
/** Quién le ha felicitado este año, del primero al último: [{ id, p }]. Puede ser del cuerpo técnico. */
const felicitaciones = id => estado.felicitaciones.filter(f => f.jugador_id === id && f.anio === new Date().getFullYear())
  .sort((a, b) => (a.created_at < b.created_at ? -1 : 1)).map(f => { const de = f.de_jugador ?? `t${f.de_tecnico}`; return { id: de, p: persona(de) }; }).filter(x => x.p);
const yaFelicitado = id => !!miPersona() && felicitaciones(id).some(x => x.id === miPersona());

/** Felicita al que cumple en nombre de quien usa este móvil. Si no ha dicho quién es, se lo pregunta. */
async function felicitar(j) {
  let yo = miPersona();
  if (!yo || !unido()) yo = await elegirJugador({ texto: `Para felicitar a ${alias(j)}, di quién eres. Solo se elige una vez.` });
  if (!yo) return false;
  if (yo === j.id) throw new Error('Es tu cumpleaños: hoy te felicitan a ti.');
  await felicitarA(yo, j.id);
  return true;
}

/** «Le han felicitado Leo, Nico y 3 más». */
function quienes(j, propio) {
  const gente = felicitaciones(j.id), n = gente.length;
  if (!n) return propio ? 'Aún nadie te ha felicitado. Ya llegarán.' : `Nadie le ha felicitado todavía. ¡Sé el primero!`;
  const nombres = gente.slice(-2).reverse().map(x => (x.id === miPersona() ? 'tú' : aliasCorto(x.p)));
  const resto = n - nombres.length;
  const lista = resto > 0 ? `${nombres.join(', ')} y ${plural(resto, 'más', 'más')}` : nombres.join(' y ');
  return `${propio ? 'Te' : 'Le'} ${n === 1 ? 'ha' : 'han'} felicitado ${lista}`;
}
const caras = j => html`<span class="cumple-caras">${felicitaciones(j.id).slice(-6).reverse().map((x, i) => html`<span style="--i:${i}">${avatar(x.p)}</span>`)}</span>`;

// ---- Animaciones ------------------------------------------------------------------------
const AZUL = deMarca('#3d6bff'), CIELO = deMarca('#8fb4ff'), CLARO = deMarca('#dfe6ff'), NOCHE = deMarca('#1b2a6b');
const azar = (() => { let s = 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })(); // siempre el mismo dibujo
const n2 = v => Math.round(v * 10) / 10;

/** Globos que suben y confeti que cae, en bucle. Solo con los azules y blancos de la app. */
function fiesta(alto = 210) {
  const colores = [AZUL, CIELO, '#fff', CLARO, AZUL, NOCHE, CIELO];
  const globos = colores.map((c, i) => {
    const x = 22 + i * 46 + azar() * 18, d = 8 + azar() * 4, r = 14 + azar() * 6, empieza = -azar() * d;
    return `<g><animateTransform attributeName="transform" type="translate" dur="${n2(d)}s" begin="${n2(empieza)}s" repeatCount="indefinite" values="${n2(x)} ${alto + 40};${n2(x + 14 - azar() * 28)} -70"/>
      <g><animateTransform attributeName="transform" type="rotate" dur="${n2(d / 3)}s" repeatCount="indefinite" values="-7;7;-7" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>
      <path d="M0 ${n2(r * 1.2)}q-4 10 2 18t-1 22" fill="none" stroke="${CLARO}" stroke-opacity=".5" stroke-width="1.2"/>
      <path d="M-3 ${n2(r * 1.2 + 4)}h6l-3-5z" style="fill:${c}"/>
      <ellipse rx="${n2(r)}" ry="${n2(r * 1.2)}" style="fill:${c}"/>
      <ellipse cx="${n2(-r * .38)}" cy="${n2(-r * .45)}" rx="${n2(r * .22)}" ry="${n2(r * .36)}" fill="#fff" fill-opacity=".45" transform="rotate(25 ${n2(-r * .38)} ${n2(-r * .45)})"/></g></g>`;
  }).join('');
  const papelitos = Array.from({ length: 34 }, (_, i) => {
    const x = azar() * 320, d = 3.5 + azar() * 3.5, c = [AZUL, CIELO, '#fff', CLARO][i % 4], giro = (azar() > .5 ? 1 : -1) * 360;
    const forma = i % 3 ? `<rect x="-3" y="-1.6" width="6" height="3.2" rx="1" style="fill:${c}"/>` : `<circle r="2.2" style="fill:${c}"/>`;
    return `<g><animateTransform attributeName="transform" type="translate" dur="${n2(d)}s" begin="${n2(-azar() * d)}s" repeatCount="indefinite" values="${n2(x)} -10;${n2(x + 30 - azar() * 60)} ${alto + 10}"/>
      <g><animateTransform attributeName="transform" type="rotate" dur="${n2(d / 2)}s" repeatCount="indefinite" values="0;${giro}"/>${forma}</g></g>`;
  }).join('');
  return escena(`<g opacity=".9">${papelitos}</g>${globos}`, { texto: 'Globos y confeti', alto, fondo: 'transparent', foto: 2 });
}

/** Tarta de dos pisos con las velas encendidas (en tu cuenta, al poner la fecha). */
function tarta() {
  const goteo = (x, y, w, c) => `<path d="M${x} ${y}h${w}v8${Array.from({ length: 6 }, (_, k) => { const a = w / 6; return `q${n2(-a / 4)} ${k % 2 ? 9 : 15} ${n2(-a / 2)} 0t${n2(-a / 2)} 0`; }).join('')}z" fill="${c}"/>`;
  const velas = [-30, -10, 10, 30].map((x, i) => `<g transform="translate(${160 + x} 60)">
    <rect x="-3" y="0" width="6" height="22" rx="3" fill="${i % 2 ? CIELO : '#fff'}"/><path d="M-3 6l6-3M-3 13l6-3M-3 20l6-3" stroke="${i % 2 ? '#fff' : CIELO}" stroke-width="1.5"/>
    <circle cy="-9" r="12" fill="${CIELO}" fill-opacity=".22"><animate attributeName="r" dur="${n2(1.1 + i * .15)}s" repeatCount="indefinite" values="9;13;9"/></circle>
    <g transform="translate(0 -3)"><g><animateTransform attributeName="transform" type="scale" dur="${n2(.45 + i * .06)}s" repeatCount="indefinite" values="1 1;.86 1.14;1 1"/>
      <path d="M0 -15c5 6 6 10 0 14-6-4-5-8 0-14z" fill="#fff"/><path d="M0 -8c2 3 2.5 5 0 7-2.5-2-2-4 0-7z" fill="${CIELO}"/></g></g></g>`).join('');
  const brillos = Array.from({ length: 10 }, () => {
    const x = 30 + azar() * 260, y = 10 + azar() * 80, r = 3 + azar() * 4, d = 1.6 + azar() * 1.6;
    return `<path d="M${n2(x)} ${n2(y - r)}Q${n2(x)} ${n2(y)} ${n2(x + r)} ${n2(y)}Q${n2(x)} ${n2(y)} ${n2(x)} ${n2(y + r)}Q${n2(x)} ${n2(y)} ${n2(x - r)} ${n2(y)}Q${n2(x)} ${n2(y)} ${n2(x)} ${n2(y - r)}z" fill="${CLARO}" opacity="0"><animate attributeName="opacity" dur="${n2(d)}s" begin="${n2(-azar() * d)}s" repeatCount="indefinite" values="0;1;0"/></path>`;
  }).join('');
  return escena(`${brillos}
    <ellipse cx="160" cy="166" rx="112" ry="8" fill="#000" fill-opacity=".35"/>
    <rect x="56" y="118" width="208" height="46" rx="14" fill="${NOCHE}"/>
    ${goteo(56, 118, 208, AZUL)}
    <rect x="56" y="150" width="208" height="5" fill="#fff" fill-opacity=".12"/>
    <rect x="92" y="82" width="136" height="40" rx="13" fill="${AZUL}"/>
    ${goteo(92, 82, 136, '#fff')}
    <circle cx="112" cy="108" r="3" fill="${CIELO}"/><circle cx="140" cy="112" r="3" fill="${CIELO}"/><circle cx="180" cy="112" r="3" fill="${CIELO}"/><circle cx="208" cy="108" r="3" fill="${CIELO}"/>
    ${velas}`, { texto: 'Una tarta con las velas encendidas', alto: 176, fondo: 'transparent', foto: .4 });
}

/** Confeti que sale disparado desde un elemento (el botón que se ha tocado). */
export function confeti(desde, { cuantos = 150 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'cumple-confeti';
  // Como «popover» va por encima de todo, también de la ventana abierta y de su fondo oscuro.
  lienzo.popover = 'manual';
  document.body.append(lienzo);
  try { lienzo.showPopover(); } catch { (document.querySelector('dialog[open]') ?? document.body).append(lienzo); }
  const ppp = Math.min(2, devicePixelRatio || 1), ancho = innerWidth, alto = innerHeight;
  Object.assign(lienzo, { width: ancho * ppp, height: alto * ppp });
  const g = lienzo.getContext('2d');
  g.scale(ppp, ppp);
  const r = desde?.getBoundingClientRect?.() ?? { left: ancho / 2, top: alto / 2, width: 0, height: 0 };
  const colores = [AZUL, CIELO, '#ffffff', CLARO, NOCHE];
  const piezas = Array.from({ length: cuantos }, () => {
    const a = -Math.PI / 2 + (Math.random() - .5) * 1.9, v = 7 + Math.random() * 11;
    return { x: r.left + r.width / 2 + (Math.random() - .5) * r.width * .6, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      giro: Math.random() * 6, vg: (Math.random() - .5) * .5, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, c: colores[Math.floor(Math.random() * colores.length)], redondo: Math.random() < .3 };
  });
  const inicio = performance.now();
  const paso = t => {
    const s = (t - inicio) / 1000;
    g.clearRect(0, 0, ancho, alto);
    g.globalAlpha = Math.max(0, Math.min(1, (2.8 - s) / .6));
    for (const p of piezas) {
      p.vx *= .985; p.vy = p.vy * .985 + .32; p.x += p.vx; p.y += p.vy; p.giro += p.vg;
      g.save(); g.translate(p.x, p.y); g.rotate(p.giro); g.scale(1, Math.cos(p.giro * 2.3)); g.fillStyle = p.c;
      if (p.redondo) { g.beginPath(); g.arc(0, 0, p.h * .7, 0, 7); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.restore();
    }
    if (s < 2.8) requestAnimationFrame(paso); else lienzo.remove();
  };
  requestAnimationFrame(paso);
}

// ---- Ventana ----------------------------------------------------------------------------
/** La ventana del cumpleaños de `j`: globos, su foto, los años y quién le ha felicitado. */
function ventanaCumple(j) {
  const propio = j.id === miJugador();
  const ya = () => yaFelicitado(j.id);
  const boton = () => (propio ? '¡Gracias!' : ya() ? 'Entendido' : `Felicitar a ${aliasCorto(j)}`);
  const pie = () => html`${caras(j)}<span>${quienes(j, propio)}</span>`;
  let hecho = false;
  const d = hoja({
    titulo: propio ? `¡Feliz cumpleaños, ${aliasCorto(j)}!` : `¡Hoy es el cumple de ${aliasCorto(j)}!`,
    boton: boton(),
    extra: !propio && !ya() && html`<button type="button" class="boton" data-cerrar>Luego</button>`,
    cuerpo: html`<div class="cumple-cuerpo">
      <p class="cumple-anos"><b>${anos(j)}</b><span>años</span></p>
      <p class="cumple-texto">${propio ? 'Todo el equipo te desea un gran día. ¡A celebrarlo!' : `Hoy cumple ${alias(j)}. Felicítale y le saldrá tu cara en su cumpleaños.`}</p>
      <p class="cumple-felicitan" data-felicitan>${pie()}</p>
      <a class="cumple-regalos" href="#/regalos/${j.id}" data-cerrar><span class="cumple-regalos-icono">${icono('regalo')}</span>
        <span><b>${propio ? 'Abre tus regalos' : 'Déjale un regalo'}</b><small data-regalos>${propio ? 'Tus compañeros te los dejan en tu campo' : 'Con un mensaje, en el sitio de su campo que quieras'}</small></span>${icono('siguiente')}</a>
    </div>`,
    alMontar() {
      if (propio) setTimeout(() => confeti(d.querySelector('.cumple-foto'), { cuantos: 180 }), 450);
      // Cuántos regalos hay ya en su campo. Si la base de datos aún no los tiene, se queda el texto de antes.
      rpc('campo_regalos', { p_cumple: j.id, p_anio: temporadaRegalos(j)?.anio ?? new Date().getFullYear() }).then(l => {
        const n = l?.length ?? 0, sin = l?.filter(r => !r.abierto_at).length ?? 0;
        if (!n) return;
        d.querySelector('[data-regalos]').textContent = propio ? (sin ? `${plural(sin, 'regalo te espera', 'regalos te esperan')}` : '¡Los has abierto todos!')
          : `${plural(n, 'regalo')} en su campo. ¡Deja el tuyo!`;
      }).catch(() => {});
    },
    async alEnviar() {
      if (propio || hecho || ya()) return;
      if (!await felicitar(j)) throw new Error('Para felicitarle, di quién eres.');
      hecho = true;
      const b = d.querySelector('[data-enviar]');
      confeti(b);
      d.querySelector('[data-felicitan]').innerHTML = pie().toString();
      d.querySelector('[data-felicitan] .cumple-caras > :first-child')?.classList.add('nueva');
      b.textContent = '¡Felicitado!';
      d.querySelector('footer [data-cerrar]')?.remove();
      await new Promise(r => setTimeout(r, 1900)); // que se vea la fiesta antes de cerrar
      mensaje(`Has felicitado a ${alias(j)}`);
    },
  });
  d.classList.add('novedades', 'cumple');
  const cab = d.querySelector('header');
  cab.insertAdjacentHTML('afterbegin', html`<span class="luz" data-fluido></span><span class="cumple-fiesta">${fiesta()}</span>
    <span class="cumple-foto">${avatar(j)}<span class="cumple-insignia">${icono('tarta')}</span></span>`.toString());
  fluir(cab.querySelector('.luz'));
  cab.querySelector('.escena-svg')?.setAttribute('preserveAspectRatio', 'xMidYMid slice'); // llena la cabecera, sea del ancho que sea
  montarEscenas(cab);
  d.addEventListener('close', () => fluir(document.querySelector('#vista [data-fluido]')));
  return d;
}

/** Abre las ventanas de los que cumplen hoy, una detrás de otra. `primero`: id por el que empezar. */
function verCumples(primero) {
  const lista = cumplenHoy().sort((a, b) => (b.id === primero) - (a.id === primero));
  const siguiente = () => { const j = lista.shift(); if (j) ventanaCumple(j).addEventListener('close', () => setTimeout(siguiente, 350)); };
  siguiente();
}

// Al abrir la app el día de un cumpleaños, la ventana sale sola una vez por móvil y persona.
const VISTOS = 'cdv:cumples';
const leerVistos = () => { try { const v = JSON.parse(localStorage.getItem(VISTOS)); return v?.dia === diaISO() ? v.ids : []; } catch { return []; } };
const anotarVisto = id => { try { localStorage.setItem(VISTOS, JSON.stringify({ dia: diaISO(), ids: [...leerVistos(), id] })); } catch { /* modo privado */ } };
let esperando = false;
function mirar() {
  if (esperando || !estado.cargado) return;
  const j = cumplenHoy().find(x => !leerVistos().includes(x.id));
  if (!j) return;
  // Sin molestar: ni sobre la portada, ni con otra ventana abierta, ni en un entreno en directo.
  if (document.hidden || document.querySelector('dialog[open]') || !/^#\/\w/.test(location.hash) || /\/directo$/.test(location.hash)) {
    esperando = true;
    setTimeout(() => { esperando = false; mirar(); }, 2000);
    return;
  }
  anotarVisto(j.id);
  ventanaCumple(j).addEventListener('close', () => setTimeout(mirar, 600));
}
/** Arranca el aviso dentro de la app (lo llama app.js). */
export function vigilarCumples() {
  setTimeout(() => { alCambiar(mirar); addEventListener('hashchange', mirar); document.addEventListener('visibilitychange', mirar); mirar(); }, 2600);
}

// ---- Tarjeta de Inicio y ficha ----------------------------------------------------------
/** Hoy: tarjeta de fiesta para felicitar. Si no, el próximo cumpleaños de la semana. */
export function tarjetaCumple() {
  const hoy = cumplenHoy();
  if (hoy.length) {
    const j = hoy[0], propio = j.id === miJugador(), ya = yaFelicitado(j.id);
    const nombres = hoy.map(x => (x.id === miJugador() ? 'Tú' : alias(x)));
    return html`<button type="button" class="pieza ancha cumple-hoy" data-accion="ver-cumple" data-id="${j.id}">
      <span class="cumple-chispas" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => html`<i style="--i:${i}"></i>`)}</span>
      <span class="cumple-hoy-caras">${hoy.slice(0, 3).map(x => avatar(x))}</span>
      <span class="cumple-hoy-texto"><span class="pieza-titulo">${propio ? '¡Feliz cumpleaños!' : 'Hoy es su cumpleaños'}</span>
        <strong>${nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : nombres[0]}</strong>
        <small>${hoy.length > 1 ? `${hoy.length} cumpleaños hoy` : quienes(j, propio)}</small></span>
      <b class="cumple-cta">${propio ? 'Ver' : ya ? html`${icono('hecho')}Hecho` : 'Felicitar'}</b></button>`;
  }
  const p = proximosCumples(7)[0];
  if (!p) return '';
  return html`<a class="pieza ancha cumple-pronto" href="#/regalos/${p.j.id}">${avatar(p.j)}
    <span><span class="pieza-titulo">Próximo cumpleaños</span><strong>${p.j.id === miJugador() ? 'El tuyo' : alias(p.j)}</strong><small>${cuando(p.n)}, ${diaCumple(p.j)} · cumple ${anos(p.j) + (dentroDe(p.n).getFullYear() > new Date().getFullYear() ? 1 : 0)}</small></span>
    <span class="cumple-pronto-icono">${icono('regalo')}</span></a>`;
}

/** En la ficha del jugador, el día de su cumpleaños. */
export function avisoFicha(j) {
  const t = temporadaRegalos(j), propio = j?.id === miJugador();
  // La semana de su cumpleaños (o si es el tuyo y fue hace poco), el acceso a su campo de regalos.
  const regalos = t && (t.abierta || (propio && t.faltan >= -30)) && html`<a class="cumple-ficha-regalos" href="#/regalos/${j.id}">${icono('regalo')}
    <span><strong>${propio ? 'Tu campo de regalos' : 'Su campo de regalos'}</strong><small>${propio ? (t.faltan > 0 ? 'Se abren el día de tu cumple' : 'Ábrelos cuando quieras')
      : t.faltan > 0 ? `Cumple ${cuando(t.faltan).toLowerCase()}. Déjale un regalo con un mensaje` : 'Déjale un regalo con un mensaje'}</small></span>${icono('siguiente')}</a>`;
  if (!esHoy(j)) return regalos || '';
  return html`${aviso(j)}${regalos}`;
}
function aviso(j) {
  const propio = j.id === miJugador();
  return html`<button type="button" class="cumple-ficha" data-accion="ver-cumple" data-id="${j.id}">
    <span class="cumple-chispas" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => html`<i style="--i:${i}"></i>`)}</span>
    <span class="cumple-ficha-icono">${icono('tarta')}</span>
    <span><strong>${propio ? '¡Feliz cumpleaños!' : `¡Hoy cumple ${anos(j)} años!`}</strong><small>${quienes(j, propio)}</small></span>
    ${!propio && html`<b class="cumple-cta">${yaFelicitado(j.id) ? icono('hecho') : 'Felicitar'}</b>`}</button>`;
}

/** Para el `acciones` de las vistas que enseñan cumpleaños. */
export const accionesCumple = { 'ver-cumple'(b) { verCumples(b.dataset.id); } };

// ---- Tu cumpleaños, desde tu cuenta -------------------------------------------------------
/** La fila de tu cuenta: tu fecha o una invitación a ponerla. */
export const filaMiCumple = j => html`<button type="button" class="cumple-mio" data-mi-cumple>${icono('tarta')}
  <span><b>Tu cumpleaños</b><small>${j.fecha_nacimiento ? `${diaCumple(j)} · ${faltan(j.fecha_nacimiento) === 0 ? '¡es hoy!' : `faltan ${plural(faltan(j.fecha_nacimiento), 'día')}`}` : 'Añádelo y el equipo te felicitará'}</small></span>${icono(j.fecha_nacimiento ? 'candado' : 'editar')}</button>`;

const hace = anosAtras => { const d = new Date(); d.setFullYear(d.getFullYear() - anosAtras); return diaISO(d); };
/** Ventana para poner tu fecha de nacimiento. Una vez puesta solo la cambia un gestor, también en la base de datos: de ella depende quién puede chatear. */
export function formMiCumple(j) {
  if (j.fecha_nacimiento) {
    hoja({
      titulo: 'Tu cumpleaños', boton: 'Entendido', alEnviar() {},
      cuerpo: html`<div class="cumple-tarta">${tarta()}</div><p><strong>${diaCumple(j)} de ${j.fecha_nacimiento.slice(0, 4)}</strong></p>
        <p>Sale en tu ficha y, el día de tu cumple, al equipo le llega un aviso para felicitarte. Si está mal, pide a un gestor que la corrija.</p>`,
      alMontar(form) { montarEscenas(form); },
    });
    return;
  }
  hoja({
    titulo: 'Tu cumpleaños', boton: 'Guardar',
    cuerpo: html`<div class="cumple-tarta">${tarta()}</div>
      <p>Sale en tu ficha y, el día de tu cumple, al equipo le llega un aviso para felicitarte.</p>
      <p>Ponla bien: después solo la puede cambiar un gestor.</p>
      ${campoFecha({ nombre: 'fecha', etiqueta: 'Fecha de nacimiento', valor: '', min: '1940-01-01', max: hace(14) })}`,
    alMontar(form) {
      montarFechas(form);
      montarEscenas(form);
    },
    async alEnviar(d) {
      if (!d.get('fecha')) throw new Error('Elige el día en que naciste.');
      await miNacimiento(j.id, d.get('fecha'));
      mensaje('Cumpleaños guardado');
    },
  });
}
