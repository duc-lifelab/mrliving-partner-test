'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = (d, o = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${o}>${d}</svg>`;
const ic = {
  home: I('<path d="M4 11.500L12 4.500l8 7M6.500 10v9.500h11V10"/>'), tl: I('<path d="M4.500 5.500h6v6h-6zM13.500 5.500h6v6h-6zM4.500 14.500h6v5h-6zM16.500 14v6M13.500 17h6"/>'), fu: I('<path d="M18 9.500a6 6 0 1 0-12 0c0 5-2 6.500-2 6.500h16s-2-1.500-2-6.500M10 19.500a2.200 2.200 0 0 0 4 0"/>'), pics: I('<path d="M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17"/><circle cx="15.500" cy="9" r="1.300"/>'), user: I('<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>'), cp: I('<path d="M9 9h11v11H9zM5.500 15H4V4h11v1.500"/>'),
  back: I('<path d="M15 5l-7 7 7 7"/>'), x: I('<path d="M6 6l12 12M18 6L6 18"/>'), find: I('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  ok: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="3"'), zoom: I('<path d="M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6"/>'),
  gift: I('<path d="M4 9h16v3.500H4zM5.500 12.500V20h13v-7.500M12 9v11M12 9C9 9 7.500 7.500 8 6s3-1 4 3c1-4 3.500-4.500 4-3s-1 3-4 3z"/>'), plus: I('<path d="M12 5v14M5 12h14"/>'), down: I('<path d="M7 10l5 5 5-5"/>'), cal: I('<path d="M4 6h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4"/>'), box: I('<path d="M4 5h16v4H4zM6 9v10h12V9M10 13h4"/>'), up: I('<path d="M12 19V6M6 11l6-6 6 6"/>'), book: I('<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>'), sync: I('<path d="M20 6v5h-5M4 18v-5h5M18.5 10A7 7 0 0 0 6 8M5.5 14A7 7 0 0 0 18 16"/>')
};
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const now = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const hm = s => s ? s.slice(11, 16) : '';
const store = {
  get(k, d) { try { return JSON.parse(Trial.box && k in Trial.box ? Trial.box[k] : localStorage.getItem('mrl.' + k)) ?? d } catch { return d } },
  set(k, v) { if (Trial.box && !Trial.pass(k)) { Trial.box[k] = JSON.stringify(v ?? null); return true } try { localStorage.setItem('mrl.' + k, JSON.stringify(v)); return true } catch { return false } }
};

/* ── 資料與同步：每改一次先存在手機，再存到你的帳號 ── */
const S = { visits: {}, customs: [], alias: {}, skus: {}, lib: null, cat: null, prod: {}, item: {}, cov: {}, online: true, ready: false, tags: store.get('tags', {}), promo: store.get('promo', null), talk: store.get('talk', {}), lead: store.get('lead', null) };
let dirty = store.get('dirty', {}), queue = store.get('customs', []), db = null;
const plain = o => JSON.parse(JSON.stringify(o));
/* 注音、拼音還在選字時，App 什麼都不做（不存檔、不更新畫面），選完字再一次處理；不然候選字會被吃掉 */
let composing = false;
document.addEventListener('compositionstart', () => { composing = true }, true);
document.addEventListener('input', e => { if (e.isComposing) e.stopImmediatePropagation() }, true);
document.addEventListener('compositionend', e => { composing = false; const t = e.target; setTimeout(() => t.dispatchEvent(new Event('input', { bubbles: true }))) }, true);
const inTime = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), ms))]);

function touch(v) {
  v.items?.forEach(i => { i.sched = judge(i, v); i.sku = skuOf(i); i.price = priceOf(i) });
  if (v.tmp) return;   // 只是逛圖庫，不存成客戶紀錄
  v.order = v.buy === 'yes' || v.items?.some(i => i.mark === 'buy') ? orderText(v) : ''; v.sum = brief2(v);
  autoFu(v); v.updated = Math.max(Date.now(), (v.updated || 0) + 1);
  S.visits[v.id] = v; dirty[v.id] = v;
  if (!store.set('dirty', dirty)) toast('手機暫存空間滿了，先不要關掉這一頁');
  showSync(); clearTimeout(touch.t); touch.t = setTimeout(sync, 700);
}
let syncing = false;
async function sync() {
  if (syncing || !db || Trial.box) return showSync(); syncing = true;   // 測試模式不碰雲端
  try {
    while (queue.length) {
      const { photo, ...c } = queue[0];
      if (photo && photo.length < 350000) c.photo = photo;
      else if (photo) toast('照片太大沒有存到，品項資料有存');
      await inTime(db.doc('customs/' + c.id).set(plain(c)));
      S.customs = [c, ...S.customs.filter(x => x.id !== c.id)]; queue.shift(); store.set('customs', queue);
    }
    for (const id of Object.keys(dirty)) {
      const v = plain(dirty[id]);
      await inTime(db.doc('visits/' + id).set(v));
      if (dirty[id] && dirty[id].updated === v.updated) delete dirty[id];
      store.set('dirty', dirty);
    }
    if (store.get('tagsNew')) { const n = store.get('tagsNew'); await inTime(db.doc('conf/tags').set(plain(S.tags))); if (store.get('tagsNew') === n) store.set('tagsNew', null) }
    if (store.get('talkNew')) { const n = store.get('talkNew'); await inTime(db.doc('conf/talk').set(plain(S.talk))); if (store.get('talkNew') === n) store.set('talkNew', null) }   // 他改過的公版話術
    S.online = true;
  } catch (e) { S.online = false; if (['quota_exceeded', 'invalid_argument'].includes(e?.code) && !sync.told) { sync.told = 1; toast('存不進去，先不要關掉這一頁，請聯繫朕彰確認') } }
  finally { syncing = false; showSync() }
}
const toBlob = u => { const b = atob(u.split(',')[1]); return new Blob([Uint8Array.from(b, c => c.charCodeAt(0))], { type: 'image/jpeg' }) };
setInterval(() => { if (Object.keys(dirty).length || queue.length || store.get('tagsNew') || store.get('talkNew')) sync() }, 5000);
Chase.onTalk = () => { store.set('talkNew', Date.now()); sync() };
addEventListener('online', sync);
document.addEventListener('visibilitychange', sync);
function showSync() {
  if (composing) return;
  const n = Object.keys(dirty).length + queue.length;
  $$('.sync').forEach(e => { e.className = 'sync' + (S.online ? '' : ' off'); e.innerHTML = `<i></i>${Trial.box ? '測試中' : !S.online ? '還沒上傳，先存手機' : n ? '儲存中' : db ? '已儲存' : '連線中'}` });
}
/* 雲端上的資料進來：手機還沒送出去的優先；正在看的那位客人就地更新 */
function merge(docs, sure) {
  let hit = 0; const ids = new Set();
  for (const d of docs) {
    const n = d.data(); if (!n?.id) continue; ids.add(n.id);
    const o = S.visits[n.id]; if (o && (o.updated || 0) >= (n.updated || 0)) continue;
    if (dirty[n.id]) { db.doc(`old/${n.id}_${dirty[n.id].updated}`).set(plain(dirty[n.id])).catch(() => { }); delete dirty[n.id]; store.set('dirty', dirty) }   // 別台改得比較新，沒採用的這份也留著
    if (o) { for (const k in o) delete o[k]; Object.assign(o, plain(n)) } else S.visits[n.id] = plain(n);
    hit = 1;
  }
  if (sure) { for (const id in S.visits) if (!ids.has(id) && !dirty[id] && S.ready) { delete S.visits[id]; hit = 1 } if (!S.ready) { S.ready = true; hit = 1 } }
  if (hit && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') refresh();
}
/* 永久刪除：只有封存的才能刪；連同這位客人沒採用的舊版本一起刪 */
async function erase(v) {
  if (!v.arch) return false;
  if (Trial.box) { delete S.visits[v.id]; delete dirty[v.id]; store.set('dirty', dirty); store.set('cur', null); return true }
  if (!db || !S.online) { toast('現在連不上，等右上角顯示「已儲存」再刪'); return false }
  for (let n = 0; syncing && n < 100; n++) await new Promise(ok => setTimeout(ok, 100));
  syncing = true; const mine = dirty[v.id]; clearTimeout(touch.t); delete dirty[v.id]; store.set('dirty', dirty);
  try {
    const old = await inTime(db.collection('old').get());
    for (const d of old.docs) if (d.id.startsWith(v.id + '_')) await inTime(db.doc('old/' + d.id).delete());
    await inTime(db.doc('visits/' + v.id).delete());
  } catch { if (mine) { dirty[v.id] = mine; store.set('dirty', dirty) } showSync(); toast('沒有刪掉，請再試一次'); return false } finally { syncing = false }
  delete S.visits[v.id]; store.set('cur', null); showSync(); return true;
}
async function connect() {
  const late = setTimeout(() => { if (!Trial.box && !S.ready) { S.slow = 1; S.online = false; showSync(); home() } }, 12000);
  try { db = window.Cloud?.createDbAdapter() || null } catch { }
  if (!db) { clearTimeout(late); S.ready = true; S.slow = 0; S.nodb = 1; S.online = !window.Cloud?.isPreview?.(); showSync(); return home() }
  const L = Trial.later, bad = () => L('bad', () => { S.online = false; S.slow = 1; showSync(); if (!layers.length) home() });
  db.collection('visits').onSnapshot(q => L('v' + !q.metadata.fromCache, () => { if (!q.metadata.fromCache) { clearTimeout(late); S.slow = 0; S.online = true } merge(q.docs, !q.metadata.fromCache); showSync() }), bad);
  db.collection('customs').onSnapshot(q => L('c', () => { S.customs = q.docs.map(d => d.data()).sort((a, b) => (b.created || '').localeCompare(a.created || '')) }), bad);
  db.collection('conf').onSnapshot(q => L('f', () => q.docs.forEach(d => {   // 自訂標籤、公版話術、採購交期、活動檔期
    if (d.id === 'talk' && !store.get('talkNew') && JSON.stringify(S.talk) !== JSON.stringify(d.data())) { S.talk = plain(d.data()); store.set('talk', S.talk); if (!layers.length) Chase.forget() }
    if (d.id === 'lead' && JSON.stringify(S.lead) !== JSON.stringify(d.data())) { S.lead = plain(d.data()); store.set('lead', S.lead); if (!layers.length) Chase.forget() }
    if (d.id === 'tags' && !store.get('tagsNew')) { S.tags = plain(d.data()); store.set('tags', S.tags) }
    if (d.id === 'promo' && JSON.stringify(S.promo) !== JSON.stringify(d.data())) { S.promo = plain(d.data()); store.set('promo', S.promo); if (!layers.length) home() }
  })), () => { });
  sync();
  inTime(db.doc('conf/check').set({ at: now(), lib: S.lib.at })).catch(() => { S.online = false; showSync(); toast('目前存不進去，請先確認網路與登入狀態') });   // 一打開就先確認能不能存
}
function catalog(d) {
  S.cat = d; S.alias = d.alias; S.rules = d.rules; S.skus = d.skus; S.lib = d.lib;
  for (const p of d.products) { S.prod[p.name] = p; for (const i of p.items) { i.p = p; i.key = index(i, p); S.item[i.id] = i } }
  for (const p of d.products) if (p.cim) S.cov[p.cover] = p.cim;
  const at = {};   // 每一包裡有哪些圖；內容一樣的圖共用同一格
  for (const i of Object.values(S.item)) [['t', 0], ['g', 5]].forEach(([k, o]) => { const [n, ...p] = i.im.slice(o, o + 5); const m = (at[n] ||= {}), j = p.join(); (m[j] ||= { ids: [], p }).ids.push(k + i.id) });
  for (const [id, [n, ...p]] of Object.entries(S.cov)) { const m = (at[n] ||= {}), j = p.join(); (m[j] ||= { ids: [], p }).ids.push('c' + id) }
  for (const n in at) inPack[n] = Object.fromEntries(Object.values(at[n]).map(x => [x.ids.join(' '), x.p]));
  S.byName = Object.fromEntries(Object.values(S.item).map(i => [i.name, i]));
}

/* ── 圖片：很多張拼成一張大圖，滑到才下載，下載後裁回一張一張 ── */
const packs = {}, urls = {}, inPack = {}, need = {}, jobs = {};
const raw = {};
const got = (k, blob) => { const u = URL.createObjectURL(blob); raw[u] = blob; k.split(' ').forEach(id => { urls[id] = u; need[id]?.forEach(f => f(u)); delete need[id] }) };
/* 裁圖放到背景做，畫面才不會頓；手機太舊、不支援時改回在畫面上慢慢裁 */
let helper = null;
try {
  if (typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.convertToBlob) {
    helper = new Worker(URL.createObjectURL(new Blob([`onmessage = async ({ data: { n, b, l } }) => { try {
      const m = await createImageBitmap(b), c = new OffscreenCanvas(1, 1), x = c.getContext('2d');
      if (!l) { const z = Math.min(1, Math.sqrt(12e6 / (m.width * m.height))); c.width = m.width * z; c.height = m.height * z; x.drawImage(m, 0, 0, c.width, c.height); return postMessage({ n, end: 1, o: await c.convertToBlob({ type: 'image/png' }) }) }
      for (const [k, [a, t, w, h]] of l) { c.width = w; c.height = h; x.drawImage(m, a, t, w, h, 0, 0, w, h); postMessage({ n, k, o: await c.convertToBlob({ type: 'image/jpeg', quality: .9 }) }) }
      m.close(); postMessage({ n, end: 1 }) } catch { postMessage({ n, bad: 1 }) } }`], { type: 'text/javascript' })));
    helper.onmessage = ({ data: d }) => d.k ? got(d.k, d.o) : (d.bad ? jobs[d.n]?.no() : jobs[d.n]?.ok(d.o), delete jobs[d.n]);
    helper.onerror = () => { helper = null; for (const n in jobs) { jobs[n].no(); delete jobs[n] } };
  }
} catch { helper = null }
async function unpack(n) {
  const r = await fetch('img/' + S.cat.packs[n]); if (!r.ok) throw r.status;
  const b = await r.blob(), hot = k => k.split(' ').some(id => need[id]) ? 0 : 1, l = Object.entries(inPack[n]).sort((x, y) => hot(x[0]) - hot(y[0]));   // 畫面正在等的先裁
  if (helper) try { return await new Promise((ok, no) => { jobs[n] = { ok, no }; helper.postMessage({ n, b, l }) }) } catch { }
  const bmp = await createImageBitmap(b), c = document.createElement('canvas'), x = c.getContext('2d'); let i = 0;
  for (const [k, [a, t, w, h]] of l) {
    if (urls[k.split(' ')[0]]) continue;
    c.width = w; c.height = h; x.drawImage(bmp, a, t, w, h, 0, 0, w, h);
    got(k, toBlob(c.toDataURL('image/jpeg', .9))); if (w > 400 || ++i % 6 === 0) await new Promise(ok => setTimeout(ok));
  }
  bmp.close?.(); c.width = 0;
}
function pic(id, big) {   // 圖庫的圖 → 可以顯示的網址。big：不填＝縮圖，1＝大圖，'c'＝系列封面
  const t = big === 'c' && S.cov[id] ? 'c' : big && big !== 'c' ? 'g' : 't', k = t + id, n = t === 'c' ? S.cov[id][0] : S.item[id].im[t === 'g' ? 5 : 0];
  if (urls[k]) return Promise.resolve(urls[k]);
  return new Promise((ok, no) => { (need[k] ||= []).push(ok); (packs[n] ||= unpack(n).catch(e => { delete packs[n]; throw e })).then(() => ok(urls[k]), no) });
}
const cpic = id => { const c = allCustoms().find(x => x.id === id); return c?.blob ? '/_blob/' + c.blob : c?.photo || '' };
const src = id => S.item[id] ? (urls['t' + id] ? `src="${urls['t' + id]}"` : `data-t="${id}"`) : `src="${esc(cpic(id))}"`;
const csrc = id => S.cov[id] ? (urls['c' + id] ? `src="${urls['c' + id]}"` : `data-t="${id}" data-c`) : src(id);
const fill = (m, n = 4) => pic(m.dataset.t, 'c' in m.dataset ? 'c' : 0).then(u => m.src = u).catch(() => n && m.isConnected && setTimeout(fill, 2500, m, n - 1));   // 沒載到會再試幾次
const eyes = new WeakMap();
function eye(root) {   // 快滑到才載入，不會一次載整區
  if (!eyes.has(root)) { const o = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { o.unobserve(e.target); fill(e.target) } }), { root: root === document ? null : root, rootMargin: '900px 0px' }); eyes.set(root, o) }
  return eyes.get(root);
}
new MutationObserver(() => $$('img[data-t]:not([data-w])').forEach(m => { m.dataset.w = 1; m.decoding = 'async'; eye(m.closest('.sheet .bd') || m.closest('.full') || document).observe(m) })).observe(document, { childList: true, subtree: true });

/* 有時候 App 給的頁面會比螢幕高，底部按鈕就掉到外面。量被切掉多少，整排往上補 */
let seenCut = 0, hadCut = -1;
/* iPhone 的 Claude App 有時忘了扣掉狀態列，頁面剛好多出那一段，而且從頁面裡量不到，只能用螢幕高度回推 */
function appCut() {
  return 0;   // 這段是補 Claude App 的標題列；測試版是獨立網頁，不能補，不然加到主畫面後底部會多一塊空白
  if (!/iPhone/.test(navigator.userAgent) || innerWidth > innerHeight) return 0;
  const H = Math.max(screen.height, screen.width), bar = { 667: 20, 736: 20, 780: 50, 812: 47, 844: 47, 852: 59, 874: 62, 896: 48, 912: 62, 926: 47, 932: 59, 956: 62 }[H] || 54;
  const over = innerHeight - (H - 47 - bar);   // 47＝App 上面那條標題列
  return over > 6 && over < bar + 8 ? Math.round(over) + (bar > 20 ? 14 : 0) : 0;   // 再留一點給最下面的橫線
}
function lift() {
  const v = Math.max(seenCut, appCut()); if (v === hadCut) return; hadCut = v;
  v ? document.documentElement.style.setProperty('--safe-b', `calc(env(safe-area-inset-bottom,0px) + ${v}px)`) : document.documentElement.style.removeProperty('--safe-b');
}
addEventListener('resize', lift); lift();
try {
  const m = document.createElement('i'); m.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:160px;pointer-events:none;visibility:hidden'; document.body.append(m);
  new IntersectionObserver(l => {
    const e = l[l.length - 1], a = e.boundingClientRect, b = e.intersectionRect, cut = e.isIntersecting && b.height && b.top - a.top < 2 ? Math.round(a.bottom - b.bottom) : 0; seenCut = cut > 3 ? cut : 0; lift();
  }, { threshold: Array.from({ length: 81 }, (_, k) => k / 80) }).observe(m);
} catch { }

