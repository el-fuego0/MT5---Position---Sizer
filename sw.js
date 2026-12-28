const CACHE = 'mt5-position-sizer-v41-broker-specs-history-risk';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/el-fuego-mark-white.png',
  '/select-ui.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always try the live document first so installed PWAs don't get trapped
  // on a stale cached launch page. Fall back to the cached app shell offline.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const live = await fetch(request);
        if (live && live.ok) {
          const cache = await caches.open(CACHE);
          cache.put('/index.html', live.clone());
          return live;
        }
      } catch (error) {
        // Offline: use the saved app shell below.
      }
      const cache = await caches.open(CACHE);
      return (await cache.match('/index.html')) ||
             (await cache.match('/')) ||
             Response.error();
    })());
    return;
  }

  // Cache-first for same-origin static assets; update the cache in the
  // background when the network is available.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) {
      fetch(request).then(response => {
        if (response && response.ok) cache.put(request, response.clone());
      }).catch(() => {});
      return cached;
    }
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  })());
});
