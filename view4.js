'use strict';
/* 客廳、主臥、餐廳的 3D 和 AI 四宮格共用：
   1. sheet()：3D「複製圖」固定輸出大圖，下面列每件家具的尺寸，傳給客人看
   2. words()：提示詞。3D 圖貼給 Gemini 當底，照描成照片（2026-12-29 MODO 實測「像」，四個空間改成同一套）；牆角在畫面哪裡用鏡頭的數字算
   3. send()／click()：一次出四格，或先生正面、再一張一張換角度
   場景 S＝{ room 房間名, w, d, back 後面那面牆, front 前面那面牆, main 主角的名字, c [四個鏡頭，俯瞰是 null], L 斜角從右前方拍, op 前面沒有牆, holes 窗和開口 [{ n, t 說明, s:'l'|'r', b:[x0,x1,y0,y1,z0,z1] }] }。單位公分，x＝左右、y＝高、z＝離後面那面牆 */
const View4 = (() => {
  /* ── 3D 大圖 ── */
  const FT = '"PingFang TC","Noto Sans TC",system-ui,sans-serif';
  function sheet(R, cv, { title, rows }, paint) {   // paint(W,H,z,g)：照這個大小畫 3D，再把尺寸畫在 g
    sheet.last = { title, rows };
    const W = 480, H = 400, z = 5, ov = document.createElement('canvas'), k = document.createElement('canvas'), b = k.getContext('2d'); R.setPixelRatio(z); R.setSize(W, H, false); ov.width = W * z; ov.height = H * z; paint(W, H, z, ov.getContext('2d'));
    const h = 62 + rows.length * 21 + 14, wrapN = (t, w) => { let n = 13.5; b.font = `600 ${n}px ${FT}`; while (n > 10 && b.measureText(t).width > w) b.font = `600 ${n -= .5}px ${FT}` };
    k.width = W * z; k.height = (H + h) * z; b.scale(z, z); b.fillStyle = '#FBF7F0'; b.fillRect(0, 0, W, H + h); b.imageSmoothingQuality = 'high'; b.drawImage(cv, 0, 0, W, H); b.drawImage(ov, 0, 0, W, H);
    b.fillStyle = '#4A372B'; b.font = `700 17px ${FT}`; b.fillText(title, 18, H + 28); b.strokeStyle = '#E2D5C3'; b.lineWidth = 1; b.beginPath(); b.moveTo(18, H + 39); b.lineTo(W - 18, H + 39); b.stroke();
    rows.forEach(([n, s], i) => { const y = H + 59 + i * 21; b.textAlign = 'right'; b.font = `400 13px ${FT}`; b.fillStyle = '#6B5443'; b.fillText(s, W - 18, y); const w = b.measureText(s).width; b.textAlign = 'left'; b.fillStyle = '#4A372B'; wrapN(n, W - 48 - w); b.fillText(n, 18, y) });
    b.fillStyle = '#856B57'; b.font = `400 11px ${FT}`; b.fillText('單位公分。3D 只示意尺寸和動線，顏色、造型以實品為準', 18, H + h - 10); return k.toDataURL('image/jpeg', .95);
  }

  /* ── 鏡頭：t＝半邊視角的 tan，畫面 4:3 ── */
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const n = Math.hypot(...a); return a.map(v => v / n) };
  function eye(c) { const f = unit([c.a[0] - c.p[0], c.a[1] - c.p[1], c.a[2] - c.p[2]]), r = unit([-f[2], 0, f[0]]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; return (x, y, z) => { const d = [x - c.p[0], y - c.p[1], z - c.p[2]], q = dot(d, f); return [.5 + dot(d, r) / q / c.t / 2, .5 - dot(d, u) / q / (c.t * .75) / 2, q] } }
  function span(c, [x0, x1, y0, y1, z0, z1]) {   // 這件家具佔畫面左右哪一段。null＝拍不到
    const e = eye(c), U = [], N = 8; let all = 0; for (let i = 0; i <= N; i++) for (let j = 0; j <= 4; j++) for (let k = 0; k <= N; k++) { all++; const [u, v, q] = e(x0 + (x1 - x0) * i / N, y0 + (y1 - y0) * j / 4, z0 + (z1 - z0) * k / N); if (q > 8 && v > -.02 && v < 1.02) U.push(u) }
    const I = U.filter(u => u >= 0 && u <= 1); if (I.length < all * .03) return null; const a = Math.min(...U), b = Math.max(...U); return { a: Math.max(0, a), b: Math.min(1, b), cut: I.length < all * .75, m: (Math.max(0, a) + Math.min(1, b)) / 2 };
  }
  const head = c => Math.atan2(c.a[0] - c.p[0], c.p[2] - c.a[2]) * 180 / Math.PI, back = (S, k) => k !== 2 && Math.abs(Math.abs(head(S.c[k]) - head(S.c[0])) - 180) < 60;   // back＝轉身看對面那面牆
  /* 3D 圖裡看得到哪幾個牆角、在畫面哪裡。寫進提示詞，牆才不會變成走道 */
  function walls(S, k) {
    if (k === 2) return '四面牆都是外框的細邊。'; const b = back(S, k), e = eye(S.c[k]), n = b ? S.front : S.back, L = [[0, '左牆'], [S.w, '右牆']].map(([x, t]) => { const [u, , q] = e(x, 120, b ? S.d : 0); return q > 0 && u > .015 && u < .985 ? [t, Math.round(u * 20) * 5 || 2] : null }).filter(Boolean).sort((p, q) => p[1] - q[1]);
    return L.length ? `${n}和${L.map(([t, u]) => `${t}的牆角是一條直線，在畫面寬度 ${u > 97 ? 98 : u}% 的地方`).join('；和')}。` : `家具後面是同一面完整的${n}，一直連到畫面邊緣。`;
  }
  /* 窗和開口（S.holes）這一格拍不拍得到 */
  const holes = (S, k) => k === 2 ? '' : (S.holes || []).filter(h => !h.quiet).map(h => { const s = k === 1 && h.s === (S.L ? 'r' : 'l') ? null : span(S.c[k], h.b); return s && s.b - s.a > .015 ? `${h.s === 'l' ? '左' : '右'}牆的${h.n}${back(S, k) ? `在畫面${h.s === 'l' ? '右' : '左'}邊` : s.cut ? '只露出一部分' : '看得到'}。` : `${h.n}在鏡頭外，這格拍不到，不要畫。` }).join('');
  const seen = (S, k) => `${back(S, k) ? `這格是轉身 180 度看${S.front}，跟其他格不是同一面牆，左右也相反：房間的左牆在畫面右邊，右牆在畫面左邊。` : ''}${walls(S, k)}${holes(S, k)}`;
  const wallRule = S => `${[S.back, '左牆', '右牆', !S.op && S.front].filter(Boolean).join('、')}都是一整面平的牆，直直連到牆角，沒有凹進去的地方。${S.holes?.length ? `只有這${S.holes.length > 1 ? '幾個地方' : '個地方'}例外：${S.holes.map(h => `${h.at || (h.s === 'l' ? '左牆' : '右牆')}${h.t}`).join('；')}。其他牆都沒有窗、門和開口。` : '牆上沒有窗，也沒有門和開口。'}3D 圖裡是牆的地方，照片裡就是牆，不要自己加走道、門洞或別的房間。`;
  /* 只出一張的時候，把講四格的句子換掉。k＝哪一格 */
  const POS = ['左上', '右上', '左下', '右下'], solo = (t, k) => t.replace(/[^。；\n】]*(左上|右上|左下|右下)[^。；\n]*[。；]/g, m => m.includes(POS[k]) ? m.replace(new RegExp(POS[k] + '(那格|的鏡頭)?'), '這張') : '')
    .replace(/四格都是同樣這幾件，位置固定[^。]*。|四格都要這樣，|四格都要對。|，四格都是這個顏色|。?四格的光線要一樣/g, '').replace(/四格的影子/g, '影子').replace(/在四格都/g, '都').replace(/四格/g, '這張照片').replace(/。。/g, '。');
  /* 提示詞：四個空間同一套。k 沒給＝一次四格，0＝正面單張，1～3＝同一間房換角度。
     X＝{ R 客廳, S 場景, T 四格標題, see(k) 這格看到什麼, pos 位置, all 數量, body 家具, room, light, check } */
  function words({ R, S, T, see, pos, all, body, room, light, check }, k) {
    const one = k != null, G = one ? '畫面' : '四格', K = Grid4.kit, fx = t => one ? solo(t, k) : t;
    return `${one ? `我貼的圖是一間${R}的 3D 模型${k ? `，換到「${T[k][1]}」的角度。這是跟剛剛那張照片同一間${R}` : ''}。請把它變成一張真實的室內攝影照片，橫式 4:3，只有一張，不要拼圖。` : `我貼的圖是同一間${R}的 3D 模型，四格是四個角度。請把它變成真實的室內攝影照片，一樣是 2×2 四格、橫式 4:3，中間用細白線分開。`}
做法像描圖：照片跟 3D 圖疊在一起，每一條牆線、每一件家具站的位置、大小和方向都要對得上。3D 圖的家具只是簡化的替身，把它換成 PDF 裡那一件實品，放在同一個地方。不要重新構圖，不要重新設計房間，不要移動、旋轉或縮放任何東西。${k ? '\n家具、擺飾、牆、地板和光線的樣子，都跟剛剛那張照片一模一樣。' : ''}

【最重要：照 3D 圖，不能動】
1. 牆：${wallRule(S)}
2. 位置：${pos}不要為了構圖好看，把家具搬到畫面正中間。
3. 大小：每一件佔畫面多大，跟 3D 圖一樣。房間左右寬 ${S.w}、前後深 ${S.d}、高 240 公分，一般電梯大樓的大小，不要畫得更大。
4. 數量固定：${all}。不要多畫、不要少畫，也不要自己加櫃子、燈具和其他家具。${one ? '這是整間的數量，這個角度拍不到的，不用硬塞進來。' : ''}
${one ? '' : '5. 四格是同一間房、同一個時間，只有相機換位置。同一面牆、同一件家具在四格裡的顏色、材質和樣子都一樣。\n'}
【${one ? '這張的角度' : '四格的角度'}】左邊、右邊都是面向${S.back}看。
${T.map((x, m) => one && m !== k ? '' : `・${one ? '' : x[0] + '，'}${x[1]}：${see(m)}${seen(S, m)}`).filter(Boolean).join('\n').replace(/這格|跟其他格|正面那格/g, m => !one ? m : { 這格: '這張', 跟其他格: '跟剛剛那張', 正面那格: '正面那張' }[m])}

【換成真的材質】位置、大小和方向照 3D 圖；外形、顏色和細節照 PDF 的實品照。先看照片，再看文字，文字沒寫到的地方照照片，不要自己補。PDF 裡的文字、號碼、尺寸線和白色背景不要畫。
${fx(body)}

【房間】${fx(room)}
【光線】${fx(light)}
【畫質】${K.SHOOT}不要文字、尺寸線、人物和浮水印。
【完成前檢查】把照片跟 3D 圖${one ? '' : '逐格'}疊起來比：${G}的牆角位置一樣，沒有多出走道或門；每件家具在同一個位置、同一個大小。再跟 PDF 的實品照逐件比：${fx(check)}有不一樣的地方就改回來。`;
  }
  /* 修正句：牆、角度 */
  const BACK = '回去看我一開始貼的那張 3D 圖，', fixWall = (GO, S, T, keep) => `${GO}只改牆。${BACK}四格是同一間房。${wallRule(S)}多出來的走道、開口和轉角都補成完整的牆，四格的牆色一樣：\n${T.map((x, k) => `・${x[0]}：${seen(S, k)}`).join('\n')}\n家具不要動。${keep}`;
  const fixCam = (GO, S, T, see, keep) => `${GO}只改相機的角度，房間和家具的位置不要動。${BACK}每一格的角度、牆角位置和家具大小都跟 3D 圖對齊：\n${T.map((x, k) => `・${x[0]}，${x[1]}：${see(k)}${seen(S, k)}`).join('\n')}${keep}`;
  /* 附圖 1：四個角度的 3D 圖。base＝要貼給 Gemini 的那一張 */
  function basePage(L, T) {
    const { page, say, INK } = Grid4.kit, b = document.createElement('canvas'), q = b.getContext('2d'); b.width = 2572; b.height = 1932; q.fillStyle = '#fff'; q.fillRect(0, 0, 2572, 1932); L.forEach((s, k) => q.drawImage(s, k % 2 * 1292, (k >> 1) * 972));
    const [c, g] = page('附圖 1　3D 模型：四格的角度、位置、大小都照這張'); L.forEach((s, k) => { const x = 146 + k % 2 * 668, y = 108 + (k >> 1) * 546; g.drawImage(s, x, y, 640, 480); say(g, `${T[k][0]}：${T[k][1]}`, x + 320, y + 514, 26, INK, 1, 'center') }); c.shots = L; c.base = b; return c;
  }
  const JOIN = '請把剛剛這四張照片拼成一張橫式 4:3 的 2×2 四宮格：左上是主圖、右上是斜角、左下是俯瞰、右下是最後那張。四格一樣大，中間用細白線分開。照片內容不要重畫、不要改，也不要加文字。';
  const mode = () => +store.get('g4one', 0) || 0;
  function send(T) {
    const one = mode(); return `<section class="card g4o"><h2>拿去 Gemini</h2><div class="seg" style="margin:0 0 12px">${[[0, '一次出四格'], [1, '一張一張，最準']].map(([a, b]) => `<button type="button" data-v4m="${a}" class="${one === a ? 'on' : ''}" aria-pressed="${one === a}">${b}</button>`).join('')}</div>${one ? '<button class="btn main" data-v4i="0">① 複製正面 3D 圖</button>' : '<button class="btn main" data-v4b>① 複製 3D 四格圖</button>'}<button class="btn main" data-pdf style="margin-top:10px">② 下載 PDF（實品照）</button><button class="btn main" ${one ? 'data-v4a' : 'data-pr'} style="margin-top:10px">③ 複製提示詞</button><p class="hint">先貼 3D 圖，再附 PDF，最後貼提示詞，三樣一起送出。Gemini 照 3D 圖描，牆和家具的位置才不會跑掉。模型選思考型或 Pro。</p>${one ? `${[1, 2, 3].map(k => `<h3>換角度：${T[k][1]}</h3><div class="two"><button class="btn line" data-v4i="${k}">① 複製 3D 圖</button><button class="btn line" data-v4t="${k}">② 複製指令</button></div>`).join('')}<p class="hint">正面滿意了再往下換角度，都在同一個對話裡做。</p><button class="btn line" data-v4j style="margin-top:12px">四張都好了，複製拼圖指令</button>` : ''}<button class="btn line" data-one>PDF 不想存檔：複製成一張圖</button><button class="btn line" data-wj>④ 圖做好了，去蓋浮水印</button></section>`;
  }
  /* X＝{ out, T 四格標題, one(k) 單張提示詞 } */
  function click(el, h, X) {
    const pic = (c, name) => (copyImg({ name, file: c.toDataURL('image/jpeg', .93), ok: '已複製，貼到 Gemini，先不要送出' }), true); let b; if (b = h('[data-v4m]')) { store.set('g4one', +b.dataset.v4m); $('.g4o', el).outerHTML = send(X.T()); return true }
    if (h('[data-v4b]')) return pic(X.out.cs[1].base, '3D 四格圖'); if (b = h('[data-v4i]')) return pic(X.out.cs[1].shots[+b.dataset.v4i], '3D 圖');
    if (h('[data-v4a]')) { copy(X.one(0), '已複製，到 Gemini 貼上'); return true } if (h('[data-v4j]')) { copy(JOIN, '已複製，貼回 Gemini'); return true }
    if (b = h('[data-v4t]')) { copy(X.one(+b.dataset.v4t), '已複製，貼在圖後面一起送出'); return true } return false;
  }
  return { sheet, span, eye, words, seen, fixWall, fixCam, BACK, basePage, send, click };
})();
