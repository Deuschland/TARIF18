const CACHE_NAME = 'tarif-cache';
const FILES_TO_CACHE = [
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './icon-192.png'
];

// Встановлення SW і кешування всіх файлів
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(FILES_TO_CACHE))
  );
  self.skipWaiting(); // одразу активуємо новий SW
});

// Активація SW і очищення старих кешів
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.map(key => {
        if (key !== CACHE_NAME) {
          return caches.delete(key);
        }
      }))
    )
  );
  self.clients.claim();
});

// Гібридна стратегія: офлайн за замовчуванням + фонове оновлення
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      // Запускаємо фонове оновлення, якщо є інтернет
      const updateCache = fetch(event.request)
        .then(networkResponse => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, networkResponse.clone());
            });
          }
          return networkResponse;
        })
        .catch(() => null); // ігноруємо помилки, якщо офлайн

      // Якщо є кеш — віддаємо його одразу, оновлення йде у фоні
      return cachedResponse || updateCache;
    })
  );
});