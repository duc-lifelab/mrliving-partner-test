'use strict';
/* 舊家具逐項輸入、算價、贈品、運費與樓層費。規則在「活動規則.json」，檔期在線上的 conf/promo。要比 app.js 先載入。 */

/* ── 舊家具：一格一項，按 Enter 跳下一格；存成一行一項的文字 ── */
const oldList = v => String(v.oldItems || '').split('\n').map(s => s.trim()).filter(Boolean);
const oldBox = '<div class="olds" data-olds></div>';
const oldRow = (s, n) => `<div class="orow"><i>${n + 1}</i><input data-oi value="${esc(s)}" placeholder="${n ? '下一件，沒有就不用填' : '例如：三人沙發 210 公分'}" aria-label="第 ${n + 1} 件舊家具的品項和尺寸" autocomplete="off" enterkeyhint="next"><button class="ib" type="button" data-ox aria-label="刪除第 ${n + 1} 件" ${s ? '' : 'hidden'}>${ic.x}</button><small data-oh></small></div>`;

/* 從打的字認品項、件數、大概的寬度：250、250 左右、240–250、2 米 5、8 尺、兩百五、240 以內 都可以 */
const CD = { 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }, dig = s => CD[s] ?? +s;
const oldTidy = s => String(s).normalize('NFKC').replace(/公尺/g, '米').replace(/[x×✕*]/gi, 'x').replace(/([一二兩三四五])百(?:(零)?([一二三四五六七八九])(十)?([一二三四五六七八九])?)?/g, (m, a, z, b, t, c) => CD[a] * 100 + (b ? CD[b] * (z ? 1 : 10) : 0) + (c ? CD[c] : 0));
function oldSize(s) {   // 寬（最長的一邊）和高；三個數字的第三個當高度
  let h = 0; const n = [], t = oldTidy(s).replace(/\d+(\.\d+)?\s*(張|件|個|組|把|隻|年|樓|公斤|kg|元|人)/gi, ' ');
  let u = t.replace(/(\d+(?:\.\d+)?|[一二兩三四五])\s*(?:米|m(?!m))\s*(半|\d{1,2})?/gi, (m, a, b) => ` ${dig(a) * 100 + (b === '半' ? 50 : b ? +b * (b.length < 2 ? 10 : 1) : 0)} `)
    .replace(/(\d+(?:\.\d+)?|[一二兩三四五六七八九十])\s*尺\s*(半)?/g, (m, a, b) => ` ${(dig(a) + (b ? .5 : 0)) * 30.3} `).replace(/(\d+(?:\.\d+)?)\s*mm/gi, (m, a) => ` ${a / 10} `);
  u = u.replace(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/i, (m, a, b, c) => { h = +c; return ` ${a} ${b} ` }).replace(/高\s*(?:度|約|大概)*\s*(\d{2,3}(?:\.\d+)?)/, (m, a) => { h = +a; return ' ' });
  for (const [m] of u.matchAll(/\d+(\.\d+)?/g)) if (+m >= 30 && +m <= 600) n.push(+m);
  const w = Math.max(0, ...n); return { h, w: !w ? 0 : /以內|以下|不到|未滿|最多|不超過/.test(t) ? (w === 100 && /以內|以下|最多|不超過/.test(t) ? w : w - .5) : /超過/.test(t) ? w + .5 : w };
}
function oldQty(s) {
  const t = oldTidy(s), m = t.match(/(\d{1,2}|[一二兩三四五六七八九十])\s*(?:張|件|個|組|把|隻)/) || t.match(/[^\d.\s]\s*x\s*([2-9])\s*$/); return m ? dig(m[1]) || 1 : 1;
}
const oldKind = i => { const t = i.type || ''; return /床頭櫃/.test(t) ? '櫃' : /沙發|單人椅|腳凳/.test(t) ? '沙發' : /床|兒童家具/.test(t) ? '床' : /桌|几|椅|凳/.test(t) ? '桌椅' : /櫃|層架/.test(t) ? '櫃' : '' };
const oldAt = (s, v) => { const m = v.lift === 'no' && oldTidy(s).match(/(\d{1,2}|[二兩三四五六七八九十])\s*(?:樓|F(?![a-z]))/i), f = m ? dig(m[1]) : 0; return f > 1 ? f : 0 };   // 這一格自己寫的樓層，例如「沙發 210 3 樓」
function oldLevel(v, at = 0) {   // 要收幾層：有電梯 1 層；沒電梯看樓層；樓中樓、戶外樓梯各加 1 層
  const f = at || floorOf(v), more = (v.duplex === 'yes' && !at ? 1 : 0) + (v.stairs === 'yes' ? 1 : 0);
  if (!v.lift) return { n: 0, ask: '選了有沒有電梯，就會算出金額' }; if (v.lift === 'yes') return { n: 1 + more };
  return f ? { n: f - 1 + more } : { n: 0, ask: '填了送到幾樓，就會算出金額' };
}
function oldFee(s, v) {   // 照居家先生的分級估；資料不夠就用 ask（問什麼）＋pick（可以點的答案）引導
  const t = oldTidy(s), r = (DEAL()['舊家具'] || []).find(r => new RegExp(r['詞'], 'i').test(t)), { w, h } = oldSize(s), at = oldAt(s, v), L = oldLevel(v, at), q = oldQty(s), o = { q, note: [], miss: '', ask: '', pick: [] };
  const need = (must = 1) => { o.ask = r['問']; o.pick = r['選'] || []; if (must) o.miss = r['問'] };
  if (!r) return { ...o, text: '費用另計', note: ['認不出品項，請客人拍照詢價'] };
  let one = r['層'];
  if (r['階']) {
    const m = !w && r['座'] && t.match(/(2\.5|[單雙一二兩三四五六1-6])\s*人/), g = w || (m ? DEAL()['舊家具幾人座']?.[m[1]] : r['預']), n = g ? r['階'].findIndex(x => g < x[0]) : -1, b = r['階'][n];
    if (!w) need(); if (b) { one = b[1]; const up = r['階'][n + 1]; if (b[2]) o.note.push(w ? `居家先生算${/^[\dA-Z]/.test(b[2]) ? ' ' : ''}${b[2]}` : `先照${/^[\dA-Z]/.test(b[2]) ? ' ' : ''}${b[2]}估`); if (w && up && up[1] > one && up[0] > 200 && up[0] >= b[0] && b[0] - w <= 8) o.note.push(`快到 ${b[0]} 公分了，量準一點，到了就是每層 ${$$$(up[1])}`) }
    if (r['例'] && w >= r['例'][0] && w < r['例'][1]) o.note.push(r['例'][2]);
    if (w >= 350) { o.note.push('之前有一張 410 公分的單收 $400，先抓這個價，請客人拍照確認'); o.miss = '超過 350 公分，請客人拍照確認搬運費' }
  } else if (r['高']) {
    const low = /矮/.test(t) || h && h < 160, tall = /高的|高櫃|頂天/.test(t) || h >= 160;
    if (low) one = r['高'][0]; else if (tall && w) one = r['高'][+(w >= 90)]; else need();
  } else if (r['數']) { if (!/\d{1,2}\s*(張|件|個|把|隻)|[一二兩三四五六七八九十]\s*(張|件|個|把|隻)|x\s*[2-9]\s*$/.test(t)) { need(0); o.note.push('先算 1 張') } }
  else if (r['問']) need();
  if (r['說']) o.note.push(r['說']); if (r['加'] && !oldList(v).some(x => /墊/.test(x))) o.add = r['加'];
  const B = by(v, 'buy').map(oldKind).filter(Boolean); if (r['類'] && B.length && !B.includes(r['類'])) { o.kind = 1; o.note.push('跟這次買的不同類，先確認能不能搬') }
  if (!one) return { ...o, text: o.ask ? '還差一點資訊' : '費用另計', note: o.ask ? o.note : [...o.note, '請客人拍照詢價'] };
  const each = `每層 ${$$$(one)}`; if (L.n || L.ask) o.one = one;
  if (L.ask) return { ...o, text: each, note: [L.ask, ...o.note] };
  if (!L.n) return { ...o, text: '費用另計', note: ['已經在 1 樓', ...o.note] };
  if (v.lift === 'no' && (at || floorOf(v)) > 6) return { ...o, over: 1, text: '費用另計', note: ['超過 6 樓走樓梯，要先問能不能搬', ...o.note] };
  return { ...o, fee: one * q * L.n, text: `約 ${$$$(one * q * L.n)}`, how: `${each} × ${L.n} 層${q > 1 ? ` × ${q} 件` : ''}` };
}
function oldSum(v) {   // 全部舊家具加起來；不算進商品合計
  const l = v.old === 'yes' ? oldList(v).map(s => oldFee(s, v)) : [], k = l.filter(x => x.fee), rest = l.length - k.length;
  return { l, rest, text: k.length ? `約 ${$$$(k.reduce((a, x) => a + x.fee, 0))}${rest ? `，另有 ${rest} 件費用另計` : ''}` : l.length ? '費用另計' : '' };
}
function oldHints(b, v) {
  $$('.orow', b).forEach(r => {
    const s = $('input', r).value.trim(), x = s && oldFee(s, v);
    $('[data-oh]', r).innerHTML = x ? `<b>${esc(x.text)}</b>${x.how ? `（${esc(x.how)}）` : ''}${x.note.length ? `<br>${esc(x.note.join('；'))}` : ''}${x.ask ? `<span class="oq">${esc(x.ask)}</span>` : ''}${x.pick.length || x.add ? `<span class="oc">${x.pick.map(p => `<button type="button" data-oa="${esc(p)}">${esc(p)}</button>`).join('')}${x.add ? `<button type="button" data-oadd="${esc(x.add)}">＋ ${esc(x.add)}也要搬</button>` : ''}</span>` : ''}` : '';
  });
  const t = $('[data-ot]', b), s = oldSum(v); if (t) t.innerHTML = s.l.length ? `舊家具搬運費 <b>${esc(s.text)}</b>。照居家先生的分級估，沒算進合計。` : '';
}
const oldOrder = v => { const s = oldSum(v); return s.l.length ? oldList(v).map((x, n) => `\n   ${n + 1}. ${x}（${s.l[n].fee ? `搬運費${s.l[n].text}，${s.l[n].how}` : /^每層/.test(s.l[n].text) ? s.l[n].text : '費用另計'}）`).join('') + `\n   舊家具搬運費：${s.text}。以客戶提供的照片確認為準；現場要拆卸，或搬運路徑每超過 100 公尺，費用另計。只搬到 1 樓，不回收。` : '' };
function oldSync(el, v) {   // 正在打字的時候不重畫，鍵盤才不會收起來
  const b = $('[data-olds]', el); if (!b) return; b.hidden = v.old !== 'yes';
  const same = $$('[data-oi]', b).map(x => x.value.trim()).filter(Boolean).join('\n') === oldList(v).join('\n');
  if (!b.children.length || !same) b.innerHTML = [...oldList(v), ''].map(oldRow).join('') + '<p class="hint">一格寫一件，尺寸打大概的就好，例如「沙發 250」。資料不夠時，下面會問你，直接點就會補上。' + (v.lift === 'no' ? '透天在不同樓層的，後面加上樓層，例如「沙發 210 3 樓」。' : '') + '</p><p class="osum" data-ot></p>';
  oldHints(b, v);
}
function oldWire(el, v, after) {
  const b = $('[data-olds]', el), ins = () => $$('[data-oi]', b);
  const save = () => { v.oldItems = ins().map(x => x.value.trim()).filter(Boolean).join('\n'); touch(v); after?.('oldItems') };
  const tail = () => { const l = ins(), z = l[l.length - 1]; if (z.value.trim()) z.parentElement.insertAdjacentHTML('afterend', oldRow('', l.length)) };   // 最後一格有字，就先備好下一格
  b.addEventListener('input', e => { e.stopPropagation(); $('[data-ox]', e.target.parentElement).hidden = !e.target.value; tail(); save(); oldHints(b, v) });
  b.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; e.preventDefault();
    const l = ins(), n = l.indexOf(e.target); if (e.target.value.trim()) l[n + 1]?.focus(); else e.target.blur();
  });
  b.addEventListener('click', e => {   // 點引導的答案：補進那一格；「床墊也要搬」：多開一格
    const a = e.target.closest('[data-oa],[data-oadd]'); if (!a) return; e.stopPropagation(); const i = a.dataset.oadd ? ins().pop() : $('input', a.closest('.orow'));
    i.value = a.dataset.oadd || `${i.value.trim()} ${a.dataset.oa}`; $('[data-ox]', i.parentElement).hidden = false; tail(); save(); oldHints(b, v);
  });
  b.addEventListener('click', e => { const x = e.target.closest('[data-ox]'); if (!x) return; e.stopPropagation(); x.parentElement.remove(); $$('.orow', b).forEach((r, n) => { $('i', r).textContent = n + 1; $('input', r).setAttribute('aria-label', `第 ${n + 1} 件舊家具的品項和尺寸`) }); save(); oldHints(b, v) });
  oldSync(el, v); floorWire(el, v, after);
}

