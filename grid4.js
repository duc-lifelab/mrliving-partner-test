'use strict';
/* 小工具「AI 四宮格」：填尺寸、選家具 → 一份 PDF（說明＋構圖參考＋配置圖＋實品照）＋提示詞，丟進 Gemini 出同一個客廳四個角度。
   位置和放不放得下用 room3d.js 的 plan()；照片來自 real.js（正面、側面）和 angle.js（斜角）。單位公分。 */
const Grid4 = (() => {
  const KEY = { ele: 'ele', p3: 'p3', p2: 'p2', p1: 'p1', cat: 'cat' }, { SOFAS, TABLES, SIDES, CTAB, CABS } = Room3D;
  const FL = [['淺木地板', '淺色木地板', '#D8B992', 0], ['深木地板', '深胡桃色木地板', '#8A6248', 1], ['淺色磁磚', '淺灰米色大片磁磚', '#DDD9D2', 2], ['人字拼木', '中淺色人字拼木地板', '#C9A47A', 0], ['灰色磁磚', '中灰色大片霧面磁磚', '#A9A7A2', 2], ['微水泥', '淺灰色微水泥地面，沒有接縫', '#C4C0B9', 2]];
  const WC = [['米白', '#F3EDE3', '米白色牆面'], ['奶茶', '#D9C7B2', '淺奶茶色牆面'], ['淺灰', '#D5D3CF', '淺灰色牆面'], ['灰綠', '#B4BBA6', '低彩度灰綠色牆面'], ['深灰褐', '#8F857B', '深灰褐色牆面'], ['灰藍', '#BCC6CC', '低彩度淺灰藍色牆面'], ['陶土', '#CDA891', '低彩度陶土色牆面']];
  const ST = [['日式無印', '日式無印風，木質、棉麻、東西少'], ['北歐', '北歐風，明亮、簡單、淺木色'], ['奶油', '奶油風，柔和、暖色、圓潤'], ['現代簡約', '現代簡約風，線條乾淨、少量深色點綴'], ['侘寂', '侘寂風，樸素、低彩度、自然不平整的材質'], ['中古', '中古風，胡桃木色、復古、溫潤'], ['工業', '輕工業風，少量黑鐵和水泥質感'], ['美式', '簡約美式，線條端正、溫暖耐看'], ['飯店風', '現代飯店風，沉穩、對稱、有層次']];
  const WIN = [['', '不指定'], ['l', '左邊'], ['r', '右邊']];
  const SHOT = [['左上', '正面', '站在電視牆前面，平視沙發背牆，看得到整張沙發和左右留白'], ['右上', '斜角 45 度', '站在電視牆旁邊的角落，斜看沙發，看得到沙發側面和深度'], ['左下', '俯瞰', '從天花板正上方往下看整個客廳，沙發靠上方的牆，電視牆在下方'], ['右下', '坐在沙發看電視牆', '坐在沙發上的視線高度，看向電視牆']];
  /* 每件家具長什麼樣（照實品照寫）。生圖工具看圖會漏掉的，一定要用文字講：MODO 沒有腳 */
  const LOOK = {
    curva: '淺棕色木頭，下面是灰色金屬腳架', antup: '紅棕色木頭，圓角長方櫃身，四支圓錐木腳配金色腳套', antdr: '淺橡木色，圓角長方櫃身，四支圓錐木腳配銀色腳套', antro: '紅棕色木頭圓桌，下層是藤編層板，四支木腳配金色腳套', wwro: '淺橡木色圓桌面，三支斜木腳', pillar: '白色大理石圓桌面，香檳金色金屬圓錐底座',
    ant: '紅棕色木頭圓桌面，下層是藤編層板，四支木腳配金色腳套', cap: '淺橡木色圓桌面，黑色細桿，下面是圓頂柱形木底座', float: '米色洞石圓桌面，一支偏一側的銀色金屬柱，米色洞石圓底座', ww: '淺橡木色圓桌面，三支斜木腳',
    bw: '木頭桌面，黑色方管 C 形鐵架', monty: '淺木色長方托盤桌面，一側有黑色提把，黑色細鐵 C 形腳架', mork: '深棕色木頭桌面，一側一支深色金屬柱，長形金屬底板',
    modo: '淺橡木色方盒櫃，由左到右是窄、寬、窄三格，每格都是上下兩個抽屜，沒有把手；整個櫃底平貼地板，櫃子和地板之間沒有空隙', modo6: '淺橡木色方盒櫃，由左到右是門片、開放格、上下兩個寬抽屜、開放格、門片，沒有把手，開放格裡面也是同色木頭；整個櫃底平貼地板，櫃子和地板之間沒有空隙',
    blair: '淺橡木色，由左到右是兩片門、直立開放格、一片門，四支木腳', joyce: '淺橡木色，左右是直條紋捲門、中間兩層開放格，四支斜木腳', nora: '紅棕色木頭，左右門片、中間上面開放格下面一個抽屜，四支細木腳', berlin: '灰色櫃身，左右直條紋拉門、中間開放格，黑色細金屬腳', antony: '淺橡木色，左右直條紋捲門、中間上下兩個抽屜，四支圓錐木腳'
  }, FLAT = k => k === 'modo' || k === 'modo6';
  const PW = 1600, PH = 1200, INK = '#33291F', SUB = '#7A6653', LINE = '#8B7355', FONT = '"PingFang TC","Noto Sans TC",system-ui,sans-serif', f = (n, b) => `${b ? 600 : 400} ${n}px ${FONT}`;
  const zOf = o => modOf(o) ? [293, 3] : Room3D.plan({ ...o, force: 1 }).pick.z, fabs = o => KEY[o.sofa] ? REAL[KEY[o.sofa]] : Lib4.fabs(o.sofa, zOf(o), o.lr), fab = o => fabs(o).find(x => x.n === o.fab) || fabs(o).find(x => x.n === '貓抓布象牙白') || fabs(o)[0], hue = n => n.slice(-3);
  const key = (o, z) => z[3] ? `${z[0]}${o.lr ? '左' : '右'}` : String(z[0]), sideKey = (o, z, m) => z[3] && o.lr && m.sideL ? 'sideL' : 'side';
  const angle = (o, z) => { const a = ANGLE[o.sofa]?.[hue(fab(o).n)]; if (!a) return null; const k = key(o, z), near = a.m[k] ? k : a.m.all ? 'all' : z[3] ? '' : { 330: '290', 250: '221' }[z[0]]; return a.m[near] ? { f: a.f, m: a.m[near], open: a.open, same: near === k || near === 'all' && z[0] === 180 } : null };
  const furImg = k => ANGLE.cab[k] || Lib4.photo(k) || (REAL.fur.m[k = k === 'modo6_s' ? 'modo_s' : k] ? { f: REAL.fur.f, m: REAL.fur.m[k] } : null);
  const front = (o, z) => { const F = fab(o); if (modOf(o)) { const s = JSON.stringify([o.sofa, F.n, modOf(o)]), Q = Lib4.combo(o.sofa, F.n, modOf(o)); return { f: 'combo:' + s, m: [0, 0, Q.w, Q.h] } } return F.lib ? F.front : { f: F.f, m: F.m[key(o, z)] } }, look = x => x.k.startsWith('ot:') ? '跟沙發同布料、同顏色，' + x.x.look : Lib4.legLook(x.k, LOOK[x.k] || x.x.look),
    modOf = o => { const M = Lib4.MOD[o.sofa]; if (!M || !o.mod && !M.only) return null; if (o.mod) return o.mod; const max = Room3D.plan({ ...o, sofa: 'ele', force: 1 }).max, n = [2, 1].find(n => Lib4.modQ(o.sofa, { ...M.def, n }).sizes[0][0] <= Math.min(max, 300)); return { ...M.def, n: n || 0 } };   // 沙發正面照、家具外形文字
  const FC = h => h;   // 3D 的打光會改變顏色，這裡補回來
  const hex = o => fab(o).lib ? fab(o).c : ANGLE.hex[KEY[o.sofa]][fab(o).n], lum = h => [.3, .59, .11].reduce((s, k, i) => s + k * parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), 0), tone = o => { const l = lum(hex(o)); return l > 170 ? '淺色' : l > 110 ? '中間色' : '深色' };
  const cloth = o => { const n = fab(o).n; return /磨砂/.test(n) ? '霧面皮革，表面細緻、不反光' : /牛皮/.test(n) ? '皮革，表面細緻有自然光澤' : /麻/.test(n) ? '麻布，看得到粗細不一的編織紋' : /貓抓/.test(n) ? '霧面絨感布，沒有明顯織紋' : '布料，看得到細織紋' };
  const colorLine = o => `沙發是${tone(o)}的「${fab(o).n}」，${cloth(o)}。受光面色碼 ${hex(o)}，照附圖 4 的布料和色塊。不要變深、變淺，也不要偏粉、偏灰或偏黃。${nightHue(o)}`;
  const gk = o => [o.w, o.d, o.sofa, o.size, o.lr, o.tbl, o.c, o.tvm, o.cab, o.ot || '', o.mod ? JSON.stringify(o.mod) : ''].join();
  const lookR = (o, P) => o.xcs ? o.xcs === 'r' : P.L ? !!o.lr : o.win === 'l';   // 斜角從右前方拍。跟 room3d.js 同一條
  const room = o => { const r = room0(o), P = Room3D.plan(r); return P.hit && P.canGo && P.need <= P.gmax ? { ...r, gap: Math.ceil(P.need) } : r };   // 茶几會卡到往前的座位：自動往電視移
  const room0 = o => ({ ...o, lay: 0, up: 0, clean: 1, force: 1, fl4: (FL[o.fl] || FL[0])[3], wc: (WC[o.wall] || WC[0])[1], norug: !o.rug, fc: FC(hex(o)), gap: o.gapk && o.gapk === gk(o) ? o.gap : undefined, mq: modOf(o) ? Lib4.modQ(o.sofa, modOf(o)) : null, face: faceOf(o), ...ottOf(o) });
  /* 同款腳凳：接在左／右座位前，或放中間當茶几（這時不放茶几） */
  const opsOf = o => { if (modOf(o)) return ['m']; const z = zOf(o), t = Lib4.OTT[o.sofa]?.[o.ot]; return z[3] ? [o.lr ? 'r' : 'l', 'm'] : ['r', 'l', ...(t && t.w * 2 <= z[0] ? ['lr'] : []), 'm'] };
  const otOf = o => { const t = Lib4.OTT[o.sofa]?.[o.ot]; if (!t) return null; const l = opsOf(o); return { t, op: l.includes(o.op) ? o.op : l[0] } }, ottOf = o => { const t = otOf(o); return !t ? {} : t.op === 'm' ? { ott: t.t, tbl: '' } : { otm: { ...t.t, op: t.op } } };
  const faceOf = o => o.tbl === 'curva' ? 0 : o.face ? 1 : 0;   // Curva 開放格固定朝電視
  const sofaF = P => { const s = Form.sofa(P) || P.q.say; return s ? `外形：${s}。` : '' };
  const seat = P => P.q.u ? `${P.L ? `${P.n} 個坐墊（${P.n - 1} 個一般座位＋1 個貴妃位）` : `${P.n} 個坐墊`}，靠背和兩邊扶手是一整圈連在一起的ㄇ字型厚軟墊` : P.q.seat ? P.q.seat(P.pick.z) : P.L ? `${P.n} 個坐墊（${P.n - 1} 個一般座位＋1 個貴妃位）` : `${P.n} 個坐墊、${P.n} 個靠背`;
  const full = o => roomCm(o.w) && roomCm(o.d);

  /* 這個場景有哪些東西：配置圖、PDF、提示詞都讀這一份 */
  function items(o, P) {
    const l = [], add = (k, x, where, size) => l.push({ k, n: x.n, where, size, x }), rd = x => x.size || (x.d && !x.o ? `寬 ${x.w}、深 ${x.d}、高 ${x.h}` : `直徑 ${x.w}、高 ${x.h}`);
    if (P.t) add(P.t.tag ? 'ot:' + P.t.id : o.tbl, P.t, `沙發正前方，離沙發 ${P.gap} 公分`, rd(P.t));
    for (const i of new Set(P.ots.map(a => a.id + a.z))) { const l2 = P.ots.filter(a => a.id + a.z === i), a = l2[0]; add('ot:' + a.id, a, `${l2.length > 1 ? `${l2.length} 張，面向沙發時左右兩邊各一張` : `面向沙發時的${a.s === 'l' ? '左' : '右'}邊`}，緊靠${a.z > P.sd ? '往前接的座位' : '座位'}前緣，看起來像 ${l2.length > 1 ? 'U' : 'L'} 型，但和沙發是分開的兩件，中間有接縫，有自己的腳`, rd(a)) }
    if (P.L1) add(o.sl, P.L1, '面向沙發時的左邊，緊靠沙發扶手', rd(P.L1)); if (P.R1) add(o.sr, P.R1, '面向沙發時的右邊，緊靠沙發扶手', rd(P.R1));
    if (P.c) add(o.c, P.c, P.tuck ? '沙發前緣，底座塞進沙發底下，桌面在坐墊上方' : '沙發前緣，緊靠坐墊', `長 ${P.c.len}、寬 ${P.c.w}、高 ${P.c.h}`);
    if (P.cab) add(o.cab, P.cab, '靠電視牆', `寬 ${P.cab.w}、深 ${P.cab.d}、高 ${P.cab.h}`);
    return l;
  }
  const spare = P => [P.x0 - (P.L1 ? P.L1.w + 4 : 0), P.w - P.x0 - P.sw - (P.R1 ? P.R1.w + 4 : 0)].map(Math.round);
  /* ── 空間、光線、擺飾的選擇：只影響提示詞和參考圖，產品資料不受影響。欄位都用 x 開頭，存編號 ── */
  const TM = [['白天', '白天，中性自然光，白平衡準確，曝光明亮'], ['午後陽光', '下午，暖色陽光從窗戶斜照進來，地板和牆上有柔和的窗影，明亮'], ['陰天', '陰天，柔和的漫射自然光，影子很淡，整體乾淨明亮'], ['傍晚', '傍晚，窗外天色是深藍帶一點橘，室內燈已經打開'], ['晚上', '晚上，窗外是暗的夜景，室內只靠燈光照明']];
  const LC = [['黃光', '3000K 的暖黃光', '稍微偏暖'], ['自然光', '4000K 的自然光，不偏黃也不偏藍', ''], ['白光', '6000K 的白光，明亮俐落', '稍微偏冷']];
  const CL = [['平頂', '平的白色天花板，一盞簡單的吸頂燈'], ['間接照明', '天花板四周有間接照明燈帶'], ['崁燈', '平的白色天花板，幾顆小崁燈'], ['軌道燈', '白色天花板，一條黑色軌道燈']];
  const WK = [['大窗白紗', '一扇大窗和白色紗簾'], ['落地窗陽台', '整面落地窗和白色紗簾，外面是小陽台'], ['半腰窗捲簾', '一扇半腰窗，配米色捲簾，捲簾收在上方'], ['木百葉', '一扇大窗，配淺木色百葉簾']];
  const OS = [['一般牆', ''], ['開放式餐廳', '是開放式空間，沒有牆，只看得到一小角的簡單餐桌椅當背景，不要搶主角'], ['走道', '沒有整面牆，通往一條走道'], ['玻璃拉門', '是細黑框玻璃拉門，後面隱約是書房']];
  const BW = [['素牆', ''], ['木格柵', '做淺木色直條木格柵'], ['線板', '做簡單的線板造型，顏色跟牆面一樣'], ['灰泥', '做手刷灰泥質感，有很淡的紋理'], ['木飾板', '做整面平整的木紋飾板'], ['雙色牆', '下半面刷比牆色深一階的同色系，高度約 110 公分']];
  const TW = [['素牆', ''], ['石紋', '做整面淺灰色石紋板'], ['木格柵', '做淺木色直條木格柵'], ['木飾板', '做整面平整的木紋飾板'], ['灰泥', '做手刷灰泥質感']];
  const RG = [['不要', '不要地毯；'], ['淺色素面', '沙發前一張淺色素面地毯；'], ['幾何線條', '沙發前一張米白底、細線條幾何圖案的地毯；'], ['深灰短毛', '沙發前一張深灰色短毛地毯；'], ['麻編', '沙發前一張自然色麻編地毯；']];
  const DE = [['1', '一幅掛畫＋盆栽', 'one', 1], ['4', '兩幅小畫＋盆栽', 'two', 1], ['5', '圓鏡＋盆栽', 'mir', 1], ['2', '只掛畫', 'one', 0], ['3', '只盆栽', '', 1], ['0', '都不要', '', 0]];
  const PT = [['綠葉小樹', '綠葉小樹'], ['琴葉榕', '琴葉榕，大片橢圓葉'], ['龜背芋', '龜背芋，葉子有裂口'], ['虎尾蘭', '虎尾蘭，直立長葉'], ['橄欖樹', '橄欖樹，細小灰綠葉']];
  const LP = [['不放', ''], ['亞麻燈罩', '米白色亞麻圓筒燈罩、細木桿、圓形底座'], ['黑色細桿', '黑色細金屬桿、黑色小燈罩、圓形底座'], ['和紙燈', '高瘦的白色和紙燈籠造型']];
  const ART = { one: ['掛畫', '一幅掛畫：直式、寬 50 高 70 公分、淺木框、米色抽象圖案，掛在沙發正上方的牆面中間'], two: ['兩幅小畫', '兩幅一樣大的小掛畫：直式、各寬 40 高 50 公分、淺木細框、簡單線條圖案，左右並排掛在沙發正上方的牆面中間'], mir: ['圓鏡', '一面圓鏡：直徑 60 公分、細木框，掛在沙發正上方的牆面中間'] };
  const at = (L, v) => L[v] || L[0], deOf = o => DE.find(x => x[0] === String(o.dc0 ?? '1')) || DE[0], dark = o => +o.xtm >= 3, lc = o => at(LC, o.xlc), lamp = o => +o.xlp > 0;
  /* 盆栽、落地燈、掛畫：位置算死，並算出斜角鏡頭看不看得到。燈放窗戶對面那側、盆栽放窗戶那側；那側不到 45 公分就換邊，兩邊都不夠就不放 */
  function deco(o, P) {
    const [, , ak, wp] = deOf(o), [a, b] = spare(P), ok = { l: a >= 45, r: b >= 45 }, w = o.win || (a >= b ? 'l' : 'r'), x = w === 'l' ? 'r' : 'l';
    const put = s => { if (!s) return null; const d = Math.min(30, (s === 'l' ? a : b) / 2); return { s, x: s === 'l' ? d : P.w - d, z: 26 } }, ls = lamp(o) ? [x, w].find(s => ok[s]) : '', ps = wp ? [w, x].find(s => ok[s] && s !== ls) : '';
    const L = lookR(o, P), cx = L ? P.w - 14 : 14, cz = Math.max(60, P.end - 5), fx = P.cx + (L ? -.1 : .1) * P.sw - cx, fz = P.sd * .55 - cz, n = Math.hypot(fx, fz);   // 跟 room3d.js 斜角鏡頭同一組數字
    const D = { plant: put(ps), lamp: put(ls), art: ak ? { k: ak, x: P.cx, w: { one: 50, two: 88, mir: 60 }[ak], h: { one: 70, two: 50, mir: 60 }[ak], y: Math.min(P.q.h + 32, 150) } : null, on: dark(o) };
    for (const q of [D.plant, D.lamp]) if (q) { const dx = q.x - cx, dz = q.z - cz, f = (dx * fx + dz * fz) / n, side = (dx * -fz + dz * fx) / n; q.see = f > 0 && Math.abs(side) / f < .82 } return D;
  }
  const end = q => `背牆${q.s === 'l' ? '左' : '右'}端`;
  function decoSay(D, k) {
    const fl = [D.plant && ['盆栽', D.plant], D.lamp && ['落地燈', D.lamp]].filter(Boolean), an = D.art && ART[D.art.k][0]; if (!fl.length && !an) return '';
    if (k === 3) return `${[an, ...fl.map(x => x[0])].filter(Boolean).join('、')}在鏡頭後面，這格拍不到，不要另外補。`; if (k === 2) return `${fl.map(([n, q]) => `${n}在畫面${q.s === 'l' ? '左' : '右'}上角。`).join('')}${an ? `${an}貼在牆上，從上面幾乎看不到。` : ''}`;
    const see = [an, ...fl.filter(x => !k || x[1].see).map(([n, q]) => `${end(q)}的${n}`)].filter(Boolean), no = k ? fl.filter(x => !x[1].see).map(x => x[0]) : []; return `${see.length ? `看得到${see.join('、')}。` : ''}${no.length ? `${no.join('、')}在鏡頭外，拍不到。` : ''}`;
  }
  function decoText(o, D) {
    const l = []; if (D.art) l.push(ART[D.art.k][1]); if (D.plant) l.push(`一盆${at(PT, o.xpt)[1]}：高約 100 公分、白色圓盆，放在沙發${end(D.plant)}的地上`); if (D.lamp) l.push(`一盞落地燈：${at(LP, o.xlp)[1]}，高約 150 公分，立在沙發${end(D.lamp)}的地上，${D.on ? `開著，發出${lc(o)[1].split('，')[0]}` : '沒有開'}`);
    const no = [!D.art && '掛畫', !D.plant && '盆栽', !D.lamp && '落地燈'].filter(Boolean); return `${l.length ? l.join('。') + '。四格都是同樣這幾件，位置固定，不可以有的角度有、有的角度不見。' : ''}${no.length ? `不要放${no.join('、')}。` : ''}`;
  }
  const lightText = (o, D) => `${at(TM, o.xtm)[1]}。${dark(o) ? `燈光色溫一致，是${lc(o)[1]}；${at(CL, o.xcl)[0] === '平頂' ? '吸頂燈' : at(CL, o.xcl)[0]}${D.lamp ? '和落地燈都' : ''}開著，亮度足夠看清楚家具的顏色和細節，不要拍得太暗。` : '室內燈沒有開。'}四格的光線要一樣`;
  const winText = o => { if (!o.win) return dark(o) ? '' : '光線從畫面外的窗戶進來。'; const [a, b] = o.win === 'l' ? ['左', '右'] : ['右', '左']; return `面向沙發時，${a}邊的牆有${at(WK, o.xwk)[1]}${dark(o) ? `，窗外是${+o.xtm === 3 ? '傍晚的天色' : '夜景'}` : ''}。右下那格是轉身看電視牆，左右相反，同一扇窗在畫面${b}邊。` };
  const spaceText = o => { const s = o.win === 'r' ? '左' : '右', a = at(OS, o.xos)[1], b = at(BW, o.xbw)[1], t = at(TW, o.xtw)[1]; return `${at(CL, o.xcl)[1]}。${b ? `沙發背牆${b}。` : ''}${t ? `電視牆${t}。` : ''}${a ? `面向沙發時，${s}邊${a}；右下那格左右相反。` : ''}` };
  const nightHue = o => dark(o) ? `這是白天自然光下的顏色，照到${lc(o)[0]}可以${lc(o)[2] ? lc(o)[2] + '、' : ''}稍微變暗，但要看得出是同一個材質，不可以換成別的顏色。` : '';
  /* 一鍵情境：一次換掉整組空間和光線 */
  const z0 = { xtm: 0, xlc: 0, xcl: 0, xbw: 0, xtw: 0, xos: 0, xlp: 0, xpt: 0, xwk: 0, dc0: '1', rug: 1 }, SC = [
    ['白天無印', { st: 0, fl: 0, wall: 0 }], ['午後奶油', { st: 2, fl: 3, wall: 1, xtm: 1, xbw: 2, dc0: '5', xpt: 4 }], ['晚上黃光', { st: 0, fl: 0, wall: 0, xtm: 4, xlp: 1, xcl: 1, xbw: 1 }], ['飯店夜景', { st: 8, fl: 1, wall: 4, xtm: 4, xlp: 2, xcl: 1, xbw: 4, xtw: 1, xwk: 1, rug: 3, dc0: '2' }],
    ['北歐早晨', { st: 1, fl: 3, wall: 5, dc0: '4', xpt: 1, xwk: 1, rug: 2 }], ['侘寂灰泥', { st: 4, fl: 5, wall: 1, xtm: 2, xbw: 3, xtw: 4, dc0: '3', xpt: 4, rug: 4 }], ['中古傍晚', { st: 5, fl: 3, wall: 0, xtm: 3, xlp: 3, xwk: 3, xpt: 2, dc0: '4', rug: 4 }], ['現代白光', { st: 3, fl: 4, wall: 2, xtm: 4, xlc: 2, xcl: 3, xtw: 1, xlp: 2, xpt: 3, rug: 3 }], ['開放客餐廳', { st: 1, fl: 0, wall: 0, xos: 1, xtm: 0, xcl: 2, xpt: 1, xtw: 2 }]].map(([n, x]) => [n, { ...z0, ...x }]);
  const SCK = [...Object.keys(z0), 'st', 'fl', 'wall'], scOf = o => SC.findIndex(([, x]) => SCK.every(k => String(o[k] ?? z0[k] ?? 0) === String(x[k])));
  /* 隨機：從同一批選項抽，只避開會打架的（兩面牆都做滿、白天開燈） */
  function dice(o) {
    const r = n => Math.floor(Math.random() * n), x = { ...z0, xtm: r(TM.length), xlc: r(LC.length), xcl: r(CL.length), xbw: r(BW.length), xwk: r(WK.length), xpt: r(PT.length), st: r(ST.length), fl: r(FL.length), wall: r(WC.length), rug: r(RG.length), dc0: DE[r(DE.length)][0], xos: r(3) ? 0 : r(OS.length) };
    x.xtw = x.xbw ? 0 : r(TW.length); x.xlp = x.xtm >= 3 || !r(4) ? 1 + r(LP.length - 1) : 0; return scKey(x) === scKey(o) ? dice(o) : x;
  }
  const scKey = o => SCK.map(k => String(o[k] ?? 0)).join();
  /* 配置圖右邊的正面圖：掛畫、盆栽、落地燈 */
  function decoFront(g, { art: a, plant: p, lamp: l }, EX, q, y1) {
    const X = v => EX + v * q, Y = v => y1 - v * q; g.fillStyle = '#F4EFE6'; g.strokeStyle = '#B08F62'; g.lineWidth = 4;
    if (a) { if (a.k === 'mir') { g.beginPath(); g.arc(X(a.x), Y(a.y + 30), 30 * q, 0, 7); g.fill(); g.stroke() } else for (const [x, w] of a.k === 'two' ? [[a.x - 44, 40], [a.x + 4, 40]] : [[a.x - 25, 50]]) { g.fillRect(X(x), Y(a.y + a.h), w * q, a.h * q); g.strokeRect(X(x), Y(a.y + a.h), w * q, a.h * q) } say(g, ART[a.k][0], X(a.x), Y(a.y + a.h / 2) + 7, 20, INK, 1, 'center') }
    if (p) { g.fillStyle = '#8FA67C'; g.beginPath(); g.ellipse(X(p.x), Y(68), 19 * q, 32 * q, 0, 0, 7); g.fill(); g.fillStyle = '#E4DDD2'; g.fillRect(X(p.x - 12), Y(28), 24 * q, 28 * q); say(g, '盆栽', X(p.x), Y(64), 18, INK, 1, 'center') }
    if (l) { g.fillStyle = '#6B5A4A'; g.fillRect(X(l.x - 1), Y(125), 2.5 * q, 125 * q); g.fillRect(X(l.x - 13), Y(3), 26 * q, 3 * q); g.fillStyle = '#F3DFA9'; g.fillRect(X(l.x - 17), Y(150), 34 * q, 28 * q); say(g, '燈', X(l.x), Y(136) + 7, 18, INK, 1, 'center') }
  }
  /* 選項畫面：常用的直接看得到，其他收起來 */
  const pickd = (L, v) => at(L, v)[0], opts = L => L.map((x, k) => [k, x[0]]), tip = t => `<p class="hint">${t}</p>`, fold = (o, k, t, sum, h) => `<details class="g4d" data-d="${k}"${(o.xop || '').includes(k) ? ' open' : ''}><summary><b>${t}</b><small>${sum}</small></summary>${h}</details>`;
  const foldBind = (el, o, save) => el.addEventListener('toggle', e => { const k = e.target.dataset?.d; if (!k) return; const s = new Set(o.xop || ''); e.target.open ? s.add(k) : s.delete(k); o.xop = [...s].join(''); save() }, true);
  function lookUI(o, P, has, row, seg) {
    const D = has ? deco(o, P) : null, wp = deOf(o)[3], s = scOf(o), box = (...a) => fold(o, ...a), p = tip;
    const miss = D && [lamp(o) && !D.lamp && '落地燈', wp && !D.plant && '盆栽'].filter(Boolean);
    return `<section class="card"><h2>5 換個樣子</h2>${p('一鍵情境，產品不會變')}<div class="scroll" data-r="sc">${SC.map((x, k) => `<button type="button" class="chip${k === s ? ' on' : ''}" data-sc="${k}" aria-pressed="${k === s}">${x[0]}</button>`).join('')}</div><button type="button" class="btn line" data-dice style="width:100%;margin-top:12px">隨機換一組</button>
      ${p('時段')}${row('xtm', opts(TM), o.xtm || 0)}${dark(o) ? p('燈光顏色') + seg('xlc', LC.map((x, k) => [k, `${x[0]}<small>${['3000K', '4000K', '6000K'][k]}</small>`]), o.xlc || 0) : ''}${p('落地燈')}${row('xlp', opts(LP), o.xlp || 0)}${miss?.length ? `<p class="hint g4t">左右沒有 45 公分以上的空位，${miss.join('和')}不會放。</p>` : ''}
      ${box('a', '風格和顏色', `${pickd(ST, o.st)}・${pickd(FL, o.fl)}・${pickd(WC, o.wall)}`, p('風格') + row('st', opts(ST), o.st || 0) + p('地板') + row('fl', opts(FL), o.fl || 0) + p('牆色') + row('wall', WC.map((x, k) => [k, `<i style="background:${x[1]}"></i>${x[0]}`]), o.wall || 0))}
      ${box('b', '窗戶和格局', `${o.win ? (o.win === 'l' ? '左邊' : '右邊') + pickd(WK, o.xwk) : '窗戶不指定'}・${pickd(OS, o.xos)}`, p('窗戶（面向沙發時）') + seg('win', WIN, o.win || '') + (o.win ? p('窗戶樣子') + row('xwk', opts(WK), o.xwk || 0) : '') + p(`${o.win === 'r' ? '左' : '右'}邊（面向沙發時）`) + row('xos', opts(OS), o.xos || 0) + p('斜角從哪邊拍') + seg('xcs', [['', '自動'], ['l', '左前方'], ['r', '右前方']], o.xcs || ''))}
      ${box('c', '牆面和天花板', `${pickd(BW, o.xbw)}・${pickd(TW, o.xtw)}・${pickd(CL, o.xcl)}`, p('沙發背牆') + row('xbw', opts(BW), o.xbw || 0) + p('電視牆') + row('xtw', opts(TW), o.xtw || 0) + p('天花板') + row('xcl', opts(CL), o.xcl || 0))}
      ${box('d', '擺飾', `${deOf(o)[1]}・地毯${pickd(RG, o.rug)}`, p('牆上和盆栽') + row('dc0', DE.map(x => [x[0], x[1]]), deOf(o)[0]) + (wp ? p('植物') + row('xpt', opts(PT), o.xpt || 0) : '') + p('地毯') + row('rug', opts(RG), +o.rug || 0))}</section>`;
  }
  /* ── 提示詞共用的寫法（客廳、主臥都用）：鏡頭寫焦段和高度、牆邊由左到右寫公分、物件寫數量、光只有一個方向 ── */
  /* 說明頁：字固定 24，內容多就把頁面拉長，不縮字 */
  const tPage = (t, s) => { const g0 = page(t)[1]; g0.font = f(24); const l = wrap(g0, s, PW - 120), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = PW; c.height = Math.max(PH, 190 + l.length * 37); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); say(g, t, 60, 82, 40, INK, 1); l.forEach((x, k) => say(g, x, 60, 150 + k * 37, 24, INK, /^【/.test(x) && x.length < 12)); return c };
  const mm = t => [20, 24, 28, 35, 50].reduce((a, b) => Math.abs(b - 18 / t) < Math.abs(a - 18 / t) ? b : a), lens = (t, y) => `${mm(t)}mm 鏡頭，離地 ${Math.round(y)} 公分`;
  /* 牆邊由左到右：L＝[{n,x,w}]，W＝牆的左右端 [a,b]，add＝站在空位裡的盆栽和燈，flip＝從對面看，左右相反 */
  function strip(L, [a, b], add = [], flip) {
    const S = [...L].sort((p, q) => p.x - q.x), out = []; let e = a; const gap = to => { const g = Math.round(to - e), s = add.filter(q => q && q.x >= e && q.x <= to).map(q => q.n); if (g > 2 || s.length) out.push(`空 ${Math.max(g, 0)}${s.length ? `（地上放${s.join('、')}）` : ''}`) };
    for (const q of S) { gap(q.x); out.push(`${q.n}（寬 ${q.w}）`); e = q.x + q.w } gap(b); return (flip ? out.reverse() : out).join('｜');
  }
  const count = L => L.filter(Boolean).map(([n, c = 1, u = '件']) => `${n} ${c} ${u}`).join('、');
  /* 主光只有一個。win＝窗在哪邊，turn＝右下那格是不是轉身看另一面牆 */
  const sunText = (o, win, turn) => { if (dark(o)) return ''; const [a, b] = win === 'l' ? ['左', '右'] : ['右', '左']; return win ? `主光只有一個，從${a}邊的窗戶照進來，靠窗那側比較亮，家具的影子落向${b}邊。${turn ? `右下那格轉了身，光改從畫面${b}邊進來。` : ''}` : '主光只有一個，是畫面外窗戶進來的柔光，四格的影子方向一致。' };
  const SHOOT = '像用全片幅相機、腳架拍的真實室內照片：牆角和櫃子的垂直線保持垂直，木頭看得到細木紋，布料看得到織紋。每支腳都踩在地板上，腳邊有淡淡的接觸影子；家具不飄起來、不穿進牆裡、不互相重疊；實品照裡懸空、開放的地方照樣留空，不要補滿。', TOPV = '鏡頭在房間正中央上方，垂直往下 90 度，像拿掉天花板的平面圖。只看得到家具的頂面和地板，四面牆縮成外框的細邊，看不到牆的正面，家具不要傾斜或躺平';
  const RANK = '如果沒辦法全部做到，照這個順序顧好：先是家具的外形、顏色、數量，再來是四格的位置一致，最後才是牆面和擺飾，牆面可以畫簡單一點。';
  function scene(o, P) {   // 給 view4.js 算每件家具在畫面哪裡；鏡頭跟 room3d.js 的 aim() 同一組數字
    const D = deco(o, P), I = [], add = (n, x, w, h, z, d, e) => I.push({ n, b: [x, x + w, 0, h, z, z + d], ...e }), L = lookR(o, P), w = P.w, sd = P.sd, cbx = P.cab ? Math.max(4, Math.min(w - P.cab.w - 4, P.tvx - P.cab.w / 2)) : 0;
    add('沙發', P.x0, P.sw, P.q.h, 0, sd, { main: 1, on: [0, 1, 2] }); P.cells.filter(k => k.ch).forEach(k => add(P.q.cells ? '沙發往前接的座位' : '貴妃位', k.x, k.w, P.q.sh, sd, (k.out || P.out) - sd)); if (P.t) add(P.t.tag || '茶几', P.tx - P.t.w / 2, P.t.w, P.t.h, P.tz, P.t.d); P.ots.forEach(a => add('腳凳', a.x, a.w, a.h || 42, a.z, a.d));
    if (P.L1) add('左邊的邊几', P.x0 - 2 - P.L1.w, P.L1.w, P.L1.h, 45 - (P.L1.d || P.L1.w) / 2, P.L1.d || P.L1.w, { on: [0, 1, 2] }); if (P.R1) add('右邊的邊几', P.x0 + P.sw + 2, P.R1.w, P.R1.h, 45 - (P.R1.d || P.R1.w) / 2, P.R1.d || P.R1.w, { on: [0, 1, 2] }); if (P.c) add('塞進沙發的邊几', P.cxx - P.c.w / 2, P.c.w, P.c.h, P.cz, P.c.len);
    if (P.cab) add('電視櫃', cbx, P.cab.w, P.cab.h, P.end, P.cab.d, { foot: 1 }); I.push({ n: '電視', b: [P.tvx - P.tw / 2, P.tvx + P.tw / 2, P.ty - P.th / 2, P.ty + P.th / 2, P.d - P.off, P.d - P.off + 4], foot: 1, sub: 1 }); if (D.plant) add('盆栽', D.plant.x - 17, 34, 100, D.plant.z - 17, 34, { on: [0, 1, 2] }); if (D.lamp) add('落地燈', D.lamp.x - 17, 34, 150, D.lamp.z - 17, 34, { on: [0, 1, 2] });
    const HO = [], s1 = o.win === 'r' ? 'l' : 'r', hb = (s, z0, z1, y0, y1) => [s === 'l' ? -2 : w - 2, s === 'l' ? 2 : w + 2, y0, y1, z0, z1]; if (o.win) { const [z, l] = Shell.winZ(o, P.d); HO.push({ n: '窗戶', s: o.win, t: `有${at(WK, o.xwk)[1]}`, b: hb(o.win, z, z + l, ...Shell.winY(o)) }) }
    if (+o.xos) HO.push({ n: ['', '開放式餐廳', '走道口', '玻璃拉門'][+o.xos], s: s1, t: ['', '是打開的，連到餐廳，只看得到一小角的簡單餐桌椅當背景', '有一個走道口，後面是走道', '是細黑框玻璃拉門，後面隱約是書房'][+o.xos], b: hb(s1, ...Shell.openZ(o, P.d), 0, 215) });
    return { room: '客廳', holes: HO, w, d: P.d, back: '沙發背牆', front: '電視牆', main: '沙發', L, items: I, c: [{ p: [w / 2, 125, Math.max((P.L ? P.out + 40 : sd) + 290, w + 12)], a: [w / 2, 84, sd], t: .5 }, { p: [L ? w - 14 : 14, 155, Math.max(60, P.end - 5)], a: [P.cx + (L ? -.1 : .1) * P.sw, 38, sd * .55], t: .92 }, null, { p: [P.cx, 112, HEAD + 4], a: [P.tvx, P.ty * .8 + 15, P.d], t: Math.tan(29 * Math.PI / 180) * 4 / 3 }] };
  }
  function extra(o, P, k) {
    const D = deco(o, P), c1 = scene(o, P).c[1]; for (const [q, h] of [[D.plant, 100], [D.lamp, 150]]) if (q) q.see = !!View4.span(c1, [q.x - 17, q.x + 17, 0, h, q.z - 17, q.z + 17]);
    const L = lookR(o, P), face = P.t && !P.t.tag && Lib4.FACE[o.tbl], cam = ['站在電視牆前面，正對沙發背牆，鏡頭保持水平，沙發整張入鏡', `站在電視牆旁邊的${L ? '右' : '左'}邊角落，斜看沙發，看得到沙發的${L ? '右' : '左'}側面和深度`, `從正上方垂直往下看，只看得到家具的頂面和地板。沙發背靠畫面上方的牆，電視牆在畫面下方${P.q.u ? '。' + Form.TOPU : ''}`, `坐在沙發上的視線高度，看得到${[P.cab && P.cab.n, `${P.tv} 吋電視`].filter(Boolean).join('、')}${P.t ? `，${P.t.n}在畫面前方` : ''}。沙發在鏡頭後面，最多只看到坐墊前緣`];
    return `${cam[k]}。${face && k !== 2 ? `茶几看到的是${(k === 3) === !faceOf(o) ? '有把手' : '整格開放'}的那一面${(k === 3) !== !faceOf(o) ? '，裡面看得到木頭背板，不是中空' : ''}。` : ''}${decoSay(D, k)}`;
  }
  function words(o, P, k) {
    const DC = deco(o, P), FA = P.t && Lib4.FACE[o.tbl], face = FA && !P.t.tag && (faceOf(o) ? [FA[1], FA[0]] : FA), legs = Lib4.sofaLeg(o.sofa, P.pick.z, fab(o).n);
    const it = items(o, P), [a, b] = spare(P), wall = WC[o.wall] || WC[0], act = P.elec ? P.q.act === 'slide' ? '所有坐面都收回去、前緣切齊，不要滑出來' : '腳托收起、靠背立起，不要躺平' : '', lampN = P.L1 && P.R1 ? '左邊邊几' : P.L1 || P.R1 ? '邊几' : '', mir = DC.art?.k === 'mir', tvAt = P.off === SCREEN ? '放在電視櫃上' : '掛在牆上';
    const add = [DC.plant && { n: '盆栽', x: DC.plant.x }, DC.lamp && { n: '落地燈', x: DC.lamp.x }];
    const row = [P.L1 && { n: P.L1.n, x: P.x0 - P.L1.w - 2, w: P.L1.w }, { n: '沙發', x: P.x0, w: P.sw }, P.R1 && { n: P.R1.n, x: P.x0 + P.sw + 2, w: P.R1.w }].filter(Boolean);
    const all = count([['沙發', 1, '張'], ...it.map(x => [x.n, +(x.where.match(/^(\d+) 張/)?.[1] || 1)]), ['電視', 1, '台'], +o.rug && ['地毯', 1, '張'], lampN && ['小檯燈', 1, '盞'], DC.art && (DC.art.k === 'two' ? ['小掛畫', 2, '幅'] : mir ? ['圓鏡', 1, '面'] : ['掛畫', 1, '幅']), DC.plant && ['盆栽', 1, '盆'], DC.lamp && ['落地燈', 1, '盞']]);
    const g3 = `朝沙發那面：${face?.[0]}`, g4 = `朝電視那面：${face?.[1]}`;
    return View4.words({
      R: '客廳', S: scene(o, P), T: SHOT, see: m => extra(o, P, m), all: `${all}${+o.xos === 1 ? '（餐廳那一小角的桌椅只當背景，不算在內）' : ''}`,
      pos: `沙發背靠牆，左邊空 ${a}、右邊空 ${b} 公分${P.L1 || P.R1 ? '（已扣邊几）' : ''}。沙發背牆由左到右，單位公分：${strip(row, [0, P.w], add)}。`,
      body: `【沙發】PDF 附圖 3 是外形，附圖 4 是扶手、車線、布料和顏色。${P.q.n}，${fab(o).n}，寬 ${P.sw}、深 ${P.sd}${P.L ? `（${P.q.cells ? '往前接的地方，最長' : '貴妃位'}深 ${P.out}）` : ''}、高 ${P.q.h} 公分，${seat(P)}${P.L && !P.q.cells ? `，貴妃在${o.lr ? '左' : '右'}邊` : ''}。${sofaF(P)}腳：${legs}。${act ? act + '。實品照裡如果有腳托或坐面伸出來，生圖時要收回去。' : ''}
沙發顏色：${colorLine(o)}
${it.length ? `【其他家具】PDF 附圖 5 是實品照，每件都有各個角度和特寫。哪個鏡頭看到哪一面，就照那一面。\n${it.map(x => `・${x.n}：${look(x)}。${x.size} 公分，${x.where}。`).join('\n')}\n` : ''}${Form.PLUS}
腳不要畫錯：每件家具的腳，形狀、支數、顏色都不一樣，照上面「腳：」寫的和實品照，不要互相混用。有腳的家具，櫃身和地板中間是空的，不要補成落地的櫃子。${P.cab && FLAT(o.cab) ? '電視櫃沒有櫃腳，整個櫃底平貼地板。' : ''}門片、抽屜的數量不要自己改。
【電視】${P.tv} 吋，${tvAt}，螢幕關著，是全黑的霧面，沒有畫面。
${face ? `【茶几】正反兩面不一樣，不可以畫成一樣。${k == null ? `${g3}。${g4}。左上、右上看到的是朝電視那面，右下看到的是朝沙發那面。` : k === 3 ? `這個角度看到的是${g3}。` : `這個角度看到的是${g4}。`}開放格是有背板的櫃子，不是中空的框，不可以透過它看到後面。${o.tbl === 'curva' ? '左右兩端的短邊也是直條紋木雕，不是平的木板。' : ''}\n` : ''}【擺飾】${at(RG, o.rug)[1]}${lampN ? lampN + `上一盞小檯燈，${dark(o) ? '開著' : '沒有開'}；` : ''}${decoText(o, DC)}${mir ? '圓鏡平貼在牆上，鏡面只映出對面的淺色牆，沒有人和相機。' : ''}`,
      room: `${(FL[o.fl] || FL[0])[1]}，${wall[2]}，${(ST[o.st] || ST[0])[1]}；風格只影響材質和氣氛，不要因為風格多加東西。${at(CL, o.xcl)[1]}。${at(BW, o.xbw)[1] ? `沙發背牆${at(BW, o.xbw)[1]}。` : ''}${at(TW, o.xtw)[1] ? `電視牆${at(TW, o.xtw)[1]}。` : ''}${o.win && dark(o) ? `窗外是${+o.xtm === 3 ? '傍晚的天色' : '夜景'}。` : ''}`,
      light: `${lightText(o, DC)}。${sunText(o, o.win, 1)}沙發要看得出原本的顏色。`, check: `沙發坐墊數量、扶手和腳；${P.q.u ? '沙發的扶手和靠背是不是一樣高、轉角連在一起；' : ''}${it.length ? '其他家具的門片、抽屜和腳；' : ''}`
    }, k);
  }

  /* ── 畫 PDF 的每一頁 ── */
  const cache = {}, packs = {}, packOf = u => { const [d, n] = u.split('/'); if (d === 'angle') return n.startsWith('fab') ? 'a-fab' : n[0] === 'p' ? 'a-puffy' : 'a-other'; const m = n.match(/^b(\d+)/); if (d === 'det') return n; if (n[0] === 'x') return 'b-' + n[1]; return m ? 'b-' + Math.floor(m[1] / 7) : 'b-item' },
    unpack = async u => { const k = packOf(u), l = await (packs[k] ||= fetch(`pack/${k}.json`).then(r => { if (!r.ok) throw new Error('圖沒載到 ' + k); return r.json() }).catch(e => { delete packs[k]; throw e })); return 'data:image/webp;base64,' + l[u] },
    load = u => cache[u] ||= u.startsWith('combo:') ? comboImg(u.slice(6)).catch(e => { delete cache[u]; throw e }) : (/^(angle|bed|det)\//.test(u) ? unpack(u) : Promise.resolve(u)).then(s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('圖沒載到 ' + u)); i.src = s })).catch(e => { delete cache[u]; throw e });
  const page = t => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, PW, PH); g.fillStyle = INK; g.font = f(40, 1); g.textBaseline = 'alphabetic'; g.fillText(t, 60, 82); return [c, g] };
  const put = (g, i, m, x, y, w, h, low) => { m ||= [0, 0, i.width, i.height]; const k = Math.min(w / m[2], h / m[3]), a = m[2] * k, b = m[3] * k; g.drawImage(i, m[0], m[1], m[2], m[3], x + (w - a) / 2, low ? y + h - b : y + (h - b) / 2, a, b) };
  const wrap = (g, t, w) => t.split('\n').flatMap(s => { const l = []; let q = ''; for (const ch of s) { if (g.measureText(q + ch).width > w && !'，。、；：）」'.includes(ch)) { l.push(q); q = ch } else q += ch } l.push(q); return l });
  const say = (g, t, x, y, n = 26, c = INK, b, al = 'left') => { g.fillStyle = c; g.font = f(n, b); g.textAlign = al; g.fillText(t, x, y); g.textAlign = 'left' };
  function dim(g, x1, y1, x2, y2, t) {   // 尺寸線＋白底字
    const v = Math.abs(x1 - x2) < 1, L = Math.hypot(x2 - x1, y2 - y1); if (L < 6) return; g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);[[x1, y1], [x2, y2]].forEach(([x, y]) => { v ? (g.moveTo(x - 8, y), g.lineTo(x + 8, y)) : (g.moveTo(x, y - 8), g.lineTo(x, y + 8)) }); g.stroke();
    g.font = f(24, 1); const w = g.measureText(t).width + 12, x = (x1 + x2) / 2, y = (y1 + y2) / 2, out = v ? L < 34 : L < w + 8; const tx = v ? (out ? x + w / 2 + 12 : x) : x, ty = v ? y : out ? y - 26 : y; g.fillStyle = '#FFFFFF'; g.fillRect(tx - w / 2, ty - 16, w, 32); say(g, t, tx, ty + 9, 24, INK, 1, 'center');
  }
  const pText = (o, P) => tPage('AI 四宮格　請照這份附件生圖', words(o, P));
  async function pShots(o, P) {
    return View4.basePage(await Room3D.shots({ ...room(o), dc: deco(o, P), sh: o }, 1280, 960), SHOT);
  }
  async function pPlan(o, P) {
    const [c, g] = page('附圖 2　配置圖：照公分等比例'), z = Math.min(640 / P.w, 900 / P.d), X = 140 + (640 - P.w * z) / 2, Y = 180, px = v => X + v * z, py = v => Y + v * z;
    const box = (x, y, w, d, t, fill = '#EFE6DA', rd) => { g.fillStyle = fill; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); rd ? g.ellipse(px(x + w / 2), py(y + d / 2), w * z / 2, d * z / 2, 0, 0, 7) : g.rect(px(x), py(y), w * z, d * z); g.fill(); g.stroke(); if (t) { let n = 22; g.font = f(n, 1); while (n > 14 && g.measureText(t).width > w * z - 6) g.font = f(--n, 1); if (g.measureText(t).width <= w * z - 2) say(g, t, px(x + w / 2), py(y + d / 2) + 8, n, INK, 1, 'center') } };
    g.fillStyle = '#FAF7F2'; g.fillRect(X, Y, P.w * z, P.d * z); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(X, Y, P.w * z, P.d * z);
    if (o.rug) { const w = Math.min(P.sw * .85, P.w - 30), y = P.sd - 25, d = Math.min(170, P.end - y - 8); if (d > 50) { g.fillStyle = '#F1EBE0'; g.fillRect(px(P.cx - w / 2), py(y), w * z, d * z) } }
    const main = fab(o).c, tone = main + '66'; box(P.x0, 0, P.sw, P.sd, '', tone); P.cells.forEach(k => { if (k.ch) box(k.x, 0, k.w, k.out || P.out, '', tone) }); g.strokeStyle = LINE; g.lineWidth = 1.5; P.cells.forEach(k => g.strokeRect(px(k.x), py(22), k.w * z, ((k.ch ? k.out || P.out : P.sd) - 22) * z)); if (P.q.one) { P.q.one.slice(1).forEach(p => { g.lineWidth = 3; g.beginPath(); g.moveTo(px(P.x0 + p.x), py(0)); g.lineTo(px(P.x0 + p.x), py(P.sd)); g.stroke() }); P.q.one.forEach(p => say(g, String(p.w), px(P.x0 + p.x + p.w / 2), py(P.sd) - 12, 20, INK, 1, 'center')); P.cells.forEach(k => { if (k.ch && k.out > P.sd) { g.beginPath(); g.moveTo(px(k.x), py(P.sd)); g.lineTo(px(k.x + k.w), py(P.sd)); g.stroke() } }) }
    say(g, `${P.q.n} ${P.sw}`, px(P.cx), py(P.sd / 2) + 10, 26, INK, 1, 'center');
    if (P.L1) box(P.x0 - 2 - P.L1.w, 45 - P.L1.w / 2, P.L1.w, P.L1.d || P.L1.w, '邊几', '#F6EFE4', !P.L1.d); if (P.R1) box(P.x0 + P.sw + 2, 45 - P.R1.w / 2, P.R1.w, P.R1.d || P.R1.w, '邊几', '#F6EFE4', !P.R1.d);
    if (P.c) box(P.cxx - P.c.w / 2, P.cz, P.c.w, P.c.len, '邊几', '#F6EFE4'); if (P.t) box(P.tx - P.t.w / 2, P.tz, P.t.w, P.t.d, P.t.tag || '茶几', P.t.tag ? tone : '#EADBC5', P.t.o); P.ots.forEach(a => box(a.x, a.z, a.w, a.d, '腳凳', tone)); if (P.t && Lib4.FACE[o.tbl] && !P.t.tag) { const u = faceOf(o); say(g, u ? '開放格' : '把手面', px(P.tx), py(P.tz) + 22, 18, '#A33A28', 1, 'center'); say(g, u ? '把手面' : '開放格', px(P.tx), py(P.tz + P.t.d) - 8, 18, '#A33A28', 1, 'center') }
    const cbx = P.cab ? Math.max(4, Math.min(P.w - P.cab.w - 4, P.tvx - P.cab.w / 2)) : 0; if (P.cab) { box(cbx, P.end, P.cab.w, P.cab.d, '', '#EADBC5'); say(g, '電視櫃', px(cbx) + 4, py(P.end) - 10, 22, INK, 1) } g.fillStyle = '#2B2A29'; g.fillRect(px(P.tvx - P.tw / 2), py(P.d - P.off), P.tw * z, Math.max(5, 4 * z));
    dim(g, X, Y - 36, X + P.w * z, Y - 36, `牆寬 ${P.w}`); dim(g, X - 62, Y, X - 62, Y + P.d * z, `深 ${P.d}`); const [a, b] = spare(P), yy = py(P.sd + 9);
    if (a > 0) dim(g, X, yy, px(a), yy, String(a)); if (b > 0) dim(g, px(P.w - b), yy, X + P.w * z, yy, String(b));
    if (P.t) { const x0 = P.t.o ? 0 : P.t.w * .3, on = s => P.ots.some(a => P.tx + s > a.x - 12 && P.tx + s < a.x + a.w + 12), x = px(P.tx + (on(x0) && !on(-x0) ? -x0 : x0)); dim(g, x, py(P.sd), x, py(P.tz), String(P.gap)); dim(g, x, py(P.tz + P.t.d), x, py(P.end), String(P.walkT)) } else dim(g, px(P.cx), py(P.L ? P.sd : P.sd), px(P.cx), py(P.end), String(r1(P.end - P.sd)));
    const DC = deco(o, P); for (const [n, q, c] of [['盆栽', DC.plant, '#B9C9A8'], ['燈', DC.lamp, '#F3DFA9']]) if (q) { box(q.x - 16, q.z - 16, 32, 32, '', c, 1); say(g, n, px(q.x), py(q.z) + 7, 18, INK, 1, 'center') }
    say(g, '上方＝沙發背牆　下方＝電視牆', X + P.w * z / 2, Y + P.d * z + 44, 24, SUB, 0, 'center');
    /* 右邊：兩面牆的正面，實品照照寬度縮放 */
    const q = Math.min(640 / P.w, 400 / 240), EX = 900 + (640 - P.w * q) / 2, wallAt = (y, t) => { g.fillStyle = '#F7F4EF'; g.fillRect(EX, y, P.w * q, 240 * q); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(EX, y, P.w * q, 240 * q); say(g, t, EX + P.w * q / 2, y - 14, 24, SUB, 0, 'center'); return y + 240 * q };
    g.globalCompositeOperation = 'source-over'; const stand = (i, m, x, w, y) => { m ||= [0, 0, i.width, i.height]; const h = m[3] * w / m[2]; g.globalCompositeOperation = 'multiply'; g.drawImage(i, m[0], m[1], m[2], m[3], EX + x * q, y - h * q, w * q, h * q); g.globalCompositeOperation = 'source-over' };
    const F = front(o, P.pick.z), S = await load(F.f), y1 = wallAt(150, `沙發背牆：寬 ${P.w}，高約 240`); stand(S, F.m, P.x0, P.sw, y1);
    for (const [k, s, x] of [[o.sl, P.L1, P.L1 && P.x0 - 2 - P.L1.w], [o.sr, P.R1, P.x0 + P.sw + 2]]) if (s) { const u = furImg(k); stand(await load(u.f), u.m, x, s.w, y1) }
    decoFront(g, DC, EX, q, y1);
    dim(g, EX + P.x0 * q, y1 + 30, EX + (P.x0 + P.sw) * q, y1 + 30, `沙發 ${P.sw}`);
    const y2 = wallAt(y1 + 120, `電視牆：${P.tv} 吋電視寬約 ${r5(P.tw)}`); if (P.cab) { const u = furImg(o.cab); g.globalCompositeOperation = 'multiply'; stand(await load(u.f), u.m, P.w - cbx - P.cab.w, P.cab.w, y2); g.globalCompositeOperation = 'source-over'; dim(g, EX + (P.w - cbx - P.cab.w) * q, y2 + 30, EX + (P.w - cbx) * q, y2 + 30, `電視櫃 ${P.cab.w}`) }
    g.fillStyle = '#1D1C1B'; g.fillRect(EX + (P.w - P.tvx - P.tw / 2) * q, y2 - (P.ty + P.th / 2) * q, P.tw * q, P.th * q); return c;
  }
  /* ── 附圖 3～5：每件產品的各個角度＋細節特寫（圖和索引由 make_det.py 產生） ── */
  const cell = async (g, u, t, x, y, w, h) => { const i = await load(u.f); put(g, i, u.m, x, y, w, h - 44); let n = 24; g.font = f(n, 1); while (n > 16 && g.measureText(t).width > w) g.font = f(--n, 1); say(g, t, x + w / 2, y + h - 12, n, INK, 1, 'center') };
  const rowOf = async (g, l, y, h, X = 60, W = 1480, gap = 24) => { const w = (W - gap * (l.length - 1)) / l.length; for (let k = 0; k < l.length; k++) await cell(g, l[k][0], l[k][1], X + k * (w + gap), y, w, h) };
  async function comboImg(s) {   // 自己拼：照件數和順序，把實品照接起來；每公分 4 px
    const [k, n, m] = JSON.parse(s), c = document.createElement('canvas'), Q = Lib4.combo(k, n, m); c.width = Q.w; c.height = Q.h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, Q.w, Q.h);
    for (const p of Q.l) { const i = await load(p.f); g.globalCompositeOperation = 'source-over'; if (p.top) { g.fillStyle = '#fff'; g.fillRect(p.x + p.w * .08, p.y + p.h * .12, p.w * .84, p.h * .8) } g.globalCompositeOperation = 'multiply'; g.drawImage(i, p.x, p.y, p.w, p.h) } g.globalCompositeOperation = 'source-over'; return c;
  }
  async function pSofa(o, P) {
    const F = fab(o), z = P.pick.z, D = Lib4.sofaDet(o.sofa, F.n), [c, g] = page(`附圖 3　沙發實品照：${P.q.n}${P.q.cells ? ' 自己拼' : ''} ${F.n} ${P.sw}`), S = front(o, z), l = [];
    const top = `寬 ${P.sw}・深 ${P.sd}${P.L ? `（${P.q.cells ? '往前最長' : '貴妃'} ${P.out}）` : ''}・高 ${P.q.h}・座高 ${P.q.sh} 公分　${seat(P)}`; let n = 27; g.font = f(n); while (n > 14 && g.measureText(top).width > 1480) g.font = f(--n); say(g, top, 60, 130, n, SUB);
    if (P.q.cells) {
      const H = P.q.one.length > 3 ? 390 : 420; put(g, await load(S.f), S.m, 60, 150, 1480, H, 1); say(g, '正面：用實品照接起來的，幾件、順序、寬窄以這張為準' + (P.q.one.some(p => p.f) ? '；前面再接的座位或腳凳沒畫進來，位置看附圖 1、2' : '（接縫自然就好）'), PW / 2, 150 + H + 38, 26, INK, 1, 'center');
      const E = Lib4.pieces(o.sofa, F.n, P.q.one), A = E.flatMap(e => e.f.map((u, k) => [{ f: u }, k ? `${e.t}・斜角` : e.t])), y = 210 + H, turned = P.cells.some(k => k.side) && Lib4.kumoU; if (turned) A.push([{ f: turned }, '往前接單人位的樣子（示範，件數不同）']);
      const cut = A.length > 5 ? Math.ceil(A.length / 2) : A.length, h = (1180 - y) / (A.length > 5 ? 2 : 1); await rowOf(g, A.slice(0, cut), y, h); if (cut < A.length) await rowOf(g, A.slice(cut), y + h, h); return c;
    }
    g.font = f(23); const TF = wrap(g, sofaF(P), 1480); TF.forEach((s, j) => say(g, s, 60, 166 + j * 31, 23)); const yF = 150 + TF.length * 31; put(g, await load(S.f), S.m, 160, yF, 1280, 650 - yF); say(g, o.sofa === 'p3' && z[0] < 290 ? '正面：外形、顏色以這張為準；左邊坐面有伸出來，生圖時收回切齊' : S.soft ? '外形、坐墊數量、顏色以這張為準' : '正面：外形、坐墊數量、顏色以這張為準', PW / 2, 690, 26, INK, 1, 'center');
    const L = z[3] ? o.lr ? 'L' : 'R' : '', as = D?.a || {}, a = as[z[0] + L] ? [as[z[0] + L], '斜角'] : null, same = Object.keys(as).filter(k => /[LR]$/.test(k) === !!L && (!L || k.endsWith(L)) && (z[0] <= 185 || parseFloat(k) > 185)).sort((x, y) => Math.abs(parseFloat(x) - z[0]) - Math.abs(parseFloat(y) - z[0]))[0], s0 = !L && z[0] <= 181 && D?.s0;
    if (a) l.push([{ f: a[0] }, a[1]]); else if (same) l.push([{ f: as[same] }, `斜角：同款 ${parseFloat(same)}，坐墊數量看正面`]);
    else if (!F.lib) { const b = angle(o, z); if (b) l.push([b, b.open ? `斜角：${P.q.act === 'slide' ? '坐面' : '腳托'}有伸出來，生圖時收回去` : b.same ? '斜角' : '斜角：同款較小尺寸，坐墊數量看正面']) }
    if (s0) l.push([{ f: s0 }, `側面：深 ${P.sd}`]); else if (F.lib) { const s = D?.s?.[L ? 'L' : ''] || D?.s?.['']; if (s) l.push([{ f: s }, `側面：深 ${P.sd}${L && D.s.L ? `，貴妃 ${P.out}` : ''}`]) } else { const sk = F.m[sideKey(o, z, F.m)]; if (sk) l.push([{ f: F.f, m: sk }, `側面：深 ${P.sd}${P.L ? `，貴妃 ${P.out}` : ''}`]) }
    if (D?.b) l.push([{ f: D.b }, '背面']); if (F.lib && !l.some(x => /^側面/.test(x[1]))) l.push([F.card, '尺寸圖：看比例，字和線不要畫']);
    if (P.q.u) { g.fillStyle = '#FFFFFF'; g.fillRect(0, yF - 2, PW, PH - yF); const cr = await load(await Form.corner(F.n, hex(o))), tp = await load(Form.topShot(await Room3D.kit.load(), { w: P.sw, d: P.sd, out: P.L ? P.out : 0, side: P.L ? o.lr ? 'l' : 'r' : '', hex: hex(o) })), h1 = 680 - yF; put(g, await load(S.f), S.m, 60, yF, 860, h1); put(g, cr, null, 950, yF + 8, 590, h1 - 8); say(g, '正面：扶手、靠背一樣高', 490, 716, 26, INK, 1, 'center'); say(g, '轉角：扶手和靠背連在一起，沒有縫隙', 1245, 716, 26, INK, 1, 'center'); l.splice(2, 9, [{ f: tp.src }, '從上面看：完整的ㄇ字型' ]); await rowOf(g, l, 750, 420); return c }
    if (l.length < 3 && D?.d?.[0]) l.push([{ f: D.d[0][0] }, '細節：' + D.d[0][1]]); await rowOf(g, l, 730, 440); return c;
  }
  async function pCloth(o, P) {
    const F = fab(o), D = Lib4.sofaDet(o.sofa, F.n), [c, g] = page(`附圖 4　沙發細節、布料和顏色：${F.n}`), h = hex(o), d = D?.d || [], S = front(o, P.pick.z), fu = !F.lib || /貓抓布/.test(F.n) ? ANGLE.fab[hue(F.n)] : null, sw = d.find(x => /[布皮]面$/.test(x[1]));
    const T = fu ? [{ f: fu }, `布料特寫：${cloth(o)}`] : sw ? [{ f: sw[0] }, `${sw[1]}特寫：${cloth(o)}`] : [S, cloth(o)]; await cell(g, T[0], T[1], 60, 120, 620, 460);
    g.fillStyle = h; g.fillRect(710, 120, 330, 416); say(g, `沙發受光面 ${h}`, 875, 568, 26, INK, 1, 'center');
    [[(WC[o.wall] || WC[0])[1], '牆'], [h, '沙發'], [(FL[o.fl] || FL[0])[2], '地板']].forEach(([a, t], k) => { g.fillStyle = a; g.fillRect(1070 + k * 157, 120, 157, 416); say(g, t, 1148 + k * 157, 568, 26, INK, 0, 'center') });
    say(g, '細節照這裡畫：四格裡的扶手、車線、腳都要一樣', 60, 640, 30, INK, 1); const l = d.filter(x => (fu || x !== sw) && !(P.q.u && x[1] === '扶手')).map(x => [{ f: x[0] }, x[1]]); if (P.q.u) l.unshift([{ f: await Form.corner(F.n, h) }, '扶手和靠背連在一起']); await rowOf(g, l.length ? l : [[S, '四格裡的沙發都是這個外形和顏色']], 655, 330);
    const I = await load(S.f), m = S.m || [0, 0, I.width, I.height], q = .34; await cell(g, { f: S.f, m: [m[0], m[1] + m[3] * (1 - q), m[2], m[3] * q] }, '沙發的腳：形狀、支數、位置照這張（正面下半部放大）', 60, 995, 1480, 190); return c;
  }
  const faceT = (o, k) => Lib4.FACE[k] ? { f: faceOf(o) ? '朝電視那面' : '朝沙發那面', b: faceOf(o) ? '朝沙發那面' : '朝電視那面' } : null;
  async function pItems(o, P) {   // 一頁兩件：上排各角度、下排細節
    const l = items(o, P).filter((x, n, A) => A.findIndex(y => y.k === x.k) === n && (/^ot:/.test(x.k) || furImg(x.k))), DT = k => k.startsWith('ot:') ? Lib4.ottDet(o.sofa, fab(o).n, k.slice(3)) : Lib4.itemDet(k), out = [], per = 2, pages = Math.ceil(l.length / per);
    for (let p = 0; p < pages; p++) {
      const [c, g] = page(`附圖 5${pages > 1 ? `（${p + 1}／${pages}）` : ''}　其他家具實品照：照片和說明一起看`), L = l.slice(p * per, p * per + per), h0 = 1090 / L.length;
      for (let n = 0; n < L.length; n++) {
        const it = L[n]; let y = 108 + n * h0, h = h0; const D = DT(it.k), F = faceT(o, it.k), fl = FLAT(it.k), V = [], side = furImg(it.k + '_s'); if (n) { g.fillStyle = '#E6DACB'; g.fillRect(60, y - 4, 1480, 2) } say(g, it.n, 60, y + 36, 30, INK, 1); g.font = f(30, 1); say(g, it.size + ' 公分', 84 + g.measureText(it.n).width, y + 36, 24, SUB);
        g.font = f(22); const T = wrap(g, `看照片要注意：${look(it)}${F ? `。${F.f}：${Lib4.FACE[it.k][0]}。${F.b}：${Lib4.FACE[it.k][1]}` : ''}。`, 1480); T.forEach((s, j) => say(g, s, 60, y + 70 + j * 29, 22, INK)); y += T.length * 29 + 6; h -= T.length * 29 + 6;
        if (fl || !D?.f) V.push([furImg(it.k), D?.a && !D.f ? '斜角' : '正面']); if (D && !fl) for (const [a, t] of [['f', F ? F.f : '正面'], ['b', F ? F.b : '背面'], ['s', F ? '兩端短邊' : '側面'], ['a', F ? `斜角（看得到${F.f}）` : '斜角'], ['t', '俯視']]) if (D[a] && !(a === 'a' && !D.f)) V.push([{ f: D[a] }, t]);
        if (fl && side) V.push([side, '側面']); const d = (D?.d || []).map(([u, t]) => [{ f: u }, /背面/.test(t) && F ? F.b + '：開放格' : t]), dh = d.length ? h * .42 : 0, vh = h - 60 - dh, big = !D?.f && !fl;
        if (big) { await rowOf(g, [...V, ...d], y + 50, h - 60); continue } await rowOf(g, V, y + 50, vh - (fl ? 40 : 0)); if (fl) say(g, '↑ 櫃底平貼地板，沒有櫃腳', PW / 2, y + 40 + vh, 28, '#A33A28', 1, 'center'); if (d.length) await rowOf(g, d, y + 54 + vh, dh - 8, 60, Math.min(1480, d.length * 494));
      } out.push(c);
    } return out;
  }
  async function make(o) { const P = Room3D.plan(room(o)); return [pText(o, P), await pShots(o, P), await pPlan(o, P), await pSofa(o, P), await pCloth(o, P), ...await pItems(o, P)] }
  function sheetImg(cs) {   // 一張圖版：不放說明頁，剩下拼成一張
    const l = cs.slice(1), w = 1200, h = 900, c = document.createElement('canvas'); c.width = w * 2; c.height = h * Math.ceil(l.length / 2); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); l.forEach((p, n) => g.drawImage(p, n % 2 * w + (l.length % 2 && n === l.length - 1 ? w / 2 : 0), (n >> 1) * h, w, h)); return c.toDataURL('image/jpeg', .9);
  }
  /* 顏色、家具外形不對：先貼實品照，再貼這句（一次只改一件事） */
  /* 修正句：每一句都是「只改這件事」＋「回去看 PDF，款式照實品照」。只寫「其他不要動」，生圖搬了位置就會順手換款式 */
  const sofaSay = (o, P) => `${fab(o).n}，${seat(P)}${P.L && !P.q.cells ? `，貴妃在面向沙發時的${o.lr ? '左' : '右'}邊` : ''}。${sofaF(P)}腳：${Lib4.sofaLeg(o.sofa, P.pick.z, fab(o).n)}`;
  const itSay = (o, P, x) => { const F = !P.t?.tag && x.k === o.tbl && Lib4.FACE[x.k], a = F && (faceOf(o) ? [F[1], F[0]] : F); return `${look(x)}${a ? `。朝沙發那面：${a[0]}；朝電視那面：${a[1]}，兩面不一樣` : ''}` };
  const keep = (o, no = '', one) => {
    const P = Room3D.plan(room(o)), it = items(o, P), l = [no !== 'sofa' && `・沙發（附圖 3）：${sofaSay(o, P)}。`, ...(no === 'items' ? [] : it).map(x => `・${x.n}（附圖 5）：${itSay(o, P, x)}。`)].filter(Boolean);
    return `\n\n【款式不能跟著變，這點最重要】\n動手前先回去看我一開始附的 PDF：附圖 3 是沙發、附圖 4 是沙發細節和布料${it.length ? '、附圖 5 是其他家具' : ''}，照片、特寫和旁邊的說明一起看。這次只改上面那件事，不要重新設計家具。外形、坐墊和抽屜數量、把手、腳、材質和顏色，都以 PDF 的實品照為準，不是以剛剛生成的圖為準：\n${l.join('\n')}\n改完再拿 PDF 的實品照逐件對一次，${one ? '這一格' : '四格'}裡有哪一件的款式不一樣，就照實品照畫回來。`;
  };
  const GO = '請編輯剛剛那張四宮格，';
  const REDO = [
    ['沙發外形不對', '沙發照', cs => [cs[3]], o => { const P = Room3D.plan(room(o)); return `${GO}只改沙發的外形，照我剛貼的實品照重畫，四格都要改。${P.q.u ? Form.NOPAD : ''}${sofaSay(o, P)}。${P.elec ? '實品照裡如果有腳托或坐面伸出來，要收回去。' : ''}沙發的位置、大小和顏色不要動，牆、地板、地毯、光線和四個鏡頭角度都維持原樣。${keep(o, 'sofa')}` }],
    ['沙發顏色不對', '沙發照', cs => [cs[3], cs[4]], o => `${GO}只改沙發的顏色和布料，四格都要改。${colorLine(o).replace('附圖 4 ', '我剛貼的圖')}沙發的位置和大小不要動，牆、地板、地毯、光線和四個鏡頭角度都維持原樣。${keep(o)}`],
    ['腳畫錯了', '腳的照片', cs => [cs[4], ...cs.slice(5)], o => { const P = Room3D.plan(room(o)); return `${GO}只改家具的腳，照我剛貼的實品照重畫，四格都要改：\n・沙發：${Lib4.sofaLeg(o.sofa, P.pick.z, fab(o).n)}。\n${items(o, P).map(x => `・${x.n}：${look(x).split('腳：')[1] || look(x)}。`).join('\n')}\n家具的位置和大小，還有牆、地板、光線和四個鏡頭角度都維持原樣。${keep(o)}` }],
    ['櫃子、茶几或邊几不對', '家具照', cs => cs.length > 5 && cs.slice(5), o => { const P = Room3D.plan(room(o)); return `${GO}只改下面這些家具，照我剛貼的實品照重畫，四格都要改：\n${items(o, P).map(x => `・${x.n}：${itSay(o, P, x)}。`).join('\n')}\n每件都留在原本的位置，大小不變。牆、地板、地毯、光線和四個鏡頭角度都維持原樣。${keep(o, 'items')}` }]];
  const stack = l => { const c = document.createElement('canvas'); c.width = PW; c.height = PH * l.length; const g = c.getContext('2d'); l.forEach((p, n) => g.drawImage(p, 0, n * PH)); return c.toDataURL('image/jpeg', .92) };
  const FIX = [
    ['牆變走道、牆不一樣', o => View4.fixWall(GO, scene(o, Room3D.plan(room(o))), SHOT, keep(o))],
    ['角度不對', o => { const P = Room3D.plan(room(o)); return View4.fixCam(GO, scene(o, P), SHOT, k => extra(o, P, k), keep(o)) }],
    ['位置跑掉了', o => { const P = Room3D.plan(room(o)), [a, b] = spare(P); return `${GO}只移動家具的位置，四格都要一致，是同一個客廳。${View4.BACK}位置和大小照它，也對一下 PDF 附圖 2 的公分數，左右是面向沙發看：\n・沙發：背靠牆，左邊空 ${a}、右邊空 ${b} 公分${P.L1 || P.R1 ? '（已扣邊几）' : ''}。\n${items(o, P).map(x => `・${x.n}：${x.where}。\n`).join('')}3D 圖只看位置和大小，外形照實品照。光線和鏡頭角度不要動。${keep(o)}` }],
    ['擺飾不一致', o => { const P = Room3D.plan(room(o)), D = deco(o, P); return `${GO}只改擺飾，四格要一致：\n${decoText(o, D)}\n${SHOT.map((x, k) => [x[0], decoSay(D, k)]).filter(x => x[1]).map(x => x.join('：')).join('\n')}\n家具的位置、牆、地板、光線和鏡頭角度都維持原樣。${keep(o)}` }],
    ['光線不對', o => `${GO}只改光線，四格都要改：${lightText(o, deco(o, Room3D.plan(room(o))))}。${colorLine(o).replace('，照附圖 4 的布料和色塊', '')}家具的位置、擺飾、牆、地板和鏡頭角度都維持原樣。${keep(o)}`],
    ...['放大左上', '放大右上', '放大左下', '放大右下'].map((t, k) => [t, o => fix(o, k)])];
  const fix = (o, k) => `請把四宮格${SHOT[k][0]}那一格單獨重畫成一張完整的橫式 4:3 圖片，畫質提高。鏡頭角度、位置和光線都跟那一格一樣，不要加文字。放大後看得更清楚的細節，照 PDF 的實品照畫，不要自己想像；這一格拍不到的家具不要加進來。${keep(o, '', 1)}`;

  /* ── 選配：隨時看得到剩幾公分；選太大也讓他選，直接說超過多少、怎麼改 ── */
  const signed = P => r1(P.w - P.sw - P.side), lab = z => `${z[0]}${z[3] ? ' L 型' : ''}`;
  function check(o) {   // [程度, 一句話, 位置, 左右共剩]：bad 放不下、warn 不好走、'' 可以
    const P = Room3D.plan(room(o)), left = signed(P), ot = P.t?.tag; let v;
    if (left < 0) v = ['bad', `寬度超過 ${-left} 公分`]; else if (P.cab && P.cab.w > P.w) v = ['bad', `${P.cab.n} 比牆寬，超過 ${r1(P.cab.w - P.w)} 公分`];
    else if (P.t && !P.room && P.walk0 >= 0) v = ['bad', `茶几放不下，深度還差 ${Math.max(1, Math.ceil(P.gmin - P.gmax))} 公分`]; else v = Room3D.verdict(P);
    if (room(o).gap !== room0(o).gap && v[0] !== 'bad') v = [v[0], `${v[1]}（茶几往電視移，離沙發 ${P.gap}，才不會卡到${P.L ? P.q.ext || '貴妃' : '腳凳'}）`]; if (ot) v = [v[0], v[1].replace(/茶几/g, '腳凳')];
    return { c: v[0], t: v[1], P, left };
  }
  const rank = c => c === 'bad' ? 2 : c === 'warn' ? 1 : 0, ALL = Lib4.ALL, OF = { sofa: 'sofa', tbl: 'tbl', sl: 'side', sr: 'side', c: 'c', cab: 'cab' };
  function fixes4(o) {
    const now = check(o), P = now.P, S = [], base = rank(now.c); if (!base) return [];
    const sizes = P.q.sizes.map((z, k) => ({ z, k })).filter(x => x.z[0] < P.sw && !x.z[3] === !P.L || P.L && !x.z[3]).sort((a, b) => b.z[0] - a.z[0]); if (P.q.cells) {   // 自己拼：少一件、扶手換窄、貴妃或前面接的拿掉
      const m = modOf(o), M = Lib4.MOD[o.sofa], v = (t, x) => S.push([t, { mod: { ...m, ...x } }]), A = m.l === 'a125', B = m.r === 'a125', f = { fl: '', fr: '' };
      if (m.fl || m.fr) v('前面接的拿掉', f); if (A || B) v('扶手位改 105', { l: A ? 'a105' : m.l, r: B ? 'a105' : m.r }); for (const s of ['l', 'r']) if (m[s] === 'ch') v(`${s === 'l' ? '左' : '右'}邊貴妃改扶手位`, { [s]: 'a105' });
      for (let n = m.n - 1; n >= 0; n--) { v(`中間${n ? `改 ${n} 件` : '不放'}`, { n }); if (m.fl || m.fr) v(`中間${n ? `改 ${n} 件` : '不放'}、前面接的拿掉`, { n, ...f }); if (A || B) v(`中間${n ? `改 ${n} 件` : '不放'}、扶手位改 105`, { n, l: A ? 'a105' : m.l, r: B ? 'a105' : m.r }) }
    } else sizes.forEach(x => S.push([`沙發換 ${lab(x.z)}`, { size: x.k }]));
    for (const [k, n, x] of [['sl', '左', P.L1], ['sr', '右', P.R1]]) if (x) {
      const l = ALL.side[1].map(i => [i, ALL.side[0][i]]).filter(([, y]) => y.w < x.w).sort((a, b) => b[1].w - a[1].w), fit = now.left < 0 && l.find(([, y]) => x.w - y.w >= -now.left); if (fit) S.push([`${n}邊几換 ${fit[1].n}`, { [k]: fit[0] }]); S.push([`拿掉${n}邊几`, { [k]: '' }]);
    }
    if (otOf(o)) S.unshift(['腳凳不放', { ot: '' }]); if (P.t && !P.t.tag) { const l = ALL.tbl[1].filter(i => i !== o.tbl).map(i => [i, ALL.tbl[0][i]]).filter(([, y]) => y.d < P.t.d || y.w < P.t.w).sort((a, b) => b[1].w * b[1].d - a[1].w * a[1].d), hit = l.find(([i]) => rank(check({ ...o, tbl: i }).c) < base); if (hit) S.push([`茶几換 ${hit[1].n}`, { tbl: hit[0] }]); S.push(['茶几不放', { tbl: '' }]) }
    if (P.c) S.push(['拿掉塞進沙發的邊几', { c: '' }]);
    if (P.cab) { const x = ALL.cab[1].map(i => [i, ALL.cab[0][i]]).filter(([, y]) => y.w <= P.w && y.w < P.cab.w).sort((a, b) => b[1].w - a[1].w)[0]; if (x && P.cab.w > P.w) S.push([`電視櫃換 ${x[1].n}`, { cab: x[0] }]); S.push(['電視改純壁掛', { tvm: 'wall' }]) } if (o.tv) S.push(['電視用自動尺寸', { tv: 0 }]);
    const find = max => { const go = (n, from, names, p) => { const r = []; for (let i = from; i < S.length && r.length < 4; i++) { if (Object.keys(S[i][1]).some(k => k in p)) continue; const N = [...names, S[i][0]], q = { ...p, ...S[i][1] }; if (n > 1) r.push(...go(n - 1, i + 1, N, q)); else { const v = check({ ...o, ...q }); if (rank(v.c) <= max) r.push([N.join('＋'), q, v]) } } return r }; for (const n of [1, 2, 3]) { const r = go(n, 0, [], {}); if (r.length) return r.slice(0, 4) } return [] };
    let r = find(0); if (!r.length && base === 2) r = find(1);
    if (base === 2 && now.left < 0 && r.length < 4) { const x = ALL.sofa[1].filter(k => k !== o.sofa).map(k => [k, check({ ...o, sofa: k, size: undefined, mod: undefined, ot: '' })]).filter(([, v]) => rank(v.c) < 2 && !!v.P.q.act === !!P.q.act).sort((a, b) => a[1].left - b[1].left)[0]; if (x) r.push([`改 ${x[1].P.q.n} ${lab(x[1].P.pick.z)}`, { sofa: x[0], size: undefined, mod: undefined, fab: undefined, ot: '' }, x[1]]) } return r;
  }
  const dimS = x => x.sizes ? `寬 ${[...new Set(x.sizes.map(z => z[0]))].join('／')}` : x.size || (x.len ? `長 ${x.len}、寬 ${x.w}、高 ${x.h}` : x.o || !x.d ? `直徑 ${x.w}、高 ${x.h}` : `寬 ${x.w}、深 ${x.d}、高 ${x.h}`);
  const fitF = (M, m) => { for (const [e, f] of [['l', 'fl'], ['r', 'fr']]) if (M.end[m[e]][3] || M.front[m[f]]?.[4] && !M.end[m[e]][2]) m[f] = '' };   // 貴妃前面不再接；側坐的座位只能接在轉角位前面
  /* 組合沙發自己拼：每一格選項都先算好剩幾公分 */
  function modUI(o, P, has) {
    const M = Lib4.MOD[o.sofa], m = modOf(o); if (!M) return ''; const sw = M.only ? '' : `<div class="seg" style="margin-bottom:10px">${[['', '現成尺寸'], ['1', '自己拼']].map(([a, b]) => `<button type="button" data-mm="${a}" class="${!!m === !!a ? 'on' : ''}">${b}</button>`).join('')}</div>`; if (!m) return sw;
    const chip = (k, a, t) => { const on = String(m[k] ?? '') === String(a), n = { ...m, [k]: a }; fitF(M, n); const v = has && check({ ...o, mod: n }); return `<button type="button" class="chip${on ? ' on' : ''}" data-m="${k}" data-a="${a}" aria-pressed="${on}">${t}${v ? `<small>${v.left < 0 ? `超過 ${-v.left}` : v.c === 'bad' ? '深度不夠' : `剩 ${v.left}`}</small>` : ''}</button>` };
    const line = (t, k, l) => `<p class="hint">${t}</p><div class="scroll sub" data-r="m${k}">${l.map(([a, b]) => chip(k, a, b)).join('')}</div>`, ends = Object.entries(M.end).map(([k, x]) => [k, x[0].includes(x[1]) ? x[0] : `${x[0]} ${x[1]}`]), frOf = e => [['', '不接'], ...Object.entries(M.front).filter(([, x]) => !x[4] || M.end[e][2]).map(([k, x]) => [k, x[0]])], F = Object.keys(M.front).length;
    let best = ''; if (has) { const l = [], E = Object.keys(M.end).filter(k => k !== 'one' && !M.end[k][3]); for (const a of E) for (const b of E) for (let n = 0; n <= M.max; n++) { if (a > b) continue; const x = { l: a, n, r: b }, v = check({ ...o, mod: x }); if (v.left >= 0 && v.c !== 'bad') l.push([v.left, x]) } l.sort((a, b) => a[0] - b[0]); if (l.length) best = `<p class="hint">最貼近你的牆寬，點一下直接套用</p><div class="scroll sub" data-r="mbest">${l.slice(0, 4).map(([s, x]) => { const L = Lib4.modQ(o.sofa, x); return `<button type="button" class="chip" data-mx='${JSON.stringify(x)}'>${L.one.map(p => p.w).join('＋')}<small>${L.sizes[0][0]}，剩 ${s}</small></button>` }).join('')}</div>` }
    return `${sw}<p class="g4b">${P.q.seat().replace("面向沙發由左到右：", "")}<b>總寬 ${P.sw}</b></p>${line('最左邊（面向沙發）', 'l', ends)}${line(`中間 ${M.mid[0]} ${M.mid[1]}`, 'n', Array.from({ length: M.max + 1 }, (_, i) => [i, i ? `${i} 件` : '不放']))}${line('最右邊', 'r', ends)}${F && !M.end[m.l][3] ? line('左邊那件前面再接', 'fl', frOf(m.l)) : ''}${F && !M.end[m.r][3] ? line('右邊那件前面再接', 'fr', frOf(m.r)) : ''}${best}`;
  }
  /* 同款腳凳：放哪裡都先算好 */
  function ottUI(o, has, row) {
    const T = Lib4.OTT[o.sofa]; if (!T) return ''; const t = otOf(o), note = x => { if (!has) return ''; const v = check({ ...o, ...x }), P = v.P; return `<small>${v.c === 'bad' && v.left >= 0 ? '放不下' : `前面剩 ${r1(P.end - (P.t?.tag ? P.tz + P.t.d : P.ote))}`}</small>` };
    const N = { r: '接右邊座位前', l: '接左邊座位前', lr: '左右各一張', m: '放中間當茶几' };
    return `<p class="hint">同款腳凳${modOf(o) ? '（接在座位前的，在上面「前面再接」選）' : ''}</p>${row('ot', [['', '不放'], ...Object.values(T).map(x => [x.id, `${Object.keys(T).length > 1 ? x.n.replace(/^.* /, '') + ' ' : ''}寬 ${x.w}・深 ${x.d}`])], t ? o.ot : '', 'sub')}${t ? row('op', opsOf(o).map(k => [k, N[k] + note({ op: k, ...(k === 'm' ? { tbl: '' } : {}) })]), t.op, 'sub') : ''}`;
  }
  /* 選家具：一整頁清單，每件都先算好放進去剩幾公分 */
  function choose(o, k, done) {
    const t = OF[k], [set, keys] = ALL[t], on = full(o), name = { sofa: '沙發', tbl: '茶几', sl: '左邊几', sr: '右邊几', c: '塞進沙發的邊几', cab: '電視櫃' }[k]; let el4 = t === 'sofa' ? store.get('g4el', 0) : 0;
    const rows = keys.map(i => { const x = set[i], v = on && check({ ...o, [k]: i, ...(k === 'sofa' ? { size: undefined, mod: undefined, fab: undefined, ot: '' } : {}) }); let s = '', c = '', bad = 0;
      if (v) { const P = v.P; bad = v.c === 'bad' ? 1 : 0; c = v.c; s = k === 'sofa' ? v.left < 0 ? `最小 ${lab(P.pick.z)}，超過 ${-v.left} 公分` : `放 ${lab(P.pick.z)}，左右共剩 ${v.left}` : t === 'side' ? v.left < 0 ? `超過 ${-v.left} 公分` : `左右共剩 ${v.left}` : bad ? v.t : k === 'cab' ? `櫃子兩旁共剩 ${r1(P.w - x.w)}・走道 ${P.walk}` : k === 'c' ? P.tuck ? '底座塞得進沙發底下' : '沙發底太低，放在沙發前面' : `走道剩 ${P.walk}` } return { i, x, s, c, bad, left: v ? v.left : 0 } }).sort((a, b) => a.bad - b.bad || (a.bad ? b.left - a.left : 0));
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>選${name}</h1></div></div></header><main class="wrap rm g4" style="padding-top:8px">${t === 'sofa' ? `<div class="seg" style="margin-bottom:12px">${[[0, '全部'], [1, '電動'], [2, 'L 型']].map(([a, b]) => `<button data-el="${a}">${b}</button>`).join('')}</div>` : ''}<div data-list></div></main>`);
    const draw = () => { $$('[data-el]', el).forEach(b => b.classList.toggle('on', +b.dataset.el === el4)); const l = rows.filter(r => !el4 || (el4 === 1 ? r.x.act : r.x.sizes.some(z => z[3])));
      $('[data-list]', el).innerHTML = `${on ? '' : '<p class="hint">先填空間尺寸，這裡就會標剩幾公分。</p>'}${t === 'sofa' || k === 'cab' ? '' : `<button class="btn soft" data-pick="" style="width:100%;margin-bottom:10px">不放</button>`}${l.map(r => { const id = Lib4.thumb(t, r.i); return `<button class="fit${String(o[k]) === r.i ? ' on' : ''}" data-pick="${r.i}">${id ? `<img ${src(id)} alt="">` : '<i class="im0"></i>'}<span><b>${esc(r.x.n)}</b><small>${dimS(r.x)}</small>${r.s ? `<small class="g4t ${r.c}">${r.s}</small>` : ''}</span></button>` }).join('')}`; };
    draw(); el.addEventListener('click', async e => { const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close(); if (b = h('[data-el]')) { el4 = +b.dataset.el; store.set('g4el', el4); return draw() } if (b = h('[data-pick]')) { await close(); done(b.dataset.pick) } });
  }

  /* ── 畫面 ── */
  /* 蓋浮水印：Gemini 做好的圖選進來，整張只在左下角放兩行小字（實品為準、細節看目錄）。客廳、主臥共用；照片不離開手機 */
  const WM = ['AI 示意圖，尺寸、款式、顏色、細節以現場實品為準', '產品完整樣貌與細節，請看產品目錄'];
  function stamp(i) {
    const W = i.naturalWidth, H = i.naturalHeight, z = Math.min(1, Math.sqrt(12e6 / (W * H))), c = document.createElement('canvas'), w = c.width = Math.round(W * z), h = c.height = Math.round(H * z), g = c.getContext('2d'); g.drawImage(i, 0, 0, w, h);
    const L = Math.max(w, h), s = L * .019, m = L * .014, lh = s * 1.5, p = s * .6; g.font = f(s, 1); const t = Math.max(...WM.map(x => g.measureText(x).width)), H2 = lh * WM.length + p * .8, y = h - m - H2; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(30,24,20,.42)'; g.beginPath(); if (g.roundRect) g.roundRect(m, y, t + p * 2, H2, s * .45); else g.rect(m, y, t + p * 2, H2); g.fill(); g.fillStyle = 'rgba(255,255,255,.94)'; WM.forEach((x, n) => g.fillText(x, m + p, y + p * .4 + lh * (n + .53))); return c;
  }
  const wmCard = `<section class="card g4w"><h2>蓋浮水印</h2><p class="hint">Gemini 的圖先存到手機，再選進來，左下角會蓋上兩行小字：<br>${WM.join('<br>')}<br>照片只在這支手機處理。</p><label class="btn main g4f"><span>選 Gemini 做好的圖</span><input type="file" accept="image/*" data-wf></label><div data-wo aria-live="polite"></div></section>`;
  function wmBind(el) {
    let s = null, dl = null; try { window.claude?.use('downloads').then(d => dl = d, () => { }) } catch { }
    const draw = () => { s.u = stamp(s.i).toDataURL('image/jpeg', .95); $('[data-wo]', el).innerHTML = `<button type="button" class="g4wi" data-wv aria-label="看大圖"><img src="${s.u}" alt="蓋好浮水印的圖"></button><div class="two"><button type="button" class="btn main" data-wc>複製圖片</button><button type="button" class="btn line" data-wd>下載</button></div>`; $('.g4f span', el).textContent = '換一張圖' }, no = () => toast('這張圖打不開，請換一張');
    el.addEventListener('change', e => { const x = e.target.matches('[data-wf]') && e.target.files[0]; if (!x) return; const u = URL.createObjectURL(x), i = new Image(); i.onload = () => { s = { i }; try { draw() } catch (q) { console.error(q); no() } URL.revokeObjectURL(u) }; i.onerror = () => { URL.revokeObjectURL(u); no() }; i.src = u; e.target.value = '' });
    el.addEventListener('click', async e => {
      const h = q => e.target.closest(q); if (h('[data-wj]')) return $('.g4w', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); if (!s) return;
      if (h('[data-wv]')) return viewer([{ name: 'AI 示意圖', file: s.u }], 0); if (h('[data-wc]')) return copyImg({ name: 'AI 示意圖', file: s.u });
      if (h('[data-wd]')) { if (!dl) return toast('這裡不能下載，請改用「複製圖片」'); try { await Place.save(dl, { filename: 'AI示意圖.jpg', data: toBlob(s.u) }); toast('已下載') } catch (x) { if (!['declined', 'rate_limited'].includes(x?.code)) toast('沒有下載成功，請改用「複製圖片」') } }
    });
  }
  const CARD = '這是 AI 示意圖，實際尺寸、顏色請以現場展示實品為準。';
  const cur4 = () => store.get('grid4', null) || { sofa: 'ele', tbl: '', cab: 'modo', tvm: 'both', fl: 0, wall: 0, st: 0, rug: 1, win: '' };
  /* 從「客廳與電視距離」帶過來：家具和位置照 3D，布料、配色、風格留著上次選的 */
  function from(q, P) { const o = cur4(); if (o.sofa !== q.sofa) o.fab = undefined; if (window.Prop?.mine?.fab) o.fab = Prop.mine.fab; Object.assign(o, { w: q.w, d: q.d, sofa: q.sofa, size: P.pick.k, lr: q.lr ? 1 : 0, tbl: q.tbl || '', sl: q.sl || '', sr: q.sr || '', c: q.c || '', tvm: q.tvm, cab: q.cab, tv: q.tv || 0, mod: undefined, ot: '', gap: P.t && P.room ? P.gap : undefined }); o.gapk = gk(o); store.set('grid4', o); return open4(false, true) }
  function open4(again) {
    const o = cur4(); let S3 = null, out = null, dl = null, busy = 0, turn = 0, fx = []; try { window.claude?.use('downloads').then(d => dl = d, () => { }) } catch { }
    const seg = (k, l, v) => `<div class="seg">${l.map(([a, b]) => `<button type="button" data-k="${k}" data-a="${a}" class="${String(v) === String(a) ? 'on' : ''}" aria-pressed="${String(v) === String(a)}">${b}</button>`).join('')}</div>`;
    const row = (k, l, v, c = '') => `<div class="scroll ${c}" data-r="${k}">${l.map(([a, b, x]) => `<button type="button" class="chip${String(v ?? '') === String(a) ? ' on' : ''}" data-k="${k}" data-a="${a}" ${x ? 'disabled' : ''} aria-pressed="${String(v ?? '') === String(a)}">${b}</button>`).join('')}</div>`, list = (O, no) => [...(no ? [['', no]] : []), ...Object.entries(O).map(([k, x]) => [k, esc(x.n)])];
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>AI 四宮格　客廳</h1></div></div></header><main class="wrap rm g4">
      <div class="stage"><canvas aria-label="客廳 3D 示意圖，左右滑可以轉"></canvas><canvas class="ov" aria-hidden="true"></canvas><div class="vw">${[['tilt', '斜看'], ['top', '俯視'], ['sit', '坐著看']].map(([a, b], n) => `<button data-vw="${a}" class="${n ? '' : 'on'}">${b}</button>`).join('')}</div><button class="shotb" data-shot>複製圖</button><p class="say" aria-live="polite"></p></div>
      <div class="g4f"></div><section class="card"><h2>1 空間</h2><div class="two">${field(o, 'w', '沙發背牆寬', '例如 300')}${field(o, 'd', '背牆到電視牆', '例如 350')}</div><p class="hint" style="margin:0">單位公分。</p></section>
      <div id="ctl"></div><button class="btn main g4go" data-go>做成 PDF</button><div id="out"></div>${wmCard}</main>`); wmBind(el); foldBind(el, o, () => store.set('grid4', o));
    function ctl() {
      const pos = Object.fromEntries($$('[data-r]', el).map(x => [x.dataset.r, x.scrollLeft])), P = Room3D.plan(room(o)), z = P.pick.z, has = full(o);
      const card = (k, n) => { const t = OF[k], x = ALL[t][0][o[k]], id = x && Lib4.thumb(t, o[k]); return `<button class="fit g4k" data-open="${k}">${id ? `<img ${src(id)} alt="">` : '<i class="im0"></i>'}<span><small>${n}</small><b>${x ? esc(x.n) : '不放'}</b>${x ? `<small>${k === 'sofa' ? `寬 ${P.sw}、深 ${P.sd}${P.L ? `（${P.q.cells ? '往前' : '貴妃'} ${P.out}）` : P.elec ? `（${P.q.act === 'slide' ? '延伸' : '躺平'} ${P.q.out}）` : ''}、高 ${P.q.h}` : dimS(x)}</small>` : ''}</span><i class="tx">${x ? '換' : '選'}</i></button>` };
      S3?.set(P, look3(o, P)); $('#ctl', el).innerHTML = `<section class="card"><h2>2 沙發</h2>${card('sofa', '款式')}${modUI(o, P, has)}
        ${modOf(o) ? '' : row('size', P.fit.map(q => [q.k, `${lab(q.z)}${has ? `<small>${q.over > 0 ? `超過 ${q.over}` : `剩 ${r1(-q.over)}`}</small>` : ''}`]), P.pick.k, 'sub')}${row('fab', fabs(o).map(x => [x.n, `<i style="background:${x.c}"></i>${x.n}`]), fab(o).n, 'sub')}${z[3] && !P.q.cells ? `<div class="f gapt">${seg('lr', [[1, '貴妃在左'], [0, '貴妃在右']], o.lr ? 1 : 0)}</div>` : ''}${ottUI(o, has, row)}</section>
        <section class="card"><h2>3 茶几和邊几</h2>${card('tbl', '茶几')}${P.t && !P.t.tag && Lib4.FACE[o.tbl] ? o.tbl === 'curva' ? '<p class="hint" style="margin-bottom:10px">Curva 開放格固定朝電視，把手面朝沙發。</p>' : `<p class="hint">這張正反面不同，哪一面朝沙發</p>${seg('face', [[0, '抽屜／把手面'], [1, '開放格']], o.face ? 1 : 0)}<div style="height:10px"></div>` : ''}${card('sl', '左邊几')}${card('sr', '右邊几')}${card('c', '塞進沙發的邊几')}</section>
        <section class="card"><h2>4 電視</h2>${seg('tvm', [['wall', '純壁掛'], ['stand', '放櫃子上'], ['both', '壁掛＋櫃']], o.tvm)}${o.tvm === 'wall' ? '' : `<div class="gapt">${card('cab', '電視櫃')}</div>`}${row('tv', [[0, `自動${full(o) ? ` ${Room3D.plan({ ...room(o), tv: 0 }).tv} 吋` : ''}`], ...TV.map(i => [i, i + ' 吋'])], o.tv || 0, 'sub')}</section>
        ${lookUI(o, P, has, row, seg)}`;
      $$('[data-r]', el).forEach(x => { x.scrollLeft = pos[x.dataset.r] || 0; const b = $('.on', x); if (b && (b.offsetLeft - x.offsetLeft < x.scrollLeft || b.offsetLeft - x.offsetLeft + b.offsetWidth > x.scrollLeft + x.clientWidth)) x.scrollLeft = b.offsetLeft - x.offsetLeft - 16 });
      const go = $('[data-go]', el), v = has ? check(o) : null; fx = v?.c ? fixes4(o) : []; go.disabled = !has || v.c === 'bad' || !!busy; const [a, b] = spare(P), say3 = $('.say', el); say3.className = 'say ' + (has ? v.c : 'warn');
      say3.textContent = !has ? '先填空間尺寸，現在是示範' : v.c === 'bad' ? v.t : `${v.t}。${P.L1 || P.R1 ? '扣掉邊几，' : ''}${a === b ? `左右各剩 ${a}` : `左剩 ${a}、右剩 ${b}`}`;
      $('.g4f', el).innerHTML = has && v.c ? fx.length ? `<div class="scroll dfx ${v.c}">${fx.map((x, n) => `<button class="chip" data-use="${n}">${x[0]}</button>`).join('')}</div>` : v.c === 'bad' ? '<p class="hint">改幾樣還是放不下，沙發換小一點的款式。</p>' : '' : '';
    }
    const stale = () => { turn++; out = null; $('#out', el).innerHTML = '' }, upd = () => { store.set('grid4', o); stale(); ctl() };
    function show() {
      $('#out', el).innerHTML = `${View4.send(SHOT)}
        <section class="card"><h2>內容先看一下</h2><div class="g4p">${out.urls.map((u, n) => `<button data-see="${n}"><img src="${u}" alt="第 ${n + 1} 頁"></button>`).join('')}</div></section>
        <section class="card"><h2>生出來不滿意</h2><p class="hint">在同一個對話裡改，一次改一件。有照片的，照片和修正句要一起送出。</p>${REDO.map((x, n) => x[2](out.cs) ? `<h3>${x[0]}</h3><div class="two"><button class="btn line" data-ri="${n}">① 複製${x[1]}</button><button class="btn line" data-rt="${n}">② 複製修正句</button></div>` : '').join('')}<h3>其他</h3><div class="chips">${FIX.map((x, n) => `<button class="chip" data-fx="${n}">${x[0]}</button>`).join('')}</div></section>`;
      $('#out', el).scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    const pl = () => Room3D.plan(room(o)), look3 = (o, P) => ({ ...room(o), clean: 0, dc: deco(o, P), sh: o }), [cv, ov] = $$('.stage canvas', el);
    ctl(); Room3D.kit.load().then(T3 => { if (!el.isConnected) return; S3 = Room3D.stage(T3, cv, ov); S3.set(pl(), look3(o, pl())); const w = setInterval(() => { if (!el.isConnected) { clearInterval(w); S3.end(); S3 = null } }, 800) }).catch(e => { if (e) console.error(e); $$('.stage canvas', el).forEach(x => x.hidden = true); $('.vw', el).style.display = $('.shotb', el).style.display = 'none'; toast('3D 沒有載到，請檢查網路') });
    stay('liv', el, () => out); if (again) setTimeout(() => $('[data-go]', el).click(), 50); let wait; el.addEventListener('input', e => { const k = e.target.dataset.n; if (!k) return; o[k] = e.target.value; stale(); clearTimeout(wait); wait = setTimeout(upd, 350) });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.n) e.target.blur() });
    const name = () => { const P = Room3D.plan(room(o)); return `客廳四宮格_${P.q.n}${P.sw}_牆${P.w}`.replace(/\s/g, '') }, txt = () => words(o, Room3D.plan(room(o)));
    el.addEventListener('click', async e => {
      const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close();
      if (b = h('[data-vw]')) { $$('[data-vw]', el).forEach(x => x.classList.toggle('on', x === b)); return S3?.view(b.dataset.vw) } if (h('[data-shot]')) return S3 && copyImg({ name: '客廳示意圖', file: S3.shot(Room3D.sheetOf(pl())) });
      if (b = h('[data-open]')) { const k = b.dataset.open; return choose(o, k, a => { if (k === 'sofa') { o.size = undefined; o.fab = undefined; o.mod = undefined; o.ot = '' } o[k] = a; if (k === 'tbl' && a && otOf(o)?.op === 'm') { const l = opsOf(o); l[0] === 'm' ? o.ot = '' : o.op = l[0] } upd() }) }
      if (b = h('[data-mm]')) { o.mod = b.dataset.mm === '1' ? { ...Lib4.MOD[o.sofa].def } : undefined; o.size = undefined; o.ot = ''; return upd() }
      if (b = h('[data-m]')) { const k = b.dataset.m, M = Lib4.MOD[o.sofa], m = { ...modOf(o), [k]: k === 'n' ? +b.dataset.a : b.dataset.a }; fitF(M, m); o.mod = m; return upd() }
      if (b = h('[data-mx]')) { o.mod = JSON.parse(b.dataset.mx); return upd() }
      if (b = h('[data-use]')) { const x = fx[b.dataset.use]; Object.assign(o, x[1]); toast('已改：' + x[0]); return upd() }
      if (b = h('[data-sc]')) { Object.assign(o, SC[b.dataset.sc][1]); toast('已換成：' + SC[b.dataset.sc][0]); return upd() } if (h('[data-dice]')) { Object.assign(o, dice(o)); toast('已隨機換一組'); return upd() }
      if (b = h('[data-k]')) { const k = b.dataset.k, a = b.dataset.a; if (k === 'sofa') { o.size = undefined; o.sofa = a } else o[k] = ['size', 'lr', 'tv', 'fl', 'wall', 'st', 'rug'].includes(k) ? +a : a; if (/^o[tp]$/.test(k) && otOf(o)?.op === 'm') o.tbl = ''; return upd() }
      if (h('[data-go]')) { clearTimeout(wait); upd(); const me = turn, g = $('[data-go]', el); if (g.disabled) return; busy = 1; g.disabled = true; g.textContent = '製作中…'; try { const cs = await make({ ...o }); if (me === turn && el.isConnected) { out = { cs, urls: cs.map(c => c.toDataURL('image/jpeg', .9)) }; show() } } catch (x) { console.error(x); toast('有圖沒載到，請再按一次') } busy = 0; g.textContent = '做成 PDF'; return ctl() }
      if (!out) return; if (View4.click(el, h, { out, T: () => SHOT, one: k => words(o, pl(), k) })) return;
      if (h('[data-pr]')) return copy(txt(), '已複製，到 Gemini 貼上');
      if (h('[data-pdf]')) { if (!dl) return toast('這裡不能下載，請改用「複製成一張圖」'); try { await Place.save(dl, { filename: name() + '.pdf', data: QB.pdf(out.urls, out.cs.map(c => [c.width, c.height])) }); toast('已下載，到 Gemini 附上') } catch (x) { if (!['declined', 'rate_limited'].includes(x?.code)) toast('沒有下載成功，請改用「複製成一張圖」') } return }
      if (h('[data-one]')) return copyImg({ name: name(), file: out.one ||= sheetImg(out.cs), ok: '已複製，到 Gemini 貼上，再貼提示詞' });
      if (b = h('[data-ri]')) return copyImg({ name: name(), file: stack(REDO[b.dataset.ri][2](out.cs)), ok: '已複製，貼到 Gemini，先不要送出' }); if (b = h('[data-rt]')) return copy(REDO[b.dataset.rt][3](o), '已複製，貼在照片後面一起送出');
      if (b = h('[data-see]')) return viewer(out.urls.map((u, n) => ({ name: `第 ${n + 1} 頁`, file: u })), +b.dataset.see);
      if (b = h('[data-fx]')) return copy(FIX[b.dataset.fx][1](o), '已複製，貼回 Gemini');
    });
  }
  /* 下載 PDF 或切去 Gemini，手機可能把整頁重開：記住正在用哪個四宮格、做好了沒，app.js 開機時接回來 */
  const stay = (k, el, made) => { const f = () => { const on = el.isConnected; store.set('g4at', document.hidden && on ? { k, t: Date.now(), made: made() ? 1 : 0 } : null); if (!on) document.removeEventListener('visibilitychange', f) }; document.addEventListener('visibilitychange', f) };
  const kit = { tPage, lens, strip, count, sunText, SHOOT, TOPV, RANK, stay, wmCard, wmBind, TM, LC, CL, WK, BW, RG, DE, PT, LP, at, deOf, dark, lc, lamp, decoText, decoFront, pickd, opts, tip, fold, foldBind, FL, WC, ST, PW, PH, INK, SUB, LINE, f, page, put, wrap, say, dim, load, stack, sheetImg };
  return { kit, scene, extra, from, open: open4, words, REDO, FIX, make, items, room, fab, angle, key, furImg, KEY, sheetImg };
})();
