// Pasar lista, igual en un entreno y en un partido: quién viene, quién llega tarde, por qué se falta y la multa que toca.
// Todo en una sola lista: cada persona lleva sus botones y, debajo, lo que haga falta concretar.
//
// Qué multas hay y cuánto cuestan sale de js/normativa.js, que no es igual en entrenos y en partidos. Cómo se llaman aquí
// y cuáles se ponen solas, de ASISTENCIA (js/config.js). Las pone y las quita la base de datos: marcar_asistencia().
// Clases con prefijo pl- (css/lista.css).
import { estado, partido, jugador, rpc, hayTabla, multaDeLista, apuntarEnPartido, tecnicosEnLista, dueno, quienEs } from './datos.js';
import { ASISTENCIA, BAJA_ENTRENA } from './config.js';
import { NORMATIVA, DEPORTIVAS, deNorma } from './normativa.js';
import { bajaEn, MOTIVOS_BAJA, participacionesDe, porPosicion, dorsales, cuerpoActivo, comoTecnico, funcionTecnico, rutaFicha } from './calculos.js';
import { html, icono, avatar, alias, aliasCorto, aFecha, diaISO, euros, mensaje, plural, vacio, claveDe, sinTildes } from './ui.js';
import { porQue, iconoMotivo } from './asistencia.js';
import { respuestaDe } from './disponibilidad.js';
import { filaMulta } from './vistas/comunes.js';

export const listos = new Promise(resolver => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/lista.css' });
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero funciona igual
  document.head.append(l);
});

// ---- De dónde sale -------------------------------------------------------------------
// Una lista es { clase, id, contexto, dia, filas, tecnicos }: los jugadores y el cuerpo técnico. Cada fila: { jugador, estado, tarde, razon, motivo, baja, aparte, marcado, aviso },
// como las de asistentes(), en js/entrenos/datos.js.
/**
 * El cuerpo técnico, en filas como las de los jugadores. Sin marcar, viene. `marcas`: las suyas de ese día.
 * Con la lista cerrada (los entrenos del Excel) solo salen los que tienen marca.
 */
export function filasTecnicos(marcas, cerrada = false) {
  const suya = new Map(marcas.map(a => [a.tecnico_id, a])), activos = cuerpoActivo(estado);
  return [...activos.filter(t => !cerrada || suya.has(t.id)), ...estado.cuerpo_tecnico.filter(t => suya.has(t.id) && !activos.includes(t))].map(t => {
    const marca = suya.get(t.id), situacion = marca?.estado ?? 'VIENE';
    return { jugador: comoTecnico(t), estado: situacion, tarde: situacion === 'VIENE' && !!marca?.tarde, razon: situacion === 'VIENE' ? null : marca?.motivo ?? null, aparte: false, marcado: !!marca };
  });
}
/** Los convocados de un partido. Si el acta quita a quien no fue, sigue aquí por lo que se le marcó. */
export function listaPartido(p) {
  const suyas = estado.partido_asistencia.filter(a => a.partido_id === p.id), marcas = new Map(suyas.filter(a => a.jugador_id).map(a => [a.jugador_id, a]));
  const ids = new Set(participacionesDe(estado, p.id).map(x => x.jugador_id));
  if (p.estado === 'JUGADO') marcas.forEach((_, id) => ids.add(id));
  const dia = diaISO(aFecha(p.fecha));
  return {
    clase: 'partido', id: p.id, contexto: 'PARTIDO', dia,
    tecnicos: tecnicosEnLista() ? filasTecnicos(suyas.filter(a => a.tecnico_id != null)) : [],
    filas: [...ids].map(jugador).filter(Boolean).sort(porPosicion(dorsales(estado))).map(j => {
      const marca = marcas.get(j.id), baja = bajaEn(estado, j.id, dia), aviso = respuestaDe(p, j.id);
      const situacion = marca?.estado ?? (baja || aviso?.estado === 'NO' ? 'FALTA' : 'VIENE');
      return { jugador: j, estado: situacion, tarde: situacion === 'VIENE' && !!marca?.tarde, razon: situacion === 'VIENE' ? null : marca?.motivo ?? baja?.motivo ?? null,
        motivo: baja?.motivo, baja: baja && MOTIVOS_BAJA[baja.motivo], aparte: false, marcado: !!marca, aviso };
    }),
  };
}
async function marcarPartido(id, quien, situacion, { motivo = null, tarde = false, multa = null } = {}) {
  const { asistencia, ...r } = await rpc('marcar_asistencia', { p_entreno: null, p_partido: id, p_jugador: null, ...quienEs(quien), p_estado: situacion, p_motivo: motivo, p_tarde: tarde, ...deNorma('PARTIDO', multa) });
  multaDeLista(r);
  apuntarEnPartido(asistencia);
  return r;
}

