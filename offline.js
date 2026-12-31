/**
 * Saves the game in the browser for offline play, and updates it without interrupting the player.
 * Made by stamp-game from web-game-kit. Change it there.
 */
const params = new URLSearchParams(location.search);
const UPDATED = `updated ${new URL('./', import.meta.url).pathname}`;

/** While developing, changes must show at once, so nothing is saved. Tests ask for it with `?offline`. */
const isSupported = 'serviceWorker' in navigator && (location.protocol === 'https:' || params.has('offline'));

/** Forgets a game that was saved to try it, which would hide changes and other games at the same address. */
async function forget() {
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) return;
  await registration.unregister();
  if (navigator.serviceWorker.controller) location.reload();
}

/**
 * Saves the game, looks for new versions when it starts and when the player returns to it, and loads them
 * when `canReload()` is true, no dialog is open and the player has not touched the page in the meantime.
 * Returns a function to call at other moments when a reload does not interrupt the player.
 * @param {{ canReload?: () => boolean }} [options]
 */
export function keepUpdated({ canReload = () => true } = {}) {
  if (!isSupported) {
    forget();
    return () => {};
  }
  const workers = navigator.serviceWorker;
  /** @type {ServiceWorkerRegistration | null} */
  let registration = null;
  /** Whether the player did something since the last good moment for a reload. */
  let isTouched = false;
  /** Whether a new version has taken over since the page was loaded. */
  let isOutdated = false;
  let isReloading = false;
  /** Whether a version was already in use, so that the next one to take over is new. */
  let hadController = Boolean(workers.controller);

  function reload() {
    isReloading = true;
    try {
      sessionStorage.setItem(UPDATED, 'yes');
    } catch { /* The page then starts as usual. */ }
    location.reload();
  }

  function update() {
    const waiting = registration?.active && registration.waiting;
    if (isReloading || !(waiting || isOutdated)) return;
    if (isTouched || document.hidden || document.querySelector('dialog[open]') || !canReload()) return;
    if (isOutdated) return reload();
    hadController = true;
    // Once it has taken over, `controllerchange` calls this again, as the player may have started to play.
    waiting?.postMessage('activate');
  }

  function lookForUpdate() {
    if (document.hidden) return;
    isTouched = false;
    update();
    if (!isReloading) registration?.update().catch(() => { /* Without a connection the game goes on as it is. */ });
  }

  async function start() {
    // The first download waits for the page, which needs the connection more.
    if (!workers.controller && document.readyState !== 'complete') {
      await new Promise((resolve) => addEventListener('load', resolve, { once: true }));
    }
    try {
      registration = await workers.register(new URL('sw.js', import.meta.url));
    } catch {
      return;
    }
    const follow = (worker) => worker?.addEventListener('statechange', update);
    follow(registration.installing);
    registration.addEventListener('updatefound', () => follow(registration?.installing));
    update();
    if (!isReloading) registration.update().catch(() => {});
  }

  for (const event of ['pointerdown', 'keydown']) addEventListener(event, () => { isTouched = true; }, { capture: true });
  document.addEventListener('visibilitychange', lookForUpdate);
  workers.addEventListener('controllerchange', () => {
    if (hadController) isOutdated = true;
    hadController = true;
    update();
  });
  if (workers.controller || !navigator.connection?.saveData) start();
  return lookForUpdate;
}

/** Tells, once, whether the page was just loaded by an update. */
export function wasUpdated() {
  try {
    const updated = sessionStorage.getItem(UPDATED) !== null;
    sessionStorage.removeItem(UPDATED);
    return updated;
  } catch {
    return false;
  }
}
