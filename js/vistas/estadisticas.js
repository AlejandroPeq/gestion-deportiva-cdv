// Datos: qué cuentan los números de la temporada. Cálculos en js/insights.js.
import { estado, config } from '../datos.js';
import { partidosTemporada, jugados, balance, estadisticas, clasificar, resultado, APUNTES } from '../calculos.js';
import { perfilGrupo, perfilJugador, puntosCon, parejas, conApuntes, acumulado, casaFuera, conYSin, matriz, titularesEquipo, titularesJugadores, decimal } from '../insights.js';
import { html, icono, vacio, fichas, plural, dia, alias, aliasCorto, partirNombre, avatar } from '../ui.js';
import { COMPETICION, nombreEquipo, tablaLiga, listaLarga, bloque, verBloque, deslizarBloque } from './comunes.js';
import { leyenda, aranaDoble, anillo } from '../graficos.js';
import { tono } from '../marca.js';

const RANKINGS = { minutos: 'Minutos', goles: 'Goles', titular: 'Titular', partidos: 'Partidos', convocatorias: 'Convocado', asistencias: 'Asistencias', tiros: 'Disparos', disparos: 'A puerta', corners: 'Córners', saques_puerta: 'Saques de puerta', faltas: 'Faltas', fueras_juego: 'Fueras de juego', amarillas: 'Amarillas', rojas: 'Rojas' };
let campo = 'minutos', competicion = 'TODAS';
let ritmo = 1;          // puesto con el que se compara la carrera de puntos (0 = media del grupo)
let parada = null;      // partido elegido en la carrera
const panel = { equipo: 'grupo', jugadores: 'perfil' }; // pestaña abierta en cada vista
let perfil = [];        // uno o dos jugadores en la araña
let equipo = null;      // equipo elegido en el mapa del grupo

const resumen = p => `${jornadaDe(p)} · ${p.goles_favor}-${p.goles_contra} ${p.local_visitante === 'LOCAL' ? 'en casa con' : 'fuera con'} ${nombreEquipo(p.rival)}`;
const jornadaDe = p => (p.jornada ? `J${p.jornada}` : dia(p.fecha));
const conSigno = n => `${n > 0 ? '+' : ''}${decimal(n)}`;

const frente = d => (Math.abs(d) < .05 ? 'justo al' : html`<b>${decimal(Math.abs(d))}</b> por ${d > 0 ? 'encima' : 'debajo'} del`);
/** Nombre corto; si dos jugadores se llaman igual, con la inicial del apellido. */
const corto = j => {
  const n = aliasCorto(j);
  return estado.jugadores.filter(x => aliasCorto(x) === n).length > 1 && !j.apodo ? `${n} ${partirNombre(j).pequeno.charAt(0).toUpperCase()}.` : n;
};

// ---- Titulares ------------------------------------------------------------------
const dibujo = t => (t.puntos ? html`<span class="dt-puntos">${t.puntos.map(x => html`<i class="${x && 'si'}"></i>`)}</span>`
  : t.puesto ? html`<span class="dt-puntos">${Array.from({ length: t.puesto[1] }, (_, i) => html`<i class="${i + 1 === t.puesto[0] && 'si alto'}"></i>`)}</span>`
  : html`<span class="dt-parte"><i style="width:${t.parte * 100}%"></i></span>`);

const titulares = lista => lista.length > 0 && html`<section aria-label="Titulares"><ul class="dt-titulares">${lista.map(t => html`<li>
  <strong>${t.cifra}</strong><h3>${t.titulo}</h3><p>${t.detalle}</p>${dibujo(t)}</li>`)}</ul></section>`;

