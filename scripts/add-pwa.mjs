import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const assetsDir = path.resolve('assets');

fs.copyFileSync(path.join(assetsDir, 'pwa-icon-192.png'), path.join(distDir, 'icon-192.png'));
fs.copyFileSync(path.join(assetsDir, 'pwa-icon-512.png'), path.join(distDir, 'icon-512.png'));
fs.copyFileSync(path.join(assetsDir, 'pwa-icon-512.png'), path.join(distDir, 'apple-touch-icon.png'));

const BASE = '/vfx-slate';
const manifest = {
  name: 'VFX Slate — On-Set VFX Checklist',
  short_name: 'VFX Slate',
  description: 'On-set VFX supervision, HDRI, subject angles, and 3DGS capture checklist.',
  start_url: `${BASE}/`,
  scope: `${BASE}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#0B0E14',
  theme_color: '#0B0E14',
  icons: [
    { src: `${BASE}/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: `${BASE}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
};

fs.writeFileSync(path.join(distDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full));
    } else {
      const rel = BASE + '/' + path.relative(distDir, full).replace(/\\/g, '/');
      if (rel !== `${BASE}/sw.js` && rel !== `${BASE}/.nojekyll`) out.push(rel);
    }
  }
  return out;
}

const precacheUrls = Array.from(new Set([`${BASE}/`, ...walk(distDir)]));
const cacheName = `vfx-slate-v${Date.now()}`;

const swCode = `const CACHE_NAME = '${cacheName}';
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/__/')) return;

  if (req.mode === 'navigate' || url.pathname === '${BASE}' || url.pathname === '${BASE}/' || url.pathname === '${BASE}/index.html') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('${BASE}/index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('${BASE}/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => new Response('Offline', { status: 503 }));
    })
  );
});
`;

fs.writeFileSync(path.join(distDir, 'sw.js'), swCode);
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

const indexPath = path.join(distDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
html = html.replace(
  /<meta name="viewport"[^>]*>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

const pwaHeadTags = `
    <meta name="theme-color" content="#0B0E14" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="VFX Slate" />
    <link rel="manifest" href="${BASE}/manifest.json" />
    <link rel="apple-touch-icon" href="${BASE}/apple-touch-icon.png" />
    <style id="native-lock">
      html, body {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        overflow: hidden;
        overscroll-behavior: none;
        -webkit-text-size-adjust: 100%;
        touch-action: pan-y;
      }
      #root {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      *, *::before, *::after {
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
        -webkit-tap-highlight-color: transparent;
        -webkit-user-drag: none;
      }
      input, textarea, [contenteditable="true"] {
        -webkit-user-select: text !important;
        user-select: text !important;
        -webkit-touch-callout: default !important;
        font-size: 16px !important;
      }
    </style>`;

html = html.replace('</head>', `${pwaHeadTags}\n  </head>`);
html = html.replace(
  'html,\n      body {',
  'html,\n      body {\n        background-color: #0B0E14;'
);

const swScript = `
    <script>
      ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (evt) {
        document.addEventListener(evt, function (e) { e.preventDefault(); }, { passive: false });
      });
      document.addEventListener('touchstart', function (e) {
        if (e.touches && e.touches.length > 1) { e.preventDefault(); }
      }, { passive: false });
      document.addEventListener('touchmove', function (e) {
        if ((e.touches && e.touches.length > 1) || (typeof e.scale === 'number' && e.scale !== 1)) {
          e.preventDefault();
        }
      }, { passive: false });
      document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
      document.addEventListener('contextmenu', function (e) {
        var tag = e.target && e.target.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') { e.preventDefault(); }
      });
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('${BASE}/sw.js').catch(function () {});
        });
      }
    </script>`;

html = html.replace('</body>', `${swScript}\n  </body>`);
fs.writeFileSync(indexPath, html);

console.log('PWA assets generated:', precacheUrls.length, 'cached files');
