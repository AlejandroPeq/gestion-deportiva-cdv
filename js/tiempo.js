// El tiempo que hará en los partidos y en los entrenos, con los datos de Open-Meteo (sin clave).
//
// Dónde se mira, cuántos días y los avisos de lo que puede influir se cambian en js/config.js (SEDE y TIEMPO).
// Solo se pide si hay algo cerca que enseñar, una vez por hora como mucho, y se guarda en el móvil: sin
// conexión sigue saliendo la última. Si el servicio falla, la app no enseña nada y lo reintenta sola.
// Lo usan Inicio, el partido, la disponibilidad y los entrenos. Clases con prefijo cielo-, en css/app.css.
import { SEDE, TIEMPO } from './config.js';
import { avisar } from './datos.js';
import { html, icono, aFecha, dia, diaISO, hora } from './ui.js';
import { destino } from './vistas/comunes.js';

const GUARDADO = 'cdv:tiempo:v1';
const HORA = 36e5, DIA = 864e5;
const CADUCA = DIA;                   // una previsión más vieja ya no se enseña
const REINTENTOS = [15e3, 6e4, 3e5];  // tras un fallo, cuánto se espera cada vez

// Códigos del cielo (WMO), de menos a más: en un partido se enseña el peor. código: [icono de js/ui.js, texto]
const CIELOS = new Map([
  [0, ['sol', 'Despejado']], [1, ['sol', 'Casi despejado']], [2, ['claros', 'Nubes y claros']], [3, ['nubes', 'Nublado']],
  [45, ['niebla', 'Niebla']], [48, ['niebla', 'Niebla helada']],
  [51, ['llovizna', 'Llovizna']], [53, ['llovizna', 'Llovizna']], [55, ['llovizna', 'Llovizna intensa']],
  [80, ['llovizna', 'Chubascos débiles']], [61, ['llovizna', 'Lluvia débil']], [81, ['lluvia', 'Chubascos']], [63, ['lluvia', 'Lluvia']],
  [82, ['lluvia', 'Chubascos fuertes']], [65, ['lluvia', 'Lluvia fuerte']],
  [56, ['lluvia', 'Llovizna helada']], [57, ['lluvia', 'Llovizna helada']], [66, ['lluvia', 'Lluvia helada']], [67, ['lluvia', 'Lluvia helada']],
  [77, ['nieve', 'Nieve débil']], [71, ['nieve', 'Nieve débil']], [85, ['nieve', 'Chubascos de nieve']], [73, ['nieve', 'Nieve']], [86, ['nieve', 'Nevada fuerte']], [75, ['nieve', 'Nevada fuerte']],
  [95, ['tormenta', 'Tormenta']], [96, ['tormenta', 'Tormenta con granizo']], [97, ['tormenta', 'Tormenta fuerte']], [99, ['tormenta', 'Tormenta con granizo']],
]);
const PEOR = [...CIELOS.keys()];

// ---- Datos ---------------------------------------------------------------------------
// { '40.3777,-3.6598': { cuando, tramos: [{ t, grados, siente, viento, dia, lluvia, mm, rachas, cielo }] } }: un tramo por hora
let guardado = {};
try { guardado = JSON.parse(localStorage.getItem(GUARDADO)) ?? {}; } catch { /* ilegible: se vuelve a pedir */ }
const enCurso = new Set(), fallos = new Map(), usados = new Set();

const VARIABLES = ['temperature_2m', 'apparent_temperature', 'wind_speed_10m', 'is_day', 'precipitation_probability', 'precipitation', 'wind_gusts_10m', 'weather_code'];

/** La respuesta, en tramos de una hora. Open-Meteo da la lluvia y las rachas de la hora anterior: las de 12 a 13 vienen a las 13. */
function enTramos({ hourly: h }) {
  return h.time.slice(0, -1).map((t, i) => {
    const antes = h.weather_code[i], despues = h.weather_code[i + 1];
    return {
      t: t * 1000, grados: h.temperature_2m[i], siente: h.apparent_temperature[i], viento: h.wind_speed_10m[i], dia: h.is_day[i] === 1,
      lluvia: h.precipitation_probability[i + 1], mm: h.precipitation[i + 1], rachas: h.wind_gusts_10m[i + 1],
      cielo: despues > 50 || antes > 50 ? despues : antes,
    };
  }).filter(x => x.grados != null && CIELOS.has(x.cielo));
}

