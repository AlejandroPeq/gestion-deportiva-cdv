// Estilos de las fotos: solo se descargan al abrir un partido o la galería.
export const listos = new Promise(resolver => {
  if (document.querySelector('link[data-fotos]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/fotos.css' });
  l.dataset.fotos = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la sección abre igual
  document.head.append(l);
});
