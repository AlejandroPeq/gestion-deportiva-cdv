// Guía de Entrenos: cómo se trabaja con la sección, en pestañas. Se abre con el botón (i).
import { html, hoja } from '../ui.js';
import { montarEscenas } from '../escenas.js';
import { escenaPlanificar, escenaPizarra, escenaJugadores, escenaCampo, escenaBiblioteca } from './animaciones.js';
import { CATALOGO } from './catalogo.js';

const pasos = lista => html`<ol>${lista.map(([b, t]) => html`<li><b>${b}</b><span>${t}</span></li>`)}</ol>`;
const caja = (titulo, texto) => html`<section><h3>${titulo}</h3><p>${texto}</p></section>`;

const TEMAS = [
  ['planificar', 'Planificar', () => html`
    ${escenaPlanificar()}
    <p class="en-guia-intro">Un entreno es una sesión con fecha, duración y una lista de ejercicios en orden. Solo lo ven los gestores.</p>
    ${pasos([
      ['Crea el entreno', 'En Agenda, «+ Entreno» o toca un día de la semana. Elige la fecha, la duración (de 15 a 240 minutos) y un plan tipo. La app propone el plan según el partido: recuperación el día después y previa el día antes.'],
      ['Los ejercicios salen montados', 'Cada plan trae ejercicios del catálogo con los minutos ya repartidos. «En blanco» empieza vacío.'],
      ['Ajusta el plan', 'En la pestaña Plan cambias los minutos con − y +, reordenas arrastrando el asa (o con las flechas del teclado) y quitas con la papelera. Cada ejercicio muestra la hora a la que empieza.'],
      ['Cuadra el tiempo', 'La barra de colores compara lo planificado con la duración. Si no coincide, «Ajustar a 90 min» reparte la diferencia.'],
      ['Añade más', '«Añadir ejercicio» abre tu biblioteca y el catálogo. Puedes elegir varios a la vez.'],
    ])}
    ${caja('Repetir y suspender', '«Repetir» copia el entreno a otro día con sus ejercicios y pizarras. En «Editar» puedes marcarlo como suspendido o borrarlo.')}`],
  ['pizarra', 'Pizarra', () => html`
    ${escenaPizarra()}
    <p class="en-guia-intro">Toca un ejercicio para abrir su pizarra a pantalla completa. Abajo están las herramientas: Fichas, Material (conos, picas, vallas, miniporterías…), Zonas y textos, Flechas y Campo.</p>
    ${pasos([
      ['Mover y seleccionar', 'Arrastra una pieza para moverla: salen guías para alinearla. Tócala para cambiar su peto, su número o girarla.'],
      ['Dibujar flechas', 'En Flechas, elige el tipo y dibuja con el dedo desde la pieza.'],
      ['Fases y animación', 'Con «+» se crea la fase siguiente: cada pieza va a donde apunta su flecha. ▶ reproduce la jugada, y «3D» la inclina para verla como desde la grada.'],
      ['Deshacer y guardar', 'Las flechas de arriba deshacen y rehacen. «Guardar» guarda la pizarra. Si sales sin guardar, la app te avisa.'],
    ])}
    ${caja('Compartir', 'En Campo, «Imagen» saca un PNG de la pizarra y «Guardar en mis ejercicios» lo deja en tu biblioteca para otros entrenos.')}`],
  ['jugadores', 'Jugadores', () => html`
    ${escenaJugadores()}
    <p class="en-guia-intro">Quién viene ese día y dónde juega cada uno en cada ejercicio.</p>
    ${pasos([
      ['Asistencia', 'En la pestaña Asistencia, toca a cada jugador para cambiar entre viene, al margen y no viene. Los que están de baja salen ya como «no viene», con el motivo.'],
      ['Colocar en la pizarra', 'En la pizarra de un ejercicio, la herramienta Jugadores muestra solo a los que vienen. Toca un jugador y luego su ficha, o la ficha y luego el jugador. Se pasa solo al siguiente.'],
      ['Reparto automático', '«Repartir» llena las fichas libres respetando los puestos (portero, defensa, medio, delantero) y equilibrando los equipos. «Mezclar» rehace los equipos. Desde Asistencia, «Repartir» lo hace en todos los ejercicios a la vez.'],
      ['Quién queda fuera', 'La app avisa de los jugadores que no están en ningún ejercicio.'],
    ])}`],
  ['campo', 'En el campo', () => html`
    ${escenaCampo()}
    <p class="en-guia-intro">«Al campo» convierte el móvil en el cronómetro del entreno.</p>
    ${pasos([
      ['Cuenta atrás', 'Cada ejercicio tiene su reloj. Pita y vibra cuando queda un minuto y al terminar. Si te pasas, el tiempo extra sale en rojo.'],
      ['Mandos', 'Pausa, +1 minuto, anterior y siguiente. En el último, el botón termina el entreno y te deja valorarlo.'],
      ['Lo que ves', 'La pizarra animada en bucle, quién va con cada peto, la explicación y el ejercicio siguiente.'],
      ['Sin sorpresas', 'La pantalla no se apaga. Si cierras la app o te llaman, al volver el reloj sigue donde debía. Funciona sin cobertura.'],
    ])}
    ${caja('Hoja en PDF', 'El botón PDF del entreno crea una hoja para imprimir o compartir: cada ejercicio con su pizarra, minutos, explicación y jugadores, y la asistencia al final.')}`],
  ['biblioteca', 'Biblioteca', () => html`
    ${escenaBiblioteca()}
    <p class="en-guia-intro">En Ejercicios están los tuyos y los ${CATALOGO.length} del catálogo de serie.</p>
    ${pasos([
      ['Busca y filtra', 'Por nombre, por texto de la explicación o por tipo de trabajo.'],
      ['Crea los tuyos', '«+ Ejercicio» abre una pizarra vacía. Al guardar le pones nombre, tipo, minutos, intensidad y explicación.'],
      ['Copia del catálogo', 'Abre uno del catálogo, cámbialo y pulsa «Copiar»: pasa a ser tuyo.'],
      ['Balance', 'La pestaña Balance resume la temporada: entrenos, horas, asistencia de cada jugador, minutos por tipo de trabajo y carga semanal (minutos × intensidad).'],
    ])}`],
];

