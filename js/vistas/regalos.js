// El campo de regalos de un cumpleaños: cada compañero deja un regalo con un mensaje en el sitio del campo que
// quiera, y el que cumple los abre cuando quiera, desde ese día. Al final se puede guardar como imagen.
//
// Lo que hay en la base de datos solo se lee con campo_regalos(): quién lo dejó, qué había dentro y el mensaje no
// salen hasta que se abre (el mensaje, solo para quien cumple). Estilos en css/regalos.css, clases rg-.
import { jugador, persona, quienEs, rpc, rpcLlave, avisar } from '../datos.js';
import { html, icono, hoja, avatar, alias, aliasCorto, mensaje, vacio, entregar, plural, compartirTexto } from '../ui.js';
import { miPersona, unido, elegirJugador } from '../identidad.js';
import { volver } from './comunes.js';
import { temporadaRegalos, diaCumple, confeti } from '../cumples.js';
import { fondo } from '../entrenos/campo.js';
import { tono as deMarca } from '../marca.js';
import { CLUB, MARCA, REGALOS } from '../config.js';
import { fotoLista } from '../recortes.js';

if (!document.querySelector('link[data-regalos]')) {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/regalos.css' });
  l.dataset.regalos = '';
  document.head.append(l);
}

// ---- Dibujos ------------------------------------------------------------------------------
const AZUL = deMarca('#3d6bff'), CIELO = deMarca('#8fb4ff'), CLARO = deMarca('#dfe6ff'), NOCHE = deMarca('#1b2a6b');
const n1 = v => Math.round(v * 10) / 10;

/** Lo que puede haber dentro y los envoltorios: REGALOS en js/config.js. */
const CONTENIDOS = REGALOS.contenidos;
const nombreDe = c => CONTENIDOS[c]?.nombre ?? 'Regalo';
const fraseDe = c => CONTENIDOS[c]?.frase ?? 'algo especial';
/** Papel, lazo y adorno de cada envoltorio, con los azules de la marca. */
const ENVOLTORIOS = REGALOS.envoltorios.map(([, ...c]) => c.map(x => deMarca(x)));
const NOMBRE_ENVOLTORIO = REGALOS.envoltorios.map(([n]) => n);

/** Caja de regalo cerrada, centrada en 0,0, unas 20 unidades de ancho. La tapa va aparte para poder saltar. */
export function caja(e = 0) {
  const [papel, lazo, dibujo] = ENVOLTORIOS[e] ?? ENVOLTORIOS[0];
  const motivo = [
    '<circle cx="-4" cy="2" r=".9"/><circle cx="4.2" cy="5.5" r=".9"/><circle cx="-4.5" cy="7.5" r=".9"/><circle cx="4" cy="0" r=".7"/>',
    '<path d="M-7 .5l3-3M-7 5.5l8-8M-3 9.5l4-4M3 9.5l4-4M4 1.5l3-3" stroke-width="1" stroke="currentColor"/>',
    '<path d="M-4.5 1l.5 1.1 1.2.1-.9.8.3 1.2-1.1-.6-1.1.6.3-1.2-.9-.8 1.2-.1zM4.5 5l.5 1.1 1.2.1-.9.8.3 1.2-1.1-.6-1.1.6.3-1.2-.9-.8 1.2-.1z"/>',
    '<path d="M-7 3l2-1.5 2 1.5 2-1.5M2 7l2-1.5 2 1.5 1-.8" fill="none" stroke="currentColor" stroke-width=".8"/>',
  ][e % 4] ?? '';
  return `<ellipse cx="0" cy="10.6" rx="9" ry="1.6" fill="#000" fill-opacity=".35"/>
    <g class="rg-cuerpo"><rect x="-7.5" y="-3" width="15" height="13" rx="1.6" fill="${papel}"/>
    <g fill="${dibujo}" color="${dibujo}" opacity=".7">${motivo}</g>
    <rect x="-7.5" y="-3" width="15" height="2" fill="#000" fill-opacity=".14"/>
    <rect x="-1.4" y="-3" width="2.8" height="13" fill="${lazo}"/></g>
    <g class="rg-tapa"><rect x="-8.6" y="-6.6" width="17.2" height="4.2" rx="1.3" fill="${papel}"/>
    <rect x="-1.5" y="-6.6" width="3" height="4.2" fill="${lazo}"/>
    <path d="M0-6.4C-2-10.5-7-10.6-6.4-8.4-5.9-6.6-2.6-6.3 0-6.4zM0-6.4C2-10.5 7-10.6 6.4-8.4 5.9-6.6 2.6-6.3 0-6.4z" fill="${lazo}" stroke="#000" stroke-opacity=".12" stroke-width=".3"/>
    <circle cy="-6.5" r="1.3" fill="${lazo}" stroke="#000" stroke-opacity=".15" stroke-width=".3"/></g>`;
}

