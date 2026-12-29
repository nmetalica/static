// Guarda la app en el móvil para usarla sin conexión. Cambia VERSION al actualizar los archivos.
const VERSION = 'v11-2026-12-29';
const FILES = ['./', 'index.html', 'rutina.html', 'comidas.html', 'guiado.html', 'golf.html', 'golf.js', 'golf-swing.js', 'golf-trazador.js', 'golf.css', 'golf-iconos.js', 'golf-mapa.js', 'marcador.css', 'progreso.html', 'progreso.js', 'musculos.js', 'golf-plan.js', 'ultimo.js', 'golf-puente-worker.js', 'medidas.html', 'resumen.html', 'copia.html', 'app.css', 'store.js', 'icons.js', 'plan.js', 'figs.js', 'guiado.js', 'medidas.js', 'resumen.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'nube-entreno.js', 'golf-inicio.html', '../biblioteca/nube.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Primero lo guardado (funciona sin cobertura); de fondo, si hay red, se actualiza la copia.
self.addEventListener('fetch', e => {
  // GitHub y el puente de GolfKit no pasan por aquí: sin red deben fallar, no recibir la portada.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true});
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || c.match('index.html');
  }));
});