/* ── 單價：自己填的 ＞ 圖庫原價 ── */
const DEAL = () => S.cat?.deal || {}, $$$ = n => '$' + Math.round(n).toLocaleString('en-US');
const nameOf = i => [cur(i)?.name || i.name, i.opt].filter(Boolean).join(' ');
const tx = i => `${i.type || ''} ${cur(i)?.name || i.name} ${cur(i)?.official || ''}`;
const hit = (re, i) => !!re && new RegExp(re, 'i').test(tx(i));
const isSofa = i => i.type === '沙發' && !/腳凳/.test(cur(i)?.name || i.name) && !(/單椅/.test(cur(i)?.name || i.name) && cur(i)?.official && !/沙發/.test(cur(i).official));
const isMain = i => !['抱枕', '枕頭', '寢具', '燈飾', '居家小物'].includes(i.type);
const yuan = s => +(String(s).match(/\$([\d,]+)/)?.[1] || '').replace(/,/g, '') || 0;
const MAIN = {   // 加購價要搭的主商品
  沙發: x => isSofa(x) || x.type === '單人椅', 主商品: x => isMain(x), 升降桌: x => /升降桌/.test(tx(x)),
  涼感枕: x => /^枕頭 .*涼感減壓記憶枕/.test(tx(x)), 高低枕: x => /^枕頭 .*高低枕/.test(tx(x)), 蝶型枕: x => /^枕頭 .*蝶型/.test(tx(x)),
  床: x => ['床架', '床墊'].includes(x.type) || x.type === '兒童家具' && /床/.test(tx(x)) && !/床底/.test(tx(x)),
};
const canOne = (i, l) => { const r = DEAL()['單顆加購']; return !!(r && promo() && hit(r['比對'], i) && i.type === '枕頭' && (i.qty || 1) === 1 && l.some(x => x !== i && MAIN['床'](x))) };   // 枕頭可以改成只加購 1 顆
function unit(i, l) {   // 一件的原價、實際單價、算不算滿額折扣
  const c = cur(i), o = optsOf(i), s = o.length ? o.find(x => x[0] === i.opt)?.[1] || '' : c?.price || '';
  const lp = s.match(/原價 (\$[\d,]+)/), list = yuan(lp ? lp[1] : s), D0 = DEAL();
  let price = yuan(s), tag = lp && /優惠價/.test(s) ? '優惠價' : '';
  const fold = i.fold ? i.fold === 'yes' : c?.fold != null && !/優惠價/.test(s) ? !!c.fold : !hit(D0['不參加滿額'], i);
  if (!fold && c?.sale && c.sale < price && promo()) { price = c.sale; tag = '單品優惠' }
  const has = k => l.some(x => x !== i && MAIN[k]?.(x)), a = (D0['加購'] || []).find(r => hit(r['比對'], i));
  if (a && price) {
    const n = a['同組'] || a['級距'] ? l.reduce((t, x) => t + (hit(a['比對'], x) ? x.qty || 1 : 0), 0) + (l.includes(i) ? 0 : i.qty || 1) : i.qty || 1, main = has(a['要有']), many = n >= (a['滿件'] || 1e9);
    if (a['級距'] ? promo() : main || many) {
      const to = a['價'] || a['表']?.[list] || Math.floor(+(list * (a['級距'] ? a['級距'][Math.min(n, a['級距'].length) - 1] : a['打'] || 1)).toFixed(2));
      if (to < price || a['級距']) { price = Math.min(price, to); tag = a['級距'] ? '家居選品優惠' : main ? '加購價' : '多件優惠' }
    }
  }
  if (i.one && !i.pay && canOne(i, l)) { price = D0['單顆加購']['價']; tag = '加購價' }
  if (i.pay) return { list: Math.max(list, i.pay), price: i.pay, fold, tag: i.pay === list ? '' : '自己填的價格' };
  if (promo() && !tag && hit(D0['買一送一'], i)) tag = '買 1 送 1，數量填付錢的顆數';
  return { list, price, fold, tag, miss: price ? '' : o.length ? '還沒選單邊或雙邊' : '還沒有價格' };
}

