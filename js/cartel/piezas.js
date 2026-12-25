// Las piezas con las que se montan las plantillas de resources/carteles/: título, marcador, lista, campo, foto…
// Cada una recibe el lápiz (js/cartel/lienzo.js), los datos (js/cartel/datos.js), su capa del fichero, el hueco
// { x, y, w, h } y las herramientas de la plantilla. Dibuja desde `y` hacia abajo y devuelve el alto que ocupa: con 0,
// la pila se salta también su separación. Qué admite cada una está en resources/carteles/LEEME.md.
import { CARTEL } from '../config.js';
import { tenir } from './tinta.js';

const T = CARTEL.textos;
/** 'Jornada {jornada}' con sus datos. Si falta alguno, nada. */
function rellenar(t, d) {
  let falta = false;
  const r = t.replace(/\{(\w+)\}/g, (_, k) => { if (!d[k]) falta = true; return d[k] ?? ''; });
  return falta ? '' : r;
}
const colores = (c, cx, si) => (c.colores ?? [c.color ?? si]).map(cx.color);
/** El brazalete: un círculo con la C. */
function capitan(l, x, y, r, fondo, letra) {
  l.g.beginPath(); l.g.arc(x, y, r, 0, 7); l.g.fillStyle = fondo; l.g.fill();
  l.texto(T.capitan, x, y + r * .5, { alto: r, color: letra, a: 'center' });
}
const desde = (h, a) => (a === 'center' ? h.x + h.w / 2 : a === 'right' ? h.x + h.w : h.x);
/** Los dos equipos: el de casa, primero. */
const pareja = d => (d.casa ? ['club', 'rival'] : ['rival', 'club']);
/** Un escudo o, si el del rival no va, su nombre en el mismo hueco. `ancho`: el del hueco, si no es cuadrado. */
function ponerEscudo(l, d, k, x, y, lado, c, cx, ancho = lado) {
  if (k === 'club' || !d.rivalEnLetra) return l.escudo(k === 'club' ? d.img.escudo : d.img.rival, d[k], x + (ancho - lado) / 2, y, lado, cx.color(c.dibujo ?? 'claro'), cx.color(c.letras ?? 'noche'));
  // Una palabra por renglón; las cortas («B», «CF») no se quedan solas.
  const filas = d.rival.split(/\s+/).reduce((fs, t) => { if (fs.length && (t.length < 4 || fs.at(-1).length < 4 || fs.length > 2)) fs[fs.length - 1] += ` ${t}`; else fs.push(t); return fs; }, []);
  const w = Math.max(...filas.map(t => l.texto(t, -9999, -9999, { alto: 100 })[0])), alto = Math.min(ancho / w * 100, lado / (filas.length * 1.4), lado * .36), todo = alto * (filas.length * 1.4 - .4);
  filas.forEach((t, i) => l.texto(t, x + ancho / 2, y + (lado - todo) / 2 + alto * (1 + i * 1.4), { alto, a: 'center', color: cx.color(c.color ?? 'claro') }));
}
/** Lo que mide el hueco de cada escudo: el nombre necesita más ancho. */
const anchoEscudo = (d, k, lado) => (k === 'rival' && d.rivalEnLetra ? lado * 1.95 : lado);
/** Una capa de tinta: la imagen entera de un color (`tinta`) o con sus luces en varios (`tonos`). Se guardan las últimas. */
const tintas = new Map();
function tintar(img, src, { tinta, tonos }, cx) {
  const clave = `${src}|${tinta ?? tonos}`;
  if (!tintas.has(clave)) {
    if (tintas.size > 10) { const [k, v] = tintas.entries().next().value; v.width = 0; tintas.delete(k); }
    const l = Object.assign(document.createElement('canvas'), { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height }), k = l.getContext('2d');
    k.drawImage(img, 0, 0);
    if (tonos) { const d = k.getImageData(0, 0, l.width, l.height); tenir(d.data, tonos.map(cx.color)); k.putImageData(d, 0, 0); }
    else { k.globalCompositeOperation = 'source-in'; k.fillStyle = cx.color(tinta); k.fillRect(0, 0, l.width, l.height); }
    tintas.set(clave, l);
  }
  return tintas.get(clave);
}
/** Letra con cuerpo: `metal`, con brillos y filo; `gasta`, desgastada con una textura. `escribe(lápiz, color)`. */
function letraConCuerpo(l, c, cx, { x, y, w, h }, escribe) {
  const M = 40, tex = c.gasta && cx.p.fondos.get(c.gasta);
  l.aparte(x - M, y - M, w + M * 2, h + M * 2, (k, g, W, H) => {
    g.translate(M - x, M - y);
    escribe(k);
    if (c.ventana) { // las letras, como una ventana a otras capas
      const otro = Object.assign(document.createElement('canvas'), { width: g.canvas.width, height: g.canvas.height }), q = otro.getContext('2d'), R = g.canvas.width / W;
      q.scale(R, R); q.translate(M - x, M - y);
      c.ventana.forEach(v => cx.pieza(cx.lapiz(q), v));
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.drawImage(otro, 0, 0); g.restore();
      otro.width = 0;
    }
    g.translate(x - M, y - M);
    if (c.metal) {
      const tono = cx.color(c.metal === true ? 'claro' : c.metal), sombra = cx.color('principal+noche.62');
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = l.lineal(0, M, 0, M + h, [[0, tono], [.3, cx.color('claro+noche.08')], [.5, cx.color('claro+principal.34')], [.53, tono], [.72, cx.color('claro+principal.2')], [1, cx.color('claro+noche.42')]]);
      g.fillRect(0, 0, W, H);
      // El filo: luz por arriba y a la izquierda, sombra por abajo.
      const copia = Object.assign(document.createElement('canvas'), { width: g.canvas.width, height: g.canvas.height }), q = copia.getContext('2d'), R = g.canvas.width / W;
      for (const [dx, dy, color, op] of [[2.6, 3.2, '#ffffff', .95], [-2.4, -3.4, sombra, .6]]) {
        q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.drawImage(g.canvas, 0, 0);
        q.globalCompositeOperation = 'destination-out'; q.drawImage(g.canvas, dx * R, dy * R);
        q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, copia.width, copia.height);
        g.globalAlpha = op; g.drawImage(copia, 0, 0, W, H); g.globalAlpha = 1;
      }
      copia.width = 0;
      if (tex) { g.globalAlpha = .24; g.drawImage(tintar(tex, c.gasta, { tinta: 'principal+noche.6' }, cx), 0, 0, W, W * tex.height / tex.width); }
    } else if (tex) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = c.desgaste ?? .8; for (let v = 0; v < H; v += W * tex.height / tex.width) g.drawImage(tex, 0, v, W, W * tex.height / tex.width); }
  }, { sombra: c.sombra && cx.color(c.sombra), desenfoque: 26 });
}

