// Las imágenes de los juegos para compartir. Las de los desafíos no dicen la respuesta: quien la reciba puede jugar el mismo.
import { JUEGOS, CARTEL, MARCA, REGALOS, CLUB, CAMISETAS_ONCE } from '../config.js';
import { aliasCorto, dia, plural, trazo } from '../ui.js';
import { jugador } from '../datos.js';
import { camisetasDe, prendaDe } from '../camisetas.js';
import { nombreEquipo } from '../vistas/comunes.js';
import { pregunta, respuesta, acierto } from './reto.js';
import { liga } from './liga.js';
import { trazosDorsal } from '../ropa/dibujos.js';
import { lapiz, con, mezcla } from '../cartel/lienzo.js';
import { SILUETA } from '../wrapped/carta.js';
import { listos } from './estilos.js';
import * as K from './cara.js';
import * as E from './entrenador.js';

const { principal: AZUL, acento: ROJO, claro: BLANCO, noche: NOCHE } = JUEGOS.colores;
const TINTA = '#0a0b0e', SANS = "'Google Sans', sans-serif", X = 1080;
const cargar = src => new Promise(si => { const i = new Image(); i.onload = () => si(i); i.onerror = () => si(null); i.src = src; });

/** Con qué se dibuja: el lápiz del Studio, con la letra del juego, y un par de atajos. `alto`: el de la imagen. */
function mesa(g, alto) {
  const l = lapiz(g, X, alto), F = CARTEL.letras[JUEGOS.letra], letra = F.familia, mayuscula = F.mayuscula;
  /** Título: `n`, lo que miden las mayúsculas; `y`, su base. Se encoge si no cabe. Devuelve su ancho. */
  const rotulo = (t, x, y, n, color = BLANCO, { a = 'left', max = X - 144, opacidad = 1 } = {}) => {
    t = String(t).toLocaleUpperCase('es');
    const poner = k => { g.font = `400 ${k / mayuscula}px "${letra}", ${SANS}`; return g.measureText(t).width; };
    let w = poner(n);
    if (w > max) { n *= max / w; w = poner(n); }
    g.save(); g.globalAlpha = opacidad; g.fillStyle = color; g.textAlign = a; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); g.restore();
    return w;
  };
  const frase = (t, x, y, n, color = BLANCO, { a = 'left', max = X - 144, peso = 600 } = {}) => {
    const poner = k => { g.font = `${peso} ${k}px ${SANS}`; return g.measureText(t).width; };
    while (poner(n) > max && n > 18) n -= 2;
    g.fillStyle = color; g.textAlign = a; g.textBaseline = 'alphabetic'; g.fillText(t, x, y);
    return g.measureText(t).width;
  };
  const pastilla = (x, y, w, h, color, r = h / 2) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const signo = (n, x, y, lado, color, grosor = 2.4) => { g.save(); g.translate(x - lado / 2, y - lado / 2); g.scale(lado / 24, lado / 24); Object.assign(g, { strokeStyle: color, lineWidth: grosor, lineCap: 'round', lineJoin: 'round' }); g.stroke(new Path2D(trazo(n))); g.restore(); };
  return { ...l, rotulo, frase, pastilla, signo };
}
/** La banda en diagonal del club: azul, blanco y rojo. `x`: por dónde corta arriba. */
function banda({ trozo, H }, x, cae, colores) { let a = x; for (const [ancho, color] of colores) { const b = a + ancho; trozo([[a, 0], [b, 0], [b - cae, H], [a - cae, H]], color); a = b; } }
function pie({ g, frase, rotulo, H }, escudo, tinta, reto) {
  const y = H - 74;
  if (escudo) g.drawImage(escudo, 72, y - 62, 76 * escudo.width / escudo.height, 76);
  frase(JUEGOS.imagen.pie, 160, y - 24, 34, tinta); frase(JUEGOS.titulo, 160, y + 10, 26, tinta, { peso: 500 });
  if (reto) rotulo(reto, X - 72, y + 6, 46, tinta, { a: 'right', max: 520 });
}

