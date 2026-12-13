// Arena Efsanesi — servis çalışanı
// Önce sunucudan en yeni sürümü ister (tarayıcı önbelleğini atlayarak);
// bağlantı yoksa son kaydedilen kopyayı açar. Böylece güncellemeler gecikmeden gelir.
const CACHE = 'arena-efsanesi-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const fresh = req.mode === 'navigate' || /\.(html|js|json)$/.test(url.pathname) || url.pathname.endsWith('/');
  e.respondWith(
    fetch(req, fresh ? { cache: 'no-cache' } : undefined)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then(m => m || caches.match('./')))
  );
});