/* ── 運費與樓層費 ── */
function wide(i) {
  const s = cur(i) ? cur(i).label || cur(i).name : i.size || '', m = s.match(/(\d+(?:\.\d+)?)(?:-\d+(?:\.\d+)?)?\s*[x×*]/i) || [...s.matchAll(/(\d+(?:\.\d+)?)/g)].pop();
  return m ? +m[1] : 0;
}
function carry(i) {
  const n = cur(i)?.name || i.name, w = wide(i);
  const r = (DEAL()['搬運'] || []).find(r => (!r['類型'] || new RegExp(`^(${r['類型']})$`).test(i.type || '')) && (!r['品名'] || new RegExp(r['品名'], 'i').test(n)) && (!r['寬'] || w && w >= r['寬'][0] && w <= r['寬'][1]));
  return { lv: r?.['級'] || '', fl: cur(i)?.floor ?? r?.['層'] ?? 0, ok: !!r };
}
const zoneOf = v => DEAL()['地區']?.[v.city] || 0;
function shipping(v, l, net) {
  const z = zoneOf(v), T = DEAL()['運費'] || {}, free = net >= (DEAL()['免運'] || 4e4), ask = []; if (z < 0) return { fee: 0, ask: ['離島運費要另外問'], free };
  const get = (k, fr = free) => T[k][+fr][z]; let fee = 0, cu = 0;
  for (const i of l) { const { lv } = carry(i), q = i.qty || 1; if (lv === '抱枕') cu += q; else if (T[lv]) fee += get(lv, free || hit(DEAL()['免運品'], i)) * q; else ask.push(`${nameOf(i)} 的運費`) }
  if (cu) fee += get(cu > 4 ? '抱枕5顆' : '抱枕', free || net >= (DEAL()['抱枕免運'] || 2000));   // 官網抱枕、家居品頁：整張訂單商品滿 2,000，一般地區抱枕免運，非一般地區用優惠運費
  return { fee, ask, free };
}
const CN = '一二三四五六七八九十';
function floorOf(v) {
  if (+v.floor) return +v.floor; const m = String(v.addr || '').normalize('NFKC').match(/(\d+|[一二三四五六七八九十]+)\s*(?:樓|F(?![a-z]))/i); if (!m) return 0;
  if (/\d/.test(m[1])) return +m[1]; const s = m[1], k = s.indexOf('十'); return k < 0 ? CN.indexOf(s) + 1 : (k ? CN.indexOf(s[0]) + 1 : 1) * 10 + (s[k + 1] ? CN.indexOf(s[k + 1]) + 1 : 0);
}
const upFee = (i, l) => wayOf(i) || l.every(isMail) ? 0 : carry(i).fl;   // 宅配和自取不會搬上樓
const ownFloor = (v, i) => v.lift !== 'no' ? 0 : i.fl === 'self' ? 'self' : +i.fl || 0;   // 沒電梯才逐件選：self＝1 樓自提、數字＝這件放幾樓、0＝照統一的樓層
function upOne(v, i, l) {   // 一件要收幾層；自己打的樓層照打的算，樓中樓那一層只加在照統一樓層的品項
  const o = ownFloor(v, i), f = o === 'self' ? 1 : o || floorOf(v), out = v.stairs === 'yes' ? 1 : 0, one = upFee(i, l), q = i.qty || 1;
  const n = o === 'self' ? 0 : o ? o - 1 + out : (v.lift === 'no' && f ? f - 1 : 0) + (v.duplex === 'yes' ? 1 : 0) + out;
  const ask = !one || o === 'self' ? '' : v.lift === 'no' && !f ? '沒有電梯，還不知道送到幾樓' : v.lift === 'no' && f > 6 ? '6 樓以上走樓梯，要先問能不能搬' : '';
  return { i, own: o, f, n, one, q, ask, fee: ask ? 0 : one * q * n };
}
function stairs(v, l) {   // 新品的樓層費：另外付的，不算進合計
  const rows = l.map(i => upOne(v, i, l)), up = rows.filter(r => r.one), f = floorOf(v), k = [...new Set(up.map(r => r.n))], sum = (a, g) => a.reduce((x, r) => x + g(r), 0);
  return { rows, n: k.length > 1 ? 0 : k[0] ?? 0, one: sum(up, r => r.one * r.q), fee: sum(up, r => r.fee), f, mix: k.length > 1, ask: [...new Set(up.map(r => r.ask).filter(Boolean))].join('；') };
}
/* 給客人看的搬運說明：報價圖、複製文字、明細頁都用這一份。只寫每件每層多少和大概總共多少，不寫幾樓、有沒有電梯（報價單會寫），也不加進合計 */
function shortOf(i) {   // 最短的叫法：茶几、三人沙發、床墊；沙發幾人座照居家先生的寬度分界
  const n = cur(i)?.name || i.name, ty = i.type || '', w = wide(i), k = n.match(/薄墊|化妝鏡|吧台椅|中島椅|腳凳|板凳|椅凳|螢幕架|升降桌|置物架|層架|電視立架|立架|床底抽屜|成長椅|收納櫃|餐邊櫃|邊櫃/);
  if (ty === '沙發' && !/腳凳/.test(n)) return /L\s*型|貴妃/i.test(n) ? 'L 型沙發' : /中間位|轉角位/.test(n) ? '沙發' + n.match(/中間位|轉角位/)[0] : !w ? '沙發' : w < 130 ? '單人沙發' : w < 175 ? '二人沙發' : w < 193 ? '2.5 人沙發' : w < 240 ? '三人沙發' : '四人沙發';
  if (ty === '兒童家具') return k ? k[0] : /椅/.test(n) ? '兒童椅' : /桌|Tiramisu/.test(n) ? '兒童桌' : '兒童床架';
  return k ? k[0] : ty && !/・/.test(ty) ? ty : ty.split('・')[0] || n.split(' ').slice(0, 2).join(' ');
}
const oldName = s => '舊' + (oldTidy(s).replace(/^舊/, '').replace(/(搬到|送到|在|放)?\s*(\d{1,2}|[一二兩三四五六七八九十])\s*(樓|F(?![a-z]))/gi, ' ').replace(/(寬|高|深|長|約|大概|大約)*\s*\d+(\.\d+)?(\s*[x~–-]\s*\d+(\.\d+)?)*\s*(公分|cm|mm|米|m|尺)?\s*(半)?(以內|以下|以上|左右|不到|未滿|寬|高|深|長)*(?!\s*(人|張|件|個|組|把|隻|\.|\d))/gi, ' ').replace(/\s*(\d+|[一二兩三四五六七八九十])\s*(張|件|個|組|把|隻)\s*/g, ' ').replace(/\s+/g, ' ').trim() || '家具');
const MOVE_T = '搬運費另外付，沒有算在合計裡；自己搬就不收';
function moveInfo(v, sets, tags = []) {   // toks＝一件一段（換行只在段落之間）；tail＝大概總共多少與提醒
  const st = sets.map(l => stairs(v, l)), add = (m, k, n) => m.set(k, (m.get(k) || 0) + n), txt = (k, n) => k + (n > 1 ? ` ×${n}` : '');
  const N = st.map(s => s.rows.filter(r => r.one && (r.n || r.ask)).reduce((m, r) => (add(m, `新${shortOf(r.i)} ${$$$(r.one)}/層`, r.q), m), new Map())), all = [...new Set(N.flatMap(m => [...m].map(x => txt(...x))))];
  const same = all.filter(k => N.every(m => [...m].some(x => txt(...x) === k))), diff = N.flatMap((m, n) => [...m].map(x => txt(...x)).filter(k => !same.includes(k)).map(k => `${tags[n]} ${k}`));
  const O = v.old === 'yes' ? oldList(v).map(s => ({ s, ...oldFee(s, v) })) : [], M = new Map(); O.forEach(x => add(M, oldName(x.s) + (x.one ? ` ${$$$(x.one)}/層` : ' 看照片報價'), x.q));
  const neu = [...diff, ...same], old = [...M].map(x => txt(...x)); if (v.old === 'yes' && !O.length) old.push('舊家具 看照片報價'); if (!neu.length && !old.length) return null;
  const toks = [...neu.map((k, n) => k + (n < neu.length - 1 ? '、' : old.length ? '│' : '')), ...old.map((k, n) => k + (n < old.length - 1 ? '、' : ''))];
  const ask = st.map(s => s.ask).join(''), sum = st.map(s => s.fee + O.reduce((a, x) => a + (x.fee || 0), 0)), some = sum.some(Boolean) && !ask && O.every(x => x.fee || !x.one), wait = O.filter(x => !x.fee).length, lone = new Set(sum).size === 1;
  const tot = !some ? '' : lone ? `約 ${$$$(sum[0])}` : sum.map((x, n) => `${tags[n]} 約 ${$$$(x)}`).join('、');
  const tail = [tot && `搬運費總共${lone ? '' : ' '}${tot}${wait ? `（不含看照片報價的 ${wait} 件）` : ''}，`, '樓層費以實際報價單為準。', old.length && '舊家具只搬運、不回收。', O.some(x => x.kind) && '舊家具要跟這次買的同類才能搬，會先幫您確認。', (/6 樓/.test(ask) || O.some(x => x.over)) && '超過 6 樓走樓梯，要先確認能不能搬。'].filter(Boolean).join('');
  return { toks, tail, neu: neu.length, old: old.length };
}
const moveLines = (v, sets, tags) => { const m = moveInfo(v, sets, tags); return m ? [m.toks.join(''), m.tail] : [] };
/* 每件放幾樓：沒電梯才出現。照上面的樓層、1 樓自提（樓層費 50 元以內的小物）、自己打樓層 */
const flItems = v => { const l = by(v, 'buy', 'love'); return (l.length ? l : v.items).filter(i => !wayOf(i)) };
const flFee = r => r.own === 'self' ? '自己搬，不收' : !r.one ? '不收樓層費' : r.ask ? (/6 樓/.test(r.ask) ? '要先問能不能搬' : `每層 ${$$$(r.one * r.q)}`) : r.fee ? $$$(r.fee) : '不收';
function floorSync(el, v) {   // 正在打樓層的時候只改金額，鍵盤才不會收起來
  const b = $('[data-fls]', el); if (!b) return; const l = v.lift === 'no' ? flItems(v) : []; b.hidden = !l.length; if (!l.length) return void (b.innerHTML = '');
  const f = floorOf(v), rows = l.map(i => upOne(v, i, l)), typing = b.contains(document.activeElement) && document.activeElement.matches('input') && $$('[data-fu]', b).length === l.length;
  if (!typing) b.innerHTML = `<span class="lb">每件放幾樓（先照上面的統一樓層）</span>${rows.map(r => `<div class="flr" data-fu="${r.i.uid}"><p><b>${esc(nameOf(r.i))}${r.q > 1 ? ` ×${r.q}` : ''}</b><span data-ff></span></p><div class="wy"><button type="button" data-fg="">${f ? `${f} 樓` : '照上面'}</button>${r.one <= 50 ? '<button type="button" data-fg="self">1 樓自提</button>' : ''}<input data-fi inputmode="numeric" maxlength="2" value="${r.own && r.own !== 'self' ? r.own : ''}" placeholder="其他樓層" aria-label="${esc(nameOf(r.i))} 放幾樓" autocomplete="off"></div></div>`).join('')}<p class="hint">沒改的都照上面的樓層。透天可以一件一件打樓層；客人要自己搬的打 1，就不收樓層費。${v.duplex === 'yes' ? '樓中樓多的那 1 層，只加在沒有另外打樓層的品項。' : ''}</p>`;
  $$('[data-fu]', b).forEach((d, n) => { const r = rows[n]; $('[data-ff]', d).textContent = flFee(r); $$('[data-fg]', d).forEach(x => { const on = x.dataset.fg === (r.own === 'self' ? 'self' : r.own ? '-' : ''); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) }); $('[data-fi]', d).classList.toggle('on', !!r.own && r.own !== 'self') });
}
function floorWire(el, v, after) {
  const b = $('[data-fls]', el); if (!b) return; const it = e => v.items.find(i => i.uid === e.target.closest('[data-fu]')?.dataset.fu);
  const set = (i, x) => { if (x) i.fl = x; else delete i.fl; touch(v); after?.('fl'); floorSync(el, v) };
  b.addEventListener('input', e => { e.stopPropagation(); const i = it(e), x = e.target.value.normalize('NFKC').replace(/\D/g, '').slice(0, 2); if (x !== e.target.value && !e.isComposing) e.target.value = x; if (i) set(i, +x || '') });
  b.addEventListener('focusout', () => setTimeout(() => el.isConnected && !b.contains(document.activeElement) && floorSync(el, v)));
  b.addEventListener('click', e => { const g = e.target.closest('[data-fg]'); if (!g) return; e.stopPropagation(); document.activeElement?.blur?.(); const i = it(e); if (i) set(i, g.dataset.fg) });
}

