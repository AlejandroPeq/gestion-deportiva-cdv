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
// Los gestores no usan nada de lo de abajo: unen su cuenta a su nombre una vez (vincular_cuenta) y, con la sesión abierta, son
// esa persona en todos sus dispositivos, sin llave ni PIN. Al unirla se suelta el móvil con PIN que tuviera ese nombre.
// Si el móvil era de otra persona, esa vuelve al cerrar la sesión.
//
// Los demás: se elige una sola vez: la base de datos une el nombre a este móvil y
// ningún otro puede elegirlo. Al elegirse, se crea un PIN: si el
// móvil pierde sus datos o cambia de móvil, elige su nombre, mete el PIN y lo recupera él solo.
// Si olvida el PIN, un gestor lo desbloquea, desde la ficha o desde su cuenta, y pone otro.
// Nadie se queda sin PIN: a quien se eligió antes de que existiera se le abre una ventana que no se cierra sin crearlo.
import { LISTA_PERSONAS, PIN, ULTIMA_CONEXION } from './config.js';
import { estado, persona, esTecnico, hayTecnicos, movil as cogido, tablaLeida, alCambiar, alLeer, reclamarJugador, recuperarJugador, ponerPin, soltarNombre, desbloquearJugador, movilesConAvisos, ultimasVisitas, vincularCuenta, cuentasGestores, conUsuario, esSuperusuario, mirarCuenta } from './datos.js';
import { porPlantilla, cuerpoActivo } from './calculos.js';
import { html, icono, hoja, avatar, alias, dia, hora, diaISO, aFecha, mensaje, confirmar } from './ui.js';
import { montarPersonas, detallePersona } from './personas.js';

const GUARDADO = 'cdv:jugador', DESDE = 'cdv:jugador:desde', LUEGO = 'cdv:pin:luego';
const leer = k => { try { return localStorage.getItem(k); } catch { return null; } };
const anotar = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* solo dura esta visita */ } };
let actual = leer(GUARDADO);
let desde = leer(DESDE); // cuándo lo unió la base de datos; vacío si aún no lo ha hecho

const existe = id => (id && (!estado.cargado || persona(id)) ? id : null);
/** Quién es por su cuenta de gestor, o null. */
export const porCuenta = () => existe(estado.cuenta?.persona);
/** Un gestor que aún no ha dicho quién es (y la base de datos lo admite). */
export const cuentaSinNombre = () => estado.esEditor && !!estado.cuenta && !estado.cuenta.persona;
/** Id de quien usa este móvil, o null si no se ha dicho o ya no existe. */
export const miPersona = () => porCuenta() ?? existe(actual);
export const miJugador = () => (esTecnico(miPersona()) ? null : miPersona());
export const miTecnico = () => (esTecnico(miPersona()) ? miPersona() : null);
/** true si quien usa este móvil ya está unido a él, o entra con su cuenta */
export const unido = () => !!porCuenta() || !actual || !!desde;
const fijo = () => !!miPersona();
/** true si el servidor ha dicho en esta visita que ese nombre es de este móvil o de esta sesión. Lo guardado en el móvil no basta. */
export function confirmado() {
  if (porCuenta()) return estado.esEditor;
  const fila = tablaLeida('jugador_moviles') && desde && cogido(actual);
  return !!fila && Date.parse(fila.reclamado_at) === Date.parse(desde);
}
/** Entra con su usuario de gestor: ni se elige aquí ni tiene que meter un PIN. */
const conSuUsuario = id => id !== actual && conUsuario(id);
/** Ya es de alguien: unido a otro móvil (no a este) o a una cuenta de gestor. */
const deOtro = id => (!!cogido(id) && id !== actual) || conSuUsuario(id);
/** No se puede elegir ni con un PIN. */
const cerrado = id => conSuUsuario(id) || (deOtro(id) && !cogido(id).pin_at);
const porQueCerrado = id => (conSuUsuario(id) ? `${alias(persona(id))} entra con su usuario editor. Si eres tú, inicia sesión con tu correo.` : `${alias(persona(id))} ya está en otro móvil. Pide a un gestor que lo desbloquee.`);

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
  if (!id || (id === actual && unido() && !cuentaSinNombre())) return '';
  const fila = cogido(id);
  if (conSuUsuario(id)) {
    return estado.usuario ? html`<p class="una-vez">${icono('candado')}<span>Este nombre ya es de otro usuario editor. Si es un error, corrígelo en «Móviles del equipo».</span></p>`
      : html`<p class="una-vez">${icono('candado')}<span>Entra con su usuario editor, sin PIN y en cualquier dispositivo. Si eres tú, inicia sesión con tu correo.</span></p>
        <button type="button" class="boton" data-con-cuenta>Entrar con mi correo</button>`;
  }
  if (cuentaSinNombre()) {
    if (!deOtro(id) && !fila?.pin_at) return '';
    return fila.pin_at ? html`<p class="una-vez">${icono('candado')}<span>Este nombre ya tiene PIN. Para saber que eres tú, mételo. Después ya no te hará falta: ese móvil se suelta y entras siempre con tu correo.</span></p>${cajasPin('pin', 'Tu PIN')}`
      : html`<p class="una-vez">${icono('candado')}<span>Este nombre ya está en un móvil y no tiene PIN. Si eres tú, pide al superusuario que te una desde «Gestores».</span></p>`;
  }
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
  if (!id || (id === actual && unido() && !cuentaSinNombre())) return;
  const { pin, repetido } = pinesDe(d);
  if (conSuUsuario(id)) throw new Error(porQueCerrado(id));
  if (cuentaSinNombre() && !deOtro(id) && !cogido(id)?.pin_at) return; // con su cuenta no hace falta PIN, salvo que ese nombre ya tenga uno
  if (cerrado(id)) throw new Error(porQueCerrado(id));
  validarPin(pin, deOtro(id) || cuentaSinNombre() ? undefined : repetido ?? '');
}

