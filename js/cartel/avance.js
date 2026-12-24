// Cuánto falta para que una foto esté lista: el paso por el que va, el porcentaje y los segundos que quedan. Lo usan el
// diseñador (js/cartel/disenador.js) y la ventana del recorte (js/cartel/recorte.js). Los pasos y sus textos, en CARTEL.avance
// (js/config.js). Avanza con el trabajo de verdad, que cuenta js/cartel/figuras.js; entre un aviso y otro, con lo que suele tardar.
import { CARTEL } from '../config.js';
import { html } from '../ui.js';
import { seguir, preparado } from './figuras.js';

const CLAVE = 'cdv:cartel-ritmo', T = CARTEL.textos.avance; // lo que tarda este aparato respecto a los segundos de CARTEL.avance
const ritmo = () => { try { return Number(localStorage.getItem(CLAVE)) || 1; } catch { return 1; } };

/** Los pasos de cada foto. `claves`: las que faltan por recortar; `antes` y `despues`: pasos sueltos. */
export const pasosDe = (claves, antes = [], despues = []) => [...antes, ...(claves.length && !preparado().listo ? ['modelos'] : []), ...claves.flatMap(de => ['buscar', 'separar', 'contorno'].map(paso => ({ paso, de }))), ...despues].map(p => (p.paso ? p : { paso: p }));

/** Devuelve { el, activo, empezar, poner, acabar, cerrar }. `el` va dentro de una caja con posición propia. */
export function crearAvance() {
  const el = document.createElement('div');
  el.className = 'ct-avance';
  el.hidden = true;
  el.innerHTML = html`<div class="ct-avance-foto"></div><div class="ct-avance-caja" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${T.nombre}">
    <p><strong role="status"></strong><b></b></p><div class="ct-avance-barra"><i></i></div><small></small></div>`;
  const $ = s => el.querySelector(s), caja = $('.ct-avance-caja');
  let pasos = [], inicio = 0, visto = 0, cuadro = 0, k = 1, dicho = 0;
  const peso = p => CARTEL.avance[p.paso][1] * k, actual = () => pasos.find(p => p.parte < 1);
  /** Lo hecho de un paso, contando lo que se supone desde el último aviso. Nunca lo da por acabado. */
  function hecho(p) {
    if (p.parte >= 1 || p !== actual()) return p.parte;
    p.desde ??= performance.now();
    const queda = 1 - p.parte;
    return p.parte + queda * .85 * (1 - Math.exp(-(performance.now() - p.desde) / 1000 / Math.max(.1, peso(p) * queda)));
  }
  function segundos() {
    return pasos.reduce((t, p) => {
      if (p.paso === 'modelos' && p.baja && p.parte > .04) return t + (performance.now() - p.nace) / 1000 / p.parte * (1 - p.parte); // la descarga va a su aire
      return t + peso(p) * (1 - hecho(p));
    }, 0);
  }
  function pintar() {
    if (el.hidden) return;
    const total = pasos.reduce((t, p) => t + peso(p), 0), van = pasos.reduce((t, p) => t + peso(p) * hecho(p), 0), p = actual() ?? pasos.at(-1), ahora = performance.now();
    visto = Math.max(visto, Math.min(.99, van / total));
    $('i').style.scale = `${visto} 1`;
    if (ahora - dicho > 250) {
      dicho = ahora;
      const n = Math.round(visto * 100), s = Math.ceil(segundos()), fotos = [...new Set(pasos.map(x => x.de).filter(Boolean))], cual = fotos.indexOf(p.de);
      const texto = `${p.baja ? T.descarga : CARTEL.avance[p.paso][0]}${fotos.length > 1 && cual >= 0 ? ` · ${T.foto} ${cual + 1} ${T.de} ${fotos.length}` : ''}`;
      if ($('strong').textContent !== texto) $('strong').textContent = texto;
      $('b').textContent = `${n} %`;
      $('small').textContent = s > 1 ? T.quedan.replace('{s}', s) : T.casi;
      caja.setAttribute('aria-valuenow', n);
    }
    cuadro = requestAnimationFrame(pintar);
  }
  function poner(paso, parte, { de, ...mas } = {}) {
    const i = pasos.findIndex(p => p.paso === paso && (p.de == null || p.de === de));
    if (i < 0) return;
    const p = pasos[i];
    pasos.slice(0, i).forEach(x => { if (p.de == null || x.de == null || x.de === p.de) x.parte = 1; });
    p.nace ??= performance.now();
    if (parte > p.parte) { p.parte = parte; p.desde = performance.now(); }
    Object.assign(p, mas);
  }
  const deja = seguir(({ clave, paso, parte, baja }) => { if (!el.hidden) poner(paso, parte, { de: clave, baja }); });
  return {
    el, poner,
    get activo() { return !el.hidden; },
    /** `lista`: lo que devuelve pasosDe(). `foto`: un lienzo o una imagen, para verla mientras tanto. */
    empezar(lista, foto) {
      pasos = lista.map(p => ({ ...p, parte: 0 }));
      const m = pasos.find(p => p.paso === 'modelos');
      if (m) Object.assign(m, { baja: preparado().baja, nace: performance.now() });
      k = ritmo(); inicio = performance.now(); visto = dicho = 0;
      this.foto(foto);
      el.hidden = false;
      cancelAnimationFrame(cuadro);
      pintar();
    },
    foto(f) { $('.ct-avance-foto').replaceChildren(...(f ? [f] : [])); el.classList.toggle('con-foto', !!f); },
    acabar(bien = true) {
      if (el.hidden) return;
      el.hidden = true;
      cancelAnimationFrame(cuadro);
      // Se apunta lo que tarda este aparato, para acertar más la próxima vez. La descarga no cuenta: depende de la conexión.
      const m = pasos.find(p => p.paso === 'modelos'), previsto = pasos.reduce((t, p) => t + CARTEL.avance[p.paso][1], 0), real = (performance.now() - inicio) / 1000;
      if (bien && !m && previsto > 2) try { localStorage.setItem(CLAVE, String(Math.max(.3, Math.min(12, (ritmo() + real / previsto) / 2)).toFixed(2))); } catch { /* modo privado */ }
      this.foto();
    },
    cerrar() { deja(); cancelAnimationFrame(cuadro); },
  };
}
