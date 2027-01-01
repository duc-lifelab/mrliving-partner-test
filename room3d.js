'use strict';
/* 小工具「客廳與電視距離」3D 版。單位公分：x＝左右（背牆寬）、y＝高、z＝從沙發背牆往電視牆。
   3D 用 three.js（打開這個工具才下載）；下載不到時，下面的數字照樣能用。
   觀看距離和走道的算法、常數在 tools.js，兩邊共用同一套。 */
const Room3D = (() => {
  const WALLMT = 8, GAPT = 35;   // 壁掛螢幕離牆、沙發到茶几
  /* 自家商品，尺寸照圖庫（2026-12-27）。要加款式就在這裡加一筆；find 用來到圖庫抓價格和尺寸圖
     sizes：[寬, 幾座, 中間位寬, 貴妃深]；d＝收起來深、out＝全展開深；arm 扶手寬、ah 扶手高、sh 座高、h 總高、leg 腳高；act：lift 腳托抬起、slide 坐面往前滑 */
  const SOFAS = {
    ele: { n: 'Ele 象耳', find: /^Ele /, look: 'puffy', sizes: [[180, 2], [200, 2], [256, 3, 76], [264, 3, 84], [276, 3, 76], [284, 3, 84]], d: 106, out: 163, arm: 15, ah: 56, sh: 47, h: 77, leg: 9, act: 'lift' },
    p2: { n: '泡芙 2.0', find: /^泡芙2\.0 /, look: 'puffy', sizes: [[212, 2], [252, 2], [292, 3, 80], [332, 3, 80]], d: 112, out: 160, arm: 27, ah: 52, sh: 45, h: 80, leg: 4, act: 'lift' },
    p3: { n: '泡芙 3.0', find: /^泡芙3\.0 /, look: 'puffy', sizes: [[213, 2], [250, 2], [293, 3, 80], [330, 3, 80]], d: 110, out: 146, arm: 24, ah: 52, sh: 44, h: 80, leg: 4, act: 'slide' },
    p1: { n: '泡芙 1.0', find: /^泡芙1\.0 /, look: 'puffy', sizes: [[210, 2], [250, 2], [290, 3, 80], [330, 3, 80], [210, 2, 0, 182], [290, 3, 80, 182]], d: 108, out: 108, arm: 25, ah: 52, sh: 43, h: 76, leg: 4 },
    cat: { n: '貓抓布 Jasper', find: /^Jasper /, look: 'slim', u: 1, sizes: [[180, 2], [221, 2], [250, 2], [280, 3, 80, 171]], d: 96, out: 96, arm: 12, ah: 64, sh: 48, h: 82, leg: 19 },
    any: { n: '其他沙發', look: 'slim', sizes: [[200, 2]], d: 90, out: 90, arm: 12, ah: 64, sh: 48, h: 82, leg: 19 }
  };
  const FABS = [['米白', '#E3D8C6'], ['大象灰', '#8E867E'], ['焦糖棕', '#B0713A'], ['深咖', '#6A5145']];
  const OAK = '#CDA274', RED = '#74402A', BLK = '#2B2A29';
  const TABLES = {
    curva: { n: 'Curva 升降茶几', find: /^Curva 升降/, w: 120, d: 60, h: 46.3, up: 59 }, antup: { n: 'Antony 升降茶几', find: /^Antony 升降/, w: 105, d: 50, h: 45, up: 58 }, antdr: { n: 'Antony 抽屜茶几', find: /^Antony 實木抽屜茶几/, w: 120, d: 60, h: 41 },
    antro: { n: 'Antony 編織圓茶几', find: /^Antony 編織圓茶几/, w: 65.5, d: 65.5, h: 38.5, o: 1 }, wwro: { n: 'White&Wood 圓茶几', find: /^White&Wood 圓茶几/, w: 70, d: 70, h: 42, o: 1 }, pillar: { n: 'Pillar 大理石圓茶几', find: /^Pillar 大理石圓茶几/, w: 80, d: 80, h: 39, o: 1 }
  };
  const SIDES = {
    ant: { n: 'Antony 編織圓邊几', find: /^Antony 編織圓邊几/, w: 45.5, h: 45.5 }, cap: { n: 'Cap 圓邊几', find: /^Cap /, w: 45.5, h: 52 }, float: { n: 'Float 洞石圓邊几', find: /^Float /, w: 38, h: 50 }, ww: { n: 'White&Wood 圓邊几', find: /^White&Wood 圓邊几/, w: 50, h: 47 }
  };
  const CTAB = {   // len＝伸進沙發的方向
    bw: { n: 'Black&Wood 沙發邊几', find: /^Black&Wood /, w: 25, len: 40, h: 60 }, monty: { n: 'Monty 沙發邊几', find: /^Monty 沙發邊几/, w: 33, len: 45, h: 65 }, mork: { n: 'Mork 邊几', find: /^Mork 邊几/, w: 30, len: 50, h: 61 }
  };
  const CABS = {
    modo: { n: 'MODO 160 雙抽', w: 160, d: 40, h: 40, m: [[0, 40, 1], [40, 80, 1], [120, 40, 1]] }, modo6: { n: 'MODO 240（6x1）', w: 240, d: 40, h: 40, m: [[0, 40, 2], [40, 40, 0], [80, 80, 1], [160, 40, 0], [200, 40, 2]] }, blair: { n: 'Blair 電視櫃', find: /^Blair 電視櫃/, w: 200, d: 40, h: 59 }, joyce: { n: 'Joyce 電視櫃', find: /^Joyce 電視櫃/, w: 160, d: 40, h: 58 }, nora: { n: 'Nora 電視櫃', find: /^Nora 實木電視櫃/, w: 180.5, d: 40, h: 51 }, berlin: { n: 'Berlin 電視櫃', find: /^Berlin 電視櫃/, w: 180, d: 41.5, h: 54 }, antony: { n: 'Antony 電視櫃', find: /^Antony 實木電視櫃/, w: 200, d: 45.5, h: 58 }
  };
  const FLOOR = [['淺木地板', '#D8B992', '#C7A47A'], ['深木地板', '#8A6248', '#74503A'], ['淺色磁磚', '#DDD9D2', '#C6C1B8']];
  const shade = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  let lib;
  const load = () => lib ||= window.THREE ? Promise.resolve(THREE) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = () => ok(window.THREE); s.onerror = () => { lib = null; s.remove(); no() }; document.head.append(s) });

  /* ── 先把所有位置和距離算好，畫面和文字都讀這一份 ── */
  const label = z => `${z[0]}${z[3] ? ' L 型' : ''}`;
  const other = o => { const w = Math.min(600, roomCm(o.aw) || 200), d = Math.min(200, roomCm(o.ad) || 90); return { ...SOFAS.any, sizes: [w > 235 ? [w, 3, (w - 24) / 3] : [w, 2]], d, out: d } };
  const midGap = (cells, x0, sw) => { let a = x0, b = [x0, x0]; for (const [i, j] of [...cells.filter(c => c.ch).map(c => [c.x, c.x + c.w]).sort((p, q) => p[0] - q[0]), [x0 + sw, 0]]) { if (i - a > b[1] - b[0]) b = [a, i]; a = Math.max(a, j) } return b };   // 自己拼的沙發：茶几放在沒有往前接的那一段中間
  function plan(o) {
    const w = roomCm(o.w) || 350, d = roomCm(o.d) || 350, q = o.mq ? o.mq : o.sofa === 'any' ? other(o) : SOFAS[o.sofa] || SOFAS.ele, L1 = SIDES[o.sl], R1 = SIDES[o.sr], wl = L1 ? L1.w + 4 : 0, wr = R1 ? R1.w + 4 : 0, side = wl + wr, max = Math.floor(w - side);
    const fit = q.sizes.map((z, k) => ({ z, k, over: r1(z[0] - max) })), can = fit.filter(f => f.over <= 0), want = fit[o.size ?? -1], pick = want && (want.over <= 0 || o.force) ? want : can.filter(f => !f.z[3] === !(want?.z[3]) && f.z[0] <= (want ? 999 : 255)).pop() || can[can.length - 1] || fit[0];
    const [sw, n, mid, ch] = pick.z, sd = q.d, elec = !!q.act, L = !!ch, out = L ? ch : q.out, lay = elec && !!o.lay, cab = o.tvm === 'wall' ? null : CABS[o.cab] || CABS.modo, off = o.tvm === 'stand' ? SCREEN : WALLMT, cabd = cab ? cab.d : 0;
    const x0 = (w - sw - side) / 2 + wl, cx = x0 + sw / 2, iw = sw - 2 * q.arm, m = n === 3 ? mid : iw / 2, e = n === 3 ? (iw - mid) / 2 : iw / 2; let x = x0 + q.arm;
    const cells = q.cells ? q.cells.map(c => ({ ...c, x: x0 + c.x })) : Array.from({ length: n }, (_, k) => { const cw = n === 3 && k === 1 ? m : e, c = { x, w: cw, ch: L && k === (o.lr ? 0 : n - 1), move: elec && (n < 3 || k !== 1) }; x += cw; return c });
    /* 腳凳：自己拼的照件數，現成尺寸的接在左／右座位前面。跟沙發分開的一件，有自己的腳 */
    const OT = o.otm, ots = [...(q.ots || []).map(a => ({ ...a, x: x0 + a.x })), ...(OT ? OT.op === 'lr' ? ['l', 'r'] : [OT.op] : []).map(s => { const c = cells[s === 'l' ? 0 : cells.length - 1]; return { ...OT, s, z: sd, x: Math.max(x0, Math.min(x0 + sw - OT.w, c.x + c.w / 2 - OT.w / 2)) } })], ote = Math.max(0, ...ots.map(a => a.z + a.d)), tmid = tw => { const [a, b] = midGap([...cells, ...ots.map(a => ({ ...a, ch: 1 }))], x0, sw); return tw > b - a ? cx : (a + b) / 2 };
    const see = d - HEAD - off, fits = TV.filter(i => see >= tvNear(i) && see <= tvFar(i) && i * 2.214 <= w - 20), auto = fits.filter(i => i <= 75).pop() || fits[0] || (see < tvNear(TV[0]) ? TV[0] : TV.filter(i => i * 2.214 <= w - 20).pop() || TV[0]), tv = o.tv || auto, tw = tv * 2.214, th = tv * 1.245;
    const c = CTAB[o.c], tuck = c ? q.leg >= 8 ? 25 : 0 : 0, cov = a => ots.some(b => a.x + a.w / 2 - c.w / 2 < b.x + b.w - 1 && a.x + a.w / 2 + c.w / 2 > b.x + 1), cc = c && ots.length && cells.find(a => !a.ch && !cov(a)) || cells.find((a, k) => !a.ch && (n === 3 ? k === 1 : k === (o.lr ? 1 : 0))) || cells[0], cz = sd - tuck + (tuck ? 0 : 3), cxx = c ? cc.x + cc.w / 2 : 0;
    const t = o.ott || TABLES[o.tbl], end = d - cabd, gmin = c ? Math.max(0, r1(cz + c.len + 2 - sd)) : 0, gmax = t ? Math.floor(end - t.d - sd) : 0, ext = lay ? q.out - sd : 0, auto0 = Math.max(GAPT, gmin, lay ? ext + 10 : 0), gap = Math.max(gmin, o.gap ?? (auto0 <= gmax ? auto0 : Math.min(Math.max(GAPT, gmin), Math.max(0, gmax)))), room = t && gmax >= gmin, gg = Math.min(gap, Math.max(gmin, gmax)), tz = sd + gg, chz = cells.find(a => a.ch), tx = q.cells || ots.length ? tmid(t ? t.w : 0) : L ? (o.lr ? (chz.x + chz.w + x0 + sw) / 2 : (x0 + chz.x) / 2) : cx, tvx = Math.max(tw / 2 + 8, Math.min(w - tw / 2 - 8, cx));
    const over = (a, b, i, j) => a < j - 2 && b > i + 2, hit = !!t && (lay && out > tz - 5 && cells.some(a => a.move && over(a.x, a.x + a.w, tx - t.w / 2, tx + t.w / 2)) || cells.some(a => a.ch && (a.out || out) > tz - 5 && over(a.x, a.x + a.w + (q.cells ? 0 : q.arm), tx - t.w / 2, tx + t.w / 2)) || ots.some(a => a.z + a.d > tz - 5 && over(a.x, a.x + a.w, tx - t.w / 2, tx + t.w / 2))), chit = !!c && lay && cc.move;
    const walkT = t ? r1(end - tz - t.d) : 0, foot = lay ? q.out : sd, walk0 = r1(end - foot), front = t ? r1(tz - foot) : 0, walk = t && !hit ? Math.max(walkT, front) : walk0, need = t ? Math.ceil(Math.max(L ? out - sd : ext, ote - sd) + 5) : 0, canGo = room && need <= gmax;
    const ty = off === SCREEN ? cab.h + 5 + th / 2 : Math.max(105, cab ? cab.h + 12 + th / 2 : 0);
    return { ots, ote, cot: !!c && cov(cc), w, d, q, side, max, fit, can, pick, moved: want && want !== pick ? want.z : null, sw, n, sd, out, lay, elec, L, cab, cabd, off, x0, cx, cells, see, fits, tv, tw, th, tz, t, tx, tvx, c, cz, cxx, tuck, chit, L1, R1, walk, walk0, walkT, hit, ty, end, gap: gg, gmin, gmax, front, room, need, canGo };
  }
  function verdict(P) {   // 畫面上面那一句：最要緊的先講
    const s = P.q.act === 'slide' ? '延伸' : '躺平';
    if (!P.can.length) return ['bad', `${P.q.n} 最小 ${P.sw}，牆還差 ${P.pick.over} 公分`];
    if (P.see <= 0 || P.walk0 < 0) return ['bad', P.lay ? `${s}還差 ${-P.walk0} 公分` : '深度不夠，沙發和電視會碰到'];
    if (P.t && !P.room) return ['bad', '茶几放不下，換小一點或改邊几'];
    if (P.ots.length && P.end < P.ote) return ['bad', `腳凳放不下，深度還差 ${r1(P.ote - P.end)} 公分`];
    if (P.cot) return ['warn', '塞進沙發的邊几會卡到腳凳，留一個就好'];
    if (!P.hit && P.ots.length && P.end - P.ote < 45) return ['warn', `腳凳前面只剩 ${r1(P.end - P.ote)}，不好走`];
    if (P.hit) return ['warn', P.canGo ? `${P.L || P.ots.length ? `茶几會卡到${P.L ? P.q.ext || '貴妃' : '腳凳'}` : s + '會踢到茶几'}，往電視移 ${Math.ceil(P.need - P.gap)} 公分就好` : P.L || P.ots.length ? `茶几會卡到${P.L ? P.q.ext || '貴妃' : '腳凳'}，換小一點的` : `深度不夠，${s}會踢到茶几，改放邊几`];
    if (P.L && P.end - P.out < 45) return ['warn', `${P.q.ext || '貴妃'}前面只剩 ${r1(P.end - P.out)}，不好走`];
    if (P.chit) return ['warn', `${s}時，沙發邊几要先移開`];
    if (P.walk < 45) return ['warn', `走道最寬 ${P.walk}，有點擠${P.t ? '，茶几可以改邊几' : ''}`];
    if (P.see < P.tv * 2.54) return ['warn', `${P.tv} 吋偏大，坐起來會太近`];
    return ['', `走道 ${P.walk}，${P.walk >= 60 ? '好走' : '一個人過得去'}；電視 ${P.tv} 吋${P.see < tvNear(P.tv) ? '，畫面偏大' : P.see > tvFar(P.tv) ? '，還能再大' : '剛好'}`];
  }

  const reach = g => g < 25 ? '腳有點擠' : g <= 50 ? '坐著拿得到' : g <= 70 ? '要往前傾才拿得到' : '坐著拿不到，要起身';
  /* 複製圖下面那一塊：每件家具的名稱和尺寸 */
  const sheetOf = P => { const s = x => x.o || !x.d ? `直徑 ${x.w}、高 ${x.h}` : `寬 ${x.w}、深 ${x.d}、高 ${x.h}`, two = P.L1 && P.L1 === P.R1, og = [...new Set(P.ots.map(a => a.id))].map(i => P.ots.filter(a => a.id === i)); return { title: `客廳　背牆寬 ${P.w} × 深 ${P.d} 公分`, rows: [[`${P.q.n} ${label(P.pick.z)}`, `寬 ${P.sw}、深 ${P.sd}${P.L ? `（${P.q.cells ? '往前' : '貴妃'} ${P.out}）` : P.elec ? `（${P.q.act === 'slide' ? '延伸' : '躺平'} ${P.q.out}）` : ''}、高 ${P.q.h}`], P.t && [P.t.n, s(P.t)], ...og.map(l => [l[0].n + (l.length > 1 ? ` ×${l.length}` : ''), s(l[0])]), P.L1 && [P.L1.n + (two ? ' ×2' : ''), s(P.L1)], P.R1 && !two && [P.R1.n, s(P.R1)], P.c && [P.c.n, `長 ${P.c.len}、寬 ${P.c.w}、高 ${P.c.h}`], P.cab && [P.cab.n, s(P.cab)], [`${P.tv} 吋電視`, `寬約 ${r5(P.tw)}，看電視距離 ${r1(P.see)}`], P.t && P.room ? [`${P.t.tag || '茶几'}前後`, `離沙發 ${P.gap}、離${P.cab ? '電視櫃' : '電視牆'} ${P.walkT}`] : ['走道', String(P.walk)]].filter(Boolean) } };

  /* ── 3D 場景 ── */
  function stage(T3, cv, ov) {
    const R = new T3.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.setClearColor('#EFE7DC');
    const sc = new T3.Scene(), cam = new T3.PerspectiveCamera(32, 1, 5, 6000), sun = new T3.DirectionalLight('#FFF4E6', .62); sc.add(new T3.HemisphereLight('#FFFFFF', '#D6C7B2', .6), sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.2; sun.shadow.radius = 4;
    let grp = null, P = null, o = null, az = -58, el = 34, mode = 'tilt', raf = 0, lay = 0, up = 0, dead = false;
    const mats = {}, mat = (c, r = .85) => mats[c + r] ||= new T3.MeshStandardMaterial({ color: new T3.Color(c).convertSRGBToLinear(), roughness: r, metalness: 0 });
    const shape = (w, h, r) => { const s = new T3.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - .1, h / 2 - .1); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s };
    /* 圓角方塊：x0,y0,z0 是最小角，w,h,d 是寬高深 */
    const box = (g, x, y, z, w, h, d, m, r = 1.5) => {
      const b = Math.min(r, w / 3, h / 3, d / 3), geo = new T3.ExtrudeGeometry(shape(w - 2 * b, h - 2 * b, b), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 }); geo.translate(0, 0, -(d - 2 * b) / 2);
      const q = new T3.Mesh(geo, m); q.position.set(x + w / 2, y + h / 2, z + d / 2); q.castShadow = q.receiveShadow = true; g.add(q); return q;
    };
    const leg = (g, x, z, h, m, r = 1.6) => { const q = new T3.Mesh(new T3.CylinderGeometry(r, r * .7, h, 12), m); q.position.set(x, h / 2, z); q.castShadow = true; g.add(q) };
    const tex = {};
    function floorTex(n) {
      if (tex[n]) return tex[n]; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), [, a, b] = FLOOR[n]; g.fillStyle = a; g.fillRect(0, 0, 512, 512); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
      if (n < 2) for (let i = 0; i < 8; i++) { const cut = rnd() * 512; for (const [y, h] of [[0, cut], [cut, 512 - cut]]) { g.globalAlpha = rnd() * .45; g.fillStyle = b; g.fillRect(i * 64, y, 64, h) } g.fillStyle = b; g.globalAlpha = .1; for (let k = 0; k < 16; k++) g.fillRect(i * 64 + rnd() * 62, 0, 1, 512); g.globalAlpha = .7; g.fillRect(i * 64, 0, 1.6, 512); g.fillRect(i * 64, cut, 64, 1.6) }
      else { g.fillStyle = b; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512); g.fillRect(0, 256, 512, 3); g.fillRect(256, 0, 3, 512) }
      const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return tex[n] = t;
    }
    function screenTex() {
      if (tex.tv) return tex.tv; const c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 288); k.addColorStop(0, '#30506E'); k.addColorStop(.55, '#D99A6C'); k.addColorStop(.62, '#F0C79A'); k.addColorStop(.63, '#3E5564'); k.addColorStop(1, '#1D2B36'); g.fillStyle = k; g.fillRect(0, 0, 512, 288);
      g.fillStyle = '#FBE6C4'; g.beginPath(); g.arc(340, 158, 20, 0, 7); g.fill(); g.fillStyle = '#263B4B'; g.beginPath(); g.moveTo(0, 182); g.lineTo(90, 108); g.lineTo(150, 150); g.lineTo(230, 88); g.lineTo(330, 182); g.fill(); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return tex.tv = t;
    }
    let shell = null; const lookR = () => o.xcs ? o.xcs === 'r' : P.L ? !!o.lr : o.win === 'l', farOf = () => Math.max((P.L ? P.out + 40 : P.sd) + 290, P.w + 12);   // 斜角站在窗戶對面，窗才拍得到
    const wipe = () => { shell?.end(); shell = null; if (grp) { sc.remove(grp); grp.traverse(x => { x.geometry?.dispose(); if (x.userData.own) x.material.dispose() }) } };
    const cyl = (g, x, y, z, a, b, h, m, n = 40) => { const q = new T3.Mesh(new T3.CylinderGeometry(a, b, h, n), m); q.position.set(x, y + h / 2, z); q.castShadow = q.receiveShadow = true; g.add(q); return q };
    const bar = (g, x, y, z, w, h, d, m) => { const q = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); q.position.set(x + w / 2, y + h / 2, z + d / 2); q.castShadow = q.receiveShadow = true; g.add(q); return q };
    const rod = (g, a, b, r, m) => { const u = v3(...a), v = v3(...b), q = new T3.Mesh(new T3.CylinderGeometry(r, r, u.distanceTo(v), 10), m); q.position.copy(u).add(v).multiplyScalar(.5); q.quaternion.setFromUnitVectors(v3(0, 1, 0), v.sub(u).normalize()); q.castShadow = true; g.add(q) };
    function sofa(g, p) {
      const { x0, sw: w, sd: D, out, cells, q } = P, fc = o.fc || FABS[0][1], self = c => { if (!o.fc) return mat(c, .8); const q = mats['f' + c] ||= mat(c, .81).clone(); q.emissive = q.color.clone(); q.emissiveIntensity = .2; return q }, m = self(fc), m2 = self(shade(fc, .95)), seam = mat(shade(fc, .72), 1), a = q.arm, bk = mat(BLK, .5), end = cells.length - 1;
      if (q.p && !q.act && !q.cells && Shape3.sofa(T3, g, { n: q.p, x: x0, z: 0, w, d: D, h: q.h, cells: cells.map(c => ({ x: c.x, w: c.w, d: c.ch ? c.out || out : D, ch: !!c.ch })), c: fc, mat: c => self(c) })) return;
      if (q.u) return Form.jasper(T3, g, { x: x0, z: 0, w, d: D, h: q.h, cells: cells.map(c => ({ x: c.x, w: c.w, d: c.ch ? c.out || out : D, ch: !!c.ch })), m, dk: self(shade(fc, .93)), seam: mat(shade(fc, .75), 1), leg: bk });
      cells.forEach((c, k) => {
        const v = c.move ? p : 0, ext = out - D, s = q.act === 'slide' ? ext * v : 0, co = c.out || out, front = c.ch ? co : D, { x, w: cw } = c, ca = q.cells ? c.arm : a;
        if (q.look === 'slim') {
          box(g, x + .4, 31, 14, cw - .8, 17, front - 17, m, 5); const b = new T3.Group(); b.position.set(x + cw / 2, 46, 18); box(b, -cw / 2 + .5, 0, -9, cw - 1, 37, 20, m, 7); b.rotation.x = -.1; g.add(b);
          if (c.ch) { box(g, x - 1, 19, 6, cw + a + 1 - 1, 13, out - 8, m2, 4);[x + 6, x + cw + a - 8].forEach(i => cyl(g, i, 0, out - 9, 1.5, 1.1, 20, bk, 12)) }
        } else {
          const ele = q.look === 'ele', L0 = q.leg, bx = ele && !k ? x - a + 3 : x, bw = cw + (ele ? (!k ? a - 3 : 0) + (k === end ? a - 3 : 0) : 0);
          box(g, x + .4, L0, 26, cw - .8, q.sh - L0, front - 28 + s, m, 6);
          if (c.ch) { const X = k ? x : x - ca; box(g, X, L0, D - 14, cw + ca, q.sh - L0 - .6, co - D + 13, m, 6); if (c.side) box(g, k ? X + cw + ca - 22 : X, L0, D, 22, q.h - L0, Math.min(90, co - D), m, 8) }
          if (!ele) { bar(g, x + cw / 2 - .25, q.sh - .5, 46, .5, .7, front - 52 + s, seam); bar(g, x + 4, q.sh - .5, 46 + (front - 48) * .5 + s, cw - 8, .7, .5, seam) } else bar(g, x + 3, q.sh - .5, 26 + (front - 28) * .62, cw - 6, .7, .5, seam);
          const b = new T3.Group(), z0 = 4; b.position.set(bx + bw / 2, q.sh - 5, z0 + 18); box(b, -bw / 2 + .5, 0, -18, bw - 1, q.h - q.sh + 5, ele ? 34 : 40, m, 10); if (q.act) box(b, -bw / 2 + 3, q.h - q.sh - 12, -17, bw - 6, 15 + v * 20, 17, m, 7); b.rotation.x = q.act === 'lift' ? -.16 * v : 0; g.add(b);
          if (q.act === 'lift' && v > .03) { const l = new T3.Group(); l.position.set(x + 1, q.sh - 9, D - 4); box(l, 0, -7, 0, cw - 2, 13, Math.max(4, (ext + 4) * v), m, 5); l.rotation.x = -.04 * v; g.add(l);[x + 14, x + cw - 14].forEach(i => rod(g, [i, 18, D - 6], [i, q.sh - 16, D - 4 + ext * v * .6], 1.2, bk)) }
        }
      });
      if (q.look === 'slim') {
        box(g, x0, 19, 3, w, 13, D - 6, m2, 4); box(g, x0, 19, 2, w, 47, 11, m2, 5);
        for (const [x, r] of [[x0, 1], [x0 + w - a, -1]]) { box(g, x, 19, 3, a, q.ah - 19, D - 6, m2, 5); const b = new T3.Group(); b.position.set(x + a / 2 + r * 12, 48, D * .5); box(b, -6, 0, -22, 13, 33, 44, m, 6); b.rotation.z = r * .2; g.add(b);[10, D - 9].forEach(z => cyl(g, x + a / 2, 0, z, 1.5, 1.1, 20, bk, 12)) }
      } else for (const [x, r] of [[x0, 1], [x0 + w - a, -1]].filter(([, r]) => (r > 0 ? q.aL : q.aR) !== 0)) {
        if (q.look === 'ele') { box(g, x, q.leg, 4, a, q.ah - q.leg - 8, D - 6, m, 6); const b = new T3.Group(); b.position.set(x + a / 2 + r * 2.5, q.ah - 7, D * .52); box(b, -14, -5, -34, 28, 15, 70, m, 7); b.rotation.z = r * .3; g.add(b);[14, D - 12].forEach(z => rod(g, [x + a / 2 + r * 2, q.leg + 1, z], [x + a / 2 - r * 3, 0, z], 1, bk)) }
        else { box(g, x, q.leg, 3, a, q.ah - q.leg, D - 5, m, 6);[12, D - 12].forEach(z => cyl(g, x + a / 2, 0, z, 3, 3, q.leg + .5, bk, 14)) }
      }
    }
    const taper = (g, x, z, h, m, dx = 0, dz = 0, r = 2) => { const q = cyl(g, x, 0, z, r, r * .6, h, m, 14); q.rotation.set(dz, 0, dx) };
    function weave(g, x, z, r, h, low, m) {   // Antony 編織圓：桌面、藤編層、四支腳
      cyl(g, x, h - 3, z, r, r - 1, 3, m, 56); cyl(g, x, h - 7, z, r * .84, r * .84, 4, m, 48); cyl(g, x, low, z, r * .82, r * .82, 2.6, m, 48); cyl(g, x, low + 2.2, z, r * .74, r * .74, .7, mat('#C79B6B', .9), 48);
      [45, 135, 225, 315].forEach(a => { const c = Math.cos(a * Math.PI / 180) * r * .76, d = Math.sin(a * Math.PI / 180) * r * .76; cyl(g, x + c, 3, z + d, 2.3, 1.5, h - 8, m, 14); cyl(g, x + c, 0, z + d, 1.5, 1.3, 3.2, mat('#C8A15A', .4), 12) });
    }
    function tripod(g, x, z, r, h, m) { cyl(g, x, h - 2.6, z, r, r - .6, 2.6, m, 56);[90, 210, 330].forEach(a => { const c = Math.cos(a * Math.PI / 180), d = Math.sin(a * Math.PI / 180); rod(g, [x + c * r * .5, h - 2, z + d * r * .5], [x + c * r * .84, 0, z + d * r * .84], 1.9, m); rod(g, [x + c * r * .58, h * .72, z + d * r * .58], [x, h * .8, z], 1, m) }) }
    function deco(g, { plant: p, art: a, lamp: l, on }) {   // 掛畫、盆栽、落地燈：位置固定，四格才會一樣
      const pic = (x, w, h) => { bar(g, x, a.y, .5, w, h, 2, mat('#C9A97C', .6)); bar(g, x + 2, a.y + 2, 1.2, w - 4, h - 4, 1.6, mat('#F4EFE6', 1)); bar(g, x + w * .28, a.y + h * .3, 1.6, w * .44, h * .38, 1.5, mat('#C8B7A2', 1)) };
      if (a) if (a.k === 'mir') for (const [r, z, c] of [[30, 1, '#C9A97C'], [28, 1.6, '#DDE3E4']]) { const q = new T3.Mesh(new T3.CylinderGeometry(r, r, 2, 48), mat(c, .4)); q.rotation.x = Math.PI / 2; q.position.set(a.x, a.y + 30, z); g.add(q) } else if (a.k === 'two') { pic(a.x - 44, 40, 50); pic(a.x + 4, 40, 50) } else pic(a.x - 25, 50, 70);
      if (p) { cyl(g, p.x, 0, p.z, 14, 11, 26, mat('#F1EDE6', .7), 32); cyl(g, p.x, 24, p.z, 1.5, 2, 34, mat('#6B4E37', .8), 10); for (const [x, y, z, r] of [[0, 78, 0, 17], [-7, 64, 4, 12], [7, 66, -3, 12], [2, 93, 2, 11]]) { const q = new T3.Mesh(new T3.SphereGeometry(r, 20, 14), mat('#6F8A5E', .9)); q.position.set(p.x + x, y, p.z + z); q.castShadow = true; g.add(q) } }
      if (l) { cyl(g, l.x, 0, l.z, 13, 13, 2.5, mat('#6B5A4A', .6), 32); cyl(g, l.x, 2, l.z, 1.2, 1.2, 122, mat('#6B5A4A', .6), 12); const s = new T3.Mesh(new T3.CylinderGeometry(14, 18, 28, 36), new T3.MeshStandardMaterial({ color: '#FFF6E6', emissive: '#FFE2B0', emissiveIntensity: on ? .5 : .05, roughness: 1 })); s.userData.own = 1; s.position.set(l.x, 136, l.z); s.castShadow = true; g.add(s) }
    }
    function otto(g, x, z, a) {   // 腳凳：本體＋自己的四支腳
      const c = o.fc || FABS[0][1], m = mats['f' + c] || mat(c, .8), l = a.leg, i = a.lt === 'block' ? 12 : 9, k = mat(a.lt === 'wood' ? '#3B241B' : BLK, .5);
      box(g, x + .5, l, z + .6, a.w - 1, a.h - l, a.d - 1.2, m, 6); if (a.two) box(g, x + .2, l + (a.h - l) * .42, z + .3, a.w - .4, 1, a.d - .6, mat(shade(c, .72), 1), .4);
      for (const p of [x + i, x + a.w - i]) for (const q of [z + i, z + a.d - i]) cyl(g, p, 0, q, a.lt === 'metal' ? 1.3 : 2.6, a.lt === 'metal' ? 1 : a.lt === 'wood' ? 1.6 : 2.6, l + 1, k, 14);
    }
    /* 全庫家具（lib4.js）的簡單外形：只給位置和大小，外形、顏色看實品照 */
    function gen(g, X, cz, t) {
      const w = t.w, d = t.d || w, h = t.h, m = mat(t.col || OAK, .55); if (t.g === 'otto') return otto(g, X - w / 2, cz - d / 2, t); const top = mat(t.top || t.col || OAK, .45), x = X - w / 2, z = cz - d / 2, rd = t.o || !t.d, low = h * .42;
      if (t.g === 'cube') return box(g, x, 0, z, w, h, d, m, 1); const slab = () => rd ? cyl(g, X, h - 2.6, cz, w / 2, w / 2 - .5, 2.6, top, 56) : box(g, x, h - 2.6, z, w, 2.6, d, top, 1.2);
      if (t.g === 'ped') { slab(); cyl(g, X, h * .38, cz, 1.3, 1.3, h * .6, top, 16); return cyl(g, X, 0, cz, 7, 7, h * .4, m, 40) }
      if (t.g === 'cone') { slab(); return cyl(g, X, 0, cz, w * .2, w * .27, h - 2.6, m, 48) }
      if (t.g === 'body') { box(g, x, low, z, w, h - low, d, m, 3); if (Lib4.FACE[t.lib]) { const hole = mat('#4A3526', 1), F = o.face ? z + d - .3 : z - .3, B = o.face ? z - .3 : z + d - .3, H = h - low - 6; bar(g, x + 5, low + 3, B, w - 10, H, .7, hole); const cut = t.lib === 'norat' || t.lib === 'antdrr' ? .5 : .35, sx = o.face ? x + w * cut : x + w * (1 - cut); bar(g, sx - .4, low + 2, F, .8, H + 2, .7, hole); if (t.lib === 'antdrr') bar(g, o.face ? sx : x + 5, low + 3, F, w * .5 - 5, H, .7, hole) } } else slab(); const l = t.g === 'body' ? low : h - 2;
      for (const i of [x + w * .14, x + w * .86]) for (const j of [cz - d * .36, cz + d * .36]) taper(g, i, j, l, m, i < X ? -.06 : .06, 0, 1.9);
    }
    function table(g, u) {
      if (P.t.g) return gen(g, P.tx, P.tz + P.t.d / 2, P.t);
      const { t, tx: X, tz: Z } = P, k = o.tbl, x = X - t.w / 2, cz = Z + t.d / 2, oak = mat(OAK, .55), red = mat(RED, .5), st = mat('#8D9196', .4);
      if (k === 'antro') return weave(g, X, cz, t.w / 2, t.h, 14, red); if (k === 'wwro') return tripod(g, X, cz, t.w / 2, t.h, oak);
      if (k === 'pillar') { cyl(g, X, t.h - 2, cz, t.w / 2, t.w / 2 - .5, 2, mat('#ECEBE8', .25), 64); return cyl(g, X, 0, cz, 13, 22, t.h - 2, mat('#B9A98A', .35), 48) }
      const low = k === 'curva' ? 17.6 : k === 'antup' ? 18 : 16, m = k === 'antup' ? red : oak, up = (t.up ? t.up - t.h : 0) * u, body = t.h - low - 2.6;
      box(g, x, low, Z, t.w, body, t.d, m, k === 'curva' ? 1 : 3);
      if (t.up) {   // 桌面分兩片：靠沙發那片升起來，順勢往人這邊靠
        const cut = t.d * .3, x1 = k === 'antup' ? x + 18 : x, w1 = k === 'antup' ? t.w - 36 : t.w, sh = 13 * u; box(g, x, t.h - 2.7, Z + t.d - cut, t.w, 2.7, cut, m, .8); if (k === 'antup') [x, x + t.w - 18].forEach(i => box(g, i, t.h - 2.7, Z, 18, 2.7, t.d - cut, m, .8));
        box(g, x1 + .3, t.h - 2.7 + up, Z - sh, w1 - .6, 2.7, t.d - cut - .4, m, .8); if (u > .03) { bar(g, x1 + 3, t.h - 3, Z + 3, w1 - 6, .5, t.d - cut - 6, mat('#4E3A2C', 1));[x1 + 14, x1 + w1 - 14].forEach(i => { rod(g, [i, t.h - 3, Z + 26], [i, t.h - 3 + up, Z + 12 - sh], .9, mat(BLK, .5)); rod(g, [i, t.h - 3, Z + 14], [i, t.h - 3 + up, Z + 2 - sh], .9, mat(BLK, .5)) }) }
      } else box(g, x, t.h - 2.7, Z, t.w, 2.7, t.d, m, 1);
      const dk = mat(shade(k === 'antup' ? RED : OAK, .82), .7);
      const zs = [Z - .4, Z + t.d - .2], fz = zs[o.face ? 1 : 0], bz = zs[o.face ? 0 : 1], fl = o.face ? 1 : -1;   // 正反面不同：一面抽屜／把手，另一面整格開放
      if (Lib4.FACE[k]) { const c = k === 'antup' ? RED : OAK, y = low + 3, h = body - 4; bar(g, x + 4, y, bz, t.w - 8, h, .6, mat(shade(c, .8), 1)); const z = bz + (bz > cz ? .3 : -.3); bar(g, x + 4, y + h - 5, z, t.w - 8, 5, .6, mat(shade(c, .5), 1)); bar(g, x + 4, y, z, 2.5, h, .6, mat(shade(c, .62), 1)); bar(g, x + t.w - 6.5, y, z, 2.5, h, .6, mat(shade(c, .62), 1)) }
      if (k === 'curva') { bar(g, X - 38, t.h - 4.5, fz, 14, 3, 1, mat('#2B211A', 1)); bar(g, X + 24, t.h - 4.5, fz, 14, 3, 1, mat('#2B211A', 1)); for (const i of [x - .5, x + t.w - .3]) for (let j = 0; j < t.d / 4 - 1; j++) bar(g, i, low + 1, Z + 1.5 + j * 4, .8, body - 2, 2.6, m); for (let i = 0; i < 30; i++) for (const z of [fz - .1]) bar(g, x + 1.5 + i * 4, low + 1, z, 2.6, body - 2, .8, m);[X - 41, X + 41].forEach(i => { bar(g, i - 1.5, 2, Z + 14, 3, low - 2, 4, st); bar(g, i - 1.5, 2, Z + t.d - 18, 3, low - 2, 4, st); bar(g, i - 2, 0, Z + 4, 4, 2.4, t.d - 8, st) }); bar(g, X - 41, low - 5, cz - 2, 82, 2.4, 4, st) }
      else { for (const z of [fz]) { if (k === 'antdr') { bar(g, fl > 0 ? x + 3 : X + 2, low + 2, z, t.w / 2 - 5, body - 3, .6, dk); bar(g, fl > 0 ? X + 2 : x + 3, low + 2, z, t.w / 2 - 5, body - 3, .6, mat('#5E4430', 1)) } else[x + 2, x + t.w - 17].forEach(i => bar(g, i, low + 2, z, 15, body - 3, .6, mat('#3B211A', 1))) } for (const i of [x + 16, x + t.w - 16]) for (const j of [Z + 8, Z + t.d - 8]) taper(g, i, j, low, m, i < X ? -.06 : .06, 0, 2.6) }
      if (u < .3) box(g, X - 14, t.h, cz + 2, 24, 2.2, 16, mat('#8E9A82'), .6);
    }
    function sideT(g, k, x, z) {
      if (SIDES[k].g) return gen(g, x, z, SIDES[k]); const t = SIDES[k], r = t.w / 2, oak = mat(OAK, .55), st = mat('#EADDC4', .45);
      if (k === 'ant') weave(g, x, z, r, t.h, 13.3, mat(RED, .5)); else if (k === 'ww') tripod(g, x, z, r, t.h, oak);
      else if (k === 'cap') { cyl(g, x, t.h - 2.4, z, r, r, 2.4, oak, 56); cyl(g, x, 34, z, 1.5, 1.5, t.h - 36, mat(BLK, .5), 16); cyl(g, x, 0, z, 9.5, 9.5, 26, oak, 40); const q = new T3.Mesh(new T3.SphereGeometry(9.5, 32, 16, 0, 7, 0, Math.PI / 2), oak); q.position.set(x, 26, z); q.castShadow = true; g.add(q) }
      else { cyl(g, x, t.h - 2.4, z, r, r, 2.4, st, 56); cyl(g, x + r * .45, 3, z, 1.9, 1.9, t.h - 5, mat('#D6C7AE', .25), 24); cyl(g, x, 0, z, r * .74, r * .74, 3, st, 48) }
    }
    function cTable(g) {   // 開口朝沙發，桌面伸到坐墊上
      const { c, cxx: X, cz: Z } = P, x = X - c.w / 2, z1 = Z + c.len, bk = mat(BLK, .5), oak = mat(OAK, .55), k = c.g || o.c, y = 1;
      if (k === 'bw') { box(g, x, c.h - 3.5, Z, c.w, 3.5, c.len, oak, .6);[x + 1, x + c.w - 2.6].forEach(i => { bar(g, i, 0, Z + 2, 1.6, 1.6, c.len - 3, bk); bar(g, i, c.h - 5, Z + 2, 1.6, 1.6, c.len - 3, bk);[z1 - 2.6, z1 - 12].forEach(j => bar(g, i, 0, j, 1.6, c.h - 4, 1.6, bk)) }); bar(g, x + 1, 0, z1 - 2.6, c.w - 2, 1.6, 1.6, bk); bar(g, x + 1, 0, Z + 2, c.w - 2, 1.6, 1.6, bk) }
      else if (k === 'monty') { box(g, x + 1, 53, Z, c.w - 2, 2.2, c.len - 4, oak, 1);[x + 1, x + c.w - 1].forEach(i => { rod(g, [i, y, Z + 2], [i, y, z1 - 2], .8, bk); rod(g, [i, y, z1 - 2], [i, 53, z1 - 2], .8, bk) }); rod(g, [x + 1, y, Z + 2], [x + c.w - 1, y, Z + 2], .8, bk); rod(g, [x + 1, y, z1 - 2], [x + c.w - 1, y, z1 - 2], .8, bk);[x + 8, x + c.w - 8].forEach(i => rod(g, [i, 53, z1 - 2], [i, c.h - 1, z1 - 2], .8, bk)); rod(g, [x + 8, c.h - 1, z1 - 2], [x + c.w - 8, c.h - 1, z1 - 2], .8, bk) }
      else { const m = mat('#4B3930', .55); box(g, x, c.h - 2.4, Z, c.w, 2.4, c.len, m, 1); box(g, x + 2, .3, Z + 6, c.w - 4, 1.4, c.len - 8, m, .5); cyl(g, X, 1, z1 - 6, 1.6, 1.6, c.h - 3, m, 18) }
    }
    function cabinet(g) {
      const { cab: c, d } = P, k = o.cab || 'modo', x = Math.max(4, Math.min(P.w - c.w - 4, P.tvx - c.w / 2)), z = d - c.d, col = c.col ? c.col : k === 'nora' ? '#8A4E2C' : k === 'berlin' ? '#A5A3A5' : OAK, m = mat(col, .6), dk = mat(shade(col, .86), .7), hole = mat(k === 'berlin' ? '#4A342B' : shade(col, o.clean ? .72 : .45), 1), bk = mat(BLK, .5);
      if (c.m) { const f = mat('#D8AF82', .6); c.m.forEach(([i, w, s]) => { box(g, x + i + .2, 0, z + 1.8, w - .4, 40, c.d - 2.8, m, .5); if (s === 1) [1.6, 20.4].forEach(y => box(g, x + i + 1.8, y, z, w - 3.6, 18, 2.4, f, .5)); else if (s) box(g, x + i + 1.8, 1.6, z, w - 3.6, 36.8, 2.4, f, .5); else bar(g, x + i + 2, 2, z + 1.2, w - 4, 36, 1, hole) }); return }
      const low = k === 'berlin' ? 17 : k === 'nora' ? 18 : 20, H = c.h - low, leg = (i, j) => k === 'berlin' ? bar(g, i - .8, 0, j - .8, 1.6, low, 1.6, bk) : taper(g, i, j, low + 1, m, i < x + c.w / 2 ? -.1 : .1, 0, 2.4);
      box(g, x, low, z + .8, c.w, H, c.d - 1.6, m, 2.5); for (const i of [x + 16, x + c.w - 16]) for (const j of [z + 8, z + c.d - 8]) leg(i, j);
      const s = k === 'antony' ? c.w * .355 : k === 'berlin' ? c.w * .25 : c.w * (k === 'nora' ? .3 : .355), mw = c.w - 2 * s, y = low + 2.6, h = H - 5.2;
      if (k === 'nora') { [x + 2.5, x + c.w - s].forEach(i => box(g, i, y, z, s - 2.5, h, 1.6, dk, .4)); bar(g, x + s + 1, y + h * .5, z + .2, mw - 2, h * .5, .8, hole); box(g, x + s + 1, y, z, mw - 2, h * .46, 1.6, dk, .4); return }
      for (const i of [x + 1.6, x + c.w - s]) for (let j = 0, n = Math.floor((s - 1.6) / 4.4); j < n; j++) bar(g, i + j * 4.4 + .4, y, z, 3.6, h, 1.2, k === 'berlin' ? m : dk);
      if (k === 'antony') [0, .5].forEach(f => { box(g, x + s + 1, y + h * f + .3, z, mw - 2, h * .5 - .8, 1.6, dk, .4); cyl(g, x + c.w / 2, y + h * (f + .25), z - .6, 1, 1, 1, bk, 12) }); else { bar(g, x + s, y, z + .2, mw, h, .8, hole); bar(g, x + s, y + h * .5, z - .2, mw, 1.4, 1.2, k === 'berlin' ? hole : m) }
    }
    function lamp(g, x, z, h) { const b = mat('#B9A48C'), s = new T3.Mesh(new T3.CylinderGeometry(7, 10.5, 15, 32), new T3.MeshStandardMaterial({ color: '#FFF6E6', emissive: '#FFE2B0', emissiveIntensity: .4, roughness: 1 })); s.userData.own = 1; cyl(g, x, h, z, 5, 5, 1.2, b, 24); cyl(g, x, h + 1, z, .9, .9, 15, b, 10); s.position.set(x, h + 22, z); s.castShadow = true; g.add(s) }
    function build() {
      wipe(); grp = new T3.Group(); const g = grp, { w, d } = P, H = 240;
      const ft = floorTex(o.fl4 || 0), plane = (a, b, m, rx, ry, x, y, z) => { const q = new T3.Mesh(new T3.PlaneGeometry(a, b), m); q.rotation.set(rx, ry, 0); q.position.set(x, y, z); q.receiveShadow = true; g.add(q); return q };
      ft.repeat.set(w / 160, d / 160); if (!o.sh) plane(w, d, mats['fl' + (o.fl4 || 0)] ||= new T3.MeshStandardMaterial({ map: ft, roughness: .8 }), -Math.PI / 2, 0, w / 2, 0, d / 2);
      /* 牆只有朝裡面那一面看得到，轉到外面看就自動變透明 */
      const glow = c => { const q = mats['g' + c] ||= mat(c, .99).clone(); q.emissive = q.color.clone(); q.emissiveIntensity = .42; return q }, wl = glow(o.wc || '#F3EDE3'), wl2 = glow(o.wc || '#E9DFD0'); if (!o.sh) { plane(w, H, wl, 0, 0, w / 2, H / 2, 0); plane(w, H, wl2, 0, Math.PI, w / 2, H / 2, d); plane(d, H, wl, 0, Math.PI / 2, 0, H / 2, d / 2); plane(d, H, wl, 0, -Math.PI / 2, w, H / 2, d / 2) }
      const sk = mat('#FBF8F2', .9); if (!o.sh) [[w, 0, w / 2, .6, 0], [w, Math.PI, w / 2, d - .6, 0], [d, Math.PI / 2, .6, d / 2, 0], [d, -Math.PI / 2, w - .6, d / 2, 0]].forEach(([l, r, x, z]) => plane(l, 8, sk, 0, r, x, 4, z));
      const rug = Math.min(P.sw * .85, w - 30), rz = P.sd - 25, rd = Math.min(170, P.end - rz - 8); if (o.sh) { shell = Shell.make(T3, { w, d, o: o.sh, live: !o.clean, tv: 1, ext: mode === 'front' ? farOf() + 60 - d : 0, rug: rd > 50 && !o.norug ? { x: P.cx - rug / 2, z: rz, w: rug, d: rd, y: 1.3 } : null }); shell.show({ front: 0, corner: 1, top: 2 }[mode] ?? 3, o.sh.win === (lookR() ? 'r' : 'l')); g.add(shell.g); sun.intensity = .62 * shell.sun; sun.color.set(shell.sunC) } if (rd > 50 && !o.norug && !o.sh) box(g, P.cx - rug / 2, .1, rz, rug, 1.2, rd, mat('#E9DFCF', 1), .5);
      sofa(g, lay); if (o.dc) deco(g, o.dc); P.ots.forEach(a => otto(g, a.x, a.z, a)); if (P.t) table(g, up); if (P.c) cTable(g); const solo = mode === 'front'; if (P.cab && !solo) cabinet(g);
      if (P.L1) { const x = P.x0 - 2 - P.L1.w / 2; sideT(g, o.sl, x, 45); lamp(g, x, 45, P.L1.h) } if (P.R1) { const x = P.x0 + P.sw + 2 + P.R1.w / 2; sideT(g, o.sr, x, 45); if (!P.L1) lamp(g, x, 45, P.R1.h) }
      if (solo) { sc.add(g); return light() } const tz = d - P.off, bk = mat('#1D1C1B', .5); box(g, P.tvx - P.tw / 2 - 1, P.ty - P.th / 2 - 1, tz, P.tw + 2, P.th + 2, 4, bk, 1); const sm = o.clean ? mats.off ||= new T3.MeshBasicMaterial({ color: new T3.Color('#1B1C1E').convertSRGBToLinear() }) : mats.tv ||= new T3.MeshBasicMaterial({ map: screenTex() }); plane(P.tw, P.th, sm, 0, Math.PI, P.tvx, P.ty, tz - .4);
      if (P.off === SCREEN) box(g, P.tvx - 28, P.cab.h, tz - 8, 56, 1.4, 20, bk, .6), box(g, P.tvx - 4, P.cab.h, tz + 1, 8, P.ty - P.th / 2 - P.cab.h + 3, 3, bk, .8); else box(g, P.tvx - 20, P.ty - 12, tz + 4, 40, 24, P.off - 4.2, bk, .6);
      if (!o.clean && mode !== 'sit' && P.see > 0) {   // 視線：眼睛到螢幕四個角
        const e = [P.cx, 110, HEAD], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [P.tvx + i * P.tw / 2, P.ty + j * P.th / 2, tz - 1]), v = []; q.forEach((a, k) => v.push(...e, ...a, ...q[(k + 1) % 4])); const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(v, 3));
        const c = new T3.Mesh(geo, mats.cone ||= new T3.MeshBasicMaterial({ color: '#E0A35C', transparent: true, opacity: .13, side: T3.DoubleSide, depthWrite: false })); g.add(c);
      }
      sc.add(g); light();
      function light() { const m = Math.max(w, d); sun.position.set(w * .15, 420, d * .55 + 60); sun.target.position.set(w / 2, 0, d / 2); Object.assign(sun.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 50, far: 1000 }); sun.shadow.camera.updateProjectionMatrix() }
    }
    const v3 = (x, y, z) => new T3.Vector3(x, y, z), proj = (x, y, z, W, H) => { const p = v3(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z] };
    function aim(W, H) {
      cam.aspect = W / H; const { w, d } = P;
      if (mode === 'sit') { const m = P.lay ? P.cells[0] : null, ex = m ? m.x + m.w / 2 : P.cx; cam.fov = P.lay ? 66 : 58; cam.position.set(ex, P.lay ? 104 : 112, HEAD + 4); cam.up.set(0, 1, 0); cam.lookAt(P.tvx, P.lay ? P.ty * .45 : P.ty * .8 + 15, d); return cam.updateProjectionMatrix() }
      if (mode === 'front' || mode === 'corner') {   // 四宮格：站在客廳裡拍，正面和角落
        const L = lookR(), far = mode === 'front' ? farOf() : Math.max(60, P.end - 5), t = mode === 'front' ? .5 : .92, x = mode === 'front' ? w / 2 : L ? w - 14 : 14;
        cam.fov = Math.atan(t / cam.aspect) * 360 / Math.PI; cam.up.set(0, 1, 0); cam.position.set(x, mode === 'front' ? 125 : 155, far); mode === 'front' ? cam.lookAt(w / 2, 84, P.sd) : cam.lookAt(P.cx + (L ? -.1 : .1) * P.sw, 38, P.sd * .55); cam.updateProjectionMatrix(); return cam.updateMatrixWorld();
      }
      const top = mode === 'top'; cam.fov = top && o.clean ? 10 : 30; const A = (top ? 0 : az) * Math.PI / 180, E = (top ? 89.9 : el) * Math.PI / 180, dir = v3(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), c = v3(w / 2, top ? 0 : 55, d / 2), hh = top ? 0 : 150; cam.up.set(0, 1, 0); if (top) { const flip = !o.clean && W / H > 1 && d > w; dir.set(0, 1, 0); cam.up.set(flip ? 1 : 0, 0, flip ? 0 : -1) }
      let a = 100, b = 5000; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; cam.position.copy(c).addScaledVector(dir, m); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); let ok = true; for (const x of [0, w]) for (const y of [0, hh]) for (const z of [0, d]) { const p = v3(x, y, z).project(cam); if (Math.abs(p.x) > .88 || p.y > (o.clean ? .84 : top ? .6 : .8) || p.y < -.84 || p.z > 1) ok = false } ok ? b = m : a = m }
      cam.position.copy(c).addScaledVector(dir, b); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    /* 尺寸線和字畫在上面那層，複製圖片時一起印進去 */
    function marks(g, W, H, z) {
      g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, W, H); g.font = '600 14px "PingFang TC","Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const done = [];
      const tag = (t, x, y, c = '#4A372B') => { const w = g.measureText(t).width + 16; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); y = Math.max(16, Math.min(H - 16, y)); for (let k = 0; k < 6; k++) { const q = done.find(r => Math.abs(r[0] - x) < (r[2] + w) / 2 + 2 && Math.abs(r[1] - y) < 26); if (!q) break; y = q[1] + (y >= q[1] && q[1] + 27 < H - 14 ? 27 : -27) } done.push([x, y, w]); g.fillStyle = 'rgba(255,253,249,.95)'; g.beginPath(); g.moveTo(x - w / 2 + 12, y - 12); g.arcTo(x + w / 2, y - 12, x + w / 2, y + 12, 12); g.arcTo(x + w / 2, y + 12, x - w / 2, y + 12, 12); g.arcTo(x - w / 2, y + 12, x - w / 2, y - 12, 12); g.arcTo(x - w / 2, y - 12, x + w / 2, y - 12, 12); g.fill(); g.fillStyle = c; g.fillText(t, x, y + .5) };
      const line = (a, b, t, c = '#5A4435', dash) => { const p = proj(...a, W, H), q = proj(...b, W, H), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 8) return; const nx = -(q[1] - p[1]) / l * 5, ny = (q[0] - p[0]) / l * 5; g.strokeStyle = c; g.lineWidth = 2; g.setLineDash(dash ? [5, 4] : []); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); g.beginPath(); for (const r of [p, q]) { g.moveTo(r[0] - nx, r[1] - ny); g.lineTo(r[0] + nx, r[1] + ny) } g.stroke(); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, t, c] };
      if (mode === 'sit') return tag(`${P.lay ? '躺' : '坐'}在沙發上看 ${P.tv} 吋，距離 ${r1(P.see)} 公分`, W / 2, H - 22);
      const { w, d } = P, near = Math.sin(az * Math.PI / 180) > 0, flip = mode === 'top' && W / H > 1 && d > w, sx = flip ? -14 : mode === 'top' || near ? w + 14 : -14, front = Math.cos(az * Math.PI / 180) < 0, L = [];
      L.push(line([0, 0, mode !== 'top' && front ? -14 : d + 14], [w, 0, mode !== 'top' && front ? -14 : d + 14], `牆寬 ${r1(w)}`), line([sx, 0, 0], [sx, 0, d], `深 ${r1(d)}`));
      if (P.see > 0) L.push(line([P.cx, 110, HEAD], [P.tvx, P.ty, d - P.off], mode === 'top' ? `看電視 ${r1(P.see)}` : '', '#B0703A', 1));
      const wx = P.t && !P.t.o ? P.tx - P.t.w / 2 + 6 : P.t || P.L ? P.tx : P.lay && P.n === 3 ? P.cells[2].x + P.cells[2].w / 2 : P.cx, tone = n => n >= 60 ? '#5C6B4C' : n >= 45 ? '#A8672F' : '#A33A28', F0 = P.lay && !P.L ? P.out : P.sd;
      if (P.t && !P.hit) { if (P.front > 0) L.push(line([wx, 2, F0], [wx, 2, P.tz], `離${P.lay && !P.L ? '腳托' : '沙發'} ${P.front}`)); if (P.walkT > 0) L.push(line([wx, 2, P.end - P.walkT], [wx, 2, P.end], `離${P.cab ? '電視櫃' : '電視牆'} ${P.walkT}`, tone(Math.max(P.walkT, P.front)))) }
      else if (!P.t && P.walk > 0) L.push(line([wx, 2, F0], [wx, 2, P.end], `走道 ${P.walk}`, tone(P.walk)));
      L.push(line([P.x0, 98, 2], [P.x0 + P.sw, 98, 2], `沙發 ${P.sw}`)); if (P.lay) { const c = P.cells[P.n - 1], x = c.x + c.w / 2; L.push(line([x, P.q.sh + 4, 0], [x, P.q.sh + 4, P.out], `${P.q.act === 'slide' ? '延伸' : '躺平'} ${P.out}`)) } else if (P.elec) { const c = P.cells[P.n - 1], x = c.x + c.w / 2; L.push(line([x, P.q.sh + 4, 0], [x, P.q.sh + 4, P.sd], `收起 ${P.sd}`)) } L.filter(a => a && a[2]).forEach(([x, y, t, c]) => tag(t, x, y, c));
    }
    function frame() {
      raf = 0; if (dead || !P) return; const W = cv.clientWidth, H = Math.round(Math.min(W * .84, Math.max(230, innerHeight * .42))); if (!W) return; const z = Math.min(3, devicePixelRatio || 1);
      if (R.userData?.[0] !== W || R.userData?.[1] !== H) { R.userData = [W, H]; R.setPixelRatio(z); R.setSize(W, H, false); cv.style.height = H + 'px'; ov.width = W * z; ov.height = H * z; ov.style.cssText = `width:${W}px;height:${H}px` }
      const go = P.lay ? 1 : 0, gu = P.t?.up && o.up ? 1 : 0; if (Math.abs(lay - go) + Math.abs(up - gu) > .001) { lay += (go - lay) * .24; up += (gu - up) * .24; if (Math.abs(lay - go) < .02) lay = go; if (Math.abs(up - gu) < .02) up = gu; build(); ask() }
      aim(W, H); R.render(sc, cam); marks(ov.getContext('2d'), W, H, z);
    }
    const ask = () => { raf ||= requestAnimationFrame(frame) };
    /* 左右滑＝轉，上下滑留給頁面捲動 */
    let hold = null; cv.addEventListener('pointerdown', e => { hold = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId) } catch { } });
    cv.addEventListener('pointermove', e => { if (!hold || mode !== 'tilt') return; az -= (e.clientX - hold[0]) * .5; if (e.pointerType === 'mouse') el = Math.max(8, Math.min(80, el + (e.clientY - hold[1]) * .3)); hold = [e.clientX, e.clientY]; ask() });
    ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => hold = null)); const rs = () => ask(); addEventListener('resize', rs);
    return {
      set(p, q) { P = p; o = q; build(); ask() }, view(m) { mode = m; build(); ask() },
      shot(t) { lay = P.lay ? 1 : 0; up = P.t?.up && o.up ? 1 : 0; build(); const k = View4.sheet(R, cv, t, (W, H, z, g) => { aim(W, H); R.render(sc, cam); marks(g, W, H, z) }); R.userData = null; frame(); return k },
      grab(p, q, m, W, H) { P = p; o = q; mode = m; build(); R.setPixelRatio(1); R.setSize(W, H, false); aim(W, H); R.render(sc, cam); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(cv, 0, 0); return c },
      end() { dead = true; removeEventListener('resize', rs); cancelAnimationFrame(raf); wipe(); Object.values(mats).forEach(m => m.dispose()); Object.values(tex).forEach(t => t.dispose()); R.dispose(); R.forceContextLoss() }
    };
  }
  function open3() {
    const o = T.room; o.tvm ||= 'stand'; o.sofa ||= 'ele'; o.cab ||= 'modo'; o.tbl ??= 'curva'; let S3 = null;
    const seg = (k, l, v) => `<div class="seg">${l.map(([a, b]) => `<button type="button" data-k="${k}" data-a="${a}" class="${String(v) === String(a) ? 'on' : ''}" aria-pressed="${String(v) === String(a)}">${b}</button>`).join('')}</div>`;
    const row = (k, l, v, c = '') => `<div class="scroll ${c}">${l.map(([a, b, x]) => `<button type="button" class="chip${String(v ?? '') === String(a) ? ' on' : ''}" data-k="${k}" data-a="${a}" ${x ? 'disabled' : ''} aria-pressed="${String(v ?? '') === String(a)}">${b}</button>`).join('')}</div>`, list = (O, no) => [['', no], ...Object.entries(O).map(([k, x]) => [k, esc(x.n)])];
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>客廳與電視距離</h1></div></div></header><main class="wrap rm">
      <div class="stage"><canvas aria-label="客廳 3D 示意圖，左右滑可以轉"></canvas><canvas class="ov" aria-hidden="true"></canvas><div class="vw">${[['tilt', '斜看'], ['top', '俯視'], ['sit', '坐著看'], ['lie', '躺著看']].map(([a, b], n) => `<button data-vw="${a}" class="${n ? '' : 'on'}">${b}</button>`).join('')}</div><button class="shotb" data-shot>複製圖</button><p class="say" aria-live="polite"></p></div>
      <section class="card"><div class="two">${field(o, 'w', '沙發背牆寬', '先用 350 示範')}${field(o, 'd', '背牆到電視牆', '先用 350 示範')}</div><p class="hint" style="margin:0">單位公分。左右滑上面的圖可以轉。</p></section>
      <div class="nums" id="nums"></div>
      <div id="ctl"></div><div id="out"></div></main>`);
    const [cv, ov] = $$('canvas', el), say = $('.say', el);
    const lib = (t, no) => { const [O, K] = Lib4.ALL[t], M = window.Prop?.mine?.[t] || [], L = [...new Set([...M, ...K])].filter(x => O[x]); return [...(no ? [['', no]] : []), ...L.map(x => [x, (M.includes(x) ? '客人選・' : '') + esc(O[x].n)])] };
    function ctl(P) {
      const pos = $$('.scroll', el).map(x => x.scrollLeft), s = P.q.act === 'slide' ? '延伸' : '躺平';
      $('#ctl', el).innerHTML = `<section class="card"><h2>沙發</h2>${row('sofa', [...lib('sofa'), ...(SOFAS.any ? [['any', SOFAS.any.n]] : [])], o.sofa)}
        ${o.sofa === 'any' ? '' : row('size', P.fit.map(f => [f.k, `${label(f.z)}${f.over > 0 ? `<small>差 ${f.over}</small>` : ''}`, f.over > 0]), P.pick.k, 'sub')}
        ${P.elec ? `<div class="f gapt">${seg('lay', [[0, '收起來'], [1, `${s} ${P.out}`]], o.lay ? 1 : 0)}</div>` : ''}${P.L ? `<div class="f gapt">${seg('lr', [[1, '貴妃在左'], [0, '貴妃在右']], o.lr ? 1 : 0)}</div>` : ''}
        ${o.sofa === 'any' ? `<div class="two gapt">${field(o, 'aw', '沙發寬', '先用 200')}${field(o, 'ad', '沙發深', '先用 90')}</div>` : ''}</section>
        <section class="card"><h2>茶几</h2>${row('tbl', lib('tbl', '不放'), o.tbl)}${P.t?.up ? `<div class="f gapt">${seg('up', [[0, `平放 ${P.t.h}`], [1, `升起 ${P.t.up}`]], o.up ? 1 : 0)}</div>` : ''}${P.t && P.room ? `<div class="slide"><div class="ends"><span>靠近沙發</span><b data-gt></b><span>靠近電視</span></div><input type="range" data-gap min="${P.gmin}" max="${P.gmax}" step="1" value="${P.gap}" aria-label="茶几位置，離沙發幾公分"><p class="hint" data-gh></p>${P.elec || P.L ? `<button type="button" class="btn soft" data-fit ${P.canGo ? '' : 'hidden'}>移到${P.L ? '不會卡到貴妃' : s + '也不會踢到'}的位置</button>` : ''}</div>` : ''}</section>
        <section class="card"><h2>左邊几</h2>${row('sl', lib('side', '不放'), o.sl)}<h2 class="gapt">右邊几</h2>${row('sr', lib('side', '不放'), o.sr)}<h2 class="gapt">塞進沙發的邊几</h2>${row('c', lib('c', '不放'), o.c)}${P.c && !P.tuck ? `<p class="hint">${esc(P.q.n)} 底下很矮，底座塞不進去，先畫在沙發前面。</p>` : ''}</section>
        <section class="card"><h2>電視</h2><div class="f">${seg('tvm', [['wall', '純壁掛'], ['stand', '放櫃子上'], ['both', '壁掛＋櫃']], o.tvm)}</div>${P.cab ? row('cab', lib('cab'), o.cab) : ''}${row('tv', [[0, '自動'], ...TV.map(i => [i, i + ' 吋'])], o.tv || 0, 'sub')}</section>`;
      $$('.scroll', el).forEach((x, n) => { if (pos.length) x.scrollLeft = pos[n] || 0; const b = $('.on', x); if (b && (b.offsetLeft - x.offsetLeft < x.scrollLeft || b.offsetLeft - x.offsetLeft + b.offsetWidth > x.scrollLeft + x.clientWidth)) x.scrollLeft = b.offsetLeft - x.offsetLeft - 16 });
    }
    /* 這組家具：到圖庫抓尺寸圖和最低原價，點一下看圖 */
    const all = Object.values(S.item).filter(i => i.kind === '尺寸' && !i.stop); let rows = [];
    const modoSum = () => { const f = n => all.find(i => i.name.includes(`MODO 組合收納櫃${n}按壓雙抽 原木色`)), a = f('單格'), b = f('雙格'), v = i => +String(i?.price || '').replace(/[^\d]/g, ''); return v(a) && v(b) ? `原木色 $${(v(a) * 2 + v(b)).toLocaleString()}（單件加總）` : '價格到 MODO 試擺看' };
    const got = P => {
      const L = [], add = (n, d, l) => L.push({ n, d, l }), by = x => x?.find ? all.filter(i => x.find.test(i.name)) : [], z = P.pick.z;
      add(`${P.q.n} ${label(z)}`, `寬 ${z[0]}　深 ${P.L || P.elec ? `${P.sd}-${P.out}` : P.sd}`, by(P.q).filter(i => new RegExp(`\\s${z[0]}(?!\\d)`).test(i.name) && /貴妃|L型/.test(i.name) === !!z[3]));
      if (P.t) add(P.t.n, P.t.o ? `直徑 ${P.t.w}　高 ${P.t.h}` : `寬 ${P.t.w}　深 ${P.t.d}　高 ${P.t.h}${P.t.up ? `-${P.t.up}` : ''}`, by(P.t));
      [P.L1, P.R1].forEach((x, k) => { if (x && !(k && x === P.L1)) add(x.n + (x === P.L1 && x === P.R1 ? ' ×2' : ''), `直徑 ${x.w}　高 ${x.h}`, by(x)) }); if (P.c) add(P.c.n, `寬 ${P.c.len}　深 ${P.c.w}　高 ${P.c.h}`, by(P.c));
      if (P.cab) add(P.cab.n, `寬 ${P.cab.w}　深 ${P.cab.d}　高 ${P.cab.h}${P.cab === CABS.modo ? '（單格雙抽×2＋雙格雙抽×1）' : P.cab === CABS.modo6 ? '（官方電視收納櫃 6x1）' : ''}`, by(P.cab)); return L;
    };
    function text(P) {
      const [c, t] = verdict(P); say.className = 'say ' + c; say.textContent = (roomCm(o.w) && roomCm(o.d) ? '' : '示範：') + t; rows = got(P); const zz = P.q.act === 'slide' ? '延伸' : '躺平';
      $('#nums', el).innerHTML = (P.elec ? [['收起', P.sd, !P.lay], [zz, P.q.out, P.lay], ['離電視', r1(P.see), 0]] : [['沙發深', P.sd, 0], ...(P.L ? [['貴妃深', P.out, 0]] : []), ['離電視', r1(P.see), 0]]).map(([a, b, on]) => `<div class="${on ? 'on' : ''}"><span>${a}</span><b>${b}</b></div>`).join('');
      const gt = $('[data-gt]', el); if (gt) { gt.textContent = `離沙發 ${P.gap}・離${P.cab ? '櫃' : '牆'} ${P.walkT}`; $('[data-gh]', el).textContent = P.hit ? verdict(P)[1] : `收起來時，${reach(P.gap)}${P.lay && P.front > 0 ? `；腳托前面還有 ${P.front} 公分` : ''}。` }
      const s = P.q.act === 'slide' ? '延伸' : '躺平', l = [['沙發最寬', `${P.max} 公分${P.side ? `（已扣邊几 ${r1(P.side)}）` : ''}`], ['看電視距離', P.see > 0 ? `約 ${r1(P.see)} 公分` : '<em>太近，請再量一次</em>'], ['適合的電視', P.fits.length ? P.fits.join('、') + ' 吋' : P.see < tvNear(TV[0]) ? '43 吋以下' : '98 吋以上，看牆寬'], [`${P.tv} 吋`, `寬約 ${r5(P.tw)}，坐 ${r5(tvNear(P.tv))}～${r5(tvFar(P.tv))} 公分${P.off === SCREEN && P.tw > P.cab.w ? '，<em>比電視櫃寬</em>' : ''}`], ...(P.t && P.room ? [['茶几離沙發', `${P.gap} 公分`], [`茶几離${P.cab ? '電視櫃' : '電視牆'}`, `${P.walkT} 公分`]] : []), ['走道最寬', walk(P.walk)]];
      if (P.elec && !P.lay) { const Q = plan({ ...o, lay: 1 }); l.push([s + `後，腳前到${P.cab ? '電視櫃' : '電視牆'}`, Q.walk0 >= 0 ? `${Q.walk0} 公分${Q.hit ? '，<em>茶几要移</em>' : ''}` : `<em>還差 ${-Q.walk0}</em>`]) }
      if (P.L) l.push(['貴妃前面', walk(r1(P.end - P.out))]);
      $('#out', el).innerHTML = `<section class="card"><h2>數字整理</h2>${lines(l)}<p class="hint">頭離牆抓 ${HEAD}、沙發深 ${P.sd}${P.cab ? `、電視櫃深 ${P.cabd}` : ''}。</p></section>
        <div class="ghead"><h2>這組家具</h2></div>${rows.map((x, n) => `<button class="fit" data-see="${n}" ${x.l.length ? '' : 'disabled'}>${x.l.length ? `<img ${src(x.l[0].id)} alt="">` : '<i class="im0"></i>'}<span><b>${esc(x.n)}</b><small>${x.d}</small><small>${x.l.length ? low({ items: x.l }) : x.n === '其他沙發' ? '尺寸是自己填的' : x.n.includes('240') ? '價格到 MODO 試擺看' : modoSum()}</small></span></button>`).join('')}<p class="hint">${o.sofa === 'p3' ? '泡芙 3.0 是優惠價，其他是原價' : '都是原價'}，同款不同材質取最低。3D 只看尺寸和動線，外形是通用示意，顏色、造型以實品為準。</p>`;
    }
    const upd = () => { const P = plan(o); if (P.moved && P.can.length) toast(`${label(P.moved)} 放不下，先換成 ${label(P.pick.z)}`); if (o.size !== undefined) o.size = P.pick.k; ctl(P); text(P); S3?.set(P, o); const v = $('[data-vw].on', el)?.dataset.vw; if (v === 'sit' || v === 'lie') $$('[data-vw]', el).forEach(x => x.classList.toggle('on', x.dataset.vw === (P.lay ? 'lie' : 'sit'))); return P };
    upd(); load().then(T3 => { if (!el.isConnected) return; S3 = stage(T3, cv, ov); S3.set(plan(o), o); const w = setInterval(() => { if (!el.isConnected) { clearInterval(w); S3.end(); S3 = null } }, 800) }).catch(e => { if (e) console.error(e); $$('canvas,.vw,.shotb', el).forEach(x => x.hidden = true); $('.vw', el).style.display = $('.shotb', el).style.display = 'none'; toast('3D 沒有載到，數字還是可以看') });
    let wait, tick = 0; el.addEventListener('input', e => { if (e.target.matches('[data-gap]')) { o.gap = +e.target.value; return tick ||= requestAnimationFrame(() => { tick = 0; const P = plan(o); text(P); S3?.set(P, o) }) } const k = e.target.dataset.n; if (!k) return; o[k] = e.target.value; clearTimeout(wait); wait = setTimeout(upd, 350) });   // 數字打完再換，才不會打到一半就換沙發
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.n) e.target.blur() });
    el.addEventListener('click', e => {
      const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close();
      if (b = h('[data-vw]')) { $$('[data-vw]', el).forEach(x => x.classList.toggle('on', x === b)); const lie = b.dataset.vw === 'lie'; if (lie && !plan(o).elec) { toast('這款不能躺平，先看坐著的角度') } if (lie || b.dataset.vw === 'sit') { o.lay = lie && plan(o).elec ? 1 : 0; upd() } return S3?.view(lie ? 'sit' : b.dataset.vw) }
      if (h('[data-fit]')) { const P = plan({ ...o, lay: 1 }); o.gap = Math.min(P.gmax, P.need + 5); return upd() }
      if (h('[data-shot]')) return S3 && copyImg({ name: '客廳示意圖', file: S3.shot(sheetOf(plan(o))) });
      if (b = h('[data-see]')) { const x = rows[b.dataset.see]; return x.l.length ? viewer(x.l, 0) : 0 }
      if (b = h('[data-k]')) {
        const k = b.dataset.k, a = b.dataset.a; if (k === 'sofa') { o.size = undefined; o.lay = 0; o.sofa = a } else o[k] = ['size', 'lay', 'lr', 'fab3', 'up', 'tv', 'fl'].includes(k) ? +a : a; if (k === 'tbl') { o.up = 0; o.gap = undefined } if (k === 'sofa') o.gap = undefined; return upd();
      }
    });
  }
  const shots = async (o, W, H) => { const T3 = await load(), S = stage(T3, document.createElement('canvas'), document.createElement('canvas')), P = plan(o); try { return ['front', 'corner', 'top', 'sit'].map(m => S.grab(P, o, m, W, H)) } finally { S.end() } };
  return { stage, sheetOf, shots, kit: { load, FLOOR, shade }, open: open3, plan, verdict, SOFAS, TABLES, SIDES, CTAB, CABS };
})();

