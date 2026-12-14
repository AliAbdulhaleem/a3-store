import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { buildCatalog, parseReleaseTag, validateAppManifest } from './build-catalog.mjs';

const ROOT = process.cwd();

function testManifest() {
  const manifestPath = path.join(ROOT, 'public', 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), 'public/manifest.webmanifest must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.equal(manifest.name, 'A³ Store');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/a3-store/');
  assert.equal(manifest.scope, '/a3-store/');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);

  for (const icon of manifest.icons) {
    assert.ok(icon.src.startsWith('/a3-store/'), `Icon src must start with /a3-store/: ${icon.src}`);
    const rel = icon.src.replace(/^\/a3-store\//, '');
    assert.ok(fs.existsSync(path.join(ROOT, 'public', rel)), `Missing icon file: public/${rel}`);
  }
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'), 'Manifest must include a maskable icon');
  console.log('✓ Manifest checks passed');
}

async function testCatalogEdgeCases() {
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'a3-store-test-'));

  try {
    // 1. Empty catalog
    const emptyDir = path.join(tmpBase, 'empty');
    fs.mkdirSync(path.join(emptyDir, 'apps'), { recursive: true });
    const emptyRes = await buildCatalog({ rootDir: emptyDir, skipFetch: true });
    assert.equal(emptyRes.catalog.apps.length, 0);

    // 2. App with no release + malformed tag + draft/prerelease + pagination
    const mockDir = path.join(tmpBase, 'mock');
    const appDir = path.join(mockDir, 'apps', 'demo-app');
    const noRelDir = path.join(mockDir, 'apps', 'unreleased-app');
    fs.mkdirSync(appDir, { recursive: true });
    fs.mkdirSync(noRelDir, { recursive: true });

    fs.writeFileSync(
      path.join(appDir, 'app.json'),
      JSON.stringify({
        id: 'demo-app',
        name: 'Demo App',
        type: 'android',
        tagline: 'Test app',
        description: 'Description',
        category: 'Utilities',
        platforms: ['Android 10+'],
        install: 'apk',
        accent: '#5b5bff',
        featured: true,
      })
    );
    fs.writeFileSync(
      path.join(noRelDir, 'app.json'),
      JSON.stringify({
        id: 'unreleased-app',
        name: 'Unreleased App',
        type: 'program',
        tagline: 'Coming soon',
        description: 'No releases yet',
        category: 'Tools',
        platforms: ['Windows 11'],
        install: 'exe',
        accent: '#D13454',
      })
    );

    const page1 = [
      {
        tag_name: 'bad-tag-without-at',
        draft: false,
        prerelease: false,
        body: 'Ignored',
        assets: [{ name: 'a.apk', size: 100, browser_download_url: 'https://example.com/a.apk', download_count: 1 }],
      },
      {
        tag_name: 'demo-app@not-semver',
        draft: false,
        prerelease: false,
        body: 'Ignored',
        assets: [{ name: 'b.apk', size: 100, browser_download_url: 'https://example.com/b.apk', download_count: 1 }],
      },
      {
        tag_name: 'demo-app@9.9.9',
        draft: true,
        prerelease: false,
        body: 'Draft ignored',
        assets: [{ name: 'd.apk', size: 100, browser_download_url: 'https://example.com/d.apk', download_count: 1 }],
      },
      {
        tag_name: 'demo-app@1.0.0',
        draft: false,
        prerelease: false,
        published_at: '2026-10-01T00:00:00Z',
        body: 'Initial release',
        assets: [
          {
            name: 'demo-1.0.0.apk',
            size: 1024,
            browser_download_url: 'https://github.com/o/r/releases/download/demo-app%401.0.0/demo-1.0.0.apk',
            download_count: 5,
            digest: 'sha256:1111',
          },
        ],
      },
    ];
    const page2 = [
      {
        tag_name: 'demo-app@2.1.0-beta.1',
        draft: false,
        prerelease: true,
        body: 'Prerelease ignored',
        assets: [{ name: 'p.apk', size: 100, browser_download_url: 'https://example.com/p.apk', download_count: 1 }],
      },
      {
        tag_name: 'demo-app@1.4.0',
        draft: false,
        prerelease: false,
        published_at: '2026-12-01T00:00:00Z',
        body: 'Faster startup',
        assets: [
          {
            name: 'demo-1.4.0.apk',
            size: 2048,
            browser_download_url: 'https://github.com/o/r/releases/download/demo-app%401.4.0/demo-1.4.0.apk',
            download_count: 12,
            digest: 'sha256:2222',
          },
        ],
      },
      {
        tag_name: 'ghost-app@1.0.0',
        draft: false,
        prerelease: false,
        body: 'Unknown app ignored',
        assets: [{ name: 'g.apk', size: 100, browser_download_url: 'https://example.com/g.apk', download_count: 1 }],
      },
    ];

    const mockFetch = async (url) => {
      if (String(url).includes('page=2')) {
        return {
          ok: true,
          headers: new Headers(),
          json: async () => page2,
        };
      }
      return {
        ok: true,
        headers: new Headers({
          link: '<https://api.github.com/repos/o/r/releases?per_page=100&page=2>; rel="next"',
        }),
        json: async () => page1,
      };
    };

    const mockRes = await buildCatalog({
      rootDir: mockDir,
      repository: 'o/r',
      fetchImpl: mockFetch,
    });

    assert.equal(mockRes.catalog.apps.length, 2);
    const demo = mockRes.catalog.apps.find((a) => a.id === 'demo-app');
    const unreleased = mockRes.catalog.apps.find((a) => a.id === 'unreleased-app');
    assert.equal(demo.latestRelease.version, '1.4.0');
    assert.equal(demo.olderReleases.length, 1);
    assert.equal(demo.olderReleases[0].version, '1.0.0');
    assert.equal(demo.totalDownloads, 17);
    assert.equal(demo.latestRelease.asset.digest, 'sha256:2222');
    assert.equal(unreleased.latestRelease, null);
    assert.equal(unreleased.olderReleases.length, 0);
    assert.ok(mockRes.warnings.length >= 3, 'Expected warnings for malformed and unmatched tags');

    // 3. Invalid manifest fails loudly
    assert.throws(() => validateAppManifest({ id: 'wrong', name: 'X' }, 'demo-app'));
    assert.equal(parseReleaseTag('badtag'), null);
    assert.equal(parseReleaseTag('demo-app@1.2.3')?.version, '1.2.3');
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }

  console.log('✓ Catalog edge-case checks (empty, no release, malformed tags, pagination) passed');
}