/** Lo que hay dentro, centrado en 0,0 y de unas 18 unidades. `dorsal`: el de la camiseta. */
export function objeto(c, dorsal = '') {
  c = CONTENIDOS[c]?.dibujo ?? c;
  const L = 'stroke-linecap="round" stroke-linejoin="round"';
  switch (c) {
    case 'balon': return `<circle r="8" fill="#fff" stroke="${NOCHE}" stroke-width=".8"/><path d="M0-3l2.9 2.1-1.1 3.4h-3.6l-1.1-3.4z" fill="${NOCHE}"/>
      <path d="M0-3V-8M2.9-.9l4.6-1.6M1.8 2.5l2.9 4.3M-1.8 2.5l-2.9 4.3M-2.9-.9l-4.6-1.6" stroke="${NOCHE}" stroke-width=".8"/>
      <path d="M-2.6-7.6l2.6 1.4 2.6-1.4M7.4 1.6l-1.4 2.7.9 2.5M-7.4 1.6l1.4 2.7-.9 2.5" fill="${NOCHE}" fill-opacity=".9"/><ellipse cx="-3" cy="-4.4" rx="2.4" ry="1.4" fill="#fff" fill-opacity=".5" transform="rotate(-30 -3 -4.4)"/>`;
    case 'botas': return `<path d="M-8 1.5c0-4 .6-7.5 1.6-9h5.2c.4 2.3 1.3 4 3.6 5l4.6 1.6c1.6.6 2.4 1.7 2.4 3.4v1.5H-8z" fill="${AZUL}" ${L}/>
      <path d="M-8 4h17.4v1.3c0 .9-.6 1.4-1.5 1.4H-6.6C-7.4 6.7-8 6-8 5z" fill="${NOCHE}"/>
      <path d="M-5.5 6.7v1.6M-1.5 6.7v1.6M3 6.7v1.6M7 6.7v1.6" stroke="${CLARO}" stroke-width="1.2" ${L}/>
      <path d="M-4.2-2.5l3.6-2.2M-3.6 0l4.4-2.6M-2.6 2.4l5-2.8" stroke="#fff" stroke-width=".9" ${L}/><path d="M-6.4-7.5h5.2" stroke="${CIELO}" stroke-width="1.2" ${L}/>`;
    case 'trofeo': return `<path d="M-5.5-8h11v4.5a5.5 5.5 0 0 1-11 0z" fill="${CLARO}"/><path d="M0-8h5.5v4.5A5.5 5.5 0 0 1 0 1.9z" fill="${CIELO}"/>
      <path d="M-5.5-6.5h-2.5c0 3.4 1.4 4.9 3.4 5M5.5-6.5h2.5c0 3.4-1.4 4.9-3.4 5" fill="none" stroke="${CLARO}" stroke-width="1.2" ${L}/>
      <path d="M-1.2 1.8h2.4l.6 3.2h-3.6z" fill="${CIELO}"/><rect x="-4.5" y="5" width="9" height="3.4" rx=".9" fill="${NOCHE}"/><rect x="-2.4" y="6" width="4.8" height="1.2" rx=".4" fill="${CIELO}"/>
      <path d="M-3.4-6.6c-.3 2.4.2 4.2 1.4 5.4" fill="none" stroke="#fff" stroke-width=".9" stroke-opacity=".8" ${L}/>`;
    case 'medalla': return `<path d="M-5-9l3.4 8h3.2L5-9H2L0-4.4-2-9z" fill="${AZUL}"/><path d="M-2-9l2 4.6L2-9" fill="${CIELO}"/>
      <circle cy="3.4" r="5.6" fill="${CLARO}" stroke="${CIELO}" stroke-width="1.1"/>
      <path d="M0 0l1 2.1 2.3.3-1.7 1.6.4 2.3L0 5.2l-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="${AZUL}"/>`;
    case 'corona': return `<path d="M-8-4l4.2 3.4L0-7l3.8 6.4L8-4 6.6 5H-6.6z" fill="${CLARO}" stroke="#fff" stroke-width=".6" ${L}/>
      <rect x="-6.8" y="5" width="13.6" height="3" rx=".8" fill="${CIELO}"/>
      <circle cx="-8" cy="-4.6" r="1.2" fill="#fff"/><circle cy="-7.6" r="1.3" fill="#fff"/><circle cx="8" cy="-4.6" r="1.2" fill="#fff"/>
      <circle cx="-3.4" cy="6.5" r=".9" fill="${NOCHE}"/><circle cy="6.5" r="1" fill="${AZUL}"/><circle cx="3.4" cy="6.5" r=".9" fill="${NOCHE}"/><path d="M0 0l1.6 2-1.6 2-1.6-2z" fill="${AZUL}"/>`;
    case 'camiseta': return `<path d="M-3.4-8.4L-9-5.4l2 4.6 2.2-1V8.4H4.8V-1.8l2.2 1 2-4.6-5.6-3c-.6 1.6-1.8 2.4-3.4 2.4s-2.8-.8-3.4-2.4z" fill="${AZUL}" ${L}/>
      <path d="M-3.4-8.4C-2.8-6.8-1.6-6 0-6s2.8-.8 3.4-2.4" fill="none" stroke="#fff" stroke-width=".9"/><path d="M-9-5.4l2 4.6M9-5.4l-2 4.6" stroke="${CIELO}" stroke-width="1.1"/>
      <text y="5.2" font-size="${String(dorsal).length > 1 ? 7 : 8}" font-weight="700" fill="#fff" font-family="Google Sans, system-ui, sans-serif" text-anchor="middle">${String(dorsal).replace(/\D/g, '').slice(0, 2)}</text>`;
    case 'tarta': return `<rect x="-7.5" y="-1" width="15" height="8.5" rx="1.8" fill="${NOCHE}"/><path d="M-7.5 0h15v2.2c-1.2 1.4-2.5 1.4-3.7 0-1.3 1.4-2.5 1.4-3.8 0-1.2 1.4-2.5 1.4-3.7 0-1.3 1.4-2.5 1.4-3.8 0z" fill="#fff"/>
      <rect x="-4.6" y="-5.4" width="9.2" height="5.2" rx="1.4" fill="${AZUL}"/><path d="M-4.6-4.6h9.2v1.4c-.8 1-1.5 1-2.3 0-.8 1-1.5 1-2.3 0-.8 1-1.5 1-2.3 0-.8 1-1.5 1-2.3 0z" fill="${CLARO}"/>
      <rect x="-.6" y="-9" width="1.2" height="3.8" rx=".5" fill="#fff"/><path d="M0-12.4c1.2 1.4 1.2 2.4 0 3.2-1.2-.8-1.2-1.8 0-3.2z" fill="${CIELO}"/>`;
    default: return `<path d="M0 8.4C-4.6 5-9 1.4-9-3.2c0-3 2.3-5.2 5-5.2 1.8 0 3.2.9 4 2.3.8-1.4 2.2-2.3 4-2.3 2.7 0 5 2.2 5 5.2C9 1.4 4.6 5 0 8.4z" fill="${CIELO}"/>
      <path d="M-5.6-5.6c-1.6.6-2.2 2.2-1.8 3.6" fill="none" stroke="#fff" stroke-width="1" stroke-opacity=".8" stroke-linecap="round"/>`;
  }
}
/** html`` escapa lo que se mete: los dibujos son nuestros y pasan tal cual. */
const crudo = s => html([s]);
const svg = (dentro, caja = '-11 -13 22 26', clase = '') => `<svg class="${clase}" viewBox="${caja}" aria-hidden="true">${dentro}</svg>`;

