'use strict';
/* 小工具「MODO 試擺」：選場景，把單顆櫃子拖到想放的位置，合計直接出來。
   圖：modo.jpg（上排原木色、下排赤栗棕，每格 360，雙格佔兩格）。價格讀圖庫的尺寸圖，官網價更新這裡跟著變。
   要加照片場景：把圖放進 線上版/scene/，在 SCENES 加 { name, img: 'scene/檔名.jpg', at, cm }；原圖在 Mr.living_CAAC/app_asset/MODO試擺_場景圖/。照片 4:3。at＝牆和地板交界在由上往下幾成，cm＝櫃子正面那個位置，照片左右拍到幾公分（天花板到地板抓 240 公分去換算，再乘 0.9）。 */
(() => {
  const MODS = [['單格', 1, 0], ['單格拉門', 1, 1], ['單格按壓門', 1, 2], ['單格按壓雙抽', 1, 3], ['雙格', 2, 4], ['雙格拉門', 2, 6], ['雙格按壓雙抽', 2, 8]];
  const COL = ['原木色', '赤栗棕'], TOPC = [['#D9B083', '#C49A6C'], ['#6B3A24', '#4A2516']];
  const A = 0, FLAP = 1, PUSH = 2, DD = 4, DF = 5, DR = 6;   // 官方組合：[款, 第幾欄, 第幾層]
  const SETS = [['電視收納櫃 6x1', [[PUSH, 0, 0], [A, 1, 0], [DR, 2, 0], [A, 4, 0], [PUSH, 5, 0]]], ['小宅收納櫃 2x2', [[DF, 0, 0], [DF, 0, 1]]], ['客臥收納櫃 3x2', [[FLAP, 0, 0], [DF, 1, 0], [DF, 0, 1], [FLAP, 2, 1]]], ['客餐收納櫃 4x2', [[DF, 0, 0], [DF, 2, 0], [DF, 0, 1], [DF, 2, 1]]],
    ['臥室五斗櫃 2x3', [[DR, 0, 0], [DR, 0, 1], [DF, 0, 2]]], ['萬用收納櫃 3x3', [[FLAP, 0, 0], [DF, 1, 0], [DF, 0, 1], [FLAP, 2, 1], [FLAP, 0, 2], [DF, 1, 2]]], ['童趣階梯款', [[A, 0, 0], [FLAP, 1, 0], [A, 2, 0], [A, 1, 1], [FLAP, 2, 1], [A, 2, 2]]], ['直立收納櫃 1x4', [[PUSH, 0, 0], [A, 0, 1], [PUSH, 0, 2], [A, 0, 3]]]];
  const SCENES = [
    { name: '原木地板', img: 'scene/oak.jpg', at: 0.839, cm: 367, wall: ['#E9E4DB', '#E9E4DB'], floor: ['#CDA983', '#CDA983'], kind: 'wood', base: '#E9E4DB' },
    { name: '北歐白牆', img: 'scene/nordic.jpg', at: 0.756, cm: 423, wall: ['#ECECEA', '#ECECEA'], floor: ['#D6BC9E', '#D6BC9E'], kind: 'wood', base: '#ECECEA' },
    { name: '奶茶牆', img: 'scene/latte.jpg', at: 0.841, cm: 362, wall: ['#C4B4A0', '#C4B4A0'], floor: ['#CFA880', '#CFA880'], kind: 'wood', base: '#C4B4A0' },
    { name: '深木地板', img: 'scene/walnut.jpg', at: 0.814, cm: 376, wall: ['#DEDAD2', '#DEDAD2'], floor: ['#6B4632', '#6B4632'], kind: 'wood', base: '#DEDAD2' },
    { name: '深灰磁磚', img: 'scene/tile-dark.jpg', at: 0.795, cm: 427, wall: ['#E0DBD2', '#E0DBD2'], floor: ['#5A5A5A', '#5A5A5A'], kind: 'wood', base: '#E0DBD2' },
    { name: '淺灰磁磚', img: 'scene/tile-light.jpg', at: 0.815, cm: 421, wall: ['#E6E6E5', '#E6E6E5'], floor: ['#BDBBB6', '#BDBBB6'], kind: 'wood', base: '#E6E6E5' },
    { name: '日式微水泥', img: 'scene/wabi.jpg', at: 0.841, cm: 361, wall: ['#BDB5A9', '#BDB5A9'], floor: ['#CDA983', '#CDA983'], kind: 'wood', base: '#BDB5A9' },
    { name: '工業風木地板', img: 'scene/loft-wood.jpg', at: 0.79, cm: 430, wall: ['#6E6E6B', '#6E6E6B'], floor: ['#6B4632', '#6B4632'], kind: 'wood', base: '#6E6E6B' },
    { name: '工業風磁磚', img: 'scene/loft-tile.jpg', at: 0.789, cm: 430, wall: ['#6E6E6B', '#6E6E6B'], floor: ['#5B595A', '#5B595A'], kind: 'wood', base: '#6E6E6B' }
  ];
  /* 客人家照片：先請 Gemini 轉成正面，再放進來。兩段接著用，第二段在同一個對話貼 */
  const ASK = [`請把我附上的這張照片，重畫成「同一個空間、正面看主牆」的照片。

主牆的選法：有電視櫃或電視的那一面；沒有的話，選照片裡最大、最完整的那面牆。

一定要照原本的，不要改：
1. 地板的材質、顏色、紋路和磁磚大小（磁磚就是磁磚，木地板就是木地板）。
2. 牆面的顏色和材質，還有門、窗、窗簾、插座、冷氣、樑柱的位置。
3. 每樣東西的大小比例：電視櫃、電視占牆面多寬，轉正以後還是一樣的占比。斜著拍會近大遠小，請換算回實際比例，不要拉長、壓扁或放大空間。
4. 天花板高度。小空間就維持小空間，不要變成豪宅。

請調整：
1. 鏡頭正對主牆，高度約 130 公分，水平線和垂直線都要正，不要廣角變形。
2. 擋在主牆前面的沙發、茶几和地上雜物拿掉。靠主牆的電視櫃和電視留著，我要用來對尺寸。
3. 照片沒拍到的地方，用同樣的牆面和地板自然補齊，不要多加窗戶、裝潢或擺飾。
4. 主牆左右兩端盡量都在畫面裡，牆和地板的交界是一條水平線，在由上往下約 82% 的位置，下面留地板。

輸出：橫式 4:3，像真的手機照片，光線照原本的，不要文字、標線和浮水印。`, `用你剛剛畫好的那張圖，只做一件事：把靠主牆放在地上的櫃子和櫃子上的東西拿掉，補回後面的牆面和地板。

其他完全不要動：鏡頭位置、構圖、畫面大小、牆的寬度、牆和地板交界的高度、門窗、地板紋路、光線，都要跟剛剛那張一模一樣。電視如果是掛在牆上就留著，如果是放在櫃子上就一起拿掉。

輸出：一樣橫式 4:3，不要文字和浮水印。`];
  const EYE = 130, BACK = .9, U = 40, LINE = .8;   // 視線高度、牆面比櫃子正面遠一點、一格 40 公分、牆腳線的位置
  const D = window.MoDeco, o = { ps: [], ds: [], bg: 0, c: 0, w: '' }, pack = () => JSON.stringify([o.ps, o.ds]); let once, photo = null, view = { z: 1, x: 0, y: 0 }, ref = '';
  const own = () => o.bg === -1 && !!photo, lim = () => own() ? 0 : wallW();
  const sheetImg = new Image(), pics = {};
  let faces;   // 手機收到的圖可能是縮小過的，先畫成固定 3600×720 再裁，位置才不會跑掉
  const atlas = () => { if (!faces && sheetImg.complete && sheetImg.naturalWidth) { faces = document.createElement('canvas'); faces.width = 3600; faces.height = 720; faces.getContext('2d').drawImage(sheetImg, 0, 0, 3600, 720) } return faces };
  const load = (im, u) => im.src ? 0 : im.src = u;
  const W = p => MODS[p.k][1] * U, hits = (a, b) => a.x < b.x + W(b) - .5 && b.x < a.x + W(a) - .5;
  const price = (k, c) => { const q = S.cat.products.find(p => p.name === 'MODO 收納櫃')?.items.find(i => i.kind === '尺寸' && i.name.startsWith(`MODO 組合收納櫃${MODS[k][0]} ${COL[c]}`)); return +(String(q?.price || '').replace(/\D/g, '')) || 0 };
  const money = n => n ? '$' + n.toLocaleString() : '請看官網';
  const total = l => l.reduce((a, p) => a + price(p.k, p.c), 0);
  const box = l => l.length ? { l: Math.min(...l.map(p => p.x)), r: Math.max(...l.map(p => p.x + W(p))), h: Math.max(...l.map(p => p.y + U)) } : null;
  const list = () => { const m = new Map(); for (const p of [...o.ps].sort((a, b) => a.k - b.k || a.c - b.c)) { const k = p.k + '|' + p.c; m.set(k, (m.get(k) || 0) + 1) } return [...m].map(([k, n]) => { const [a, c] = k.split('|').map(Number); return { name: `${MODS[a][0]} ${COL[c]}`, n, sum: n * price(a, c) } }) };
  const same = () => { if (!o.ps.length || o.ps.some(p => p.c !== o.ps[0].c)) return ''; const b = box(o.ps), key = l => l.map(q => q.join()).sort().join('/'), me = key(o.ps.map(p => [p.k, Math.round((p.x - b.l) / U), Math.round(p.y / U)])); return SETS.find(s => key(s[1]) === me)?.[0] || '' };
  const wallW = () => { const n = roomCm(o.w); return n >= 40 ? Math.min(n, 900) : 0 };
  const span = () => { const b = box(o.ps); if (own()) return 300; return wallW() ? Math.max(wallW(), 270) : Math.max(300, b ? 2.16 * Math.max(-b.l, b.r) + 20 : 0) };   // 畫面看得到幾公分寬
  /* 櫃子不會飄：放手後落到地上或下面那顆的上面 */
  function settle() { const done = []; for (const p of [...o.ps].sort((a, b) => a.y - b.y)) { p.y = Math.max(0, ...done.filter(q => hits(p, q)).map(q => q.y + U)); done.push(p) } }
  function land(p, x, y, V) {   // 拖到這裡會放在哪：左右靠近別顆、牆邊、正中間會吸過去；上下找最近放得進的一層
    const w = W(p), rest = o.ps.filter(q => q !== p), e = own() ? 900 : (wallW() || V) / 2, xs = own() ? [] : [-e, e - w, -w / 2];
    for (const q of rest) xs.push(q.x, q.x + W(q), q.x - w, q.x + W(q) - w);
    const n = xs.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; if (xs.length && Math.abs(n - x) <= 9) x = n;
    x = Math.max(-e, Math.min(e - w, x)); const t = { k: p.k, x, y: 0 }, near = rest.filter(q => hits(t, q));
    const ok = [0, ...near.map(q => q.y + U)].filter(v => near.every(q => v >= q.y + U - .5 || v + U <= q.y + .5)).sort((a, b) => Math.abs(a - y) - Math.abs(b - y));
    return { x: Math.round(x * 10) / 10, y: ok[0] };
  }
  function spot(k) {   // 新加的先排在右邊；排不下就往上疊
    const w = MODS[k][1] * U, b = box(o.ps.filter(p => p.y < 1)), e = lim() / 2; if (!b) return { x: -w / 2, y: 0 };
    if (!e || b.r + w <= e + .1) return { x: b.r, y: 0 }; if (b.l - w >= -e - .1) return { x: b.l - w, y: 0 };
    if (b.r - b.l + w <= lim()) { const d = e - w - b.r; o.ps.forEach(p => p.x += d); return { x: b.r + d, y: 0 } }
    const all = o.ps.flatMap(p => [p.x, p.x + W(p) - w]).filter(x => x >= -e - .1 && x + w <= e + .1).map(x => ({ k, x })).map(t => { const u = o.ps.filter(q => hits(t, q)); const y = Math.max(0, ...u.map(q => q.y + U)); return { x: t.x, y, full: u.filter(q => Math.abs(q.y + U - y) < 1).reduce((a, q) => a + Math.min(t.x + w, q.x + W(q)) - Math.max(t.x, q.x), 0) >= w - 1 } });
    return all.sort((a, b) => b.full - a.full || a.y - b.y || a.x - b.x)[0] || null;
  }
  /* 開櫃：照官網實拍的開法。拉門往上掀、收進櫃子頂；按壓門左邊鉸鏈往外開；雙抽往前拉。0＝關、1＝全開 */
  const opens = p => [1, 2, 3, 5, 6].includes(p.k), mov = new WeakMap(), amt = p => !opens(p) ? 0 : mov.get(p) ?? (p.op ? 1 : 0);
  /* 換款不動其他櫃子：雙格換單格會變兩顆，單格換雙格會併掉旁邊那顆單格，或用旁邊的空位；兩邊都不行就回傳 null */
  function swap(p, k) {
    const a = MODS[p.k][1], b = MODS[k][1], rest = o.ps.filter(q => q !== p), mk = x => ({ k, c: p.c, x, y: p.y, ...(p.op ? { op: 1 } : {}) });
    if (a === b) return { add: [mk(p.x)], out: [p] };
    if (a > b) return { add: [mk(p.x), mk(p.x + U)], out: [p], say: '雙格換成 2 顆單格，可以再各自換' };
    const e = lim() / 2, can = [p.x, p.x - U].map(x => { const t = mk(x), near = rest.filter(q => q.y < p.y + U - .5 && p.y < q.y + U - .5 && hits(t, q)); return { t, near } })
      .filter(({ t, near }) => (!e || t.x >= -e - .1 && t.x + 2 * U <= e + .1) && near.every(q => q.x >= t.x - .5 && q.x + W(q) <= t.x + 2 * U + .5));
    const one = can.find(x => x.near.length) || can.find(({ t }) => t.y < 1 || rest.filter(q => hits(t, q) && Math.abs(q.y + U - t.y) < 1).reduce((n, q) => n + Math.min(t.x + 80, q.x + W(q)) - Math.max(t.x, q.x), 0) > 78);
    return one ? { add: [one.t], out: [p, ...one.near], say: one.near.length ? '跟旁邊那顆單格合成一顆雙格' : '' } : null;
  }
  const loose = p => p.y > 1 && o.ps.filter(q => q !== p && hits(p, q) && Math.abs(q.y + U - p.y) < 1).reduce((a, q) => a + Math.min(p.x + W(p), q.x + W(q)) - Math.max(p.x, q.x), 0) < W(p) - 2;

  /* ── 畫面 ── */
  const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) };
  const mix = (a, b, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), p = h(a), q = h(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t))})` };
  const ratio = () => .75;
  function geo(w, V) { const h = w * ratio(), ph = o.bg === -1 && photo, s = w / V * (ph ? view.z : 1), line = h * (!ph && SCENES[o.bg]?.at || LINE), foot = line + EYE * s * (1 - BACK); return { w, h, s, line, cx: w / 2 + (ph ? view.x * w : 0), foot: foot + (ph ? view.y * w : 0) } }
  const cover = (g, im, w, h) => { const z = Math.max(w / im.naturalWidth, h / im.naturalHeight), a = im.naturalWidth * z, b = im.naturalHeight * z; g.drawImage(im, (w - a) / 2, (h - b) * .85, a, b) };   // 直的照片保留下半部，地板才看得到
  function room(g, G) {
    const { w, h, s, line } = G, sc = SCENES[o.bg] || SCENES[0];
    if (o.bg === -1 && photo) return cover(g, photo, w, h);
    if (sc.img) { const im = pics[sc.img]; if (im?.naturalWidth) { const a = Math.max(w, sc.cm * s), b = a * im.naturalHeight / im.naturalWidth; return g.drawImage(im, (w - a) / 2, line - b * sc.at, a, b) } }
    const wl = g.createLinearGradient(0, 0, w, line); wl.addColorStop(0, (sc.wall || ['#F4EFE7'])[0]); wl.addColorStop(1, (sc.wall || [0, '#E6DDD0'])[1]); g.fillStyle = wl; g.fillRect(0, 0, w, line);
    const fy = line - (EYE * BACK) * s, f = sc.floor || ['#CDA983', '#DDBF9C'], at = d => fy + (line - fy) / (1 - d);   // fy＝遠方消失點；d 越大越靠近我們
    g.save(); g.beginPath(); g.rect(0, line, w, h - line); g.clip(); g.fillStyle = f[1]; g.fillRect(0, line, w, h - line);
    const X = (x, y) => w / 2 + x * s * BACK * (y - fy) / (line - fy), step = sc.kind === 'tile' ? 60 : 15, m = Math.ceil(w / s / BACK / step) + 2, rows = sc.kind === 'tile' ? [0, .12, .22, .305, .38] : [0, .19, .345, .5], end = h + 2;
    for (let i = -m; i < m; i++) for (let r = 0; r < rows.length; r++) {
      const off = sc.kind === 'tile' ? 0 : (rnd(i + 99) - .5) * .12, a = r ? at(rows[r] + off) : line, b = r + 1 < rows.length ? at(rows[r + 1] + off) : end; if (a > h) continue;
      g.fillStyle = mix(f[0], f[1], sc.kind === 'tile' ? .7 + rnd(i * 7 + r) * .3 : rnd(i * 13 + r * 5)); g.beginPath(); g.moveTo(X(i * step, a), a); g.lineTo(X((i + 1) * step, a), a); g.lineTo(X((i + 1) * step, b), b); g.lineTo(X(i * step, b), b); g.closePath(); g.fill(); g.strokeStyle = sc.kind === 'tile' ? 'rgba(255,255,255,.45)' : 'rgba(50,28,14,.2)'; g.lineWidth = Math.max(.6, s * (sc.kind === 'tile' ? .7 : .35)); g.stroke();
    }
    const sh = g.createLinearGradient(0, line, 0, h); sh.addColorStop(0, 'rgba(40,25,15,.2)'); sh.addColorStop(.35, 'rgba(40,25,15,0)'); g.fillStyle = sh; g.fillRect(0, line, w, h - line); g.restore();
    const lt = g.createRadialGradient(w * .2, 0, 0, w * .2, 0, w * .9); lt.addColorStop(0, 'rgba(255,250,238,.5)'); lt.addColorStop(1, 'rgba(255,250,238,0)'); g.fillStyle = lt; g.fillRect(0, 0, w, line);
    if (sc.stain) for (let i = 0; i < 46; i++) { const x = rnd(i + 1) * w, y = rnd(i + 51) * line, q = (.08 + rnd(i + 7) * .2) * w; g.save(); g.beginPath(); g.rect(0, 0, w, line); g.clip(); g.translate(x, y); g.rotate(rnd(i) * 3); g.scale(1.8, .7); const c = g.createRadialGradient(0, 0, 0, 0, 0, q), v = i % 2 ? '255,250,240' : '50,38,28'; c.addColorStop(0, `rgba(${v},.035)`); c.addColorStop(1, `rgba(${v},0)`); g.fillStyle = c; g.fillRect(-q, -q, 2 * q, 2 * q); g.restore() }
    g.fillStyle = sc.base; g.fillRect(0, line - 7 * s, w, 7 * s); g.fillStyle = 'rgba(60,40,25,.16)'; g.fillRect(0, line - 7 * s, w, Math.max(1, .5 * s));
  }
  function paint(g, w, V, on, ghost, dim, dn, GG) {   // dim＝對比例中，櫃子半透明，看得到客人原本的
    const G = GG || geo(w, V), { s, cx, foot } = G, hy = foot - EYE * s; if (!GG) room(g, G);
    const X = x => cx + x * s, Y = y => foot - y * s, bx = x => cx + x * s * BACK, by = y => hy + (EYE - y) * s * BACK;
    const quad = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill() };
    const e = GG ? 0 : lim() / 2;
    if (e && 2 * e < V - 1) { g.fillStyle = 'rgba(60,42,30,.34)'; g.fillRect(0, 0, X(-e), G.h); g.fillRect(X(e), 0, G.w - X(e), G.h) }
    const l = o.ps.filter(p => p !== on);
    g.save(); g.filter = 'none'; if (!dim) for (const p of l) if (p.y < 1) { g.shadowColor = 'rgba(35,20,10,.5)'; g.shadowBlur = 9 * s; g.shadowOffsetY = 2 * s; g.fillStyle = '#3a2416'; g.fillRect(X(p.x) + 2, Y(3), W(p) * s - 4, 3 * s) } g.restore();
    const solid = (p, up) => {   // 櫃子的上面和側面：一點透視，靠近中間的那一側看不到
      const a = p.x, b = p.x + W(p), t = p.y + U, c = TOPC[p.c];
      if (up) return t < EYE && quad(c[0], [X(a), Y(t)], [X(b), Y(t)], [bx(b), by(t)], [bx(a), by(t)]);
      if (a > 0) quad(c[1], [X(a), Y(p.y)], [X(a), Y(t)], [bx(a), by(t)], [bx(a), by(p.y)]);
      if (b < 0) quad(c[1], [X(b), Y(p.y)], [X(b), Y(t)], [bx(b), by(t)], [bx(b), by(p.y)]);
    };
    const face = p => { const m = MODS[amt(p) && !dim ? [0, 0, 0, 3, 4, 4, 6][p.k] : p.k], x = Math.round(X(p.x)), y = Math.round(Y(p.y + U)), r = Math.round(X(p.x + W(p))), b = Math.round(Y(p.y)); if (atlas()) g.drawImage(faces, m[2] * 360 + 1, p.c * 360 + 1, m[1] * 360 - 2, 358, x, y, r - x, b - y); else { g.fillStyle = TOPC[p.c][0]; g.fillRect(x, y, r - x, b - y) } };
    const pt = (x, y, z) => { const f = 360 / (360 - z); return [cx + x * s * f, hy + (EYE - y) * s * f] };   // z＝往前凸出幾公分
    const skin = (p, sx, sy, sw, sh, q, n, tall) => {   // 把門片的圖貼到轉開的門上，切成細條
      g.save(); g.beginPath(); [q(0, 0), q(1, 0), q(1, 1), q(0, 1)].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = TOPC[p.c][1]; g.fill(); g.clip();
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, k = tall ? [q(0, a), q(1, a), q(1, b), q(0, b)] : [q(a, 0), q(b, 0), q(b, 1), q(a, 1)], xs = k.map(v => v[0]), ys = k.map(v => v[1]), x = Math.min(...xs), y = Math.min(...ys); g.drawImage(faces, sx + (tall ? 0 : a * sw), sy + (tall ? a * sh : 0), tall ? sw : sw / n, tall ? sh / n : sh, x - .4, y - .4, Math.max(...xs) - x + .8, Math.max(...ys) - y + .8) }
      g.restore();
    };
    const pull = p => {   // 打開的部分，蓋在櫃子正面上
      const t = amt(p), top = p.y + U, w = W(p), oy = p.c * 360; if (!t || !atlas()) return;
      if (p.k === PUSH) {
        const hx = p.x + 1.7, an = t * (hx > 40 ? 120 : 105) * Math.PI / 180, q = (u, v) => pt(hx + u * 36.4 * Math.cos(an), top - 1.9 - v * 36.3, u * 36.4 * Math.sin(an));
        skin(p, 736, oy + 19, 325, 325, q, 18); g.save(); g.fillStyle = `rgba(35,18,8,${.16 * t})`; g.beginPath(); [q(0, 0), q(1, 0), q(1, 1), q(0, 1)].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); g.strokeStyle = TOPC[p.c][0]; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(...q(1, 0)); g.lineTo(...q(1, 1)); g.stroke(); g.restore();
      } else if (p.k === FLAP || p.k === DF) for (let j = 0; j < w / U; j++) {
        const a = Math.min(1, t / .6), b = Math.max(0, (t - .6) / .4), an = a * 88 * Math.PI / 180, x0 = p.x + j * U + 1.7, x1 = x0 + 36.6, yt = top - 2, L = 36.7, end = L * Math.sin(an) - L * b;
        if (b < 1) { const from = b, q = (u, v) => { const l = L * (from + (1 - from) * v); return pt(u ? x1 : x0, yt - l * Math.cos(an), Math.max(0, l * Math.sin(an) - L * b)) }; skin(p, (p.k === FLAP ? 360 : 2160 + j * 360) + 16, oy + 18 + 331 * from, 329, 331 * (1 - from), q, 14, 1) }
        if (b) { const z = Math.max(.4, end), [ax, ay] = pt(x0, yt, z), [bx1, by1] = pt(x1, yt - 5.4, z), m = g.createLinearGradient(0, ay, 0, by1); m.addColorStop(0, '#7C7069'); m.addColorStop(.72, '#9A8D84'); m.addColorStop(.8, '#B9ADA4'); m.addColorStop(1, '#85786F'); g.fillStyle = m; g.fillRect(ax, ay, bx1 - ax, by1 - ay); g.fillStyle = 'rgba(25,12,5,.22)'; g.fillRect(ax, by1, bx1 - ax, 1.6 * s) }
      } else {
        const x0 = p.x + 1.8, x1 = p.x + w - 1.8, sx = p.k === DD ? 1080 : 2880, a = x0 + 1.4, b = x1 - 1.4;
        for (const [hi, lo, sy, sh, far] of [[19.8, 2.1, 182, 160, 26], [37.9, 20.1, 19, 160, 15]]) {   // 下層拉多一點，兩層裡面都看得到
          const z = far * t, yt = p.y + hi, yb = p.y + lo, bt = yt - 2.2, bb = yb + 1.4;
          quad(p.c ? '#1E100A' : '#3A2617', pt(x0, yt, 0), pt(x1, yt, 0), pt(x1, yb, 0), pt(x0, yb, 0));
          if (bt < EYE) {
            const y0 = pt(0, bt, 0)[1], y1 = pt(0, bt, z)[1], m = g.createLinearGradient(0, y0, 0, y1 + .1); m.addColorStop(0, '#8F6E49'); m.addColorStop(1, '#DDBE92'); quad(m, pt(a, bt, 0), pt(b, bt, 0), pt(b, bt, z), pt(a, bt, z));
            for (const v of [a, b - 1.3]) quad('#EBD3AC', pt(v, bt, 0), pt(v + 1.3, bt, 0), pt(v + 1.3, bt, z), pt(v, bt, z));
          }
          if (a > 0) quad('#CDAC7D', pt(a, bt, 0), pt(a, bt, z), pt(a, bb, z), pt(a, bb, 0)); if (b < 0) quad('#CDAC7D', pt(b, bt, 0), pt(b, bt, z), pt(b, bb, z), pt(b, bb, 0));
          if (bb > EYE) quad('#A98A60', pt(a, bb, 0), pt(b, bb, 0), pt(b, bb, z), pt(a, bb, z));
          if (yt < EYE) quad(TOPC[p.c][0], pt(x0, yt, z - Math.min(z, 1.8)), pt(x1, yt, z - Math.min(z, 1.8)), pt(x1, yt, z), pt(x0, yt, z));
          const [fx, fy] = pt(x0, yt, z), [gx, gy] = pt(x1, yb, z); g.save(); g.shadowColor = 'rgba(30,15,6,.4)'; g.shadowBlur = 6 * s * t; g.shadowOffsetY = 3 * s * t; g.drawImage(faces, sx + 17, oy + sy, w * 9 - 34, sh, fx, fy, gx - fx, gy - fy); g.restore();
        }
      }
    };
    if (!dim) for (const y of [...new Set(l.map(p => p.y))].sort((a, b) => a - b)) for (const up of [0, 1]) l.filter(p => p.y === y).forEach(p => solid(p, up)); if (!dim) D.paint(g, o, G, 0, p => !p || p !== on, 0, dn); g.save(); if (dim) g.globalAlpha = .5; l.forEach(face); g.restore(); if (!dim) D.paint(g, o, G, 1, p => p !== on, p => p.k === A || p.k === DD || amt(p) > .2, dn);
    if (!dim) [...l].sort((a, b) => a.y - b.y || (a.k === PUSH) - (b.k === PUSH) || Math.abs(b.x + W(b) / 2) - Math.abs(a.x + W(a) / 2)).forEach(pull);
    const ring = (p, c, dash) => { g.save(); g.strokeStyle = c; g.lineWidth = Math.max(2, 1.6 * s); g.setLineDash(dash ? [6, 5] : []); g.strokeRect(X(p.x) + 1, Y(p.y + U) + 1, W(p) * s - 2, U * s - 2); g.restore() };
    if (ghost) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X(ghost.x), Y(ghost.y + U), W(ghost) * s, U * s); ring(ghost, '#5A4435', 1) }
    if (on) { g.save(); g.globalAlpha = .94; g.shadowColor = 'rgba(35,20,10,.55)'; g.shadowBlur = 14 * s; g.shadowOffsetY = 6 * s; face(on); g.restore(); D.paint(g, o, G, 0, p => p === on); D.paint(g, o, G, 1, p => p === on, D.seen); pull(on) }
    return { ...G, X, Y, ring };
  }

  /* 浮水印：右上角客人名牌、左下角署名（邀請卡式細線）。固定的字先做成圖（金萱那題半糖），客人名字用手機裡選好的字體檔；字體檔不能放上網路，只存在那支手機 */
  const INK = { sub: ['data:image/png;base64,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', 97.7, 28], sign: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAxkAAABdCAQAAABjy2OTAAAn/0lEQVR42u2decAN1RvHP+9i30KRJVTWiEjWbCFrCa2yVCotlDUtkqKkiCRLKUmWypYsv5IQkqRF2ZJsFaFee7b3Pb8/zHvumXtn7iz33ve+ON/54533zpkzZ2bOnOecZ/k+CQINDQ0NDQ03SNSPQENDQ0NDiwwNDQ0NDS0yNDQ0NDS0yNDQ0NDQ0CJDQ0NDQ0OLDA0NDQ0NLTI0NDQ0NDS0yNDQ0NDQ0CJDQ0NDQ0OLDA0NDQ0NLTI0NDQ0NLTI0NDQ0NDQIkNDQ0NDQ4sMDQ0NDQ0NLTI0NDQ0NKKBZMcSxenNlWznNXbFua1Vqc0hPuWwi7JVqMweviQtCtfNS02S+ZZ/4njv2XmGSvzOWLZFcB9XcYDfYtzSLDSlKJtYpT+uCFCATpRgF++TEsdW1OUKftdvMirIxkmXX2l1/uDXiK51Ca9Qn6NM4xWinxBJhN+yi9/FWewSuQQRbDnFo2KueFMU9Xn+fSJNCCHETpHPsWx/o81LRGJEbUYgyou9QgghUkRth5I9xC6xR0wTl0V8zdBthHFHf4lsPmuoK1KEEELMjcIzCfeWfzRaOiWGVznftwLiL+Mp/iEuilsrPjLaME2/kYi3d8QJMUokOZarJQ4KIYRYLkpFcLWPRTo6+R71Bov+orjVMadT64gAGvm+hSziYbHHqOVnkcNXHT/KdtznWPagLFs34pf9rqzrs7DlGspy38Sgy+2StZfzWcNyWUOzGH4a3ZX+UlMPFT63XspT7B6nNlRV2lBJv5OItlzitBBCiHkOY1+C2Cyf+ZcRXO9fWctkX+c3EqeEEEIcFk1DjyY6LnECKORTpXIvmxjLpcb/lWjvq55iiqrMaWmXT+6XjHgZVkbulQ1b7hG5d23ULUQFuMzYO8WOIDXQELaTFrYH/EpLoJrr5xcJKir7lTKRWqAsCzno8KWcYQuPBp3Xmu854XDeIb6I8r1eoexfGacnpl63dAyvU45Fjm8m3JbCAuUbzVhcx1cctWnXMVZTzyh3jAUA3MT/yBmmvqaUk/vVImhXHmUs9DPaTCeLUc+bZLD5+3Je5g/eDer25SKsNcHD8QSiZ+1JDqupbCH3N0fFgoLl4DstSCPam2co5XCXZehNbnLL//+Nqc3Fej/eFru5tFAmEtZIoixjuFn5pTyzqUo2xylKY+Y5lvJrYUyO0zNLstmP/ptp7vhmwuEiWjI3hi0Md+UF1COXzdGc1GK+nCj34j8A6jPLGI6tcKuyvz5uX8sICodbJkRLZNzJZg6xkGvl7L4Pq9lGfwqGlF18Hhq3mihD8jtRr72K3Hst6EgbV+f/onQC2H7BmR7LUsF1WVVktAzzeQdPjq7WFl5fb6Z8FGq5Ki7rjDomHYz1ZKKh/OaeN/aa84HNFC/R9DW/F6c3cgP3KP/9z4/HlDvlzRSSgRaU5ynqc4NtR9hMX76yOVaS+VR0sS4YxCDXLfuADyx/T2MhvdkatQfdVu79x+Sov8aa8m5+DjpSRO69yW6gPdcBMI+v5ZHfWEDVC1pkFFH2NzA1ZBVYgL5y8lTM5rxJbAlZzd7BNQQUp99l8qfwFL252NeZMz2U3c+rvOrrzezkGw/+PQnUpoTy9DfHtVd9yecElPm95ShWTJm7dzS0BbfzAy9b1He9MqffEINRxA1yMkH57xADYiUyast6LmeGTZmdfMgMfghTS5cM1H4n0poD3Bul2rIq84NpMXCLrAXAP/SyLZFCdwBKGyLj8yAtZKAz/s2hC3peO5axFr/e5LgOud9C3fhXnD5sf330WXJkwHUu4TlGcsbHmd2Z76n8LczJNE/3WWWKBm0srD9n6MZKQ5QM4Vu+DCnRTtl/glScLV4fUNvxGVkJ4cOM5SnL8m8pLU+jg5VLfkAxVZTPSQ0x4sxVys4IOZrGV5RDNbcE4yQbmMi9lKUU/cMKjIwPK4ze9e5UZm9dPZju1lAjTK0Ps4UzCIRhCyrIfuOp72J4kO7cqYMFFFPfcWEj1cOv5nWpn7MyD05F6OvvHpt9CQwMbX/symdcr7K+/6/lBCOJGabVbLDI+JKFLq55t6PAwFZh1o+LLH5/jLuV/560bkVgldGJpng3RNejG71Nv21jCzuNbQd7PSw136Yc9W0H8sJysXeUow6ioJCytPrPZgD4isFR6zCP+TyvBr250+ZYK8vZ8Nmnfhl9OM5A/PjgeBcZ1RlBNcVW4xZjGOOy5Dd0Z915LaiSPK3nzeZvL4b102FcL26grQfFVBXukvtTQxSi9jhgmmZqqHiBjsa7vYSPacBp01d2mQyV6+eqtp8iaMlODhKqGBuh/DfVTr0Y6Jy7fV48OCa8K8t91vSn0kmx0JGmd/fh0pRkjXzK43iUqcTeDHat73PtY7HbOJppB3oyM6ZjnecZyXyT8TwWqMXjdD6Ph4pJdCCrz3Mf4iFPIuMjOtlM0/715Jhxh/I1zmGWHu+jgO28x/2kK/NfMSmabydgf/3eVW3zqGpYOevSCUjlOQ5YlmzHjcZ0/qwYOGKxfqjAbEUafGCvtE9WTFw5aeRZWbOKSRd8R+ivPA1vgvfbME+viLIumCUHgbLcR6iZ1ovImBd0ZCs9wy6Da8VcYMTa8TfeqGHyQSHGdC13M+ocVT5mj3H5zIAhdJFeeN15g9/le+ssYziecV3bj/wIwGzakYskmtLUtHJBqrgxIrImccqyptIsUfy/RtPTXjuUrOg6JzIRqMmzLGCcTfkcDOV6fuXlOPoNE1OPgZZB4X9FCQTI9DEd2c0CjtFIumV+xw02LyQyvMpHBJRSXSx90LPS2CRIynMDu9hmvPjEMMFYZegdVmSofiFH2BgDzhr4luHnscgQZAZrjRmX0tBh0lHVtKItFbbsP6yMAnfZaO7y5DFV5xzsCzuZxINy7L1eiozWcmL2pA99z37G0wdowHi6WrzrKvLqp2x8Vb9UvvOBDir7EJvsUiGEEINsLLZjjUD0Q+JS5ddHFXKBBjEKut8hr9DHoWSiOCHLNvV4lWnCC2aJRPGTsZ8iKounxGQx0JIVKEn0FovFPNHWdUs+lVdpb/r9tPHrfoFAbA/bvm9EYYFAlApbalTYdnRRSt55jhI2NPbwThcp573q4bw2Ya4/QRwTGYNj4i0Xz6O+OBzl6552QeNjtVWM0vUrxKFXdbUlx9kUZqwqIY7Lo/Xlr4uMX74SCb7acqn4z6ihS8ixjvJ6z1ueW0HyCApxWHR0ulaoUW4jDYHn2G8RLJ5dLrHzUs2VVT96WGHM/gUrcPJtmWMYlf9ktcerVMBbCNEDVDb272UETQBobjH/ecQwLbWmJms933sn7maCD5fCmgzhAVCiByaERGVs9fAej7gq1Y4HKcj3DGKPVl8D0I1unsoP5UlFlfFs1NvzchgfR3xGcY9ksg8Psi386kDEgysfra3nTF/YxRO8AcAYGaF2Fc0AOMy9Pteke5ls9LGRfB703aW7Ne2zXMu3ZLqkFVlDB7nu8UB+PoaHSQBGc4APg441UDy7Mzp0phenqc0hxvGtY9l7WMXV7GWCg29VKF7iFYdFuKqYmsEwY38kS+SQXpsiIYNlU7mcbuJZZCQwhrxcTzEfERW1DV8IjC75uEsKZv9oaJhKq1PNiBHRyGyIRfxTXko6DzeERiu04XVq+eJCwvCJXE1Pn2698cEY1lOTFXwjf+lreIM+GEFqg4mGyMjPOG4xqaxbSoVT6JSvL8MM+3UaQxkU9ByTrCYBoSJjE59yM5DIu/wUJBiay70vfHSPyHBAGn6zUZS/wg59JxlDFopbOJI54WM+JhDRPVuxaOyxsB+sMthxltBfsXlAgZDSkRCFJZAE5KIl08M8nUuC6PQ+BTDaly4y5sZcYKiEG9UtRGf8MVf5VNUJiZOR/0lLff8d56TIyKEMX4/ZzGvvUIJyb7X1mHpIsXrm8LlCaHYeCOGHaI01mStACVoF0RGmUZe6cmA+Gw2xg+Ima+lhPmWv6xZ8x3pD49GGCmxS1vxnPU1XMzHknJH0NPaW8kSQ00RRJtGYXYw01kRho79fMT77nEylhknONJcGtt5xezk9eZlsnKQ/r4dVBbxGTtIYFWSyxmeon5W3+3CqG4/7Jks/hWghjU1UB9qEERmhgl8dIKrJYMyLqcnnMW1t/rCiM/74n4kSIR0dHUXGMKyCqc5NkaEO2JEZ5zfpJZuh17BHbjaF5a9NR6kQxdHfFPewfnpHjogqzeODhh9WZ4sVQxvD7+pJPgtZSsymJnA5o8nLi04iYxW/GEvXajyiyJgrJXPUWx5Ce/zgcdqTyCxGhXTokgwnCcjGCObY5gkswhtkARLpzacsi4nIaEYPAOZxV8zjUDdSHWhBFl+DfQ3Dre9flvAT5VlDY47pr1xDI0NQ0pXAsEIhLrZZZyRQL4SKMYE0EoFDVJJJCHLTCICVNKAB5giexXShE4uZaTFteEzy2kE3Z5EB70rG1AGMl8PUHdKlbmBMH/GdjAKgLvtCAvEqSRfTJK62FRlXKwyk1aIiMkIldEFAMITnMsCJcrOh0rraZZCPGTcaf2dxivxATSZzW4a7fmqQKfXqY6JMS3hh4qhpNZDXNHZsYCIdfIiNw0y0VUwNCjMG5+NtiwluM4uwz2LS4Zcgms4B9sQsiTb8r6elnAt49KdHg/awiTGMFhpZ7OEpH0MOm318ZwwIFRnTqEcZXmIepxAIU+qjX0I80xoS0Imf/WWbiYYMh7j4s7jG9RnlTVrps5gChom+vRJ+qKERD1zLMo5E0ef1MEs9fB9EPflBfmULZvN6gFwkBG0BCsYTIcfObvnCKNWviUrYp50bxHMm9fK7bkTGfmkq2Slt+JWMC3zioFFf5uL1buQmwoXTpSNXXDt1FhOpWyhWso2mtHadU4Eg1qcnXJf9i9DwKjMuDnrC86U/SQ2D1HAtK0AaK5/PVDnzNC405GUBDXzwlhEmE11DFkS1xsy9OozUrfg0n9iEK5SR0eJnNRw25u+cdKSuIkDS/Xp2SF6asrLkFFTWlMk+HMMq8Izh0ZOZkewgMs6uJ/zD/bl7QlItucUaSXs4zMj19TV1gKy8R81ziomVDMtBh42aMjq5FhN4kvsp5ZqaZ4BVzgIF+1hML/bjlwp+HnbO0gEfsRdtY6Eq8wr+WMViQUNTlOq+1dDnFhZHIZrFDsOVSfBJ7uS49bB4v43/UQOwiTAIdK36RJOOL/MgixIin2pLNFbByN2WX1H2jArRQT4ouWSXs8g4c74HmgFBgo+Emt8z0IhiWS+jRsYZgYbXcp+FzpMoh4wddOEPtpxpnMiwt9rUYiZawEVy4QkWkUh+6Cjv46Wo3k8h7iaPy+yMWDhWfIZdmtIAfrAtdSIK6Yn+ZGUElrUE6ikO7sU4V5AQ1hszfuhiykvZN5QvN9niFfp/+QBfsk/5r5qUhkIJDNwQrB8jcyalCbxeETTM7WAyL5IKbDaGkpKKyJjIhqC6mkuRsdrSXRMH49pUOnLI7LmA2VR2u6E1bQ/A+0xlN1sobXxOvWTH/JjXKQDA80xz4TmVEAFbUmtXpTqTlfEZ9lbbG08IByUgYBL890fp+m1icE8tffrSRZ4zJho5Z3orHGp+0CED2KqJOo9YFo+cChmD8ibOj0+tnCOSZa6KNh7JMjDodJ8N4YRfbgoWKSsNyHdxvjBrJnIFz5MSrOWLITrxJAfCBOKdMuaBTYz/fzUSS57mBNmZqeQAO8l8gzWzCN1diK9Ek/4zNshMc0NVYbqIoT4tVe6mWLulYwNBoV9FlTm4NU1dLiXbeDKFbGrCkcoku80s1x0tYcsoPJFjcT4/8nUCvghQoyMyrmME1Vxbff9lOT1tPU2z86FS05/WBOjpIuN3riKcaSkzScLMQsZ8UwaKDHwOCdtpRq0gXuJPJNFyD0Y4hgolxFhkpLEsk6w5U9nOG6YEQRu5jecp7ynJEZ6IOw7jxDE1yZZjaqnih4dHRqLixl5FV7aIzp4sbhcKEiJaZeRQNAT+cRELQmLNw6EAbSmmxFwQFA1emUBq6Ob8445jipDssWMpwt90d+mdfZrzT2Tsl/mqEmhJPYLzaUcXT9DPlD0tMq/4ryT5WTo+44Rxb8W4zTGiPMExQWW4IXEDmY/aYYKH0p/wCeFSaX4QUVsOR3T2QfyvpB6O+nNdeV7nPMmsq4w6ngQGRmjvpZbxHg8rybyO0sLOPSfZ0XXtffIAhXmPJaS4eHinzpsukUsxPw9T7DD1pIqHGPhRZWdQBLEk7hbyi6WT862OIiP5vJwOcIEnBUvk5gjsl6HqjmU87vvs+Zz7IiM1ApFxOEpqzhfDZtqoTRcCiuC9FhahMYry+hbWuGeyJcgckkcOoBVZScbqu+Obdyu3wpYZQLaIvUXC4wS7XPjv4NlJVMVsKTIKe3I1PoPG+YAjLtLDuqElfJYXgGXcYXJ5uRBXGWfiZssIaEIGOKwsuxDOUWWyHMVTuZMlXsjP7W4sXGBdUoxWGS2YGRSuXjJoHdCLGywMlAVR3VubE6o/X8EI2zVTeJGRQ5HFsUEDbqYA90rBMdHkkvySpZdKfkaxGyTd+PWmyNGdLDA9x+k8TwkAF0oavcrQwNb5BaAh67jVflZ6QeBMmLGxkWU8VV4liWqfMMrHeS5jblIjON6Qj+V3foSOtrE6Lm0ZXue4kYuMvcqMvr0DG9Vgx9pKGIOjGfX5V/JoYRuhaiUycrpYZYSLy3DG37wNNJQiY7JpdTfEJDL2Sl+Wx4OcepsH0ZvcjUoO35B+pDHVRQqqrJ5TLGlcKJhOW24FivMVj1qQa7vD5Aj5cCvSKS53n2hisv3bZsrax9ErsQY1whzdwRWujOvZjFTO2Bq+7XArU6Q+ZxttnOyP0REZyVEI7lGXUH1xSxJABJQFTijoe5URLi7Duxg+CeS10XjOoxbu8gcS5En1iMt2ZIuKwVXj3FbBJJBEIkkkkUwySWQhC1nIxpvUpxCQlbfJFTYdAWFy1CwgskiXTnFnh+hHdPJ8hqI4eV2lVsvPF77q78cwqWJbwu3OTgzJiuf/4CC1DyGZBghJ7DOawUEPL3K/ia+4h/6UduERP42OVPURTpTGUt5zLHWxQspgJTJOZFCHPMU4HuIpXsYquD8Pd3OZg/fGTh/hg1Yi47AePc9hVGEEZUkklTOkkqr8TbPQz19sGtTdYBSprnhxzxe4m26P45oISAQP8qaPXJzu7+BNyWUreJ2+QeqrIjTgIMvNxoHAbQ90EBjWg+ozjOC4YuX4Lyq5IyYzGbvY3Zkmfp3qNvOOuQpHz4s+W1HQMiI4Z8xtGcGrjNPcC/RjuIXG9DRP83RM26Ga6TQn1bmMKUrwX2zwBmmM1SLDhG8tyUQHBKnUm4QzOBM7NqkHZU6/HiHZKmuxkPzATm5Xk2cHbvtnheYcDwaw46iG8QPnTYfIoqiu/orDKiNJcYo9QzYKUI+lxNPV+JApCVZ3Lnf00/rFll5hNx8xIAPSymoE1g8ViYV/3wH2KzTaY9jKYo91tDNR9ZMpMpl7FRl5TXa+TY53VCXkGSyJ2AIc3mm6sIVj7e2Gr9XTvBvCAZDEWwYFekkmc1XAnhK47a58FkIL0Nr0Oj4Kyfe9z+CNCvgW/XPefGIFbHiH3Ji/fyGaIuMQu6gA3BxnkfGvstYbFeHwVYK+/BfjVF0aZjG9LSSPm3ucJIUUDpJCCinUpzKwhC4GJ0FOfjZsdQn08ywy7jtHn2hWxV/qiGclYWAUyQ7cQvc4JD17hmeZw2BLG2U7ZU1anpwBWpZkJUB8Qshg8QBmU+tURzP0/vPmEytsIzJyZLhi6ogUGb0sS95LP8p4cmQ4yjr6sM6j6NwVZWq9m7XIIGPzU4/lKgQnOMlJTob5e4wjHOEwR4ztsGl61NhwnWjMUINK5Dhd+dKwgxy4YJ5nTt8T5dyKRmcy3YCiNPZpvsYlQaTV8UlMsi2vuiClqGNduIHmfpOzGLzHNTwXzJ4OoAStbztvOkQpRdmWEgfFVPp1jpNqDNZXUMYisUpjHwxNuWnAfMq6mhsVtBAZRUz0Iyl4Cc5sIQ3qxdDISHwdpax1LeTw04RAYrXneAHYFCbG4HxDLt8io77iZvA6XUkGekYoMgoxMCwPXS2PLVQdfz9UrajJYXT5fUJ0d31px12qKSRkCIkkV9TFTKFx1JlD8Z3kHamZJEPjMjAy+CItCOmDdU2L5+t3xn8pNV11UiuREcAWi0DJ8JghE8tqnJsoaTl1GMxiCrHIR7hn64idbOfGeZXh1Uv0RmWKvYnNVAJaUo4t+I9hg+fxmuXTHgNNSslh7qz+HbgMq/SjKxnAq0F6t0DX+TWCV3Cn5+EnY1YZm2wYKI/ENC7jIhnYFxisa1jQ4AWe/XqmI0iPDz/OCwBUMIgC1jILyElPadYv5tFvzEpkePeP+0+PuecpvrnA7tf/KuNGhV4fVlIJSGCgKdzW7crxgMkd2g2+c+QcbmkKCxzDDjciI5dFXPUR8gBZGEYdOnJUUXPkicoq47dMOpfaaDO3OEosI0tzK/OIwCojHF43VFRDDJFxdm7QyhAZPxn/V+YWvPiN5SMQ/qfBOZuotpGPNMDWKGeKbcbSsXRlHIy5xM1BxpvIKK2E970PLDL4vu5itGfalRRaM5yqrvNlpPAVPR3HnmGmyJCX3PkWD7JYY/RmMJcaS8HVtJH+U+WVGeTvEbyCz+lNdUNP2kbO5jeZUgleRt0M6hBXEkhjab3KiKXIyCu1nX8rg3XZiFhm8EGgVlK2I42f9ch7zqJPBMGchPXsx8YLapIHERSZYqpsnJ7pxUqqLC+4V9FfrAWWcJJsQAKjqOs5resayawdwFoZr/aedZqksOhh8pN9Oljtlmzj6WwliXbTlmWG8bISq2nGj4BKRrEmIuK6NEaS7oQZUF+MZzRqKF/dDIrKuErGXn8bB5GRz6R33MUfFA9RkWUELidgtYhX9jMNIs7XUCGD23aVh4nLCJmNhhjSA0Yfl9hMKp3m8J0VbymAY/zPsEjWog+vxrlXVTSxTCwNTbGcaNkVx0tRMg2ztvJBAhb6ZcbwXVFJsxKtl5Etzj5YFaXX9dogM3dOUwLJZziAQCBM+r5fjN8CW0N57En5227ucSEyfgMErXiDAZKyPB4i4wc0Mhe86LDHGdO7jMFaRzqeWH3VW8k4gR14/j968jcrLqecE2XUPJJ0tArxjTWZqqScOEbXUAVjsiVRVV2Z/ORtOpiOvU9tybSfj3lU5k9JuB09kVHC5JMTD1xje0/qKiM7z0aQ5LM4A2w/raJBFp71PBaX5xBQz32vx+hMhURTYJ7wRVsB0IHx/MZQZrq2PnzMrRFnplvDchpE/Zl8kYG9tKicVB5kp4fzBipm5X8kHeBGY12WlTnUNrHiYhMJ11oZIwjxhkTqi/qEsWvMD8lz8pJJZPWysl8mW3CnvyS16PdbBL73orastgBdeI3apDtjfR11kbEvTkbxwAe2EGzN3yfYGhFdwc8u9LPxdQqopnyOGvFEXiqShT/ZxzGSKMUTSiLh1AhSHHUgD1X5iPU8Gz5PAtGNRW9GV6q5NtviKjw1I3PIl/a1xmgl4x2OmdRxbzBOrusX0cAxYmqiQfbhhOo2LHwY/q3lgmK8eiv/vcvbuKDWKsoMI+74JG3520JknOB21kl/nv+oLRcyC6OWTyEwUK2K0wfa0Pi7J+wqAxrQ1kJBkNVV1pA/w+SVLiM9vv8intry6rKtP+lRO674QlnNB2NzBDr84TQlK1CZT1jLYxnmKnvSlsCwHL0pzUpeDPmKCnIlmzMJn/KVPkRGEkPk/iumOPkpDJVu9VWZTSuHEaQc0fEKzamEZudnsrJqXGuXHiE5yOj7oSTKuM82/c6vdOFDkoHfeVfhUZ1G9PLSpWNOXLpDESobezODPBiyKtafo8C/vBPSlSZxPevpahByJPAipZjHLE+uAWWlQiGeKC278UI9ZmeaIQoLBln/WEYzZhsEdNexitd4Nsa8BoTVpT/DU2QBbqB0UJxCCTaTA8EW1vEd30XobBMpKilKP1znpkhXeG8ISmVwjHcUFVIT3uPusIrCVxgmbSJ+kcIoRWBkYYYSqfUn7e0IkRJN4mMG15NOWDUtbO7opkxhBDU4Il/rkQhd5dR5fA0Z+TwzLt3hRiVWGRu1VJplUNp1rKYeCVRhvhEyV4unuIvp7GawokpwQplMITIChBDz9ZhNtH16vK0MOvKHzZFZIdMWr0KjjnSOT6QvP2WYI3uoGmUdAyX/Q4cgmtRryAEkUJ67GckK/mU+j2W4LxhBMVKnXE+nKjBIjh1dQ1YRI0wemHcx05REm5BMQZeRYLt9R4Dkyb5UASPY9+zE9h1l1PuHG+0dh5OVRdMU2hn71ul8zN1sGQBNpWSaErW43nrSsDQ1TrHCLeTi7GubmGxrF9uWfCS1s5dyNauAneyjEFCYAfRmPK9akBATktYoPZBwdVyHt9ZyzrHQdmk7xWOddbgw3VyRPj21fDElLKIEdbiN1lyhXHc/wxgdsWvpZmop+R3L8hUveKCfIEqx1APoF0SnnztozJnLzcokNzetaAX8yVw+YqXniAYicsKvJhWGhywy5Fnd31TpKjPYImRvD0NNmX3acTk3204Too2XlcyGR2gRFL5sKTISeZc7SQ/ZG+n6Ug9KWfty1Jr/qNx7Jy4DQT5ulpIfWx3idgsax3GKCP7H0P7/RSM+NvwhctKbhxnJEAdRWNH4MI4ZgjnSYcofcnODsfeW7aCUn44X8Iohp49zhtGa/MApBuDVZLyKVfQkL1W4jCycYT0bo5T2aj9NWEh9ORoMYkvICtstZ6ofddSDDDBxRwMsDkoicJi2lOIB7lM8ggCK8SiPsoeZfMSqDIo6ryEtuB9YkCoF7uS4fGZTpUvNLBtx/Br3mdSPVVnLLZ7jwf3gVYW39iA3sRYXaUJekjTGD3iwSVxNe9It+Luj1PyyMvrg+zg5dnYwTNw7mQXUoCJ72MJfnOQyhmLNPJWHcSbN617ayXXIRq7jTRmDkYOn6UCPsKqe5vKjORHCV5mUYc/hfuOzOCP9xzWwVB+mR+m4wQbK0ZhsrPDNlHCYFTG4l2O0VIQGNLUVGUWJLpVJZ54LyQiaylsm+u107OAZBtGGR2hEsP2xBz34nQlMyoAUDLfI9fdM4CHacpzt7OUYBZTYNeQ7Hi7pQ3+gs41YO8G9LDMJ5EtZyi18HuOV8ps8TMCG0cKR5cGIK/tBCCHENlE5KAatgQigWXB8mphtHDkqioccO7uNlGeftikRvI2XZzS1ONpeaU97gbhErBWpwisOixfCtOA7o9QdAnGp+E+5AxW3KWfUENtMxz4Vl4TU2kUcM5WZI0rYtmCVUaazyCteFoNFB1FNFBSJIo8YK8/fYJT9WP7SxfjlbDv3G/+1Mo6+bVveeksWO41yb4QcWyyigf0ue0TkW2Plqt18nJ8kqopaoohIMP1aTuxX6i0dxfYOVeodnGFPCZFLLJfX7WpTpoQ4LMukRni9i0RP8ZtFz/hUVHI8t4p4T5y07FcnxTRRN8ZPKr3V/QUiq+0IdFIUFogE8Yb85QeLkUHdhofUcUKU99y6tfLsSQ4l84g5yrU2hhmT5Ja+c6c4KD4U+UMKhBMZDUWa42foVWRcL84Y5edaHg8WGY/6HrDy27SgiXF8uUAgiojjlmdvFcmy24+WbRZCiP9Ed5uarxIbTXUcE/1FFotyBYz6Dojs4kXb9s+OscjoaJRKEQXDiIwfPHfnSS5Exu1is8+3+q3FxCZykfGcHAK2iVVirpgmpouvTVOIwyLreSAyELnENCGEEBMN8ZhHrBOnxQHxs1gq5opZYqlp4rM9gitVFhOCJlFCCHFKzBBVXNdRWDwvDtj0hHeCBHw0+1R148gfIpdAJIo1NmeOF4hkMUX+/7W4yOGOsoqvQ2oZFzORUUZsUK4zTeRxU7tTAXuRkVv8bvy+MMz53kRGfjmz3SsKuxIZXX12g1SR16YN3xitTe+4dcTnUjSm4x9RwZiJPyD2Kb+nieni8jD3ly9kfv6ZxVDTwTg2VCDus72DbWJvVOb6+2xE3HrjeC+LY7EWGVsjuJ9vYyAy5jpedURUB+74iQwEopTSh1uGvetZvuovJh4Xqy1q2yz6iUI+hFwv8Ydl6+6JWZ96z/j9LjlX7yt2hJy1WOQSJRURMEfkcnE/RcWeoHqmxkhk3C8OyXLHxf1ua/cvMsYZv/4pikRNZMyUZRvblLhFaU8bgcgn3hI7xR6P21pxr0396XPyp4M+ov5ivjgg0oQQW8VocYlAZBPdxHbTq10qqjveYbJ4K6hD3BpS5gNj3nr2ubYT31t04iMiethn0c7mxrFlIsni6Cfy3FWeu/MrIaq10G1NBHezxKK+G5TjD/gY5Co6zFB3hP0GvG9DlLoHZbjIME/iloe57+oeaysgeogVIRMwIY6IyaJeBK3MKh6wUHCNjlGfukScMESCWXnZVLwqvhV7xRmxVywVnUQW0U6kyPXpY67v5lplKPfXY51FRknxhXKFz0U597U7ZYw+YrNfmW6GX1DTsAk7UjxkrupgGNNTuZslOOfU2AocMhmbiEJ+ZIAlQf5fOxjGMCCBLIY/dU5WKDHqgkWMYjFuvPIfZCvDFL+n7CFl6ho5tvYYMTCzacITNFHO2cFtTI0a6fOvlumuzvrRdLD0yFkjfcq8OwHPoq9xJ/YxN4/RXSFk8IJ1Jt5jLJJD7fJR6wbKcx0duN3S9LuRVo5Ja7xhh7If3ywlKTSkIV1pH9JPz/CA4v+Pq/wSP4akVNjJfD5lmV3YmEuc4m0m0YWBJna69THqU23IBuwN8hVMZXHQCPCwjG//hS4eXHnWcTMLpLP+1z5oUP4L8dgKfhNrJQ/vTnoz25O9XDiF1e00Kv+XUorQaM4i4DCNHbpNDb4xBohJ3OfQlqd4CThE57BcN9ON4WyajxxWzhhND3ZT03EIKCGpyI7wPqM9+ti34wPDK2sP5UJoVjZTjh+oGRTbWojGlKcgR1nLfE6Sl1tMiTT94gBzLMT5HczgFK1smKVy8DZtSWQBXS280p3QiHvIzZeMj5KDqBt8Ygi50OeKJyrAa6hFTapxMflIZhubmMqcqEcE5GODEe+0m4pRo+GJrEWNaEBdinExp9jOMt70TBh6ueIjtp/vWMH8KOdgyUo3njZccH+mZoyiujoyhdM0Y6lDuTd5BPiHgUzw3NPLMpE6nOQjHvFxF6/Qz9jrZOEEDIXZQwLwM6OY6lVcJzi6MV/PCMqwjX5BMQL9qcpQF8xDbelGXlYwxLHrX8JwsjDA0fnwBq7kN8cX5hdX84eyNiJMfu96/Mx85vuiV6jIWOrwC50tPpqC1GSVj6E4uqjNwbD5ORJIyNDgqUhdOdtSlt18HEcyDC8oyP2UZAcTPeeVzszoQX22sZbvPHG/4jFWpj012c34GH5Bd/Cri2QAhXiBXYxzNZpY30mqz9VXPsbQlJNM52mbb7QN17HUVpcTocjQIGb01Wn6IWhoaJxL0CJDQ0NDQ8P1TFdDQ0NDQ0OLDA0NDQ0NLTI0NDQ0NLTI0NDQ0NDQIkNDQ0NDQ4sMDQ0NDQ0tMjQ0NDQ0NLTI0NDQ0NDQIkNDQ0NDQ4sMDQ0NDQ0tMjQ0NDQ0tMjQ0NDQ0NAiQ0NDQ0NDiwwNDQ0NDQ0tMjQ0NDQ0ooD/A7BwySV2YLsIAAAAAElFTkSuQmCC', 264.3, 31] };
  let who = '', nameFont = '"jf-openhuninn", ', dl = null;
  const inks = {}; for (const k in INK) { inks[k] = new Image(); inks[k].src = INK[k][0] }
  const useFont = async () => { nameFont = '"jf-openhuninn", ' };
  let fontTry = null, fontDone = false;
  const oldFont = () => fontTry ||= (async () => {
    try {
      await Promise.all([
        document.fonts.load('400 28px "jf-openhuninn"'),
        document.fonts.load('600 36px "jf-openhuninn"')
      ]);
      await document.fonts.ready;
    } catch { }
    nameFont = '"jf-openhuninn", ';
    fontDone = true;
  })();
  async function keepFont() { return true }
  const fontLost = () => '';
  const chars = t => window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(t)].map(x => x.segment) : [...t];
  function mark(g, W, H) {
    let k = 1; const M = 36, light = (x, y, w, h, line) => { const d = g.getImageData(x, y, w, h).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; n /= d.length / 4; k = n > 85 && n < 165 ? 1.25 : 1; return n > line };
    const ink = (dark, a) => `rgba(${dark ? '66,46,33' : '255,255,255'},${Math.min(.95, a * k)})`;   // 淺牆用咖啡、深牆用白；不深不淺的牆（k）再濃一點
    const stamp = (k, x, y, c) => { const [, w, h] = INK[k], m = inks[k]; if (!m.naturalWidth) return; const t = document.createElement('canvas'); t.width = m.naturalWidth; t.height = m.naturalHeight; const q = t.getContext('2d'); q.drawImage(m, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, t.width, t.height); g.drawImage(t, x, y - h / 2, w, h) };
    const drawSign = (x, y, c, sz = 25) => {
      const txt = window.partnerSign ? window.partnerSign() : '新莊旗艦店・門市專員';
      g.save(); g.font = `500 ${sz}px ${nameFont}"PingFang TC","Noto Sans TC",sans-serif`; g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, x, y); g.restore();
    };
    g.save(); g.textBaseline = 'middle'; g.textAlign = 'left';
    if (o.sg !== 0) { const dark = light(M, H - 62, 340, 40, 165); g.fillStyle = ink(dark, .5); g.fillRect(M, H - 53, 2, 22); drawSign(M + 13, H - 42, ink(dark, .78), 23) }
    if (who.trim()) {
      let l = chars(who.trim().replace(/\s+/g, ' ')), z = 38; const wide = () => { g.font = `${z}px ${nameFont}"PingFang TC","Noto Sans TC",sans-serif`; return l.reduce((a, c) => a + g.measureText(c).width + 3, -3) };
      while (wide() > 400 && z > 25) z--; if (wide() > 400) { while (l.length > 1 && wide() > 380) l.pop(); l.push('…') }
      const b = wide(), a = INK.sub[1], w = Math.max(a, b) + 56, h = 104, x = W - M - w, y = M, dark = light(x, y, w, h, 125);
      g.beginPath(); g.moveTo(x + 12, y); g.arcTo(x + w, y, x + w, y + h, 12); g.arcTo(x + w, y + h, x, y + h, 12); g.arcTo(x, y + h, x, y, 12); g.arcTo(x, y, x + w, y, 12); g.closePath(); g.fillStyle = `rgba(255,255,255,${dark ? .2 : .08})`; g.fill(); g.strokeStyle = ink(dark, dark ? .32 : .42); g.lineWidth = 1.5; g.stroke();
      stamp('sub', x + (w - a) / 2, y + 27, ink(dark, .64)); g.fillStyle = ink(dark, .3); g.fillRect(x + w / 2 - 18, y + 44, 36, 1.5);
      g.fillStyle = ink(dark, .74); let q = x + (w - b) / 2; for (const c of l) { g.fillText(c, q, y + 72); q += g.measureText(c).width + 3 }
    }
    g.restore();
  }
  function shareImg() {   // 給客人的圖：場景＋清單＋原價合計
    const c = document.createElement('canvas'), w = 1080, V = span(), h = Math.round(w * ratio()), l = list(), b = box(o.ps), t = same(), dl2 = D.mine(o), ex = o.ds.some(d => !D.IT[d.k].own && D.show(o, d)); c.width = w; c.height = h + 250 + l.length * 54 + (dl2.length ? 150 + dl2.length * 54 : 0) + (ex ? 36 : 0);
    const g = c.getContext('2d'); g.fillStyle = '#F8F3EC'; g.fillRect(0, 0, w, c.height); g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); paint(g, w, V); g.restore(); mark(g, w, h);
    const f = (n, b) => g.font = `${b || 400} ${n}px "jf-openhuninn","PingFang TC","Noto Sans TC",sans-serif`, tx = (s, x, y, c, r) => { g.fillStyle = c || '#332923'; g.textAlign = r ? 'right' : 'left'; g.fillText(s, x, y) };
    f(40, 600); tx(t && !loose1() ? `MODO ${t}` : 'MODO 組合收納櫃', 56, h + 72); f(30); tx(`整組 寬 ${r1(b.r - b.l)} × 深 40 × 高 ${b.h} 公分`, w - 56, h + 70, '#6C5645', 1);
    l.forEach((x, i) => { const y = h + 136 + i * 54; f(31); tx(`${x.name}　× ${x.n}`, 56, y); tx(money(x.sum), w - 56, y, '', 1) });
    const y = h + 136 + l.length * 54; g.fillStyle = '#D6C9B8'; g.fillRect(56, y - 26, w - 112, 2); f(38, 600); tx('原價合計', 56, y + 34); tx(money(total(o.ps)), w - 56, y + 34, '', 1); f(24); let z = y + 84; if (dl2.length) { z = y + 112; f(32, 600); tx('搭配的家飾', 56, z); dl2.forEach((x, i) => { f(29); tx(`${x.name} ${x.size}　× ${x.n}`, 56, z + 56 + i * 54); tx(money(x.sum), w - 56, z + 56 + i * 54, '', 1) }); z += 56 + dl2.length * 54; f(29, 600); tx('家飾原價合計', 56, z); tx(money(dl2.reduce((a, x) => a + x.sum, 0)), w - 56, z, '', 1); z += 66 } f(24); tx('擺放示意圖，實際大小與顏色以門市實品、現場丈量為準。', 56, z, '#6C5645'); if (ex) tx(`${dl2.length ? '其他' : '畫面中的'}書、植物、電視、生活用品為情境示意，不含在商品內。`, 56, z + 36, '#6C5645'); return c.toDataURL('image/jpeg', .92);
  }
  const loose1 = () => o.ps.some(loose);

  function modo() {
    load(sheetImg, 'modo.jpg'); D.load(); if (!once || Modo.again) { if (once) { Object.assign(o, { ps: [], ds: [], sg: 0, c: 0, w: '' }); photo = null; view = { z: 1, x: 0, y: 0 } } once = 1; Modo.again = 0; Object.assign(o, store.get('modo') || {}); o.bg = Math.max(0, SCENES.findIndex(x => x.name === o.bgn)); delete o.bgn; o.ds ||= [] } const past = []; let sel = null, drag = null, md = o.ds.length ? 1 : 0, sd = null, cat = 'own', kn = -1, kt = 0; const E = () => (lim() || span()) / 2;
    const thumb = (k, c) => `<i class="mp${MODS[k][1] > 1 ? ' d' : ''}" style="background-position:${MODS[k][2] / (10 - MODS[k][1]) * 100}% ${c * 100}%"></i>`;
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>MODO 試擺</h1></div></div></header><main class="wrap mo"><div class="top"><div class="stage"><canvas aria-label="試擺畫面，按住櫃子可以拖"></canvas><p class="tip"></p><div class="acts"></div></div>
      <div class="scroll" data-sc></div><section class="card zoomer" hidden><h2>對比例</h2><p class="hint" style="margin:2px 0 10px">問客人原本的櫃子多寬，把白色的尺對到跟它一樣寬。空白處一指移動，兩指縮放；也可以直接用櫃子比，一格 40 公分。</p><div class="two"><div class="f"><label for="mo-r">原本的櫃子多寬</label><input id="mo-r" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="例如 120"></div><div class="f"><label for="mo-z">大小微調</label><input id="mo-z" type="range" min="0.25" max="3" step="0.01"></div></div><div class="two"><button class="btn soft" data-fine>對好了</button><button class="btn soft" data-swap>換沒櫃子的照片</button></div></section>
      <div class="seg mds">${['拼櫃子', '擺家飾'].map((x, n) => `<button type="button" data-md="${n}">${x}</button>`).join('')}</div>
      <section class="card" data-m1><h2>這組想當什麼用</h2><p class="hint" style="margin:2px 0 10px">點一個就幫你擺好，再點一次換擺法。</p><div class="sets" data-kits></div>
      <h2 style="margin-top:20px">自己加</h2><p class="hint" style="margin:2px 0 0">點一下就擺上去，再用手指拖到想放的格子。</p><div class="scroll" data-cat></div><div class="pal dp"></div></section>
      <section class="card" data-m0><div class="ghead" style="margin:0 0 10px"><h2>點一下就加進去</h2></div><div class="seg" data-cs>${COL.map((c, n) => `<button type="button" data-c="${n}">${c}</button>`).join('')}</div><div class="pal"></div>
      <div class="f" style="margin:14px 0 0"><label for="mo-w">客人的牆多寬（可不填）</label><input id="mo-w" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="例如 280" value="${esc(o.w)}"></div></section>
      <section class="card" data-m0><h2>從官方組合開始</h2><p class="hint" style="margin:2px 0 10px">會換掉畫面上的，再自己加減。</p><div class="sets">${SETS.map((s, n) => `<button class="chip" data-set="${n}">${s[0]}</button>`).join('')}</div></section><div class="sumup" aria-live="polite"></div></div><section class="card give" hidden><h2>給客人的圖</h2><div class="f" style="margin:10px 0 0"><label for="mo-n">客人 LINE 名稱（不填就不放名牌）</label><input id="mo-n" autocomplete="off" autocapitalize="off" enterkeyhint="done" maxlength="40" placeholder="例如 小小薇"></div><div class="sets" data-who></div><label class="ck"><input type="checkbox" id="mo-s"> 左下角放我的署名</label><img class="pv" alt="給客人的圖預覽"><p class="hint fo"></p><div class="two" style="margin-top:12px"><button class="btn main" data-img>複製圖片</button><button class="btn soft" data-dl>下載圖片</button></div><button class="btn line" data-txt style="width:100%;margin-top:10px">複製清單文字</button></section></main><input type="file" accept="image/*" hidden><input type="file" class="ff" hidden>`);
    let same2 = false; const cv = $('canvas', el), g = cv.getContext('2d'), file = $('input[type=file]', el), ff = $('.ff', el); who = '';
    let lt; const look = () => { clearTimeout(lt); lt = setTimeout(() => { if (o.ps.length && el.isConnected) $('.pv', el).src = shareImg() }, 350) };   // 預覽：停手才重畫
    const fontHint = () => $('.fo', el).innerHTML = '圖上文字已自動套用 jf 粉圓體。';
    $('#mo-s', el).checked = o.sg !== 0; $('[data-who]', el).innerHTML = [...new Set(live().map(v => v.line).filter(Boolean))].slice(0, 6).map(n => `<button class="chip" data-nm="${esc(n)}">${esc(n)}</button>`).join('');
    fontHint(); oldFont().then(() => { fontHint(); look() }); dl = window.WebDL || null;
    ff.addEventListener('change', async () => { const f = ff.files[0]; ff.value = ''; if (!f) return; let b; try { b = await f.arrayBuffer(); await useFont(b.slice(0)) } catch { return toast('這個檔案不是字體，選 .otf 或 .ttf') } fontHint(); look(); toast(await keepFont(b) ? '字體記在這支手機了' : '這次可以用，下次打開要再選一次') });
    const snap = () => { past.push(pack()); if (past.length > 40) past.shift() };
    const keep = () => store.set('modo', { ps: o.ps, ds: o.ds, sg: o.sg, bgn: (SCENES[o.bg] || SCENES[0]).name, c: o.c, w: o.w });
    function scene() {
      const w = cv.clientWidth; if (!w) return; const d = Math.min(3, devicePixelRatio || 1), V = drag?.V || span(), h = Math.round(w * ratio()); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + 'px' }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const on = drag?.go && drag.p || null, dn = drag?.go && drag.d || null, G = paint(g, w, V, on, on ? { k: on.k, ...drag.to } : null, own() && cm(ref), dn), box2 = (d, c, dash) => { const q = D.at(o, d, G); if (!q) return; g.save(); g.strokeStyle = c; g.lineWidth = 2; g.setLineDash(dash ? [5, 5] : []); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 3; g.strokeRect(q.x - 3, q.y - 3, q.w + 6, q.h + 6); g.restore() }; if (dn) { if (drag.to) { g.save(); g.globalAlpha = .35; D.draw(g, o, G, drag.to); g.restore(); box2(drag.to, '#fff', 1) } D.draw(g, o, G, { k: dn.k, free: drag.free }, 1) }
      if (own() && cm(ref)) ruler(G, cm(ref)); if (!on) { o.ps.filter(loose).forEach(p => G.ring(p, '#C0492F', 1)); if (sel) G.ring(sel, '#fff'); if (sd && !dn && D.show(o, sd)) box2(sd, '#fff') }
    }
    function ruler(G, n) {   // 對比例的尺，只在畫面上，不會進到給客人的圖
      const a = G.X(-n / 2), b = G.X(n / 2), y = G.Y(U + 14), t = `${r1(n)} 公分`; g.save(); g.lineCap = 'round';
      for (const [c, k] of [['rgba(40,28,20,.75)', 6], ['#fff', 3]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(a, y - 10); g.lineTo(a, G.Y(0)); g.moveTo(b, y - 10); g.lineTo(b, G.Y(0)); g.moveTo(a, y); g.lineTo(b, y); g.stroke() }
      g.font = '600 15px "PingFang TC",sans-serif'; const q = g.measureText(t).width + 18; g.fillStyle = '#3B2C22'; g.fillRect((a + b - q) / 2, y - 13, q, 26); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, (a + b) / 2, y + 1); g.restore();
    }
    function bar() {
      $('.tip', el).textContent = !o.ps.length ? '從下面點一顆櫃子加進來，再用手指拖' : ''; $('.tip', el).hidden = !!o.ps.length;
      if (md) return $('.acts', el).innerHTML = sd ? '<button data-a="dnext">換一個</button><button data-a="ddup">再一個</button><button data-a="ddel">拿掉</button>' : `<button data-a="undo" ${past.length ? '' : 'disabled'}>上一步</button><button data-a="dclr" ${o.ds.length ? '' : 'disabled'}>清掉家飾</button>`;
      $('.acts', el).innerHTML = sel ? `<button data-a="swap">換款</button>${opens(sel) ? `<button data-a="open">${sel.op ? '關上' : '打開'}</button>` : ''}<button data-a="color">換色</button><button data-a="dup">再一顆</button><button data-a="del">拿掉</button>` : `${o.ps.some(opens) ? `<button data-a="all">${allOpen() ? '全部關上' : '全部打開'}</button>` : ''}<button data-a="undo" ${past.length ? '' : 'disabled'}>上一步</button><button data-a="clear" ${o.ps.length ? '' : 'disabled'}>清空</button>`;
    }
    const allOpen = () => o.ps.filter(opens).every(p => p.op);
    function move(l, on) {   // 開關的動畫
      const t0 = performance.now(), from = l.map(amt), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 750; l.forEach((p, i) => { mov.set(p, from[i]); on ? p.op = 1 : delete p.op }); const me = run = {};
      const tick = n => { if (me !== run) return l.forEach(p => mov.delete(p)); const x = Math.min(1, Math.max(0, n - t0) / ms), k = x < .5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2; l.forEach((p, i) => x < 1 ? mov.set(p, from[i] + ((on ? 1 : 0) - from[i]) * k) : mov.delete(p)); scene(); if (x < 1) requestAnimationFrame(tick) };
      requestAnimationFrame(tick); keep(); bar(); look();
    }
    let run = null;
    function change() {   // 換款：其他櫃子都不動
      const p = sel, big = MODS[p.k][1] > 1, row = two => `<div class="pal">${MODS.map((m, k) => (m[1] > 1) === two ? `<button data-to="${k}" ${k === p.k || !swap(p, k) ? 'disabled' : ''}>${thumb(k, p.c)}<b>${m[0]}</b><small>${k === p.k ? '現在這款' : money(price(k, p.c))}</small></button>` : '').join('')}</div>`;
      const no = !big && !swap(p, DR), note = big ? '會換成 2 顆一樣的單格，之後可以再各自換。' : no ? '旁邊要有一顆單格，或空一格的位置，才換得成雙格。' : '會跟旁邊的單格合成一顆，旁邊沒櫃子就用空位。';
      const m = sheet('換成哪一款', `<div class="mo-sw"><h2>${big ? '雙格' : '單格'}</h2>${row(big)}<h2 style="margin-top:18px">${big ? '單格' : '雙格'}</h2><p class="hint">${note}</p>${row(!big)}</div>`, '');
      m.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (!b || b.disabled) return; const r = swap(p, +b.dataset.to); if (!r) return; snap(); o.ps = o.ps.filter(q => !r.out.includes(q)).concat(r.add); sel = r.add[0]; close(); done(); if (r.say) toast(r.say) });
    }
    function side() {
      $$('[data-md]', el).forEach(b => { const on = +b.dataset.md === md; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) }); $$('[data-m0]', el).forEach(x => x.hidden = !!md); $('[data-m1]', el).hidden = !md;
      $('[data-kits]', el).innerHTML = D.KITS.map((k, n) => `<button class="chip${n === kn ? ' on' : ''}" data-kit="${n}">${k.n}</button>`).join(''); const cs = $('[data-cat]', el).scrollLeft; $('[data-cat]', el).innerHTML = D.CAT.map(([k, n]) => `<button class="chip${k === cat ? ' on' : ''}" data-ct="${k}">${n}</button>`).join(''); $('[data-cat]', el).scrollLeft = cs; $('.dp', el).innerHTML = Object.values(D.IT).filter(x => x.g === cat).map(x => `<button data-dk="${x.k}">${D.thumb(x.k)}<b>${x.n}</b>${x.own ? `<small>${money(D.price(x.k))}</small>` : ''}</button>`).join('');
      $('[data-sc]', el).innerHTML = SCENES.map((s, n) => `<button class="chip ${o.bg === n ? 'on' : ''}" data-bg="${n}">${s.name}</button>`).join('');
      $('.zoomer', el).hidden = true;
      $$('[data-c]', el).forEach(b => { const on = +b.dataset.c === o.c; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) });
      $('[data-m0] .pal', el).innerHTML = MODS.map((m, k) => `<button data-k="${k}">${thumb(k, o.c)}<b>${m[0]}</b><small>${money(price(k, o.c))}</small>${k === PUSH && o.c === 1 ? '<small class="w">先查庫存</small>' : ''}</button>`).join('');
    }
    function sum() {
      const b = box(o.ps), l = list(), w = wallW(), t = same(), warn = [];
      $('.give', el).hidden = !b; look(); if (!b) return $('.sumup', el).innerHTML = '';
      const wide = r1(b.r - b.l), left = r1(w - wide);
      if (o.ps.some(loose)) warn.push('紅框的櫃子下面有空的地方，要移到下面有櫃子撐住的位置。');
      if (b.h > 160) warn.push('官方組合最高 4 層（160 公分），再往上疊要先問過公司。');
      if (w && left < 0) warn.push(`比牆寬 ${-left} 公分，放不下。`); else if (lim() && (b.l < -w / 2 - .5 || b.r > w / 2 + .5)) warn.push('有櫃子超出牆邊，往中間移一點。');
      $('.sumup', el).innerHTML = `<section class="card"><h2>${t ? `跟官方「${t}」一樣` : '目前擺的'}</h2>${lines([['整組大小', `寬 ${wide}　深 40　高 ${b.h}`], ...(w && left >= 0 ? [['牆還剩', `${left} 公分`]] : [])])}<div style="margin-top:8px">${l.map(x => `<div class="ln"><span>${x.name} × ${x.n}</span><b>${money(x.sum)}</b></div>`).join('')}<div class="ln tt"><span>原價合計</span><b>${money(total(o.ps))}</b></div>${(l => l.length ? `<div class="ln" style="margin-top:10px"><b>搭配的家飾</b></div>${l.map(x => `<div class="ln"><span>${x.name} × ${x.n}</span><b>${money(x.sum)}</b></div>`).join('')}<div class="ln tt"><span>家飾原價合計</span><b>${money(l.reduce((a, x) => a + x.sum, 0))}</b></div>` : '')(D.mine(o))}</div>${warn.map(x => `<p class="hint warn">${x}</p>`).join('')}${b.h > 40 ? '<p class="hint">有疊高，記得裝附的防傾倒五金。</p>' : ''}</section>`;
    }
    function guide() { return toast('此測試版不開放上傳客人家照片') }
    const all = () => { keep(); look(); scene(); bar(); side(); sum() }, done = () => { settle(); if (D.sync(o, E())) toast('有家飾放不下，先拿掉了'); if (sd && !o.ds.includes(sd)) sd = null; keep(); scene(); bar(); sum() };
    function add(k, c) {
      if (o.ps.length >= 60) return toast('先放到 60 顆為止'); const q = pack(), at = spot(k); if (!at) return toast('這面牆放不下這一顆'); past.push(q);
      const p = { k, c, ...at }; o.ps.push(p); if (!own() && !wallW() && p.x + W(p) > 150) { const b = box(o.ps), d = (b.l + b.r) / 2; o.ps.forEach(q => q.x -= d) } sel = null; done();
    }
    const cmAt = e => { const r = cv.getBoundingClientRect(), G = geo(cv.clientWidth, drag?.V || span()); return { x: (e.clientX - r.left - G.cx) / G.s, y: (G.foot - (e.clientY - r.top)) / G.s } };
    const hit = q => [...o.ps].reverse().find(p => q.x >= p.x && q.x <= p.x + W(p) && q.y >= p.y && q.y <= p.y + U);
    cv.addEventListener('touchstart', e => { if (own() || e.touches.length === 1 && (md ? dat(e.touches[0]) : hit(cmAt(e.touches[0])))) e.preventDefault() }, { passive: false });   // 按在櫃子上才擋捲動，空白處一樣能滑頁面
    const dat = e => { const r = cv.getBoundingClientRect(); return D.hit(o, e.clientX - r.left, e.clientY - r.top, geo(cv.clientWidth, drag?.V || span())) };
    const fing = new Map(); let pinch = null;
    const two = () => { const [a, b] = [...fing.values()], r = cv.getBoundingClientRect(); return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top } };
    cv.addEventListener('pointerdown', e => {
      if (own()) { fing.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fing.size === 2) { if (drag?.p) { drag.p.x = drag.x; drag.p.y = drag.y } drag = null; sel = null; const G = geo(cv.clientWidth, 300), t = two(); pinch = { ...t, z: view.z, X: (t.x - G.cx) / G.s, Y: (G.foot - t.y) / G.s }; try { cv.setPointerCapture(e.pointerId) } catch { } bar(); return scene() } if (fing.size > 2) return }
      if (drag || e.button) return; const q = cmAt(e), p = md ? null : hit(q);
      if (md) { const d = dat(e); if (d) { const w = D.pos(o, d); drag = { id: e.pointerId, V: span(), d, sx: e.clientX, sy: e.clientY, x: w.x, y: w.y, was: pack() }; try { cv.setPointerCapture(e.pointerId) } catch { } return } if (sd) { sd = null; scene(); bar(); return } }
      if (p) { drag = { id: e.pointerId, V: span(), p, q, x: p.x, y: p.y, sx: e.clientX, sy: e.clientY, was: pack() }; try { cv.setPointerCapture(e.pointerId) } catch { } }
      else if (o.bg === -1 && photo) { drag = { id: e.pointerId, V: span(), sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y }; try { cv.setPointerCapture(e.pointerId) } catch { } }
      else if (sel) { sel = null; scene(); bar() }
    });
    cv.addEventListener('pointermove', e => {
      if (fing.has(e.pointerId)) fing.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch) { if (fing.size < 2) return; const t = two(), w = cv.clientWidth; view.z = Math.max(.25, Math.min(3, pinch.z * t.d / pinch.d)); let G = geo(w, 300); view.x += (t.x - (G.cx + pinch.X * G.s)) / w; view.y += (t.y - (G.foot - pinch.Y * G.s)) / w; $('#mo-z', el).value = view.z; return scene() }
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (drag.d) { if (!drag.go && Math.hypot(dx, dy) < 6) return; drag.go = 1; sd = null; const s = geo(cv.clientWidth, drag.V).s, x = drag.x + dx / s, y = Math.max(0, drag.y - dy / s); drag.free = [x, y, 0]; drag.to = D.near(o, drag.d.k, x, y, E())?.d || null; return scene() }
      if (!drag.p) { view.x = drag.vx + dx / cv.clientWidth; view.y = drag.vy + dy / cv.clientWidth; return scene() }
      if (!drag.go && Math.hypot(dx, dy) < 6) return; if (!drag.go) { drag.go = 1; sel = null }
      const q = cmAt(e), p = drag.p; p.x = drag.x + q.x - drag.q.x; p.y = Math.max(0, drag.y + q.y - drag.q.y); drag.to = land(p, p.x, p.y, drag.V); scene();
    });
    const up = e => {
      fing.delete(e.pointerId); if (pinch) { if (!fing.size) pinch = null; return }
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.d) { if (!d.go) { sd = sd === d.d ? null : d.d; scene(); return bar() } if (e.type !== 'pointercancel' && d.to) { past.push(d.was); const n = o.ds.indexOf(d.d); o.ds.splice(n, 1); o.ds.push(d.to); D.settle(o, d.to, d.d, E()) } return done() } if (!d.p) { sel = null; bar(); return scene() }
      if (!d.go) { sel = sel === d.p ? null : d.p; scene(); return bar() }
      if (e.type === 'pointercancel') { d.p.x = d.x; d.p.y = d.y } else { past.push(d.was); Object.assign(d.p, d.to) } done();
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    el.addEventListener('input', e => { if (e.target.id === 'mo-w') { o.w = e.target.value; keep(); scene(); sum() } if (e.target.id === 'mo-n') { who = e.target.value; look() } if (e.target.id === 'mo-s') { o.sg = e.target.checked ? 1 : 0; keep(); look() } if (e.target.id === 'mo-r') { ref = e.target.value; scene() } if (e.target.id === 'mo-z') { view.z = +e.target.value; scene() } });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && /^mo-[wrn]$/.test(e.target.id)) e.target.blur() });
    file.addEventListener('change', () => { const f = file.files[0]; file.value = ''; if (!f) return; const m = new Image(), u = URL.createObjectURL(f); m.onload = () => { photo = m; o.bg = -1; ref = ''; if (!same2) view = { z: 1, x: 0, y: 0 }; all(); el.scrollTop = 0; toast(same2 ? '已換照片，比例沿用剛剛的' : '先對比例，再開始擺') }; m.onerror = () => toast('這張照片打不開，換一張試試'); m.src = u });
    el.addEventListener('click', e => {
      const h = s => e.target.closest(s); let b;
      if (h('[data-back]')) return close();
      if (b = h('[data-md]')) { md = +b.dataset.md; sel = sd = null; side(); bar(); return scene() } if (b = h('[data-ct]')) { cat = b.dataset.ct; $('.dp', el).scrollLeft = 0; return side() }
      if (b = h('[data-kit]')) {
        const n = +b.dataset.kit; snap(); kt = n === kn ? kt + 1 : 0; kn = n; const K = D.KITS[n]; let say = '';
        if (!o.ps.length) { const w = Math.max(...K.start.map(([k, x]) => x + MODS[k][1])) * U; o.ps = K.start.map(([k, x, y]) => ({ k, c: o.c, x: x * U - w / 2, y: y * U })) }
        settle(); D.sync(o, E()); let op = []; if (!o.ps.some(D.seen)) { op = o.ps.filter(p => p.k === FLAP || p.k === DF); if (op.length) { op.forEach(p => p.op = 1); say = '這組沒有開放格，先把門片打開' } else say = '這組沒有開放格，先擺櫃子上面' }
        D.kit(o, n, kt, E()); sd = null; side(); done(); if (say) toast(say); return el.scrollTop = 0;
      }
      if (b = h('[data-dk]')) { if (!o.ps.length && D.IT[b.dataset.dk].fl !== 2) return toast('先拼櫃子，再擺家飾'); if (o.ds.length >= 80) return toast('先放到 80 件為止'); D.sync(o, E()); const d = D.free(o, b.dataset.dk, E()); if (!d) return toast(D.IT[b.dataset.dk].fl === 2 ? '櫃子旁邊沒有空位' : '太大了，這組沒有地方放'); snap(); o.ds.push(d); sd = d; return done() }
      if (b = h('[data-k]')) return add(+b.dataset.k, o.c);
      if (b = h('[data-c]')) { o.c = +b.dataset.c; keep(); return side() }
      if (b = h('[data-bg]')) { o.bg = +b.dataset.bg; return all() }
      if (h('[data-ph]')) return guide(); if (h('[data-fine]')) { ref = ''; scene(); side(); return toast('比例對好了，可以開始擺') } if (h('[data-swap]')) { same2 = true; return file.click() }
      if (b = h('[data-set]')) { snap(); const l = SETS[b.dataset.set][1], w = Math.max(...l.map(([k, x]) => x + MODS[k][1])) * U; o.ps = l.map(([k, x, y]) => ({ k, c: o.c, x: x * U - w / 2, y: y * U })); o.ds = []; kn = -1; sel = null; done(); return el.scrollTop = 0 }
      if (h('[data-img]')) { if (!sheetImg.naturalWidth) return toast('圖片還沒載到，請再按一次'); return copyImg({ name: 'MODO 試擺', file: shareImg() }) }
      if (b = h('[data-nm]')) { who = $('#mo-n', el).value = b.dataset.nm; return look() }
      if (h('[data-ff]')) return ff.click();
      if (h('[data-dl]')) {
        if (!sheetImg.naturalWidth) return toast('圖片還沒載到，請再按一次'); const u = shareImg(), hold = () => sheet('長按圖片就能存', `<p class="hint" style="margin:0 0 10px">長按下面的圖，選「加入照片」或「分享」。</p><img class="hold" src="${u}" alt="給客人的圖">`, '');
        if (!dl) return hold(); return void dl.save({ filename: `MODO ${who.trim().replace(/[\\/:*?"<>|.]+/g, ' ').trim() || '試擺'}.jpg`, data: toBlob(u) }).then(() => { }, x => ['declined', 'rate_limited'].includes(x?.code) ? 0 : hold());
      }
      if (h('[data-txt]')) { const x = box(o.ps); return copy([`MODO 組合收納櫃　寬 ${r1(x.r - x.l)} × 深 40 × 高 ${x.h} 公分`, ...list().map(i => `${i.name} × ${i.n}　${money(i.sum)}`), `原價合計 ${money(total(o.ps))}`, ...(l => l.length ? ['', '搭配的家飾', ...l.map(i => `${i.name} ${i.size} × ${i.n}　${money(i.sum)}`), `家飾原價合計 ${money(l.reduce((a, x) => a + x.sum, 0))}`] : [])(D.mine(o))].join('\n'), '已複製清單') }
      if (b = h('[data-a]')) {
        const a = b.dataset.a;
        if (a === 'swap') return change(); if (a === 'open') return move([sel], !sel.op); if (a === 'all') return move(o.ps.filter(opens), !allOpen());
        if (a === 'undo') { if (past.length) [o.ps, o.ds] = JSON.parse(past.pop()); sel = sd = null } else if (a === 'clear') { snap(); o.ps = []; o.ds = []; kn = -1; sel = null; who = $('#mo-n', el).value = '' }
        else if (a === 'color') { snap(); sel.c = 1 - sel.c } else if (a === 'dclr') { snap(); o.ds = []; kn = -1; side() } else if (a === 'ddel') { snap(); o.ds = o.ds.filter(d => d !== sd); sd = null } else if (a === 'ddup') { const d = D.free(o, sd.k, E()); if (!d) return toast('沒有位置再放一個'); snap(); o.ds.push(d); sd = d }
        else if (a === 'dnext') { const L = Object.values(D.IT).filter(x => x.g === D.IT[sd.k].g), w = D.pos(o, sd), i = L.findIndex(x => x.k === sd.k); for (let n = 1; n < L.length; n++) { const q = D.near(o, L[(i + n) % L.length].k, w.x, w.y - (sd.dy || 0), E()); if (q && q.dist < 22) { snap(); if (sd.dy) q.d.dy = sd.dy; o.ds[o.ds.indexOf(sd)] = q.d; sd = q.d; D.settle(o, sd, null, E()); break } } }
        else if (a === 'del') { snap(); o.ds = o.ds.filter(d => d.i !== sel.i); o.ps = o.ps.filter(p => p !== sel); sel = null } else if (a === 'dup') return add(sel.k, sel.c);
        done();
      }
    });
    for (const s of SCENES) if (s.img && !pics[s.img]) { const m = pics[s.img] = new Image(); m.src = s.img; m.addEventListener('load', () => scene()) }
    if (!sheetImg.complete) sheetImg.addEventListener('load', scene, { once: true }); if (!D.im.complete) D.im.addEventListener('load', () => { scene(); look() }, { once: true }); new ResizeObserver(() => drag || scene()).observe(cv); if (o.bg === -1 && !photo) o.bg = 0; all();
  }
  const ready = im => im.complete && im.naturalWidth ? 1 : new Promise((ok, no) => { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', no, { once: true }) });
  const front = async (st, w, wall = '#EFEAE2') => {   // 只畫櫃子和家飾，四周留一點牆
    load(sheetImg, 'modo.jpg'); D.load(); await ready(sheetImg); await ready(D.im); const was = { ...o }; Object.assign(o, { ps: st.ps, ds: st.ds || [], w: '', bg: 0 }); try {
      const b = box(o.ps), R = o.ds.filter(d => D.show(o, d)).map(d => [D.pos(o, d), D.POS[d.k]]), L = Math.min(b.l, ...R.map(([q, a]) => q.x + a[4])) - 12, Q = Math.max(b.r, ...R.map(([q, a]) => q.x + a[4] + a[6])) + 12, T = Math.max(b.h, ...R.map(([q, a]) => q.y + a[5])) + 14, s = w / (Q - L), c = document.createElement('canvas'), g = c.getContext('2d'), F = 16 * s; c.width = w; c.height = Math.round(T * s + F); g.fillStyle = wall; g.fillRect(0, 0, w, c.height); g.fillStyle = '#D9CFC2'; g.fillRect(0, c.height - F - 13 * s, w, F + 13 * s);
      paint(g, w, Q - L, null, null, 0, null, { w, h: c.height, s, line: c.height - F, cx: -L * s, foot: c.height - F }); return { c, l: b.l, r: b.r, h: b.h, L, Q, T, s };
    } finally { Object.assign(o, was) }
  };
  window.Modo = { open: modo, MODS, COL, SETS, front, W, price, state: () => { const s = store.get('modo') || {}; return { ps: s.ps || [], ds: s.ds || [] } }, atlas: async () => { load(sheetImg, 'modo.jpg'); await ready(sheetImg); return atlas() } };
  window.RoomScenes = SCENES;   // 「客廳與電視距離」共用同一批場景
  TOOLS.unshift({ name: 'MODO 試擺', g: '擺擺看', sub: '選場景，把櫃子拖著擺，馬上算出合計', run: modo });
  window.Ink = { INK, inks, chars, useFont, oldFont, keepFont, fontLost, fam: () => nameFont, drawSign(g, x, y, c, sz = 24) { const txt = window.partnerSign ? window.partnerSign() : '新莊旗艦店・門市專員'; g.save(); g.font = `500 ${sz}px ${nameFont}"PingFang TC","Noto Sans TC",sans-serif`; g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(txt, x, y); g.restore(); } };   // 參考報價共用同一份字體和簽名
})();
