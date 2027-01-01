'use strict';
/* 自訂標籤、家裡狀況、結束參觀與追蹤資料、選購說明。共用 app.js 的工具函式，要比 app.js 先載入。 */

/* ── 標籤：可以自己加、刪、排順序，存在 conf/tags ── */
const TAG0 = {
  desc: ['一對夫妻', '情侶', '一家人', '女生', '男生', '帶媽媽', '帶爸爸', '帶小孩', '朋友同行', '第二次來'],
  need: ['貓抓布', '家裡有貓', '家裡有狗', '有小孩', '喜歡L型', '電動沙發', '要好坐支撐', '腰不好', '小坪數', '新家裝潢中', '換舊家具', '北歐風', '侘寂風', '奶油風', '無印風']
};
const tagsOf = k => S.tags?.[k] || TAG0[k];
const chipRow = g => tagsOf(g).map(t => `<button class="chip" type="button" data-t="${esc(t)}">${esc(t)}</button>`).join('') + `<button class="chip edit" type="button" data-tags="${g}">編輯標籤</button>`;
const chips = (k, g) => `<div class="chips" data-chips="${k}" data-g="${g}">${chipRow(g)}</div>`;
const one = (k, list) => `<div class="chips" data-one="${k}" style="margin-top:0">${list.map(t => `<button class="chip" type="button" data-a="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;   // 只能選一個
function tagTap(v, k, t) {   // 點標籤：組合標籤一次填入或拿掉
  const ts = t.split('、'), parts = () => (v[k] || '').split('、'), had = x => parts().some(s => s.trim() === x);
  if (ts.every(had)) v[k] = parts().filter(s => !ts.includes(s.trim())).join('、');
  else ts.filter(x => !had(x)).forEach(x => v[k] = (v[k] ? v[k].replace(/[、\s]+$/, m => m.includes('\n') ? m : '') + (/\n$/.test(v[k]) ? '' : '、') : '') + x);
}
function tagEdit(g) {
  sheet(g === 'desc' ? '客戶標籤' : '需求標籤', '<div id="tl"></div>', `<input id="tn" placeholder="新標籤" aria-label="新標籤" autocomplete="off" enterkeyhint="done"><button class="btn main" data-add>加入</button>`, el => {
    const save = l => { S.tags = { ...S.tags, [g]: l }; store.set('tags', S.tags); store.set('tagsNew', Date.now()); draw(); sync() };
    const draw = () => $('#tl', el).innerHTML = `<p class="hint" style="margin:0 0 12px">用頓號隔開可以做成組合，例如「一對夫妻、帶小孩」，點一下就全部填入。</p>${tagsOf(g).map((t, n) => `<div class="trow"><span>${esc(t)}</span><button class="ib" data-up="${n}" aria-label="把 ${esc(t)} 往前移" ${n ? '' : 'disabled'}>${ic.up}</button><button class="ib" data-del="${n}" aria-label="刪除 ${esc(t)}">${ic.x}</button></div>`).join('')}<button class="btn line" data-reset style="width:100%;margin-top:6px">換回原本的標籤</button>`;
    const add = () => {
      const i = $('#tn', el), t = i.value.split(/[、，,]/).map(s => s.trim()).filter(Boolean).join('、');
      if (!t) return i.focus(); if (tagsOf(g).includes(t)) return toast('已經有這個標籤');
      save([...tagsOf(g), t]); i.value = ''; $('.bd', el).scrollTop = 1e6;
    };
    $('[data-add]', el).onclick = add; $('#tn', el).onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) add() };
    $('#tl', el).onclick = e => {
      const u = e.target.closest('[data-up]'), d = e.target.closest('[data-del]'), l = [...tagsOf(g)];
      if (u) { const n = +u.dataset.up; [l[n - 1], l[n]] = [l[n], l[n - 1]]; save(l) }
      else if (d) { l.splice(+d.dataset.del, 1); save(l) }
      else { const b = e.target.closest('[data-reset]'); if (!b) return; if (b.dataset.sure) save([...TAG0[g]]); else { b.dataset.sure = 1; b.textContent = '再按一次，自己加的標籤會清掉' } }
    };
    draw();
  });
}

