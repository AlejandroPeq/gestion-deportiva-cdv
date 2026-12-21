// Estilos de las cuotas: solo se descargan al abrirla.
export const listos = new Promise(resolver => {
  if (document.querySelector('link[data-cuotas]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/cuotas.css' });
  l.dataset.cuotas = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la sección abre igual
  document.head.append(l);
});
