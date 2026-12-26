// Service worker: la app arranca desde el móvil, también sin conexión.
// Al publicar, .github/workflows/publicar.yml cambia VERSION por la de la app (AAAA.MM.N) y los móviles
// se actualizan. En local, súbela a mano para probar una actualización.
const VERSION = '2026-12-25.9';
const APP = `cdv-app-${VERSION}`;

const ARCHIVOS = [
  './', 'css/app.css', 'css/menu-fila.css', 'css/escritorio.css', 'css/mesa.css', 'manifest.webmanifest', 'resources/iconos/icono.svg', 'resources/iconos/icono-192.png',
  'resources/fonts/google-sans-latin.woff2', 'resources/fonts/google-sans-latin-ext.woff2',
  'js/app.js', 'js/carga.js', 'js/ui.js', 'js/recortes.js', 'js/recortes-tarea.js', 'js/datos.js', 'js/vendor/supabase.js', 'js/avisos.js', 'js/identidad.js', 'js/visita.js', 'js/personas.js', 'js/calculos.js', 'js/normativa.js', 'js/normas.js', 'css/normas.css', 'js/config.js', 'js/novedades.js', 'js/actualizar.js', 'js/campos.js', 'js/marca.js', 'js/formularios.js', 'js/fecha.js',
  'js/fluido.js', 'js/tiras.js', 'js/menu.js', 'js/escritorio.js', 'js/escritorio/clasificacion.js', 'js/escritorio/cuotas.js', 'js/escritorio/disponibilidad.js', 'js/escritorio/evento.js', 'js/escritorio/eventos.js', 'js/escritorio/inicio.js', 'js/escritorio/multas.js', 'js/escritorio/partido.js', 'js/escritorio/partidos.js', 'js/escritorio/piezas.js', 'js/escritorio/plantilla.js', 'js/escritorio/tecnicos.js', 'js/pendientes.js', 'js/particulas.js', 'js/retratos.js', 'js/retratos-tarea.js', 'js/graficos.js', 'js/insights.js', 'js/excel.js', 'js/excel-hojas.js', 'js/excel-propio.js', 'js/excel-ventana.js', 'js/pdf.js', 'js/papel.js', 'js/informe.js', 'js/cartel.js', 'js/cartel/lienzo.js', 'js/cartel/disenos.js', 'js/cartel/piezas.js', 'js/cartel/datos.js', 'js/cartel/disenador.js', 'js/cartel/indice.js', 'js/cartel/indice-reglas.js', 'js/cartel/suelta.js', 'js/cartel/recorte.js', 'js/cartel/tinta.js', 'js/cartel/figuras.js', 'js/cartel/avance.js', 'js/cartel/figuras-tarea.js', 'js/vistas/imagenes.js', 'css/cartel.css', 'resources/fonts/cartel-cdv.woff2', 'js/vistas/cromo.js', 'js/vistas/portada.js', 'js/vistas/comunes.js', 'js/vistas/inicio.js', 'js/vistas/plantilla.js', 'js/vistas/jugador.js', 'js/vistas/tecnico.js', 'js/vistas/multas.js', 'js/vistas/podio-multas.js', 'js/vistas/multas-mes.js',
  'js/vistas/partidos.js', 'js/vistas/temporada.js', 'js/vistas/clasificacion.js', 'js/vistas/fotos.js', 'js/fotos.js', 'js/fotos/estilos.js', 'js/fotos/visor.js', 'js/fotos/subir.js', 'js/fotos/preparar.js', 'js/fotos/recortar.js', 'js/vistas/fotos-partido.js', 'css/fotos.css', 'js/vistas/jornadas.js', 'js/vistas/partido.js', 'js/vistas/alineacion.js', 'js/vistas/apuntes.js', 'js/vistas/convocatoria.js', 'js/vistas/lecturas.js', 'js/vistas/estadisticas.js',
  'js/indumentaria.js', 'js/camisetas.js', 'js/tiempo.js', 'js/directo.js', 'js/directo/estilos.js', 'js/directo/momentos.js', 'js/directo/piezas.js', 'js/directo/mando.js', 'js/directo/gol.js', 'js/directo/canal.js', 'js/directo/viendo.js', 'js/vistas/partido-directo.js', 'css/directo.css', 'js/gestores.js', 'js/disponibilidad.js', 'js/asistencia.js', 'js/lista.js', 'css/lista.css', 'js/asistencia-piezas.js', 'js/vistas/asistencia.js', 'css/asistencia.css', 'js/vistas/disponibilidad.js', 'css/cuotas.css', 'js/cuotas.js', 'js/cuotas/calculos.js', 'js/cuotas/estilos.js', 'js/cuotas/formularios.js', 'js/vistas/cuotas.js',
  'css/wrapped.css', 'resources/fonts/rotulo-cdv.woff2', 'js/wrapped.js', 'js/wrapped/calculos.js', 'js/wrapped/escenas.js', 'js/wrapped/visor.js', 'js/wrapped/particulas.js', 'js/wrapped/carta.js', 'js/wrapped/imagen.js',
  'css/cumples.css', 'js/cumples.js', 'css/regalos.css', 'js/vistas/regalos.js', 'resources/iconos/escudo-blanco.svg',
  'css/ropa.css', 'js/ropa/calculos.js', 'js/ropa/estilos.js', 'js/ropa/dibujos.js', 'js/ropa/piezas.js', 'js/ropa/formularios.js', 'js/ropa/informe.js', 'resources/fonts/dorsal-cdv.woff2',
  'resources/ropa/camiseta-partido-azul.svg', 'resources/ropa/camiseta-partido-azul-espalda.svg', 'resources/maniqui/cuerpo.webp', 'resources/maniqui/camiseta-partido-azul.webp', 'resources/maniqui/camiseta-partido-blanca.webp', 'resources/maniqui/pantalon-azul-partido.webp', 'resources/maniqui/pantalon-blanco-partido.webp', 'resources/maniqui/pantalon-rojo-partido.webp', 'resources/maniqui/medias-azul.webp', 'resources/maniqui/medias-rojas.webp',
  'resources/ropa/camiseta-portero-rosa.svg', 'resources/maniqui/camiseta-portero-rosa.webp', 'resources/ropa/camiseta-portero-verde.svg', 'resources/maniqui/camiseta-portero-verde.webp', 'resources/ropa/pantalon-portero-rosa.svg', 'resources/maniqui/pantalon-portero-rosa.webp', 'resources/ropa/pantalon-portero-verde.svg', 'resources/maniqui/pantalon-portero-verde.webp', 'resources/ropa/medias-portero-rosas.svg', 'resources/maniqui/medias-portero-rosas.webp', 'resources/ropa/medias-portero-verdes.svg', 'resources/maniqui/medias-portero-verdes.webp', 'resources/maniqui/guantes.webp', 'resources/ropa/camiseta-portero-rosa-espalda.svg', 'resources/ropa/camiseta-portero-verde-espalda.svg',
  'resources/ropa/camiseta-partido-blanca.svg', 'resources/ropa/camiseta-partido-blanca-espalda.svg', 'resources/ropa/pantalon-azul-partido.svg', 'resources/ropa/pantalon-rojo-partido.svg', 'resources/ropa/pantalon-blanco-partido.svg', 'resources/ropa/camiseta.svg', 'resources/ropa/camiseta-espalda.svg', 'resources/ropa/medias-azul.svg', 'resources/ropa/medias-rojas.svg', 'resources/ropa/sudadera.svg', 'resources/ropa/sudadera-espalda.svg', 'resources/ropa/sudadera-entrenamiento.svg', 'resources/ropa/sudadera-entrenamiento-espalda.svg', 'resources/ropa/pantalon-chandal.svg', 'resources/ropa/espinilleras.svg', 'resources/ropa/dni.svg', 'resources/ropa/abrigo.svg', 'resources/ropa/abrigo-espalda.svg', 'resources/ropa/mochila.svg', 'resources/ropa/otra.svg', 'js/vistas/ropa.js', 'js/vistas/ideas.js', 'js/vistas/musica.js', 'js/musica.js', 'js/musica/formularios.js', 'css/musica.css', 'js/guia/escenas-ropa.js',
  'css/eventos.css', 'js/eventos.js', 'js/eventos/calculos.js', 'js/eventos/estilos.js', 'js/eventos/formularios.js', 'js/eventos/informe.js', 'js/vistas/eventos.js', 'js/vistas/evento.js',
  'css/guia.css', 'js/guia.js', 'js/escenas.js', 'js/guia/temas.js', 'js/guia/piezas.js', 'js/guia/escenas-equipo.js', 'js/guia/escenas-datos.js', 'js/guia/escenas-gestores.js', 'js/guia/escenas-entrenos.js', 'js/guia/escenas-cuotas.js', 'js/guia/escenas-estrategia.js', 'resources/iconos/icono-180.png',
  // Desafíos.
  'css/juegos.css', 'js/juegos/base.js', 'js/juegos/apuesta.js', 'js/juegos/campo.js', 'js/juegos/liga.js', 'js/juegos/reto.js', 'js/vistas/juego-pronostico.js', 'js/vistas/juego-reto.js', 'js/vistas/juegos-clasificacion.js', 'js/juegos/cara.js', 'js/juegos/compartir.js', 'js/juegos/entrenador.js', 'js/juegos/estilos.js', 'js/juegos/imagen.js', 'js/juegos/inicio.js', 'js/juegos/piezas.js', 'js/juegos/quien.js', 'js/vistas/juegos.js', 'js/vistas/juego-cara.js', 'js/vistas/juego-entrenador.js', 'js/vistas/juego-quien.js', 'resources/fonts/cartel/anton.woff2',
  // Entrenos (solo gestores): se guardan igual, para usarlos en el campo sin cobertura.
  'css/entrenos.css', 'js/ejercicios.js', 'js/entrenos/estilos.js', 'js/entrenos/iconos.js', 'js/entrenos/campo.js', 'js/entrenos/catalogo.js', 'js/entrenos/datos.js', 'js/entrenos/agenda.js', 'js/entrenos/formularios.js', 'js/entrenos/hoja.js',
  'js/vistas/entrenos.js', 'js/vistas/entreno.js', 'js/vistas/pizarra.js', 'js/vistas/directo.js',
  // Inteligencia deportiva (solo gestores), dentro de Datos.
  'css/inteligencia.css', 'js/vistas/inteligencia.js', 'js/vistas/pestanas-datos.js', 'js/inteligencia/estilos.js', 'js/inteligencia/piezas.js', 'js/inteligencia/calculos.js', 'js/inteligencia/simular.js', 'js/inteligencia/plantel.js', 'js/inteligencia/equipo.js', 'js/inteligencia/simulador.js', 'js/inteligencia/vestuario.js', 'js/inteligencia/adn.js',
  // La previa del rival (solo gestores), en la ficha del partido.
  'css/previa.css', 'js/vistas/previa.js', 'js/previa/boton.js', 'js/previa/estilos.js', 'js/previa/datos.js', 'js/previa/detalle.js', 'js/previa/masdatos.js', 'js/previa/sanciones.js', 'js/previa/calculos.js', 'js/previa/hoja.js',
  // Valorar a los jugadores tras el partido, y sus resultados (solo los gestores).
  'css/valorar.css', 'js/vistas/valorar.js', 'js/vistas/valoraciones.js', 'js/escritorio/valoraciones.js', 'js/valorar/estilos.js', 'js/valorar/datos.js', 'js/valorar/inicio.js', 'js/valorar/piezas.js', 'js/valorar/resultados.js',
  // Entrenos de la plantilla: la semana y la estrategia, para repasarla también sin cobertura.
  'css/vestuario.css', 'js/entrenos/estilos-vestuario.js', 'js/entrenos/vestuario.js', 'js/entrenos/viva.js', 'js/vistas/vestuario.js', 'js/vistas/jugada.js',
];

