// Dibujos de la ropa, estilo «Franja»: degradado azul con una banda diagonal clara, ribetes y
// la silueta de cada prenda. Son SVG en línea, sin ficheros: se ven al momento y sin conexión.
// La camiseta de partido es la equipación real: por detrás, el dorsal (no lleva nombre).
import { html } from '../ui.js';
import { MARCA, ROPA } from '../config.js';

// Camiseta y polo, en un lienzo de 200 × 200: mangas raglán y bajo curvo.
const CAMISETA = 'M82 26C92 31 108 31 118 26L146 33C160 38 170 46 178 58L190 84 162 98 152 82 150 176C118 184 82 184 50 176L48 82 38 98 10 84 22 58C30 46 40 38 54 33Z';
const PUNOS = 'M10 84L38 98 41.5 91.5 13.5 77.5ZM190 84L162 98 158.5 91.5 186.5 77.5Z';
const CUELLO = { CAMISETA: 'M80 25C92 33 108 33 120 25L116 22C106 28 94 28 84 22Z', POLO: 'M80 24L100 50 120 24 114 21 100 40 86 21Z' };
// El resto, en un lienzo de 100 × 100 (se dibuja al doble). `ribete`: puños, cuellos y cremalleras en
// el tono claro; `detalle`: costuras en trazo fino.
const FORMAS = {
  SUDADERA: { cuerpo: 'M34 15l8-3c0 9 16 9 16 0l8 3 18 25-3 45H72l-1-40v43H29V45l-1 40H19l-3-45z', ribete: 'M19 81h9v4h-9zM72 81h9v4h-9zM29 84h42v4H29z', detalle: 'M42 12c-4 6-3 14 8 15 11-1 12-9 8-15M37 64h26v14H37z' },
  CHAQUETA: { cuerpo: 'M34 13l8-2 8 6 8-6 8 2 18 27-3 45H72l-1-40v43H29V45l-1 40H19l-3-45z', ribete: 'M49 17h2v71h-2zM19 81h9v4h-9zM72 81h9v4h-9zM42 11l8 6 8-6 1.5 2.5L50 21l-9.5-7.5z', detalle: 'M36 60h9M55 60h9' },
  CHANDAL: { cuerpo: 'M34 13l8-2 8 6 8-6 8 2 18 27-3 45H72l-1-40v43H29V45l-1 40H19l-3-45z', ribete: 'M49 17h2v71h-2zM42 11l8 6 8-6 1.5 2.5L50 21l-9.5-7.5zM21 31l3 .5-5 52-3-.5zM79 31l-3 .5 5 52 3-.5z', detalle: 'M36 60h9M55 60h9' },
  ABRIGO: { cuerpo: 'M33 12l9-3 8 5 8-5 9 3 18 28-3 48H72l-1-42v46H29V46l-1 42H19l-3-48z', ribete: 'M49 14h2v78h-2zM19 84h9v4h-9zM72 84h9v4h-9z', detalle: 'M29 34h42M29 50h42M29 66h42M29 82h42' },
  PANTALON: { cuerpo: 'M22 16h56l7 62-30 5-5-36-5 36-30-5z', ribete: 'M22 16h56v5H22zM17.6 72l29.4 5-.5 3.5-29.4-5zM82.4 72L53 77l.5 3.5 29.4-5z', detalle: 'M50 21v26' },
  MEDIAS: { cuerpo: 'M36 8h24v54c0 8 6 11 14 14l10 4c8 4 6 13-2 13H48c-12 0-14-8-14-16z', ribete: 'M36 8h24v6H36zM36 20h24v4H36zM36 28h24v2H36z', detalle: 'M60 83c4 0 8-2 10-6' },
  MOCHILA: { cuerpo: 'M30 26c0-9 6-15 14-15h12c8 0 14 6 14 15v57c0 5-4 8-9 8H39c-5 0-9-3-9-8z', ribete: 'M25 36h5v42h-5zM70 36h5v42h-5zM34 60h32v4H34z', detalle: 'M44 11c0-7 12-7 12 0M36 64h28v18c0 3-2 5-5 5H41c-3 0-5-2-5-5zM42 22h16' },
  BOLSA: { cuerpo: 'M12 42c0-7 5-11 12-11h52c7 0 12 4 12 11v35c0 5-4 9-9 9H21c-5 0-9-4-9-9z', ribete: 'M12 50h76v4H12z', detalle: 'M36 31c0-14 28-14 28 0M44 54v8h12v-8' },
  OTRA: { cuerpo: 'M18 30l32-16 32 16v40L50 86 18 70z', ribete: '', detalle: 'M18 30l32 16 32-16M50 46v40' },
};
// Tono de cada prenda: [claro, oscuro, banda]. Las prendas claras llevan la banda en azul.
const TONO = { CAMISETA: ['#3d6bff', '#111a40', 'claro'], POLO: ['#8fb4ff', '#3d6bff', 'blanco'], SUDADERA: ['#2a3c8c', '#0b1133', 'claro'],
  CHAQUETA: ['#3d6bff', '#111a40', 'claro'], CHANDAL: ['#3d6bff', '#111a40', 'claro'], ABRIGO: ['#343949', '#0a0b0e', 'claro'],
  PANTALON: ['#1b2a6b', '#0b1133', 'claro'], MEDIAS: ['#c7cef5', '#8fb4ff', 'azul'], MOCHILA: ['#2a3c8c', '#0b1133', 'claro'],
  BOLSA: ['#343949', '#13151a', 'claro'], OTRA: ['#8fb4ff', '#3d6bff', 'blanco'] };
