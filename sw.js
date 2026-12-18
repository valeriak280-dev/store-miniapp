
const CACHE_PREFIX = 'ared-riga-model-images-';
const CACHE_NAME = CACHE_PREFIX + 'v2';

// Активация Service Worker
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

// Удаление устаревших версий кэша
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys.filter(key =>
        key.startsWith(CACHE_PREFIX) &&
        key !== CACHE_NAME
      ).map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// Загрузка изображений
self.addEventListener('fetch', event => {
  const request = event.request;
  const imagesPath = new URL(
    'images/models/',
    self.registration.scope
  ).href;

  // Кэшируем только фотографии моделей
  if (
    request.method !== 'GET' ||
    !request.url.startsWith(imagesPath)
  ) return;

  event.respondWith((async () => {
    let cache;

    try {
      cache = await caches.open(CACHE_NAME);

      const cached = await cache.match(request);

      if (cached) return cached;
    } catch (e) {
      console.warn('Ошибка чтения кэша:', e);
    }

    const response = await fetch(request);

    // Сохраняем только успешно загруженные изображения
    if (
      cache &&
      response.ok &&
      (response.headers.get('Content-Type') || '')
        .startsWith('image/')
    ) {
      try {
        await cache.put(request, response.clone());
      } catch (e) {
        console.warn('Ошибка сохранения:', e);
      }
    }

    return response;
  })());
});
