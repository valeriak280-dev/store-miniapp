const CACHE_PREFIX = 'ared-riga-model-images-';
const CACHE_NAME = CACHE_PREFIX + 'v3';

// Установка
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

// Активация и очистка старого кэша
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith(CACHE_PREFIX) &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );
    } catch (err) {
      console.warn('Ошибка очистки кэша:', err);
    }

    await self.clients.claim();
  })());
});

// Кэширование фотографий моделей
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !url.pathname.includes('/images/models/') ||
    request.destination !== 'image'
  ) return;

  event.respondWith(loadImage(request));
});

async function loadImage(request) {
  let cache = null;

  // Проверяем наличие фотографии в кэше
  try {
    cache = await caches.open(CACHE_NAME);

    const cached = await cache.match(request);

    if (cached && cached.ok) {
      return cached;
    }
  } catch (err) {
    console.warn('Ошибка чтения кэша:', err);
  }

  // Загружаем фотографию напрямую
  const response = await fetch(request);

  // Сохраняем успешно загруженную фотографию
  if (
    cache &&
    response.ok &&
    (response.headers.get('Content-Type') || '')
      .startsWith('image/')
  ) {
    try {
      await cache.put(request, response.clone());
    } catch (err) {
      console.warn('Ошибка записи в кэш:', err);
    }
  }

  return response;
}
