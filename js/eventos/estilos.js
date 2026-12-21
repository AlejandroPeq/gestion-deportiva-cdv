// Estilos de la sección de eventos: solo se descargan al abrirla.
export const listos = new Promise(resolver => {
  if (document.querySelector('link[data-eventos]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/eventos.css' });
  l.dataset.eventos = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la sección abre igual
  document.head.append(l);
});