/* ── 畫面層：手機的返回手勢＝關掉最上面一層 ── */
const layers = []; let waiting = [];
function open(cls, html, wire, redraw) {
  const el = document.createElement('div'); el.className = cls; el.innerHTML = html; if (cls === 'full') window.Help?.bar(el);
  document.body.append(el); layers.push({ el, redraw });
  if (cls === 'full' && layers.length > 1 && !$('.dock', el)) $('header .row', el).insertAdjacentHTML('beforeend', `<button class="ib" data-nav="home" aria-label="回主頁">${ic.home}</button>`); try { history[tabSwap ? 'replaceState' : 'pushState']({ n: layers.length }, '') } catch { }
  if (cls === 'full') glide(el, 18); document.body.style.overflow = 'hidden'; wire?.(el); return el;
}
addEventListener('popstate', e => {
  const n = e.state?.n || 0;
  if (!waiting.length && layers.length - n > 1 && Date.now() - Place.saved < 18e4) {   // 剛下載完，手機把返回紀錄清掉：畫面留著，紀錄補回去
    for (let k = n + 1; k <= layers.length; k++) try { history.pushState({ n: k }, '') } catch { } return;
  }
  drop(n);
});
function drop(n) {
  let full = false; while (layers.length > n) { const { el } = layers.pop(); full ||= el.className.startsWith('full'); el.remove() }
  if (!layers.length) document.body.style.overflow = '';
  refresh(); if (full && !moving) glide(layers.length ? layers.at(-1).el : $('#app'), -18); waiting.splice(0).forEach(f => f());
}
const close = (k = 1) => new Promise(ok => { k = Math.min(k, layers.length); if (!k) return ok(); waiting.push(ok); const n = layers.length - k; try { history.go(-k) } catch { } setTimeout(() => { if (waiting.includes(ok)) drop(n) }, 350) });
const closeTo = n => close(layers.length - n);
function refresh() { const l = layers[layers.length - 1]; l ? l.redraw?.() : home() }
function sheet(title, body, foot, wire) {
  return open('shade', `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2><button class="ib" data-x aria-label="關閉">${ic.x}</button></div><div class="bd">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ''}</div>`, el => {
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-x]')) close() }); wire?.(el);
  });
}
function toast(m, undo) {
  $('.toast')?.remove(); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = m;
  if (undo) { const b = document.createElement('button'); b.textContent = '復原'; b.onclick = () => { t.remove(); undo() }; t.append(b) }
  document.body.append(t); clearTimeout(toast.t); toast.t = setTimeout(() => t.remove(), undo ? 6000 : 2600);
}

/* ── 記住看到哪裡：下載或切去別的 App，手機可能把這頁整個重開，回來要接著做 ── */
const Place = (() => {
  let on = false, t; const P = { saved: 0 };
  const top = () => layers.filter(l => l.at);
  P.mark = (k, v) => { const l = layers[layers.length - 1]; if (l) { l.at = [k, v.id || '']; l.v = v } Trial.mark(k) };
  P.keep = () => {
    if (!on) return; clearTimeout(t); t = 0; const l = top(); if (!l.length) return store.set('at', null);
    const v = l[0].v; store.set('at', { t: Date.now(), p: l.map(x => [x.at[0], Math.round(x.el.scrollTop)]), id: v.id || '', b: v.tmp ? plain(v) : null, s: window.Send?.pack(v) || null, c: v.id ? Chase.pack(v) : null });
  };
  const soon = () => { t ||= setTimeout(P.keep, 250) };
  ['click', 'input', 'scroll'].forEach(e => document.addEventListener(e, soon, true)); addEventListener('popstate', soon);
  addEventListener('pagehide', P.keep); document.addEventListener('visibilitychange', () => document.hidden && P.keep());
  P.save = async (dl, o) => { P.saved = Date.now(); P.keep(); try { return await dl.save(o) } finally { P.saved = Date.now(); soon() } };
  const scroll = (el, y) => {   // 圖是慢慢長出來的，夠高了再捲回去；手一碰就不搶
    if (!y) return; let stop = 0; const t0 = Date.now(), end = () => stop = 1; el.addEventListener('touchstart', end, { once: true, passive: true }); el.addEventListener('wheel', end, { once: true, passive: true });
    const go = () => { if (stop || !el.isConnected) return; el.scrollTop = y; if (Math.abs(el.scrollTop - y) > 2 && Date.now() - t0 < 1e4) setTimeout(go, 200) }; go();
  };
  P.start = () => { on = true };
  P.back = () => {
    const a = store.get('at', null), cur = store.get('cur', null), fresh = a && Date.now() - a.t < 72e5, id = fresh ? a.id : cur; on = !id && !(fresh && a.b);
    if (on) return; const done = () => { on = true; $('#pb')?.remove() };
    const show = v => {
      done(); if (!fresh) return v.end ? 0 : visit(v.id);
      if (a.s) window.Send?.unpack(v, a.s); if (a.c) Chase.unpack(v, a.c);
      for (const [k, y] of a.p) { const n = layers.length; k === 'v' ? visit(v.id) : k === 'b' ? gallery() : k === 's' ? Send.open(v) : k === 'c' ? Chase.page(v) : quote(v); const l = layers[n]; if (l) scroll(l.el, y) }
      P.keep();
    };
    if (fresh && a.b) { browse = a.b; return show(browse) }
    if (fresh) { const b = document.createElement('div'); b.id = 'pb'; b.setAttribute('role', 'status'); b.innerHTML = '<p>回到剛剛的客人…</p><button class="btn line">回主頁</button>'; $('button', b).onclick = () => { clearInterval(w); done(); store.set('at', null) }; document.body.append(b) }
    const t0 = Date.now(), w = setInterval(() => {
      const v = S.visits[id]; if (layers.length || Date.now() - t0 > (fresh ? 2e4 : 8e3) || (S.ready && !v)) { clearInterval(w); return done() }
      if (v) { clearInterval(w); show(v) }
    }, 100);
  };
  return P;
})();

/* ── 底部選單只放三個（朕彰 2026-12-31 定）：現場服務客人用的（新增客戶、產品圖庫、選購說明）在主頁，偶爾才用的在這裡 ── */
const live = () => Object.values(S.visits).filter(v => !v.arch && !v.end && gap(v) === 0).sort((a, b) => b.start.localeCompare(a.start));
const TABS = [['home', 'home', '主頁'], ['fu', 'fu', '追蹤'], ['tl', 'tl', '小工具']];
const dock = on => `<nav class="dock" aria-label="選單"><div class="wrap">${TABS.map(([k, i, t]) => { const c = k === 'fu' ? Chase.todo() : 0; return `<button data-nav="${k}" class="${k === on ? 'on' : ''}" ${k === on ? 'aria-current="page"' : ''}${c ? ` aria-label="${t}，${c} 位要處理"` : ''}>${ic[i]}${c ? `<em>${c}</em>` : ''}<span>${t}</span></button>` }).join('')}</div></nav>`;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, toTop = el => el.scrollTo({ top: 0, behavior: calm || el.scrollTop > 6000 ? 'auto' : 'smooth' });
let browse = null;   // 逛圖庫時勾的品項，切到別頁再回來還在
function gallery() { browse ||= { tmp: 1, items: [] }; browse.start = now(); picker(browse) }
function newVisit() { const v = { id: rid(), start: now(), created: now(), items: [], fv: 1 }; homeQ = homeD = ''; fil = 'all'; delete folds[D.today()]; touch(v); visit(v.id) }   // fv：開始用追蹤確認之後的客人
let moving = false, tabSwap = false;
/* 換頁的小動畫：只動內容，標題列和下面的按鈕不動。x 大於 0 從右邊進來。手機設定「減少動態效果」時不會動 */
function glide(el, x) { if (calm || !el) return; el.style.setProperty('--dx', x + 'px'); el.classList.remove('gld'); void el.offsetWidth; el.classList.add('gld'); clearTimeout(el.gt); el.gt = setTimeout(() => el.classList.remove('gld'), 260) }
async function nav(to) {
  if (moving) return; const top = layers[0], at = top?.nav || (layers.length ? '' : 'home'), n = k => TABS.findIndex(t => t[0] === k), dx = n(to) > n(at) ? 26 : -26;
  if (at === to) return layers.length > 1 ? closeTo(1) : toTop(top?.el || document.scrollingElement);   // 已經在這一頁：回到最上面
  const show = () => { to === 'fu' ? Chase.list() : tools(); if (layers.length) glide(layers.at(-1).el, dx) };
  if (to !== 'home' && layers.length === 1 && top.nav) {   // 兩頁直接換，中間不閃過主頁
    layers.pop(); top.el.remove(); tabSwap = true; try { show() } finally { tabSwap = false }
    if (!layers.length) { document.body.append(top.el); layers.push(top) } return;
  }
  moving = true; try { await closeTo(0) } finally { moving = false }
  if (to === 'home') { scrollTo(0, 0); return glide($('#app'), dx) } show();
}
/* 主頁、追蹤、小工具：左右滑也能換。從螢幕最邊邊開始的是手機的返回手勢，會自己左右捲的（分類、日期）也不搶 */
{
  let a = null; const tab = () => layers.length ? layers.length === 1 && layers[0].nav || '' : 'home';
  addEventListener('touchstart', e => { const t = e.touches[0]; a = e.touches.length > 1 || t.clientX < 28 || t.clientX > innerWidth - 28 || e.target.closest?.('.filters,.scroll,.gr,input,textarea,.dock,#trial') || !TABS.some(x => x[0] === tab()) ? null : [t.clientX, t.clientY, Date.now()] }, { passive: true });
  addEventListener('touchcancel', () => a = null, { passive: true });
  addEventListener('touchend', e => {
    if (!a) return; const t = e.changedTouches[0], x = t.clientX - a[0], y = t.clientY - a[1], ok = Math.abs(x) > 64 && Math.abs(y) < Math.abs(x) * .5 && Date.now() - a[2] < 700; a = null;
    const to = ok && TABS[TABS.findIndex(k => k[0] === tab()) + (x < 0 ? 1 : -1)]; if (to) nav(to[0]);
  }, { passive: true });
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-nav]'); if (b) nav(b.dataset.nav) });

/* ── 電腦：滑鼠按住就能左右拖，跟手機滑一樣（分類、比價、看大圖、主頁／追蹤／小工具換頁）。手機不會走到這裡 ── */
{
  let d = null, eat = false, wx = 0, wt = 0, rest = 0; const tab = () => layers.length ? layers.length === 1 && layers[0].nav || '' : 'home', next = x => TABS.some(t => t[0] === tab()) && TABS[TABS.findIndex(t => t[0] === tab()) + (x < 0 ? 1 : -1)];
  const strip = t => { for (let e = t; e && e !== document.body && !e.matches('.full'); e = e.parentElement) if (e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return e; return null };
  addEventListener('pointerdown', e => {
    eat = false; d = null; if (e.pointerType !== 'mouse' || e.button || e.defaultPrevented || e.target.closest?.('input,textarea,select,canvas,.zoom,#trial')) return;
    const b = strip(e.target); if (b || next(1) || next(-1)) d = { b, x: e.clientX, y: e.clientY, s: b?.scrollLeft, t: Date.now(), px: e.clientX, v: 0, on: false };
  });
  addEventListener('pointermove', e => {
    if (!d) return; if (!(e.buttons & 1)) return up(e); const x = e.clientX - d.x, y = e.clientY - d.y;
    if (!d.on) { if (Math.abs(x) < 6 || Math.abs(x) < Math.abs(y)) return; if (!d.b && String(getSelection())) return d = null; d.on = true; if (d.b) { clearTimeout(d.b.snapT); d.b.style.scrollSnapType = 'none'; d.b.classList.add('drg') } }
    d.v = d.v * .6 + (e.clientX - d.px) * .4; d.px = e.clientX; if (d.b) { getSelection().removeAllRanges(); d.b.scrollLeft = d.s - x }
  });
  function up(e) {
    const g = d; d = null; if (!g?.on) return; eat = true; setTimeout(() => eat = false, 60); const x = e.clientX - g.x, b = g.b;
    if (!b) { const to = Math.abs(x) > 80 && Math.abs(e.clientY - g.y) < Math.abs(x) * .5 && Date.now() - g.t < 900 && next(x); if (to) nav(to[0]); return }
    b.classList.remove('drg'); b.style.scrollSnapType = ''; if (getComputedStyle(b).scrollSnapType === 'none') { if (Math.abs(g.v) > 3) b.scrollBy({ left: -g.v * 14, behavior: calm ? 'auto' : 'smooth' }); return }
    const at = [...b.children].map(c => c.offsetLeft - b.children[0].offsetLeft), close1 = p => at.reduce((m, a, i) => Math.abs(a - p) < Math.abs(at[m] - p) ? i : m, 0), from = close1(g.s), near = close1(b.scrollLeft);
    const to = near === from && Math.abs(x) > 50 ? Math.max(0, Math.min(at.length - 1, from + (x < 0 ? 1 : -1))) : near;   // 拖一點點就換下一張，跟手機一樣
    b.style.scrollSnapType = 'none'; b.scrollTo({ left: at[to], behavior: calm ? 'auto' : 'smooth' }); b.snapT = setTimeout(() => b.style.scrollSnapType = '', 500);
  }
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('click', e => { if (eat) { eat = false; e.preventDefault(); e.stopPropagation() } }, true);   // 拖完放開，不要當成點選
  addEventListener('dragstart', e => { if (d) e.preventDefault() });
  /* 觸控板兩指左右滑：換主頁、追蹤、小工具 */
  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5 || !next(1) && !next(-1) || strip(e.target) || e.target.closest?.('canvas')) return; e.preventDefault();
    const n = Date.now(); if (n - wt > 160) wx = rest = 0; wt = n; if (rest) return; wx -= e.deltaX; if (Math.abs(wx) < 90) return; rest = 1; const to = next(wx); if (to) nav(to[0]);
  }, { passive: false });
}

