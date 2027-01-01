'use strict';
/* 小工具「主臥與走道」：床、床頭櫃、桌子、收納櫃、衣櫃擺起來，3D 看走道剩幾公分。單位公分。
   位置和放不放得下用 bed3d.js 的 plan()、verdict()，造型用 build()，選家具用 bed4.js 的清單，操作方式跟「餐桌與走道」一樣。
   這裡多算一件事：房門打開會不會碰到家具。 */
const BedWalk = (() => {
  const { plan: plan0, verdict: verdict0, fixes: fixes0, build, WD, SIZES } = Bed3D, { PK, SZ, szT, th, thumbs, choose, bp, full, settle, VT } = Bed4.kit, { room, withK } = Bed4;
  const WALK = 60, PASS = 45, OK = '#5C6B4C', WARN = '#A8672F', BAD = '#A33A28', tone = g => g >= WALK ? OK : g >= PASS ? WARN : BAD;   // 60、45 跟主臥四宮格的判斷同一組
  const LR = { l: '左', r: '右' }, sty = o => ({ ...o, st: (store.get('bed4', null) || {}).st ?? o.st ?? 0 });   // 衣櫃顏色跟四宮格選的風格

  const plan = o => plan0(room(o)), hits = P => P.door?.hit || [], verdict = verdict0;   // 房門的算法在 door_patch.py，跟四宮格同一份
  /* 建議：放不下的沿用主臥那套，再拿掉「改了會被門打到」的；門會打到東西時，只動家具，不動門（客人家的門改不了） */
  function fixes(o) {
    const P = plan(o), H = hits(P), base = fixes0(room({ ...o, mx: undefined })).map(([n, p]) => [n, { ...p, mx: undefined }]), good = base.filter(x => !hits(plan({ ...o, ...x[1] })).length); if (verdict0(P)[0] === 'bad' || !H.length) return good.length ? good : base; const S = [], k = H.map(x => x[0]);
    if (P.pos === 'c' && P.hi - P.lo > 4) { const M = []; for (let m = P.lo; m <= P.hi; m += 5) if (!hits(plan({ ...o, mx: m })).length) M.push(m); if (M.length) { const m = M.reduce((a, b) => Math.abs(b - P.left) < Math.abs(a - P.left) ? b : a); S.push([`床往${m < P.left ? '左' : '右'}移 ${r1(Math.abs(m - P.left))}`, { mx: m }]) } }
    for (const [i, n] of H) { if (i === 'nl' || i === 'nr' || i === 'be') S.push([`${n}不放`, { [i]: '' }]); if (i === 'xlp') S.push([`落地燈換到${P.ls === 'l' ? '右' : '左'}邊`, { ls: P.ls === 'l' ? 'r' : 'l' }], ['落地燈不放', { xlp: 0 }]); if (i === 'desk' || i === 'dr') { const w = i === 'desk' ? 'dp' : 'rp', to = { l: '床左邊', r: '床右邊', f: '床尾牆' }; const v = i === 'desk' && !P.desk.wk; for (const s of v ? ['r', 'l'] : ['r', 'l', 'f']) if (s !== P[w] && s !== P.pos) S.push([`${n}移到${to[s]}`, { [w]: s, ...(v ? { [s === 'l' ? 'nl' : 'nr']: '' } : {}) }]); S.push([`${n}不放`, { [i]: '' }]) } }
    if (k.includes('bed')) for (const s of ['c', 'l', 'r']) if (s !== P.pos && s !== P.wr) S.push([s === 'c' ? '床放中間' : `床靠${LR[s]}牆`, { pos: s }]); if (k.includes('bed') && P.size > 5 && P.b.z[5]) S.push(['床改雙人標準', { size: 5 }]);
    const min = x => { const Q = plan({ ...o, mx: undefined, ...x[1] }); return !hits(Q).length && verdict0(Q)[0] !== 'bad' ? verdict0(Q)[0] ? 1 : 0 : 9 }; return S.map(x => [x[0], { mx: undefined, ...x[1] }, min(x)]).filter(x => x[2] < 9).sort((a, b) => a[2] - b[2]).slice(0, 4);
  }
  const sheetRows = P => [[`${P.b.n} ${P.b.c.length > 1 ? P.b.col + ' ' : ''}${SZ[P.size]}`, `寬 ${P.bw}、長 ${P.bl}、高 ${P.b.h}`], P.N1 && [P.N1.n + (P.N1 === P.N2 ? ' ×2' : ''), szT(P.N1)], P.N2 && P.N1 !== P.N2 && [P.N2.n, szT(P.N2)], P.desk && [P.desk.n, szT(P.desk)], P.stool && [P.stool.n, szT(P.stool)], P.rack && [P.rack.n, szT(P.rack)], P.bench && [P.bench.n, szT(P.bench)], P.wr && ['系統衣櫃（客人家的）', `寬 ${P.wlen}、深抓 60`], [`走道`, `床左 ${P.left}、床右 ${P.right}、床尾 ${P.foot}`]].filter(Boolean);
  const side = (P, s) => `床${LR[s]}邊${P.wr === s ? '到衣櫃' : ''}`, footT = P => P.be ? '椅凳後面' : '床尾';
  /* 床尾：對著哪件家具量哪件 */
  const footL = P => { const e = P.bl + P.be, L = [P.footD !== null && [`${footT(P)}到${P.dn}`, P.footD, P.dx + P.desk.w / 2], P.footR !== null && [`${footT(P)}到收納櫃`, P.footR, P.rx + P.rack.w / 2], P.footW !== null && [`${footT(P)}到衣櫃`, P.footW, Math.max(P.wx + 20, Math.min(P.cx, P.wx + P.wfw - 20))]].filter(Boolean); return L.length ? L : [[`${footT(P)}到牆`, r1(P.d - e), P.cx]] };

  /* ── 3D ── */
  function stage(T3, cv, ov) {
    const R = new T3.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.setClearColor('#EFE7DC');
    const cam = new T3.PerspectiveCamera(30, 1, 20, 20000), v3 = (x, y, z) => new T3.Vector3(x, y, z), ghost = new T3.MeshBasicMaterial({ color: '#B9A58C', transparent: true, opacity: .26, depthWrite: false }), own = []; let B = null, P = null, o = null, az = null, el = 40, mode = 'tilt', raf = 0, dead = false, size = '', leaf = null, lk = null;
    const zone = (g, c, x, z, rx = -Math.PI / 2, rz = 0) => { const m = new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: .34, depthWrite: false, side: T3.DoubleSide }), q = new T3.Mesh(g, m); own.push(g, m); q.rotation.set(rx, 0, rz); q.position.set(x, .5, z); B.sc.add(q); return q };
    function make() {
      B?.end(); own.splice(0).forEach(x => x.dispose()); B = build(T3, P, { ...room(sty(o)), ...(lk || { rug: 0, win: '', dopen: 1, dc: { lamp: P.ls ? { x: P.lx, z: 26 } : null, bed: { x: [] }, on: 0 } }) }); leaf = null; const tall = l => l.some(q => { q.geometry.computeBoundingBox(); return q.position.y + q.geometry.boundingBox.max.y > 112 }); B.tall = tall(B.tail); for (const q of [...B.tail, ...B.ward]) q.userData.m = q.material; if (lk) return;
      /* 地上的色塊：床兩邊和床尾，人要走的 60 公分。綠＝好走，橘＝過得去，紅＝過不去 */
      const flat = (x, z, w, d, c) => w > 1 && d > 1 && zone(new T3.PlaneGeometry(w, d), c, x + w / 2, z + d / 2), a = Math.min(WALK, P.left), b = Math.min(WALK, P.right), e = P.bl + P.be, dd = s => Math.max(P.dp === s ? P.desk.d : 0, P.rp === s ? P.rack.d : 0), n1 = Math.max(P.N1 ? P.N1.d + 2 : 0, dd('l')), n2 = Math.max(P.N2 ? P.N2.d + 2 : 0, dd('r'));
      if (P.over <= 0) { if (P.left > 0) flat(P.x0 - a, n1, a, P.bl - n1, tone(P.left)); if (P.right > 0) flat(P.x0 + P.bw, n2, b, P.bl - n2, tone(P.right)) } if (P.foot > 0) flat(P.x0, e, P.bw, Math.min(WALK, P.foot), tone(P.foot));
const D = P.door; if (D) {   // 地上畫門打開掃過的範圍和門片的位置（像平面圖），門片站起來的樣子只在後面那面牆看得到時才畫
        const c = D.hit.length ? BAD : '#7A6A5A', n = 20, pos = [0, 0, 0], W = D.W; for (let i = 0; i <= n; i++) { const k = i / n * Math.PI / 2; pos.push(W * (D.C[0] * Math.cos(k) + D.N[0] * Math.sin(k)), 0, W * (D.C[1] * Math.cos(k) + D.N[1] * Math.sin(k))) } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setIndex(Array.from({ length: n }, (_, i) => [0, i + 1, i + 2]).flat()); zone(g, c, D.H[0], D.H[1], 0).position.y = .8;
        const slab = (h, m) => { const g = new T3.BoxGeometry(D.f ? 4 : W, h, D.f ? W : 4), q = new T3.Mesh(g, m); own.push(g, m); q.position.set(D.H[0] + D.N[0] * W / 2, h / 2, D.H[1] + D.N[1] * W / 2); B.sc.add(q); return q }, col = x => new T3.Color(x).convertSRGBToLinear(); slab(4, new T3.MeshBasicMaterial({ color: col('#8B6B4E') })); leaf = slab(205, new T3.MeshStandardMaterial({ color: col('#DCCAB0'), roughness: .8 }));
      }
    }
    const proj = (x, y, z, W, H) => { const p = v3(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H] };
    /* 擋在前面的牆不畫，擋住視線的高櫃變透明 */
    function see() {
      const top = mode === 'top', A = az * Math.PI / 180, x = Math.sin(A), z = Math.cos(A); if (B.shell) B.shell.g.visible = P.over <= 0; const g = (l, on) => l.forEach(q => { q.material = on ? ghost : q.userData.m; q.castShadow = !on }); B.fw.visible = !top && z < -.05; B.back.visible = !top && z > .05; B.lw.visible = !top && P.over <= 0 && x > .02; B.rw.visible = !top && P.over <= 0 && x < -.02; B.pane.forEach(q => q.visible = o.win === 'r' ? B.rw.visible : B.lw.visible); const D = P.door; if (D) { const on = D.f ? B.fw.visible : D.L ? B.lw.visible : B.rw.visible; B.gate.forEach(q => q.visible = on); if (leaf) leaf.visible = D.f ? D.L ? B.lw.visible : B.rw.visible : B.fw.visible }     /* 放不下時側牆不畫，才看得到超出去多少 */ g(B.tail, !top && z > 0 && B.tall); g(B.ward, !top && (P.wr === 'l' ? x < 0 : x > 0));
    }
    function aim(W, H) {
      const { w, d } = P, top = mode === 'top'; cam.aspect = W / H; cam.fov = top ? 4 : 30; const A = az * Math.PI / 180, E = el * Math.PI / 180, dir = top ? v3(0, 1, 0) : v3(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), c = v3(w / 2, top ? 0 : 35, d / 2), hh = top ? 0 : 110; cam.up.set(0, top ? 0 : 1, top ? -1 : 0);
      let a = 100, b = 16000; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; cam.position.copy(c).addScaledVector(dir, m); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); let ok = true; for (const x of [0, w]) for (const y of [0, hh]) for (const z of [0, d]) { const p = v3(x, y, z).project(cam); if (Math.abs(p.x) > .9 || p.y > .74 || p.y < -.86 || p.z > 1) ok = false } ok ? b = m : a = m }
      cam.position.copy(c).addScaledVector(dir, b); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    function marks(g, W, H, z) {
      g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, W, H); if (lk) return; const { w, d } = P, { tag, line } = Dine3D.pen(g, W, H, proj), A = az * Math.PI / 180, fr = mode === 'top' || Math.cos(A) >= 0, rt = mode === 'top' || Math.sin(A) > 0, zf = fr ? d + 14 : -14, xs = rt ? w + 14 : -14;
      const L = [line([0, 0, zf], [w, 0, zf], `寬 ${r1(w)}`), line([xs, 0, 0], [xs, 0, d], `深 ${r1(d)}`)], zz = P.bl * .72, e = P.bl + P.be;
      if (P.over <= 0) { if (P.left > 0) L.push(line([P.xa, 2, zz], [P.x0, 2, zz], String(P.left), tone(P.left))); if (P.right > 0) L.push(line([P.x0 + P.bw, 2, zz], [P.xb, 2, zz], String(P.right), tone(P.right))) }
      for (const [, v, x] of footL(P)) if (v > 0) L.push(line([x, 2, e], [x, 2, e + v], String(v), tone(v))); const p = proj(P.cx, P.b.leg + P.b.rail + 24, P.bl * .55, W, H); L.push([p[0], p[1], `${SZ[P.size]} ${P.bw}×${P.bl}`, '#4A372B']);
      if (P.door) { const D = P.door, q = proj(D.H[0] + (D.C[0] + D.N[0]) * 42, 2, D.H[1] + (D.C[1] + D.N[1]) * 42, W, H); L.push([q[0], q[1], '門', D.hit.length ? BAD : '#4A372B']) } L.filter(Boolean).forEach(x => tag(x[2], x[0], x[1], x[3]));
    }
    function frame() {
      raf = 0; if (dead || !P) return; const W = cv.clientWidth, H = Math.round(Math.min(W * .84, Math.max(230, innerHeight * .4))); if (!W) return; const z = Math.min(3, devicePixelRatio || 1);
      if (size !== W + 'x' + H) { size = W + 'x' + H; R.setPixelRatio(z); R.setSize(W, H, false); cv.style.height = H + 'px'; ov.width = W * z; ov.height = H * z; ov.style.cssText = `width:${W}px;height:${H}px` } aim(W, H); see(); R.render(B.sc, cam); marks(ov.getContext('2d'), W, H, z);
    }
    const ask = () => { raf ||= requestAnimationFrame(frame) }; let hold = null, own2 = false; cv.addEventListener('pointerdown', e => { hold = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId) } catch { } });
    cv.addEventListener('pointermove', e => { if (!hold || mode !== 'tilt') return; own2 = true; az -= (e.clientX - hold[0]) * .5; if (e.pointerType === 'mouse') el = Math.max(12, Math.min(80, el + (e.clientY - hold[1]) * .3)); hold = [e.clientX, e.clientY]; ask() }); ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => hold = null)); const rs = () => ask(); addEventListener('resize', rs);
    return {
      set(p, q, l) { P = p; o = q; lk = l || null; ghost.color.set(Bed4.kit.shade(Bed4.room(sty(q)).wrc, .86)); if (!own2) az = P.wr === 'l' || P.wr !== 'r' && P.left < P.right ? 28 : -28; make(); ask() }, view(m) { mode = m; ask() },   // 一開始從比較空、沒有衣櫃的那側看
      shot(t) { const k = View4.sheet(R, cv, t, (W, H, z, g) => { aim(W, H); see(); R.render(B.sc, cam); marks(g, W, H, z) }); size = ''; frame(); return k },
      end() { dead = true; removeEventListener('resize', rs); cancelAnimationFrame(raf); B?.end(); own.forEach(x => x.dispose()); ghost.dispose(); R.dispose(); R.forceContextLoss() }
    };
  }

  /* ── 畫面 ── */
  const KEYS = ['w', 'd', 'bed', 'col', 'size', 'pos', 'nl', 'nr', 'xlp', 'ls', 'desk', 'dp', 'st2', 'dr', 'rp', 'be', 'wr', 'mx', 'door', 'xwr'], pick = o => Object.fromEntries(KEYS.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
  const START = { bed: 'motta', col: '貓抓布象牙白', size: 6, pos: 'c', nl: 'n_blair', nr: 'n_blair', desk: '', dp: 'f', st2: '', dr: '', rp: 'f', be: '', wr: '', door: '' };
  /* 主臥的配置只有這一份（store 'bedw'），四宮格也讀這裡；四宮格改床色、落地燈樣子會用 put 寫回來 */
  const cur = () => ({ ...START, ...(store.get('bedw', null) || pick(store.get('bed4', null) || {})) }); let live = null; const put = x => { store.set('bedw', { ...cur(), ...x }); live?.(x) };
  function openW() {
    const o = cur(); if (o.door === 'f') o.door = 'fr'; delete o.dm; delete o.dh; let S3 = null, fx = [];
    const seg = (k, l, v) => `<div class="seg">${l.map(([a, b, x]) => `<button type="button" data-k="${k}" data-a="${a}" class="${String(v) === String(a) ? 'on' : ''}" ${x ? 'disabled' : ''} aria-pressed="${String(v) === String(a)}">${b}</button>`).join('')}</div>`, row = (k, l, v) => `<div class="scroll sub" data-r="${k}">${l.map(([a, b]) => `<button type="button" class="chip${String(v ?? '') === String(a) ? ' on' : ''}" data-k="${k}" data-a="${a}" aria-pressed="${String(v ?? '') === String(a)}">${b}</button>`).join('')}</div>`;
    const pk = k => { const v = o[k], q = v && PK[k][1][v]; return `<button type="button" class="fit g4k" data-ch="${k}">${q ? th(k, v) : '<i class="im0 b4t"></i>'}<span><b>${q ? esc(q.n) : '不放'}</b><small>${PK[k][0]}${q && k !== 'bed' ? '・' + szT(q) : ''}</small></span><i class="tx">更換</i></button>` }, slide = (k, a, b, max, v, t) => `<div class="slide"><div class="ends"><span>${a}</span><b data-g="${k}"></b><span>${b}</span></div><input type="range" data-mv="${k}" min="${max[0]}" max="${max[1]}" step="1" value="${v}" aria-label="${t}"></div>`;
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>主臥與走道</h1></div></div></header><main class="wrap rm">
      <div class="stage"><canvas aria-label="主臥 3D 示意圖，左右滑可以轉"></canvas><canvas class="ov" aria-hidden="true"></canvas><div class="vw">${[['tilt', '斜看'], ['top', '俯視']].map(([a, b], n) => `<button data-vw="${a}" class="${n ? '' : 'on'}">${b}</button>`).join('')}</div><button class="shotb" data-shot>複製圖</button><p class="say" aria-live="polite"></p></div><div id="fx"></div>
      <section class="card"><h2>空間</h2><div class="two">${field(o, 'w', '床頭牆寬', '先用 320 示範')}${field(o, 'd', '床頭牆到床尾牆', '先用 330 示範')}</div></section><div id="ctl"></div><div id="out"></div></main>`), [cv, ov] = $$('.stage canvas', el), say = $('.say', el), W3 = P => [['l', '床左邊', P.pos === 'l'], ['r', '床右邊', P.pos === 'r'], ['f', '床尾牆']];
    function ctl(P) {
      const b = P.b, pos = Object.fromEntries($$('[data-r]', el).map(x => [x.dataset.r, x.scrollLeft]));
      $('#ctl', el).innerHTML = `<section class="card"><h2>床</h2>${pk('bed')}${b.c.length > 1 ? row('col', b.c.map(c => { const p = bp(b.id, c); return [c, `<i style="background:${p.hb || p.fr}"></i>${c}`] }), b.col) : ''}${row('size', SIZES(b).map(s => [s, `${SZ[s]} 外寬 ${b.z[s]}`]), P.size)}
        <p class="hint">床的位置（面向床頭牆時）</p>${seg('pos', [['c', '不靠牆'], ['l', '靠左牆', P.wr === 'l'], ['r', '靠右牆', P.wr === 'r']], P.pos)}${P.pos === 'c' && P.over <= 0 && P.hi - P.lo > 1 ? slide('mx', '往左', '往右', [P.lo, P.hi], P.left, '床左右位置') : ''}</section>
        <section class="card"><h2>床頭兩邊</h2>${P.pos === 'l' ? '<p class="hint">床靠左牆，左邊放不了。</p>' : pk('nl')}${P.pos === 'r' ? '<p class="hint">床靠右牆，右邊放不了。</p>' : pk('nr')}<p class="hint">落地燈（留 40 公分寬）</p>${seg('lampw', [['', '不放'], ['l', '床左邊', P.pos === 'l'], ['r', '床右邊', P.pos === 'r']], P.ls)}</section>
        <section class="card"><h2>桌子和收納</h2>${pk('desk')}${P.desk ? `${seg('dp', W3(P).filter(x => P.desk.wk || x[0] !== 'f'), P.dp)}${P.desk.wk ? '<div class="gapt"></div>' : `<p class="hint">${VT}</p>`}${pk('st2')}` : ''}${pk('dr')}${P.rack ? `${seg('rp', W3(P), P.rp)}<div class="gapt"></div>` : ''}${pk('be')}</section>
        <section class="card"><h2>衣櫃</h2>${seg('wr', [['', '沒有'], ['f', '床尾牆'], ['l', '左牆'], ['r', '右牆']], P.wr)}<p class="hint" style="margin-bottom:0">客人家的系統櫃，深抓 60。${P.wcut ? `讓出房門後，寬 ${P.wlen} 公分。` : ''}</p>${P.wr ? `<p class="hint">衣櫃顏色</p>${row('xwr', Bed4.wrRow(sty(o)), o.xwr ?? '')}` : ''}</section>
        <section class="card"><h2>房門</h2>${row('door', [['', '不標'], ['l', '左牆靠床尾'], ['r', '右牆靠床尾'], ['fl', '床尾牆左邊'], ['fr', '床尾牆右邊']], P.door?.k || '')}<p class="hint" style="margin-bottom:0">門抓 90 公分寬，往房間裡開，打開貼著旁邊的牆。有衣櫃會自動讓出門的位置。</p></section>`;
      thumbs($('#ctl', el)); $$('[data-r]', el).forEach(x => { x.scrollLeft = pos[x.dataset.r] || 0; const c = $('.on', x); if (c && (c.offsetLeft - x.offsetLeft < x.scrollLeft || c.offsetLeft - x.offsetLeft + c.offsetWidth > x.scrollLeft + x.clientWidth)) x.scrollLeft = c.offsetLeft - x.offsetLeft - 16 });
    }
    const walk = g => g >= WALK ? `${g}，好走` : g >= PASS ? `${g}，過得去` : g > 0 ? `${g}，<em>要側身</em>` : g < 0 ? `<em>差 ${r1(-g)}</em>` : '貼牆';
    function text(P) {
      const [c, t] = verdict(P); say.className = 'say ' + c; say.textContent = (full(o) ? '' : '示範：') + t; fx = c ? fixes(o) : []; $('#fx', el).innerHTML = fx.length ? `<div class="scroll g4x dfx ${c}">${fx.map((x, n) => `<button class="chip" data-use="${n}">${x[0]}</button>`).join('')}</div>` : c === 'bad' ? '<p class="hint">改一兩樣還是放不下，換小一點的床，或先拿掉一兩件家具。</p>' : '';
      const g1 = $('[data-g=mx]', el); if (g1) g1.textContent = `左 ${P.left}・右 ${P.right}`;
      const l = [P.over > 0 ? ['床頭牆', `<em>差 ${P.over}</em>`] : ['床頭牆還剩', String(P.free)], ...(P.over > 0 ? [] : [[side(P, 'l'), walk(P.left)], [side(P, 'r'), walk(P.right)]]), ...footL(P).map(x => [x[0], walk(x[1])])]; if (P.wcut) l.push(['衣櫃寬（讓出房門）', String(P.wlen)]); if (P.door) l.push(['房門打開', hits(P).length ? `<em>會碰到${hits(P).map(x => x[1]).join('、')}</em>` : '不會碰到家具']);
      for (const s of SIZES(P.b)) if (s !== P.size) { const Q = plan({ ...o, size: s, mx: undefined }); l.push([`床換${SZ[s]}`, Q.over > 0 ? `<em>床頭牆差 ${Q.over}</em>` : Q.foot < 0 ? `<em>深度差 ${r1(-Q.foot)}</em>` : `左 ${Q.left}、右 ${Q.right}`]) }
      $('#out', el).innerHTML = `<section class="card"><h2>數字整理</h2>${lines(l)}<p class="hint">走道 ${WALK} 以上好走，${PASS} 到 ${WALK} 過得去，不到 ${PASS} 要側身。</p></section><p class="hint">3D 只看尺寸和動線，外形是示意，顏色、造型以實品為準。</p>`;
    }
    const upd = () => { const P = plan(o); store.set('bedw', o); ctl(P); text(P); S3?.set(P, o) };
    settle(o, o); upd(); live = x => { if (el.isConnected) { Object.assign(o, x); upd() } }; Room3D.kit.load().then(T3 => { if (!el.isConnected) return; S3 = stage(T3, cv, ov); S3.set(plan(o), o); const w = setInterval(() => { if (!el.isConnected) { clearInterval(w); S3.end(); S3 = null } }, 800) }).catch(e => { if (e) console.error(e); $$('.stage canvas', el).forEach(x => x.hidden = true); $('.vw', el).style.display = $('.shotb', el).style.display = 'none'; toast('3D 沒有載到，數字還是可以看') });
    let wait, tick = 0; el.addEventListener('input', e => { const m = e.target.dataset.mv; if (m) { o[m] = +e.target.value; return tick ||= requestAnimationFrame(() => { tick = 0; const P = plan(o); text(P); S3?.set(P, o); store.set('bedw', o) }) } const k = e.target.dataset.n; if (!k) return; o[k] = e.target.value; o.mx = undefined; clearTimeout(wait); wait = setTimeout(upd, 350) });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.n) e.target.blur() });
    el.addEventListener('click', e => {
      const h = s => e.target.closest(s), a0 = { ...o }; let b; if (h('[data-back]')) return close();
      if (b = h('[data-vw]')) { $$('[data-vw]', el).forEach(x => x.classList.toggle('on', x === b)); return S3?.view(b.dataset.vw) } if (h('[data-shot]')) return S3 && copyImg({ name: '主臥示意圖', file: S3.shot({ title: `主臥　寬 ${plan(o).w} × 深 ${plan(o).d} 公分`, rows: sheetRows(plan(o)) }) });
      if (b = h('[data-use]')) { const x = fx[b.dataset.use]; settle(Object.assign(o, x[1]), a0); toast('已改：' + x[0]); return upd() }
      if (b = h('[data-ch]')) { const k = b.dataset.ch; return choose(o, k, i => { const n = withK(o, k, i), s = n.size !== o.size; Object.assign(o, n, { mx: undefined }); if (s) toast('這款沒有原本的尺寸，已換成' + SZ[o.size]); upd() }) }
      if (b = h('[data-k]')) { const k = b.dataset.k, a = b.dataset.a; if (k === 'lampw') { o.xlp = a ? +o.xlp || 1 : 0; if (a) o.ls = a } else o[k] = k === 'size' ? +a : a; if (['dp', 'pos', 'wr'].includes(k)) settle(o, a0); if (!['door', 'col', 'xwr'].includes(k)) o.mx = undefined; if (k === 'col' && !Bed3D.bedOf(o).z[o.size]) { o.size = SIZES(Bed3D.bedOf(o))[0]; toast('這個顏色只有' + SZ[o.size]) } return upd() }
    });
  }
  return { open: openW, plan, verdict, fixes, stage, cur, put, KEYS };
})();
TOOLS.splice(TOOLS.findIndex(t => t.name === '餐桌與走道') + 1, 0, { name: '主臥與走道', g: '擺擺看', sub: '3D 擺床和櫃子，走道剩幾公分，開門會不會撞到', run: () => BedWalk.open() });