/* ── 一組品項的總價 ── */
const foldOff = (A, F) => !A ? 0 : F >= A['大額'] ? F - Math.round(F * A['大額打']) : Math.floor(F / A['每滿']) * A['折'];
const foldRule = () => { const pr = promo(); return pr && pr.fold !== false && (pr.fold || DEAL()['滿額']) };
function calc(v, l) {
  const A = foldRule(), rows = l.map(i => ({ i, q: i.qty || 1, ...unit(i, l) }));
  const sum = (f, k = 'price') => rows.filter(f).reduce((a, r) => a + r[k] * r.q, 0);
  const F = sum(r => r.fold), X = sum(r => !r.fold), list = sum(() => 1, 'list');
  const off = foldOff(A, F);
  const net = F + X - off, s = shipping(v, l, net), own = v.fee !== undefined && v.fee !== '';
  return { rows, list, cut: list - F - X, off, how: off ? (F >= A['大額'] ? `滿 ${A['大額'] / 1e4} 萬 ${A['大額打'] * 10} 折` : '滿萬折千') : '', F, net, ship: own ? +v.fee : s.fee, own, free: s.free, ask: own ? [] : s.ask, miss: rows.filter(r => r.miss), total: net + (own ? +v.fee : s.fee) };
}
const by = (v, ...m) => v.items.filter(i => m.includes(i.mark));

