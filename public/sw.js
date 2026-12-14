const BUILD_ID = '__A3_BUILD_ID__';
const SHELL_CACHE = `a3-shell-${BUILD_ID}`;
const CATALOG_CACHE = 'a3-catalog-v1';
const MEDIA_CACHE = 'a3-media-v1';

const BASE_PATH = '/a3-store/';
const DEFAULT_PRECACHE = [
  '/a3-store/',
  '/a3-store/index.html',
  '/a3-store/manifest.webmanifest',
  '/a3-store/icons/a3-icon.svg',
  '/a3-store/icons/a3-icon-white.svg',
  '/a3-store/icons/apple-touch-icon.png',
  '/a3-store/icons/icon-32.png',
  '/a3-store/icons/icon-192.png',
  '/a3-store/icons/icon-512.png',
  '/a3-store/icons/icon-512-maskable.png',
];

const INJECTED_PRECACHE = /* __A3_PRECACHE_ASSETS__ */ null;
const PRECACHE_URLS =
  Array.isArray(INJECTED_PRECACHE) && INJECTED_PRECACHE.length > 0
    ? INJECTED_PRECACHE
    : DEFAULT_PRECACHE;

const DOWNLOAD_EXT_RE = /\.(apk|exe|msi|zip|7z|tar\.gz|tgz|user\.js)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then(async (cache) => {
        await Promise.all(
          PRECACHE_URLS.map(async (url) => {
            const response = await fetch(new Request(url, { cache: 'reload' }));
            if (response.ok) {
              await cache.put(url, response);
            }
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith('a3-shell-') &&
                key !== SHELL_CACHE
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function networkFirstCatalog(request) {
  const cache = await caches.open(CATALOG_CACHE);
  const cacheKey = `${BASE_PATH}catalog.json`;
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(cacheKey, response.clone());
      return response;
    }
  } catch {
    // Network unavailable; fall back to cached catalog
  }

  const cached = await cache.match(cacheKey);
  if (cached) {
    return cached;
  }

  return new Response(
    JSON.stringify({ error: 'Catalog unavailable offline' }),
    {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }
  );
}

async function cacheFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached =
    (await cache.match(`${BASE_PATH}index.html`)) ||
    (await cache.match(BASE_PATH));
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response && response.ok && !response.redirected) {
      await cache.put(`${BASE_PATH}index.html`, response.clone());
    }
    return response;
  } catch {
    return new Response('Offline — open A³ Store online once to cache it for offline use.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function cacheFirstAsset(request, pathname) {
  const isShellAsset =
    pathname.startsWith(`${BASE_PATH}assets/`) ||
    pathname.startsWith(`${BASE_PATH}icons/`) ||
    pathname === `${BASE_PATH}manifest.webmanifest`;
  const cacheName = isShellAsset ? SHELL_CACHE : MEDIA_CACHE;
  const cache = await caches.open(cacheName);

  const cached = (await cache.match(request)) || (await caches.match(request));
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('', { status: 504 });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept or cache cross-origin requests (e.g. GitHub Release downloads)
  if (url.origin !== self.location.origin) return;

  // Never cache release package downloads
  if (DOWNLOAD_EXT_RE.test(url.pathname)) return;

  // Ignore requests outside the app scope or the service worker script itself
  if (!url.pathname.startsWith(BASE_PATH)) return;
  if (url.pathname === `${BASE_PATH}sw.js`) return;

  // Network-first for catalog.json
  if (url.pathname === `${BASE_PATH}catalog.json`) {
    event.respondWith(networkFirstCatalog(request));
    return;
  }

  // Cache-first for app shell navigations
  if (request.mode === 'navigate') {
    event.respondWith(cacheFirstNavigation(request));
    return;
  }

  // Cache-first for shell assets and app media
  event.respondWith(cacheFirstAsset(request, url.pathname));
});
