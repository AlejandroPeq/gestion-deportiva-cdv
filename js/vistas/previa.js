// La previa de un partido: cómo llega el rival, dónde hacerle daño y con qué tener cuidado.
// Las cuentas están en js/previa/calculos.js, el PDF en js/previa/hoja.js y los ajustes en PREVIA (js/config.js).
import { PREVIA as P, INTELIGENCIA as I, CARTEL } from '../config.js';
import { estado, partido, avisar } from '../datos.js';
import { sinHora, esPropio } from '../calculos.js';
import { html, icono, plural, dia, diaLargo, hora, vacio, traer } from '../ui.js';
import { volver, nombreEquipo, marcaResultado } from './comunes.js';
import { listos } from '../previa/estilos.js';
import { vePrevia } from '../previa/boton.js';
import { actasLeidas, leerActas } from '../previa/datos.js';
import { analizar } from '../previa/calculos.js';
import { enumerar, rellenar, sinNadie } from '../previa/sanciones.js';
import { planteamiento, masDatos } from '../previa/masdatos.js';
import { panel, espera, cifra, barra, pc } from '../inteligencia/piezas.js';

await listos; // con sus estilos ya puestos, la pantalla no da un salto al abrir
// La visita: con qué actas se pinta desde que se entra hasta que se sale. No cambia sola, para que la pantalla no se mueva mientras se lee.
let visita = null; // { rival, actas, error, tarda, esperando }
let trasEspera = false; // se acaba de quitar la espera: lo de dentro de los paneles aparece con suavidad, solo esa vez

/** Con las actas ya leídas se pinta a la primera. Si no, se espera a tenerlas (o a que falle o tarde demasiado) y se pinta una sola vez. */
function abrir(rival, otraVez = false) {
  const ya = !otraVez && actasLeidas(rival), esta = visita = { rival, actas: ya?.actas ?? null, error: ya?.error ?? '', esperando: !ya };
  const lectura = leerActas(rival, otraVez); // con actas de hace rato, se renuevan para la próxima vez
  if (ya) return;
  let reloj;
  Promise.race([lectura, new Promise(r => { reloj = setTimeout(r, P.espera * 1000, { actas: null, error: P.tarda, tarda: true }); })]).then(r => {
    clearTimeout(reloj);
    if (visita !== esta) return; // ya se ha salido
    Object.assign(esta, r, { esperando: false });
    trasEspera = true;
    avisar();
  });
}
/** Mientras se leen las actas: el sitio de cada panel, quieto. Si es un momento, ni se ve. */
const hueco = () => html`<div class="in pv pv-espera" role="status"><span class="oculto">Preparando la previa</span><div class="in-rejilla" aria-hidden="true">${[0, 1, 2].map(() => html`<div class="pv-col"><i></i><i></i></div>`)}</div></div>`;

const LADO = { LOCAL: 'en casa', VISITANTE: 'fuera' };
const escudo = (p, a) => { const url = CARTEL.rivales[p.rffm_rival] ?? a.ficha?.escudo_url; return html`<span class="pv-escudo" aria-hidden="true">${nombreEquipo(p.rival).charAt(0)}${url && html`<img src="${url}" alt="" decoding="sync" referrerpolicy="no-referrer">`}</span>`; };

function heroe(p, a) {
  const f = a.ficha, uno = (v, t) => html`<li><b>${v}</b><small>${t}</small></li>`;
  return html`<section class="in-heroe in-h-equipo pv-heroe">
    <div class="pv-quien">${escudo(p, a)}<p>${P.boton}${p.jornada && ` · Jornada ${p.jornada}`}<br>${diaLargo(p.fecha)}${!sinHora(p) && `, ${hora(p.fecha)}`}</p></div>
    <h2>${nombreEquipo(p.rival)}</h2>
    ${a.identidad && html`<p class="pv-frase">${P.identidades[a.identidad]}</p>`}
    ${f && html`<ul class="pv-cifras">${uno(`${f.posicion}.º`, plural(f.puntos, 'punto'))}${f.pj > 0 && html`${uno(cifra(f.gf / f.pj, 1), 'goles marca')}${uno(cifra(f.gc / f.pj, 1), 'goles encaja')}`}</ul>`}
    ${a.ultimos.length > 0 && html`<div class="pv-racha"><small>Últimos ${a.ultimos.length}, el más reciente a la derecha</small><span>${[...a.ultimos].reverse().map(marcaResultado)}</span></div>`}
  </section>`;
}
const lista = (a, k) => panel({ titulo: P.titulos[k], clase: `pv-claves pv-${k}` }, a.claves[k].length
  ? html`<ul>${a.claves[k].map(x => html`<li><b>${x.cifra}</b><span><strong>${x.titulo}</strong><small>${x.detalle}</small></span></li>`)}</ul>` : espera(P.sin[k], k === 'dano' ? 'buscar' : 'hecho'));

