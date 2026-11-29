// Keeps a copy of the game on the phone so it opens without a connection.
// The network always comes first, so a new version is picked up as soon as the phone is online.
const CACHE = 'empire-v1';
const SLOW_MS = 4000; // after this long a saved copy is used instead
const OUTSIDE_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const ICONS = ['Assets/icons/icon-180.png', 'Assets/icons/icon-192.png'];

// The files the page names, read from the page so version numbers are never repeated here
function filesNamedIn(page) {
    return [...page.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"/g)]
        .map(match => match[1])
        .filter(url => /\.(js|css|png|webmanifest)(\?|$)|fonts\.googleapis\.com\/css/.test(url));
}

async function save(cache, url) {
    const response = await fetch(url);
    if (response.ok) await cache.put(url, response);
}

async function saveGameFiles() {
    const cache = await caches.open(CACHE);
    const page = await fetch('./');
    if (!page.ok) throw new Error('The game page could not be fetched');
    const text = await page.clone().text();
    await cache.put('./', page);
    // One file failing must not stop the rest
    await Promise.allSettled([...new Set([...filesNamedIn(text), ...ICONS])].map(url => save(cache, url)));
}

// Every way of opening the game is the same saved page
function cacheKey(request) {
    if (request.mode !== 'navigate') return request;
    const home = new URL('./', self.location).pathname;
    const { pathname } = new URL(request.url);
    return pathname === home || pathname === `${home}index.html` ? './' : request;
}

async function freshOrSaved(request) {
    const cache = await caches.open(CACHE);
    const key = cacheKey(request);
    const network = fetch(request).then(async response => {
        if (response.ok) await cache.put(key, response.clone()).catch(() => {}); // a full phone still gets the file
        return response;
    });
    const saved = await cache.match(key);
    if (!saved) return network;

    let timer;
    const tooSlow = new Promise(resolve => { timer = setTimeout(() => resolve(saved), SLOW_MS); });
    const answer = network.then(response => (response.ok ? response : saved)).catch(() => saved);
    return Promise.race([answer, tooSlow]).finally(() => clearTimeout(timer));
}

self.addEventListener('install', event => {
    event.waitUntil(saveGameFiles().then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(caches.keys()
        .then(names => Promise.all(names.filter(name => name !== CACHE).map(name => caches.delete(name))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin && !OUTSIDE_HOSTS.includes(url.hostname)) return;
    event.respondWith(freshOrSaved(request));
});