const BANDA = { claro: ['#8fb4ff', '#c9d4ff'], blanco: ['#e8edff', '#ffffff'], azul: ['#3d6bff', '#8fb4ff'] };
// La banda, en el lienzo de 200: ancha y otra fina en paralelo. Medias y calzado, más baja.
const FRANJA = { normal: ['M-10 150L210 40V64L-10 174Z', 'M-10 182L210 72V78L-10 188Z'], bajo: ['M-10 190L210 100V122L-10 212Z', 'M-10 220L210 130V136L-10 226Z'] };

let n = 0;

// ---- Camiseta de partido: la equipación real del club --------------------------------
// Por delante: blanca arriba, con el borde azul en las mangas; pecho azul liso con el borde de pincel,
// bandas laterales en rojo con un filete azul fino y estrellas abajo; la marca, el escudo, el nombre del
// club rotulado en rojo con filo blanco y el patrocinador. Por detrás: toda azul, la bandera de la
// Comunidad de Madrid bajo el cuello y el dorsal rojo, alto y estrecho, con un escudo pequeño al pie de
// cada cifra. Sin nombre. Las letras son las de css/ropa.css (Rotulo CDV y Dorsal CDV).
const KIT = ROPA.equipacion ?? {}, AZUL_KIT = KIT.azul ?? ['#2d5be0', '#1d3c9f'], ROJO_KIT = KIT.rojo ?? MARCA.acento, ESTRELLA = '#4a82ff';
const PUNTAS = (cx, cy, r, giro = 0) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + giro + i * Math.PI / 5, q = i % 2 ? r * .42 : r;
  return `${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`; }).join('L');
const estrellas = lista => lista.map(([x, y, r, g = 0]) => `M${PUNTAS(x, y, r, g)}Z`).join('');
// Las estrellas del pecho: una rejilla irregular desde el patrocinador hasta el bajo, en un azul más claro.
const ESTRELLAS_KIT = estrellas([
  [62, 105, 4.6, .3], [139, 103, 4.4, -.2], [66, 120, 5, -.25], [134, 118, 5, .2], [82, 128, 4.8, .1], [118, 130, 5, -.1], [100, 133, 3.6, .3],
  [60, 136, 4.6, .2], [140, 138, 4.6, -.3], [72, 146, 5.2, -.1], [96, 148, 5, .25], [124, 147, 5.2, .05], [60, 160, 4.8, .35], [86, 162, 5.4, -.2],
  [112, 163, 5, .15], [138, 161, 5, -.25], [72, 177, 5.2, .1], [100, 178, 5.2, -.3], [128, 177, 5.4, .2], [60, 190, 5, -.1], [88, 192, 5, .3],
  [114, 193, 5, -.15], [140, 191, 5, .1]]);
