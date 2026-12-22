/* Offline-Cache für die App-Hülle. Bei Änderungen VERSION erhöhen. */
const VERSION = 'forest-1.26.0';
const SHELL = [
  './',
  'index.html',
  'css/styles.css',
  'css/polish.css',
  'css/wand.css',
  'js/version.js',
  'js/config.js',
  'js/home-api.js',
  'js/sync.js',
  'js/haptics.js',
  'js/push.js',
  'js/recipes.js',
  'js/app/core.js',
  'js/app/mengen.js',
  'js/app/essen.js',
  'js/app/state.js',
  'js/app/pages.js',
  'js/app/steuerung.js',
  'js/app/dashboard.js',
  'js/app/ui.js',
  'js/app/actions.js',
  'js/app/personen.js',
  'js/app/zwei.js',
  'js/app/claude.js',
  'js/app/erinnern.js',
  'js/app/wand.js',
  'js/app/main.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
// Netz zuerst (immer aktuell), bei Offline aus dem Cache. Nur eigene GET-Anfragen.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // cache: 'no-cache' = am Server nachfragen statt den 10-Minuten-Browsercache von GitHub Pages zu nutzen
  // Seitenaufrufe (auch mit ?haushalt=CODE) landen als index.html im Cache – so bleibt kein Code darin liegen
  const nav = e.request.mode === 'navigate',
    key = nav ? 'index.html' : e.request;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((r) => {
        if (r.ok && r.type === 'basic') {
          const copy = r.clone();
          caches.open(VERSION).then((c) => c.put(key, copy));
        }
        return r;
      })
      .catch(() => caches.match(key).then((r) => r || caches.match('index.html'))),
  );
});

// Push-Erinnerungen anzeigen (gesendet von scripts/remind.mjs)
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (x) {
    d = { title: 'Forest Wohnung', body: e.data && e.data.text() };
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Forest Wohnung', {
      body: d.body || '',
      tag: d.tag,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      data: { url: d.url || './' },
      renotify: !!d.tag,
    }),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      for (const c of cs)
        if (c.url.startsWith(self.registration.scope)) {
          c.navigate(target);
          return c.focus();
        }
      return self.clients.openWindow(target);
    }),
  );
});
