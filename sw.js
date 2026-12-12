/* Offline-Cache für die App-Hülle. Bei Änderungen VERSION erhöhen. */
const VERSION = 'forest-0.8.1';
const SHELL = ['./', 'index.html', 'css/styles.css', 'css/polish.css', 'js/version.js', 'js/config.js', 'js/home-api.js', 'js/sync.js', 'js/haptics.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Netz zuerst (immer aktuell), bei Offline aus dem Cache. Nur eigene GET-Anfragen.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
