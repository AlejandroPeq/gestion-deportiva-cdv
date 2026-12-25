// Portada a pantalla completa. Se pinta una vez; los datos se actualizan aparte
// para no reiniciar la animación.
import { estado, persona } from '../datos.js';
import { CLUB, MARCA, PORTADA, DIRECTO } from '../config.js';
import { escritorio } from '../escritorio.js';
import { enjambre } from '../particulas.js';
import { partidosTemporada, proximo, jugados, sinHora } from '../calculos.js';
import { html, plantilla, dia, hora, aliasCorto } from '../ui.js';
import { equipos, cuentaAtras, nombreEquipo } from './comunes.js';
import { partidoVivo, conMarcador, textoReloj } from '../directo.js';
import { miPersona } from '../identidad.js';

let motor = null;
let turno = 0;

/** Saludo a quien usa este móvil. Lo que tiene pendiente lo cuenta su avatar, arriba a la derecha (js/app.js). */
function saludo() {
  const yo = estado.cargado && persona(miPersona());
  return yo ? html`<h2>Hola, ${aliasCorto(yo)}</h2>` : '';
}

function cita() {
  if (!estado.cargado) return '';
  const ahora = partidoVivo();
  if (ahora) {
    const [a, b] = equipos(conMarcador(ahora));
    return html`<a class="cubierta-partido dv-portada" href="#/partido/${ahora.id}/directo"><span><small class="dv-vivo"><i class="dv-punto"></i>${DIRECTO.textos.vivo} · <b data-pd-reloj="${ahora.id}">${textoReloj(ahora.id)}</b></small><strong>${a[0]} ${a[1]} - ${b[1]} ${b[0]}</strong></span><b class="dv-ir">${DIRECTO.textos.seguir[0]}</b></a>`;
  }
  const ps = partidosTemporada(estado);
  const sig = proximo(ps);
  if (sig) {
    return html`<a class="cubierta-partido" href="#/partido/${sig.id}"><span><small>${dia(sig.fecha)}${!sinHora(sig) && `, ${hora(sig.fecha)}`} · ${sig.local_visitante === 'LOCAL' ? 'En casa' : 'Fuera'}</small><strong>${nombreEquipo(sig.rival)}</strong>${sinHora(sig) && html`<small>Hora por confirmar</small>`}</span>${cuentaAtras(sig.fecha)}</a>`;
  }
  const ult = jugados(ps).at(-1);
  if (!ult) return '';
  const [a, b] = equipos(ult);
  return html`<a class="cubierta-partido" href="#/partido/${ult.id}"><span><small>Último partido, ${dia(ult.fecha)}</small><strong>${a[0]} ${a[1]} - ${b[1]} ${b[0]}</strong></span></a>`;
}

export default {
  completa: true, // ocupa toda la pantalla, sin cabecera ni menú
  titulo: () => CLUB.nombre,
  /** Su HTML está en index.html: <template id="portada">. Al abrir la app ya está puesto. */
  pintar: () => plantilla('portada'),

  actualizar(el) {
    el.querySelector('[data-hola]').innerHTML = saludo();
    el.querySelector('[data-cita]').innerHTML = cita();
  },

  async montar(el) {
    const mio = ++turno;
    const club = el.querySelector('[data-club]');
    if (club.textContent !== CLUB.nombre) { // otro equipo: se escribe el de la configuración
      club.textContent = CLUB.nombre;
      el.querySelector('.cubierta-club').innerHTML = html`${CLUB.nombre.split(' ').map(p => html`<span><b>${p[0]}</b><i>${p.slice(1)}</i></span>`)}`;
    }
    const entrar = el.querySelector('[data-entrar] span');
    const texto = (escritorio() && PORTADA.entrarGrande) || PORTADA.entrar;
    if (texto && entrar.textContent !== texto) entrar.textContent = texto;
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
