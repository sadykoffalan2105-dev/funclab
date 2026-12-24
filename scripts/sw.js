// FuncLab 7-9 service worker: core files are cached at once, models and pictures when they are first opened.
const V = '__VERSION__', CORE = __CORE__
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x.startsWith('fl-')).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put('./', c)); return r }).catch(() => caches.match('./', { ignoreSearch: true })))
    return
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && r.status === 200) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)) }
    return r
  })))
})
