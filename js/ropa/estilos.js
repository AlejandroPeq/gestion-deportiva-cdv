// Estilos de la ropa y de las ideas: solo se descargan al abrirlas.
export const listos = new Promise(resolver => {
  if (document.querySelector('link[data-ropa]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/ropa.css' });
  l.dataset.ropa = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la sección abre igual
  document.head.append(l);
});