/* ── 家裡狀況：客戶頁、結束參觀都是同一份 ── */
const YN = [['yes', '有'], ['no', '沒有']];
const STAGE = ['新家未交屋', '新家剛交屋', '新家裝潢中', '新家可入住', '汰舊換新', '添購'];
const floorBox = v => `<input data-k="floor" value="${esc(v.floor)}" placeholder="送到幾樓，例如：4" aria-label="送到幾樓" inputmode="numeric" style="margin-top:8px" autocomplete="off"><div class="fls" data-fls hidden></div>`;
const houseCard = v => `<div class="f"><span class="lb">目前進度</span>${one('stage', STAGE)}</div>
    <div class="f"><span class="lb">有沒有電梯</span>${seg('lift', v, YN)}${floorBox(v)}</div>
    <div class="f"><span class="lb">是不是樓中樓</span>${seg('duplex', v, [['yes', '是'], ['no', '不是']])}</div>
    <div class="f"><span class="lb">有沒有舊家具要搬</span>${seg('old', v, YN)}${oldBox}</div>`;
function house(el, v) {   // 從別頁改完回來，畫面跟著對上
  const o = $('[data-k=floor]', el); o.hidden = v.lift !== 'no'; if (document.activeElement !== o) o.value = v.floor || ''; floorSync(el, v); oldSync(el, v);
  $$('[data-seg]', el).forEach(s => $$('button', s).forEach(b => { const on = v[s.dataset.seg] === b.dataset.a; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) }));
}

/* ── 追蹤資料：欄位跟門市客戶追蹤總表的「新增來客」一樣 ── */
const REASON = ['回去考慮款式', '需求不急', '尺寸待測量', '自主無法決定（等家人或設計師）', '要再多看其他家', '商品款式不符合', '覺得太貴', '商品交期太久', '要客製尺寸', '單純逛沒有需求'];
const WHEN = [['優惠檔期內'], ['1個月內', 31], ['1～2個月', 61], ['2～3個月', 92], ['3～6個月', 183], ['6個月以上', 1e9]];
function autoWhen(v) {   // 需求時間＝什麼時候要收貨，從來店日算到客人最早要收的那天
  const w = parseDue(v.due); if (!w) return ''; if (w.asap) return /檔期/.test(v.due) ? WHEN[0][0] : WHEN[1][0];
  const n = days(v.start.slice(0, 10), w.from || w.to); return WHEN.find(x => n <= x[1])[0];
}
const whenOf = v => v.when || autoWhen(v);
const BUYT = { yes: '已購買', quote: '報價單', think: '未下單', no: '未下單' };
const safe = s => String(s || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '').replace(/[，,、；\s]*(?:聯絡|連絡)?(?:電話|手機|號碼)*[是:：\s]*(?:\+?886|0)[\d -]{7,12}\d/g, '').replace(/\s*\n+\s*/g, ' ').trim();   // 追蹤表規定不記電話，順手拿掉
function fuNote(v) {
  const mk = v.items.filter(i => i.mark), l = v.buy === 'yes' ? picks(v) : mk.length ? mk : v.items, again = (v.desc || '').match(/第[二三四五六\d]+次來/);
  const its = l.slice(0, 4).map(i => [cur(i)?.name || i.name, i.opt].filter(Boolean).join(' ')).join('、') + (l.length > 4 ? ` 等 ${l.length} 項` : '');
  return [again?.[0], safe(v.track), safe(v.needs), its && (v.buy === 'yes' ? '已買：' : '看過：') + its].filter(Boolean).join('；');
}
const fuData = v => ({ date: v.start.slice(0, 10), who: '朕彰', line: (v.line || '').trim(), buy: BUYT[v.buy] || '', reason: v.buy === 'yes' ? '' : v.reason || '', stage: v.stage || '', when: v.buy === 'yes' ? '' : whenOf(v), sent: v.sent === 'yes', note: fuNote(v) });
const fuMiss = v => [!v.buy && '是否購買', ['think', 'no'].includes(v.buy) && !v.reason && '未下單原因'].filter(Boolean);
const fuState = v => !(v.line || '').trim() ? 'none' : fuMiss(v).length ? 'todo' : 'ok';   // none 沒有 LINE 不用追蹤、todo 還有缺、ok 填齊就算確認
function autoFu(v) {   // 參觀結束、資料齊全就自動確認；之後改了內容會跟著更新，缺了就收回
  if (!v.fv && !v.fu || !v.end) return;
  if (fuState(v) !== 'ok') { delete v.fu; return }
  const a = v.fu?.data, b = fuData(v);
  if (a && !v.when && (v.fu.due || '') === (v.due || '') && b.when) b.when = a.when || b.when;   // 交期沒改過，就不因為日子過去而重算需求時間
  if (!a || Object.keys(b).some(k => a[k] !== b[k])) v.fu = { ok: now(), due: v.due || '', data: b };
}
function fuCard(v) {
  const d = fuData(v), bought = v.buy === 'yes', row = (k, x, no, c = '') => `<div><span>${k}</span><b class="${x ? c : 'no'}">${esc(x || no)}</b></div>`;
  if (!d.line) return '<h2>追蹤表</h2><p class="hint" style="margin:0">沒有 LINE 名稱，不用進追蹤表。</p>';
  return `<h2>要放進追蹤表的內容</h2>${row('Line 名稱', d.line)}${row('購買狀態', d.buy, '還沒選')}${bought ? '' : row('未下單原因', d.reason, v.buy === 'quote' ? '可不填' : '還沒選')}${row('目前進度', d.stage, '還沒填')}${bought ? '' : row('需求時間', d.when, '還沒填，追蹤表會當 1 個月內')}${row('商品資訊', d.sent ? '已提供' : v.sent === 'skip' ? '不用傳' : '', '還沒提供')}${row('備註', d.note, '沒有內容', 'long')}
   <button class="btn soft" data-note style="width:100%;margin-top:14px">複製備註</button><p class="hint">不會帶電話和收貨地址。自動填表測試好之前，先照這裡填到追蹤總表。</p>`;
}