// ---- Equipo -----------------------------------------------------------------------
/** Puntos acumulados frente al ritmo de otro puesto de la tabla. */
function carrera(ps, tabla, mio) {
  const pasos = acumulado(ps), n = pasos.length, mios = pasos.at(-1).total;
  const otros = tabla.filter(f => f !== mio && f.pj);
  const porPartido = f => f.puntos / f.pj;
  const rival = ritmo && otros.find(f => f.posicion === ritmo);
  const marca = !otros.length ? null : rival ? porPartido(rival) : otros.reduce((t, f) => t + porPartido(f), 0) / otros.length;
  const max = Math.max(mios, (marca ?? 0) * n) * 1.06;
  const x = i => i / n * 100, y = v => 100 - v / max * 100;
  const linea = [0, ...pasos.map(p => p.total)].map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const i = pasos.findIndex(p => p.partido.id === parada), ver = pasos[i] ?? pasos.at(-1), cual = i < 0 ? n : i + 1;
  const dif = marca && ver.total - marca * cual;
  const final = Math.round(mios / n * ps.length);
  return html`<section class="panel dt-carrera">
    <header><h2>${mios}<small>${mios === 1 ? 'punto' : 'puntos'} en ${plural(n, 'partido')}</small></h2>
      <p>${ps.length > n && `A este ritmo acabaríamos la liga con unos ${final}.`}</p></header>
    ${otros.length > 0 && fichas('ritmo', [...otros.filter(f => f.posicion <= 5).map(f => [f.posicion, f.posicion === 1 ? 'Líder' : `${f.posicion}.º`]), [0, 'Media']], rival ? ritmo : 0, 'Comparar con el ritmo de')}
    <div class="dt-pista">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,100 ${linea} 100,100"/>
        ${marca != null && html`<line x1="0" y1="100" x2="100" y2="${y(marca * n)}"/>`}<polyline points="${linea}"/></svg>
      ${pasos.map((p, k) => html`<button type="button" data-accion="parada" data-valor="${p.partido.id}" aria-pressed="${String(k + 1 === cual)}" aria-label="${resumen(p.partido)}, ${p.total} puntos"
        style="left:${x(k + .5)}%;width:${100 / n}%"><i class="${resultado(p.partido)}" style="top:${y(p.total)}%"></i></button>`)}
    </div>
    <p class="dt-lectura"><strong>${resumen(ver.partido)}</strong><span>${plural(ver.total, 'punto')}${marca != null && html`, ${frente(dif)} ritmo ${rival ? `de ${nombreEquipo(rival.equipo)}` : 'medio del grupo'}`}</span></p>
    ${marca != null && html`<ul class="dt-claves"><li><i class="nos"></i>Nosotros</li><li><i></i>${rival ? nombreEquipo(rival.equipo) : 'Media del grupo'}</li></ul>`}
    <ul class="dt-claves">${[['V', 'Victoria'], ['E', 'Empate'], ['D', 'Derrota']].map(([r, t]) => html`<li><b class="${r}"></b>${t}</li>`)}</ul>
  </section>`;
}

/** A favor hacia arriba y en contra hacia abajo. Cada partido enlaza a su detalle. */
function goles(ps, b) {
  const max = Math.max(1, ...ps.flatMap(p => [p.goles_favor, p.goles_contra]));
  return html`<section class="dt-goles"><h2>Goles por partido</h2><figure class="grafica" style="--max:${max}"><figcaption><span style="--c:var(--azul)">${b.gf} a favor</span><span style="--c:var(--empata)">${b.gc} en contra</span></figcaption>
    <ol>${ps.map(p => html`<li><a href="#/partido/${p.id}" title="${dia(p.fecha)}, ${nombreEquipo(p.rival)}: ${p.goles_favor} a favor, ${p.goles_contra} en contra" aria-label="${nombreEquipo(p.rival)}: ${p.goles_favor} a favor, ${p.goles_contra} en contra">
      <span class="barra favor" style="--n:${p.goles_favor}">${p.goles_favor}<i></i></span><span class="barra contra" style="--n:${p.goles_contra}">${p.goles_contra}<i></i></span>
      <small>${jornadaDe(p)}</small></a></li>`)}</ol></figure></section>`;
}