async function pedir(punto) {
  const [latitude, longitude] = punto.split(',');
  const url = `${TIEMPO.servicio}/v1/forecast?${new URLSearchParams({
    latitude, longitude, hourly: VARIABLES.join(','), forecast_days: TIEMPO.dias, timezone: 'auto', timeformat: 'unixtime',
  })}`;
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12_000) });
  if (!r.ok) throw new Error(`Open-Meteo: ${r.status}`);
  const tramos = enTramos(await r.json());
  if (!tramos.length) throw new Error('Open-Meteo: sin datos');
  return tramos;
}

/** Pide la previsión de un punto si hace falta. Se puede llamar en cada pintado. */
function cargar(punto) {
  usados.add(punto);
  const g = guardado[punto], f = fallos.get(punto);
  if (enCurso.has(punto) || (g && Date.now() - g.cuando < TIEMPO.refresco * 6e4) || (f && Date.now() < f.hasta)) return;
  enCurso.add(punto);
  pedir(punto).then(tramos => {
    fallos.delete(punto);
    // Los puntos que ya no se consultan se quitan de la copia.
    guardado = Object.fromEntries(Object.entries(guardado).filter(([, x]) => Date.now() - x.cuando < CADUCA));
    guardado[punto] = { cuando: Date.now(), tramos };
    try { localStorage.setItem(GUARDADO, JSON.stringify(guardado)); } catch { /* sin espacio: solo dura esta visita */ }
  }, e => {
    console.warn(e.message);
    const veces = (f?.veces ?? 0) + 1, espera = REINTENTOS[veces - 1];
    fallos.set(punto, { veces, hasta: Date.now() + (espera ?? 30 * 6e4) });
    if (espera) setTimeout(() => { if (!document.hidden) cargar(punto); }, espera + 50);
  }).finally(() => { enCurso.delete(punto); avisar(); });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) usados.forEach(cargar); });
addEventListener('online', () => { fallos.clear(); usados.forEach(cargar); });

// ---- Qué se mira de cada cosa -----------------------------------------------------------
const PUNTO = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;
const punto = texto => { const m = texto?.match(PUNTO); return m && `${Number(m[1]).toFixed(4)},${Number(m[2]).toFixed(4)}`; };
/** Dónde se mira el tiempo de un partido. Es el único sitio que lo decide. */
const puntoPartido = p => (TIEMPO.donde === 'CAMPO' && punto(destino(p).punto)) || punto(SEDE.punto);

/** Lo que necesita la previsión de un partido o de un entreno. null: ese no lleva. */
export const dePartido = p => p.estado === 'PROGRAMADO' && { fecha: p.fecha, minutos: TIEMPO.minutosPartido, punto: puntoPartido(p), clase: 'partido', cuando: 'Durante el partido' };
export const deEntreno = e => !e.cancelado && { fecha: e.fecha, minutos: e.duracion, punto: punto(SEDE.punto), clase: 'entreno', cuando: 'Durante el entreno' };

const max = (xs, k) => { const v = xs.map(x => x[k]).filter(x => x != null); return v.length ? Math.max(...v) : null; };

/**
 * La previsión de algo: { estado: 'lista', ... }, { estado: 'cargando' }, { estado: 'pronto', desde } si aún
 * queda lejos, o null si no hay nada que enseñar. Sin hora (00:00), mira las horas de TIEMPO.sinHora.
 */
