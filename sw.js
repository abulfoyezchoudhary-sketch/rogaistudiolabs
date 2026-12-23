const CACHE_NAME = 'rogaistudio-ai-shell-v9.0';
const SHELL_ASSETS = ['/', '/index.html', '/app.js?v=9.0', '/chat.js?v=8.1', '/task-engine.js?v=8.1', '/scene3d.js?v=8.1', '/rog-video-engine.js', '/manifest.json', '/logo.png', '/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL_ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Never cache API responses or Owner-Only vault routes in Service Worker
  if (
    event.request.method !== 'GET' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/text-garden') ||
    url.pathname.startsWith('/private-assets/') ||
    url.pathname.startsWith('/plugins/')
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' }).catch(() => caches.match(event.request))
  );
});