/** Araña con nuestro puesto en cada faceta frente al equipo elegido en el ritmo de puntos. */
function grupo(tabla, mio) {
  const otro = ritmo && tabla.find(f => f.posicion === ritmo && f !== mio), ejes = perfilGrupo(tabla, mio, otro);
  if (!ejes.length) return '';
  const opciones = tabla.filter(f => f !== mio && f.pj && f.posicion <= 5).map(f => [f.posicion, f.posicion === 1 ? 'Líder' : `${f.posicion}.º`]);
  return html`<section><h2>Nuestro perfil en el grupo</h2><p class="panel-nota">Puesto en cada faceta. Cuanto más cerca del borde, mejor.</p>
    ${fichas('ritmo', [...opciones, [0, 'Media']], otro ? ritmo : 0, 'Comparar con')}
    ${aranaDoble(ejes, `Nuestro puesto en el grupo: ${ejes.map(e => `${e.texto} ${e.valor}`).join(', ')}`)}
    ${leyenda([{ texto: 'Nosotros', color: 'var(--azul)' }, { texto: otro ? nombreEquipo(otro.equipo) : 'Mitad de la tabla', color: '#fff' }])}</section>`;
}

/** Disparos y faltas de cada partido en que se apuntaron. */
function juego(ps) {
  const lista = conApuntes(estado, ps);
  if (!lista.length) return estado.esEditor && html`<section><h2>Disparos y faltas</h2><p class="nota">Apúntalos desde cada partido, en el botón Datos, y aquí verás su evolución.</p></section>`;
  const n = c => lista.reduce((t, x) => t + x[c], 0), max = Math.max(1, ...lista.flatMap(x => [x.tiros, x.faltas]));
  return html`<section class="dt-goles"><h2>Disparos y faltas</h2><p class="panel-nota">${lista.length < jugados(ps).length ? `En los ${lista.length} partidos con datos apuntados` : 'En todos los partidos'}.</p>
    <figure class="grafica" style="--max:${max}"><figcaption><span style="--c:var(--azul)">${plural(n('tiros'), 'disparo')}</span><span style="--c:var(--empata)">${plural(n('faltas'), 'falta')}</span></figcaption>
    <ol>${lista.map(({ partido: p, tiros, faltas }) => html`<li><a href="#/partido/${p.id}" aria-label="${nombreEquipo(p.rival)}: ${plural(tiros, 'disparo')} y ${plural(faltas, 'falta')}"><span class="barra favor" style="--n:${tiros}">${tiros}<i></i></span><span class="barra contra" style="--n:${faltas}">${faltas}<i></i></span><small>${jornadaDe(p)}</small></a></li>`)}</ol></figure>
    ${n('tiros') > 0 && html`<div class="podio-anillos"><section><h2>Dónde van</h2>${anillo([{ valor: n('disparos'), color: 'var(--azul)' }], n('tiros'), `${Math.round(n('disparos') / n('tiros') * 100)}%`, 'a puerta')}
      ${leyenda([{ texto: 'A puerta', valor: n('disparos'), color: 'var(--azul)' }, { texto: 'Fuera', valor: n('disparos_fuera'), color: 'var(--sup-3)' }])}<p class="panel-pie">${decimal(n('tiros') / lista.length)} disparos por partido</p></section></div>`}
    <ul class="su-juego tres">${APUNTES.filter(a => ['corners', 'saques_puerta', 'fueras_juego'].includes(a.campo)).map(a => html`<li class="${!n(a.campo) && 'cero'}">${icono(a.icono)}<b>${n(a.campo)}</b><span>${a.texto}</span></li>`)}</ul></section>`;
}

