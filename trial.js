'use strict';
/* ── 測試模式：跟平常一模一樣的畫面，可以從新增客戶一路練到開單，但什麼都不留下 ──
   做法：進來時把真的客戶整份收起來（keep），換一份空的；store 改成只寫在 box 裡（不碰手機）；app.js 的 sync／erase 看到 box 就不碰雲端；
   雲端這段時間送來的資料先排隊（later），關掉再處理。關掉＝丟掉 box、把真的放回來。重新整理或 App 重開，一律回到正常接待。
   例外：PASS 裡的（教學打勾、有沒有選過字體）是這支手機的設定，照樣存。 */
const Trial = window.Trial = (() => {
  const PASS = ['done', 'font'], SW = ['visits', 'customs', 'tags', 'talk', 'lead', 'promo', 'ready', 'slow', 'nodb', 'online'];
  const X = { box: null, pass: k => PASS.includes(k) }; let keep = null, wait = new Map(), saw = {}, timer, busy = false, last = '';
  /* 練習清單：做到就自動打勾 */
  const any = f => Object.values(S.visits).some(f), STEP = [
    ['v', '新增客戶', '主頁按「新增客戶」', 'flow', () => any(v => !v.tmp)],
    ['n', '寫需求、選預計交期', '兩格都要填', 'new', () => any(v => v.needs && v.due)],
    ['i', '選品，加 1 件以上', '到「選品」點圖片打勾', 'pick', () => any(v => v.items?.length)],
    ['k', '查庫存', '先確定有庫存，點現貨或預購', 'stock', () => any(v => v.items?.some(i => i.stock))],
    ['q', '順便看報價', '品項標「確定要」，再開報價圖', 'quote', () => saw.pq && any(v => v.items?.some(i => i.mark === 'buy'))],
    ['o', '開單', '填收貨資料，按「複製給開單神器」', 'order', () => saw.order],
    ['e', '結束，填 LINE 名稱', '按「結束」，填好按「完成」', 'flow', () => any(v => v.end && (v.line || '').trim())],
    ['s', '最後，傳資料給客人', '結束以後，按「傳給客人」', 'send', () => saw.ps]];
  const count = () => { STEP.forEach(([k, , , , f]) => { if (!saw[k] && f()) saw[k] = 1 }); return STEP.filter(([k]) => saw[k]).length };
  X.mark = k => { if (X.box && (k !== 's' || any(v => v.end && (v.line || '').trim()))) {   // 傳資料是最後一步，結束、填好 LINE 才算
    saw[k.length > 1 ? k : 'p' + k] = 1; tick() } };
  /* 雲端送來的資料：測試中先收著，同一種只留最新的 */
  X.later = (k, f) => { if (!X.box) return f(); wait.delete(k); wait.set(k, f) };
  const open0 = indexedDB.open, PIC = 'mrl-prop';   // 提案的照片改放另一個地方，關掉就刪
  function bar() {
    $('#trial')?.remove(); const b = document.createElement('div'); b.id = 'trial'; b.setAttribute('role', 'status');
    b.innerHTML = '<div class="wrap"><b>測試模式<small>不會記錄</small></b><button data-tl></button><button data-tx>關閉</button></div>'; document.body.append(b);
    b.onclick = e => { if (e.target.closest('[data-tx]')) ask(); else if (e.target.closest('[data-tl]')) list() };
  }
  function tick() {
    if (!X.box) return; const n = count(), b = $('#trial [data-tl]'), t = `清單 ${n}／${STEP.length}`; if (b && b.textContent !== t) b.textContent = t;
    if (n === STEP.length && !saw.all) { saw.all = 1; Help.tick('trial'); toast('整個流程都練完了，已打勾') }
  }
  const rows = () => STEP.map(([k, a, b, g], n) => `<button data-g="${g}" class="${saw[k] ? 'ok' : ''}"><i>${saw[k] ? ic.ok : n + 1}</i><span><b>${a}</b><small>${b}</small></span><em>看教學 ›</em></button>`).join('');
  function list() {
    if ($('.tlist')) return; const n = count();
    sheet('練習清單', `<p class="hint" style="margin:0 0 6px">${n === STEP.length ? '全部練完了。可以再練一次，或按上面的「關閉」。' : '跟平常接待一樣操作，做到就會自動打勾。'}</p><div class="menu tlist"><section>${rows()}</section></div>`, `<button class="btn main grow" data-go1>${n ? '繼續練習' : '開始，新增一位客人'}</button>`, el => el.addEventListener('click', async e => {
      const g = e.target.closest('[data-g]'); if (g) { await close(); return Help.open(g.dataset.g) }
      if (e.target.closest('[data-go1]')) { await close(); if (!n && !layers.length) newVisit() }
    }));
  }
  async function start() {
    if (X.box) return list(); if (busy) return;
    if (!S.cat || !(S.ready || S.nodb || S.slow)) return toast('資料還在讀取，請等幾秒再開');
    busy = true;
    try {
      await closeTo(0);
      for (let n = 0; syncing && n < 200; n++) await new Promise(ok => setTimeout(ok, 100));   // 正在存的客人先存完
      if (syncing) return toast('剛剛的客人還在儲存，請等一下再開');
      if (!store.set('dirty', dirty) || !store.set('customs', queue)) return toast('有客人資料還沒存好，請等右上角顯示「已儲存」再開');
      Place.keep(); store.set('at', null); store.set('cur', null); clearTimeout(touch.t);
      const c = x => x == null ? x : plain(x); keep = { s: Object.fromEntries(SW.map(k => [k, S[k]])), dirty, queue, browse, find: [homeQ, homeD, fil, folds, moreSend], T: plain(T) };
      X.box = { dirty: '{}', customs: '[]', cur: 'null', at: 'null', g4at: 'null', tagsNew: 'null', talkNew: 'null', propaim: 'null' }; saw = {}; wait = new Map();
      Object.assign(S, { visits: {}, customs: [...S.customs], tags: c(S.tags), talk: c(S.talk), lead: c(S.lead), promo: c(S.promo), ready: true, slow: 0, nodb: 0, online: true });
      dirty = {}; queue = []; browse = null; homeQ = homeD = ''; fil = 'all'; folds = {}; moreSend = false;
      indexedDB.open = (n, v) => open0.call(indexedDB, n === PIC ? PIC + '-trial' : n, v);
      document.documentElement.classList.add('trial'); Chase.forget(); bar(); home(); scrollTo(0, 0); timer = setInterval(tick, 700); tick(); list();
    } finally { busy = false }
  }
  function ask() {
    if ($('.tbye')) return; const n = Object.keys(S.visits).length; if (!n) return stop();
    sheet('關閉測試模式？', `<p class="tbye">練習的 ${n} 位客人會清掉，真的客人都還在。</p>`, '<button class="btn line" data-x>繼續練習</button><button class="btn main grow" data-end>關閉，回到接待</button>', el => $('[data-end]', el).onclick = stop);
  }
  async function stop() {
    if (!X.box || busy) return; busy = true;
    try {
      await closeTo(0); clearInterval(timer); clearTimeout(touch.t);
      const modo = 'modo' in X.box; X.box = null; Object.assign(S, keep.s); ({ dirty, queue, browse } = keep); [homeQ, homeD, fil, folds, moreSend] = keep.find;
      for (const k in keep.T) { for (const j in T[k]) delete T[k][j]; Object.assign(T[k], keep.T[k]) }
      if (modo) Modo.again = 1; delete indexedDB.open; try { indexedDB.deleteDatabase(PIC + '-trial') } catch { }
      keep = null; saw = {}; const q = [...wait.values()]; wait = new Map(); Chase.forget();
      document.documentElement.classList.remove('trial'); $('#trial')?.remove(); q.forEach(f => f()); home(); scrollTo(0, 0); showSync(); sync(); toast('已關閉測試模式，回到正常接待');
    } finally { busy = false }
  }
  try { indexedDB.deleteDatabase(PIC + '-trial') } catch { }   // 上次測試到一半就關掉 App
  return Object.assign(X, { start, stop, list, STEP });
})();
