// Estilos de la sección de entrenamientos: solo se descargan al abrirla.
export const listos = new Promise(resolver => {
  if (document.querySelector('link[data-entrenos]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/entrenos.css' });
  l.dataset.entrenos = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la sección abre igual
  document.head.append(l);
});
