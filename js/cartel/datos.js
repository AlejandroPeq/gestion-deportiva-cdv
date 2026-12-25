// Lo que lleva cada imagen para redes: de qué partidos se puede hacer, quién sale y sus textos.
// No dibuja nada (js/cartel/disenos.js) ni guarda nada en la base de datos.
import { estado } from '../datos.js';
import { CARTEL, CLUB } from '../config.js';
import { esMenor, esPortero, porFecha, porPuesto, sinHora, partidosTemporada, participacionesDe, proximo, dorsales, resultado } from '../calculos.js';
import { alias, aliasCorto, aFecha, dia, hora, diaISO } from '../ui.js';
import { nombreEquipo, etiquetaPartido, destino, lugar, capitalizar } from '../vistas/comunes.js';
import { fotoLimpia } from '../recortes.js';
import { cargar, color, colocaciones, lleva, logosDe, escenaDe } from './disenos.js';
import { figura, buscar, localizar } from './figuras.js';
import { tenir } from './tinta.js';

const fCorta = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const fMes = new Intl.DateTimeFormat('es-ES', { month: 'long' });
const fLarga = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

// ---- Partidos -----------------------------------------------------------------------------
/** Ya ha empezado. Uno adjudicado antes de su día no cuenta: no se ha jugado. */
const empezado = p => p.estado !== 'APLAZADO' && aFecha(p.fecha) <= Date.now() && (p.estado === 'JUGADO' || !sinHora(p));
const titulares = p => participacionesDe(estado, p.id).filter(x => x.titular);
/** Los que acaban de jugarse sin resultado todavía también valen: se escribe en la pantalla. */
const VALEN = {
  todos: () => true,
  porJugar: p => p.estado === 'PROGRAMADO' && !empezado(p),
  jugados: empezado,
  ganados: p => (p.estado === 'JUGADO' ? resultado(p) === 'V' : empezado(p)),
  conOnce: p => titulares(p).length === 11,
  conLista: p => participacionesDe(estado, p.id).length > 0,
};
export const partidosDe = tipo => partidosTemporada(estado).filter(VALEN[CARTEL.tipos[tipo].partidos] ?? VALEN.todos);
/** El que se propone: el siguiente si vale y, si no, el último. */
export function partidoInicial(tipo) {
  const ps = partidosDe(tipo), p = proximo(partidosTemporada(estado));
  return ps.find(x => x.id === p?.id) ?? ps.findLast(empezado) ?? ps[0];
}
export const nombrePartido = p => [p.jornada ? `J${p.jornada}` : null, nombreEquipo(p.rival), dia(p.fecha), p.estado === 'JUGADO' && marcadorDe(p).join('-')].filter(Boolean).join(' · ');
const marcadorDe = p => (p.local_visitante === 'LOCAL' ? [p.goles_favor, p.goles_contra] : [p.goles_contra, p.goles_favor]);
export const porEmpezar = p => !empezado(p);

