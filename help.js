/* ── 教學分三層：主頁（TOUR.home）→ 接待流程 7 步（TOUR.flow）→ 每一頁怎麼按（GUIDE，或 TOUR 裡圈真的那一頁）。目錄在 MENU，每頁右上角的「？」在 BARS ──
   每一步只選一種（朕彰 2026-12-31 定）：
   ・只框（預設）：畫面看得清楚，框起來就知道在哪。放大同一塊是重複，不要加。
   ・只放大 big: 倍數：東西太小，框起來也看不清楚（打勾、角落的小按鈕）。
   ・框＋放大鏡：放大鏡要說出框框沒有的事。lens 寫歸納的重點；zoom 只用在「一整排裡要看哪一個」。
   GUIDE：直接拿小工具的畫面當圖。改版後說明圖會跟著變。
   要加別頁的說明：在 GUIDE 加一份 { title, steps: [{ t 標題, s 說明, html 畫面（字串，或用 shoot() 拍真的那一頁）, hot 框哪裡 }] }，那一頁的標題列放 data-help="代號" 按鈕 */
window.Help = (() => {
  const GUIDE = {
    talk: { title: '怎麼用公版', steps: [
      { t: '先選你想做什麼', s: '每張卡片都寫了會用到哪些欄位，看顏色就知道是哪一類。', html: () => Chase.tkHome(), hot: '.gk:nth-of-type(2)', lens: '<small>同色＝同一類</small><span class="tf c1">客人</span><span class="tf c2">商品</span><span class="tf c3">時間</span><span class="tf c4">優惠</span>' },
      { t: '點一下，就放進句子裡', s: '傳尺寸圖用「商品」，傳報價圖用「報價商品」，圖和文字才會對得起來。', html: () => Chase.tkEdit(['price'], 'price'), hot: '.fg>div:nth-of-type(2)', lens: '<span class="tf c2">商品</span><p>看過的全部</p><span class="tf c2">報價商品</span><p>標「確定要」<br>或「很喜歡」的</p>' },
      { t: '先看客人會看到什麼', s: '有顏色的字是自動帶的，每位客人都不一樣。其他的字就是你寫的。', html: () => Chase.tkEdit(['price'], 'price'), hot: '.prv' },
      { t: '儲存一次，之後都用新的', s: '改壞了按「還原」，會回到原本的句子。只想改這一次，就在客人的訊息框改。', html: () => Chase.tkEdit(['price'], 'price'), hot: '.tkb' }
    ] },
    chase: { title: '怎麼追蹤客人', steps: [
      { t: '打開就看今天要追誰', s: '該追的客人會自己排在最上面，不用記日期。點名字進去。', html: () => shoot(() => Chase.list(), { all: { demo: cust() } }), hot: '.lst' },
      { t: '日期會自動排好', s: '最多追 4 次，日期跟著他要收貨的時間和檔期排。想換一天，按最下面的「改追蹤日」。', html: () => shoot(() => Chase.page(cust())), hot: '.kstep' },
      { t: '照順序傳：先圖，再訊息', s: '有「建議」的先傳。按了會打開那一頁，複製好再回來。', html: () => shoot(() => Chase.page(cust())), hot: '.wth button.on' },
      { t: '訊息選一種說法就好', s: '客人名稱、商品、日期都自動帶好。這裡改字只影響這一次。', html: () => shoot(() => Chase.page(cust())), hot: '[data-ks]' },
      { t: '傳完，記一筆', s: '按了就會排下一次的日期，不用自己算。', html: () => shoot(() => Chase.page(cust()), { bar: 1 }), hot: '.bar .wrap' },
      { t: '有回、沒回，都點一下', s: '有回就選結果。沒回按「未回訊息」，下次會換一種說法。', html: () => shoot(() => Chase.page(cust(1))), hot: '.next' }
    ] },
    pick: { title: '怎麼選品', steps: [
      { t: '滑分區，或直接打字找', s: '打「Ele 象牙白 256」這種幾個詞也找得到，順序不用管。', html: () => shoot(() => picker(pal()), { head: 1, cut: '.pgrid~*' }), hot: '#nav' },
      { t: '點圖片就選起來', s: '有打勾就是選到了，再點一次是取消。', html: () => prod(), hot: '.shot.on .ck', big: 2.4 },
      { t: '圖片可以放大、直接複製', s: '右上角放大給客人看。「複製圖片」到 LINE 貼上，「品名」是複製文字。', html: () => prod(), hot: '.shot.on .cps' },
      { t: '選好按「完成」', s: '點左邊的「已選幾項」可以看清單、拿掉。從主選單逛圖庫時，這裡會是「報價圖」和「查庫存」。', html: () => prod(), hot: '.bar .wrap' }
    ] },
    quote: { title: '怎麼報價', steps: [
      { t: '先標客人的意思', s: '在客戶頁，每件商品標「很喜歡」、「考慮中」或「確定要」。考慮中的不會算進去。', html: () => shoot(() => visit('demo'), { all: { demo: deal() }, only: '#its' }), hot: '[data-mark]' },
      { t: '價格自己算好', s: '優惠、滿額折扣、運費都照本檔活動算。點品項可以改單價。', html: () => shoot(() => bill(deal())), hot: '.bi' },
      { t: '運費也能改', s: '沒滿免運時，下面會寫還差多少。點運費那一行，可以自己填金額。', html: () => shoot(() => bill(deal())), hot: '[data-fee]' },
      { t: '贈品自動算，點一下選款式', s: '在客戶頁的「算價」裡。寫「點我選」的，就是還沒決定款式。', html: () => shoot(() => visit('demo'), { all: { demo: deal() }, only: '#mny' }), hot: '.gift' },
      { t: '按「參考報價圖」，複製給客人', s: '圖會自動畫好。複製後到 LINE 貼上，也可以下載圖片或 PDF。', html: () => qimg(), hot: '.hq' }
    ] },
    send: { title: '怎麼傳資料給客人', steps: [
      { t: '先選要傳哪一種', s: '選好，下面要傳的東西會跟著換。報價要先把品項標「確定要」或「很喜歡」。', html: () => sendP(), hot: '[data-kind]', lens: '<b>產品目錄</b><p>尺寸、規格、原價</p><b>參考報價</b><p>折扣、贈品、運費</p>' },
      { t: '複製 LINE 名稱，找到客人', s: '到 CAAC 的搜尋欄貼上，就會找到他。', html: () => sendP(), hot: '#s-line .top' },
      { t: '下載目錄 PDF', s: '到 CAAC 按迴紋針附上。不想放的品項，按「挑品項」拿掉。', html: () => sendP(), hot: '#s-pdf .top' },
      { t: '訊息寫好了，複製就能傳', s: '商品和活動會自動帶。想多講一句，點下面的加句，例如「跟家人討論」。', html: () => sendP(), hot: '#s-talk .top' },
      { t: '買了的客人，會換成感謝和好評', s: '選了「已購買」，這裡自動變成兩則：購買感謝、五星好評邀請。交期會帶好，照順序傳。', html: () => shoot(() => Send.open({ ...deal(), buy: 'yes' })), hot: '#s-star .top' },
      { t: '傳完按這裡', s: '標記已傳之後，就不會再提醒你，追蹤日期也會跟著排好。', html: () => sendP(), hot: '[data-all]' }
    ] },
    stock: { title: '怎麼查庫存和交期', steps: [
      { t: '先選客人什麼時候要', s: '選好按「套用」，全部品項一起帶。只有一件不一樣，就在那件按「單獨改交期」。', html: () => stk(), hot: '#sp .chip.on' },
      { t: '複製，貼到公司電腦查', s: '品名、數量、希望交期都整理好了。', html: () => stk(1), hot: '.bar [data-copy]' },
      { t: '查到了，點現貨或預購', s: '選預購，再填何時有貨。採購公告有寫的會自動帶日期。', html: () => stk(), hot: '.st [data-st]' },
      { t: '交期自動算，看顏色就知道', s: '趕不上時，會出現「改用幾號起的交期」，按一下就換好。', html: () => stk(), hot: '.st .vd', lens: '<span class="tag g">趕得上</span><p>照這個交期開</p><span class="tag a">沒把握</span><p>先跟客人說</p><span class="tag r">來不及</span><p>要換日期</p>' }
    ] },
    find: { title: '怎麼找客戶', steps: [
      { t: '打 LINE 名稱就找得到', s: '忘記名稱也沒關係，打地區、需求或看過的品項也會列出來。', html: () => homeP(), hot: '.find .search' },
      { t: '只記得哪天來，按「日期」', s: '月曆上選那一天，就只看那天的客人。', html: () => homeP(), hot: '#cal' },
      { t: '用分類看還有什麼沒做', s: '「資料還沒傳」、「追蹤還缺」有數字，就是還有事要處理。', html: () => homeP(), hot: '.filters' },
      { t: '平常只列今天的客人', s: '點名字進去，資料都還在。要看以前的，按「日期」，或分類選「全部」。', html: () => homeP(), hot: '#list .vcard' }
    ] },
    new: { title: '怎麼建立客戶資料', steps: [
      { t: '客人進門，按「新增客戶」', s: '開始時間會自動記。先帶客人逛，資料邊聊邊補就好。', html: () => homeP(), hot: '.new' },
      { t: '描述和需求，點標籤最快', s: '點一下就加進去。沒有的自己打，也可以按「編輯標籤」加常用的。', html: () => vis(), hot: '.f:has(#ds)' },
      { t: '什麼時候要，先問起來', s: '選了交期，後面查庫存、開單、追蹤日期都會照這個算。', html: () => vis(), hot: '.f:has(#du)' },
      { t: '電梯和舊家具，影響費用', s: '沒電梯就填幾樓，樓層費會自己算。舊家具寫大概尺寸就好。', html: () => vis(), hot: '.card:has([data-seg=lift])' },
      { t: '客人離開，按「結束」', s: '選有沒有買、沒買的原因、什麼時候要。填完，追蹤日期會自己排好。', html: () => vis(1), hot: '.bar [data-end]' },
      { t: '最後提醒：填 LINE 名稱', s: '客人加了官方 LINE，趕快打開 CAAC 確認他的 LINE 名稱，填到這裡。客人一多，沒填就容易找不到人，或把商品資料傳錯人。', html: () => vis(), hot: '.f:has(#ln)', lens: '<b>加好官方 LINE</b><p>開 CAAC 看他的名稱</p><b>馬上填進來</b><p>找得到人，不會傳錯</p>' }
    ] },
    order: { title: '怎麼開單', steps: [
      { t: '先看這張單有哪些', s: '有標「確定要」的才會帶進來。都沒標，就先帶全部。', html: () => ord(), hot: '#ob .card:first-child' },
      { t: '交期照批次寫好了', s: '庫存查完，每一批的日期會自己算。品項到貨時間不一樣時，先問客人要一起送，還是有貨先送。', html: () => ord(), hot: '#ob .ask' },
      { t: '缺什麼，這裡會列出來', s: '全部補完，會變成「資料都齊了，可以開單」。', html: () => ord(), hot: '.need' },
      { t: '填收貨人、電話、地址', s: '客人的 Email 和發票載具也在這裡填。', html: () => ord(), hot: '.card:has(#zname)' },
      { t: '複製，貼給開單神器', s: '整張單變成一段文字，到公司電腦貼上就能開。', html: () => ord(1), hot: '.bar [data-cp]' }
    ] },
    gal: { title: '產品圖庫怎麼用', steps: [
      { t: '不用建客戶，也能找圖', s: '滑上面的分區，或直接打字。同事問圖、客人隨口問，都從這裡找。', html: () => galP(), hot: '#nav' },
      { t: '點一個系列，看全部的圖', s: '卡片上會寫有幾張。', html: () => galP(), hot: '.pcard,.pgrid>*' },
      { t: '換看價格、規格', s: '點上面切換。寫「內部」的話術不能複製，免得不小心傳出去。', html: () => prodT(), hot: '#nav .scroll', lens: '<b>可以傳客人</b><p>尺寸、價格、規格</p><b>自己看就好</b><p>話術</p>' },
      { t: '勾起來，直接出報價圖', s: '勾了品項，下面會出現「報價圖」和「查庫存」。這裡勾的不會存成客戶。', html: () => prodT(1), hot: '.bar .wrap' }
    ] },
    gd: { title: '選購說明怎麼用', steps: [
      { t: '客人問，先滑到那一類', s: '運費、保固、材質、活動，都整理成圖了。', html: () => gdP(), hot: 'header .scroll' },
      { t: '點圖放大，給客人看', s: '放大以後可以複製圖片，到 LINE 貼上。', html: () => gdP(), hot: '.gd .shot' },
      { t: '從客人那一頁打開，更快', s: '客戶頁的「留意品項」旁邊也有「選購說明」。從那裡進來，跟他選的品項有關的會排前面。', html: () => vis(0, '#its'), hot: '[data-guide]' }
    ] },
    tools: { title: '小工具怎麼挑', steps: [
      { t: '擔心放不下，先擺擺看', s: '用 3D 擺給客人看，走道剩幾公分都會寫出來。', html: () => tl(0), hot: '.hg .tgh', lens: '<b>走道</b><p>夠不夠走</p><b>開門</b><p>會不會撞到</p><b>尺寸</b><p>放不放得下</p>' },
      { t: '想看擺在家的樣子，出示意圖', s: '擺好以後選配色和風格，複製圖和文字，貼到 AI 產圖。', html: () => tl(1), hot: '.hg .tgh', lens: '<b>客廳・餐廳</b><b>主臥・MODO</b><p>四個角度<br>一次出圖</p>' },
      { t: '只知道空間多大，找尺寸', s: '填寬度，就列出放得下的家具。客人在意吉利，用文公尺。', html: () => tl(2), hot: '.hg .tgh', lens: '<b>有空間大小</b><p>放得下的家具</p><b>在意吉利</b><p>文公尺</p>' },
      { t: '都選好了，做成一份給客人', s: '示意圖、品項和金額放在一起，下載成 PDF。', html: () => tl(3), hot: '.hg .tgh', lens: '<b>只做一間</b><p>單一空間提案</p><b>整個家</b><p>居家配置提案</p>' }
    ] }
  };
  /* ── 範例客人陳小姐，不會存進客戶紀錄 ── */
  const item = (p, mark, o) => { const x = S.prod[p]?.items.find(i => i.size && i.price); return { uid: p, id: x?.id, name: x?.name || p, type: S.prod[p]?.type, mark, ...o } };
  const pal = o => { const td = D.today(); return { id: 'demo', line: '陳小姐', start: td + 'T14:00', items: [item('Florence 餐椅', 'love', { stock: 'no', eta: D.add(td, 30) }), item('泡芙3.0', 'maybe'), item('Myk', 'maybe')], ...o } };
  const deal = () => pal({ items: [item('Myk', 'buy'), item('Florence 餐椅', 'buy', { qty: 2 }), item('泡芙3.0', 'maybe')] });
  const cust = ask => {   // 找一個今天剛好要追的來店日
    const td = D.today(), at = n => pal({ start: D.add(td, -n) + 'T14:00', end: D.add(td, -n) + 'T15:00', buy: 'think', sent: 'yes', sentAt: D.add(td, -n), fv: 1, reason: '回去考慮款式', when: '1～2個月', ...(ask ? { chase: { log: [{ d: D.add(td, -3), k: 'cat', r: '' }] } } : {}) });
    for (let n = 3; n < 25; n++) { const v = at(n), p = Chase.plan(v); if (p && p.d <= td && !p.wait) return v } return at(5);
  };
  const mdemo = () => { const l = Modo.SETS[3][1], w = Math.max(...l.map(([k, x]) => x + Modo.MODS[k][1])) * 40; return l.map(([k, x, y]) => ({ k, c: 0, x: x * 40 - w / 2, y: y * 40 })) };   // 官方組合：客餐收納櫃 4x2
  const qdemo = () => {   // 報價圖範例：沙發兩色二選一，餐椅三款都要
    const l = (p, re, n, qa) => (S.prod[p]?.items || []).filter(i => i.size && i.price && re.test(i.name)).slice(0, n).map(i => ({ uid: i.id, id: i.id, name: i.name, type: S.prod[p].type, qa })), a = l('Myk', / 212$/, 2, 'alt'), b = l('Florence 餐椅', /./, 3, 'both');
    return a.length > 1 ? [...a, ...b] : [item('Myk')];
  };
  /* ── 拍畫面：真的跑一次那一頁，但不顯示、不留紀錄。只取要的部分 ── */
  function snap(run, o = {}) {
    const real = window.open, mark = Place.mark, vs = S.visits, old = ['zone', 'fd', 'cur'].map(k => [k, store.get(k, null)]), mine = layers.map(l => l.v).filter(v => v?.id && v.id !== 'demo' && window.Send?.pack(v)).map(v => { const s = Send.state(v); return [s, s.out, s.sig] }); let el;
    window.open = (c, h) => { const d = document.createElement('div'); d.className = c; d.innerHTML = h; if (!layers.length) layers.push({ el: d }); return el ||= d }; Place.mark = () => { }; const keep = layers.splice(0); if (!o.tab) layers.push({ el: document.createElement('div') }); if (o.all) S.visits = o.all; store.set('fd', {}); store.set('zone', '沙發');
    try { run() } finally { layers.splice(0, layers.length, ...keep); window.open = real; Place.mark = mark; S.visits = vs; old.forEach(([k, x]) => store.set(k, x ?? undefined)); mine.forEach(([s, a, b]) => { s.out = a; s.sig = b }); const q = $('#chq'); if (q?.value) q.dispatchEvent(new Event('input', { bubbles: true })) } return el;
  }
  function shoot(run, o = {}) {
    const el = snap(run, o), box = document.createElement('div'), main = $('main', el); if (o.cut) $$(o.cut, main).forEach(x => x.remove()); if (o.only) { const k = $(o.only, main); main.replaceChildren(k) }
    if (o.head) { const h = $('header', el); $$('.ib,.qb', h).forEach(x => x.remove()); box.append(h) } box.append(main); if (o.bar) box.append($('.bar', el)); return box;
  }
  /* 主頁：用三位範例客人畫一次，拍下來就換回真的 */
  function homeS() {
    const app = $('#app'), keep = layers.splice(0), vs = S.visits, q = [homeQ, homeD, fil], cur = store.get('cur', null), y = scrollY, td = D.today(), box = document.createElement('div'); box.className = 'full';
    const a = cust(), old = (id, line, n, x) => pal({ id, line, start: D.add(td, -n) + 'T11:00', end: D.add(td, -n) + 'T12:00', buy: 'think', reason: '回去考慮款式', when: '1～2個月', sent: 'no', fv: 1, ...x });
    S.visits = { a: { ...a, id: 'a' }, b: old('b', '王小姐', 1), c: pal({ id: 'c', line: '林先生', fv: 1 }) }; homeQ = homeD = ''; fil = 'all';
    try { home(); box.append(...app.cloneNode(true).childNodes) } finally { S.visits = vs; [homeQ, homeD, fil] = q; home(); store.set('cur', cur); layers.push(...keep); scrollTo(0, y) }
    const s = $('.sync', box); if (s) s.textContent = ''; return box;
  }
  const homeP = () => { const b = homeS(), x = document.createElement('div'); x.append($('main', b)); return x };
  const vis = (bar, only) => shoot(() => visit('demo'), { all: { demo: pal({ line: '陳小姐', items: only ? pal().items : [] }) }, bar, ...(only ? { only } : { cut: '#snd,#its,#mny' }) });
  const ord = bar => shoot(() => order(deal()), { bar }), gdP = () => shoot(() => guides(), { head: 1, tab: 1 });
  const galP = () => shoot(() => picker({ tmp: 1, items: [] }), { head: 1, tab: 1, cut: '.pgrid~.pgrid,.pgrid~.ghead' }), prodT = bar => { const v = { tmp: 1, items: pal().items.slice(0, 1) }, b = shoot(() => product(v, S.prod['Florence 餐椅'], 0), { head: !bar, bar }); $('.bar', b)?.removeAttribute('hidden'); $$('.shot', b).slice(2).forEach(x => x.remove()); return b };
  const prod = () => { const v = pal(), b = shoot(() => product(v, S.prod['Florence 餐椅'], 0), { bar: 1 }), g = $('#res', b), on = $('.shot.on', g); if (on) g.prepend(on); $$('.shot', g).slice(2).forEach(x => x.remove()); return b };
  const stk = bar => { const o = dueOpts().filter(x => /月/.test(x)); return shoot(() => stock(pal({ due: o[2] || o[0] })), { bar }) };
  const sendP = () => { const b = shoot(() => Send.open(pal())), t = $('[data-st]', b), d = $('[data-pdf]', b); if (t) t.textContent = '下載後到 CAAC 按迴紋針附上'; if (d) d.disabled = false; return b };
  const tl = n => { const b = shoot(tools); let g; [...$('main', b).children].forEach(x => { if (x.matches('.tgh')) { g = document.createElement('div'); x.before(g) } g?.append(x) }); [...$('main', b).children].forEach((x, k) => { x.classList.toggle('hg', k === n); if (k < n) x.remove() }); $$('.hg .vcard', b).slice(2).forEach(x => x.remove()); return b };
  let qp; const qimg = async () => { qp ||= QB.money(deal(), '陳小姐').catch(e => { qp = 0; throw e }); const r = await qp, b = document.createElement('div'); b.innerHTML = `<div class="hq"><button class="btn main grow">複製圖片</button><button class="btn line">下載圖片</button><button class="btn line">PDF</button></div><div class="qt"><img class="qi" src="${r.imgs[0]}" alt=""></div>`; await Promise.race([$('img', b).decode().catch(() => { }), new Promise(ok => setTimeout(ok, 1500))]); return b };
  /* ── 看完打勾：每一步都看過才能打勾，記在這支手機 ── */
  const SAME = { g4b: 'g4l', g4d: 'g4l' }, idOf = k => SAME[k] || k, got = k => !!store.get('done', {})[idOf(k)];
  const rate = () => { const l = MENU.flatMap(([, x]) => x.map(y => y[2])); return [l.filter(got).length, l.length] };
  function tickOff(k) { if (got(k)) return; store.set('done', { ...store.get('done', {}), [idOf(k)]: D.today() }); if (k === 'trial') return; const [a, b] = rate(); toast(a === b ? '教學全部看完了' : `已打勾，看完 ${a}／${b}`) }
  const finT = k => got(k) ? '看完了' : `${ic.ok}看完了，打勾`;
  function open1(key, from = 0) {
    const G = GUIDE[key], seen = new Set(), left = () => G.steps.findIndex((x, k) => !seen.has(k)); let n = from;
    const el = open('full', `<header><div class="row wrap"><button class="ib" data-x aria-label="關閉">${ic.x}</button><h1>${G.title}</h1><span class="tag" data-n></span></div></header><main class="wrap hpm"><div class="hps" role="img"></div><h2></h2><p class="hpt"></p><div class="hpd" aria-hidden="true">${G.steps.map(() => '<i></i>').join('')}</div><div class="tkb"><button class="btn line" data-p>上一步</button><button class="btn main" data-q></button></div></main>`);
    $('[data-nav]', el)?.remove(); const box = $('.hps', el);
    let turn = 0; async function draw() {
      const s = G.steps[n]; $('[data-n]', el).textContent = `${n + 1}／${G.steps.length}`; $('.hpm>h2', el).textContent = s.t; $('.hpt', el).textContent = s.s; box.setAttribute('aria-label', `示意圖：${s.t}`);
      $$('.hpd i', el).forEach((x, k) => x.classList.toggle('on', k === n)); $('[data-p]', el).disabled = !n; seen.add(n); const q = $('[data-q]', el), rest = G.steps.length - seen.size; q.innerHTML = n < G.steps.length - 1 ? '下一步' : rest && !got(key) ? `還有 ${rest} 步沒看` : finT(key);
      const me = ++turn; let h; try { h = s.html(); if (h.then) { box.innerHTML = '<p class="empty">畫圖中…</p>'; h = await h } } catch (e) { console.error(e); if (me === turn) box.innerHTML = '<p class="empty">示意圖沒有載到，先看下面的說明。</p>'; return } if (me !== turn || !el.isConnected) return;
      box.innerHTML = `<div class="hpv${h.nodeType ? '' : ' chs'}" inert></div><div class="hpr"></div><svg aria-hidden="true"><path/></svg><div class="hpl"></div>`; const v = $('.hpv', box); h.nodeType ? v.append(...h.childNodes) : v.innerHTML = h; el.scrollTop = 0; place(s);
    }
    function place(s) {
      const v = $('.hpv', box), hot = $(s.hot, v), W = box.clientWidth, H = box.clientHeight; const two = s.lens || s.zoom || s.big; let L = two ? Math.min(208, W * .6) : 0; const zoom = s.zoom ? $(s.zoom, v) : hot; if (!hot || !W) return;
      $$('textarea', v).forEach(x => x.style.height = x.scrollHeight + 2 + 'px'); v.style.transform = '';
      const at = x => { const a = x.getBoundingClientRect(), b = v.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height } };
      const a = at(hot); if (!two || s.big) a.h = Math.min(a.h, H - 40); else L = Math.min(L, Math.max(120, H - a.h - 56)); if (s.big) return solo(); const need = L ? a.h + L + 60 : a.h + 24, up = L && a.y + a.h + L + 40 > v.offsetHeight + 60, top = up ? Math.min(H - a.h - 24, H - 24 - a.h) : Math.max(16, (H - need) / 2), dy = Math.max(top - a.y, up ? H - v.offsetHeight - 14 : -1e4) > 0 ? 0 : Math.max(top - a.y, up ? H - v.offsetHeight - 14 : -1e4);
      v.style.transform = `translateY(${dy}px)`; const y = a.y + dy, R = $('.hpr', box), rx = Math.max(4, a.x - 6), rw = Math.min(W - 8, a.x + a.w + 6) - rx;
      Object.assign(R.style, { left: rx + 'px', top: y - 6 + 'px', width: rw + 'px', height: a.h + 12 + 'px' }); if (!L) return $('.hpl', box).remove();
      const hd = zoom.matches('h1,h2,li,label') && document.createRange(); if (hd) hd.selectNodeContents(zoom); const z = at(hd || zoom), cx = Math.min(W - L / 2 - 10, Math.max(L / 2 + 10, z.x + z.w / 2)), below = y + a.h + L + 34 < H, ly = below ? y + a.h + 30 : Math.max(10, y - L - 36), Q = $('.hpl', box);
      Object.assign(Q.style, { left: cx - L / 2 + 'px', top: ly + 'px', width: L + 'px', height: L + 'px' });
      const p = $(':scope>svg path', box); p.setAttribute('d', below ? `M${cx} ${y + a.h + 6}V${ly}` : `M${cx} ${y - 6}V${ly + L}`);
      const fits = Q.offsetTop >= y + a.h - 8 || Q.offsetTop + L <= y + 8; Q.hidden = false; p.parentNode.style.display = ''; if (!fits) { Q.hidden = true; p.parentNode.style.display = 'none'; return }   // 小螢幕放不下放大鏡，就只圈起來
      if (s.lens) return Q.innerHTML = `<div class="hpx">${s.lens}</div>`;
      loupe(z, L, 1.5);
      function solo() {   // 只放大：放大鏡直接蓋在那個位置上
        const z = at(hot), dy = Math.min(0, Math.max(H - v.offsetHeight - 14, H / 2 - z.y - z.h / 2)), Q = $('.hpl', box), cx = Math.min(W - L / 2 - 10, Math.max(L / 2 + 10, z.x + z.w / 2)), cy = Math.min(H - L / 2 - 10, Math.max(L / 2 + 10, z.y + z.h / 2 + dy)); v.style.transform = `translateY(${dy}px)`;
        $('.hpr', box).remove(); Q.classList.add('solo'); Object.assign(Q.style, { left: cx - L / 2 + 'px', top: cy - L / 2 + 'px', width: L + 'px', height: L + 'px' }); loupe(z, L, s.big);
      }
      function loupe(z, L, k) { const Q = $('.hpl', box), c = v.cloneNode(true), i = L - 10; c.className = v.className.replace('hpv', 'hpv hpc'); $$('[data-w]', c).forEach(x => delete x.dataset.w); Object.assign(c.style, { width: v.offsetWidth + 'px', transform: `translate(${i / 2 - (z.x + z.w / 2) * k}px,${i / 2 - (z.y + z.h / 2) * k}px) scale(${k})` }); Q.replaceChildren(c) }
    }
    el.addEventListener('click', e => { const h = q => e.target.closest(q); if (h('[data-x]')) return close(); if (h('[data-p]') && n) { n--; draw() } if (h('[data-q]')) { if (n < G.steps.length - 1) n++; else if (left() >= 0 && !got(key)) n = left(); else { tickOff(key); return close() } draw() } });
    addEventListener('resize', function f() { if (!el.isConnected) return removeEventListener('resize', f); draw() }); draw();
  }
  /* ── 圈真的畫面：旁邊變暗、圈起來、放大鏡，說明卡在下面。host 是拍下來的畫面；run 是真的打開那一頁（看完一起關掉）。圈不到的那一步自動跳過 ── */
  const three = (a, b) => [
    { t: '先填空間多大', s: '量到牆，單位公分。還沒量就先用示範的數字。', hot: 'main>.card' },
    { t: '圖可以轉、可以換角度', s: '左右滑就會轉。「俯視」看走道，「坐著看」給客人想像坐下來的樣子。', hot: '.stage .vw' },
    { t: '看數字，走道夠不夠', s: a, hot: '#nums,#out>.card' },
    { t: '換家具，數字馬上變', s: b, hot: '#ctl>.card' },
    { t: '複製圖給客人', s: '到 LINE 貼上，尺寸都寫在圖上。', hot: '.stage [data-shot]' },
    { t: '擺好了，做成示意圖', s: '配置會直接帶過去，只要再選配色和風格。', hot: '[data-g4]' }];
  const four = a => [
    { t: '先確認擺的是這一組', s: a, hot: '.stage .vw' },
    { t: '從上往下，照號碼選', s: '空間、家具、配色、風格，一格一格選。不知道怎麼選，就先用原本的。', hot: '#ctl>.card,[data-c]>.card,main>.card' },
    { t: '做成 PDF，貼給 Gemini', s: '按完，下面會一步一步列出來，照著貼就好。', hot: '[data-go]', lens: '<b>貼的順序</b><p>① 3D 圖<br>② PDF<br>③ 文字</p>' },
    { t: '圖做好，蓋上浮水印再傳', s: '選 Gemini 做好的圖，左下角會加「以現場實品為準」。', hot: '.g4w label' }];
  const tl1 = n => () => TOOLS.find(t => t.name === n)?.run();
  const TOUR = {
    home: { title: '主頁', host: () => homeS(), last: ['', () => close().then(menu)], steps: [
      { t: '客人來了，從這裡開始', s: '每位客人一頁。選品、查庫存、報價、開單、傳資料都在他那一頁裡。畫面上是範例客人。', hot: '.new', deep: ['看接待流程 7 步', 'flow'] },
      { t: '找圖片、快速報價', s: '不用建客戶，也能找尺寸圖、價格圖，直接出報價圖。', hot: '#gal', deep: ['看「產品圖庫」怎麼按', 'gal'] },
      { t: '客人問問題，看這裡', s: '運費、保固、材質、活動，都整理成圖了。', hot: '#gd', deep: ['看「選購說明」怎麼按', 'gd'] },
      { t: '下面只列今天的客人', s: '找以前的，打 LINE 名稱，或用日期、分類找。', hot: '.find', deep: ['看「找客戶」怎麼按', 'find'] },
      { t: '還沒做完的，在「追蹤」', s: '資料還沒傳的、今天要追的客人都在裡面。小數字是還有幾位要處理。', hot: '.dock [data-nav=fu]', deep: ['看「追蹤」怎麼按', 'chase'] },
      { t: '3D 擺家具，在「小工具」', s: 'MODO 試擺、3D 動線、文公尺也在裡面。這三頁左右滑也能換。', hot: '.dock [data-nav=tl]', deep: ['看「小工具」怎麼挑', 'tools'] },
      { t: '忘記怎麼用，按「？」', s: '主頁的「？」有全部教學和測試模式。每一頁右上角也有，會直接教那一頁。', hot: 'header .qb' }
    ] },
    flow: { title: '接待客人', host: () => snap(() => visit('demo'), { all: { demo: deal() } }), last: ['', () => close()], steps: [
      { t: '建立客戶資料', s: '先帶客人逛，邊聊邊補需求、交期和家裡狀況。', hot: '.f:has(#ds)', deep: ['看「客戶資料」怎麼填', 'new'] },
      { t: '選品：把客人看的加進來', s: '進去找商品，點圖片就加進這位客人。之後查庫存、報價、傳圖，都從這裡帶。', hot: '#vbar [data-pick]', deep: ['看「選品」怎麼按', 'pick'] },
      { t: '查庫存，算交期', s: '先確定有庫存，用手機隨時都能查。複製全部品項去查，回來點現貨或預購，交期自動算。', hot: '#vbar [data-stock]', deep: ['看「查庫存」怎麼按', 'stock'] },
      { t: '順便看報價', s: '品項標「確定要」，總價、運費、贈品就出來了。', hot: '#mny [data-quote]', deep: ['看「報價」怎麼按', 'quote'] },
      { t: '決定買了，開單', s: '庫存和價格都確定了，補收貨資料，複製給開單神器。', hot: '#vbar [data-order]', deep: ['看「開單」怎麼按', 'order'] },
      { t: '結束，填 LINE 名稱', s: '客人加了官方 LINE，趕快打開 CAAC 確認他的 LINE 名稱，填到這裡，再按下面的「結束」。客人一多，沒填就容易找不到人，或把商品資料傳錯人。', hot: '.f:has(#ln)', lens: '<b>加好官方 LINE</b><p>開 CAAC 看他的名稱</p><b>馬上填進來</b><p>找得到人，不會傳錯</p>' },
      { t: '傳資料給客人', s: '最後一步。目錄、報價圖和訊息都準備好了，照順序傳，傳完標「已傳」。', hot: '#its [data-send]', deep: ['看「傳資料」怎麼按', 'send'] }
    ] },
    qpage: { title: '參考報價圖', run: () => quote({ ...pal(), tmp: 1, items: qdemo() }), wait: '#qb button', steps: [
      { t: '圖畫好了，複製就能傳', s: '到 LINE 貼上。品項多的時候會分成品項圖和金額圖，兩張都要傳。', hot: '#qb' },
      { t: '傳之前，點圖放大檢查', s: '點哪裡就放大哪裡。看品項、件數和總價對不對。', hot: '.qi', part: 220 },
      { t: '客人在兩個顏色之間選', s: '點一個顏色，兩款會放在同一張圖上比價。', hot: '.qtw' },
      { t: '一組比一組', s: '例如兩種餐椅各配 4 張，分成 A、B 組算總價。', hot: '[data-grp]' },
      { t: '客人決定了，按「選 A」', s: '那一款會改成「確定要」，其他的拿掉。按錯可以復原。', hot: '[data-win]' },
      { t: '圖上要不要放名字', s: '不填就不放。名字會用金萱那題的字，字體選一次就好。', hot: '#qn' },
      { t: '價格不對，回上一頁改', s: '在「價格明細」點品項改單價，點運費改運費，回來圖會重畫。', hot: '[data-back]' }
    ] },
    room: { title: '客廳 3D', run: tl1('客廳與電視距離'), steps: three('收起來、躺平以後離茶几和電視多遠，都寫在這裡。', '換款式、換尺寸，電動的可以切「躺平」。寫「差幾公分」就是放不下。') },
    bed: { title: '主臥 3D', run: tl1('主臥與走道'), steps: three('床邊走道剩幾公分、開櫃門會不會撞到，都寫在這裡。', '床、床頭櫃、衣櫃都能換，換完走道會重算。') },
    dine: { title: '餐廳 3D', run: tl1('餐桌與走道'), steps: three('坐得下幾個人、椅子後面好不好走，都寫在這裡。', '餐桌、餐椅、餐邊櫃都能換，換完走道會重算。') },
    modo: { title: 'MODO 試擺', run: tl1('MODO 試擺'), steps: [
      { t: '選一個場景', s: '有 9 種實景地板與牆面可以切換。', hot: '[data-sc]' },
      { t: '點櫃子，就會加進去', s: '先選顏色，再點櫃子。加進去以後用手指拖，靠近會自動貼齊。', hot: '[data-m0] .pal' },
      { t: '不知道怎麼配，用官方組合', s: '點一個就擺好，再自己加減。', hot: '.sets:not([data-kits])' },
      { t: '想看擺滿的樣子', s: '切到「擺家飾」，可以放書、燈和植物。擺好後拉到最下面，會列品項和原價合計，圖也在那裡複製。', hot: '.mds' }
    ] },
    fit: { title: '放得下的家具', run: tl1('放得下的家具'), pre: h => { const i = $('[data-n=w]', h), o = T.fit.w; if (!cm(i.value)) { i.value = '220'; i.dispatchEvent(new Event('input', { bubbles: true })); return () => { i.value = o || ''; i.dispatchEvent(new Event('input', { bubbles: true })) } } }, steps: [
      { t: '先選要找什麼', s: '沙發、餐桌、櫃子都可以。', hot: 'main .scroll' },
      { t: '填空間多大', s: '寬、深、高，填一個就能找。單位公分。', hot: '.three' },
      { t: '放得下的列在這裡', s: '會寫還剩幾公分。只多一點點的也會列出來，請客人再量一次。', hot: '.fit' }
    ] },
    ruler: { title: '文公尺', run: tl1('文公尺'), steps: [
      { t: '先選是哪一種家具', s: '沙發和床架還可以選系列。', hot: 'main .scroll' },
      { t: '打公分數，看吉不吉', s: '不吉的會告訴你改幾公分就吉。', hot: '.three' },
      { t: '也可以直接選家具', s: '點進去看寬、深、高各是什麼字，不吉的會寫怎麼搭。', hot: '.fit' }
    ] }
  };
  function tour(key, host) {   // host 有給＝就在現在這一頁上圈
    const G = TOUR[key]; let n = 0, undo, own = !host && G.run, L = [], el;
    const start = () => {
      undo ||= G.pre?.(host); L = G.steps.filter(s => { const h = $(s.hot, host); return h && !h.closest('[hidden]') && h.getBoundingClientRect().height > 20 });
      if (!L.length) { el.remove(); return toast('這一頁還沒載入好，請稍等一下') } draw();
    };
    const spare = document.createElement('div'); spare.style.height = '70vh';   // 頁尾的東西也捲得上來
    if (own) { const m = Place.mark, b = layers.length; Place.mark = () => { }; try { const u = G.run(); if (typeof u === 'function') undo = u } finally { Place.mark = m } if (layers.length === b) return; const l = layers[b]; host = l.el; host.inert = true; l.redraw = () => setTimeout(() => layers.at(-1) === l && close()) }
    el = open('tour', ''); const me = layers.at(-1); if (!host) { host = G.host(); host.className = 'full'; host.inert = true; el.append(host) } const live = !own && !G.host; host.append(spare); host.classList.add('tron'); el.remove = () => { spare.remove(); host.classList.remove('tron'); undo?.(); Element.prototype.remove.call(el) };
    const box = document.createElement('div'); box.className = 'tr'; el.append(box); me.redraw = () => L.length && draw();
    const end = () => close(own ? 2 : 1);
    let at = 0; const follow = setInterval(() => { if (!el.isConnected) return clearInterval(follow); if (at && layers.at(-1) === me && at[0].isConnected && Math.abs(at[0].getBoundingClientRect().top - at[1]) > 3) draw(); else if (at && !at[0].isConnected && layers.at(-1) === me && $(L[n].hot, host)) draw() }, 250);   // 3D、圖片晚一點才出來，畫面會往下推，框要跟過去
    function draw() {
      if (!el.isConnected) return; const s = L[n], h = $(s.hot, host), z = s.zoom && $(s.zoom, host) || h, fix = h.closest('.bar,.dock,header'), last = n === L.length - 1, fin = last ? finT(key) : '下一個';
      box.innerHTML = `<div class="trs"></div><div class="trl"></div><section class="trc" role="dialog" aria-label="教學"><div class="trn"><b>${esc(G.title)}　${n + 1}／${L.length}</b><span>${key === 'home' || key === 'flow' ? '<button data-m>目錄</button>' : ''}<button data-x>關閉</button></span></div><h2>${s.t}</h2><p>${s.s}</p>${s.deep ? `<button class="btn soft" data-dp>${s.deep[0]} ›</button>` : ''}<div class="trb"><button class="btn line" data-p ${n ? '' : 'disabled'}>上一個</button><button class="btn main" data-q>${fin}</button></div></section>`;
      const W = innerWidth, H = innerHeight, C = $('.trc', box), low = fix && !fix.matches('header'), hd = $('header', host)?.offsetHeight || 0; C.classList.toggle('up', !!low);
      if (!live) host.scrollTop = 0; const ch = C.offsetHeight, top = low ? ch + 24 : 0, bot = low ? H : H - ch - 24, D0 = s.lens ? Math.min(196, W * .5) : s.zoom ? Math.min(168, W * .44) : 0; let r = h.getBoundingClientRect(), rh = () => Math.min(r.height, s.part || 1e4, bot - hd - 60);
      if (!fix) {   // 捲到看得見，而且留得下放大鏡
        const okB = r.top >= hd + 6 && r.top + rh() + D0 + 34 < bot, okA = r.top - D0 - 34 > 0 && r.top + rh() + 10 < bot;
        if (!okB && !okA) { host.scrollTop += r.top - hd - (D0 ? 14 : Math.max(14, (bot - hd - rh()) / 2)); r = h.getBoundingClientRect() }
        const sc = h.closest('.scroll,.filters'); if (sc && sc !== h && (r.right > W || r.left < 0)) { sc.scrollLeft += r.left - 20; r = h.getBoundingClientRect() }
      }
      at = [h, r.top]; const x0 = Math.max(6, r.left - 5), x1 = Math.min(W - 6, r.right + 5), y0 = Math.max(4, r.top - 5), y1 = Math.min(H - 4, r.top + rh() + 5); Object.assign($('.trs', box).style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
      if (!D0) return $('.trl', box).remove(); const below = bot - y1 - 26, above = y0 - 26 - top, D1 = Math.min(D0, Math.max(below, above)), Q = $('.trl', box), t0 = (u => u ? u.getBoundingClientRect() : 0)(text(z)) || z.getBoundingClientRect(); if (D1 < (s.lens ? 150 : 96)) return Q.remove();
      const cx = Math.min(W - D1 / 2 - 12, Math.max(D1 / 2 + 12, s.lens ? (x0 + x1) / 2 : t0.left + t0.width / 2)), y = below >= D1 ? y1 + 14 : y0 - 14 - D1; Object.assign(Q.style, { left: cx - D1 / 2 + 'px', top: y + 'px', width: D1 + 'px', height: D1 + 'px' }); if (s.lens) return Q.innerHTML = `<div class="hpx">${s.lens}</div>`;
      z.dataset.z = 1; const src = z.closest('.bar,.dock,header,.stage,main>*') || z, c = src.cloneNode(true), w = src.getBoundingClientRect().width; delete z.dataset.z; const k = Math.max(1.1, Math.min(1.9, (D1 - 34) / t0.width)); $$('[data-w]', c).forEach(x => delete x.dataset.w);
      Object.assign(c.style, { position: 'absolute', inset: 'auto', left: 0, top: 0, width: w + 'px', margin: 0, maxWidth: 'none', transformOrigin: '0 0', transform: `scale(${k})`, animation: 'none' }); const f = document.createElement('div'); f.className = src.parentNode.matches('main') ? src.parentNode.className : ''; f.style.display = 'contents'; f.append(c); Q.append(f);   // 帶著外層的 class，樣式才會一樣
      const y2 = c.matches('[data-z]') ? c : $('[data-z]', c), g = (text(y2) || y2).getBoundingClientRect(), o = Q.getBoundingClientRect(); c.style.transform = `translate(${o.left + o.width / 2 - g.left - g.width / 2}px,${o.top + o.height / 2 - g.top - g.height / 2}px) scale(${k})`;
    }
    const text = e => { const u = document.createTreeWalker(e, 4, x => x.data.trim() ? 1 : 3).nextNode(); if (!u) return; const r = document.createRange(); r.selectNodeContents(u); return r };
    box.addEventListener('click', e => {
      const h = q => e.target.closest(q); if (h('[data-x]')) return end(); if (h('[data-m]')) return close().then(() => $('.menu', layers.at(-1)?.el) || menu());
      if (h('[data-dp]')) return go(L[n].deep[1]); if (h('[data-p]') && n) { n--; draw() } if (h('[data-q]')) { if (n < L.length - 1) { n++; return draw() } tickOff(key); G.last && !(layers.length > 1 && key === 'home') ? G.last[1]() : end() }
    });
    addEventListener('resize', function f() { if (!el.isConnected) return removeEventListener('resize', f); L.length && draw() });
    let k = 0; const w = setInterval(() => { if (!el.isConnected) return clearInterval(w); if ((G.wait ? $(G.wait, host) : $(G.steps[0].hot, host)) || ++k > (G.wait ? 200 : 40)) { clearInterval(w); start() } }, own ? 150 : 30);
  }
  /* ── 教學目錄：忘記哪個就點哪個 ── */
  const MENU = [
    ['先看整體', [['主頁怎麼用', '每個按鈕在哪、什麼時候用', 'home', '★']]],
    ['接待一位客人，從頭到尾', [['整個流程看一次', '7 步，每一步都能再點進去', 'flow', '★'], ['建立客戶資料', '需求、想要的交期、LINE 名稱', 'new'], ['選品', '找商品、勾選、複製圖片', 'pick'], ['查庫存和交期', '現貨、預購、算日期', 'stock'], ['報價', '標確定要、改單價、運費、贈品', 'quote'], ['參考報價圖', '複製、比較兩款、放名字', 'qpage'], ['開單', '檢查資料、複製給公司電腦', 'order'], ['傳資料給客人', '目錄、報價、訊息', 'send'], ['自己練一次', '測試模式，從新增客戶到開單，不會記錄', 'trial']]],
    ['客人離開以後', [['找客戶', '用名稱、日期、分類找', 'find'], ['追蹤', '今天追誰、傳什麼、記結果', 'chase'], ['公版話術', '改成你自己的說法', 'talk']]],
    ['隨時可以查', [['產品圖庫', '不用建客戶也能找圖、報價', 'gal'], ['選購說明', '運費、保固、材質', 'gd'], ['小工具怎麼挑', '哪個時候用哪一個', 'tools']]],
    ['每個小工具', [['客廳與電視距離', '3D 擺沙發、茶几、電視', 'room'], ['餐桌與走道', '坐幾個人、好不好走', 'dine'], ['主臥與走道', '床和櫃子、開門會不會撞', 'bed'], ['MODO 試擺', '拖櫃子、擺家飾、即時算原價', 'modo'], ['放得下的家具', '填尺寸找家具', 'fit'], ['文公尺', '吉利尺寸', 'ruler']]]
  ];
  function menu() {
    const body = () => { let k = 0; const [a, b] = rate(); return `<div class="mpr"><b>${a === b ? '全部看完了' : `看完 ${a}／${b}`}</b><p>看到最後一步，按「看完了，打勾」。</p><i><u style="width:${a / b * 100}%"></u></i></div>${MENU.map(([t, l]) => `<h2>${t}</h2><section>${l.map(([a, b, c, i]) => { const n = i || ++k, y = got(c); return `<button data-go="${c}" class="${y ? 'ok' : ''}"><i>${y ? ic.ok : n}</i><span><b>${a}</b><small>${b}</small></span><em>${y ? '看完了' : '›'}</em></button>` }).join('')}</section>`).join('')}${a ? '<button class="btn line mre" data-re>清掉打勾，重新看一次</button>' : ''}` };
    const el = open('full', `<header><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>教學</h1></div></header><main class="wrap menu">${body()}</main>`, null, () => draw()), draw = () => { $('main', el).innerHTML = body() };
    el.addEventListener('click', e => { if (e.target.closest('[data-back]')) return close(); if (e.target.closest('[data-re]')) { const old = store.get('done', {}); store.set('done', {}); draw(); return toast('打勾已清掉', () => { store.set('done', old); if (el.isConnected) draw() }) } const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go) });
  }
  /* ── 每一頁右上角的「？」（朕彰 2026-12-31：不要到處放大框，收成一個圖示）：標題列有 data-hb 就用那個，沒有就看標題 ── */
  const N = k => (GUIDE[k] || TOUR[k]).steps.length, live = 1, BARS = {
    查庫存與交期: ['stock', '查庫存怎麼用'], 價格明細: ['quote:1', '報價怎麼用'], 參考報價: ['qpage', '報價圖怎麼用', live], 傳給客人: ['send', '傳資料怎麼用'], 小工具: ['tools', '小工具怎麼挑'], 開單: ['order', '開單怎麼用'], 選購說明: ['gd', '選購說明怎麼用'], 追蹤: ['chase', '追蹤怎麼用'],
    客廳與電視距離: ['room', '客廳 3D 怎麼用', live], 餐桌與走道: ['dine', '餐廳 3D 怎麼用', live], 主臥與走道: ['bed', '主臥 3D 怎麼用', live], 'MODO 試擺': ['modo', 'MODO 試擺怎麼用', live], 放得下的家具: ['fit', '找尺寸怎麼用', live], 文公尺: ['ruler', '文公尺怎麼用', live]
  }, HB = { flow: ['flow', '這一頁怎麼用'], pick: ['pick', '選品怎麼用'], gal: ['gal', '圖庫怎麼用'], chase1: ['chase:1', '追蹤怎麼用'], talk: ['talk', '公版怎麼改'], talk1: ['talk:1', '公版怎麼改'] };
  function bar(el) {
    const h = $('header', el), b = HB[h?.dataset.hb] || BARS[$('h1', h || el)?.textContent]; if (!b || !h) return; if ($('.qb', h)) return; $('.row', h).insertAdjacentHTML('beforeend', `<button class="qb" data-help="${b[0]}"${b[2] ? ' data-live' : ''} aria-label="${b[1]}"><i>?</i></button>`);
  }
  const go = (key, host) => { if (!S.cat) return toast('圖庫還沒載入，請稍等一下'); if (key === 'menu') return menu(); if (key === 'trial') return Trial.start(); const [k, n] = key.split(':'); if (GUIDE[k]) return open1(k, +n || 0); if (TOUR[k]) return tour(k, host) };
  document.addEventListener('click', e => { if (e.target.closest?.('[data-hub]')) return Help.hub(); const b = e.target.closest?.('[data-help]'); if (b) go(b.dataset.help, 'live' in b.dataset ? b.closest('.full') : undefined) });
  return { open: go, menu, bar, GUIDE, TOUR, MENU, tick: tickOff, hub() {   // 主頁右上角的「？」
    const [a, b] = rate(), o = (k, t, s) => `<button class="opt" data-h="${k}"><b>${t}</b><span>${s}</span></button>`;
    const me = window.partnerName?.();
    const whoText = me ? `目前署名：新莊旗艦店・門市專員 ${esc(me)}` : '還沒設定姓名，建議先填上（報價圖與話術會自動帶入）';
    const extra = (window.Cloud ? o('profile', '個人設定與帳號', whoText) : '')
      + (window.Exporter ? o('export-pool', '一鍵輸出追蹤池檔案', '轉成公司追蹤表專用 JSON，丟進 Google Drive 自動同步') : '')
      + (window.Cloud ? o('backup', '完整備份與還原（JSON）', '匯出所有客人與話術，未來無痛移植到正式版') : '');
    sheet('功能與說明', extra + o('menu', '使用教學', a === b ? '全部看完了，忘記再進來查' : a ? `看完 ${a}／${b}` : '每個功能怎麼按，看完可以打勾') + (Trial.box ? '' : o('trial', '測試模式', '練習開一次單，不會留下紀錄')) + (S.lib ? `<p class="hint" style="text-align:center">圖庫 ${S.lib.products} 款、${S.lib.images} 張圖，${S.lib.at} 更新</p>` : ''), '', el => el.addEventListener('click', async e => { const k = e.target.closest('[data-h]')?.dataset.h; if (!k) return; await close(); if (k === 'profile') return window.Cloud?.openProfile(); if (k === 'backup') return window.Cloud?.openBackup(); if (k === 'export-pool') return window.Exporter?.open(); go(k) }));
  } };
})();
