// Multas en ordenador y tablet: una fila por multa, que se ordena y se cobra sin salir, y al lado quién debe
// (pendientes) o qué se repite más (historial). El podio es el de siempre (js/vistas/podio-multas.js).
import { estado } from '../datos.js';
import { morosos, multasTemporada, recientes, total, recargables, multado, multadoClave, fueraDePlazo, bloquea, agrupar } from '../calculos.js';
import { html, icono, alias, avatar, euros, plural, vacio, segmentos, dia, fichas } from '../ui.js';
import { flotante, buscador, montarBuscador, borrarBusqueda, coincide } from '../vistas/comunes.js';
import { textoMotivo, DEPORTIVAS } from '../normativa.js';
import { cabeza, cifras, tabla, persona, chip, panel } from './piezas.js';

let donde = 'TODAS', busqueda = '', deQuien = null;

const situacion = s => (s.pagada ? ['Pagada', 'bien'] : bloquea(s) ? ['No convocable', 'mal'] : fueraDePlazo(s) ? ['Fuera de plazo', 'aviso'] : ['Pendiente', '']);
const nombre = s => alias(multado(estado, s));

function filas(historial) {
  const todas = (historial ? multasTemporada(estado) : estado.sanciones.filter(s => !s.pagada)).sort(recientes);
  return todas.filter(s => (donde === 'TODAS' || s.contexto === donde) && (!deQuien || multadoClave(s) === deQuien) && coincide([nombre(s), textoMotivo(s)], busqueda));
}
function cuerpo(historial) {
  const lista = filas(historial);
  if (!lista.length) return vacio(historial ? 'Ninguna multa así' : 'Todo pagado', busqueda.trim() || donde !== 'TODAS' ? 'Prueba con otro filtro.' : historial ? `Nadie ha sido multado en la temporada ${estado.temporada}.` : 'Nadie debe nada ahora mismo.');
  return tabla({
    clave: historial ? 'historial' : 'multas', etiqueta: historial ? 'Historial de multas' : 'Multas pendientes', filas: lista,
    abrir: s => estado.esEditor ? { accion: 'editar-multa', id: s.id } : { ruta: s.jugador_id ? `jugador/${s.jugador_id}` : `tecnico/${s.tecnico_id}` },
    columnas: [
      { c: 'nombre', t: 'Quién', v: nombre, h: s => persona(multado(estado, s)) },
      { c: 'motivo', t: 'Motivo', v: textoMotivo, h: s => html`<span class="m-motivo">${textoMotivo(s)}${s.sancion_deportiva !== 'NINGUNA' && html`<small>${DEPORTIVAS[s.sancion_deportiva]}</small>`}${s.observaciones && html`<small>${s.observaciones}</small>`}</span>` },
      { c: 'fecha', t: 'Fecha', num: true, v: s => s.fecha, h: s => dia(s.fecha) },
      { c: 'donde', t: 'Dónde', clase: 'media', v: s => (s.contexto === 'PARTIDO' ? 'Partido' : 'Entreno') },
      { c: 'recargos', t: 'Recargos', num: true, clase: 'media', v: s => s.recargos, h: s => s.recargos || '–' },
      { c: 'situacion', t: 'Situación', v: s => situacion(s)[0], h: s => chip(...situacion(s)) },
      { c: 'importe', t: 'Importe', num: true, v: s => Number(s.importe_total), h: s => html`<b>${euros(s.importe_total)}</b>` },
      estado.esEditor && { c: 'cobrar', t: '', largo: 'Cobrar', h: s => !s.pagada && html`<button type="button" class="boton m-mini" data-accion="cobrar" data-id="${s.id}">Cobrar</button>`, clase: 'boton-col' },
    ],
  });
}
/** Barras de quién debe: tocar a uno deja solo sus multas. */
function quien(deudas) {
  const max = deudas[0]?.total;
  return panel({ titulo: 'Quién debe', n: deudas.length, lado: deQuien && html`<button type="button" class="m-mas" data-accion="m-quien" data-id="${deQuien}">Ver a todos</button>` }, html`<ul class="m-filas">${deudas.map(m => {
    const id = multadoClave(m.multas[0]);
    return html`<li><button type="button" class="m-fila con-barra" data-accion="m-quien" data-id="${id}" aria-pressed="${String(id === deQuien)}">${avatar(m.jugador, 'mini')}<span><strong>${alias(m.jugador)}</strong><span class="m-barra"><i style="width:${m.total / max * 100}%"></i></span></span><b>${euros(m.total)}</b></button></li>`;
  })}</ul>`);
}
function motivos(todas) {
  const ms = agrupar(todas.map(s => ({ ...s, texto: textoMotivo(s) })), 'texto').sort((a, b) => b[1].length - a[1].length).slice(0, 12), max = ms[0]?.[1].length;
  return panel({ titulo: 'Lo que más se repite' }, html`<ul class="m-filas">${ms.map(([t, xs]) => html`<li><div class="m-fila con-barra"><span><strong>${t}</strong><span class="m-barra"><i style="width:${xs.length / max * 100}%"></i></span></span><b>${xs.length}</b><small>${euros(total(xs))}</small></div></li>`)}</ul>`);
}
const historialDe = () => location.hash.includes('historial');

