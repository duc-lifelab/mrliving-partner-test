'use strict';
/* 圖檔放在私有儲存區，不跟網頁一起公開。
   網頁照舊讀 img/、guide/、real/、pack/，這裡帶著登入權杖去拿，拿過的留在手機上。 */
const STORE = 'mr-assets-1';
const GUARD = /^(img|guide|real|pack)\//;
const FIXED = /^(img\/([gtq]\d+|c_[0-9a-f]+)|guide\/[0-9a-f]+)\.webp$/;   // 這些是內容一換檔名就換，拿過一次不用再拿
const FRESH = 6 * 3600e3;                                                  // 其他的 6 小時後重拿

self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope).pathname;
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(base)) return;
  const path = u.pathname.slice(base.length);
  if (GUARD.test(path)) e.respondWith(serve(path, e.clientId));
});

/* 跟畫面要目前的登入權杖；沒登入就拿不到 */
async function ask(id) {
  const c = (id && await self.clients.get(id)) || (await self.clients.matchAll({ type: 'window' }))[0];
  if (!c) return null;
  return new Promise(ok => {
    const ch = new MessageChannel(), t = setTimeout(() => ok(null), 10000);
    ch.port1.onmessage = e => { clearTimeout(t); ok(e.data) };
    c.postMessage({ type: 'mr-auth' }, [ch.port2]);
  });
}

async function serve(path, id) {
  const box = await caches.open(STORE), key = new URL(path, self.registration.scope).href, hit = await box.match(key);
  if (hit && (FIXED.test(path) || Date.now() - hit.headers.get('x-at') < FRESH)) return hit;
  const a = await ask(id);
  if (!a) return hit || new Response('', { status: 401 });
  try {
    const r = await fetch(`${a.base}/storage/v1/object/authenticated/${a.bucket}/${path}`,
      { headers: { apikey: a.key, Authorization: 'Bearer ' + a.token }, cache: 'no-cache' });
    if (!r.ok) return hit || r;
    const body = await r.blob();
    const out = () => new Response(body, { headers: { 'Content-Type': r.headers.get('content-type') || body.type, 'x-at': String(Date.now()) } });
    await box.put(key, out()).catch(() => { });   // 手機空間不夠就只用這一次
    return out();
  } catch { return hit || Response.error() }
}