/** Dónde cae la foto de fondo: llena su hueco y, si se ha separado a alguien, se acerca hasta que manda en la imagen. */
function encuadre(d, f, x, y, w, h) {
  const s = d.fotos.find(k => k.sitio?.sobre), justo = s && d.grupo, [a, b, p, q] = s?.lugar ?? [0, 0, 1, 1], llena = Math.max(w / f.img.width, h / f.img.height), prop = f.img.width / f.img.height;
  const e = (justo ? w * 1.03 / (p * f.img.width) : s ? Math.max(llena, Math.min(llena * 4, h * .74 / (q * f.img.height), w * .92 / (p * f.img.width))) : llena) * Math.max(1, f.zoom), iw = f.img.width * e, ih = iw / prop, tope = (v, lo) => Math.min(0, Math.max(lo, v));
  if (justo) return [x + w / 2 - (a + p / 2) * iw + f.x, y + h * .93 - (b + q) * ih + f.y, iw, ih]; // todos dentro, aunque la foto no llegue arriba
  const cx = s ? w / 2 - (a + p / 2) * iw : (w - iw) / 2, cy = s ? h * .9 - (b + q) * ih : (h - ih) / 2;
  return [x + tope(cx + f.x, w - iw), y + tope(cy + f.y, h - ih), iw, ih];
}

/**
 * Una foto entera, sin recortar: la gente queda donde iría recortada, con su color, y lo que la rodea coge el del diseño y se deshace
 * en él. `cual`: solo lo de alrededor ('fondo') o solo la gente ('gente'). `abajo`, en el sitio de la plantilla: cuánto baja de los pies, si ahí hay textos.
 */
function fundir(l, f, s, cual) {
  const { A, H } = l, [a, b, p, q] = f.funde, { width: iw, height: ih } = f.img, F = CARTEL.funde;
  const e = Math.min(s.h * 1350 / (q * ih), (s.w ?? 1) * A / (p * iw)) * f.zoom, w = iw * e, h = ih * e, alto = q * h;
  const x = s.x * A - (a + p / 2) * w + f.x, y = s.y * H - (b + q) * h + f.y, cabeza = y + b * h, pies = cabeza + alto;
  const nada = 'rgba(0,0,0,0)', suave = t => [[0, nada], [.3, 'rgba(0,0,0,.2)'], [.7, 'rgba(0,0,0,.8)'], [1, '#000']].map(([i, c]) => [t ? 1 - i : i, c]).sort((m, n) => m[0] - n[0]);
  /** Un pase de la foto: hasta dónde llega por arriba y por abajo, y desde qué altura se ve del todo. */
  const pase = (arriba, abajo, entra, lados, mas) => {
    const x0 = Math.max(x, -20), x1 = Math.min(x + w, A + 20), y0 = Math.max(y, cabeza - alto * arriba), y1 = Math.min(y + h, pies + alto * abajo);
    if (x1 <= x0 || y1 <= y0) return;
    l.aparte(x0, y0, x1 - x0, y1 - y0, (k, g, W, h2) => {
      g.drawImage(f.img, x - x0, y - y0, w, h);
      g.globalCompositeOperation = 'destination-in';
      k.caja(0, 0, W, h2, k.lineal(0, 0, 0, Math.max(alto * .05, cabeza - y0 + alto * entra), suave()));
      k.caja(0, 0, W, h2, k.lineal(0, h2 - Math.max(alto * .1, y1 - pies + alto * .03), 0, h2, suave(true)));
      if (x > -20) k.caja(0, 0, W, h2, k.lineal(0, 0, alto * lados, 0, suave()));
      if (x + w < A + 20) k.caja(0, 0, W, h2, k.lineal(W - alto * lados, 0, W, 0, suave(true)));
    }, mas);
  };
  const abajo = s.abajo ?? F.abajo;
  if (cual !== 'gente') pase(F.arriba, abajo, -.04, F.lados, { mezcla: 'luminosity' });
  if (cual !== 'fondo') pase(.03, abajo * .7, .035, F.lados * 1.6);
}

/**
 * Una figura recortada, con la luz del sitio donde se va a poner: el color de lo que tiene detrás la tiñe un poco y asoma por su borde, como
 * en una foto hecha allí. Se mira lo ya pintado en ese hueco; lo que mide todo, en CARTEL.integra. Devuelve un lienzo, que se vacía al acabar.
 */
function integrar(l, f, x, y, w, h) {
  const I = CARTEL.integra, { g } = l, T = g.getTransform(), R = Math.min(3, Math.hypot(T.a, T.b)), W = Math.max(2, Math.round(Math.min(w * R, f.img.width))), H = Math.max(2, Math.round(W * h / w));
  const nuevo = (a, b) => { const c = Object.assign(document.createElement('canvas'), { width: Math.max(2, Math.round(a)), height: Math.max(2, Math.round(b)) }), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; return [c, k]; };
  // Lo de detrás, borroso: en muy pequeño, que al ampliarlo ya queda liso.
  const e = 28 / Math.max(w, h), [detras, d] = nuevo(w * e, h * e);
  d.setTransform(new DOMMatrix([e, 0, 0, e, -x * e, -y * e]).multiply(T.inverse()));
  d.drawImage(g.canvas, 0, 0);
  const media = [0, 0, 0, 0], p = d.getImageData(0, 0, detras.width, detras.height).data;
  for (let i = 0; i < p.length; i += 4) { for (let c = 0; c < 3; c++) media[c] += p[i + c] * p[i + 3] / 255; media[3] += p[i + 3] / 255; }
  if (media[3] < p.length / 4 * .3) { detras.width = 0; return null; } // aún no hay nada detrás
  const tono = `rgb(${media.slice(0, 3).map(c => Math.round(c / media[3])).join(' ')})`, [lienzo, k] = nuevo(W, H);
  k.drawImage(f.img, 0, 0, W, H);
  k.globalCompositeOperation = 'soft-light'; k.globalAlpha = I.luz; k.fillStyle = tono; k.fillRect(0, 0, W, H);
  if (!f.sinColor) { k.globalCompositeOperation = 'color'; k.globalAlpha = I.tinte; k.fillRect(0, 0, W, H); }
  // El borde: lo de detrás, solo donde la figura borrosa deja ver.
  const b = 1 / Math.max(1, I.ancho * R * W / (w * R)), [orla, o] = nuevo(W * b * 2, H * b * 2), [forma, m] = nuevo(W * b, H * b);
  m.drawImage(f.img, 0, 0, forma.width, forma.height);
  o.drawImage(detras, 0, 0, orla.width, orla.height);
  o.globalCompositeOperation = 'destination-out'; o.drawImage(forma, 0, 0, orla.width, orla.height);
  k.globalCompositeOperation = 'source-over'; k.globalAlpha = I.borde; k.drawImage(orla, 0, 0, W, H);
  k.globalCompositeOperation = 'destination-in'; k.globalAlpha = 1; k.drawImage(f.img, 0, 0, W, H);
  detras.width = orla.width = forma.width = 0;
  return lienzo;
}

