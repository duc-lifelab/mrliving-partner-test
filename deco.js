'use strict';
/* MODO 試擺的家飾：有哪些、放哪裡、怎麼畫、一鍵情境。圖集 deco.webp 由 第5步/make_deco.py 產生，尺寸單位公分。
   每件家飾跟著一顆櫃子走：i＝那顆的編號、c＝第幾格（沒有 c＝放在櫃子上面）、dx＝離格子中間（或櫃子左邊）多遠、dy＝疊在別的東西上面多高；沒有 i＝放在地上，x＝位置。 */
window.MoDeco = (() => {
  const POS = {"pl3": [2, 2, 462, 738, -42.41, 124.3, 76.93, 123.0], "vase": [468, 2, 246, 736, -13.06, 73.6, 24.55, 73.6], "fr1": [718, 2, 349, 486, -24.93, 69.5, 49.86, 69.36], "viig": [1071, 2, 466, 450, -29.5, 56.97, 59.0, 56.97], "fr2": [1541, 2, 349, 418, -24.93, 59.79, 49.86, 59.64], "bg1": [2, 744, 321, 399, -16.12, 40.08, 32.07, 39.86], "pl1": [327, 744, 127, 374, -6.37, 37.82, 12.71, 37.43], "viiv": [458, 744, 407, 360, -29.0, 51.3, 58.0, 51.3], "knight": [869, 744, 85, 352, -4.24, 35.2, 8.5, 35.2], "varm": [958, 744, 360, 348, -22.5, 43.48, 45.0, 43.48], "lt2": [1322, 744, 226, 347, -11.28, 35.54, 22.57, 34.71], "lp1": [1552, 744, 287, 332, -15.67, 33.28, 28.71, 33.21], "mg3": [2, 1147, 310, 311, -15.5, 31.12, 31.0, 31.14], "bk4": [316, 1147, 329, 305, -16.43, 30.61, 32.86, 30.5], "lt1": [649, 1147, 219, 304, -10.91, 30.9, 21.86, 30.36], "lt3": [872, 1147, 219, 304, -10.91, 30.9, 21.86, 30.36], "bk2": [1095, 1147, 329, 296, -16.43, 29.7, 32.86, 29.64], "mg1": [1428, 1147, 220, 291, -11.0, 29.17, 22.0, 29.14], "bk1": [1652, 1147, 329, 276, -16.43, 27.68, 32.93, 27.64], "ty1": [2, 1462, 202, 274, -10.12, 28.08, 20.21, 27.43], "bh1": [208, 1462, 191, 273, -9.47, 27.38, 19.07, 27.29], "bk3": [403, 1462, 329, 271, -16.43, 27.24, 32.86, 27.14], "bh2": [736, 1462, 191, 270, -9.47, 27.01, 19.07, 27.0], "bs1": [931, 1462, 324, 259, -16.18, 26.04, 32.36, 25.86], "bh3": [1259, 1462, 185, 236, -9.5, 23.82, 18.5, 23.64], "bx1": [1448, 1462, 320, 236, -16.0, 23.68, 32.0, 23.57], "bx2": [2, 1740, 320, 236, -16.0, 23.68, 32.0, 23.57], "kt3": [326, 1740, 304, 226, -15.07, 22.85, 30.36, 22.64], "tw1": [634, 1740, 282, 225, -14.07, 22.93, 28.21, 22.5], "pl2": [920, 1740, 253, 222, -12.07, 22.73, 25.29, 22.21], "fr3": [1177, 1740, 274, 215, -11.86, 21.65, 27.36, 21.5], "ty2": [1455, 1740, 278, 203, -13.93, 20.56, 27.79, 20.29], "kt1": [1737, 1740, 257, 195, -14.44, 19.61, 25.71, 19.5], "ihana": [2, 1980, 200, 176, -10.0, 17.63, 20.0, 17.65], "lp2": [206, 1980, 420, 174, -21.0, 17.77, 42.0, 17.43], "kt4": [630, 1980, 316, 172, -15.82, 17.66, 31.64, 17.21], "hvit": [950, 1980, 190, 134, -9.5, 13.4, 19.0, 13.4], "sh1": [1144, 1980, 283, 127, -14.39, 12.98, 28.32, 12.68], "sh3": [1431, 1980, 283, 127, -14.39, 12.98, 28.32, 12.68], "terra": [1718, 1980, 210, 122, -10.5, 12.22, 21.0, 12.22], "bf1": [2, 2160, 250, 103, -12.75, 10.44, 25.0, 10.29], "kt2": [256, 2160, 297, 98, -13.66, 10.11, 29.71, 9.79], "sh2": [557, 2160, 273, 91, -13.82, 9.45, 27.27, 9.13], "bf2": [834, 2160, 250, 84, -12.77, 8.59, 25.0, 8.43], "sl1": [1088, 2160, 279, 78, -14.14, 8.05, 27.93, 7.75]}, U = 40, IN = 36.4, HI = 35.6, FL = 3, EYE = 130, DIST = 360;
  const CAT = [['own', '居家先生家飾'], ['bk', '書'], ['lt', '燈・植物'], ['fr', '畫和電視'], ['bx', '收納'], ['sh', '鞋子・包'], ['kt', '廚房'], ['ty', '小孩']];
  /* n 名字、g 分類、f 底部多寬（沒寫＝整件寬）、z 放櫃子上時往後退幾公分、fl 可以放地上、say 給 AI 看的說明、own 圖庫的 [產品, 尺寸名稱開頭] */
  const IT = {
    vase: { n: 'Aeternus 花器', g: 'own', f: 23, z: 16, fl: 1, say: '白色格紋陶瓷大花器，直徑 23、高 51 公分，插幾枝尤加利葉', own: ['Aeternus 花器', 'Aeternus 花器'] },
    terra: { n: 'Terra 陶瓷大碗', g: 'own', z: 9, say: '米色直條紋陶瓷大碗，附木蓋，直徑 21、高 11 公分', own: ['Terra 陶瓷大碗', 'Terra 陶瓷大碗'] },
    ihana: { n: 'ihana 水果碗', g: 'own', z: 9, say: '金色圓碗裝幾顆水果，直徑 20、高 9.5 公分', own: ['ihana 水果碗', 'ihana 水果碗'] },
    hvit: { n: 'Hvit 燭台', g: 'own', z: 8, say: '白色圓盤燭台，旁邊一個圓圈把手，插一根短蠟燭，直徑 19 公分', own: ['Hvit 燭台', 'Hvit 燭台'] },
    knight: { n: 'Knight 燭台', g: 'own', z: 10, say: '黑色細長金屬燭台，高 28 公分，插一根短蠟燭', own: ['Knight 燭台', 'Knight 燭台'] },
    varm: { n: 'Varm 抱枕', g: 'own', z: 12, fl: 1, say: '芥末黃綠色粗織方形抱枕，45×45 公分', own: ['Varm 抱枕', 'Varm 抱枕'] },
    viiv: { n: 'Viiva 抱枕 黑白直條', g: 'own', z: 12, fl: 1, say: '黑白細條紋方形抱枕，60×60 公分', own: ['Viiva 抱枕', 'Viiva 抱枕 黑白直條'] },
    viig: { n: 'Viiva 抱枕 灰色', g: 'own', z: 12, fl: 1, say: '灰色拼色方形抱枕，有幾條白色細線，61×61 公分', own: ['Viiva 抱枕', 'Viiva 抱枕 灰色直條'] },
    bk1: { n: '一排書 淺色', g: 'bk', say: '滿滿一排直立的書，米白和駝色' }, bk2: { n: '一排書 彩色', g: 'bk', say: '滿滿一排直立的書，深藍、綠、橘和米白' }, bk3: { n: '一排書 深色', g: 'bk', say: '滿滿一排直立的書，深咖啡、墨綠和深藍' }, bk4: { n: '一排繪本', g: 'bk', say: '滿滿一排薄的兒童繪本，顏色繽紛' },
    bh1: { n: '幾本書 淺色', g: 'bk', say: '五六本直立的米色書，右邊一本斜靠' }, bh2: { n: '幾本書 彩色', g: 'bk', say: '五六本直立的彩色書，右邊一本斜靠' }, bh3: { n: '幾本書 深色', g: 'bk', say: '四五本直立的深咖啡色書，右邊一本斜靠' },
    bf1: { n: '平放三本', g: 'bk', say: '三本書平放疊起來' }, bf2: { n: '平放兩本', g: 'bk', say: '兩本書平放疊起來' }, mg1: { n: '雜誌', g: 'bk', say: '一本家居雜誌，封面朝前立著' },
    lt1: { n: '檯燈 藍色', g: 'lt', f: 15, z: 15, say: '藍色蘑菇造型檯燈，高約 30 公分' }, lt3: { n: '檯燈 白色', g: 'lt', f: 15, z: 15, say: '白色蘑菇造型檯燈，高約 30 公分' }, lt2: { n: '紙燈', g: 'lt', f: 15, z: 14, say: '橢圓形和紙檯燈，高約 35 公分' },
    pl1: { n: '虎尾蘭', g: 'lt', z: 12, say: '一小盆虎尾蘭，米白色盆' }, pl2: { n: '小盆栽', g: 'lt', f: 13, z: 14, say: '一小盆圓葉綠色植物，水泥色盆' }, pl3: { n: '橄欖樹（地上）', g: 'lt', f: 32, z: 10, fl: 2, say: '一盆約 125 公分高的橄欖樹，淺灰色盆' },
    fr1: { n: '木框畫', g: 'fr', z: 34, fl: 1, say: '一幅約 50×70 公分的木框抽象畫，靠牆立著' }, fr2: { n: '黑框畫', g: 'fr', z: 34, fl: 1, say: '一幅約 50×60 公分的黑框抽象畫，靠牆立著' }, fr3: { n: '相框', g: 'fr', z: 11, say: '一大一小兩個相框' }, tv: { n: '電視 55 吋', g: 'fr', z: 18, say: '55 吋電視，有腳座，螢幕是關的' }, mg3: { n: '唱片封面', g: 'fr', z: 14, say: '一張深藍色唱片，封面朝前立著' }, lp1: { n: '一排黑膠', g: 'fr', say: '一排直立的黑膠唱片' }, lp2: { n: '黑膠唱盤', g: 'fr', z: 3, say: '木紋黑膠唱盤，寬約 42 公分' },
    bs1: { n: '編織籃', g: 'bx', fl: 1, z: 6, say: '一個藤編收納籃' }, bx1: { n: '收納盒 米色', g: 'bx', z: 6, say: '一個米色布面有蓋收納盒' }, bx2: { n: '收納盒 灰色', g: 'bx', z: 6, say: '一個灰色布面有蓋收納盒' }, tw1: { n: '毛巾', g: 'bx', z: 10, say: '一疊摺好的米白色毛巾' },
    sh1: { n: '白色球鞋', g: 'sh', fl: 1, z: 5, say: '一雙白色球鞋' }, sh2: { n: '皮鞋', g: 'sh', fl: 1, z: 5, say: '一雙咖啡色皮鞋' }, sh3: { n: '綠色球鞋', g: 'sh', fl: 1, z: 5, say: '一雙灰綠色球鞋' }, sl1: { n: '室內拖鞋', g: 'sh', fl: 1, z: 5, say: '一雙米色室內拖鞋' }, bg1: { n: '帆布袋', g: 'sh', fl: 1, z: 14, say: '一個米白色帆布袋，咖啡色提把' },
    kt1: { n: '手沖壺', g: 'kt', z: 10, say: '黑色細嘴手沖壺，木頭把手' }, kt2: { n: '馬克杯', g: 'kt', z: 10, say: '三個馬克杯，米白、磚紅和灰綠' }, kt3: { n: '密封罐', g: 'kt', z: 12, say: '三個高低不同的陶瓷密封罐，木頭蓋' }, kt4: { n: '鑄鐵鍋', g: 'kt', z: 8, say: '一個磚紅色鑄鐵鍋' },
    ty1: { n: '小熊', g: 'ty', z: 9, fl: 1, say: '一隻坐著的咖啡色布偶熊' }, ty2: { n: '積木和小車', g: 'ty', z: 12, say: '幾塊木頭積木和一台藍色木頭小車' }
  };
  POS.tv = [0, 0, 0, 0, -61.7, 75.5, 123.4, 75.5]; for (const k in IT) { const p = POS[k] || [0, 0, 9, 9, -10, 20, 20, 20]; Object.assign(IT[k], { k, w: p[6], h: p[5], f: IT[k].f || p[6], z: IT[k].z || 8 }) }
  const im = new Image(), load = () => im.src ? 0 : im.src = 'deco.webp';
  /* ── 放在哪 ── */
  const wide = p => [1, 1, 1, 1, 2, 2, 2][p.k] * U, slots = p => p.k === 3 || p.k === 6 ? [] : wide(p) > U ? [0, 1] : [0], seen = p => [0, 4].includes(p.k) || !!p.op && slots(p).length > 0, host = (o, d) => d.i && o.ps.find(p => p.i === d.i);
  function pos(o, d) { const t = IT[d.k], p = host(o, d); if (d.free) return { x: d.free[0], y: d.free[1], z: d.free[2] }; if (!d.i) return { x: d.x, y: 0, z: t.z }; if (!p) return null; return d.c != null ? { x: p.x + 20 + d.c * U + d.dx, y: p.y + FL + (d.dy || 0), z: 0, in: 1 } : { x: p.x + d.dx, y: p.y + U + (d.dy || 0), z: t.z } }
  const show = (o, d) => { const p = host(o, d); return d.c == null || !!p && seen(p) };
  const minus = (a, b, cut) => { let l = [[a, b]]; for (const [x, y] of cut) l = l.flatMap(([p, q]) => y <= p + .5 || x >= q - .5 ? [[p, q]] : [[p, x], [y, q]].filter(r => r[1] - r[0] > 1)); return l };
  function tops(o) {   // 櫃子上面空著的地方，同高相鄰的接起來
    const l = o.ps.flatMap(p => minus(p.x, p.x + wide(p), o.ps.filter(q => q !== p && q.y < p.y + U + 1 && q.y + U > p.y + U + 1).map(q => [q.x, q.x + wide(q)])).map(([a, b]) => ({ a, b, y: p.y + U }))).sort((a, b) => a.y - b.y || a.a - b.a), r = [];
    for (const t of l) { const q = r[r.length - 1]; q && Math.abs(q.y - t.y) < 1 && t.a - q.b < 1.5 ? q.b = Math.max(q.b, t.b) : r.push({ ...t }) } return r;
  }
  const floor = (o, e) => minus(-e, e, o.ps.filter(p => p.y < 1).map(p => [p.x, p.x + wide(p)]));
  const under = (o, x, y) => o.ps.find(p => Math.abs(p.y + U - y) < 1 && x >= p.x - .1 && x <= p.x + wide(p) + .1);
  function spots(o, k, e) {   // 這件家飾放得下的每一個地方
    const t = IT[k], l = []; if (t.w <= IN && t.h <= HI) for (const p of o.ps) if (seen(p)) for (const c of slots(p)) { const m = (IN - t.w) / 2; l.push({ y: p.y + FL, a: p.x + 20 + c * U - m, b: p.x + 20 + c * U + m, mk: x => ({ k, i: p.i, c, dx: x - p.x - 20 - c * U }) }) }
    if (t.fl !== 2) for (const s of tops(o)) if (t.f <= s.b - s.a + 2) { const m = Math.min(t.f / 2 - 1, (s.b - s.a) / 2); l.push({ y: s.y, a: s.a + m, b: s.b - m, top: s, mk: x => { const p = under(o, x, s.y) || o.ps.find(p => Math.abs(p.y + U - s.y) < 1); return { k, i: p.i, dx: x - p.x } } }) }
    if (t.fl) for (const [a, b] of floor(o, e)) if (t.f <= b - a) l.push({ y: 0, a: a + t.f / 2, b: b - t.f / 2, fl: 1, mk: x => ({ k, x }) });
    return l;
  }
  const near = (o, k, x, y, e) => { let r = null, m = 1e9; for (const s of spots(o, k, e)) { const X = Math.max(s.a, Math.min(s.b, x)), d = Math.abs(X - x) + Math.abs(s.y - y) * 1.2; if (d < m) { m = d; r = { d: s.mk(X), dist: d } } } return r };
  const rect = (o, d) => { const q = pos(o, d), t = POS[d.k]; return q && [q.x + t[4], q.x + t[4] + t[6], q.y, d.i && d.c == null ? 't' : d.c != null ? 'c' : 'f'] };
  function free(o, k, e) {   // 自己找最空的位置：跟別的家飾疊到越少越好
    const L = o.ds.map(d => rect(o, d)).filter(Boolean), t = IT[k], big = t.w > IN || t.h > HI, own = t.g === 'own' || t.g === 'lt'; let r = null, m = 1e9;
    for (const s of spots(o, k, e)) for (let i = 0, n = s.b - s.a < 4 ? 0 : Math.ceil((s.b - s.a) / 4); i <= n; i++) { const x = n ? s.a + (s.b - s.a) * i / n : (s.a + s.b) / 2, A = x + POS[k][4], B = A + t.w, hit = L.reduce((q, r) => Math.abs(r[2] - s.y) < 14 ? q + Math.max(0, Math.min(B, r[1]) - Math.max(A, r[0])) : q, 0), c = hit * 10 + (s.fl ? t.fl === 2 ? 0 : 60 : own ? s.top ? 0 : 30 : s.top ? 30 : 0) + (big ? 0 : s.y / 100) + (s.top || s.fl ? Math.min(i, n - i) * .3 : Math.abs(i - n / 2) * .4); if (c < m) { m = c; r = s.mk(x) } }
    return r;
  }
  /* 放進已經有東西的格子：先往旁邊挪；真的沒空位，就跟原本那件交換位置（像拼圖一樣），不會疊在一起 */
  function fit(o, d) {   // 在同一格裡找離原位最近、不重疊的位置，回傳還疊到幾公分
    const L = o.ds.filter(q => q !== d && !q.dy && q.i === d.i && q.c === d.c).map(q => rect(o, q)), m = Math.max(0, (IN - IT[d.k].w) / 2), n = Math.ceil(m * 2), x0 = d.dx; let r = [1e9, x0]; if (!L.length) return 0;
    for (let i = 0; i <= n; i++) { d.dx = n ? -m + 2 * m * i / n : 0; const a = rect(o, d), h = L.reduce((t, b) => t + Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])), 0), c = Math.max(0, h - 1) * 100 + Math.abs(d.dx - x0); if (c < r[0]) r = [c, d.dx, h] } d.dx = r[1]; return r[2];
  }
  function settle(o, d, from, e) {
    if (d.c == null || d.dy || fit(o, d) <= 2) return; const a = rect(o, d), hit = o.ds.filter(q => { if (q === d || q.i !== d.i || q.c !== d.c) return 0; const b = rect(o, q); return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 2 });
    o.ds = o.ds.filter(q => !hit.includes(q)); for (const q of hit) { let n = null; const up = o.ds.filter(r => r.dy && r.i === q.i && r.c === q.c && Math.abs(r.dx - q.dx) < POS[q.k][6] / 2); if (from && from.c != null) { n = { k: q.k, i: from.i, c: from.c, dx: 0 }; o.ds.push(n); if (fit(o, n) > 2) { o.ds.pop(); n = null } } if (!n) { n = free(o, q.k, e); if (n) o.ds.push(n) } if (n) for (const r of up) if (n.c != null) Object.assign(r, { i: n.i, c: n.c, dx: n.dx }); else { r.i = n.i; delete r.c; r.dx = n.dx; if (!n.i) { o.ds = o.ds.filter(x => x !== r) } } }   // 疊在上面的東西跟著走
  }
  /* 櫃子動過之後：編號補齊，家飾跟著走；原本的地方沒了就換到最近放得下的地方，真的沒地方才拿掉 */
  function sync(o, e) {
    let m = Math.max(0, ...o.ps.map(p => p.i || 0)); const used = new Set(); for (const p of o.ps) { if (!p.i || used.has(p.i)) p.i = ++m; used.add(p.i) } let lost = 0; const T = tops(o);
    o.ds = o.ds.filter(d => IT[d.k]).flatMap(d => {
      const p = host(o, d), q = p && pos(o, d); let ok = !d.i ? floor(o, 1e4).some(([a, b]) => d.x - IT[d.k].f / 2 >= a - 2 && d.x + IT[d.k].f / 2 <= b + 2) : p && (d.c != null ? slots(p).includes(d.c) : T.some(s => Math.abs(s.y - p.y - U) < 1 && q.x >= s.a - 1 && q.x <= s.b + 1 && IT[d.k].f <= s.b - s.a + 2));
      if (!ok) { const a = q || d.at && { x: d.at[0], y: d.at[1] } || { x: d.x || 0, y: 0 }, n = near(o, d.k, a.x, a.y + (d.i && d.c == null && p ? U : 0), e); if (!n || n.dist > 95) { lost++; return [] } d = n.d }
      const z = pos(o, d); d.at = [z.x, z.y - (d.dy || 0)]; return [d];
    });
    for (const d of o.ds) if (d.dy && !o.ds.some(q => q !== d && !q.dy && q.i === d.i && q.c === d.c && Math.abs(q.dx - d.dx) < POS[q.k][6] / 2)) delete d.dy;
    return lost;
  }
  /* ── 畫 ── */
  const cache = new Map();
  function sprite(k, w, h, inn) {
    const id = `${k}|${w}|${h}|${inn}`; let c = cache.get(id); if (c) return c; if (cache.size > 160) cache.clear(); c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), a = POS[k];
    if (k === 'tv') { const f = h * .055, m = w * .008; g.fillStyle = '#1b1b1c'; for (const x of [.16, .8]) { g.beginPath(); g.moveTo(w * x + w * .012, h - f - 2); g.lineTo(w * x + w * .028, h - f - 2); g.lineTo(w * x + w * .046, h); g.lineTo(w * x - w * .006, h); g.fill() } g.fillRect(0, 0, w, h - f); const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#34373b'); s.addColorStop(.42, '#24272a'); s.addColorStop(.43, '#1d1f22'); s.addColorStop(1, '#17191b'); g.fillStyle = s; g.fillRect(m, m, w - 2 * m, h - f - 2.4 * m) }
    else { if (!im.complete || !im.naturalWidth) return null;   // 還沒載完就先不存，不然會存到空白圖
      const r = im.naturalWidth / 2000; g.imageSmoothingQuality = 'high'; g.drawImage(im, a[0] * r, a[1] * r, a[2] * r, a[3] * r, 0, 0, w, h) }
    if (inn) { g.globalCompositeOperation = 'source-atop'; const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(45,24,10,.34)'); s.addColorStop(.5, 'rgba(45,24,10,.14)'); s.addColorStop(1, 'rgba(45,24,10,.05)'); g.fillStyle = s; g.fillRect(0, 0, w, h) }
    cache.set(id, c); return c;
  }
  const at = (o, d, G) => { const q = pos(o, d); if (!q) return null; const a = POS[d.k], f = DIST / (DIST + q.z), s = G.s * f, hy = G.foot - EYE * G.s; return { x: G.cx + (q.x + a[4]) * s, y: hy + (EYE - q.y - a[5]) * s, w: a[6] * s, h: a[7] * s, cx: G.cx + q.x * s, by: hy + (EYE - q.y) * s, s, in: q.in, z: q.z } };
  function draw(g, o, G, d, lift) {
    const r = at(o, d, G); if (!r || r.w < 1) return; const c = sprite(d.k, Math.max(1, Math.round(r.w * Math.min(2, g.getTransform().a || 1))), Math.max(1, Math.round(r.h * Math.min(2, g.getTransform().a || 1))), r.in ? 1 : 0); if (!c) return;
    if (!lift) { const a = IT[d.k].f / 2 * r.s * 1.12, b = Math.max(2, a * .13); g.save(); g.translate(r.cx, r.by - b * .15); g.scale(1, b / a); const q = g.createRadialGradient(0, 0, 0, 0, 0, a); q.addColorStop(0, 'rgba(30,16,8,.5)'); q.addColorStop(.7, 'rgba(30,16,8,.28)'); q.addColorStop(1, 'rgba(30,16,8,0)'); g.fillStyle = q; g.fillRect(-a, -a, 2 * a, 2 * a); g.restore() }
    g.save(); g.shadowColor = lift ? 'rgba(35,20,10,.5)' : r.in ? 'rgba(25,12,5,.4)' : 'rgba(35,22,12,.3)'; const k = g.getTransform().a || 1; g.shadowBlur = (lift ? 9 : 4) * r.s * k; g.shadowOffsetX = (r.in ? 1 : 1.6) * r.s * k; g.shadowOffsetY = (lift ? 5 : 1.2) * r.s * k; g.imageSmoothingQuality = 'high'; g.drawImage(c, r.x, r.y, r.w, r.h); g.restore();
  }
  /* 哪些先畫：0＝櫃子上面和地上，1＝格子裡（open(p)＝那顆櫃子現在看得到裡面） */
  function paint(g, o, G, step, who, open, on) { const l = o.ds.filter(d => d !== on && who(host(o, d) || null) && (d.c != null) === !!step && (!step || open(host(o, d)))); l.sort((a, b) => step ? (a.dy || 0) - (b.dy || 0) : pos(o, b).z - pos(o, a).z || (a.dy || 0) - (b.dy || 0)); for (const d of l) draw(g, o, G, d) }
  const hit = (o, x, y, G) => { const l = o.ds.filter(d => show(o, d)).map(d => ({ d, r: at(o, d, G), z: pos(o, d)?.z })).filter(q => q.r).sort((a, b) => a.z - b.z || (b.d.dy || 0) - (a.d.dy || 0)), pad = 4; return (l.find(({ r }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) || l.find(({ r }) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad * 2 && y <= r.y + r.h + pad))?.d };
  /* ── 一鍵情境：in＝每一格放什麼（輪流用）、t＝上面放什麼（l 靠左、r 靠右、c 中間、b 靠左後面）、s＝階梯的小平台、fl＝地上、start＝畫面沒有櫃子時先放的組合 ── */
  const b = (k, x = 0, y = 0) => [k, x, y], KITS = [
    { n: '書櫃', in: [[b('bk2')], [b('bh1', -8), b('pl1', 11)], [b('bk1')], [b('bf1'), b('terra', 0, 9.2)], [b('bk3')], [b('bh2', -8), b('knight', 12)], [b('mg1')], [b('bx1')]], t: [['fr1', 'b'], ['lt1', 'l'], ['hvit', 'l'], ['vase', 'r'], ['bf2', 'r']], s: ['pl2', 'hvit', 'bf1'], fl: ['pl3'], start: [[4, 0, 0], [0, 2, 0], [0, 0, 1], [5, 1, 1], [4, 0, 2], [0, 2, 2]] },
    { n: '玄關鞋櫃', in: [[b('sh1')], [b('sh2')], [b('bs1')], [b('sh3')], [b('sl1')], [b('bx1')]], t: [['fr2', 'b'], ['terra', 'l'], ['lt3', 'l'], ['vase', 'r'], ['hvit', 'r']], s: ['terra', 'pl2'], fl: ['bg1'], start: [[5, 0, 0], [0, 2, 0], [4, 0, 1], [1, 2, 1]] },
    { n: '電視櫃', in: [[b('bf2'), b('hvit', 0, 7.2)], [b('bs1')], [b('bk1')], [b('lp1')], [b('bx2')], [b('bh3', -8), b('pl1', 11)]], t: [['tv', 'c'], ['pl2', 'l'], ['knight', 'l'], ['vase', 'r'], ['lt2', 'r']], s: ['pl2', 'hvit'], fl: ['pl3'], start: [[2, 0, 0], [0, 1, 0], [6, 2, 0], [0, 4, 0], [2, 5, 0]] },
    { n: '餐邊櫃', in: [[b('kt4')], [b('kt3')], [b('bh2', -8), b('pl1', 11)], [b('kt2')], [b('bs1')], [b('terra')]], t: [['fr2', 'b'], ['kt1', 'l'], ['kt2', 'l'], ['ihana', 'r'], ['vase', 'r'], ['knight', 'r']], s: ['ihana', 'kt1'], fl: ['pl3'], start: [[5, 0, 0], [6, 2, 0], [4, 0, 1], [5, 2, 1]] },
    { n: '臥室斗櫃', in: [[b('tw1')], [b('bx1')], [b('bh1', -8), b('knight', 12)], [b('bs1')], [b('bf1'), b('hvit', 0, 9.2)]], t: [['fr1', 'b'], ['lt2', 'l'], ['hvit', 'l'], ['bf1', 'r'], ['vase', 'r']], s: ['hvit', 'pl2'], fl: [], start: [[6, 0, 0], [6, 0, 1], [4, 0, 2]] },
    { n: '小孩房', in: [[b('bk4')], [b('ty2')], [b('bx1')], [b('mg1')], [b('bk4')], [b('bh2', -8), b('pl1', 11)]], t: [['lt3', 'l'], ['ty1', 'l'], ['fr3', 'r'], ['pl2', 'r']], s: ['ty1', 'lt3', 'pl2'], fl: ['bs1'], start: [[0, 0, 0], [1, 1, 0], [0, 2, 0], [0, 1, 1], [1, 2, 1], [0, 2, 2]] },
    { n: '客廳展示', in: [[b('lp1')], [b('bk3')], [b('knight', -10), b('terra', 6)], [b('mg3')], [b('bf1'), b('hvit', 0, 9.2)], [b('pl2')], [b('bk1')], [b('bs1')]], t: [['fr1', 'b'], ['lp2', 'l'], ['knight', 'r'], ['vase', 'r'], ['ihana', 'r']], s: ['ihana', 'knight'], fl: ['pl3'], start: [[1, 0, 0], [4, 1, 0], [5, 0, 1], [0, 2, 1], [4, 0, 2], [1, 2, 2]] }
  ];
  function kit(o, n, turn, e) {   // turn＝第幾次按，每次從不同的東西開始排
    const K = KITS[n], C = o.ps.filter(seen).flatMap(p => slots(p).map(c => [p, c])).sort((a, b) => b[0].y - a[0].y || a[0].x + a[1] * U - b[0].x - b[1] * U); sync(o, e); o.ds = [];
    C.forEach(([p, c], i) => { for (const [k, dx, dy] of K.in[(i + turn * (C.length < K.in.length ? C.length : 1)) % K.in.length]) o.ds.push({ k, i: p.i, c, dx, ...(dy ? { dy } : {}) }) });
    const T = tops(o).sort((a, b) => (b.b - b.a) - (a.b - a.a) || a.y - b.y), M = T[0]; if (!M) return;
    const add = (k, x, y) => { const p = under(o, x, y); if (p) o.ds.push({ k, i: p.i, dx: x - p.x }) }, tall = M.y > 125; let l = M.a + 5, r = M.b - 5; const L = K.t.filter(([k]) => !(tall && (IT[k].h > 40 || k === 'tv'))), mid = L.find(x => x[1] === 'c');
    if (mid && IT.tv.w + 8 <= M.b - M.a && M.y < 100) { const x = (M.a + M.b) / 2; add(mid[0], x, M.y); r = [r, x + IT.tv.w / 2 + 2]; l = [l, x - IT.tv.w / 2 - 2] } else { l = [l, r]; r = [r, 0] }
    /* 左右兩邊輪流放，中間留空。b＝後面的畫，前面的小東西可以擋到它一點 */
    let a = l[0], z = r[0]; const split = Array.isArray(r) && r[1] > 0, back = L.find(x => x[1] === 'b' && IT[x[0]].w + 60 <= M.b - M.a); if (back) { add(back[0], a + IT[back[0]].w / 2 + (M.b - M.a > 130 ? 8 : 2), M.y) }
    const S = { l: L.filter(x => x[1] === 'l'), r: L.filter(x => x[1] === 'r') }; if (turn % 2) { S.l.reverse(); S.r.reverse() }
    for (let i = 0; i < 3; i++) for (const s of ['r', 'l']) { const q = S[s][i]; if (!q) continue; const t = IT[q[0]], w = t.f, m = POS[q[0]][6]; if (!split && z - a < w + (o.ps.length > 1 ? 26 : 4)) continue; if (s === 'l') { if (split && a + w > l[1]) continue; add(q[0], a + (i ? w : Math.max(w, m * .8)) / 2, M.y); a += w + 5 } else { if (split && z - w < r[1]) continue; add(q[0], z - (i ? w : Math.max(w, m * .7)) / 2, M.y); z -= Math.max(w, i ? 0 : m * .7) + 5 } }
    T.slice(1).forEach((s, i) => { const k = K.s[(i + turn) % K.s.length]; if (IT[k].f <= s.b - s.a) add(k, (s.a + s.b) / 2, s.y) });
    for (const k of K.fl) { const F = floor(o, e).filter(([a, b]) => b - a >= Math.min(IT[k].w * .8, 60)).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0]; if (F) { const w = Math.max(IT[k].f, IT[k].w * .9) / 2 + 4; o.ds.push({ k, x: F[1] > 0 ? Math.min(F[0] + w, F[1] - w) : Math.max(F[1] - w, F[0] + w) }) } }
    sync(o, e);
  }
  /* ── 清單 ── */
  const item = k => { const w = IT[k].own; return w && S.cat.products.find(p => p.name === w[0])?.items.find(i => i.kind === '尺寸' && i.name.startsWith(w[1])) }, price = k => +(String(item(k)?.price || '').replace(/\D/g, '')) || 0;
  const mine = o => { const m = new Map(); for (const d of o.ds) if (IT[d.k].own && show(o, d)) m.set(d.k, (m.get(d.k) || 0) + 1); return [...m].map(([k, n]) => ({ k, n, name: IT[k].n, size: (item(k)?.name || '').split(' ').pop().replace('x', '×'), sum: n * price(k) })) };
  const thumb = k => { const a = POS[k], z = 74, s = Math.min(z / (a[2] || 123), z / (a[3] || 75)); if (k === 'tv') return `<i class="dt"><i style="width:${z}px;height:44px;background:#222;border-radius:3px"></i></i>`; return `<i class="dt"><i style="width:${a[2] * s}px;height:${a[3] * s}px;background:url(deco.webp) ${-a[0] * s}px ${-a[1] * s}px/${2000 * s}px auto"></i></i>` };
  return { IT, CAT, KITS, POS, im, load, pos, show, seen, slots, tops, floor, spots, near, free, settle, sync, paint, draw, at, hit, kit, mine, price, thumb, host, wide, sprite };
})();
