'use strict';
/* 參考報價：把客人挑的品項畫成一張圖。算錢一律用 price.js 的 calc／giftList／stairs，這裡只管「哪幾項要放、要不要先問」和畫圖。比 app.js 先載入。
   同類又有「確定要」又有「很喜歡」才問：i.qa＝alt 幾選一／both 一起算／ref 加購參考／skip 這次不放；i.qof＝跟哪一項比。 */
(() => {
  const TITLE = ['data:image/png;base64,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', 260.0, 70.0];
  const ink = new Image(); ink.src = TITLE[0];
  const C = { bg: '#f3eee8', card: '#fdfcfb', line: '#e5dbd0', row: '#e9e0d6', ink: '#3d2c22', sub: '#6f5b4c', mute: '#86705f', main: '#5b4334', soft: '#f8f3ed', red: '#a0522d', save: '#b3261e' };
  const AB = 'ABC', NUM = ['', '', '二', '三'];

  /* ── 要放哪幾項 ── */
  const soft = i => ['抱枕', '枕頭', '寢具', '燈飾', '居家小物'].includes(i.type);
  const kind = i => soft(i) ? '' : i.type === '沙發' ? (isSofa(i) ? '沙發' : '腳凳') : i.type || '';
  const key = i => kind(i).replace(/・.*/, '');
  function plan(v) {   // → base 一定算、opts 幾選一、refs 加購參考、ask 還沒回答的
    const G = {}; (v.tmp ? v.items : by(v, 'buy', 'love')).forEach(i => i.qg && (G[i.qg] ||= []).push(i)); const gl = Object.keys(G).sort().map(k => G[k]), grp = gl.length > 1, solo = i => !(grp && i.qg);
    const buy = by(v, 'buy').filter(solo), love = (v.tmp ? v.items : by(v, 'love')).filter(solo), o = { base: [...buy], opts: [], refs: [], ask: [], buy, love };
    const put = (i, a, of) => {
      if (a === 'both') return o.base.push(i); if (a === 'skip') return;
      if (a === 'alt' && of && !grp && (!o.opts.length || o.opts[0] === of) && o.opts.length < 3) { if (!o.opts.length) { o.opts.push(of); o.base = o.base.filter(x => x !== of) } return o.opts.push(i) }
      o.refs.push(i);
    };
    if (buy.length) {
      for (const i of love) {
        const same = key(i) ? buy.filter(b => key(b) === key(i)) : [];
        if (!same.length) { i.qa === 'both' || i.qa === 'skip' ? put(i, i.qa) : o.refs.push(i); continue }
        if (!i.qa) { o.ask.push({ i: [i], same }); continue }
        put(i, i.qa, same.find(b => b.uid === i.qof) || same[0]);
      }
    } else {
      const g = {}; love.forEach(i => (g[key(i) || i.uid] ||= []).push(i));
      for (const l of Object.values(g)) {
        if (l.length < 2) { put(l[0], ['ref', 'skip'].includes(l[0].qa) ? l[0].qa : 'both'); continue }
        if (l.some(i => !i.qa)) { o.ask.push({ i: l, same: [] }); continue }
        const alt = l.filter(i => i.qa === 'alt'), A = alt[0];
        for (const i of l) i.qa !== 'alt' ? put(i, i.qa) : alt.length < 2 ? o.base.push(i) : i !== A && put(i, 'alt', A);
        if (alt.length > 1 && !o.opts.includes(A)) o.base.push(A);
      }
      if (!grp && !o.base.length && !o.opts.length) o.base = o.refs.splice(0);
    }
    const pos = i => v.items.indexOf(i), w = i => (isSofa(i) ? 1e9 : 0) + unit(i, v.items).price;
    o.base.sort((a, b) => w(b) - w(a) || pos(a) - pos(b));
    o.sets = o.opts.length > 1 ? o.opts.map(x => [x, ...o.base]) : [[...o.opts, ...o.base]];
    if (o.opts.length < 2) { o.base = o.sets[0]; o.opts = [] }
    if (grp) { o.groups = gl; o.opts = gl.map(l => l[0]); o.sets = gl.map(l => [...l, ...o.base]) }
    return o;
  }

  /* ── 品項文字 ── */
  const FUR = /[椅櫃桌几床凳架枕墊套被燈器台碗鏡]$|茶几組$|下櫃$|沙發$/, n1 = s => (String(s).match(/\d+(?:\.\d+)?/g) || []);
  function words(i) {   // 品名拆成：標題、材質顏色、規格
    const c = cur(i); if (!c) return { t: i.name, s: [i.color, i.material].filter(x => typeof x === 'string' && x).join('・'), z: '' };
    const w = c.name.split(' '); let k = w.findIndex((x, n) => n && /^\D{0,6}\d/.test(x) && !/^\d$/.test(x) && (n === w.length - 1 || !/[凳櫃桌椅几]\d/.test(x))); if (k < 0) k = w.length;
    const z = w.slice(k).join(' '), a = w.slice(0, k); let s = ''; if (a.length > 1 && !FUR.test(a[a.length - 1])) s = a.pop();
    let t = a.join(' '); const m = z.match(/^([^\d]*(?:腳凳|單椅|單人座))\d/);
    if (['沙發', '單人椅'].includes(c.p.type)) { if (m) t += ' ' + m[1]; else if (!/沙發|椅|位|凳/.test(t)) t += optsOf(i).length || /泡芙[23]\.0/.test(c.name) || /電動/.test((c.name + c.official).replace(/非電動/g, '')) ? ' 電動沙發' : c.p.type === '沙發' ? ' 沙發' : ' 單人椅' }
    const bed = z.match(/^(單人|雙人|單人加大|單人標準|雙人加大|雙人標準|雙人特大)([\d.]+)x([\d.]+)$/), sh = c.p.type === '沙發' && z.match(/\d(右貴妃|左貴妃|右扶手|左扶手|無扶手\S*|一字型.*|右L型|左L型|轉角位)$/);
    return { t: t.replace(/收納櫃(大|小)$/, '收納櫃（$1）'), s, z: bed ? `${bed[1]} ${bed[2]}×${bed[3]}${+bed[2] < 20 ? ' 尺' : ''}` : sh ? sh[1].replace('L型', ' L 型').replace(' 左', '，左 ').replace(/(\d)右/, '$1＋右 ') : '' };
  }
  const head = s => String(s || '').split(/[（(，]/)[0].trim(), tail = c => c.name.split(' ').pop();
  function size(i) {   // → l：[[寬,180],[深,106],[高,77]]，x：躺平深、貴妃深
    const c = cur(i), type = c?.p.type || i.type, sofa = type === '沙發' && !/腳凳/.test(c?.name || i.name); let d = head(c ? c.dims : i.size); const o = { l: [], x: '' };
    const okay = s => /^(寬|長|直徑|總高|W)?\s*\d/.test(s) && !/\d\s*[^\d.x×X\s*/／cmDHd深高長寬燈罩整體-]{2}/.test(s);
    if (c && !okay(d)) {   // 這張沒寫尺寸：先找同款同尺寸別色；沙發再用同款一致的深、高，配上品名裡的寬
      const sib = c.p.items.filter(x => x.kind === '尺寸' && okay(head(x.dims))), nm = tail(c), a = type === '沙發' && sib.find(x => tail(x) === nm); d = a ? head(a.dims) : '';
      if (!d && sofa) {
        const w = n1(nm)[0], L = s => /貴妃|L型/.test(s), r = [...new Set(sib.filter(x => !/腳凳|單椅|單人/.test(x.name) && L(x.name) === L(c.name)).map(x => head(x.dims).replace(/\s|cm/g, '').split(/[x×X]/).slice(1).join(' x ')))];
        d = w ? `寬${w}${r.length === 1 && r[0] ? ' x ' + r[0] : ''}` : '';
      }
      if (!d && /x/.test(nm) && !/^\D+[\d.]+x[\d.]+$/.test(nm.replace(/^(直徑|雙人|單人)\D*(?=\d{2,})/, ''))) d = nm.replace(/^(單人|雙人)\D*/, '');
    }
    const flat = /床墊|寢具/.test(type), p = d.split(/\s*[x×X*]\s*/).filter(x => /\d/.test(x)), def = p.length === 2 ? ['寬', '長'] : flat ? ['寬', '長', '厚'] : ['寬', '深', '高'];
    p.forEach((s, k) => {
      const n = n1(s).map(Number); if (!n.length) return; let b = (s.match(/直徑|燈罩長|寬|深|長|高|厚|[WDH]/) || [])[0] || def[k] || ''; b = { W: '寬', D: '深', H: '高' }[b] || b;
      if (flat && p.length === 3) b = ['寬', '長', '厚'][k]; if (type === '床架' && b === '深') b = '長';
      if (sofa && n.length > 1) { if (b === '深') o.x = /貴妃/.test(c.name) ? `貴妃深 ${n[1]}` : /L型/.test(c.name) ? `L 型側深 ${n[1]}` : `躺平深 ${n[1]}`; return o.l.push([b, String(n[0])]) }
      o.l.push([b, n.length > 1 ? [...n].sort((x, y) => flat || soft(i) ? y - x : x - y).join(soft(i) ? '／' : '–') : String(n[0])]);
    });
    return o;
  }
  const dimT = z => z.l.map(([a, b]) => `${a} ${b}`.trim()).join(' × ');

  /* ── 商品圖：裁好的在 im 後面 q 欄，[包, x, y, 寬, 高, 記號]；記號 1 標寬、2 標高、4 情境照、8 原本就有尺寸線 ── */
  const packs = {}, load = u => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = u });
  async function photo(i, id) {
    let c = id ? S.item[id] : cur(i);
    if (c && !c.q) c = c.p.items.find(x => x.q && x.style?.join() === c.style?.join()) || c.p.items.find(x => x.q) || c;
    if (c?.q) { const [n, x, y, w, h, f] = c.q, m = await (packs[n] ||= load('img/' + S.cat.packs[n]).catch(e => { delete packs[n]; throw e })); return { m, x, y, w, h, f } }
    const u = c ? await pic(c.id, 1) : cpic(i.id); if (!u) return null;
    const m = await load(u); return { m, x: 0, y: 0, w: m.naturalWidth, h: m.naturalHeight, f: c ? 0 : 4 };
  }

  /* ── 畫圖：同一段程式跑兩次，第一次只量高度 ── */
  const W = 1080, M = 44;
  function pen(g) {
    const fam = () => `${Ink.fam()}"PingFang TC","Noto Sans TC",sans-serif`, own = () => !!Ink.fam();
    const font = (z, b) => { g.font = `${b && !own() ? 600 : 400} ${z}px ${fam()}` };
    const wide = (t, z, b) => { font(z, b); return g.measureText(t).width };
    const T = (t, x, y, z, c = C.ink, o = {}) => { font(z, o.b); g.fillStyle = c; g.textBaseline = 'alphabetic'; g.textAlign = o.a || 'left'; g.fillText(t, x, y + z * .88); g.textAlign = 'left' };
    const fit = (t, x, y, z, w, c, o = {}) => { while (z > 16 && wide(t, z, o.b) > w) z--; T(t, x, y, z, c, o); return z };
    const lines = (t, z, w, b) => { const o = []; let s = ''; for (const k of String(t).match(/[A-Za-z0-9.,$%/–-]+|\s|./gu) || []) { if (s && wide(s + k, z, b) > w && !/^[，。、）・]$/.test(k)) { o.push(s.trim()); s = '' } s += k } if (s.trim()) o.push(s.trim()); return o };
    const para = (t, x, y, z, w, c, lh = 1.5, o = {}) => { for (const l of lines(t, z, w, o.b)) { T(l, o.a === 'center' ? x + w / 2 : x, y + z * (lh - 1) / 2, z, c, o); y += z * lh } return y };
    const box = (x, y, w, h, r, f, s) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else { const q = Array.isArray(r) ? r : [r, r, r, r]; g.moveTo(x + q[0], y); g.arcTo(x + w, y, x + w, y + h, q[1]); g.arcTo(x + w, y + h, x, y + h, q[2]); g.arcTo(x, y + h, x, y, q[3]); g.arcTo(x, y, x + w, y, q[0]); g.closePath() } if (f) { g.fillStyle = f; g.fill() } if (s) { g.strokeStyle = s; g.lineWidth = 1.5; g.stroke() } };
    const rule = (x, y, w, c = C.row) => { g.fillStyle = c; g.fillRect(x, y, w, 1.5) };
    const stamp = (m, x, y, w, h, c) => { if (!m.naturalWidth) return; const t = document.createElement('canvas'); t.width = m.naturalWidth; t.height = m.naturalHeight; const q = t.getContext('2d'); q.drawImage(m, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, t.width, t.height); g.drawImage(t, x, y, w, h) };
    const ball = (l, x, y, r) => { g.beginPath(); g.arc(x + r, y + r, r, 0, 7); g.fillStyle = C.main; g.fill(); T(l, x + r, y + r - r * .62, r * 1.2, '#fff', { a: 'center' }) };
    const cross = (s, x, y, z, a) => { const w1 = wide('原價 ', z), w2 = wide(s, z), x0 = a ? x - w1 - w2 : x; T('原價 ', x0, y, z, C.mute); T(s, x0 + w1, y, z, C.mute); g.fillStyle = C.save; g.fillRect(x0 + w1 - 3, y + z * .54, w2 + 6, 2); return w1 + w2 };   // 原價寫出來再劃掉
    const none = (x, y, w, h) => T('圖片待補', x + w / 2, y + h / 2 - 14, 26, C.mute, { a: 'center' });
    const put = (p, x, y, w, h) => { g.save(); g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; g.drawImage(p.m, p.x, p.y, p.w, p.h, x, y, w, h); g.restore() };
    const cover = (p, x, y, w, h, r) => { const z = Math.max(w / p.w, h / p.h), sw = w / z, sh = h / z; g.save(); box(x, y, w, h, r); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(p.m, p.x + (p.w - sw) / 2, p.y + (p.h - sh) * .5, sw, sh, x, y, w, h); g.restore() };
    const need = (p, l) => { const f = p && !(p.f & 12) ? p.f : 0, a = l.find(([k]) => /寬|長|直徑/.test(k)), b = l.find(([k]) => k === '高'); return { a: f & 1 ? a : null, b: f & 2 ? b : null } };
    function shot(p, x, y, w, h, l, z = 24) {   // 去背商品放進框裡，正面照重新標寬、高
      if (!p) return none(x, y, w, h); const { a, b } = need(p, l), top = a ? z + 26 : 0, bt = b ? `高 ${b[1]}` : '', side = b ? wide(bt, z) + 38 : 0;
      const k = Math.min((w - side) / p.w, (h - top) / p.h, 1.6), iw = p.w * k, ih = p.h * k, ix = x + (w - iw - side) / 2, iy = y + top + (h - top - ih) / 2; put(p, ix, iy, iw, ih); g.fillStyle = C.mute;
      if (a) { const ly = iy - 12; g.fillRect(ix, ly, iw, 1.5); g.fillRect(ix, ly - 5, 1.5, 11); g.fillRect(ix + iw - 1.5, ly - 5, 1.5, 11); T(`${a[0]} ${a[1]}`, ix + iw / 2, ly - z - 12, z, C.ink, { a: 'center' }) }
      g.fillStyle = C.mute; if (b) { const lx = ix + iw + 14; g.fillRect(lx, iy, 1.5, ih); g.fillRect(lx - 5, iy, 11, 1.5); g.fillRect(lx - 5, iy + ih - 1.5, 11, 1.5); T(bt, lx + 16, iy + ih / 2 - z / 2, z) }
    }
    return { T, fit, cross, para, lines, box, rule, stamp, ball, shot, cover, wide, none };
  }
  const isoft = p => p && p.f & 4;

  function info(r, all) {   // 一件的文字
    const i = r.i, w = words(i), z = size(i), q = r.q, x = dimT(z), same = all?.length > 1 && all.every(o => words(o.i).t === w.t);
    const tag = /買 1 送 1/.test(r.tag) ? '買 1 送 1' : /自己填/.test(r.tag) ? '' : r.tag;
    const pay = r.price * q, wasN = r.list * q, sv = wasN - pay, note = sv > 0 ? [tag || '優惠價', `省 ${$$$(sv)}`].join('・') : tag;
    return { t: w.t + (q > 1 ? ` ×${q}` : ''), s: [w.s, w.z].filter(Boolean).join('・'), o: i.opt || '', d: x, x: z.x, l: z.l, p: $$$(pay), wasN, was: sv > 0 ? $$$(wasN) : '', tag, ex: [note, q > 1 && `一件 ${$$$(r.price)}`].filter(Boolean).join('・'), name: same ? w.s || i.opt || x : w.t };
  }
  function paint(v, P, who, part, H) {   // part：0 全部、1 只有品項、2 只有金額；H 有給就真的畫，沒有就量高度
    const cv = document.createElement('canvas'); cv.width = H ? W : 8; cv.height = H || 8; const g = cv.getContext('2d'), k = pen(g); g.fillStyle = C.bg; g.fillRect(0, 0, W, H || 8);
    const { T, fit, cross, para, box, rule, ball, shot, cover, wide } = k, IN = W - M * 2, own = !!Ink.fam(); let y = 56;
    /* 抬頭 */
    if (own) T('參考報價', M, y, 60); else k.stamp(ink, M, y - 4, TITLE[1], TITLE[2], C.ink);
    const d = new Date(); T(`${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}　單位 cm`, M, y + 82, 25, C.mute);
    if (who.trim()) {
      let l = Ink.chars(who.trim().replace(/\s+/g, ' ')), z = 38; const len = () => wide(l.join(''), z) + (l.length - 1) * 3; while (len() > 460 && z > 26) z--; if (len() > 460) { while (len() > 440) l.pop(); l.push('…') }
      const [, sw, sh] = Ink.INK.sub, w = Math.max(len(), sw) + 56, x = W - M - w; box(x, y - 2, w, 108, 12, '', 'rgba(66,46,33,.32)'); k.stamp(Ink.inks.sub, x + (w - sw) / 2, y + 12, sw, sh, C.mute);
      let cx = x + (w - len()) / 2; for (const c of l) { T(c, cx, y + 50, z); cx += wide(c, z) + 3 }
    }
    y += 142; const h2 = (t, s) => { T(t, M + 6, y, 29, C.ink, { b: 1 }); if (s) fit(s, M + 6 + wide(t, 29, 1) + 14, y + 5, 23, IN - wide(t, 29, 1) - 30, C.mute); y += 46 };
    const cols = P.sets.map(l => calc(v, l)), C0 = cols[0], worthOf = l => l.reduce((a, x) => a + (x.x && S.byName[x.x] ? unit({ id: S.byName[x.x].id, name: x.x, type: S.byName[x.x].p.type }, []).list * x.q : x.k === 'b' ? unit(P.sets.flatMap(s => giftOf(s, 'b'))[0], []).list * x.q : 0), 0),
      full = P.sets.map((l, m) => { const s = shipping(v, l, 0, false); return cols[m].ask.length || s.ask.length ? cols[m].ship : Math.max(s.fee, cols[m].ship) }),   // 沒有免運優惠時的運費（公司運費表）
      row = (i, l) => ({ i, q: i.qty || 1, ...unit(i, l) }), ab = P.opts.length > 1, abT = P.opts.map((_, n) => AB[n]).join('、');
    /* 大的一列：左圖右字 */
    const wideRow = (x, w0, tag, all, small) => {
      const f = info(x, all), p = P.pics.get(x.i), tx = M + 28 + w0 + 30, tw = W - M - 30 - tx, ph = isoft(p);
      const write = (yy) => {
        if (tag) { ball(tag, tx, yy, 22); yy += 54 }
        yy = para(f.t, tx, yy, 34, tw, C.ink, 1.35, { b: 1 }) + 6; for (const s of [f.s, f.o, f.d, f.x]) if (s) yy = para(s, tx, yy, 25, tw, C.sub, 1.52);
        yy += 12; if (f.was) { cross(f.was, tx, yy, 27); yy += 38 } T(f.p, tx, yy, 42, f.was ? C.save : C.ink, { b: 1 }); yy += 48; if (f.ex) yy = para(f.ex, tx, yy + 2, 24, tw, f.was ? C.save : C.red, 1.45); return yy;
      };
      const y0 = y; g.save(); g.globalAlpha = 0; const th = write(0); g.restore();
      const ar = p ? p.h / p.w : .5, ih = Math.max(small ? 200 : 236, Math.min(small ? 300 : 380, ph ? w0 * .62 : w0 * ar + 52)), h = Math.max(th, ih) + 56;
      if (ph) cover(p, M + 28, y0 + 28, w0, h - 56, 16); else shot(p, M + 28, y0 + (h - ih) / 2, w0, ih, f.l, small ? 24 : 26);
      write(y0 + (h - th) / 2); return h;
    };
    /* 卡片底色要先鋪，高度用上一次量到的 */
    const card = fn => { const y0 = y, h = CARD.get(fn.k) || 0; if (h) box(M, y0, IN, h, 26, C.card, C.line); fn(); const real = y - y0; if (!H) CARD.set(fn.k, real) };
    const CARD = P.h ||= new Map(); let kn = 0; const inCard = fn => { fn.k = `${part}-${kn++}`; card(fn); y += 18 };
    if (part !== 2) {
      const rows = P.base.map(i => row(i, P.sets[0]));
      if (ab) {
        const O = P.opts.map((i, n) => row(i, P.sets[n])), W0 = O.map(r => words(r.i)), D = O.map(r => dimT(size(r.i))), sameT = new Set(W0.map(x => x.t)).size === 1 && new Set(D).size === 1 && D[0], mat = new Set(W0.map(x => x.s)).size > 1;
        h2(`${key(P.opts[0]) || ''}${NUM[O.length]}選一`, P.groups ? (rows.length ? '其他家具都一樣，只差這一組' : '') : sameT && mat ? `${O.length === 2 ? '兩' : '三'}款大小一樣，差在材質和顏色` : '');
        const cn = P.groups ? Math.min(4, Math.max(...P.groups.map(l => l.length))) : 1, ch = [0, 0, 280, 220, 180][cn];
        inCard(() => cn > 1 ? P.groups.forEach((l, n) => {   // 一組比一組：一列最多四件，件數少就放大
          const R = l.map(i => row(i, P.sets[n])), q = R.reduce((a, r) => a + r.q, 0), gw = (IN - 56 - (cn - 1) * 16) / cn; if (n) rule(M, y, IN);
          ball(AB[n], M + 28, y + 26, 22); T(q + (/椅/.test(l[0].type) ? ' 張' : ' 件'), M + 86, y + 32, 30, C.ink, { b: 1 });
          const gp = R.reduce((a, r) => a + r.price * r.q, 0), go = R.reduce((a, r) => a + info(r).wasN, 0); T($$$(gp), W - M - 28, y + 26, 38, go > gp ? C.save : C.ink, { a: 'right', b: 1 }); if (go > gp) cross($$$(go), W - M - 46 - wide($$$(gp), 38, 1), y + 35, 25, 1); y += 92;
          for (let a = 0; a < R.length; a += cn) {
            let end = y; R.slice(a, a + cn).forEach((r, m) => {
              const x = M + 28 + m * (gw + 16), f = info(r), p = P.pics.get(r.i); if (isoft(p)) cover(p, x, y, gw, ch, 14); else shot(p, x + 8, y, gw - 16, ch, []);
              let t = para(f.t, x, y + ch + 12, 24, gw, C.ink, 1.35, { b: 1 }); const s = [f.s, f.o].filter(Boolean).join('・'); if (s) t = para(s, x, t + 2, 21, gw, C.sub, 1.4); if (f.d) { fit(f.l.length === 3 ? f.l.map(z => z[1]).join(' × ') : f.d, x, t + 4, 21, gw, C.sub); t += 30 }
              if (f.was) { cross(f.was, x, t + 8, 20); t += 28 } T(f.p, x, t + 8, 28, f.was ? C.save : C.ink, { b: 1 }); t += 44; if (f.was) { fit(f.ex, x, t + 2, 20, gw, C.save); t += 28 } end = Math.max(end, t);
            }); y = end + 26;
          }
        }) : O.forEach((r, n) => { if (n) rule(M, y, IN); y += wideRow(r, 540, AB[n], O) }));
        if (rows.length) { y += 16; h2('一起搭配', `${abT} 都有算進去`) }
      } else { h2('您挑的家具', `共 ${rows.reduce((a, r) => a + r.q, 0)} 件`); if (rows.length) inCard(() => { y += wideRow(rows.shift(), 540) }) }
      const last = rows.length % 2 ? rows.pop() : null, cw = (IN - 18) / 2;
      for (let n = 0; n < rows.length; n += 2) {
        const pair = rows.slice(n, n + 2), F = pair.map(r => info(r)), body = (f, x, yy) => { const tw = cw - 52; yy = para(f.t, x, yy, 30, tw, C.ink, 1.35, { b: 1 }) + 3; for (const s of [[f.s, f.o].filter(Boolean).join('・'), f.d, f.x]) if (s) yy = para(s, x, yy, 24, tw, C.sub, 1.5); yy += 10; if (f.was) { cross(f.was, x, yy, 25); yy += 36 } T(f.p, x, yy, 38, f.was ? C.save : C.ink, { b: 1 }); if (f.ex) fit(f.ex, x + wide(f.p, 38, 1) + 14, yy + 13, 22, tw - wide(f.p, 38, 1) - 14, f.was ? C.save : C.red); return yy + 44 };
        g.save(); g.globalAlpha = 0; const bh = Math.max(...F.map(f => body(f, 0, 0))); g.restore(); const h = 26 + 268 + 18 + bh + 22;
        pair.forEach((r, m) => { const x = M + m * (cw + 18), p = P.pics.get(r.i); box(x, y, cw, h, 26, C.card, C.line); if (isoft(p)) cover(p, x + .75, y + .75, cw - 1.5, 292, [25, 25, 0, 0]); else shot(p, x + 26, y + 26, cw - 52, 268, F[m].l); body(F[m], x + 28, y + 26 + 268 + 18) }); y += h + 18;
      }
      if (last) inCard(() => { y += wideRow(last, 440, '', null, 1) });
      if (P.refs.length) {
        y += 16; h2('也可以一起帶', '這區沒有算進合計'); inCard(() => P.refs.forEach((i, n) => {
          const cs = P.sets.map(l => calc(v, [...l, i])), more = cs.map((c, m) => c.total - cols[m].total), sh = cs.map((c, m) => c.ask.length || cols[m].ask.length ? 0 : c.ship - cols[m].ship), r = row(i, [...P.sets[0], i]), f = info(r), p = P.pics.get(i); if (n) rule(M, y, IN);
          if (isoft(p)) cover(p, M + 24, y + 20, 190, 126, 14); else if (p) { const z = Math.min(190 / p.w, 126 / p.h); g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(p.m, p.x, p.y, p.w, p.h, M + 24 + (190 - p.w * z) / 2, y + 20 + (126 - p.h * z) / 2, p.w * z, p.h * z); g.restore() } else k.none(M + 24, y + 20, 190, 126);
          const eq = new Set(more).size === 1, txt = r.miss ? '價格另外問' : `再加 ${eq ? $$$(more[0]) : more.map((m, a) => `${AB[a]} ${$$$(m)}`).join('、')}`, pz = eq ? 34 : 25, R = W - M - 30, sv = more.map((m, a) => f.wasN - m + Math.max(0, sh[a])), cut = !r.miss && sv.every(s => s > 0), ms = Math.min(...sv),   // 省的錢：原價減掉實際多付的；運費另外寫明
            inc = [cs[0].off > cols[0].off && '滿額折扣', sh[0] < 0 && '免運'].filter(Boolean).join('、'), nt = r.miss ? '' : [f.tag, cut && `省 ${$$$(ms)}${new Set(sv).size > 1 ? ' 起' : ''}`, cut && eq && inc && `含${inc}`, sh[0] > 0 && new Set(sh).size === 1 && `含運費 ${$$$(sh[0])}`].filter(Boolean).join('・'),
            pw = Math.max(wide(txt, pz, 1), nt ? wide(nt, 22) : 0, cut ? wide('原價 ' + $$$(f.wasN), 24) : 0), py = y + 83 - pz / 2 - (nt ? cut ? 1 : 15 : 0);
          if (cut) cross($$$(f.wasN), R, y + 27, 24, 1); T(txt, R, py, pz, cut ? C.save : C.ink, { a: 'right', b: 1 }); if (nt) T(nt, R, py + pz + 11, 22, cut ? C.save : f.tag ? C.red : C.sub, { a: 'right' });
          const tw = IN - 238 - 60 - pw; fit(f.t, M + 238, y + 26, 28, tw, C.ink, { b: 1 }); fit([f.s, f.o].filter(Boolean).join('・'), M + 238, y + 66, 23, tw, C.sub); fit(f.d, M + 238, y + 100, 23, tw, C.sub); y += 166;
        }));
      }
    }
    if (part !== 1) {
      const G = P.sets.map(l => giftList(v, l)), sig = G.map(l => l.map(x => x.t + x.q).join()), gs = G[0];
      if (gs.length) {
        if (part !== 2) y += 16; const worth = worthOf(gs);
        h2('送給您的', new Set(sig).size > 1 ? '先列 A 的贈品' : worth ? `價值 ${$$$(worth)}，這次免費送` : '');
        inCard(() => { const cn = Math.min(gs.length, 3), cw = IN / cn, y0 = y, hs = [];
          gs.forEach((x, n) => { const c = n % 3, r = n / 3 | 0, yy = y0 + hs.slice(0, r).reduce((a, b) => a + b, 0), gx = M + c * cw, p = P.gpics[x.x]; if (c) { g.fillStyle = C.row; g.fillRect(gx, yy, 1.5, (P.gh || [])[r] || 0) } else if (r) rule(M, yy, IN);
            const pw = Math.min(cw - 44, 290), px = gx + (cw - pw) / 2; if (isoft(p)) cover(p, px, yy + 24, pw, 150, 14); else if (p) { const z = Math.min(pw / p.w, 150 / p.h); g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(p.m, p.x, p.y, p.w, p.h, gx + (cw - p.w * z) / 2, yy + 24 + (150 - p.h * z) / 2, p.w * z, p.h * z); g.restore() }
            const name = x.x ? words({ id: S.byName[x.x]?.id, name: x.x }) : { t: x.t.replace(/（.*/, ''), s: '款式可以挑' }; let t = para(`${name.t} ×${x.q}`, gx + 14, yy + 188, 26, cw - 28, C.ink, 1.35, { a: 'center', b: 1 }); if (name.s) t = para(name.s, gx + 14, t + 2, 22, cw - 28, C.sub, 1.4, { a: 'center' }); t = para(giftKinds().find(q => q.k === x.k)?.why || '', gx + 14, t, 22, cw - 28, C.sub, 1.4, { a: 'center' }); const one = worthOf([x]); if (one) t = para(`價值 ${$$$(one)}`, gx + 14, t + 2, 24, cw - 28, C.save, 1.4, { a: 'center', b: 1 }); hs[r] = Math.max(hs[r] || 0, t - yy + 24);
          }); P.gh = hs; y = y0 + hs.reduce((a, b) => a + b, 0) });
      }
      y += 16; h2('總共多少');
      inCard(() => {
        const n = cols.length, lw = n > 1 ? 270 : 640, cw = (IN - 68 - lw) / n, cx = m => W - M - 34 - (n - 1 - m) * cw; y += n > 1 ? 20 : 14;
        if (n > 1) { P.opts.forEach((i, m) => { const f = info(row(i, P.sets[m]), P.opts.map(x => ({ i: x }))); const dup = P.opts.map((x, k) => info(row(x, P.sets[k]), P.opts.map(q => ({ i: q }))).name); if (dup.filter(x => x === f.name).length > 1) f.name = (new Set(P.opts.map(x => words(x).s)).size > 1 ? words(i).s : i.opt) || f.name; if (P.groups) f.name = key(i) + ' ' + $$$(P.groups[m].reduce((a, x) => a + unit(x, P.sets[m]).price * (x.qty || 1), 0)); let z = 26; while (z > 18 && wide(f.name, z) > cw - 70) z--; let t = f.name; while (wide(t, z) > cw - 70 && t.length > 2) t = t.slice(0, -1); const tw = wide(t, z); T(t, cx(m), y + 8, z, C.sub, { a: 'right' }); ball(AB[m], cx(m) - tw - 50, y, 20) }); y += 54 }
        const line = (t, f, note, c) => { T(t, M + 34, y + 13, 28, C.sub); if (note) fit(note, M + 46 + wide(t, 28), y + 18, 22, lw - wide(t, 28) - 10, C.sub); cols.forEach((x, m) => fit(f(x), cx(m), y + 13, 28, cw - 14, c || C.ink, { a: 'right', b: !!c })); y += 57 };
        line('原價合計', c => $$$(c.list)); if (cols.some(c => c.cut > 0)) line('優惠價和加購價', c => c.cut > 0 ? '−' + $$$(c.cut) : '—', '', C.save);
        const how = [...new Set(cols.filter(c => c.off).map(c => c.how))], ht = s => s.replace(/ (\d[\d.]*) 折$/, ' 萬打 $1 折').replace('萬 萬', '萬'), out = [...new Set(C0.rows.filter(r => !r.fold).map(r => ['枕頭', '抱枕', '寢具', '燈飾', '居家小物'].includes(r.i.type) ? r.i.type : words(r.i).t))];
        if (how.length) line(how.length > 1 ? '滿額折扣' : ht(how[0]), c => c.off ? '−' + $$$(c.off) : '—', n < 2 && out.length ? (out.length < 3 ? out.join('、') : '部分品項') + '不參加' : '', C.save);
        T('運費', M + 34, y + 13, 28, C.sub); cols.forEach((c, m) => {   // 有省到就把原本的運費劃掉
          if (c.ask.length) return T('另外確認', cx(m), y + 13, 28, C.ink, { a: 'right' }); const o = full[m] > c.ship, t = c.ship ? $$$(c.ship) : o ? '免運優惠' : '免運', z = n > 2 ? 24 : 28; T(t, cx(m), y + 13, z, o ? C.save : C.ink, { a: 'right', b: o });
          if (o) { const s = $$$(full[m]), r = cx(m) - wide(t, z, 1) - 14, sz = z - 3; T(s, r, y + 15, sz, C.mute, { a: 'right' }); g.fillStyle = C.save; g.fillRect(r - wide(s, sz) - 3, y + 15 + sz * .54, wide(s, sz) + 6, 2) } }); y += 67; rule(M, y, IN, '#e2d7cb');
        T('合計', M + 34, y + 36, 31, C.ink, { b: 1 }); if (cols.some(c => c.ask.length)) T('還沒加運費', M + 110, y + 42, 22, C.sub); cols.forEach((c, m) => fit($$$(c.total), cx(m), y + 25, n > 2 ? 40 : 46, cw - 14, C.ink, { a: 'right', b: 1 })); y += 98;
        const mv = moveInfo(v, P.sets, AB); P.floor = mv?.neu; P.moved = mv?.old;
        if (mv) {   // 搬運費用：小灰字，不搶合計；一件一段，不從中間斷行
          rule(M + 34, y, IN - 68, C.row); y += 16; const put = s => { T(s.replace(/[│、]$/, ''), M + 34, y, 21, C.mute); y += 32 }; put(MOVE_T);
          let s = ''; for (const k of mv.toks) { if (s && wide(s + k, 21) > IN - 68) { put(s); s = '' } s += k } put(s); y = para(mv.tail, M + 34, y - 4, 21, IN - 68, C.mute, 1.5) + 22;
        }
      });
      /* 差多少免運：單邊換雙邊、A 和 B、再選多少，挑一種寫 */
      const tips = cols.map((c, m) => toFree(v, P.sets[m], c)), up = !ab && tips[0]?.up;
      const lo = ab ? cols.reduce((a, c, m) => tips[m] && (a < 0 || c.total < cols[a].total) ? m : a, -1) : -1, hi = lo < 0 ? -1 : cols.reduce((a, c, m) => c.net >= FREE() && !c.own && !c.ask.length && !c.miss.length && (a < 0 || c.total < cols[a].total) ? m : a, -1), df = hi < 0 ? null : lossOf(cols[lo], cols[hi]);
      const say = (big, amt, small) => { let z = 34; while (z > 24 && wide(big, z, 1) + wide(amt, z + 8, 1) + 8 > IN - 68) z--; T(big, M + 34, y + 30, z, C.ink, { b: 1 }); if (amt) T(amt, M + 42 + wide(big, z, 1), y + 24, z + 8, C.save, { b: 1 }); y = para(small, M + 34, y + 78, 25, IN - 68, C.sub, 1.5) + 24 };
      if (up) {
        const a = C0, b = up.c, d = up.d, lw = 300, cw = (IN - 68 - lw) / 2, x1 = W - M - 34 - cw, x2 = W - M - 34; y += 16; h2(b.ship ? '差一點運費更省' : '差一點就免運', '');
        inCard(() => {
          say('換成雙邊電動，實際只多', $$$(d.pay), `定價差 ${$$$(d.list)}，但是${lossText(d, '單邊')}。`);
          const R = [['', '單邊電動', '雙邊電動'], ['原價合計', $$$(a.list), $$$(b.list)], (a.cut > 0 || b.cut > 0) && ['優惠價和加購價', '−' + $$$(a.cut), '−' + $$$(b.cut), 1], (a.off || b.off) && ['滿額折扣', a.off ? '−' + $$$(a.off) : '—', '−' + $$$(b.off), 1], ['運費', $$$(a.ship), b.ship ? $$$(b.ship) : '免運', 1], ['實際付', $$$(a.total), $$$(b.total), 2]].filter(Boolean);
          box(x1 + 24, y - 8, cw - 10, R.length * 50 + 24, 18, '#fbeeea'); R.forEach(([t, p, q, k], n) => { const yy = y + 4 + n * 50, z = k === 2 ? 32 : 27; if (k === 2) rule(M + 34, yy - 1, IN - 68, '#e2d7cb'); T(t, M + 34, yy + 10, k === 2 ? 28 : 26, k === 2 ? C.ink : C.sub, { b: k === 2 }); T(p, x1 - 12, yy + 10, z, n ? C.ink : C.sub, { a: 'right', b: k === 2 }); T(q, x2 - 12, yy + 10, z, k ? C.save : C.ink, { a: 'right', b: !n || !!k }) });
          y += R.length * 50 + 34; if (tips[0].near) { y = para(`或是${freeText(tips[0])}。`, M + 34, y, 23, IN - 68, C.sub, 1.5) } y += 22;
        });
      } else if (df && df.list > df.pay && df.ship > 0) {
        y += 16; h2(cols[hi].ship ? '差一點運費更省' : '差一點就免運', ''); const A = AB[lo], B = AB[hi];
        inCard(() => say(df.pay > 0 ? `${B} 跟 ${A} 比，實際只多` : df.pay ? `${B} 跟 ${A} 比，實際還少付` : `${A}、${B} 實際付的一樣多`, df.pay ? $$$(Math.abs(df.pay)) : '', `原價差 ${$$$(df.list)}，但是${lossText(df, ` ${A} `)}。`));
      } else if (!ab && tips[0]) {
        const o = tips[0]; y += 16; h2(o.near ? (o.to ? '差一點運費更省' : '差一點就免運') : `滿 ${$$$(FREE())} ${o.to ? '運費更省' : '免運'}`, '');
        inCard(() => o.near ? say(`再選 ${$$$(o.gap)} 的家具，${o.pay ? '實際只多付' : '運費就少'}`, $$$(o.pay || o.save), `${o.off ? `滿額多折 ${$$$(o.off)}，` : ''}${o.pay ? `運費 ${$$$(o.save)} 也免了` : `商品折扣後滿 ${$$$(FREE())} 就有優惠運費`}。以參加滿額折扣的家具計算。`)
          : say('運費可以省', $$$(o.save), `商品折扣後滿 ${$$$(FREE())} 就${o.to ? '有優惠運費' : '免運'}，現在是 ${$$$(C0.net)}。其他家具可以一起選。`));
      } else if (ab && tips.every(Boolean)) {
        y += 16; h2(`滿 ${$$$(FREE())} ${tips[0].to ? '運費更省' : '免運'}`, '');
        inCard(() => say('運費可以省', [...new Set(tips.map(o => $$$(o.save)))].join('、'), `商品折扣後滿 ${$$$(FREE())} 就${tips[0].to ? '有優惠運費' : '免運'}：${tips.map((o, m) => `${AB[m]} 再選 ${$$$(o.gap)}`).join('、')} 的家具就到了。`));
      }
      /* 省多少、檔期到哪天 */
      const save = P.sets.map((l, m) => { const c0 = cols[m], a = Math.max(0, c0.cut), f = c0.off, b = c0.ask.length ? 0 : full[m] - c0.ship, c = worthOf(G[m]); return { a, f, b, c, how: c0.how, t: a + f + b + c } }), end = promo()?.show, ed = end >= D.today() && String(end).match(/(\d{1,2})[-/](\d{1,2})$/);
      if (save.some(s => s.t > 0)) {
        const rw = ed ? 436 : 0, lw = IN - 60 - rw, bits = (s, w) => [s.a && `優惠價和加購價 ${$$$(s.a)}`, s.f && `${s.how} ${$$$(s.f)}`, s.b && `運費 ${$$$(s.b)}`, s.c && `贈品 ${$$$(s.c)}`].filter(Boolean).reduce((o, t) => { const e = o.length - 1; if (o.length && wide(o[e] + '＋' + t, 22) <= w) o[e] += '＋' + t; else { if (o.length) o[e] += '＋'; o.push(t) } return o }, []);
        const B = save.map(s => bits(s, ab ? lw - 66 : lw)), hs = B.map(l => 82 + (l.length - 1) * 31), h = ab ? 74 + hs.reduce((a, x) => a + x, 0) + 14 : 104 + hs[0]; box(M, y, IN, h, 26, '#fbeeea', '#e3b9ae'); T('這次總共幫您省', M + 34, y + 26, 27, C.save, { b: 1 });
        if (ab) save.forEach((s, m) => { const yy = y + 72 + hs.slice(0, m).reduce((a, x) => a + x, 0); ball(AB[m], M + 34, yy + 3, 20); T($$$(s.t), M + 88, yy, 40, C.save, { b: 1 }); B[m].forEach((t, n) => fit(t, M + 88, yy + 46 + n * 31, 22, lw - 66, C.sub)) });
        else { T($$$(save[0].t), M + 34, y + 68, 54, C.save, { b: 1 }); B[0].forEach((t, n) => fit(t, M + 34, y + 136 + n * 31, 22, lw, C.sub)) }
        if (ed) { const x = W - M - rw; g.fillStyle = '#e3b9ae'; g.fillRect(x, y + 28, 1.5, h - 56); const cy = y + h / 2; fit(`本檔期活動到 ${+ed[1]} 月 ${+ed[2]} 日`, x + 28, cy - 68, 27, rw - 56, C.save, { b: 1 });
          ['確認款式尺寸沒問題，', '可以再Line聯繫為您查看貨況，', '線上開立訂單付款，免跑門市唷🥰'].forEach((t, k) => fit(t, x + 28, cy - 24 + k * 33, 22, rw - 56, C.sub)) }
        y += h + 18;
      }
      y += 14; T('這份是參考報價，還不是正式訂單', M + 6, y, 26, C.ink, { b: 1 }); y += 44;
      const also = [!P.floor && v.lift !== 'yes' && '樓層費', !P.moved && v.old !== 'no' && '舊家具搬運'].filter(Boolean).join('、');
      for (const t of ['價格和活動以下單當天的檔期、系統結帳金額為準。', '沒有保留庫存，貨況和交期會在下單前再幫您確認。', [!v.city && '運費以一般地區計算', also && `${also}另計`].filter(Boolean).join('；') + '。', '尺寸為人工丈量，約有 3% 誤差，顏色以門市實品為準。']) if (t.length > 1) y = para('・' + t, M + 6, y, 23, IN - 12, C.sub, 1.75);
    } else { y += 8; T('金額、贈品和說明在下一張', M + 6, y, 24, C.sub); y += 34 }
    /* 頁尾 */
    y += 30; rule(M + 6, y, IN - 12, '#ddd0c3'); y += 26; g.fillStyle = C.mute; g.fillRect(M + 6, y + 3, 2, 26); Ink.drawSign(g, M + 21, y + 3, C.sub, 24); T('MR. LIVING 居家先生', W - M - 6, y + 3, 24, C.sub, { a: 'right' }); y += 34 + 44;
    return H ? cv.toDataURL('image/jpeg', .93) : Math.ceil(y);
  }
  async function draw(v, who, only) {   // → 一張或兩張圖
    const P = plan(v), ids = [...new Set([...P.base, ...(P.groups ? P.groups.flat() : P.opts), ...P.refs])]; P.pics = new Map(); P.gpics = {}; P.bad = 0;
    const gn = [...new Set(P.sets.flatMap(l => giftList(v, l)).map(x => x.x).filter(x => S.byName[x]))];
    await Promise.all([...ids.map(i => photo(i).catch(() => (P.bad++, null)).then(p => P.pics.set(i, p))), ...gn.map(x => photo(0, S.byName[x].id).catch(() => null).then(p => P.gpics[x] = p)), Ink.oldFont(), ink.decode?.().catch(() => { }), ...Object.values(Ink.inks).map(m => m.decode?.().catch(() => { }))]);
    const parts = only ? [only] : ids.length > 8 ? [1, 2] : [0];
    return { P, imgs: parts.map(p => { paint(v, P, who, p); return paint(v, P, who, p, paint(v, P, who, p)) }) };
  }

  /* ── 詢問：同類有重複才問，答案記在品項上 ── */
  const short = i => { const w = words(i); return [w.t, w.s, w.z].filter(Boolean).join(' ') };
  const mini = i => { const t = cur(i) ? src(i.id) : cpic(i.id) ? src(i.id) : ''; return t ? `<img ${t} alt="">` : '' };
  function ask(v, A, done) {
    const set = (l, a, of) => { l.forEach(i => { i.qa = a; if (of) i.qof = of; else delete i.qof }); touch(v) };
    const many = !A.same.length, l = A.i, i = l[0], P = plan(v), one = key(i), busy = P.opts.length && !(A.same.includes(P.opts[0])) ? key(P.opts[0]) : '', full = P.opts.length >= 3;
    let of = P.opts.length && !busy ? P.opts[0] : A.same[0], pick = busy || full ? (many ? 'both' : 'ref') : 'alt';
    const base = P.groups ? P.sets[0] : [...P.base, ...P.opts.slice(0, 1)], tot = x => { const c = calc(v, x); return c.miss.some(r => l.includes(r.i)) ? '價格待填' : $$$(c.total) };
    const grpRow = !P.groups && kin(v, one).length > 2 ? [['grp', '分組比 A、B', '例如四張比另外四張，一組一個總價', '']] : [];
    const rows = () => [...(many ? [['alt', l.length > 3 ? '前三款比價' : `${NUM[l.length]}選一`, busy ? `一張圖只能比一種，${busy}已經在比` : '圖上分開列價格，讓客人挑', busy ? '' : l.slice(0, 3).map((x, n) => `<small>${AB[n]}</small>${tot([...base, x])}`).join('')], ['both', l.length === 2 ? '兩個都要' : '全部都要', '一起算進合計', tot([...base, ...l])]]
      : [['alt', P.opts.length === 2 && !busy ? '三選一' : '二選一', busy ? `一張圖只能比一種，${busy}已經在比` : full ? '最多一次比三款' : `跟「${esc(short(of))}」比較，圖上分開列價格`, busy || full ? '' : `<small>${P.opts.length ? '原本' : 'A'}</small>${tot(base)}<small>${AB[Math.max(1, P.opts.length)]}</small>${tot([...base.filter(x => x !== of), i])}`], ['both', '都要', '一起算進合計', tot([...base, i])], ['ref', '加購參考', '放在圖的下面，寫「再加多少」，不算進合計', unit(i, [...base, i]).miss ? '價格待填' : `<small>多</small>${$$$(calc(v, [...base, i]).total - calc(v, base).total)}`], ['skip', '這次先不放', '圖上不會出現', '']]), ...grpRow];
    let ok = false;
    sheet(many ? `這 ${l.length} 項${one}，客人是想？` : `這項很喜歡的${one}，客人是想？`, '<div data-q></div>', '<button class="btn main grow" data-ok>看報價圖</button>', s => {
      const show = () => $('[data-q]', s).innerHTML = `<p class="hint" style="margin:-4px 0 12px">${many ? '都標了很喜歡，所以先問你一次。' : `「確定要」裡已經有${one}了，所以先問你一次。`}</p><div class="qw">${l.slice(0, 4).map(x => `<div>${mini(x)}<span><b>${esc(short(x))}</b><small>${esc([x.opt, unit(x, v.items).price && $$$(unit(x, v.items).price)].filter(Boolean).join('　'))}</small></span></div>`).join('')}</div>${A.same.length > 1 && !P.opts.length ? `<p class="hint">要跟哪一項比？</p><div class="sets">${A.same.map(b => `<button class="chip ${b === of ? 'on' : ''}" data-of="${b.uid}">${esc(short(b))}</button>`).join('')}</div>` : ''}${rows().map(([a, t, d, m]) => `<button class="qo${a === pick ? ' on' : ''}" data-a="${a}" aria-pressed="${a === pick}" ${a === 'alt' && (busy || full) ? 'disabled' : ''}><span><b>${t}</b><small>${d}</small></span><em>${m}</em></button>`).join('')}`;
      show(); s.addEventListener('click', e => {
        const a = e.target.closest('[data-a]'), o = e.target.closest('[data-of]'); if (a) { pick = a.dataset.a; show() } if (o) { of = A.same.find(b => b.uid === o.dataset.of); show() }
        if (e.target.closest('[data-ok]')) { if (pick === 'grp') return void close().then(() => group(v, one, done)); if (many) { set(l, pick); if (pick === 'alt') l.slice(3).forEach(x => x.qa = 'skip') } else set(l, pick, pick === 'alt' ? of.uid : ''); ok = true; close().then(done) }
      });
    });
  }

  /* ── 一組比一組：例如四張餐椅比另外四張。i.qg＝A／B／C ── */
  const kin = (v, k) => (v.tmp ? v.items : by(v, 'buy', 'love')).filter(i => key(i) === k);
  const kins = v => [...new Set((v.tmp ? v.items : by(v, 'buy', 'love')).map(key))].filter(k => k && kin(v, k).length > 2);
  function group(v, k, done) {
    const l = kin(v, k), half = Math.ceil(l.length / 2), mix = !v.tmp && l.some(i => i.mark === 'buy') && l.some(i => i.mark === 'love'), had = l.some(i => i.qg);
    const to = new Map(l.map((i, n) => [i, had ? i.qg || '' : (mix ? i.mark === 'buy' : n < half) ? 'A' : 'B'])), rest = i => i.mark === 'buy' ? '都要' : '不放';
    sheet(`${k}分組比較`, '<div data-q></div>', '<button class="btn main grow" data-ok>看報價圖</button>', s => {
      const show = () => {
        const g = [...'ABC'].map(a => [a, l.filter(i => to.get(i) === a)]).filter(x => x[1].length);
        $('[data-q]', s).innerHTML = `<p class="hint" style="margin:-4px 0 12px">每一組放在一起算總價，客人看圖選一組。</p><div class="qg">${l.map(i => `<div>${mini(i)}<span><b>${esc(short(i))}</b><span class="seg">${['A', 'B', 'C', ''].map(a => `<button data-g="${a}" data-u="${i.uid}" class="${to.get(i) === a ? 'on' : ''}" aria-pressed="${to.get(i) === a}">${a || rest(i)}</button>`).join('')}</span></span></div>`).join('')}</div><p class="hint">${g.map(([a, x]) => `${a} 組 ${x.reduce((n, i) => n + (i.qty || 1), 0)} 件 ${$$$(x.reduce((n, i) => n + unit(i, v.items).price * (i.qty || 1), 0))}`).join('　')}</p>`;
        $('[data-ok]', s).disabled = g.length < 2;
      };
      show(); s.addEventListener('click', e => {
        const b = e.target.closest('[data-g]'); if (b) { to.set(l.find(i => i.uid === b.dataset.u), b.dataset.g); const y = $('.bd', s).scrollTop; show(); $('.bd', s).scrollTop = y }
        if (!e.target.closest('[data-ok]')) return; v.items.forEach(i => { if (!to.has(i)) delete i.qg });   // 一張圖只比一種
        const u = [...new Set([...to.values()].filter(Boolean))].sort(); to.forEach((a, i) => { delete i.qa; delete i.qof; if (a) i.qg = 'ABC'[u.indexOf(a)]; else { delete i.qg; if (i.mark !== 'buy') i.qa = 'skip' } }); touch(v); close().then(done);
      });
    });
  }

  /* 把報價圖原樣包成 PDF：一張圖一頁，頁面大小跟著圖走，不切頁 */
  function pdf(urls, size) {
    const out = [], at = []; let len = 0; const enc = new TextEncoder(), put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); len += b.length }, obj = (n, ...x) => { at[n] = len; put(`${n} 0 obj\n`); x.forEach(put); put('\nendobj\n') };
    const N = urls.length; put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${urls.map((_, n) => `${3 + n * 3} 0 R`).join(' ')}]>>`);
    urls.forEach((u, n) => {
      const [w, h] = size[n], k = 3 + n * 3, pw = 595, ph = Math.round(pw * h / w), jpg = Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0)), s = `q ${pw} 0 0 ${ph} 0 0 cm /I Do Q`;
      obj(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pw} ${ph}]/Resources<</XObject<</I ${k + 1} 0 R>>>>/Contents ${k + 2} 0 R>>`);
      obj(k + 1, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`, jpg, '\nendstream');
      obj(k + 2, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
    });
    const x = len; put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);
    return new Blob(out, { type: 'application/pdf' });
  }

  /* ── 畫面 ── */
  function open1(v) {
    let who = v.line || '', out = null, turn = 0, dl = null, seen = '', stop = false;
    const has = by(v, 'buy', 'love').length || v.tmp && v.items.length; if (!has) return toast('先把品項標「確定要」或「很喜歡」');
    const el = open('full', `<header><div class="row wrap"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>參考報價</h1></div><div class="wrap" id="qb"></div></header><main class="wrap qt"><div id="qm"></div><div id="qp"></div>
      <section class="card" id="qs" hidden></section><section class="card"><div class="f" style="margin:0"><label for="qn">客人 LINE 名稱（不填就不放名牌）</label><input id="qn" value="${esc(who)}" autocomplete="off" autocapitalize="off" enterkeyhint="done" maxlength="40" placeholder="例如 小小薇"></div><p class="hint fo" style="margin-top:8px"></p><input type="file" accept=".otf,.ttf,.ttc,.woff,.woff2,font/*,application/octet-stream" hidden></section></main>`, null, () => run());
    Place.mark('q', v); const file = $('input[type=file]', el), hint = () => $('.fo', el).innerHTML = '圖上文字已自動套用 jf 粉圓體。';
    hint(); Ink.oldFont().then(hint); dl = window.WebDL || null;
    const all = P => [...P.base, ...(P.groups ? P.groups.flat() : P.opts), ...P.refs];
    async function run(force) {
      const me = ++turn; let P = plan(v);
      if (P.ask.length && !stop) { stop = true; return ask(v, P.ask[0], () => { stop = false; run() }) } if (P.ask.length) { $('#qp', el).innerHTML = `<section class="card"><p>還有品項沒選要怎麼放。</p><button class="btn main" data-go style="width:100%;margin-top:12px">繼續</button></section>`; $('#qb', el).innerHTML = ''; return }
      const miss = all(P).map(i => ({ i, m: unit(i, v.items).miss })).filter(x => x.m); $('#qm', el).innerHTML = miss.length ? `<section class="card"><h2>先補價格</h2>${miss.map(({ i, m }) => `<div class="qmiss" data-u="${i.uid}"><b>${esc(short(i))}</b>${/單邊/.test(m) ? optSeg(i) : '<button class="btn soft" data-fill>填單價</button>'}</div>`).join('')}</section>` : '';
      if (miss.length) { $('#qp', el).innerHTML = ''; $('#qs', el).hidden = true; $('#qb', el).innerHTML = ''; seen = ''; return }
      const now = JSON.stringify([who, Ink.fam(), all(P).map(i => [i.uid, i.qty, i.opt, i.pay, i.fold, i.mark, i.qa, i.qof, i.qg, i.fl, i.way]), v.oldItems, v.city, v.floor, v.lift, v.duplex, v.stairs, v.old, v.fee, v.gift, v.addr]); if (now === seen && out && !force) return; 
      if (!out) $('#qp', el).innerHTML = '<p class="empty">畫圖中…</p>'; let r; try { r = await draw(v, who) } catch (e) { console.error(e); if (me === turn) $('#qp', el).innerHTML = '<section class="card"><p>圖沒有畫出來。</p><button class="btn soft" data-re style="width:100%;margin-top:12px">再試一次</button></section>'; return }
      if (me !== turn || !el.isConnected) return; seen = now; out = r; P = r.P; side(P);
      $('#qp', el).innerHTML = (P.bad ? '<p class="hint warn">有商品圖沒載到。<button class="tx" data-re>再試一次</button></p>' : '') + '<p class="hint" style="margin:0 0 10px">點圖放大，點哪裡就放大哪裡。</p>' + r.imgs.map((u, n) => `<img class="qi" style="cursor:zoom-in" src="${u}" alt="參考報價圖${r.imgs.length > 1 ? n + 1 : ''}">`).join('');
      $('#qb', el).classList.toggle('q2', r.imgs.length > 1); $('#qb', el).innerHTML = r.imgs.length > 1 ? '<button class="btn main grow" data-c="0">複製品項圖</button><button class="btn main grow" data-c="1">複製金額圖</button><button class="btn line grow" data-d>下載圖片</button><button class="btn line grow" data-pdf>下載 PDF</button>' : '<button class="btn main grow" data-c="0">複製圖片</button><button class="btn line" data-d>下載圖片</button><button class="btn line" data-pdf aria-label="下載 PDF">PDF</button>';
    }
    const twins = i => { const c = cur(i); if (!c) return []; const w = words(i), z = tail(c), used = new Set(v.items.map(x => x.id)); return c.p.items.filter(x => x.kind === '尺寸' && x.q && !x.stop && x.id !== c.id && !used.has(x.id) && x.name.split(' ').slice(-1)[0] === z && (y => y.t === w.t && y.z === w.z && y.s !== w.s)(words({ id: x.id, name: x.name, opt: i.opt }))) };
    function side(P) {
      const s = $('#qs', el), ab = P.opts.length > 1, lead = P.opts[0] || P.base[0], tw = lead && !P.groups && P.opts.length < 3 ? twins(lead) : [], ch = [...(v.tmp ? v.items : by(v, 'love')).filter(i => i.qa && !(P.groups && i.qg))], gk = kins(v);
      s.innerHTML = (ab ? `<h2>客人選好了嗎？</h2><div class="sets">${P.opts.map((i, n) => `<button class="chip" data-win="${i.uid}">選 ${AB[n]}</button>`).join('')}</div><p class="hint">點了以後，那一${P.groups ? '組' : '款'}會改成「確定要」，其他的拿掉。</p>` : '')
        + (gk.length ? `<h2${ab ? ' style="margin-top:18px"' : ''}>一組比一組</h2><div class="sets">${gk.map(k => `<button class="chip" data-grp="${k}">${P.groups && key(P.opts[0]) === k ? '改' + k + '分組' : k + '分組比較'}</button>`).join('')}${P.groups ? '<button class="chip" data-ungrp>取消分組</button>' : ''}</div>` : '')
        + (tw.length ? `<h2${ab || gk.length ? ' style="margin-top:18px"' : ''}>加一個顏色比較</h2><p class="hint" style="margin:-6px 0 10px">${esc(short(lead))}，同尺寸別的顏色</p><div class="qtw">${tw.map(x => `<button data-tw="${x.id}" aria-label="加 ${esc(words({ id: x.id, name: x.name }).s)} 比較"><img ${src(x.id)} alt=""><small>${esc(words({ id: x.id, name: x.name }).s)}</small></button>`).join('')}</div>` : '')
        + (ch.length ? `<h2${ab || tw.length || gk.length ? ' style="margin-top:18px"' : ''}>你選過的放法</h2>${ch.map(i => `<div class="qch"><span>${esc(short(i))}<small>${{ alt: '放在一起比價', both: '算進合計', ref: '加購參考', skip: '這次不放' }[i.qa]}</small></span><button class="tx" data-chg="${i.uid}">重選</button></div>`).join('')}` : ''); s.hidden = !s.innerHTML;
    }
    let wait; $('#qn', el).addEventListener('input', e => { who = e.target.value; clearTimeout(wait); wait = setTimeout(run, 350) });
    file.addEventListener('change', async () => { const f = file.files[0]; file.value = ''; if (!f) return; let b; try { b = await f.arrayBuffer(); await Ink.useFont(b.slice(0)) } catch { return toast('這個檔案不是字體，選 .otf 或 .ttf') } hint(); run(); toast(await Ink.keepFont(b) ? '字體記在這支手機了' : '這次可以用，下次打開要再選一次') });
    el.addEventListener('click', e => {
      const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close(); if (h('[data-ff]')) return file.click(); if (h('[data-re]')) { out = null; return run(1) } if (h('[data-go]')) { stop = false; return run() }
      if (h('[data-c],[data-d],[data-pdf]')) window.Send?.did(v, 'quote');
      if ((b = h('.qi')) && out) {   // 點哪裡就放大哪裡，再點一下縮回整張
        const r = b.getBoundingClientRect(), rx = (e.clientX - r.left) / r.width, ry = (e.clientY - r.top) / r.height, n = $$('.qi', el).indexOf(b);
        viewer(out.imgs.map((u, k) => ({ name: out.imgs.length > 1 ? ['品項圖', '金額圖'][k] || '參考報價' : '參考報價', file: u })), n);
        const box = $$('.viewer').pop(), f = $$('figure', box)[n], m = $('img', f);
        const zoom = () => requestAnimationFrame(() => box.zoomAt(rx, ry));
        box.addEventListener('click', x => { if (x.target.closest('[data-ci]')) window.Send?.did(v, 'quote') });
        return m.naturalWidth ? zoom() : m.addEventListener('load', zoom, { once: true });
      }
      if (b = h('[data-c]')) return copyImg({ name: '參考報價', file: out.imgs[+b.dataset.c] });
      const nm = who.trim().replace(/[\\/:*?"<>|.]+/g, ' ').trim();
      if (h('[data-pdf]')) {
        const no = () => toast('這裡存不了 PDF，先用複製圖片或下載圖片'); if (!dl) return no();
        return void (async () => { try { await Place.save(dl, { filename: `參考報價${nm ? ' ' + nm : ''}.pdf`, data: pdf(out.imgs, $$('.qi', el).map(m => [m.naturalWidth, m.naturalHeight])) }) } catch (x) { if (!['declined', 'rate_limited'].includes(x?.code)) no() } })();
      }
      if (h('[data-d]')) {
        const hold = () => sheet('長按圖片就能存', `<p class="hint" style="margin:0 0 10px">長按下面的圖，選「加入照片」或「分享」。</p>${out.imgs.map(u => `<img class="hold" src="${u}" alt="參考報價圖">`).join('')}`, '');
        if (!dl) return hold(); return void (async () => { for (let n = 0; n < out.imgs.length; n++) try { await Place.save(dl, { filename: `參考報價${nm ? ' ' + nm : ''}${out.imgs.length > 1 ? ' ' + (n + 1) : ''}.jpg`, data: toBlob(out.imgs[n]) }) } catch (x) { return ['declined', 'rate_limited'].includes(x?.code) ? 0 : hold() } })();
      }
      if (b = h('.qmiss')) { const i = v.items.find(x => x.uid === b.dataset.u); if (h('[data-fill]')) return payEdit(v, i); if (h('[data-opt] button')) { i.opt = h('[data-a]').dataset.a; touch(v); return run() } return }
      if (b = h('[data-win]')) {
        const P = plan(v), GS = P.groups || P.opts.map(i => [i]), wg = GS.find(l => l[0].uid === b.dataset.win), win = wg?.[0], flat = GS.flat(), old = v.items, keep = flat.map(i => [i, i.mark, i.qa, i.qof, i.qg]); if (!win) return;
        v.items = v.items.filter(i => wg.includes(i) || !flat.includes(i)); wg.forEach(i => { i.mark = 'buy'; delete i.qa; delete i.qof; delete i.qg }); touch(v); run(); return toast(P.groups ? `已選 ${AB[GS.indexOf(wg)]} 組` : `已選 ${words(win).s || words(win).t}`, () => { v.items = old; keep.forEach(([i, m, a, o, g]) => { if (g) i.qg = g; else delete i.qg; i.mark = m; if (a) i.qa = a; else delete i.qa; if (o) i.qof = o; else delete i.qof }); touch(v); run() });
      }
      if (b = h('[data-grp]')) return group(v, b.dataset.grp, run);
      if (h('[data-ungrp]')) { v.items.forEach(i => delete i.qg); touch(v); stop = false; return run() }
      if (b = h('[data-tw]')) {
        const P = plan(v), lead = P.opts[0] || P.base[0], x = S.item[b.dataset.tw]; toggle(v, x); const i = v.items.find(q => q.id === x.id); if (!i) return; i.qty = lead.qty || 1; if (lead.opt && optsOf(i).some(o => o[0] === lead.opt)) i.opt = lead.opt; i.mark = 'love'; i.qa = 'alt'; i.qof = lead.uid; if (lead.mark !== 'buy') lead.qa = 'alt'; touch(v); return run().then(() => el.scrollTop = 0);
      }
      if (b = h('[data-chg]')) { const i = v.items.find(x => x.uid === b.dataset.chg), P = by(v, 'buy').length; (P ? [i] : v.items.filter(x => key(x) === key(i) && (v.tmp || x.mark === 'love'))).forEach(x => { delete x.qa; delete x.qof }); touch(v); stop = false; if (!plan(v).ask.length) { i.qa = i.qa || ''; return pickOne(v, i, run) } return run() }
    });
    run();
  }
  function pickOne(v, i, done) {   // 不同類的「很喜歡」平常直接放加購參考；想改再問
    sheet(short(i), [['both', '算進合計'], ['ref', '加購參考'], ['skip', '這次先不放']].map(([a, t]) => `<button class="opt" data-a="${a}"><b>${t}</b></button>`).join(''), '', s => s.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { i.qa = b.dataset.a; touch(v); close().then(() => done()) } }));
  }
  window.QB = { plan, money: (v, who) => draw(v, who, 2), words, size, dimT, photo, pen, isoft, pdf, C };
  window.quote = open1; window.quoteTest = { plan, words, size, dimT, draw, pdf };
})();
