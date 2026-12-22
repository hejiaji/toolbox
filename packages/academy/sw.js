const prefix = 'ns-academy-';
const cacheName = prefix + '__VERSION__';
const localPreview = ['localhost', '127.0.0.1', '[::1]'].includes(self.location.hostname);
const scope = self.registration.scope;
const assets = new Set(__ASSETS__.map(file => new URL(file, scope).href));

async function install() {
    const cache = await caches.open(cacheName);
    await cache.addAll(Array.from(assets, url => new Request(url, { cache: 'reload' })));
}

self.addEventListener('install', event => {
    // A second preview tab can otherwise keep the old artwork active.
    event.waitUntil(install().then(() => localPreview && self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const old = (await caches.keys()).filter(name => name.startsWith(prefix) && name !== cacheName);
        await Promise.all(old.map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    url.search = url.hash = '';
    const key = url.href === scope + 'index.html' ? scope : url.href;
    if (!assets.has(key)) return;
    const cached = () => caches.match(key, { cacheName, ignoreVary: true })
        .catch(() => undefined)
        .then(response => response || fetch(event.request));
    // Show worktree edits on refresh while retaining the offline copy.
    event.respondWith(localPreview
        ? fetch(event.request, { cache: 'no-store' }).catch(cached)
        : cached());
});

self.addEventListener('message', event => {
    // Only a tab on the main menu requests promotion of an installed update.
    if (event.data === 'academy:activate') {
        event.waitUntil(self.skipWaiting());
        return;
    }
    if (event.data !== 'academy:check') return;
    event.waitUntil((async () => {
        try {
            const cache = await caches.open(cacheName);
            const saved = new Set((await cache.keys()).map(r => r.url));
            if (Array.from(assets).some(url => !saved.has(url))) await install();
            event.source.postMessage('academy:ready');
        } catch {
            event.source.postMessage('academy:unavailable');
        }
    })());
});
