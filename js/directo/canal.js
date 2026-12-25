// Canales de Supabase Realtime que solo están abiertos mientras hacen falta: el del partido en directo (js/directo.js) y el de quién lo
// está viendo (viendo.js). Los dos van por la misma conexión; al cerrarse el último, se corta y no gasta batería.
import { conexion } from '../datos.js';

const abiertos = new Set();
const ESPERA = 15_000; // tras un fallo, lo que se tarda en volver a probar

/**
 * Prepara un canal y devuelve ajustar(), que lo deja como debe estar. Se puede llamar cuantas veces haga falta: va de una en una.
 *   cual()                 null si no tiene que estar abierto; si no, un texto. Si cambia el texto, se cierra y se abre otro
 *   abrir(cliente, cual)   lo crea, se suscribe y lo devuelve
 *   cerrar()               opcional: lo que haya que olvidar al cerrarlo
 */
export function canal({ cual, abrir, cerrar }) {
  let actual = null, como = null, trabajando = false, otraVez = false, hasta = 0;
  async function quitar() {
    const c = actual, cliente = await conexion();
    actual = como = null;
    abiertos.delete(c);
    cerrar?.();
    await cliente.removeChannel(c); // avisa de la salida en el acto; se espera para poder volver a abrir el mismo
    if (!abiertos.size) await cliente.realtime.disconnect();
  }
  async function poner(quien) {
    const cliente = await conexion();
    if (cual() !== quien) return; // ha cambiado mientras cargaba la librería
    como = quien;
    abiertos.add(actual = abrir(cliente, quien));
  }
  return async function ajustar() {
    if (trabajando) { otraVez = true; return; }
    if (cual() === como || Date.now() < hasta) return;
    trabajando = true;
    try {
      do {
        otraVez = false;
        const quien = cual();
        if (actual && quien !== como) await quitar();
        if (!actual && quien !== null) await poner(quien);
      } while (otraVez);
    } catch (e) { hasta = Date.now() + ESPERA; console.warn(`Directo: ${e.message}`); } // sin red, la app sigue igual
    finally { trabajando = false; }
  };
}
