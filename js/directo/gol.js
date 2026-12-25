// Lo que se ve al llegar un gol: en la pantalla del partido, la celebración; en las demás, un aviso con el que ir a verlo.
import { DIRECTO } from '../config.js';
import { jugador } from '../datos.js';
import { html, alias, mensaje } from '../ui.js';
import { nombreEquipo, equipos } from '../vistas/comunes.js';
import { conMarcador } from '../directo.js';
import './estilos.js'; // también los necesitan la portada y el calendario

const viendo = p => location.hash.startsWith(`#/partido/${p.id}/directo`);
const resultadoVivo = p => { const [a, b] = equipos(conMarcador(p)); return `${a[1]}-${b[1]}`; };
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function celebrar(p, s) {
  document.querySelector('.dv-fiesta')?.remove();
  const el = document.createElement('div');
  el.className = 'dv-fiesta';
  el.setAttribute('role', 'status');
  el.style.setProperty('--dura', `${DIRECTO.gol}s`);
  const quien = s.tipo === 'propia' ? 'En propia puerta' : alias(jugador(s.jugador_id));
  // Papelillos con los colores del club; cada uno cae a su aire.
  const papeles = quieto() ? [] : Array.from({ length: 42 }, (_, i) => html`<i style="left:${Math.random() * 100}%;--giro:${Math.round(Math.random() * 900 - 450)}deg;--deriva:${Math.round(Math.random() * 120 - 60)}px;animation-delay:${(Math.random() * .7).toFixed(2)}s" class="c${i % 3}"></i>`);
  el.innerHTML = html`${papeles}<div><strong>${DIRECTO.textos.gol}</strong><span>${quien}</span><b>${resultadoVivo(p)}</b></div>`;
  document.body.append(el);
  const quitar = () => el.remove();
  el.addEventListener('click', quitar);
  setTimeout(quitar, DIRECTO.gol * 1000);
}
addEventListener('cdv:gol', ({ detail: { partido: p, suceso: s } }) => {
  if (document.hidden) return;
  const nuestro = s.tipo !== 'gol_rival';
  if (viendo(p)) { if (nuestro && DIRECTO.gol) celebrar(p, s); return; }
  mensaje(`${nuestro ? DIRECTO.textos.gol : `Gol de ${nombreEquipo(p.rival)}.`} ${resultadoVivo(p)}`, { accion: 'Ver', alPulsar: () => { location.hash = `#/partido/${p.id}/directo`; } });
});
