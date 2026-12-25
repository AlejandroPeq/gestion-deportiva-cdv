// La ropa son imágenes de resources/ropa/, cada una con su ruta en js/config.js (ROPA.prendas): la app
// las carga como cualquier imagen y solo pone encima, por detrás, el dorsal de cada jugador. Las de este
// club salen de herramientas/dibujar-ropa.mjs; otro equipo puede poner sus fotos o dibujos.
import { html } from '../ui.js';
import { MARCA, ROPA } from '../config.js';

/** La prenda de config.js. Las que ya no se ofrecen usan la más parecida; si no hay, la de «Otra». */
const PARECIDA = { PANTALON: 'PANTALON_AZUL', MEDIAS: 'MEDIAS_AZUL', POLO: 'CAMISETA', CHANDAL: 'SUDADERA', CHAQUETA: 'SUDADERA', BOLSA: 'MOCHILA' };
const prenda = codigo => ROPA.prendas[codigo] ?? ROPA.prendas[PARECIDA[codigo]] ?? ROPA.prendas.OTRA ?? {};

// Las cifras del dorsal, calcadas de la camiseta: palo grueso y uniforme (1/6 del alto), esquinas apenas
// redondeadas. En un lienzo de 100 de alto: [ancho, dónde cae el escudo pequeño, trazado]. El «1» es un palo
// con banderín arriba a la izquierda y sin base; el «7», barra recta y un trazo que baja en curva y acaba vertical.
const B = 'M19 16.7Q16 16.7 16 20', OJO_ALTO = `${B}V39Q16 42 19 42H27Q30 42 30 39V20Q30 16.7 27 16.7Z`, OJO_BAJO = 'M16 61V80Q16 83.3 19 83.3H27Q30 83.3 30 80V61Q30 58 27 58H19Q16 58 16 61Z';
const CIFRA = {
  0: [46, 23, `M8 0H38Q46 0 46 8V92Q46 100 38 100H8Q0 100 0 92V8Q0 0 8 0Z${B}V80Q16 83.3 19 83.3H27Q30 83.3 30 80V20Q30 16.7 27 16.7Z`],
  1: [26, 17.6, 'M0 0H26V100H9.3V9.7H0Z'],
  2: [46, 23, 'M0 20Q0 0 23 0Q46 0 46 22V34Q46 44 38 54L19 83.3H46V100H0V86L28 50Q30 47 30 43V20Q30 16.7 27 16.7H19Q16 16.7 16 20V30H0Z'],
  3: [46, 23, 'M0 0H38Q46 0 46 8V38Q46 46 40 50Q46 54 46 62V92Q46 100 38 100H0V83.3H27Q30 83.3 30 80V61Q30 58 27 58H12V42H27Q30 42 30 39V20Q30 16.7 27 16.7H0Z'],
  4: [46, 32, 'M0 0H16V60H24V0H40V60H46V76H40V100H24V76H0Z'],
  5: [46, 23, 'M0 0H46V16.7H16V40H38Q46 40 46 48V92Q46 100 38 100H0V83.3H27Q30 83.3 30 80V60Q30 56.7 27 56.7H0Z'],
  6: [46, 23, `M8 0H44V16.7H19Q16 16.7 16 20V40H38Q46 40 46 48V92Q46 100 38 100H8Q0 100 0 92V8Q0 0 8 0Z${OJO_BAJO}`],
  7: [54, 27, 'M0 0H46Q54 0 54 8V14C54 30 36 44 35.4 62V100H18.7V62C18.7 42 32 28 34 16.7H0Z'],
  8: [46, 23, `M8 0H38Q46 0 46 8V38Q46 46 41 50Q46 54 46 62V92Q46 100 38 100H8Q0 100 0 92V62Q0 54 5 50Q0 46 0 38V8Q0 0 8 0Z${OJO_ALTO}${OJO_BAJO}`],
  9: [46, 23, `M38 100H2V83.3H27Q30 83.3 30 80V60H8Q0 60 0 52V8Q0 0 8 0H38Q46 0 46 8V92Q46 100 38 100Z${OJO_ALTO}`],
  '?': [46, 23, 'M0 20Q0 0 23 0Q46 0 46 22V36Q46 46 31 56V70H15V48Q15 43 22 41Q30 39 30 34V20Q30 16.7 27 16.7H19Q16 16.7 16 20V28H0ZM15 80H31V100H15Z'],
};

