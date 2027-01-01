'use strict';
/* 文公尺：操作跟「放得下的家具」一樣。選分類、填寬深高 → 清單標吉不吉；不吉的直接寫怎麼搭，點進去看全部解法。
   吉凶算法沿用 tools.js 的 LUCK、luckAt、lucky；家具尺寸讀圖庫（fitList）。過關後取代 tools.js 的 ruler()。 */
const Luck = (() => {
  const o = T.luck = { type: '沙發', s: '', w: '', dp: '', h: '' }, DIM = [['w', '寬'], ['dp', '深'], ['h', '高']];
  const BLESS = { 財: '財運亨通、福氣滿滿', 義: '貴人相助、喜事連連', 官: '事業順利、步步高升', 本: '家業興旺、平安順心' };
  const PAIR = { 沙發: ['邊几'], 單人椅: ['邊几'], 床架: ['床頭櫃'], 電視櫃: ['展示・層架'], 餐邊櫃: ['餐邊櫃', '展示・層架'], 收納櫃: ['收納櫃'], 鞋櫃: ['鞋櫃', '收納櫃'], 斗櫃: ['化妝桌'], 書桌: ['書櫃', '展示・層架'] };   // 會並排放的家具，寬度才能加起來
  const SIDES = ['沙發', '床架'], CTYPE = ['Black&Wood 邊几', 'Monty 邊几', 'Mork 邊几'];   // SIDES：可以左右各放一件；CTYPE：C 型，桌面伸到沙發上，不能直接加總寬
  const ok = n => lucky(n) === true, mean = n => LUCK[luckAt(n)].split('、').slice(0, 2).join('、');
  const tag = n => { const k = lucky(n); return k === null ? '<i class="tag a">看尺</i>' : k ? '<i class="tag g">吉</i>' : '<i class="tag r">避開</i>' };
  const slack = (n, d) => { let g = 0; while (g < 10 && ok(n + d * (g + .5))) g += .5; return g };   // 往大／往小還有幾公分是吉
  const safe = n => Math.min(slack(n, 1), slack(n, -1), 3) - (luckAt(n - 1) !== luckAt(n) || luckAt(n + 1) !== luckAt(n) ? 1.5 : 0);   // 差一點就變凶的往後排
  const nm = x => `${esc(x.p.name)}${x.l ? ' L 型' : ''} ${x.w}`;
  function pairs(x, m, max) {   // 加 m 件之後總寬吉的；max：填的寬度，超過的排後面並標出來，不藏（可能填的是沙發本身的寬）
    return fitList().filter(y => PAIR[x.t]?.includes(y.t) && !CTYPE.includes(y.p.name) && !/鏡/.test(y.items[0].name)).map(y => ({ y, m, sum: x.w + y.w * m })).filter(a => ok(a.sum)).sort((a, b) => (max ? (a.sum > max) - (b.sum > max) : 0) || safe(b.sum) - safe(a.sum) || a.y.w - b.y.w);
  }
  const all = (x, max) => { const a = pairs(x, 1, max), b = SIDES.includes(x.t) ? pairs(x, 2, max) : []; return x.t === '床架' ? [...b, ...a] : [...a, ...b] };   // 床頭櫃通常放一對
  const same = (x, max) => fitList().filter(y => y !== x && y.p === x.p && y.t === x.t && y.w !== x.w && ok(y.w) && (!max || y.w <= max)).sort((a, b) => Math.abs(a.w - x.w) - Math.abs(b.w - x.w));
  const other = (x, max) => fitList().filter(y => y.t === x.t && y.p !== x.p && ok(y.w) && Math.abs(y.w - x.w) <= 40 && (!max || y.w <= max)).sort((a, b) => Math.abs(a.w - x.w) - Math.abs(b.w - x.w)).slice(0, 8);
  const near = n => { const f = d => { let a = d < 0 ? Math.ceil(n) - 1 : Math.floor(n) + 1; while (a > 0 && !ok(a)) a += d; if (a < 1) return ''; let b = a; while (b + d > 0 && ok(b + d)) b += d; return `${Math.min(a, b)}～${Math.max(a, b)}` }; return [f(-1), f(1)].filter(Boolean).join(' 或 ') };
  const how = (x, max) => { const l = all(x, max), a = l.find(b => !max || b.sum <= max) || l[0]; if (a) return `加${a.m > 1 ? '左右各一件' : ''} ${esc(a.y.p.name)} ${a.y.w}，總寬 ${r1(a.sum)} 吉${max && a.sum > max && x.w < max - 5 ? `（比 ${r1(max)} 寬）` : ''}`; const s = same(x, max)[0]; if (s) return `同款換 ${s.w} 就吉`; return other(x, max)[0] ? `換 ${nm(other(x, max)[0])} 就吉` : '' };
  const card = (x, attr, third) => `<button class="fit" ${attr}><img ${src(x.items[0].id)} alt=""><span><b>${nm(x)}</b> ${tag(x.w)}<small>寬 ${rng(x.wide)}　深 ${x.about ? '約 ' : ''}${rng(x.deep)}${x.h ? `　高 ${x.h}` : ''}</small><small>${third}</small></span></button>`;
  const bless = (what, n) => `${what} ${r1(n)} 公分，落在文公尺的「${luckAt(n)}」，祝您${BLESS[luckAt(n)]}😊`;

  function detail(x, max) {   // 選好一件：吉就給祝福，不吉就列解法
    let say = [], see = [], go = [];
    const copyB = t => `<button class="chip" data-say="${say.push(t) - 1}">複製祝福</button>`, name = `${x.p.name}${x.l ? ' L 型' : ''}`;
    const prow = a => { const s = slack(a.sum, 1); return `<div class="lkp"><button class="fit" data-see="${see.push(a.y) - 1}"><img ${src(a.y.items[0].id)} alt=""><span><b>${esc(a.y.p.name)} ${a.y.w}</b><small>總寬 ${r1(a.sum)}，<em>${luckAt(a.sum)}</em>・${mean(a.sum)}</small><small>${low(a.y)}${a.m > 1 ? '／件' : ''}・${s >= 1 ? `可留縫 ${r1(s)} 公分` : '要靠緊擺'}</small>${max && a.sum > max && x.w < max - 5 ? `<small><i class="tag a">比填的寬多 ${r1(a.sum - max)} 公分</i></small>` : ''}</span></button>${copyB(bless(`${name} ${x.w} 搭配${a.m > 1 ? '左右各一件' : ''} ${a.y.p.name} ${a.y.w}，總寬`, a.sum))}</div>` };
    const sec = (t, l) => l.length ? `<div class="ghead"><h2>${t}</h2></div>${l.join('')}` : '';
    const k = lucky(x.w), dims = [['深', x.deep], ['高', x.h ? [x.h, x.h] : null]].filter(a => a[1]);
    const line = ([a, v]) => `<div><span>${a} ${rng(v)}</span><b>${v[0] !== v[1] ? '會變動，用客人在意的那個尺寸看' : `${tag(v[0])} ${ok(v[0]) ? `「${luckAt(v[0])}」${mean(v[0])}` : lucky(v[0]) === null ? '剛好在交界，看客人的尺' : `「${luckAt(v[0])}」`}`}</b></div>`;
    const one = pairs(x, 1, max), two = SIDES.includes(x.t) ? pairs(x, 2, max) : [], sm = same(x, max), ot = other(x, max), pick = l => l.map(y => card(y, `data-go="${go.push(y) - 1}"`, `「${luckAt(y.w)}」${mean(y.w)}・${low(y)}`));
    const what = PAIR[x.t]?.join('或').replace('展示・層架', '層架'), F = [sec(`加一件${what}`, one.map(prow)), sec(`左右各一件${what}`, two.map(prow))], fixes = (x.t === '床架' ? F.reverse() : F).join('');
    const body = `<section class="card" style="margin-top:8px"><div class="luck ${k === null ? 'mid' : k ? 'ok' : ''}"><b>${k === null ? '看尺' : k ? '吉' : '避開'}</b><span>寬 ${x.w} 公分</span></div><div class="fu">${dims.map(line).join('')}</div>
      ${k && Math.min(slack(x.w, 1), slack(x.w, -1)) < 1 ? '<p class="hint warn">很靠近交界，請用客人的尺再量一次。</p>' : ''}<div class="lkb">${k ? copyB(bless(`${name}，寬`, x.w)) : ''}<button class="chip" data-pic>看照片</button></div></section>
      ${k ? '' : '<p class="hint" style="margin:0 2px">想湊成吉，可以這樣做：</p>'}${k ? (fixes ? `<details class="lkm"><summary>也想搭${what}，看哪些總寬是吉</summary>${fixes}</details>` : '') : fixes + sec('同款換寬度', pick(sm)) + sec('換差不多寬的別款', pick(ot)) || '<p class="empty">目前沒有剛好的搭配。</p>'}
      ${fixes ? '<p class="hint">總寬是兩件靠在一起量。各家量法不同，先問客人看單件，還是整排一起看。</p>' : ''}${PAIR[x.t]?.includes('邊几') ? '<p class="hint">Monty、Mork、Black&amp;Wood 桌面會伸到沙發上，沒有列進來。</p>' : ''}<p class="hint">尺寸約有 3% 誤差，擺好後再量一次。</p>`;
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>${nm(x)}</h1></div></div></header><main class="wrap lk" style="padding-bottom:40px">${body}</main>`);
    el.addEventListener('click', e => {
      const h = q => e.target.closest(q); let b; if (h('[data-back]')) return close(); if (h('[data-pic]')) return viewer(x.items, 0);
      if (b = h('[data-say]')) return copy(say[b.dataset.say], '已複製，到 LINE 貼上'); if (b = h('[data-see]')) return viewer(see[b.dataset.see].items, 0); if (b = h('[data-go]')) detail(go[b.dataset.go], max);
    });
  }

  function start() {
    let more = 30, shown = [];
    const chips = () => { const n = fitList().filter(x => x.t === o.type), c = [...new Set(n.map(x => x.p.name))], top = ['Ele', '泡芙3.0', '泡芙2.0', '泡芙1.0', 'Jasper'].filter(a => c.includes(a)); return ['沙發', '床架'].includes(o.type) ? ['', ...top, ...c.filter(a => !top.includes(a)).sort()].map(a => `<button class="chip ${a === o.s ? 'on' : ''}" data-sr="${esc(a)}">${a ? esc(a.replace(' 床架', '')) : '全部'}</button>`).join('') : '' };
    const el = tool('文公尺', o, `<div class="scroll" style="margin-top:0;margin-bottom:12px">${FITS.map(t => `<button class="chip ${t === o.type ? 'on' : ''}" data-ty="${t}">${t}</button>`).join('')}</div><div class="scroll sub" data-srs style="margin-top:0;margin-bottom:12px"></div><div class="three">${DIM.map(([k, a]) => field(o, k, a, '不限')).join('')}</div><p class="hint" style="margin:0">打公分數看吉不吉，也會列出放得下的。不打就直接選家具。</p>`, () => {
      const lim = Object.fromEntries(DIM.map(([k]) => [k, cm(o[k])])), on = DIM.filter(([k]) => lim[k]); if (on.some(([k]) => lim[k] > 1000)) return '<p class="hint warn">數字太大了，單位是公分。</p>';
      const num = on.length ? `<section class="card">${lines(on.map(([k, a]) => { const n = lim[k]; return [`${a} ${r1(n)}`, `${tag(n)} ${ok(n) ? `「${luckAt(n)}」${mean(n)}` : `${lucky(n) === null ? '剛好在交界，看客人的尺' : `「${luckAt(n)}」`}<br>改 ${near(n)} 就吉`}`] }))}</section>` : '';
      const pool = fitList().filter(x => x.t === o.type && (!o.s || x.p.name === o.s) && on.every(([k]) => x[k] && x[k] <= lim[k])), A = pool.filter(x => ok(x.w)), B = pool.filter(x => !ok(x.w)), cut = [...A, ...B].slice(0, more);
      shown = cut; const a = cut.filter(x => ok(x.w)), b = cut.filter(x => !ok(x.w));
      return num + (!pool.length ? `<p class="empty">圖庫裡沒有放得下的${esc(o.type)}。</p>` : (a.length ? `<div class="ghead" style="margin-top:4px"><h2>寬度就吉，${A.length} 種</h2></div>${a.map((x, n) => card(x, `data-f="${n}"`, `「${luckAt(x.w)}」${mean(x.w)}・${low(x)}`)).join('')}` : '')
        + (b.length ? `<div class="ghead" style="margin-top:${a.length ? 18 : 4}px"><h2>要搭配才吉，${B.length} 種</h2></div>${b.map((x, n) => card(x, `data-f="${a.length + n}"`, `<em>${how(x, lim.w) || '點開看深和高'}</em>`)).join('')}` : '')
        + (pool.length > more ? `<button class="btn soft" data-more style="width:100%;margin-bottom:12px">再看 ${Math.min(30, pool.length - more)} 種</button>` : ''))
        + (S.prod['文公尺 吉利尺寸'] ? '<button class="btn soft" data-tb style="width:100%">看對照表，可以傳客人</button>' : '');
    }, (e, draw, el) => {
      const h = q => e.target.closest(q); let b;
      if (b = h('[data-ty]')) { o.type = b.dataset.ty; o.s = ''; more = 30; $$('[data-ty]', el).forEach(x => x.classList.toggle('on', x === b)); sub(el); draw() }
      if (b = h('[data-sr]')) { o.s = b.dataset.sr; more = 30; $$('[data-sr]', el).forEach(x => x.classList.toggle('on', x === b)); draw() }
      if (b = h('[data-f]')) detail(shown[b.dataset.f], cm(o.w)); if (h('[data-more]')) { more += 30; draw() } if (h('[data-tb]')) viewer(S.prod['文公尺 吉利尺寸'].items, 0);
    });
    function sub(el) { const s = $('[data-srs]', el); s.innerHTML = chips(); s.hidden = !s.innerHTML; s.scrollLeft = 0 }
    $('main', el).classList.add('lk'); sub(el); const c = $('[data-ty].on', el), s = $('.scroll', el); s.scrollLeft = c.offsetLeft - s.offsetLeft - 16;
  }
  return { open: start, detail, all, same, other, how, o };
})();