/** Cada equipo del grupo según lo que marca (derecha) y lo que encaja (arriba, menos). */
function mapa(tabla, mio) {
  const t = tabla.filter(f => f.pj);
  if (!mio?.pj || t.length < 5) return '';
  const f = t.map(e => ({ e, a: e.gf / e.pj, d: e.gc / e.pj }));
  const escala = k => { const v = f.map(p => p[k]), a = Math.min(...v), b = Math.max(...v); return x => 7 + (x - a) / (b - a || 1) * 86; };
  const x = escala('a'), y = escala('d'), med = k => f.reduce((s, p) => s + p[k], 0) / f.length;
  const ver = f.find(p => p.e.rffm_equipo === equipo) ?? f.find(p => p.e === mio);
  return html`<section><h2>El mapa del grupo</h2><p class="panel-nota">Toca un punto para ver el equipo</p>
    <span class="dt-eje">↑ Encaja menos</span><div class="dt-mapa">
      <s style="left:${x(med('a'))}%"></s><s class="h" style="top:${y(med('d'))}%"></s>
      ${f.map(p => html`<button type="button" data-accion="equipo" data-valor="${p.e.rffm_equipo}" class="${p.e === mio && 'nos'}" aria-pressed="${String(p === ver)}" aria-label="${nombreEquipo(p.e.equipo)}: ${decimal(p.a)} goles a favor y ${decimal(p.d)} en contra por partido" style="left:${x(p.a)}%;top:${y(p.d)}%"><i>${p.e === mio ? 'CDV' : p.e.posicion}</i></button>`)}</div><span class="dt-eje derecha">Marca más →</span>
    <p class="dt-lectura"><strong>${ver.e.posicion}.º ${nombreEquipo(ver.e.equipo)}</strong><span>Marca <b>${decimal(ver.a)}</b> y encaja <b>${decimal(ver.d)}</b> por partido</span></p></section>`;
}

function lados(ps) {
  const [c, f] = casaFuera(ps);
  if (!c.pj || !f.pj) return '';
  const balanceDe = l => `${l.b.v}G ${l.b.e}E ${l.b.d}P`;
  return html`<section><h2>En casa y fuera</h2>
    <div class="dt-lados"><span><b>Casa</b><small>${balanceDe(c)}</small></span><span><b>Fuera</b><small>${balanceDe(f)}</small></span></div>
    <ul class="dt-mariposa">${[['Puntos', 'puntos'], ['Goles a favor', 'favor'], ['Goles en contra', 'contra']].map(([t, k]) => {
      const max = Math.max(c[k], f[k]) || 1;
      return html`<li><small>${t} por partido</small><span><b>${decimal(c[k])}</b><i style="--n:${c[k] / max}"></i><i style="--n:${f[k] / max}"></i><b>${decimal(f[k])}</b></span></li>`;
    })}</ul></section>`;
}

function tarjetas(m) {
  // Las del banquillo (supabase/24) cuentan como del equipo, igual que en el acta.
  const banquillo = id => (estado.tecnicos_partido ?? []).filter(t => t.partido_id === id);
  const por = m.partidos.map((p, i) => ({ p, a: m.filas.reduce((t, f) => t + (f.celdas[i]?.amarillas ?? 0), 0) + banquillo(p.id).reduce((t, x) => t + (x.amarillas ?? 0), 0),
    r: m.filas.filter(f => f.celdas[i]?.roja).length + banquillo(p.id).filter(x => x.roja).length }));
  const a = por.reduce((t, x) => t + x.a, 0), r = por.reduce((t, x) => t + x.r, 0);
  if (!a && !r) return '';
  const ids = new Set(m.partidos.map(p => p.id)), deTecnicos = (estado.tecnicos_partido ?? []).filter(t => ids.has(t.partido_id)).reduce((n, t) => n + (t.amarillas ?? 0) + (t.roja ? 1 : 0), 0);
  return html`<section><h2>Tarjetas</h2><p class="dt-cifra"><strong>${decimal((a + r) / por.length)}</strong><span>por partido: ${plural(a, 'amarilla')}${r > 0 && ` y ${plural(r, 'roja')}`}${deTecnicos > 0 && `, ${deTecnicos} del cuerpo técnico`}</span></p>
    ${r > 0 && leyenda([{ texto: 'Amarilla', color: 'var(--amarilla)' }, { texto: 'Roja', color: 'var(--roja)' }])}
    <ol class="dt-tarjetas">${por.map(x => html`<li aria-label="${jornadaDe(x.p)}: ${plural(x.a, 'amarilla')}, ${plural(x.r, 'roja')}"><span>${Array.from({ length: x.r }, () => html`<i class="roja"></i>`)}${Array.from({ length: x.a }, () => html`<i></i>`)}</span><small>${jornadaDe(x.p)}</small></li>`)}</ol></section>`;
}

