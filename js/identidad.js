// De quién es este móvil: un jugador o alguien del cuerpo técnico. Lo usan los avisos personales, la
// confirmación de la convocatoria, los eventos, las felicitaciones y las ideas. Al cambiar se lanza en
// window el evento 'cdv:jugador'.
//
//   miJugador()   su id si es un jugador; null si no. Lo que es solo de jugadores usa este.
//   miTecnico()   't12' (el 12 de cuerpo_tecnico) si es del cuerpo técnico; null si no.
//   miPersona()   el que sea de los dos. Sus datos: persona() de js/datos.js.
//
// Decir que eres del cuerpo técnico no da permisos: editar sigue siendo cosa del usuario gestor, y se
// puede ser las dos cosas en el mismo móvil.
//
// Se elige una sola vez: la base de datos une el nombre a este móvil y
// ningún otro puede elegirlo. Al elegirse, se crea un PIN: si el
// móvil pierde sus datos o cambia de móvil, elige su nombre, mete el PIN y lo recupera él solo.
// Si olvida el PIN, un gestor lo desbloquea, desde la ficha o desde su cuenta, y pone otro.
import { estado, persona, esTecnico, hayTecnicos, movil as cogido, tablaLeida, alCambiar, reclamarJugador, recuperarJugador, ponerPin, desbloquearJugador, movilesConAvisos } from './datos.js';
import { porPlantilla, cuerpoActivo, funcionTecnico } from './calculos.js';
import { html, icono, hoja, avatar, alias, dia, mensaje, confirmar } from './ui.js';

const GUARDADO = 'cdv:jugador', DESDE = 'cdv:jugador:desde', LUEGO = 'cdv:pin:luego';
const leer = k => { try { return localStorage.getItem(k); } catch { return null; } };
const anotar = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* solo dura esta visita */ } };
let actual = leer(GUARDADO);
let desde = leer(DESDE); // cuándo lo unió la base de datos; vacío si aún no lo ha hecho

/** Id de quien usa este móvil, o null si no se ha dicho o ya no existe. */
export const miPersona = () => (actual && (!estado.cargado || persona(actual)) ? actual : null);
export const miJugador = () => (esTecnico(actual) ? null : miPersona());
export const miTecnico = () => (esTecnico(actual) ? miPersona() : null);
/** true si quien usa este móvil ya está unido a él */
export const unido = () => !actual || !!desde;
const fijo = () => !!miPersona();
/** Unido a otro móvil (no a este). */
const deOtro = id => !!cogido(id) && id !== actual;

function poner(id, cuando = null) {
  actual = id || null;
  desde = cuando;
  anotar(GUARDADO, actual);
  anotar(DESDE, desde);
  dispatchEvent(new Event('cdv:jugador'));
}

// Que el navegador no borre la llave de este móvil cuando le falte espacio.
let persistido = false;
function persistir() {
  if (persistido || !navigator.storage?.persist) return;
  persistido = true;
  navigator.storage.persisted().then(ya => ya || navigator.storage.persist()).catch(() => {});
}
if (actual) persistir();

// ---- PIN ------------------------------------------------------------------------------
const SERIES = ['0123456789', '9876543210'];
/** Comprueba el PIN antes de mandarlo. Con `repetido`, también que coincidan. */
function validarPin(pin, repetido) {
  if (!/^\d{4,6}$/.test(pin ?? '')) throw new Error('El PIN tiene que tener de 4 a 6 cifras.');
  if (repetido === undefined) return;
  if (/^(\d)\1+$/.test(pin) || SERIES.some(s => s.includes(pin))) throw new Error('Ese PIN es muy fácil de adivinar. Elige otro.');
  if (pin !== repetido) throw new Error('Los dos PIN no coinciden.');
}

/** Casillas del PIN: un campo numérico invisible encima de seis puntos. Las dos últimas son opcionales. */
const cajasPin = (nombre, etiqueta) => html`<label class="campo pin"><span>${etiqueta}</span><span class="pin-cajas">
  <input name="${nombre}" inputmode="numeric" autocomplete="off" maxlength="6" spellcheck="false" aria-label="${etiqueta}">
  ${[0, 1, 2, 3, 4, 5].map(i => html`<i class="${i > 3 ? 'extra' : ''}" aria-hidden="true"></i>`)}</span></label>`;
const pintarPin = input => {
  input.value = input.value.replace(/\D/g, '').slice(0, 6);
  input.parentElement.querySelectorAll('i').forEach((c, i) => {
    c.classList.toggle('lleno', i < input.value.length);
    c.classList.toggle('activa', i === Math.min(input.value.length, 5));
  });
};
/** Hace que las casillas sigan lo que se escribe. Se puede repetir al cambiar las casillas. */
function montarPin(form) {
  if (!form.dataset.pin) {
    form.dataset.pin = '1';
    form.addEventListener('input', e => { if (e.target.closest('.pin-cajas')) pintarPin(e.target); });
  }
  form.querySelectorAll('.pin-cajas input').forEach(pintarPin);
}
export const pinesDe = d => ({ pin: d.get('pin') ?? undefined, repetido: d.get('pin2') ?? undefined });

