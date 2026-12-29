// Offline support. Pages and the site's own JS and CSS: network first, cached copy when offline,
// so a deploy shows up on the next visit. Other static files and CDN libraries: cache first, refreshed in the background.
// /api is never cached. Bump VERSION to drop old caches after a deploy that renames files.
const VERSION = 'bp-v5';
const PRECACHE = [
    '/',
    '/style.css?v=5',
    '/script.js?v=5',
    '/scene.js',
    '/manifest.webmanifest',
    '/public/icons/icon-192.png',
    '/public/shapes/land.bin',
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

    const page = req.mode === 'navigate';
    if (page || (sameOrigin && /\.(js|css)$/.test(url.pathname))) {
        e.respondWith(
            fetch(req)
                .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; })
                .catch(() => caches.match(req).then((hit) => hit || (page ? caches.match('/') : Response.error()))),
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
