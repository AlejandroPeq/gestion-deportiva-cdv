// Podio de multas: quién ha pagado más y quién repite más en cada concepto.
import { estado } from '../datos.js';
import { multasTemporada, total, podioPagadores, podioMotivo, sinMultas, dorsalesActas, rutaFicha } from '../calculos.js';
import { MOTIVOS } from '../normativa.js';
import { html, icono, alias, avatar, euros, plural, partirNombre } from '../ui.js';
import { miniCromo } from './cromo.js';
import { listaLarga, bloque, verBloque, encuadrarBloque, deslizarBloque } from './comunes.js';
import { anillo, leyenda, arana } from '../graficos.js';

// Cada concepto pertenece a una de estas seis familias: son los vértices de la araña,
// en el orden en que se dibujan. Todo va en azul; solo las tarjetas llevan su color.
const FAMILIAS = {
  puntualidad: { texto: 'Puntualidad', icono: 'reloj', motivos: ['TARDE', 'TARDE_15', 'TARDE_30'] },
  ausencias: { texto: 'Ausencias', icono: 'ausencia', motivos: ['AUSENCIA_AVISO', 'AUSENCIA_SIN_AVISO', 'NO_CONVOCADO'] },
  movil: { texto: 'Móvil', icono: 'movil', motivos: ['MOVIL'] },
  respeto: { texto: 'Respeto', icono: 'respeto', motivos: ['RESPETO'] },
  ropa: { texto: 'Ropa', icono: 'plantilla', motivos: ['ROPA', 'ROPA_CLUB'] },
  tarjetas: { texto: 'Tarjetas', icono: 'tarjeta', motivos: ['AMARILLA', 'DOBLE_AMARILLA', 'ROJA'] },
};
const COLOR_TARJETA = { AMARILLA: 'var(--amarilla)', DOBLE_AMARILLA: 'var(--amarilla)', ROJA: 'var(--roja)' };
/** Icono de un concepto en su círculo. */
const insignia = m => html`<span class="concepto-icono" ${COLOR_TARJETA[m] && html`style="--trazo:${COLOR_TARJETA[m]}"`}>${icono(m === 'PAGADO' ? 'trofeo' : familia(m).icono)}</span>`;
const familia = m => Object.values(FAMILIAS).find(f => f.motivos.includes(m)) ?? FAMILIAS.respeto;
// En el podio, la ropa de los entrenos y la del club en los partidos cuentan como un solo concepto.
const concepto = m => (m === 'ROPA_CLUB' ? 'ROPA' : m);
const veces = n => plural(n, 'vez', 'veces');

let elegido = null;  // 'PAGADO' o un motivo; null: lo decide la app
let estrena = true;  // las animaciones solo al entrar o al cambiar de clasificación

export function elegirPodio({ valor, sitio }) {
  elegido = valor;
  if (valor !== 'PAGADO') vertice = Object.keys(FAMILIAS).find(k => FAMILIAS[k] === familia(valor));
  estrena = true;
  // Desde las barras el podio queda más arriba: se sube hasta él.
  if (sitio === 'barra') setTimeout(() => document.querySelector('.podio-multas')?.scrollIntoView({ behavior: 'smooth' }));
}
export const estrenarPodio = () => { estrena = true; };

const nombres = j => ({ grande: partirNombre(j).grande, pequeno: partirNombre({ nombre: j.nombre }).pequeno });
const primerApellido = j => nombres(j).pequeno.match(/^(?:(?:de|del|la|las|los|y|san)\s+)*\S+/i)?.[0].replace(nombres(j).grande, '') ?? '';
/** "Juan Miguel" -> "Juan M.", para que quepa entero en la cuadrícula. */
const pilaCorta = j => { const n = nombres(j).grande; return n.length > 8 ? n.replace(/^(\S+) (\S).*$/, '$1 $2.') : n; };