export default base => ({
  alEntrar(...a) { busqueda = ''; deQuien = null; return base.alEntrar?.(...a); },
  acciones: {
    filtrar: b => { donde = b.dataset.valor; return 'repintar'; },
    'm-quien': b => { deQuien = deQuien === b.dataset.id ? null : b.dataset.id; return 'repintar'; },
    'borrar-busqueda': borrarBusqueda,
  },
  pintar([pestana]) {
    const historial = pestana === 'historial', temporada = multasTemporada(estado), debidas = estado.sanciones.filter(s => !s.pagada), deudas = morosos(estado), atrasadas = recargables(estado);
    const cobrado = total(temporada.filter(s => s.pagada)), pendiente = total(debidas), bloqueados = deudas.filter(m => m.bloqueado);
    const herramientas = { medio: segmentos('filtrar', [['TODAS', 'Todas'], ['ENTRENAMIENTO', 'Entrenos'], ['PARTIDO', 'Partidos']], donde, 'Dónde'), lado: buscador(busqueda, 'Nombre o motivo', 'Buscar multas') };
    const hay = historial ? temporada.length : debidas.length;
    return html`${cabeza({ titulo: historial ? 'Historial de multas' : 'Multas pendientes', n: hay || null, que: 'multas', ...(hay ? herramientas : {}) })}
      ${cifras([
        { t: 'Por cobrar', v: euros(pendiente), d: deudas.length ? `Deben ${plural(deudas.length, 'persona')}` : 'Nadie debe nada' },
        { t: 'Cobrado', v: euros(cobrado), d: `Temporada ${estado.temporada}`, barra: pendiente + cobrado ? cobrado / (pendiente + cobrado) : 0 },
        { t: 'Multas puestas', v: temporada.length, d: `${temporada.filter(s => s.contexto === 'PARTIDO').length} en partidos` },
        { t: 'Fuera de plazo', v: atrasadas.length, tono: atrasadas.length > 0 && 'mal', d: atrasadas.length && estado.esEditor ? html`<button type="button" class="m-mas" data-accion="recargar">Aplicar recargo</button>` : 'Con recargo por aplicar' },
        { t: 'No convocables', v: bloqueados.length, tono: bloqueados.length > 0 && 'mal', d: bloqueados.length ? bloqueados.map(m => alias(m.jugador)).join(', ') : 'Todos pueden jugar' },
      ])}
      ${hay ? html`<div class="m-con-lado"><div data-resultados>${cuerpo(historial)}</div>${historial ? motivos(temporada) : quien(deudas)}</div>` : cuerpo(historial)}
      ${flotante('nueva-multa', 'Multa')}`;
  },
  montar(el) { montarBuscador(el, t => { busqueda = t; el.querySelector('[data-resultados]').innerHTML = cuerpo(historialDe()); }); },
});
