const scope = new URL(self.registration.scope);
const inScope = url => url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
const file = name => new URL(name, scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (let offset = 0; offset < FILES.length; offset += 10) {
      await cache.addAll(FILES.slice(offset, offset + 10).map(name => file(name)));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !inScope(url)) return;
  const page = request.mode === 'navigate';
  const asset = url.pathname.startsWith(scope.pathname + 'assets/');
  if (!page && !asset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (asset && !url.search && response.ok && response.type === 'basic') {
        await cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    } catch (error) {
      const match = await cache.match(url.pathname);
      if (match) return match;
      if (page) return cache.match(file('offline.html'));
      return Response.error();
    }
  })());
});
