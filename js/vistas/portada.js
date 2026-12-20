// Portada a pantalla completa. Se pinta una vez; los datos se actualizan aparte
// para no reiniciar la animación.
import { estado } from '../datos.js';
import { CLUB, MARCA } from '../config.js';
import { enjambre } from '../particulas.js';
import { partidosTemporada, proximo, jugados } from '../calculos.js';
import { html, dia, hora } from '../ui.js';
import { equipos, cuentaAtras, nombreEquipo } from './comunes.js';

let motor = null;
let turno = 0;

function cita() {
  if (!estado.cargado) return '';
  const ps = partidosTemporada(estado);
  const sig = proximo(ps);
  if (sig) {
    return html`<a class="cubierta-partido" href="#/partido/${sig.id}"><span><small>${dia(sig.fecha)}, ${hora(sig.fecha)}</small><strong>${nombreEquipo(sig.rival)}</strong></span>${cuentaAtras(sig.fecha)}</a>`;
  }
  const ult = jugados(ps).at(-1);
  if (!ult) return '';
  const [a, b] = equipos(ult);
  return html`<a class="cubierta-partido" href="#/partido/${ult.id}"><span><small>Último partido, ${dia(ult.fecha)}</small><strong>${a[0]} ${a[1]} - ${b[1]} ${b[0]}</strong></span></a>`;
}

export default {
  completa: true, // ocupa toda la pantalla, sin cabecera ni menú
  titulo: () => CLUB.equipo,
  pintar: () => html`<section class="cubierta">
    <div class="luz" data-fluido></div>
    <canvas class="cubierta-particulas" aria-hidden="true"></canvas>
    <p class="oculto">${CLUB.nombre}</p>
    <p class="cubierta-club" aria-hidden="true"><span><b>C</b><i>entro</i></span><span><b>D</b><i>eportivo</i></span><span><b>V</b><i>allecas</i></span></p>
    <div class="cubierta-pie">
      <h1>${CLUB.equipo}</h1>
      <div data-cita></div>
      <a class="boton principal cubierta-entrar" href="#/inicio" data-entrar>Entrar</a>
    </div>
  </section>`,

  actualizar(el) { el.querySelector('[data-cita]').innerHTML = cita(); },

  async montar(el) {
    const mio = ++turno;
    this.actualizar(el);
    el.querySelector('[data-entrar]').addEventListener('click', e => {
      if (!motor || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      el.firstElementChild.classList.add('saliendo');
      motor.atravesar(() => { location.hash = '#/inicio'; });
    });
    // Las partículas copian el escudo; si no carga a tiempo, se empieza por el balón.
    const escudo = new Image();
    escudo.src = MARCA.logo;
    const imagen = await Promise.race([escudo.decode().then(() => escudo, () => null), new Promise(r => setTimeout(r, 1500, null))]);
    if (mio !== turno) return;
    motor = enjambre(el.querySelector('.cubierta-particulas'), {
      imagen,
      encuadre: (w, h) => (w < 900 ? { x: w / 2, y: h * (h < 600 ? .41 : .445), radio: Math.min(w * .47, h * (h < 600 ? .19 : .22)) } : { x: w * .7, y: h * .45, radio: Math.min(w * .29, h * .42) }),
    });
  },

  desmontar() {
    turno++;
    motor?.parar();
    motor = null;
  },
};