// ---- ¿Quién es el jugador? ---------------------------------------------------------------------
function quien(m, p, escudo) {
  const { g, H, rotulo, frase, pastilla, luz } = m, Q = JUEGOS.quien.textos.imagen, alta = H > 1600, bien = p.fin === 'si', s = alta ? 220 : 0;
  g.fillStyle = m.lineal(0, 0, X, H, [[0, mezcla(AZUL, BLANCO, .2)], [.5, AZUL], [1, mezcla(AZUL, NOCHE, .5)]]); g.fillRect(0, 0, X, H);
  luz(820, H * .42, 760, mezcla(AZUL, BLANCO, .55), .7);
  rotulo('?', 830, H * .74, H * .66, BLANCO, { a: 'center', opacidad: .16, max: 9999 });
  // La silueta, con su interrogante
  g.save(); const e = alta ? 4.5 : 3.75; g.translate(X - 200 * e + 120, H - 212 * e - (alta ? 170 : 130)); g.scale(e, e); g.fillStyle = NOCHE; g.fill(new Path2D(SILUETA)); g.restore();
  m.trozo([[0, H - 176], [X, H - 176], [X, H], [0, H]], NOCHE); m.trozo([[0, H - 188], [X, H - 188], [X, H - 176], [0, H - 176]], ROJO);
  const t = JUEGOS.lista.quien.nombre.split(' '), corte = Math.ceil(t.length / 2);
  rotulo(t.slice(0, corte).join(' '), 72, 190 + s, 104, BLANCO, { max: 760 }); rotulo(t.slice(corte).join(' '), 72, 330 + s, 104, BLANCO, { max: 760 });
  frase(p.libre ? JUEGOS.titulo : `${JUEGOS.textos.reto} · ${dia(p.dia)}`, 74, 396 + s, 36, BLANCO, { peso: 500 });
  const y = 840 + s * 1.7;
  rotulo(p.puntos, 66, y, 300, BLANCO, { max: 560 }); frase('puntos', 74, y + 62, 46);
  p.pistas.forEach((_, i) => pastilla(74 + i * 46, y + 104, 36, 20, i < p.vistas ? BLANCO : con(BLANCO, .3)));
  frase(bien ? Q.si.replace('{n}', plural(p.vistas, 'pista')) : Q.no, 74, y + 186, 42, BLANCO, { max: 385 });
  pie(m, escudo, BLANCO, Q.reto);
}

// ---- Cara a cara -------------------------------------------------------------------------------
function cara(m, p, escudo) {
  const { g, H, rotulo, frase, pastilla, signo } = m, I = JUEGOS.cara.textos.imagen, alta = H > 1600, s = alta ? 200 : 0, n = K.aciertos(p);
  g.fillStyle = m.lineal(0, 0, X * .6, H, [[0, mezcla(AZUL, BLANCO, .22)], [.5, AZUL], [1, mezcla(AZUL, NOCHE, .55)]]); g.fillRect(0, 0, X, H);
  const cae = 460, sitio = (base, x = 72) => 900 - cae * base / H - x - 36; // lo que cabe desde `x` hasta la franja, a la altura de esa línea
  banda(m, 900, cae, [[34, BLANCO], [1200, ROJO]]);
  g.save(); g.beginPath(); g.moveTo(934, 0); g.lineTo(X + 900, 0); g.lineTo(X + 900, H); g.lineTo(934 - cae, H); g.clip(); g.fillStyle = m.lineal(0, 0, 0, H, [[0, con(NOCHE, 0)], [1, con(NOCHE, .55)]]); g.fillRect(0, 0, X, H); g.restore();
  rotulo(JUEGOS.lista.cara.nombre, 72, 190 + s, 104, BLANCO, { max: sitio(190 + s) });
  frase(p.libre ? JUEGOS.titulo : `${JUEGOS.textos.reto} · ${dia(p.dia)}`, 74, 256 + s, 36, BLANCO, { peso: 500, max: sitio(256 + s) });
  const y = 720 + s * 1.5, w = rotulo(n, 62, y, 380, BLANCO, { max: 560 });
  rotulo(`/${p.duelos.length}`, 62 + w + 18, y, 190, BLANCO, { opacidad: .75, max: sitio(y, 62 + w + 18) });
  frase(I.aciertos, 74, y + 70, 46, BLANCO, { max: sitio(y + 70) }); rotulo(K.notaDe(p), 72, y + 172, 62, BLANCO, { max: sitio(y + 172) });
  // Una casilla por duelo: acierto o fallo
  const por = Math.ceil(p.duelos.length / 2), hueco = 14, lado = Math.min(96, (426 - hueco * (por - 1)) / por), y2 = y + 222;
  p.duelos.forEach((d, i) => { const bien = p.dichos[i] === K.ganador(d), x = 72 + i % por * (lado + hueco), yy = y2 + Math.floor(i / por) * (lado + hueco);
    pastilla(x, yy, lado, lado, bien ? BLANCO : con(NOCHE, .42), lado * .26); signo(bien ? 'hecho' : 'cerrar', x + lado / 2, yy + lado / 2, lado * .56, bien ? AZUL : con(BLANCO, .8), 3); });
  pie(m, escudo, BLANCO, I.reto);
}

