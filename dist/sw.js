const CACHE_PREFIX = "rusresurs-static-";
const CACHE = CACHE_PREFIX + "7ec5a92f539e";
const FILES = ["./","index.html","services.html","outsourcing.html","outstaffing.html","industries.html","personnel.html","prices.html","about.html","vacancies.html","cases.html","blog.html","faq.html","contacts.html","privacy.html","404.html","podrabotka-v-kaliningrade.html","kadrovoe-agentstvo-kaliningrad.html","rabota-na-sklade-v-kaliningrade.html","blog-autsorsing-ili-autstaffing.html","blog-kak-rasschitat-stoimost-smeny.html","blog-sezonnyj-personal.html","blog-chek-list-podryadchik.html","blog-smena-na-pishchevom-proizvodstve.html","manifest.webmanifest","offline.html","assets/css/actions.css","assets/css/cinematic.css","assets/css/crew.css","assets/css/fonts.css","assets/css/main.css","assets/css/shift.css","assets/fonts/GolosText-400-cyrillic-2.woff2","assets/fonts/GolosText-400-cyrillic-ext-1.woff2","assets/fonts/GolosText-400-latin-4.woff2","assets/fonts/GolosText-400-latin-ext-3.woff2","assets/fonts/inter-cyrillic-wght-normal.woff2","assets/fonts/inter-latin-wght-normal.woff2","assets/fonts/Oranienbaum-400-cyrillic-6.woff2","assets/fonts/Oranienbaum-400-cyrillic-ext-5.woff2","assets/fonts/Oranienbaum-400-latin-8.woff2","assets/fonts/Oranienbaum-400-latin-ext-7.woff2","assets/fonts/oswald-cyrillic-wght-normal.woff2","assets/fonts/oswald-latin-wght-normal.woff2","assets/img/favicon-120.png","assets/img/favicon-32.png","assets/img/favicon.svg","assets/img/hero-team-1024.webp","assets/img/hero-team-640.webp","assets/img/icon-192.png","assets/img/icon-512.png","assets/img/icon-maskable.png","assets/js/calculator.js","assets/js/cinematic.js","assets/js/flow.js","assets/js/hero.js","assets/js/main.js","assets/js/motion.js","assets/js/pwa.js","assets/js/ui.js","assets/js/vendor/gsap.min.js","assets/js/vendor/ScrollTrigger.min.js"];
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
