'use strict';
/* 產品目錄＋傳給客人。目錄：總覽（一頁最多 6 件，只放原價）→ 每件的完整頁 → 當期活動。
   品名、尺寸、商品圖、PDF 沿用 quote.js 的工具（window.QB）。比 quote.js 晚、比 app.js 早載入。 */
window.Catalog = (() => {
  const { words, size, dimT, photo, pen, isoft, C } = window.QB, W = 1080, M = 44, IN = W - M * 2, PER = 6;
  const ORDER = ['沙發', '單人椅', '腳凳・板凳', '茶几', '邊几', '電視櫃', '餐桌', '餐椅', '中島椅・吧台椅', '餐邊櫃', '展示・層架', '床架', '床墊', '床頭櫃', '斗櫃', '化妝桌', '化妝凳', '書桌', '鞋櫃', '抱枕', '枕頭', '寢具', '燈飾'];
  const rank = i => { const n = ORDER.indexOf(i.type); return n < 0 ? 99 : n };

  function price(i, l) {   // 只放原價；沒選單雙邊就兩個都列
    const o = optsOf(i), u = unit(i, l), big = o.length && !i.opt ? o.map(([a, b]) => [a.slice(0, 2), b]) : [['', $$$(u.list)]];
    const note = u.tag === '優惠價' ? `早鳥優惠價 ${$$$(u.price)}${u.fold ? '' : '，不參加滿額折扣'}` : /買 1 送 1/.test(u.tag) ? '本檔買 1 送 1' : u.fold ? '' : '不參加滿額折扣';
    return { big, note, miss: !o.length && !u.list };
  }

  const live = () => promo()?.show >= D.today();   // 客人看得到的截止日還沒過

  function foot(k, y, no) {
    const { T, rule } = k; rule(M + 6, y, IN - 12, '#ddd0c3'); y += 24;
    T(window.partnerSign ? window.partnerSign() : '新莊旗艦店・門市專員', M + 6, y, 25, C.sub); T('MR. LIVING 居家先生' + no, W - M - 6, y, 25, C.sub, { a: 'right' }); return y + 60;
  }

  function sheetOf(L, all, pics, who, at, H) {   // H 有給就真的畫，沒有就量高度
    const cv = document.createElement('canvas'); cv.width = H ? W : 8; cv.height = H || 8;
    const g = cv.getContext('2d'), k = pen(g), { T, fit, para, box, shot, cover, wide } = k;
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H || 8); let y = 52;
    const d = new Date(); T('產品目錄', M, y, 62); T(`${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}　共 ${all.length} 件　單位 cm`, M, y + 84, 26, C.mute);
    if (who) {
      const z = 38, w = Math.min(460, Math.max(wide(who, z), 150) + 60), x = W - M - w; box(x, y - 2, w, 112, 12, '', 'rgba(66,46,33,.32)');
      T('為您整理', x + w / 2, y + 14, 23, C.mute, { a: 'center' }); fit(who, x + w / 2, y + 50, z, w - 36, C.ink, { a: 'center' });
    }
    y += 146;
    const text = (i, x, yy, tw, big) => {
      const w = words(i), z = size(i), p = price(i, all), s = [w.s, w.z, i.opt].filter(Boolean).join('・');
      T(i.type.replace(/・.*/, ''), x, yy, 23, C.mute); if (at.get(i)) T(`詳細在第 ${at.get(i)} 頁`, x + tw, yy, 23, C.mute, { a: 'right' });
      yy += 34; yy = para(w.t, x, yy, big ? 38 : 32, tw, C.ink, 1.32, { b: 1 }) + 4;
      if (s) yy = para(s, x, yy, 27, tw, C.sub, 1.45);
      for (const t of [dimT(z), z.x]) if (t) { fit(t, x, yy + 6, 27, tw, C.sub); yy += 39 }   // 尺寸不拆行，太長就縮小
      yy += 10;
      for (const [a, b] of p.big) {
        const aw = a ? wide(a, 26) + 12 : 0; if (a) T(a, x, yy + 12, 26, C.sub);
        T(p.miss ? '價格另外問' : b, x + aw, yy, big ? 44 : 40, C.ink, { b: 1 }); yy += big ? 54 : 50;
      }
      if (p.note) { fit(p.note, x, yy + 2, 24, tw, C.red); yy += 34 }
      return yy;
    };
    const tall = f => { g.save(); g.globalAlpha = 0; const h = f(); g.restore(); return h };
    const rows = [...L];
    if (rows.length % 2) {   // 單數：第一件放大
      const i = rows.shift(), p = pics.get(i), w0 = 540, tx = M + 28 + w0 + 30, tw = W - M - 28 - tx, th = tall(() => text(i, tx, 0, tw, 1)), h = Math.max(th + 60, 400);
      box(M, y, IN, h, 26, C.card, C.line);
      if (isoft(p)) cover(p, M + 28, y + 28, w0, h - 56, 16); else shot(p, M + 28, y + 28, w0, h - 56, size(i).l, 27);
      text(i, tx, y + (h - th) / 2, tw, 1); y += h + 18;
    }
    const cw = (IN - 18) / 2, ih = 280;
    for (let r = 0; r < rows.length; r += 2) {
      const two = rows.slice(r, r + 2), h = 26 + ih + 20 + Math.max(...two.map(i => tall(() => text(i, 0, 0, cw - 56)))) + 24;
      two.forEach((i, m) => {
        const x = M + m * (cw + 18), p = pics.get(i); box(x, y, cw, h, 26, C.card, C.line);
        if (isoft(p)) cover(p, x + .75, y + .75, cw - 1.5, ih + 26, [25, 25, 0, 0]); else shot(p, x + 26, y + 26, cw - 52, ih, size(i).l, 26);
        text(i, x + 28, y + 26 + ih + 20, cw - 56);
      });
      y += h + 18;
    }
    y += 12; T('標示的是原價；每件的規格在後面' + (live() ? '，優惠活動在最後一頁。' : '。'), M + 6, y, 26, C.ink, { b: 1 }); y += 40;
    T('尺寸為人工丈量，約有 3% 誤差；顏色以門市實品為準。', M + 6, y, 24, C.sub); y += 50;
    y = foot(k, y, '');
    return H ? free(cv) : Math.ceil(y);
  }

  /* 每件的完整頁：有好幾種尺寸才放全尺寸價格圖，規格圖每件都放；同一張圖只放一次 */
  const tail = c => c.name.split(' ').pop(), load = u => new Promise((ok, no) => { const q = new Image(); q.onload = () => ok(q); q.onerror = no; q.src = u });
  function pagesOf(all) {
    const o = [], add = (id, i) => { const p = o.find(x => x.id === id); p ? p.l.push(i) : o.push({ id, l: [i] }) };
    for (const i of all) {
      const c = cur(i); if (!c) continue;
      const im = (c.pimg || [])[0], sp = c.p.items.find(x => x.kind === '規格'), z = im ? new Set(c.p.items.filter(x => x.kind === '尺寸' && !x.stop && x.pimg?.includes(im)).map(tail)).size : 0;
      if (im && (z > 1 || !sp)) c.pimg.forEach(x => add(x, i)); if (sp) add(sp.id, i);
    }
    return o;
  }
  async function detail(p, all, pics, bare) {   // 上面一條：客人看的那一款；下面：圖庫定版的圖
    const m = await load(await pic(p.id, 1)), ph = Math.round(W * m.naturalHeight / m.naturalWidth), R = 148, top = 26 + p.l.length * (R + 14) + 6;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = top + ph + 54;
    const g = cv.getContext('2d'), { T, fit, box, cover, wide } = pen(g); g.fillStyle = C.bg; g.fillRect(0, 0, W, cv.height); g.imageSmoothingQuality = 'high';
    p.l.forEach((i, n) => {
      const y = 26 + n * (R + 14), w = words(i), z = size(i), q = pics.get(i), pr = price(i, all), x = M + 238; box(M, y, IN, R, 22, C.card, C.line);
      if (isoft(q)) cover(q, M + 18, y + 16, 196, R - 32, 12);
      else if (q) { const k = Math.min(196 / q.w, (R - 32) / q.h); g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(q.m, q.x, q.y, q.w, q.h, M + 18 + (196 - q.w * k) / 2, y + (R - q.h * k) / 2, q.w * k, q.h * k); g.restore() }
      const s = bare ? [''] : pr.miss ? ['價格另外問'] : pr.big.map(([a, b]) => (a ? a + ' ' : '') + b), sz = s.length > 1 ? 30 : 40, pw = Math.max(...s.map(t => wide(t, sz, 1))), tw = IN - 238 - 50 - pw;
      T('您看的這款', x, y + 18, 21, C.mute); fit(w.t, x, y + 45, 31, tw, C.ink, { b: 1 }); fit([[w.s, w.z, i.opt].filter(Boolean).join('・'), dimT(z)].filter(Boolean).join('　'), x, y + 94, 24, tw, C.sub);
      s.forEach((t, a) => T(t, W - M - 28, y + R / 2 - s.length * (sz + 8) / 2 + a * (sz + 8) + 2, sz, C.ink, { a: 'right', b: 1 }));
    });
    g.drawImage(m, 0, top, W, ph); T(`第 ${p.no} 頁`, W / 2, top + ph + 10, 23, C.mute, { a: 'center' }); return free(cv);
  }

  async function last() {   // 活動圖＋怎麼找我；過了客人看得到的截止日就不放活動圖
    const a = live() &&Object.values(S.item).find(i => i.p.type === '活動');
    const m = a ? await pic(a.id, 1).then(u => new Promise((ok, no) => { const q = new Image(); q.onload = () => ok(q); q.onerror = no; q.src = u })) : null;
    const ph = m ? Math.round(W * m.naturalHeight / m.naturalWidth) : 0, H = ph + 40 + 244 + 34 + 86;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), k = pen(g), { T, box, para } = k;
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H); if (m) { g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, W, ph) }
    const y = ph + 40, cw = (IN - 18) / 2;
    [['LINE 線上下單', '確認款式尺寸沒問題，可以在 LINE 聯繫我，為您查看貨況，線上開立訂單付款，免多跑一趟唷！'], ['再來門市體驗', '可先傳訊息詢問我是否上班，方便接續幫您服務，不用重新溝通需求唷！']].forEach(([t, b], c) => {
      const x = M + c * (cw + 18); box(x, y, cw, 244, 26, C.card, C.line); T(t, x + 30, y + 32, 34, C.ink, { b: 1 }); para(b, x + 30, y + 90, 27, cw - 60, C.sub, 1.5);
    });
    foot(k, y + 244 + 34, ''); return free(cv);
  }

  const free = cv => { const u = cv.toDataURL('image/jpeg', .9); cv.width = cv.height = 0; return u };   // 手機的畫布記憶體有限，用完就放掉
  async function draw(items, who, step = () => { }) {   // step(第幾頁, 共幾頁)：丟錯誤就中斷   // 頁碼不印：後面還會接完整尺寸、規格頁
    const all = items.map((i, n) => [i, n]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
    const pics = new Map(await Promise.all(all.map(async i => [i, await photo(i).catch(() => null)])));
    const c = Math.ceil(all.length / PER), P = []; let s = 0;
    for (let n = 0; n < c; n++) { const take = Math.ceil((all.length - s) / (c - n)); P.push(all.slice(s, s + take)); s += take }
    const G = pagesOf(all), at = new Map(); let no = P.length; for (const p of G) { p.no = ++no; p.l.forEach(i => at.has(i) || at.set(i, no)) }
    const N = P.length + G.length + 1, out = [], next = async u => { out.push(u); step(out.length, N); await new Promise(ok => setTimeout(ok)) };   // 每頁讓一下，畫面才不會卡
    await Promise.all([Ink.oldFont()]); step(0, N);
    for (const l of P) await next(sheetOf(l, all, pics, who, at, sheetOf(l, all, pics, who, at)));
    for (const p of G) await next(await detail(p, all, pics));
    await next(await last()); return out;
  }
  return { draw, price, pagesOf, detail };
})();