self.addEventListener('install', e => {
  // cache: 'reload' evita guardar copias antiguas de la caché HTTP del navegador.
  e.waitUntil(caches.open(APP).then(c => Promise.all(ARCHIVOS.map(async a => {
    const r = await fetch(a, { cache: 'reload' });
    if (!r.ok) throw new Error(`${a}: ${r.status}`);
    await c.put(a, sinMemoria(r));
  }))));
});
// GitHub Pages deja que el navegador reutilice cada fichero 10 minutos sin preguntar. Al actualizar,
// eso puede mezclar ficheros viejos y nuevos y dejar la app sin arrancar. Con 'no-cache' siempre se pregunta aquí.
function sinMemoria(r) {
  const headers = new Headers(r.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers });
}
// La versión nueva espera a que la app lo pida (js/app.js) o a que se cierre. Si entrara con la
// app abierta, se mezclarían ficheros de las dos versiones y algunas pantallas no abrirían.
self.addEventListener('message', e => { if (e.data === 'activar') self.skipWaiting(); });

self.addEventListener('activate', e => {
  // Las copias antiguas se apuntan ahora y se borran unos segundos después: son cientos de ficheros y, justo entonces, la app se
  // está abriendo con la versión nueva. Si el móvil para esto antes, se borran en la siguiente actualización.
  caches.keys().then(claves => setTimeout(() => claves.filter(c => c.startsWith('cdv-') && c !== APP).forEach(c => caches.delete(c)), 6000));
  e.waitUntil(self.clients.claim());
});

async function deCache(peticion, guardar) {
  const cache = await caches.open(APP);
  const guardada = await cache.match(peticion, { ignoreVary: true });
  if (guardada) return guardada;
  // 'no-cache': si falta un fichero de la app, que no llegue una copia antigua del navegador.
  const r = await fetch(peticion, { cache: 'no-cache' });
  if (!r.ok) return r;
  const propia = sinMemoria(r);
  if (guardar) cache.put(peticion, propia.clone());
  return propia;
}

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // El recorte de fotos pesa mucho: lo guarda js/cartel/figuras-tarea.js aparte, para no repetirlo en cada versión.
  if (/\/resources\/recorte\/.+\.(onnx|wasm)$/.test(url.pathname)) return;
  if (request.mode === 'navigate' && url.origin === location.origin) e.respondWith(deCache('./'));
  else if (url.origin === location.origin) e.respondWith(deCache(request, true));
  // Los datos de Supabase no pasan por aquí: los guarda la app (js/datos.js).
});

// ---- Avisos push (los envía supabase/functions/enviar-push) -------------------
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch { /* sin contenido: se muestra un aviso genérico */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.titulo ?? 'Nuevo aviso', {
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