/* ── 差多少免運：折扣後不到門檻時，算運費能省多少、再選多少家具就免運、單邊換成雙邊電動實際差多少 ── */
const FREE = () => DEAL()['免運'] || 4e4;
const lossOf = (a, b) => ({ list: b.list - a.list, pay: b.total - a.total, cut: b.cut + b.off - a.cut - a.off, ship: a.ship - b.ship });   // a 沒免運、b 免運；pay ＝ list − cut − ship
const lossText = (d, who) => `選${who}會${d.cut > 0 ? `少折 ${$$$(d.cut)}，還要` : ''}多付 ${$$$(d.ship)} 運費`;
function toFree(v, l, c = calc(v, l)) {
  const lim = FREE(); if (c.own || c.ask.length || c.miss.length || !c.net || c.net >= lim || !l.some(isMain)) return null;
  const to = shipping(v, l, lim).fee, save = c.ship - to; if (save <= 0) return null;
  const A = foldRule(), X = c.net + c.off - c.F, net = e => c.F + e - foldOff(A, c.F + e) + X; let gap = 6e4; while (gap > 0 && net(gap - 10) >= lim) gap -= 10;   // 再加多少原價就一定滿門檻
  const o = { save, to, gap, near: gap <= 15000, off: foldOff(A, c.F + gap) - c.off, pay: zoneOf(v) ? 0 : net(gap) + to - c.total, up: null };   // 非一般地區滿額還有運費，實際多付多少就不寫
  for (const i of l) {
    if (i.opt !== '單邊電動' || i.pay || !optsOf(i).some(x => x[0] === '雙邊電動')) continue;
    const c2 = calc(v, l.map(x => x === i ? { ...i, opt: '雙邊電動' } : x)), d = lossOf(c, c2); if (c2.net >= lim && !c2.ask.length && d.pay > 0 && d.list > d.pay && (!o.up || c2.total < o.up.c.total)) o.up = { i, c: c2, d };
  }
  return o;
}
const freeText = o => o.near ? `再選 ${$$$(o.gap)} 的家具，運費${o.to ? `就少 ${$$$(o.save)}` : ` ${$$$(o.save)} 就免了`}${o.pay ? `，實際只多付 ${$$$(o.pay)}` : ''}` : `商品折扣後滿 ${$$$(FREE())}，運費${o.to ? '可以少' : '可以省'} ${$$$(o.save)}`;