/** Las cifras del dorsal en el lienzo de 200 × 200: `k`, su escala, y cada una con su trazado, su x y dónde cae su escudo. */
export function trazosDorsal(dorsal, { x = 50, alto = 40.5 } = {}) {
  const cifras = [...String(dorsal ?? '')].filter(c => CIFRA[c]).slice(0, 2), k = alto * 2 / 100, hueco = 5.6;
  const ancho = cifras.reduce((s, c) => s + CIFRA[c][0], 0) + hueco * (cifras.length - 1);
  let i = x * 2 / k - ancho / 2;
  return { k, cifras: cifras.map(c => { const [a, pie, d] = CIFRA[c], x0 = i; i += a + hueco; return { d, x0, pie }; }) };
}
/** El dorsal en el lienzo de 200 × 200 de la espalda: centrado en x, desde y hacia abajo, `alto` en %. */
export function numero(dorsal, { x = 50, y = 38.5, alto = 40.5, color = MARCA.acento, borde = '', escudo = false } = {}) {
  const { k, cifras } = trazosDorsal(dorsal, { x, alto });
  if (!cifras.length) return '';
  const piezas = cifras.map(({ d, x0, pie }) => {
    return html`<path d="${d}" transform="translate(${x0} 0)" fill="${color}" fill-rule="evenodd" ${borde && html`stroke="${borde}" stroke-width="6" paint-order="stroke"`}/>
      ${escudo && html`<image href="${MARCA.logo}" x="${x0 + pie - 4}" y="${92 - 5.5}" width="8" height="11"/>`}`; });
  return html`<g transform="translate(0 ${y * 2}) scale(${k})">${piezas}</g>`;
}

/**
 * La prenda, por delante o (`detras`) por detrás. `dorsal`: el número de la espalda, en las que lo llevan.
 * `clase`: tamaño y colocación (css/ropa.css).
 */
export function dibujo(codigo, { dorsal = null, clase = '', detras = false } = {}) {
  const p = prenda(codigo), conDorsal = dorsal != null && dorsal !== '';
  const atras = p.espalda && (detras || conDorsal), src = atras ? p.espalda : p.imagen;
  const cifras = atras && conDorsal && p.dorsal ? numero(dorsal, p.dorsal) : '';
  if (!cifras) return html`<img class="ro-dibujo ${clase}" src="${src}" alt="" width="200" height="200" draggable="false">`;
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true">
    <image href="${src}" width="200" height="200"/>${cifras}</svg>`;
}

// ---- Probador: la camiseta por delante y por detrás, con el dorsal que quieras ----------------
/** Si la prenda lleva dorsal a la espalda (la que tiene `dorsal` en js/config.js). */
export const llevaDorsal = codigo => !!prenda(codigo).dorsal;
/** Si la prenda se puede girar para verla por detrás (la que tiene imagen de la `espalda`). */
export const tieneEspalda = codigo => !!prenda(codigo).espalda;
const limpiarDorsal = v => String(v ?? '').replace(/\D/g, '').slice(0, 2);
/**
 * La prenda que gira al tocarla. `dorsal`: el número de la espalda ('' = sin número; '?' = por saber).
 * `probar`: deja escribir otro número para ver cómo queda. `nombre`: el campo del formulario donde va el número.
 */
export function probador(codigo, { dorsal = '', clase = '', probar = false, nombre = '', detras = false } = {}) {
  if (!tieneEspalda(codigo)) return dibujo(codigo, { clase });
  const valor = dorsal === '?' ? '' : limpiarDorsal(dorsal);
  return html`<div class="ro-probador ${detras && 'girada'}" data-probador data-tipo="${codigo}" data-clase="${clase}">
    <button type="button" class="ro-giro" data-girar aria-label="Girar la prenda">
      <span class="ro-cara-giro delante">${dibujo(codigo, { clase })}</span>
      <span class="ro-cara-giro detras">${dibujo(codigo, { clase, dorsal: dorsal === '?' ? '?' : valor, detras: true })}</span></button>
    <div class="ro-mandos">
      <span class="ro-lados" role="group" aria-label="Lado"><button type="button" data-lado="delante" aria-pressed="${!detras}">Delante</button><button type="button" data-lado="detras" aria-pressed="${detras}">Detrás</button><i aria-hidden="true"></i></span>
      ${probar && html`<label class="ro-probar"><span>Dorsal</span><input ${nombre && html`name="${nombre}"`} data-probar inputmode="numeric" maxlength="2" autocomplete="off" placeholder="—" value="${valor}" aria-label="Dorsal"></label>`}
    </div></div>`;
}
function lado(caja, atras) {
  caja.classList.toggle('girada', atras);
  caja.querySelectorAll('[data-lado]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.lado === 'detras') === atras)));
}
// Una sola escucha para todos los probadores de la app, estén en la vista o en una ventana.
if (typeof document !== 'undefined' && !window.__probador) {
  window.__probador = true;
  document.addEventListener('click', e => {
    const caja = e.target.closest('[data-probador]');
    if (!caja) return;
    const b = e.target.closest('[data-girar], [data-lado]');
    if (!b) return;
    e.preventDefault();
    lado(caja, b.dataset.lado ? b.dataset.lado === 'detras' : !caja.classList.contains('girada'));
  });
  document.addEventListener('input', e => {
    const x = e.target.closest('[data-probar]'), caja = x?.closest('[data-probador]');
    if (!caja) return;
    const v = limpiarDorsal(x.value);
    if (v !== x.value) x.value = v;
    caja.querySelector('.detras').innerHTML = dibujo(caja.dataset.tipo, { clase: caja.dataset.clase, dorsal: v, detras: true });
    lado(caja, true);
  });
}
