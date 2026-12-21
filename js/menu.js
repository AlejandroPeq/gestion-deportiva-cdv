// Menú de abajo. Hay dos diseños y se elige en index.html, en el <body>:
//   <body class="menu-fila">   una sola fila en móvil: un botón con la sección, que abre todas, y sus pestañas al lado
//   <body>                     todas las secciones a la vista, con las pestañas encima
// Los dos usan los mismos enlaces. En ordenador siempre salen todas. Estilos: css/app.css y css/menu-fila.css.
export const FILA = document.body.classList.contains('menu-fila');

const boton = document.querySelector('.secciones'), nav = document.querySelector('.navegacion');
const abierto = () => document.body.classList.contains('menu-abierto');
const poner = si => {
  document.body.classList.toggle('menu-abierto', si);
  boton.setAttribute('aria-expanded', si);
};

/** Cierra el panel. `ya`: sin animarlo, porque la pantalla está cambiando y lo hace la transición. */
export function cerrarMenu(ya = false) {
  if (!abierto()) return;
  const partes = ya ? [nav, document.querySelector('.velo-menu')] : [];
  for (const x of partes) x.style.transition = 'none';
  poner(false);
  for (const x of partes) { getComputedStyle(x).opacity; x.style.transition = ''; }
}

/** Número de cosas pendientes en la esquina de un icono del menú. Con 0 no se ve. */
export function ponerNumero(a, n) {
  let b = a.querySelector('.por-hacer');
  if (!n) return b?.remove();
  if (!b) { b = document.createElement('b'); b.className = 'por-hacer'; a.append(b); }
  b.innerHTML = `<i aria-hidden="true">${n > 9 ? '9+' : n}</i><em class="oculto">, ${n} ${n === 1 ? 'pendiente' : 'pendientes'}</em>`;
}

/** El botón enseña la sección en la que se está. `n`: cosas pendientes en toda la app. */
export function pintarBoton(n) {
  if (!FILA) return;
  const a = nav.querySelector('[aria-current]');
  const nombre = a?.querySelector('span').textContent ?? 'Menú';
  if (a) boton.querySelector('.icono').replaceWith(a.querySelector('.icono').cloneNode(true));
  boton.querySelector('span').textContent = nombre;
  boton.setAttribute('aria-label', `${nombre}, cambiar de sección${n ? `. Tienes ${n} ${n === 1 ? 'pendiente' : 'pendientes'}` : ''}`);
  ponerNumero(boton, n);
}

if (FILA) {
  const velo = document.createElement('div');
  velo.className = 'velo-menu';
  document.querySelector('.muelle').before(velo);
  velo.addEventListener('click', () => cerrarMenu());
  boton.addEventListener('click', e => {
    poner(!abierto());
    if (abierto() && !e.detail) (nav.querySelector('[aria-current]') ?? nav.querySelector('a')).focus({ preventScroll: true }); // con teclado
  });
  // En la sección en la que ya se está no hay cambio de pantalla: se cierra aquí.
  document.querySelector('.muelle').addEventListener('click', e => { if (e.target.closest('a')?.hash === location.hash) cerrarMenu(); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !abierto()) return;
    cerrarMenu();
    boton.focus({ preventScroll: true });
  });
}
