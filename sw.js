// Bump the cache version when replacing an image at the same URL.
const cachePrefix = 'disc-v43-images-';
const cacheName = cachePrefix + '1';
const artworkPath = new URL('assets/hd/', self.registration.scope).pathname;

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function loadArtwork(event) {
  const {request} = event;
  let cache;
  try {
    cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch {
    // A storage failure should still allow the image to load from the network.
  }

  const response = await fetch(request);
  if (cache && response.status === 200 && response.headers.get('content-type')?.startsWith('image/')) {
    // Keep the worker alive for the cache write while the browser receives the image.
    event.waitUntil(cache.put(request, response.clone()).catch(() => {
      // Browsers may deny storage or run out of space.
    }));
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.headers.has('range') ||
      url.origin !== self.location.origin || !url.pathname.startsWith(artworkPath)) return;

  event.respondWith(loadArtwork(event));
});