async function testDistBuildAndServiceWorker() {
  const distDir = path.join(ROOT, 'dist');
  const htmlPath = path.join(distDir, 'index.html');
  const swPath = path.join(distDir, 'sw.js');

  assert.ok(fs.existsSync(htmlPath), 'dist/index.html missing — run npm run build first');
  assert.ok(fs.existsSync(swPath), 'dist/sw.js missing — run npm run build first');

  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.includes('href="/a3-store/manifest.webmanifest"'), 'Built HTML must link manifest.webmanifest');

  const cspMatch = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
  assert.ok(cspMatch, 'Built HTML must contain CSP meta tag');
  assert.ok(cspMatch[1].includes("worker-src 'self'"), 'CSP must allow worker-src self');

  const inlineScriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(inlineScriptMatch, 'Built HTML must contain inline pre-paint script');
  const hash = crypto.createHash('sha256').update(inlineScriptMatch[1], 'utf8').digest('base64');
  assert.ok(cspMatch[1].includes(`'sha256-${hash}'`), 'CSP hash must match inline script');

  const swCode = fs.readFileSync(swPath, 'utf8');
  assert.ok(!swCode.includes('__A3_BUILD_ID__'), 'dist/sw.js still contains __A3_BUILD_ID__');
  assert.ok(!swCode.includes('__A3_PRECACHE_ASSETS__'), 'dist/sw.js still contains __A3_PRECACHE_ASSETS__');

  // Verify every precached asset exists in dist/
  const arrayMatch = swCode.match(/const INJECTED_PRECACHE = (\[[\s\S]*?\]);/);
  assert.ok(arrayMatch, 'dist/sw.js must contain injected precache array');
  const precacheUrls = JSON.parse(arrayMatch[1]);
  assert.ok(precacheUrls.includes('/a3-store/'), 'Precache must include /a3-store/');
  assert.ok(precacheUrls.includes('/a3-store/index.html'), 'Precache must include /a3-store/index.html');
  assert.ok(
    precacheUrls.some((u) => u.startsWith('/a3-store/assets/') && u.endsWith('.js')),
    'Precache must include built JS bundle'
  );
  assert.ok(
    precacheUrls.some((u) => u.startsWith('/a3-store/assets/') && u.endsWith('.css')),
    'Precache must include built CSS bundle'
  );

  for (const url of precacheUrls) {
    if (url === '/a3-store/') continue;
    const rel = url.replace(/^\/a3-store\//, '');
    assert.ok(fs.existsSync(path.join(distDir, rel)), `Precached file missing in dist/: ${rel}`);
  }

  // Simulate SW fetch rules inside a sandboxed VM context
  const listeners = new Map();
  const cacheStores = new Map();
  const makeCache = (name) => {
    if (!cacheStores.has(name)) cacheStores.set(name, new Map());
    const map = cacheStores.get(name);
    return {
      async put(req, res) {
        const key = typeof req === 'string' ? req : req.url;
        map.set(key, res);
      },
      async match(req) {
        const key = typeof req === 'string' ? req : req.url;
        return map.get(key) || map.get(new URL(key, 'https://example.github.io').pathname) || undefined;
      },
    };
  };

  let online = true;
  let networkCatalogVersion = '1.0.0';
  const context = {
    URL,
    Request: class MockRequest {
      constructor(url) {
        this.url = url;
      }
    },
    Response: class MockResponse {
      constructor(body, init = {}) {
        this.body = body;
        this.status = init.status ?? 200;
        this.ok = this.status >= 200 && this.status < 300;
        this.type = 'basic';
        this.redirected = false;
        this.headers = init.headers ?? {};
      }
      clone() {
        return new MockResponse(this.body, { status: this.status, headers: this.headers });
      }
    },
    caches: {
      open: async (name) => makeCache(name),
      keys: async () => [...cacheStores.keys()],
      delete: async (name) => cacheStores.delete(name),
      match: async (req) => {
        const key = typeof req === 'string' ? req : req.url;
        for (const map of cacheStores.values()) {
          if (map.has(key)) return map.get(key);
        }
        return undefined;
      },
    },
    fetch: async (req) => {
      const url = typeof req === 'string' ? req : req.url;
      if (!online) throw new Error('Offline');
      if (url.endsWith('/catalog.json')) {
        return new context.Response(JSON.stringify({ version: networkCatalogVersion }), { status: 200 });
      }
      return new context.Response(`asset:${url}`, { status: 200 });
    },
    self: null,
  };
  context.self = {
    location: { origin: 'https://example.github.io' },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };

  vm.runInNewContext(swCode, context);

  // Run install event to populate shell cache
  let installDone;
  listeners.get('install')({ waitUntil: (p) => { installDone = p; } });
  await installDone;

  // 1. Cross-origin download must NOT be intercepted
  let responded = false;
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://github.com/o/r/releases/download/a%401/app.apk', mode: 'navigate' },
    respondWith() { responded = true; },
  });
  assert.equal(responded, false, 'Cross-origin download must bypass service worker');

  // 2. Same-origin download extension must NOT be intercepted
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://example.github.io/a3-store/app.apk', mode: 'cors' },
    respondWith() { responded = true; },
  });
  assert.equal(responded, false, 'Download files must never be cached by service worker');

  // 3. Network-first catalog online, then fallback offline
  let catPromise;
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://example.github.io/a3-store/catalog.json', mode: 'cors' },
    respondWith(p) { catPromise = p; },
  });
  const catOnline = await catPromise;
  assert.equal(JSON.parse(catOnline.body).version, '1.0.0');

  online = false;
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://example.github.io/a3-store/catalog.json', mode: 'cors' },
    respondWith(p) { catPromise = p; },
  });
  const catOffline = await catPromise;
  assert.equal(catOffline.status, 200);
  assert.equal(JSON.parse(catOffline.body).version, '1.0.0');

  // 4. Offline navigation serves cached shell (cache-first)
  let navPromise;
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://example.github.io/a3-store/#app-sample-app', mode: 'navigate' },
    respondWith(p) { navPromise = p; },
  });
  const navOffline = await navPromise;
  assert.equal(navOffline.status, 200);
  assert.ok(navOffline.body.includes('/a3-store/index.html'));

  console.log('✓ Dist build, CSP hash, SW precache, and offline SW simulation checks passed');
}

testManifest();
await testCatalogEdgeCases();
await testDistBuildAndServiceWorker();