// ---- El entrenador eres tú -----------------------------------------------------------------------
/** `o`: su once. Con `real`, ya se sabe el del míster: los que no acertó salen apagados. */
async function entrenador(m, o, escudo) {
  const { g, H, rotulo, frase, pastilla } = m, I = JUEGOS.entrenador.textos.imagen, alta = H > 1600, ropa = camisetasDe(o.partido), once = E.colocado(o), oscuro = CAMISETAS_ONCE.oscuro.includes(ropa.jugador);
  const dibujos = new Map(await Promise.all([...new Set(once.map(x => prendaDe(x.jugador, ropa).espalda))].map(async src => [src, await cargar(src)])));
  const buenos = o.real && new Set(o.real.once), pieza = o.real ? I.coincide.replace('{n}', o.aciertos) : I.apuesta.replace('{r}', nombreEquipo(o.partido.rival));
  g.fillStyle = m.lineal(0, 0, X, H, [[0, NOCHE], [1, mezcla(AZUL, NOCHE, .72)]]); g.fillRect(0, 0, X, H);
  const cy = alta ? 470 : 288, ch = H - cy - (alta ? 330 : 176);
  g.save(); g.beginPath(); g.rect(0, 0, X, cy); g.clip(); banda(m, alta ? 590 : 620, 210, [[110, AZUL], [24, BLANCO], [900, ROJO]]); g.restore();
  // Cabecera: el título, los puntos si ya los hay y la formación
  const top = alta ? 210 : 142;
  rotulo(I.titulo[0], 72, top, 84, BLANCO, { max: 480 }); rotulo(o.real ? `${o.puntos} puntos` : nombreEquipo(o.partido.rival), 72, top + 100, 84, BLANCO, { max: 470 });
  rotulo(o.formacion, X - 72, top + 4, 74, BLANCO, { a: 'right', max: 250 });
  // El campo
  g.save(); g.beginPath(); g.roundRect(48, cy, X - 96, ch, 44); g.fillStyle = NOCHE; g.fill(); g.clip();
  for (let i = 0; i < 8; i++) { g.fillStyle = mezcla(AZUL, NOCHE, (i % 2 ? .38 : .5) + (oscuro ? .36 : 0)); g.fillRect(48, cy + ch * i / 8, X - 96, ch / 8 + 1); }
  const px = x => 48 + (X - 96) * x / 68, py = y => cy + ch * y / 88;
  g.strokeStyle = con(BLANCO, .4); g.lineWidth = 4;
  g.strokeRect(px(2), py(2), px(66) - px(2), py(86) - py(2)); g.beginPath(); g.moveTo(px(2), py(44)); g.lineTo(px(66), py(44)); g.stroke();
  g.beginPath(); g.arc(px(34), py(44), 128, 0, 6.3); g.stroke(); g.strokeRect(px(17), py(2), px(51) - px(17), py(13) - py(2)); g.strokeRect(px(17), py(75), px(51) - px(17), py(86) - py(75));
  g.restore();
  const T = alta ? 172 : 140;
  once.forEach(x => {
    const cx = 48 + (X - 96) * x.x / 100, c = cy + ch * (x.y * .94 + 1.5) / 100, prenda = prendaDe(x.jugador, ropa), img = dibujos.get(prenda.espalda);
    g.save();
    if (buenos && !buenos.has(x.id)) g.globalAlpha = .45;
    g.save(); g.shadowColor = con(NOCHE, .6); g.shadowBlur = 26; g.shadowOffsetY = 10;
    if (img) g.drawImage(img, cx - T / 2, c - T * .56, T, T);
    g.restore();
    if (x.dorsal != null) {
      const d = prenda.dorsal, { k, cifras } = trazosDorsal(x.dorsal, d);
      g.save(); g.translate(cx - T / 2, c - T * .56); g.scale(T / 200, T / 200); g.translate(0, d.y * 2); g.scale(k, k); g.fillStyle = d.color;
      cifras.forEach(z => { g.save(); g.translate(z.x0, 0); g.fill(new Path2D(z.d), 'evenodd'); g.restore(); });
      g.restore();
    }
    const nombre = aliasCorto(x.jugador); g.font = `600 31px ${SANS}`;
    const w = Math.min(208, g.measureText(nombre).width + 30);
    pastilla(cx - w / 2, c + T * .37, w, 42, NOCHE, 12); frase(nombre, cx, c + T * .37 + 32, 31, BLANCO, { a: 'center', max: w - 20 });
    if (x.capitan) { g.fillStyle = ROJO; g.beginPath(); g.arc(cx - T * .38, c - T * .34, 25, 0, 6.3); g.fill(); frase('C', cx - T * .38, c - T * .34 + 11, 31, BLANCO, { a: 'center', peso: 700 }); }
    if (buenos?.has(x.id)) { g.fillStyle = BLANCO; g.beginPath(); g.arc(cx + T * .38, c - T * .34, 25, 0, 6.3); g.fill(); m.signo('hecho', cx + T * .38, c - T * .34, 32, AZUL, 3.4); }
    g.restore();
  });
  if (alta) { frase(pieza, X / 2, H - 232, 48, BLANCO, { a: 'center' }); pie(m, escudo, BLANCO, I.reto); }
  else { const y = H - 66; if (escudo) g.drawImage(escudo, 72, y - 58, 72 * escudo.width / escudo.height, 72); frase(pieza, 156, y - 22, 36, BLANCO, { max: 570 }); frase(`${JUEGOS.imagen.pie} · ${JUEGOS.titulo}`, 156, y + 12, 26, BLANCO, { peso: 500 }); rotulo(I.reto, X - 72, y + 4, 38, BLANCO, { a: 'right', max: 260 }); }
}

