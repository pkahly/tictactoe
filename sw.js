/**
 * Saves one version of the game, and serves it with or without a connection.
 * Made by stamp-game from web-game-kit. Change it there.
 */
const GAME = "tictactoe";
/** The hash of each file. */
const FILES = {"data/minimax.json":"O8/Cpal/Xr0rVkKlZyHw82LV0cYdJ5oliZQAFzs3wbc=","icons/apple-touch-icon.png":"S3LGTBXtPJYu200WSKPeaUIUlANXYXJ036jy6cF0N68=","icons/icon-192.png":"NFNf0JyrwAB8AVefru7w3bGTDWoTLA3SwvG0exhT9nY=","icons/icon-512.png":"qoefmlyMeUJHAoGzd09kalVb0Y1Z0RHc9SnrF4Hatfs=","index.html":"JMI3Z1P/I8TETKHW5D/Op//Zd21GNALI2mPtrop/BfM=","manifest.webmanifest":"dQja33hc6sp6SZK++MbRJUxxVOz2OOLNRMu+7+JwYVY=","offline.js":"acF2cKtfEZgrI/VKXlPFXuWxqIKy+bw8M2xFMXdenPY=","src/app.js":"OzYwQ3TPuFgPeSw9hKRDVFwQNPsdzsYzkgHjDGg/qgo=","src/game.js":"muHZnH7mo6fkMQkB0ailIz9U4lixg7ma4xT4jbMyK08=","src/session.js":"SQvuJ/1D+6HJZ2IFYkBsWSiXhZ4Xb2CoCOk07W22jFI=","style.css":"04D/dL1CTHU8dxPWg6EE9FmfSRcoZe3yUr9nNnySJ0Y="};

const base = new URL('./', location.href);
/** Returns the URL of a file. Its name can have characters that are special in URLs. */
const urlOf = (file) => new URL(file.split('/').map(encodeURIComponent).join('/'), base);
const keyOf = (file) => `${urlOf(file)}?hash=${encodeURIComponent(FILES[file])}`;

/** Downloads a file, unless an older version of the game has the same. The hash rejects files of another release. */
async function save(cache, file) {
  const key = keyOf(file);
  if (await cache.match(key)) return;
  const response = await fetch(urlOf(file), { cache: 'no-cache', integrity: `sha256-${FILES[file]}` });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  await cache.put(key, response);
}

async function saveAll() {
  const cache = await caches.open(GAME);
  const files = Object.keys(FILES);
  const work = async () => { while (files.length) await save(cache, files.pop()); };
  await Promise.all(Array.from({ length: 6 }, work));
}

async function removeOld() {
  const cache = await caches.open(GAME);
  const current = new Set(Object.keys(FILES).map(keyOf));
  const old = (await cache.keys()).filter(({ url }) => !current.has(url));
  // They can belong to a newer version, which removes old files itself when it takes over.
  if (registration.installing || registration.waiting) return;
  await Promise.all(old.map((request) => cache.delete(request)));
}

/** Takes over from the old version, unless other tabs still use its files. */
async function activate() {
  const tabs = await clients.matchAll({ includeUncontrolled: true });
  if (tabs.filter(({ url }) => url.startsWith(base.href)).length <= 1) await skipWaiting();
}

/** Returns the published file at an address, if the game has it. A folder without the final slash is returned as it is. */
function fileAt(url) {
  if (!url.startsWith(base.href)) return undefined;
  const path = decodeURIComponent(new URL(url).pathname.slice(base.pathname.length));
  const file = path.replace(/(^|\/)$/, '$1index.html');
  return [file, `${file}/index.html`].some((name) => Object.hasOwn(FILES, name)) ? file : undefined;
}

/** Cuts the requested part out of a file. Some browsers play music only from such parts. */
async function partOf(response, range) {
  const [, first, last] = range.match(/^bytes=(\d*)-(\d*)$/) ?? [];
  if (!first && !last) return response;
  const data = await response.blob();
  const start = first ? Number(first) : Math.max(0, data.size - Number(last));
  const end = first && last ? Math.min(Number(last), data.size - 1) : data.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${data.size}` } });
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? '',
      'Content-Range': `bytes ${start}-${end}/${data.size}`,
      'Content-Length': String(end - start + 1),
    },
  });
}

async function respond(request, file) {
  if (!Object.hasOwn(FILES, file)) {
    const { origin, pathname, search } = new URL(request.url);
    return Response.redirect(`${origin}${pathname}/${search}`);
  }
  const saved = await (await caches.open(GAME)).match(keyOf(file));
  if (!saved) return fetch(request);
  const range = request.headers.get('Range');
  return range ? partOf(saved, range) : saved;
}

addEventListener('install', (event) => event.waitUntil(saveAll()));
addEventListener('activate', (event) => event.waitUntil(removeOld().then(() => clients.claim())));
addEventListener('message', (event) => { if (event.data === 'activate') event.waitUntil(activate()); });
addEventListener('fetch', (event) => {
  const file = event.request.method === 'GET' ? fileAt(event.request.url) : undefined;
  if (file) event.respondWith(respond(event.request, file));
});
