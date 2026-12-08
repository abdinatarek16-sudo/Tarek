const CACHE = 'masrouf-v13';
const FILES = ['./', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];

/* ردود التحويل (redirect) لا يمكن تقديمها لصفحة التنقل، فنعيد تغليفها كرد عادي */
const clean = async r => r.redirected ? new Response(await r.blob(), {status: 200, headers: r.headers}) : r;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
    const r = await fetch(f, {cache: 'reload'});
    if (r.ok) await c.put(f, await clean(r));
  }))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  /* أي تنقل (بما فيه /index.html) يعرض الصفحة الرئيسية المخزنة */
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('./').then(hit => hit || fetch('./').then(clean)));
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(async res => {
      if (res.ok && new URL(req.url).origin === location.origin) {
        const copy = await clean(res.clone());
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }))
  );
});
