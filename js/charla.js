// La ventana de una conversación, sus opciones y la lista de quién está activo. Lo demás, en js/activos.js. Estilos: css/charla.css.
import { CHAT } from './config.js';
import { persona, esTecnico } from './datos.js';
import { demarcacion, funcionTecnico } from './calculos.js';
import { quienesDentro } from './presencia.js';
import { charla, puedeEscribir, escribir, ponerAbierta, vaciar, silenciado, silenciar, bloqueado, bloquear, gente, numero, tocar, textoNadie } from './activos.js';
import { html, icono, avatar, alias, hoja, mensaje, seguirTeclado, plural } from './ui.js';

const rol = id => (esTecnico(id) ? funcionTecnico(persona(id)) : demarcacion(persona(id))) || (esTecnico(id) ? 'Cuerpo técnico' : 'Jugador');
const ESTADOS = { enviando: 'Enviando', llegado: 'Le ha llegado', perdido: 'No le ha llegado' };

/** Repinta con cada mensaje y con cada entrada o salida, hasta que la ventana se cierra. */
function mientrasAbierta(d, pintar) {
  const oir = ['cdv:charla', 'cdv:dentro'];
  oir.forEach(e => addEventListener(e, pintar));
  d.addEventListener('close', () => oir.forEach(e => removeEventListener(e, pintar)));
  pintar();
}

export function verCharla(id) {
  const p = persona(id);
  if (!p || document.querySelector(`dialog.charla[data-con="${id}"]`)) return;
  document.querySelector('dialog.charla')?.close(); // una a la vez
  const d = document.createElement('dialog');
  d.className = 'hoja charla';
  d.dataset.con = id;
  d.setAttribute('aria-label', `Conversación con ${alias(p)}`);
  d.innerHTML = html`<form novalidate>
    <header>${avatar(p)}<span class="charla-quien"><strong>${alias(p)}</strong><small data-esta role="status"></small></span>
      <button type="button" class="boton-icono" data-opciones aria-label="Opciones de la conversación">${icono('OTRO')}</button>
      <button type="button" class="boton-icono" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button></header>
    <div class="charla-rueda"><p class="charla-nota">${CHAT.aviso}</p><ul role="log" aria-label="Mensajes"></ul><p class="charla-nota" data-ido hidden></p></div>
    <footer><textarea name="texto" rows="1" maxlength="${CHAT.largo}" enterkeyhint="send" autocomplete="off" aria-label="Mensaje para ${alias(p)}"></textarea>
      <button class="charla-enviar" aria-label="Enviar">${icono('subir')}</button></footer></form>`;
  document.body.append(d);
  const form = d.querySelector('form'), campo = form.texto, rueda = d.querySelector('.charla-rueda'), ul = d.querySelector('ul'), enviar = d.querySelector('.charla-enviar');
  let pintado = '', estuvo = quienesDentro().includes(id);

  const pintar = () => {
    const c = charla(id), esta = quienesDentro().includes(id), veto = bloqueado(id), si = esta && !veto && puedeEscribir(id);
    d.querySelector('[data-esta]').textContent = veto ? 'Bloqueado' : esta ? 'Activo ahora' : 'Ha salido de la app';
    d.classList.toggle('esta', esta && !veto);
    const ido = d.querySelector('[data-ido]');
    ido.hidden = esta || veto || !estuvo || !c.mensajes.length;
    ido.textContent = `${alias(p)} ha salido. Si vuelve, podéis seguir aquí.`;
    estuvo ||= esta;
    // Lo escrito se queda aunque salga: si vuelve, se envía.
    enviar.disabled = !si;
    campo.disabled = !si && !campo.value;
    campo.placeholder = si ? 'Escribe un mensaje' : veto ? 'Le has bloqueado' : esta ? 'Ahora no puedes escribirle' : 'No está en la app';
    // El estado va bajo el último de los míos, y en todos los que no han llegado.
    const ultimo = c.mensajes.findLast(m => m.mio);
    const nuevo = html`${c.mensajes.map(m => html`<li class="${m.mio && 'mio'}"><p>${m.texto}</p>${m.mio && (m === ultimo || ['perdido', 'fallo'].includes(m.estado)) && (['perdido', 'fallo'].includes(m.estado)
      ? html`<small class="mal">${m.motivo ?? ESTADOS.perdido}${si && html` <button type="button" data-otra="${m.id}">Repetir</button>`}</small>` : html`<small>${ESTADOS[m.estado]}</small>`)}</li>`)}`.toString();
    if (nuevo === pintado) return;
    const abajo = rueda.scrollHeight - rueda.scrollTop - rueda.clientHeight < 80 || !pintado || c.mensajes.at(-1)?.mio;
    ul.innerHTML = pintado = nuevo;
    if (abajo) rueda.scrollTop = rueda.scrollHeight;
  };
  const crecer = () => { campo.style.height = 'auto'; campo.style.height = `${Math.min(campo.scrollHeight, 132)}px`; };

  campo.addEventListener('input', crecer);
  // Con teclado de verdad, Intro envía y Mayús + Intro cambia de línea. En el móvil, el botón de enviar del teclado también es Intro.
  campo.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  enviar.addEventListener('pointerdown', e => e.preventDefault()); // que no se cierre el teclado
  form.addEventListener('submit', e => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (!texto || enviar.disabled) return;
    campo.value = '';
    crecer();
    escribir(id, texto);
  });
  d.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar]')) return d.close();
    if (e.target.closest('[data-opciones]')) return opciones(id, d);
    const otra = e.target.closest('[data-otra]'), m = otra && charla(id).mensajes.find(x => x.id === otra.dataset.otra);
    if (m) escribir(id, m.texto, m);
  });
  d.addEventListener('close', () => { ponerAbierta(null); d.remove(); });
  d.showModal();
  ponerAbierta(id);
  seguirTeclado(d, rueda);
  window.visualViewport?.addEventListener('resize', () => { rueda.scrollTop = rueda.scrollHeight; }, { signal: finDe(d) });
  mientrasAbierta(d, pintar);
  if (matchMedia('(pointer: fine)').matches) campo.focus();
}
/** Una señal que se corta al cerrar la ventana, para quitar lo que se escucha fuera de ella. */
function finDe(d) { const c = new AbortController(); d.addEventListener('close', () => c.abort()); return c.signal; }

