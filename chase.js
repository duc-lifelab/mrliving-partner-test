'use strict';
/* 追單：今天要追誰、傳什麼、記一筆，自動排下一次。資料存在客人的 v.chase = { log:[{d,k,r,note}], next, stop }。
   r：''＝剛傳等回覆、yes＝有回、no＝沒回；res＝追蹤結果；auto＝連續沒回自動判定。溫度跟「門市追蹤總表」一樣，日期自己排。要比 app.js 先載入。 */
window.Chase = (() => {
  /* ── 追蹤日期（2026-12-30 重排）：先算「最晚要下單的日子」離來店幾天，4 次照 12%、35%、60%、100% 排在它之前，越早越密。
     知道確切哪天要貨：要貨那天 − 最快出貨天數 − 3 天考慮；不知道就用 WIN（前 3 次趕在這一級最早要貨的人下單前）。
     資料傳出去至少隔 3 天才追；晚追了，後面照原本的日子補上，不會越拖越後面。公司表只決定溫度，不決定日期 ── */
  const WIN = { A: 14, B: 23, C: 40, D: 75, E: 140, F: 240 }, SHARE = [.12, .35, .6, 1], THINK = 3;
  const WT = { 優惠檔期內: 'A', '1個月內': 'B', '1～2個月': 'C', '2～3個月': 'D', '3～6個月': 'E', '6個月以上': 'F' };
  const heat = v => v.buy === 'quote' ? 'A' : WT[whenOf(v)] || 'B';
  const WAIT = 2, SLEEP = 4, OLD = 30, GAP = 7;   // 傳完 2 天後問有沒有回；連續 4 次沒回就當作不需要了；離上次不到 7 天不說「延長」；該追的日子過了 30 天就不再提醒
  const logs = v => v.chase?.log || [], day0 = v => v.start.slice(0, 10), max = (a, b) => a > b ? a : b;
  const quiet = v => { const s = new Set(); for (const x of [...logs(v)].reverse()) { if (x.r !== 'no' || x.res && !x.auto) break; s.add(x.d) } return s.size };   // 同一天傳兩次只算一次
  /* 上次傳完以後換了檔期（new）或檔期延長（ext），這次就用那個說法。z.p＝那次傳的時候是哪一檔（開始日|公布的截止日）；沒記到就用日期推。
     延長要等公布的截止日過了才算，之前不顯示日期，免得在客人旁邊被看到。 */
  const nowP = () => { const p = promo(); return p ? `${p.from}|${p.show || ''}` : '' };
  function fresh2(z) {
    const p = promo(); if (!p) return null; const td = D.today(), [f, s] = z.p ? z.p.split('|') : [z.d >= p.from ? p.from : '', p.show || ''], g = D.add(z.d, GAP);
    if (f !== p.from) return { k: 'new', d: p.from };
    if (s && p.show > s) return { k: 'ext', d: g };
    return p.show && td > p.show && z.d <= p.show ? { k: 'ext', d: max(D.add(p.show, 1), g) } : null;
  }
  const needD = v => { if (v.when && v.when !== autoWhen(v)) return ''; const w = parseDue(v.due); return w && !w.asap ? w.from || w.to || '' : '' };   // 確切哪天要貨；自己改選過需求時間就以選的為準
  function lastBuy(v) {   // 最晚要下單的日子＝來店後第幾天
    const d0 = day0(v), n = needD(v), k = WT[whenOf(v)] || 'B', p = promo(); let L = WIN[k];
    if (n) { L = days(d0, n) - soonest(v) - THINK; if (season(v) === 'pre' && p?.cny) L = Math.min(L, days(d0, p.cny) - 1) }
    else if (!v.when && parseDue(v.due)?.asap) L = WIN.A;
    if (k === 'A' && !n && p?.show) { const x = days(d0, p.show); if (x >= 4 && x <= 21) L = x }
    return Math.max(2, v.buy === 'quote' ? Math.min(L, Math.max(WIN.A, Math.round(L / 2))) : L);   // 有報價單的節奏快一倍
  }
  const rest3 = L => L <= 11 ? 2 : 3;   // 兩次之間至少隔幾天；很趕的才縮成 2 天
  const share = L => SHARE.reduce((o, f, i) => [...o, Math.max(i ? o[i - 1] + rest3(L) : rest3(L), Math.round(i ? L * f : Math.min(30, L * f)))], []);
  function step(v, n, last) {   // 已經追過 n 次、上次是 last，下一次是哪天
    const L = lastBuy(v), P = share(L), m = rest3(L), d0 = day0(v), p = promo(), told = needSend(v) ? D.today() : v.sentAt > d0 ? v.sentAt : d0;
    let d = !n ? max(D.add(d0, P[0]), D.add(told, m)) : n < 4 ? max(D.add(d0, P[n]), D.add(last, Math.max(m, Math.round((P[n] - P[n - 1]) * .6)))) : D.add(last, Math.max(m, P[3] - P[2]));
    /* 快要買的（A～C），下一次如果落在檔期結束後，就提前到結束前一天或當天 */
    if ('ABC'.includes(heat(v)) && p?.show >= D.today() && d > p.show && !(!n && needSend(v))) { const e = D.add(n ? last : told, 3); if (e <= p.show) return { d: max(e, D.add(p.show, -1)), end: 1 } }
    return { d };
  }
  function plan(v) {   // 下次哪天追；null＝不用追
    if (v.arch || !v.end || !['think', 'no', 'quote'].includes(v.buy) || v.chase?.stop || !(v.line || '').trim()) return null;
    const l = logs(v), n = l.length, z = l[n - 1], td = D.today();
    if (z && !z.r) return { d: v.chase.next || D.add(z.d, WAIT), ask: 1, n };
    if (v.chase?.next) return { d: v.chase.next, n: n + 1, own: 1 };
    if (quiet(v) >= SLEEP) return null;
    const x = step(v, n, z?.d), d = x.d; if (!n) return v.reason === '單純逛沒有需求' || D.add(d, OLD) < td ? null : { ...x, n: 1, ...(needSend(v) ? { wait: 1 } : {}) };
    const q = fresh2(z), at = max(d, td); return { ...x, n: n + 1, ...(q && q.d <= at ? { pk: q.k } : {}) };
  }
  const isLast = (v, p) => !!p && !p.ask && quiet(v) === SLEEP - 1;   // 這次再沒回就不追了
  const nthT = (v, p) => `第 ${p.n} 次${isLast(v, p) ? '（最後一次）' : ''}`;

  /* ── 溫度：跟公司追蹤表同一套判斷，不用自己填 ── */
  const HEAT = {
    A: ['優惠檔期內要，或拿了報價單', '馬上就要的客人，最優先', '先查現貨，把報價、贈品、運費一次給清楚。問他還差哪一點能決定，當場幫他處理。'],
    B: ['1 個月內要，或還沒填需求時間', '很快就要用了', '先查貨況，告訴他最快哪天能送。沒填需求時間的，第一次就問什麼時候要收貨，溫度會跟著變準。'],
    C: ['1～2 個月要', '正在比較，要趁早跟上', '幫他縮到 1～2 款，請他傳家裡照片，幫他配好擺起來的樣子。'],
    D: ['2～3 個月要', '有時間慢慢看', '每次給一個新東西：尺寸、配色、示意圖，不要只問「考慮得如何」。順便提醒交期要先抓。'],
    E: ['3～6 個月要', '多半還在裝潢', '關心裝潢進度、丈量了沒。遇到優惠可以先訂，免費寄倉 90 天，晚點再送。'],
    F: ['6 個月以上才要', '多半還沒交屋', '不用催。換檔期時打聲招呼，問交屋時間有沒有變，讓他要買時先想到你。']
  };
  const HC = { A: 'r', B: 'a', C: 'g' }, heatOn = v => v.buy !== 'yes' && (LOST.includes(logs(v).at(-1)?.res) ? false : true);
  const heatTag = v => heatOn(v) ? `<span class="tag hx ${HC[heat(v)] || ''}">${heat(v)}</span>` : '';
  const whyHeat = v => v.buy === 'quote' ? '有報價單，一律算 A' : whenOf(v) ? `需求時間：${whenOf(v)}` : '還沒填需求時間，先算 B';
  const heatBtn = v => heatOn(v) ? `<button class="heatb" type="button" data-heat aria-label="溫度 ${heat(v)}，看說明"><span class="tag hx ${HC[heat(v)] || ''}">溫度 ${heat(v)}</span><span>${whyHeat(v)}</span><i aria-hidden="true">?</i></button>` : '';
  const stepsT = k => `來店後約第 ${share(WIN[k]).join('、')} 天`;
  /* 這位客人的 4 次：追過的寫結果，還沒追的寫預計哪天 */
  function steps(v) {
    const L = logs(v), p = plan(v), l = L.map((x, i) => ({ n: i + 1, d: x.d, t: x.auto ? '未回訊息' : resT(x), done: 1 }));
    const live = p || (!v.end && !L.length && heatOn(v)); if (live) { let n = L.length, d = p && !p.ask ? p.d : step(v, n, L.at(-1)?.d).d; do { d = max(d, D.today()); l.push({ n: ++n, d, t: d === D.today() ? '今天' : '預計' }); d = step(v, n, d).d } while (n < 4) }
    return l.slice(-4);
  }
  const stepRow = v => { const l = steps(v); return l.length ? `<ol class="kstep">${l.map(x => `<li class="${x.done ? 'on' : ''}" aria-label="第 ${x.n} 次"><b>${D.md(x.d)}</b><small>${esc(x.t.replace('／丈量', ''))}</small></li>`).join('')}</ol>` : '' };
  function heatInfo(v) {
    const me = v && heatOn(v) ? heat(v) : '', one = k => `<section class="card htcard${k === me ? ' me' : ''}"><h2><span class="tag hx ${HC[k] || ''}">${k}</span>${HEAT[k][0]}</h2><p><b>${HEAT[k][1]}。</b>${HEAT[k][2]}</p><p class="hint">${stepsT(k)}</p></section>`;
    sheet('溫度說明', `${me ? `<p class="lb" style="margin:0 0 8px">${esc(vname(v))}・${whyHeat(v)}</p>${one(me)}${stepRow(v)}<p class="lb" style="margin:20px 0 8px">其他溫度</p>` : ''}${Object.keys(HEAT).filter(k => k !== me).map(one).join('')}
      <p class="hint">溫度看客人什麼時候要收貨，會自動判斷，跟公司追蹤表一樣。</p><p class="hint">日期這樣排：先算他最晚哪天要下單（要收貨的日子，往前留出貨和考慮的時間），4 次都排在那天之前。有填確切日期，就照那天算。資料傳完至少隔 3 天才追；晚追了，後面會自動補上。</p><p class="hint">連續 4 次沒回，才會改成「不需要了」；中間有回就重新算。</p>`);
  }

  /* ── 客人要收貨的時間 ── */
  const soonest = v => Math.max(7, ...v.items.filter(i => i.mark !== 'maybe').map(i => ruleOf(i)['起'] || 7)), firstDay = v => openD(D.add(D.today(), soonest(v)));   // 有現貨時最快哪天能送
  const lastPre = () => { const c = promo()?.cny, o = D.add(offs()[0], -1); return c && c < D.today() ? '' : o };   // 年前最後能送的日子；過了公司的年前下訂日就沒有
  const preOk = v => { const y = cny(), l = lastPre(); return !!(y && y > D.today() && l && firstDay(v) <= l && firstDay(v) < y) };
  function season(v) {
    const w = parseDue(v.due), y = cny(); if (!w) return ''; if (w.asap) return 'rush'; if (!y || y <= D.today()) return '';
    return (w.from || '') >= y ? 'post' : (w.to || w.from) < y ? 'pre' : '';
  }
  const LIM = Object.fromEntries(WHEN.filter(x => x[1] < 1e9).map(x => [x[0], x[1]]));   // 需求時間最晚是來店後第幾天
  const SEA = { rush: ['r', '很急'], pre: ['a', '年前要'], post: ['', '年後要'] };

  /* ── 採購公告（Sales+PM 置頂訊息）：沒現貨時交期從哪天起算。過期的不用；品名有寫到的優先，沒寫到才看材質 ── */
  function leadOf(i, old) {   // old＝找已經過期的
    const l = (S.lead?.list || []).filter(x => x.until < D.today() === !!old), c = cur(i), n = c?.name || i.name, ty = c?.p.type || i.type, inn = x => !x.types || x.types.includes(ty);
    return l.find(x => x.names && new RegExp('^(?:' + x.names + ')(?![a-z])', 'i').test(n)) || l.find(x => x.mat && inn(x) && new RegExp(x.mat).test(n)) || null;
  }
  const leads = v => { const m = new Map(); for (const i of v.items) { const x = leadOf(i); if (!x || i.stock === 'yes' || own(i)) continue; const k = cur(i)?.p.name || i.name; if (!m.has(k)) m.set(k, { ...x, k, win: winOf(i, v) }) } return [...m.values()] };
  /* 追單在講的那幾件；沒現貨時哪天到：自己填的優先，再來是採購公告；查到有貨的不算 */
  const mine = v => { const m = v.items.filter(i => i.mark === 'buy' || i.mark === 'love'); return m.length ? m : v.items };
  const own = i => i.stock === 'no' && i.eta >= D.today() && i.eta !== leadOf(i)?.eta;   // 自己查到的日期
  const etaOf = i => i.stock === 'yes' ? '' : own(i) ? i.eta : leadOf(i)?.eta || '';
  const short = v => mine(v).filter(i => i.stock !== 'yes' && !ruleOf(i)['沒貨不可賣']);   // 有可能要等貨的
  const nameOf = i => cur(i)?.p.name || i.name;
  const parts = v => { const s = short(v); return { lead: s.filter(i => leadOf(i) && !own(i)), date: s.filter(i => !leadOf(i) || own(i)) } };
  const leadT = x => `採購公告：查不到可銷量時，交期從 ${D.f(x.eta)} 起算（開單到 ${D.md(x.until)} 都適用）`;

  /* ── 話術：基本版＋加句。TPL 是朕彰原本的句子；他改過的存在 S.talk，永遠優先，更新程式不會蓋掉 ── */
  const KIND = { visit: '一般回訪', pick: '猶豫款式', stock: '快決定', family: '跟家人討論', long: '很久沒聯絡', price: '覺得貴', ext: '檔期延長', new: '新檔期' };
/* 排版直接寫在公版裡：空一行＝分段，每段開頭一個符號。📢 優惠　📌 他在看的商品　🚚 貨況交期　🧾 報價　📷 照片。他在 App 存過的版本一律優先，照他排的傳 */
  const TPL = {
    visit: '〔客人名稱〕 〔早安／午安〕😊 我是新莊門市的朕彰～\n\n📌 上次您看的〔商品〕，回家量尺寸還順利嗎？\n\n📢 也附上檔期活動小整理給您參考唷~\n\n有預計收貨時間，或是想確認顏色、貨況、線上開單，隨時跟我說就好✨',
    pick: '〔客人名稱〕 〔早安／午安〕😊 我是新莊門市的朕彰～\n\n📢 附上這檔〔優惠到哪天〕的檔期優惠給您唷!\n\n📌 如果您還在款式之間猶豫，或是擔心顏色、尺寸配起來的感覺，\n可以把家裡照片或最在意的 1 個點傳給我，幫您做家配規劃讓您方便參考~\n\n確定後也能直接線上開單免跑門市唷✨',
    stock: '〔客人名稱〕 〔早安／午安〕😊 我是朕彰～\n\n📢 這檔優惠〔優惠到哪天〕，細節我整理在圖裡了。\n\n🚚 您如果有大概的入住或收貨時間，我可以先幫您看一下〔商品〕的貨況；\n\n確認好的話也能直接線上開單，省得再跑一趟門市唷✨',
    family: '〔客人名稱〕 〔早安／午安〕😊 我是新莊門市的朕彰～\n\n📢 這張是本檔期〔優惠到哪天〕的活動懶人包，方便您跟家人一起看～\n\n如果有需要我為您提供資訊的商品 or 想直接線上開單免跑一趟，隨時傳訊息給我唷！',
    long: '〔客人名稱〕 〔早安／午安〕😊 我是新莊門市的朕彰\n\n📌 想到之前您有來門市看〔商品〕，後來有找到最喜歡的款式了嗎？\n\n📢 這邊順手把〔優惠到哪天〕的優惠整理成一張圖，給您做個參考~\n\n之後不管想再了解其它款式、確認貨況，或需要線上協助，隨時為您服務唷😊',
    price: '〔客人名稱〕 〔早安／午安〕😊 我是朕彰～\n\n🧾 幫您把〔報價商品〕的折扣、贈品、運費都算進去，總共省多少整理在圖裡了。\n這檔優惠〔優惠到哪天〕。\n\n確認好的話也能直接線上開單，省得再跑一趟門市唷✨',
    ext: '〔客人名稱〕 〔早安／午安〕😊 我是新莊門市的朕彰～\n\n📢 跟您說一聲，上次分享的檔期優惠有延長唷！\n這檔〔優惠到哪天〕，細節我整理在圖裡了。\n\n📌 如果您還在考慮〔商品〕，可以趁這次再看看～\n\n想確認貨況或線上開單，隨時跟我說就好✨',
    new: '〔客人名稱〕 〔早安／午安〕😊 我是新莊門市的朕彰～\n\n📢 門市有新的檔期活動了，跟您分享一下！\n這檔優惠〔優惠到哪天〕，細節我整理在圖裡了。\n\n📌 如果您還在考慮〔商品〕，可以參考看看～\n\n想確認貨況或線上開單，隨時跟我說就好✨',
    hello: '感謝蒞臨新莊門市，我是〔今日〕服務您們的朕彰😊\n上方整理了〔今天或您〕看的〔整理內容〕，〔結尾語〕\n\n✨款式確認沒問題\n可以在Line聯繫我，為您查看貨況、線上開單，免多跑一趟唷\n\n✨想再來門市體驗\n可先訊息詢問我是否上班，方便接續幫您服務，不用重新溝通需求唷😄',
    helloPic: '想看擺在家裡的感覺，也可傳照片給我，幫您配置示意圖唷！',
    thx: '〔客人名稱〕您好，感謝您〔今日〕蒞臨新莊門市，\n我是為您服務的朕彰😊\n\n🧾 發票約七個工作天內會寄送至您留存的信箱\n\n🚚 訂單商品的預計交期為：〔預計交期〕，\n後續將由物流端致電與您聯繫安排配送日，會以週二至週六為主，\n第一通來電會與您確認到貨日期，第二通會於配送前 2 天再致電與您聯繫，\n通知當日預計抵達時段，方便您提前安排時間留意收貨唷\n屆時再麻煩您協助留意物流配送電話為 (03)260-5088 ☎️\n※順趟車配送排程，故無法指定日期及時段（週日、週一為休息日）\n\n後續商品使用上有任何問題都歡迎再詢問我，\n感謝您的訂購，很高興能為您服務😄',
    thxWeb: '〔客人名稱〕您好，收到您的款項囉 🤝🏻謝謝您的購買🙏\n已有寄送一份訂單至您的 Email，也同步提供一份訂單收據給您留存唷😊\n\n🧾 發票約七個工作天內會寄送至您留存的信箱\n\n🚚 訂單商品的預計交期為：〔預計交期〕，\n後續將由物流端致電與您聯繫安排配送日，會以週二至週六為主，\n第一通來電會與您確認到貨日期，第二通會於配送前 2 天再致電與您聯繫，\n通知當日預計抵達時段，方便您提前安排時間留意收貨唷\n屆時再麻煩您協助留意物流配送電話為 (03)260-5088 ☎️\n※順趟車配送排程，故無法指定日期及時段（週日、週一為休息日）\n\n後續商品使用上有任何問題都歡迎再詢問我，\n感謝您的訂購，很高興能為您服務😄',
    star: '另外方便的話想請您幫個小忙，\n門市好評競賽中，如果覺得我今天服務不錯也歡迎幫我留下五星好評⭐\n（有提到朕彰就可以囉！謝謝您）\nhttps://g.page/r/CSYCoYP0Y9u7EAE/review'
  };
  const HELLO = ['第一則訊息', ['hello', 'helloPic']], THX = ['購買感謝', ['thx', 'thxWeb']], STAR = ['五星好評邀請', ['star']];
  const KN = { hello: '客人剛離開', helloPic: '想看擺放（加一句）', thx: '門市購買', thxWeb: '線上付款', star: '買了、還沒買都用這則' };
  const ADD = {
    rush: ['越快越好', '🚚 如果您比較急，我可以先幫您查現貨，有現貨的話最快〔最快送貨日〕起就能安排配送～'],
    month: ['〔月〕收到', '🚚 想〔收貨月份〕收到的話要早點安排，我可以先幫您看一下〔商品〕的貨況～'],
    pre: ['年前收到', '🚚 想年前收到的話要早點安排，我可以先幫您看一下〔商品〕的貨況～'],
    post: ['先訂，年後送', '🚚 年後才要收也沒關係，可以先用這檔優惠訂下來，年後再安排送貨～'],
    later: ['先訂，晚點送', '🚚 晚一點才要收也沒關係，可以先用這檔優惠訂下來，之後再安排送貨～'],
    keep: ['免費寄倉 90 天', '🚚 我們有免費寄倉 90 天，從交期最後一天起算；想保留優惠可以安心下單，交期都可以再協助您排定～'],
    lead: ['沒現貨要等', '🚚 〔缺貨商品〕現貨賣完的話，下一批預計〔下批到貨日〕起才能排，喜歡的話我先幫您查現貨～'],
    date: ['指定日期', '🚚 幫您查過〔缺貨商品〕的貨況，最快〔下批到貨日〕起可以安排配送～'],
    home: ['幫您配示意圖', '📷 想看擺在家裡的感覺，也可傳照片給我，幫您配置示意圖唷！']
  };
  const TIME = ['rush', 'month', 'pre', 'post', 'later'], own1 = k => talk().own?.find(o => o.id === k);
  /* 可以自動帶入的欄位，分四類、四種顏色。舊名字存過的公版會自動換成新名字 */
  const FLD = [['客人', 'c1', ['客人名稱', '早安／午安']], ['商品', 'c2', ['商品', '報價商品', '缺貨商品']], ['時間', 'c3', ['最快送貨日', '收貨月份', '下批到貨日']], ['優惠', 'c4', ['優惠到哪天', '活動名稱']], ['剛離開', 'c3', ['今日', '今天或您', '整理內容', '結尾語']], ['訂單', 'c3', ['今日', '預計交期']]];
  const ONLY = { 剛離開: ['hello'], 訂單: ['thx', 'thxWeb'] };   // 只在這幾則才有資料可帶的欄位
  const FC = Object.fromEntries(FLD.flatMap(([, c, l]) => l.map(x => [x, c]))), FR = new RegExp(`〔(${Object.keys(FC).join('|')})〕`, 'g');
  const OLDF = { 名稱: '客人名稱', 問候: '早安／午安', 活動: '優惠到哪天', 最快: '最快送貨日', 月: '收貨月份', 缺貨款: '缺貨商品', 到貨: '下批到貨日' };
  const conv = (x, price) => { const y = String(x || '').replace(/〔(.+?)〕/g, (m, k) => OLDF[k] ? `〔${OLDF[k]}〕` : m); return price ? y.replaceAll('〔商品〕', '〔報價商品〕') : y };
  const talk = () => {
    const T = S.talk ||= store.get('talk', {}); if (T.v === 2 || !(T.tpl || T.add || T.own)) return T;
    for (const k in T.tpl) T.tpl[k] = conv(T.tpl[k], k === 'price'); for (const k in T.add) T.add[k] = conv(T.add[k]); (T.own || []).forEach(o => o.text = conv(o.text)); T.v = 2; return T;
  };
  const kindT = (k, x) => KIND[k] || own1(k)?.t || x?.kn || '自己聯絡';
  const sign = raw => { const me = window.partnerName?.(); return me ? raw.replaceAll('朕彰', me) : raw.replaceAll('新莊門市的朕彰', '新莊門市專員').replaceAll('您們的朕彰', '您們的門市專員').replaceAll('朕彰', '新莊門市專員') };
  const tpl = k => sign(k.startsWith('own') ? own1(k)?.text || TPL.visit : talk().tpl?.[k] || TPL[k]), addT = k => k.startsWith('own') ? own1(k)?.text || '' : talk().add?.[k.split(':')[0]] || ADD[k.split(':')[0]][1];
  const saveTalk = () => { S.talk.at = Date.now(); S.talk.v = 2; store.set('talk', S.talk); Chase.onTalk?.(S.talk) };
  /* 今天能選哪些加句：排不到的月份、過完年的「年前」自己會消失 */
  function addOpts(v) {
    const td = D.today(), y = cny(), l = [['rush', ADD.rush[0]]], end = lastPre();
    if (preOk(v)) {
      for (let k = 0; k < 3; k++) { const f = D.mk(+td.slice(0, 4), +td.slice(5, 7) + k, 1), z = D.mk(+f.slice(0, 4), +f.slice(5, 7) + 1, 0); if (f.slice(0, 7) >= y.slice(0, 7)) break; if (days(firstDay(v), z) >= 7) l.push([`month:${f.slice(0, 7)}`, `${+f.slice(5, 7)} 月收到`]) }
      l.push(['pre', ADD.pre[0]]);
    }
    l.push(y && y > td && days(td, y) <= 100 ? ['post', ADD.post[0]] : ['later', ADD.later[0]], ['keep', ADD.keep[0]]);
    const q = parts(v), ds = a => [...new Set(a.map(etaOf).filter(Boolean).sort())].map(D.md).join('、');
    if (q.lead.length) l.push(['lead', `沒現貨要等 ${ds(q.lead)}`]);   // 採購有公告的，自動帶日期
    if (q.date.length) l.push(['date', ds(q.date) ? `最快 ${ds(q.date)}` : '指定日期']);   // 沒公告的，自己查完再填
    l.push(['home', ADD.home[0]]); return [...l, ...(talk().own || []).filter(o => o.t && o.text && !o.full).map(o => [o.id, o.t])];
  }
  /* 一開始先幫他選好的加句 */
  function auto(v) {
    const s = season(v), has = new Set(addOpts(v).map(x => x[0])), m = (v.due || '').match(/^(\d{4})\/(\d{1,2})月/), mk = m && `month:${m[1]}-${m[2].padStart(2, 0)}`;
    return new Set((s === 'rush' ? ['rush'] : s === 'pre' ? [has.has(mk) ? mk : 'pre'] : s === 'post' ? ['post', 'keep'] : []).filter(k => has.has(k)));
  }
  const ORDER = {
    回去考慮款式: ['pick', 'stock', 'long'], 需求不急: ['long', 'family', 'visit'], 尺寸待測量: ['visit', 'stock', 'long'], '自主無法決定（等家人或設計師）': ['family', 'visit', 'long'],
    要再多看其他家: ['family', 'pick', 'long'], 商品款式不符合: ['long', 'pick', 'visit'], 覺得太貴: ['price', 'stock', 'long'], 商品交期太久: ['stock', 'visit', 'long'], 要客製尺寸: ['long', 'visit', 'pick'], 單純逛沒有需求: ['long', 'visit', 'family']
  };
  const WITH = { visit: ['size', 'promo'], pick: ['size', 'promo'], stock: ['quote', 'promo'], family: ['promo', 'cat'], long: ['promo'], price: ['quote'], ext: ['promo', 'quote'], new: ['promo', 'quote'] };
  const orderOf = v => ORDER[v.reason] || (v.buy === 'quote' ? ['stock', 'pick', 'long'] : ['visit', 'pick', 'long']);
  /* 每次都換一種說法：剛好換檔期或延長就用那個（不連續用兩次），不然照未下單原因排，傳過的不再選 */
  const pickKind = v => { const pk = plan(v)?.pk, L = logs(v), used = L.map(x => x.k), o = [...new Set([...orderOf(v), 'pick', 'stock', 'family', 'long', 'visit'])]; return pk && pk !== L.at(-1)?.k ? pk : o.find(k => !used.includes(k)) || o.find(k => k !== L.at(-1)?.k) };
  const sale = () => { const p = promo(); return !p ? '' : p.show >= D.today() ? `到 ${D.md(p.show)}（${wk(p.show)[1]}）` : p.ext || '好評延長' };
  const goods = v => { const l = mine(v), n = [...new Set(l.map(i => cur(i)?.p.name || i.name))]; return n.slice(0, 2).join('、') + (n.length > 2 ? '等' : '') };
  /* 把〔欄位〕換成客人的資料。沒有資料的那一行不寫；每個到貨日各一行，不同款不會混在一起。w：預覽時幫欄位上色 */
  const u0 = x => x.includes('〔預計交期〕');
  function shipT(v) {   // 跟開單頁同一套批次；分批就一批一行
    const R = g => `${D.f(g.from)} ~ ${D.f(g.to)} 區間`; if (v.id === 'demo') return R({ from: D.add(D.today(), 14), to: D.add(D.today(), 34) });
    const { gs } = batches(v), nm = g => [...new Set(g.items.map(nameOf))].join('、');
    return gs.length > 1 ? '\n' + gs.map(g => `・${nm(g)}：${R(g)}`).join('\n') : gs[0] ? R(gs[0]) : '';
  }
  function fill(v, text, mon, q = parts(v), w = (k, x) => x) {
    const h = new Date().getHours(), P = sale(), m = {}, mo = mon ? +mon.slice(5) : +(v.due || '').match(/^\d{4}\/(\d{1,2})/)?.[1] || '';
    for (const i of [...q.lead, ...q.date]) { const d = etaOf(i); if (d) (m[d] ||= new Set()).add(nameOf(i)) }
    const G = Object.keys(m).sort(), of = l => `【${[...new Set(l.flatMap(d => [...m[d]]))].join('、')}】`;
    const one = { 客人名稱: (v.line || '').trim(), '早安／午安': h < 11 ? '早安' : h < 18 ? '午安' : '晚安', 商品: wareT(v.items), 報價商品: wareT(mine(v)), 最快送貨日: ` ${D.md(firstDay(v))} `, 收貨月份: mo && ` ${mo} 月`, 優惠到哪天: P, 活動名稱: P && promo()?.name || '', 今日: '今日', 今天或您: '今天', 整理內容: '餐椅尺寸規格跟本檔活動', 結尾語: '給您參考～', 預計交期: u0(text) && shipT(v) };
    return text.split('\n').flatMap(x => {
      const u = [...x.matchAll(FR)].map(a => a[1]), put = g => x.replace(FR, (a, k) => w(k, g[k] ?? one[k]));
      if (!P && /檔期活動/.test(x) || u.some(k => k in one && k !== '客人名稱' && !one[k])) return [];
      if (u.includes('下批到貨日')) return G.map(d => put({ 缺貨商品: of([d]), 下批到貨日: ` ${D.md(d)} ` }));
      return u.includes('缺貨商品') ? G.length ? [put({ 缺貨商品: of(G) })] : [] : [put({})];
    }).join('\n');
  }
  const tidy = x => x.replace(/\n{3,}/g, '\n\n').trim(), ICON = /^\p{Extended_Pictographic}\uFE0F? */u;
  function say(v, k, add) {   // 基本版，加句放在最後一句前面
    let t = tpl(k); const P = sale(), on = addOpts(v).map(x => x[0]).filter(a => add.has(a));
    if (!P) t = t.replace('折扣、贈品、運費都算進去，總共省多少整理在圖裡了', '價格和運費都算進去，整理在圖裡了');
    let l = tidy(fill(v, t)).split('\n'); if (on.some(a => TIME.includes(a.split(':')[0]))) l = l.filter(x => !/入住或收貨時間.*貨況/.test(x));   // 已經講了時間，就不再問一次
    const plus = on.map(a => {
      const [c, mon] = a.split(':'), x = fill(v, addT(a), mon, c === 'lead' || c === 'date' ? { lead: [], date: [], [c]: parts(v)[c] } : undefined);
      return P ? x : x.replace('先用這檔優惠訂下來', '先訂下來').replace('想保留優惠可以安心下單', '可以安心下單');
    }).filter(Boolean);
    if (!l.includes('')) { l.splice(Math.max(1, l.length - 1), 0, ...plus); return l.join('\n') }   // 他改成不分段，就一行一行接
    const G = tidy(l.join('\n')).split('\n\n'), end = G.length > 1 ? G.pop() : '';
    for (const x of plus.flatMap(x => tidy(x).split(/\n+(?=\p{Extended_Pictographic})|\n\n/u))) {   // 同一個符號只出現一次：開頭一樣的接在同一段
      const m = x.match(ICON)?.[0], k = m ? G.findIndex(g => g.match(ICON)?.[0] === m) : -1; k < 0 ? G.push(x) : G[k] += '\n' + x.slice(m.length);
    }
    return [...G, end].filter(Boolean).join('\n\n');
  }

  /* ── 存 ── */
  const put = (v, f, msg) => {
    const a = plain(v.chase || {}), b = v.buy, c = v.chase ||= {}; c.log ||= []; f(c); touch(v); refresh();
    if (msg) toast(typeof msg === 'function' ? msg() : msg, () => { v.chase = a; v.buy = b; mem.delete(v.id); touch(v); refresh() });
  };
  const nextT = v => { const p = plan(v); return p ? `下次 ${dayT(p.d)}` : v.buy === 'yes' ? '不用再追了' : LOST.includes(logs(v).at(-1)?.res) ? '不用再追了' : quiet(v) >= SLEEP ? '連續 4 次沒回，不用再追了' : '先不追' };
  /* 追蹤結果：7 種，寫法跟公司追蹤表一樣，不要改字。
     觀望、約回店、約定＝一定有回；未回訊息＝沒回；已選購他家、不需要了＝有沒有回都可能，再問一次。
     成功下單、已選購他家、不需要了＝不用再追。連續 4 次（不同天）未回訊息，第 4 次自動改成不需要了。 */
  const RES = { look: '仍觀望中', visit: '已約回店／丈量', call: '約定再聯繫', other: '已選購他家', none: '不需要了' }, LOST = ['other', 'none'];
  const resT = x => x.res === 'deal' ? '成功下單' : RES[x.res] || { yes: '有回', no: '未回訊息' }[x.r] || '等回覆';
  const resN = x => x.auto ? '連續 4 次沒回，自動判定' : LOST.includes(x.res) ? (x.r === 'yes' ? '他有回' : '他沒回') : '';
  function result(done) {
    const btn = (k, x, c) => `<button class="btn ${c}" data-q="${k}">${x}</button>`;
    sheet('追蹤結果', `<p class="lb" style="margin:0 0 8px">還要繼續追</p><div class="pk">${btn('no', '未回訊息', 'line')}${btn('look', RES.look, 'line')}${btn('visit', RES.visit, 'line')}${btn('call', RES.call, 'line')}</div>
      <div class="f" id="cw" hidden style="margin-top:14px"><label for="cq">約哪一天聯絡</label><input type="date" id="cq" min="${D.add(D.today(), 1)}"><button class="btn main" data-cq style="width:100%;margin-top:10px">儲存</button></div>
      <p class="lb" style="margin:16px 0 8px">不用再追</p><div class="pk">${btn('deal', '成功下單', 'main')}${btn('other', RES.other, 'soft')}${btn('none', RES.none, 'soft')}</div>
      <div class="f" id="cl" hidden style="margin-top:14px"><span class="lb">他有回你嗎？</span><div class="two"><button class="btn line" data-h="yes">有回</button><button class="btn line" data-h="no">沒回</button></div></div>
      <p class="hint">沒回也會照時間再追，換一種說法。連續 4 次未回訊息，才會自動改成「不需要了」。</p>`, '', el => {
      let lost = '';
      el.addEventListener('click', async e => {
        const q = e.target.closest('[data-q]')?.dataset.q, h = e.target.closest('[data-h]')?.dataset.h;
        if (q === 'call' || LOST.includes(q)) {
          lost = q === 'call' ? '' : q; $('#cw', el).hidden = q !== 'call'; $('#cl', el).hidden = q === 'call';
          $$('[data-q]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.q === q)); if (lost) $('#cl .lb', el).textContent = `${RES[lost]}：他有回你嗎？`;
          return $(q === 'call' ? '#cq' : '#cl', el).scrollIntoView({ block: 'center' });
        }
        if (q) { await close(); return done(q === 'no' ? 'no' : 'yes', q === 'no' ? '' : q) }
        if (h && lost) { await close(); return done(h, lost) }
        if (e.target.closest('[data-cq]')) { const d = $('#cq', el).value; if (!d || d <= D.today()) return toast('選明天以後的日期'); await close(); done('yes', 'call', d) }
      });
    });
  }
  /* 把結果寫進最後一筆，再決定還要不要追 */
  function settle(v, c, r, res, d) {
    const z = c.log[c.log.length - 1]; z.r = r; delete z.res; delete z.auto; if (res) z.res = res; delete c.next; delete c.stop;
    if (r === 'no' && !res && quiet(v) >= SLEEP) { z.res = 'none'; z.auto = 1 }
    if (d) c.next = d; if (LOST.includes(z.res)) c.stop = 1; if (res === 'deal') v.buy = 'yes';
  }
  const said = v => { const z = logs(v).at(-1); return z.res === 'deal' ? `恭喜！${vname(v)} 改成已購買` : z.auto ? '連續 4 次沒回，改成「不需要了」' : `${resT(z)}，${nextT(v)}` };
  const answer = (v, r) => r === 'no' ? put(v, c => { settle(v, c, 'no'); mem.delete(v.id) }, () => said(v)) : result((r, q, d) => put(v, c => { settle(v, c, r, q, d); mem.delete(v.id) }, () => said(v)));

  /* ── 清單 ── */
  const all = () => Object.values(S.visits).map(v => ({ v, p: plan(v) })).filter(x => x.p);
  const hot = x => ({ rush: 0, pre: 1 }[season(x.v)] ?? 2) * 10 + 'ABCDEF'.indexOf(heat(x.v));
  const due = () => all().filter(x => x.p.d <= D.today()).sort((a, b) => hot(a) - hot(b) || a.p.d.localeCompare(b.p.d));
  const wait = () => all().filter(x => x.p.ask && x.p.d > D.today()).sort((a, b) => a.p.d.localeCompare(b.p.d));
  const soon = () => all().filter(x => !x.p.ask && x.p.d > D.today()).sort((a, b) => a.p.d.localeCompare(b.p.d));
  const rest = () => Object.values(S.visits).filter(v => !v.arch && v.buy !== 'yes' && (v.chase?.stop || quiet(v) >= SLEEP && !v.chase?.next));
  const came = v => { const n = gap(v); return n ? `${n} 天前來` : '今天來' };
  const why = v => (v.buy === 'quote' && !v.reason ? '有報價單' : v.reason || '').replace(/（.*/, '');
  const pill = v => { const s = SEA[season(v)]; return s ? `<span class="tag ${s[0]}">${s[1]}</span>` : '' };
  const PK = { new: '有新檔期', ext: '檔期有延長' };
  function row({ v, p }) {
    const today = p.d <= D.today(), late = today ? days(p.d, D.today()) : 0;
    return `<div class="rr"><button class="go" data-ch="${v.id}"><b><span>${esc(vname(v))}</span>${heatTag(v)}${pill(v)}</b><small>${esc([p.ask ? `${D.md(logs(v).at(-1).d)} 傳了，有回嗎？` : p.wait ? '先傳資料，過 3 天再追' : nthT(v, p), today && (PK[p.pk] || p.end && '檔期快結束'), why(v), late > 0 && !p.ask ? `晚了 ${late} 天` : ''].filter(Boolean).join('・'))}</small></button>${today ? `<button class="sm" data-ch="${v.id}" aria-label="${p.ask ? '記錄' : '追'} ${esc(vname(v))}">${p.ask ? '記錄' : '去追'}</button>` : `<span class="nx">${dayT(p.d)}</span>`}</div>`;
  }
  const todo = () => new Set([...due().map(x => x.v.id), ...unsent()[0].map(v => v.id)]).size;   // 底部選單的小數字
  let more = false;   // 今天要追的先列最急的 5 位，其他收起來
  const top5 = l => (more ? l : l.slice(0, 5)).map(row).join('') + (l.length > 5 ? `<button class="more" data-chm>${more ? '收起' : `還有 ${l.length - 5} 位，全部列出來`}</button>` : '');
  function wire(root) {
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-ch]'); if (b) return page(S.visits[b.dataset.ch]);
      const d = e.target.closest('[data-deal]'); if (d) return deal(S.visits[d.dataset.deal]);
      const o = e.target.closest('[data-v]'), s = e.target.closest('[data-sent]'); if (o) return visit(o.dataset.v); if (s) return setSent(S.visits[s.dataset.sent], 'yes'); if (e.target.closest('[data-more]')) { moreSend = !moreSend; refresh() } if (e.target.closest('[data-chm]')) { more = !more; refresh() }
    });
  }
  /* ── 找客人：客人提早來店，不用等追蹤日跳出來就能記「下單了」（2026-12-30 朕彰要的） ── */
  let q = '';
  const hits = () => {   // 名稱、來店日期對得上的排前面，只有需求或品項提到的排後面
    const k = flat(q), l = Object.values(S.visits).filter(v => !v.arch).sort((a, b) => b.start.localeCompare(a.start));
    const top = l.filter(v => [v.line, v.name, v.desc].some(x => flat(x).includes(k)) || dateHit(v, k));
    return [...top, ...l.filter(v => !top.includes(v) && flat([v.needs, v.memo, v.track, area(v), ...(v.items || []).map(i => i.name)].join(' ')).includes(k))];
  };
  const status = v => {
    const p = plan(v); if (p) return p.ask ? `${D.md(logs(v).at(-1).d)} 傳了，等回覆` : p.d <= D.today() ? '今天要追' : `${D.md(p.d)} 才追`;
    return !v.end ? '還沒按結束' : LOST.includes(logs(v).at(-1)?.res) ? resT(logs(v).at(-1)) : v.chase?.stop ? '先不追' : quiet(v) >= SLEEP ? '連續 4 次沒回' : '沒有排追蹤';
  };
  const found = v => { const yes = v.buy === 'yes'; return `<div class="rr"><button class="go" data-ch="${v.id}"><b><span>${esc(vname(v))}</span>${yes ? '' : heatTag(v)}</b><small>${esc([`${D.md(day0(v))} 來店`, yes ? '' : status(v), goods(v)].filter(Boolean).join('・'))}</small></button>${yes ? '<span class="nx">已下單</span>' : `<button class="sm" data-deal="${v.id}" aria-label="${esc(vname(v))} 下單了">下單了</button>`}</div>` };
  /* 有追過（或隔天以後才回來）的記一筆「成功下單」，公司追蹤表才算得到；當天就買的只改成已購買 */
  function deal(v) {
    sheet('客人下單了', `<p style="margin-top:0"><b>${esc(vname(v))}</b>・${D.md(day0(v))} 來店</p><p class="hint">記成「成功下單」，之後不會再提醒追蹤。</p>`, '<button class="btn main grow" data-ok>確定下單</button>', el => $('[data-ok]', el).onclick = async () => {
      await close();
      put(v, c => {
        if (c.log.length || gap(v) > 0) { if (c.log.at(-1)?.r !== '') c.log.push({ d: D.today(), k: '', r: '', note: '客人來店下單' }); settle(v, c, 'yes', 'deal') }
        else { v.buy = 'yes'; delete c.next; delete c.stop }
        mem.delete(v.id);
      }, `${vname(v)} 記成功下單`);
    });
  }
  function list() {
    q = '';
    const el = open('full', `<header><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>追蹤</h1>${window.Exporter ? '<button class="sm" data-exp-pool>輸出</button>' : ''}<button class="sm" data-heat>溫度說明</button></div><div class="wrap find"><div class="search">${ic.find}<input type="search" id="chq" placeholder="找客人：名稱、日期、品項" aria-label="搜尋追蹤中的客人" autocomplete="off" autocapitalize="off" enterkeyhint="search"></div></div></header><main class="wrap chs"></main>${dock('fu')}`, null, () => draw()); layers.at(-1).nav = 'fu';
    const open1 = k => k === 'l0' || k === 'ls', sec = (k, t, l, body) => l.length ? `<section class="card rem fdc lst">${foldBar(k, `${t} ${l.length} 位`, open1(k))}${foldOn(k, open1(k)) ? body || l.map(row).join('') : ''}</section>` : '';
    const draw = () => { $('.dock', el).outerHTML = dock('fu'); const [us, ub] = unsent(), r = rest(), y = el.scrollTop, l = q.trim() && hits(); if (l) return void ($('main', el).innerHTML = l.length ? `<section class="card rem fdc lst">${l.slice(0, 30).map(found).join('')}</section>${l.length > 30 ? `<p class="hint">還有 ${l.length - 30} 位，名稱打多一點。</p>` : ''}` : '<p class="empty">找不到這位客人。試試來店日期（例如 12/28）或看過的品項。</p>'); $('main', el).innerHTML = (due().length ? '' : '<p class="hint" style="margin:8px 0 14px">今天都追完了。</p>') + sec('ls', '資料還沒傳', us, ub) + sec('l0', '今天要追', due(), top5(due())) + sec('l1', '等客人回覆', wait()) + sec('l2', '之後要追', soon()) + sec('l3', '不用再追', r, r.map(v => `<div class="rr"><button class="go" data-ch="${v.id}"><b><span>${esc(vname(v))}</span></b><small>${LOST.includes(logs(v).at(-1)?.res) ? `${resT(logs(v).at(-1))}・${resN(logs(v).at(-1))}` : v.chase.stop ? '你選了先不追' : '連續 4 次沒回'}</small></button><button class="sm" data-ch="${v.id}">打開</button></div>`).join('')) + board(); el.scrollTop = y };
    el.addEventListener('click', e => { if (e.target.closest('[data-exp-pool]')) return window.Exporter?.open(); if (foldTap(e)) draw() });
    draw(); wire(el); $('[data-back]', el).onclick = () => close(); $('[data-heat]', el).onclick = () => heatInfo();
    $('#chq', el).oninput = e => { q = e.target.value; el.scrollTop = 0; draw() };
  }
  function board() {   // 還有效的採購公告，全部列出來
    const l = (S.lead?.list || []).filter(x => x.until >= D.today()).sort((a, b) => a.eta.localeCompare(b.eta)); if (!l.length) return '';
    return `<div class="ghead"><h2>沒現貨要等多久</h2></div><section class="card">${l.map(x => `<div class="lg ld"><div><b>${D.f(x.eta)} 起</b><small>${esc((x.mat ? '貓抓布沙發、' : '') + x.names.replace('|Pluffy', '').replaceAll('|', '、'))}</small><small>公告適用到 ${D.md(x.until)}</small></div></div>`).join('')}<p class="hint">來自 Sales+PM 置頂訊息，${D.md(S.lead.at)} 讀的。</p></section>`;
  }

  /* ── 一位客人 ── */
  const mem = new Map();
  const CAAC = 'https://caac.cresclab.com/';
  const lineName = v => (v.line || '').trim();   // CAAC 的名稱格式確定後改這裡
  const flyers = () => Object.values(S.prod).filter(p => p.type === '活動').flatMap(p => p.items).filter(i => { const m = i.name.match(/到(\d\d)(\d\d)\b/); if (!m) return true; const td = D.today(), y = +td.slice(0, 4), left = [y, y + 1].map(z => days(td, `${z}-${m[1]}-${m[2]}`)).find(n => n >= 0); return left <= 60 });
  const dayK = v => D.today() + (plan(v)?.pk || '');   // 換天或檔期換了，草稿就重新產生，不會傳出過期的日期
  const state = v => { if (mem.get(v.id)?.at !== dayK(v)) { const k = pickKind(v), add = auto(v); mem.set(v.id, { k, add, txt: say(v, k, add), done: new Set(), at: dayK(v) }) } return mem.get(v.id) };
  function page(v) {
    v.items ||= [];
    const el = open('full', `<header data-hb="chase1"><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>${esc(vname(v))}</h1><button class="sm" data-visit>客戶資料</button></div></header><main class="wrap snd chs"></main><div class="bar"><div class="wrap" id="cb"></div></div>`, null, () => draw());
    const main = $('main', el), grow = () => { const t = $('#cm', el); if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px' } };
    const top = (t, d, b) => `<div class="top"><div><h2>${t}</h2>${d ? `<p class="hint">${d}</p>` : ''}</div>${b}</div>`;
    function draw() {
      const y = el.scrollTop, p = plan(v), s = state(v), L = logs(v), td = D.today(), ask = p?.ask, sea = season(v), ready = by(v, 'buy', 'love').length, dims = v.items.map(cur).filter(Boolean), fl = flyers(), ld = leads(v);
      const again = p && !ask && quiet(v) ? `${PK[p.pk] && s.k === p.pk ? `上次沒回，剛好${PK[p.pk]}，這次用「${KIND[s.k]}」的說法。` : '上次沒回，這次換一種說法。'}${isLast(v, p) ? '這是第 4 次，再沒回就會改成「不需要了」。' : ''}` : '', late = p && (needD(v) ? td > (parseDue(v.due).to || '9999') : LIM[whenOf(v)] && days(day0(v), td) > LIM[whenOf(v)]) ? '已經過了他原本要收貨的時間，先問還有沒有需要。' : '';
      const endT = p?.end ? `檔期${promo()?.show === td ? '今天' : '快'}結束，這次順便提醒他。` : '', first = !L.length && p?.wait ? '商品資料還沒傳。先傳資料，過 3 天再追。' : '';
      const tip = first || [again, endT].filter(Boolean).join('') || late || (sea === 'rush' ? `很急。先查現貨，有貨最快 ${D.md(firstDay(v))} 起能送。` : sea === 'pre' ? (preOk(v) ? '年前要收。先查貨況，再請他早點決定。' : '年前已經排不到了，先跟他說，再談年後。') : sea === 'post' ? '年後才要。先用這檔優惠訂下來，免費寄倉 90 天。' : v.due || v.when ? '' : '還不確定何時要收。順便問大概什麼時候入住。');
      const W = { quote: ['參考報價', ready ? '折扣、贈品、運費、總共省多少' : '品項要先標「確定要」或「很喜歡」', ready], cat: ['產品目錄', '每件的尺寸、規格、原價', v.items.length], promo: ['活動圖', fl.length ? '這檔的優惠' : '這檔的圖過期了，要換新的', fl.length], size: ['尺寸圖', '他看過的每一件', dims.length] };
      const want = WITH[s.k] || ['promo'], keys = [...want, ...Object.keys(W).filter(k => !want.includes(k))];
      main.innerHTML = `<section class="card who"><h2>${!p ? nextT(v) : ask ? '等客人回覆' : p.d > td ? `${dayT(p.d)} 再追` : `第 ${p.n} 次追蹤${isLast(v, p) ? '（最後一次）' : ''}`}</h2><p>${esc([came(v), why(v), v.due && '要收貨：' + v.due].filter(Boolean).join('・'))}</p>${v.track || v.needs ? `<p class="hint">${esc(v.track || v.needs)}</p>` : ''}
        ${v.items.length ? `<div class="minis">${v.items.slice(0, 5).map(i => thumb(i) ? `<img ${thumb(i)} alt="${esc(i.name)}">` : '').join('')}<span>${esc(goods(v))}</span></div>` : ''}${heatBtn(v)}${stepRow(v)}${tip ? `<div class="vd ${again || late || first || endT || sea === 'pre' || sea === 'rush' ? 'warn' : ''}">${tip}</div>` : ''}</section>
       ${ld.length ? `<section class="card">${top('沒現貨要等多久', '採購公告，先查庫存再跟客人說', '<button class="btn soft" data-stock>查庫存</button>')}${ld.map(x => `<div class="lg ld"><div><b>${esc(x.k)}</b> 交期 ${D.md(x.eta)}–${D.md(D.add(x.eta, x.win))}<small>免費寄倉到 ${D.f(D.add(x.eta, x.win + 90))}・公告適用到 ${D.md(x.until)}</small></div></div>`).join('')}</section>` : v.items.some(i => leadOf(i, 1)) ? '<p class="hint">這幾款的採購公告過期了，交期先看 Sales+PM 最新的置頂訊息。</p>' : ''}
       ${ask ? `<section class="card next"><h2>${D.md(L.at(-1).d)} 傳的，結果如何？</h2><div class="two"><button class="btn main" data-r="res">選追蹤結果</button><button class="btn line" data-r="no">未回訊息</button></div></section>` : ''}
       ${ask ? '' : `<section class="card">${top('1 找到客人', '複製名稱，到 CAAC 搜尋', '<button class="btn soft" data-line>複製名稱</button>')}<a class="btn line go2" href="${CAAC}" target="_blank" rel="noopener">打開 CAAC</a></section>
       <section class="card"><h2>2 一起傳</h2><div class="wth">${keys.map((k, n) => `<button data-w="${k}" class="${n < want.length && W[k][2] ? 'on' : ''}" ${W[k][2] ? '' : 'disabled'}><b>${W[k][0]}${n < want.length && W[k][2] ? '<span class="tag g">建議</span>' : ''}</b><small>${W[k][1]}</small></button>`).join('')}</div></section>
       <section class="card">${top('3 訊息', '選基本版，再加句', '<button class="btn soft" data-talk>複製</button>')}
        <div class="scroll" data-ks>${[...Object.entries(KIND), ...(talk().own || []).filter(o => o.full && o.t && o.text).map(o => [o.id, esc(o.t)])].map(([k, t]) => `<button class="chip${k === s.k ? ' on' : ''}" data-k="${k}" aria-pressed="${k === s.k}">${t}${L.some(x => x.k === k) ? '（傳過）' : ''}</button>`).join('')}</div>
        <textarea id="cm" aria-label="訊息內容">${esc(s.txt)}</textarea>
        <p class="hint" style="margin:8px 0 0">在這裡改字，只影響這一次。<button class="lk" data-tpl>改公版</button></p>
        <p class="lb" style="margin:14px 0 0">加句</p><div class="chips">${addOpts(v).map(([k, t]) => `<button class="chip${s.add.has(k) ? ' on' : ''}" data-add="${k}" aria-pressed="${s.add.has(k)}">${esc(t)}</button>`).join('')}</div>${s.add.has('date') ? '<button class="lk ed" data-ed>改日期</button>' : ''}</section>`}
       <section class="card"><h2>追蹤紀錄</h2>${L.length ? L.map((x, n) => `<div class="lg"><b>${n + 1}</b><div>${dayT(x.d)}・${esc(kindT(x.k, x))}<span class="tag ${x.r === 'yes' ? 'g' : x.r === 'no' ? 'a' : ''}">${resT(x)}</span>${resN(x) ? `<small>${resN(x)}</small>` : ''}${x.note ? `<small>${esc(x.note)}</small>` : ''}</div></div>`).reverse().join('') : '<p class="hint" style="margin:0">還沒追過。</p>'}</section>
       <div class="two"><button class="btn line" data-date>改追蹤日</button><button class="btn line" data-stop>${v.chase?.stop || !p ? '重新開始追' : '先不追'}</button></div>`;
      $('#cb', el).innerHTML = (v.buy === 'yes' ? '' : '<button class="btn soft" data-deal>客人下單了</button>') + (ask ? `<button class="btn soft grow" data-note>補一句紀錄</button>` : `<button class="btn main grow" data-log>傳好了，記一筆</button>`);
      grow(); el.scrollTop = y; const c = $('[data-ks] .on', el); if (c) c.parentNode.scrollLeft = c.offsetLeft - 16;
    }
    const redo = () => { const s = state(v); s.txt = say(v, s.k, s.add); draw() };
    el.addEventListener('input', e => { if (e.target.id === 'cm') { state(v).txt = e.target.value; grow() } });
    el.addEventListener('click', e => {
      const h = q => e.target.closest(q), s = state(v); let b;
      if (h('[data-back]')) return close(); if (h('[data-visit]')) return visit(v.id); if (h('[data-heat]')) return heatInfo(v);
      if (b = h('[data-r]')) return answer(v, b.dataset.r);
      if (h('[data-line]')) return copy(lineName(v), '已複製，到 CAAC 搜尋客人');
      if (h('[data-talk]')) return copy(s.txt, '已複製，到 CAAC 貼上');
      if (b = h('[data-k]')) { s.k = b.dataset.k; return redo() }
      if (h('[data-ed]')) return pickDate(v);
      if (b = h('[data-add]')) { const k = b.dataset.add; if (k === 'date' && !s.add.has(k)) return pickDate(v); const tm = x => TIME.includes(x.split(':')[0]); if (s.add.has(k)) s.add.delete(k); else { if (tm(k)) [...s.add].filter(tm).forEach(x => s.add.delete(x)); s.add.add(k) } return redo() }
      if (h('[data-tpl]')) return talks(s.k); if (h('[data-stock]')) return stock(v);
      if (b = h('[data-w]')) {
        const k = b.dataset.w; if (k === 'quote') return quote(v); if (k === 'cat') { Send.state(v).kind = 'cat'; return Send.open(v) }
        if (k === 'promo') return viewer(flyers(), 0); if (k === 'size') return viewer(v.items.map(cur).filter(Boolean), 0);
      }
      if (h('[data-log]')) return record(v); if (h('[data-note]')) return memo(v); if (h('[data-deal]')) return deal(v);
      if (h('[data-date]')) return when(v);
      if (h('[data-stop]')) return plan(v) ? put(v, c => { c.stop = 1; delete c.next }, '先不追，首頁不會再提醒') : v.buy === 'yes' ? toast('這位已經購買了') : put(v, c => { delete c.stop; c.next = D.today() }, '放回今天要追');
    });
    draw(); Place.mark('c', v);   // 切去 CAAC 再回來，直接回到這一頁
  }
  /* 切去別的 App 時，把寫到一半的訊息也記著 */
  const pack = v => { const s = mem.get(v.id); return s ? { k: s.k, add: [...s.add], txt: s.txt, at: s.at } : null };
  const unpack = (v, s) => mem.set(v.id, { k: s.k, add: new Set(s.add), txt: s.txt, done: new Set(), at: s.at });
  /* 採購沒公告的品項：自己查完庫存再填最快哪天，會跟「查庫存與交期」同步 */
  function pickDate(v) {
    const l = parts(v).date;
    sheet('最快哪天能送', `<p class="hint" style="margin-top:0">查完庫存再填。有現貨、不用等的留空白。</p>${l.map(i => `<div class="f"><label for="d${i.uid}">${esc(cur(i)?.name || i.name)}</label><input type="date" id="d${i.uid}" data-eu="${i.uid}" min="${D.today()}" value="${etaOf(i)}"></div>`).join('')}`, '<button class="btn main grow" data-ok>加進訊息</button>', el => $('[data-ok]', el).onclick = async () => {
      const got = $$('[data-eu]', el).map(x => [x.dataset.eu, x.value]), any = got.some(x => x[1]);
      if (got.some(x => x[1] && x[1] < D.today())) return toast('日期已經過了，請再看一下');
      await close();
      for (const [u, d] of got) { const i = v.items.find(x => x.uid === u); if (d) { i.stock = 'no'; i.eta = d; i.stockAt = D.today() } else if (i.stock === 'no') { i.stock = ''; i.eta = '' } }
      const s = state(v); if (any) s.add.add('date'); else s.add.delete('date'); s.txt = say(v, s.k, s.add); touch(v); refresh(); toast(any ? '已加進訊息' : '沒有填日期');
    });
  }
  /* ── 我的公版話術：先選想做什麼，再點欄位組合。存一次，之後每位客人都用新的 ── */
  const GOAL = [['關心一下', ['visit', 'long']], ['提醒優惠快結束', ['ext', 'new']], ['幫他算清楚', ['price']], ['幫他先查貨', ['stock']], ['幫他拿主意', ['pick', 'family']]];
  const GOAL2 = [['跟他說交期', ['lead', 'date']], ['約收貨時間', ['rush', 'month', 'pre', 'post', 'later']], ['多幫他一點', ['keep', 'home']]];
  const drafts = new Map(), isB = k => k in TPL, isO = k => k.startsWith('own');
  const nameK = k => isB(k) ? KIND[k] || KN[k] : isO(k) ? drafts.get(k)?.t ?? own1(k)?.t ?? '' : ADD[k][0].replace('〔月〕', '幾月'), orig = k => isB(k) ? sign(TPL[k]) : isO(k) ? '' : ADD[k][1], savedT = k => isO(k) ? own1(k)?.text || '' : isB(k) ? tpl(k) : addT(k);
  const textK = k => drafts.get(k)?.text ?? savedT(k), chg = k => !isO(k) && savedT(k) !== orig(k), fldT = (x, c = FC[x]) => `<span class="tf ${c}">${x}</span>`;
  const demo = () => {   // 範例客人：看了三款，只有餐椅標「很喜歡」
    const it = (p, mark, o) => { const x = S.prod[p]?.items.find(i => i.size && i.price); return { uid: p, id: x?.id, name: x?.name || p, type: S.prod[p]?.type, mark, ...o } }, td = D.today();
    return { id: 'demo', line: '陳小姐', start: td + 'T14:00', due: D.f(D.add(td, 45)), items: [it('Florence 餐椅', 'love', { stock: 'no', eta: D.add(td, 30) }), it('泡芙3.0', 'maybe'), it('Myk', 'maybe')] };
  };
  const wrong = x => conv(x).replace(FR, '').match(/〔[^〕\n]*〕?|〕/)?.[0];
  function preview(x) {
    const h = esc(fill(demo(), x, '', undefined, (k, y) => `\u0001${FC[k]}\u0002${y.trim()}\u0003`)).replace(/\u0001(\w+)\u0002/g, '<span class="tf $1">').replaceAll('\u0003', '</span>'), b = wrong(x);
    return (b ? `<p class="hint warn" style="margin:0 0 8px">「${esc(b)}」沒有這個欄位，請刪掉，改點上面的按鈕。</p>` : '') + (h ? h.replaceAll('\n', '<br>') : '<span class="hint">還沒有內容</span>');
  }
  function tkHome(on) {
    const card = add => ([t, ks]) => { const f = [...new Set(ks.flatMap(k => [...textK(k).matchAll(FR)].map(m => m[1])))].filter(x => x !== '早安／午安'), tag = ks.some(k => drafts.has(k)) ? '<span class="tag a">還沒儲存</span>' : ks.includes(on) ? '<span class="tag">這次用的</span>' : ks.some(chg) ? '<span class="tag g">你改過</span>' : ''; return `<button class="card gk" data-g="${ks.join()}"><b>${esc(t)}${tag}</b><small>${add}${ks.map(k => esc(nameK(k))).join('・')}</small>${f.length ? `<span class="tfs">${f.map(x => fldT(x)).join('')}</span>` : ''}</button>` };
    const O = [...new Set([...(talk().own || []).map(o => o.id), ...[...drafts.keys()].filter(isO)])], full = k => drafts.get(k)?.full ?? own1(k)?.full, mineK = k => `<button class="card gk" data-g="${k}"><b>${esc(nameK(k) || '還沒取名')}${drafts.has(k) ? '<span class="tag a">還沒儲存</span>' : k === on ? '<span class="tag">這次用的</span>' : ''}</b><small>${full(k) ? '自己組的・整段訊息' : '自己組的・加在後面的一句'}</small></button>`;
    const mod = Object.keys(talk().tpl || {}).length + Object.keys(talk().add || {}).length;
    return `<h2 class="gh">客人剛離開</h2>${card('')(HELLO)}<h2 class="gh">買完之後</h2>${card('')(THX)}${card('')(STAR)}<h2 class="gh">追蹤：你想做什麼？</h2>${GOAL.map(card('')).join('')}<h2 class="gh">加在後面的一句</h2>${GOAL2.map(card('加句：')).join('')}${O.length ? `<h2 class="gh">我自己組的</h2>${O.map(mineK).join('')}` : ''}<button class="btn line" data-nw style="width:100%">＋ 自己組一段</button><button class="btn soft" data-rsall ${mod ? '' : 'disabled'} style="width:100%;margin-top:10px">全部恢復成最初版本</button><p class="hint" style="margin:8px 0 0">${mod ? '你自己組的會保留。' : '目前都是最初版本。'}</p>`;
  }
  function tkEdit(ks, k) {
    const o = isO(k), full = drafts.get(k)?.full ?? own1(k)?.full, dirt = drafts.has(k);
    return `${ks.length > 1 ? `<div class="scroll" data-tab>${ks.map(x => `<button class="chip${x === k ? ' on' : ''}" data-a="${x}" aria-pressed="${x === k}">${nameK(x)}</button>`).join('')}</div>` : ''}
     <section class="card tk">${o ? `<input data-t value="${esc(nameK(k))}" aria-label="名稱" placeholder="取個名字，例如：可以分期"><div class="seg" data-full style="margin-bottom:10px">${[[1, '整段訊息'], ['', '加在後面的一句']].map(([a, b]) => `<button type="button" data-a="${a}" class="${!!a === !!full ? 'on' : ''}" aria-pressed="${!!a === !!full}">${b}</button>`).join('')}</div>` : ''}<textarea aria-label="公版內容" placeholder="在這裡打字">${esc(textK(k))}</textarea>
      <p class="gl">點一下，放到游標的位置</p><div class="fg">${FLD.filter(g => !ONLY[g[0]] || ONLY[g[0]].includes(k)).map(([t, c, l]) => `<b>${t}</b><div>${l.map(x => `<button type="button" class="tf ${c}" data-f="${x}">${x}</button>`).join('')}</div>`).join('')}</div></section>
     <section class="card"><h2>客人會看到</h2><p class="hint" style="margin:0 0 8px">用範例客人試給你看。沒有資料的那一行，會自動不寫。</p><div class="prv">${preview(textK(k))}</div></section>
     <div class="tkb"><button class="btn line" ${o ? 'data-dl' : 'data-rs2'} ${o ? own1(k) || dirt ? '' : 'disabled' : dirt || chg(k) ? '' : 'disabled'}>${o ? '移除' : '還原'}</button><button class="btn main" data-sv>儲存</button></div>`;
  }
  const tkHead = (t, k = 'talk') => `<header data-hb="${k}"><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>${esc(t)}</h1></div></header><main class="wrap chs"></main>`;
  function talks(on) {
    const draw = () => { $('main', el).innerHTML = tkHome(on) }, el = open('full', tkHead('我的公版話術'), null, () => draw()); draw();
    el.addEventListener('click', e => {
      const h = q => e.target.closest(q); let b; if (h('[data-back]')) return close();
      if (h('[data-nw]')) return edit('自己組一段', ['own' + rid()]);
      if (h('[data-rsall]')) { const T = talk(), old = plain(T); delete T.tpl; delete T.add; for (const k of [...drafts.keys()]) if (!isO(k)) drafts.delete(k); saveTalk(); fresh(); draw(); return toast('已全部恢復成最初版本', () => { S.talk = old; saveTalk(); fresh(); draw() }) }
      if (b = h('[data-g]')) { const ks = b.dataset.g.split(','), g = [HELLO, THX, STAR, ...GOAL, ...GOAL2].find(x => x[1].join() === b.dataset.g); edit(g ? g[0] : nameK(ks[0]) || '自己組一段', ks, ks.includes(on) ? on : ks[0]) }
    });
  }
  function edit(title, ks, k = ks[0]) {
    const el = open('full', tkHead(title, 'talk1')), main = $('main', el); let at = null;
    const box = () => $('textarea', main), size = () => { const x = box(); x.style.height = 'auto'; x.style.height = x.scrollHeight + 2 + 'px' };
    const draw = () => { main.innerHTML = tkEdit(ks, k); at = null; size() };
    const keep = () => {   // 還沒儲存的先留著，切走再回來還在
      const x = box().value, t = $('[data-t]', main)?.value, full = isO(k) ? $('[data-full] .on', main).dataset.a === '1' : undefined, o = own1(k);
      if (isO(k) ? x !== (o?.text || '') || t !== (o?.t || '') || full !== !!o?.full : x !== savedT(k)) drafts.set(k, { text: x, t, full }); else drafts.delete(k);
      $('.prv', main).innerHTML = preview(x); const b = $('[data-rs2],[data-dl]', main); b.disabled = !(drafts.has(k) || (isO(k) ? o : chg(k)));
    };
    const spot = () => { if (document.activeElement === box()) at = [box().selectionStart, box().selectionEnd] };
    document.addEventListener('selectionchange', function f() { if (!el.isConnected) return document.removeEventListener('selectionchange', f); spot() });
    el.addEventListener('pointerdown', e => { spot(); if (e.target.closest('[data-f]')) e.preventDefault() }); el.addEventListener('mousedown', e => { if (e.target.closest('[data-f]')) e.preventDefault() });
    el.addEventListener('beforeinput', e => {   // 欄位一次刪掉一整個，不會剩半個括號
      const x = e.target; if (x !== box() || e.isComposing || e.inputType !== 'deleteContentBackward' || x.selectionStart !== x.selectionEnd) return;
      const m = x.value.slice(0, x.selectionStart).match(/〔([^〔〕\n]+)〕$/); if (!m || !FC[m[1]]) return;
      e.preventDefault(); x.setRangeText('', x.selectionStart - m[0].length, x.selectionStart, 'end'); spot(); size(); keep();
    });
    el.addEventListener('input', e => { if (e.target === box()) { spot(); size() } keep() });
    el.addEventListener('click', e => {
      const h = q => e.target.closest(q), T = talk(); let b;
      if (h('[data-back]')) { if (drafts.has(k)) toast('還沒儲存，內容先幫你留著'); return close() }
      if (b = h('[data-tab] button')) { k = b.dataset.a; draw(); return $('[data-tab] .on', main).scrollIntoView({ block: 'nearest', inline: 'nearest' }) }
      if (b = h('[data-full] button')) { $$('[data-full] button', main).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b) }); return keep() }
      if (b = h('[data-f]')) { const x = box(), n = x.value.length, [s, z] = at || [n, n], f = `〔${b.dataset.f}〕`; x.setRangeText(f, Math.min(s, n), Math.min(z, n), 'end'); at = [Math.min(s, n) + f.length, Math.min(s, n) + f.length]; size(); keep(); return toast(`已放進「${b.dataset.f}」`) }
      const old = plain(T), undo = () => { S.talk = old; saveTalk(); fresh(); if (el.isConnected) draw(); else refresh() };
      if (h('[data-sv]')) {
        const text = conv(box().value.trim()), bad = wrong(text); if (!text) return toast('不能是空的'); if (bad) return toast(`「${bad}」沒有這個欄位，先刪掉再儲存`);
        if (isO(k)) { const t = $('[data-t]', main).value.trim(); if (!t) { $('[data-t]', main).focus(); return toast('先取個名字') } let o = own1(k); if (!o) (T.own ||= []).push(o = { id: k }); o.t = t; o.text = text; o.full = $('[data-full] .on', main).dataset.a === '1' }
        else { const part = isB(k) ? 'tpl' : 'add'; (T[part] ||= {})[k] = text; if (text === orig(k)) delete T[part][k] }
        drafts.delete(k); saveTalk(); fresh(); draw(); return toast('已儲存，之後都用這版');
      }
      if (h('[data-rs2]')) { drafts.delete(k); delete T[isB(k) ? 'tpl' : 'add']?.[k]; saveTalk(); fresh(); draw(); toast('已還原成原本的', undo) }
      if (h('[data-dl]')) { drafts.delete(k); T.own = (T.own || []).filter(o => o.id !== k); for (const s of mem.values()) if (s.k === k) s.k = 'visit'; saveTalk(); fresh(); close().then(() => toast('已移除', undo)) }
    });
    draw();
  }
  const editHello = k => { const g = [THX, STAR].find(g => g[1].includes(k)); g ? edit(g[0], g[1], k) : edit('客人剛離開', HELLO[1]) };
  const fresh = () => { window.Send?.forget(); for (const [id, s] of mem) { const v = S.visits[id]; if (v) s.txt = say(v, s.k, s.add) } };
  function record(v) {
    const s = state(v), last = logs(v).at(-1)?.d || '', td = D.today();
    const add = (el, f) => { const note = $('#cn', el).value.trim(), d = $('#cx', el).value || td; if (d > td) return toast('追蹤日不能是以後的日期'); if (last && d < last) return toast(`不能比上一次（${D.md(last)}）早`); f({ d, k: s.k, ...(KIND[s.k] ? {} : { kn: kindT(s.k) }), r: '', note, ...(d === td && nowP() ? { p: nowP() } : {}) }) };
    sheet('記一筆', `<div class="f"><label for="cx">哪天傳的</label><input type="date" id="cx" value="${td}" max="${td}"${last ? ` min="${last}"` : ''}></div><div class="f"><label for="cn">說了什麼（可以不填）</label><textarea id="cn" placeholder="例如：先生週末量尺寸，下週再聯絡"></textarea></div><div class="f"><span class="lb">客人現在</span><div class="pk"><button class="btn main" data-g="">剛傳，等他回</button><button class="btn line" data-g="res">已經知道結果</button></div></div>`, '', el => el.addEventListener('click', e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      add(el, async x => {
        await close();
        if (b.dataset.g) return result((r, q, d) => put(v, c => { c.log.push(x); settle(v, c, r, q, d); mem.delete(v.id) }, () => said(v)));
        put(v, c => { c.log.push(x); delete c.next; delete c.stop; mem.delete(v.id) }, () => `已記錄，${D.md(plan(v).d)} 提醒你看有沒有回`);
      });
    }));
  }
  const memo = v => sheet('補一句紀錄', `<textarea id="cn" aria-label="紀錄">${esc(logs(v).at(-1).note || '')}</textarea>`, '<button class="btn main grow" data-ok>儲存</button>', el => $('[data-ok]', el).onclick = async () => { const t = $('#cn', el).value.trim(); await close(); put(v, c => { c.log.at(-1).note = t }, '已儲存') });
  const when = v => sheet('下次哪天追', `<div class="chips" style="margin:0 0 14px">${[[1, '明天'], [3, '3 天後'], [7, '1 週後'], [14, '2 週後'], [30, '1 個月後']].map(([n, t]) => `<button class="chip" data-n="${n}">${t}</button>`).join('')}</div><label for="cd" class="hint">或自己選</label><input id="cd" type="date" min="${D.today()}" value="${plan(v)?.d || ''}" style="margin-top:6px">`, '<button class="btn main grow" data-ok>儲存</button>', el => {
    el.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) $('#cd', el).value = D.add(D.today(), +b.dataset.n) });
    $('[data-ok]', el).onclick = async () => { const d = $('#cd', el).value; if (!d) return toast('先選一天'); await close(); put(v, c => { c.next = d; delete c.stop }, `改成 ${dayT(d)} 追`) };
  });
  return { tpl, editHello, pack, unpack, plan, say, addOpts, auto, leadOf, leads, leadT, talks, tkHome, tkEdit, fill, TPL, ADD, season, heat, heatTag, heatBtn, heatInfo, steps, pickKind, todo, wire, page, list, due, wait, soon, rest, KIND, forget: () => mem.clear() };
})();