/** Campo entero con el escudo en blanco pintado en el círculo central. `escudo`: su dirección (o la imagen en datos). */
const ESCUDO = { ancho: 17, alto: 23.3 };
function cesped(escudo = REGALOS.escudo?.imagen) {
  return `${fondo({ campo: 'completo' })}${escudo ? `<image href="${esc(escudo)}" x="${50 - ESCUDO.ancho / 2}" y="${77 - ESCUDO.alto / 2}"
    width="${ESCUDO.ancho}" height="${ESCUDO.alto}" opacity="${REGALOS.escudo.opacidad ?? .5}" preserveAspectRatio="xMidYMid meet"/>` : ''}`;
}
/** El escudo metido en la imagen: un SVG pasado a imagen no puede cargar ficheros de fuera. */
async function escudoEnDatos() {
  const ruta = REGALOS.escudo?.imagen;
  if (!ruta) return null;
  try {
    const b = await (await fetch(ruta)).blob();
    return await new Promise(si => { const f = new FileReader(); f.onload = () => si(f.result); f.onerror = () => si(null); f.readAsDataURL(b); });
  } catch { return null; }
}
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ESC[c]);

// ---- Datos --------------------------------------------------------------------------------
let id = null, temp = null, lista = null, fallo = null, turno = 0, colocar = null, animar = true, nuevo = null;
/** Cuándo se pueden dejar, para los textos. */
const PLAZO = `Los regalos se dejan desde ${plural(REGALOS.diasAntes, 'día', 'días')} antes de su cumpleaños hasta ${plural(REGALOS.diasDespues, 'día', 'días')} después.`;
const yo = () => (miPersona() && unido() ? miPersona() : null);
/** Quién lo ha dejado: un jugador o alguien del cuerpo técnico. */
const deParteDe = r => persona(r.de_jugador ?? (r.de_tecnico != null ? `t${r.de_tecnico}` : null));
const esMio = () => yo() === id;
const anosQueCumple = j => temp.anio - Number(j.fecha_nacimiento.slice(0, 4));
/** Ya se pueden abrir: desde el día del cumpleaños. */
const seAbren = () => temp.faltan <= 0;

async function cargar() {
  const j = jugador(id), mio = ++turno;
  temp = j && temporadaRegalos(j);
  if (!temp) { lista = []; avisar(); return; }
  try {
    const r = yo() ? await rpcLlave('campo_regalos', { p_cumple: id, p_anio: temp.anio, ...quienEs(yo()) })
      : await rpc('campo_regalos', { p_cumple: id, p_anio: temp.anio });
    if (mio !== turno) return;
    lista = r ?? [];
    fallo = null;
  } catch (e) {
    if (mio !== turno) return;
    lista = [];
    fallo = e.codigo === 'PGRST202' ? 'El campo de regalos aún no está listo. Prueba más tarde.' : e.message;
  }
  avisar();
}
const mia = () => lista?.find(r => r.mio);

