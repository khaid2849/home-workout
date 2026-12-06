/*
 * sw.js — service worker: makes the app installable, keeps it working offline and shows push
 * notifications sent by the reminder scheduler (see reminders.py).
 *
 * Caching: network first (you always get the latest files when online), cache as the offline
 * fallback. Bump CACHE when the precache list changes.
 */
const CACHE = 'home-workout-v1';
const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'fonts/fonts.css',
  'fonts/BeVietnamPro-400-latin.woff2',
  'fonts/BeVietnamPro-400-vietnamese.woff2',
  'fonts/BeVietnamPro-500-latin.woff2',
  'fonts/BeVietnamPro-500-vietnamese.woff2',
  'fonts/BeVietnamPro-600-latin.woff2',
  'fonts/BeVietnamPro-600-vietnamese.woff2',
  'fonts/BeVietnamPro-700-latin.woff2',
  'fonts/BeVietnamPro-700-vietnamese.woff2',
  'fonts/Oswald-400-700-latin.woff2',
  'fonts/Oswald-400-700-vietnamese.woff2',
  'js/figure.js',
  'js/exercises.js',
  'js/program.js',
  'js/locales/en.js',
  'js/locales/vi.js',
  'js/app.js',
  'icons/icon-192.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (req.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (url.pathname.startsWith(scope.pathname + 'api/')) return; // API: always live
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const title = data.title || 'Home Workout';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    tag: data.tag || undefined,
    renotify: !!data.tag,
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    data: { url: data.url || './' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data && event.notification.data.url || './', self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus();
      return self.clients.openWindow(target);
    })
  );
});