function minutos(a) {
  const t = a.tramos, max = Math.max(1, ...t.tramos.flatMap(x => [x.favor, x.contra])), total = k => t[k][0] + t[k][1];
  const unico = k => { const m = Math.max(...t.tramos.map(x => x[k])), l = t.tramos.filter(x => x[k] === m); return m > 1 && l.length === 1 ? l[0] : null; }, tf = unico('favor'), tc = unico('contra');
  return panel({ titulo: 'Cuándo marca y cuándo encaja', clase: 'pv-minutos' }, html`
    <div class="in-tramos" style="--n:${t.tramos.length}" role="img" aria-label="${t.tramos.map(x => `Del ${x.desde} al ${x.hasta}: marca ${x.favor} y encaja ${x.contra}`).join('. ')}">${t.tramos.map(x => html`<div class="${x.hasta === 45 && 'descanso'}"><span><i class="favor ${x === tf && 'mas'}" style="--v:${x.favor / max * 100}%">${x.favor || ''}</i></span><small>${x.hasta}′</small><span><i class="contra ${x === tc && 'mas'}" style="--v:${x.contra / max * 100}%">${x.contra || ''}</i></span></div>`)}</div>
    <p class="in-leyenda"><span><i class="uno"></i>Marca (${total('favor')})</span><span><i class="mal"></i>Encaja (${total('contra')})</span>${a.cs.length < a.ps.length && html`<span>Se sabe el minuto en ${a.cs.length} de ${plural(a.ps.length, 'partido')}</span>`}</p>
    ${a.m.primero.n + a.m.segundo.n > 0 && html`<div class="in-vs">${[['Cuando marca primero', a.m.primero], ['Cuando encaja primero', a.m.segundo]].map(([texto, x]) => html`<div><h3>${texto}<small>${plural(x.n, 'partido')}</small></h3>${x.n > 0 && html`<span class="pv-ved"><span><b>${x.v}</b>gana</span><span><b>${x.e}</b>empata</span><span><b>${x.d}</b>pierde</span></span>`}</div>`)}</div>`}`);
}
const dorsal = j => html`<b class="pv-dorsal">${j.dorsal ?? '–'}</b>`;
function goleadores(a) {
  const max = a.goleadores[0].goles;
  return panel({ titulo: 'Quién marca', clase: 'pv-goles', lado: html`<small>${plural(a.goles, 'gol', 'goles')} en ${plural(a.conActa.length, 'partido')}</small>` }, html`<ol>${a.goleadores.map(j => html`<li>${dorsal(j)}<span><strong>${j.nombre}</strong><small>${pc(j.goles / a.goles)} de sus goles${j.penaltis > 0 && ` · ${j.penaltis} de penalti`}${j.marca > 0 && ` · ${j.marca} en los últimos ${a.recientes}`}</small>${barra(j.goles / max)}</span><b>${j.goles}</b></li>`)}</ol>`);
}
const estaFuera = (a, j) => !!a.sanciones?.seguros.some(s => s.id === j.id);
const deTarjetas = (l, texto) => html`<ul>${l.map(s => html`<li>${dorsal(s.jugador)}<span><strong>${s.jugador.nombre}</strong><small>${texto(s)}</small></span></li>`)}</ul>`;
/** Con quién no cuenta. Arriba, porque es lo primero que hay que saber: lo seguro, lo dudoso y lo que puede cambiar, cada cosa aparte. */
function sanciones(s) {
  const T = P.sanciones;
  if (!s.actas) return panel({ titulo: T.titulo, clase: 'pv-sanciones' }, espera(T.sinActas));
  const grupo = (k, texto, pie) => s[k].length > 0 && html`<section class="pv-s-${k}"><h3>${icono(k === 'seguros' ? 'tarjeta' : k === 'posibles' ? 'alerta' : k === 'antes' ? 'hecho' : 'reloj')}${T.grupos[k]}<b>${s[k].length}</b></h3>${deTarjetas(s[k], texto)}${pie && html`<p>${pie}</p>`}</section>`;
  const contra = x => ({ dia: dia(x.fecha), rival: nombreEquipo(x.rival) }), motivo = x => x.texto, previo = s.previos.at(-1);
  return panel({ titulo: T.titulo, clase: 'pv-sanciones', clave: 'pv-sanciones', nota: html`<p>${rellenar(T.fuente, { n: s.actas })} ${T.nota}</p>` }, html`
    ${!s.seguros.length && html`<p class="pv-nadie">${icono('hecho')}<span>${sinNadie(s)}</span></p>`}
    ${grupo('seguros', motivo)}${grupo('posibles', motivo)}
    ${grupo('antes', x => rellenar(T.cumple, { motivo: x.texto, ...contra(x.partido) }))}
    ${grupo('alLimite', x => `Lleva las de la ${x.texto}`, previo ? rellenar(T.limiteAntes, contra(previo)) : T.limite)}
    ${s.faltan.length > 0 && html`<p class="pv-aviso">${icono('alerta')}<span>${rellenar(T.faltan[s.faltan.length > 1 ? 1 : 0], { actas: enumerar(s.faltan.map(x => `J${x.jornada}`)) })}</span></p>`}
    ${s.previos.length > 0 && html`<p class="pv-aviso">${icono('reloj')}<span>${rellenar(T.previos, { lista: enumerar(s.previos.map(x => `${nombreEquipo(x.rival)} (${dia(x.fecha)})`)) })}</span></p>`}`);
}
function equipo(a) {
  return panel({ titulo: 'Con quién suele salir', clase: 'pv-once', clave: 'pv-once', nota: html`<p>El portero y los diez que más veces han sido titulares en sus últimos ${a.recientes} partidos. Los dorsales son los del acta.</p>` }, html`
    <ul class="pv-gente">${a.habituales.map(j => html`<li class="${estaFuera(a, j) && 'fuera'}">${dorsal(j)}<span><strong>${j.nombre}</strong><small>${estaFuera(a, j) ? 'Sancionado' : j.portero ? 'Portero' : [j.goles > 0 && plural(j.goles, 'gol', 'goles'), j.amarillas > 0 && plural(j.amarillas, 'amarilla'), j.rojas > 0 && plural(j.rojas, 'roja')].filter(Boolean).join(' · ') || plural(j.partidos, 'partido')}</small></span><i class="in-puntos" role="img" aria-label="Titular en ${j.ultimos} de los últimos ${a.recientes}">${Array.from({ length: a.recientes }, (_, i) => html`<i class="${i < j.ultimos && 'si'}"></i>`)}</i></li>`)}</ul>${a.dibujo && html`<p class="pv-nota">${P.dibujo.texto.replace('{dibujo}', a.dibujo.nombre).replace('{n}', a.dibujo.n).replace('{de}', a.dibujo.de)} ${P.dibujo.nota}</p>`}`);
}
const COMPARA = { ataque: 'Goles a favor', defensa: 'Goles en contra', cero: 'Porterías a cero', casa: 'Puntos, ellos en casa', fuera: 'Puntos, ellos fuera', forma: `Puntos, últimos ${I.tendencia}`, igualados: 'Puntos en igualados' };
function comparacion(a) {
  return panel({ titulo: 'Ellos y nosotros', lado: html`<small>Por partido</small>`, clase: 'pv-compara' }, html`<ul>${a.compara.map(({ k, suya, nuestra }) => {
    const max = Math.max(suya.valor, nuestra.valor, .01), v = f => (k === 'cero' ? `${cifra(f.valor, 0)} %` : cifra(f.valor, 1)), manda = (x, y) => (k === 'defensa' ? x.valor < y.valor : x.valor > y.valor);
    return html`<li><b class="${manda(suya, nuestra) && 'manda'}">${v(suya)}</b><span>${COMPARA[k]}</span><b class="${manda(nuestra, suya) && 'manda'}">${v(nuestra)}</b><i class="ellos"><i style="--v:${suya.valor / max * 100}%"></i></i><i class="nos"><i style="--v:${nuestra.valor / max * 100}%"></i></i></li>`;
  })}${a.mas.edad && html`<li><b>${cifra(a.mas.edad.suya, 1)}</b><span>Edad media del equipo</span><b>${a.mas.edad.nuestra ? cifra(a.mas.edad.nuestra, 1) : '–'}</b></li>`}</ul>${a.mas.edad && html`<p class="pv-nota">La edad, con ${a.mas.edad.jugadores.suyos} jugadores de su plantilla${a.mas.edad.nuestra ? ` y ${a.mas.edad.jugadores.nuestros} de la nuestra` : ''}.</p>`}${a.anteriores.map(x => html`<a class="pv-antes" href="#/partido/${x.id}">${marcaResultado(x)}<span><strong>${x.goles_favor}-${x.goles_contra} ${LADO[x.local_visitante]}</strong><small>Nuestro último partido con ellos, el ${dia(x.fecha)}</small></span>${icono('siguiente')}</a>`).slice(0, 1)}`);
}
const partidos = a => panel({ titulo: 'Sus últimos partidos', clase: 'pv-ultimos' }, html`<ul>${a.ultimos.map(x => html`<li>${marcaResultado(x)}<span><strong>${nombreEquipo(x.rival)}</strong><small>${x.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'} · ${dia(x.fecha)}</small></span><b>${x.goles_favor}-${x.goles_contra}</b></li>`)}</ul>`);

export default {
  seccion: 'partidos',
  titulo: () => P.boton,
  alEntrar: () => { visita = null; trasEspera = false; },
  desmontar: () => { visita = null; },
  acciones: {
    async 'previa-pdf'(b) {
      const p = partido(b.dataset.id);
      await (await traer(() => import('../previa/hoja.js'))).hojaPrevia(p, analizar(estado, p, visita?.actas ?? null));
    },
    'previa-reintentar'(b) { abrir(partido(b.dataset.id).rffm_rival, true); avisar(); },
  },
  pintar([id]) {
    const p = partido(id), atras = volver(`partido/${id}`, 'Partido');
    if (!vePrevia()) return html`${atras}${vacio('Solo para gestores', 'Entra con tu usuario desde el botón de arriba para ver esta parte.')}`;
    if (!p || esPropio(p) || p.rffm_rival == null) return html`${atras}${vacio('Sin previa', 'Solo la tienen los partidos de liga: sale de los datos de la RFFM.')}`;
    if (visita?.rival !== p.rffm_rival) abrir(p.rffm_rival);
    if (visita.esperando) return html`${atras}${hueco()}`;
    const a = analizar(estado, p, visita.actas), sinActas = !a.conActa.length;
    if (!a.ps.length) return html`${atras}${vacio('Aún no ha jugado', 'La previa sale de los partidos de liga del rival. Aparecerá con su primer resultado.')}`;
    return html`${atras}<div class="in pv ${trasEspera && 'pv-llega'}"><div class="in-rejilla">
      <div class="pv-col">${heroe(p, a)}
      <button type="button" class="conv-once informe-boton" data-accion="previa-pdf" data-id="${p.id}">${icono('informe')}<span><strong>Informe de la previa</strong><small>En PDF, para imprimir o compartir</small></span>${icono('descargar')}</button>
      ${a.cs.length > 0 && minutos(a)}${partidos(a)}</div>
      <div class="pv-col">${a.sanciones && sanciones(a.sanciones)}${a.bastantes ? lista(a, 'dano') : panel({ titulo: P.titulos.dano, clase: 'pv-dano' }, espera(`Con ${I.muestra} partidos jugados se puede empezar a opinar. Lleva ${a.ps.length}.`))}
      ${a.goleadores.length > 0 && goleadores(a)}${a.compara.length > 0 && comparacion(a)}</div>
      <div class="pv-col">${a.bastantes && lista(a, 'cuidado')}
      ${sinActas ? panel({ titulo: 'Quién juega y cuándo marca', clase: 'pv-once pv-sin-actas' }, html`${espera(visita.error || 'Aún no se han leído sus actas. Se leen las de los próximos rivales, el domingo por la noche y el lunes.', visita.error ? 'alerta' : 'reloj')}${visita.error && html`<button type="button" class="boton" data-accion="previa-reintentar" data-id="${p.id}">Volver a intentarlo</button>`}`)
        : equipo(a)}
      </div>
      ${planteamiento(a.plan)}
    </div>${masDatos(a.mas, a.ps.length)}<div class="pv-origen"><p>Con ${plural(a.ps.length, 'partido')} de liga${!sinActas && a.conActa.length < a.ps.length ? ` y ${plural(a.conActa.length, 'acta')} leídas` : ''}. Los datos son de la RFFM.</p></div></div>`;
  },
  montar() { if (!visita?.esperando) trasEspera = false; },
};
