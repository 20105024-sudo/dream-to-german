// Pages and lessons: newest first, saved copy when offline. Sound, pictures and fonts: saved copy first.
const V = 'v1', KEEP = 'media-v1', SHELL = ['./', 'index.html', 'css/app.css', 'css/rank.css', ...['theme', 'app', 'util', 'srs', 'store', 'audio', 'ui', 'quiz', 'practice', 'tools', 'account', 'mock', 'plan', 'level', 'germany', 'rank', 'game', 'emblem', 'countries'].map((f) => `js/${f}.js`), ...['course', 'words', 'sounds', 'tools', 'numbers', 'test', 'gifts'].map((f) => `content/${f}.json`), 'fonts/gidole.woff2', 'fonts/source-sans.woff2', 'fonts/anek-bangla.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V && k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(audio|fonts)\//.test(u.pathname)) { e.respondWith((async () => { const c = await caches.open(KEEP), hit = await c.match(u.href); if (hit) return range(r, hit); const res = await fetch(u.href); if (res.status === 200) await c.put(u.href, res.clone()); return res.ok ? range(r, res) : res; })()); return; }
  e.respondWith((async () => { const c = await caches.open(V); try { const res = await fetch(r, { cache: 'no-cache' }); if (res.status === 200) c.put(r, res.clone()); return res; } catch (x) { const hit = await c.match(r, { ignoreSearch: true }); if (hit) return hit; throw x; } })());
});
// Safari asks for sound in byte ranges, so answer with the piece it wants.
async function range(req, res) { const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || ''); if (!m) return res; const b = await res.arrayBuffer(), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes' } }); }