// ---- Pronosticador, el reto y la clasificación ---------------------------------------------------
/** El fondo de los de la jornada: azul con la banda del club en la esquina de arriba. `cab`: el título, en dos líneas, y una línea debajo. Devuelve dónde acaba. */
function cabecera(m, titulo, debajo, puntos) {
  const { g, H, rotulo, frase } = m, alta = H > 1600, y = alta ? 300 : 170;
  g.fillStyle = m.lineal(0, 0, X * .5, H, [[0, mezcla(AZUL, BLANCO, .16)], [.45, AZUL], [1, mezcla(AZUL, NOCHE, .6)]]); g.fillRect(0, 0, X, H);
  g.save(); g.beginPath(); g.rect(0, 0, X, y + 220); g.clip(); banda(m, 840, H * .42, [[30, BLANCO], [900, ROJO]]); g.restore();
  const sitio = b => 840 - (H * .42) * b / H - 72 - 40;
  titulo.forEach((t, i) => rotulo(t, 72, y + i * 118, 98, BLANCO, { max: sitio(y + i * 118) }));
  const f = y + (titulo.length - 1) * 118 + 66;
  frase(debajo, 74, f, 38, BLANCO, { peso: 500, max: sitio(f) });
  if (puntos || puntos === 0) { rotulo(puntos, X - 72, y, 98, BLANCO, { a: 'right', max: 196 }); frase('puntos', X - 72, y + 46, 34, BLANCO, { a: 'right' }); }
  return y + 220;
}
const contra = p => `${nombreEquipo(p.rival)} · ${dia(p.fecha)}`;
const lados = (p, x) => { const l = [[CLUB.siglas, x.favor], [nombreEquipo(p.rival), x.contra]]; return p.local_visitante === 'LOCAL' ? l : l.reverse(); };
function pronostico(m, o, escudo) {
  const { g, H, rotulo, frase, pastilla, signo } = m, C = JUEGOS.pronostico, I = C.textos.imagen, alta = H > 1600, y = cabecera(m, I.titulo, contra(o.partido), o.real && o.puntos) + (alta ? 60 : 0), l = lados(o.partido, o);
  pastilla(48, y, X - 96, 330, NOCHE, 44);
  l.forEach(([n, goles], i) => { const cx = i ? X - 300 : 300; rotulo(goles, cx, y + 220, 160, BLANCO, { a: 'center' }); frase(n, cx, y + 286, 36, BLANCO, { a: 'center', max: 400 }); });
  rotulo('-', X / 2, y + 220, 160, BLANCO, { a: 'center', opacidad: .5 });
  let f = y + 330 + (alta ? 90 : 62);
  const g2 = o.goleadores.map(id => jugador(id)).filter(Boolean).map(aliasCorto);
  if (g2.length) { frase(I.marcan, 74, f, 34, BLANCO, { peso: 500 }); rotulo(g2.join(' · '), 72, f + 66, 54, BLANCO); f += alta ? 160 : 122; }
  Object.entries(C.sucesos).forEach(([k, t]) => { const dice = o.sucesos.includes(k), fue = o.real?.sucesos[k], bien = fue != null && fue === dice;
    pastilla(72, f - 36, 52, 52, dice ? BLANCO : con(NOCHE, .45), 17); signo(dice ? 'hecho' : 'cerrar', 98, f - 10, 30, dice ? AZUL : con(BLANCO, .85), 3.2);
    frase(t, 146, f + 4, 36, BLANCO, { max: 780 }); if (bien) frase(`+${liga().reglas.pronostico.suceso}`, X - 72, f + 4, 36, BLANCO, { a: 'right', peso: 700 }); f += alta ? 92 : 68; });
  pie(m, escudo, BLANCO, I.reto);
}
function reto(m, o, escudo) {
  const { g, H, rotulo, frase, pastilla, signo } = m, I = JUEGOS.reto.textos.imagen, alta = H > 1600, y = cabecera(m, I.titulo, contra(o.partido), o.real && o.puntos) + (alta ? 50 : 0), l = o.preguntas, alto = Math.min(alta ? 232 : 186, (H - 150 - y) / l.length - 14);
  l.forEach((q, i) => { const yy = y + i * (alto + 14), v = o.respuestas[i], bien = 'buenas' in q ? acierto(q, v) : null;
    pastilla(48, yy, X - 96, alto, NOCHE, 38); frase(pregunta(q), 88, yy + alto * .38, 34, con(BLANCO, .82), { peso: 500, max: X - 280 }); rotulo(respuesta(q, v), 86, yy + alto * .8, 58, BLANCO, { max: X - 280 });
    if (bien != null) { pastilla(X - 160, yy + alto / 2 - 36, 72, 72, bien ? BLANCO : ROJO, 36); signo(bien ? 'hecho' : 'cerrar', X - 124, yy + alto / 2, 42, bien ? AZUL : BLANCO, 3.2); } });
  pie(m, escudo, BLANCO, I.reto);
}
/** `o`: { filas, nombre, temporada, yo }. Los que caben, y la de quien la comparte aunque vaya más abajo. */
function clasificacion(m, o, escudo) {
  const { H, rotulo, frase, pastilla } = m, I = JUEGOS.jornada.textos.imagen, alta = H > 1600, y = cabecera(m, [I.titulo, o.nombre], o.temporada) + (alta ? 40 : -6), alto = 92, caben = Math.floor((H - 150 - y) / (alto + 10));
  const mia = o.filas.findIndex(f => f.jugador_id === o.yo), l = o.filas.slice(0, caben);
  if (mia >= caben) l[caben - 1] = o.filas[mia];
  l.forEach((f, i) => { const yy = y + i * (alto + 10), si = f.jugador_id === o.yo, tinta = si ? TINTA : BLANCO;
    pastilla(48, yy, X - 96, alto, si ? BLANCO : f.puesto === 1 ? ROJO : NOCHE, 30); rotulo(f.puesto, 122, yy + 66, 44, tinta, { a: 'center', max: 80 });
    frase(aliasCorto(jugador(f.jugador_id)), 190, yy + 60, 42, tinta, { max: 560 }); rotulo(f.puntos, X - 88, yy + 68, 48, tinta, { a: 'right' }); });
  pie(m, escudo, BLANCO, mia >= 0 && I.reto);
}

const DIBUJOS = { quien, cara, entrenador, pronostico, reto, clasificacion };
/** La imagen de una partida acabada, en un formato de CARTEL.formatos. Devuelve un File. */
export async function crearImagen(clave, partida, formato) {
  const [, w, h] = CARTEL.formatos[formato];
  await Promise.all([listos, document.fonts.load(`600 40px ${SANS}`, 'Aá1')]);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  g.scale(w / X, w / X);
  await DIBUJOS[clave](mesa(g, h * X / w), partida, await cargar(MARCA.logo ?? REGALOS.escudo.imagen));
  const blob = await new Promise(si => c.toBlob(si, 'image/jpeg', CARTEL.calidad));
  if (!blob) throw new Error('sin imagen');
  return new File([blob], `${JUEGOS.titulo} - ${JUEGOS.lista[clave]?.nombre ?? JUEGOS.jornada.clasificacion}.jpg`.replace(/[\\/:*?"<>|¿]/g, ''), { type: 'image/jpeg' });
}