/** Elige quién usa este móvil, con su PIN. Falla si está en otro y el PIN no vale. */
export async function ponerJugador(id, { pin, repetido } = {}) {
  if ((id || null) === actual && unido() && !cuentaSinNombre()) return;
  if (cuentaSinNombre()) { if (id) await vincularCuenta(id, pin); return; }
  if (!id) return poner(id);
  let cuando;
  if (deOtro(id)) {
    if (cerrado(id)) throw new Error(porQueCerrado(id));
    validarPin(pin);
    cuando = await recuperarJugador(id, pin);
  } else {
    if (id !== actual) validarPin(pin, repetido ?? '');
    cuando = await reclamarJugador(id, pin);
  }
  poner(id, cuando);
  persistir();
}

/** Guarda el primer PIN de quien usa este móvil. Si aún no estaba unido a él, lo une. */
async function estrenarPin(pin) {
  if (desde) return ponerPin(actual, pin);
  mirando = true; // que revisar() no se cruce
  try { poner(actual, await reclamarJugador(actual, pin)); } finally { mirando = false; }
}

/** Crear o cambiar el PIN de quien usa este móvil. */
function ventanaPin({ cambiar = false } = {}) {
  let hecho = false;
  hoja({
    titulo: cambiar ? 'Cambia tu PIN' : 'Crea tu PIN', boton: 'Guardar PIN',
    cuerpo: html`<p>${cambiar ? 'Escribe el que tienes ahora y, después, el nuevo. Si no lo recuerdas, pide a un gestor que te desbloquee.' : 'Si cambias de móvil o se borran los datos de la app, con tu PIN vuelves a entrar con tu nombre sin pedírselo a nadie.'}</p>
      ${cambiar && cajasPin('pin0', 'PIN actual')}
      <div class="pin-par">${cajasPin('pin', cambiar ? 'PIN nuevo' : 'Tu PIN')}${cajasPin('pin2', 'Repítelo')}</div>
      <p class="pin-ayuda">De 4 a 6 cifras. No se lo digas a nadie.</p>`,
    alMontar(form) { montarPin(form); (form.elements.pin0 ?? form.elements.pin).focus(); },
    async alEnviar(d) {
      const { pin, repetido } = pinesDe(d), antes = d.get('pin0') ?? undefined;
      if (cambiar && !/^\d{4,6}$/.test(antes)) throw new Error('Escribe tu PIN actual.');
      validarPin(pin, repetido);
      await (cambiar ? ponerPin(actual, pin, antes) : estrenarPin(pin));
      hecho = true;
      anotar(LUEGO, null);
      mensaje(cambiar ? 'PIN cambiado' : 'PIN guardado');
    },
  }).addEventListener('close', () => { if (!hecho && !cambiar) anotar(LUEGO, String(Date.now())); });
}

