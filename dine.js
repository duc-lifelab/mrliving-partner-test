'use strict';
/* 小工具「餐桌與走道」：計算和資料。畫面在 dine3d.js。單位公分：x＝左右、z＝從後牆往前。
   桌椅清單直接讀圖庫的「尺寸」圖，圖庫有新款式就會自己出現；這裡只補桌腳樣子和 3D 用的顏色。 */
const Dine = (() => {
  /* 朕彰 2026-12-28 同意用的數字。SIT 桌邊離牆或櫃（11/29 心法 75～90）、WALK 走道（60～75）、SEAT 一個人的桌寬、PASS 有人坐著後面還能走 */
  const SIT = 75, WALK = 60, SEAT = 60, PASS = 105, BODY = PASS - WALK;   // BODY 45＝人坐著時，椅背離桌邊
  /* 桌腳：沒寫的是四支斜腳。rail＝兩側 A 字腳、sled＝口字腳、x＝交叉腳、ped＝單柱圓盤、tulip、drum＝柱體、mega＝大外斜腳、st＝直腳 */
  const LEG = { Berlin: 'rail', York: 'rail', Jenson: 'side', Blair: 'st', Oslo: 'sled', Torch: 'x', Grace: 'drum', Tulip: 'tulip', Megan: 'mega', Wing: 'wide', Audrey: 'wide' };
  /* 桌腳內側長度，只有官方圖上有寫的才填：[最窄, 最寬]。沒有的一律「要量」，不要估 */
  const INNER = { 'Jenson 實木餐桌180cm': [156, 156], 'Megan 實木餐桌160cm': [90, 130] };
  /* 3D 用色，從去背照取的（colors.py）：[椅背, 椅面, 椅腳] */
  const CC = [
    [/^Action/, '#B0774A', '#B88954', '#634735'], [/^Antony 皮/, '#40464C', '#B0705A', '#3B3D3F'], [/^Audrey/, '#6B4C41', '#8D5242', '#614742'], [/^Boston.*焦糖/, '#9D6050', '#AB6654', '#38393B'], [/^Boston/, '#5A5553', '#5D5552', '#363636'], [/^Bourbon/, '#423E3D', '#54402F', '#333334'],
    [/^Charlotte 白/, '#C9A283', '#C9A07C', '#C69B78'], [/^Charlotte/, '#684945', '#6E4F47', '#6A4A40'], [/^Cora 藤編布/, '#D8C6AE', '#C9C0B8', '#CFA077'], [/^Cora.*白橡/, '#E2CFAE', '#CA955D', '#DCB381'], [/^Cora/, '#E2D6C2', '#9B5F36', '#6E4F42'], [/^Cuba.*焦糖/, '#A56656', '#B27059', '#39393D'], [/^Cuba.*石墨/, '#4E4F56', '#4E4E54', '#3D3F43'], [/^Cuba/, '#968778', '#A1917F', '#3D3A3D'],
    [/^Dalas/, '#A49996', '#B6ADAB', '#C9A878'], [/^Dumbo/, '#9C8776', '#B39F8C', '#A89586'], [/^Florence 布/, '#C4C1BE', '#C6C4C2', '#39393A'], [/^Florence.*焦糖/, '#A86B54', '#A96245', '#39393A'], [/^Florence/, '#A59786', '#AFA190', '#39393A'], [/^Holly/, '#BDAFA6', '#C7BDB5', '#C1BAB3'], [/^Jacob/, '#B27146', '#C98B50', '#E5B984'], [/^Joyce 布/, '#E0C0A8', '#D5C5B8', '#E1B99B'], [/^Joyce/, '#6E4A3C', '#3B3837', '#7A5545'],
    [/^Lona.*布/, '#58575F', '#5D5A5F', '#E0AF8F'], [/^Lona/, '#8B524F', '#8E564B', '#E0AF8F'], [/^Madrid/, '#D3A883', '#DDD6CC', '#C99F7C'], [/^Martin/, '#7F8AA6', '#8D97B3', '#C98F6C'], [/^Maya.*布/, '#CDB794', '#BFB7A8', '#CBB18A'], [/^Maya/, '#E0BE9B', '#B78764', '#E0B689'], [/^Megan/, '#8A4632', '#7D737A', '#783D2A'], [/^Mika 布/, '#CBAB7E', '#B9B8B4', '#CBB08D'], [/^Mika/, '#C49B7A', '#33302F', '#C0906A'],
    [/^Milan.*可可/, '#BCB1A6', '#A06C5B', '#39393A'], [/^Milan/, '#BAB0A5', '#544F4A', '#39393A'], [/^Milo/, '#444744', '#4C4E4E', '#4A483F'], [/^Muna.*夜幕/, '#3B3A3E', '#37353A', '#BD9A75'], [/^Muna.*奶茶/, '#BEAAA3', '#BDAAA1', '#BE9A73'], [/^Muna.*柔光/, '#F2F1EE', '#F2F1EE', '#C9A47B'], [/^Muna/, '#96959A', '#9D9BA1', '#C9A57C'], [/^ParisII.*香檳/, '#926C4C', '#A78666', '#C4C1C1'], [/^ParisII.*焦糖/, '#935C47', '#99604A', '#3E3D3F'], [/^ParisII/, '#A2A0A2', '#B0ADAE', '#BDBBBB'],
    [/^Reno 布/, '#CAC0BC', '#C5BBB6', '#2D2D2D'], [/^Reno/, '#A96653', '#A0604C', '#2D2D2D'], [/^Riva.*白橡/, '#654E41', '#563B2C', '#B58E62'], [/^Riva/, '#AC7749', '#AC7744', '#4A372C'], [/^White/, '#E6C3A4', '#59636E', '#DFB296'], [/^X /, '#DDC6A6', '#DBD1C7', '#C89760'], [/^Zen 豎琴白/, '#C49876', '#C19570', '#B98A65'], [/^Zen/, '#624640', '#6B4B42', '#583D36'],
    [/^Antony 實木板/, '#E6C5A9', '#E6C5A9', '#DDB995'], [/^Arthur/, '#8A4F36', '#8A4F36', '#7E4A31'], [/^Dober/, '#33302E', '#33302E', '#B58A60'], [/^Jenson.*布面/, '#56565C', '#56565C', '#CFA089'], [/^Jenson/, '#8A4A3E', '#8A4A3E', '#D1A086'], [/^Nora/, '#784831', '#784831', '#6E4130'], [/^Oslo/, '#D3B395', '#D3B395', '#C9A584']];
  const colOf = n => (CC.find(x => x[0].test(n)) || [0, '#C9B8A4', '#C9B8A4', '#C49C74']).slice(1);
  /* 桌面和木頭顏色照品名判斷 */
  /* 從實品去背照量的顏色：桌面,桌腳（只有一個＝整件同色）。wood_colors.py 量的，照片有尺寸線的幾款手動調 */
  const PIC = {"Antony 超級收納餐邊櫃 原木色 120x45x185":"CFA582","Antony 超級收納餐邊櫃 原木色 150x45x185":"DAAA82","Antony 超級收納餐邊櫃 原木色 180x45x185":"D7A983","Antony 超級收納餐邊櫃 原木色 90x45x192":"D9AB88","Antony 超級收納餐邊櫃 赤栗棕 120x45x185":"774231","Antony 超級收納餐邊櫃 赤栗棕 150x45x185":"7C4633","Antony 超級收納餐邊櫃 赤栗棕 180x45x185":"764735","Antony 超級收納餐邊櫃 赤栗棕 90x45x192":"834F3C","Antony 實木餐邊櫃 原木色 160x45x80":"E9BF99","Antony 實木餐邊櫃 赤栗棕 160x45x80":"783F20","Audrey 實木餐邊櫃 黃楊木 150x45x80.5":"704634","Blair 餐邊櫃 白橡木 150x45.5x80":"E1B28A","超級收納餐邊櫃 櫻桃木玻璃門 120x45x175":"BA855B","超級收納餐邊櫃 櫻桃木玻璃門 150x45x175":"CB9975","超級收納餐邊櫃 櫻桃木玻璃門 180x45x175":"C38E67","超級收納餐邊櫃 櫻桃木玻璃門 90x49.5x194":"D5A47B","超級收納餐邊櫃下櫃 櫻桃木玻璃門 150x40x80":"B98C69","Antony 圓咖啡桌 白橡木原木色 直徑75x75.5":"D4B08F","Antony 實木餐桌140cm 原木色 140x80x75.5":"E6C7A9","Antony 實木餐桌160cm 原木色 160x90x75.5":"E6C7A9","Antony 延伸實木餐桌 原木色 140-185x80x75":"DBB698","Antony 延伸實木餐桌 赤栗棕 140-185x80x75":"79452E","Audrey 實木餐桌160cm 黃楊木 160x90.5x75.5":"6E4937","Berlin 餐桌160cm 梣木腳 160x90x76":"BFBFC5,9D7058","Blair 實木餐桌160cm 白橡木 160x90.5x75.5":"CDAB8E","Cella 旋轉摺疊餐桌 原木色 90-120x60-90x77.5":"CDA88B","Connie 摺疊餐桌 原木色 85-144x80x75.7":"CFAB8C","Emma 延伸陶板餐桌 卡拉拉白原木色 140-180x80x75":"D6D1CC,CBA57A","Emma 延伸餐桌 原木色 140-180x80x75":"E0B785","Emma 延伸餐桌 胡桃木色 140-180x80x75":"7E5950","Flux 延伸餐桌 梣木 160-200x90x75":"D9B594","Grace 洞石圓餐桌 土耳其洞石 直徑100x75.5":"CBB298","Ivy 延伸餐桌 梣木 120-160x80x76.5":"EBE9E8,C69F86","Jenson 實木餐桌180cm 白橡木 180x95x75":"CE9679","Joyce 延伸餐桌 原木色 120-162x80x76":"C3A280","Joyce 延伸餐桌 胡桃木色 120-162x80x76":"94674F","Manhattan 陶板餐桌148cm 白 148x80x76":"EEEEEB,B17F5C","Manhattan 陶板餐桌180cm 白 180x90x76":"EDECEA,B0805C","Megan 實木餐桌160cm 黃楊木 160x90x75":"7A452F","Megan 實木餐桌180cm 黃楊木 180x90x75":"7A452F","Nora 實木餐桌140cm 黃楊木 140x80.5x76":"6E3722","Oslo 實木餐桌160cm 白橡木 160x90.5x77":"D0AF93","Torch 火炬圓餐桌100cm 白橡木 直徑100x75.5":"D3C4A8","Tulip 大理石圓餐桌 義大利大理石 直徑90x72.5":"EDEDEB","Voss 實木餐桌130cm 白橡木 130x80x75.5":"CDB094","Wing 延伸實木餐桌 黃楊木 160-206x90x76":"7A4C39","York 陶板餐桌148cm 白 148x80x75":"E3E0DE,D0A081","York 陶板餐桌180cm 白 180x90x75":"E2E0DE,CFA081"}, picOf = (n, k) => { const l = PIC[n]?.split(','); return l ? '#' + (l[k] || l[0]) : '' };
  const woodOf = n => picOf(n, 1) || (/赤栗棕|黃楊木/.test(n) ? '#7A452F' : /胡桃/.test(n) ? '#6E4A40' : /櫻桃/.test(n) ? '#C28A5A' : /洞石/.test(n) ? '#D9C6B0' : /大理石/.test(n) ? '#E9E8E6' : '#D9B088'), topOf = n => picOf(n, 0) || (/陶板|大理石|^Ivy/.test(n) ? '#EDEAE5' : /^Berlin/.test(n) ? '#A9A8AD' : woodOf(n));
  const KIND = { star: /^(Holly|ParisII)/, shell: /^(Bourbon|Cuba|Dalas|Muna|Reno|Florence|Boston|Milan|Dumbo)/, rib: /^(Charlotte|Zen)/ }, ARM = /扶手|^(Boston|ParisII|Holly|Milan|Zen|Dumbo)/;

  /* ── 圖庫清單 ── */
  let lib0; const num = s => s.split('-').map(Number);
  function lib() {
    if (lib0) return lib0; const all = t => S.cat.products.filter(p => p.type === t).flatMap(p => p.items.filter(i => i.kind === '尺寸' && !i.stop).map(i => [i, i.name])), sizeOf = n => { const c = n.match(/直徑([\d.]+)x([\d.]+)$/), r = n.match(/([\d.-]+)x([\d.-]+)x([\d.-]+)$/); return c ? { o: 1, a: [+c[1]], b: [+c[1]], h: +c[2] } : r ? { a: num(r[1]), b: num(r[2]), h: num(r[3])[0] } : null };
    const mk = (t, f) => Object.fromEntries(all(t).map(([i, n]) => [n, i, sizeOf(n)]).filter(x => x[2]).map(([n, i, z]) => [n, f(n, z, i)]).filter(x => x[1])), cut = n => n.replace(/\s*(直徑)?[\d.]+(-[\d.]+)?x[\d.x-]+$/, '');
    const T = mk('餐桌', (n, z, i) => { const s = [[z.a[0], z.b[0]]]; if (z.a[1] || z.b[1]) s.push([z.a[1] || z.a[0], z.b[1] || z.b[0]].sort((p, q) => q - p)); s[0].sort((p, q) => q - p); const b = n.split(' ')[0]; return { n: cut(n), i, o: z.o, h: z.h, sz: s, leg: /咖啡桌/.test(n) ? 'ped' : /^Antony 實木餐桌/.test(n) ? 'ant' : LEG[b] || 'four', wood: woodOf(n), top: topOf(n), inner: INNER[Object.keys(INNER).find(k => n.startsWith(k))] } });
    const C = mk('餐椅', (n, z, i) => ({ n: cut(n), i, w: z.a[0], d: z.b[0], h: z.h, arm: ARM.test(n) ? 1 : 0, k: Object.keys(KIND).find(k => KIND[k].test(n)) || 'wood', c: colOf(n) }));
    const B = mk('腳凳・板凳', (n, z, i) => /板凳/.test(n) ? { n: cut(n), i, w: z.a[0], d: z.b[0], h: z.h, c: colOf(n) } : null), K = mk('餐邊櫃', (n, z, i) => ({ n: cut(n), i, w: z.a[0], d: z.b[0], h: z.h, c: woodOf(n) }));
    return lib0 = { T, C, B, K };
  }
  const NM = { l: '左邊', r: '右邊', b: '後面', f: '前面' }, find = (L, s) => Object.keys(L).find(k => k.startsWith(s)) || Object.keys(L)[0];
  const init = o => { const L = lib(); o.tb = L.T[o.tb] ? o.tb : find(L.T, 'Antony 實木餐桌140'); o.ch = L.C[o.ch] ? o.ch : find(L.C, 'Cora 藤編布'); o.pos ||= 'c'; o.cs ||= 'b'; return o };

  /* ── 位置和距離：畫面、文字都讀這一份 ── */
  function plan(o) {
    const L = lib(), w = roomCm(o.w) || 300, d = roomCm(o.d) || 330, t = L.T[o.tb], c = L.C[o.ch], ex = o.ex && t.sz[1] ? 1 : 0, [len, wid] = t.sz[ex], rt = !t.o && o.rt ? 1 : 0, tw = rt ? wid : len, td = rt ? len : wid, op = !!o.op;
    const cab = L.K[o.cab] || null, cs = cab ? o.cs : '', pos = ['l', 'r', 'b'].includes(o.pos) && o.pos !== cs ? o.pos : 'c', ins = { l: 0, r: 0, b: 0, f: 0 }; if (cab) ins[cs] = cab.d;
    const xa = ins.l, xb = w - ins.r, za = ins.b, long = rt ? ['l', 'r'] : ['b', 'f'], end = rt ? ['b', 'f'] : ['l', 'r'], free = s => s !== pos;
    /* 坐哪裡 */
    const n = { l: 0, r: 0, b: 0, f: 0 }, spots = []; let bench = null, bs = '', max, a, e = 0, emax = 0;
    if (t.o) {
      max = Math.max(2, Math.floor(Math.PI * len * (pos === 'c' ? 1 : .72) / SEAT)); a = Math.max(1, Math.min(o.a ?? (len >= 90 ? 4 : 3), max));
      const away = { c: 90, l: 0, r: 180, b: 90 }[pos], step = pos === 'c' ? 360 / a : Math.min(90, 230 / Math.max(1, a - 1)), a0 = pos === 'c' ? a === 2 ? o.rt ? 90 : 0 : away : away - step * (a - 1) / 2;
      for (let k = 0; k < a; k++) { const g = (a0 + step * k) * Math.PI / 180, u = [Math.cos(g), Math.sin(g)]; spots.push({ u, r: len / 2 }); if (u[0] < -.5) n.l++; if (u[0] > .5) n.r++; if (u[1] < -.5) n.b++; if (u[1] > .5) n.f++ }
    } else {
      max = Math.max(1, Math.floor(len / SEAT)); a = Math.max(0, Math.min(o.a ?? max, max)); const E = end.filter(free).reverse(); emax = E.length; e = Math.min(o.e || 0, emax); const U = long.filter(free);
      if (L.B[o.be]) { bench = L.B[o.be]; bs = U.includes(o.bs) ? o.bs : U[0] } U.forEach(s => { n[s] = s === bs ? Math.max(1, Math.floor(bench.w / SEAT)) : a }); E.slice(0, e).forEach(s => n[s] = 1);
    }
    const seats = t.o ? a : n.l + n.r + n.b + n.f;
    /* 桌子放哪：先給每邊該有的距離，多的兩邊平分；不夠就照比例 */
    const need = s => !free(s) ? 0 : n[s] ? SIT : WALK, place = (lo, size, span, s1, s2, m) => { const k = span - size; if (!free(s1)) return [lo, k]; if (!free(s2)) return [lo + k, k]; const p = need(s1), q = need(s2); return [lo + Math.max(0, m !== undefined && k > 0 ? Math.min(k, m) : k >= p + q ? p + (k - p - q) / 2 : Math.max(0, k) * p / (p + q)), k] };
    const [x0, sx] = place(xa, tw, xb - xa, 'l', 'r', o.mx), [z0, sz] = place(za, td, d - za, 'b', 'f', o.mz), G = { l: r1(x0 - xa), r: r1(xb - x0 - tw), b: r1(z0 - za), f: op ? Infinity : r1(d - z0 - td) };
    const at = s => cab && s === cs ? '餐邊櫃' : '牆', sides = ['b', 'f', 'l', 'r'].filter(free).map(s => ({ s, n: n[s], g: G[s], at: at(s), bench: s === bs, need: n[s] ? SIT : 0, short: n[s] ? r1(Math.max(0, SIT - G[s])) : 0 }));
    const over = [sx < 0 && ['左右', r1(-sx)], sz < 0 && ['前後', r1(-sz)]].filter(Boolean), cabo = cab ? r1(cab.w - (cs === 'b' ? w : d)) : 0;
    const shut = t.o || long.includes(pos) ? [] : long.filter(s => n[s] && !(s === 'f' && op) && end.every(q => G[q] < 45)), tight = !t.o && a > 1 && long.some(s => n[s] && s !== bs) && a * (c.w + 2) > len ? r1(a * (c.w + 2) - len) : 0;
    const min = sides.filter(q => q.n && q.g < 1e4).sort((p, q) => p.g - q.g)[0], short = sides.reduce((v, q) => v + q.short, 0);
    /* 椅子的兩個位置：收進去、有人坐著。out＝椅背離桌邊 */
    const outs = (it, lim, isB) => { const sit = isB ? BODY : Math.max(BODY, it.d - 15), no = isB && t.inner && it.w > t.inner[1]; return [no ? it.d + 3 : Math.min(sit, Math.max(isB ? 8 : it.arm ? 25 : 15, it.d - lim)), sit] };
    const cx = x0 + tw / 2, cz = z0 + td / 2, P = { w, d, t, c, ex, len, wid, rt, tw, td, op, cab, cs, pos, xa, xb, za, long, end, n, bench, bs, max, a, e, emax, seats, x0, z0, sx, sz, G, sides, over, cabo: Math.max(0, cabo), shut, tight, min, short, cx, cz, free, seatsAt: [] };
    const sp = /^Antony 實木餐桌140/.test(t.n) && c.w <= 50 ? c.w + 2 : 0;   // 兩張椅子都在桌腳中間
    const push = (it, u, base, off, lim, b) => { const [p, q] = outs(it, lim, b), f = v => [cx + u[0] * (base + v - it.d / 2) + -u[1] * off, cz + u[1] * (base + v - it.d / 2) + u[0] * off]; P.seatsAt.push({ it, b, u, a: f(p), z: f(q), out: [p, q] }) };
    if (t.o) spots.forEach(s => push(c, s.u, s.r, 0, s.r * .55)); else for (const s of ['b', 'f', 'l', 'r']) if (n[s]) { const u = { l: [-1, 0], r: [1, 0], b: [0, -1], f: [0, 1] }[s], isEnd = end.includes(s), base = u[0] ? tw / 2 : td / 2; if (s === bs) push(bench, u, base, 0, wid / 2 - 2, 1); else for (let k = 0; k < n[s]; k++) push(c, u, base, isEnd ? 0 : sp ? (k - (n[s] - 1) / 2) * sp : ((k + .5) / n[s] - .5) * len * (n[s] > 1 ? .94 : 1), isEnd ? 22 : wid / 2 - 2) }
    P.cabX = cs === 'b' ? Math.max(0, Math.min(w - cab.w, cx - cab.w / 2)) : 0; P.cabZ = cab && cs !== 'b' ? Math.max(0, Math.min(d - cab.w, cz - cab.w / 2)) : 0; return P;
  }
  const where = q => `${NM[q.s]}離${q.at}`;
  function verdict(P) {
    if (P.over.length) return ['bad', `桌子${P.over.map(([a, v]) => `${a}多 ${v}`).join('、')} 公分，放不下`]; if (P.cabo) return ['bad', `餐邊櫃比牆寬，差 ${P.cabo} 公分`]; if (!P.seats) return ['warn', '還沒放椅子'];
    const no = P.sides.filter(q => q.n && q.g < BODY).sort((a, b) => a.g - b.g)[0]; if (no) return ['bad', `${where(no)}只有 ${no.g}，人坐不進去`];
    if (P.shut.length) return ['bad', '桌子兩頭都過不去，裡面的位子進不去']; const s = P.sides.filter(q => q.short).sort((a, b) => b.short - a.short);
    if (s.length) return ['warn', `坐得下 ${P.seats} 人，${where(s[0])} ${s[0].g}，離好坐的 ${SIT} 還差 ${s[0].short}`]; if (P.tight) return ['warn', `椅子寬 ${P.c.w}，一邊放 ${P.a} 張會擠，差 ${P.tight} 公分`];
    const g = P.min?.g ?? 1e4; return ['', `坐 ${P.seats} 人，${g >= PASS ? '有人坐著，後面也能走' : `椅子後面都有 ${SIT} 以上，好拉椅子`}`];
  }
  const score = P => P.over.reduce((a, x) => a + x[1] * 10, 0) + P.cabo * 10 + P.short + P.shut.length * 200 + P.tight + P.sides.filter(q => q.n && q.g < BODY).length * 100;
  /* 不好坐的時候，找只改一樣的做法 */
  function fixes(o) {
    const P = plan(o), s0 = score(P); if (!s0) return []; const L = lib().T, S = [], add = (t, p) => { const x = { mx: undefined, mz: undefined, ...p }, Q = plan({ ...o, ...x }); S.push([t, x, score(Q), Q.seats]) };
    if (P.ex) add('桌子收起來', { ex: 0, a: undefined }); if (!P.t.o) add(P.rt ? '桌子轉橫的' : '桌子轉直的', { rt: P.rt ? 0 : 1 }); for (const [k, n] of [['l', '左牆'], ['r', '右牆'], ['b', '後牆']]) if (k !== P.pos && k !== P.cs) add('桌子靠' + n, { pos: k });
    if (P.e) add('兩端不放椅子', { e: 0 }); if (P.a > 1 && P.tight) add(`一邊改 ${P.a - 1} 張`, { a: P.a - 1 }); if (P.cab) { add('餐邊櫃不放', { cab: '' }); for (const k of ['b', 'l', 'r']) if (k !== P.cs && k !== P.pos) add('餐邊櫃放' + { b: '後牆', l: '左牆', r: '右牆' }[k], { cs: k }) } if (o.mx !== undefined || o.mz !== undefined) add('桌子放回中間', {});
    const T = (P.short || P.over.length || P.shut.length) && Object.entries(L).filter(([k, x]) => k !== o.tb && x.sz[0][0] < P.len && !x.o === !P.t.o).sort((a, b) => b[1].sz[0][0] - a[1].sz[0][0]).find(([k]) => !score(plan({ ...o, tb: k, ex: 0, a: undefined, mx: undefined, mz: undefined }))); if (T) add(`換 ${T[1].n}`, { tb: T[0], ex: 0, a: undefined });
    const good = S.filter(x => !x[2]), use = good.length ? good : S.filter(x => x[2] < s0 * .6); return use.sort((a, b) => b[3] - a[3] || a[2] - b[2]).slice(0, 4).map(([t, p, v, n]) => [`${t}（坐 ${n} 人${v ? '，還是有點擠' : ''}）`, p, t]);
  }
  /* 板凳推不推得進桌下：只有官方圖有寫桌腳內距的才敢講 */
  const tuckSay = P => { if (!P.bench) return ''; const i = P.t.inner, b = P.bench.w; return !i ? `桌腳中間多寬，圖庫沒有寫，板凳 ${b} 推不推得進去要現場量` : b <= i[0] ? `桌腳中間 ${i[0]}，板凳 ${b} 推得進去` : b > i[1] ? `桌腳中間 ${i[1]}，板凳 ${b} 推不進去` : `桌腳是斜的，中間 ${i[0]}～${i[1]}，板凳 ${b} 要現場試` };
  return { SIT, WALK, SEAT, PASS, BODY, NM, lib, init, plan, verdict, score, fixes, tuckSay, where };
})();
