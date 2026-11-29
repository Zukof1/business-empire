const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const SITE = 'https://game.example/';

const reply = (body, status = 200) => ({
    body, status, ok: status >= 200 && status < 300,
    clone() { return reply(body, status); },
    text: async () => body
});

// Runs sw.js with a pretend network and a pretend cache
function worker({ network = {}, stored = {} } = {}) {
    const handlers = {};
    const net = { files: network, online: true, asked: [], hang: false };
    const store = new Map(Object.entries(stored).map(([url, body]) => [new URL(url, SITE).href, reply(body)]));
    const stores = new Map([['empire-v1', store], ['empire-old', new Map()]]);
    const urlOf = request => new URL(typeof request === 'string' ? request : request.url, SITE).href;
    const cacheOf = map => ({
        match: async request => map.get(urlOf(request))?.clone(),
        put: async (request, response) => { map.set(urlOf(request), response); }
    });
    const timers = [];
    const context = {
        URL,
        setTimeout: fn => timers.push(fn),
        clearTimeout() {},
        console: { log() {}, error() {} },
        caches: {
            open: async name => {
                if (!stores.has(name)) stores.set(name, new Map());
                return cacheOf(stores.get(name));
            },
            keys: async () => [...stores.keys()],
            delete: async name => stores.delete(name)
        },
        fetch: request => {
            const url = urlOf(request);
            net.asked.push(url);
            if (net.hang) return new Promise(() => {});
            if (!net.online) return Promise.reject(new TypeError('offline'));
            return Promise.resolve(url in net.files ? reply(net.files[url]) : reply('missing', 404));
        }
    };
    context.self = {
        location: new URL('sw.js', SITE),
        addEventListener: (type, fn) => { handlers[type] = fn; },
        skipWaiting: async () => {},
        clients: { claim: async () => {} }
    };
    vm.createContext(context);
    vm.runInContext(read('sw.js'), context);

    const run = async type => {
        let done;
        handlers[type]({ waitUntil: promise => { done = promise; } });
        await done;
    };
    const ask = (url, extra = {}) => {
        let answer;
        handlers.fetch({
            request: { url: new URL(url, SITE).href, method: 'GET', mode: 'cors', ...extra },
            respondWith: promise => { answer = promise; },
            waitUntil() {}
        });
        return answer;
    };
    const saved = url => store.get(new URL(url, SITE).href)?.body;
    return { net, stores, timers, run, ask, saved };
}

const PAGE = `<link rel="manifest" href="manifest.webmanifest">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo&family=Baloo+2">
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js" defer></script>
<link rel="stylesheet" href="styles.css">
<script src="state.js?v=9"></script>`;

const FILES = {
    [SITE]: PAGE,
    [SITE + 'manifest.webmanifest']: 'manifest',
    [SITE + 'styles.css']: 'css',
    [SITE + 'state.js?v=9']: 'state',
    'https://fonts.googleapis.com/css2?family=Archivo&family=Baloo+2': 'fonts',
    'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js': 'three'
};

test('installing saves the page and every file it names', async () => {
    const sw = worker({ network: FILES });
    await sw.run('install');
    assert.strictEqual(sw.saved('./'), PAGE);
    for (const [url, body] of Object.entries(FILES)) assert.strictEqual(sw.saved(url), body, url);
    assert.ok(!sw.net.asked.includes('https://fonts.gstatic.com/'), 'a preconnect is not a file');
});

test('one missing file does not stop the rest being saved', async () => {
    const { [SITE + 'styles.css']: css, ...rest } = FILES;
    const sw = worker({ network: rest });
    await sw.run('install');
    assert.strictEqual(sw.saved('state.js?v=9'), 'state');
    assert.strictEqual(sw.saved('styles.css'), undefined);
});

test('activating throws away older caches', async () => {
    const sw = worker();
    await sw.run('activate');
    assert.deepStrictEqual([...sw.stores.keys()], ['empire-v1']);
});

test('online, the newest file is served and saved over the old one', async () => {
    const sw = worker({ network: { [SITE + 'logic.js']: 'new' }, stored: { 'logic.js': 'old' } });
    assert.strictEqual((await sw.ask('logic.js')).body, 'new');
    assert.strictEqual(sw.saved('logic.js'), 'new');
});

test('offline, the saved file is served', async () => {
    const sw = worker({ stored: { 'logic.js': 'old' } });
    sw.net.online = false;
    assert.strictEqual((await sw.ask('logic.js')).body, 'old');
});

test('offline, opening the game from its icon shows the saved page', async () => {
    const sw = worker({ stored: { './': 'page' } });
    sw.net.online = false;
    for (const url of ['./', 'index.html', './?source=home']) {
        assert.strictEqual((await sw.ask(url, { mode: 'navigate' })).body, 'page', url);
    }
});

test('a very slow connection falls back to the saved copy', async () => {
    const sw = worker({ stored: { 'logic.js': 'old' } });
    sw.net.hang = true;
    const answer = sw.ask('logic.js');
    for (let i = 0; i < 10 && !sw.timers.length; i++) await new Promise(resolve => setImmediate(resolve));
    sw.timers.forEach(fire => fire());
    assert.strictEqual((await answer).body, 'old');
});

test('a server error does not replace or hide the saved copy', async () => {
    const sw = worker({ stored: { 'logic.js': 'old' } });
    assert.strictEqual((await sw.ask('logic.js')).body, 'old'); // the pretend server answers 404
    assert.strictEqual(sw.saved('logic.js'), 'old');
});

test('the fonts and the 3D library are kept too, other sites are left alone', async () => {
    const font = 'https://fonts.gstatic.com/s/archivo/x.woff2';
    const sw = worker({ network: { [font]: 'font' } });
    assert.strictEqual((await sw.ask(font)).body, 'font');
    assert.strictEqual(sw.saved(font), 'font');
    assert.strictEqual(sw.ask('https://elsewhere.example/thing.js'), undefined);
    assert.strictEqual(sw.ask('logic.js', { method: 'POST' }), undefined);
});

test('the page switches offline play on', () => {
    assert.match(read('index.html'), /serviceWorker\?\.register\('sw\.js'\)/);
});

test('outside files are requested in the way that lets them be stored cheaply', () => {
    const outside = read('index.html').match(/<(?:script|link rel="stylesheet")[^>]*="https:\/\/[^>]*>/g);
    assert.strictEqual(outside.length, 2);
    outside.forEach(tag => assert.match(tag, /crossorigin="anonymous"/));
});
