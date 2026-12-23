// Las escenas de «Tu temporada», en orden. Cada una recibe los datos de js/wrapped/calculos.js y devuelve null si no tiene nada bueno que contar.
//   { clave, fondo (azul, noche, blanco o rojo), camara: [x, y, zoom, giro] sobre el campo de 68 × 105 m, cuerpo, texto (para lectores de pantalla),
//     puntos: la figura de las partículas (js/wrapped/particulas.js) y `foco`, el elemento donde se forma, luces: true para los rayos }
import { html, avatar, aliasCorto, alias, dia, euros, imgFoto, icono, plural } from '../ui.js';
import { equipos, nombreEquipo } from '../vistas/comunes.js';
import { WRAPPED, CLUB } from '../config.js';
import { DEMARCACION } from '../calculos.js';
import { carta, datosCarta } from './carta.js';

const num = (n, clase = '') => html`<b class="wr-num ${clase}" data-sube="${n}">${n}</b>`;
const enumerar = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '');
const NOMBRE = { V: 'Victoria', E: 'Empate', D: 'Derrota' };

function portada(d) {
  const j = d.jugador;
  return { clave: 'portada', fondo: 'noche', luces: true, puntos: d.dorsal != null ? { tipo: 'texto', texto: String(d.dorsal), foco: '.wr-figura b' } : { tipo: 'estallido', foco: '.wr-figura' }, camara: [34, 52.5, 1.5, -14], texto: `${alias(j)}, ${d.edicion.pasado}`, cuerpo: html`
    <div class="wr-figura ${j.foto_url && 'con-foto'}" aria-hidden="true"><b>${d.dorsal ?? ''}</b>${j.foto_url && imgFoto(j.foto_url, { perezosa: false })}</div>
    <p class="wr-sobre">${CLUB.corto} · ${d.edicion.temporada}</p><h2 class="wr-frase">${aliasCorto(j)}, ${d.edicion.pasado}</h2>` };
}
function minutos(d) {
  if (!d.minutos) return null;
  const n = d.puestoMinutos, enteros = Math.round(d.minutos / 90);
  const nota = n === 1 ? 'Nadie del equipo ha jugado más que tú.' : n <= 5 ? `Eres el ${n}.º que más ha jugado del equipo.` : enteros >= 2 ? `Es como jugar ${enteros} partidos enteros.` : 'Y cada uno ha contado.';
  return { clave: 'minutos', fondo: 'azul', puntos: { tipo: 'anillo', foco: '.wr-aro' }, camara: [34, 52.5, 4.1, 0], texto: `Has jugado ${d.minutos} minutos. ${nota}`, cuerpo: html`
    <h2 class="wr-frase">Has estado en el campo</h2>
    <div class="wr-aro"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="100"/><circle class="lleno" cx="50" cy="50" r="46" pathLength="100" style="--p:${Math.max(2, Math.round(d.parte * 100))}"/></svg>
      ${num(d.minutos)}<span>${d.minutos === 1 ? 'minuto' : 'minutos'}</span></div>
    <p class="wr-nota">${nota}</p>` };
}
function partidos(d) {
  const n = d.juega.length;
  if (!n) return null;
  const nota = d.efecto >= .3 ? 'Contigo en el campo, el equipo suma más puntos por partido.' : d.capitan ? `En ${plural(d.capitan, 'partido')} llevaste el brazalete.` : d.titular === n && n > 1 ? 'Siempre de titular.' : d.titular ? `${d.titular} de titular${d.partidos > d.titular ? ` y ${d.partidos - d.titular} saliendo del banquillo` : ''}.` : 'Saliendo del banquillo, que también se gana así.';
  return { clave: 'partidos', fondo: 'blanco', puntos: { tipo: 'deriva', x: .05, y: .14, grande: 1.5 }, camara: [6, 6, 5, 32], texto: `Has jugado ${plural(n, 'partido')}: ${plural(d.con.V, 'victoria')}, ${plural(d.con.E, 'empate')} y ${plural(d.con.D, 'derrota')}. ${nota}`, cuerpo: html`
    <h2 class="wr-frase">Has jugado</h2><div class="wr-grande">${num(n)}<span>${n === 1 ? 'partido' : 'partidos'}</span></div>
    <ol class="wr-racha">${d.resultados.map((r, i) => html`<li class="${r}" style="--i:${i}" aria-label="${NOMBRE[r]}">${r}</li>`)}</ol>
    <p class="wr-nota">${d.con.V > 0 && html`<strong>${plural(d.con.V, 'victoria')}.</strong> `}${nota}</p>` };
}
/** Lo suyo: goles, asistencias o, si es de atrás, porterías a cero. */
function aportacion(d) {
  const atras = ['POR', 'DEF'].includes(d.jugador.posicion), porteria = d.cero > 0 && (d.jugador.posicion === 'POR' || (atras && !d.goles && (!d.asistencias || d.cero >= 3)));
  const escena = (n, frase, unidad, extra, nota, camara) => ({ clave: 'aportacion', fondo: 'rojo', luces: true, camara, puntos: { tipo: 'estallido', foco: '.enorme', cada: 2.8 }, texto: `${frase} ${n} ${unidad}. ${nota}`, cuerpo: html`
    <h2 class="wr-frase">${frase}</h2><div class="wr-grande">${num(n, 'enorme')}<span>${unidad}</span></div>${extra}<p class="wr-nota">${nota}</p>` });
  if (porteria) return escena(d.cero, 'Contigo atrás, el rival no marcó en', d.cero === 1 ? 'partido' : 'partidos', '', d.goles ? `Y encima, ${plural(d.goles, 'gol', 'goles')}.` : d.asistencias ? `Y encima, ${plural(d.asistencias, 'asistencia')}.` : d.jugador.posicion === 'POR' ? 'Tu portería, cerrada.' : 'La defensa también gana partidos.', [34, 6, 3.4, 0]);
  if (d.goles) {
    const lista = d.goleadas.slice(0, 4), quedan = d.goleadas.length - lista.length;
    return escena(d.goles, 'Has marcado', d.goles === 1 ? 'gol' : 'goles', html`<ul class="wr-lista">${lista.map(({ rival, goles }, i) => html`<li style="--i:${i}"><span>${nombreEquipo(rival)}</span>${goles > 1 && html`<b>×${goles}</b>`}</li>`)}${quedan > 0 && html`<li style="--i:4"><span>y ${quedan === 1 ? 'otro equipo' : `otros ${quedan} equipos`}</span></li>`}</ul>`,
      d.asistencias ? `Y ${plural(d.asistencias, 'asistencia')} para que marcaran otros.` : d.puestoGoles === 1 ? 'Eres el máximo goleador del equipo.' : d.goles > 1 ? `Uno cada ${d.cada} minutos.` : 'Que se lo recuerden.', [34, 6, 3.4, 0]);
  }
  if (d.asistencias) return escena(d.asistencias, 'Has dado', d.asistencias === 1 ? 'asistencia' : 'asistencias', '', d.puestoAsistencias === 1 ? 'Nadie del equipo ha dado más.' : 'Medio gol siempre es de quien da el pase.', [62, 8, 3.8, -20]);
  return null;
}
function mejor(d) {
  const p = d.mejor, x = d.enMejor;
  if (!p) return null;
  const [a, b] = equipos(p), hizo = [x.goles > 0 && plural(x.goles, 'gol', 'goles'), x.asistencias > 0 && plural(x.asistencias, 'asistencia'), p.goles_contra === 0 && d.jugador.posicion !== 'DEL' && 'Portería a cero', `${x.minutos} minutos`].filter(Boolean);
  return { clave: 'mejor', fondo: 'noche', luces: true, puntos: { tipo: 'deriva', y: .22, grande: 1.4 }, camara: [34, 88, 3, 180], texto: `Tu partido: ${a[0]} ${a[1]}, ${b[0]} ${b[1]}. ${enumerar(hizo)}`, cuerpo: html`
    <p class="wr-sobre">${p.jornada ? `Jornada ${p.jornada} · ` : ''}${dia(p.fecha)}</p><h2 class="wr-frase">Este fue tu partido</h2>
    <div class="wr-marcador">${[a, b].map(([nombre, goles]) => html`<div><span>${nombre}</span>${num(goles)}</div>`)}</div>
    <ul class="wr-hizo">${hizo.map((t, i) => html`<li style="--i:${i}">${t}</li>`)}</ul>` };
}
function socio(d) {
  if (!d.socio) return null;
  const o = d.socio.jugador;
  return { clave: 'socio', fondo: 'azul', puntos: { tipo: 'anillo', foco: '.wr-pareja', giro: .5, estira: .62, ancho: .1 }, camara: [48, 62, 4.6, 24], texto: `Con quien más has jugado es ${alias(o)}: ${d.socio.minutos} minutos juntos`, cuerpo: html`
    <h2 class="wr-frase">Tu socio en el campo</h2><div class="wr-pareja" aria-hidden="true">${avatar(d.jugador)}${avatar(o)}</div>
    <p class="wr-nombre">${alias(o)}</p><p class="wr-nota"><strong>${d.socio.minutos} minutos juntos.</strong> Con nadie has compartido más.</p>` };
}
function entrenos(d) {
  const e = d.entrenos;
  if (!e?.vino) return null;
  const nota = e.racha >= 4 ? `Tu mejor racha: ${e.racha} seguidos sin faltar.` : e.parte >= .75 ? 'Así se gana el puesto.' : 'Cada uno se nota el domingo.';
  return { clave: 'entrenos', fondo: 'blanco', puntos: { tipo: 'deriva', x: .16, y: .04, grande: 1.5 }, camara: [34, 30, 2.2, 8], texto: `Has venido a ${plural(e.vino, 'entreno')} de ${e.cuenta}. ${nota}`, cuerpo: html`
    <h2 class="wr-frase">Has entrenado</h2><div class="wr-grande">${num(e.vino)}<span>${e.vino === 1 ? 'día' : 'días'}<small>de ${e.cuenta}</small></span></div>
    <ol class="wr-dias" aria-hidden="true">${e.marcas.filter(m => m.estado).map((m, i) => html`<li class="${m.estado === 'FALTA' ? 'no' : ''}" style="--i:${i}"></li>`)}</ol>
    <p class="wr-nota">${nota}</p>` };
}
function vuelta(d) {
  const [a, b] = d.enDos ?? [];
  if (!a) return null;
  const c = [['goles', 'goles'], ['asistencias', 'asistencias'], ['minutos', 'minutos']].find(([k]) => b[k] > a[k] && (k !== 'minutos' || b[k] >= a[k] + 90));
  if (!c) return null;
  return { clave: 'vuelta', fondo: 'rojo', puntos: { tipo: 'deriva', y: .45, grande: 1.6 }, camara: [34, 52.5, 1.9, 90], texto: `En la segunda vuelta has ido a más: de ${a[c[0]]} a ${b[c[0]]} ${c[1]}`, cuerpo: html`
    <h2 class="wr-frase">En la segunda vuelta fuiste a más</h2><div class="wr-dos"><div><span>Primera</span><b class="wr-num">${a[c[0]]}</b></div>${icono('siguiente')}<div><span>Segunda</span>${num(b[c[0]])}</div></div>
    <p class="wr-nota">${c[1][0].toUpperCase() + c[1].slice(1)} en cada vuelta.</p>` };
}
function multas(d) {
  const m = d.multas;
  if (!WRAPPED.multas) return null;
  const texto = m.n ? `${plural(m.n, 'multa')}. ${m.motivos[0].n > 1 ? `Tu clásico: ${m.motivos[0].texto.toLowerCase()}.` : 'La próxima cena del equipo te lo agradece.'}` : 'Ni una multa. El tesorero no gana nada contigo.';
  return { clave: 'multas', fondo: 'noche', puntos: { tipo: 'deriva', y: -.42, grande: 2.6, color: 'oro' }, camara: [66, 100, 6, -30], texto: `Has puesto ${euros(m.euros)} en el bote. ${texto}`, cuerpo: html`
    <h2 class="wr-frase">Has puesto en el bote</h2><div class="wr-grande">${num(Math.round(m.euros), 'enorme')}<span>€</span></div><p class="wr-nota">${texto}</p>` };
}
function titulo(d) {
  return { clave: 'titulo', fondo: 'azul', luces: true, puntos: { tipo: 'estallido', foco: '.wr-titulo', cada: 2.4 }, camara: [34, 14, 2.4, -8], fiesta: true, texto: `Para el equipo, eres ${d.titulo.nombre}. ${d.titulo.frase}`, cuerpo: html`
    <h2 class="wr-frase">Para el equipo, eres</h2><p class="wr-titulo" style="--letras:${Math.max(...d.titulo.nombre.split(' ').map(x => x.length), 7)}">${d.titulo.nombre}</p><p class="wr-nota">${d.titulo.frase}</p>` };
}
/** Las cifras que van con la carta: lo que ha hecho, sin notas. */
export function cifras(d) {
  return [d.minutos > 0 && `${d.minutos} min`, d.juega.length > 0 && plural(d.juega.length, 'partido'), d.goles > 0 && plural(d.goles, 'gol', 'goles'),
    ['POR', 'DEF'].includes(d.jugador.posicion) && d.cero > 0 && `${d.cero} a cero`, d.asistencias > 0 && plural(d.asistencias, 'asistencia'), d.entrenos?.vino > 0 && plural(d.entrenos.vino, 'entreno')].filter(Boolean).slice(0, 4);
}
/** El final: su sitio en el campo, su media y la carta, que cae girando. */
function final(d) {
  const c = datosCarta(d), [, , x, y] = DEMARCACION[d.jugador.posicion_detalle] ?? [0, 0, 50, 50];
  return { clave: 'carta', fondo: 'noche', luces: true, camara: [x * .68, y * 1.05, 2.6, 0], puntos: { tipo: 'anillo', foco: '.wc', giro: .3, ancho: .3, estira: 1.42, color: c.metal === 'oro' ? 'oro' : undefined },
    texto: `Tu carta: ${alias(d.jugador)}, ${c.puesto}, media ${c.media}. ${c.valores.map(([, t, n]) => `${t} ${n}`).join(', ')}. ${enumerar(cifras(d))}`, cuerpo: html`
    <div class="wr-antes" aria-hidden="true"><span><b>${c.sitio}</b><small>${c.puesto}</small></span><span><b class="wr-num">${c.media}</b><small>de media</small></span></div>
    <div class="wr-destello" aria-hidden="true"></div>${carta(d)}
    <p class="wr-titulo chico">${d.titulo.nombre}</p><p class="wr-totales">${cifras(d).join(' · ')}</p>
    <div class="wr-botones"><button type="button" class="boton principal" data-wr="compartir">${icono('compartir')}Compartir</button><button type="button" class="boton" data-wr="otra">Otra vez</button></div>` };
}
export const escenasDe = d => [portada, minutos, partidos, aportacion, mejor, socio, entrenos, vuelta, multas, titulo, final].map(f => f(d)).filter(Boolean);