// ---- Quien está identificado y no tiene PIN -----------------------------------------
// Se unió antes de que existiera (PIN en js/config.js). Tiene que crearlo para seguir. Solo se le deja pasar si no se puede guardar.
let aplazado = 0; // hasta cuándo no se le pide; al abrir la app otra vez, desde cero
const conNombre = (t, p) => t.replaceAll('{nombre}', () => alias(p));
/** true si a quien usa este móvil le falta el PIN, o aún no está unido a él porque se eligió antes de que se guardara en la base de datos. */
function faltaPin() {
  if (porCuenta() || !persona(actual) || !tablaLeida('jugador_moviles')) return false;
  const fila = cogido(actual);
  return desde ? !!fila && !fila.pin_at : !fila && !conUsuario(actual);
}
const sinSalida = () => PIN.obligatorio || !desde; // sin unir a este móvil no hay nada que dejar para luego
const tocaPin = () => faltaPin() && (sinSalida() ? navigator.onLine && !estado.sinConexion && Date.now() >= aplazado
  : Date.now() - (Number(leer(LUEGO)) || 0) >= PIN.cadaDias * 864e5);

/** La ventana que no se cierra sin PIN. Salidas: crearlo, decir «No soy yo» o, si el guardado falla, seguir sin él por ahora. */
function pinObligatorio() {
  const T = PIN.textos, quien = actual, yo = persona(quien);
  let libre = false, reloj = 0;
  const d = hoja({
    titulo: T.titulo, boton: T.guardar,
    extra: html`<button type="button" class="boton" data-no-soy>${T.noSoyYo}</button>`,
    cuerpo: html`<div class="soy-fijo">${avatar(yo)}<span><strong>${alias(yo)}</strong><small>${detallePersona(yo)}</small></span></div>
      <p>${conNombre(T.para, yo)}</p>
      <div class="pin-par">${cajasPin('pin', 'Tu PIN')}${cajasPin('pin2', 'Repítelo')}</div>
      <p class="pin-ayuda">${T.ayuda}</p>`,
    alMontar(form, { cerrar, fallo }) {
      montarPin(form);
      form.querySelector('[data-cerrar]').remove();
      form.querySelector('.error-formulario').insertAdjacentHTML('afterend', html`<button type="button" class="boton" data-luego hidden>${T.luego}</button>`.toString());
      const luego = form.querySelector('[data-luego]'), noSoy = form.querySelector('[data-no-soy]');
      luego.addEventListener('click', () => {
        libre = true;
        aplazado = Date.now() + PIN.reintento * 60_000;
        cerrar();
        mensaje(T.otraVez);
      });
      noSoy.addEventListener('click', async () => {
        noSoy.disabled = true;
        try {
          await conSalida(async () => {
            if (!desde) return;
            mirando = true;
            try { await soltarNombre(quien); } finally { mirando = false; }
          });
        } catch (e) { noSoy.disabled = false; return fallo(e.message); }
        if (actual !== quien) return;
        poner(null); // y con esto se cierra la ventana
        mensaje(conNombre(T.suelto, yo));
        elegirJugador();
      });
    },
    async alEnviar(datos) {
      const { pin, repetido } = pinesDe(datos);
      validarPin(pin, repetido);
      try { await conSalida(() => estrenarPin(pin)); } catch (e) {
        if (desde || !/^CDV/.test(e.codigo)) throw e;
        poner(null); // ese nombre ya no puede ser de este móvil
        return mensaje(e.message, { error: true });
      }
      mensaje('PIN guardado');
    },
  });
  /** Habla con el servidor. Si falla o tarda, sale el botón de seguir sin PIN: que nadie se quede fuera de la app. */
  async function conSalida(f) {
    const ofrecer = () => { const b = d.querySelector('[data-luego]'); b.hidden = false; b.scrollIntoView({ block: 'nearest' }); };
    clearTimeout(reloj);
    reloj = setTimeout(ofrecer, PIN.espera * 1000);
    try { await f(); } catch (e) { setTimeout(ofrecer); throw e; } finally { clearTimeout(reloj); }
  }
  // Ha dejado de hacer falta: ya tiene PIN, un gestor lo ha desbloqueado o ha entrado con su cuenta.
  mirarPin = () => { if (actual !== quien || !faltaPin()) { libre = true; d.close(); } };
  d.addEventListener('cancel', e => e.preventDefault());
  d.addEventListener('close', () => {
    clearTimeout(reloj);
    mirarPin = null;
    if (!libre) pedirPin(0); // el gesto de volver, repetido, cierra cualquier ventana
  });
}