/** Lo que va bajo la lista según a quién se elija. */
function zonaPin(id) {
  if (!id || (id === actual && unido())) return '';
  const fila = cogido(id);
  if (deOtro(id) && !fila.pin_at) {
    return html`<p class="una-vez">${icono('candado')}<span>Ya está en otro móvil y no tiene PIN. Si eres tú, pide a un gestor que lo desbloquee.</span></p>`;
  }
  if (deOtro(id)) {
    return html`<p class="una-vez">${icono('candado')}<span>Ya está en otro móvil. Si eres tú, mete tu PIN y pasará a este.</span></p>${cajasPin('pin', 'Tu PIN')}`;
  }
  return html`<div class="pin-par">${cajasPin('pin', 'Crea tu PIN')}${cajasPin('pin2', 'Repítelo')}</div>
    <p class="pin-ayuda">De 4 a 6 cifras. Si cambias de móvil o se borran los datos, con él vuelves a entrar con tu nombre. No se lo digas a nadie.</p>`;
}

/** Revisa lo elegido antes de mandarlo, sin esperas (los avisos piden permiso justo después). */
export function revisarEleccion(d) {
  const id = d.get('jugador');
  if (!id || (id === actual && unido())) return;
  const { pin, repetido } = pinesDe(d);
  if (deOtro(id) && !cogido(id).pin_at) throw new Error(`${alias(persona(id))} ya está en otro móvil. Pide a un gestor que lo desbloquee.`);
  validarPin(pin, deOtro(id) ? undefined : repetido ?? '');
}

/** Elige quién usa este móvil, con su PIN. Falla si está en otro y el PIN no vale. */
export async function ponerJugador(id, { pin, repetido } = {}) {
  if ((id || null) === actual && unido()) return;
  if (!id) return poner(id);
  let cuando;
  if (deOtro(id)) {
    if (!cogido(id).pin_at) throw new Error(`${alias(persona(id))} ya está en otro móvil. Pide a un gestor que lo desbloquee.`);
    validarPin(pin);
    cuando = await recuperarJugador(id, pin);
  } else {
    if (id !== actual) validarPin(pin, repetido ?? '');
    cuando = await reclamarJugador(id, pin);
  }
  poner(id, cuando);
  persistir();
}

/** Crear o cambiar el PIN de quien usa este móvil. */
function ventanaPin({ cambiar = false } = {}) {
  let hecho = false;
  hoja({
    titulo: cambiar ? 'Cambia tu PIN' : 'Crea tu PIN', boton: 'Guardar PIN',
    cuerpo: html`<p>${cambiar ? 'El anterior deja de valer.' : 'Si cambias de móvil o se borran los datos de la app, con tu PIN vuelves a entrar con tu nombre sin pedírselo a nadie.'}</p>
      <div class="pin-par">${cajasPin('pin', cambiar ? 'PIN nuevo' : 'Tu PIN')}${cajasPin('pin2', 'Repítelo')}</div>
      <p class="pin-ayuda">De 4 a 6 cifras. No se lo digas a nadie.</p>`,
    alMontar(form) { montarPin(form); form.elements.pin.focus(); },
    async alEnviar(d) {
      const { pin, repetido } = pinesDe(d);
      validarPin(pin, repetido);
      await ponerPin(actual, pin);
      hecho = true;
      anotar(LUEGO, null);
      mensaje(cambiar ? 'PIN cambiado' : 'PIN guardado');
    },
  }).addEventListener('close', () => { if (!hecho && !cambiar) anotar(LUEGO, String(Date.now())); });
}

// Quien se unió antes de que existiera el PIN: se le pide una vez y, si lo deja, otra a los tres días.
let pedido = false;
const faltaPin = () => !!desde && cogido(actual) && !cogido(actual).pin_at;
function pedirPin() {
  if (pedido || !faltaPin() || Date.now() - (Number(leer(LUEGO)) || 0) < 3 * 864e5) return;
  pedido = true;
  setTimeout(() => {
    if (!faltaPin() || document.querySelector('dialog[open]')) { pedido = false; return; } // otra ventana abierta: a la siguiente lectura
    ventanaPin();
  }, 1500);
}

