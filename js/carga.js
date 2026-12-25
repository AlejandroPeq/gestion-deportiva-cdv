// La pantalla de carga al actualizar: el escudo que se llena mientras se cambia de versión (ACTUALIZACION en js/config.js).
//
// La versión nueva obliga a recargar la página, así que son dos pantallas iguales: la abre la versión antigua al tocar
// «Actualizar» (js/actualizar.js) y, al recargar, este mismo fichero la vuelve a poner antes de que se pinte nada, por donde iba.
// Por eso no es un módulo: index.html lo carga en la cabecera y espera por él. Lo que necesita viaja en sessionStorage.
// Si algo falla, no depende de nadie para quitarse: ofrece una salida y, al llegar al tope, se cierra sola.
(() => {
  const CLAVE = 'cdv:actualizando'; // { desde, version, visto, avance, imagen, ajustes }
  let d = null, datos = null, avance = 0, relojes = [], imagen = '';

  const leer = () => { try { return JSON.parse(sessionStorage.getItem(CLAVE)); } catch { return null; } };
  const guardar = () => { try { sessionStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* sin él, tras recargar no sale */ } };
  const olvidar = () => { try { sessionStorage.removeItem(CLAVE); } catch { /* nada que quitar */ } };
  const pasado = () => Date.now() - datos.desde;
  const alPasar = (ms, f) => relojes.push(setTimeout(f, Math.max(0, ms - pasado())));

  function montar() {
    const a = datos.ajustes, logo = datos.imagen || new URL(a.logo, document.baseURI).href;
    d = document.createElement('dialog');
    d.className = 'carga';
    d.setAttribute('aria-label', a.titulo);
    // El escudo dos veces: apagado y, encima, a todo color dentro de una ventana que sube con el avance.
    d.innerHTML = `<div class="carga-escudo" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i class="carga-halo"></i>
      <img alt="" decoding="sync"><div class="carga-forma"><div class="carga-lleno"><img alt="" decoding="sync"></div><i class="carga-brillo"></i></div></div>
      <div class="carga-texto"><h2></h2><p role="status"></p></div>
      <div class="carga-salida" hidden><button type="button" class="boton principal" data-otra></button><button type="button" class="boton" data-entrar></button></div>`;
    d.querySelectorAll('img').forEach(i => { i.src = logo; });
    for (const [k, v] of [['color', a.color], ['alto', `${a.alto}px`], ['ritmo', `${a.latido}s`], ['logo', `url("${logo}")`],
      ['fase', `-${Date.now() % (a.latido * 2000)}ms`]]) d.style.setProperty(`--carga-${k}`, v); // la fase va con el reloj: al recargar, el latido sigue
    d.classList.toggle('quieta', !a.anima);
    d.querySelector('h2').textContent = a.titulo;
    d.querySelector('[data-otra]').textContent = a.salida.otra;
    d.querySelector('[data-entrar]').textContent = a.salida.entrar;
    d.querySelector('[data-otra]').addEventListener('click', () => { olvidar(); location.replace(`${location.pathname}?v=${Date.now()}${location.hash}`); });
    d.querySelector('[data-entrar]').addEventListener('click', cerrar);
    d.addEventListener('cancel', e => e.preventDefault());
    (document.body ?? document.documentElement).append(d); // tras recargar aún no hay body: el navegador no pinta nada antes
    d.showModal();
    d.focus();
    alPasar(a.tarda * 1000, () => {
      d.querySelector('p').textContent = a.salida.texto;
      d.querySelector('.carga-salida').hidden = false;
    });
    alPasar(a.tope * 1000, cerrar);
  }

  /** Cuánto se ve lleno ahora mismo, de 0 a 1: a mitad de la animación no es lo mismo que el avance. */
  function visto() {
    const l = d.querySelector('.carga-lleno');
    return l.offsetHeight ? 1 - new DOMMatrixReadOnly(getComputedStyle(l).transform).m42 / l.offsetHeight : avance;
  }

  /**
   * Trae antes el escudo, dentro de un texto: así viaja a la página nueva y sale en su primer fotograma. Y al tocar no hay que pedir
   * nada: una petición justo entonces puede dejar esperando a la versión nueva varios segundos.
   */
  async function preparar({ activo, logo }) {
    if (!activo || imagen) return;
    try {
      const b = await (await fetch(logo)).blob();
      if (b.size > 400_000 || !b.type.startsWith('image/')) return; // no cabría: se usa su dirección
      imagen = await new Promise((bien, mal) => { const l = new FileReader(); l.onload = () => bien(l.result); l.onerror = mal; l.readAsDataURL(b); });
    } catch { /* se usa su dirección */ }
  }

  /** La abre al momento. `version`: la que se deja, para saber luego si ha cambiado. */
  function abrir(ajustes, version) {
    if (d || !ajustes.activo) return;
    datos = { desde: Date.now(), version, visto: 0, imagen, ajustes };
    guardar();
    montar();
    d.classList.add('entra');
    avanzar(.06, ajustes.fases.activar);
  }

  /** De 0 a 1. Nunca va hacia atrás. */
  function avanzar(cuanto, texto) {
    if (!d) return;
    avance = Math.max(avance, cuanto);
    d.style.setProperty('--carga-avance', avance);
    d.querySelector('[role=progressbar]').setAttribute('aria-valuenow', Math.round(avance * 100));
    if (texto && d.querySelector('.carga-salida').hidden) d.querySelector('p').textContent = texto;
  }

  /** La versión nueva ya se ve detrás: se llena del todo y se aparta. */
  function lista() {
    if (!d || d.classList.contains('lista')) return;
    olvidar();
    const { minimo, fases } = datos.ajustes;
    setTimeout(() => {
      if (!d) return;
      d.classList.add('lista');
      avanzar(1, fases.lista);
      setTimeout(() => { d?.classList.add('fuera'); setTimeout(cerrar, 420); }, 460);
    }, Math.max(0, minimo * 1000 - pasado()));
  }

  function cerrar() {
    relojes.forEach(clearTimeout);
    relojes = [];
    olvidar();
    const de = d;
    d = null;
    if (!de) return;
    de.close();
    de.remove();
    dispatchEvent(new Event('cdv:carga-fuera'));
  }

  addEventListener('pagehide', () => { if (d && leer()) { datos.visto = Math.max(0, visto()); datos.avance = avance; guardar(); } });

  // ---- Tras recargar: sigue por donde iba ------------------------------------------------
  const previos = leer();
  let anterior = null;
  if (previos && Date.now() - previos.desde < previos.ajustes.tope * 1000) {
    datos = previos;
    anterior = previos.version;
    montar();
    d.classList.add('sigue');
    avanzar(datos.visto);
    d.offsetHeight; // se pinta ahí antes de seguir subiendo
    d.classList.remove('sigue');
    // Avance real: cuántos de los ficheros del arranque han llegado.
    const inicio = Math.max(.4, datos.avance ?? 0), faltan = [...document.querySelectorAll('link[rel=modulepreload], link[rel=stylesheet]')]
      .filter(l => !performance.getEntriesByName(l.href).length && (!l.media || matchMedia(l.media).matches));
    const total = faltan.length;
    let van = 0;
    avanzar(inicio, datos.ajustes.fases.abrir);
    const uno = () => avanzar(inicio + (.85 - inicio) * (++van / total));
    faltan.forEach(l => { l.addEventListener('load', uno, { once: true }); l.addEventListener('error', uno, { once: true }); });
  } else olvidar();

  /** `anterior`: la versión que se dejó, si esta página se ha abierto al actualizar. */
  window.cdvCarga = { preparar, abrir, avanzar, lista, cerrar, anterior, get puesta() { return !!d; } };
})();
