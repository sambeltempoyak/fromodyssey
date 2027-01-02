/* fromodyssey service worker: makes the app installable and usable offline.
   How it caches (so updates always arrive):
   - The app's own files (pages, code, styles, pictures, data/*.json): NETWORK FIRST. Online, every open gets the newest
     files from GitHub Pages and keeps a copy; offline (or if the network takes longer than 4 s), the copy is used.
     So a push to main reaches Berta's phone on the next open, never stuck on an old version.
   - Pinned libraries and fonts (jsDelivr, Google Fonts): CACHE FIRST. Their URLs carry exact versions, so they never change.
   - Everything else (the Drive server, Google sign-in, OpenAlex, POST requests): not touched.
   Change CACHE_VERSION only if this file's logic changes; app updates don't need it. */
const CACHE_VERSION = 'v2';   // v2 (11 Dec 2026): own files revalidated on every fetch
const SHELL = 'fromodyssey-shell-' + CACHE_VERSION;
const LIBS = 'fromodyssey-libs-' + CACHE_VERSION;
const CORE = ['./', 'index.html', 'css/theme.css', 'css/style.css', 'css/scene.css', 'js/app.js', 'js/config.js',
  'manifest.webmanifest', 'assets/ikon/icon-192.png', 'assets/ikon/logo.webp', 'assets/rimba-kecil.webp',
  'css/latar.css', 'css/mata-jitu.css', 'js/latar.js', 'js/jaga.js', 'js/depan.js', 'js/mata-jitu/alam.js', 'js/pintu.js', 'assets/mata-jitu/sampul.webp',
  'js/obrol.js', 'js/obrol-bot.js', 'js/hafalan.js', 'js/pakai.js', 'js/pilih-model.js', 'assets/dunia/ikon/main.webp', 'assets/dunia/ikon/belajar.webp', 'assets/dunia/ikon/kemah.webp', 'assets/dunia/ikon/ngobrol.webp',
  'css/bingkai.css', 'css/pulau.css', 'css/kerja.css', 'css/learn.css', 'js/bingkai.js', 'js/langit.js', 'js/learn.js', 'js/pulau.js', 'js/kerja.js', 'js/hinggap.js', 'js/hidup.js', 'js/kunang.js', 'js/dunia-data.js',
  'assets/dunia/papan.webp', 'assets/dunia/rumput.webp',
  'css/sapaan.css', 'js/sapaan.js', 'js/sapaan-data.js',
  'css/koleksi.css', 'js/koleksi.js', 'js/koleksi-data.js', 'js/koleksi-cerita.js', 'js/koleksi-kartu.js', 'js/ruang-koleksi.js', 'js/rak-koleksi.js', 'js/kartu-koleksi.js', 'js/kaca/lukis.js', 'js/kaca/rumah.js', 'js/kaca/air.js', 'js/kaca/peta.js', 'js/kaca/foto.js', 'assets/dunia/kaca/rumah.webp', 'assets/dunia/kaca/air.webp', 'assets/dunia/koleksi/rak-siang.webp', 'assets/dunia/koleksi/rak-malam.webp', 'assets/koleksi/sinar.webp', 'assets/koleksi/pendar.webp', 'assets/dunia/ikon/koleksi.webp', 'assets/dunia/ikon/buah.webp', 'assets/dunia/ikon/ikan.webp',
  'js/mata-jitu/tangkap.js', 'js/mata-jitu/tangkap-ikan.js', 'js/mata-jitu/baru.js', 'js/mata-jitu/kata.js', 'js/mata-jitu/bunyi.js', 'js/mata-jitu/gambar.js', 'js/mata-jitu/kuas.js'];
const LIB_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const MAX_BYTES = 12 * 1024 * 1024;   // don't keep anything bigger (e.g. a big library bundle)
const NET_WAIT = 4000;

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(SHELL)
    .then(c => Promise.allSettled(CORE.map(u => c.add(new Request(u, { cache: 'reload' })))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('fromodyssey-') && k !== SHELL && k !== LIBS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function keep(cacheName, req, res) {
  try {
    if (!res || !res.ok || res.type === 'opaque') return;
    const len = +res.headers.get('content-length') || 0;
    if (len > MAX_BYTES) return;
    const blob = await res.clone().blob();
    if (blob.size > MAX_BYTES) return;
    const c = await caches.open(cacheName);
    await c.put(req, new Response(blob, { status: res.status, statusText: res.statusText, headers: res.headers }));
  } catch (_) { /* storage full or blocked: just don't keep it */ }
}

async function networkFirst(ev) {
  const req = ev.request;
  // 1.11.2: revalidate with the server every time (ETag, cheap) instead of trusting the browser's 10-minute HTTP cache;
  // otherwise a fresh module could load next to a stale one it imports and the page stays blank until the cache expires
  const net = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' });
  ev.waitUntil(net.then(res => keep(SHELL, req, res)).catch(() => {}));   // keep a copy; a late failure is fine
  const cached = () => caches.match(req, { ignoreSearch: true }).then(r => r ||
    (req.mode === 'navigate' ? caches.match('index.html').then(x => x || caches.match('./')) : undefined));
  let timer;
  const slow = new Promise(resolve => { timer = setTimeout(() => cached().then(r => r && resolve(r)), NET_WAIT); });
  try {
    const res = await Promise.race([net, slow]);
    clearTimeout(timer);
    return res;
  } catch (e) {
    clearTimeout(timer);
    const r = await cached();
    if (r) return r;
    throw e;
  }
}

async function cacheFirst(ev) {
  const hit = await caches.match(ev.request);
  if (hit) return hit;
  const net = fetch(ev.request);
  ev.waitUntil(net.then(res => keep(LIBS, ev.request, res)).catch(() => {}));
  return net;
}

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
    ev.respondWith(networkFirst(ev));
  } else if (LIB_HOSTS.includes(url.hostname)) {
    ev.respondWith(cacheFirst(ev));
  }
});
