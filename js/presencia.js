// Quién tiene la app abierta ahora: el halo de su avatar, en todas las pantallas. Se ajusta en PRESENCIA de js/config.js.
//
// Cada móvil identificado se apunta en un canal de Supabase Realtime (Presence) mientras tiene la app delante. No se guarda
// nada en la base de datos: al cerrarla o dejarla en segundo plano, se borra solo.
//
// El halo no se pinta avatar a avatar. Todos llevan data-quien (js/ui.js) y aquí se escribe una sola regla de estilo con los
// que están dentro, así que cambia sin repintar la pantalla y vale también para los avatares que salgan después.
//
// OJO: el canal es público y lo que dice un móvil se puede falsear. Es solo un adorno: no sirve para dar permisos, ni debe
// llevar nada más que de quién se trata.
import { PRESENCIA } from './config.js';
import { estado, alCambiar, conexion } from './datos.js';
import { miPersona, confirmado } from './identidad.js';
import { claveDe } from './ui.js';

const estilo = document.createElement('style');
const conectados = []; // lo que usa la misma conexión: conConexion()
const dentro = new Map(); // quién -> hasta cuándo se le ve dentro; Infinity mientras siga conectado
let reloj = 0, lista = false, listaAntes = false; // lista: ya se sabe quién está
/** Ids de quienes tienen la app abierta, solo gente del equipo. Al cambiar se lanza en window el evento 'cdv:dentro'. */
export const quienesDentro = () => [...estado.jugadores, ...estado.cuerpo_tecnico].map(claveDe).filter(id => dentro.has(id));
export const presenciaLista = () => lista;
/** Para usar la misma conexión (js/activos.js): { abrir(cliente, quien), cerrar() }. Hay una sola por móvil. */
export const conConexion = c => conectados.push(c);

/** Escribe la regla con los que están dentro. Solo gente del equipo, venga lo que venga por el canal. */
function pintar() {
  const ahora = Date.now();
  dentro.forEach((hasta, id) => { if (hasta <= ahora) dentro.delete(id); });
  const quienes = quienesDentro();
  const regla = quienes.length ? `:is(${quienes.map(id => `[data-quien="${CSS.escape(id)}"]`).join(',')}) { --halo: ${PRESENCIA.color}; }` : '';
  const cambia = estilo.textContent !== regla;
  if (cambia) estilo.textContent = regla;
  if (cambia || lista !== listaAntes) { listaAntes = lista; dispatchEvent(new Event('cdv:dentro')); }
  clearTimeout(reloj);
  const siguiente = Math.min(...dentro.values());
  if (siguiente < Infinity) reloj = setTimeout(pintar, siguiente - ahora + 50);
}

/** Los conectados ahora. Quien se acaba de ir conserva el halo un momento: puede haber mirado otra app y volver. */
function poner(ids) {
  const hasta = Date.now() + PRESENCIA.margen * 1000;
  dentro.forEach((h, id) => { if (h === Infinity && !ids.includes(id)) dentro.set(id, hasta); });
  ids.forEach(id => dentro.set(id, Infinity));
  pintar();
}

// ---- El canal ---------------------------------------------------------------------------
let canal = null, como = null; // abierto, y a nombre de quién ('' si solo mira)
let trabajando = false, otraVez = false;

/** A nombre de quién hay que estar en el canal: su id, '' para mirar sin salir, o null para no estar. */
function debe() {
  if (document.hidden || !estado.cargado) return null;
  // Solo sale con su nombre cuando el servidor confirma que es suyo: este móvil puede recordar uno que ya se ha liberado.
  if (miPersona()) return confirmado() ? miPersona() : null;
  return (estado.esEditor || PRESENCIA.ven === 'TODOS' ? '' : null);
}

async function cerrar() {
  const c = canal, tiempoReal = (await conexion()).realtime;
  canal = como = null;
  lista = false;
  conectados.forEach(x => x.cerrar());
  c.unsubscribe().catch(() => {}); // el aviso de salida se manda ya; no se espera la respuesta
  c.teardown();
  await tiempoReal.disconnect(); // sin conexión abierta no se gasta batería
  poner([]);
}

async function abrir(quien) {
  const cliente = await conexion();
  if (debe() !== quien) return; // ha cambiado mientras cargaba la librería
  const c = cliente.channel(PRESENCIA.canal, { config: { presence: { enabled: true, ...(quien && { key: quien }) } } });
  canal = c;
  como = quien;
  c.on('presence', { event: 'sync' }, () => { if (c === canal) { lista = true; poner(Object.keys(c.presenceState())); } });
  // Si se corta la red, la librería vuelve a entrar sola y pasa otra vez por SUBSCRIBED.
  c.subscribe(situacion => {
    if (c !== canal) return;
    if (situacion !== 'SUBSCRIBED') { lista = false; poner([]); }
    else if (quien) c.track({}).catch(() => {});
  });
  conectados.forEach(x => x.abrir(cliente, quien));
}

/** Deja la conexión como debe estar. Se puede llamar cuantas veces haga falta: va de una en una. */
async function ajustar() {
  if (trabajando) { otraVez = true; return; }
  trabajando = true;
  try {
    do {
      otraVez = false;
      const quien = debe();
      if (canal && quien !== como) await cerrar();
      if (!canal && quien !== null) await abrir(quien);
    } while (otraVez);
  } catch (e) { console.warn(`Presencia: ${e.message}`); } // sin red no hay halos, y la app sigue igual
  finally { trabajando = false; }
}

/** Empieza a enseñar quién está. La llama js/app.js una vez, con la app ya en pantalla. */
export function vigilarPresencia() {
  if (!PRESENCIA.activo) return;
  document.head.append(estilo);
  alCambiar(() => { pintar(); ajustar(); }); // han llegado los datos, o entra o sale un gestor
  for (const cuando of ['cdv:jugador', 'online', 'pageshow']) addEventListener(cuando, ajustar);
  document.addEventListener('visibilitychange', ajustar);
  ajustar();
}
