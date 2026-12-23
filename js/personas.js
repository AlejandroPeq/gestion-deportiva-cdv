// La lista para elegir a una persona: jugadores por línea y cuerpo técnico por cargo, en dos pestañas y con buscador.
//   - «¿Quién eres?»: la pone js/identidad.js, que es quien sabe de móviles y de PIN.
//   - Dentro de un formulario (multas, bajas, «Viene con»): campoPersona() y montarCampoPersona(), en lugar de un desplegable.
// Lo que se ve se cambia en LISTA_PERSONAS (js/config.js).
import { estado, hayTecnicos } from './datos.js';
import { LISTA_PERSONAS } from './config.js';
import { POSICIONES, demarcacion, porPuesto, dorsales, cuerpoActivo, funcionTecnico } from './calculos.js';
import { html, icono, hoja, avatar, alias, vacio } from './ui.js';
import { buscador, coincide, borrarBusqueda } from './vistas/comunes.js';

/** El id con el que se elige a alguien: el uuid de un jugador o 't12' de un técnico. */
const idDe = p => (typeof p.id === 'number' ? `t${p.id}` : p.id);
/** Segunda línea de una persona: su nombre completo si se le conoce por el apodo, y el cargo o la demarcación. */
export const detallePersona = p => (typeof p.id === 'number' ? [funcionTecnico(p), p.apodo && p.nombre].filter(Boolean).join(' · ')
  : (p.apodo && p.nombre) || demarcacion(p));

/**
 * Pinta la lista en `el` y llama a `alElegir(id)` con la que se toque: el uuid de un jugador o 't12' de un técnico.
 * `jugadores` y `cuerpo`: quiénes salen; si no se dicen, los que están en el equipo. `actual`: el id ya elegido.
 * `enOtro(id)`: si el nombre ya es de alguien, el texto que lo dice. Se puede tocar igual: así se recupera con el PIN o se explica cómo entrar.
 */
export function montarPersonas(el, { soloJugadores = false, jugadores: plantilla = estado.jugadores.filter(j => j.activo), cuerpo = soloJugadores || !hayTecnicos() ? [] : cuerpoActivo(estado),
  actual = '', nadie = 'Los gestores aún no han añadido jugadores.', enOtro = () => false, alElegir }) {
  const dorsal = dorsales(estado), sitio = j => ({ jugador: j, dorsal: dorsal(j) });
  const jugadores = [...plantilla].sort((a, b) => porPuesto(sitio(a), sitio(b)));
  let pestana = (jugadores.length || !cuerpo.length) && !cuerpo.some(m => idDe(m) === actual) ? 'JUGADORES' : 'CUERPO', busqueda = '';

  const fila = p => {
    const id = idDe(p), otro = enOtro(id), n = LISTA_PERSONAS.dorsal && id === p.id ? dorsal(p) : null;
    return html`<li><button type="button" class="fila ${otro && 'en-otro'}" data-elegir="${id}" ${id === actual && html`aria-current="true"`}><span class="per-cara">${avatar(p)}${otro && html`<i>${icono('candado')}</i>`}</span>
      <span class="cuerpo"><strong>${alias(p)}</strong><small>${detallePersona(p)}</small>${otro && html`<small class="per-otro">${otro}</small>`}</span>${id === actual && html`<span class="per-actual">${icono('hecho')}</span>`}${n != null && html`<b class="numero"><span class="oculto">Dorsal </span>${n}</b>`}</button></li>`;
  };
  const grupo = (titulo, gente) => gente.length > 0 && html`<section><h3>${titulo}<span>${gente.length}</span></h3><ul class="lista compacta">${gente.map(fila)}</ul></section>`;
  const porLineas = gente => [...Object.entries(POSICIONES).map(([k, t]) => grupo(t, gente.filter(j => j.posicion === k))), grupo('Sin posición', gente.filter(j => !POSICIONES[j.posicion]))];
  const lista = () => {
    const buscando = busqueda.trim() !== '';
    const js = jugadores.filter(j => coincide([j.nombre, j.apodo, dorsal(j)], busqueda)), ts = cuerpo.filter(m => coincide([m.nombre, m.apodo, funcionTecnico(m)], busqueda));
    if (!jugadores.length && !cuerpo.length) return vacio('Aún no hay nadie', nadie);
    // Al buscar se mira en las dos pestañas: así no hay que acertar con la suya.
    if (buscando) return js.length + ts.length ? html`${porLineas(js)}${grupo('Cuerpo técnico', ts)}` : vacio('Sin resultados', `Nadie coincide con «${busqueda.trim()}».`);
    return pestana === 'CUERPO' ? html`<ul class="lista compacta">${ts.map(fila)}</ul>` : porLineas(js);
  };

  el.innerHTML = html`${LISTA_PERSONAS.buscador && buscador('', cuerpo.length ? 'Nombre, apodo o cargo' : 'Nombre o dorsal', 'Buscar en la lista')}
    ${jugadores.length > 0 && cuerpo.length > 0 && html`<div class="segmentos" role="group" aria-label="Quiénes">${[['JUGADORES', 'Jugadores'], ['CUERPO', 'Cuerpo técnico']].map(([v, t]) =>
      html`<button type="button" data-pestana="${v}" aria-pressed="${String(v === pestana)}">${t}</button>`)}</div>`}
    <div class="per-lista" data-personas>${lista()}</div>`.toString();
  const zona = el.querySelector('[data-personas]'), tira = el.querySelector('.segmentos'), campo = el.querySelector('.buscador input');
  const pintar = () => { zona.innerHTML = html`${lista()}`.toString(); (el.closest('.hoja-cuerpo') ?? el).scrollTop = 0; };
  campo?.addEventListener('input', () => {
    busqueda = campo.value;
    campo.nextElementSibling.hidden = !campo.value;
    if (tira) tira.hidden = busqueda.trim() !== '';
    pintar();
  });
  campo?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); campo.blur(); } }); // está dentro de un formulario: que no lo envíe
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.dataset.elegir) alElegir(b.dataset.elegir);
    else if (b?.dataset.accion === 'borrar-busqueda') borrarBusqueda(b);
    else if (b?.dataset.pestana && b.dataset.pestana !== pestana) {
      pestana = b.dataset.pestana;
      tira.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      pintar();
    }
  });
}