/* ── 結束參觀 ── */
function finish(v) {
  const end = v.end || now(), was = v.sent; if (v.buy === 'no') v.buy = 'think';
  sheet('結束參觀', `<div class="card"><div class="f"><label for="ze">結束時間</label><input id="ze" type="datetime-local" value="${end}"></div>
    <div class="f"><label for="zl">LINE 名稱</label><input id="zl" data-k="line" value="${esc(v.line)}" autocomplete="off" autocapitalize="off"></div>
    <div class="f"><span class="lb">是否購買</span>${seg('buy', v, [['yes', '已購買'], ['quote', '報價單'], ['think', '未下單']])}</div>
    <div class="f" id="why"><span class="lb">未下單原因（選最主要的）</span>${one('reason', REASON)}</div>
    <div class="f" id="whn"><span class="lb">需求時間（什麼時候要收貨）</span>${one('when', WHEN.map(x => x[0]))}<p class="hint" id="wh"></p><div id="zh"></div></div>
    <div class="f"><label for="tk">追蹤重點（會放進追蹤表備註）</label><textarea id="tk" data-k="track" placeholder="例如：在 Ele 和泡芙2.0 之間猶豫，等太太決定顏色">${esc(v.track)}</textarea></div></div>
   <div class="card"><h2>家裡狀況</h2>${houseCard(v)}<p class="hint" id="buy">收貨人、電話、地址在「開單」頁填。</p></div>
   <div class="card"><div class="f"><span class="lb">商品資訊傳了嗎（CAAC）</span>${seg('sent', v, [['yes', '已傳'], ['no', '還沒'], ['skip', '不用傳']])}</div>
    <div class="f"><span class="lb">五星好評</span>${seg('review', v, [['yes', '已留下'], ['asked', '有詢問'], ['no', '沒有問']])}</div></div>
   <div class="card fu" id="fu"></div>`,
    '<button class="btn main grow" data-ok></button>', el => {
      const vis = () => {
        $('#why', el).hidden = !['think', 'quote'].includes(v.buy); $('#whn', el).hidden = v.buy === 'yes'; $('#buy', el).hidden = v.buy !== 'yes'; house(el, v);
        $('#wh', el).textContent = v.when ? '這是你自己選的。' : autoWhen(v) ? `依預計交期「${v.due}」先選好，可以改。` : '填了預計交期會自動選。';
        $('#zh', el).innerHTML = Chase.heatBtn(v); $('#fu', el).innerHTML = fuCard(v);
        $('[data-ok]', el).textContent = v.end ? '儲存' : '完成';
      };
      bind(el, v, vis); oldWire(el, v); vis();
      $('#zh', el).onclick = e => { if (e.target.closest('[data-heat]')) Chase.heatInfo(v) };
      $('#fu', el).onclick = e => { if (e.target.closest('[data-note]')) copy(fuNote(v), '已複製備註') };
      $('[data-ok]', el).onclick = async () => {
        const x = $('#ze', el).value || end; if (x < v.start) return toast('結束時間比開始時間早，請再看一下');
        const line = (v.line || '').trim(), miss = line ? fuMiss(v) : []; v.end = x; stampSent(v, was);
        touch(v); await close(); if (v.buy === 'yes' && v.items.length && !v.ordAt) order(v); else if (needSend(v)) $('#snd')?.scrollIntoView({ block: 'center' });   // 開過單就不再跳回去，接著傳資料
        toast(miss.length ? `已完成，追蹤資料還缺：${miss.join('、')}` : needSend(v) ? '已完成。商品資料還沒傳，「追蹤」會提醒你' : line ? '已完成，追蹤資料齊全，已自動確認' : '已完成');
      };
    });
}

