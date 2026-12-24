// Estilos de Inteligencia deportiva: solo se descargan al abrirla.
export const listos = new Promise(resolver => {
  if (document.querySelector('link[data-inteligencia]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/inteligencia.css' });
  l.dataset.inteligencia = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la pantalla abre igual
  document.head.append(l);
});