function prevision(que) {
  if (!TIEMPO.activo || !que?.punto) return null;
  const f = aFecha(que.fecha), sinHora = hora(que.fecha) === '00:00';
  const a = h => new Date(f.getFullYear(), f.getMonth(), f.getDate(), h).getTime();
  const [ini, fin] = sinHora ? TIEMPO.sinHora.map(a) : [f.getTime(), f.getTime() + que.minutos * 6e4];
  if (fin < Date.now()) return null;
  const hoy = aFecha(diaISO()), faltan = Math.round((a(0) - hoy) / DIA);
  if (faltan >= TIEMPO.dias) return { estado: 'pronto', desde: diaISO(new Date(f.getFullYear(), f.getMonth(), f.getDate() - TIEMPO.dias + 1)) };
  cargar(que.punto);
  const g = guardado[que.punto];
  if (!g || Date.now() - g.cuando > CADUCA) return enCurso.has(que.punto) && !fallos.has(que.punto) ? { estado: 'cargando' } : null;
  const suyos = g.tramos.filter(x => x.t < fin && x.t + HORA > ini);
  if (!suyos.length) return null;
  const peor = suyos.reduce((p, x) => (PEOR.indexOf(x.cielo) > PEOR.indexOf(p.cielo) ? x : p));
  const grados = suyos.map(x => x.grados), sienten = suyos.map(x => x.siente ?? x.grados);
  const margen = sinHora ? 0 : TIEMPO.margen * HORA;
  const antes = g.tramos.filter(x => x.t < ini && x.t >= ini - 3 * HORA).reduce((t, x) => t + (x.mm ?? 0), 0);
  return {
    estado: 'lista', sinHora, cuando: sinHora ? 'A lo largo del día' : que.cuando,
    dibujo: dibujoDe({ ...peor, dia: sinHora || suyos[0].dia }), texto: CIELOS.get(peor.cielo)[1],
    grados: Math.round(suyos[0].grados), minima: Math.round(Math.min(...grados)), maxima: Math.round(Math.max(...grados)),
    siente: Math.round(sinHora ? Math.min(...sienten) : sienten[0]),
    lluvia: max(suyos, 'lluvia'), mm: suyos.reduce((t, x) => t + (x.mm ?? 0), 0),
    viento: Math.round(max(suyos, 'viento') ?? 0), rachas: Math.round(max(suyos, 'rachas') ?? 0),
    orientativa: ini - Date.now() > TIEMPO.fiable * DIA,
    // Hora a hora, con un margen alrededor; `dentro`: las del partido o el entreno.
    horas: g.tramos.filter(x => x.t < fin + margen && x.t + HORA > ini - margen).map(x => ({ ...x, dentro: !sinHora && x.t < fin && x.t + HORA > ini })),
    avisos: avisosDe(suyos, antes, que.clase, sinHora),
  };
}

/** Lo que puede influir en esas horas, según TIEMPO.avisos: [{ icono, titulo, texto, tarde }]. */
function avisosDe(tramos, antes, clase, sinHora) {
  const salen = new Map();
  for (const [clave, a] of Object.entries(TIEMPO.avisos)) {
    if (!a[clase] || a.salvo?.some(k => salen.has(k)) || (sinHora && a.dato === 'antes')) continue;
    const cumple = x => {
      if (a.cielo) return a.cielo.includes(CIELOS.get(x.cielo)[0]) && (a.cielo[0] !== 'sol' || x.dia);
      const v = a.dato === 'antes' ? antes : x[a.dato];
      return v != null && (a.desde == null || v >= a.desde) && (a.hasta == null || v <= a.hasta);
    };
    const primero = tramos.find(cumple);
    if (!primero) continue;
    const tarde = !!a.conHora && !sinHora && primero !== tramos[0];
    salen.set(clave, { icono: a.icono, texto: a[clase], tarde, titulo: tarde ? `${a.titulo} desde las ${hora(new Date(primero.t).toISOString())}` : a.titulo });
  }
  return [...salen.values()].slice(0, TIEMPO.avisosMax);
}

/** El icono de un tramo: los de cielo abierto cambian de noche. */
const dibujoDe = x => { const d = CIELOS.get(x.cielo)[0]; return x.dia ? d : { sol: 'luna', claros: 'claros-noche' }[d] ?? d; };

// ---- Piezas -----------------------------------------------------------------------------------
const temperatura = r => (r.sinHora && r.minima !== r.maxima ? html`${r.minima}°<i>/</i>${r.maxima}°` : html`${r.grados}°`);
const milimetros = mm => (mm < 10 ? mm.toFixed(1).replace('.', ',') : Math.round(mm));
const abiertas = new Set(); // las desplegadas siguen así al repintar, pero cada pantalla se abre con todo recogido
addEventListener('hashchange', () => abiertas.clear());