/* ── 選購說明與購物須知：跟客人選的品項有關的排前面。會直接給客人看，所以不寫檔期的截止日（後面的延長日期是內部資訊） ── */
function guides(v) {
  const G = S.cat?.guides || []; if (!G.length) return toast('選購說明還沒載入，請稍等一下');
  const its = (v?.items || []).map(i => `${i.type} ${i.name} ${cur(i)?.official || ''}${optsOf(i).length ? ' 電動' : ''}`);
  const hot = G.filter(g => g.m && its.some(t => new RegExp(g.m, 'i').test(t))), nm = g => esc(g.c.replace(/^通用/, ''));
  const L = [G[0], ...hot, ...G.slice(1).filter(g => !hot.includes(g))], pr = promo(), tab = !layers.length;   // 從選單打開的才有底部選單
  const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>選購說明</h1></div><div class="scroll">${L.map((g, n) => `<button class="chip" data-go="${n}">${nm(g)}</button>`).join('')}</div></div></header><main class="wrap"${tab ? '' : ' style="padding-bottom:40px"'}>
   ${pr ? `<section class="card promo" style="margin-top:8px"><h2 style="margin-bottom:4px">${esc(pr.name)}</h2>${promoEnd() ? `<p class="hint" style="margin:0 0 4px">${promoEnd()}</p>` : ''}<ul>${(pr.offers || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
   ${L.map((g, n) => `<section data-s="${n}"><div class="ghead"><h2>${nm(g)}</h2>${hot.includes(g) ? '<span class="tag g">跟選的品項有關</span>' : ''}</div><div class="igrid gd">${g.l.map(x => `<button class="shot" data-gi="${esc(x.id)}"><img loading="lazy" src="${esc(x.file)}" alt=""><div class="cap"><b>${esc(x.name)}</b></div></button>`).join('')}</div></section>`).join('')}</main>${tab ? dock('gd') : ''}`);
  if (tab) layers[layers.length - 1].nav = 'gd';
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-gi]'), c = e.target.closest('[data-go]');
    if (e.target.closest('[data-back]')) return close();
    if (c) { const s = $(`[data-s="${c.dataset.go}"]`, el); el.scrollTop += s.getBoundingClientRect().top - $('header', el).offsetHeight }
    if (b) { const g = L.find(g => g.l.some(x => x.id === b.dataset.gi)); viewer(g.l, g.l.findIndex(x => x.id === b.dataset.gi)) }
  });
}