/* ── 贈品：依「確定要」的品項帶出，「很喜歡」的先預告；小圖示點進去左右滑著挑 ── */
const PILL = () => DEAL()['抱枕贈品'] || {};
const giftKinds = () => [{ k: 'c', t: '抱枕', why: '買沙發搭配家具送', L: PILL()['款式'] || [], def: 1 }, ...(DEAL()['單品贈品'] || []).map(r => ({ k: r['鍵'], t: r['名'], why: r['因'], L: r['選'], r }))];
function gifts(v, l) {   // 各送幾個：c 抱枕、m 床墊送的枕頭、b 枕頭買一送一、k 兒童床墊
  const G = PILL(), pr = promo(), o = { c: 0, m: 0, b: 0, k: 0, need: 0 }; if (!pr) return o;
  for (const r of DEAL()['單品贈品'] || []) if (!r['檔期贈品'] || pr.gift !== false) o[r['鍵']] = l.filter(i => new RegExp(`^(${r['類型']})$`).test(i.type || '') && hit(r['比對'], i) && !(r['鍵'] === 'b' && i.one && canOne(i, l))).reduce((a, i) => a + (i.qty || 1), 0);
  if (pr.gift === false) return o;
  const sofa = l.some(isSofa), fur = l.filter(i => !isSofa(i) && (G['家具類型'] || []).includes(i.type) && !hit(G['不算'], i)), worth = fur.reduce((a, i) => a + unit(i, l).list * (i.qty || 1), 0);
  const c = sofa && fur.length ? worth >= G['兩顆'] ? 2 : 1 : 0;
  return { ...o, c, need: c === 1 ? G['兩顆'] - worth : 0, sofa };
}
const gname = s => s.replace(/ \d+(\.\d+)?x[\dx.-]+$/, '').replace(/ 單人加大.*$/, '');
const gshort = s => gname(s).replace(/ 抱枕 (貓抓布|米麻布)?/, ' ');
const noGift = (v, k) => !!(v.gift?.no || v.gift?.off?.[k]);
const stockOf = (v, x) => v.gift?.st?.[x] ?? v.gift?.c?.find(g => g.name === x)?.st ?? '';
function chosen(v, g, n) {   // 這種贈品的 n 個各是哪一款；還沒挑的：抱枕先用預設色，其他留空
  const s = (Array.isArray(v.gift?.[g.k]) ? v.gift[g.k] : []).map(x => x.name).filter(x => g.L.includes(x));
  return Array.from({ length: n }, (_, i) => g.L.length === 1 ? g.L[0] : s[i] || (g.def ? g.L[0] : ''));
}
const tally = l => Object.entries(l.reduce((a, x) => (a[x] = (a[x] || 0) + 1, a), {}));
function giftList(v, l = picks(v)) {
  const q = gifts(v, l), o = [];
  for (const g of giftKinds()) {
    if (!q[g.k] || noGift(v, g.k)) continue;
    for (const [x, n] of tally(chosen(v, g, q[g.k]))) {
      const st = stockOf(v, x), d = g.k === 'c' && x === g.L[0], own = g.k === 'c' && !d;
      if (!x) { o.push({ k: g.k, t: `${g.t}（款式還沒選）`, q: n, note: g.why, ask: `贈品${g.t}：請客人選款式` }); continue }
      const note = own || d ? [d ? '預設色' : '客人指定', st === 'yes' ? '已確認有現貨' : st === 'no' ? '目前沒貨，要再確認' : own ? '現貨還沒確認' : ''] : [g.why, st === 'yes' ? '已確認有現貨' : st === 'no' ? '目前沒貨，要再確認' : ''];
      const bad = st === 'no' || own && st !== 'yes';
      o.push({ k: g.k, x, t: gname(x), q: n, note: note.filter(Boolean).join('，'), own, ask: bad ? `贈品 ${gname(x)}：${st === 'no' ? '沒貨，請客人換一款' : '先查有沒有現貨'}` : '' });
    }
  }
  return o;
}
const giftText = (v, l) => giftList(v, l).map((g, n) => `${n + 1}. ${g.t} ×${g.q}（${g.note}）`).join('\n');
const gimg = x => { const p = S.byName?.[x]; return p ? `<img ${src(p.id)} alt="">` : `<span class="ni">${ic.gift}</span>` };
function giftCard(v) {   // 一列小圖示；還沒選款式的排前面，只是預告的排後面
  const rank = g => (q[g.k] ? 1 : 3) - (chosen(v, g, q[g.k] || up[g.k]).includes('') && !noGift(v, g.k) ? 1 : 0);
  const l = by(v, 'buy'), q = gifts(v, l), up = gifts(v, by(v, 'buy', 'love')), K = giftKinds().filter(g => up[g.k]).sort((a, b) => rank(a) - rank(b));
  const nx = up.c > q.c && q.c ? `加上很喜歡的品項，抱枕會送到 ${up.c} 顆。` : q.need > 0 ? `家具原價再加 ${$$$(q.need)}，抱枕可以送到 2 顆。` : q.sofa && !up.c && promo() && promo().gift !== false ? '再搭一件家具，就送抱枕 1 顆。' : '';
  if (!K.length) return nx ? `<div class="gift"><p class="hint">${nx}</p></div>` : '';
  const sure = K.some(g => q[g.k]), todo = K.some(g => !q[g.k]), gl = sure ? giftList(v, l) : [];
  return `<div class="gift"><h3>贈品${gl.length ? '<button data-gcopy>複製</button>' : ''}</h3><div class="gr">${K.map(g => {
    const n = q[g.k] || up[g.k], no = noGift(v, g.k), c = chosen(v, g, n), wait = c.includes('');
    return `<button class="gi${q[g.k] ? '' : ' may'}${no ? ' no' : ''}" data-gk="${g.k}" aria-label="${g.t} ${n} 個，${no ? '不送' : wait ? '還沒選款式' : gshort(c[0])}">${c[0] ? gimg(c[0]) : `<span class="ni">${ic.gift}</span>`}<span>${g.t} ×${n}<small${wait && !no ? ' class="w"' : ''}>${no ? '不送' : wait ? '點我選' : g.L.length > 1 ? tally(c).map(([x, k]) => esc(gshort(x)) + (k > 1 && c.length > k ? ` ×${k}` : '')).join('、') : g.why}</small></span></button>`;
  }).join('')}</div>${todo || nx ? `<p class="hint">${todo ? '虛線的要等「很喜歡」的品項改成「確定要」才會送，可以先選。' : ''}${nx}</p>` : ''}</div>`;
}
function giftPick(v, k) {   // 一頁一款，左右滑；按「確定」才存
  const g = giftKinds().find(x => x.k === k), n = Math.max(gifts(v, by(v, 'buy'))[k], gifts(v, by(v, 'buy', 'love'))[k]), one = g.L.length === 1;
  let sel = one ? Array(n).fill(g.L[0]) : (Array.isArray(v.gift?.[k]) ? v.gift[k] : []).map(x => x.name).filter(x => g.L.includes(x)).slice(0, n);
  const st = Object.fromEntries(g.L.map(x => [x, stockOf(v, x)])), cnt = x => sel.filter(y => y === x).length;
  const first = Math.max(0, g.L.indexOf(sel[0]));
  sheet(`贈品：${g.t} ×${n}`, `<p class="hint" style="margin:0 0 8px" data-gh></p><div class="gpg" data-gpg>${g.L.map((x, i) => `<section data-gi="${i}"><button class="gph" data-gt aria-label="選 ${esc(gname(x))}">${gimg(x)}<span class="ck">${ic.ok}</span></button><b>${esc(gname(x))}</b><div class="gct" data-gct></div></section>`).join('')}</div>${one ? '' : `<div class="dots" data-dots>${g.L.map(() => '<i></i>').join('')}</div>`}`,
    `<button class="btn line" data-no>${noGift(v, k) ? '還是要送' : '客人不要'}</button><button class="btn main grow" data-ok>確定</button>`, s => {
      const box = $('[data-gpg]', s), pages = $$('[data-gi]', s);
      const dot = () => { const p = Math.round(box.scrollLeft / (box.scrollWidth / g.L.length)); $$('[data-dots] i', s).forEach((d, i) => d.classList.toggle('on', i === Math.min(p, g.L.length - 1))) };
      const draw = () => {
        $('[data-gh]', s).textContent = one ? `${g.why}，固定這一款。` : `${g.why}，${g.L.length} 款可以選，左右滑。已選 ${sel.length}／${n}${g.def && sel.length < n ? '，沒選的用預設色' : ''}`;
        pages.forEach((p, i) => {
          const x = g.L[i], c = cnt(x); p.classList.toggle('on', c > 0); $('[data-gt]', p).setAttribute('aria-pressed', c > 0);
          $('[data-gct]', p).innerHTML = `${n > 1 && c && !one ? `<div class="qty"><button data-gm="-1" aria-label="少一個">−</button><b>${c}</b><button data-gm="1" aria-label="多一個">＋</button></div>` : ''}<div class="seg" data-gst>${[['yes', '有現貨'], ['no', '沒貨']].map(([a, b]) => `<button data-a="${a}" class="${st[x] === a ? 'on' : ''}" aria-pressed="${st[x] === a}">${b}</button>`).join('')}</div>`;
        });
      };
      const add = x => { if (st[x] === 'no') return toast('這款標了沒貨，先選別款'); if (n === 1) sel = [x]; else if (sel.length >= n) return toast(`已經選滿 ${n} 個，先取消一款`); else sel.push(x) };
      const cut = x => sel.splice(sel.lastIndexOf(x), 1);
      box.addEventListener('scroll', dot, { passive: true });
      s.addEventListener('click', e => {
        const h = q => e.target.closest(q), x = g.L[h('[data-gi]')?.dataset.gi];
        if (h('[data-no]')) { const off = !noGift(v, k), o = v.gift?.no ? Object.fromEntries(giftKinds().map(y => [y.k, true])) : { ...v.gift?.off }; if (off) o[k] = true; else delete o[k]; v.gift = { ...v.gift, no: false, off: o }; touch(v); return close() }
        if (h('[data-ok]')) { const o = { ...v.gift?.off }; delete o[k]; v.gift = { ...v.gift, st: { ...v.gift?.st, ...st }, [k]: sel.map(name => ({ name })), ...(v.gift?.no ? {} : { off: o }) }; touch(v); return close() }
        if (!x) return;
        if (h('[data-gst] button')) { const a = h('[data-a]').dataset.a; st[x] = st[x] === a ? '' : a; if (st[x] === 'no' && !one && cnt(x)) { sel = sel.filter(y => y !== x); toast('沒貨，已取消這一款') } }
        else if (h('[data-gm]')) +h('[data-gm]').dataset.gm > 0 ? add(x) : cut(x);
        else if (h('[data-gt]') && !one) cnt(x) ? sel = sel.filter(y => y !== x) : add(x);
        else return;
        draw();
      });
      $$('.gph img', s).forEach((m, i) => { const id = S.byName[g.L[i]].id; pic(id).then(() => pic(id, 1)).then(u => m.src = u).catch(() => { }) });   // 先小圖，再換清楚的
      draw(); requestAnimationFrame(() => { box.scrollLeft = first * box.scrollWidth / g.L.length; dot() });
    });
}

/* ── 算價卡片：確定要＝價格 1、加上很喜歡＝價格 2、考慮中不算 ── */
const brief = c => [c.list !== c.total && `原價 ${$$$(c.list)}`, c.cut > 0 && `優惠價與加購價省 ${$$$(c.cut)}`, c.off && `${c.how}省 ${$$$(c.off)}`, c.ask.length ? '運費要確認' : c.ship ? `運費 ${$$$(c.ship)}` : '免運費'].filter(Boolean).join('，');
const lost = c => c.miss.length ? `<p class="hint warn">還沒算進去：${c.miss.map(r => esc(nameOf(r.i)) + '（' + r.miss + '）').join('、')}</p>` : '';
function moneyCard(v) {
  const b = by(v, 'buy'), l = by(v, 'love'), m = by(v, 'maybe').length, non = v.items.filter(i => !i.mark).length; if (!v.items.length) return '';
  const B = calc(v, b), A = calc(v, [...b, ...l]), st = stairs(v, b.length ? b : l);
  const each = l.length > 1 && b.length ? l.map(i => { const x = calc(v, [...b, i]); return `<div class="add"><span>＋ ${esc(nameOf(i))}</span><b>${unit(i, [...b, i]).miss ? '還沒有價格' : `${$$$(x.total)}<small>多 ${$$$(x.total - B.total)}</small>`}</b></div>` }).join('') : '';
  return `<div class="ghead" style="margin:0 0 10px"><h2>算價</h2>${b.length + l.length ? '<button data-bill>看明細</button>' : ''}</div>${b.length + l.length ? '<button class="btn soft" data-quote style="width:100%;margin:0 0 12px">參考報價圖</button>' : ''}
   ${b.length ? `<div class="sum on"><span>確定要（${b.length} 項）</span><b>${$$$(B.total)}</b><small>${brief(B)}</small></div>${lost(B)}` : '<p class="hint" style="margin:0 0 8px">品項標「確定要」就會算出總價。</p>'}
   ${l.length ? `<div class="sum"><span>${b.length ? `再加很喜歡（${l.length} 項）` : `很喜歡的（${l.length} 項）`}</span><b>${$$$(A.total)}</b><small>${b.length ? `多 ${$$$(A.total - B.total)}；` : ''}${brief(A)}</small></div>${lost({ miss: A.miss.filter(r => l.includes(r.i)) })}${each}` : ''}
   <p class="hint">${[m && `考慮中 ${m} 項不計入`, non && `${non} 項還沒標狀態，也不計入`, !v.city && '還沒選居住地，運費先用一般地區算', !promo() && '目前沒有檔期折扣'].filter(Boolean).map(x => x + '。').join('')}</p>
   ${st.fee || st.ask ? `<p class="hint">${st.ask ? st.ask + '。' : ''}${st.fee ? `樓層費約 ${$$$(st.fee)}（${st.mix ? '各件樓層不同' : `${st.n} 層，每層 ${$$$(st.one)}`}），另外付，沒算在上面。` : ''}</p>` : ''}${giftCard(v)}`;
}
function moneyTap(e, v) {   // 卡片上的按鈕；有處理到就回 true
  const h = s => e.target.closest(s);
  if (h('[data-bill]')) bill(v); else if (h('[data-quote]')) quote(v);
  else if (h('[data-gk]')) giftPick(v, h('[data-gk]').dataset.gk);
  else if (h('[data-gcopy]')) copy('贈品：\n' + giftText(v, by(v, 'buy')), '已複製贈品');
  else return false;
  return true;
}

