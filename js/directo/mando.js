// El mando del gestor, arriba en Datos: dar el comienzo, el descanso y el final, los goles del rival y corregir lo último.
// Lo que se apunta tocando a un jugador está en js/vistas/apuntes.js.
import { DIRECTO } from '../config.js';
import { estado, partido } from '../datos.js';
import { participacionesDe } from '../calculos.js';
import { html, icono, confirmar, mensaje } from '../ui.js';
import { nombreEquipo, estaAbierta } from '../vistas/comunes.js';
import { fase, porEmpezar, ahora, textoReloj, marcador, sucesosDe, porMandar, estaSinRed, enCampo, apuntar, quitar, moverMinuto, comenzar, descansar, segundaParte, terminar, pasoAtras, ajustarReloj, conMarcador } from '../directo.js';
import { momentos } from './momentos.js';
import { lados, punto } from './piezas.js';

const T = DIRECTO.textos;
// Lo siguiente que toca hacer con el reloj en cada fase.
const PASO = { PRIMERA: ['descansar', 'Descanso'], DESCANSO: ['segunda', 'Empezar 2.ª'], SEGUNDA: ['terminar', 'Final'] };
const ATRAS = { PRIMERA: 'Anular el comienzo', DESCANSO: 'Volver a la 1.ª parte', SEGUNDA: 'Volver al descanso', FINAL: 'Reanudar el partido' };

/** Una línea encima de las cajas, para no quitarles sitio. Tocando el reloj se abre lo que casi nunca hace falta. `acta`: ya manda el acta y no hay reloj que tocar. */
export function mando(p, acta) {
  const f = fase(p.id);
  if (acta || (!f && !porEmpezar(p))) return '';
  if (!f) {
    const once = participacionesDe(estado, p.id).some(x => x.titular);
    return html`<section class="dv-mando"><div class="dv-mando-linea"><p>${once ? T.comienzo[1] : html`<a href="#/partido/${p.id}/alineacion">Pon antes el once</a> para apuntar los cambios y los minutos`}</p><button type="button" class="dv-paso principal" data-accion="comenzar">${icono('silbato')}${T.comienzo[0]}</button></div></section>`;
  }
  const [a, b] = lados(conMarcador(p)), ultimo = [...sucesosDe(p.id)].sort((x, y) => (x.cuando < y.cuando ? 1 : -1))[0], m = ultimo && momentos(p, { sueltas: true }).find(x => x.clave === ultimo.id);
  const pendientes = porMandar(p.id), corre = !!ahora(p.id);
  const boton = (accion, texto, mas) => html`<button type="button" class="boton" data-accion="${accion}" ${mas}>${texto}</button>`;
  return html`<section class="dv-mando">
    <details data-plegable="dv-ajustes" ${estaAbierta('dv-ajustes') && 'open'}><summary class="dv-mando-linea" aria-label="Ajustar el reloj y lo último"><span class="dv-vivo">${corre && punto}<b data-pd-reloj="${p.id}">${textoReloj(p.id)}</b>${icono('abajo')}</span>
      <strong class="dv-tanteo" aria-label="${a.nombre} ${a.goles}, ${b.nombre} ${b.goles}"><small>${a.nuestro ? a.nombre : 'Rival'}</small><i>${a.goles}</i><s>-</s><i>${b.goles}</i><small>${b.nuestro ? b.nombre : 'Rival'}</small></strong></summary>
      <div class="dv-ajustes">${corre && html`<p>Reloj</p>${boton('reloj-menos', '− 1 min')}${boton('reloj-mas', '+ 1 min')}`}
        ${ultimo?.minuto != null && html`<p>Lo último</p>${boton('minuto-menos', '− 1 min', html`data-id="${ultimo.id}"`)}${boton('minuto-mas', '+ 1 min', html`data-id="${ultimo.id}"`)}`}
        ${boton('paso-atras', ATRAS[f], html`data-ancho`)}</div></details>
    ${PASO[f] && html`<button type="button" class="dv-paso ${f === 'DESCANSO' && 'principal'}" data-accion="${PASO[f][0]}">${PASO[f][1]}</button>`}
    ${(ultimo || pendientes > 0) && html`<p class="dv-apunte" role="status">${pendientes ? html`<b>${pendientes} por enviar${estaSinRed() && ', sin cobertura'}</b>` : icono('hecho')}<span>${ultimo && [m?.cuando, m?.texto].filter(Boolean).join(' ')}</span>
      ${ultimo && html`<button type="button" data-accion="deshacer" data-id="${ultimo.id}">Deshacer</button>`}</p>`}
  </section>`;
}

const buscar = (id, b) => sucesosDe(id).find(s => s.id === b.dataset.id);
/** Las acciones del mando, para la vista de Datos. `id`: devuelve el partido que se ve. */
export const accionesMando = id => ({
  comenzar() { comenzar(id()); mensaje('Empieza el partido. Ya se puede seguir desde la app.', { accion: 'Deshacer', alPulsar: () => pasoAtras(id()) }); },
  descansar() { descansar(id()); mensaje('Descanso', { accion: 'Deshacer', alPulsar: () => pasoAtras(id()) }); },
  segunda() { segundaParte(id()); mensaje('Empieza la segunda parte', { accion: 'Deshacer', alPulsar: () => pasoAtras(id()) }); },
  async terminar() {
    const p = partido(id()), [f, c] = marcador(p.id), sinOnce = !enCampo(p.id).dentro.length;
    const texto = `Nosotros ${f}, ${nombreEquipo(p.rival)} ${c}. ${sinOnce ? 'Sin el once puesto no se calculan los minutos de cada uno.' : 'Se ponen los minutos de cada uno con el once y los cambios.'}${p.competicion === 'LIGA' ? ' El resultado oficial llegará con el acta.' : ''}`;
    if (await confirmar({ titulo: '¿Final del partido?', texto, boton: 'Dar el final', peligro: false })) terminar(p.id);
  },
  async 'paso-atras'() {
    // Anular el comienzo no borra lo apuntado, pero deja a todos sin directo: se pregunta.
    if (fase(id()) === 'PRIMERA' && !await confirmar({ titulo: '¿Anular el comienzo?', texto: 'Dejará de seguirse en directo. Lo apuntado se conserva.', boton: 'Anular' })) return;
    pasoAtras(id());
  },
  'reloj-menos': () => ajustarReloj(id(), -1),
  'reloj-mas': () => ajustarReloj(id(), 1),
  'minuto-menos': b => moverMinuto(buscar(id(), b), -1),
  'minuto-mas': b => moverMinuto(buscar(id(), b), 1),
  deshacer(b) { quitar(buscar(id(), b)); },
});