// ---- Jugadores --------------------------------------------------------------------
/** Araña de un jugador frente a la media o frente a otro. Se eligen tocando las caras. */
function cara(filas, ps) {
  perfil = perfil.filter(id => filas.some(f => f.jugador.id === id));
  const a = filas.find(f => f.jugador.id === perfil[0]) ?? filas[0], b = filas.find(f => f.jugador.id === perfil[1]);
  const ejes = perfilJugador(filas, a, b, puntosCon(estado, ps));
  if (!ejes.length) return '';
  const marca = j => (j.id === a.jugador.id ? 'uno' : j.id === b?.jugador.id ? 'dos' : '');
  return html`<section><h2>${b ? 'Cara a cara' : 'Perfil del jugador'}</h2><p class="panel-nota">${b ? 'Toca a otro para cambiar la comparación.' : 'Toca a otro para compararlos.'} El borde es el mejor del equipo.</p>
    <div class="dt-caras" role="group" aria-label="Jugadores">${filas.map(({ jugador: j }) => html`<button type="button" class="${marca(j)}" data-accion="perfil" data-valor="${j.id}" aria-pressed="${String(!!marca(j))}" aria-label="${alias(j)}">${avatar(j)}<small>${corto(j)}</small></button>`)}</div>
    ${aranaDoble(ejes, `${alias(a.jugador)}: ${ejes.map(e => `${e.texto} ${e.valor}`).join(', ')}`)}
    ${leyenda([{ texto: alias(a.jugador), color: 'var(--azul)' }, { texto: b ? alias(b.jugador) : 'Media del equipo', color: '#fff' }])}
    ${ejes.some(e => e.texto === 'Puntos') && html`<p class="panel-pie">Puntos: los que suma el equipo por partido cuando juega.</p>`}</section>`;
}

/** De qué línea salen los goles, dibujado sobre el campo. */
function porLineas(filas) {
  const lineas = [['DEL', 'Delanteros'], ['MED', 'Centrocampistas'], ['DEF', 'Defensas'], ['POR', 'Porteros']].map(([k, texto]) => ({ k, texto, n: filas.filter(f => f.jugador.posicion === k).reduce((t, f) => t + f.goles, 0) }));
  const n = lineas.reduce((t, l) => t + l.n, 0), max = Math.max(...lineas.map(l => l.n));
  if (n < 3) return '';
  return html`<section><h2>De dónde salen los goles</h2><ul class="dt-lineas">${lineas.filter(l => l.k !== 'POR' || l.n).map(l => html`<li style="--n:${l.n / max}"><strong>${Math.round(l.n / n * 100)} %</strong><span>${l.texto}</span><b>${plural(l.n, 'gol', 'goles')}</b></li>`)}</ul></section>`;
}