// ---- Dejar un regalo ----------------------------------------------------------------------
async function quienSoy(j) {
  if (yo()) return yo();
  const elegido = await elegirJugador({ texto: `Para dejarle un regalo a ${alias(j)}, di quién eres. Solo se elige una vez.` });
  if (elegido) await cargar();
  return elegido && unido() ? elegido : null;
}

function formRegalo(j, sitio) {
  const antes = mia();
  let e = antes?.envoltorio ?? Math.floor(Math.random() * ENVOLTORIOS.length), c = antes?.contenido ?? Object.keys(CONTENIDOS)[0];
  const previa = () => html`<span class="rg-previa-caja">${crudo(svg(caja(e)))}</span>
    <span class="rg-previa-dentro">${crudo(svg(objeto(c, j.dorsal ?? ''), '-10 -13 20 23'))}<small>Dentro: ${nombreDe(c).toLowerCase()}</small></span>`;
  const d = hoja({
    titulo: antes ? 'Tu regalo' : `Un regalo para ${aliasCorto(j)}`,
    boton: antes ? 'Guardar' : 'Dejarlo en el campo',
    extra: antes && html`<button type="button" class="boton discreto-peligro" data-quitar>Quitar</button>`,
    cuerpo: html`<div class="rg-previa" data-previa>${previa()}</div>
      <fieldset class="rg-elige rg-papeles"><legend>Envoltorio</legend>${ENVOLTORIOS.map((_, i) => html`<label>
        <input type="radio" name="envoltorio" value="${i}" ${i === e ? 'checked' : ''}><span>${crudo(svg(caja(i), '-10 -12 20 24'))}<small>${NOMBRE_ENVOLTORIO[i]}</small></span></label>`)}</fieldset>
      <fieldset class="rg-elige rg-dentro"><legend>¿Qué hay dentro?</legend>${Object.entries(CONTENIDOS).map(([k, { nombre: n }]) => html`<label>
        <input type="radio" name="contenido" value="${k}" ${k === c ? 'checked' : ''}><span>${crudo(svg(objeto(k, j.dorsal ?? ''), '-10 -13 20 23'))}<small>${n}</small></span></label>`)}</fieldset>
      <label class="campo rg-mensaje"><span>Tu mensaje</span><textarea name="mensaje" maxlength="${REGALOS.mensaje}" required placeholder="Lo leerá ${aliasCorto(j)} al abrirlo">${antes?.mensaje ?? ''}</textarea><small data-cuenta></small></label>
      <p class="rg-secreto">${icono('candado')}<span>Solo lo lee ${aliasCorto(j)}. Hasta que lo abra, nadie sabe qué hay dentro ni que es tuyo.</span></p>`,
    alMontar(form, { cerrar, fallo: error }) {
      const cuenta = () => { form.querySelector('[data-cuenta]').textContent = `${form.mensaje.value.length}/${REGALOS.mensaje}`; };
      cuenta();
      form.mensaje.addEventListener('input', cuenta);
      form.addEventListener('change', ev => {
        if (ev.target.name === 'envoltorio') e = Number(ev.target.value);
        else if (ev.target.name === 'contenido') c = ev.target.value;
        else return;
        const p = form.querySelector('[data-previa]');
        p.innerHTML = previa().toString();
        p.classList.remove('salta'); void p.offsetWidth; p.classList.add('salta');
      });
      form.querySelector('[data-quitar]')?.addEventListener('click', async ev => {
        ev.target.disabled = true;
        try { await rpcLlave('quitar_regalo', { ...quienEs(yo()), p_cumple: j.id }); cerrar(); mensaje('Regalo quitado'); await cargar(); }
        catch (err) { error(err.message); ev.target.disabled = false; }
      });
      if (!antes) setTimeout(() => form.mensaje.focus({ preventScroll: true }), 400);
    },
    async alEnviar(f) {
      const texto = String(f.get('mensaje') ?? '').trim();
      if (!texto) throw new Error('Escribe un mensaje.');
      const [x, y] = sitio ?? [antes.x, antes.y];
      const r = await rpcLlave('dejar_regalo', { ...quienEs(yo()), p_cumple: j.id, p_x: x, p_y: y, p_envoltorio: e, p_contenido: c, p_mensaje: texto });
      nuevo = r.id;
      lista = [...(lista ?? []).filter(x => x.id !== r.id), r];
      avisar();
      mensaje(antes ? 'Regalo cambiado' : `Regalo dejado en el campo de ${aliasCorto(j)}`);
    },
  });
  d.classList.add('rg-hoja');
  d.addEventListener('close', () => { colocar = null; avisar(); });
}