/** Abre la guía en el tema `tema` (por defecto, el primero). */
export function ayuda(tema = 'planificar') {
  const actual = Math.max(0, TEMAS.findIndex(([k]) => k === tema));
  hoja({
    titulo: 'Cómo funciona Entrenos', boton: 'Entendido', alEnviar: () => {},
    cuerpo: html`<div class="en-guia">
      <div class="en-guia-tabs" role="tablist" aria-label="Temas">${TEMAS.map(([k, t], i) => html`<button type="button" role="tab" id="guia-${k}" aria-controls="guia-panel" aria-selected="${String(i === actual)}" data-tema="${i}">${t}</button>`)}</div>
      <div class="origen en-guia-panel" id="guia-panel" role="tabpanel" aria-labelledby="guia-${TEMAS[actual][0]}">${TEMAS[actual][2]()}</div></div>`,
    alMontar(form) {
      const panel = form.querySelector('.en-guia-panel'), tabs = [...form.querySelectorAll('[data-tema]')];
      const ir = i => {
        tabs.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
        panel.innerHTML = TEMAS[i][2]();
        montarEscenas(panel);
        panel.setAttribute('aria-labelledby', `guia-${TEMAS[i][0]}`);
        panel.parentElement.parentElement.scrollTop = 0;
        tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      };
      form.querySelector('.en-guia-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tema]'); if (b) ir(Number(b.dataset.tema)); });
      form.querySelector('.en-guia-tabs').addEventListener('keydown', e => {
        const i = tabs.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (i < 0 || !d) return;
        const k = (i + d + tabs.length) % tabs.length;
        ir(k);
        tabs[k].focus();
      });
      montarEscenas(panel);
      requestAnimationFrame(() => tabs[actual].scrollIntoView({ block: 'nearest', inline: 'center' }));
    },
  });
}
