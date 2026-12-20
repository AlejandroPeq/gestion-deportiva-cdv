// Service worker: la app arranca desde el móvil, también sin conexión.
// Al publicar, .github/workflows/publicar.yml cambia VERSION por la de la app (AAAA.MM.N) y los móviles
// se actualizan. En local, súbela a mano para probar una actualización.
const VERSION = '2026-12-21.4';
const APP = `cdv-app-${VERSION}`;
const CDN = 'cdv-cdn-v1';

const ARCHIVOS = [
  './', 'css/app.css', 'manifest.webmanifest', 'resources/iconos/icono.svg', 'resources/iconos/icono-192.png',
  'resources/fonts/google-sans-latin.woff2', 'resources/fonts/google-sans-latin-ext.woff2',
  'js/app.js', 'js/ui.js', 'js/datos.js', 'js/avisos.js', 'js/identidad.js', 'js/calculos.js', 'js/normativa.js', 'js/config.js', 'js/campos.js', 'js/marca.js', 'js/formularios.js',
  'js/fluido.js', 'js/particulas.js', 'js/graficos.js', 'js/insights.js', 'js/excel.js', 'js/pdf.js', 'js/informe.js', 'js/vistas/cromo.js', 'js/vistas/portada.js', 'js/vistas/comunes.js', 'js/vistas/inicio.js', 'js/vistas/plantilla.js', 'js/vistas/jugador.js', 'js/vistas/tecnico.js', 'js/vistas/multas.js', 'js/vistas/podio-multas.js',
  'js/vistas/partidos.js', 'js/vistas/temporada.js', 'js/vistas/clasificacion.js', 'js/vistas/jornadas.js', 'js/vistas/partido.js', 'js/vistas/alineacion.js', 'js/vistas/apuntes.js', 'js/vistas/convocatoria.js', 'js/vistas/lecturas.js', 'js/vistas/estadisticas.js',
  // Entrenos (solo gestores): se guardan igual, para usarlos en el campo sin cobertura.
  'css/entrenos.css', 'js/ejercicios.js', 'js/entrenos/ayuda.js', 'js/entrenos/animaciones.js', 'js/escenas.js', 'js/fecha.js', 'js/vistas/escenas-datos.js', 'js/entrenos/estilos.js', 'js/entrenos/iconos.js', 'js/entrenos/campo.js', 'js/entrenos/catalogo.js', 'js/entrenos/datos.js', 'js/entrenos/formularios.js', 'js/entrenos/hoja.js',
  'js/vistas/entrenos.js', 'js/vistas/entreno.js', 'js/vistas/pizarra.js', 'js/vistas/directo.js',
];

self.addEventListener('install', e => {
  // cache: 'reload' evita guardar copias antiguas de la caché HTTP del navegador.
  e.waitUntil(caches.open(APP).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))));
});
// La versión nueva espera a que la app lo pida (js/app.js) o a que se cierre. Si entrara con la
// app abierta, se mezclarían ficheros de las dos versiones y algunas pantallas no abrirían.
self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(c => c.startsWith('cdv-') && c !== APP && c !== CDN).map(c => caches.delete(c))))
    .then(() => self.clients.claim()));
});

async function deCache(peticion, nombre, guardar) {
  const cache = await caches.open(nombre);
  const guardada = await cache.match(peticion, { ignoreVary: true });
  if (guardada) return guardada;
  // 'no-cache': si falta un fichero de la app, que no llegue una copia antigua del navegador.
  const r = await fetch(peticion, nombre === APP ? { cache: 'no-cache' } : undefined);
  if (guardar && r.ok) cache.put(peticion, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate' && url.origin === location.origin) e.respondWith(deCache('./', APP));
  else if (url.origin === location.origin) e.respondWith(deCache(request, APP, true));
  // La librería lleva la versión en la URL: nunca cambia.
  else if (url.hostname === 'cdn.jsdelivr.net') e.respondWith(deCache(request, CDN, true));
  // Los datos de Supabase no pasan por aquí: los guarda la app (js/datos.js).
});

// ---- Avisos push (los envía supabase/functions/enviar-push) -------------------
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch { /* sin contenido: se muestra un aviso genérico */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.titulo ?? 'CDV Aficionado A', {
      body: d.texto ?? 'Hay novedades del equipo.', lang: 'es',
      icon: 'resources/iconos/icono-192.png',
      ...(d.tema && { tag: d.tema, renotify: true }), // uno nuevo del mismo tema sustituye al anterior
      data: { url: d.url ?? '#/inicio' },
    }),
    self.clients.matchAll({ type: 'window' }).then(cs => cs.forEach(c => c.postMessage('aviso'))),
  ]));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url ?? './', self.registration.scope).href;
  e.waitUntil((async () => {
    const [abierta] = await self.clients.matchAll({ type: 'window' });
    try { if (abierta) { await abierta.focus(); await abierta.navigate(url); return; } } catch { /* se abre una nueva */ }
    await self.clients.openWindow(url);
  })());
});
