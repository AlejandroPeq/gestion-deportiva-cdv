// Utilidades de interfaz: plantillas seguras, iconos, formatos, hojas y avisos.
import { comoVa } from './recortes.js';
import { COMPARTIR } from './config.js';

class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const pintar = v => v instanceof Html ? v.s
  : Array.isArray(v) ? v.map(pintar).join('')
  : v == null || v === false ? '' : String(v).replace(/[&<>"']/g, c => ESC[c]);

/** Plantilla que escapa todo lo interpolado salvo otros `html`. */
export const html = (partes, ...valores) => new Html(partes.reduce((a, p, i) => a + pintar(valores[i - 1]) + p));

/** Copia de una parte fija de index.html: el contenido de <template id="id">. */
export const plantilla = id => document.getElementById(id).content.cloneNode(true);

const TRAZOS = {
  gol: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8.2l3.7 2.7-1.4 4.3H9.7l-1.4-4.3zM12 8.2v-5M15.7 10.9l4.7-1.6M14.3 15.2l2.9 4M9.7 15.2l-2.9 4M8.3 10.9L3.6 9.3',
  asistencia: 'M5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.5 15C10 9.5 13.5 7 20 7M16 3l4.5 4L16 11',
  apuerta: 'M2.5 20V5h19v15M12 17.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z',
  fuera: 'M2.5 20V9H15v11M19 7.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4z',
  corner: 'M6 21V3l11 4-11 4M6 14.5c4 0 6.5 2.5 6.5 6.5M3 21h18',
  saque: 'M2.5 20.5h19M6 20.5V15h12v5.5M12 11.5V3M8.5 6.5L12 3l3.5 3.5',
  silbato: 'M8.5 9H21v3.5h-6.7A6 6 0 1 1 8.5 9zM8.5 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8.5 5.5V3M4.5 6.5L3 4.8M12.5 6.5L14 4.8',
  banderin: 'M4.5 21V4h15v10h-15M4.5 9h15M12 4v10',
  inicio: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  plantilla: 'M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z',
  multas: 'M5 3v18l2.5-1.6L10 21l2-1.6L14 21l2.5-1.6L19 21V3zM9 8h6M9 12h6',
  partidos: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  cronologia: 'M6 3v3M6 10v4M6 18v3M6 6a2 2 0 1 0 0 4a2 2 0 1 0 0-4zM6 14a2 2 0 1 0 0 4a2 2 0 1 0 0-4zM11 8h9M11 16h7',
  lista: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  adn: 'M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M8 5.500h8M8 19h8M10 8h4M10 16.500h4',
  estadisticas: 'M5 21v-8M12 21V4M19 21v-12',
  mas: 'M12 5v14M5 12h14',
  editar: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  menos: 'M5 12h14',
  atras: 'M15 5l-7 7 7 7',
  abajo: 'M6 9.5l6 6 6-6',
  relevo: 'M7 20V5M3.5 8.5L7 5l3.5 3.5M17 4v15M13.5 15.5L17 19l3.5-3.5',
  informe: 'M6 3h8.5L19 7.5V21H6zM14 3v5h5M9 13h7M9 17h5',
  descargar: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 20h15',
  subir: 'M12 19V5M5.5 11.5L12 5l6.5 6.5',
  siguiente: 'M9 5l7 7-7 7',
  valorar: 'M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1.100 5.900L12 16.850 6.700 19.700l1.100-5.900L3.500 9.700l5.900-.800z',
  hecho: 'M5 12.5l4.5 4.5L19 7',
  cerrar: 'M6 6l12 12M18 6L6 18',
  usuario: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  camara: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  ajustes: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-2.91-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0-1.17-2.8H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.08-2.91l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 2.8 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
  // Motivos de baja.
  LESION: 'M8.5 3.5l12 12a3.5 3.500 0 0 1-5 5l-12-12a3.5 3.500 0 0 1 5-5zM10.500 12h.01M13.500 12h.01M12 10.500v.01M12 13.500v.01',
  ENFERMEDAD: 'M14 14.500V5a2.500 2.500 0 0 0-5 0v9.500a4.200 4.200 0 1 0 5 0zM11.500 9v8M17 6h2.500M17 10h2.500',
  SANCION: 'M9 3.5h9v13H9zM6 8v12.5h8.5',
  VACACIONES: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400',
  TRABAJO: 'M3 8h18v12H3zM9 8V4.500h6V8M3 13h18M12 12v2.500',
  ESTUDIOS: 'M12 4.500L2 9.500l10 5 10-5zM6 11.500V17c2 1.800 4 2.500 6 2.500s4-.7 6-2.500v-5.500M22 9.500V15',
  PERSONAL: 'M12 20.500S3.500 15.500 3.500 9.300A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.600c0 6.200-8.500 11.200-8.500 11.200z',
  OTRO: 'M5.500 12h.01M12 12h.01M18.500 12h.01',
  campana: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 21h4',
  regalo: 'M4 11h16v10H4zM3 7.5h18V11H3zM12 7.5V21M12 7.5C10.8 4.2 6.5 3.4 6.5 5.6c0 1.6 3 1.9 5.5 1.9zM12 7.5c1.2-3.3 5.5-4.1 5.5-1.9 0 1.6-3 1.9-5.5 1.9z',
  tarta: 'M4 21h16M5.5 21v-7.5h13V21M5.5 17c1.6 1.1 3.3 1.1 4.4 0 1.2-1.1 3-1.1 4.2 0 1.1 1.1 2.8 1.1 4.4 0M12 13.5v-3.5M12 7.2c-1 0-1.7-.7-1.7-1.6 0-1.1 1.7-2.8 1.7-2.8s1.7 1.7 1.7 2.8c0 .9-.7 1.6-1.7 1.6z',
  // Símbolo de cada línea: portería, escudo, pase y diana.
  POR: 'M3 20V5h18v15M7 20V9.5h10V20M3 5l4 4.5M21 5l-4 4.5M7 14.5h10M12 9.5V20',
  DEF: 'M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6zM12 3v18',
  MED: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4',
  DEL: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12v.01',
  // Conceptos de las multas.
  trofeo: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.5c0 3.5 1.5 5 4 5M17 6h3.5c0 3.5-1.5 5-4 5M12 15v5M8 20h8',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.2l3.5 2',
  tarjeta: 'M9 3.5h9v13H9zM6 8v12.5h8.5',
  ausencia: 'M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21c0-4 3-6.5 7-6.5 1.2 0 2.300.2 3.300.6M16 16l5 5M21 16l-5 5',
  candado: 'M6 10.500h12V20H6zM8.500 10.500V7.500a3.500 3.500 0 0 1 7 0v3M12 14v2.500',
  ojo: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  movil: 'M7 2.5h10v19H7zM11 18.5h2',
  ordenador: 'M5 4.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM9 20h6M12 16.5V20',
  respeto: 'M4 5h16v11h-8l-5 4v-4H4zM12 8v3.5M12 13.5v.1',
  alerta: 'M12 4l9 16H3zM12 10v4M12 17v.2',
  campo: 'M3 5h18v14H3zM12 5v14M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  ruta: 'M11 3.4a1.4 1.4 0 0 1 2 0l7.6 7.6a1.4 1.4 0 0 1 0 2L13 20.6a1.4 1.4 0 0 1-2 0L3.4 13a1.4 1.4 0 0 1 0-2zM9 15.2V13a2 2 0 0 1 2-2h4.4M13.4 8.4L16 11l-2.6 2.6',
  mapa: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  eventos: 'M8.6 3.5l4 1.100-1.800 6.400a3 3 0 0 1-5.800-1.500zM15.400 3.500l-4 1.100 1.800 6.400a3 3 0 0 0 5.800-1.500zM7.200 12l-2 7.300M2.800 18.600l4.800 1.300M16.800 12l2 7.300M21.200 18.600l-4.800 1.300',
  cubiertos: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2.200 0-3.500-1.500-3.500-5 0-3.800 1.600-6 3.500-6z',
  copa: 'M7 3h10l.6 6a5.600 5.600 0 0 1-11.200 0zM12 14.800V21M8 21h8M6.600 8.500h10.800',
  entrada: 'M3 7h18v3.500a1.800 1.800 0 0 0 0 3.500V17.500H3V14a1.800 1.800 0 0 0 0-3.500zM14.500 7v10.500',
  papelera: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5.500M14 11v5.500',
  recortar: 'M7 2.5V17h14.5M2.5 7H17v14.5',
  girar: 'M19.8 13.5a8 8 0 1 1-2-7L20 8.700M20 3.700v5h-5',
  cambiar: 'M4 9h14M14 4.500L18.500 9 14 13.500M20 16H6M10 11.500L5.500 16l4.500 4.500',
  portada: 'M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.800z',
  compartir: 'M12 15V3.500M7.500 7.500L12 3l4.500 4.500M6 11.500H4.500V21h15v-9.500H18',
  disponible: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8.500 15.300l2.400 2.400 4.600-4.700',
  duda: 'M8.700 8.800a3.400 3.400 0 1 1 5 3c-1.200.7-1.700 1.400-1.700 2.700M12 18.500v.1',
  cuotas: 'M4 7.500A2.500 2.500 0 0 1 6.500 5H18v3M4 7.500V18a2 2 0 0 0 2 2h14V8H6M16 14v.1',
  entrenos: 'M9.6 4.5h4.8L19 19H5zM3 19h18M7.9 11.5h8.2',
  club: 'M12 3l8 3v6c0 4.500-3.400 8-8 9-4.600-1-8-4.500-8-9V6zM9 12l2 2 4-4',
  ropa: 'M10 6.500a2 2 0 1 1 3 1.700c-.600.400-1 .900-1 1.600v.400L3.600 15.900A1.600 1.600 0 0 0 4.500 19h15a1.600 1.600 0 0 0 .900-3.100L12 10.200',
  juegos: 'M7.500 7h9a5 5 0 0 1 4.900 5.900l-.7 3.700a2.600 2.600 0 0 1-4.700 1L14.300 15H9.700l-1.700 2.600a2.600 2.600 0 0 1-4.700-1l-.7-3.700A5 5 0 0 1 7.500 7zM8.200 9.500v3M6.700 11h3M14.700 11h.01M17.300 11h.01',
  idea: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.600.500 1 1.200 1 2.100h5c0-.900.400-1.600 1-2.100A6 6 0 0 0 12 3z',
  pizarra: 'M3 5h18v13H3zM12 18v3M8 21h8M6.5 8.5l3 3M9.5 8.5l-3 3M16 14.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM10 14c2 1 3.5 0 4.5-1.5',
  // Los mensajes entre activos (js/charla.js).
  charla: 'M4 5h16v11h-8l-5 4v-4H4z',
  mudo: 'M6 16.500V11a6 6 0 0 1 9.500-4.900M18 11v5.500l1.500 2h-11M10 21h4M4 4l16 16',
  veto: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM5.700 5.700l12.600 12.600',
  // El tiempo (js/tiempo.js).
  sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.700l1.4-1.400',
  luna: 'M20 14.500A8.500 8.500 0 1 1 9.500 4 6.800 6.800 0 0 0 20 14.500z',
  claros: 'M6.5 20a3.6 3.6 0 0 1-.3-7.2 4.9 4.9 0 0 1 9.5-1 4.1 4.1 0 0 1-.4 8.2z M12.200 5.700a4 4 0 0 1 6.900 4M15.500 1.500v.9M21.900 7.500h-.9M20.100 3l-.7.7',
  'claros-noche': 'M6.5 20a3.6 3.6 0 0 1-.3-7.2 4.9 4.9 0 0 1 9.5-1 4.1 4.1 0 0 1-.4 8.2z M13 5.500A5 5 0 0 1 16.500 2a4.200 4.200 0 0 0 5 5.300 5 5 0 0 1-2 3.200',
  nubes: 'M6.5 20a3.6 3.6 0 0 1-.3-7.2 4.9 4.9 0 0 1 9.5-1 4.1 4.1 0 0 1-.4 8.2z M11.500 5.200a4 4 0 0 1 7.500 1.100 3.400 3.400 0 0 1 1.700 6.200',
  niebla: 'M7 14.5a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.5-1.1 4.5 4.5 0 0 1-.4 8.9z M5 18h14M8 21.300h8',
  llovizna: 'M7 14.5a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.5-1.1 4.5 4.5 0 0 1-.4 8.9z M9.500 18l-.8 2.200M15 18l-.8 2.200',
  lluvia: 'M7 14.5a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.5-1.1 4.5 4.5 0 0 1-.4 8.9z M8.500 17.700l-1.400 3.800M13 17.700l-1.400 3.800M17.500 17.700l-1.400 3.800',
  nieve: 'M7 14.5a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.5-1.1 4.5 4.5 0 0 1-.4 8.9z M8 18.500v.01M12 21.300v.01M16 18.500v.01',
  tormenta: 'M7 14.5a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.5-1.1 4.5 4.5 0 0 1-.4 8.9z M12.800 17l-2.600 2.700h3.600L11.200 22.500',
  viento: 'M3 9h10.500a2.800 2.800 0 1 0-2.700-3.500M3 13h15a2.800 2.800 0 1 1-2.700 3.500M3 17h7.500',
  gota: 'M12 3.500s6 6.300 6 10.500a6 6 0 0 1-12 0c0-4.200 6-10.500 6-10.500z',
  copo: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500',
  termometro: 'M14 14.500V5a2.500 2.500 0 0 0-5 0v9.500a4.200 4.200 0 1 0 5 0zM11.500 9v8M17 6h2.500M17 10h2.500',
};
/** El trazo suelto de un icono, para dibujarlo en un lienzo. */
export const trazo = n => TRAZOS[n];
export const icono = n => html`<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRAZOS[n]}"/></svg>`;

// ---- Formatos ---------------------------------------------------------------
const fEuro = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const fDia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const fLarga = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const fHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

const dos = n => String(n).padStart(2, '0');
/** Fecha local en formato AAAA-MM-DD. */
export const diaISO = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
/** Convierte 'AAAA-MM-DD' (hora local) o una marca de tiempo en Date. */
export const aFecha = v => new Date(v.length === 10 ? `${v}T00:00` : v);
/** Valor para un <input type="datetime-local">. */
export const paraCampo = v => { const d = aFecha(v); return `${diaISO(d)}T${dos(d.getHours())}:${dos(d.getMinutes())}`; };
export const euros = n => fEuro.format(n);
export const dia = v => fDia.format(aFecha(v));
export const diaLargo = v => { const t = fLarga.format(aFecha(v)); return t[0].toUpperCase() + t.slice(1); };
export const hora = v => fHora.format(aFecha(v));
export const plural = (n, uno, varios = `${uno}s`) => `${n} ${n === 1 ? uno : varios}`;

export const alias = j => j?.apodo || j?.nombre || 'Jugador eliminado';
/** Nombre corto para el campo: apodo o primer nombre. */
export const aliasCorto = j => j?.apodo || j?.nombre.trim().split(' ')[0] || '?';
const iniciales = j => (j?.nombre ?? '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

/** Para buscar: minúsculas y sin tildes. */
export const sinTildes = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'do', 'dos', 'san']);
/** Nombre para el cromo: el de pila (o el apodo) en grande y los apellidos debajo. */
export function partirNombre(j) {
  if (j.apodo) return { grande: j.apodo, pequeno: j.nombre };
  const partes = [];
  let pendiente = '';
  for (const p of j.nombre.trim().split(/\s+/)) {
    // "de la Fuente" cuenta como una sola palabra.
    if (PARTICULAS.has(p.toLowerCase())) pendiente += `${p} `;
    else { partes.push(pendiente + p); pendiente = ''; }
  }
  const n = partes.length > 2 ? partes.length - 2 : 1; // los dos últimos son los apellidos
  return { grande: partes.slice(0, n).join(' '), pequeno: partes.slice(n).join(' ') };
}

/** Clase con el color de la posición del jugador. */
export const tono = j => `p-${j?.posicion ?? 'X'}`;
/** Foto de un jugador o técnico, sin su fondo si es liso (js/recortes.js). */
export function imgFoto(url, { clase = '', alt = '', perezosa = true } = {}) {
  const f = comoVa(url);
  return html`<img class="${clase} ${f.clase}" src="${f.src}" ${f.espera && html`data-foto="${f.espera}"`} alt="${alt}" ${perezosa && html`loading="lazy"`} decoding="async" referrerpolicy="no-referrer">`;
}
/** De quién es una foto: el id del jugador o, para el cuerpo técnico, 't' y su número. Va en data-quien y con él sale el halo de js/presencia.js. */
export const claveDe = p => (p?.id == null ? null : typeof p.id === 'number' ? `t${p.id}` : p.id);
export const marcaDe = p => { const id = claveDe(p); return id && html`data-quien="${id}"`; };
export const avatar = (j, clase = '') => html`<span class="avatar ${tono(j)} ${clase}" ${marcaDe(j)} aria-hidden="true">${j?.foto_url
  ? imgFoto(j.foto_url) : iniciales(j)}</span>`;

export const vacio = (titulo, texto, accion = '') => html`<div class="vacio"><h2>${titulo}</h2><p>${texto}</p>${accion}</div>`;

export const segmentos = (accion, opciones, actual, etiqueta) => html`<div class="segmentos" role="group" aria-label="${etiqueta}">${opciones.map(([v, t]) =>
  html`<button type="button" data-accion="${accion}" data-valor="${v}" aria-pressed="${String(v === actual)}">${t}</button>`)}</div>`;

export const fichas = (accion, opciones, actual, etiqueta) => html`<div class="fichas" role="group" aria-label="${etiqueta}">${opciones.map(([v, t]) =>
  html`<button type="button" data-accion="${accion}" data-valor="${v}" aria-pressed="${String(v === actual)}">${t}</button>`)}</div>`;

// ---- Avisos -----------------------------------------------------------------
export function mensaje(texto, { error = false, accion, alPulsar } = {}) {
  const el = document.createElement('div');
  el.className = `mensaje${error ? ' error' : ''}`;
  el.innerHTML = html`<span>${texto}</span>${accion && html`<button type="button">${accion}</button>`}`;
  const quitar = () => el.remove();
  el.querySelector('button')?.addEventListener('click', () => { quitar(); alPulsar(); });
  document.getElementById('mensajes').replaceChildren(el);
  setTimeout(quitar, accion || error ? 10000 : 4000);
}

// ---- Módulos bajo demanda -----------------------------------------------------
/** Ejecuta un import(). Si falla habiendo red, la app guardada en el móvil está a medias: se descarga de nuevo, una sola vez. */
export async function traer(cargar) {
  try { return await cargar(); } catch (e) {
    console.error(e);
    const hace = Date.now() - Number(sessionStorage.getItem('cdv:recarga') ?? 0);
    if (!navigator.onLine || hace < 60_000) throw new Error('No se ha podido abrir. Comprueba tu conexión, cierra la app y vuelve a abrirla.');
    sessionStorage.setItem('cdv:recarga', Date.now());
    if ('caches' in window) await Promise.all((await caches.keys()).filter(c => c.startsWith('cdv-app-')).map(c => caches.delete(c)));
    // reload() no renueva los módulos que el navegador guarda por su cuenta (en local no hay service worker): se piden aquí.
    const mios = performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin) && /\.(js|css)$/.test(u));
    await Promise.all([...new Set(mios)].map(u => fetch(u, { cache: 'reload' }).then(r => r.arrayBuffer()).catch(() => {})));
    location.reload();
    return new Promise(() => {}); // la página se está recargando
  }
}