// ---- Multas ----------------------------------------------------------------------------
const claseDe = motivo => motivo.split('_')[0]; // TARDE o AUSENCIA
/** Todas las de ese entreno o partido, también las puestas a mano. */
export const multasDe = l => estado.sanciones.filter(s => (l.clase === 'partido' ? s.partido_id === l.id : s.entrenamiento_id === l.id || (s.contexto === 'ENTRENAMIENTO' && s.fecha === l.dia)));
/** Las que se pueden poner a quien llega tarde o falta, según la norma de ese sitio: [[motivo, norma]]. */
const opciones = (l, clase) => Object.entries(NORMATIVA[l.contexto]).filter(([k]) => claseDe(k) === clase);
const sinMultas = j => j.juvenil || j.activo === false;
const idDe = a => claveDe(a.jugador); // un jugador, su id; el cuerpo técnico, 't' y su número
const futura = l => l.dia > diaISO();
/** La de su retraso o su ausencia, si la tiene. */
const laSuya = (l, a, clase) => multasDe(l).find(s => dueno(s) === idDe(a) && claseDe(s.motivo) === clase)?.motivo ?? null;
const total = ms => ms.reduce((t, s) => t + Number(s.importe_total), 0);

// ---- Pintar -----------------------------------------------------------------------------
let abierta = null;           // de quién se ve el detalle
const plegadas = new Map();   // partido -> si se ha abierto o cerrado a mano
/** Al entrar en otra pantalla. */
export const reiniciar = () => { abierta = null; };

function situacion(a, suyas) {
  const partes = [];
  if (a.tarde) partes.push('Tarde');
  else if (a.estado === 'MARGEN') partes.push(a.aparte ? BAJA_ENTRENA.aparte : 'Al margen');
  else if (a.estado === 'FALTA') {
    if (a.aparte && !a.marcado && a.aviso?.estado === 'SI') partes.push(BAJA_ENTRENA.dice);
    else partes.push(a.razon ? porQue(a.razon) : a.marcado || !a.aviso ? 'No viene' : 'No puede');
  } else partes.push(!a.marcado && a.aviso?.estado === 'DUDA' ? 'Duda' : 'Viene');
  if (a.jugador.esTecnico && cual(a) === 'VIENE') partes.push(funcionTecnico(a.jugador));
  // Su nota, salvo que repita el motivo: «Vacaciones · Vacaciones».
  if (a.aviso?.nota && a.aviso.estado !== 'SI' && !partes.some(x => sinTildes(x).trim() === sinTildes(a.aviso.nota).trim())) partes.push(a.aviso.nota);
  return html`${partes.join(' · ')}${suyas.length > 0 && html` · <b>${euros(total(suyas))}</b>`}`;
}