// ---- Gente --------------------------------------------------------------------------------
export { esMenor };
/** Los convocados de un partido, por puestos: [{ jugador, dorsal, titular, x, y, minutos, goles, asistencias }]. */
export function genteDe(p) {
  const dorsal = dorsales(estado);
  return participacionesDe(estado, p.id).map(x => ({ x, jugador: estado.jugadores.find(j => j.id === x.jugador_id) })).filter(x => x.jugador)
    .map(({ x, jugador }) => ({ jugador, dorsal: x.dorsal ?? dorsal(jugador), titular: x.titular, x: x.pos_x, y: x.pos_y, minutos: x.minutos, goles: x.goles, asistencias: x.asistencias }));
}
const enOrden = gente => [...gente].sort((a, b) => porPuesto({ ...a, pos_x: a.x, pos_y: a.y }, { ...b, pos_x: b.x, pos_y: b.y }));
/** El capitán: el elegido en Alineación, el del partido o, si aún no lo hay, el último que lo fue y está en el once. */
export function capitanDe(p, once) {
  const elegido = once.find(x => x.capitan);
  if (elegido) return elegido.jugador.id;
  const dentro = new Set(once.map(x => x.jugador.id)), fecha = new Map(estado.partidos.map(x => [x.id, x]));
  const capitanes = estado.participaciones.filter(x => x.capitan && dentro.has(x.jugador_id) && fecha.has(x.partido_id));
  return (capitanes.find(x => x.partido_id === p.id) ?? capitanes.sort((a, b) => porFecha(fecha.get(b.partido_id), fecha.get(a.partido_id)))[0])?.jugador_id ?? '';
}
/** A quién se propone, de entrada: quien más hizo en el partido y el capitán, y luego los demás. Nunca un menor. */
export function propuesta(gente, capitan, conMeritos, cuantos) {
  const mayores = gente.filter(x => x.jugador.foto_url && !esMenor(x.jugador)), meritos = x => (conMeritos ? (x.goles ?? 0) * 3 + (x.asistencias ?? 0) * 2 : 0);
  const peso = x => meritos(x) * 10 + (x.jugador.id === capitan ? 5 : 0) + (x.titular ? 1 : 0);
  return [...mayores].sort((a, b) => peso(b) - peso(a)).slice(0, cuantos).map(x => x.jugador.id);
}
export const goleadoresDe = gente => gente.filter(x => x.goles > 0).sort((a, b) => b.goles - a.goles).map(x => aliasCorto(x.jugador) + (x.goles > 1 ? ` ×${x.goles}` : '')).join(', ');