/* ── 首頁 ── */
const gap = v => Math.round((new Date(D.today() + 'T12:00') - new Date(v.start.slice(0, 10) + 'T12:00')) / 864e5);   // 幾天前來的
/* 資料還沒傳：有品項（或自己選了「還沒」）、沒標已傳或不用傳；還在接待的先不算，但隔天還沒按結束的要算 */
const needSend = v => !v.arch && !['yes', 'skip'].includes(v.sent) && (v.items?.length > 0 || v.sent === 'no') && (!!v.end || gap(v) > 0);
const FIL = { all: ['今天', () => 1], live: ['進行中', v => !v.end], send: ['資料還沒傳', needSend], fu: ['追蹤還缺', v => v.fv && v.end && fuState(v) === 'todo'], think: ['未下單', v => ['think', 'no'].includes(v.buy)], quote: ['報價單', v => v.buy === 'quote'], yes: ['已購買', v => v.buy === 'yes'], every: ['全部', () => 1], arch: ['封存', v => v.arch] };   // all＝平常的樣子：只列今天；打字找、選日期時才找全部
let fil = 'all', homeQ = '', homeD = '', folds = {}, moreSend = false;   // homeD：選了哪一天（或哪個月）
const vname = v => v.line || v.desc || '新客戶';
const thumb = i => i.custom ? (cpic(i.id) ? src(i.id) : '') : (cur(i) ? src(cur(i).id) : '');
const cur = i => i.custom ? null : S.item[i.id] || S.byName?.[i.name];
const area = v => (v.city || '') + (v.dist || '');
const wk = d => '週' + '日一二三四五六'[new Date(d + 'T12:00').getDay()], monT = m => `${m.slice(0, 4)} 年 ${+m.slice(5, 7)} 月`;
const dayT = d => `${d.slice(0, 4) === D.today().slice(0, 4) ? '' : d.slice(0, 4) + '/'}${D.md(d)} ${wk(d)}`;
const rel = d => ({ 0: '今天', 1: '昨天', 2: '前天' }[gap({ start: d })] || '');
const dayLabel = s => { const d = s.slice(0, 10); return [rel(d), dayT(d)].filter(Boolean).join(' ') };
/* 標記商品資料傳了沒：只改這一格，不重算已經排好的交期 */
function stampSent(v, was) { if (v.sent !== 'yes') delete v.sentAt; else if (was !== 'yes') v.sentAt = D.today() }   // 記下哪天傳的，追蹤至少隔 3 天
function setSent(v, a) {
  const old = v.sent, at = v.sentAt, put = x => { if (x) v.sent = x; else delete v.sent; if (x === old && at) v.sentAt = at; else stampSent(v, old); autoFu(v); v.updated = Math.max(Date.now(), (v.updated || 0) + 1); S.visits[v.id] = v; dirty[v.id] = v; if (!store.set('dirty', dirty)) toast('手機暫存空間滿了，先不要關掉這一頁'); clearTimeout(touch.t); touch.t = setTimeout(sync, 700); refresh(); showSync() };
  put(a); toast(`${vname(v)}：${a === 'yes' ? '已傳' : '不用傳'}`, () => put(old));
}
function card(v) {
  const it = v.items || [], tag = [];
  if (v.arch) tag.push(['', '已封存']); else if (!v.end) tag.push(gap(v) > 0 ? ['a', '還沒按結束'] : ['g', '接待中']);
  if (v.buy === 'yes') tag.push(['g', '已購買']); if (v.buy === 'quote') tag.push(['', '報價單']); if (['think', 'no'].includes(v.buy)) tag.push(['', '未下單']);
  if (needSend(v)) tag.push(['a', '資料還沒傳']);
  if (v.fv && v.end) { const s = fuState(v); if (s === 'ok') tag.push(['g', '追蹤已確認']); else if (s === 'todo') tag.push(['a', '追蹤還缺：' + fuMiss(v).join('、')]) }
  return `<button class="vcard ${v.end ? '' : 'live'}" data-v="${v.id}"><div class="t"><b>${esc(vname(v))}${v.end && !v.arch ? Chase.heatTag(v) : ''}</b><span class="when">${hm(v.start)}${v.end ? '–' + hm(v.end) : ' 開始'}</span></div>
  <div class="d">${esc([v.line && v.desc, area(v), v.due].filter(Boolean).join('・') || '還沒填資料')}</div>
  ${it.length ? `<div class="minis">${it.slice(0, 5).map(i => thumb(i) ? `<img ${thumb(i)} alt="">` : '').join('')}<span>${it.length} 項</span></div>` : ''}
  ${tag.length ? `<div class="tags">${tag.map(([c, t]) => `<span class="tag ${c}">${t}</span>`).join('')}</div>` : ''}</button>`;
}
/* 依日期收合：一週內一天一組，更早的先收成月份。找東西時全部打開 */
const perDay = (vs, n) => { const m = new Map(); vs.forEach(v => { const k = v.start.slice(0, n); m.has(k) ? m.get(k).push(v) : m.set(k, [v]) }); return [...m] };
const isOpen = (k, def) => folds[k] ?? def;
const foldHead = (k, on, title, sub, vs, cls = '') => {
  const n = vs.filter(needSend).length;
  return `<button class="day ${cls}" data-fold="${k}" aria-expanded="${on}"><span class="dayh"><b>${title}</b>${sub ? `<i>${sub}</i>` : ''}<span class="n">${vs.length} 位</span></span>${on || (cls && !n) ? '' : `<span class="dayn">${n ? `<span class="tag a">${n} 位還沒傳</span>` : ''}${cls ? '' : `<small>${esc(vs.map(vname).join('、'))}</small>`}</span>`}${ic.down}</button>`;
};
function dayList(vs, all) {   // all：搜尋、選日期、選分類時，全部先打開
  const p = all ? 'q' : '', first = vs[0]?.start.slice(0, 10);
  const day = ([d, l]) => { const on = isOpen(p + d, all || d === first); return foldHead(p + d, on, dayT(d), rel(d), l) + (on ? l.map(card).join('') : '') };
  const near = vs.filter(v => gap(v) < 7), far = vs.filter(v => gap(v) >= 7);
  if (all) return perDay(vs, 10).map(day).join('');
  return perDay(near, 10).map(day).join('') + perDay(far, 7).map(([m, l]) => { const on = isOpen(m, !near.length && first.startsWith(m)); return foldHead(m, on, near.some(v => v.start.startsWith(m)) ? `${+m.slice(5)} 月較早` : monT(m), '', l, 'mon') + (on ? `<div class="in">${perDay(l, 10).map(day).join('')}</div>` : '') }).join('');
}
const flat = s => norm(s).replace(/\s+/g, '');
const dateHit = (v, q) => { const d = v.start.slice(0, 10), m = D.md(d); return /^\d{1,2}\/\d{1,2}$/.test(q) ? m === q.split('/').map(Number).join('/') : [`${+d.slice(5, 7)}月${+d.slice(8)}日`, `${+d.slice(5, 7)}月${+d.slice(8)}`, `${+d.slice(5, 7)}月`, D.f(d), d, wk(d), rel(d)].includes(q) };
/* 首頁提醒收成一行，點標題打開；記住上次是開還是收 */
const foldOn = (k, def) => store.get('fd', {})[k] ?? !!def;
const foldBar = (k, t, def) => `<button class="fdh" type="button" data-fd="${k}" aria-expanded="${foldOn(k, def)}"><b>${t}</b>${ic.down}</button>`;
function foldTap(e) { const b = e.target.closest('[data-fd]'); if (!b) return false; store.set('fd', { ...store.get('fd', {}), [b.dataset.fd]: b.getAttribute('aria-expanded') !== 'true' }); return true }
function unsent() {   // 追蹤頁最上面：資料還沒傳的，等最久的排前面
  const l = Object.values(S.visits).filter(needSend).sort((a, b) => a.start.localeCompare(b.start)), show = moreSend ? l : l.slice(0, 3), ago = v => { const n = gap(v); return n > 2 ? `${n} 天前` : rel(v.start.slice(0, 10)) };
  return [l, show.map(v => `<div class="rr"><button class="go" data-v="${v.id}"><b>${esc(vname(v))}</b><small>${[`${dayT(v.start.slice(0, 10))}${ago(v) ? `（${ago(v)}）` : ''}`, !(v.line || '').trim() ? '沒有 LINE' : v.items?.length ? v.items.length + ' 項' : ''].filter(Boolean).join('・')}</small></button><button class="sm" data-sent="${v.id}" aria-label="${esc(vname(v))} 的資料已傳">已傳</button></div>`).join('') + (l.length > 3 ? `<button class="more" data-more>${moreSend ? '收起' : `還有 ${l.length - 3} 位，全部列出來`}</button>` : '')];
}
function home() {
  if (layers.length) return;
  store.set('cur', null);
  const all = Object.values(S.visits).sort((a, b) => b.start.localeCompare(a.start));
  const td = D.today(), n0 = all.filter(v => !v.arch && v.start.slice(0, 10) === td).length, pr = promo();
  $('#app').innerHTML = `<header><div class="row wrap"><img class="mark" src="icon-180.png" alt=""><h1>門市接待</h1><span class="sync"></span><button class="qb" data-hub aria-label="教學與測試模式"><i>?</i></button></div></header><main class="wrap">
  <section class="hero">${ART}<div class="hd0"><h2>${+td.slice(5, 7)} 月 ${+td.slice(8)} 日<small>${wk(td)}</small></h2>${pr ? `<p>${esc(promoEnd() || pr.name)}</p>` : ''}</div>
   <button class="btn main new">${ic.plus}新增客戶</button><div class="two"><button class="btn line" id="gal">${ic.find}產品圖庫</button><button class="btn line" id="gd">${ic.book}選購說明</button></div></section>
  <div class="find"><div class="search">${ic.find}<input type="search" id="fq" placeholder="找客戶：LINE 名稱" value="${esc(homeQ)}" aria-label="搜尋客戶的 LINE 名稱" autocomplete="off" autocapitalize="off" enterkeyhint="search"><button data-clr aria-label="清除搜尋" hidden>${ic.x}</button></div><button class="btn line cal" id="cal">${ic.cal}<span>${homeD ? esc(homeD.length > 7 ? D.md(homeD) : +homeD.slice(5) + ' 月') : '日期'}</span></button></div>
  <div class="filters">${homeD ? `<button class="chip on" data-nod aria-label="取消日期">${homeD.length > 7 ? dayT(homeD) : monT(homeD)} ✕</button>` : ''}${Object.entries(FIL).map(([k, [n, f]]) => { const c = k === 'all' ? n0 : all.filter(v => (k === 'arch' || !v.arch) && f(v)).length; return `<button class="chip ${k === fil && !(k === 'all' && homeD) ? 'on' : ''}" data-f="${k}">${n}${k !== 'every' && c ? ' ' + c : ''}</button>` }).join('')}</div>
  ${fil === 'arch' && all.some(v => v.arch) ? '<p class="hint">點進客人，最下面可以放回清單或永久刪除。</p>' : ''}<div class="ghead alr" hidden><button data-all></button></div><div id="list"></div></main>${dock('home')}`;
  let keys = [];
  const pool = () => all.filter(v => homeQ.trim() && fil === 'all' ? 1 : (fil === 'arch' || !v.arch) && FIL[fil][1](v));
  const draw = () => {
    const q = flat(homeQ), vs = pool().filter(v => !homeD || v.start.startsWith(homeD)), wide = !!(q || homeD || !['all', 'every'].includes(fil)), one = !q && !homeD && fil === 'all';
    let html;
    if (q) {   // LINE 名稱（和收貨人、客戶描述）、日期符合的先列；只有需求或品項提到的放後面
      const top = vs.filter(v => [v.line, v.name, v.desc].some(x => flat(x).includes(q)) || dateHit(v, q)), rest = vs.filter(v => !top.includes(v) && flat([v.needs, v.memo, v.track, area(v), ...(v.items || []).map(i => i.name)].join(' ')).includes(q));
      html = dayList(top, 1) + (rest.length ? `<p class="hint also">${top.length ? '另外 ' : '名稱沒有符合的，'}${rest.length} 位在需求、地區或品項裡有提到</p>${dayList(rest, 1)}` : '');
    } else html = one ? vs.filter(v => v.start.slice(0, 10) === td).sort((a, b) => !!a.end - !!b.end).map(card).join('') : dayList(vs, wide);
    $('#list').innerHTML = html || `<p class="empty">${all.length ? (q || homeD ? '找不到符合的客戶' : one ? '以前的客人，用上面搜尋，或按「日期」選一天。' : '這個分類目前沒有客戶') : S.nodb ? '讀不到客戶資料。請確認網路和登入狀態，再重新打開這個頁面。' : S.slow ? '網路比較慢，客戶資料還沒讀到。可以先新增客戶，連上後會自動存。' : S.ready ? '客人進門時按「新增客戶」，會自動記下開始時間。' : '讀取客戶資料中…'}</p>`;
    $('[data-clr]').hidden = !homeQ; keys = $$('#list [data-fold]').map(b => [b.dataset.fold, b.getAttribute('aria-expanded') === 'true']);
    const a = $('[data-all]'); a.parentElement.hidden = keys.length < 2; a.textContent = keys.some(k => k[1]) ? '全部收合' : '全部打開';
  };
  draw(); showSync();
  $('.new').onclick = newVisit;
  $('#gd').onclick = () => guides();
  $('#gal').onclick = gallery;
  $('#fq').oninput = e => { homeQ = e.target.value; draw() };
  $('[data-clr]').onclick = () => { homeQ = $('#fq').value = ''; draw(); $('#fq').focus() };
  $('#cal').onclick = () => calendar(pool());
  $('[data-nod]')?.addEventListener('click', () => { homeD = ''; home() });
  $('[data-all]').onclick = () => {
    const on = !keys.some(k => k[1]); keys.forEach(k => folds[k[0]] = on); draw();
    if (on) { keys.forEach(k => folds[k[0]] = true); draw() }   // 月份打開後，裡面的日子也要列進來
  };
  $$('[data-f]').forEach(b => b.onclick = () => { const x = $('.filters').scrollLeft; fil = b.dataset.f; if (fil === 'all') homeD = ''; home(); $('.filters').scrollLeft = x });
  $('#list').onclick = e => { const b = e.target.closest('[data-v]'), f = e.target.closest('[data-fold]'); if (b) visit(b.dataset.v); if (f) { folds[f.dataset.fold] = f.getAttribute('aria-expanded') !== 'true'; draw() } };
}
/* 選日期：有客人的日子才能點，下面寫幾位 */
function calendar(vs) {
  const n = {}; vs.forEach(v => { const d = v.start.slice(0, 10); n[d] = (n[d] || 0) + 1 });
  const td = D.today(), days = Object.keys(n).sort(), lo = (days[0] || td).slice(0, 7), hi = [td, days[days.length - 1] || td].sort()[1].slice(0, 7);
  let m = (homeD || td).slice(0, 7);
  sheet('選日期', '<div id="cm"></div>', homeD ? '<button class="btn line grow" data-none>取消日期，看全部</button>' : '', el => {
    const mv = k => { const [y, a] = m.split('-').map(Number); return D.mk(y, a + k, 1).slice(0, 7) };
    const draw = () => {
      const [y, a] = m.split('-').map(Number), pad = new Date(y, a - 1, 1).getDay(), len = new Date(y, a, 0).getDate(), sum = vs.filter(v => v.start.startsWith(m)).length;
      $('#cm', el).innerHTML = `<div class="cmh"><button class="ib" data-mv="-1" aria-label="上個月" ${m <= lo ? 'disabled' : ''}>${ic.back}</button><b>${monT(m)}</b><button class="ib nx" data-mv="1" aria-label="下個月" ${m >= hi ? 'disabled' : ''}>${ic.back}</button></div>
      <div class="cg">${[...'日一二三四五六'].map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(pad)}${Array.from({ length: len }, (_, i) => { const d = D.mk(y, a, i + 1), c = n[d]; return `<button data-d="${d}" class="${d === homeD ? 'on' : ''}${d === td ? ' td' : ''}" ${c ? '' : 'disabled'} aria-label="${dayT(d)}${c ? `，${c} 位` : '，沒有客人'}">${i + 1}<small>${c ? c + ' 位' : ''}</small></button>` }).join('')}</div>
      <button class="btn soft" data-mon style="width:100%;margin-top:14px" ${sum ? '' : 'disabled'}>${sum ? `看 ${a} 月全部 ${sum} 位` : '這個月沒有客人'}</button>`;
    };
    draw();
    const pick = d => { homeD = d; Object.keys(folds).forEach(k => k[0] === 'q' && delete folds[k]); close() };
    el.addEventListener('click', e => {
      const h = s => e.target.closest(s);
      if (h('[data-mv]')) { m = mv(+h('[data-mv]').dataset.mv); return draw() }
      if (h('[data-d]')) return pick(h('[data-d]').dataset.d);
      if (h('[data-mon]')) return pick(m); if (h('[data-none]')) pick('');
    });
  });
}

/* ── 客戶頁 ── */
const seg = (k, v, opts) => `<div class="seg" data-seg="${k}">${opts.map(([a, b]) => `<button type="button" class="${v[k] === a ? 'on' : ''}" data-a="${a}" aria-pressed="${v[k] === a}">${b}</button>`).join('')}</div>`;
function bind(el, v, after) {
  const mark = el.mark = () => {
    $$('[data-chips]', el).forEach(c => { const ts = (v[c.dataset.chips] || '').split(/[、\n]/).map(s => s.trim()); $$('[data-t]', c).forEach(b => b.classList.toggle('on', b.dataset.t.split('、').every(x => ts.includes(x)))) });
    $$('[data-one]', el).forEach(c => { const x = c.dataset.one === 'when' ? whenOf(v) : v[c.dataset.one]; $$('.chip', c).forEach(b => { const on = b.dataset.a === x; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) }) });
  };
  const grow = t => { if (t.tagName === 'TEXTAREA') { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px' } };
  el.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; v[k] = e.target.value; grow(e.target); mark(); touch(v); after?.(k) });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-chips] [data-t]'), s = e.target.closest('[data-seg] button'), g = e.target.closest('[data-tags]'), o = e.target.closest('[data-one] .chip');
    if (g) return tagEdit(g.dataset.tags);
    if (o) { const k = o.parentElement.dataset.one, a = o.dataset.a; v[k] = (k === 'when' ? whenOf(v) : v[k]) === a ? '' : a; mark(); touch(v); return after?.(k) }
    if (b) {
      const k = b.parentElement.dataset.chips, t = b.dataset.t, f = $(`[data-k="${k}"]`, el);
      tagTap(v, k, t);
      if (f) { f.value = v[k]; grow(f) } mark(); touch(v); after?.(k);
    }
    if (s) { const k = s.parentElement.dataset.seg, a = s.dataset.a; v[k] = v[k] === a ? '' : a; $$('button', s.parentElement).forEach(x => { x.classList.toggle('on', x.dataset.a === v[k]); x.setAttribute('aria-pressed', x.dataset.a === v[k]) }); touch(v); after?.(k) }
  });
  mark(); requestAnimationFrame(() => $$('textarea', el).forEach(grow));
}
function visit(id) {
  const v = S.visits[id]; if (!v) return; v.items ||= []; store.set('cur', id);
  const el = open('full', `<header data-hb="flow"><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1></h1><span class="sync"></span></div></header>
  <main class="wrap">
   <section class="card rem" id="snd" hidden><h2>商品資料還沒傳</h2><button class="btn main" data-send style="width:100%;margin-top:10px">傳給客人</button><div class="two"><button class="btn line" data-snd="yes">已傳</button><button class="btn line" data-snd="skip">不用傳</button></div></section><section class="card" id="its"></section><section class="card money" id="mny" hidden></section>
   <section class="card"><h2>客戶</h2><div id="ht"></div>
    <div class="f"><label for="ds">客戶描述</label><input id="ds" data-k="desc" value="${esc(v.desc)}" placeholder="例如：女生跟媽媽一起來" autocomplete="off">${chips('desc', 'desc')}</div>
    <div class="f"><label for="ln">LINE 名稱</label><input id="ln" data-k="line" value="${esc(v.line)}" autocomplete="off" autocapitalize="off"></div>
    <div class="f"><span class="lb">居住地</span><button class="pick" id="area"></button><input data-k="addr" id="addr" value="${esc(v.addr)}" placeholder="詳細地址（需要時再填）" aria-label="詳細地址" style="margin-top:8px" autocomplete="off"></div>
   </section>
   <section class="card"><h2>需求</h2>
    <div class="f"><label for="nd">需求與狀況</label><textarea id="nd" data-k="needs" placeholder="例如：家裡可以放 280 左右，先生喜歡 L 型">${esc(v.needs)}</textarea>${chips('needs', 'need')}</div>
    <div class="f"><label for="du">預計交期</label><input id="du" data-k="due" value="${esc(v.due)}" placeholder="點下面選，或自己輸入" autocomplete="off"><div id="dp"></div></div>
   </section>
   <section class="card"><h2>家裡狀況</h2>${houseCard(v)}</section>
   <section class="card"><h2>時間</h2>
    <div><div class="f"><label for="st">開始</label><input id="st" type="datetime-local" data-k="start" value="${esc(v.start)}"></div>
    <div class="f"><label for="en">結束</label><input id="en" type="datetime-local" data-k="end" value="${esc(v.end)}"></div></div>
    <div class="f" style="margin-top:14px"><label for="mm">內部備註（不會出現在給客人的清單）</label><textarea id="mm" data-k="memo">${esc(v.memo)}</textarea></div>
   </section>
   <button class="btn" id="del"></button><button class="btn red" id="kill" style="width:100%;margin-top:4px" hidden>永久刪除</button>
  </main><div class="bar"><div class="wrap" id="vbar"></div></div>`, null, () => { items(); head(); $('#du', el).value = v.due || ''; dp(); $('#ln', el).value = v.line || ''; house(el, v); $$('[data-chips]', el).forEach(c => c.innerHTML = chipRow(c.dataset.g)); el.mark() }); Place.mark('v', v);
  const head = () => {
    $('#snd', el).hidden = !needSend(v); $('#ht', el).innerHTML = v.end ? Chase.heatBtn(v) : '';   // 接待中客人可能看到手機，結束後才顯示溫度
   
    $('header h1', el).textContent = vname(v); $('#addr', el).hidden = !v.dist && !v.addr;
    const a = $('#area', el); a.className = 'pick' + (area(v) ? '' : ' ph'); a.innerHTML = `<span>${esc(area(v)) || '選縣市與行政區'}</span>${ic.down}`;
    $('#en', el).value = v.end || ''; $('#st', el).value = v.start;
    $('#del', el).innerHTML = ic.box + (v.arch ? '取消封存，放回清單' : '封存這筆紀錄'); $('#kill', el).hidden = !v.arch;
    $('#vbar', el).innerHTML = v.end ? `<button class="btn line" data-end>檢核</button><button class="btn line" data-out>複製文字</button><button class="btn soft" data-stock>查庫存</button><button class="btn main grow" data-order>開單</button>` : `<button class="btn main grow" data-pick>選品</button><button class="btn soft" data-stock>查庫存</button><button class="btn soft" data-order>開單</button><button class="btn line" data-end>結束</button>`;
    showSync();
  };
  const items = () => {
    v.items.forEach(i => i.sched = judge(i, v));   // 隔天打開，交期也用今天重算
    $('#its', el).innerHTML = `<div class="ghead" style="margin:0 0 12px"><h2>留意品項${v.items.length ? `（${v.items.length}）` : ''}</h2><span><button data-guide style="margin-right:14px">選購說明</button><button data-pick>＋ 加品項</button></span></div>` +
      (v.items.map(i => {
        const c = cur(i), t = thumb(i);
        return `<div class="item" data-u="${i.uid}"><button class="im" data-see aria-label="看大圖">${t ? `<img ${t} alt="">` : '沒有圖'}</button><div><h3>${esc(c?.name || i.name)}</h3>
        <div class="m">${esc(c?.dims || i.size || (i.custom ? '圖庫待補' : ''))}</div>${priceOf(i) ? `<div class="pr">${esc(priceOf(i))}</div>` : '<button class="sm" data-pay>填單價</button>'}${c?.stop ? '<span class="tag a">已停售</span>' : ''}
        <div class="seg" data-mark>${[['love', '很喜歡'], ['maybe', '考慮中'], ['buy', '確定要']].map(([a, b]) => `<button class="${i.mark === a ? 'on' : ''}" data-a="${a}" aria-pressed="${i.mark === a}">${b}</button>`).join('')}</div>${optSeg(i)}
        <div class="ops"><div class="qty"><button data-q="-1" aria-label="減少">−</button><b>${i.qty || 1}</b><button data-q="1" aria-label="增加">＋</button></div>${c?.pimg?.length ? '<button class="sm" data-price>價格圖</button>' : ''}<button class="sm" data-cp>複製</button></div></div>${verdict(i)}
        <div class="note"><input value="${esc(i.note)}" data-note placeholder="這項的備註" aria-label="備註" autocomplete="off"><button class="sm red" data-rm>移除</button></div></div>`;
      }).join('') || '<button class="btn soft" data-pick style="width:100%">＋ 選品</button><p class="hint">打關鍵字或滑分區，直接點圖片勾選。</p>') + (v.items.length ? '<button class="btn main" data-send style="width:100%;margin-top:14px">傳給客人</button>' : ''); money();
  };
  const money = () => { const m = $('#mny', el), x = $('.gr', m)?.scrollLeft; m.innerHTML = moneyCard(v); m.hidden = !v.items.length; if (x) $('.gr', m) && ($('.gr', m).scrollLeft = x); floorSync(el, v) };
  $('[data-back]', el).onclick = () => close();
  const dp = duePick($('#dp', el), () => v.due, t => { v.due = t; $('#du', el).value = t; touch(v); items(); head() });
  bind(el, v, k => { if (['line', 'desc', 'end'].includes(k)) head(); if (k === 'due') { dp(); items(); head() } if (['old', 'lift'].includes(k)) house(el, v); if (['lift', 'duplex', 'floor', 'addr', 'stairs'].includes(k)) { money(); oldSync(el, v) } }); oldWire(el, v, k => k === 'fl' && money()); house(el, v);
  el.addEventListener('input', e => { if (!('note' in e.target.dataset)) return; const i = v.items.find(x => x.uid === e.target.closest('.item').dataset.u); i.note = e.target.value; touch(v) });
  el.addEventListener('click', e => {
    const t = e.target, h = s => t.closest(s);
    if (h('[data-pick]')) return picker(v);
    if (h('[data-send]')) return v.items.length ? Send.open(v) : toast('先選品項，才能傳給客人');
    if (h('[data-snd]')) return setSent(v, h('[data-snd]').dataset.snd);
    if (h('[data-heat]')) return Chase.heatInfo(v);
    if (h('[data-guide]')) return guides(v);
    if (h('[data-end]')) return finish(v);
    if (h('[data-out]')) return output(v);
    if (h('[data-stock]')) return v.items.length ? stock(v) : toast('先選品項，才能查庫存');
    if (h('#area')) return areas(v);
    if (h('[data-order]')) return order(v);
    if (h('#del')) { v.arch = !v.arch; touch(v); toast(v.arch ? '已封存，資料都還在，首頁「封存」找得到' : '已放回清單'); return v.arch ? close() : head() }
    if (h('#kill')) return sheet('永久刪除這位客人？', `<p><b>${esc(vname(v))}</b></p><p class="hint">${esc([dayLabel(v.start) + ' ' + hm(v.start), v.items.length ? v.items.length + ' 項品項' : '沒有品項', v.name && '收貨人 ' + v.name].filter(Boolean).join('・'))}</p><p style="margin-top:12px">客戶、需求、品項和開單資料都會刪掉，手機上救不回來。電腦上的備份會在凌晨 12 點跟著刪。</p>`, '<button class="btn line grow" data-x>先不要</button><button class="btn grow" data-kill style="background:var(--red);color:#fff">永久刪除</button>', s => {
      const b = $('[data-kill]', s); b.onclick = async () => { b.disabled = true; b.textContent = '刪除中…'; if (await erase(v)) { await close(2); toast('已永久刪除') } else { b.disabled = false; b.textContent = '永久刪除' } };
    });
    if (h('#mny')) return moneyTap(e, v, money);
    const row = h('.item'); if (!row) return;
    const i = v.items.find(x => x.uid === row.dataset.u), c = cur(i);
    if (h('[data-see]')) { const l = c ? [c, ...(c.pimg || []), ...cards(c), ...(c.iimg || [])].map(x => x.id ? x : S.item[x]).filter(Boolean) : cpic(i.id) ? [{ id: i.id, name: i.name }] : []; return l.length && viewer(l, 0) }
    if (h('[data-cp]')) return copy(fullName(i), '已複製品名');
    if (h('[data-pay]')) return payEdit(v, i);
    if (h('[data-price]')) return viewer(c.pimg.map(x => S.item[x]).filter(Boolean), 0);
    if (h('[data-opt] button')) { const a = h('[data-a]').dataset.a; i.opt = i.opt === a ? '' : a }
    else if (h('[data-mark] button')) { const a = h('[data-a]').dataset.a; i.mark = i.mark === a ? '' : a }
    else if (h('[data-q]')) i.qty = Math.max(1, (i.qty || 1) + +h('[data-q]').dataset.q);
    else if (h('[data-rm]')) { v.items = v.items.filter(x => x !== i); toast('已移除') }
    else return;
    touch(v); items();
  });
  items(); head();
}
function areas(v) {
  let city = v.city;
  const A = window.AREAS;
  sheet('居住地', '<div id="ar"></div>', '', el => {
    const draw = () => $('#ar', el).innerHTML = `<div class="grid4">${Object.keys(A).map(c => `<button class="${c === city ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div>${city ? `<h2 class="sec" id="dh">${city}</h2><div class="grid4">${A[city].map(d => `<button class="${city === v.city && d === v.dist ? 'on' : ''}" data-d="${d}">${d}</button>`).join('')}</div>` : ''}`;
    draw();
    el.addEventListener('click', e => {
      const c = e.target.closest('[data-c]'), d = e.target.closest('[data-d]');
      if (c) { city = c.dataset.c; if (v.city !== city) { v.city = city; v.dist = ''; touch(v) } draw(); $('#dh', el).scrollIntoView({ block: 'start' }) }
      if (d) { v.city = city; v.dist = d.dataset.d; touch(v); close() }
    });
  });
}