const pastilla = (accion, id, valor, elegida, dentro) => html`<button type="button" class="pl-op" data-accion="${accion}" data-id="${id}" data-valor="${valor}" aria-pressed="${String(elegida)}">${dentro}</button>`;
function grupoMultas(l, a, clase) {
  if (futura(l)) return '';
  if (sinMultas(a.jugador)) return html`<p class="pl-pista">${a.jugador.juvenil ? 'Es juvenil: no lleva multas.' : 'No está en activo: no lleva multas.'}</p>`;
  const actual = laSuya(l, a, clase), nombres = ASISTENCIA.multas[l.contexto], pista = ASISTENCIA.pistas[l.contexto]?.[clase], n = actual && NORMATIVA[l.contexto][actual];
  return html`<div class="pl-grupo" role="group" aria-label="Multa de ${aliasCorto(a.jugador)}"><h3>Multa</h3><div class="pl-ops multas">
      ${pastilla('lista-multa', idDe(a), '', !actual, html`<b>${euros(0)}</b><span>Sin multa</span>`)}
      ${opciones(l, clase).map(([k, x]) => pastilla('lista-multa', idDe(a), k, k === actual, html`<b>${euros(x.importe)}</b><span>${nombres[k] ?? x.texto}</span>`))}</div>
    ${n?.deportiva && !a.jugador.esTecnico ? html`<p class="pl-pista">Lleva además: ${DEPORTIVAS[n.deportiva].toLowerCase()}.</p>` : pista && html`<p class="pl-pista">${pista}</p>`}</div>`;
}
function detalle(l, a) {
  const id = idDe(a), falta = a.estado === 'FALTA';
  return html`<div class="pl-detalle">
    ${falta && html`<div class="pl-grupo" role="group" aria-label="Por qué falta ${aliasCorto(a.jugador)}"><h3>Motivo</h3><div class="pl-ops">
      ${Object.keys(ASISTENCIA.motivos).map(k => pastilla('lista-motivo', id, k, a.razon === k, html`${icono(iconoMotivo(k))}<span>${porQue(k)}</span>`))}</div></div>`}
    ${a.tarde ? grupoMultas(l, a, 'TARDE') : falta && grupoMultas(l, a, 'AUSENCIA')}
    <div class="pl-pie">
      ${l.clase === 'entreno' && a.estado !== 'MARGEN' && !a.jugador.esTecnico && html`<button type="button" class="pl-enlace" data-accion="lista-marcar" data-id="${id}" data-valor="MARGEN">${icono('entrenos')}${a.aparte ? 'Entrena aparte' : 'Se queda al margen'}</button>`}
      ${!sinMultas(a.jugador) && html`<button type="button" class="pl-enlace" data-accion="nueva-multa" data-jugador="${id}" ${l.clase === 'partido' ? html`data-partido="${l.id}"` : html`data-fecha="${l.dia}"`}>${icono('multas')}Otra multa</button>`}
      <a class="pl-enlace" href="${rutaFicha(a.jugador)}">${icono('usuario')}Ficha</a></div></div>`;
}

const BOTONES = { VIENE: ['hecho', 'Viene'], TARDE: ['reloj', 'Llega tarde'], MARGEN: ['entrenos', 'Al margen'], FALTA: ['cerrar', 'No viene'] };
const cual = a => (a.tarde ? 'TARDE' : a.estado);
function fila(l, a, multas) {
  const id = idDe(a), es = cual(a), suyas = multas.filter(s => dueno(s) === id), abre = abierta === id && estado.esEditor && !l.basica;
  // «Al margen» solo tiene botón propio en quien suele usarlo, un lesionado o enfermo; a los demás se les pone desde el detalle.
  const botones = Object.keys(BOTONES).filter(k => (k !== 'TARDE' || !l.basica) && (k !== 'MARGEN' || (l.clase === 'entreno' && (a.aparte || es === 'MARGEN' || (l.basica && !a.jugador.esTecnico)))));
  return html`<li class="pl-fila ${es} ${abre && 'abierta'}"><div class="pl-linea">
    <button type="button" class="pl-quien" data-accion="lista-abrir" data-id="${id}" aria-expanded="${String(abre)}" ${(!estado.esEditor || l.basica) && 'disabled'}>${avatar(a.jugador)}
      <span class="cuerpo"><strong>${alias(a.jugador)}</strong><small>${situacion(a, suyas)}</small></span></button>
    ${estado.esEditor && html`<span class="pl-botones" role="group" aria-label="${alias(a.jugador)}">${botones.map(k => html`<button type="button" class="${k}" data-accion="lista-marcar" data-id="${id}" data-valor="${k}" aria-pressed="${String(k === es)}" aria-label="${BOTONES[k][1]}" title="${BOTONES[k][1]}" ${k === 'TARDE' && futura(l) && 'disabled'}>${icono(BOTONES[k][0])}</button>`)}</span>`}</div>
    ${abre && detalle(l, a)}</li>`;
}