/** Los tres primeros, cada cromo con su medalla. Los puestos sin jugador se ven libres. */
const podio = (lista, fmt, dorsales) => html`<ol class="podio-cromos">${[0, 1, 2].map(i => {
  const f = lista[i], j = f?.jugador, n = j ? nombres(j) : { grande: f ? alias() : 'Libre', pequeno: '' }, puesto = f?.puesto ?? i + 1;
  const dentro = html`<span class="podio-carta">${miniCromo(j, j && !j.esTecnico ? j.dorsal ?? dorsales.get(j.id) : null)}<b class="medalla m-${puesto}">${puesto}</b></span>
    <strong>${n.grande}</strong><small>${n.pequeno}</small><b class="podio-valor">${f ? fmt(f.valor) : '–'}</b>`;
  return html`<li class="lugar-${i + 1}">${j ? html`<a href="${rutaFicha(j)}">${dentro}</a>` : html`<span class="${!f && 'libre'}">${dentro}</span>`}</li>`;
})}</ol>`;

/** El resto de la clasificación, en barras a la misma escala que el primero. */
const carrera = (lista, fmt, max) => html`<ol class="carrera" start="4">${lista.map((f, i) => html`<li style="--i:${i}"><a href="${rutaFicha(f.jugador)}">
  <b class="carrera-puesto">${f.puesto}</b>${avatar(f.jugador)}<span class="carrera-cuerpo"><span><strong>${alias(f.jugador)}</strong><b>${fmt(f.valor)}</b></span>
  <span class="carrera-barra"><i style="width:${f.valor / max * 100}%"></i></span></span></a></li>`)}</ol>`;

const fMes = new Intl.DateTimeFormat('es-ES', { month: 'short' });
/** Columnas por mes, desde el primero con datos hasta el último. `filas`: [{ fecha, valor }] */
function porMeses(filas, fmt) {
  const sumas = new Map();
  filas.forEach(({ fecha, valor }) => sumas.set(fecha.slice(0, 7), (sumas.get(fecha.slice(0, 7)) ?? 0) + valor));
  const claves = [...sumas.keys()].sort();
  if (claves.length < 2) return '';
  const meses = [];
  const [a, m] = claves[0].split('-').map(Number);
  for (let d = new Date(a, m - 1); ; d.setMonth(d.getMonth() + 1)) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    meses.push([fMes.format(d), sumas.get(k) ?? 0]);
    if (k >= claves.at(-1)) break;
  }
  const max = Math.max(...sumas.values());
  return html`<h2>Mes a mes</h2><ol class="meses">${meses.map(([t, v], i) => html`<li style="--i:${i}"><span><b>${v > 0 && fmt(v)}</b><i style="height:${v / max * 100}%"></i></span><small>${t}</small></li>`)}</ol>`;
}

/** Quien más veces aparece en una familia de motivos. */
function reincidente(f) {
  const lista = podioMotivo(estado, m => familia(m) === f), primeros = lista.filter(x => x.valor === lista[0].valor);
  return primeros.length > 1 ? `${primeros.length} empatados · ${veces(lista[0].valor)}` : `${alias(lista[0].jugador)} · ${veces(lista[0].valor)}`;
}

