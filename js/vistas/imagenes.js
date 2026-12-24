// Club > Studio: el diseñador de imágenes para redes sociales. Solo para gestores (js/cartel/disenador.js).
import { estado } from '../datos.js';
import { CARTEL } from '../config.js';
import { html, vacio } from '../ui.js';
import { pestanasClub } from '../ropa/calculos.js';
import { crearDisenador, estilos } from '../cartel/disenador.js';

await estilos;

let mesa = null, caja = null; // siguen en pie al repintar: no se pierde lo que se está haciendo
const soltar = () => { mesa?.cerrar(); mesa = caja = null; };

export default {
  seccion: 'cuotas',
  titulo: () => CARTEL.textos.pestana,
  pestanas: pestanasClub,
  acciones: {},
  desmontar: soltar,
  pintar() {
    if (!estado.esEditor || !CARTEL.activo) { soltar(); return html`<header class="titulo-vista"><h1>${CARTEL.textos.pestana}</h1></header>${vacio('Solo para gestores', 'Entra con tu cuenta de gestor para crear imágenes del equipo.')}`; }
    if (mesa) mesa.alDia();
    else {
      mesa = crearDisenador();
      caja = document.createElement('div');
      caja.innerHTML = html`<header class="titulo-vista"><h1>${CARTEL.textos.pestana}</h1></header>`;
      caja.append(mesa.el);
    }
    return caja;
  },
};
