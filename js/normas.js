// «Normativa de multas», en la ventana del avatar: qué se multa, cuánto cuesta y cómo se paga. Solo para leer.
// No tiene textos ni importes propios: motivos, importes y notas salen de js/normativa.js, lo mismo que usa la app al poner una
// multa, y el plazo, de la base de datos (plazo(), en js/calculos.js), que es quien cuenta las quedadas.
// Clases con prefijo nm- (css/normas.css).
import { estado, config } from './datos.js';
import { NORMATIVA, DEPORTIVAS, SECCION, familia, textoMotivo } from './normativa.js';
import { plazo } from './calculos.js';
import { html, icono, hoja, euros } from './ui.js';

export const listos = new Promise(resolver => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/normas.css' });
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero se lee igual
  document.head.append(l);
});

let elegida = null; // la pestaña del móvil; en pantalla grande se ven todas a la vez

const minuscula = t => t[0].toLowerCase() + t.slice(1);
/** «y sin convocar» o «y/o 1 partido de sanción»: lo que lleva además de pagar. */
const ademas = n => (n.deportiva ? `y ${minuscula(DEPORTIVAS[n.deportiva])}` : n.opcional ? `y/o ${minuscula(DEPORTIVAS[n.opcional])}` : '');

function motivo([clave, n]) {
  const linea = html`${icono(familia(clave).icono)}<span class="nm-que"><b>${n.texto}</b>${ademas(n) && html`<small>${ademas(n)}</small>`}</span><strong>${euros(n.importe)}</strong>`;
  return html`<li>${n.detalle ? html`<details class="nm-mas"><summary class="nm-fila">${linea}${icono('abajo')}</summary><p>${n.detalle}</p></details>`
    : html`<div class="nm-fila">${linea}</div>`}</li>`;
}

const quedadas = ({ de, a }) => (de === a ? `${de}.ª quedada` : a === de + 1 ? `${de}.ª y ${a}.ª quedada` : `De la ${de}.ª a la ${a}.ª quedada`);
function pago() {
  const p = plazo(config()), T = SECCION.pago, [contexto, m] = SECCION.ejemplo, n = NORMATIVA[contexto][m];
  if (!p) return html`<p class="nm-intro">${estado.sinConexion ? 'Conéctate a internet para ver el plazo.' : 'El plazo se está leyendo. Vuelve a abrir esta ventana en un momento.'}</p>`;
  return html`<p class="nm-intro">${T.intro}</p>
    <p class="nm-ejemplo">Ejemplo: ${minuscula(textoMotivo({ contexto, motivo: m }))}</p>
    <ol class="nm-plazo">${p.tramos.map((t, i) => html`<li><span class="nm-que"><b>${quedadas(t)}</b><small>${i ? T.recargos[i - 1] : T.aTiempo}</small></span><strong>${euros(n.importe * t.veces)}</strong></li>`)}
      <li class="nm-fin">${icono('candado')}<span class="nm-que"><b>${T.fin[0]}</b><small>${T.fin[1]}</small></span></li></ol>`;
}

const CONTENIDO = {
  ENTRENAMIENTO: () => html`<ul class="nm-lista">${Object.entries(NORMATIVA.ENTRENAMIENTO).map(motivo)}</ul>`,
  PARTIDO: () => html`<ul class="nm-lista">${Object.entries(NORMATIVA.PARTIDO).map(motivo)}</ul>`,
  PAGO: () => html`${pago()}${SECCION.notas.length > 0 && html`<ul class="nm-notas">${SECCION.notas.map(([titulo, texto]) =>
    html`<li><details class="nm-mas"><summary class="nm-fila"><span class="nm-que"><b>${titulo}</b></span>${icono('abajo')}</summary><p>${texto}</p></details></li>`)}</ul>`}`,
};

export function verNormas() {
  const partes = Object.entries(SECCION.pestanas);
  elegida = null;
  const d = hoja({
    titulo: SECCION.titulo, boton: 'Entendido', alEnviar: () => {},
    cuerpo: html`<div class="segmentos nm-pestanas" role="group" aria-label="Qué parte ver">${partes.map(([k, t]) => html`<button type="button" data-parte="${k}">${t}</button>`)}</div>
      <div class="nm-partes">${partes.map(([k, t]) => html`<section data-parte="${k}" aria-label="${t}"><h3>${t}</h3>${CONTENIDO[k]()}</section>`)}</div>`,
    alMontar(form) {
      const elegir = k => {
        if (k === elegida) return;
        elegida = k;
        form.querySelectorAll('.nm-pestanas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.parte === k));
        form.querySelectorAll('.nm-partes section').forEach(s => s.classList.toggle('nm-ver', s.dataset.parte === k));
        form.querySelector('.hoja-cuerpo').scrollTop = 0;
      };
      form.querySelector('.nm-pestanas').addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegir(b.dataset.parte); });
      elegir(partes[0][0]);
    },
  });
  d.classList.add('nm-hoja');
}