/* ── 訊息裡的〔商品〕：只有一款寫【品名】；好幾款寫種類（餐椅、電動沙發）；電動和非電動都有就說沙發；四種以上寫「沙發、床架等家具」── */
const wareK = i => {
  const c = cur(i), n = c ? `${c.p.name} ${c.name}` : i.name || '', t = c?.p.type || i.type || '', has = (...w) => w.find(x => n.includes(x));
  if (t === '沙發') return (c ? c.p.items : [i]).some(x => optsOf(x).length || /電動/.test(`${x.name}${x.official || ''}`.replace(/非電動/g, ''))) ? '電動沙發' : '沙發';
  if (t === '腳凳・板凳') return has('板凳', '椅凳') || '腳凳';
  if (t === '中島椅・吧台椅') return has('吧台椅') || '中島椅';
  if (t === '展示・層架') return has('層架', '置物架', '邊櫃') || '收納櫃';
  if (t === '化妝桌') return has('化妝鏡') || t;
  if (t === '書桌') return has('螢幕架') || t;
  return t === '燈飾' ? '燈具' : !t || t === '新品' ? '家具' : t;
};
const wareT = (l = []) => {
  const EX = ['抱枕', '枕頭', '寢具', '居家小物', '腳凳', '螢幕架'], R = { buy: 0, love: 1 }, by = [...l].sort((a, b) => (R[a.mark] ?? 2) - (R[b.mark] ?? 2));   // 確定要、很喜歡的先說
  const main = by.filter(i => !EX.includes(wareK(i))), use = main.length ? main : by, name = [...new Set(use.map(i => cur(i)?.p.name || i.name))];   // 有大件就不提抱枕這類配件
  if (!name.length) return '商品'; if (name.length === 1) return `【${name[0]}】`;
  let k = [...new Set(use.map(wareK))]; if (k.includes('沙發')) k = [...new Set(k.map(x => x === '電動沙發' ? '沙發' : x))];
  const w = k.filter(x => x !== '家具'); if (!w.length) return '家具';
  return k.length > 3 || w.length < k.length ? `${w.slice(0, 2).join('、')}等${main.length ? '家具' : '商品'}` : w.length < 3 ? w.join('和') : `${w[0]}、${w[1]}和${w[2]}`;
};
/* ── 活動檔期（conf/promo，過期就不顯示）與交期按鈕上的字 ──
   to、cny 是內部日期，只拿來算，畫面和複製的文字都不能出現；客人看得到的是 show（公布的截止日），過了 show 就改寫 ext（好評延長、最後延長） */
const promo = () => S.promo?.to >= D.today() ? S.promo : null;
const promoEnd = () => { const p = promo(); return !p?.show || p.show < p.from ? '' : p.show >= D.today() ? `本檔活動到 ${D.md(p.show)}` : `本檔活動${p.ext || '好評延長'}` };
const ART = '<svg class="art" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="7" aria-hidden="true"><path d="M14 86L100 28l86 58M30 78v44M170 78v44M26 138c36 58 112 64 150 26"/></svg>';
function dueLabel(o) {
  const y = cny(), p = promo(), m = o.match(/^(\d+)\/(\d+月)$/);
  if (m) return +m[1] === new Date().getFullYear() ? m[2] : o;
  if (/檔期/.test(o)) return p ? '檔期內急件' : o;
  return o === '年前' ? `年前（${D.md(D.add(y, -1))} 前）` : o === '年後' ? `年後（${D.md(D.add(y, (S.rules['年後從初幾開始'] || 6) - 1))} 起）` : o;
}
