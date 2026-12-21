// «Cómo funciona» de los eventos, con dos escenas animadas (js/escenas.js).
import { estado } from '../datos.js';
import { hoja, plantilla } from '../ui.js';
import { escena, linea, dedo, rotulo, montarEscenas } from '../escenas.js';

const PAPEL = '#f5f6f8', TINTA = '#0a0b0e', SUP3 = '#343949';
const AZUL = 'style="fill:var(--azul, #3d6bff)"', CIELO = 'style="fill:var(--cielo, #8fb4ff)"';

/** Dos cartas y su carrera: se vota una y la barra crece. */
function escenaVotar() {
  const t = linea(7);
  const carta = (x, titulo, precio) => `<g transform="translate(${x} 74)"><rect width="112" height="92" rx="14" fill="${PAPEL}"/><text x="12" y="22" font-size="12" font-weight="700" fill="${TINTA}">${titulo}</text>
    ${[34, 44, 54].map((y, i) => `<rect x="12" y="${y}" width="${[70, 56, 64][i]}" height="4" rx="2" fill="#c9cede"/>`).join('')}<text x="12" y="80" font-size="13" font-weight="700" fill="${TINTA}">${precio}</text></g>`;
  const barra = (y, de, a, clase) => `<rect x="92" y="${y}" width="196" height="12" rx="6" fill="${SUP3}"/><rect x="92" y="${y}" width="${de}" height="12" rx="6" ${clase}>${t.anim('width', [[2, de], [2.7, a]])}</rect>`;
  return escena(`<text x="28" y="27" font-size="11" fill="${PAPEL}">Asador</text><text x="28" y="49" font-size="11" fill="${PAPEL}">Italiano</text>
    ${barra(17, 80, 146, AZUL)}${barra(39, 96, 96, CIELO)}
    ${carta(40, 'Asador', '32 €')}${carta(168, 'Italiano', '24 €')}
    <g transform="translate(126 90)" opacity="0">${t.ver(1.95, 6.5, .1)}<g>${t.escala([[1.95, 1.7], [2.25, 1]])}<rect x="-27" y="-11" width="54" height="22" rx="7" ${AZUL} transform="rotate(-8)"/><text y="4" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" transform="rotate(-8)">Tu voto</text></g></g>
    ${dedo(t, [[0, [250, 160]], [1.6, [126, 148]], [4.5, [126, 148]], [6, [250, 160]]], [1.8])}`,
  { texto: 'Toca tu favorito: el voto cuenta al momento', foto: 4 });
}

/** La mesa se va llenando y el precio por persona baja con el bote. */
function escenaMesa() {
  const t = linea(7), n = 6;
  const silla = (i, y) => { const x = 60 + i * 40, s = .4 + (i * 2 + (y > 90 ? 1 : 0)) * .3; return `<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${SUP3}" stroke-width="2" stroke-dasharray="4 4"/><g transform="translate(${x} ${y})" opacity="0">${t.ver(s, 6.5, .12)}<g>${t.escala([[s - .1, .4], [s + .15, 1.12], [s + .3, 1]])}<circle r="13" ${i % 2 ? CIELO : AZUL}/><circle cy="-3" r="4" fill="#fff"/><path d="M-6.500 7a6.500 6 0 0 1 13 0z" fill="#fff"/></g></g>`; };
  return escena(`<rect x="36" y="58" width="248" height="46" rx="23" fill="${SUP3}"/>${Array.from({ length: n }, (_, i) => silla(i, 40) + silla(i, 122)).join('')}
    ${rotulo(t, 'Cada uno dice si va', 160, 81, .4, 4)}${rotulo(t, 'Y la cuenta sale sola', 160, 81, 4.1, 6.6)}`,
  { texto: 'La mesa se llena con quien se apunta', foto: 5 });
}

/** El texto está en index.html: <template id="ayuda-eventos…">. */
export function ayuda() {
  const t = plantilla('ayuda-eventos');
  t.querySelector('[data-escena="votar"]').outerHTML = escenaVotar();
  t.querySelector('[data-escena="mesa"]').outerHTML = escenaMesa();
  t.append(plantilla(estado.esEditor ? 'ayuda-eventos-gestores' : 'ayuda-eventos-equipo'));
  hoja({ titulo: 'Cómo funciona', boton: 'Entendido', alEnviar() {}, cuerpo: t, alMontar: form => montarEscenas(form) });
}
