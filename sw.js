/* Lavanya AI Service Worker v121 — Network-First + Offline CDN Cache + Web Share Target */
const CACHE_NAME = 'cherry-ai-cache-v121';
const CDN_CACHE = 'lavanya-cdn-cache-v1';
const SHARE_CACHE = 'cherry-share-inbox-v1';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './vendor/lavanya-fonts.css',
  './style.css',
  './core.js',
  './part1_chat.js',
  './part2_settings.js',
  './part3_knowledge.js',
  './part4_studio.js',
  './part5_connectors.js',
  './part6_pro_tools.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

const TRUSTED_CDN_HOSTS = new Set([
  'unpkg.com',
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
]);

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        PRECACHE_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
        )
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== CDN_CACHE && k !== SHARE_CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function handleShareTargetPost(request) {
  try {
    const formData = await request.formData();
    const title = String(formData.get('title') || '').trim();
    const text = String(formData.get('text') || '').trim();
    const url = String(formData.get('url') || '').trim();
    const mediaFiles = formData.getAll('media').filter((f) => f && typeof f === 'object' && f.size > 0);

    const shareCache = await caches.open(SHARE_CACHE);
    const oldKeys = await shareCache.keys();
    await Promise.all(oldKeys.map((k) => shareCache.delete(k)));

    const fileEntries = [];
    for (let i = 0; i < Math.min(mediaFiles.length, 4); i++) {
      const f = mediaFiles[i];
      const keyPath = `./__cherry_shared_file_${i}`;
      await shareCache.put(
        new Request(keyPath),
        new Response(f, {
          headers: { 'Content-Type': f.type || 'image/jpeg' }
        })
      );
      fileEntries.push({
        key: keyPath,
        name: f.name || `shared-image-${i + 1}.jpg`,
        type: f.type || 'image/jpeg'
      });
    }

    const meta = { title, text, url, files: fileEntries, ts: Date.now() };
    await shareCache.put(
      new Request('./__cherry_shared_meta.json'),
      new Response(JSON.stringify(meta), {
        headers: { 'Content-Type': 'application/json' }
      })
    );
  } catch (err) {
    // Still redirect cleanly even if formData parsing failed
  }
  return Response.redirect('./index.html?shared=1', 303);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Intercept Android Web Share Target POST
  if (req.method === 'POST' && url.origin === self.location.origin && url.pathname.endsWith('/share-target')) {
    event.respondWith(handleShareTargetPost(req));
    return;
  }

  if (req.method !== 'GET') return;

  // Cache-First with Background Refresh for Trusted Static CDNs (Icons, Fonts, KaTeX, Highlight.js, Charts)
  if (url.origin !== self.location.origin) {
    if (!TRUSTED_CDN_HOSTS.has(url.hostname)) return;
    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(req).then((cached) => {
          const netFetch = fetch(req)
            .then((res) => {
              if (res && (res.status === 200 || res.type === 'opaque')) {
                cache.put(req, res.clone()).catch(() => {});
              }
              return res;
            })
            .catch(() => cached);
          return cached || netFetch;
        })
      )
    );
    return;
  }

  // Serve internal shared inbox payloads directly from SHARE_CACHE
  if (url.pathname.includes('__cherry_shared_')) {
    event.respondWith(
      caches.open(SHARE_CACHE).then((c) => c.match(req)).then((hit) => hit || new Response('', { status: 404 }))
    );
    return;
  }

  // Network-First: always fetch latest app code; fall back to cache when offline
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