/** Disparos y goles de cada uno, solo en los partidos con disparos apuntados. */
function punteria(ps) {
  const con = conApuntes(estado, ps).filter(x => x.tiros).map(x => x.partido);
  const lista = estadisticas(estado, con).filter(f => f.jugador && f.tiros > 0).sort((a, b) => b.tiros - a.tiros || b.goles - a.goles).slice(0, 6);
  if (!lista.length) return '';
  return html`<section><h2>Puntería</h2>${leyenda([{ texto: 'Gol', color: '#fff' }, { texto: 'A puerta', color: 'var(--azul)' }, { texto: 'Fuera', color: 'var(--sup-3)' }])}
    <ul class="dt-tiro">${lista.map(f => html`<li><a href="#/jugador/${f.jugador.id}">${avatar(f.jugador)}<span><span><strong>${alias(f.jugador)}</strong><small>${plural(f.goles, 'gol', 'goles')} de ${plural(Math.max(f.tiros, f.goles), 'disparo')}</small></span>
      <span class="dt-balas">${Array.from({ length: Math.min(Math.max(f.tiros, f.goles), 24) }, (_, i) => html`<i class="${i < f.goles ? 'gol' : i < f.disparos && 'puerta'}"></i>`)}</span></span></a></li>`)}</ul></section>`;
}

/** Las parejas de titulares con las que más puntos se suman. */
function duos(ps) {
  const lista = parejas(estado, ps).slice(0, 5);
  if (!lista.length) return '';
  const j = id => estado.jugadores.find(x => x.id === id);
  return html`<section><h2>Las mejores parejas</h2><p class="panel-nota">Puntos por partido cuando los dos salen de titulares, de 0 a 3</p>
    <ul class="dt-duos">${lista.filter(d => d.ids.every(j)).map(d => html`<li><span>${d.ids.map(id => html`<a href="#/jugador/${id}" aria-label="${alias(j(id))}">${avatar(j(id))}</a>`)}</span>
      <span class="cuerpo"><strong>${d.ids.map(id => corto(j(id))).join(' y ')}</strong><small>${plural(d.n, 'partido')} juntos</small><i style="--n:${d.media / 3}"></i></span><b>${decimal(d.media)}</b></li>`)}</ul></section>`;
}

function goleadores(filas) {
  const lista = filas.filter(f => f.goles > 0).sort((a, b) => b.goles - a.goles || a.minutos - b.minutos);
  if (!lista.length) return '';
  return html`<section><h2>Quién marca</h2>
    <ul class="dt-burbujas">${lista.map(f => html`<li style="--g:${f.goles / lista[0].goles}"><a href="#/jugador/${f.jugador.id}" aria-label="${alias(f.jugador)}: ${plural(f.goles, 'gol', 'goles')}">${avatar(f.jugador)}<b>${f.goles}</b><small>${corto(f.jugador)}</small></a></li>`)}</ul></section>`;
}

const filaMinutos = (f, n) => html`<li><a href="#/jugador/${f.jugador.id}">${corto(f.jugador)}</a>${f.celdas.map((c, i) => html`<i class="${!c?.minutos ? 'no' : c.titular ? 'tit' : 'sup'}" style="--m:${Math.min((c?.minutos ?? 0) / 90, 1)}">${c?.goles > 0 && c.goles}</i>`)}<b>${f.minutos}′</b></li>`;
/** Quién ha jugado cada partido y cuánto. */
function rotacion(m) {
  const cab = html`<li class="dt-cab" aria-hidden="true"><span></span>${m.partidos.map(p => html`<small>${p.jornada ?? ''}</small>`)}<span></span></li>`;
  const primeros = html`<ol>${cab}${m.filas.slice(0, 11).map(filaMinutos)}</ol>`;
  const caja = x => html`<div class="dt-matriz" style="--col:${m.partidos.length}" tabindex="0" role="group" aria-label="Minutos por jornada">${x}</div>`;
  return html`<section><h2>Quién juega cada jornada</h2>
    ${leyenda([{ texto: 'Titular', color: 'var(--gana)' }, { texto: 'Sale del banquillo', color: 'var(--empata)' }])}
    ${m.filas.length > 11 ? listaLarga({ clave: 'rotacion', primeros, resto: html`<ol>${m.filas.slice(11).map(filaMinutos)}</ol>`, texto: `Ver ${plural(m.filas.length - 11, 'jugador', 'jugadores')} más`, envolver: caja }) : caja(primeros)}
    <p class="panel-pie">Cuanto más llena la casilla, más minutos. El número son los goles.</p></section>`;
}

