// «Al detalle»: los bloques que se despliegan al final de la previa. Las cuentas están en js/previa/detalle.js.
// Cada uno dice lo principal en su segunda línea, así que cerrado también informa. En el ordenador salen abiertos.
import { PREVIA as P, CLUB, INTELIGENCIA as I } from '../config.js';
import { html, icono, plural, dia } from '../ui.js';
import { estaAbierta, marcaResultado, nombreEquipo } from '../vistas/comunes.js';
import { amplia } from '../escritorio.js';
import { bed, barra, cifra, pc } from '../inteligencia/piezas.js';

const bloque = (k, titulo, resumen, dentro) => html`<details class="panel pv-det pv-det-${k}" data-plegable="pv-${k}" ${estaAbierta(`pv-${k}`, amplia()) && 'open'}>
  <summary><span><strong>${titulo}</strong><small>${resumen}</small></span>${icono('abajo')}</summary><div>${dentro}</div></details>`;
/** La segunda línea de algunos bloques, que también sale en el PDF. */
export const resumenDe = {
  cambios: x => `Hace ${cifra(x.media, 1)} por partido${x.primero != null ? ` y el primero, hacia el\u00a0${x.primero}` : ''}`,
  plantilla: x => `${plural(x.lista.length, 'jugador', 'jugadores')} con minutos${x.fijos ? `, ${plural(x.fijos, 'fijo')}` : ''}${x.cambia != null ? `. Cambia ${cifra(x.cambia, 1)} titulares de un partido a otro` : ''}`,
};
const fila = (t, v) => html`<li><span>${t}</span><b>${v}</b></li>`;
export const puntos = v => `${cifra(v, 1)} ${v === 1 ? 'punto' : 'puntos'}`;