/* ── 傳給客人：LINE 名稱 → 產品目錄 PDF → 參考報價 → 訊息，照順序貼到 CAAC ── */
window.Send = (() => {
  const mem = new Map(), KIND = [['cat', '產品目錄'], ['quote', '參考報價'], ['both', '兩個都傳']], ADD = [['pic', '1 想看擺放'], ['home', '2 跟家人討論']];
  const state = v => { if (!mem.has(v.id)) mem.set(v.id, { kind: by(v, 'buy').length ? 'quote' : 'cat', add: [], done: new Set(), cut: new Set(), txt: null, out: null, sig: '' }); return mem.get(v.id) };
  const L = (v, s) => v.items.filter(i => !s.cut.has(i.uid));
  const sold = v => v.buy === 'yes';
  function star(v) { const y = Chase.fill(v, Chase.tpl('star')), x = sold(v) ? y : y.replace(/^另外，?/, ''); return gap(v) === 0 ? x : x.replace('我今天服務', '我的服務') }   // 還沒買的單獨傳，不寫「另外」；隔天才傳不寫「今天」
  function talk(v, s) {   // 朕彰的原句。隔天才傳就不寫「今日」「今天」
    if (s.kind === 'thx') return Chase.fill(v, Chase.tpl(s.web ? 'thxWeb' : 'thx').replaceAll('〔今日〕', gap(v) === 0 ? '今日' : ''));
    const on = promo()?.show >= D.today(), td = gap(v) === 0, l = L(v, s), hot = l.filter(i => i.mark === 'buy' || i.mark === 'love'), nm = wareT(s.kind === 'quote' && hot.length ? hot : l);
    const what = nm + { cat: '尺寸規格', quote: '參考報價', both: '尺寸規格、參考報價' }[s.kind] + (on ? '跟本檔活動' : '');
    const F = { 今日: td ? '今日' : '', 今天或您: td ? '今天' : '您', 整理內容: what, 結尾語: s.add.includes('home') ? '方便您跟家人一起看～' : '給您參考～' };
    const x = Chase.fill(v, Chase.tpl('hello').replace(/〔(今日|今天或您|整理內容|結尾語)〕/g, (m, k) => F[k]));
    if (!s.add.includes('pic')) return x;
    const n = x.indexOf('\n\n'), pic = '\n' + Chase.fill(v, Chase.tpl('helloPic'));   // 加在第一段後面
    return n < 0 ? x + pic : x.slice(0, n) + pic + x.slice(n);
  }
  const forget = () => mem.forEach(x => { x.txt = x.stx = null });   // 公版改了，訊息重新帶
  const did = (v, k) => { if (v?.id && mem.has(v.id)) mem.get(v.id).done.add(k) };

  const ver = () => ['hello', 'helloPic', 'thx', 'thxWeb', 'star'].map(k => Chase.tpl(k)).join('|');   // 現在的公版；跟存的時候不同，就不放回舊訊息
  const pack = v => { const s = mem.get(v?.id); return s && { kind: s.kind, add: s.add, txt: s.txt, stx: s.stx, ver: ver(), web: s.web, was: s.was, ask: s.ask, pick: !!s.pick, done: [...s.done], cut: [...s.cut] } };   // 頁面重開也接得回來
  const unpack = (v, o) => { if (!mem.has(v.id)) mem.set(v.id, { ...o, ...(o.ver === ver() ? {} : { txt: null, stx: null }), done: new Set(o.done), cut: new Set(o.cut), out: null, sig: '', rest: o.done.includes('pdf') }) };

  function openPage(v) {
    const s = state(v); let dl = null, turn = 0, busy = '', wait;
    if (sold(v) !== !!s.was) { s.was = sold(v); s.stx = null; s.done.delete('talk'); s.done.delete('star'); if (s.was) s.kind = 'thx'; else if (s.kind === 'thx') s.kind = by(v, 'buy').length ? 'quote' : 'cat'; s.txt = null }   // 買了就換成購買感謝
    if (s.kind === 'thx' && !s.done.has('talk')) v.items.forEach(i => i.sched = judge(i, v)); s.txt ??= talk(v, s); s.stx ??= star(v); mem.forEach((x, k) => { if (k !== v.id) { x.out = null; x.sig = '' } });   // 只留這位客人的目錄圖
    const el = open('full', `<header><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>傳給客人</h1></div></header><main class="wrap snd"></main>`, null, () => draw());
    Place.mark('s', v); const main = $('main', el), thx = () => s.kind === 'thx', cat = () => s.kind === 'cat' || s.kind === 'both', rep = () => s.kind === 'quote' || s.kind === 'both', ask = () => s.ask || sold(v) && !v.starAt || s.done.has('star'), who = () => (v.line || '').trim();
    dl = window.WebDL || null;
    const steps = () => ['line', cat() && 'pdf', rep() && 'quote', 'talk', ask() && 'star'].filter(Boolean);
    const marks = () => { const n = steps().find(k => !s.done.has(k)); steps().forEach(k => { const c = $('#s-' + k, el); c?.classList.toggle('ok', s.done.has(k)); c?.classList.toggle('next', k === n); const b = c && $('.top .btn', c); if (b) b.className = `btn ${k === n ? 'main' : 'soft'}` }); $('[data-all]', el).className = `btn ${n ? 'soft' : 'main'}` };
    const grow = () => $$('#sm,#sr', el).forEach(t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px' });
    const top = (t, d, b) => `<div class="top"><div><h2>${t}</h2>${d ? `<p class="hint">${d}</p>` : ''}</div>${b}</div>`;
    function draw() {
      s.txt ??= talk(v, s); s.stx ??= star(v); const y = el.scrollTop, l = L(v, s), miss = l.filter(i => Catalog.price(i, l).miss);
      main.innerHTML = `<div class="seg" data-kind style="margin-bottom:12px">${[...(sold(v) ? [['thx', '購買感謝']] : []), ...KIND].map(([a, b]) => `<button data-a="${a}" class="${s.kind === a ? 'on' : ''}" aria-pressed="${s.kind === a}">${b}</button>`).join('')}</div>
      <section class="card" id="s-line">${top('LINE 名稱', '貼到 CAAC 搜尋欄找客人', '<button class="btn" data-line>複製</button>')}<input id="sl" value="${esc(v.line)}" aria-label="LINE 名稱" placeholder="還沒填 LINE 名稱" autocomplete="off" autocapitalize="off" enterkeyhint="done"></section>
      ${cat() ? `<section class="card" id="s-pdf">${top('產品目錄 PDF', '<span data-st></span>', '<button class="btn" data-pdf disabled>下載</button>')}<div class="strip" data-strip hidden></div>${v.items.length > 1 ? `<details${s.pick ? ' open' : ''}><summary>挑品項（放 ${l.length} 件${s.cut.size && l.length < v.items.length ? `，拿掉 ${v.items.length - l.length} 件` : ''}）</summary><div class="chips">${v.items.map(i => { const w = QB.words(i), off = s.cut.has(i.uid); return `<button class="chip${off ? ' off' : ' on'}" data-cut="${i.uid}" aria-pressed="${!off}">${esc([w.t, w.s].filter(Boolean).join(' '))}</button>` }).join('')}</div></details>` : ''}${miss.length ? `<p class="hint warn">${miss.length} 項沒填價格，目錄會寫「價格另外問」。</p>` : ''}</section>` : ''}
      ${rep() ? `<section class="card" id="s-quote">${top('參考報價', by(v, 'buy', 'love').length ? '打開後一張一張複製' : '先把品項標「確定要」或「很喜歡」', `<button class="btn" data-quote ${by(v, 'buy', 'love').length ? '' : 'disabled'}>打開</button>`)}</section>` : ''}
      <section class="card" id="s-talk">${top(thx() ? '購買感謝' : '訊息', '', '<button class="btn" data-talk>複製</button>')}${thx() ? `<div class="seg" data-web style="margin-top:12px">${[['', '門市購買'], ['1', '線上付款']].map(([a, b]) => `<button data-a="${a}" class="${!!a === !!s.web ? 'on' : ''}" aria-pressed="${!!a === !!s.web}">${b}</button>`).join('')}</div>${heed().map(t => `<p class="hint warn" style="margin:10px 0 0">${t}</p>`).join('')}` : `<div class="chips">${ADD.map(([a, b]) => `<button class="chip${s.add.includes(a) ? ' on' : ''}" data-add="${a}" aria-pressed="${s.add.includes(a)}">${b}</button>`).join('')}</div>`}<textarea id="sm" aria-label="訊息內容">${esc(s.txt)}</textarea><p class="hint" style="margin:8px 0 0">在這裡改字，只影響這一次。<button class="lk" data-tpl>改公版</button></p></section>
      ${ask() ? `<section class="card" id="s-star">${top('五星好評邀請', thx() ? '感謝傳完，再傳這則' : '', '<button class="btn" data-sr>複製</button>')}<textarea id="sr" aria-label="好評邀請內容">${esc(s.stx)}</textarea><p class="hint" style="margin:8px 0 0"><button class="lk" data-tpl="star">改公版</button></p></section>` : v.starAt ? `<p class="hint" style="margin:0 0 12px;text-align:center">${D.md(v.starAt)} 邀過好評了。<button class="lk" data-ask>再傳一次</button></p>` : '<button class="btn line" data-ask style="width:100%;margin-bottom:12px">＋ 好評邀請</button>'}
      <button class="btn soft" data-all style="width:100%">全部傳完，標記已傳</button>`;
      marks(); grow(); show(); el.scrollTop = y; if (cat()) build();
    }
    function heed() {   // 購買感謝要先注意的事
      const l = picks(v), by = batches(v).gs.map(g => g.by), o = [];
      if (s.web) o.push('確認收到款項再傳。'); if (l.some(i => !i.stock)) o.push('還有品項沒查庫存，交期先照現貨算，查完再傳比較準。');
      if (by.some(x => x !== 'truck')) o.push(by.every(x => x !== 'truck') ? '這筆是宅配或自取，物流致電那段記得刪掉。' : '有一批是宅配或自取，物流致電那段只適用其他批。'); return o;
    }
    function show() {   // 目錄的狀態：畫到第幾頁、幾頁、縮圖
      const t = $('[data-st]', el), b = $('[data-pdf]', el), p = $('[data-strip]', el); if (!t) return; const o = !busy && s.out;
      t.innerHTML = busy === 'bad' ? '目錄沒有做好。<button class="tx" data-re>再試一次</button>' : busy ? esc(busy) : o ? `共 ${o.length} 頁，下載後到 CAAC 按迴紋針附上` : s.rest ? '已經下載過。<button class="tx" data-re>再做一次</button>' : L(v, s).length ? '' : '至少留一件'; b.disabled = !o; p.hidden = !o;
      if (o && p.dataset.sig !== s.sig) { p.dataset.sig = s.sig; p.innerHTML = o.map((u, n) => `<button data-n="${n}" aria-label="複製第 ${n + 1} 頁"><img src="${u}" alt="第 ${n + 1} 頁" decoding="async"></button>`).join('') }
      if (o && !$('[data-tip]', el)) p.insertAdjacentHTML('afterend', '<p class="hint" data-tip>只傳單張的話，點上面的圖就能複製。</p>'); if (!o) $('[data-tip]', el)?.remove();
    }
    async function build() {
      if (s.rest) return show();   // 下載過的目錄，回來不用再等它重畫
      const l = L(v, s), sig = JSON.stringify([who(), Ink.fam(), D.today(), promo()?.show, l.map(i => [i.uid, i.id, i.name, i.opt, i.pay, i.size, i.color])]);
      if (!l.length) { turn++; busy = ''; s.out = null; s.sig = ''; return show() } if (sig === s.sig && s.out) { if (busy) { turn++; busy = ''; show() } return } if (sig === build.now && busy && busy !== 'bad') return;
      const me = ++turn; build.now = sig; busy = '目錄整理中…'; show();
      try {
        const out = await Catalog.draw(l, who(), (n, N) => { if (me !== turn || !el.isConnected) throw 'stop'; busy = `目錄整理中 ${n}／${N}`; show() });
        if (me !== turn) return; if (s.sig) s.done.delete('pdf'); s.out = out; s.sig = sig; busy = ''; show(); marks();
      } catch (e) { if (e === 'stop' || me !== turn) return; console.error(e); busy = 'bad'; show() }
    }
    const say = () => { s.txt = talk(v, s); s.done.delete('talk'); const t = $('#sm', el); if (t) t.value = s.txt };
    el.addEventListener('input', e => {
      if (e.target.id === 'sm') { s.txt = e.target.value; grow() } if (e.target.id === 'sr') { s.stx = e.target.value; grow() }
      if (e.target.id === 'sl') { v.line = e.target.value; s.rest = 0; touch(v); s.done.delete('line'); marks(); clearTimeout(wait); wait = setTimeout(() => cat() && el.isConnected && build(), 900) }
    });
    el.addEventListener('click', async e => {
      const h = q => e.target.closest(q); let b; if (h('[data-back]')) return close();
      if (b = h('[data-kind] button')) { s.kind = b.dataset.a; say(); return draw() }
      if (b = h('[data-web] button')) { s.web = b.dataset.a; say(); return draw() } if (h('[data-ask]')) { s.ask = 1; s.done.delete('star'); draw(); return $('#s-star', el).scrollIntoView({ block: 'center' }) }
      if (h('[data-sr]')) { if (await copy(s.stx, '已複製，到 CAAC 貼上')) { s.done.add('star'); if (!v.starAt) { v.starAt = D.today(); touch(v) } marks() } return }
      if (b = h('[data-add]')) { const a = b.dataset.add; s.add = s.add.includes(a) ? s.add.filter(x => x !== a) : [...s.add, a]; say(); return draw() }
      if (b = h('[data-cut]')) { const u = b.dataset.cut; s.rest = 0; s.cut.has(u) ? s.cut.delete(u) : s.cut.add(u); say(); return draw() }
      if (h('[data-line]')) { if (!who()) return $('#sl', el).focus(); if (await copy(who(), '已複製，到 CAAC 搜尋客人')) { s.done.add('line'); marks() } return }
      if (h('[data-talk]')) { if (await copy(s.txt, '已複製，到 CAAC 貼上')) { s.done.add('talk'); marks() } return }
      if (b = h('[data-tpl]')) return Chase.editHello(b.dataset.tpl || (thx() ? s.web ? 'thxWeb' : 'thx' : '')); if (h('[data-quote]')) return quote(v); if (h('[data-re]')) { busy = ''; build.now = ''; s.rest = 0; return build() }
      if (b = h('[data-n]')) return copyImg({ name: '產品目錄', file: s.out[+b.dataset.n] });
      if (h('[data-pdf]')) {
        const no = () => toast('這裡存不了 PDF，先點小圖一張一張複製'); if (!dl) return no(); const nm = who().replace(/[\\/:*?"<>|.]+/g, ' ').trim();
        try { await Place.save(dl, { filename: `產品目錄${nm ? '_' + nm : ''}.pdf`, data: QB.pdf(s.out, await Promise.all(s.out.map(dims))) }); s.done.add('pdf'); marks(); toast('已下載，到 CAAC 按迴紋針附上') } catch (x) { if (!['declined', 'rate_limited'].includes(x?.code)) no() } return;
      }
      if (h('[data-all]')) { const was = v.sent; v.sent = 'yes'; stampSent(v, was); touch(v); return close().then(() => toast('已標記傳給客人了')) }
    });
    main.addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS' && e.target.isConnected) s.pick = e.target.open }, true);
    draw();
  }
  const dims = u => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok([m.naturalWidth, m.naturalHeight]); m.onerror = no; m.src = u });
  return { forget, open: openPage, did, pack, unpack, talk, state };
})();
