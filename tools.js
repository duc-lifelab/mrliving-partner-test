'use strict';
/* 小工具專區：冷門但偶爾要用的。入口在底部選單右邊的「小工具」（朕彰 2026-12-31 改）。
   要加新工具：在 TOOLS 加一筆 { name, g, sub, run }，g 是分類（看 GROUPS），清單會自己多一列。
   只在手機上算，不存客戶資料。共用 app.js 的工具函式。 */
const T = { fit: { type: '沙發' }, room: {}, ruler: {} };   // 填過的數字，重新整理前都還在
const cm = s => { const n = parseFloat(String(s || '').normalize('NFKC').replace(/,/g, '')); return n > 0 ? n : 0 };
const roomCm = s => { const n = cm(s); return n && n < 15 ? Math.round(n * 100) : n };   // 客廳填 3.5 就當成 3.5 公尺
const r1 = n => Math.round(n * 10) / 10;
const field = (o, k, label, ph) => `<div class="f"><label for="t-${k}">${label}</label><input id="t-${k}" data-n="${k}" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="${ph}" value="${esc(o[k] || '')}"></div>`;
const lines = l => `<div class="fu">${l.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`;
function tool(name, o, form, out, wire) {
  const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>${name}</h1></div></div></header><main class="wrap tw" style="padding-bottom:40px"><section class="card" style="margin-top:8px">${form}</section><div id="out" aria-live="polite"></div></main>`);
  const draw = () => { $('#out', el).innerHTML = out() };
  el.addEventListener('input', e => { const k = e.target.dataset.n; if (k) { o[k] = e.target.value; draw() } });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.n) e.target.blur() });
  el.addEventListener('click', e => e.target.closest('[data-back]') ? close() : wire?.(e, draw, el));
  draw(); return el;
}

/* ── 文公尺：算法跟「文公尺 1到300公分 對照表」同一套（make_ruler.py） ── */
const LUCK = { 財: '財運、福氣', 義: '添丁、貴人、大吉', 官: '事業、考試、升遷', 本: '家業、進財、興旺' };
const luckAt = (n, L = 42.9) => '財病離義官劫害本'[Math.floor(Math.floor(n % L / L * 32) / 4)];
const lucky = n => { const a = luckAt(n) in LUCK; return a === (luckAt(n, 42.95) in LUCK) ? a : null };   // null＝在交界，不同的尺結果不同
const ruler = () => Luck.open();   // 畫面在 luck.js

/* ── 客廳與電視距離 ──
   看電視的距離＝螢幕對角線的 1.2～1.6 倍（視角約 40～30 度，電視廠商常用的抓法，4K）；走道和茶几跟話術圖「客廳配置怎麼抓」一致 */
const TV = [43, 50, 55, 65, 75, 85, 98], tvNear = i => i * 2.54 * 1.2, tvFar = i => i * 2.54 * 1.6;
const HEAD = 40, SCREEN = 20, STAND = 45, SOFA = 95, SIT = 106, LAID = 163;   // 頭離牆、螢幕離牆、電視櫃深、一般沙發深、電動收起來和躺平（Ele，最深的一款）
const SIDE = 45, GAP = 10;   // 一張邊桌的寬、沙發兩旁合計留的縫。門市多是電梯大樓小坪數：先抓最大能放多大，不要用「牆寬的幾分之幾」去限制
const walk = n => n >= 80 ? `剩 ${r1(n)}，很好走` : n >= 60 ? `剩 ${r1(n)}，好走` : n >= 45 ? `剩 ${r1(n)}，一個人過得去` : n > 0 ? `<em>剩 ${r1(n)}，選淺一點的沙發或電視櫃</em>` : '<em>放不下</em>';
const maxSofa = o => Math.floor(roomCm(o.w) - (o.side || 0) * SIDE - GAP);
const r5 = n => Math.round(n / 5) * 5;
/* 客廳畫面：room3d.js（3D）。搭配圖改用 AI 四宮格（grid4.js 客廳、bed4.js 主臥），原本的實拍版 2026-12-27 拿掉 */
const room = () => Room3D.open();

/* ── 放得下的家具：讀圖庫「尺寸」圖的尺寸欄 ── */
const FITS = ['沙發', '單人椅', '茶几', '邊几', '電視櫃', '餐桌', '餐邊櫃', '鞋櫃', '收納櫃', '展示・層架', '床架', '床頭櫃', '斗櫃', '化妝桌', '書桌', '書櫃'];
function dimOf(s) {   // 依序是寬、深、高；沙發看最深（躺平、貴妃），桌子看收起來
  s = String(s || '').normalize('NFKC').replace(/^\s*\(大\)\s*/, ''); const part = s.split(/[x×]/i).slice(0, 3).map(p => {
    const lie = p.match(/後躺\s*([\d.]+)/), m = p.replace(/[(,].*/, '').match(/[\d.]+(?:\s*[-/~–]\s*[\d.]+)*/); if (!m) return null;
    const n = m[0].split(/[-/~–]/).map(Number).concat(lie ? +lie[1] : []).filter(x => x > 0); return n.length ? [Math.min(...n), Math.max(...n)] : null;
  });
  if (!part[0]) return null; return /^\s*直徑/.test(s) ? [part[0], part[0], part[1]] : part;
}
const shapeOf = s => /貴妃|L型/.test(s) ? 'L' : '';
let fitAll;
function fitList() {
  if (fitAll) return fitAll; const m = new Map();
  for (const p of S.cat.products) for (const i of p.items) {
    if (i.kind !== '尺寸' || i.stop) continue; const s = (i.size || []).join(' ');
    let t = p.type; if (/腳凳|扶手|中間位|轉角位|105[左右]貴妃/.test(i.name) && /沙發|單人椅/.test(t) || /螢幕架|承重說明|收納空間/.test(i.name)) continue;
    if (t === '沙發' && /單椅|單人/.test(s)) t = '單人椅';
    if (!FITS.includes(t)) continue;
    let d = dimOf(i.dims), about = false;
    if (!d) {   // 沒有尺寸文字：同款同尺寸別的顏色有就用；再不行用同系列同形狀的深、高，標「約」
      const sib = p.items.filter(x => x.kind === '尺寸' && x.dims), same = sib.find(x => (x.size || []).join(' ') === s);
      if (same) d = dimOf(same.dims);
      else { if (t !== '沙發') continue; const n = parseFloat((s.match(/[\d.]+/) || [])[0]), like = sib.filter(x => !/腳凳|扶手|單|中間位/.test(x.name) && shapeOf(x.name) === shapeOf(i.name)).map(x => dimOf(x.dims)).sort((a, b) => b[1]?.[1] - a[1]?.[1])[0]; if (!n || !like) continue; d = [[n, n], like[1], like[2]]; about = true }
    }
    const sofa = t === '沙發' || t === '單人椅', w = d[0][0], dp = d[1] ? d[1][sofa ? 1 : 0] : 0, h = d[2] ? d[2][1] : 0;
    const k = [p.name, t, shapeOf(i.name), w, dp, h].join('|'); if (!m.has(k)) m.set(k, { t, p, w, dp, h, about, wide: d[0], deep: d[1], l: shapeOf(i.name), items: [] }); m.get(k).items.push(i);
  }
  return fitAll = [...m.values()].sort((a, b) => b.w - a.w || a.dp - b.dp);
}
const rng = a => a ? a[0] === a[1] ? a[0] : `${a[0]}-${a[1]}` : '？';
const low = x => { const n = x.items.flatMap(i => (String(i.price || '').match(/[\d,]{4,}/g) || []).map(a => +a.replace(/,/g, ''))).filter(Boolean); return n.length ? `$${Math.min(...n).toLocaleString()}${new Set(n).size > 1 ? ' 起' : ''}` : '' };
function fit() {
  const o = T.fit; let more = 30, shown = [];   // shown：放得下的，後面接「只差一點點」的
  const el = tool('放得下的家具', o, `<div class="scroll" style="margin-top:0;margin-bottom:14px">${FITS.map(t => `<button class="chip ${t === o.type ? 'on' : ''}" data-ty="${t}">${t}</button>`).join('')}</div><div class="three">${field(o, 'w', '寬', '不限')}${field(o, 'dp', '深', '不限')}${field(o, 'h', '高', '不限')}</div><p class="hint" style="margin:0">填放家具的空間有多大，單位公分。</p>`, () => {
    const lim = { w: cm(o.w), dp: cm(o.dp), h: cm(o.h) }, on = Object.keys(lim).filter(k => lim[k]);
    if (!on.length) return '<p class="hint">寬、深、高，填一個就能找。</p>';
    const pool = fitList().filter(x => x.t === o.type && on.every(k => x[k])), over = x => lim.w ? r1(x.w - lim.w) : 0;
    const ok = pool.filter(x => on.every(k => x[k] <= lim[k])), near = pool.filter(x => over(x) > 0 && over(x) <= 10 && on.every(k => k === 'w' || x[k] <= lim[k])).reverse(), cut = ok.slice(0, more);
    shown = [...cut, ...near];
    if (!shown.length) return `<p class="empty">圖庫裡沒有放得下的${esc(o.type)}。</p>`;
    const row = (x, n) => {
      const left = Math.min(...on.map(k => r1(lim[k] - x[k]))), note = left < 0 ? `寬多 ${over(x)} 公分` : left < 5 ? '剛剛好，再量一次' : '';
      return `<button class="fit" data-f="${n}"><img ${src(x.items[0].id)} alt=""><span><b>${esc(x.p.name)}${x.l ? ' L 型' : ''} ${x.w}</b><small>寬 ${rng(x.wide)}　深 ${x.about ? '約 ' : ''}${rng(x.deep)}${x.h ? `　高 ${x.h}` : ''}</small><small>${[low(x), !note && lim.w ? `寬還剩 ${r1(lim.w - x.w)}` : ''].filter(Boolean).join('・')}${note ? ` <i class="tag a">${note}</i>` : ''}</small>${lim.w ? `<i class="wbar${left < 0 ? ' over' : ''}"><i style="width:${Math.min(100, x.w / lim.w * 100)}%"></i></i>` : ''}</span></button>`;
    };
    const sofa = o.type === '沙發';   // 找沙發時，只差一點點的大沙發排最上面；櫃子、桌子放後面
    const a = near.length ? `<div class="ghead" style="margin-top:4px"><h2>只差一點點</h2></div><p class="hint" style="margin:0 0 8px">寬多 10 公分以內，請客人把牆再量準一次。</p>${near.map((x, n) => row(x, cut.length + n)).join('')}` : '';
    const b = ok.length ? `<div class="ghead" style="margin-top:4px"><h2>放得下，${ok.length} 種</h2></div>${cut.map(row).join('')}${ok.length > more ? `<button class="btn soft" data-more style="width:100%;margin-bottom:12px">再看 ${Math.min(30, ok.length - more)} 種</button>` : ''}` : '';
    return (sofa && lim.w ? '<button class="btn soft" data-3d style="width:100%;margin-bottom:12px">擺進客廳看</button>' : '') + (sofa ? a + b : b + a) + (/沙發|單人椅/.test(o.type) ? '<p class="hint">電動沙發的深度用躺平來算，L 型用長的那一邊。</p>' : '');
  }, (e, draw, el) => {
    const b = e.target.closest('[data-ty]'), f = e.target.closest('[data-f]');
    if (b) { o.type = b.dataset.ty; more = 30; $$('[data-ty]', el).forEach(x => x.classList.toggle('on', x === b)); draw() }
    if (e.target.closest('[data-3d]')) { T.room.w = o.w; T.room.size = undefined; return room() } if (f) viewer(shown[f.dataset.f].items, 0); if (e.target.closest('[data-more]')) { more += 30; draw() }
  });
  const c = $('.chip.on', el), s = $('.scroll', el); s.scrollLeft = c.offsetLeft - s.offsetLeft - 16;
}

const TOOLS = [
  { name: '客廳與電視距離', g: '擺擺看', sub: '3D 擺沙發、電視、茶几，看動線和距離', run: () => room() },
  { name: '放得下的家具', g: '找尺寸', sub: '填空間大小，找沙發、餐邊櫃、餐桌', run: fit },
  { name: '文公尺', g: '找尺寸', sub: '打公分數或選家具，不吉就告訴你怎麼搭', run: ruler },
  { name: '門市培訓', g: '夥伴專用', sub: '產品課、影片課和考試，同一組帳號，不用再登入', run: () => { location.href = '../mrliving-exam-1229/' } }
];
const GROUPS = [['擺擺看', '先給客人看尺寸和動線'], ['找尺寸', '挑家具、量文公尺'], ['夥伴專用', '上課、考試、自動化串接']], TORD = ['門市培訓', '自動化', '客廳', '主臥', '餐', 'MODO', '放得下', '文公尺'], tord = t => TORD.findIndex(x => t.name.includes(x));   // 沒有工具的分類不會出現
function tools() {
  if (!S.cat) return toast('圖庫還沒載入，請稍等一下');
  const tab = !layers.length, el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>小工具</h1></div></div></header><main class="wrap" style="padding-top:16px">${GROUPS.map(([g, s]) => { const l = TOOLS.filter(t => t.g === g).sort((a, b) => tord(a) - tord(b)); return l.length ? `<div class="ghead tgh"><h2>${g}</h2><span>${s}</span></div>${l.map(t => `<button class="vcard" data-tl="${TOOLS.indexOf(t)}"><div class="t"><b>${t.name}</b></div><div class="d">${t.sub}</div></button>`).join('')}` : '' }).join('')}</main>${tab ? dock('tl') : ''}`); if (tab) layers.at(-1).nav = 'tl';
  el.addEventListener('click', e => { if (e.target.closest('[data-back]')) return close(); const b = e.target.closest('[data-tl]'); if (b) TOOLS[b.dataset.tl].run() });
}
