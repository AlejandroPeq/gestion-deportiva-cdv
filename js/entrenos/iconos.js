// Iconos propios de la sección de entrenamientos (mismo trazo de 24 × 24 que js/ui.js).
import { html } from '../ui.js';

const TRAZOS = {
  play: 'M7 4.5v15l12-7.5z',
  pausa: 'M7.5 5v14M16.5 5v14',
  parar: 'M6 6h12v12H6z',
  deshacer: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  rehacer: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  copiar: 'M8 8h11v12H8zM5 16V4h11',
  papelera: 'M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
  girar: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v5h-5',
  asa: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  imagen: 'M3.5 5h17v14h-17zM3.5 15.5l5-5 4 4 2.5-2.5 5.5 5.5M15.5 9.5h.01',
  barajar: 'M3 7h3.5c2.5 0 4 1.5 5.5 5s3 5 5.5 5H21M18 14l3 3-3 3M3 17h3.5c1.4 0 2.500-.5 3.400-1.400M14.100 8.400C15 7.500 16 7 17.5 7H21M18 4l3 3-3 3',
  repartir: 'M12 12a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM5 20.5c.5-3.500 3.200-5.500 7-5.500s6.500 2 7 5.500M3.500 9h3M17.500 9h3',
  vaciar: 'M5 5l14 14M12 12a3.500 3.500 0 1 0 0-7M5 20.500c.5-3.500 3.200-5.500 7-5.500',
  fases: 'M4 6h4v4H4zM10 6h4v4h-4zM16 6h4v4h-4zM4 15c4-3 12-3 16 0M17 13l3 2-3 2',
  flecha: 'M4 19L19 5M10 5h9v9',
  ficha: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  cono: 'M12 3l5.5 15h-11zM4 21h16M8.6 12.5h6.8',
  texto: 'M5 6V4.5h14V6M12 4.5v15M9 19.5h6',
  zona: 'M4 4h4M10 4h4M16 4h4v4M20 10v4M20 16v4h-4M14 20h-4M8 20H4v-4M4 14v-4M4 8V4',
  tres: 'M12 3l8.5 5v8L12 21l-8.5-5V8zM12 13l8.5-5M12 13v8M12 13L3.5 8',
  estrella: 'M12 3.5l2.6 5.400 5.900.8-4.300 4.100 1 5.900L12 17l-5.200 2.700 1-5.900L3.500 9.700l5.900-.8z',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.200l3.500 2',
  lugar: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  objetivo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 12h.01',
  pdf: 'M6 3h8.500L19 7.500V21H6zM14 3v5h5M9 13h7M9 17h5',
  menos: 'M5 12h14',
  campo: 'M3 5h18v14H3zM12 5v14M12 14.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2zM3 9.5h2.5v5H3M21 9.5h-2.5v5H21',
  codigo: 'M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15',
  lleno: 'M4 4h16v16H4z',
};
/** El trazo (atributo d) de un icono, para dibujarlo dentro de otro SVG. */
export const trazoIco = n => TRAZOS[n];
export const ico = n => html`<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAZOS[n]}"/></svg>`;