/* ── 搜尋 ── */
const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[×*]/g, 'x').replace(/臺/g, '台');
const VOC = ['磨砂牛皮', '全牛皮', '貓抓布', '米麻布', '緹花布', '牛皮', '象牙白', '淺駝棕', '大象灰', '深海藍', '牛奶白', '麥芽米', '栗子灰', '晨霧灰', '琥珀棕', '卡其棕', '巧克力棕', '岩石灰', '焦糖棕', '摩卡棕', '小麥棕', '杏仁灰', '雲霧灰', '斑鳩灰', '原木色', '赤栗棕', '胡桃木', '櫻桃木', '黃楊木', '白橡木', '左貴妃', '右貴妃', '貴妃', '左扶手', '右扶手', '無扶手', '一字型', '腳凳', '抱枕', '單人椅', '餐桌', '餐椅', '茶几', '邊几', '床架', '床墊', '床頭櫃', '斗櫃', '電視櫃', '餐邊櫃', '鞋櫃', '化妝桌', '化妝凳', '書桌', '辦公椅', '中島椅', '吧台椅', '板凳', '枕頭', '沙發'];
const swap = s => s + ' ' + s.replace(/([左右]?)(貴妃|l型)/g, (_, a, b) => a + (b === '貴妃' ? 'l型' : '貴妃'));
function index(i, p) {
  const strong = swap(norm(`${i.name} ${p.name} ${p.type}`));
  return { strong, nums: strong.match(/\d+(?:\.\d+)?/g) || [], weak: norm(`${p.cat} ${i.official || ''} ${i.dims || ''} ${i.sku || ''} ${i.kind}`) };
}
function tokens(q) {
  q = norm(q);
  const al = Object.entries(S.alias).sort((a, b) => b[0].length - a[0].length);
  for (const [k, to] of al) { const e = norm(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); q = q.replace(new RegExp(/^\d+$/.test(k) ? `(^|[^\\d.])${e}(?![\\d.])` : /\d$/.test(k) ? `()${e}(?![\\d.])` : `()${e}`, 'g'), (_, a) => a + ' ' + norm(to) + ' ') }
  const out = [];
  for (let w of q.split(/[\s,，、/]+/).filter(Boolean)) {
    for (let part of w.match(/\d+(?:\.\d+)?(?:x[\d.x-]+)?|[a-z&]+型?|[^\da-z\s&]+/g) || []) {
      if (/^(cm|公分|的|色)$/.test(part)) continue;
      if (part === 'l') part = 'l型';
      if (!/^[\da-z]/.test(part)) for (const t of VOC) if (part !== t && part.includes(t)) { out.push(t); part = part.replace(t, ' ') }
      out.push(...part.split(' ').filter(Boolean));
    }
  }
  return [...new Set(out)];
}
/* 每個詞先找「檔名裡完全對上」的；有對上的就不拿勉強相近的來湊 */
function search(q, pool) {
  const ts = tokens(q); if (!ts.length) return [];
  const lv = (k, t) => /^\d+(\.\d+)?$/.test(t) ? (k.nums.includes(t) ? 2 : k.nums.some(n => n.startsWith(t)) || k.weak.includes(t) ? 1 : 0) : k.strong.includes(t) ? 2 : k.weak.includes(t) ? 1 : 0;
  let r = pool.map(i => ({ i, l: ts.map(t => lv(i.key, t)) })).filter(x => x.l.every(Boolean));
  ts.forEach((_, n) => { if (r.some(x => x.l[n] === 2)) r = r.filter(x => x.l[n] === 2) });
  return r.map(x => x.i);
}

/* ── 選品 ── */
const has = (v, id) => v.items.find(x => x.id === id);
function toggle(v, i) {
  const o = has(v, i.id);
  if (o) v.items = v.items.filter(x => x !== o);
  else v.items.push(i.custom ? { uid: rid(), id: i.id, name: i.name, type: i.type || '新品', custom: 1, size: i.size, color: i.color, photo: i.photo, qty: 1 } : { uid: rid(), id: i.id, name: i.name, product: i.p.name, type: i.p.type, qty: 1 });
  touch(v); return !o;
}
const cards = i => i?.p ? ['規格', '話術', '深入話術'].flatMap(k => i.p.items.filter(x => x.kind === k)) : [];   // 同一款的規格圖、話術圖
const shot = (v, i, full) => `<div class="shot ${has(v, i.id) ? 'on' : ''}" data-i="${i.id}"><button class="tap" data-t aria-pressed="${!!has(v, i.id)}"><img ${src(i.id)} alt=""><div class="cap"><b>${esc(full ? i.name : i.label || i.name)}</b><i>${esc(i.price || '')}</i>${i.stop ? ' <span class="tag a">已停售</span>' : ''}</div></button>${inner(i) ? '' : `<div class="cps"><button class="cpy" data-ci>${ic.cp}複製圖片</button>${i.kind === '尺寸' ? '<button class="cpy" data-cp>品名</button>' : ''}</div>`}<span class="ck">${ic.ok}</span><button class="zoom" data-z aria-label="放大看"><span>${ic.zoom}</span></button></div>`;
const cshot = (v, c) => `<div class="shot ${has(v, c.id) ? 'on' : ''}" data-i="${c.id}"><button class="tap" data-t>${cpic(c.id) ? `<img ${src(c.id)} alt="">` : ''}<div class="cap" ${cpic(c.id) ? '' : 'style="padding-top:52px"'}><b>${esc(c.name)}</b><i>${esc([c.color, c.size].filter(Boolean).join(' ') || '圖庫待補')}</i></div></button><span class="ck">${ic.ok}</span></div>`;
const prodCard = p => `<button class="prod" data-p="${esc(p.name)}"><img ${csrc(p.cover)} alt=""><div>${esc(p.name)}<small>${p.items.filter(i => i.kind === '尺寸').length || p.items.length} 張</small></div></button>`;
const allCustoms = () => [...queue, ...S.customs.filter(c => !queue.some(q => q.id === c.id))];
function shots(el, v, list, done) {   // 圖片格：點圖＝勾選，右上角＝放大
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const c = S.item[b.dataset.i] ? null : allCustoms().find(c => c.id === b.dataset.i), i = c ? { ...c, custom: 1 } : S.item[b.dataset.i]; if (!i) return;   // 雲端讀回來的資料不能直接改，要複製一份
    if (e.target.closest('[data-ci]')) return copyImg(i);
    if (e.target.closest('[data-cp]')) return copy(fullName(i), '已複製品名');
    if (e.target.closest('[data-z]')) { const l = list(); return viewer(l, l.indexOf(i), v) }
    if (i.p && i.kind !== '尺寸') return viewer(list(), list().indexOf(i));
    const on = toggle(v, i); b.classList.toggle('on', on); $('[data-t]', b).setAttribute('aria-pressed', on); done();
  });
}
const foot = v => v.tmp ? `<div class="bar up" hidden><div class="wrap"><button class="grow nsel" data-n></button><button class="btn line sq" data-none>清除</button><button class="btn soft" data-quote>報價圖</button><button class="btn main" data-stock>查庫存</button></div></div>${dock('gal')}` : '<div class="bar"><div class="wrap"><button class="grow nsel" data-n></button><button class="btn line sq" data-guide>說明</button><button class="btn soft" data-stock>查庫存</button><button class="btn main" data-done>完成</button></div></div>';
const setN = (el, v) => { $('.bar [data-n]', el).innerHTML = v.items.length ? `已選 ${v.items.length} 項<small>看清單／取消</small>` : '還沒選'; if (v.tmp) $('.bar', el).hidden = !v.items.length };
/* 拿掉一項：可以復原，回到原本的順序 */
function dropItem(v, i, done) { if (!i) return; const n = v.items.indexOf(i); v.items = v.items.filter(x => x !== i); touch(v); done?.(); toast(`已拿掉 ${QB.words(i).t}`, () => { const l = [...v.items]; l.splice(n, 0, i); v.items = l; touch(v); done?.(); if (!done) refresh() }) }
function picked(v) {
  if (!v.items.length) return toast('點圖片就會選起來，再點一次是取消');
  const el = sheet('已選的品項', '<div data-pl></div>', '<button class="btn line grow" data-all0>全部清除</button><button class="btn main grow" data-x>好了</button>'), draw = () => { if (el.isConnected) $('[data-pl]', el).innerHTML = v.items.map(i => { const w = QB.words(i); return `<div class="pvi"><img ${thumb(i)} alt=""><span>${esc(w.t)}${(i.qty || 1) > 1 ? ` ×${i.qty}` : ''}<small>${esc([w.s, w.z].filter(Boolean).join('・'))}</small></span><button class="sm red" data-o="${i.uid}">拿掉</button></div>` }).join('') || '<p class="hint">都拿掉了。</p>' }; draw(); layers[layers.length - 1].redraw = draw;
  el.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) return dropItem(v, v.items.find(i => i.uid === b.dataset.o), () => el.isConnected ? draw() : refresh()); if (e.target.closest('[data-all0]')) close().then(() => { const old = v.items; v.items = []; touch(v); refresh(); toast('已全部清除', () => { v.items = old; touch(v); refresh() }) }) });
}
const none = v => { const old = v.items; v.items = []; refresh(); toast('已清除勾選', () => { v.items = old; refresh() }) };
function freq() { const c = {}; Object.values(S.visits).forEach(v => v.items?.forEach(i => { const p = cur(i)?.p.name; if (p) c[p] = (c[p] || 0) + 1 })); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n]) => S.prod[n]) }

async function picker(v) {
  if (!S.cat) return toast('圖庫還沒載入，請稍等一下');
  const base = layers.length; let q = '', zone = store.get('zone', '沙發'), type = '', shown = [], more = 60;
  if (!S.cat.zones.some(z => z.name === zone)) zone = S.cat.zones[0].name;
  const el = open('full', `<header data-hb="${v.tmp ? 'gal' : 'pick'}"><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><div class="search">${ic.find}<input type="search" enterkeyhint="search" placeholder="例如：Ele 象牙白 256" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="搜尋產品"><button data-clr hidden aria-label="清除">${ic.x}</button></div></div><div id="nav"></div></div></header><main class="wrap" id="res"></main>${foot(v)}`, null, () => draw());
  if (v.tmp) { layers[layers.length - 1].nav = 'gal'; Place.mark('b', v) }
  const inp = $('.search input', el), res = $('#res', el);
  let seenKey = '';
  const draw = () => {
    setN(el, v); const key = JSON.stringify([q, zone, type, more, q && v.items.map(i => i.id), q && allCustoms().length]); if (key === seenKey) return; seenKey = key;   // 沒變就不重畫，返回時停在原本的位置
    $('[data-clr]', el).hidden = !q; const z = S.cat.zones.find(z => z.name === zone);
    $('#nav', el).innerHTML = q ? '' : `<div class="scroll">${S.cat.zones.map(x => `<button class="chip ${x.name === zone ? 'on' : ''}" data-zone="${x.name}">${x.name}</button>`).join('')}</div><div class="scroll sub">${z.types.length > 1 ? ['', ...z.types].map(t => `<button class="chip ${t === type ? 'on' : ''}" data-type="${t}">${t || '全部'}</button>`).join('') : ''}</div>`;
    const add = `<button class="addnew" data-new>圖庫沒有？手動新增${q ? `「${esc(q.trim())}」` : '品項'}</button>`;
    if (q) {
      const ts = tokens(q), want = ['價格', '規格', '深入話術', '話術', '實拍', '介紹'].find(k => q.includes(k)), pool = Object.values(S.item);
      const prods = ts.length ? S.cat.products.filter(p => { const n = norm(p.name + ' ' + p.type + (p.cat === '文宣' || p.cat === '介紹' ? ' ' + p.cat : '')); return ts.every(t => n.includes(t)) }).slice(0, 9) : [];
      shown = search(want ? q.replace(want, ' ') || q : q, pool.filter(i => want ? i.kind === want : i.kind === '尺寸' || (i.kind === '總覽' && /尺寸|總覽/.test(q))));
      const cs = allCustoms().filter(c => ts.length && ts.every(t => norm([c.name, c.color, c.size, c.type].join(' ')).includes(t)));
      const g = new Map(); shown.slice(0, more).forEach(i => g.set(i.p, [...(g.get(i.p) || []), i]));
      res.innerHTML = (prods.length ? `<div class="ghead"><h2>系列</h2></div><div class="pgrid">${prods.map(prodCard).join('')}</div>` : '') +
        [...g].map(([p, l]) => `<div class="ghead"><h2>${esc(p.name)}</h2><button data-p="${esc(p.name)}">看整個系列</button></div><div class="igrid">${l.map(i => shot(v, i)).join('')}</div>`).join('') +
        (shown.length > more ? `<button class="btn line" style="width:100%;margin-top:14px" data-more>再顯示（還有 ${shown.length - more} 張）</button>` : '') +
        (cs.length ? `<div class="ghead"><h2>手動新增過的</h2></div><div class="igrid">${cs.map(c => cshot(v, c)).join('')}</div>` : '') +
        (!prods.length && !shown.length && !cs.length ? `<p class="empty">圖庫找不到「${esc(q.trim())}」。<br>可以少打一個詞再試；找不到的新品，請跟朕彰說，或用下面的「手動新增」。</p>` : '') + add;
    } else {
      const fr = zone === S.cat.zones[0].name && !type ? freq() : [];
      const seen = new Set();
      res.innerHTML = (fr.length ? `<div class="ghead"><h2>客人常看</h2></div><div class="pgrid">${fr.map(prodCard).join('')}</div>` : '') +
        (type ? [type] : z.types).map(t => { const l = S.cat.products.filter(p => p.type === t && !seen.has(p)); l.sort((a, b) => b.items.length - a.items.length); return l.length ? `<div class="ghead"><h2>${t}</h2></div><div class="pgrid">${l.map(prodCard).join('')}</div>` : '' }).join('') + add;
    }
  };
  let t; const go = () => { q = inp.value; more = 60; clearTimeout(t); t = setTimeout(() => { draw(); el.scrollTop = 0 }, 120) };
  inp.addEventListener('input', go); inp.addEventListener('search', go);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) inp.blur() });
  shots(res, v, () => shown, () => setN(el, v));
  el.addEventListener('click', e => {
    const h = s => e.target.closest(s); let b;
    if (h('[data-back]')) return close(); if (h('.bar [data-n]')) return picked(v); if (h('[data-done]')) return closeTo(base); if (h('[data-guide]')) return guides(v); if (h('[data-stock]')) return v.items.length ? stock(v) : toast('先點圖片勾選品項'); if (h('[data-quote]')) return quote(v); if (h('[data-none]')) return none(v);
    if (h('[data-clr]')) { inp.value = q = ''; draw(); return inp.focus() }
    if (b = h('[data-zone]')) { zone = b.dataset.zone; type = ''; store.set('zone', zone); const x = b.parentElement.scrollLeft; draw(); $('.scroll', el).scrollLeft = x; el.scrollTop = 0 }
    else if (b = h('[data-type]')) { type = b.dataset.type; const x = b.parentElement.scrollLeft; draw(); $('.scroll.sub', el).scrollLeft = x; el.scrollTop = 0 }
    else if (b = h('[data-p]')) product(v, S.prod[b.dataset.p], base);
    else if (h('[data-more]')) { more += 60; draw() }
    else if (h('[data-new]')) custom(v, q.trim(), type);
  });
  draw(); const c = $('#nav .chip.on', el); if (c) c.parentElement.scrollLeft = c.offsetLeft - (c.parentElement.clientWidth - c.offsetWidth) / 2;
}