// ---- Comprobar que sigue siendo suyo ------------------------------------------------
let mirando = false;
async function revisar() {
  if (mirando || !actual || !tablaLeida('jugador_moviles')) return;
  const fila = cogido(actual);
  if (desde) {
    if (fila && Date.parse(fila.reclamado_at) === Date.parse(desde)) return pedirPin();
    poner(null);
    return mensaje(fila ? 'Tu nombre se ha pasado a otro móvil. Si no has sido tú, habla con un gestor.' : 'Un gestor ha desbloqueado tu nombre. Vuelve a elegir quién eres.');
  }
  // Lo eligió antes de que existiera el bloqueo: se une ahora. Sin red, se prueba en la siguiente lectura.
  mirando = true;
  try { poner(actual, await reclamarJugador(actual)); } catch (e) {
    if (/^CDV/.test(e.codigo)) { poner(null); mensaje(e.message, { error: true }); }
  } finally { mirando = false; }
}
alCambiar(revisar);

// ---- Elegir ---------------------------------------------------------------------------
const nombre = j => (j.apodo ? `${j.apodo} (${j.nombre})` : j.nombre);
const esIPhoneSinInstalar = /iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.standalone === false;
/** Lo que hay que saber antes de elegir. */
export const avisoUnaVez = () => !miPersona() && html`<p class="una-vez">${icono('candado')}<span>Solo se elige una vez y queda unido a este móvil. Si cambias de móvil, lo recuperas con tu PIN.${esIPhoneSinInstalar && ' En el iPhone, la app instalada en la pantalla de inicio va aparte: allí entra con tu PIN.'}</span></p>`;

/**
 * Desplegable con la plantilla activa y el cuerpo técnico, para incluirlo en otra hoja. Con `soloJugadores`,
 * sin él. Si ya está elegido, se ve pero no se cambia. La hoja que lo use llama a montarJugador(form) y pasa sus datos a revisarEleccion y ponerJugador.
 */
export function campoJugador(vacia = 'Elige tu nombre', soloJugadores = false) {
  const id = miPersona(), yo = persona(id);
  if (fijo()) {
    const ayuda = cogido(id)?.pin_at ? 'Si cambias de móvil, lo recuperas con tu PIN' : 'Para cambiarlo, habla con un gestor';
    return html`<div class="campo"><span>Eres</span><div class="soy-fijo">${avatar(yo)}<span><strong>${alias(yo)}</strong><small>${ayuda}</small></span>${icono('candado')}</div><input type="hidden" name="jugador" value="${id}"></div>`;
  }
  const opcion = (clave, texto) => html`<option value="${clave}">${texto}${deOtro(clave) && ', en otro móvil'}</option>`;
  const jugadores = estado.jugadores.filter(j => j.activo).sort(porPlantilla).map(j => opcion(j.id, nombre(j)));
  const cuerpo = soloJugadores || !hayTecnicos() ? [] : cuerpoActivo(estado).map(m => opcion(`t${m.id}`, `${nombre(m)} · ${funcionTecnico(m)}`));
  return html`<label class="campo"><span>¿Quién eres?</span><select name="jugador">
    <option value="">${vacia}</option>${cuerpo.length ? html`<optgroup label="Jugadores">${jugadores}</optgroup><optgroup label="Cuerpo técnico">${cuerpo}</optgroup>` : jugadores}</select></label>
    <div class="zona-pin" data-zona-pin></div>`;
}
/** Enseña bajo la lista lo que pide el nombre elegido: crear su PIN o meterlo. */
export function montarJugador(form) {
  const select = form.querySelector('select[name=jugador]');
  if (!select) return;
  const zona = form.querySelector('[data-zona-pin]');
  const ver = () => { zona.innerHTML = html`${zonaPin(select.value)}`.toString(); montarPin(form); };
  select.addEventListener('change', ver);
  ver();
}

/**
 * Pregunta quién es. Devuelve su id, o null si se cierra sin elegir. Si ya se sabe, solo lo enseña.
 * `soloJugadores`: para lo que no hace el cuerpo técnico (disponibilidad, ropa).
 */
export const elegirJugador = ({ texto = 'Para felicitar a los compañeros, apuntarte a los eventos y recibir tus avisos.', soloJugadores = false } = {}) => new Promise(resolver => {
  if (soloJugadores && miTecnico()) { mensaje('Esto es solo para los jugadores.'); resolver(null); return; }
  const ya = fijo();
  const tienePin = ya && !!cogido(actual)?.pin_at;
  hoja({
    titulo: ya ? 'Este móvil es tuyo' : '¿Quién eres?', boton: ya ? 'Entendido' : 'Soy yo',
    extra: ya && html`<button type="button" class="boton" data-cambiar-pin>${tienePin ? 'Cambiar PIN' : 'Crear PIN'}</button>`,
    cuerpo: html`${!ya && html`<p>${texto}</p>`}${campoJugador(undefined, soloJugadores)}${avisoUnaVez()}`,
    alMontar(form, { cerrar }) {
      form.querySelector('[data-cambiar-pin]')?.addEventListener('click', () => { cerrar(); ventanaPin({ cambiar: tienePin }); });
      if (ya) return;
      montarJugador(form);
      const boton = form.querySelector('[data-enviar]');
      form.elements.jugador.addEventListener('change', e => {
        const id = e.target.value, j = persona(id);
        boton.textContent = !j ? 'Soy yo' : deOtro(id) && cogido(id).pin_at ? 'Pasarlo a este móvil' : `Soy ${alias(j)}`;
      });
    },
    async alEnviar(d) {
      if (!d.get('jugador')) throw new Error('Elige tu nombre en la lista.');
      if (!ya) { revisarEleccion(d); await ponerJugador(d.get('jugador'), pinesDe(d)); }
      resolver(miPersona());
    },
  }).addEventListener('close', () => resolver(null));
});

