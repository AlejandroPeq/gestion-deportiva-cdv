// El cartel del once desde Alineación: el diseñador de Club > Studio en una ventana, solo con el once que hay en la pantalla.
import { CARTEL } from './config.js';
import { hoja } from './ui.js';
import { crearDisenador, estilos, botonTexto } from './cartel/disenador.js';

/** `gente`: los convocados tal como están en la pantalla, aunque no se hayan guardado: [{ jugador, dorsal, titular, x, y }]. */
export async function abrirCartel(p, gente) {
  await estilos;
  const d = crearDisenador({ tipo: 'ONCE', partido: p, gente });
  hoja({ titulo: CARTEL.textos.boton[0], boton: botonTexto(), cuerpo: d.el, alEnviar: d.compartir }).addEventListener('close', d.cerrar);
}
