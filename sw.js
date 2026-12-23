const CACHE_NAME = 'zynkos-shell-v18';
const SHELL_FILES = ['./', './index.html', './style.css', './cosmetics.css', './app.js', './progression.js', './arcade.js', './supabase.js', './vendor/supabase.js', './zapps.js', './animalcrossingwildworld.html', './twoplayergames.html', './manifest.json', './icon.svg'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES)).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res && res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                }
                return res;
            })
            .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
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
