// Los estilos del partido en directo: se piden al arrancar, porque su tarjeta puede salir en Inicio.
import { DIRECTO } from '../config.js';

document.documentElement.style.setProperty('--pd-vivo', DIRECTO.color);
export const listos = new Promise(resolver => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/directo.css' });
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero se ve
  document.head.append(l);
});