/** Ficha de un vértice de la araña: cuánto suma, sus conceptos (abren su podio), dónde y quién repite. */
function fichaVertice([id, f], todas, conceptos) {
  const suyas = todas.filter(s => familia(s.motivo) === f), suyos = conceptos.filter(([m]) => familia(m) === f);
  const enEntreno = suyas.filter(s => s.contexto === 'ENTRENAMIENTO').length;
  return html`<section class="vertice" data-vertice="${id}" ${id !== vertice && 'hidden'}>
    <header><span class="concepto-icono">${icono(f.icono)}</span><div><h2>${f.texto}</h2><p>${suyas.length ? `${plural(suyas.length, 'multa')} · ${euros(total(suyas))}` : 'Ninguna multa esta temporada'}</p></div></header>
    ${suyas.length > 0 && html`<ul>${suyos.map(([m, n, dinero]) => html`<li><button type="button" data-accion="podio" data-valor="${m}" data-sitio="barra">
        ${COLOR_TARJETA[m] && html`<i class="tarjeta" style="background:${COLOR_TARJETA[m]}"></i>`}<strong>${suyos.length > 1 ? MOTIVOS[m] ?? m : 'Ver su podio'}</strong>${suyos.length > 1 && html`<span><b>${n}</b> · ${euros(dinero)}</span>`}${icono('siguiente')}</button></li>`)}</ul>
      <dl><div><dt>Entreno</dt><dd>${enEntreno}</dd></div><div><dt>Partido</dt><dd>${suyas.length - enEntreno}</dd></div><div><dt>Repite más</dt><dd>${reincidente(f)}</dd></div></dl>`}</section>`;
}

