const CACHE = 'tictactoe';

async function precache() {
  const files = await (await fetch('precache.json')).json();
  await (await caches.open(CACHE)).addAll(files.map((file) => new Request(file, { cache: 'reload' })));
}

// Network first, so updates appear immediately; the cache serves offline play.
async function respond(request) {
  // Saved without the version in its URL, a file replaces its older versions.
  const { origin, pathname } = new URL(request.url);
  const key = origin + pathname;
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(key, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(key);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET' && new URL(request.url).origin === self.location.origin) {
    event.respondWith(respond(request));
  }
});