// La bandera de Madrid: siete estrellas, cuatro arriba y tres abajo.
const BANDERA = estrellas([[95.4, 40.6, 1.05], [98.5, 40.6, 1.05], [101.5, 40.6, 1.05], [104.6, 40.6, 1.05], [97, 43.6, 1.05], [100, 43.6, 1.05], [103, 43.6, 1.05]]);
// El borde de pincel del pecho: una pasada de brocha casi horizontal, algo más alta a la izquierda, con el filo
// mordido, dedos que se escapan hacia arriba y salpicaduras sueltas por encima. Siempre sale igual (semilla fija).
const PINCEL = (() => {
  let r = 7; const azar = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const borde = [];
  let dedo = 0;
  for (let x = 58; x <= 143; x += 1.1) {
    dedo = dedo > 0 ? dedo * .45 : azar() < .1 ? 1.4 + azar() * 1.4 : 0;
    const base = 49.5 + (x - 58) * .045;
    borde.push(`${x.toFixed(1)} ${(base + (azar() - .5) * 1.1 - dedo).toFixed(1)}`);
  }
  return `M58 200V53L${borde.join('L')}L143 56V200Z`;
})();
const HEBRAS = 'M61 51.2L54.6 52 61 52.8ZM141.5 53.4L148 54.4 141.5 55ZM66 46.2l2.4-.5.4.9-2.2.4zM73 45.6l1.3-.2.2.6-1.2.1zM96 46.4l2-.3.3.7-1.9.2z'
  + 'M118 47.4l1.6-.2.2.6-1.5.2zM134 48.4l2.6-.4.3.8-2.4.3zM139.5 49.6l1.2-.1.2.5-1.1.1zM83 46.8l3.4-.5-.5.8-2.6.3z';
// Las mangas, enteras en azul, desde la costura del hombro.
const MANGAS = 'M54 33C40 38 30 46 22 58L10 84 38 98 48 82C49.5 64 51 48 55.5 34ZM146 33C160 38 170 46 178 58L190 84 162 98 152 82C150.5 64 149 48 144.5 34Z';
// El cuello redondo: por detrás asoma su reborde y el interior; por delante, el reborde azul.
const CUELLO_KIT = { atras: 'M80 24.5C90 29.5 110 29.5 120 24.5L118 22C108 26.5 92 26.5 82 22Z', dentro: 'M80 24.5C90 29.5 110 29.5 120 24.5L117 26C109 34 91 34 83 26Z',
  delante: 'M78 25C87 38.6 113 38.6 122 25L117 26C109 34 91 34 83 26Z' };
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