function efecto(ps) {
  const todos = conYSin(estado, ps), buenos = todos.filter(f => f.efecto > 0).slice(0, 5);
  if (!buenos.length) return '';
  const fila = f => html`<li><a href="#/jugador/${f.jugador.id}">${avatar(f.jugador)}<span class="dt-ef"><span><strong>${alias(f.jugador)}</strong><b>${conSigno(f.efecto)}</b></span>
    <span class="dt-hilo" style="--a:${Math.min(f.con, f.sin) / 3};--b:${Math.max(f.con, f.sin) / 3}"><i class="sin" style="left:${f.sin / 3 * 100}%"></i><i class="con" style="left:${f.con / 3 * 100}%"></i></span>
    <small>${decimal(f.con)} puntos de titular (${f.n}) · ${decimal(f.sin)} sin él en el once (${f.m})</small></span></a></li>`;
  const primeros = html`<ul class="dt-efecto">${buenos.map(fila)}</ul>`;
  return html`<section><h2>Los talismanes</h2><p class="panel-nota">Puntos por partido del equipo, de 0 a 3</p>
    ${leyenda([{ texto: 'De titular', color: '#fff' }, { texto: 'Sin él en el once', color: tono('#6a7290') }])}
    ${estado.esEditor && todos.length > buenos.length
      ? listaLarga({ clave: 'talismanes', primeros, resto: html`<ul class="dt-efecto">${todos.slice(buenos.length).map(fila)}</ul>`, texto: 'Ver a los demás (solo gestores)' }) : primeros}
    <p class="panel-pie">Son pocos partidos: es una pista, no una nota.</p></section>`;
}

function ranking(ps) {
  const stats = estadisticas(estado, ps), hay = Object.entries(RANKINGS).filter(([c]) => stats.some(s => s[c] > 0));
  if (!hay.length) return '';
  const c = hay.some(([k]) => k === campo) ? campo : hay[0][0];
  const lista = clasificar(stats.filter(s => s.jugador).map(s => ({ jugador: s.jugador, valor: s[c] })));
  const fila = f => html`<li><a href="#/jugador/${f.jugador.id}"><span class="carrera-puesto">${f.puesto}</span>${avatar(f.jugador)}<span class="carrera-cuerpo"><span><strong>${alias(f.jugador)}</strong><b>${f.valor}${c === 'minutos' && '′'}</b></span>
    <span class="carrera-barra"><i style="width:${f.valor / lista[0].valor * 100}%"></i></span></span></a></li>`;
  const primeros = html`<ol class="carrera">${lista.slice(0, 6).map(fila)}</ol>`;
  return html`<section class="dt-ranking" style="--c:var(--gana)"><h2>Ranking</h2>${fichas('ranking', hay, c, 'Estadística')}
    ${lista.length > 6 ? listaLarga({ clave: 'ranking', primeros, resto: html`<ol class="carrera">${lista.slice(6).map(fila)}</ol>`, texto: `Ver ${plural(lista.length - 6, 'jugador', 'jugadores')} más` }) : primeros}</section>`;
}

/** Contenido de una pestaña, o nada si todas sus partes están vacías. */
const junto = (...partes) => { const hay = partes.filter(Boolean); return hay.length > 0 && html`${hay}`; };
/** La cara elegida, a la vista en su tira. */
function verCaras(el) {
  const tira = el.querySelector('.dt-caras'), b = tira?.querySelector('.dos') ?? tira?.querySelector('.uno');
  if (b) tira.scrollLeft = b.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2;
}

