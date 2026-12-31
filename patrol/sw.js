self.patrolRevision = '69ba662ba5e4c868';
/* eslint-env serviceworker, es2020 */
// The production build stamps a new revision when the game or its artwork changes.
const worker = globalThis;
const scope = worker.registration.scope;
const prefix = 'ns-sky-patrol:' + scope + ':';
const cacheName = prefix + (worker.patrolRevision || 'preview');
const files = new Set([
    './', 'manifest.webmanifest', 'sky.css', 'game.js', 'version.js', 'art.js', 'audio.js', 'controls.js',
    'effects.js', 'engine.js', 'bosses.js', 'boss-art.js', 'menus.js', 'offline.js', 'progress.js',
    'assets/LilitaOne-Regular.ttf', 'assets/LilitaOne-OFL.txt',
    'assets/space-cover.png', 'assets/logo.png', 'assets/pilots.png', 'assets/planes.png',
    'assets/rivals.png', 'assets/titans.png', 'assets/enemies.png',
    'assets/planets.png', 'assets/bosses.png', 'assets/fleet.png', 'assets/hazards.png',
    'assets/galaxy.png', 'assets/islands.png', 'assets/night.png', 'assets/volcano.png',
    'assets/ice.png', 'assets/storm.png',
    ...[32, 152, 167, 180, 192, 512].map(size => 'icons/sky-patrol-' + size + '.png'),
].map(file => new URL(file, scope).href));

// Commit the whole release together so an interrupted install cannot replace a working copy.
async function saveGame() {
    const cache = await caches.open(cacheName);
    await cache.addAll(Array.from(files, url => new Request(url, { cache: 'reload' })));
}

worker.addEventListener('install', event => event.waitUntil(saveGame()));

worker.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const obsolete = (await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName);
        await Promise.all(obsolete.map(key => caches.delete(key)));
        await worker.clients.claim();
    })());
});

async function respond(request, key) {
    // An unpacked checkout has no build revision. Let a refresh show local edits.
    if (!worker.patrolRevision) {
        const response = await fetch(request).catch(() => null);
        if (response?.ok) return response;
    }
    const saved = await caches.match(key, { cacheName, ignoreVary: true }).catch(() => null);
    return saved || fetch(request);
}

worker.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    url.search = url.hash = '';
    const key = url.href === scope + 'index.html' ? scope : url.href;
    if (!files.has(key)) return;
    event.respondWith(respond(event.request, key));
});

worker.addEventListener('message', event => {
    if (event.data === 'patrol:activate') {
        event.waitUntil(worker.skipWaiting());
    } else if (event.data === 'patrol:check') {
        event.waitUntil((async () => {
            try {
                // iPadOS may reclaim site storage independently of the worker registration.
                const cache = await caches.open(cacheName);
                const saved = new Set((await cache.keys()).map(request => request.url));
                if (Array.from(files).some(url => !saved.has(url))) await saveGame();
                event.source.postMessage('patrol:ready');
            } catch {
                event.source.postMessage('patrol:incomplete');
            }
        })());
    }
});