// ---- Gestores: desbloquear ---------------------------------------------------------------
/** Pregunta y deja libre a alguien. Devuelve true si se ha hecho. */
export async function desbloquear(id) {
  const j = persona(id);
  if (!await confirmar({ titulo: `Desbloquear a ${alias(j)}`, boton: 'Desbloquear', peligro: false,
    texto: `Su móvil dejará de estar unido a este nombre y podrá elegirse de nuevo, en ese móvil o en otro. Su PIN se borra: al elegirse pondrá uno nuevo. Sus votos y confirmaciones no se borran.` })) return false;
  await desbloquearJugador(id);
  mensaje(`${alias(j)} ya puede elegirse otra vez`);
  return true;
}
/** «Su móvil» en la ficha del jugador o del técnico. */
export const filaMovil = id => estado.esEditor && cogido(id) && html`<section><header class="titulo-seccion"><h2>Su móvil</h2><button type="button" class="boton mini" data-accion="desbloquear-jugador" data-id="${id}">Desbloquear</button></header>
  <p class="nota">Elegido en un móvil desde el ${dia(cogido(id).reclamado_at)}.${(cogido(id).pin_at ? ' Tiene PIN: si cambia de móvil, lo recupera con él.' : ' Aún no tiene PIN.')} Si olvida su PIN o lo eligió otro por error, desbloquéalo.</p></section>`;

/** Todos los jugadores y el cuerpo técnico, y si ya están en un móvil. */
export function verMoviles() {
  const jugadores = estado.jugadores.filter(j => j.activo || cogido(j.id)).sort(porPlantilla).map(j => j.id);
  const cuerpoTecnico = hayTecnicos() ? cuerpoActivo(estado).map(m => `t${m.id}`) : [], todos = [...jugadores, ...cuerpoTecnico];
  let conAvisos = null; // hasta que se lee no se dice nada de los avisos
  const avisos = id => (!conAvisos ? '' : !conAvisos.has(id) ? ' · Sin avisos' : conAvisos.get(id) ? ' · Con avisos' : ' · Con avisos, sin los suyos');
  const detalle = id => (!cogido(id) ? 'Sin elegir' : `Desde el ${dia(cogido(id).reclamado_at)}${cogido(id).pin_at ? ' · Con PIN' : ' · Sin PIN'}${avisos(id)}`);
  const fila = id => html`<li class="fila">${avatar(persona(id))}<span class="cuerpo"><strong>${alias(persona(id))}</strong><small>${detalle(id)}</small></span>
    ${cogido(id) && html`<button type="button" class="boton mini" data-soltar="${id}" aria-label="Desbloquear a ${alias(persona(id))}">Desbloquear</button>`}</li>`;
  const cuerpo = () => html`<p>${todos.filter(cogido).length} de ${todos.length} ya han elegido quién son. Quien cambia de móvil lo recupera con su PIN. Desbloquea a quien lo haya olvidado o se haya equivocado.${conAvisos && ' «Sin avisos»: ha dicho quién es, pero le falta activarlos en su móvil.'}</p><ul class="lista compacta">${jugadores.map(fila)}</ul>
    ${cuerpoTecnico.length > 0 && html`<h3>Cuerpo técnico</h3><ul class="lista compacta">${cuerpoTecnico.map(fila)}</ul>`}`;
  hoja({
    titulo: 'Móviles del equipo', boton: 'Hecho', alEnviar() {}, cuerpo: html`<div data-moviles>${cuerpo()}</div>`,
    alMontar(form, { fallo }) {
      movilesConAvisos().then(m => { conAvisos = m; form.querySelector('[data-moviles]').innerHTML = cuerpo().toString(); }).catch(() => {});
      form.addEventListener('click', async e => {
        const b = e.target.closest('[data-soltar]');
        if (!b) return;
        try { if (await desbloquear(b.dataset.soltar)) form.querySelector('[data-moviles]').innerHTML = cuerpo().toString(); } catch (err) { fallo(err.message); }
      });
    },
  });
}