/* 單一系列：用款式、尺寸縮小範圍 */
function product(v, p, base) {
  const kinds = ['尺寸', '總覽', '價格', '規格', '話術', '深入話術', '介紹', '實拍'].filter(k => p.items.some(i => i.kind === k));
  let kind = kinds[0], style = [], size = '', q = '', shown = [];
  const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>${esc(p.name)}</h1><button class="qb" data-help="pick" aria-label="怎麼用"><i>?</i></button></div><div id="nav"></div></div></header><main class="wrap"><div id="res" class="igrid" style="margin-top:8px"></div></main>${foot(v)}`, null, () => draw());
  const sz = i => (i.size || []).join(' '), num = s => parseFloat((s.match(/[\d.]+/) || [0])[0]);
  let seenKey = '';
  const draw = () => {
    setN(el, v); const key = JSON.stringify([kind, style, size, v.items.map(i => i.id)]); if (key === seenKey) return; seenKey = key;
    const pool = p.items.filter(i => i.kind === kind), pos = $$('.scroll', el).map(x => x.scrollLeft);
    const all = [...new Set(pool.flatMap(i => i.style || []))].filter(s => pool.some(i => !(i.style || []).includes(s)));
    const byStyle = pool.filter(i => style.every(s => (i.style || []).includes(s)));
    const usable = all.filter(s => style.includes(s) || byStyle.some(i => (i.style || []).includes(s)) || !style.length);
    const sizes = [...new Set(byStyle.map(sz).filter(Boolean))].sort((a, b) => num(a) - num(b));
    if (size && !sizes.includes(size)) size = '';
    shown = byStyle.filter(i => !size || sz(i) === size);
    const row = (l, on, d, c = '') => l.length > 1 || d === 'data-s' && l.length ? `<div class="scroll ${c}">${l.map(x => `<button class="chip ${on(x) ? 'on' : ''}" ${d}="${esc(x)}">${esc(x)}${d === 'data-k2' && x.endsWith('話術') ? '・內部' : ''}</button>`).join('')}</div>` : '';
    $('#nav', el).innerHTML = row(kinds, k => k === kind, 'data-k2') + (kind === '尺寸' ? row(all.filter(s => usable.includes(s) || style.length), s => style.includes(s), 'data-s', 'sub') + row(sizes, s => s === size, 'data-z2', 'sub') : '');
    $$('.scroll', el).forEach((x, n) => x.scrollLeft = pos[n] || 0);
    $('#res', el).innerHTML = shown.map(i => shot(v, i)).join('') || '<p class="empty" style="grid-column:1/-1">沒有這個組合，換一個款式或尺寸試試。</p>';
    if (kind !== '尺寸') $$('.ck', $('#res', el)).forEach(x => x.remove());
  };
  shots($('#res', el), v, () => shown, () => setN(el, v));
  el.addEventListener('click', e => {
    const h = s => e.target.closest(s); let b;
    if (h('[data-back]')) return close(); if (h('.bar [data-n]')) return picked(v); if (h('[data-done]')) return closeTo(base); if (h('[data-guide]')) return guides(v); if (h('[data-stock]')) return v.items.length ? stock(v) : toast('先點圖片勾選品項'); if (h('[data-quote]')) return quote(v); if (h('[data-none]')) return none(v);
    if (b = h('[data-k2]')) { kind = b.dataset.k2; style = []; size = '' }
    else if (b = h('[data-s]')) {
      const s = b.dataset.s;
      if (style.includes(s)) style = style.filter(x => x !== s);
      else { const t = [...style, s]; style = p.items.some(i => i.kind === kind && t.every(x => (i.style || []).includes(x))) ? t : [s] }   // 換顏色時直接切換，不用先取消
    }
    else if (b = h('[data-z2]')) size = size === b.dataset.z2 ? '' : b.dataset.z2;
    else return;
    draw(); el.scrollTop = 0;
  });
  draw();
}

/* ── 複製圖片：放進剪貼簿，到 LINE 貼上。內部話術一律不給複製 ── */
const inner = i => !!i?.kind?.endsWith('話術');
const bigUrl = i => i.file ? Promise.resolve(i.file) : S.item[i.id] ? pic(i.id, 1) : Promise.resolve(cpic(i.id));
let pn = 0;
async function png(u) {   // 剪貼簿只收 PNG；一樣在背景轉
  if (helper) try { const b = raw[u] || await (await fetch(u)).blob(), n = 'p' + ++pn; return await new Promise((ok, no) => { jobs[n] = { ok, no }; helper.postMessage({ n, b }) }) } catch { }
  return slowPng(u);
}
const slowPng = u => new Promise((ok, no) => {
  const m = new Image(); m.onerror = no; m.onload = () => {
    try {
      const w = m.naturalWidth, h = m.naturalHeight, z = Math.min(1, Math.sqrt(12e6 / (w * h))), c = document.createElement('canvas'); c.width = Math.round(w * z); c.height = Math.round(h * z);
      c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); const d = c.toDataURL('image/png'), a = atob(d.split(',')[1]); ok(new Blob([Uint8Array.from(a, q => q.charCodeAt(0))], { type: 'image/png' }));
    } catch (e) { no(e) }
  }; m.src = u;
});
let copying = false;
async function copyImg(i) {
  if (window.Prop?.seen(i)) return;   // 3D 圖、MODO 圖順便記一張，做提案時可以帶；從提案打開的直接收走
  if (inner(i)) return toast('這張是內部用，不能傳給客人'); if (copying) return; copying = true;
  const p = bigUrl(i).then(png), wait = setTimeout(() => toast('圖片準備中…'), 350); p.catch(() => { }); let ok = false;
  const put = x => inTime(navigator.clipboard.write([new ClipboardItem({ 'image/png': x })]), 20000);
  try { await put(p); ok = true } catch { try { await put(await inTime(p, 20000)); ok = true } catch { } }   // iPhone 要按下去當場就交出去；有些 Android 要等圖好了才收
  clearTimeout(wait); copying = false;
  if (ok) return toast(i.ok || '已複製圖片，到 LINE 貼上');
  let u; try { u = await inTime(bigUrl(i)) } catch { return toast('圖片還沒載到，請再按一次') }
  $('.toast')?.remove(); sheet('長按圖片就能傳', `<p class="hint" style="margin:0 0 10px">這支手機不讓網頁直接複製圖片。請長按下面的圖，選「拷貝」或「分享」。</p><img class="hold" src="${esc(u)}" alt="${esc(i.name)}">`, '');
}

/* 看大圖的縮放：兩指張開放大、捏合縮小，放大後一指拖著看；點一下放大到點的地方，再點一下縮回整張。
   電腦：觸控板捏合或 ctrl＋滾輪，按住拖。cur() 給目前那張的 figure */
function zoomer(el, strip, cur) {
  const MAX = 6;
  let f = null, m = null, b = null, z = 1, x = 0, y = 0, g = null, hush = 0, v = [0, 0], raf = 0;
  const lim = (q, p, s, W) => s <= W + .5 ? (W - s) / 2 - p : Math.min(-p, Math.max(W - s - p, q));
  const paint = ms => { m.style.transition = ms && !calm ? `transform ${ms}ms ease-out` : 'none'; m.style.transform = `translate(${x}px,${y}px) scale(${z})` };
  const clamp = () => { x = lim(x, b.x, b.w * z, f.clientWidth); y = lim(y, b.y, b.h * z, f.clientHeight) };
  const box = () => {   // 沒放大時圖在哪裡、多大
    const t = m.style.transform; m.style.transition = 'none'; m.style.transform = 'none';
    const r = m.getBoundingClientRect(), q = f.getBoundingClientRect(); m.style.transform = t;
    b = { x: r.left - q.left, y: r.top - q.top, w: r.width, h: r.height };
  };
  const grab = () => {
    cancelAnimationFrame(raf); if (m) return true;
    const c = cur(), i = c && c.querySelector('img'); if (!i || !i.naturalWidth) return false;
    f = c; m = i; z = 1; x = y = 0; box(); f.classList.add('zoom'); strip.classList.add('lock'); return true;
  };
  const done = () => {
    if (!m) return; const s = f.scrollTop - y; m.style.transition = m.style.transform = '';
    f.classList.remove('zoom'); strip.classList.remove('lock'); if (f.classList.contains('tall')) f.scrollTop = s; m = f = null; z = 1;
  };
  const out = now => {
    if (!m) return; cancelAnimationFrame(raf); if (now) return done();
    const w = m; z = 1; clamp(); paint(180); setTimeout(() => { if (m === w && z === 1 && !g) done() }, calm ? 0 : 190);
  };
  const to = (k, px, py) => { k = Math.min(MAX, Math.max(.7, k)); x = px - b.x - (px - b.x - x) / z * k; y = py - b.y - (py - b.y - y) / z * k; z = k };   // px、py 那一點不動
  const at = (cx, cy) => { const q = strip.getBoundingClientRect(); return [cx - q.left, cy - q.top] };
  const two = t => { const [px, py] = at((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2); return { two: 1, px, py, d: Math.max(20, Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)) } };
  const hold = (cx, cy) => { cancelAnimationFrame(raf); v = [0, 0]; g = { x: cx, y: cy, x0: cx, y0: cy, t: performance.now() } };
  const pan = (cx, cy) => {
    const t = performance.now(), dt = Math.max(8, t - g.t), dx = cx - g.x, dy = cy - g.y;
    if (Math.abs(cx - g.x0) + Math.abs(cy - g.y0) > 6) g.mv = 1;
    v = [dx / dt, dy / dt]; g.x = cx; g.y = cy; g.t = t; x += dx; y += dy; clamp(); paint();
  };
  const fling = () => {   // 放手後再滑一小段
    if (calm || performance.now() - g.t > 60) return; let t0 = performance.now();
    const step = t => { if (!m || g) return; const dt = Math.min(32, Math.max(0, t - t0)); t0 = t; x += v[0] * dt; y += v[1] * dt; clamp(); paint(); v = v.map(q => q * Math.pow(.995, dt)); if (Math.hypot(v[0], v[1]) > .03) raf = requestAnimationFrame(step) };
    raf = requestAnimationFrame(step);
  };
  strip.addEventListener('touchstart', e => {
    const t = e.touches; if (t.length === 2 && grab()) { g = two(t); hush = 1; if (e.cancelable) e.preventDefault(); return }
    if (t.length === 1) { hush = 0; if (m) hold(t[0].clientX, t[0].clientY) }
  }, { passive: false });
  strip.addEventListener('touchmove', e => {
    const t = e.touches; if (!m || !g) return; if (e.cancelable) e.preventDefault();
    if (!g.two) return pan(t[0].clientX, t[0].clientY); if (t.length < 2) return;
    const q = two(t); x += q.px - g.px; y += q.py - g.py; to(z * q.d / g.d, q.px, q.py); if (z >= 1) clamp(); paint(); g = q;
  }, { passive: false });
  const lift = e => {
    if (!m || !g) return; const t = e.touches; if (t.length > 1) { g = two(t); return }
    if (t.length) { if (z > 1.05) hold(t[0].clientX, t[0].clientY); return }
    const o = g; if (o.mv) hush = 1; if (z < 1.05) { g = null; return out() }
    if (!o.two && o.mv) fling(); g = null;
  };
  strip.addEventListener('touchend', lift); strip.addEventListener('touchcancel', lift);
  el.addEventListener('gesturestart', e => e.preventDefault());   // iPhone 不要連整頁一起放大
  strip.addEventListener('wheel', e => {
    if (!e.ctrlKey && !m) return; e.preventDefault(); if (!grab()) return;
    if (e.ctrlKey) { to(z * Math.exp(-e.deltaY * .01), ...at(e.clientX, e.clientY)); if (z <= 1) return out(1) } else { x -= e.deltaX; y -= e.deltaY }
    clamp(); paint();
  }, { passive: false });
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return; hush = 0; if (e.button || !m) return; e.preventDefault(); hold(e.clientX, e.clientY);
    const mv = q => { if (m && g) pan(q.clientX, q.clientY) }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (g && g.mv) hush = 1; g = null };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });
  strip.addEventListener('dragstart', e => e.preventDefault());
  strip.addEventListener('load', e => {   // 小圖換成大圖，畫面停在原地
    if (e.target !== m) return; const u = (f.clientWidth / 2 - b.x - x) / z / b.w, w = (f.clientHeight / 2 - b.y - y) / z / b.h;
    box(); x = f.clientWidth / 2 - b.x - u * b.w * z; y = f.clientHeight / 2 - b.y - w * b.h * z; clamp(); paint();
  }, true);
  const jump = (rx, ry) => {
    if (!grab()) return; z = f.classList.contains('tall') ? 2 : 2.5;
    x = f.clientWidth / 2 - b.x - rx * b.w * z; y = f.clientHeight / 2 - b.y - ry * b.h * z; clamp(); paint(180);
  };
  const tap = e => { if (hush) { hush = 0; return } if (m) return out(); const r = e.target.getBoundingClientRect(); jump((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) };
  return { get on() { return !!m }, out, jump, tap };
}

/* 看大圖：左右滑換張，兩指縮放、點一下放大，往下滑關掉 */
function viewer(list, n, v) {
  n = Math.max(0, n); if (!list.length) return;
  const from = Math.max(0, n - 40), L = list.slice(from, n + 41); n -= from;
  const el = open('viewer', `<div class="top"><div></div><button class="ib" data-back aria-label="關閉">${ic.x}</button></div><div class="strip">${L.map(i => `<figure class="${i.file ? 'tall ' : ''}${inner(i) ? 'in-only' : ''}"><img alt="${esc(i.name)}" decoding="async"></figure>`).join('')}</div><button class="arw" data-go="-1" aria-label="上一張">${ic.back}</button><button class="arw r" data-go="1" aria-label="下一張">${ic.back}</button><div class="bot"></div>`);
  const strip = $('.strip', el), figs = $$('figure', el), zm = zoomer(el, strip, () => figs[n]); el.zoomAt = zm.jump;
  const load = k => {   // 先放小圖，大圖好了再換
    const m = figs[k]?.firstChild; if (!m || m.dataset.ok) return; m.dataset.ok = 1; const id = L[k].id;
    if (L[k].file) { m.onerror = () => { delete m.dataset.ok; m.removeAttribute('src'); if (k === n) toast('這張還沒載到，請再滑一次') }; return m.src = L[k].file }
    if (!S.item[id]) return m.src = cpic(id);
    pic(id).then(u => { if (!m.dataset.big) m.src = u }).catch(() => { });
    pic(id, 1).then(u => { m.dataset.big = 1; m.src = u }).catch(() => { delete m.dataset.ok; if (k === n) toast('大圖還沒載到，請再滑一次') });
  };
  const show = () => {
    const i = L[n]; $('.top div', el).innerHTML = esc(i.name + (L.length > 1 ? `　${n + 1}／${L.length}` : '')) + (inner(i) ? ' <span class="inner">內部用，不傳客人</span>' : '');
    $$('.arw', el).forEach(b => b.hidden = !L[n + +b.dataset.go]); [n, n + 1, n - 1].forEach(load); clearTimeout(show.t); show.t = setTimeout(() => [n + 2, n - 2].forEach(load), 400);
    const pick = v && (i.kind === '尺寸' || i.custom), pr = v && i.pimg?.length, cd = v && i.kind === '尺寸' && cards(i).length, can = !inner(i) && (i.file || S.item[i.id] || cpic(i.id));
    $('.bot', el).hidden = !pick && !pr && !cd && !can;
    $('.bot', el).innerHTML = (can ? `<button class="btn ${pick ? 'soft' : 'main'} grow" data-ci>${ic.cp}複製圖片</button>` : '') + (pick && !i.custom ? '<button class="btn line" data-cp>複製品名</button>' : '') + ((pick || pr || cd) && can ? '<i class="br"></i>' : '') + (pr ? '<button class="btn line" data-pr>價格圖</button>' : '') + (cd ? '<button class="btn line" data-cd>規格話術</button>' : '') + (pick ? `<button class="btn ${has(v, i.id) ? 'soft' : 'main'} grow" data-pk>${has(v, i.id) ? ic.ok + '已勾選' : '勾選這項'}</button>` : '');
  };
  const go = k => figs[k] && (zm.out(1), 1) && strip.scrollTo({ left: k * strip.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  let tick = 0;
  strip.addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; const k = Math.round(strip.scrollLeft / strip.clientWidth); if (k !== n && L[k]) { zm.out(1); n = k; show() } }) }, { passive: true });
  /* 往下滑關掉：放大中、長圖、兩指縮放時不算 */
  let y0 = null, x0 = 0, dy = 0;
  const reset = () => { y0 = null; dy = 0; strip.style.transition = calm ? '' : 'transform .18s'; strip.style.transform = ''; el.style.opacity = '' };
  strip.addEventListener('touchstart', e => { const f = figs[n]; if (e.touches.length > 1) return reset(); y0 = !zm.on && !f.classList.contains('tall') ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; dy = 0; strip.style.transition = '' }, { passive: true });
  strip.addEventListener('touchmove', e => {
    if (y0 === null) return; if (e.touches.length > 1) return reset(); const d = e.touches[0].clientY - y0, x = Math.abs(e.touches[0].clientX - x0);
    if (!dy && x > 10 && x > d) return y0 = null;
    if (dy || d > 12 && d > x * 1.5) { dy = Math.max(1, d); strip.style.transform = `translateY(${dy}px)`; el.style.opacity = Math.max(.45, 1 - dy / 600) }
  }, { passive: true });
  strip.addEventListener('touchend', () => { const out = dy > 110; if (y0 === null) return; if (out) { y0 = null; close() } else reset() }); strip.addEventListener('touchcancel', reset);
  el.tabIndex = -1; el.focus({ preventScroll: true });
  el.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(n + 1); else if (e.key === 'ArrowLeft') go(n - 1); else if (e.key === 'Escape') close(); else return; e.preventDefault() });
  el.addEventListener('click', e => {
    if (e.target.closest('[data-back]')) return close();
    const ar = e.target.closest('.arw'); if (ar) return go(n + +ar.dataset.go);
    if (e.target.closest('[data-ci]')) return copyImg(L[n]);
    if (e.target.closest('[data-cp]')) return copy(fullName(L[n]), '已複製品名');
    if (e.target.closest('[data-pr]')) return viewer(L[n].pimg.map(x => S.item[x]).filter(Boolean), 0);
    if (e.target.closest('[data-cd]')) return viewer(cards(L[n]), 0);
    if (e.target.closest('[data-pk]')) { toggle(v, L[n]); return show() }
    if (e.target.tagName === 'IMG' || zm.on && e.target.closest('.strip')) return zm.tap(e);
  });
  requestAnimationFrame(() => { strip.scrollLeft = n * strip.clientWidth; show() });
}

/* 圖庫沒有的新品 */
function custom(v, name, type) {
  let photo = '', ty = type || '';
  const types = [...new Set(S.cat.zones.filter(z => z.name !== '文宣' && z.name !== '介紹').flatMap(z => z.types))].filter(t => t !== '選購說明');
  sheet('手動新增品項', `<div class="f"><label for="cn">品名</label><input id="cn" value="${esc(name)}" autocomplete="off"></div>
   <div class="two f"><div><label for="cc" class="lb" style="font-size:14px;color:var(--sub)">顏色／材質</label><input id="cc" autocomplete="off"></div><div><label for="cs" class="lb" style="font-size:14px;color:var(--sub)">尺寸</label><input id="cs" autocomplete="off"></div></div>
   <div class="f"><span class="lb">類型</span><div class="chips" id="ct" style="margin:0">${types.map(t => `<button class="chip ${t === ty ? 'on' : ''}" type="button">${t}</button>`).join('')}</div></div>
   <div class="f"><label for="cp">照片（可以現場拍）</label><input id="cp" type="file" accept="image/*"></div><p style="font-size:14px;color:var(--sub)">會存起來，下次搜尋也找得到。</p>`,
    `<button class="btn main grow" data-add>加入並勾選</button>`, el => {
      $('#ct', el).onclick = e => { const b = e.target.closest('.chip'); if (!b) return; ty = ty === b.textContent ? '' : b.textContent; $$('.chip', el).forEach(x => x.classList.toggle('on', x.textContent === ty)) };
      let loading = Promise.resolve();
      $('#cp', el).onchange = e => { const f = e.target.files[0]; loading = f ? shrink(f).then(d => photo = d).catch(() => { photo = ''; toast('這張照片讀不到，請換一張') }) : Promise.resolve(photo = '') };
      $('[data-add]', el).onclick = async () => {
        const nm = $('#cn', el).value.trim(); if (!nm) { $('#cn', el).focus(); return toast('請先填品名') }
        await loading;
        const c = { id: rid(), name: nm, color: $('#cc', el).value.trim(), size: $('#cs', el).value.trim(), type: ty, created: now(), photo };
        queue.push(c); if (!store.set('customs', queue)) toast('照片太大暫存不了，先不要關掉這一頁');
        toggle(v, { ...c, custom: 1, photo: !!photo }); sync(); await close(); toast('已加入');
      };
    });
}
function shrink(f) {
  return new Promise((ok, no) => { const m = new Image(); m.onload = () => { const k = Math.min(1, 1400 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = m.width * k; c.height = m.height * k; c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); URL.revokeObjectURL(m.src); ok(c.toDataURL('image/jpeg', .82)) }; m.onerror = no; m.src = URL.createObjectURL(f) });
}

/* ── 開單：填資料 → 看缺什麼 → 一鍵複製給開單神器 ── */
const picks = v => { const b = v.items.filter(i => i.mark === 'buy'); return b.length ? b : v.items };
const days = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const shipOf = v => v.ship === 'each' ? 'ready' : v.ship || '';   // one 一起送、ready 有貨先送、空白＝還沒問客人（先照一起送算）
function batches(v, mode = shipOf(v)) {
  const l = picks(v), gs = [], ready = mode === 'ready', sp = l => span(l.map(i => i.sched), mode);
  const own = i => mode !== 'one' && i.due && i.due !== v.due && sp([i]).from > i.sched.first ? i.due : '';   // 客人自己指定這項要晚一點，才另外排；選了一起送就不拆
  const when = i => i.stock !== 'no' || i.sched.first <= openD(D.add(D.today(), ruleOf(i)['起'])) ? '現貨' : i.sched.first < (S.rules?.['春節停配']?.[0] || '') && D.today() < S.rules['春節停配'][0] ? '年前' : '之後';
  const fits = (g, x) => {
    if (g.way !== wayOf(x)) return false;   // 宅配、自取、廠商直寄各自一批
    return g.own === own(x) && (!ready || g.when === when(x));   // 一起送：全部同一批；有貨先送：現貨一批，沒現貨的分年前、年後
  };
  for (const x of l.filter(i => i.sched?.from).sort((a, b) => sp([a]).from.localeCompare(sp([b]).from))) {
    const g = gs.find(g => fits(g, x));
    if (g) g.items.push(x); else gs.push({ items: [x], own: own(x), way: wayOf(x), when: ready ? when(x) : '' });
  }
  gs.forEach(g => Object.assign(g, sp(g.items), { by: g.way || (g.items.every(isMail) ? 'mail' : 'truck') })); gs.sort((a, b) => a.from.localeCompare(b.from));
  return { l, gs, no: i => gs.findIndex(g => g.items.includes(i)) + 1 };
}
const together = v => picks(v).filter(i => !wayOf(i)).length > 1;   // 有兩項以上要一起送，才需要問客人
const askShip = v => together(v) && !shipOf(v) && (batches(v, 'ready').gs.length > batches(v, 'one').gs.length || picks(v).some(i => !i.sched?.from));
function clash(v) {   // 排好批次之後才看得出來的問題
  const o = [], w = parseDue(v.due), { gs, l } = batches(v);
  if (!w?.asap && !w?.to && l.some(i => !i.sched?.dl)) o.push('問客人：最晚什麼時候要收到');
  for (const g of gs) {
    if (g.items.length < 2) continue;
    const late = g.items.filter(i => i.sched.dl && g.to > i.sched.dl && i.sched.to <= i.sched.dl), dl = late.map(i => i.sched.dl).sort()[0], s = shipOf(v);
    if (w?.asap ? !g.own && g.items.some(i => days(i.sched.from, g.from) > 7) : late.length)
      o.push(`一起送會排到 ${D.r(g.from, g.to)}，${w?.asap ? '客人是急件' : `${late.length < g.items.length ? late.map(i => cur(i)?.name || i.name).join('、') + ' ' : ''}超過客人最晚要的 ${D.f(dl)}`}，${s ? '先跟客人確認' : '問客人要不要有貨先送'}`);
  }
  for (const g of gs) {
    for (const i of g.items) if (ruleOf(i)['有貨要先送'] && g.from > i.sched.first) o.push(`${cur(i)?.name || i.name}：${ruleOf(i)['備註']}，排到 ${D.f(g.from)} 要先確認`);
  }
  return o;
}
const season = (a, b) => { const y = cny(); return !y || y <= D.today() || a > y.slice(0, 4) + '-04-30' ? '' : b < y ? '年前到' : a >= y ? '年後到' : '跨過年，年前不一定到' };
const dueText = (t, x = parseDue(t)) => {
  t = t || ''; if (!x || x.asap || /^\d{4}\/\d\d\/\d\d\D+\d/.test(t)) return t;
  if (/^\d{4}\/\d\d\/\d\d$/.test(t)) return t + ' 前收到';
  return /^\d{4}\/\d\d\/\d\d/.test(t) ? t : `${t}（${x.from && x.to ? D.r(x.from, x.to) : x.from ? D.f(x.from) + ' 起' : D.f(x.to) + ' 前'}）`;
};
const supply = i => i.stock === 'no' ? (i.eta ? `預購，${i.eta} 有貨` : '預購，到貨日待確認') : `現貨交期${i.stock ? '' : '（庫存請再確認）'}`;
const cal = s => s.replace(/(\d+)-(\d+)-(\d+)/, (m, y, a, b) => `${+a}/${+b}`);
/* 每個品項自己的交期算法：直接寫出日期，拿到文字的人不用猜 */
function howLong(i, v) {
  const r = ruleOf(i), n = winOf(i, v), d = openD(D.add(D.today(), r['起'])), k = r['到貨後再加'];
  return `有現貨→開始日 ${d}（開單日＋${r['起']} 天）；沒現貨→${r['沒貨不可賣'] ? '不能賣' : `開始日＝到貨日${k ? `＋${k} 天` : ''}，早於 ${d} 就用 ${d}`}；結束日＝開始日＋${n} 天`;
}
function orderText(v) {
  v.items.forEach(i => i.sched = judge(i, v));   // 舊單子、隔天再複製，都用今天重算
  const { l, gs, no } = batches(v), yn = k => ({ yes: '有', no: '無' }[v[k]] || '還沒確認');
  const items = [...l].sort((a, b) => (no(a) || 99) - (no(b) || 99)), num = i => items.indexOf(i) + 1;
  const nums = g => items.filter(i => g.items.includes(i)).map(num).join('、'), wait = items.filter(i => !no(i)).map(num).join('、'), s = shipOf(v), own = gs.some(g => g.own), last = shutD(parseDue(v.due)?.to);
  const way = !together(v) ? '' : s === 'one' ? '一起送（客戶已確認）' : s === 'ready' ? '有貨先送（客戶已確認）' : askShip(v) ? (own ? '還沒問客戶，先照各項指定的日期分開推算' : '還沒問客戶，先照一起送推算') : '一起送（可配送時間差不多）';
  const tag = n => n ? `{※第${n}批}` : '批次待確認', gl = giftRows(v, l, num, no), fl = feeRows(v, l, num, no), miss = lacks(v), wh = Object.entries(S.rules?.['倉別'] || {}).find(([, c]) => c.includes(v.city))?.[0];
  return `請幫我在 M2 開報價單。順序：①先查庫存 ②照「開單標準」確認交期和批次 ③開單 ④照最後的「開好後回報」給我核對。
沒寫到的、或跟你查到的對不起來，先問我，不要自己猜。

※推算日期 : ${D.today()}（不是這天開單，就用實際開單日重算交期）${miss.length ? `

※還沒確認，先問我 :
${miss.map(x => '・' + x).join('\n')}` : ''}

※收貨人大名 : ${v.name || ''}
※電話 : ${v.phone || ''}
※備用聯繫人手機/稱謂 : ${v.phone2 || ''}
※地址 : ${area(v)}${v.addr || ''}${v.lift ? `（${v.lift === 'yes' ? '有電梯' : '無電梯'}）` : ''}
※Email : ${v.email || ''}
※發票統編/手機載具 : ${v.invoice || ''}
※是否有電梯 : ${yn('lift')}
※是否有樓中樓 : ${yn('duplex')}
※戶外搬運路徑是否需走樓梯 : ${yn('stairs')}
※是否有舊家具需協助搬運至1樓 : ${yn('old')}${oldOrder(v)}

※客戶希望交期 : ${dueText(v.due) || '沒有指定'}${last ? `
※客戶最晚收貨日 : ${last}${last !== parseDue(v.due).to ? `（客戶說 ${parseDue(v.due).to}，但 ${offT()} 物流停配）` : ''}` : ''}${way ? `
※一起送或分批 : ${way}` : ''}

※預計交貨期（還沒照實際庫存核對） :
${gs.map((g, n) => `※第${n + 1}批預計：${g.from} ~ ${g.to}（品項 ${nums(g)}，${WAY[g.by]}${crossOff(g) ? `；${offT()} 春節停配` : ''}）`).join('\n') || '（預購品項還沒填到貨日）'}${gs.length && wait ? `\n品項 ${wait} 還不知道到貨日，查到後要一起算進去` : ''}${askShip(v) && !wait ? `
※如果客戶改成${own ? '一起送' : '有貨先送'} : ${batches(v, own ? 'one' : 'ready').gs.map((g, n) => `第${n + 1}批 ${g.from} ~ ${g.to}（品項 ${nums(g)}）`).join('；')}` : ''}

※品項 :
${items.map((i, n) => { const g = cur(i)?.name, by = gs[no(i) - 1]?.by, r = ruleOf(i); return `${n + 1}. ${offName(i)}${g && g !== offName(i) ? `\n   規格: ${g}${i.opt ? ' ' + i.opt : ''}` : ''}\n   SKU: ${skuOf(i) || '沒有，用品名、顏色、尺寸查，對不到或有好幾個先問我'}\n   數量: ${i.qty || 1}\n   單價: ${(u => u.miss ? '還沒有，先問我' : `${$$$(u.price)}${u.tag ? `（${u.tag}${u.list > u.price ? '，原價 ' + $$$(u.list) : ''}）` : ''}`)(unit(i, l))}\n   庫存: ${i.stock === 'no' ? `預購，${i.eta ? `到貨日 ${i.eta}` : '到貨日還沒查到'}` : i.stock ? '現貨（開單前再查一次）' : '還沒查，先當現貨推算'}${/餘量/.test(r['備註'] || '') ? '。系統餘量要 2 件以上才算有現貨；餘 1 件就當沒現貨，問下一批的到貨日' : ''}\n   交期算法: ${howLong(i, v)}${i.due && i.due !== v.due ? `\n   客戶指定這項: ${dueText(i.due)}` : ''}\n   備註: ${no(i) ? tag(no(i)) + (by === 'mail' ? '宅配寄送' : by && by !== 'truck' ? WAY[by] : '') : '交期待確認'}${(x => x ? ` ${x}` : '')(atNote(v, i, l))}${i.note ? ' ' + i.note : ''}` }).join('\n')}${gl.length ? `

※贈品（單價 $0，也要查庫存） :
${gl.map((g, n) => `${n + 1}. ${g.t} ×${g.q}（${g.note}）\n   批次: ${g.at}`).join('\n')}` : ''}${fl.length ? `

※樓層費（門市現場結清，或掛入尾款；沒算在下面的合計） :
${fl.map((x, n) => `A002${n ? '-' + (n + 1) : ''}｜${tag(x.n)}${x.t}｜${x.fee ? $$$(x.fee) : '金額待確認'}`).join('\n')}` : ''}${orderMoney(v)}${v.extra ? `\n\n※其他交代 : ${v.extra}` : ''}

※開單標準 :
${orderRules(v, { l, gs, items, num, s, gl, fl, wh }).map(([h, x], n) => `【${n + 1}. ${h}】\n${x.map(y => '・' + y).join('\n')}`).join('\n')}

※開好後回報 :
先存成報價單，收到款才轉收據。把下面這些列給我核對：
1. 每一批的日期和品項，跟上面不同的要說明原因
2. 每個品項和贈品查到的庫存
3. 折扣欄的項目、運費、合計${calc(v, l).miss.length ? '' : `（我算的是 ${$$$(calc(v, l).total)}${fl.length ? '，不含樓層費' : ''}）`}
4. 哪些地方沒把握`;
}
/* 給同事或 AI 的開單標準：只列這張單用得到的，規則以公版陳述為準 */
function orderRules(v, { l, gs, items, num, s, gl, fl, wh }) {
  const has = f => l.some(f), N = f => '品項 ' + items.filter(f).map(num).join('、'), by = w => gs.filter(g => g.by === w).flatMap(g => g.items), due = parseDue(v.due), R = [];
  const kid = gl.find(g => g.k === 'k'), G = k => gl.filter(g => g.k === k), mix = gs.some(g => g.by === 'truck' && g.items.some(isMail)), ready = s === 'ready', dl = shutD(due?.to) || '', lb = due?.from > D.today() ? openD(due.from) : '', st = S.rules?.['春節停配'];
  R.push(['查庫存', [wh ? `${v.city}由${wh}出貨，先查${wh}的庫存。` : '先確認這個地區由哪個倉出貨，再查那個倉的庫存。', '有現貨就用「有現貨」的算法；沒現貨就用庫存系統的到貨日，套「沒現貨」的算法。', '沒現貨又查不到到貨日，先問我，不要自己押日期。', gl.length ? '贈品也要查，沒貨先告訴我。' : ''].filter(Boolean)]);
  const A = ['開始日和結束日，照每個品項的「交期算法」。'];
  if (l.length > 1) A.push('同一批有好幾項：先看每一項的開始日，用最晚的那一天；結束日用這批最長的天數去加。');
  if (due?.asap) A.push('客戶是急件：排最快的日期。沒有現貨的先告訴我。');
  else if (dl && !(ready && !lb)) { const w = Math.max(...l.map(i => winOf(i, v))); A.push(`客戶最晚 ${dl} 要收到，所以結束日押 ${dl}，開始日往回推（推 ${w} 天是 ${D.add(dl, -w)}）。最快能送的開始日比這天晚，就用最快的開始日。${lb ? '開始日可以早於客戶說的區間。' : ''}`) }
  else if (dl) A.push('客戶要有貨先送，不用往回推：開始日直接用最快能送的那天。');
  else if (lb) A.push(`客戶最早 ${lb} 才能收，開始日不能早於這天。`);
  else A.push(l.some(i => i.due && i.due !== v.due) ? '客戶沒有指定整筆的日期，下面沒有另外規定的，就用最快的開始日。' : '客戶沒有指定日期，直接用最快的開始日。');
  if (dl) A.push(`算出來的結束日超過 ${dl}，先告訴我，不要直接開單。`);
  gs.forEach(g => {   // 有品項指定了自己的日期
    const x = g.items.filter(i => i.due && i.due !== v.due && i.sched.from); if (!x.length || g.by === 'vendor' || !(g.dl || g.items.some(i => i.sched.lb))) return;
    if (s !== 'one' && !g.own) return;
    A.push(`品項 ${g.items.map(num).sort((a, b) => a - b).join('、')} ${g.items.length > 1 ? (s === 'one' ? '裡面有客戶另外指定日期的，但這批要一起送，不用各自分批' : '客戶另外指定了日期，放同一批') : '客戶另外指定了日期'}：${g.dl ? `結束日押${g.items.length > 1 ? '最晚的' : ''} ${g.dl}，開始日一樣往回推，最快能送的日子比較晚就用那天${(e => e ? `，也不能早於 ${e}` : '')(g.items.filter(i => !i.sched.dl && i.sched.lb).map(i => i.sched.lb).sort().pop())}` : `開始日不能早於 ${g.items.map(i => i.sched.lb).sort().pop()}`}。日期以這一條為準。`);
  });
  if (st && D.today() <= st[1]) A.push(`物流 ${st[0]} 到 ${st[1]} 春節停配：最快能送的日子落在這段，改成 ${D.add(st[1], 1)}；客戶最晚收貨日落在這段，當成 ${D.add(st[0], -1)}。往回推的開始日落在這段沒關係。`);
  if (st && gs.some(crossOff)) A.push(`交期有跨到春節，預計交貨期欄位要加上「適逢農曆春節期間(${cal(st[0])}-${cal(st[1])})，物流端暫停配送服務」。`);
  A.push('查到的庫存讓日期或批次改變，照同樣算法重算，先告訴我新日期再開單。'); R.push(['交期', A]);
  const P = [];
  if (together(v)) P.push(ready ? `客戶要有貨先送：順趟車的品項，有現貨的全部放同一批先送；沒現貨的放下一批，押最後到貨的那一項。${st && D.today() < st[0] ? `沒現貨的有些年前、有些年後才到，就年前的押一批、年後的押一批（開始日在 ${st[0]} 之前算年前）。` : ''}到貨很快、開始日跟現貨一樣的，也跟現貨同一批。` : `順趟車的品項${s === 'one' ? '客戶要一起送' : askShip(v) ? (gs.some(g => g.own) ? '還沒問客戶要不要一起送。沒有另外指定日期的' : '還沒問客戶，先照一起送開') : '時間差不多，一起送'}，全部寫同一批，押最後到貨的那一項。${s === 'one' ? '' : '查完庫存有品項沒現貨，先問我要一起等，還是有貨先送。'}`);
  if (gs.some(g => g.own)) P.push(`品項 ${gs.filter(g => g.own).flatMap(g => g.items).map(num).sort((a, b) => a - b).join('、')} 客戶另外指定了日期，不跟其他品項併批。`);
  if (gl.length) P.push('贈品跟著主商品同一批，不能單獨分批，備註的批次寫一樣的。');
  if (kid) P.push('兒童床架和贈送的兒童床墊同一批配送，交期看比較晚的那個。兒童床墊沒貨先告訴我，不要先送床架。');
  if (mix) P.push(`${N(i => isMail(i) && gs.some(g => g.by === 'truck' && g.items.includes(i)))} 可以宅配，但這次跟家具同一批，跟著順趟車送就好，不用另外寄。`);
  if (by('mail').length) P.push(`${N(i => by('mail').includes(i))} 用宅配，自己一批，備註寫「宅配寄送」；管理室可以代收就寫「宅配寄送，管理室代收」。只送到 1 樓。`);
  if (by('vendor').length) P.push(`${N(i => by('vendor').includes(i))} 是格蕾，由廠商直接宅配，一定自己一批，交期從最快的開始日算，不押客戶指定的日期。沒貨不可賣。收單前先確認地址；收單後要再加格蕾，另外開新訂單，原單不要改。`);
  if (gs.length > 1 && fl.length) P.push('樓層費跟著品項分批，不要全部掛在第 1 批。');
  if (gs.length > 1) P.push('只付訂金的話：訂金至少總金額五成，各批尾款要少於該批商品金額的一半。');
  if (P.length) R.push(['分批與配送', P]);
  const K = by('store'), H = by('wh'), Q = [];
  if (K.length) Q.push(`${N(i => K.includes(i))} 門市自取：該品項選【自取】，交期照正常開，運費跟配送一樣收。`, '商品到門市後再通知客戶來拿。客戶取貨當天在紙本訂單簽收，再到 M2 做【門市自取銷貨】，庫存別要選對門市。');
  if (H.length) Q.push(`${N(i => H.includes(i))} 倉庫自取：該品項選【自取】，交期照正常開。【倉儲內部指示】寫明第幾批、哪個品項在倉庫自取，請倉儲跟客戶約取貨日。`, ...(wh === '北倉' ? ['北倉只有週六能取貨（9:30–17:00，12:00–13:00 午休）。'] : []));
  if (Q.length) R.push(['自取', Q]);
  const C = calc(v, l), E = [], join = C.rows.filter(r => r.fold), out = C.rows.filter(r => !r.fold), ls = x => '品項 ' + x.map(r => num(r.i)).sort((a, b) => a - b).join('、');
  if (promo() && !C.miss.length) {
    if (join.length) E.push(`滿額折扣：滿萬折千；滿 10 萬改成 9 折，兩個不能一起用。${ls(join)} 參加，小計 ${$$$(C.F)}，${C.off ? `折 ${$$$(C.off)}` : '沒滿 1 萬，沒有折扣'}。${out.length ? `${ls(out)} 不參加滿額，也不能拿來湊。` : ''}`);
    else E.push(`${ls(out)} 不參加滿萬折千。`);
  }
  const sale = [C.off && (C.how === '滿萬折千' ? '滿萬折千' : '滿十萬 9 折'), G('b').length && '枕頭買1送1', G('m').length && '買床墊送枕 1 顆', G('c').length && '加碼送抱枕', G('c').reduce((a, g) => a + g.q, 0) > 1 && '滿額再送抱枕'].filter(Boolean);
  if (sale.length) E.push(`折扣由系統帶，不要手動改單價。開好後折扣欄應該看到：${sale.join('、')}。少了就按重新計算，還是沒有先告訴我。`);
  if (has(i => unit(i, l).tag === '加購價')) E.push(`${N(i => unit(i, l).tag === '加購價')} 是加購價：選「加購－」開頭的品項，不要選原價品再改價。`);
  if (G('b').length) E.push(`枕頭買 1 送 1 要選組合品項，付 1 顆的錢拿 2 顆，贈品會一起帶出來，不要另外再加：${bogo(v, l).join('；')}。`);
  if (G('m').length) E.push(`買減壓床墊，一張送一顆涼感枕，選「贈品－」開頭的品項。${G('b').length ? '這跟枕頭買 1 送 1 是兩個活動，兩邊的贈品都要有。' : ''}`);
  if (kid) E.push('兒童床墊是贈品，單價 $0。系統沒有自動帶出來，就手動增加贈品，不要開成付費床墊。');
  if (G('c').length) E.push(`買沙發搭配家具送抱枕 1 顆，家具原價滿 $25,000 送 2 顆，一張訂單最多 2 顆。${G('c').some(g => g.own) ? '客戶有指定顏色，順序不能反：編修訂單 → 增加贈品（指定的顏色）→ 重新計算 → 移除預設顏色 → 送出。指定的顏色先查現貨，沒貨先告訴我。' : '系統會自動帶預設色，不用改。'}`);
  if (E.length) R.push(['活動與贈品', E]);
  const M = ['先用 Email 查客戶是不是已經有會員，有就直接帶入，不要重複建立。', '門市別：客戶在門市付款選【A22 新莊旗艦店】，不是在門市付款選【A23 網路新莊】。沒寫付款方式就先問我。', `地址最後面寫${v.lift === 'yes' ? '「有電梯」；還不知道電梯尺寸，就在訂單備註寫【電梯尺寸待確認】' : v.lift === 'no' ? '「無電梯」' : '有沒有電梯'}。`, '每個品項、贈品、樓層費的備註都要寫批次，例如 {※第1批}。'];
  if (fl.length) M.push('樓層費一項一行，品號用 A002、A002-2、A002-3 往下排，備註寫清楚搬什麼、到幾樓。');
  if (has(i => atNote(v, i, l))) M.push(`${N(i => atNote(v, i, l))} 有指定樓層（寫在品項備註），【物流/交貨公開備註】也要寫清楚哪一件放幾樓。放 1 樓、客戶自己搬的，不要開樓層費。`);
  if (v.old) M.push(`【訂單備註】和【物流/交貨公開備註】都要貼公版的「※${v.old === 'yes' ? '有舊家具需付費協助搬運至1樓放置' : '無舊家具需協助搬運至1樓放置'}…」那一段。`);
  M.push(has(i => i.stock === 'no') ? `${N(i => i.stock === 'no')} 是預購，【倉儲內部指示】要寫貨櫃號。` : '查完庫存變成預購的品項，【倉儲內部指示】要寫貨櫃號。');
  if (/宜蘭|花蓮/.test(v.city || '')) M.push('預計交貨期欄位改貼宜蘭花蓮的公版（一個月一班車）。');
  R.push(['M2 欄位', M]);
  return R;
}
function lacks(v) {
  const o = [], l = picks(v), w = (k, t) => { if (!v[k]) o.push(t) };
  w('name', '收貨人'); w('phone', '電話'); if (!area(v) || !v.addr) o.push('地址'); w('email', 'Email'); w('lift', '有沒有電梯'); w('old', '有沒有舊家具');
  for (const i of l) {
    const n = cur(i)?.name || i.name;
    if (optsOf(i).length && !i.opt) o.push(`${n}：單邊或雙邊電動`);
    if (!i.sched?.from) o.push(`${n}：${i.sched?.m || '交期'}`); else if (['bad', 'warn', 'late'].includes(i.sched.s)) o.push(`${n}：${i.sched.m}`);
  }
  if (askShip(v)) o.unshift('問客人：一起送，還是有貨先送');
  for (const i of l) if (wayOf(i) === 'mail' && wayR(i)['提醒']) o.push(`${cur(i)?.name || i.name}：${wayR(i)['提醒']}，先問倉儲能不能宅配`);
  return o.concat(clash(v), moneyLacks(v));
}
function order(v) {
  if (!v.items.length) return toast('先選品項，才能開單');
  const F = (k, l, t = 'text', x = '') => `<div class="f"><label for="z${k}">${l}</label><input id="z${k}" type="${t}" data-k="${k}" value="${esc(v[k])}" autocomplete="off" ${x}></div>`;
  const el = open('full', `<header><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>開單</h1></div></header><main class="wrap">
   <section id="ob"></section><section class="card money" id="mny"></section>
   <section class="card"><h2>收貨資料</h2>${F('name', '收貨人大名')}${F('phone', '電話', 'tel')}${F('phone2', '備用聯繫人手機／稱謂')}
    <div class="f"><span class="lb">地址</span><button class="pick" id="oa"></button><input data-k="addr" value="${esc(v.addr)}" placeholder="路、巷、號、樓" aria-label="詳細地址" style="margin-top:8px" autocomplete="off"></div>
    ${F('email', 'Email', 'email', 'autocapitalize="off"')}${F('invoice', '發票統編／手機載具', 'text', 'autocapitalize="characters"')}</section>
   <section class="card"><h2>搬運</h2><div class="f"><span class="lb">有沒有電梯</span>${seg('lift', v, YN)}${floorBox(v)}</div>
    <div class="f"><span class="lb">是不是樓中樓</span>${seg('duplex', v, [['yes', '是'], ['no', '不是']])}</div>
    <div class="f"><span class="lb">戶外搬運要走樓梯嗎</span>${seg('stairs', v, [['yes', '要'], ['no', '不用']])}</div>
    <div class="f"><span class="lb">有沒有舊家具要搬</span>${seg('old', v, YN)}${oldBox}</div></section>
   <section class="card"><h2>其他交代</h2><textarea data-k="extra" aria-label="其他交代" placeholder="例如：付款方式、優惠、贈品、配送要注意的事">${esc(v.extra)}</textarea></section>
   <section class="card"><h2>複製出去的內容</h2><pre id="op"></pre></section></main>
   <div class="bar"><div class="wrap"><button class="btn soft" data-stock>查庫存</button><button class="btn main grow" data-cp>複製給開單神器</button></div></div>`, null, () => draw());
  const row = i => { const c = cur(i), t = thumb(i); return `<div class="oi" data-u="${i.uid}">${t ? `<img ${t} alt="">` : '<span class="ni">沒有圖</span>'}<div><b>${esc(c?.name || i.name)}</b><small>${esc([i.opt, `${i.qty || 1} 件`, priceOf(i)].filter(Boolean).join('・'))}</small><small>${esc(c?.dims || i.size || '')}</small><small class="${i.stock === 'no' ? 'pre' : ''}">${esc(supply(i).replace('（庫存請再確認）', '（還沒查）'))}</small>${i.note ? `<small>備註：${esc(i.note)}</small>` : ''}${optsOf(i).length && !i.opt ? optSeg(i) : ''}${waySeg(i)}</div></div>` };
  const draw = () => {
    v.items.forEach(i => i.sched = judge(i, v));
    v.ship = shipOf(v); const { l, gs, no } = batches(v), miss = lacks(v), all = l.length === v.items.length && !v.items.some(i => i.mark === 'buy');
    $('#ob', el).innerHTML = `<div class="card"><h2>這張單 ${l.length} 項</h2><p class="hint" style="margin:-6px 0 10px">${all ? '還沒標「確定要」，先帶全部品項。' : '只帶標了「確定要」的品項。'}</p><div class="want">客人要的交期<b>${esc(dueText(v.due) || '沒有指定')}</b></div>${together(v) ? `<div class="f ask"><span class="lb">問客人：一起送，還是有貨先送？</span>${seg('ship', v, [['one', '一起送'], ['ready', '有貨先送']])}<p class="hint">${[['one', '一起送'], ['ready', '有貨先送']].map(([m, n]) => { const x = batches(v, m).gs; return x.length ? `${n}：${x.length > 1 ? `分 ${x.length} 批，` : ''}${x.map(g => `${g.from.slice(5).replace('-', '/')}–${g.to.slice(5).replace('-', '/')}`).join('、')}` : '' }).filter(Boolean).join('<br>')}</p></div>` : ''}${gs.map((g, n) => { const a = g.from, b = g.to, s = season(a, b); return `<div class="bt"><b>第 ${n + 1} 批　${D.r(a, b)}</b><span class="tag">${WAY[g.by]}</span>${s ? `<span class="tag ${s === '年前到' ? 'g' : 'a'}">${s}</span>` : ''}${crossOff(g) ? `<p class="hint">中間 ${offT()} 春節停配，不會送貨。</p>` : ''}${g.hit ? `<p class="hint">結束日押在客人最晚要收到的 ${D.f(b)}，往回推 ${g.win} 天。${new Set(g.items.map(i => i.sched.dl).filter(Boolean)).size > 1 ? '各項指定的日期不同，一起送押最晚的。' : ''}</p>` : g.items.length > 1 && g.items.some(i => i.sched.first !== g.items[0].sched.first) ? `<p class="hint">一起送：配合最晚能送的品項，從 ${D.f(a)} 起算。</p>` : ''}${g.items.map(row).join('')}</div>` }).join('')}${l.some(i => !no(i)) ? `<div class="bt"><b>交期還沒排</b>${l.filter(i => !no(i)).map(row).join('')}</div>` : ''}${gs.length > 1 ? '<p class="hint">交期不同批，要先跟客人確認同批或分批；分批時樓層費也要分批。</p>' : ''}</div>
     ${miss.length ? `<div class="card need"><h2>開單前還要確認（${miss.length}）</h2><ul>${miss.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '<div class="card okk">資料都齊了，可以開單。</div>'}`;
    const a = $('#oa', el); a.className = 'pick' + (area(v) ? '' : ' ph'); a.innerHTML = `<span>${esc(area(v)) || '選縣市與行政區'}</span>${ic.down}`;
    house(el, v); const m = $('#mny', el), x = $('.gr', m)?.scrollLeft; m.innerHTML = moneyCard(v); if (x) $('.gr', m) && ($('.gr', m).scrollLeft = x); $('#op', el).textContent = orderText(v);
  };
  bind(el, v, draw); oldWire(el, v, draw);
  el.addEventListener('click', e => {
    const h = s => e.target.closest(s);
    if (h('[data-back]')) return close(); if (h('#oa')) return areas(v); if (h('[data-stock]')) return stock(v); if (h('#mny')) return moneyTap(e, v, draw);
    if (h('[data-opt] button')) { v.items.find(x => x.uid === h('[data-u]').dataset.u).opt = h('[data-a]').dataset.a; touch(v); return draw() }
    if (h('[data-way]')) { const i = v.items.find(x => x.uid === h('[data-u]').dataset.u), w = h('[data-way]').dataset.way; if (w) i.way = w; else delete i.way; touch(v); return draw() }
    if (h('[data-cp]')) { const n = lacks(v).length; Trial.mark('order'); if (!v.ordAt) { v.ordAt = D.today(); touch(v) } copy(orderText(v), n ? `已複製，還有 ${n} 項要確認` : '已複製，可以貼到開單神器') }
  });
  draw();
}

