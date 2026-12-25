// Estilos de la previa: los de Inteligencia deportiva, de la que toma los paneles, y los suyos.
import { listos as comunes } from '../inteligencia/estilos.js';

export const listos = comunes.then(() => new Promise(resolver => {
  if (document.querySelector('link[data-previa]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/previa.css' });
  l.dataset.previa = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la pantalla abre igual
  document.head.append(l);
}));
