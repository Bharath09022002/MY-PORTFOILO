// Offline support. Pages: network first, cached copy when offline.
// Static files and CDN libraries: cache first, refreshed in the background.
// /api is never cached. Bump VERSION to drop old caches after a deploy that renames files.
const VERSION = 'bp-v4';
const PRECACHE = [
    '/',
    '/style.css',
    '/script.js',
    '/manifest.webmanifest',
    '/public/icons/icon-192.png',
    '/public/shapes/dragon.bin',
    '/public/shapes/lion.bin',
    '/public/shapes/elephant.bin',
    '/public/shapes/asteroids.bin',
];
const CDN = ['unpkg.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    const sameOrigin = url.origin === self.location.origin;
    if (sameOrigin && url.pathname.startsWith('/api/')) return;
    if (!sameOrigin && !CDN.includes(url.hostname)) return;

    if (req.mode === 'navigate') {
        e.respondWith(
            fetch(req)
                .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })
                .catch(() => caches.match(req).then((hit) => hit || caches.match('/'))),
        );
        return;
    }

    e.respondWith(
        caches.match(req).then((hit) => {
            const fresh = fetch(req).then((res) => {
                if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
                return res;
            }).catch(() => hit);
            return hit || fresh;
        }),
    );
});