// ---- Todo junto ---------------------------------------------------------------------------
/** La foto de un jugador para el lienzo, sin fondo si se le ha podido quitar. */
async function retrato(j) {
  if (!j?.foto_url) return null;
  try {
    const f = await fotoLimpia(j.foto_url), img = await cargar(f.src);
    return img && { img, recortada: f.recortada };
  } catch { return null; } // sin conexión: sale sin ella
}
/** La foto que hace de fondo, en las plantillas que tienen sitio para ella (la pieza `escena`). */
const esEscena = (f, pl) => !!f.fondo && !!escenaDe(pl);
/** Qué foto va en cada sitio: [[foto, sitio]…]. Un sitio con `repite` vuelve a usar una de ellas, y no se mueve con los mandos. */
function reparto(a, pl) {
  if (!pl.grupos) return a.fotos.map(f => [f, null]);
  // Con `profundo`, la primera foto llena el fondo y su persona se separa, para que el título quede entre medias.
  if (pl.profundo && a.fotos[0]?.de !== 'jugador' && a.fotos.length) { const f = a.fotos[0]; return [[f, { escena: true, efecto: escenaDe(pl).efecto }], !f.fondo && !f.entera && [f, { sobre: true, efecto: pl.efecto }]].filter(Boolean); }
  const figuras = a.fotos.filter(f => !esEscena(f, pl)), cs = colocaciones(pl, figuras.length), sitios = cs[a.colocacion % cs.length] ?? [];
  return [...a.fotos.filter(f => esEscena(f, pl)).slice(0, 1).map(f => [f, { escena: true, efecto: escenaDe(pl).efecto }]),
    ...sitios.map((s, i) => (i < figuras.length ? [figuras[i], s] : figuras[s.repite] && [{ ...figuras[s.repite], zoom: 1, x: 0, y: 0, copia: i }, s])).filter(Boolean)];
}
/** Un grupo de gente recortado junto es más ancho que alto, y una foto entera se trata igual: va solo, en el sitio `grupo` de la plantilla, sin copias detrás. */
const esGrupo = f => (!!f.funde || (f.recortada && f.suelta && (f.grupo || f.img.width > f.img.height * 1.1)));
function delGrupo(fotos, pl) {
  const suyas = fotos.filter(f => !f.sitio?.escena && f.sitio?.repite == null);
  if (!pl.grupo || suyas.length !== 1 || !esGrupo(suyas[0])) return fotos;
  return fotos.filter(f => f === suyas[0] || f.sitio?.escena || f.sitio?.tira).map(f => (f === suyas[0] && !f.sitio?.sobre ? { ...f, sitio: { x: .5, y: .98, h: 1, w: 1.04, ...pl.grupo, ...(f.funde && { h: CARTEL.funde.alto }) } } : f));
}
/** Una de las fotos elegidas, con el recorte, el efecto y el sitio que le tocan en esa plantilla. */
async function retocar([f, sitio], a, pl, lado) {
  const suya = f.de === 'jugador' ? await retrato(estado.jugadores.find(j => j.id === f.id)) : { img: f.img ?? await cargar(f.url) };
  if (!suya?.img) return null;
  const mueve = { zoom: f.zoom, x: f.x, y: f.y }, base = { ...suya, sitio, grupo: !!f.grupo, ...mueve, clave: f.copia ? `${f.clave}+${f.copia}` : f.clave };
  if (pl.grupos && !sitio) return null;
  if (sitio?.sobre && !f.punto) { const s = await buscar(suya.img, f.clave).catch(() => ({ nadie: true })); if (s.nadie || (!s.grupo && s.cuantos > 4) || s.caja[2] * s.caja[3] < .03) return null; } // una grada llena: solo de fondo
  const efecto = (sitio?.repite != null && sitio.efecto) || a.efecto || sitio?.efecto || pl.efecto || 'natural', conFondo = sitio?.sobre ? false : (sitio?.tira && sitio.repite == null) || sitio?.escena || (f.entera || (f.fondo ?? !pl.grupos)), recorta = f.de === 'jugador' && suya.recortada ? 'ya' : f.de === 'jugador' || !conFondo;
  if (pl.grupos && conFondo && f.de !== 'jugador' && !sitio?.escena && !sitio?.tira && sitio?.repite == null) return fundida(f, base, a.efecto || (efecto === 'color' ? CARTEL.funde.efecto : efecto), lado);
  // En una plantilla de una sola foto, sin efecto ni recorte, vale tal cual.
  if (!pl.grupos && efecto === 'natural' && recorta !== true) return { ...base, recortada: !!suya.recortada };
  try {
    const r = await figura({ img: suya.img, clave: f.clave, recorta, uno: recorta === true && f.de !== 'jugador' && !f.todos ? { punto: f.punto, trazos: f.trazos } : null, efecto, deshace: sitio && !sitio.tira && !sitio.escena && !sitio.sobre ? sitio.deshace ?? pl.deshace ?? .1 : 0, entera: !pl.grupos && f.de === 'jugador', lado }, color);
    return { ...base, ...r, suelta: f.de !== 'jugador', sinColor: !!CARTEL.efectos[efecto]?.tonos, falla: recorta === true && !r.recortada };
  } catch (e) { console.error(e); return { ...base, recortada: !!suya.recortada, falla: recorta === true }; } // un móvil que no puede: sale como está
}
/** Una foto que va entera: con su efecto y sabiendo dónde está la gente, para dejarla en su sitio y deshacer lo de alrededor (js/cartel/piezas.js). */
async function fundida(f, base, efecto, lado) {
  const s = await localizar(base.img, f.clave).catch(e => { console.error(e); return { nadie: true }; }), funde = s.nadie ? [.06, .12, .88, .8] : s.caja;
  const r = await figura({ img: base.img, clave: f.clave, recorta: false, efecto, lado }, color).catch(e => { console.error(e); return {}; });
  return { ...base, ...r, recortada: false, suelta: true, funde, grupo: !!(f.grupo || s.grupo) };
}
/** El escudo del rival como se haya pedido: en grises o en un solo color. */
const escudos = new Map();
function escudoEn(img, modo, tinta) {
  if (!img || modo === 'color') return img;
  const clave = `${img.src}|${modo}|${tinta}`;
  if (!escudos.has(clave)) {
    const l = document.createElement('canvas');
    l.width = img.naturalWidth || img.width; l.height = img.naturalHeight || img.height;
    const g = l.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, l.width, l.height);
    if (modo === 'gris') tenir(d.data, ['#0b0d12', '#8d9096', '#ffffff']);
    else if (modo === 'liso') { g.globalCompositeOperation = 'source-in'; g.fillStyle = tinta; g.fillRect(0, 0, l.width, l.height); escudos.set(clave, l); return l; }
    else { // un solo color: lo claro se queda y lo oscuro se vacía, para que se siga leyendo el dibujo
      const c = [1, 3, 5].map(i => parseInt(tinta.slice(i, i + 2), 16)), clara = tinta > '#8', q = d.data;
      for (let p = 0; p < q.length; p += 4) { const v = (q[p] * .3 + q[p + 1] * .59 + q[p + 2] * .11) / 255, t = clara ? v : 1 - v; q[p + 3] *= Math.min(1, .16 + Math.pow(t, 1.4) * 1.05); q[p] = c[0]; q[p + 1] = c[1]; q[p + 2] = c[2]; }
    }
    g.putImageData(d, 0, 0);
    escudos.set(clave, l);
  }
  return escudos.get(clave);
}
/** Qué datos tiene de verdad el partido: solo esos se ofrecen. */
export function hayDatos(a, p, gente) {
  return {
    resultado: true, goleadores: !!a.goleadores.trim() || gente.some(x => x.goles > 0) || a.tipo === 'RESULTADO' || a.tipo === 'VICTORIA', escudos: true, dorsales: gente.some(x => x.dorsal != null), capitan: gente.some(x => x.titular),
    suplentes: gente.some(x => !x.titular), competicion: true, fecha: true, hora: !sinHora(p), campo: true, cifras: cifrasDe(gente.find(x => x.jugador.id === a.jugador)).length > 0,
  };
}
const cifrasDe = x => (x ? [[x.goles, x.goles === 1 ? 'gol' : 'goles'], [x.asistencias, x.asistencias === 1 ? 'asistencia' : 'asistencias'], [x.minutos, 'minutos']].filter(([n]) => n > 0) : []);