const cuenta = (l, multas) => {
  const n = f => l.filas.filter(f).length, tarde = n(a => a.tarde), faltan = n(a => a.estado === 'FALTA');
  return [`${n(a => a.estado === 'VIENE')} de ${l.filas.length}`, tarde && `${tarde} tarde`, faltan && plural(faltan, 'ausencia'), multas.length && euros(total(multas))].filter(Boolean).join(' · ');
};
const ayuda = l => html`<p class="panel-nota"><s></s>${futura(l) ? 'Se cuenta con todos salvo con quien avise. Los retrasos se apuntan ese día.' : 'Marca solo a quien llegue tarde o falte: la multa que toca se pone sola. Toca un nombre para ver más.'}</p>`;
const lista = (l, multas) => html`<ul class="pl-lista">${l.filas.map(a => fila(l, a, multas))}</ul>
  ${l.tecnicos.length > 0 && html`<header class="pl-tecnicos"><h3>Cuerpo técnico</h3><small>${l.tecnicos.filter(a => a.estado === 'VIENE').length} de ${l.tecnicos.length}</small></header><ul class="pl-lista">${l.tecnicos.map(a => fila(l, a, multas))}</ul>`}`;

const cabeza = (l, multas) => html`<header class="titulo-seccion"><span><h2>Asistencia</h2><small>${cuenta(l, multas)}</small></span></header>`;
/** La lista de un entreno, con lo que le añada la pantalla debajo. */
export function seccionEntreno(l, debajo = '') {
  const multas = multasDe(l);
  return html`<section class="panel pl-panel">${cabeza(l, multas)}${estado.esEditor && !l.basica && ayuda(l)}${lista(l, multas)}${debajo}</section>`;
}
/** Las multas de ese día, las de la lista y las demás. */
export function panelMultas(l) {
  const multas = multasDe(l);
  return multas.length > 0 && html`<section class="panel"><header class="titulo-seccion"><h2>Multas</h2><span>${euros(total(multas))}</span></header><ul class="lista compacta">${multas.map(m => filaMulta(m, true))}</ul></section>`;
}
const publicada = p => !!p.convocatoria_publicada_at || p.estado === 'JUGADO';
const falta = () => html`<p class="nota">Para pasar lista en los partidos falta poner al día la base de datos.</p>`;
/** La pestaña Asistencia de un partido, en el móvil: los convocados y sus multas. */
export function pestanaPartido(p) {
  const l = listaPartido(p), multas = multasDe(l), ir = texto => html`<a class="boton principal" href="#/partido/${p.id}/convocatoria">${icono('plantilla')}${texto}</a>`;
  if (p.estado === 'APLAZADO') return vacio('Partido aplazado', 'Podrás pasar lista cuando se juegue.');
  if (!publicada(p)) return vacio('Falta la convocatoria', 'Al publicarla, aquí saldrán los convocados para pasar lista.', ir('Preparar la convocatoria'));
  if (!l.filas.length) return html`${vacio('Sin convocados', 'Nadie figura como convocado en este partido.', ir('Ver la convocatoria'))}${panelMultas(l)}`;
  return html`<section class="panel pl-panel">${cabeza(l, multas)}${hayTabla('partido_asistencia') ? html`${ayuda(l)}${lista(l, multas)}` : falta()}</section>${panelMultas(l)}`;
}
/** La misma en ordenador, con el resto del partido alrededor: se abre sola ese día; antes y después, con un toque. */
export function seccionPartido(p) {
  if (!estado.esEditor || p.estado === 'APLAZADO' || !publicada(p)) return '';
  const l = listaPartido(p);
  if (!l.filas.length) return '';
  const abre = plegadas.get(p.id) ?? (p.estado !== 'JUGADO' && !futura(l)), multas = multasDe(l);
  return html`<section class="panel pl-panel ${!abre && 'plegada'}"><button type="button" class="pl-plegar" data-accion="lista-plegar" data-id="${p.id}" data-valor="${abre ? 'cerrar' : 'abrir'}" aria-expanded="${String(abre)}">
      <span><h2>Asistencia</h2><small>${futura(l) ? plural(l.filas.length, 'convocado') : cuenta(l, multas)}</small></span>${icono('abajo')}</button>
    ${abre && (hayTabla('partido_asistencia') ? html`${ayuda(l)}${lista(l, multas)}` : falta())}</section>`;
}

