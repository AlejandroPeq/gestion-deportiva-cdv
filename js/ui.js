// Utilidades de interfaz: plantillas seguras, iconos, formatos, hojas y avisos.

class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const pintar = v => v instanceof Html ? v.s
  : Array.isArray(v) ? v.map(pintar).join('')
  : v == null || v === false ? '' : String(v).replace(/[&<>"']/g, c => ESC[c]);

/** Plantilla que escapa todo lo interpolado salvo otros `html`. */
export const html = (partes, ...valores) => new Html(partes.reduce((a, p, i) => a + pintar(valores[i - 1]) + p));

const TRAZOS = {
  inicio: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  plantilla: 'M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z',
  multas: 'M5 3v18l2.5-1.6L10 21l2-1.6L14 21l2.5-1.6L19 21V3zM9 8h6M9 12h6',
  partidos: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4',
  estadisticas: 'M5 21v-8M12 21V4M19 21v-12',
  mas: 'M12 5v14M5 12h14',
  editar: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  atras: 'M15 5l-7 7 7 7',
  abajo: 'M6 9.5l6 6 6-6',
  subir: 'M12 19V5M5.5 11.5L12 5l6.5 6.5',
  siguiente: 'M9 5l7 7-7 7',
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
  movil: 'M7 2.5h10v19H7zM11 18.5h2',
  respeto: 'M4 5h16v11h-8l-5 4v-4H4zM12 8v3.5M12 13.5v.1',
  alerta: 'M12 4l9 16H3zM12 10v4M12 17v.2',
  campo: 'M3 5h18v14H3zM12 5v14M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  mapa: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  pizarra: 'M3 5h18v13H3zM12 18v3M8 21h8M6.5 8.5l3 3M9.5 8.5l-3 3M16 14.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM10 14c2 1 3.5 0 4.5-1.5',
};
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
export const avatar = (j, clase = '') => html`<span class="avatar ${tono(j)} ${clase}" aria-hidden="true">${j?.foto_url
  ? html`<img src="${j.foto_url}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : iniciales(j)}</span>`;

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
  setTimeout(quitar, accion || error ? 6500 : 3000);
}

// ---- Hojas (diálogo inferior en móvil, centrado en escritorio) --------------
/**
 * Abre una hoja con un formulario. `alEnviar(FormData)` puede ser asíncrona;
 * si lanza un error se muestra y la hoja sigue abierta.
 */
export function hoja({ titulo, cuerpo, boton = 'Guardar', peligro = false, extra = '', alMontar, alEnviar }) {
  const d = document.createElement('dialog');
  d.className = 'hoja';
  d.setAttribute('aria-label', titulo);
  d.innerHTML = html`<form novalidate>
    <header><h2>${titulo}</h2><button type="button" class="boton-icono" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button></header>
    <div class="hoja-cuerpo">${cuerpo}<p class="error-formulario" role="alert" hidden></p></div>
    <footer>${extra}<button class="boton ${peligro ? 'peligro' : 'principal'}" data-enviar>${boton}</button></footer>
  </form>`;
  document.body.append(d);
  const form = d.querySelector('form');
  const aviso = d.querySelector('.error-formulario');
  const enviar = d.querySelector('[data-enviar]');
  let ocupado = false;
  const fallo = t => { aviso.textContent = t; aviso.hidden = false; aviso.scrollIntoView({ block: 'nearest' }); };
  const cerrar = () => d.close();

  d.addEventListener('close', () => d.remove());
  d.addEventListener('cancel', e => { if (ocupado) e.preventDefault(); });
  d.addEventListener('click', e => { if (e.target.closest('[data-cerrar]') && !ocupado) cerrar(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (ocupado) return;
    aviso.hidden = true;
    const malo = form.querySelector('input:invalid, select:invalid, textarea:invalid');
    if (malo) {
      const nombre = malo.closest('label')?.querySelector('span')?.textContent;
      fallo(`${nombre ? `${nombre}: ` : ''}${malo.validationMessage}`);
      return malo.focus();
    }
    ocupado = enviar.disabled = true;
    try { await alEnviar(new FormData(form)); cerrar(); }
    catch (err) { fallo(err.message); }
    finally { ocupado = enviar.disabled = false; }
  });
  d.showModal();
  alMontar?.(form, { cerrar, fallo });
  return d;
}

export const confirmar = ({ titulo, texto, boton, peligro = true }) => new Promise(resolver => {
  hoja({ titulo, cuerpo: html`<p>${texto}</p>`, boton, peligro, alEnviar: () => resolver(true) })
    .addEventListener('close', () => resolver(false));
});