function opciones(id, ventana) {
  const nombre = alias(persona(id)), opcion = (cual, dibujo, titulo, texto) => html`<li><button type="button" data-op="${cual}">${icono(dibujo)}<span><strong>${titulo}</strong><small>${texto}</small></span></button></li>`;
  hoja({
    titulo: nombre, boton: 'Hecho', alEnviar() {},
    cuerpo: html`<ul class="charla-opciones">
      ${silenciado(id) ? opcion('mudo', 'campana', 'Quitar el silencio', 'Volverás a ver un aviso cuando te escriba.') : opcion('mudo', 'mudo', 'Silenciar', 'Sus mensajes llegan, pero sin aviso en pantalla.')}
      ${bloqueado(id) ? opcion('veto', 'veto', 'Desbloquear', 'Podrá volver a escribirte.') : opcion('veto', 'veto', 'Bloquear', 'No podrá escribirte. No se le dice.')}
      ${opcion('vaciar', 'papelera', 'Vaciar la conversación', 'Se borra de tu móvil ya, sin esperar a salir.')}</ul>`,
    alMontar(form, { cerrar }) {
      form.addEventListener('click', e => {
        const op = e.target.closest('[data-op]')?.dataset.op;
        if (!op) return;
        cerrar();
        if (op === 'mudo') mensaje(silenciar(id) ? `${nombre}, en silencio` : `${nombre} vuelve a avisar`);
        else if (op === 'veto') mensaje(bloquear(id) ? `${nombre} ya no puede escribirte` : `${nombre} puede escribirte`);
        else { ventana.close(); vaciar(id); mensaje('Conversación borrada'); }
      });
    },
  });
}

/** Quién está activo, en una lista: la entrada de la cabecera. */
export function verActivos() {
  hoja({
    titulo: 'Activos ahora', boton: 'Cerrar', cuerpo: html`<div data-gente></div>`, alEnviar() {},
    alMontar(form, { cerrar }) {
      const caja = form.querySelector('[data-gente]');
      mientrasAbierta(form.closest('dialog'), () => {
        const g = gente();
        caja.innerHTML = g.length ? html`<ul class="lista activos-lista">${g.map(x => html`<li><button type="button" class="fila" data-tocar="${x.id}">${avatar(x.p)}<span class="cuerpo"><strong>${alias(x.p)}</strong><small>${x.esta ? rol(x.id) : 'Ha salido de la app'}</small></span>
          ${x.escribe || x.sinLeer ? html`<span class="activos-escribir">${icono('charla')}${numero(x.sinLeer)}</span>` : icono('siguiente')}</button></li>`)}</ul>`.toString()
          : html`<p><strong>${textoNadie()}</strong></p><p>En cuanto entre alguien, lo verás aquí y en el número de arriba.</p>`.toString();
      });
      form.addEventListener('click', e => { const b = e.target.closest('[data-tocar]'); if (b) { cerrar(); tocar(b.dataset.tocar); } });
    },
  });
}