/** Cambia de sitio tu regalo, sin tocar lo demás. */
async function mover(j, [x, y]) {
  const r0 = mia();
  const r = await rpcLlave('dejar_regalo', { ...quienEs(yo()), p_cumple: j.id, p_x: x, p_y: y, p_envoltorio: r0.envoltorio, p_contenido: r0.contenido, p_mensaje: r0.mensaje });
  nuevo = r.id;
  lista = [...lista.filter(x => x.id !== r.id), r];
  colocar = null;
  avisar();
}

// ---- Abrir --------------------------------------------------------------------------------
function carta(r) {
  const de = deParteDe(r);
  return html`<div class="rg-carta">${avatar(de)}<div><small>${de ? `De ${alias(de)}` : 'De un compañero'}</small>
    <strong>Te ha regalado ${fraseDe(r.contenido)}</strong></div>
    <p>${r.mensaje ?? ''}</p></div>`;
}
const sinAbrir = () => (lista ?? []).filter(r => !r.abierto_at);

function abrir(r0) {
  const j = jugador(id), ya = !!r0.abierto_at;
  let r = r0;
  const d = hoja({
    titulo: ya ? `Regalo de ${aliasCorto(deParteDe(r0))}` : '¡Un regalo para ti!',
    boton: 'Cerrar', extra: html`<button type="button" class="boton" data-otro hidden>Abrir otro</button>`,
    cuerpo: html`<div class="rg-escenario ${ya && 'abierto ya'}" data-escenario>
        <span class="rg-rayos"></span>
        <span class="rg-dentro-grande" data-objeto>${crudo(svg(objeto(r0.contenido ?? 'balon', j.dorsal ?? ''), '-10 -13 20 23'))}</span>
        <span class="rg-caja-grande">${crudo(svg(caja(r0.envoltorio), '-11 -13 22 26'))}</span>
      </div><div data-carta>${ya ? carta(r0) : ''}</div>`,
    alEnviar() {},
  });
  d.classList.add('rg-hoja', 'rg-abre');
  const escenario = d.querySelector('[data-escenario]');
  const otro = d.querySelector('[data-otro]');
  const ofrecer = () => {
    const quedan = sinAbrir().filter(x => x.id !== r.id);
    otro.hidden = !quedan.length;
    otro.textContent = quedan.length === 1 ? 'Abrir el último' : `Abrir otro (${quedan.length})`;
    otro.onclick = () => { d.close(); setTimeout(() => abrir(quedan[0]), 300); };
  };
  if (ya) { ofrecer(); return; }
  escenario.classList.add('agita');
  const espera = new Promise(s => setTimeout(s, 1300));
  rpcLlave('abrir_regalo', { p_jugador: yo(), p_regalo: r0.id }).then(async abierto => {
    r = abierto;
    await espera;
    escenario.querySelector('[data-objeto]').innerHTML = svg(objeto(r.contenido, j.dorsal ?? ''), '-10 -13 20 23');
    escenario.classList.remove('agita');
    escenario.classList.add('abierto');
    lista = lista.map(x => (x.id === r.id ? { ...x, ...r } : x));
    setTimeout(() => confeti(escenario.querySelector('[data-objeto]'), { cuantos: 160 }), 350);
    setTimeout(() => {
      d.querySelector('[data-carta]').innerHTML = carta(r).toString();
      d.querySelector('h2').textContent = `Regalo de ${aliasCorto(deParteDe(r))}`;
      ofrecer();
    }, 900);
  }).catch(e => {
    escenario.classList.remove('agita');
    d.querySelector('[data-carta]').innerHTML = html`<p class="rg-error">${e.message}</p>`.toString();
  });
  d.addEventListener('close', () => { animar = false; avisar(); });
}