/* ── 輸出：按了就複製純文字 ── */
const YNT = { yes: '☑️', no: '❌', skip: '不用傳' }, MKT = { love: '很喜歡', maybe: '考慮中', buy: '確定要' };
const line = i => { const t = [MKT[i.mark], i.note].filter(Boolean).join('；'); return [cur(i)?.name || i.name, i.opt, i.custom && i.color, i.custom && i.size].filter(Boolean).join(' ') + ((i.qty || 1) > 1 ? ` ×${i.qty}` : '') + (t ? `（${t}）` : '') };
function logText(v) {   // 跟原本來客登記同一個格式
  const g = {}; v.items.forEach(i => (g[i.type || '其他'] ||= []).push(line(i))); const t4 = s => hm(s).replace(':', '');
  return `客戶：${v.desc || ''}\nLine名稱：${v.line || ''}\n居住地：${area(v)}\n預計交期：${v.due || ''}\n客戶需求：\n${v.needs || ''}\n\n客戶留意品項：\n${Object.entries(g).map(([k, l]) => `［${k}］\n${l.join('\n')}`).join('\n')}\n
開始參觀時間：${t4(v.start)}\nCAAC傳商品資訊：${YNT[v.sent] || ''}\n是否購買：${{ yes: '☑️ 已購買', quote: '報價單', think: '❌ 未下單', no: '❌ 未下單' }[v.buy] || ''}${v.buy !== 'yes' && v.reason ? `（${v.reason}）` : ''}\n有無留下5🌟好評：${{ yes: '☑️ 已留下', asked: '❌（已詢問）', no: '❌' }[v.review] || ''}\n有無電梯：${YNT[v.lift] || ''}\n有無舊品傢俱 / 品項：${YNT[v.old] || ''}${v.old === 'yes' && v.oldItems ? ' ' + oldList(v).join('、') : ''}\n結束參觀時間：${t4(v.end)}${v.memo ? '\n備註：' + v.memo : ''}`.replace(/\n{3,}/g, '\n\n');
}
function output(v) {
  const O = { log: ['來客登記', '客戶、需求、看過的品項、參觀時間', logText], stock: ['查庫存', '全部品項與希望交期', x => stockText(x, x.items)], order: ['開單資料', '收貨資料、分批交期、品項', orderText] };
  sheet('複製文字', Object.entries(O).map(([k, [a, b]]) => `<button class="opt" data-o="${k}" ${k === 'log' || v.items.length ? '' : 'disabled'}><b>${a}</b><span>${b}</span></button>`).join(''), '', el => el.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) copy(O[b.dataset.o][2](v), '已複製' + O[b.dataset.o][0]) }));
}
async function copy(text, msg = '已複製', raw = false) {
  let ok = false; if (Trial.box && !raw && /\n/.test(text)) text = '【測試用，不是真的客人】\n' + text;
  try { await navigator.clipboard.writeText(text); ok = true } catch {   // 區網網址沒有剪貼簿權限，改用選取複製
    const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.append(t);
    t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, text.length); try { ok = document.execCommand('copy') } catch { } t.remove();
  }
  if (ok) toast(msg); else sheet('請長按選取複製', `<pre>${esc(text)}</pre>`, '');
  return ok;
}

