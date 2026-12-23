// Cache limitado ao próprio aplicativo; os registros privados continuam no localStorage.
const CACHE_PREFIX = 'partiu-vivi-' + self.registration.scope + '-';
const CACHE = CACHE_PREFIX + 'v1';
const FILES = [
 './', './index.html', './css/styles.css', './js/app.js',
 './manifest.webmanifest', './assets/icon-192.png',
 './assets/icon-512.png', './assets/icon-maskable.png'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }
  // Atualiza arquivos com a rede quando disponível; usa cópia local se estiver offline.
  if (!FILES.some(file => new URL(file,self.registration.scope).href===url.href)) return;
  event.respondWith(fetch(request).then(response => {
    if(response.ok) {
      const copy=response.clone();
      event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)));
    }
    return response;
  }).catch(() => caches.match(request)));
});
