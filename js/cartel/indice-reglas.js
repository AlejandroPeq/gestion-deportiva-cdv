// De los ficheros de resources/carteles/ a la lista de diseños. Lo usan la app (js/cartel/indice.js) y, al publicar,
// herramientas/indice-carteles.mjs: por eso no toca ni la pantalla ni la red.

// Lo que dice el principio del nombre de una imagen: «previa-noche.jpg» sale solo en Match day. Sin eso, sale en todas.
const CLASES = { once: ['ONCE'], previa: ['PREVIA'], matchday: ['PREVIA'], resultado: ['RESULTADO'], proximo: ['PROXIMO'], victoria: ['VICTORIA'], convocatoria: ['CONVOCATORIA'], lista: ['CONVOCATORIA'], jugador: ['JUGADOR'], partido: ['PREVIA', 'RESULTADO', 'PROXIMO', 'VICTORIA'] };
const IMAGEN = /\.(jpe?g|png|webp)$/i, HISTORIA = /[-_ ]historia$/i;
const sinTildes = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * `ficheros`: los nombres de la carpeta, sin subcarpetas; `jsons`: Map de cada .json a lo que lleva dentro (null si está mal).
 * Una imagen es un diseño por sí sola; con «-historia» al final, es la versión alta de otra. Un .json con `capas` es una
 * plantilla; sin ellas, los ajustes de la imagen que se llama igual.
 */
export function ordenar(ficheros, jsons, tipos) {
  const nombres = ficheros.filter(f => !/^[._]/.test(f)), imagenes = nombres.filter(f => IMAGEN.test(f)), base = f => f.replace(/\.[^.]+$/, ''), altas = new Map(), ds = [];
  for (const f of imagenes) if (HISTORIA.test(base(f))) altas.set(base(f).replace(HISTORIA, '').toLowerCase(), f);
  const sueltas = imagenes.filter(f => !HISTORIA.test(base(f)) ), vistas = new Set(sueltas.map(f => base(f).toLowerCase()));
  for (const [k, f] of altas) if (!vistas.has(k)) sueltas.push(f); // solo está la alta: vale para los dos formatos
  const suyos = new Set();
  for (const f of sueltas) {
    const id = base(f), k = id.replace(HISTORIA, ''), ajustes = nombres.find(n => /\.json$/i.test(n) && base(n).toLowerCase() === k.toLowerCase()), j = (ajustes && jsons.get(ajustes)) || {};
    if (ajustes) suyos.add(ajustes);
    const partes = k.split(/[-_ ]+/), para = CLASES[sinTildes(partes[0])], resto = (para && partes.length > 1 ? partes.slice(1) : partes).join(' '), { capas, ...mas } = j;
    ds.push({ orden: 500, para: para ?? tipos, ...mas, nombre: j.nombre ?? resto.charAt(0).toUpperCase() + resto.slice(1), id: f, imagen: f, historia: altas.get(k.toLowerCase()) });
  }
  for (const f of nombres) {
    const j = jsons.get(f);
    if (/\.json$/i.test(f) && f !== 'indice.json' && !suyos.has(f) && j?.capas) ds.push({ id: base(f), nombre: j.nombre ?? base(f), para: j.para ?? tipos, orden: j.orden ?? 400, sinFoto: !!j.sinFoto });
  }
  return ds.map(d => ({ ...d, para: [d.para].flat().filter(t => tipos.includes(t)) })).filter(d => d.para.length).sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es'));
}