export default {
  seccion: 'estadisticas',
  pestanas: [['estadisticas', 'Equipo'], ['estadisticas/jugadores', 'Jugadores']],
  titulo: () => 'Datos',
  acciones: {
    'datos-equipo'(b) { panel.equipo = b.dataset.valor; verBloque(b.closest('.bloque'), panel.equipo); },
    'datos-jugadores'(b) { panel.jugadores = b.dataset.valor; verBloque(b.closest('.bloque'), panel.jugadores); verCaras(document); },
    perfil(b) {
      const id = b.dataset.valor, primero = document.querySelector('.dt-caras .uno')?.dataset.valor;
      perfil = id === primero ? (perfil[1] ? [perfil[1]] : perfil) : id === perfil[1] ? [primero] : [primero, id];
      return 'repintar';
    },
    ranking: b => { campo = b.dataset.valor; return 'repintar'; },
    competicion: b => { competicion = b.dataset.valor; return 'repintar'; },
    ritmo: b => { ritmo = Number(b.dataset.valor); return 'repintar'; },
    parada: b => { parada = b.dataset.valor; return 'repintar'; },
    equipo: b => { equipo = Number(b.dataset.valor); return 'repintar'; },
  },
  pintar([pestana]) {
    const todos = partidosTemporada(estado);
    const hay = Object.entries(COMPETICION).filter(([c]) => todos.some(p => p.competicion === c));
    if (!hay.some(([c]) => c === competicion)) competicion = 'TODAS';
    const ps = todos.filter(p => competicion === 'TODAS' || p.competicion === competicion);
    const b = balance(ps);
    const liga = ['TODAS', 'LIGA'].includes(competicion) ? ps.filter(p => p.competicion === 'LIGA') : [];
    const tabla = liga.length ? tablaLiga(estado, config()) : [];
    const mio = tabla.find(f => f.rffm_equipo === config()?.rffm_equipo);
    const m = matriz(estado, ps);
    const sinActas = vacio('Aún no hay actas', 'Los datos de los jugadores llegan con el acta de cada partido.');
    return html`<div class="dt">
      <header class="titulo-vista"><h1>Datos</h1></header>
      ${hay.length > 1 && fichas('competicion', [['TODAS', 'Todas'], ...hay], competicion, 'Competición')}
      ${!b.pj ? vacio('Aún no hay partidos jugados', 'Los datos aparecerán con el primer resultado.')
        : pestana ? (!m.filas.length ? sinActas : html`${titulares(titularesJugadores(estado, ps))}
          ${bloque({ accion: 'datos-jugadores', actual: panel.jugadores, etiqueta: 'Datos de los jugadores', paneles: [
            ['perfil', 'Perfil', junto(cara(m.filas, ps))], ['gol', 'Gol', junto(goleadores(m.filas), porLineas(m.filas), punteria(ps))],
            ['minutos', 'Minutos', junto(rotacion(m))], ['duos', 'Dúos', junto(duos(ps), efecto(ps))], ['ranking', 'Ranking', junto(ranking(ps))]] })}`)
        : html`${jugados(liga).length > 0 && carrera(liga, tabla, mio)}
          ${titulares(titularesEquipo(ps, tabla, mio))}
          ${bloque({ accion: 'datos-equipo', actual: panel.equipo, etiqueta: 'Datos del equipo', paneles: [
            ['grupo', 'Grupo', junto(grupo(tabla, mio), mapa(tabla, mio))], ['goles', 'Goles', junto(goles(jugados(ps), b))],
            ['lados', 'Casa y fuera', junto(lados(ps))], ['juego', 'Juego', junto(juego(ps), tarjetas(m))]] })}`}
    </div>`;
  },
  montar(el) { verCaras(el); deslizarBloque(el.querySelector('.bloque')); },
};