let mirarPin = null; // con la ventana abierta, comprueba si aún hace falta
alCambiar(() => mirarPin?.());
addEventListener('cdv:jugador', () => mirarPin?.());

let pedido = false;
function pedirPin(en = 1500) {
  if (pedido || !tocaPin()) return;
  pedido = true;
  setTimeout(() => {
    pedido = false;
    if (!tocaPin()) return;
    // Con otra ventana abierta, en cuanto se cierre. Y a un gestor, antes se le pregunta quién es: con su cuenta no hace falta PIN.
    if (document.hidden || document.querySelector('dialog[open]') || tocaPreguntar()) return pedirPin();
    if (sinSalida()) pinObligatorio(); else ventanaPin();
  }, en);
}

// ---- Comprobar que sigue siendo suyo ------------------------------------------------
let mirando = false;
async function revisar() {
  if (mirando || !actual || !tablaLeida('jugador_moviles')) return;
  const fila = cogido(actual);
  if (desde) {
    if (fila && Date.parse(fila.reclamado_at) === Date.parse(desde)) return pedirPin();
    const editor = conUsuario(actual); // ahora entra con su cuenta, quizá con esta misma sesión
    poner(null);
    if (porCuenta()) return; // entra con su cuenta: lo de este móvil no le afecta
    if (editor && estado.usuario) return mirarCuenta();
    if (editor) return mensaje('Tu nombre entra ahora con tu usuario editor. Inicia sesión con tu correo.');
    return mensaje(fila ? 'Tu nombre se ha pasado a otro móvil. Si no has sido tú, habla con un gestor.' : 'Un gestor ha desbloqueado tu nombre. Vuelve a elegir quién eres.');
  }
  // Lo eligió antes de que existiera el bloqueo y sigue sin unir. Si ese nombre está libre, se une al crear su PIN.
  if (porCuenta()) return;
  if (conUsuario(actual)) { const texto = porQueCerrado(actual); poner(null); return mensaje(texto); }
  if (!cogido(actual)) return pedirPin();
  // Si no, el servidor dice si es de este móvil. Sin red, se prueba en la siguiente lectura.
  mirando = true;
  try { poner(actual, await reclamarJugador(actual)); } catch (e) {
    if (/^CDV/.test(e.codigo)) { poner(null); mensaje(e.message, { error: true }); }
  } finally { mirando = false; }
}
alCambiar(revisar);
alLeer(revisar);

// ---- La cuenta de un gestor ------------------------------------------------------------
let deCuenta = estado.cuenta?.persona ?? null;
alCambiar(() => { // entra, sale o la ha cambiado el superusuario
  const ahora = estado.cuenta?.persona ?? null;
  if (ahora !== deCuenta) { deCuenta = ahora; dispatchEvent(new Event('cdv:jugador')); }
  preguntarCuenta();
});
// La primera vez que entra se le pregunta quién es, una sola vez en cada dispositivo. Si lo cierra, lo elige cuando quiera desde su cuenta.
const PREGUNTADO = 'cdv:cuenta:nadie';
let preguntando = false;
const tocaPreguntar = () => cuentaSinNombre() && estado.cargado && estado.jugadores.length > 0 && leer(PREGUNTADO) !== estado.cuenta.usuario;
function preguntarCuenta() {
  if (preguntando || !tocaPreguntar()) return;
  preguntando = true;
  setTimeout(() => {
    preguntando = false;
    if (document.hidden || document.querySelector('dialog[open]')) return preguntarCuenta(); // con otra ventana abierta, en cuanto se cierre
    if (!tocaPreguntar()) return;
    anotar(PREGUNTADO, estado.cuenta.usuario);
    elegirJugador();
  }, 1200);
}

// ---- Elegir ---------------------------------------------------------------------------
const esIPhoneSinInstalar = /iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.standalone === false;
/** Lo que hay que saber antes de elegir. */
export const avisoUnaVez = () => cuentaSinNombre() ? !miPersona() && html`<p class="una-vez">${icono('usuario')}<span>Queda unido a tu cuenta de gestor y vale en todos tus dispositivos, sin PIN.</span></p>` : !miPersona() && html`<p class="una-vez">${icono('candado')}<span>Solo se elige una vez y queda unido a este móvil. Si cambias de móvil, lo recuperas con tu PIN.${esIPhoneSinInstalar && ' En el iPhone, la app instalada en la pantalla de inicio va aparte: allí entra con tu PIN.'}</span></p>`;

