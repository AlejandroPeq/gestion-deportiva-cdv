// Podio de multas: quién ha pagado más y quién repite más en cada concepto.
import { estado } from '../datos.js';
import { multasTemporada, total, podioPagadores, podioMotivo, sinMultas, dorsalesActas, rutaFicha } from '../calculos.js';
import { MOTIVOS } from '../normativa.js';
import { html, icono, alias, avatar, euros, plural, partirNombre } from '../ui.js';
import { miniCromo } from './cromo.js';
import { anillo, leyenda } from '../graficos.js';

// Cada concepto pertenece a una familia, con color e icono fijos en todos los gráficos.
const FAMILIAS = {
  puntualidad: { texto: 'Puntualidad', color: 'var(--gana)', icono: 'reloj', motivos: ['TARDE', 'TARDE_15', 'TARDE_30'] },
  amarillas: { texto: 'Amarillas', color: 'var(--amarilla)', icono: 'tarjeta', motivos: ['AMARILLA', 'DOBLE_AMARILLA'] },
  rojas: { texto: 'Rojas', color: 'var(--roja)', icono: 'tarjeta', motivos: ['ROJA'] },
  ausencias: { texto: 'Ausencias', color: '#c4a3ff', icono: 'ausencia', motivos: ['AUSENCIA_AVISO', 'AUSENCIA_SIN_AVISO', 'NO_CONVOCADO'] },
  ropa: { texto: 'Ropa', color: 'var(--del)', icono: 'plantilla', motivos: ['ROPA', 'ROPA_CLUB'] },
  movil: { texto: 'Móvil', color: '#a8e6ff', icono: 'movil', motivos: ['MOVIL'] },
  respeto: { texto: 'Respeto', color: '#f07be0', icono: 'respeto', motivos: ['RESPETO'] },
};
const familia = m => Object.values(FAMILIAS).find(f => f.motivos.includes(m)) ?? FAMILIAS.respeto;
// En el podio, la ropa de los entrenos y la del club en los partidos cuentan como un solo concepto.
const concepto = m => (m === 'ROPA_CLUB' ? 'ROPA' : m);
const veces = n => plural(n, 'vez', 'veces');

let elegido = null;  // 'PAGADO' o un motivo; null: lo decide la app
let estrena = true;  // las animaciones solo al entrar o al cambiar de clasificación

export function elegirPodio({ valor, sitio }) {
  elegido = valor;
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
  return html`<section class="panel"><h2>Mes a mes</h2><ol class="meses">${meses.map(([t, v], i) => html`<li style="--i:${i}"><span><b>${v > 0 && fmt(v)}</b><i style="height:${v / max * 100}%"></i></span><small>${t}</small></li>`)}</ol></section>`;
}

/** Anillo por familias y, debajo, cada concepto en una barra que abre su podio. */
function reparto(todas, conceptos, actual) {
  const partes = Object.values(FAMILIAS).map(f => ({ ...f, valor: todas.filter(s => familia(s.motivo) === f).length })).filter(f => f.valor);
  const max = conceptos[0][1];
  return html`<section class="panel"><h2>Por qué se multa</h2>
    <div class="reparto">${anillo(partes, todas.length, todas.length, todas.length === 1 ? 'multa' : 'multas')}${leyenda(partes)}</div>
    <p class="panel-nota">Toca un concepto para ver su podio</p>
    <ul class="conceptos">${conceptos.map(([m, n, dinero], i) => html`<li style="--i:${i};--c:${familia(m).color}"><button type="button" data-accion="podio" data-valor="${m}" data-sitio="barra" aria-pressed="${String(m === actual)}">
      <span class="concepto-icono">${icono(familia(m).icono)}</span><span class="carrera-cuerpo"><span><strong>${MOTIVOS[m] ?? m}</strong><span><b>${n}</b> · ${euros(dinero)}</span></span>
      <span class="carrera-barra"><i style="width:${n / max * 100}%"></i></span></span></button></li>`)}</ul></section>`;
}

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
  const fam = pagado ? { color: 'var(--gana)', icono: 'trofeo' } : familia(actual);
  const limpios = sinMultas(estado);
  const dorsales = dorsalesActas(estado);
  const clase = estrena ? 'estrena' : '';
  estrena = false;
  const enEntreno = suyas.filter(s => s.contexto === 'ENTRENAMIENTO').length, pagadas = suyas.filter(s => s.pagada).length;

  return html`<div class="podio-multas ${clase}">
    <div class="fichas" role="group" aria-label="Clasificación">${[['PAGADO', 'Más pagado'], ...conceptos.map(([m]) => [m, MOTIVOS[m] ?? m])].map(([v, t]) =>
      html`<button type="button" data-accion="podio" data-valor="${v}" data-sitio="tira" aria-pressed="${String(v === actual)}">${t}</button>`)}</div>
    <div class="podio-paneles">
    <section class="escenario-podio" style="--c:${fam.color}"><div class="luz" data-fluido></div>
      <header><span class="concepto-icono">${icono(fam.icono)}</span><div><h2>${pagado ? 'Los que más pagan' : MOTIVOS[actual] ?? actual}</h2>
        <p>${suyas.length ? `${plural(suyas.length, 'multa')} · ${euros(total(suyas))}` : 'Se estrenará con la primera multa pagada'}</p></div></header>
      ${podio(lista, fmt, dorsales)}</section>
    ${todas.length > 0 && html`<div class="podio-lado">
    ${lista.length > 3 && html`<section class="panel" style="--c:${fam.color}"><h2>Les siguen</h2>${carrera(lista.slice(3), fmt, lista[0].valor)}</section>`}
    ${!pagado && html`<div class="paneles">
      <section class="panel"><h2>Dónde</h2>${anillo([{ valor: enEntreno, color: 'var(--gana)' }, { valor: suyas.length - enEntreno, color: 'var(--empata)' }], suyas.length, suyas.length, suyas.length === 1 ? 'multa' : 'multas')}
        ${leyenda([{ texto: 'Entrenamiento', valor: enEntreno, color: 'var(--gana)' }, { texto: 'Partido', valor: suyas.length - enEntreno, color: 'var(--empata)' }])}</section>
      <section class="panel"><h2>Pagadas</h2>${anillo([{ valor: pagadas, color: 'var(--gana)' }], suyas.length, `${Math.round(pagadas / suyas.length * 100)}%`, 'cobrado')}
        ${leyenda([{ texto: 'Pagadas', valor: pagadas, color: 'var(--gana)' }, { texto: 'Pendientes', valor: suyas.length - pagadas, color: 'var(--sup-3)' }])}</section></div>`}
    ${porMeses(suyas.map(s => (pagado ? { fecha: s.fecha_pago ?? s.fecha, valor: total([s]) } : { fecha: s.fecha, valor: 1 })), pagado ? euros : n => n)}
    ${reparto(todas, conceptos, actual)}</div>`}
    </div>
    ${todas.length > 0 && limpios.length > 0 && html`<section class="panel limpios"><h2 class="con-contador">Sin una sola multa<span class="contador"><b>${limpios.length}</b></span></h2>
      <ul>${limpios.map(j => html`<li><a href="#/jugador/${j.id}" aria-label="${alias(j)}">${avatar(j)}<strong>${pilaCorta(j)}</strong><small>${primerApellido(j)}</small></a></li>`)}</ul></section>`}</div>`;
}

/** Deja a la vista la ficha elegida de la tira. */
export function montarPodio(el) {
  const tira = el.querySelector('.podio-multas .fichas'), b = tira?.querySelector('[aria-pressed=true]');
  if (b) tira.scrollLeft = b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2;
}
