
const CACHE_NAME = 'zynkos-released';
const SHELL_FILES = ['./', './index.html', './style.css', './cosmetics.css', './app.js', './progression.js', './arcade.js', './supabase.js', './vendor/supabase.js', './zapps.js', './animalcrossingwildworld.html', './twoplayergames.html', './manifest.json', './icon.svg'];

async function cacheShell(cacheName) {
    const cache = await caches.open(cacheName);
    await Promise.all(SHELL_FILES.map(async (f) => {
        try {
            const res = await fetch(f, { cache: 'reload' });
            if (res && res.ok) await cache.put(f, res.clone());
        } catch (_) {}
    }));
    return cache;
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.has(CACHE_NAME)
            .then((has) => (has ? null : cacheShell(CACHE_NAME)))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'zynkos-apply-release') {
        const port = event.ports && event.ports[0];
        event.waitUntil((async () => {
            try {
                await cacheShell(CACHE_NAME);
            } catch (_) {}
            try {
                if (port) port.postMessage({ type: 'zynkos-release-applied', version: data.version || '' });
                else if (event.source && event.source.postMessage) event.source.postMessage({ type: 'zynkos-release-applied', version: data.version || '' });
            } catch (_) {}
        })());
        return;
    }
    if (data.type === 'zynkos-skip-waiting') {
        self.skipWaiting();
    }
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    if (req.mode === 'navigate') {
        event.respondWith(
            caches.match('./index.html').then((hit) => hit || fetch(req).catch(() => caches.match('./index.html')))
        );
        return;
    }

    event.respondWith(
        caches.match(req).then((hit) => {
            if (hit) return hit;
            return fetch(req)
                .then((res) => {
                    if (res && res.ok) {
                        const copy = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                    }
                    return res;
                })
                .catch(() => caches.match('./index.html'));
        })
    );
});

self.addEventListener('notificationclick', (event) => {
    const app = (event.notification && event.notification.data && event.notification.data.app) || 'messages';
    event.notification.close();
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
            for (const client of list) {
                if ('focus' in client) {
                    try { client.postMessage({ type: 'zynkos-notif-click', app }); } catch (_) {}
                    return client.focus();
                }
            }
            if (self.clients.openWindow) return self.clients.openWindow('./');
        })
    );
});