/**
 * Campo para decir quién eres, para incluirlo en otra hoja. Con `vacia` es un botón con ese texto que abre la lista
 * en su ventana; sin él, la lista está a la vista. Si ya está elegido, se ve pero no se cambia. La hoja que lo use llama
 * a montarJugador(form), escucha 'change' en form.elements.jugador y pasa sus datos a revisarEleccion y ponerJugador.
 * `preguntar`: aunque el móvil ya sea de alguien, para que un gestor confirme si es él.
 */
export function campoJugador(vacia = '', preguntar = false) {
  const id = miPersona(), yo = persona(id);
  if (fijo() && !preguntar) {
    const ayuda = porCuenta() ? 'Con tu cuenta de gestor, en todos tus dispositivos' : cogido(id)?.pin_at ? 'Si cambias de móvil, lo recuperas con tu PIN' : 'Para cambiarlo, habla con un gestor';
    return html`<div class="campo"><span>Eres</span><div class="soy-fijo">${avatar(yo)}<span><strong>${alias(yo)}</strong><small>${ayuda}</small></span>${icono(porCuenta() ? 'hecho' : 'candado')}</div><input type="hidden" name="jugador" value="${id}"></div>`;
  }
  return html`<div class="quien" data-elegir-quien="${vacia}"><input type="hidden" name="jugador" value="${preguntar && id}"><div data-elegido></div>${!vacia && html`<div class="personas" data-lista></div>`}</div>
    <div class="zona-pin" data-zona-pin></div>`;
}
/** Pone en marcha el campo: la lista, la persona elegida y, debajo, lo que pide (crear su PIN o meterlo). */
export function montarJugador(form, { soloJugadores = false } = {}) {
  const caja = form.querySelector('[data-elegir-quien]');
  if (!caja) return;
  const campo = form.elements.jugador, zona = form.querySelector('[data-zona-pin]'), elegido = caja.querySelector('[data-elegido]'), lista = caja.querySelector('[data-lista]');
  const vacia = caja.dataset.elegirQuien, opciones = { soloJugadores, enOtro: id => deOtro(id) && (conSuUsuario(id) ? LISTA_PERSONAS.conUsuario : LISTA_PERSONAS.enOtroMovil) };
  const ver = () => {
    const p = persona(campo.value);
    elegido.innerHTML = html`${p ? html`<div class="soy-fijo">${avatar(p)}<span><strong>${alias(p)}</strong><small>${detallePersona(p)}</small></span><button type="button" class="boton mini" data-cambiar>Cambiar</button></div>`
      : vacia && html`<div class="campo"><span>¿Quién eres?</span><button type="button" class="soy-fijo" data-cambiar><span>${vacia}</span>${icono('abajo')}</button></div>`}`.toString();
    if (lista) lista.hidden = !!p;
    zona.innerHTML = html`${zonaPin(campo.value)}`.toString();
    montarPin(form);
  };
  const poner = id => {
    campo.value = id;
    ver();
    campo.dispatchEvent(new Event('change', { bubbles: true }));
    form.querySelector('.hoja-cuerpo').scrollTop = 0;
    (zona.querySelector('input') ?? elegido.querySelector('button'))?.focus({ preventScroll: true }); // la fila tocada ya no está
  };
  // «Entrar con mi correo»: arriba de la lista y al tocar a quien ya tiene usuario.
  form.addEventListener('click', e => {
    if (!e.target.closest('[data-con-cuenta]')) return;
    form.closest('dialog').close();
    import('./formularios.js').then(m => m.formAcceso()).catch(() => mensaje('No hay conexión.', { error: true }));
  });
  if (lista) montarPersonas(lista, { ...opciones, alElegir: poner });
  elegido.addEventListener('click', e => {
    if (!e.target.closest('[data-cambiar]')) return;
    if (lista) { poner(''); lista.querySelector('button, input')?.focus({ preventScroll: true }); return; }
    abrirPersonas({ ...opciones, titulo: '¿Quién eres?', vacia, actual: campo.value, alElegir: poner });
  });
  ver();
}

/**
 * Pregunta quién es. Devuelve su id, o null si se cierra sin elegir. Si ya se sabe, solo lo enseña.
 * `soloJugadores`: para lo que no hace el cuerpo técnico (disponibilidad, ropa).
 */