function sitios(l) {
  const [casa, fuera] = l;
  return bloque('sitios', 'En su campo y fuera', `${puntos(casa.puntos)} por partido en casa y ${cifra(fuera.puntos, 1)} fuera`, html`<div class="in-vs">${l.map(x => html`<div class="${x.toca && 'manda'}"><h3>${x.k === 'LOCAL' ? 'En su campo' : 'Fuera'}<small>${plural(x.n, 'partido')}${x.toca && ' · como el nuestro'}</small></h3>
    ${x.n > 0 && html`${bed(x.b)}<ul class="pv-cuentas">${fila('Marca', cifra(x.favor, 1))}${fila('Encaja', cifra(x.contra, 1))}${fila('A cero', x.cero)}</ul>`}</div>`)}</div>`);
}
export const ZONAS = { alta: 'Los de arriba', media: 'Los de en medio', baja: 'Los de abajo' };
function zonas(l) {
  const con = l.filter(x => x.n >= I.muestra).sort((a, b) => b.puntos - a.puntos), claro = con.length > 1 && con[0].puntos - con.at(-1).puntos >= I.umbralPuntos;
  return bloque('zonas', 'Según contra quién', claro ? `Rinde más contra ${ZONAS[con[0].k].toLowerCase()} y menos contra ${ZONAS[con.at(-1).k].toLowerCase()}` : 'Contra los de arriba, los de en medio y los de abajo', html`<ul class="pv-zonas">${l.map(x => html`<li><h3>${ZONAS[x.k]}<small>${x.n > 0 ? `${puntos(x.puntos)} · marca ${cifra(x.favor, 1)} · encaja ${cifra(x.contra, 1)}` : 'Aún no se ha cruzado con ninguno'}</small></h3>${x.toca && html`<em>Aquí estamos</em>`}${x.n > 0 && bed(x.b)}</li>`)}</ul>`);
}
function raros(l, n) {
  return bloque('raros', 'Resultados inusuales', l.length ? `${plural(l.length, 'partido')} de ${n} que no se ${l.length === 1 ? 'esperaba' : 'esperaban'}` : 'Ninguno: rinde como dice la clasificación', l.length ? html`<ul class="pv-ultimos pv-todos">${l.map(x => html`<li>${marcaResultado(x)}<span><strong>${nombreEquipo(x.rival)}</strong><small>${[x.jornada && `J${x.jornada}`, x.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'].filter(Boolean).join(' · ')}</small><small>${x.motivo}</small></span><b>${x.goles_favor}-${x.goles_contra}</b></li>`)}</ul>`
    : html`<p class="in-nota">Ni ganó a uno muy por encima, ni perdió con uno muy por debajo, ni tiene una goleada fuera de lo normal.</p>`);
}
export const VAN = { gana: 'Ganando', empata: 'Empatando', pierde: 'Perdiendo' };
function partes(x) {
  const max = Math.max(1, ...x.favor, ...x.contra), [g, , d] = x.descanso, peor = d.n >= g.n ? d : g;
  return bloque('partes', 'Las dos partes y el descanso', peor.n ? `Llega ${VAN[peor.k].toLowerCase()} al descanso en ${peor.n} de ${plural(x.n, 'partido')}` : `En ${plural(x.n, 'partido')}`, html`
    <div class="in-vs">${['Primera parte', 'Segunda parte'].map((t, i) => html`<div><h3>${t}</h3><ul class="pv-barras"><li><span>Marca</span>${barra(x.favor[i] / max)}<b>${x.favor[i]}</b></li><li class="pv-mal"><span>Encaja</span>${barra(x.contra[i] / max)}<b>${x.contra[i]}</b></li></ul></div>`)}</div>
    <h3 class="pv-sub">Si llega al descanso…</h3><ul class="pv-zonas">${x.descanso.map(y => html`<li><h3>${VAN[y.k]}<small>${y.n ? plural(y.n, 'vez', 'veces') : 'Ninguna vez'}</small></h3>${y.n > 0 && bed(y.b)}</li>`)}</ul>`);
}
function cambios(x) {
  const max = Math.max(1, ...x.tramos.map(t => t.n));
  return bloque('cambios', 'Sus cambios', resumenDe.cambios(x), html`
    <ul class="pv-barras pv-cuando">${x.tramos.map((t, i) => html`<li><span>${i ? `Del ${t.desde} al ${t.hasta}` : 'Hasta el descanso'}</span>${barra(t.n / max)}<b>${t.n}</b></li>`)}</ul>
    <h3 class="pv-sub">Quién sale del banquillo<small>${x.goles ? `${plural(x.goles, 'gol', 'goles')} de quienes entraron` : 'Sin goles de quienes entraron'}</small></h3>
    <ul class="pv-gente">${x.entran.map(y => html`<li><b class="pv-dorsal">${y.jugador.dorsal ?? '–'}</b><span><strong>${y.jugador.nombre}</strong><small>${[`Entró en ${plural(y.n, 'partido')}`, y.goles > 0 && plural(y.goles, 'gol', 'goles')].filter(Boolean).join(' · ')}</small></span></li>`)}</ul>`);
}
export const papel = j => (j.papel === 'fijo' ? 'Fijo' : j.papel === 'rota' ? 'Alterna' : j.titular ? 'Ahora suplente' : 'Suplente');
function plantilla(x) {
  return bloque('plantilla', 'Toda su plantilla', resumenDe.plantilla(x), html`
    <table class="pv-tabla"><thead><tr><th scope="col" aria-label="Dorsal"></th><th scope="col">Jugador</th><th scope="col" title="Veces titular">Tit.</th><th scope="col" title="Minutos">Min</th><th scope="col">Goles</th><th scope="col" title="Tarjetas">Tarj.</th></tr></thead>
    <tbody>${x.lista.map(j => html`<tr><td>${j.dorsal ?? '–'}</td><th scope="row">${j.nombre}<small>${[j.portero && 'Portero', papel(j)].filter(Boolean).join(' · ')}</small></th><td>${j.titular}</td><td>${j.minutos}</td><td>${j.goles || '–'}</td><td>${j.amarillas || j.rojas ? html`${j.amarillas > 0 && html`<i class="tarjeta amarilla"></i>${j.amarillas}`}${j.rojas > 0 && html` <i class="tarjeta roja"></i>${j.rojas}`}` : '–'}</td></tr>`)}</tbody></table>
    <p class="in-nota">Fijo: titular en al menos el ${pc(P.fijo)} de sus últimos partidos. Alterna: titular en alguno. Ahora suplente: lo fue antes.</p>`);
}
const marcadores = l => l.map(x => html`<span class="pv-marca" title="${x.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}">${marcaResultado(x)}<b>${x.goles_favor}-${x.goles_contra}</b></span>`);
function comunes(x) {
  return bloque('comunes', 'Contra los mismos rivales', `En los ${x.lista.length} que ya hemos jugado los dos: ellos, ${plural(x.suyo.suma, 'punto')}; nosotros, ${x.nuestro.suma}`, html`
    <table class="pv-tabla pv-comunes"><thead><tr><th scope="col">Rival</th><th scope="col">Ellos</th><th scope="col">${CLUB.siglas}</th></tr></thead>
    <tbody>${x.lista.map(y => html`<tr><th scope="row">${nombreEquipo(y.rival)}</th><td>${marcadores(y.suyos)}</td><td>${marcadores(y.mios)}</td></tr>`)}</tbody></table>`);
}
function partidos(l) {
  const conGoles = l.some(x => x.marcan.length);
  return bloque('partidos', 'Todos sus partidos', conGoles ? 'Con sus goleadores, el minuto y el dibujo' : `Los ${l.length} de esta liga`, html`<ul class="pv-ultimos pv-todos">${l.map(x => html`<li>${marcaResultado(x)}<span><strong>${nombreEquipo(x.rival)}</strong><small>${[x.jornada && `J${x.jornada}`, x.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera', dia(x.fecha), x.dibujo].filter(Boolean).join(' · ')}</small>${x.marcan.length > 0 && html`<small>${x.marcan.map(m => `${m.nombre} ${m.minutos.map(n => `${n}′`).join(', ')}`).join(' · ')}</small>`}</span><b>${x.goles_favor}-${x.goles_contra}</b></li>`)}</ul>`);
}

/** El planteamiento: qué hacer, y debajo el dato que lo sostiene. */
export const planteamiento = l => l.length > 0 && html`<section class="panel in-panel pv-plan"><header><h2>${P.titulos.plan}</h2></header><ol>${l.map(x => html`<li><strong>${x.titulo}</strong><small>${x.detalle}</small></li>`)}</ol></section>`;

export const masDatos = (m, n) => html`<h2 class="pv-mas">${P.titulos.detalle}</h2><div class="in-rejilla pv-mas-rejilla">
  <div class="pv-col">${m.sitios.some(x => x.n) && sitios(m.sitios)}${m.partes && partes(m.partes)}</div>
  <div class="pv-col">${m.zonas.length > 0 && zonas(m.zonas)}${m.cambios && cambios(m.cambios)}</div>
  <div class="pv-col">${n > I.muestra && raros(m.raros, n)}${m.comunes.lista.length > 0 && comunes(m.comunes)}</div>
</div><div class="in-rejilla pv-mas-rejilla pv-dos"><div class="pv-col">${m.plantilla && plantilla(m.plantilla)}</div><div class="pv-col">${partidos(m.partidos)}</div></div>`;