function partido({ dorsal, clase, detras = false }) {
  const id = `ro-g${++n}`, espalda = detras || (dorsal != null && dorsal !== '');
  const defs = html`<linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2e6f0"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${AZUL_KIT[0]}"/><stop offset="1" stop-color="${AZUL_KIT[1]}"/></linearGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ROJO_KIT}"/><stop offset="1" stop-color="#d81c35"/></linearGradient>
    <clipPath id="${id}c"><path d="${CAMISETA}"/></clipPath>`;
  const sombra = html`<path d="M48 82L50 180M152 82L150 180" stroke="#000" stroke-opacity=".12" stroke-width="8"/>`;
  const cierre = html`<path d="${CUELLO.CAMISETA}" fill="${AZUL_KIT[1]}"/><path d="${PUNOS}" fill="${AZUL_KIT[1]}"/>
    <path d="${CAMISETA}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>`;
  if (espalda) {
    // Las cifras miden 81 de alto (casi media espalda) y empiezan a la altura de las axilas.
    const cifras = [...String(dorsal ?? '')].filter(c => CIFRA[c]).slice(0, 2), k = .81, arriba = 77, hueco = 5.6;
    const ancho = cifras.reduce((s, c) => s + CIFRA[c][0], 0) + hueco * (cifras.length - 1);
    let x = 100 / k - ancho / 2;
    const piezas = cifras.map(c => { const [a, pie, d] = CIFRA[c], x0 = x; x += a + hueco;
      return html`<path d="${d}" transform="translate(${x0} 0)" fill="${ROJO_KIT}" fill-rule="evenodd"/>
        <image href="${MARCA.logo}" x="${x0 + pie - 4}" y="${92 - 5.5}" width="8" height="11"/>`; });
    return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
      <path d="${CAMISETA}" fill="url(#${id}b)"/>
      <g clip-path="url(#${id}c)">${sombra}</g>
      ${cierre}
      <rect x="93" y="38" width="14" height="8.6" rx=".4" fill="${ROJO_KIT}"/><path d="${BANDERA}" fill="#fff"/>
      <g transform="translate(0 ${arriba}) scale(${k})">${piezas}</g>
    </svg>`;
  }
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true"><defs>${defs}</defs>
    <path d="${CAMISETA}" fill="url(#${id}w)"/>
    <g clip-path="url(#${id}c)">
      <path d="M50.6 40V200M149.4 40V200" stroke="${AZUL_KIT[0]}" stroke-width=".7"/>
      <path d="${PINCEL}" fill="url(#${id}b)"/><path d="${HEBRAS}" fill="${AZUL_KIT[0]}"/>
      <path d="${ESTRELLAS_KIT}" fill="${ESTRELLA}" opacity=".55"/>
      <path d="M54 200V59.6Q55.3 55.2 58 53V200ZM146 200V59.6Q144.7 55.2 142 53V200Z" fill="url(#${id}r)"/>
      <path d="M54 200V59.6l.9-1.6V200ZM146 200V59.6l-.9-1.6V200Z" fill="#000" opacity=".18"/>
      <path d="${MANGAS}" fill="url(#${id}b)"/>
      <path d="M48 82C49.5 64 51 48 55.5 34M152 82C150.5 64 149 48 144.5 34" fill="none" stroke="#000" stroke-opacity=".12" stroke-width=".8"/>
    </g>
    <path d="${PUNOS}" fill="${AZUL_KIT[1]}"/>
    <path d="${CUELLO_KIT.atras}" fill="${AZUL_KIT[1]}"/><path d="${CUELLO_KIT.dentro}" fill="#d5dbe8"/><path d="${CUELLO_KIT.delante}" fill="${AZUL_KIT[0]}"/>
    <path d="${CAMISETA}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>
    ${KIT.marca && html`<g fill="#fff"><path d="M75 60.4L77.6 56 80.2 60.4H78.9L77.6 58.2 76.3 60.4Z"/>
      <text x="77.6" y="64" text-anchor="middle" font-size="3.4" textLength="16" lengthAdjust="spacingAndGlyphs" font-weight="800" font-style="italic">${KIT.marca}</text></g>`}
    <image href="${MARCA.logo}" x="113.4" y="50.4" width="12" height="16.4"/>
    <text class="ro-rotulo" x="99" y="89" text-anchor="middle" font-size="26" textLength="64" lengthAdjust="spacingAndGlyphs"
      fill="${ROJO_KIT}" stroke="#a8122a" stroke-width=".35" paint-order="stroke" transform="rotate(-7 99 83)">${KIT.pecho ?? ''}</text>
    ${KIT.patrocinador?.length > 0 && html`<g fill="#fff" text-anchor="middle" transform="translate(100 110) scale(.76) translate(-100 -156)">
      <circle cx="100" cy="156" r="20" fill="none" stroke="#fff" stroke-width="1.1"/>
      <g class="ro-serif"><text x="100" y="153" font-size="11" letter-spacing="3.4">${KIT.patrocinador[0]}</text>
        <text x="100" y="160.8" font-size="5.4" font-style="italic">${KIT.patrocinador[1] ?? ''}</text></g>
      <path d="M96.4 141.6H103.6L100 146.4Z"/><path d="M100 146V152.6M98.3 152.8h3.4M101.4 141.2l2.2-3.6" stroke="#fff" stroke-width=".55" fill="none"/>
      <ellipse cx="100" cy="141.3" rx="4.6" ry="1.1" fill="none" stroke="#fff" stroke-width=".4"/>
      <path d="M89 162.6h22" stroke="#fff" stroke-width=".35"/>
      <text x="100" y="166.4" font-size="2.6" letter-spacing=".35">${KIT.patrocinador[2] ?? ''}</text></g>`}
  </svg>`;
}

/** La foto de la prenda que deja el equipo en resources/ropa/, con el dorsal encima si es la espalda. */
function foto(src, clase, d = null) {
  const { x = 50, y = 52, alto = 38, color = ROJO_KIT } = d ?? {};
  return html`<svg class="ro-dibujo ro-foto ${clase}" viewBox="0 0 200 200" aria-hidden="true">
    <image href="${src}" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMid meet"/>
    ${d && html`<text class="ro-cifra" x="${x * 2}" y="${(y + alto / 2) * 2}" text-anchor="middle" font-size="${alto * 2 / .735}" fill="${color}">${d.dorsal}</text>`}
  </svg>`;
}

/**
 * La prenda dibujada. `dorsal` y `nombre`: solo en la camiseta, a la espalda.
 * `clase`: tamaño y colocación (css/ropa.css).
 */
export function dibujo(codigo, { dorsal = null, nombre = '', clase = '', detras = false } = {}) {
  const cfg = ROPA.prendas[codigo] ?? {}, conDorsal = detras || (dorsal != null && dorsal !== '');
  if (conDorsal && cfg.espalda) return foto(cfg.espalda, clase, dorsal != null && dorsal !== '' ? { dorsal, ...cfg.dorsal } : null);
  if (!conDorsal && cfg.imagen) return foto(cfg.imagen, clase);
  const tipo = cfg.dibujo ?? codigo;
  if (tipo === 'PARTIDO') return partido({ dorsal, clase, detras });
  if (detras && tipo === 'CAMISETA' && (dorsal == null || dorsal === '')) dorsal = '';
  const camiseta = tipo === 'CAMISETA' || tipo === 'POLO', f = FORMAS[tipo] ?? FORMAS.OTRA;
  const [claro, oscuro, banda] = TONO[tipo] ?? TONO.OTRA, [b1, b2] = BANDA[banda], id = `ro-g${++n}`;
  const cuerpo = camiseta ? CAMISETA : f.cuerpo, escala = camiseta ? '' : 'scale(2)';
  const [ancha, fina] = FRANJA[tipo === 'MEDIAS' ? 'bajo' : 'normal'];
  const linea = banda === 'azul' ? 'rgb(10 11 14 / .3)' : 'rgb(255 255 255 / .3)';
  const nom = String(nombre ?? '').toUpperCase(), espalda = tipo === 'CAMISETA' && (dorsal != null || nom);
  const cifras = String(dorsal ?? '').length;
  return html`<svg class="ro-dibujo ${clase}" viewBox="0 0 200 200" aria-hidden="true">
    <defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${claro}"/><stop offset="1" stop-color="${oscuro}"/></linearGradient>
      <linearGradient id="${id}d" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></linearGradient>
      <clipPath id="${id}c"><path d="${cuerpo}" transform="${escala}"/></clipPath>
      ${espalda && nom && html`<path id="${id}a" d="M52 66Q100 54 148 66" fill="none"/>`}</defs>
    <path d="${cuerpo}" transform="${escala}" fill="url(#${id}b)"/>
    <g clip-path="url(#${id}c)"><path d="${ancha}" fill="url(#${id}d)" opacity=".95"/><path d="${fina}" fill="${b1}" opacity=".5"/>
      <path d="M100 0V200" stroke="#000" stroke-opacity=".08" stroke-width="80"/></g>
    ${camiseta ? html`<path d="${CUELLO[tipo]}" fill="${b2}"/><path d="${PUNOS}" fill="${b2}"/>`
      : html`<g transform="scale(2)">${f.ribete && html`<path d="${f.ribete}" fill="${b2}" opacity=".9"/>`}
        <path d="${f.detalle}" fill="none" stroke="${linea}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/></g>`}
    <path d="${cuerpo}" transform="${escala}" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="${camiseta ? 1 : .5}"/>
    ${espalda && html`${nom && html`<text font-size="${nom.length > 9 ? 11 : 13}" font-weight="700" letter-spacing="${nom.length > 9 ? 1.5 : 3}" text-anchor="middle" fill="#fff"><textPath href="#${id}a" startOffset="50%">${nom}</textPath></text>`}
      ${dorsal != null && dorsal !== '' && html`<text x="100" y="${nom ? 146 : 140}" text-anchor="middle" font-size="${cifras > 1 ? 74 : 82}" font-weight="700" letter-spacing="-5" fill="#fff" stroke="#111a40" stroke-width="4" paint-order="stroke">${dorsal}</text>`}`}
  </svg>`;
}

// ---- Probador: la camiseta por delante y por detrás, con el dorsal que quieras ----------------
/** Si la prenda tiene espalda que enseñar (la camiseta de partido, la camiseta o una con foto de la espalda). */
export const tieneEspalda = codigo => { const cfg = ROPA.prendas[codigo] ?? {}; return !!cfg.espalda || ['PARTIDO', 'CAMISETA'].includes(cfg.dibujo ?? codigo); };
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
