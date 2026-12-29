// FuncLab 7-9 service worker: core files are cached at once, models and pictures when they are first opened or all together by the button "for a lesson without internet".
const V = '__VERSION__', CORE = __CORE__, all = () => caches.open(V)
// the page and the list of files must be of this very version, not ten minutes old
self.addEventListener('install', e => e.waitUntil(all().then(c => c.addAll(CORE.map(u => u.includes('/assets/') ? u : new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())))
// an update keeps the models that did not change and remembers that the whole site was asked for
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await all(), list = new Set((await (await c.match('./offline.json')).json()).files.map(f => new URL(f[0], location.href).href).filter(u => /\/assets\/|\?v=/.test(u)))
  for (const k of await caches.keys()) if (k !== V && k.startsWith('fl-')) {
    const old = await caches.open(k), mark = await old.match('./offline-on'); if (mark) await c.put('./offline-on', mark)
    const rs = [...await old.keys()]; while (rs.length) await Promise.all(rs.splice(0, 24).map(async r => { if (list.has(r.url) && !(await c.match(r))) await c.put(r, await old.match(r)) }))
    await caches.delete(k)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return
  if (e.request.mode === 'navigate') {
    // the fresh page if the network answers within four seconds, otherwise the page of this version
    const net = fetch(e.request), mine = () => all().then(c => c.match('./'))
    e.respondWith(Promise.race([net, new Promise(r => setTimeout(r, 4000)).then(mine).then(h => h || net)]).catch(mine))
    return
  }
  e.respondWith(all().then(c => c.match(e.request)).then(hit => hit || fetch(e.request).then(r => {
    if (r.ok && r.status === 200) { const c = r.clone(); all().then(x => x.put(e.request, c)).catch(() => { /* no room left */ }) }
    return r
  })))
})