export const elegirJugador = ({ texto = 'Para felicitar a los compañeros, apuntarte a los eventos y recibir tus avisos.', soloJugadores = false } = {}) => new Promise(resolver => {
  if (soloJugadores && miTecnico()) { mensaje('Esto es solo para los jugadores.'); resolver(null); return; }
  const solo = soloJugadores, cuenta = cuentaSinNombre(); // un gestor que lo dice por primera vez: puede ser cualquiera de la lista
  const ya = fijo() && !cuenta;
  const tienePin = ya && !!cogido(actual)?.pin_at;
  if (cuenta) { soloJugadores = false; texto = 'Elige tu nombre una sola vez. Queda unido a tu cuenta de gestor y la app sabrá que eres tú en todos tus dispositivos, sin PIN.'; }
  hoja({
    titulo: porCuenta() ? 'Eres tú' : ya ? 'Este móvil es tuyo' : '¿Quién eres?', boton: ya ? 'Entendido' : 'Soy yo',
    extra: ya && !porCuenta() && html`<button type="button" class="boton" data-cambiar-pin>${tienePin ? 'Cambiar PIN' : 'Crear PIN'}</button>`,
    cuerpo: html`${!ya && html`<p>${texto}</p>`}
      ${!ya && !estado.usuario && html`<button type="button" class="soy-fijo con-cuenta" data-con-cuenta>${icono('usuario')}<span><strong>¿Eres gestor?</strong><small>Entra con tu correo y no necesitas PIN</small></span>${icono('siguiente')}</button>`}
      ${campoJugador('', cuenta)}${porCuenta() ? html`<p class="nota">${esSuperusuario() ? 'Si no eres tú, cámbialo en tu cuenta, en «Gestores».' : 'Si no eres tú, el superusuario puede cambiarlo.'}</p>` : !cuenta && avisoUnaVez()}`,
    alMontar(form, { cerrar }) {
      form.querySelector('[data-cambiar-pin]')?.addEventListener('click', () => { cerrar(); ventanaPin({ cambiar: tienePin }); });
      if (ya) return;
      montarJugador(form, { soloJugadores });
      const boton = form.querySelector('[data-enviar]');
      const verBoton = () => {
        const id = form.elements.jugador.value, j = persona(id);
        boton.hidden = !j || cerrado(id); // hasta que se elige, se toca un nombre. En otro móvil y sin PIN, solo puede un gestor
        if (j) boton.textContent = deOtro(id) && !cuenta ? 'Pasarlo a este móvil' : `Soy ${alias(j)}`;
      };
      form.elements.jugador.addEventListener('change', verBoton);
      verBoton();
    },
    async alEnviar(d) {
      if (!d.get('jugador')) throw new Error('Elige tu nombre en la lista.');
      if (!ya) {
        revisarEleccion(d);
        if (cuenta) { await vincularCuenta(d.get('jugador'), pinesDe(d).pin); mensaje(`Eres ${alias(persona(miPersona()))} en todos tus dispositivos`); }
        else await ponerJugador(d.get('jugador'), pinesDe(d));
      }
      resolver(solo && miTecnico() ? null : miPersona());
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
  <p class="nota">Elegido en un móvil desde el ${dia(cogido(id).reclamado_at)}.${(cogido(id).pin_at ? ' Tiene PIN: si cambia de móvil, lo recupera con él.' : ` Aún no tiene PIN${PIN.obligatorio ? ': la app le hará crearlo la próxima vez que la abra' : ''}.`)} Si olvida su PIN o lo eligió otro por error, desbloquéalo.</p></section>`;

/** «hoy, 21:14», «ayer, 9:05» o «el 21 dic, 9:05». Sin la hora, solo el día. */
function cuandoFue(iso, conHora) {
  const d = diaISO(aFecha(iso)), ayer = new Date();
  ayer.setDate(ayer.getDate() - 1);
  return `${d === diaISO() ? 'hoy' : d === diaISO(ayer) ? 'ayer' : `el ${dia(iso)}`}${conHora ? `, ${hora(iso)}` : ''}`;
}

/** Todos los jugadores y el cuerpo técnico, si ya están en un móvil y cuándo entraron por última vez. */
export function verMoviles() {
  const jugadores = estado.jugadores.filter(j => j.activo || cogido(j.id)).sort(porPlantilla).map(j => j.id);
  const cuerpoTecnico = hayTecnicos() ? cuerpoActivo(estado).map(m => `t${m.id}`) : [], todos = [...jugadores, ...cuerpoTecnico];
  let conAvisos = null; // hasta que se lee no se dice nada de los avisos
  let cuentas = []; // las de los gestores, con quién es cada una
  const conCuenta = id => cuentas.some(c => c.persona === id);
  const avisos = id => (!conAvisos ? '' : !conAvisos.has(id) ? ' · Sin avisos' : conAvisos.get(id) ? ' · Con avisos' : ' · Con avisos, sin los suyos');
  const detalle = id => (conCuenta(id) ? `${LISTA_PERSONAS.conUsuario}${avisos(id)}` : !cogido(id) ? 'Sin elegir' : `Desde el ${dia(cogido(id).reclamado_at)}${cogido(id).pin_at ? ' · Con PIN' : ' · Sin PIN'}${avisos(id)}`);
  let visitas = null; // la última conexión de cada uno, cuando se lea
  const visita = id => {
    if (!visitas || !(cogido(id) || conCuenta(id))) return '';
    const v = visitas.get(id), T = ULTIMA_CONEXION.textos;
    return html`<small>${v ? (v.exacta ? T.exacta : T.antes).replace('{cuando}', () => cuandoFue(v.cuando, v.exacta)) : T.nada}</small>`;
  };
  const fila = id => html`<li class="fila">${avatar(persona(id))}<span class="cuerpo"><strong>${alias(persona(id))}</strong><small>${detalle(id)}</small>${visita(id)}</span>
    ${cogido(id) && !conCuenta(id) && html`<button type="button" class="boton mini" data-soltar="${id}" aria-label="Desbloquear a ${alias(persona(id))}">Desbloquear</button>`}</li>`;
  const filaCuenta = c => { const p = persona(c.persona); return html`<li class="fila">${p ? avatar(p) : html`<span class="avatar">${icono('usuario')}</span>`}<span class="cuerpo"><strong>${p ? alias(p) : c.nombre}</strong><small>${p ? c.nombre : 'Aún no ha dicho quién es'}${c.mia && ' · Tu cuenta'}</small></span></li>`; };
  const cuerpo = () => html`<p>${todos.filter(id => cogido(id) || conCuenta(id)).length} de ${todos.length} ya han elegido quién son. Quien cambia de móvil lo recupera con su PIN. Desbloquea a quien lo haya olvidado o se haya equivocado: su móvil y su PIN se borran y su nombre queda libre.${conAvisos && ' «Sin avisos»: ha dicho quién es, pero le falta activarlos en su móvil.'}</p><ul class="lista compacta">${jugadores.map(fila)}</ul>
    ${cuerpoTecnico.length > 0 && html`<h3>Cuerpo técnico</h3><ul class="lista compacta">${cuerpoTecnico.map(fila)}</ul>`}
    ${cuentas.length > 0 && html`<h3>Cuentas de gestor</h3><p>Entran con su correo y son esa persona en todos sus dispositivos, sin móvil ni PIN. Si ese nombre tenía un móvil con PIN, se suelta al unirlo. ${esSuperusuario() ? 'Las cambias en «Gestores».' : 'Solo las cambia el superusuario.'}</p><ul class="lista compacta cuentas">${cuentas.map(filaCuenta)}</ul>`}`;
  hoja({
    titulo: 'Móviles del equipo', boton: 'Hecho', alEnviar() {}, cuerpo: html`<div data-moviles>${cuerpo()}</div>`,
    alMontar(form, { fallo }) {
      const pintar = () => { form.querySelector('[data-moviles]').innerHTML = cuerpo().toString(); };
      const leerCuentas = () => estado.cuenta && cuentasGestores().then(c => { cuentas = c; pintar(); }).catch(() => {});
      movilesConAvisos().then(m => { conAvisos = m; pintar(); }).catch(() => {});
      if (ULTIMA_CONEXION.activo) ultimasVisitas().then(v => { visitas = v; pintar(); }).catch(() => {});
      leerCuentas();
      form.addEventListener('click', async e => {
        const b = e.target.closest('[data-soltar]');
        if (!b) return;
        try { if (await desbloquear(b.dataset.soltar)) form.querySelector('[data-moviles]').innerHTML = cuerpo().toString(); } catch (err) { fallo(err.message); }
      });
    },
  });
}
