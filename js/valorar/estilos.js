// Estilos de las valoraciones: solo se descargan al abrirlas.
export const listos = new Promise(resolver => {
  if (document.querySelector('link[data-valorar]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/valorar.css' });
  l.dataset.valorar = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la pantalla abre igual
  document.head.append(l);
});
