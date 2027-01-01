'use strict';
/* 小工具「餐桌與走道」的 3D 和畫面。位置、距離都用 dine.js 的 plan()。操作方式跟「客廳與電視距離」（room3d.js）一樣。 */
const Dine3D = (() => {
  const { SIT, WALK, SEAT, PASS, BODY, NM, lib, init, plan, verdict, score, fixes, tuckSay, where } = Dine, shade = Room3D.kit.shade;
  const FLOOR = ['#D8B992', '#C7A47A'], tone = (q, g = q.g) => q.n ? g >= SIT ? '#5C6B4C' : g >= BODY ? '#A8672F' : '#A33A28' : g >= WALK ? '#5C6B4C' : g >= 45 ? '#A8672F' : '#8A7A6C';

  /* 標數字的筆：標籤互相讓開、尺寸線兩頭有短線。餐廳和主臥（bedwalk.js）共用 */
  function pen(g, W, H, proj) {
    g.font = '600 14px "PingFang TC","Noto Sans TC",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const done = [];
    const tag = (t, x, y, c = '#4A372B') => { const k = g.measureText(t).width + 16; x = Math.max(k / 2 + 4, Math.min(W - k / 2 - 4, x)); y = Math.max(16, Math.min(H - 16, y)); for (let i = 0; i < 8; i++) { const q = done.find(r => Math.abs(r[0] - x) < (r[2] + k) / 2 + 2 && Math.abs(r[1] - y) < 26); if (!q) break; y = q[1] + (y >= q[1] && q[1] + 27 < H - 14 ? 27 : -27) } done.push([x, y, k]); g.fillStyle = 'rgba(255,253,249,.95)'; g.beginPath(); g.moveTo(x - k / 2 + 12, y - 12); g.arcTo(x + k / 2, y - 12, x + k / 2, y + 12, 12); g.arcTo(x + k / 2, y + 12, x - k / 2, y + 12, 12); g.arcTo(x - k / 2, y + 12, x - k / 2, y - 12, 12); g.arcTo(x - k / 2, y - 12, x + k / 2, y - 12, 12); g.fill(); g.fillStyle = c; g.fillText(t, x, y + .5) };
    const line = (a, b, t, c = '#5A4435') => { const p = proj(...a, W, H), q = proj(...b, W, H), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 4) return; const nx = -(q[1] - p[1]) / l * 5, ny = (q[0] - p[0]) / l * 5; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(...p); g.lineTo(...q); for (const r of [p, q]) { g.moveTo(r[0] - nx, r[1] - ny); g.lineTo(r[0] + nx, r[1] + ny) } g.stroke(); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, t, c] };
    return { tag, line };
  }

  /* ── 3D ── */
  function stage(T3, cv, ov) {
    const R = new T3.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.setClearColor('#EFE7DC');
    const sc = new T3.Scene(), cam = new T3.PerspectiveCamera(30, 1, 5, 6000), SUN = .62, sun = new T3.DirectionalLight('#FFF4E6', SUN); sc.add(new T3.HemisphereLight('#FFFFFF', '#D6C7B2', .6), sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.2; sun.shadow.radius = 4;
    let shell = null, grp = null, P = null, o = null, az = -28, el = 38, mode = 'tilt', raf = 0, sit = null, dead = false, move = [], size = ''; const mats = {}, v3 = (x, y, z) => new T3.Vector3(x, y, z);
    const mat = (c, r = .8) => mats[c + r] ||= new T3.MeshStandardMaterial({ color: new T3.Color(c).convertSRGBToLinear(), roughness: r });
    const put = (g, geo, m, x, y, z) => { const q = new T3.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q };
    const shape = (w, h, r) => { const s = new T3.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - .1, h / 2 - .1); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s };
    const bar = (g, x, y, z, w, h, d, m) => put(g, new T3.BoxGeometry(w, h, d), m, x + w / 2, y + h / 2, z + d / 2), cyl = (g, x, y, z, a, b, h, m, n = 40) => put(g, new T3.CylinderGeometry(a, b, h, n), m, x, y + h / 2, z);
    const box = (g, x, y, z, w, h, d, m, r = 1.5) => { const b = Math.min(r, w / 3, h / 3, d / 3), q = new T3.ExtrudeGeometry(shape(w - 2 * b, h - 2 * b, b), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 }); q.translate(0, 0, -(d - 2 * b) / 2); return put(g, q, m, x + w / 2, y + h / 2, z + d / 2) };
    const slab = (g, w, d, y, h, m, r) => { const q = new T3.ExtrudeGeometry(shape(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 10 }); q.rotateX(-Math.PI / 2); return put(g, q, m, 0, y, 0) };   // 平放的圓角板，中心在原點
    const rod = (g, a, b, r, m, r2 = r) => { const u = v3(...a), v = v3(...b), q = put(g, new T3.CylinderGeometry(r2, r, u.distanceTo(v), 14), m, 0, 0, 0); q.position.copy(u).add(v).multiplyScalar(.5); q.quaternion.setFromUnitVectors(v3(0, 1, 0), v.sub(u).normalize()); return q };
    const four = (f) => { for (const i of [-1, 1]) for (const j of [-1, 1]) f(i, j) };

    function table(g) {   // 原點在桌子中心，長邊沿 x
      const { t, len: L, wid: W } = P, H = t.h, top = mat(t.top, .5), m = mat(t.wood, .6), th = 3;
      if (t.o) cyl(g, 0, H - th, 0, L / 2, L / 2 - 1.5, th, top, 72); else slab(g, L, W, H - th, th, top, /Connie/.test(t.n) && P.ex ? 26 : /Blair|Oslo/.test(t.n) ? 3 : 7);
      if (P.ex) { const s = P.t.sz[0][0] < L ? L - P.t.sz[0][0] : 0; if (s) [-s / 2, s / 2].forEach(x => bar(g, x - .3, H - .05, -W / 2 + 1, .6, .15, W - 2, mat(shade(t.top, .62), 1))) }
      const h = H - th, ap = (a, b, y = 8) => bar(g, -L / 2 + a, h - y, -W / 2 + b, L - 2 * a, y, W - 2 * b, m), base = P.ex && P.t.sz[0][0] < L && t.leg === 'four' && !/Cella/.test(t.n) ? (L - P.t.sz[0][0]) / 2 : 0;   // 伸縮桌拉開，桌腳留在原本的位置
      if (t.leg === 'ped') { cyl(g, 0, 2, 0, 3.6, 5, h - 2, m); cyl(g, 0, 0, 0, L * .3, L * .3, 3, m, 56) }
      else if (t.leg === 'tulip') { const pt = [[26, 0], [25, 1.5], [14, 4], [6, 12], [4, 26], [4.6, 44], [9, 60], [17, h]].map(p => new T3.Vector2(...p)); put(g, new T3.LatheGeometry(new T3.SplineCurve(pt).getPoints(30), 48), mats.lathe ||= new T3.MeshStandardMaterial({ color: '#EFEFEE', roughness: .4, side: T3.DoubleSide }), 0, 0, 0) }
      else if (t.leg === 'drum') cyl(g, 0, 0, 0, L * .19, L * .19, h, m, 6);
      else if (t.leg === 'x') for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .5, b = a + 2.3; rod(g, [Math.cos(a) * L * .32, 0, Math.sin(a) * L * .32], [Math.cos(b) * L * .28, h, Math.sin(b) * L * .28], 2.6, m) }
      else if (t.leg === 'st') { ap(4, 4, 7); four((i, j) => bar(g, i * (L / 2 - 3.6) - 3.2, 0, j * (W / 2 - 3.6) - 3.2, 6.4, h, 6.4, m)) }
      else if (t.leg === 'sled') { ap(16, 10, 6); for (const i of [-1, 1]) { const x = i * (L / 2 - 20) - 3; [-1, 1].forEach(j => bar(g, x, 0, j * (W / 2 - 13) - 3, 6, h, 6, m)); bar(g, x, 0, -W / 2 + 10, 6, 6, W - 20, m) } }
      else if (t.leg === 'rail' || t.leg === 'side') { ap(18, 12, 6); const y = t.leg === 'side' ? 30 : 17; for (const i of [-1, 1]) { [-1, 1].forEach(j => rod(g, [i * (L / 2 - 8), 0, j * (W / 2 - 7)], [i * (L / 2 - 16), h, j * (W / 2 - 15)], 2.8, m, 3.4)); rod(g, [i * (L / 2 - 10), y, -W / 2 + 9], [i * (L / 2 - 10), y, W / 2 - 9], 2.2, m) } if (t.leg === 'rail') rod(g, [-L / 2 + 10, y, 0], [L / 2 - 10, y, 0], 2.2, m) }
      else if (t.leg === 'mega') { ap(36, 26, 5); four((i, j) => { rod(g, [i * (L / 2 - 14), 0, j * (W / 2 - 9)], [i * (L / 2 - 36), h, j * (W / 2 - 24)], 2.2, m, 3.4); rod(g, [i * (L / 2 - 12), h - 2, j * 12], [i * (L / 2 - 28), h - 28, j * (W / 2 - 16)], .7, mat('#B08A52', .4)) }) }
      else if (t.leg === 'ant') {   // Antony 140／160：腳從桌角往內縮，短邊兩支腳中間一根細圓桿，金屬腳套
        const x = L / 2 - 22, z = W / 2 - 10, cap = mat('#9A9C9E', .4); ap(13, 8, 8); four((i, j) => { rod(g, [i * x, 4, j * z], [i * x, h, j * z], 1.7, m, 3); cyl(g, i * x, 0, j * z, 1.8, 1.6, 4.5, cap, 14) });[-1, 1].forEach(i => rod(g, [i * x, h - 15, -z], [i * x, h - 15, z], 1.1, m)) }
      else { const wide = t.leg === 'wide', a = wide ? 6 : 5, b = wide ? 24 : 10; ap(base + 12, 9, 7); four((i, j) => rod(g, [i * (L / 2 - base - a), 0, j * (W / 2 - 5)], [i * (L / 2 - base - b), h, j * (W / 2 - 11)], 1.7, m, 3)) }
    }
    function chair(g, c) {   // 原點在椅子中心，-z 朝桌子
      const { w, d, h, k, arm } = c, [bk, st, lg] = c.c.map(x => mat(x, .75)), f = -d / 2, sw = Math.min(w - (arm ? 10 : 0), 50), sd = Math.min(d - 8, 46), sh = 47;
      const legs = (r, a, y = sh - 5, rr = r) => four((i, j) => rod(g, [i * (sw / 2 - 1), 0, j < 0 ? f + 3 : d / 2 - 3], [i * (sw / 2 - a), y, j < 0 ? f + 3 + a * .7 : d / 2 - 6 - a], r, lg, rr));
      if (k === 'star') { cyl(g, 0, 26, 2, 2.2, 2.6, 14, lg, 16); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; rod(g, [Math.cos(a) * 26, 1, 2 + Math.sin(a) * 26], [0, 27, 2], 1.1, lg) } } else legs(k === 'shell' ? 1.1 : 1.7, k === 'shell' ? 8 : 4, sh - 5, k === 'shell' ? 1.4 : 2.2);
      box(g, -sw / 2, sh - 5, f + 2, sw, k === 'rib' ? 3 : 6, sd, st, 2.6);
      const bz = d / 2 - 8, back = (y, hh, ww, t = 4) => { const q = box(g, -ww / 2, y, bz, ww, hh, t, bk, 2); q.rotation.x = .12; return q };
      if (k === 'shell' || k === 'star') { back(sh - 3, h - sh + 2, sw * .94, 6); if (arm) for (const i of [-1, 1]) box(g, i * (w / 2 - 3) - 3, sh - 3, f + 14, 6, 19, d - 20, bk, 2.6) }
      else if (k === 'rib') { for (let i = -3; i <= 3; i++) rod(g, [i * sw / 7.5, sh - 3, bz], [i * sw / 6.6, h - 2, bz + 5], .7, bk); rod(g, [-w / 2 + 4, h - 2, bz + 4], [w / 2 - 4, h - 2, bz + 4], 1.6, bk); if (arm) for (const i of [-1, 1]) { rod(g, [i * (w / 2 - 4), h - 3, bz + 4], [i * (w / 2 - 3), 66, f + 12], 1.5, bk); rod(g, [i * (w / 2 - 3), 66, f + 12], [i * (sw / 2 - 2), 0, f + 5], 1.4, lg) } }
      else { const lo = h > 86 ? sh + 2 : h - 24; for (const i of [-1, 1]) rod(g, [i * (sw / 2 - 3), sh - 6, bz], [i * (sw / 2 - 4), h - 6, bz + 3], 1.5, lg); if (/^Cora/.test(c.n)) { [[bz + 1.2, 2, lg, 0], [bz - .8, 2, bk, 3]].forEach(([z, t, m2, e]) => { box(g, -(sw - 2) / 2 + e, lo + e, z, sw - 2 - e * 2, h - lo - e * 2, t, m2, 2).rotation.x = .12 }) } else back(lo, h - lo, sw - 2, 3.4); if (arm) for (const i of [-1, 1]) { rod(g, [i * (w / 2 - 3), h - 10, bz + 2], [i * (w / 2 - 2), h - 13, 0], 1.8, bk); rod(g, [i * (w / 2 - 2), h - 13, 0], [i * (w / 2 - 3), 0, f + 6], 1.6, lg) } }
    }
    function bench(g, b) { const [, st, lg] = b.c.map(x => mat(x, .7)), pad = /布面|皮面/.test(b.n); box(g, -b.w / 2, b.h - (pad ? 8 : 4), -b.d / 2, b.w, pad ? 8 : 4, b.d, st, pad ? 3 : 1.6); four((i, j) => rod(g, [i * (b.w / 2 - 6), 0, j * (b.d / 2 - 4)], [i * (b.w / 2 - 12), b.h - 4, j * (b.d / 2 - 7)], 1.5, lg, 2.2)) }
    function cabinet(g, c) {   // 正面朝 +z，左後角在原點
      const m = mat(c.c, .6), dk = mat(shade(c.c, .8), .7), ink = mat('#2C2B2C', .7), low = c.h > 120 ? 82 : c.h; four((i, j) => cyl(g, c.w / 2 + i * (c.w / 2 - 14), 0, c.d / 2 + j * (c.d / 2 - 8), 2.2, 1.4, 18, m, 14)); box(g, 0, 17, 0, c.w, low - 17, c.d - 1, m, 1.5); const s = c.w * .66;
      for (const [x, n] of [[2.5, s - 4]]) for (let i = 0, k = Math.floor(n / 5); i < k; i++) bar(g, x + i * 5, 20, c.d - 1.2, 4.2, low - 24, 1.2, dk); for (let i = 0; i < 3; i++) box(g, s + 1, 20 + i * (low - 23) / 3, c.d - 1.4, c.w - s - 3.5, (low - 23) / 3 - 1, 1.6, dk, .4);
      if (c.h > 120) { bar(g, 1, low, 0, c.w - 2, c.h - low, 2, ink); [0, c.w - 2.4].forEach(x => bar(g, x, low, 0, 2.4, c.h - low, 30, m)); box(g, 0, c.h - 40, 0, c.w, 40, 30, m, 1); bar(g, 3, c.h - 37, 29.6, c.w * .6, 34, .9, mat('#B9A999', .4)) }
    }
    /* 四宮格用的擺飾：位置由 dine4.js 算好 */
    function deco(g, { art: a, plant: p, pend: l, top, rug, win, on }) {
      const wood = mat('#C9A97C'), wh = mat('#F4EFE6'), ink = mat('#4A4038'), lit = mats['lit' + on] ||= new T3.MeshStandardMaterial({ color: '#FFF6E6', emissive: '#FFE2B0', emissiveIntensity: on ? .6 : .15 }), pic = (x, w, h) => { bar(g, x, a.y, .5, w, h, 2, wood); bar(g, x + 2, a.y + 2, 1.5, w - 4, h - 4, 1.4, wh); bar(g, x + w * .28, a.y + h * .3, 2.2, w * .44, h * .38, 1, mat('#C8B7A2')) };
      if (a) a.k === 'two' ? [a.x - 44, a.x + 4].forEach(x => pic(x, 40, 50)) : pic(a.x - 25, 50, 70);
      if (p) { cyl(g, p.x, 0, p.z, 14, 11, 26, mat('#F1EDE6')); cyl(g, p.x, 24, p.z, 1.5, 2, 34, mat('#6B4E37'), 10); for (const [x, y, z, r] of [[0, 78, 0, 17], [-7, 64, 4, 12], [7, 66, -3, 12], [2, 93, 2, 11]]) put(g, new T3.SphereGeometry(r, 20, 14), mat('#6F8A5E'), p.x + x, y, p.z + z) }
      if (l) for (const x of l.k === 2 ? [-28, 28] : [0]) { const X = P.cx + (P.rt ? 0 : x), Z = P.cz + (P.rt ? x : 0); cyl(g, X, l.y, Z, .4, .4, 240 - l.y, ink, 8); if (l.k === 3) bar(g, X - (P.rt ? 2 : 50), l.y, Z - (P.rt ? 50 : 2), P.rt ? 4 : 100, 5, P.rt ? 100 : 4, ink); else cyl(g, X, l.y, Z, l.k === 2 ? 5 : 8, l.k === 2 ? 11 : 20, l.k === 2 ? 14 : 18, lit) }
      if (top === 0) { cyl(g, P.cx, P.t.h, P.cz, 3, 5, 14, wh, 24); for (const [x, z] of [[-5, 2], [4, -3], [1, 5]]) put(g, new T3.SphereGeometry(4.5, 14, 10), mat('#7F9A6C'), P.cx + x, P.t.h + 23, P.cz + z) } if (top === 1) { cyl(g, P.cx, P.t.h, P.cz, 14, 8, 7, wood, 32); for (const [x, z] of [[-4, 0], [4, 2], [0, -4]]) put(g, new T3.SphereGeometry(4, 14, 10), mat('#C98A4A'), P.cx + x, P.t.h + 8, P.cz + z) }
      if (rug) bar(g, rug[0], .1, rug[1], rug[2], 1, rug[3], mat('#E6DECF', 1)).castShadow = false; if (win) for (const [y, h, c, e] of [[85, 125, '#FFFFFF', .6], [146, 3, '#C9C2B6', .9]]) { const m = new T3.Mesh(new T3.PlaneGeometry(P.d * .4, h), mats['pane' + c] ||= new T3.MeshBasicMaterial({ color: c })); m.rotation.y = win === 'l' ? Math.PI / 2 : -Math.PI / 2; m.position.set(win === 'l' ? e : P.w - e, y + h / 2, P.d * .42); g.add(m) }   /* 只有朝房間那面看得到，從外面拍不會擋住 */
    }
    function build() {
      if (grp) { sc.remove(grp); grp.traverse(x => x.geometry?.dispose()) } const g = grp = new T3.Group(), { w, d } = P, H = 240, ll = Math.max(1, Math.round(w / 16)); move = [];
      shell?.end(); shell = null; if (o.sh) { const r = o.dc?.rug; shell = Shell.make(T3, { w, d, o: { ...o.sh, xos: 0 }, live: !o.ext, ext: o.ext || 0, op: P.op, rug: r && { x: r[0], z: r[1], w: r[2], d: r[3], y: 1 } }); g.add(shell.g); sun.intensity = SUN * shell.sun; sun.color.set(shell.sunC) }
      if (!o.sh) { const F = bar(g, 0, -2, 0, w, 2, d, mat(o.flc || FLOOR[0], .85)); F.castShadow = false; for (let i = 1; i < ll; i++) bar(g, w * i / ll - .2, .02, 0, .4, .04, d, mat(o.flc ? shade(o.flc, .9) : FLOOR[1], 1)).castShadow = false }
      const wm = mats['wall' + o.wlc] ||= new T3.MeshStandardMaterial({ color: new T3.Color(o.wlc || '#F3EDE3').convertSRGBToLinear(), emissive: new T3.Color(o.wlc || '#F3EDE3').convertSRGBToLinear(), emissiveIntensity: .32, roughness: 1 }), wall = (x, z, ry, len) => { const q = new T3.Mesh(new T3.PlaneGeometry(len, H), wm); q.position.set(x, H / 2, z); q.rotation.y = ry; q.receiveShadow = true; g.add(q); const s = new T3.Mesh(new T3.PlaneGeometry(len, 8), mat('#FBF8F2', .9)); s.position.set(x + Math.sin(ry) * .6, 4, z + Math.cos(ry) * .6); s.rotation.y = ry; g.add(s) }; if (!o.sh) { wall(w / 2, 0, 0, w); wall(0, d / 2, Math.PI / 2, d); wall(w, d / 2, -Math.PI / 2, d); if (!P.op) wall(w / 2, d, Math.PI, w) }
      /* 地上的色塊：拉椅子要的 75 公分。綠＝夠，橘＝不夠 */
      if (o.dc) deco(g, o.sh ? { ...o.dc, rug: null, win: '' } : o.dc); else for (const q of P.sides) if (q.n) { const v = Math.min(SIT, q.g), m = mats['z' + tone(q)] ||= new T3.MeshBasicMaterial({ color: tone(q), transparent: true, opacity: .2, depthWrite: false }), [x, z, a, b] = { l: [P.x0 - v, P.z0, v, P.td], r: [P.x0 + P.tw, P.z0, v, P.td], b: [P.x0, P.z0 - v, P.tw, v], f: [P.x0, P.z0 + P.td, P.tw, v] }[q.s]; if (v > 1) { const k = new T3.Mesh(new T3.PlaneGeometry(a, b), m); k.rotation.x = -Math.PI / 2; k.position.set(x + a / 2, .4, z + b / 2); g.add(k) } }
      const t = new T3.Group(); table(t); t.position.set(P.cx, 0, P.cz); if (P.rt) t.rotation.y = Math.PI / 2; g.add(t);
      for (const s of P.seatsAt) { const q = new T3.Group(); (s.b ? bench : chair)(q, s.it); q.rotation.y = Math.atan2(s.u[0], s.u[1]); g.add(q); move.push([q, s.a, s.z]) }
      if (P.cab) { const q = new T3.Group(), c = P.cab; cabinet(q, c); if (P.cs === 'b') q.position.set(P.cabX, 0, 0); if (P.cs === 'l') { q.rotation.y = Math.PI / 2; q.position.set(0, 0, P.cabZ + c.w) } if (P.cs === 'r') { q.rotation.y = -Math.PI / 2; q.position.set(w, 0, P.cabZ) } g.add(q) }
      sc.add(g); const m = Math.max(w, d); sun.position.set(w * .2, 420, d * .75 + 60); sun.target.position.set(w / 2, 0, d / 2); Object.assign(sun.shadow.camera, { left: -m, right: m, top: m, bottom: -m, near: 50, far: 1100 }); sun.shadow.camera.updateProjectionMatrix(); seat();
    }
    const seat = () => move.forEach(([q, a, z]) => q.position.set(a[0] + (z[0] - a[0]) * sit, 0, a[1] + (z[1] - a[1]) * sit));
    const proj = (x, y, z, W, H) => { const p = v3(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H] };
    function aim(W, H) {
      const { w, d } = P, top = mode === 'top'; cam.aspect = W / H; const A = az * Math.PI / 180, E = el * Math.PI / 180, dir = top ? v3(0, 1, 0) : v3(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), c = v3(w / 2, top ? 0 : 35, d / 2), hh = top ? 0 : 110; cam.up.set(0, top ? 0 : 1, top ? -1 : 0);
      let a = 100, b = 5000; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; cam.position.copy(c).addScaledVector(dir, m); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); let ok = true; for (const x of [0, w]) for (const y of [0, hh]) for (const z of [0, d]) { const p = v3(x, y, z).project(cam); if (Math.abs(p.x) > .9 || p.y > .74 || p.y < -.86 || p.z > 1) ok = false } ok ? b = m : a = m }
      cam.position.copy(c).addScaledVector(dir, b); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    function marks(g, W, H, z) {
      g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, W, H); if (o.dc) return; const { w, d } = P;
      const { tag, line } = pen(g, W, H, proj);
      const A = az * Math.PI / 180, fr = mode === 'top' || Math.cos(A) >= 0, rt = mode === 'top' || Math.sin(A) > 0, zf = fr ? d + 14 : -14, xs = rt ? w + 14 : -14, L = [line([0, 0, zf], [w, 0, zf], `左右 ${r1(w)}`), line([xs, 0, 0], [xs, 0, d], `前後 ${r1(d)}`)];
      const back = o.st ? BODY : 0; for (const q of P.sides) if (q.g > 0 && q.g < 1e4) { const k = q.n ? back : 0, v = r1(q.g - k); if (v <= 0) continue; const [a, b] = { l: [[P.x0 - k, 2, P.cz], [P.xa, 2, P.cz]], r: [[P.x0 + P.tw + k, 2, P.cz], [P.xb, 2, P.cz]], b: [[P.cx, 2, P.z0 - k], [P.cx, 2, P.za]], f: [[P.cx, 2, P.z0 + P.td + k], [P.cx, 2, d]] }[q.s], c = k ? v >= WALK ? '#5C6B4C' : v >= 30 ? '#A8672F' : '#A33A28' : tone(q); L.push(line(a, b, `${k ? '椅後 ' : ''}${v}`, c)) }
      const p = proj(P.cx, P.t.h, P.cz, W, H); L.push([p[0], p[1], `${P.t.o ? '直徑 ' + P.len : P.len + '×' + P.wid}`, '#4A372B']); L.filter(Boolean).forEach(x => tag(x[2], x[0], x[1], x[3]));
    }
    function frame() {
      raf = 0; if (dead || !P) return; const W = cv.clientWidth, H = Math.round(Math.min(W * .84, Math.max(230, innerHeight * .4))); if (!W) return; const z = Math.min(3, devicePixelRatio || 1);
      if (size !== W + 'x' + H) { size = W + 'x' + H; R.setPixelRatio(z); R.setSize(W, H, false); cv.style.height = H + 'px'; ov.width = W * z; ov.height = H * z; ov.style.cssText = `width:${W}px;height:${H}px` }
      const go = o.st ? 1 : 0; if (Math.abs(sit - go) > .001) { sit += (go - sit) * .24; if (Math.abs(sit - go) < .02) sit = go; seat(); ask() } aim(W, H); R.render(sc, cam); marks(ov.getContext('2d'), W, H, z);
    }
    const ask = () => { raf ||= requestAnimationFrame(frame) }; let hold = null; cv.addEventListener('pointerdown', e => { hold = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId) } catch { } });
    cv.addEventListener('pointermove', e => { if (!hold || mode !== 'tilt') return; az -= (e.clientX - hold[0]) * .5; if (e.pointerType === 'mouse') el = Math.max(12, Math.min(80, el + (e.clientY - hold[1]) * .3)); hold = [e.clientX, e.clientY]; ask() }); ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => hold = null)); const rs = () => ask(); addEventListener('resize', rs);
    return {
      set(p, q) { P = p; o = q; sit ??= o.st ? 1 : 0; build(); ask() }, view(m) { mode = m; ask() },
      shot(t) { sit = o.st ? 1 : 0; seat(); const k = View4.sheet(R, cv, t, (W, H, z, g) => { aim(W, H); R.render(sc, cam); marks(g, W, H, z) }); size = ''; frame(); return k },
      snaps(V, W, H) {   // 四宮格的構圖參考。V 裡的 null＝俯瞰。牆只有朝房間那面看得到，從外面拍不會擋住
        sit = o.st ? 1 : 0; seat(); R.setPixelRatio(1); R.setSize(W, H, false); cam.aspect = W / H; return V.map((v, i) => { shell?.show(i, o.near);
          if (v) { cam.up.set(0, 1, 0); cam.fov = Math.atan(v.t / cam.aspect) * 360 / Math.PI; cam.position.set(...v.p); cam.lookAt(...v.a) } else { const h = Math.max(P.d + 60, (P.w + 60) / cam.aspect); cam.up.set(0, 0, -1); cam.fov = 10; cam.position.set(P.w / 2, h / 2 / Math.tan(5 * Math.PI / 180) + 60, P.d / 2); cam.lookAt(P.w / 2, 0, P.d / 2) }
          cam.updateProjectionMatrix(); R.render(sc, cam); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(cv, 0, 0); return c }) },
      end() { dead = true; removeEventListener('resize', rs); cancelAnimationFrame(raf); shell?.end(); grp?.traverse(x => x.geometry?.dispose()); Object.values(mats).forEach(m => m.dispose()); R.dispose(); R.forceContextLoss() }
    };
  }
  const count = P => P.seatsAt.filter(s => !s.b).length;

  /* ── 選桌子、椅子：看照片選，標坐幾人、差幾公分 ── */
  const PK = { tb: ['餐桌', 'T', [['', '全部'], ['fix', '固定'], ['ext', '伸縮'], ['rnd', '圓桌']], (x, t) => t === 'rnd' ? x.o : t === 'ext' ? x.sz[1] : !x.o && !x.sz[1]], ch: ['餐椅', 'C', [['', '全部'], ['no', '沒扶手'], ['arm', '有扶手']], (x, t) => t === 'arm' ? x.arm : !x.arm], be: ['板凳', 'B'], cab: ['餐邊櫃', 'K'] };
  const szT = (k, x) => k === 'tb' ? x.o ? `直徑 ${x.sz[0][0]}　高 ${x.h}` : `${x.sz.map(s => s.join('×')).join(' → ')}　高 ${x.h}` : `寬 ${x.w}　深 ${x.d}　高 ${x.h}`;
  const patch = (k, v) => k === 'tb' ? { tb: v, ex: 0, a: undefined, mx: undefined, mz: undefined } : { [k]: v, mx: undefined, mz: undefined };
  function choose(o, k, done) {
    const [name, key, tabs, is] = PK[k], L = lib()[key]; let tab = ''; const rows = Object.entries(L).map(([v, x]) => { const P = plan({ ...o, ...patch(k, v) }), s = score(P), c = verdict(P)[0]; return { v, x, s, c, t: k === 'ch' ? P.tight ? `一邊 ${P.a} 張會擠，差 ${P.tight}` : '' : P.over.length ? `放不下，多 ${P.over[0][1]}` : P.cabo ? `比牆寬 ${P.cabo}` : `坐 ${P.seats} 人・${P.shut.length ? '桌子兩頭過不去' : P.min ? P.min.short ? `${NM[P.min.s]}差 ${P.min.short}` : `桌邊到${P.min.at} ${P.min.g}` : '夠寬'}` } });
    if (k !== 'ch') rows.sort((a, b) => (a.c === 'bad') - (b.c === 'bad') || (k === 'tb' ? b.x.sz[0][0] - a.x.sz[0][0] : b.x.w - a.x.w));
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>選${name}</h1></div></div></header><main class="wrap rm g4" style="padding-top:8px">${tabs ? `<div class="seg" style="margin-bottom:12px">${tabs.map(([a, b]) => `<button type="button" data-tab="${a}">${b}</button>`).join('')}</div>` : ''}<div data-list></div></main>`);
    const draw = () => { $$('[data-tab]', el).forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); $('[data-list]', el).innerHTML = `${roomCm(o.w) && roomCm(o.d) ? '' : '<p class="hint">還沒填空間大小，先用示範的尺寸算。</p>'}${k === 'be' || k === 'cab' ? '<button type="button" class="btn soft" data-pick="" style="width:100%;margin-bottom:10px">不放</button>' : ''}${rows.filter(r => !tab || is(r.x, tab)).map(r => `<button type="button" class="fit${o[k] === r.v ? ' on' : ''}" data-pick="${esc(r.v)}"><img ${src(r.x.i.id)} alt=""><span><b>${esc(r.x.n)}</b><small>${szT(k, r.x)}</small>${r.t ? `<small class="g4t ${r.c}">${r.t}</small>` : ''}</span></button>`).join('')}` };
    draw(); el.addEventListener('click', async e => { const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close(); if (b = h('[data-tab]')) { tab = b.dataset.tab; return draw() } if (b = h('[data-pick]')) { const v = b.dataset.pick; await close(); done(patch(k, v)) } });
  }

  const cur = () => init(T.dine ||= store.get('dine', null) || {});   // 餐廳的配置只有這一份，四宮格也讀這裡
  function openD() {
    const o = cur(); let S3 = null, fx = [], rows = [];
    const seg = (k, l, v) => `<div class="seg">${l.map(([a, b, x]) => `<button type="button" data-k="${k}" data-a="${a}" class="${String(v) === String(a) ? 'on' : ''}" ${x ? 'disabled' : ''} aria-pressed="${String(v) === String(a)}">${b}</button>`).join('')}</div>`, L = lib(), PL = { tb: L.T, ch: L.C, be: L.B, cab: L.K };
    const pk = k => { const x = PL[k][o[k]]; return `<button type="button" class="fit g4k" data-ch="${k}">${x ? `<img ${src(x.i.id)} alt="">` : '<i class="im0"></i>'}<span><b>${x ? esc(x.n) : '不放' + PK[k][0]}</b><small>${x ? szT(k, x) : ''}</small></span><i class="tx">更換</i></button>` };
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>餐桌與走道</h1></div></div></header><main class="wrap rm">
      <div class="stage"><canvas aria-label="餐廳 3D 示意圖，左右滑可以轉"></canvas><canvas class="ov" aria-hidden="true"></canvas><div class="vw">${[['tilt', '斜看'], ['top', '俯視']].map(([a, b], n) => `<button data-vw="${a}" class="${n ? '' : 'on'}">${b}</button>`).join('')}</div><button class="shotb" data-shot>複製圖</button><p class="say" aria-live="polite"></p></div><div id="fx"></div>
      <section class="card"><h2>空間</h2><div class="two">${field(o, 'w', '左右寬', '先用 300 示範')}${field(o, 'd', '前後深', '先用 330 示範')}</div><div id="opn"></div></section><div id="ctl"></div><div id="out"></div></main>`), [cv, ov] = $$('canvas', el), say = $('.say', el);
    function ctl(P) {
      const t = P.t, U = P.long.filter(P.free);
      $('#opn', el).innerHTML = `<p class="hint">前面（靠近你這一側）</p>${seg('op', [[0, '有牆'], [1, '跟客廳相連']], o.op ? 1 : 0)}`;
      $('#ctl', el).innerHTML = `<section class="card"><h2>餐桌</h2>${pk('tb')}${t.sz[1] ? `<div class="gapt"></div>${seg('ex', t.sz.map((s, k) => [k, `${k ? '拉開' : '收起來'} ${s[0]}`]), P.ex)}` : ''}${t.o ? '' : `<div class="gapt"></div>${seg('rt', [[0, '橫的放'], [1, '直的放']], P.rt)}`}
        <p class="hint">靠哪面牆</p>${seg('pos', [['c', '不靠牆'], ['l', '左牆', P.cs === 'l'], ['r', '右牆', P.cs === 'r'], ['b', '後牆', P.cs === 'b']], P.pos)}
        ${P.free('l') && P.free('r') && P.sx > 0 ? `<div class="slide"><div class="ends"><span>往左</span><b data-gx></b><span>往右</span></div><input type="range" data-mv="mx" min="0" max="${P.sx}" step="1" value="${P.G.l}" aria-label="桌子左右位置"></div>` : ''}${P.free('b') && P.sz > 0 ? `<div class="slide"><div class="ends"><span>往後</span><b data-gz></b><span>往前</span></div><input type="range" data-mv="mz" min="0" max="${P.sz}" step="1" value="${P.G.b}" aria-label="桌子前後位置"></div>` : ''}</section>
        <section class="card"><h2>椅子</h2>${pk('ch')}<p class="hint">${t.o ? '放幾張' : `長邊一邊幾張（一個人抓 ${SEAT} 公分）`}</p>${seg('a', Array.from({ length: P.max + (t.o ? 0 : 1) }, (_, k) => [k + (t.o ? 1 : 0), k + (t.o ? 1 : 0)]), P.a)}${t.o ? '' : `<p class="hint">兩端${P.emax < 2 ? '（一端靠牆）' : ''}</p>${seg('e', Array.from({ length: P.emax + 1 }, (_, k) => [k, k ? `${k} 張` : '不放']), P.e)}`}
        <p class="hint">看哪種狀態</p>${seg('st', [[0, '椅子收進去'], [1, '有人坐著']], o.st ? 1 : 0)}</section>
        ${t.o ? '' : `<section class="card"><h2>板凳</h2>${pk('be')}${P.bench ? `${U.length > 1 ? `<div class="gapt"></div>${seg('bs', U.map(s => [s, '放' + NM[s]]), P.bs)}` : ''}<p class="hint" style="margin-bottom:0">${tuckSay(P)}。</p>` : ''}</section>`}
        <section class="card"><h2>餐邊櫃</h2>${pk('cab')}${P.cab ? `<div class="gapt"></div>${seg('cs', [['b', '後牆'], ['l', '左牆'], ['r', '右牆']], P.cs)}` : ''}</section>`;
    }
    function text(P) {
      const [c, t] = verdict(P), demo = !(roomCm(o.w) && roomCm(o.d)); say.className = 'say ' + c; say.textContent = (demo ? '示範：' : '') + t; fx = c ? fixes(o) : []; $('#fx', el).innerHTML = fx.length ? `<div class="scroll g4x dfx ${c}">${fx.map((x, n) => `<button class="chip" data-use="${n}">${x[0]}</button>`).join('')}</div>` : c === 'bad' ? '<p class="hint">只改一樣還是放不下，先換小一點的桌子。</p>' : '';
      const g1 = $('[data-gx]', el), g2 = $('[data-gz]', el); if (g1) g1.textContent = `左 ${P.G.l}・右 ${P.G.r}`; if (g2) g2.textContent = P.op ? `離後面 ${P.G.b}` : `後 ${P.G.b}・前 ${P.G.f}`;
      const gap = q => q.g > 1e4 ? '跟客廳相連，沒有牆' : q.n ? `${q.g}，${q.g >= PASS ? '有人坐著，後面也能走' : q.g >= SIT ? '好拉椅子' : q.short && q.g >= BODY ? `<em>比 ${SIT} 少 ${q.short}</em>` : '<em>坐不進去</em>'}` : walk2(q.g), l = [['坐幾人', `${P.seats} 人`], ...P.sides.map(q => [where(q), gap(q)])];
      const T2 = P.t.sz[1] && plan({ ...o, ex: P.ex ? 0 : 1, a: undefined, mx: undefined, mz: undefined }); if (T2) l.push([P.ex ? `收起來 ${T2.len}` : `拉開 ${T2.len}`, `坐 ${T2.seats} 人${T2.over.length ? `，<em>放不下，多 ${T2.over[0][1]}</em>` : T2.min?.short ? `，<em>${NM[T2.min.s]}差 ${T2.min.short}</em>` : T2.min ? `，最窄 ${T2.min.g}` : ''}`]);
      const sit = P.sides.filter(q => q.n && q.g < 1e4 && q.g >= BODY); if (sit.length) l.push(['有人坐著時，椅子後面', sit.map(q => `${NM[q.s]} ${r1(q.g - BODY)}`).join('、')]);
      rows = [[P.t.n, szT('tb', P.t), P.t.i], count(P) && [`${P.c.n} ×${count(P)}`, szT('ch', P.c), P.c.i], P.bench && [P.bench.n, szT('be', P.bench), P.bench.i], P.cab && [P.cab.n, szT('cab', P.cab), P.cab.i]].filter(Boolean);
      $('#out', el).innerHTML = `<section class="card"><h2>數字整理</h2>${lines(l)}<p class="hint">桌邊到牆或櫃子抓 ${SIT}～90 才好拉椅子；${PASS} 以上，有人坐著後面還能走。一個人坐抓桌寬 ${SEAT}。</p></section><div class="ghead"><h2>這組家具</h2></div>${rows.map((x, n) => `<button class="fit" data-see="${n}"><img ${src(x[2].id)} alt=""><span><b>${esc(x[0])}</b><small>${x[1]}</small><small>${low({ items: [x[2]] })}</small></span></button>`).join('')}<p class="hint">都是單件原價。3D 只看尺寸和動線，外形是示意，顏色、造型以實品為準。沒有算門的位置。</p>`;
    }
    const walk2 = g => g >= WALK ? `${g}，好走` : g >= 45 ? `${g}，一個人過得去` : g > 0 ? `${g}，走不過去` : '貼牆';
    const upd = () => { const P = plan(o); store.set('dine', o); ctl(P); text(P); S3?.set(P, o) };
    upd(); Room3D.kit.load().then(T3 => { if (!el.isConnected) return; S3 = stage(T3, cv, ov); S3.set(plan(o), o); const w = setInterval(() => { if (!el.isConnected) { clearInterval(w); S3.end(); S3 = null } }, 800) }).catch(e => { if (e) console.error(e); $$('canvas', el).forEach(x => x.hidden = true); $('.vw', el).style.display = $('.shotb', el).style.display = 'none'; toast('3D 沒有載到，數字還是可以看') });
    let wait, tick = 0; el.addEventListener('input', e => { const m = e.target.dataset.mv; if (m) { o[m] = +e.target.value; return tick ||= requestAnimationFrame(() => { tick = 0; const P = plan(o); text(P); S3?.set(P, o); store.set('dine', o) }) } const k = e.target.dataset.n; if (!k) return; o[k] = e.target.value; o.mx = o.mz = undefined; clearTimeout(wait); wait = setTimeout(upd, 350) });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.n) e.target.blur() });
    el.addEventListener('click', e => {
      const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close();
      if (b = h('[data-vw]')) { $$('[data-vw]', el).forEach(x => x.classList.toggle('on', x === b)); return S3?.view(b.dataset.vw) } if (h('[data-shot]')) return S3 && copyImg({ name: '餐廳示意圖', file: S3.shot({ title: `餐廳　左右 ${plan(o).w} × 前後 ${plan(o).d} 公分`, rows: [...rows.map(x => [x[0], x[1]]), ['離牆或櫃子', plan(o).sides.filter(q => q.g < 1e4).map(q => `${NM[q.s]} ${q.g}`).join('、')]] }) });
      if (b = h('[data-use]')) { const x = fx[b.dataset.use]; Object.assign(o, x[1]); toast('已改：' + x[2]); return upd() } if (b = h('[data-ch]')) return choose(o, b.dataset.ch, p => { Object.assign(o, p); upd() }); if (b = h('[data-see]')) return viewer([rows[b.dataset.see][2]], 0);
      if (b = h('[data-k]')) { const k = b.dataset.k, a = b.dataset.a; o[k] = ['ex', 'rt', 'a', 'e', 'st', 'op'].includes(k) ? +a : a; if (k !== 'a' && k !== 'e' && k !== 'st') o.mx = o.mz = undefined; if (k === 'ex') o.a = undefined; return upd() }
    });
  }
  const shots = async (P, o, V, W, H) => { if (o.sh) o = { ...o, ext: Math.max(V[0].p[2], V[1].p[2]) + 60 - P.d }; const S = stage(await Room3D.kit.load(), document.createElement('canvas'), document.createElement('canvas')); S.set(P, o); const r = S.snaps(V, W, H); S.end(); return r };
  return { open: openD, choose, shots, pen, stage, cur, szT };
})();
TOOLS.splice(TOOLS.findIndex(t => t.name === '客廳與電視距離') + 1, 0, { name: '餐桌與走道', g: '擺擺看', sub: '3D 擺桌椅，坐得下幾人，後面好不好走', run: () => Dine3D.open() });
