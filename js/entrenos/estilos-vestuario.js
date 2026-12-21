// Estilos de los entrenos de la plantilla (Semana, Estrategia y cada jugada): solo se descargan al abrirlos.
export const estilos = new Promise(resolver => {
  if (document.querySelector('link[data-vestuario]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/vestuario.css' });
  l.dataset.vestuario = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero abre igual
  document.head.append(l);
});