/** La lista en su propia ventana. Con `vacia`, el texto del botón de abajo, se puede no elegir a nadie (`alElegir('')`). Lo demás, como en montarPersonas. */
export function abrirPersonas({ titulo, vacia = '', alElegir, ...opciones }) {
  hoja({
    titulo, boton: vacia || 'Cerrar', cuerpo: html`<div class="personas" data-lista></div>`, alEnviar() { if (vacia) alElegir(''); },
    alMontar(form, { cerrar }) {
      form.querySelector('[data-enviar]').hidden = !vacia; // si hay que elegir, se toca un nombre
      montarPersonas(form.querySelector('[data-lista]'), { ...opciones, alElegir: id => { cerrar(); alElegir(id); } });
    },
  });
}

/** Campo de un formulario para elegir a una persona: un botón que abre la lista. Su valor va en `nombre`, como en un desplegable. */
export const campoPersona = (nombre, etiqueta, valor = '') => html`<div class="campo" data-campo-persona="${nombre}"><span id="per-${nombre}">${etiqueta}</span><input type="hidden" name="${nombre}" value="${valor}"><button type="button" class="soy-fijo" aria-haspopup="dialog"></button></div>`;
/**
 * Lo pone en marcha. `pista`: lo que dice sin nadie elegido; `opcional`: se puede dejar así. `jugadores` y `cuerpo`: quiénes salen.
 * Al elegir lanza 'change' en el campo. Un campo oculto no lo valida el navegador: si es obligatorio, se mira al enviar.
 */
export function montarCampoPersona(form, nombre, { titulo, pista, opcional = false, jugadores, cuerpo = [], nadie }) {
  const caja = form.querySelector(`[data-campo-persona="${nombre}"]`), campo = caja.querySelector('input'), boton = caja.querySelector('button');
  const ver = () => {
    const p = campo.value && [...jugadores, ...cuerpo].find(x => idDe(x) === campo.value);
    boton.innerHTML = html`${p && avatar(p)}<span id="per-${nombre}-valor">${p ? html`<strong>${alias(p)}</strong><small>${detallePersona(p)}</small>` : pista}</span>${icono('abajo')}`.toString();
  };
  boton.setAttribute('aria-labelledby', `per-${nombre} per-${nombre}-valor`);
  boton.addEventListener('click', () => abrirPersonas({
    titulo, vacia: opcional ? pista : '', jugadores, cuerpo, nadie, actual: campo.value,
    alElegir(id) { if (id === campo.value) return; campo.value = id; ver(); campo.dispatchEvent(new Event('change', { bubbles: true })); },
  }));
  ver();
}