// ---- Imagen para guardar ------------------------------------------------------------------
const imagen = src => new Promise(si => {
  const i = new Image();
  i.crossOrigin = 'anonymous';
  i.onload = () => si(i);
  i.onerror = () => si(null);
  i.src = src;
});
function lineas(g, t, ancho) {
  const sal = [];
  for (const parrafo of String(t ?? '').split('\n')) {
    let linea = '';
    for (const p of parrafo.split(/\s+/).filter(Boolean)) {
      const prueba = linea ? `${linea} ${p}` : p;
      if (g.measureText(prueba).width > ancho && linea) { sal.push(linea); linea = p; } else linea = prueba;
    }
    if (linea) sal.push(linea);
  }
  return sal;
}
const iniciales = j => String(j?.nombre ?? '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
function redondo(g, img, j, x, y, r) {
  g.save();
  g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.fillStyle = '#fff'; g.fill();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.clip();
  if (img) {
    const s = Math.max(2 * r / img.width, 2 * r / img.height);
    g.fillStyle = '#fff'; g.fillRect(x - r, y - r, 2 * r, 2 * r); // sin su fondo, sobre blanco
    g.drawImage(img, x - img.width * s / 2, y - r, img.width * s, img.height * s);
  } else {
    g.fillStyle = NOCHE; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.fillStyle = '#fff'; g.font = `600 ${Math.round(r * .8)}px "Google Sans", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(iniciales(j), x, y + 2);
  }
  g.restore();
}

/** Dibuja el campo con los regalos abiertos y sus mensajes. Devuelve el fichero PNG. */
async function crearImagen(j) {
  const abiertos = lista.filter(r => r.abierto_at);
  await Promise.all([400, 500, 700].map(n => document.fonts.load(`${n} 30px "Google Sans"`).catch(() => null)));
  const A = 1080, M = 72, campoAncho = A - 2 * M, campoAlto = Math.round(campoAncho * 164 / 110);
  // El campo con los regalos, como SVG pasado a imagen.
  const dentro = lista.map(r => `<g transform="translate(${n1(r.x)} ${n1(r.y)}) scale(.5)">${r.abierto_at ? objeto(r.contenido, j.dorsal ?? '') : caja(r.envoltorio)}</g>`).join('');
  const campo = await imagen(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${campoAncho}" height="${campoAlto}" viewBox="-5 -5 110 164">${cesped(await escudoEnDatos())}${dentro}</svg>`)}`);
  const [escudo, foto, ...caras] = await Promise.all([imagen(MARCA.logo), j.foto_url ? fotoLista(j.foto_url).then(imagen) : null,
    ...abiertos.map(r => { const de = deParteDe(r); return de?.foto_url ? fotoLista(de.foto_url).then(imagen) : null; })]);
  // Alto de los mensajes, para saber el tamaño del lienzo.
  const medir = document.createElement('canvas').getContext('2d');
  medir.font = '400 34px "Google Sans", sans-serif';
  const textos = abiertos.map(r => lineas(medir, r.mensaje, A - 2 * M - 170));
  const altos = textos.map(t => 150 + t.length * 46);
  const cabeza = 330, alto = cabeza + campoAlto + 60 + altos.reduce((a, b) => a + b + 24, 0) + 140;
  const lienzo = Object.assign(document.createElement('canvas'), { width: A, height: alto });
  const g = lienzo.getContext('2d');
  const fondoG = g.createLinearGradient(0, 0, 0, alto);
  fondoG.addColorStop(0, '#16205a'); fondoG.addColorStop(.35, '#0b1030'); fondoG.addColorStop(1, '#060709');
  g.fillStyle = fondoG; g.fillRect(0, 0, A, alto);
  const luz = g.createRadialGradient(A / 2, -80, 40, A / 2, -80, 720);
  luz.addColorStop(0, 'rgba(61,107,255,.75)'); luz.addColorStop(1, 'rgba(61,107,255,0)');
  g.fillStyle = luz; g.fillRect(0, 0, A, 700);
  // Cabecera
  redondo(g, foto, j, M + 84, 150, 84);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  g.font = '700 66px "Google Sans", sans-serif';
  g.fillText(`¡${anosQueCumple(j)} años!`, M + 200, 130);
  g.font = '500 38px "Google Sans", sans-serif';
  g.fillText(`Los regalos de ${aliasCorto(j)}`, M + 200, 184);
  g.fillStyle = CLARO; g.font = '400 30px "Google Sans", sans-serif';
  g.fillText(`${diaCumple(j)} de ${temp.anio} · ${plural(lista.length, 'regalo')}`, M + 200, 230);
  // Campo
  g.save();
  g.beginPath(); g.roundRect(M, cabeza, campoAncho, campoAlto, 40); g.clip();
  if (campo) g.drawImage(campo, M, cabeza, campoAncho, campoAlto);
  g.restore();
  const enX = x => M + (x + 5) / 110 * campoAncho, enY = y => cabeza + (y + 5) / 164 * campoAlto;
  abiertos.forEach((r, i) => redondo(g, caras[i], deParteDe(r), enX(r.x) + 34, enY(r.y) + 30, 20));
  // Mensajes
  let y = cabeza + campoAlto + 60;
  abiertos.forEach((r, i) => {
    const de = deParteDe(r);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.roundRect(M, y, A - 2 * M, altos[i], 36); g.fill();
    redondo(g, caras[i], de, M + 70, y + 74, 40);
    g.fillStyle = '#fff'; g.font = '600 34px "Google Sans", sans-serif'; g.textAlign = 'left';
    g.fillText(de ? alias(de) : 'Un compañero', M + 140, y + 66);
    g.fillStyle = CIELO; g.font = '400 28px "Google Sans", sans-serif';
    g.fillText(fraseDe(r.contenido), M + 140, y + 104);
    g.fillStyle = '#f5f6f8'; g.font = '400 34px "Google Sans", sans-serif';
    textos[i].forEach((l, k) => g.fillText(l, M + 140, y + 160 + k * 46));
    y += altos[i] + 24;
  });
  // Pie
  if (escudo) g.drawImage(escudo, M, alto - 108, 52, 58);
  g.fillStyle = '#a3a9bf'; g.font = '500 28px "Google Sans", sans-serif';
  g.fillText(CLUB.nombre, M + 70, alto - 70);
  const blob = await new Promise(si => lienzo.toBlob(si, 'image/png'));
  if (!blob) throw new Error('No se ha podido dibujar la imagen.');
  return { blob, fichero: new File([blob], `Regalos de ${aliasCorto(j)} ${temp.anio}.png`.replace(/[\\/:*?"<>|]/g, ''), { type: 'image/png' }) };
}

async function guardarRecuerdo(j) {
  const { blob, fichero } = await crearImagen(j);
  const url = URL.createObjectURL(blob);
  hoja({
    titulo: 'Tu recuerdo', boton: matchMedia('(pointer: coarse)').matches ? 'Compartir o guardar' : 'Descargar imagen',
    cuerpo: html`<img class="rg-recuerdo" src="${url}" alt="El campo con tus regalos y sus mensajes"><p class="rg-nota">Una imagen con tu campo y todos los mensajes, para guardarla o compartirla.</p>`,
    alEnviar: () => entregar(fichero),
  }).addEventListener('close', () => URL.revokeObjectURL(url));
}

// ---- Pantalla -----------------------------------------------------------------------------
function regaloEnCampo(r, i, j) {
  const de = r.abierto_at && deParteDe(r);
  const quien = r.mio ? 'Tu regalo' : de ? `Regalo de ${alias(de)}` : 'Regalo sin abrir';
  return html`<button type="button" class="rg-regalo ${r.abierto_at ? 'abierto' : ''} ${r.mio && 'mio'} ${(animar || r.id === nuevo) && 'llega'} ${esMio() && !r.abierto_at && seAbren() && 'listo'}"
    style="--x:${n1((r.x + 5) / 1.1)};--y:${n1((r.y + 5) / 1.64)};--i:${i}" data-accion="regalo" data-id="${r.id}" aria-label="${quien}">
    ${crudo(r.abierto_at ? svg(objeto(r.contenido, j.dorsal ?? ''), '-10 -13 20 23') : svg(caja(r.envoltorio)))}
    ${de && html`<span class="rg-de">${avatar(de)}</span>`}${r.mio && !r.abierto_at && html`<span class="rg-tuyo">Tuyo</span>`}</button>`;
}

function estadoTexto() {
  const n = lista.length, abiertos = lista.filter(r => r.abierto_at).length;
  if (esMio()) {
    if (!n) return temp.abierta ? `Aquí te dejan regalos tus compañeros (tú no puedes dejarte uno). Tienen hasta ${plural(REGALOS.diasDespues, 'día', 'días')} después de tu cumple: invítales para que no se les pase.` : 'Este año no te dejaron regalos.';
    if (!seAbren()) return `${plural(n, 'regalo te espera', 'regalos te esperan')}. Se abren el día de tu cumple: ${temp.faltan === 1 ? 'mañana' : `faltan ${temp.faltan} días`}.`;
    return abiertos === n ? '¡Los has abierto todos! Guarda el recuerdo.' : `Toca un regalo para abrirlo. ${abiertos ? `Llevas ${abiertos} de ${n}.` : ''}`;
  }
  if (!temp.abierta) return n ? `${plural(n, 'regalo')} en su campo. ${PLAZO}` : PLAZO;
  if (colocar) return 'Toca el sitio del campo donde quieres dejarlo.';
  if (mia()) return mia().abierto_at ? `Ya ha abierto tu regalo. ${plural(n, 'regalo')} en su campo.` : 'Tu regalo está en el campo. Tócalo para cambiarlo.';
  return n ? `${plural(n, 'compañero le ha', 'compañeros le han')} dejado un regalo. ¡Deja el tuyo!` : '¡Sé el primero en dejarle un regalo!';
}

export default {
  seccion: 'inicio',
  titulo: () => { const j = jugador(id); return j ? `Regalos de ${aliasCorto(j)}` : 'Regalos'; },
  alEntrar([x]) { id = x; lista = null; fallo = null; colocar = null; animar = true; nuevo = null; cargar(); },
  desmontar() { turno++; colocar = null; },
  pintar() {
    const j = jugador(id), arriba = volver(`jugador/${id}`, 'Ficha');
    if (!j) return html`${arriba}${vacio('Jugador no encontrado', 'Puede que ya no esté en la plantilla.')}`;
    if (!j.fecha_nacimiento) return html`${arriba}${vacio('Sin cumpleaños', `${alias(j)} aún no ha puesto su fecha de nacimiento.`)}`;
    if (!lista) return html`${arriba}<div class="cargando"><i></i><i></i></div>`;
    const mio = esMio(), n = lista.length, abiertos = lista.filter(r => r.abierto_at).length;
    const puedeDejar = !mio && temp.abierta && (!mia() || !mia().abierto_at);
    return html`${arriba}
      <header class="rg-cabeza">
        <span class="rg-foto">${avatar(j)}<span>${icono('regalo')}</span></span>
        <div><small>${temp.faltan === 0 ? (mio ? '¡Hoy es tu cumple!' : '¡Hoy es su cumple!') : temp.faltan > 0 ? `${mio ? 'Tu cumple es' : 'Cumple'} ${temp.faltan === 1 ? 'mañana' : `en ${temp.faltan} días`}` : `${diaCumple(j)} de ${temp.anio}`}</small>
          <h1>${mio ? 'Tu campo de regalos' : `El campo de ${aliasCorto(j)}`}</h1></div>
      </header>
      <ul class="rg-marcador">
        <li><b>${n}</b><span>${n === 1 ? 'regalo' : 'regalos'}</span></li>
        <li><b>${abiertos}</b><span>${abiertos === 1 ? 'abierto' : 'abiertos'}</span></li>
        <li><b>${anosQueCumple(j)}</b><span>años</span></li>
      </ul>
      ${fallo && html`<p class="rg-error">${fallo}</p>`}
      <p class="rg-estado">${estadoTexto()}</p>
      <figure class="rg-campo ${colocar && 'colocando'}" data-campo>
        ${crudo(`<svg viewBox="-5 -5 110 164" aria-hidden="true">${cesped()}</svg>`)}
        ${lista.map((r, i) => regaloEnCampo(r, i, j))}
        ${colocar && html`<span class="rg-pista">${icono('regalo')}Toca donde quieras dejarlo</span>`}
      </figure>
      <div class="rg-acciones">
        ${puedeDejar && !mia() && !colocar && html`<button type="button" class="boton principal" data-accion="colocar">${icono('regalo')}Dejar un regalo</button>`}
        ${puedeDejar && mia() && !colocar && html`<button type="button" class="boton" data-accion="colocar">${icono('campo')}Cambiar de sitio</button>`}
        ${colocar && html`<button type="button" class="boton" data-accion="no-colocar">Cancelar</button>`}
        ${mio && seAbren() && sinAbrir().length > 0 && html`<button type="button" class="boton principal" data-accion="abrir-uno">${icono('regalo')}Abrir ${sinAbrir().length === n ? 'el primero' : 'el siguiente'}</button>`}
        ${mio && temp.abierta && html`<button type="button" class="boton ${!n && 'principal'}" data-accion="invitar">${icono('compartir')}Invitar al equipo</button>`}
        ${mio && abiertos > 0 && html`<button type="button" class="boton ${abiertos === n && 'principal'}" data-accion="recuerdo">${icono('descargar')}Guardar el recuerdo</button>`}
      </div>`;
  },
  montar(el) {
    const campo = el.querySelector('[data-campo]');
    if (animar && lista) setTimeout(() => { animar = false; }, 50);
    nuevo = null;
    if (!campo || !colocar) return;
    campo.addEventListener('click', async ev => {
      if (ev.target.closest('.rg-regalo')) return;
      const r = campo.getBoundingClientRect();
      const x = Math.min(96, Math.max(4, (ev.clientX - r.left) / r.width * 110 - 5));
      const y = Math.min(150, Math.max(4, (ev.clientY - r.top) / r.height * 164 - 5));
      const j = jugador(id);
      const fantasma = document.createElement('span');
      fantasma.className = 'rg-fantasma';
      fantasma.style.cssText = `--x:${n1((x + 5) / 1.1)};--y:${n1((y + 5) / 1.64)}`;
      fantasma.innerHTML = svg(caja(mia()?.envoltorio ?? 0));
      campo.append(fantasma);
      try {
        if (colocar === 'mover') await mover(j, [x, y]);
        else formRegalo(j, [x, y]);
      } catch (e) { fantasma.remove(); mensaje(e.message, { error: true }); }
    });
  },
  acciones: {
    async invitar() {
      const enlace = new URL(`#/regalos/${id}`, location.href.split('#')[0]).href;
      try { await compartirTexto(REGALOS.invitar.replace('{enlace}', enlace), REGALOS.invitarTitulo); } catch (e) { mensaje(e.message, { error: true }); }
    },
    async colocar() {
      const j = jugador(id);
      if (!await quienSoy(j)) return;
      if (yo() === id) { mensaje('Es tu cumpleaños: los regalos te los dejan los demás.'); return 'repintar'; }
      colocar = mia() ? 'mover' : 'nuevo';
      return 'repintar';
    },
    'no-colocar'() { colocar = null; return 'repintar'; },
    'abrir-uno'() { const r = sinAbrir()[0]; if (r) abrir(r); },
    async recuerdo() { await guardarRecuerdo(jugador(id)); },
    regalo(b) {
      const r = lista.find(x => x.id === b.dataset.id), j = jugador(id);
      if (!r) return;
      if (esMio()) {
        if (r.abierto_at || seAbren()) return abrir(r);
        b.classList.remove('sacude'); void b.offsetWidth; b.classList.add('sacude');
        mensaje(`Aún no: se abre el ${diaCumple(j)}.`);
        return;
      }
      if (r.mio && !r.abierto_at && temp.abierta) return formRegalo(j);
      b.classList.remove('sacude'); void b.offsetWidth; b.classList.add('sacude');
      const de = deParteDe(r);
      mensaje(r.abierto_at ? `${r.mio ? 'Tu regalo' : `El regalo de ${alias(de)}`}: ${fraseDe(r.contenido)}` : 'Sorpresa: hasta que lo abra, nadie sabe de quién es.');
    },
  },
};