/* ── 明細：可以直接拿給客人看，也可以改單價、運費 ── */
function bill(v) {
  let two = !by(v, 'buy').length;
  const set = () => two ? by(v, 'buy', 'love') : by(v, 'buy');
  const el = open('full', `<header><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>價格明細</h1></div></header><main class="wrap" id="bl"></main><div class="bar"><div class="wrap"><button class="btn main grow" data-quote>參考報價圖</button><button class="btn line" data-cq>複製文字</button></div></div>`, null, () => draw());
  const draw = () => {
    const c = calc(v, set()), tip = toFree(v, set(), c), mv = moveLines(v, [set()]), tab = by(v, 'buy').length && by(v, 'love').length, r = (k, x, cls = '') => `<div class="ln ${cls}"><span>${k}</span><b>${x}</b></div>`;
    $('#bl', el).innerHTML = `${tab ? `<div class="seg" style="margin:10px 0">${[[0, '確定要'], [1, '加上很喜歡']].map(([a, t]) => `<button data-two="${a}" class="${+two === a ? 'on' : ''}" aria-pressed="${+two === a}">${t}</button>`).join('')}</div>` : ''}
     <section class="card">${c.rows.map(x => `<button class="bi" data-pay="${x.i.uid}"><span><b>${esc(nameOf(x.i))}</b><small>${[x.q > 1 && `${x.q} 件`, x.tag, canOne(x.i, set()) && !x.i.one && `只要 1 顆可改加購價 ${$$$(DEAL()['單顆加購']['價'])}`, promo() && !x.fold && '不參加滿額折扣'].filter(Boolean).join('・')}</small></span><b class="${x.miss ? 'no' : ''}">${x.miss ? esc(x.miss) : $$$(x.price * x.q)}${x.list > x.price ? `<s>${$$$(x.list * x.q)}</s>` : ''}</b></button>`).join('')}</section>
     <section class="card">${r('原價合計', $$$(c.list))}${c.cut > 0 ? r('優惠價與加購價', '−' + $$$(c.cut)) : ''}${c.off ? r(c.how, '−' + $$$(c.off)) : ''}${r('商品折扣後', $$$(c.net))}<button class="ln" data-fee><span>運費${c.own ? '（自己填的）' : ''}</span><b>${c.ask.length ? '要確認' : c.ship ? $$$(c.ship) : '免運'}</b></button>${r('合計', $$$(c.total), 'tt')}${lost(c)}${c.ask.length ? `<p class="hint warn">要先確認：${c.ask.map(esc).join('、')}</p>` : ''}
     ${tip?.up ? `<p class="hint warn"><b>換成雙邊電動，實際只多 ${$$$(tip.up.d.pay)}</b>（定價差 ${$$$(tip.up.d.list)}）。${lossText(tip.up.d, '單邊')}。</p>` : ''}${tip ? `<p class="hint warn">${freeText(tip)}。</p>` : ''}
     <p class="hint">點品項可以改單價，點運費可以改金額。${c.free || c.own || tip ? '' : `商品折扣後滿 ${$$$(DEAL()['免運'] || 4e4)}，一般地區免運。`}</p>${mv.length ? `<div class="mvn"><p>${MOVE_T}</p>${mv.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}</section>`;
  };
  el.addEventListener('click', e => {
    const h = s => e.target.closest(s);
    if (h('[data-back]')) return close(); if (h('[data-two]')) { two = !!+h('[data-two]').dataset.two; return draw() }
    if (h('[data-quote]')) return quote(v);
    if (h('[data-cq]')) return copy(quoteText(v, set()), '已複製報價');
    if (h('[data-pay]')) return payEdit(v, v.items.find(i => i.uid === h('[data-pay]').dataset.pay));
    if (h('[data-fee]')) sheet('運費', `<div class="f"><label for="fe">運費金額</label><input id="fe" inputmode="numeric" value="${esc(v.fee ?? '')}" placeholder="空白就自動算" autocomplete="off"></div>`, '<button class="btn main grow" data-ok>儲存</button>', s => $('[data-ok]', s).onclick = () => { const x = $('#fe', s).value.replace(/[^\d]/g, ''); if (x) v.fee = +x; else delete v.fee; touch(v); close() });
  });
  draw();
}
function payEdit(v, i) {
  const u = unit({ ...i, pay: 0, fold: '' }, v.items.filter(x => x !== i)), can = canOne(i, v.items); let f = i.fold || '', one = !!i.one;
  sheet('單價', `<p style="margin-bottom:12px"><b>${esc(nameOf(i))}</b></p><div class="f"><label for="py">一件多少錢</label><input id="py" inputmode="numeric" value="${i.pay || ''}" placeholder="${u.price ? `空白就用 ${$$$(u.price)}` : '例如：25990'}" autocomplete="off"></div>
   ${can ? `<div class="f"><span class="lb">枕頭怎麼買</span><div class="seg" data-pil>${[['', `買 1 送 1，${$$$(u.list)}`], ['1', `只加購 1 顆 ${$$$(DEAL()['單顆加購']['價'])}`]].map(([a, b]) => `<button data-a="${a}" class="${!!a === one ? 'on' : ''}">${b}</button>`).join('')}</div></div>` : ''}
   <div class="f"><span class="lb">滿額折扣</span><div class="seg" data-ff>${[['', `自動（${u.fold ? '參加' : '不參加'}）`], ['yes', '參加'], ['no', '不參加']].map(([a, b]) => `<button data-a="${a}" class="${f === a ? 'on' : ''}">${b}</button>`).join('')}</div></div>`, '<button class="btn main grow" data-ok>儲存</button>', s => {
    if (can) $('[data-pil]', s).onclick = e => { const b = e.target.closest('button'); if (!b) return; one = !!b.dataset.a; $$('[data-pil] button', s).forEach(x => x.classList.toggle('on', x === b)) };
    $('[data-ff]', s).onclick = e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.a; $$('[data-ff] button', s).forEach(x => x.classList.toggle('on', x === b)) };
    $('[data-ok]', s).onclick = () => { const x = +$('#py', s).value.replace(/[^\d]/g, ''); if (x) i.pay = x; else delete i.pay; if (f) i.fold = f; else delete i.fold; if (can) i.one = one ? 1 : 0; touch(v); close() };
  });
}
const sumLines = c => [`商品原價合計：${$$$(c.list)}`, c.cut > 0 && `優惠價與加購價：−${$$$(c.cut)}`, c.off && `${c.how}：−${$$$(c.off)}`, `商品折扣後：${$$$(c.net)}`, `運費：${c.ask.length ? '要確認（' + c.ask.join('、') + '）' : c.ship ? $$$(c.ship) : '免運'}`, `合計：${$$$(c.total)}${c.miss.length ? '（還有 ' + c.miss.length + ' 項沒有價格，沒算進去）' : ''}`].filter(Boolean).join('\n');
function freeLines(v, l, c) {   // 文字報價的免運提醒，內容跟報價圖同一套
  const o = toFree(v, l, c), u = o?.up; if (!o) return '';
  const row = (t, x) => `${t}：原價合計 ${$$$(x.list)}${x.cut + x.off > 0 ? `，折 ${$$$(x.cut + x.off)}` : ''}，${x.ship ? `運費 ${$$$(x.ship)}` : '免運'}，實際付 ${$$$(x.total)}`;
  return '\n\n' + (u ? `換成雙邊電動，實際只多 ${$$$(u.d.pay)}\n${row('單邊電動', c)}\n${row('雙邊電動', u.c)}\n定價差 ${$$$(u.d.list)}，但是${lossText(u.d, '單邊')}。${o.near ? `\n或是${freeText(o)}。` : ''}` : `${freeText(o)}。`);
}
function quoteText(v, l) {   // 給客人看的，不放品號和內部規則
  const c = calc(v, l), g = giftList(v, l), mv = moveLines(v, [l]);
  return `${c.rows.map((r, n) => `${n + 1}. ${nameOf(r.i)}${r.q > 1 ? ` ×${r.q}` : ''}　${r.miss ? '價格確認中' : $$$(r.price * r.q)}`).join('\n')}\n\n${sumLines(c)}${g.length ? `\n\n贈品：${Object.entries(g.reduce((a, x) => { const k = x.own && !x.ask ? x.t : x.t.replace(/^(Bruce|Pluffy) 抱枕.*/, '抱枕').replace('款式還沒選', '款式待選'); a[k] = (a[k] || 0) + x.q; return a }, {})).map(([k, q]) => `${k} ×${q}`).join('、')}` : ''}${freeLines(v, l, c)}${promo() ? `\n\n以上是目前活動價格${promoEnd() ? `（${promoEnd()}）` : ''}，實際以結帳金額為準。` : ''}${mv.length ? `\n\n＊${MOVE_T}\n${mv.join('\n')}` : ''}`;
}
/* 贈品跟哪個主商品、哪一批 */
const giftOf = (l, k) => k === 'c' ? l.filter(isSofa) : l.filter(i => { const r = giftKinds().find(g => g.k === k)?.r; return r && new RegExp(`^(${r['類型']})$`).test(i.type || '') && hit(r['比對'], i) && !(k === 'b' && i.one && canOne(i, l)) });
function giftRows(v, l, num, no) {
  return giftList(v, l).map(g => {
    const p = giftOf(l, g.k).sort((a, b) => num(a) - num(b)), b = [...new Set(p.map(no))], m = g.k === 'c' ? p.slice(0, 1) : p;
    return { ...g, at: g.k === 'c' || b.length === 1 ? `${no(m[0]) ? `{※第${no(m[0])}批}` : '批次待確認'}，跟品項 ${m.map(num).join('、')} 同一批` : p.map(i => `品項 ${num(i)} 送的 ${i.qty || 1} 個寫${no(i) ? `{※第${no(i)}批}` : '同一批'}`).join('；') };
  });
}
const PW = { 涼感: '涼感枕', 高低: '高低枕', 蝶型: '蝶型枕' }, pil = s => Object.keys(PW).find(k => s.includes(k));
function bogo(v, l) {   // 官網的買 1 送 1 組合品名：同款「○○｜買1送1」，不同款「○○｜買1送1｜送△△枕」
  const g = giftKinds().find(g => g.k === 'b'), p = giftOf(l, 'b').flatMap(i => Array(i.qty || 1).fill(nameOf(i))), c = chosen(v, g, p.length);
  return tally(p.map((x, n) => `${gname(x)}｜買1送1${!c[n] ? '（贈品款式還沒選）' : pil(c[n]) === pil(x) ? '' : '｜送' + PW[pil(c[n])]}`)).map(([x, n]) => `「${x}」×${n}`);
}
function feeRows(v, l, num, no) {   // 開成 A002 的樓層費：這次買的往上搬、舊家具往下搬
  const o = stairs(v, l).rows.filter(r => r.one && (r.n || r.ask)).map(r => {
    const ex = [v.duplex === 'yes' && !r.own && '樓中樓', v.stairs === 'yes' && '戶外樓梯'].filter(Boolean).join('、'), up = v.lift === 'no' && r.f > 1 ? `上 ${r.f} 樓` : '';
    return { n: no(r.i), t: `${nameOf(r.i)}${r.q > 1 ? ` ${r.q} 件` : ''} ${[up, ex].filter(Boolean).join('＋')}（每層 ${$$$(r.one)}${r.n ? ` × ${r.n} 層` : ''}${r.q > 1 ? ` × ${r.q} 件` : ''}）`, fee: r.fee };
  });
  if (v.old === 'yes') for (const x of oldList(v)) { const y = oldFee(x, v), r = (DEAL()['舊家具'] || []).find(r => new RegExp(r['詞'], 'i').test(oldTidy(x))), car = l.filter(i => no(i) && batches(v).gs[no(i) - 1]?.by === 'truck').sort((a, b) => no(a) - no(b)), same = car.find(i => r?.['類'] && oldKind(i) === r['類']) || car[0]; o.push({ n: same ? no(same) : 0,   // 要有師傅到府的那一批才能搬
    t: `舊${x.replace(/^舊/, '')} 下 1 樓${y.how ? `（${y.how}，待照片確認）` : ''}`, fee: y.fee }) }
  return o;
}
const atNote = (v, i, l) => { const o = ownFloor(v, i); return !o || wayOf(i) ? '' : o === 'self' ? '放 1 樓，客戶自己搬上樓，不收樓層費' : o === 1 ? '放 1 樓' : `送到 ${o} 樓` };   // 開單品項備註
function orderMoney(v) {   // 開單文字後面的金額
  return `\n\n※金額（手機試算，以系統結帳金額為準） :\n${sumLines(calc(v, picks(v)))}`;
}
function moneyLacks(v) {
  const l = picks(v), c = calc(v, l), s = stairs(v, l);
  return [...c.miss.filter(r => !optsOf(r.i).length).map(r => `${nameOf(r.i)}：${r.miss}`), ...c.ask, ...giftList(v, l).map(g => g.ask), s.ask, v.old === 'yes' && !oldList(v).length && '舊家具的品項和尺寸', ...(v.old === 'yes' ? oldList(v).flatMap(s => { const x = oldFee(s, v); return [x.miss && `舊家具「${s}」：${x.miss}`, x.kind && `舊家具「${s}」：跟這次買的不同類，先確認能不能搬`] }) : [])].filter(Boolean);
}
function brief2(v) {   // 存進紀錄的摘要
  const b = by(v, 'buy'), l = by(v, 'love'), o = {};
  if (b.length) { const c = calc(v, b); o.buy = { list: c.list, off: c.cut + c.off, ship: c.ship, total: c.total, miss: c.miss.length } }
  if (l.length) { const c = calc(v, [...b, ...l]); o.love = { list: c.list, off: c.cut + c.off, ship: c.ship, total: c.total, miss: c.miss.length } }
  if (b.length) o.gift = giftList(v, b).map(g => `${g.t} ×${g.q}（${g.note}）`).join('、');
  return o;
}
