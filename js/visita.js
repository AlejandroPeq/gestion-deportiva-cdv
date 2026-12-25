// La última conexión de cada uno (ULTIMA_CONEXION en js/config.js): al abrir la app o volver a ella se apunta la fecha en la base de
// datos, encima de la anterior. Solo si la app sabe quién es, y solo la ven los gestores, en «Móviles del equipo».
import { ULTIMA_CONEXION } from './config.js';
import { alCambiar, alLeer, apuntarVisita } from './datos.js';
import { confirmado, miPersona } from './identidad.js';

const CLAVE = 'cdv:visita'; // quién y cuándo se apuntó por última vez desde aquí
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
let espera = 0; // tras un fallo, no se insiste hasta entonces

async function apuntar() {
  const ahora = Date.now(), quien = miPersona(), ultima = leer();
  if (!ULTIMA_CONEXION.activo || document.hidden || !navigator.onLine || ahora < espera || !confirmado()) return;
  if (ultima?.quien === quien && Math.abs(ahora - ultima.cuando) < ULTIMA_CONEXION.cada * 60_000) return;
  espera = ahora + 60_000; // también evita dos a la vez
  try {
    await apuntarVisita();
    try { localStorage.setItem(CLAVE, JSON.stringify({ quien, cuando: ahora })); } catch { /* modo privado */ }
  } catch { espera = ahora + 5 * 60_000; }
}

/** Desde el arranque (js/app.js). */
export function vigilarVisitas() {
  alCambiar(apuntar);
  alLeer(apuntar);
  addEventListener('cdv:jugador', () => { espera = 0; apuntar(); });
  document.addEventListener('visibilitychange', apuntar);
  apuntar();
}