export const PIEZAS = {
  /** Sus `capas`, vistas a través de unos huecos: `trozos`, [[x, y, w, h]…]. */
  ventanas(l, d, c, h, cx) {
    const { g } = l;
    if (c.sombra) { g.save(); Object.assign(g, { shadowColor: cx.color(c.sombra), shadowBlur: 40 * g.getTransform().a, shadowOffsetY: 14 * g.getTransform().a }); c.trozos.forEach(t => l.caja(...t, cx.color(c.fondo ?? 'claro'))); g.restore(); }
    g.beginPath(); c.trozos.forEach(t => g.rect(...t)); g.clip();
    c.capas.forEach(k => cx.pieza(l, k));
    return 0;
  },
  /** Reparte sus capas de arriba abajo. La que lleva `estira` se queda con lo que sobra. */
  pila(l, d, c, h, cx) {
    const x = cx.medida(c.x ?? 0, l.A), w = cx.medida(c.w ?? '100%', l.A), arriba = c.arriba ?? 0, sitio = l.H - arriba - (c.abajo ?? 0);
    const hueco = (k, y, h) => ({ x, y, w: k.ancho ?? w, h });
    const filas = c.capas.map(k => ({ k, alto: k.estira ? 0 : cx.pieza(cx.ensayo, k, hueco(k, 0, sitio)) })).filter(f => f.alto || f.k.estira);
    filas.forEach((f, i) => { f.antes = i ? f.k.antes ?? c.hueco ?? 24 : 0; });
    const ocupa = filas.reduce((s, f) => s + f.alto + f.antes, 0), entra = Math.min(1, sitio / ocupa);
    let y = c.alinea === 'abajo' ? arriba + sitio - ocupa * entra : c.alinea === 'centro' ? arriba + (sitio - ocupa * entra) / 2 : arriba;
    if (filas.some(f => f.k.estira)) y = arriba;
    if (entra < 1) { const eje = c.capas[0].a === 'center' ? x + w / 2 : x; l.g.translate(eje, y); l.g.scale(entra, entra); l.g.translate(-eje, -y); } // no cabe: se encoge entera
    for (const f of filas) {
      y += f.antes;
      const alto = f.k.estira ? Math.max(0, sitio - ocupa) : f.alto;
      cx.pieza(l, f.k, hueco(f.k, y, alto));
      y += alto;
    }
    return 0;
  },
  /** Un fichero de la carpeta. Sin `dentro` ni `llena`, se estira a su hueco. `tinta` o `tonos` la colorean; `mezcla` y `giro`, cómo cae. */
  imagen(l, d, c, { x, y, w, h }, cx) {
    let i = cx.p.fondos.get(c.src);
    if (!i || l.g.canvas.width < 2) return h;
    if (c.tinta || c.tonos) i = tintar(i, c.src, c, cx);
    const { g } = l;
    if (c.mezcla) g.globalCompositeOperation = c.mezcla;
    if (c.sombra) Object.assign(g, { shadowColor: cx.color(c.sombra), shadowBlur: 70 * g.getTransform().a, shadowOffsetY: 20 * g.getTransform().a });
    if (c.giro || c.espejo) { g.translate(x + w / 2, y + h / 2); g.rotate((c.giro ?? 0) * Math.PI / 180); if (c.espejo) g.scale(-1, 1); x = -w / 2; y = -h / 2; }
    if (c.dentro) l.dentro(i, x, y, w, h);
    else if (c.llena) { g.beginPath(); g.rect(x, y, w, h); g.clip(); l.cubrir(i, x, y, w, h); }
    else g.drawImage(i, x, y, w, h);
    return h;
  },
  /** Las figuras elegidas, cada una en el sitio que le da la plantilla (`grupos`). `capa`: solo las de esa capa. */
  composicion(l, d, c, h, cx) {
    const { A, H } = l;
    if (l.g.canvas.width < 2) return 0;
    d.fotos.map((f, i) => ({ f, i, s: f.sitio })).filter(({ s }) => s && !s.tira && !s.escena && !s.sobre && (s.capa ?? 'delante') === (c.capa ?? 'delante') && !(s.solo && s.solo !== (f.entero ? 'entero' : 'busto'))).sort((a, b) => (a.s.orden ?? -a.i) - (b.s.orden ?? -b.i)).forEach(({ f, s }) => {
      // Quien sale de cuerpo entero va más grande: si no, a su lado un busto parecería un gigante.
      // Con `cuerpo`, en su sitio de pie; sin él, llena el de un busto y las piernas se pierden.
      const pie = f.entero && s.cuerpo;
      s = cx.alta ? { ...s, ...s.alta, ...(pie && { ...s.cuerpo, ...s.cuerpo.alta }) } : { ...s, ...(pie && s.cuerpo) };
      const corte = f.entero && !pie ? s.y * H : 0, borde = s.desde; // `desde`: a la izquierda de ahí hay texto, y la figura se deshace antes
      if (corte) s = { ...s, h: s.h * 1.6, y: s.y + s.h * .6 * 1350 / H };
      if (f.funde) return fundir(l, f, s, c.pase);
      if (c.pase === 'fondo') return;
      // Entera dentro de su sitio, sea un busto o alguien de cuerpo entero. El alto, sobre el de una publicación.
      const e = Math.min(s.h * 1350 / f.img.height, (s.w ?? (f.entero ? 1.6 : 1)) * A / f.img.width) * f.zoom, w = f.img.width * e, alto = f.img.height * e, x = s.x * A - w / 2 + f.x, y = s.y * H - alto + f.y;
      const puesta = f.suelta && f.recortada ? integrar(l, f, x, y, w, alto) : null, img = puesta ?? f.img;
      l.g.save();
      if (s.caja) { l.g.beginPath(); l.g.rect(...s.caja); l.g.clip(); } // solo se ve dentro de ese hueco
      if (s.halo) l.luz(x + w / 2, y + alto * .4, Math.max(w, alto) * .7, cx.color(s.halo), .6);
      if (s.giro) { l.g.translate(x + w / 2, y + alto); l.g.rotate(s.giro * Math.PI / 180); l.g.translate(-x - w / 2, -y - alto); }
      l.g.globalAlpha = s.opacidad ?? 1;
      if (s.sombra !== false && c.sombra) Object.assign(l.g, { shadowColor: cx.color(c.sombra), shadowBlur: 46 * l.g.getTransform().a, shadowOffsetY: 8 * l.g.getTransform().a });
      if (pie) { l.g.save(); l.g.shadowColor = 'transparent'; l.g.translate(x + w / 2, y + alto * .985); l.g.scale(1, .13); l.luz(0, 0, w * .62, cx.color('noche'), f.pisa ? .5 : .85); if (f.pisa) l.luz((f.pisa[0] - .5) * w, alto * .05, Math.max(w * .16, f.pisa[1] * w * .75), cx.color('noche'), .95); l.g.restore(); } // su sombra en el suelo, y la de la bota que pisa
      if (borde && x < borde) l.aparte(x, y, w, Math.min(alto, (corte || H) + 40 - y), (k, g, W, h) => {
        g.drawImage(img, 0, 0, w, alto); g.globalCompositeOperation = 'destination-in';
        k.caja(0, 0, W, h, k.lineal(borde - x, 0, borde - x + 130, 0, [[0, 'rgba(0,0,0,0)'], [1, '#000']]));
        if (corte) k.caja(0, 0, W, h, k.lineal(0, h - alto * .16, 0, h, [[0, '#000'], [1, 'rgba(0,0,0,0)']]));
      }, c.sombra && s.sombra !== false ? { sombra: cx.color(c.sombra), desenfoque: 46 } : {});
      else if (corte) l.aparte(x, y, w, corte + 40 - y, (k, g, W, h) => { g.drawImage(img, 0, 0, w, alto); g.globalCompositeOperation = 'destination-in'; k.caja(0, 0, W, h, k.lineal(0, h - alto * .16, 0, h, [[0, '#000'], [1, 'rgba(0,0,0,0)']])); }, c.sombra && s.sombra !== false ? { sombra: cx.color(c.sombra), desenfoque: 46 } : {});
      else l.g.drawImage(img, x, y, w, alto);
      l.g.restore();
      if (puesta) puesta.width = 0;
    });
    return 0;
  },
  /** La foto que hace de fondo, en su hueco y con sus colores. Sin ella, lo que diga `vacio`. */
  escena(l, d, c, { x, y, w, h }, cx) {
    const f = d.fotos.find(f => f.sitio?.escena);
    if (!f) return c.vacio && [c.vacio].flat().forEach(k => cx.pieza(l, k)), 0;
    if (l.g.canvas.width < 2) return 0;
    if (c.mezcla) l.g.globalCompositeOperation = c.mezcla;
    l.g.beginPath(); l.g.rect(x, y, w, h); l.g.clip();
    const [ix, iy, iw, ih] = encuadre(d, f, x, y, w, h);
    let i = f.img;
    if (c.desenfoca && !(cx.p.profundo && !d.fotos.some(k => k.sitio?.sobre))) { // reducir y volver a ampliar: un desenfoque que va en cualquier móvil
      const n = Math.max(24, Math.round(iw / c.desenfoca / 2)), chica = Object.assign(document.createElement('canvas'), { width: n, height: Math.round(n * i.height / i.width) }), k = chica.getContext('2d');
      let paso = i;
      for (let ancho = i.width / 2; ancho > n * 1.6; ancho /= 2) { const m = Object.assign(document.createElement('canvas'), { width: Math.round(ancho), height: Math.round(ancho * i.height / i.width) }), q = m.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(paso, 0, 0, m.width, m.height); if (paso !== i) paso.width = 0; paso = m; }
      k.imageSmoothingQuality = 'high'; k.drawImage(paso, 0, 0, chica.width, chica.height); i = chica;
    }
    if (iy > y) { // no llega arriba: detrás, la misma foto más grande, y el borde se funde
      l.cubrir(i, x, y, w, h);
      l.aparte(ix, iy, iw, ih, (k, g, W, H) => { g.drawImage(i, 0, 0, W, H); g.globalCompositeOperation = 'destination-in'; k.caja(0, 0, W, H, k.lineal(0, 0, 0, H * .3, [[0, 'rgba(0,0,0,0)'], [1, '#000']])); });
      if (iy + ih < y + h) l.caja(x, iy + ih - 2, w, y + h - iy - ih + 2, cx.color('noche'));
    } else l.g.drawImage(i, ix, iy, iw, ih);
    return 0;
  },
  /** La persona de la foto de fondo, otra vez en su mismo sitio: lo que se dibuje entre medias queda detrás de ella. */
  sobre(l, d, c, { x, y, w, h }, cx) {
    const e = d.fotos.find(f => f.sitio?.escena), s = d.fotos.find(f => f.sitio?.sobre);
    if (!e || !s?.lugar || l.g.canvas.width < 2) return 0;
    const [ix, iy, iw, ih] = encuadre(d, e, x, y, w, h), [a, b, p, q] = s.lugar;
    if (c.sombra) Object.assign(l.g, { shadowColor: cx.color(c.sombra), shadowBlur: 60 * l.g.getTransform().a });
    l.g.drawImage(s.img, ix + a * iw, iy + b * ih, p * iw, q * ih);
    return 0;
  },
  /** Una fila de fotos en recuadros, con las que tengan `tira` en su sitio. */
  tira(l, d, c, h, cx) {
    const fs = d.fotos.filter(f => f.sitio?.tira).sort((a, b) => (a.sitio.orden ?? 0) - (b.sitio.orden ?? 0)), hueco = c.hueco ?? 24;
    if (!fs.length) return 0;
    const partes = { 1: [1], 2: [1, 1], 3: [1, 1.5, 1], 4: [1, 1, 1, 1], 5: [1, 1, 1, 1, 1] }[fs.length] ?? fs.map(() => 1), uno = (h.w - hueco * (fs.length - 1)) / partes.reduce((a, b) => a + b);
    let x = h.x;
    fs.forEach((f, i) => {
      const w = uno * partes[i], { g } = l;
      g.save();
      l.caja(x, h.y, w, h.h, l.lineal(0, h.y, 0, h.y + h.h, (c.colores ?? ['principal+claro.3', 'principal+noche.35']).map((t, i) => [i, cx.color(t)])));
      g.beginPath(); g.rect(x, h.y, w, h.h); g.clip();
      const det = (f.entero && f.sitio.pie) || f.sitio.detalle; // un trozo de la foto: el escudo, los ojos…
      if (det) { const e = Math.max(w / f.img.width, h.h / f.img.height) * det.zoom; g.drawImage(f.img, x + w / 2 - f.img.width * e * det.x, h.y + h.h / 2 - f.img.height * e * det.y, f.img.width * e, f.img.height * e); }
      else if (f.recortada) { const e = Math.max(w * .7 / f.img.width, h.h * 1.25 / f.img.height) * f.zoom; g.drawImage(f.img, x + (w - f.img.width * e) / 2 + f.x, h.y + h.h * .07 + f.y, f.img.width * e, f.img.height * e); }
      else l.cubrir(f.img, x, h.y, w, h.h, f);
      g.restore();
      x += w + hueco;
    });
    return h.h;
  },
  /** Los dos escudos, uno sobre otro, con el «VS» en medio. */
  versus(l, d, c, h, cx) {
    if (!d.escudos) return 0;
    const lado = c.lado ?? 110, [a, b] = pareja(d), sep = lado * .2, letra = lado * .24;
    if (d.rivalEnLetra) { l.escudo(d.img.escudo, d.club, h.x, h.y, lado); return lado; } // el nombre del rival ya va con los equipos
    ponerEscudo(l, d, a, h.x, h.y, lado, c, cx);
    l.texto(d.versus, h.x + lado / 2, h.y + lado + sep + letra, { alto: letra, a: 'center', color: cx.color(c.color ?? 'claro') });
    ponerEscudo(l, d, b, h.x, h.y + lado + sep * 2 + letra, lado, c, cx);
    return lado * 2 + sep * 2 + letra;
  },
  /** El jugador de portada o una foto. `figura`: { x (centro), w, abajo }; `escena`: las esquinas de su hueco, de 0 a 1. */
  foto(l, d, c, h, cx) {
    const f = d.foto, { g, A, H } = l;
    if (!f) return c.vacio && cx.pieza(l, c.vacio);
    if (f.figura) {
      const { x = .7, w = 860, abajo = 0, funde } = { ...c.figura, ...(cx.alta && c.figura?.alta) }, ancho = Math.min(w, f.suelta ? w * 1.2 * f.img.width / f.img.height : w) * f.zoom, alto = ancho * f.img.height / f.img.width, pie = H - abajo;
      if (c.halo) l.luz(A * x + f.x, pie - alto * .55, ancho * .75, cx.color(c.halo), .55);
      l.jugador(f, A * x - ancho / 2 + f.x, Math.max(pie, pie + f.y), ancho, { funde, sombra: cx.color(c.sombra ?? 'noche/.55') });
      return 0;
    }
    const ps = (c.escena ?? [[0, 0], [1, 0], [1, 1], [0, 1]]).map(([x, y]) => [x * A, y * H]), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, alto = Math.max(...ys) - y0;
    const via = () => { g.beginPath(); ps.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };
    if (c.filo) { via(); Object.assign(g, { strokeStyle: cx.color(c.filo), lineWidth: 22 }); g.stroke(); }
    via();
    g.clip();
    l.cubrir(f.img, x0, y0, w, alto, f);
    // Un baño del color del club, para que cualquier foto case con el diseño.
    g.globalCompositeOperation = 'soft-light';
    l.caja(x0, y0, w, alto, cx.color('principal/.45'));
    g.globalCompositeOperation = 'source-over';
    l.caja(x0, y0, w, alto, l.lineal(0, y0, 0, y0 + alto, [[0, cx.color('noche/.1')], [.5, cx.color('noche/0')], [1, cx.color('noche/.55')]]));
    return 0;
  },
  /** El título. En una línea, cada palabra de un color; `apilado`, una línea por renglón, todas del ancho del hueco
   *  (`solo`, el ancho si es un único renglón); con `junto`, los renglones se unen en uno. */
  titulo(l, d, c, h, cx) {
    const cs = colores(c, cx, 'claro'), alto = c.alto ?? 112, a = c.a ?? 'left';
    if (!d.titulo.length) return 0;
    if (c.metal || c.gasta || c.ventana) { // primero se mide y luego se escribe aparte, con su textura
      const liso = { ...c, metal: null, gasta: null, ventana: null }, mide = PIEZAS.titulo(cx.ensayo, d, liso, h, cx);
      letraConCuerpo(l, c, cx, { ...h, h: mide }, k => PIEZAS.titulo(k, d, liso, h, cx));
      return mide;
    }
    if (!c.apilado) {
      const palabras = d.titulo.flat().map((t, i, ts) => t + (c.punto && i === ts.length - 1 ? '.' : '')), hueco = .38, n = palabras.reduce((s, t) => s + l.texto(t, -9999, -9999, { alto })[0] + hueco * alto, -hueco * alto), k = Math.min(1, h.w / n), final = alto * k;
      l.seguido(palabras.map((t, i) => [t, cs[i % cs.length]]), a === 'center' ? h.x + (h.w - n * k) / 2 : h.x, h.y + final, { alto: final, hueco });
      return final;
    }
    let y = h.y;
    const k = c.estira ?? 1, filas = c.junto ? [d.titulo.flat()] : d.titulo, w = filas.length === 1 ? c.solo ?? h.w : h.w;
    filas.forEach((ps, i) => {
      const t = ps.join(' '), [n] = l.texto(t, -9999, -9999, { alto: 100 }), final = Math.min(c.max ?? 420, w / n * 100);
      y += (i ? (c.junta ?? 26) : 0) + final;
      if (c.silueta && !c.silueta.includes(i)) return;
      l.g.save(); // `estira`: letras más altas sin ser más anchas. `silueta`: solo la línea de esas filas, para repetirlas delante de la figura.
      l.g.translate(0, h.y + (y - h.y) * k); l.g.scale(1, k);
      l.texto(t, desde(h, a), 0, { alto: final, a, color: cs[i % cs.length], contorno: c.silueta ? c.grosor ?? 4 : c.contorno?.includes(i) ? 5 : 0 });
      l.g.restore();
    });
    return (y - h.y) * k;
  },
  /** El título de abajo arriba, girado. Su hueco empieza abajo del todo. `sesgo`: lo que se inclina, sobre el alto. */
  vertical(l, d, c, h, cx) {
    const cs = colores(c, cx, 'claro');
    l.g.translate(h.x, h.y);
    l.g.rotate(-Math.PI / 2 + Math.atan((c.sesgo ?? 0) * l.A / l.H));
    l.seguido(d.titulo.flat().map((t, i) => [t, cs[i % cs.length]]), 0, 0, { alto: c.alto ?? 132, max: l.H * (c.largo ?? .62), hueco: .38 });
    return 0;
  },
  /** Una sombra que sube, baja, va en medio o lo cubre todo (`de`), para que se lea lo de encima. `fuerza`: de 0 a 1. */
  velo(l, d, c, h, cx) {
    const { A, H } = l, f = c.fuerza ?? .6, t = k => cx.color(`${c.color ?? 'noche'}/${(f * k).toFixed(3).replace(/^0/, '')}`);
    if (f < .02) return 0;
    const pasos = { abajo: [[.3, 0], [.6, .85], [1, 1]], arriba: [[0, 1], [.4, .85], [.7, 0]], centro: [[.08, 0], [.35, .9], [.65, .9], [.92, 0]], todo: [[0, .8], [1, 1]] }[c.de ?? 'abajo'];
    l.caja(0, 0, A, H, l.lineal(0, 0, 0, H, pasos.map(([y, k]) => [y, t(k)])));
    return 0;
  },
  /** Un color liso. */
  color(l, d, c, { x, y, w, h }, cx) { l.caja(x, y, w, h, cx.color(c.color)); return h; },
  /** Un texto con datos: '{rival}'. Si le falta alguno, no sale. `placa`: el color de su fondo, inclinado. */
  texto(l, d, c, h, cx) {
    const t = rellenar(c.texto, d), alto = c.alto ?? 40;
    if (t && c.suelo) { // tumbado en el suelo: `suelo` es lo que mide el borde de lejos, sobre el de cerca
      l.aparte(h.x, h.y, h.w, h.h, (k, g, W, H) => {
        const cerca = Object.assign(document.createElement('canvas'), { width: g.canvas.width, height: g.canvas.height }), q = cerca.getContext('2d'), F = cerca.height;
        q.scale(cerca.width / W, F / H);
        PIEZAS.texto(cx.lapiz(q), d, { ...c, suelo: 0, llena: true }, { x: 0, y: 0, w: W, h: H }, cx);
        for (let i = 0, de = 0; i < F; i++) {
          const n = c.suelo + (1 - c.suelo) * (i + 1) / F, a = (1 / c.suelo - 1 / n) / (1 / c.suelo - 1) * F;
          g.drawImage(cerca, 0, de, cerca.width, Math.max(.5, a - de), W * (1 - n) / 2, i * H / F, W * n, H / F + .4);
          de = a;
        }
        cerca.width = 0;
      });
      return h.h;
    }
    if (t && c.llena) { // estirado hasta ocupar justo su hueco
      const pinta = k => { const [n] = k.texto(t, -9999, -9999, { alto: 100 }); k.g.save(); k.g.translate(h.x, h.y); k.g.scale(h.w / n, h.h / 100); k.texto(t, 0, 100, { alto: 100, color: cx.color(c.color ?? 'claro'), contorno: c.contorno }); k.g.restore(); };
      if (c.gasta) letraConCuerpo(l, c, cx, h, pinta); else pinta(l);
      return h.h;
    }
    if (t && (c.metal || c.gasta || c.ventana)) {
      const liso = { ...c, metal: null, gasta: null, ventana: null }, mide = PIEZAS.texto(cx.ensayo, d, liso, h, cx);
      letraConCuerpo(l, c, cx, { ...h, h: mide }, k => PIEZAS.texto(k, d, liso, h, cx));
      return mide;
    }
    if (t && c.placa) {
      const n = Math.min(h.w, l.texto(t, -9999, -9999, { alto })[0]), m = alto * .55, k = alto * .3, x = desde(h, c.a) - (c.a === 'center' ? n / 2 : c.a === 'right' ? n : 0);
      l.trozo([[x - m + k, h.y - m], [x + n + m + k, h.y - m], [x + n + m - k, h.y + alto + m], [x - m - k, h.y + alto + m]], cx.color(c.placa));
    }
    if (!t) return 0;
    const [n] = l.texto(t, -9999, -9999, { alto }), final = Math.min(alto, alto * h.w / n);
    return l.texto(t, desde(h, c.a), h.y + final, { alto: final, a: c.a, color: cx.color(c.color ?? 'claro'), contorno: c.contorno })[1];
  },
  /** Varios datos en una línea, separados por un punto; en dos si no caben. */
  linea(l, d, c, h, cx) {
    const ts = c.partes.map(t => rellenar(t, d)).filter(Boolean), tinta = cx.color(c.color ?? 'claro/.74');
    if (ts.length && c.reglas) { // entre dos líneas finas
      const alto = c.alto ?? 24, n = ts.reduce((s, t) => s + l.texto(t, -9999, -9999, { alto })[0] + alto * 1.4, -alto * 1.4), largo = Math.max(0, (h.w - n) / 2 - alto * 1.4), y = h.y + alto / 2 - 2;
      if (largo > 30) { l.caja(h.x, y, largo, 4, cx.color(c.reglas)); l.caja(h.x + h.w - largo, y, largo, 4, cx.color(c.reglas)); }
    }
    return ts.length && l.parrafo(ts.map(t => [t, tinta]), h.x, h.y, h.w, { alto: c.alto ?? 24, a: c.a, paso: 1.6, hueco: .42, union: ['·', tinta] })[0];
  },
  /** La frase libre, en los renglones que necesite. */
  frase(l, d, c, h, cx) {
    return d.frase && l.parrafo(d.frase.split(/\s+/).map(t => [t, cx.color(c.color ?? 'claro')]), h.x, h.y, h.w, { alto: c.alto ?? 30, a: c.a, hueco: .4, paso: 1.5 })[0];
  },
  /** Los dos equipos en una línea o, si no caben, uno en cada una. */
  equipos(l, d, c, h, cx) {
    if (c.renglones) return pareja(d).reduce((y, k, i) => y + (i ? (c.alto ?? 34) * .7 : 0) + l.texto(d[k], desde(h, c.a), h.y + y + (i ? (c.alto ?? 34) * .7 : 0) + (c.alto ?? 34), { alto: c.alto ?? 34, a: c.a, max: h.w, color: cx.color(c.color ?? 'claro') })[1], 0);
    const tinta = cx.color(c.color ?? 'claro'), [a, b] = pareja(d), alto = c.alto ?? 34;
    return l.parrafo([[d[a], tinta], [d[b], tinta]], h.x, h.y, h.w, { alto, a: c.a, hueco: .42, paso: 1.4, union: [T.contra, cx.color('acento')] })[0];
  },
  /** Una barra de color. */
  barra(l, d, c, h, cx) { const w = c.largo ?? 96, alto = c.alto ?? 9; l.caja(c.a === 'center' ? h.x + (h.w - w) / 2 : h.x, h.y, w, alto, cx.color(c.color ?? 'acento')); return alto; },
  /** Cuándo y dónde, en grande: el día, y debajo la hora y el campo. */
  cita(l, d, c, h, cx) {
    const alto = c.alto ?? 54, tinta = cx.color(c.color ?? 'claro'), otro = cx.color(c.segundo ?? 'principal+claro.35'), a = c.a ?? 'left';
    let y = h.y;
    const poner = (t, n, color) => { if (t) { y += (y > h.y ? alto * .42 : 0); y += l.texto(t, desde(h, a), y + n, { alto: n, a, color, max: h.w })[1]; } };
    poner(d.fecha, alto, tinta);
    if (d.hora || d.campo) {
      const ts = [d.hora && [d.hora, otro], d.campo && [d.campo, tinta]].filter(Boolean);
      y += y > h.y ? alto * .42 : 0;
      y += l.parrafo(ts, h.x, y, h.w, { alto: alto * .72, a, hueco: .7, paso: 1.4 })[0];
    }
    return y - h.y;
  },
  /** Escudo, resultado, escudo. Sin resultado, la hora o el «VS». */
  marcador(l, d, c, h, cx) {
    const alto = c.alto ?? 150, lado = d.escudos ? c.escudo ?? alto * 1.15 : 0, total = Math.max(alto, lado), medio = h.y + total / 2, tinta = cx.color(c.color ?? 'claro'), [a, b] = pareja(d);
    const r = d.resultado && (d.casa ? d.resultado : [...d.resultado].reverse()), centro = r ? null : c.hora && d.hora ? d.hora : T.versus;
    if (!r && !lado) return 0;
    const n = r ? alto : alto * (centro === T.versus ? .5 : .62), sep = (c.hueco ?? .22) * alto;
    const trozos = r ? [[r[0], tinta], ['-', cx.color('acento')], [r[1], tinta]] : [[centro, tinta]];
    const ancho = trozos.reduce((s, [t]) => s + l.texto(t, -9999, -9999, { alto: n })[0], 0) + (r ? n * .36 : 0), la = anchoEscudo(d, a, lado), lb = anchoEscudo(d, b, lado), todo = ancho + (lado ? la + lb + sep * 2 : 0), k = Math.min(1, h.w / todo);
    let x = c.a === 'center' ? h.x + (h.w - todo * k) / 2 : h.x;
    const { g } = l;
    g.translate(x, medio); g.scale(k, k);
    x = 0;
    if (lado) { ponerEscudo(l, d, a, 0, -lado / 2, lado, c, cx, la); x = la + sep; }
    trozos.forEach(([t, color]) => { x += l.texto(t, x, 0, { alto: n, medio: true, color })[0] + (r ? n * .18 : 0); });
    if (r) x -= n * .18;
    if (lado) ponerEscudo(l, d, b, x + sep, -lado / 2, lado, c, cx, lb);
    return total;
  },
  /** Un gol suelto del marcador, muy grande. `de`: 'local' o 'visitante'. */
  cifra(l, d, c, h, cx) {
    if (!d.resultado) return 0;
    const i = (c.de === 'visitante') === d.casa ? 1 : 0;
    return l.texto(d.resultado[i], desde(h, c.a), h.y + c.alto, { alto: c.alto, a: c.a, color: cx.color(c.color ?? 'claro'), max: h.w })[1];
  },
  /** Un escudo. `de`: 'club', 'rival', 'local' o 'visitante'. Con `nombre`, el del equipo debajo. */
  escudo(l, d, c, { x, y, w }, cx) {
    if (!d.escudos) return 0;
    const k = c.de === 'local' ? pareja(d)[0] : c.de === 'visitante' ? pareja(d)[1] : c.de ?? 'club', lado = c.lado ?? w, nombre = d[k], sx = c.a === 'center' ? x + (w - lado) / 2 : x;
    ponerEscudo(l, d, k, sx, y, lado, c, cx);
    if (!c.nombre || (k === 'rival' && d.rivalEnLetra)) return lado;
    const n = l.texto(nombre, sx + lado / 2, y + lado + c.nombre * 1.7, { alto: c.nombre, a: 'center', max: c.max ?? lado * 1.4, color: cx.color(c.color ?? 'claro') })[1];
    return lado + c.nombre * .7 + n;
  },
  /** Un logo de CARTEL.logos: el del club, el de la federación… Se quita desde la pantalla. Con `tinta`, en un solo color. */
  logo(l, d, c, { x, y, w, h }, cx) {
    const i = d.logos[c.de];
    if (!i) return 0;
    h = c.h ? h : w * (i.naturalHeight || i.height) / (i.naturalWidth || i.width);
    if (!c.tinta && !c.sombra) { l.dentro(i, x, y, w, h); return h; }
    l.aparte(x, y, w, h, (k, g, W, H) => {
      k.dentro(c.tinta ? d.enUno(i, cx.color(c.tinta)) : i, 0, 0, W, H);
    }, { sombra: c.sombra && cx.color(c.sombra), desenfoque: 24 });
    return h;
  },
  /** Un texto de pie, que llena su hueco de alto. `baja`: se lee hacia abajo. `reparte`: separa las letras en vez de estirarlas. */
  columna(l, d, c, { x, y, w, h }, cx) {
    const t = rellenar(c.texto, d);
    if (!t) return 0;
    const pinta = (k, x, y) => {
      k.g.save();
      if (c.baja) { k.g.translate(x, y); k.g.rotate(Math.PI / 2); k.g.translate(0, -w); } else { k.g.translate(x, y + h); k.g.rotate(-Math.PI / 2); }
      const color = cx.color(c.color ?? 'claro'), [n] = k.texto(t, -9999, -9999, { alto: w }), letras = [...t];
      if (c.reparte) {
        const f = Math.min(1, h * .8 / n), sep = letras.length > 1 ? (h - n * f) / (letras.length - 1) : 0;
        let va = 0;
        letras.forEach(s => { va += k.texto(s, va, w * (1 + f) / 2, { alto: w * f, color })[0] + sep; });
      } else { k.g.scale(Math.min(h / n, c.max ?? 9), 1); k.texto(t, 0, w, { alto: w, color }); }
      k.g.restore();
    };
    if (c.gasta) letraConCuerpo(l, c, cx, { x, y, w, h }, k => pinta(k, x, y)); else pinta(l, x, y);
    return h;
  },
  /** El escudo del club en un solo color, de fondo. Va siempre, aunque se quiten los escudos. */
  sello(l, d, c, { x, y, w, h }, cx) {
    const i = c.color ? d.img.escudo : d.img.blanco, tex = c.gasta && cx.p.fondos.get(c.gasta);
    if (!i) return h;
    if (c.halo) l.luz(x + w / 2, y + h / 2, Math.max(w, h) * .85, cx.color(c.halo), .7);
    if (!c.tinta && !tex && !c.sombra && !c.giro) { l.dentro(i, x, y, w, h); return h; }
    l.aparte(x, y, w, h, (k, g, W, H) => {
      k.dentro(i, 0, 0, W, H);
      if (c.tinta) { g.globalCompositeOperation = 'source-in'; k.caja(0, 0, W, H, cx.color(c.tinta)); }
      if (tex) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = c.desgaste ?? .8; k.cubrir(tex, 0, 0, W, H); }
    }, { giro: c.giro, mezcla: c.mezcla, sombra: c.sombra && cx.color(c.sombra), desenfoque: 60 });
    return h;
  },
  /** Un texto girado y repetido, con una raya entre cada uno. Sube desde `y`. */
  lateral(l, d, c, h, cx) {
    const t = rellenar(c.texto, d), alto = c.alto ?? 13, tinta = cx.color(c.color ?? 'claro'), raya = c.raya ?? 60;
    if (!t) return 0;
    l.g.translate(h.x, h.y); l.g.rotate(-Math.PI / 2);
    let x = 0;
    for (let i = 0; i < (c.veces ?? 3); i++) {
      if (i) { l.caja(x, -alto / 2 - 1, raya, 2, tinta); x += raya + alto * 2; }
      x += l.texto(t, x, 0, { alto, color: tinta })[0] + alto * 2;
    }
    return 0;
  },
  /** Los dos escudos, uno sobre otro en la banda derecha. */
  enfrentados(l, d, c, { y }, cx) {
    if (!d.escudos) return 0;
    const lado = c.lado ?? 138, x = l.A - lado, m = lado * .16;
    l.caja(x - 6, y, 6, lado * 2, cx.color(c.filo ?? 'claro'));
    pareja(d).forEach((k, i) => { l.caja(x, y + lado * i, lado, lado, cx.color(k === 'club' ? c.nuestro : c.suyo)); ponerEscudo(l, d, k, x + m, y + lado * i + m, lado - 2 * m, c, cx); });
    return lado * 2;
  },
  /** Los nombres con su cabecera: `de`, 'suplentes' o 'goleadores'. */
  nombres(l, d, c, h, cx) {
    const ts = d[c.de];
    if (!ts?.length) return 0;
    const alto = c.alto ?? 22, cs = colores(c, cx, 'claro'), a = c.a ?? 'left', cabeza = alto * (c.cabeza ?? 1.5);
    l.texto(T[c.de], desde(h, a), h.y + cabeza, { alto: cabeza, a, color: cx.color(c.titular ?? c.color ?? 'claro') });
    return cabeza + alto * .8 + l.parrafo(ts.map((t, i) => [t, cs[i % cs.length]]), h.x, h.y + cabeza + alto * .8, h.w, { alto, a })[0];
  },
  /** El once o los convocados: dorsal y nombre, en las columnas que se pidan. */
  lista(l, d, c, h, cx) {
    const js = d[c.de ?? 'once'] ?? [];
    if (!js.length) return 0;
    const cols = c.columnas ?? 1, filas = Math.max(Math.ceil(js.length / cols), cols > 1 ? 1 : 11), paso = Math.min(h.h / filas, c.tope ?? 118), w = h.w / cols, fondo = c.casilla && cx.color(c.casilla);
    const casilla = paso - 8, alto = fondo ? casilla * .52 : paso * .7, sitio = fondo ? casilla + 22 : alto * 1.72;
    // Todos los nombres, del mismo tamaño: el que cabe para el más largo.
    const cabe = j => Math.min(c.max ?? Infinity, w - (d.dorsales ? sitio : 0) - (j.capitan ? alto * 1.6 : 12)), letra = alto * Math.max(.66, Math.min(1, ...js.map(j => cabe(j) / l.texto(j.nombre, -9999, -9999, { alto })[0])));
    js.forEach((j, i) => {
      const x = h.x + w * Math.floor(i / filas), cy = h.y + paso * (i % filas) + paso / 2, tiene = d.dorsales;
      if (fondo && tiene) l.caja(x, cy - casilla / 2, casilla, casilla, fondo);
      if (tiene) l.texto(j.dorsal ?? '–', fondo ? x + casilla / 2 : x + alto * 1.35, cy, { medio: true, alto: fondo ? alto * .84 : alto, color: cx.color(c.numero ?? 'claro/.42'), a: fondo ? 'center' : 'right', max: fondo ? casilla * .8 : alto * 1.35 });
      const nx = x + (tiene ? sitio : 0), [n, a] = l.texto(j.nombre, nx, cy, { medio: true, alto: letra, color: cx.color(c.color ?? 'claro'), max: cabe(j) });
      if (j.capitan) capitan(l, nx + n + 14 + a * .55, cy, a * .55, cx.color('acento'), cx.color('claro'));
    });
    return paso * filas;
  },
  /** El once en su sitio, sobre un campo en perspectiva. */
  campo(l, d, c, h, cx) {
    const { A, g } = l, k = cx.color, arriba = h.y, abajo = h.y + h.h, img = d.img;
    // De 0 a 100 en el campo a su punto en la imagen: el fondo, más estrecho.
    const ancho = t => A * (.33 + .15 * t), punto = (x, y) => { const t = y / 100, e = t * (.88 + .12 * t); return [A / 2 + (x - 50) / 50 * ancho(e), arriba + (abajo - arriba) * e]; };
    const zona = (...ps) => ps.map(([x, y]) => punto(x, y));
    for (let i = 0; i < 10; i++) l.trozo(zona([0, i * 10], [100, i * 10], [100, i * 10 + 10], [0, i * 10 + 10]), k(i % 2 ? 'principal/.3' : 'principal/.46'));
    g.strokeStyle = k('claro/.5');
    g.lineWidth = 3;
    const linea = (ps, cierra) => { g.beginPath(); ps.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...punto(x, y))); if (cierra) g.closePath(); g.stroke(); };
    linea([[0, 0], [100, 0], [100, 100], [0, 100]], true);
    linea([[0, 50], [100, 50]]);
    linea(Array.from({ length: 49 }, (_, i) => [50 + 14 * Math.cos(i * Math.PI / 24), 50 + 10.5 * Math.sin(i * Math.PI / 24)]), true);
    [[20, 0, 15], [36, 0, 5.5], [20, 100, -15], [36, 100, -5.5]].forEach(([x, y, f]) => linea([[x, y], [x, y + f], [100 - x, y + f], [100 - x, y]]));
    if (img.blanco) { const [x, y] = punto(50, 50); g.save(); g.globalAlpha = .13; g.translate(x, y); g.scale(1, .8); l.dentro(img.blanco, -150, -170, 300, 340); g.restore(); }
    // Del fondo hacia delante, para que cada uno tape al de detrás.
    const largo = abajo - arriba, unidad = Math.min(largo / 6, 210);
    [...d.once].sort((a, b) => a.y - b.y).forEach(j => {
      // La línea de arriba y la portería, en los extremos del campo; las demás, repartidas entre ellas.
      const t = Math.min(1, Math.max(-.1, (j.y - 14) / 76)), s = unidad * (.94 + .06 * t), pie = arriba + s + (largo - s - 8) * t, w = s * 1.14, placa = s * .27, px = A / 2 + (j.x - 50) / 50 * ancho((pie - arriba) / largo) * .97;
      l.luz(px, pie - s * .25, s * .8, k('noche'), .55);
      if (j.foto) l.jugador(j.foto, px - w * .46, pie - placa * .5, w * .92, { funde: .12 });
      else { const r = (j.portero && img.portero) || img.camiseta; if (r) l.dentro(r, px - s * .45, pie - placa * .5 - s * .92, s * .9, s * .92, { abajo: true }); }
      const corte = placa * .3, x0 = px - w / 2, y0 = pie - placa, n = d.dorsales ? placa * 1.35 : 0;
      l.trozo([[x0 + corte, y0], [x0 + w, y0], [x0 + w - corte, pie], [x0, pie]], k('claro'));
      if (n) {
        l.trozo([[x0 + corte, y0], [x0 + n, y0], [x0 + n - corte, pie], [x0, pie]], k('acento'));
        l.texto(j.dorsal ?? '–', x0 + n / 2, pie - placa / 2, { medio: true, alto: placa * .48, a: 'center', max: n - corte * 2 });
      }
      l.texto(j.nombre, (x0 + n + x0 + w) / 2 - (n ? corte / 2 : 0), pie - placa / 2, { medio: true, alto: placa * .44, color: k('noche'), a: 'center', max: w - n - corte * 2.2 });
      if (j.capitan) capitan(l, x0 + w - 2, y0, placa * .36, k('principal'), k('claro'));
    });
    return h.h;
  },
  /** Los números del jugador: [[cifra, qué es]…]. */
  cifras(l, d, c, h, cx) {
    if (!d.cifras?.length) return 0;
    const alto = c.alto ?? 84, sep = alto * .8, nombre = alto * .24;
    const anchos = d.cifras.map(([n, que]) => Math.max(l.texto(n, -9999, -9999, { alto })[0], l.texto(que, -9999, -9999, { alto: nombre })[0])), todo = anchos.reduce((s, n) => s + n + sep, -sep);
    let x = c.a === 'center' ? h.x + (h.w - todo) / 2 : h.x;
    d.cifras.forEach(([n, que], i) => {
      l.texto(n, x, h.y + alto, { alto, color: cx.color(c.color ?? 'claro') });
      l.texto(que, x, h.y + alto + nombre * 2.2, { alto: nombre, color: cx.color(c.segundo ?? 'claro/.7') });
      x += anchos[i] + sep;
      if (i < d.cifras.length - 1) l.caja(x - sep / 2 - 2, h.y, 4, alto + nombre * 2.2, cx.color('acento'));
    });
    return alto + nombre * 2.2;
  },
};