// ---- Ficheros ----------------------------------------------------------------
/** Entrega un fichero creado aquí. En el móvil abre el menú de compartir (guardar, WhatsApp, correo…); en el ordenador lo descarga. */
export async function entregar(fichero) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichero] })) {
    try { await navigator.share({ files: [fichero] }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; } // lo ha cerrado; con cualquier otro fallo se descarga
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fichero);
  a.download = fichero.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}

/** En el móvil abre el menú de compartir (WhatsApp…); en el ordenador, copia el texto. Si acaba en un enlace, va aparte para que
 *  el menú enseñe su vista previa (COMPARTIR en js/config.js). `titulo`: qué se comparte, en pocas palabras. */
export async function compartirTexto(texto, titulo) {
  if (matchMedia('(pointer: coarse)').matches && navigator.share) {
    const [, antes, enlace] = (COMPARTIR.aparte && texto.match(/^([\s\S]*?)\s*(https?:\/\/\S+)$/)) || [null, texto];
    try { return await navigator.share({ ...(titulo && { title: titulo }), text: antes, ...(enlace && { url: enlace }) }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(texto); } catch { throw new Error('No se ha podido copiar en este navegador.'); }
  mensaje('Texto copiado: pégalo en el grupo');
}

/** Botón de volver arriba de una ventana: sale al bajar casi una pantalla de `rueda`, lo que se desplaza. */
export function ponerSubir(ventana, rueda) {
  ventana.insertAdjacentHTML('beforeend', html`<button type="button" class="subir" aria-label="Volver arriba" inert>${icono('subir')}</button>`.toString());
  const b = ventana.lastElementChild;
  rueda.addEventListener('scroll', () => { b.inert = rueda.scrollTop < rueda.clientHeight * .8; }, { passive: true });
  b.addEventListener('click', () => {
    ventana.querySelector('[data-cerrar]')?.focus({ preventScroll: true }); // el botón va a desaparecer
    rueda.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
}

// ---- Hojas (diálogo inferior en móvil, centrado en escritorio) --------------
/**
 * Abre una hoja con un formulario. `alEnviar(FormData)` puede ser asíncrona;
 * si lanza un error se muestra y la hoja sigue abierta. `cuerpo`: un `html` o una `plantilla()`.
 */
// «Atrás» de las ventanas que se abren desde otra (la del avatar): quien abre avisa con conVolver()
// justo antes y la siguiente ventana sale con la flecha junto al botón principal.
let volver = null;
export const conVolver = abrir => { volver = { abrir, hasta: Date.now() + 10000 }; };
/** La ventana que se abre recoge a dónde vuelve su «Atrás» (o null). */
export const tomarVolver = () => { const v = volver && Date.now() < volver.hasta ? volver.abrir : null; volver = null; return v; };

/**
 * Al abrirse el teclado del móvil, la ventana se apoya encima de él y el campo en el que se escribe queda a la vista.
 * El navegador no lo hace siempre solo: el teclado tapa la página sin cambiar su altura, y solo lo cuenta `visualViewport`.
 */
export function seguirTeclado(d, rueda) {
  const vista = window.visualViewport;
  if (!vista) return;
  const verCampo = () => {
    const campo = document.activeElement;
    if (!d.dataset.teclado || !rueda.contains(campo) || !campo.matches('input, textarea, select')) return;
    const c = (campo.closest('.campo') ?? campo).getBoundingClientRect(), r = rueda.getBoundingClientRect();
    const arriba = c.top - r.top - 10, abajo = c.bottom - r.bottom + 10;
    if (arriba < 0 || c.height + 20 > r.height) rueda.scrollTop += arriba;
    else if (abajo > 0) rueda.scrollTop += abajo;
  };
  const ajustar = () => {
    // Hasta dónde llega la página por abajo, sin contar lo que ya se haya subido la ventana.
    const css = getComputedStyle(d);
    const suelo = d.offsetTop + d.offsetHeight + parseFloat(css.marginBottom) + parseFloat(css.bottom);
    const tapado = vista.scale > 1.01 ? 0 : Math.round(suelo - vista.offsetTop - vista.height); // con zoom no es el teclado
    if (tapado < 100) { // la barra del navegador, no un teclado
      delete d.dataset.teclado;
      d.style.removeProperty('--teclado');
      d.style.removeProperty('--visible');
      return;
    }
    d.dataset.teclado = vista.height < 260 ? 'justo' : 'si';
    d.style.setProperty('--teclado', `${tapado}px`);
    d.style.setProperty('--visible', `${Math.round(vista.height) - 10}px`);
    verCampo();
  };
  vista.addEventListener('resize', ajustar);
  vista.addEventListener('scroll', ajustar);
  rueda.addEventListener('focusin', () => setTimeout(verCampo)); // de un campo a otro, con el teclado ya abierto
  d.addEventListener('close', () => { vista.removeEventListener('resize', ajustar); vista.removeEventListener('scroll', ajustar); });
}

export function hoja({ titulo, cuerpo, boton = 'Guardar', peligro = false, extra = '', alMontar, alEnviar }) {
  const atras = tomarVolver();
  const d = document.createElement('dialog');
  d.className = 'hoja';
  d.setAttribute('aria-label', titulo);
  d.append(plantilla('hoja'));
  document.body.append(d);
  const form = d.querySelector('form');
  const aviso = d.querySelector('.error-formulario');
  const enviar = d.querySelector('[data-enviar]');
  d.querySelector('h2').textContent = titulo;
  if (cuerpo instanceof Node) aviso.before(cuerpo); else aviso.insertAdjacentHTML('beforebegin', html`${cuerpo}`);
  enviar.insertAdjacentHTML('beforebegin', html`${extra}`);
  if (atras) enviar.insertAdjacentHTML('beforebegin', html`<button type="button" class="boton atras-hoja" data-atras aria-label="Volver">${icono('atras')}</button>`);
  enviar.classList.add(peligro ? 'peligro' : 'principal');
  enviar.textContent = boton;
  let ocupado = false;
  const fallo = t => { aviso.textContent = t; aviso.hidden = false; aviso.scrollIntoView({ block: 'nearest' }); };
  const cerrar = () => d.close();

  d.addEventListener('close', () => d.remove());
  d.addEventListener('cancel', e => { if (ocupado) e.preventDefault(); });
  d.addEventListener('click', e => { if (e.target.closest('[data-cerrar]') && !ocupado) cerrar(); });
  d.querySelector('[data-atras]')?.addEventListener('click', () => { if (ocupado) return; cerrar(); setTimeout(atras); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (ocupado) return;
    aviso.hidden = true;
    const malo = form.querySelector('input:invalid, select:invalid, textarea:invalid');
    if (malo) {
      const nombre = malo.closest('label')?.querySelector('span')?.textContent;
      const { patternMismatch, typeMismatch } = malo.validity; // con formato propio, su texto (data-error) y no el del navegador
      fallo(`${nombre ? `${nombre}: ` : ''}${((patternMismatch || typeMismatch) && malo.dataset.error) || malo.validationMessage}`);
      return malo.focus();
    }
    ocupado = enviar.disabled = true;
    try { await alEnviar(new FormData(form)); cerrar(); }
    catch (err) { fallo(err.message); }
    finally { ocupado = enviar.disabled = false; }
  });
  ponerSubir(d, d.querySelector('.hoja-cuerpo'));
  d.showModal();
  seguirTeclado(d, d.querySelector('.hoja-cuerpo'));
  alMontar?.(form, { cerrar, fallo });
  return d;
}

export const confirmar = ({ titulo, texto, boton, peligro = true }) => new Promise(resolver => {
  hoja({ titulo, cuerpo: html`<p>${texto}</p>`, boton, peligro, alEnviar: () => resolver(true) })
    .addEventListener('close', () => resolver(false));
});