// ---- Qué hace cada botón -------------------------------------------------------------------
/** Qué ha pasado con la multa. `pedida`: el gestor acaba de elegirla o le toca sola, así que hay que decir si no se ha puesto. */
function contar({ multa, quitada, ya, sigue, sinPoner }, j, pedida) {
  const n = aliasCorto(j);
  if (multa) mensaje(`Multa de ${euros(multa.importe_total)} a ${n}`);
  else if (sigue) mensaje(`Guardado. La multa de ${n} no cambia, porque está pagada, tiene recargo o alguien la editó. Cámbiala en Multas.`);
  else if (quitada) mensaje(`Multa de ${n}, quitada`);
  else if (ya && pedida) mensaje(`${n} ya tenía una multa por esto ese día. No se pone otra.`);
  else if (sinPoner) mensaje('Guardado, pero sin multa: falta poner al día la base de datos.', { error: true });
}
/** `actual`: devuelve la lista que se ve. `marcarEntreno`: marcar(), de js/entrenos/datos.js; no hace falta en partidos. */
export function accionesLista(actual, marcarEntreno) {
  const busca = id => { const l = actual(), a = [...l.filas, ...l.tecnicos].find(x => idDe(x) === id); return [l, a]; };
  const guardar = async (l, a, situacion, extra, pedida = !!extra?.multa) =>
    contar(await (l.clase === 'partido' ? marcarPartido : marcarEntreno)(l.id, idDe(a), situacion, extra), a.jugador, pedida);
  const deMotivo = (l, a, k) => (!futura(l) && !sinMultas(a.jugador) && ASISTENCIA.multaPorMotivo[k]?.[l.contexto]) || null;
  return {
    'lista-abrir'(b) { abierta = abierta === b.dataset.id ? null : b.dataset.id; return 'repintar'; },
    async 'lista-marcar'(b) {
      const [l, a] = busca(b.dataset.id), k = b.dataset.valor;
      if (cual(a) === k && a.marcado) { abierta = abierta === idDe(a) || k === 'VIENE' ? null : idDe(a); return 'repintar'; }
      // Se ve al momento, sin esperar a que se guarde.
      const grupo = b.closest('.pl-fila').querySelectorAll('.pl-botones button'), antes = [...grupo].map(x => x.getAttribute('aria-pressed'));
      grupo.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.valor === k)));
      const previa = abierta;
      abierta = k === 'TARDE' || k === 'FALTA' ? idDe(a) : null;
      try {
        if (k === 'TARDE') await guardar(l, a, 'VIENE', { tarde: true, multa: ASISTENCIA.retraso.multa && !sinMultas(a.jugador) ? opciones(l, 'TARDE')[0]?.[0] ?? null : null });
        else await guardar(l, a, k);
      } catch (e) {
        abierta = previa;
        grupo.forEach((x, i) => x.setAttribute('aria-pressed', antes[i]));
        throw e;
      }
      return 'repintar';
    },
    async 'lista-motivo'(b) {
      const [l, a] = busca(b.dataset.id), k = b.dataset.valor === a.razon && a.marcado ? null : b.dataset.valor; // otro toque lo quita
      // La multa que venía con el motivo anterior se va con él; la que eligió el gestor se queda.
      const tenia = laSuya(l, a, 'AUSENCIA'), suya = tenia && tenia === deMotivo(l, a, a.razon) ? null : tenia;
      await guardar(l, a, 'FALTA', { motivo: k, multa: suya ?? deMotivo(l, a, k) }, false);
      return 'repintar';
    },
    async 'lista-multa'(b) {
      const [l, a] = busca(b.dataset.id);
      await guardar(l, a, a.estado, { motivo: a.razon in ASISTENCIA.motivos ? a.razon : null, tarde: a.tarde, multa: b.dataset.valor || null });
      return 'repintar';
    },
    'lista-plegar'(b) { plegadas.set(b.dataset.id, b.dataset.valor === 'abrir'); return 'repintar'; },
  };
}
export const accionesPartido = accionesLista(() => listaPartido(partido(location.hash.split('/')[2])));