let vertice = null; // familia abierta en la araña; null: la que más multas suma
function motivos(todas, conceptos) {
  const ejes = Object.entries(FAMILIAS).map(([id, f]) => ({ id, texto: f.texto, valor: todas.filter(s => familia(s.motivo) === f).length }));
  vertice ??= ejes.reduce((a, b) => (b.valor > a.valor ? b : a)).id;
  return html`${arana(ejes, vertice, 'podio-vertice', 'Multas por tipo')}<div class="vertices">${Object.entries(FAMILIAS).map(e => fichaVertice(e, todas, conceptos))}</div>`;
}
/** Abre la ficha de un vértice sin repintar el podio. */
export function verVertice(v) {
  vertice = v;
  const caja = document.querySelector('.bloque');
  caja.querySelectorAll('.arana [data-valor]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.valor === v)));
  caja.querySelectorAll('[data-vertice]').forEach(d => { d.hidden = d.dataset.vertice !== v; });
  encuadrarBloque(caja);
}

/** Del cuarto en adelante: los cinco siguientes y, si hay más, un botón al final que abre el resto. */
const A_LA_VISTA = 5;
function siguen(lista, fmt) {
  const resto = lista.slice(3), max = lista[0]?.valor;
  if (!resto.length) return html`<p class="nota">${lista.length ? 'De momento no hay nadie más en esta clasificación.' : 'Todavía no hay nadie en esta clasificación.'}</p>`;
  const primeros = carrera(resto.slice(0, A_LA_VISTA), fmt, max), demas = resto.slice(A_LA_VISTA);
  return demas.length ? listaLarga({ clave: 'podio', primeros, resto: carrera(demas, fmt, max), texto: `Ver ${plural(demas.length, 'jugador', 'jugadores')} más` }) : primeros;
}

// Las gráficas comparten un solo bloque con pestañas, para consultarlas sin bajar por la página.
let panel = 'siguen';
export function verPanel(v) { panel = v; verBloque(document.querySelector('.bloque'), v); }

export function podioMultas() {
  const todas = multasTemporada(estado);
  const conceptos = [...new Set(todas.map(s => concepto(s.motivo)))].map(m => {
    const suyas = todas.filter(s => concepto(s.motivo) === m);
    return [m, suyas.length, total(suyas)];
  }).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  const pagadores = podioPagadores(estado);
  // Sin nada pagado todavía, se abre por el concepto más repetido.
  const valido = elegido === 'PAGADO' || conceptos.some(([m]) => m === elegido);
  const actual = valido ? elegido : pagadores.length || !conceptos.length ? 'PAGADO' : conceptos[0][0];
  const pagado = actual === 'PAGADO';
  const lista = pagado ? pagadores : podioMotivo(estado, m => concepto(m) === actual);
  const suyas = todas.filter(s => (pagado ? s.pagada : concepto(s.motivo) === actual));
  const fmt = pagado ? euros : veces;
  const limpios = sinMultas(estado);
  const dorsales = dorsalesActas(estado);
  const clase = estrena ? 'estrena' : '';
  estrena = false;
  const enEntreno = suyas.filter(s => s.contexto === 'ENTRENAMIENTO').length;
  const delTipo = pagado ? todas : suyas, cobradas = delTipo.filter(s => s.pagada).length;

  const contenido = {
    siguen: siguen(lista, fmt),
    motivos: conceptos.length > 0 && motivos(todas, conceptos),
    evolucion: suyas.length ? html`${porMeses(suyas.map(s => (pagado ? { fecha: s.fecha_pago ?? s.fecha, valor: total([s]) } : { fecha: s.fecha, valor: 1 })), pagado ? euros : n => n)}
      <div class="podio-anillos"><section><h2>Dónde</h2>${anillo([{ valor: enEntreno, color: 'var(--gana)' }, { valor: suyas.length - enEntreno, color: 'var(--empata)' }], suyas.length, suyas.length, suyas.length === 1 ? 'multa' : 'multas')}
        ${leyenda([{ texto: 'Entreno', valor: enEntreno, color: 'var(--gana)' }, { texto: 'Partido', valor: suyas.length - enEntreno, color: 'var(--empata)' }])}</section>
      <section><h2>Pagadas</h2>${anillo([{ valor: cobradas, color: 'var(--gana)' }], delTipo.length, `${Math.round(cobradas / delTipo.length * 100)}%`, 'cobrado')}
        ${leyenda([{ texto: 'Pagadas', valor: cobradas, color: 'var(--gana)' }, { texto: 'Pendientes', valor: delTipo.length - cobradas, color: 'var(--sup-3)' }])}</section></div>`
      : html`<p class="nota">Aparecerá con la primera multa pagada.</p>`,
    limpios: limpios.length ? html`<p class="panel-nota">${plural(limpios.length, 'jugador', 'jugadores')} sin una sola multa esta temporada</p>
      <ul class="limpios">${limpios.map(j => html`<li><a href="#/jugador/${j.id}" aria-label="${alias(j)}">${avatar(j)}<strong>${pilaCorta(j)}</strong><small>${primerApellido(j)}</small></a></li>`)}</ul>`
      : html`<p class="nota">Esta temporada no se libra nadie.</p>`,
  };

  return html`<div class="podio-multas ${clase}">
    <div class="fichas" role="group" aria-label="Clasificación">${[['PAGADO', 'Más pagado'], ...conceptos.map(([m]) => [m, MOTIVOS[m] ?? m])].map(([v, t]) =>
      html`<button type="button" data-accion="podio" data-valor="${v}" data-sitio="tira" aria-pressed="${String(v === actual)}">${t}</button>`)}</div>
    <div class="podio-paneles">
    <section class="escenario-podio"><div class="luz" data-fluido></div>
      <header>${insignia(actual)}<div><h2>${pagado ? 'Los que más pagan' : MOTIVOS[actual] ?? actual}</h2>
        <p>${suyas.length ? `${plural(suyas.length, 'multa')} · ${euros(total(suyas))}` : 'Se estrenará con la primera multa pagada'}</p></div></header>
      ${podio(lista, fmt, dorsales)}</section>
    ${todas.length > 0 && bloque({ accion: 'podio-panel', actual: panel, etiqueta: 'Gráficas', paneles: [['siguen', 'Ranking', contenido.siguen], ['motivos', 'Motivos', contenido.motivos], ['evolucion', 'Evolución', contenido.evolucion], ['limpios', 'Sin multas', contenido.limpios]] })}
    </div></div>`;
}

/** Deja a la vista la ficha elegida de la tira. */
export function montarPodio(el) {
  const tira = el.querySelector('.podio-multas .fichas'), b = tira?.querySelector('[aria-pressed=true]');
  if (b) tira.scrollLeft = b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2;
  deslizarBloque(el.querySelector('.bloque'));
}
