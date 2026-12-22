// Dibuja el maniquí de la convocatoria (maniqui.glsl) y le pone cada camiseta, pantalón y medias que se pueden elegir
// en INDUMENTARIA (js/config.js), a partir de la imagen de cada prenda. Deja en resources/maniqui/ el cuerpo y una capa
// por prenda, todas del mismo tamaño: la app solo las pone una encima de otra. Hace falta al cambiar una prenda:
//   node herramientas/vestir-maniqui.mjs           todas (usa Chrome; si no lo encuentra, CHROME=ruta)
//   node herramientas/vestir-maniqui.mjs prueba    rápido y en pequeño, a la carpeta que diga SALIDA
// Las prendas van en el lienzo de las de este club (resources/ropa/): de frente, cuadradas y sin fondo.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROPA, INDUMENTARIA } from '../js/config.js';

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, '..'), PRUEBA = process.argv.includes('prueba');
const DESTINO = process.env.SALIDA ?? join(RAIZ, 'resources/maniqui');
const ANCHO = PRUEBA ? 400 : 560, ALTO = Math.round(ANCHO * 2.55), PASADAS = PRUEBA ? 4 : 16;
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(r => r && existsSync(r));
if (!CHROME) throw new Error('No encuentro Chrome: indica dónde está con CHROME=ruta');

const TIPO = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const datos = ruta => `data:${TIPO[extname(ruta)]};base64,${readFileSync(join(RAIZ, ruta)).toString('base64')}`;
const capas = [['cuerpo', 0]];
for (const [zona, n] of [['medias', 1], ['pantalon', 2], ['camiseta', 3]]) {
  for (const c of [...INDUMENTARIA.zonas[zona], ...(INDUMENTARIA.portero?.zonas[zona] ?? [])]) {
    const p = ROPA.prendas[c];
    if (p?.puesta) capas.push([p.puesta.split('/').pop().replace('.webp', ''), n, datos(p.imagen), datos(p.espalda ?? p.imagen)]);
  }
}
if (INDUMENTARIA.portero?.guantes) capas.push([INDUMENTARIA.portero.guantes.split('/').pop().replace('.webp', ''), 4]);

// En la página: compila el dibujo y lo pinta por franjas, varias veces con el píxel movido, para que los bordes salgan suaves.
async function pintar(fuente, ANCHO, ALTO, PASADAS, [, capa, delante, detras]) {
  const lienzo = new OffscreenCanvas(ANCHO, ALTO), gl = lienzo.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  if (!globalThis.programa) {
    const parte = (tipo, texto) => { const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, parte(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0,1);}'));
    gl.attachShader(p, parte(gl.FRAGMENT_SHADER, fuente.replace('CAPA', capa))); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); globalThis.uni = n => gl.getUniformLocation(p, n);
  }
  const textura = async (hueco, src) => {
    const im = new Image(); im.src = src; await im.decode();
    const c = new OffscreenCanvas(2048, 2048); c.getContext('2d').drawImage(im, 0, 0, 2048, 2048);
    gl.activeTexture(gl.TEXTURE0 + hueco); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };
  if (delante) { await textura(0, delante); await textura(1, detras); }
  gl.viewport(0, 0, ANCHO, ALTO); gl.enable(gl.SCISSOR_TEST);
  gl.uniform2f(uni('tam'), ANCHO, ALTO); gl.uniform1i(uni('cero'), 0); gl.uniform1i(uni('delante'), 0); gl.uniform1i(uni('detras'), 1);
  const suma = new Float32Array(ANCHO * ALTO * 4), px = new Uint8Array(ANCHO * ALTO * 4), FRANJA = 102;
  for (let k = 0; k < PASADAS; k++) {
    gl.uniform2f(uni('mover'), ((k + .5) * .7548777) % 1 - .5, ((k + .5) * .5698403) % 1 - .5);
    for (let y = 0; y < ALTO; y += FRANJA) { gl.scissor(0, y, ANCHO, FRANJA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
    gl.readPixels(0, 0, ANCHO, ALTO, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]; suma[i] += px[i] * a; suma[i + 1] += px[i + 1] * a; suma[i + 2] += px[i + 2] * a; suma[i + 3] += a; }
  }
  const im = new ImageData(ANCHO, ALTO);
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const o = ((ALTO - 1 - y) * ANCHO + x) * 4, d = (y * ANCHO + x) * 4, a = suma[o + 3];
    if (a) for (let c = 0; c < 3; c++) im.data[d + c] = suma[o + c] / a;
    im.data[d + 3] = a / PASADAS;
  }
  const c = new OffscreenCanvas(ANCHO, ALTO); c.getContext('2d').putImageData(im, 0, 0);
  const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: .86 })).arrayBuffer());
  let s = ''; for (const v of b) s += String.fromCharCode(v);
  return btoa(s);
}

mkdirSync(DESTINO, { recursive: true });
/** Cada capa, en su propio Chrome: a la vez y sin estorbarse. */
async function capa(c) {
  const perfil = mkdtempSync(join(tmpdir(), 'maniqui-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--ignore-gpu-blocklist', '--use-angle=gl', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    const puerto = await new Promise((ok, mal) => { let t = ''; chrome.stderr.on('data', d => { const m = (t += d).match(/ws:\/\/[^:]+:(\d+)/); if (m) ok(m[1]); }); chrome.on('exit', () => mal(new Error('Chrome se ha cerrado'))); });
    const pagina = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find(x => x.type === 'page');
    const ws = new WebSocket(pagina.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
    const r = await new Promise(ok => { ws.onmessage = e => ok(JSON.parse(e.data).result);
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { awaitPromise: true, returnByValue: true,
        expression: `(${pintar})(${JSON.stringify(readFileSync(join(AQUI, 'maniqui.glsl'), 'utf8'))},${ANCHO},${ALTO},${PASADAS},${JSON.stringify(c)})` } })); });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    ws.close(); writeFileSync(join(DESTINO, `${c[0]}.webp`), Buffer.from(r.result.value, 'base64'));
    console.log(`✓ ${c[0]}.webp`);
  } finally { chrome.kill(); await new Promise(r => setTimeout(r, 400)); try { rmSync(perfil, { recursive: true, force: true }); } catch { /* lo limpia el sistema */ } }
}
const cola = capas.filter(c => !process.env.SOLO || process.env.SOLO.split(',').includes(c[0]));
await Promise.all([0, 1].map(async () => { while (cola.length) await capa(cola.shift()); }));