/** Los datos de la imagen, con sus fotos y escudos ya cargados. `a`: los ajustes de la pantalla (js/cartel/disenador.js); `pl`: la plantilla; `lado`: lo que miden sus fotos, si basta con menos detalle. */
export async function reunir(a, p, gente, pl, lado) {
  const pon = k => a.datos[k];
  const ficha = conFoto => async x => ({ id: x.jugador.id, nombre: aliasCorto(x.jugador), dorsal: x.dorsal, portero: esPortero(x.jugador), capitan: pon('capitan') && x.jugador.id === a.capitan, x: Number(x.x ?? 50), y: Number(x.y ?? 50), foto: conFoto ? await retrato(x.jugador) : null });
  const orden = enOrden(gente), once = orden.filter(x => x.titular);
  const logos = Object.fromEntries(await Promise.all(logosDe(pl).filter(k => a.logos?.[k] ?? CARTEL.logos[k].sale).map(async k => [k, await cargar(CARTEL.logos[k].imagen)])));
  const [onceListo, convocados, fotos, escudo, blanco, suyo, camiseta, portero] = await Promise.all([
    a.tipo === 'ONCE' ? Promise.all(once.map(ficha(true))) : [], a.tipo === 'CONVOCATORIA' ? Promise.all([...gente].sort(porPuesto).map(ficha(false))) : [],
    pl.grupos || lleva(pl, 'foto') ? Promise.all(reparto(a, pl).map(x => retocar(x, a, pl, lado))).then(fs => delGrupo(fs.filter(Boolean), pl)) : [],
    ...[CARTEL.escudo, CARTEL.blanco, CARTEL.rivales[p.rffm_rival], CARTEL.camisetas.jugador, CARTEL.camisetas.portero].map(cargar),
  ]);
  const suya = gente.find(x => x.jugador.id === a.jugador), quien = estado.jugadores.find(j => j.id === a.jugador), sitio = destino(p).nombre || capitalizar(lugar(p));
  const club = CLUB.medio, rival = nombreEquipo(p.rival), casa = p.local_visitante === 'LOCAL', goles = a.marcador.every(n => n !== '') && a.marcador.map(String);
  const foto = !pl.grupos && fotos[0], dePie = fotos.some(f => f.entero) && !(pon('resultado') && goles), delante = fotos.find(f => !f.sitio?.escena && !f.sitio?.tira), plano = a.escudoRival === 'plano', tinta = CARTEL.colores[pl.claro ? 'noche' : 'claro'];
  return {
    titulo: a.titulo.split('\n').map(t => t.trim().split(/\s+/).filter(Boolean)).filter(t => t.length), titular: a.titulo.replace(/\s+/g, ' ').trim(), frase: a.frase.trim(), versus: CARTEL.textos.versus,
    siglas: CLUB.siglas, equipo: CLUB.equipo, nombreA: CLUB.nombre.split(' ').slice(0, -1).join(' '), nombreB: CLUB.nombre.split(' ').at(-1), logos, enUno: (i, tinta) => escudoEn(i, 'plano', tinta),
    club, rival, casa, local: casa ? club : rival, visitante: casa ? rival : club,
    competicion: pon('competicion') ? etiquetaPartido(p) : '', fecha: pon('fecha') ? fLarga.format(aFecha(p.fecha)).replace(',', '') : '', dia: pon('fecha') ? fCorta.format(aFecha(p.fecha)).replace('.', '') : '', diaN: pon('fecha') ? String(aFecha(p.fecha).getDate()) : '', mes: pon('fecha') ? fMes.format(aFecha(p.fecha)) : '', hora: pon('hora') && !sinHora(p) ? hora(p.fecha) : '', campo: pon('campo') ? sitio : '',
    // Los goles se escriben como en el marcador, el de casa primero; dentro van el nuestro y el suyo.
    resultado: pon('resultado') && goles ? (casa ? goles : [...goles].reverse()) : null, marcador: pon('resultado') && goles ? goles.join('-') : '', goleadores: pon('goleadores') ? a.goleadores.split(',').map(t => t.trim()).filter(Boolean) : [],
    escudos: !!pon('escudos'), dorsales: !!pon('dorsales'), once: onceListo, convocados, suplentes: pon('suplentes') ? orden.filter(x => !x.titular).map(x => aliasCorto(x.jugador)) : [],
    jugador: quien ? aliasCorto(quien) : '', dorsal: pon('dorsales') && suya?.dorsal != null ? String(suya.dorsal) : '', cifras: pon('cifras') ? cifrasDe(suya).map(([n, t]) => [String(n), t]) : [],
    foto: foto ? { ...foto, figura: foto.recortada || a.fotos[0].de === 'jugador' } : null, escena: !!foto && !foto.recortada && a.fotos[0].de !== 'jugador', fotos, figuras: fotos.some(f => !f.sitio?.escena), grupo: !!pl.grupo && fotos.some(esGrupo), fondo: fotos.some(f => f.sitio?.escena), pie: !dePie, izquierda: dePie && delante?.sitio?.x > .5, derecha: dePie && !(delante?.sitio?.x > .5), // dónde queda sitio para los textos, si la figura llega hasta abajo
   
    img: { escudo: plano ? escudoEn(blanco, 'liso', tinta) : escudo, blanco, rival: escudoEn(suyo, a.escudoRival, tinta), camiseta, portero }, rivalEnLetra: a.escudoRival === 'sin',
  };
}
/** De quién puede ser la foto: en el del jugador del partido, de quien jugó; en los demás, de cualquiera que la tenga. */
export function gentePortada(a, gente) {
  if (a.tipo === 'JUGADOR') return enOrden(gente).map(x => x.jugador);
  return estado.jugadores.filter(j => j.activo && j.foto_url);
}
export const marcadorInicial = p => (p.estado === 'JUGADO' && p.goles_favor != null ? marcadorDe(p).map(String) : ['', '']);
export const nombreFichero = (a, p) => `${a.titulo.replace(/\s+/g, ' ').trim() || CARTEL.tipos[a.tipo].nombre} ${CLUB.siglas} - ${nombreEquipo(p.rival)} ${diaISO(aFecha(p.fecha))}`.normalize('NFD').replace(/[\u0300-\u036f\\/:*?"<>|]/g, '');
export const textoAlternativo = (a, p) => `${CARTEL.tipos[a.tipo].nombre}: ${CLUB.medio} y ${nombreEquipo(p.rival)}${a.fotos.filter(f => f.de === 'jugador').map((f, i) => `${i ? ' y ' : ', con '}${alias(estado.jugadores.find(j => j.id === f.id))}`).join('')}`;