/** Lo que se ve al desplegar: lo que puede influir, cifras y hora a hora. */
function detalle(r) {
  const cifras = [
    r.lluvia != null && ['lluvia', `${r.lluvia}%`], r.mm >= .1 && ['agua', html`${milimetros(r.mm)}<i>mm</i>`],
    ['sensación', `${r.siente}°`], ['viento', html`${r.viento}<i>km/h</i>`], ['rachas', html`${r.rachas}<i>km/h</i>`],
  ].filter(Boolean);
  return html`${r.avisos.length > 0 && html`<ul class="cielo-avisos">${r.avisos.map(a => html`<li>${icono(a.icono)}<span><strong>${a.titulo}</strong><small>${a.texto}</small></span></li>`)}</ul>`}
    <dl class="cielo-datos">${cifras.map(([t, v]) => html`<div><dt>${t}</dt><dd>${v}</dd></div>`)}</dl>
    <ol class="cielo-horas" tabindex="0" aria-label="Hora a hora">${r.horas.map((x, i) => html`<li class="${x.dentro && 'dentro'}" style="--i:${Math.min(i, 7)}"><small>${hora(new Date(x.t).toISOString())}</small>${icono(dibujoDe(x))}<b>${Math.round(x.grados)}°</b>
      <span class="${(x.lluvia ?? 0) < 10 && 'seco'}" aria-label="${x.lluvia ?? 0}% de lluvia">${x.lluvia ?? 0}%</span><small aria-label="viento a ${Math.round(x.viento ?? 0)} kilómetros por hora">${Math.round(x.viento ?? 0)} km/h</small></li>`)}</ol>
    ${(r.orientativa || TIEMPO.cita) && html`<p class="cielo-pie">${r.orientativa && html`<span>Orientativa: se afina al acercarse el día</span>`}${TIEMPO.cita && html`<a href="${TIEMPO.fuente.web}" target="_blank" rel="noopener">${TIEMPO.fuente.nombre}</a>`}</p>`}`;
}

/** Plegada: el primer aviso que añada algo a lo que ya dicen el cielo y la lluvia. Si no hay, cuándo es. */
function enCorto({ avisos, dibujo, cuando, lluvia }) {
  const llueve = lluvia >= 10 && `${lluvia}% de lluvia`;
  const a = avisos.find(x => x.tarde || !(x.icono === dibujo || (x.icono === 'lluvia' && llueve)));
  return [a ? a.titulo : !llueve || !avisos.length ? cuando : '', llueve].filter(Boolean).join(' · ');
}

/** Previsión en una línea que se despliega. `clase`: 'suelta', con su propio fondo, fuera de un cartel. */
export function lineaTiempo(que, clase = '') {
  const r = prevision(que);
  if (!r) return '';
  if (r.estado === 'cargando') return html`<div class="cielo ${clase} cargando-cielo" aria-hidden="true"></div>`;
  if (r.estado === 'pronto') return html`<div class="cielo ${clase}"><div class="cielo-boton">${icono('claros')}<span><strong>El tiempo</strong><small>Previsión a partir del ${dia(r.desde)}</small></span></div></div>`;
  const clave = `${que.punto}|${que.fecha}|${que.cuando}`, abierta = abiertas.has(clave);
  return html`<section class="cielo ${clase} ${abierta && 'abierta'}" aria-label="Previsión del tiempo">
    <button type="button" class="cielo-boton" data-accion="ver-tiempo" data-clave="${clave}" aria-expanded="${String(abierta)}">${icono(r.dibujo)}
      <span><strong>${temperatura(r)} ${r.texto}</strong><small>${enCorto(r)}</small></span>${icono('abajo')}</button>
    <div class="cielo-caja" ${!abierta && 'inert'}><div><div class="cielo-detalle">${detalle(r)}</div></div></div></section>`;
}
/** Despliega o recoge una línea sin repintar la vista, para que se vea la transición. */
export function verTiempo(b) {
  const abierta = !abiertas.has(b.dataset.clave), caja = b.closest('.cielo');
  if (abierta) abiertas.add(b.dataset.clave); else abiertas.delete(b.dataset.clave);
  caja.classList.toggle('abierta', abierta);
  b.setAttribute('aria-expanded', String(abierta));
  caja.querySelector('.cielo-caja').inert = !abierta;
}

/** Previsión mínima, para las listas: dibujo, grados y lluvia. */
export function miniTiempo(que) {
  const r = prevision(que);
  if (r?.estado !== 'lista') return '';
  return html`<span class="cielo-mini" role="img" aria-label="${r.texto}, ${r.sinHora ? `de ${r.minima} a ${r.maxima}` : r.grados} grados${r.lluvia ? `, ${r.lluvia}% de lluvia` : ''}">${icono(r.dibujo)}<b>${temperatura(r)}</b>${r.lluvia >= 10 && html`<em>${r.lluvia}%</em>`}</span>`;
}

/** Cuándo se leyó la previsión por última vez (ISO), o null. Para la ventana Datos. */
export const tiempoLeido = () => { const v = Object.values(guardado).map(g => g.cuando); return v.length ? new Date(Math.max(...v)).toISOString() : null; };