/* ── 庫存與交期（規則在「交期規則.json」） ── */
const D = {   // 日期都用 YYYY-MM-DD 字串
  add: (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return D.s(x) },
  s: x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, 0)}-${String(x.getDate()).padStart(2, 0)}`,
  mk: (y, m, d) => D.s(new Date(y, m - 1, d, 12)), today: () => D.s(new Date()), f: d => d.replace(/-/g, '/'),
  r: (a, b) => `${D.f(a)}–${D.f(b)}`, md: d => `${+d.slice(5, 7)}/${+d.slice(8)}`
};
const cny = () => (S.rules?.['農曆初一'] || []).find(d => D.add(d, 30) >= D.today());
/* 春節物流停配：開始日落在停配期間就往後到恢復配送那天；最晚收貨日落在停配期間，要在停配前一天送到 */
const offs = () => S.rules?.['春節停配'] || ['9999', '9999'], inOff = d => d >= offs()[0] && d <= offs()[1], offT = () => `${D.md(offs()[0])}–${D.md(offs()[1])}`;
const openD = d => d && inOff(d) ? D.add(offs()[1], 1) : d, shutD = d => d && inOff(d) ? D.add(offs()[0], -1) : d, crossOff = g => g.from <= offs()[1] && g.to >= offs()[0];
function parseDue(t) {
  t = String(t || '').normalize('NFKC').trim(); const td = D.today(); let m;
  if (!t || /不確定|不急/.test(t)) return null;
  if (/急件|檔期|越快|盡快|馬上/.test(t)) return { asap: 1 };
  const y = cny();
  if (/年前/.test(t)) return y && y > td ? { to: D.add(y, -1) } : null;
  if (/年後/.test(t)) { if (!y) return null; const f = D.add(y, (S.rules['年後從初幾開始'] || 6) - 1); return { from: f > td ? f : td } }
  const ds = [...t.matchAll(/(?:(\d{4})[/.-])?(\d{1,2})[/.-](\d{1,2})(?!\d|月)/g)].filter(x => +x[2] <= 12 && +x[3] <= 31);
  if (ds.length) {
    const mk = x => { let d = D.mk(x[1] || +td.slice(0, 4), +x[2], +x[3]); return !x[1] && D.add(d, 31) < td ? D.mk(+td.slice(0, 4) + 1, +x[2], +x[3]) : d };
    const a = mk(ds[0]); return ds[1] ? { from: a, to: mk(ds[1]) } : /起|以後|之後|後/.test(t) ? { from: a } : { to: a };
  }
  if (m = t.match(/(?:(\d{4})\s*[/年.-]\s*)?(\d{1,2})\s*月\s*(上旬|中旬|下旬)?/)) {
    const mo = +m[2]; if (mo < 1 || mo > 12) return null;
    const yy = m[1] ? +m[1] : +td.slice(0, 4) + (mo < +td.slice(5, 7) ? 1 : 0), last = +D.mk(yy, mo + 1, 0).slice(8);
    const [a, b] = { 上旬: [1, 10], 中旬: [11, 20], 下旬: [21, last] }[m[3]] || [1, 0], from = D.mk(yy, mo, a);
    if (b) return { from, to: D.mk(yy, mo, b) };
    const end = D.mk(yy, mo, last); return { from: from < td && end >= td ? td : from, to: end };
  }
  return null;
}
function ruleOf(i) {
  const nm = `${i.name} ${cur(i)?.official || ''}`;
  return (S.rules?.['規則'] || []).find(r => (!r['品名含'] || new RegExp(r['品名含'], 'i').test(nm)) && (!r['類型'] || r['類型'].includes(i.type))) || { 名稱: '沙發／家具', 起: 7, 區間: 20 };
}
/* 配送方式：truck 跟車、mail 宅配、store 門市自取、wh 倉庫自取、vendor 格蕾廠商直寄。空白＝自動判斷 */
const WAY = { truck: '順趟車配送', mail: '宅配', store: '門市自取', wh: '倉庫自取', vendor: '格蕾廠商宅配' };
const wayR = i => { const nm = `${i.name} ${cur(i)?.official || ''}`; return (S.rules?.['配送方式'] || []).find(r => (!r['品名含'] || new RegExp(r['品名含'], 'i').test(nm)) && (!r['類型'] || r['類型'].includes(i.type))) || {} };
const wayOf = i => wayR(i)['固定'] || ((wayR(i)['可'] || []).includes(i.way) ? i.way : '');
const isMail = i => ruleOf(i)['名稱'] === '宅配品';
const waySeg = i => { const r = wayR(i), w = wayOf(i); return r['固定'] ? `<small>${WAY[r['固定']]}，自己一批</small>` : r['可'] ? `<div class="wy">${['', ...r['可']].map(a => `<button type="button" class="${a === w ? 'on' : ''}" data-way="${a}" aria-pressed="${a === w}">${a ? WAY[a] : '自動'}</button>`).join('')}</div>` : '' };
const winOf = (i, v) => Math.max(ruleOf(i)['區間'], S.rules?.['三十天地區']?.[v.city] ? 30 : 0);
const addText = (i, v, r = ruleOf(i)) => `現貨從開單日 +${r['起']} 天，${r['沒貨不可賣'] ? '沒貨不可賣' : r['到貨後再加'] ? `預購從到貨日 +${r['到貨後再加']} 天` : `預購從到貨日開始，但不能早於現貨交期`}，區間 ${winOf(i, v)} 天`;
const ruleText = (i, v) => `${ruleOf(i)['名稱']}：${addText(i, v)}`;
/* 交期區間：客人有最晚收貨日，就把結束日押在那天、往回推；開始日可以早於客人的區間，但不能早於最快能送的日子 */
/* 一起送：各項指定的日期不同，押最晚的那個 */
function span(ss, mode) {
  const ready = mode === 'ready', one = mode === 'one', win = Math.max(...ss.map(s => s.win)), low = ss.map(s => s.low).sort().pop(), dls = ss.map(s => s.dl).filter(Boolean).sort(), last = dls[dls.length - 1] || '', dl = !one ? dls[0] || '' : ss.some(s => !s.dl && s.lb > last) ? '' : last;
  const back = dl && !(ready && !ss.some(s => s.lb)) ? D.add(dl, -win) : '', from = back > low ? back : low;   // 有貨先送又沒說最早哪天，就從最快的日子排
  return { from, to: D.add(from, win), win, dl, hit: from === back };
}
function judge(i, v) {
  const r = ruleOf(i), win = winOf(i, v), t = i.due || v.due || '', w = parseDue(t), pre = i.stock === 'no', mark = i.stock ? (pre && i.eta && D.add(i.eta, r['到貨後再加'] || 0) < D.add(D.today(), r['起']) ? '（到貨早，照現貨交期開）' : '') : '（還沒查，先照現貨算）';
  const now7 = D.add(D.today(), r['起']), eta = i.eta && D.add(i.eta, r['到貨後再加'] || 0), early = pre && eta && eta < now7;   // 預購：從到貨日排，但再早也不能早於現貨交期
  const first = openD(!pre || early ? now7 : eta), wto = shutD(w?.to), moved = wto && wto !== w.to ? `，但 ${offT()} 物流停配，要在 ${D.f(wto)} 前送到` : '';
  const soon = r['有貨要先送'] && !pre, want = w?.from > D.today() ? openD(w.from) : '', lb = soon ? '' : want, dl = soon && !(first > wto) ? '' : wto || '', low = !dl && lb > first ? lb : first;
  const out = (s, m) => { const x = first && !(pre && r['沒貨不可賣']) ? span([{ win, low, dl, lb }], shipOf(v)) : { from: '', to: '' }; return { s, m: m + mark, first, low, dl, lb, win, from: x.from, to: x.to, text: x.from ? D.r(x.from, x.to) : '' } };
  if (pre && r['沒貨不可賣']) return out('bad', `沒貨不可賣（${r['名稱']}）`);
  if (!first) return out('wait', '預購：請填何時有貨');
  if (!w) return out('ok', t ? `「${t}」無法自動判斷，先排最快的交期` : '客人沒指定交期，先排最快的');
  if (w.asap) return pre ? out('bad', `急件但沒有現貨，最快 ${D.f(first)} 起`) : out('ok', '急件，排最快的現貨交期');
  if (dl && first > dl) return out('bad', `來不及：客人最晚 ${D.f(w.to)} 要收到${moved}，最快 ${D.f(first)} 才能送`);
  if (soon) return want > first ? out('warn', `收單後廠商就會寄出，會比客人要的${t}早到，先問能不能先收`) : out('ok', '收單後由廠商直接宅配');
  const x = out('ok', dl ? `客人最晚 ${D.f(w.to)} 要收到${moved}，趕得上` : `客人要${t}，還沒有最晚收貨日`);
  if (dl && x.to > dl) return out('warn', `沒把握：最快的交期會到 ${D.f(x.to)}，超過客人最晚要的 ${D.f(dl)}`);
  if (i.due && i.due !== v.due) {   // 單獨往後調的，還是要看得出比客人原本要的晚
    const c = parseDue(v.due), late = c && (c.asap ? pre : c.to && x.to > c.to);
    return late ? out('late', `已往後排，比客人要的${v.due}晚，要先跟客人說`) : out('ok', (shipOf(v) === 'one' && !wayOf(i) && together(v) ? '這項指定的日期。選了一起送，開單會跟其他品項押同一批' : '這項單獨排的交期') + moved);
  }
  return x;
}
const VS = { ok: ['g', '趕得上'], warn: ['a', '沒把握'], bad: ['r', '來不及'], late: ['a', '往後排'], wait: ['', '缺到貨日'] };
const verdict = i => i.sched ? `<div class="vd ${i.sched.s}"><b>${i.sched.text ? '交期 ' + i.sched.text.replace(/(\d{4}\/)(\d\d\/\d\d.)\1/, '$1$2') : ''}</b><span>${esc(i.sched.m)}</span></div>` : '';
/* 品名、單雙邊、價格、品號 */
const optsOf = i => { const c = i.p ? i : cur(i); return [...(c?.price || '').matchAll(/(單邊電動|雙邊電動) (\$[\d,]+)/g)].map(m => [m[1], m[2]]) };
const priceOf = i => { const c = i.p ? i : cur(i); return i.pay ? `${$$$(i.pay)}` : optsOf(i).find(o => o[0] === i.opt)?.[1] || c?.price || i.price || '' };
const optSeg = i => optsOf(i).length ? `<div class="seg" data-opt style="margin-top:8px">${optsOf(i).map(([a]) => `<button class="${i.opt === a ? 'on' : ''}" data-a="${a}" aria-pressed="${i.opt === a}">${a}</button>`).join('')}</div>` : '';
const skuKey = i => { const c = i.p ? i : cur(i); return (c ? c.name : [i.name, i.color, i.size].filter(Boolean).join(' ')) + (i.opt ? '｜' + i.opt : '') };
const skuOf = i => { const k = S.skus[skuKey(i)] || (optsOf(i).length ? '' : (i.p ? i : cur(i))?.sku) || ''; return /^\d/.test(k) ? k : '' };   // 電動款單雙邊各一個品號，沒對到就不帶，讓開單神器查
function offName(i) { const c = i.p ? i : cur(i), n = c ? c.official || c.name : [i.name, i.color, i.size].filter(Boolean).join(' '); return n + (i.opt ? `（${i.opt}）` : '') }
function fullName(i) {
  const c = i.p ? i : cur(i), k = skuOf(i), ks = (c?.skus || []).filter(s => /^\d/.test(s)), of = c?.official ? `\n規格：${c.name}` : '';
  return offName(i) + of + (k ? `\n編號：${k}` : ks.length ? `\n編號${ks.length > 1 ? '（有多個，請對一下）' : ''}：${ks.map(s => (ks.length > 1 ? '\n・' : '') + s).join('')}` : '') + (optsOf(i).length && !i.opt ? '\n單邊電動、雙邊電動都要查' : '');
}
/* 常用交期：依今天的日期自動往後推 */
function dueOpts(t = '') {
  const td = D.today(), y = cny(), d = new Date(), l = [promo() || /檔期/.test(t) ? '活動檔期內（急件）' : '急件，越快越好'];
  if (y && td < y) l.push('年前'); if (y) l.push('年後');
  for (let k = 0; k < 7; k++) {
    const m = new Date(d.getFullYear(), d.getMonth() + k, 1), o = `${m.getFullYear()}/${m.getMonth() + 1}月`;
    if (k || t.startsWith(o) || days(D.add(td, 7), parseDue(o).to) >= 7) l.push(o);   // 這個月剩沒幾天、已經排不到就不列
  }
  return l;
}
function duePick(box, get, set) {
  let range = false;
  const draw = () => {
    const t = get() || '', m = t.match(/^(\d{4}\/\d{1,2}月)(上旬|中旬|下旬)?$/), td = D.today(), rg = t.match(/^(\d{4})\/(\d\d)\/(\d\d)(?:–(\d{4})\/(\d\d)\/(\d\d)| 起)?$/);
    const w = parseDue(t), d1 = rg?.slice(1, 4).join('-'), iso = !rg ? ['', ''] : rg[4] ? [d1, rg.slice(4).join('-')] : /起/.test(t) ? [d1, ''] : ['', d1];
    const xun = m ? ['', '上旬', '中旬', '下旬'].filter(x => !x || parseDue(m[1] + x).to >= td) : [];
    box.innerHTML = `<div class="chips">${dueOpts(t).map(o => `<button type="button" class="chip ${o === t || o === m?.[1] ? 'on' : ''}" data-o="${o}">${dueLabel(o)}</button>`).join('')}<button type="button" class="chip ${rg || range ? 'on' : ''}" data-rg>指定日期</button></div>
      ${m ? `<div class="seg" style="margin-top:10px">${xun.map(x => `<button type="button" class="${(m[2] || '') === x ? 'on' : ''}" data-xun="${x}">${x || '整月'}</button>`).join('')}</div>` : ''}
      ${range ? `<div class="two" style="margin-top:10px"><label class="lb2">最早（可不填）<input type="date" data-a value="${iso[0]}"></label><label class="lb2">最晚要收到<input type="date" data-b value="${iso[1]}"></label></div><button type="button" class="btn soft" data-use style="width:100%;margin-top:10px">用這個日期</button><p class="hint">交期會押到最晚要收到的那天，開始日自動往回推 20～30 天。</p>` : ''}
      ${w && !w.asap ? `<p class="hint">客人要：${esc(dueText(t))}</p>` : ''}${/年前/.test(t) && promo()?.cny >= td ? `<p class="hint">年前要收到，建議盡早下訂，截止日可能提前。</p>` : ''}`;
  };
  box.addEventListener('click', e => {
    const o = e.target.closest('[data-o]'), x = e.target.closest('[data-xun]'), m = (get() || '').match(/^(\d{4}\/\d{1,2}月)/);
    if (o) { range = false; const on = o.classList.contains('on'); set(on ? '' : o.dataset.o) } else if (x) set(m[1] + x.dataset.xun); else if (e.target.closest('[data-rg]')) range = !range;
    else if (e.target.closest('[data-use]')) {
      const a = $('[data-a]', box).value, b = $('[data-b]', box).value; if (!a && !b) return toast('請選客人最晚要收到的日期');
      if (a && b && b < a) return toast('最晚的日期比最早的還早，請再看一下');
      set(a && b ? D.r(a, b) : b ? D.f(b) : D.f(a) + ' 起'); range = false;
    } else return;
    draw();
  });
  ['input', 'change'].forEach(n => box.addEventListener(n, e => e.stopPropagation()));
  draw(); return draw;
}
function stockText(v, l) {
  const ds = [...new Set(l.map(i => i.due || v.due || ''))], one = ds.length === 1 ? ds[0] : '';
  return `查庫存 共 ${l.length} 項${one ? `\n希望交期：${dueText(one)}` : ''}${area(v) ? `\n配送地區：${area(v)}` : ''}\n\n` +
    l.map((i, n) => `${n + 1}. ${fullName(i).replace(/\n/g, '\n   ')}\n   數量：${i.qty || 1}${(l => l ? `\n   ${Chase.leadT(l)}` : '')(Chase.leadOf(i))}${!one && (i.due || v.due) ? `\n   希望交期：${dueText(i.due || v.due)}` : ''}`).join('\n') + (g => g ? `\n\n贈品（也要查有沒有現貨）：\n${g}` : '')(l.length === v.items.length ? giftText(v, by(v, 'buy')) : '');
}
function stock(v) {
  let sel = new Set(v.items.map(i => i.uid));
  const el = open('full', `<header><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>查庫存與交期</h1></div></header><main class="wrap">
    <section class="card"><h2>客人想要的交期</h2><input id="sd" value="${esc(v.due)}" placeholder="點下面選，或自己輸入" aria-label="客人想要的交期" autocomplete="off"><div id="sp"></div><button class="btn soft" id="ap" style="width:100%;margin-top:14px"></button></section>
    <div id="sum"></div><section id="sl"></section></main><div class="bar"><div class="wrap"><button class="btn main grow" data-copy></button></div></div>`, null, () => draw());
  let due = v.due || '';
  const setDue = t => { due = t; $('#sd', el).value = t; btn() };
  const dp = duePick($('#sp', el), () => due, setDue);
  $('#sd', el).oninput = e => { due = e.target.value; dp(); btn() };
  const picked = () => v.items.filter(i => sel.has(i.uid));
  const btn = () => { const n = picked().length; $('#ap', el).textContent = n === v.items.length ? `套用到全部 ${n} 項` : `套用到勾選的 ${n} 項`; $('#ap', el).disabled = !n; $('[data-copy]', el).textContent = `複製查庫存（${n} 項）`; $('[data-copy]', el).disabled = !n };
  const draw = () => {
    v.items.forEach(i => i.sched = judge(i, v));
    const c = {}; v.items.forEach(i => c[i.sched.s] = (c[i.sched.s] || 0) + 1);
    const all = sel.size === v.items.length, far = S.rules?.['三十天地區']?.[v.city], isle = S.rules?.['離島']?.includes(v.city);
    $('#sum', el).innerHTML = `<div class="ghead"><label class="sw"><input type="checkbox" id="all" ${all ? 'checked' : ''}>全選</label><div class="tags" style="margin:0">${Object.keys(VS).filter(k => c[k]).map(k => `<span class="tag ${VS[k][0]}">${VS[k][1]} ${c[k]}</span>`).join('')}</div></div>${far ? `<p class="hint">${esc(far)}，交期用 30 天算。</p>` : isle ? '<p class="hint">離島配送要另外確認車班與交期。</p>' : ''}`;
    $('#sl', el).innerHTML = v.items.map(i => {
      const t = thumb(i), x = cur(i), s = i.sched;
      return `<div class="card st" data-u="${i.uid}"><label class="sh"><input type="checkbox" data-ck ${sel.has(i.uid) ? 'checked' : ''} aria-label="勾選">${t ? `<img ${t} alt="">` : ''}<span><b>${esc(x?.name || i.name)}</b><small>${esc([x?.dims || i.size, (i.qty || 1) + ' 件', skuOf(i) && '編號 ' + skuOf(i)].filter(Boolean).join('・'))}</small></span></label>
      ${optSeg(i)}<div class="seg" data-st>${[['yes', '現貨'], ['no', '預購']].map(([a, b]) => `<button class="${(i.stock || 'yes') === a ? 'on' : ''}" data-a="${a}" aria-pressed="${(i.stock || 'yes') === a}">${b}</button>`).join('')}</div>
      ${i.stock === 'no' && !ruleOf(i)['沒貨不可賣'] ? `<div class="time" style="margin-top:8px"><span>何時有貨</span><input type="date" data-eta value="${esc(i.eta)}" aria-label="何時有貨"></div>` : ''}
      <div class="vd ${s.s}"><b>${s.text ? '交期 ' + s.text : ''}</b><span>${esc(s.m)}</span></div><p class="hint">${esc(ruleText(i, v))}</p>${(l => l ? `<p class="hint pm">${esc(Chase.leadT(l))}</p>` : '')(Chase.leadOf(i))}
      <div class="ops">${(s.s === 'bad' || s.s === 'warn') && s.text ? `<button class="sm hot" data-move>改用 ${s.text.slice(5, 10)} 起的交期</button>` : ''}<button class="sm" data-due>${i.due && i.due !== v.due ? '這項：' + esc(i.due.length > 12 ? '另外排' : i.due) : '單獨改交期'}</button><button class="sm" data-cp>複製</button></div></div>`;
    }).join('');
    btn();
  };
  const row = e => v.items.find(i => i.uid === e.target.closest('[data-u]')?.dataset.u);
  el.addEventListener('change', e => {
    if (e.target.id === 'all') { sel = new Set(e.target.checked ? v.items.map(i => i.uid) : []); return draw() }
    const i = row(e); if (!i) return;
    if ('ck' in e.target.dataset) { e.target.checked ? sel.add(i.uid) : sel.delete(i.uid); $('#all', el).checked = sel.size === v.items.length; btn() }
    if ('eta' in e.target.dataset) { i.eta = e.target.value; touch(v); const s = i.sched, b = e.target.closest('.st').querySelector('.vd'); b.className = 'vd ' + s.s; b.innerHTML = `<b>${s.text ? '交期 ' + s.text : ''}</b><span>${esc(s.m)}</span>` }   // 只更新這一格，選日期的視窗才不會被關掉
  });
  el.addEventListener('focusout', e => { if ('eta' in e.target.dataset) setTimeout(draw, 250) });   // 等按到的那一下先生效再重畫
  el.addEventListener('click', e => {
    const h = s => e.target.closest(s);
    if (h('[data-back]')) return close();
    if (h('[data-copy]')) return copy(stockText(v, picked()), `已複製 ${picked().length} 項，可以貼到公司電腦查`);
    if (h('#ap')) { const l = picked(), all = l.length === v.items.length; if (all) { v.due = due; l.forEach(i => delete i.due) } else l.forEach(i => i.due = due); touch(v); draw(); return toast(due ? `已套用「${due}」` : '已清掉交期') }
    const i = row(e); if (!i) return;
    if (h('[data-cp]')) return copy(fullName(i), '已複製品名');
    if (h('[data-opt] button')) { const a = h('[data-a]').dataset.a; i.opt = i.opt === a ? '' : a; if (i.stock) { i.stock = i.eta = ''; toast('換了單雙邊，庫存要重新確認') } }
    else if (h('[data-st] button')) { const a = h('[data-a]').dataset.a; i.stock = a; i.stockAt = D.today(); if (a === 'no' && !i.eta) i.eta = Chase.leadOf(i)?.eta || '' }
    else if (h('[data-move]')) { i.due = D.r(i.sched.from, i.sched.to); toast('這項的交期已往後調') }
    else if (h('[data-due]')) return sheet('這項的交期', `<p style="margin-bottom:10px">${esc(i.name)}</p><div id="ip"></div>`, `<button class="btn line" data-same>跟整筆一樣</button><button class="btn main grow" data-x>完成</button>`, s => { duePick($('#ip', s), () => i.due || v.due, t => { i.due = t; touch(v) }); $('[data-same]', s).onclick = () => { delete i.due; touch(v); close() } });
    else return;
    touch(v); draw();
  });
  draw();
}

/* ── 啟動：必須先通過登入閘門，登入後才載入商品資料與功能 ── */
async function boot() {
  const authed = await window.Cloud.gate();
  if (!authed) return;
  $('#app').innerHTML = '<p class="empty">登入成功，正在載入圖庫…</p>';
  try {
    catalog(await window.Cloud.loadCatalog());
  } catch (e) {
    $('#app').innerHTML = `<div class="login"><div class="login-card" style="text-align:center"><h1>圖庫沒有載到</h1><p class="login-sub">${esc(e?.message || '請確認網路正常，再試一次。')}</p><button class="btn main" id="again" style="width:100%">再試一次</button></div></div>`;
    return $('#again').onclick = boot;
  }
  const back = Place.back; Object.assign(S.visits, dirty); const cur0 = store.get('cur', null); home(); store.set('cur', cur0); connect(); back();
  window.Cloud.promptNameIfEmpty();
}
try { history.replaceState(null, '') } catch { } boot();
