// Estilos y letra del Game Center: solo se descargan al abrirlo.
import { CARTEL, JUEGOS } from '../config.js';

const hoja = new Promise(resolver => {
  if (document.querySelector('link[data-juegos]')) return resolver();
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/juegos.css' });
  l.dataset.juegos = '';
  l.onload = l.onerror = () => resolver(); // sin estilos se ve peor, pero la sección abre igual
  document.head.append(l);
});
export const LETRA = CARTEL.letras[JUEGOS.letra] ?? Object.values(CARTEL.letras)[0];
const letra = new FontFace(LETRA.familia, `url("${new URL(LETRA.fichero, document.baseURI)}")`).load().then(f => { document.fonts.add(f); }).catch(() => {}); // sin ella, sale la de la app
const C = JUEGOS.colores;
for (const [k, v] of Object.entries({ '--ju-letra': `"${LETRA.familia}", 'Google Sans', sans-serif`, '--ju-azul': C.principal, '--ju-rojo': C.acento, '--ju-claro': C.claro, '--ju-noche': C.noche })) document.documentElement.style.setProperty(k, v);
export const listos = Promise.all([hoja, letra]);
