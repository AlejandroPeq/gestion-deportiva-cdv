// ¿Quién es el jugador?: pistas que se van descubriendo. Las reglas están en js/juegos/quien.js.
import { listos } from '../juegos/estilos.js';
import { JUEGOS } from '../config.js';
import { html, icono, avatar, aliasCorto, plural } from '../ui.js';
import { porPlantilla } from '../calculos.js';
import { cromo } from './cromo.js';
import { hayDatos, plantel, hoy, partidaDe } from '../juegos/base.js';
import * as Q from '../juegos/quien.js';
import { cargarLiga, subirDiarios } from '../juegos/liga.js';
import { hoyTodos } from '../juegos/apuesta.js';
import { cabeza, aunNo, caras, botones, silueta, contar, fiesta } from '../juegos/piezas.js';

await listos;
const { textos: X, pistas: NOMBRES, compara } = JUEGOS.quien, T = JUEGOS.textos;
let p = null, elegido = null, nuevo = ''; // `nuevo`: lo que se acaba de descubrir, para animarlo una sola vez

const otra = () => !p.libre && !p.fin && partidaDe('quien')?.subida; // ya la había jugado en otro móvil
const SENAL = { igual: ['hecho', 'igual'], otra: ['cerrar', 'otra distinta'], mas: ['subir', 'el que buscas tiene más'], menos: ['subir', 'el que buscas tiene menos'] };
const escena = s => {
  const acabada = !!p.fin, puntos = acabada ? p.puntos : Q.enJuego(p);
  return html`<section class="ju-escena ${acabada && `fin ${p.fin}`} ${nuevo === 'fin' && 'estrena'}">
    <div class="ju-carta">${acabada ? html`<a href="#/jugador/${s.id}" aria-label="Ver la ficha de ${aliasCorto(s.jugador)}">${cromo(s.jugador, s, s.dorsal)}</a>` : html`<span class="ju-oculta">${silueta()}<b>?</b></span>`}</div>
    <div class="ju-marcador" aria-live="polite">
      ${acabada && html`<h2>${p.fin === 'no' ? X.mal : X.bien[p.vistas === 1 ? 0 : p.vistas <= p.pistas.length / 2 ? 1 : 2]}</h2>`}
      <strong ${nuevo === 'fin' && html`data-hasta="${puntos}"`}>${puntos}</strong><span>${acabada ? 'puntos' : 'puntos en juego'}</span>
      <i class="ju-tramos" role="img" aria-label="${p.vistas} de ${p.pistas.length} pistas">${p.pistas.map((_, i) => html`<i class="${i < p.vistas && 'si'}"></i>`)}</i>
      ${acabada && html`<small>${p.fin === 'si' ? plural(p.vistas, 'pista') : `Era ${aliasCorto(s.jugador)}`}</small>`}
    </div></section>`;
};
const pistas = s => html`<ol class="ju-pistas">${p.pistas.map((k, i) => {
  if (i < p.vistas || p.fin) return html`<li class="${nuevo === 'pista' && i === p.vistas - 1 && 'estrena'} ${i >= p.vistas && 'tarde'}"><small>${NOMBRES[k]}</small><strong class="${String(Q.valorPista(k, s)).length > 6 && 'largo'}">${Q.valorPista(k, s)}</strong></li>`;
  return i === p.vistas ? html`<li class="sigue"><button type="button" data-accion="ju-pista">${icono('mas')}<span>${X.pista}</span></button></li>` : html`<li class="tapada ${i >= Math.ceil((p.vistas + 1) / 3) * 3 && 'lejos'}" aria-hidden="true">${icono('candado')}</li>`; // `lejos`: el móvil solo enseña las que completan la fila
})}</ol>`;
const fallos = () => { const l = p.intentos.filter(id => id !== p.id); return l.length > 0 && html`<section class="ju-fallos"><ul>${[...l].reverse().map((id, i) => { const j = plantel().find(x => x.id === id)?.jugador;
  return j && html`<li class="${nuevo === 'pista' && !i && 'estrena'}">${avatar(j, 'mini')}<strong>${aliasCorto(j)}</strong><span>${Q.comparar(id, p).map(({ clave, que }) => html`<i class="${que}" aria-label="${compara[clave]}: ${SENAL[que][1]}">${compara[clave]}${icono(SENAL[que][0])}</i>`)}</span></li>`; })}</ul>${!p.fin && html`<p>${X.nota}</p>`}</section>`; };

export default {
  seccion: 'desafios',
  titulo: () => JUEGOS.lista.quien?.nombre ?? JUEGOS.titulo,
  alEntrar() { p = null; elegido = null; cargarLiga(); },
  acciones: {
    'ju-pista'() { Q.otraPista(p); nuevo = 'pista'; return 'repintar'; },
    'ju-elige': b => { elegido = elegido === b.dataset.id ? null : b.dataset.id; return 'repintar'; },
    'ju-decir'() {
      const bien = Q.decir(p, elegido);
      elegido = null;
      nuevo = p.fin ? 'fin' : 'pista';
      if (p.fin && !p.libre) subirDiarios();
      if (p.fin) scrollTo({ top: 0, behavior: 'smooth' });
      if (bien) setTimeout(() => fiesta(document.querySelector('.ju-carta')), 260);
      return 'repintar';
    },
    'ju-otra'() { p = Q.libre([p.id]); elegido = null; nuevo = ''; scrollTo({ top: 0 }); return 'repintar'; },
    'ju-compartir': async () => (await import('../juegos/compartir.js')).compartir('quien', p),
  },
  montar(el) { el.querySelectorAll('[data-hasta]').forEach(contar); nuevo = ''; },
  pintar() {
    if (!JUEGOS.activo || !hayDatos()) return html`${cabeza('quien')}${aunNo()}`;
    if (!p || (!p.libre && p.dia !== hoy()) || !Q.buscado(p) || otra()) p = Q.deHoy();
    const s = Q.buscado(p), quien = elegido && plantel().find(x => x.id === elegido);
    return html`${cabeza('quien', p.libre)}<div class="ju-partida ju-p-quien ${p.fin && 'acabada'}">
      ${escena(s)}
      ${p.fin && botones(['ju-compartir', T.compartir], [['ju-otra', T.otra]])}
      ${p.fin && !p.libre && hoyTodos('quien')}
      <div class="ju-lado">${pistas(s)}${fallos()}</div>
      ${!p.fin && html`<section class="ju-elegir"><h2>${X.busca}</h2>${caras([...plantel()].sort((a, b) => porPlantilla(a.jugador, b.jugador)), { accion: 'ju-elige', elegido, fuera: new Set(p.intentos) })}
        ${quien && html`<button type="button" class="ju-decir" data-accion="ju-decir">${avatar(quien.jugador, 'mini')}<span>${X.decir.replace('{n}', aliasCorto(quien.jugador))}</span>${icono('siguiente')}</button>`}</section>`}</div>`;
  },
};
