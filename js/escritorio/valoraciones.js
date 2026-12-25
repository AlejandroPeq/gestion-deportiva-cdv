// Datos > Rendimiento (las valoraciones) en ordenador y tablet: la tabla de todos con sus criterios y, al lado, el jugador elegido.
import { VALORACIONES } from '../config.js';
import { html, alias } from '../ui.js';
import { volver } from '../vistas/comunes.js';
import { amplia } from '../escritorio.js';
import { cabeza, tabla, persona, panel } from './piezas.js';
import { notaEn, puntua } from '../valorar/datos.js';
import { criterio } from '../valorar/piezas.js';
import { flecha } from '../inteligencia/piezas.js';
import { ambito, filas, sinNada, elegirPartido, marcha, explicacion, detalle, nota } from '../valorar/resultados.js';

const RUTA = 'estadisticas/valoraciones';

export default () => ({
  pintar([que, id]) {
    const nada = sinNada();
    if (nada) return html`<div class="vl in">${nada}</div>`;
    const a = ambito(), xs = filas(a), abierto = a.uno?.abierto, suyo = que === 'jugador' ? id : null, elegido = suyo ?? (amplia() ? xs[0]?.id : null);
    const de = abierto ? 'Y' : 'V', conT = xs.some(f => f.T != null);
    const grupo = (clave, etiqueta, lista) => lista.length > 0 && tabla({ clave, etiqueta, clase: 'compacta', filas: lista, abrir: f => ({ ruta: `${RUTA}/jugador/${f.id}` }), elegida: f => f.id === elegido, columnas: [
      { c: 'nombre', t: etiqueta, v: f => alias(f.j), h: f => persona(f.j) },
      !a.uno && { c: 'pj', t: 'PJ', largo: 'Partidos con valoraciones', num: true, v: f => f.partidos, clase: 'ancha' },
      ...(abierto && !puntua() ? [] : lista[0].cs).map(c => ({ c, t: criterio(c)[2] ?? criterio(c)[0], largo: criterio(c)[0], num: true, clase: 'vl-c', v: f => notaEn(f.id, de, c, a.ids), h: f => nota(notaEn(f.id, de, c, a.ids)) })),
      !abierto && conT && { c: 'T', t: 'Técnicos', num: true, v: f => f.T, h: f => nota(f.T) },
      puntua() && { c: 'Y', t: 'Tú', largo: 'Tu nota', num: true, v: f => f.Y, h: f => html`<span class="vl-Y">${nota(f.Y)}</span>` },
      !abierto && { c: 'V', t: 'Vestuario', num: true, v: f => f.V, h: f => html`<span class="vl-V">${f.va ? flecha(f.va, f.va) : ''}<b>${nota(f.V)}</b></span>` }] });
    const lado = elegido && html`<div class="vl-lado">${!amplia() && volver(RUTA, VALORACIONES.pestana)}${panel({}, detalle(elegido, a))}</div>`;
    return html`<div class="vl in ${suyo ? 'con-uno' : ''}">${cabeza({ titulo: VALORACIONES.pestana, medio: elegirPartido(a) })}
      <div class="vl-mesa"><div class="vl-tablas">${marcha(a)}${grupo('vl-porteros', 'Porteros', xs.filter(f => f.portero))}${grupo('vl-campo', 'Jugadores', xs.filter(f => !f.portero))}${explicacion()}</div>
        ${lado}</div></div>`;
  },
});
