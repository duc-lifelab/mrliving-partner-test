'use strict';
/* 小工具「AI 四宮格」主臥版：做法跟客廳版（grid4.js）一樣，位置用 bed3d.js 的 plan()，照片和色碼來自 bed.js。單位公分。 */
const Bed4 = (() => {
  const { FL, WC, ST, PW, PH, INK, SUB, LINE, f, page, put, wrap, say, dim, load, stack, sheetImg, stay, wmCard, wmBind, TM, LC, CL, WK, BW, RG, DE: DE0, PT, LP, at, tPage, lens, strip, count, sunText, SHOOT, TOPV, RANK, dark, lc, lamp, decoText, decoFront, pickd, opts, tip, fold, foldBind } = Grid4.kit, { BEDS, NIGHT, DESK, STOOL, RACK, BENCH, SIZES, WD, footN, bedOf, plan, verdict, ok, fixes } = Bed3D;
  const DE = DE0.filter(x => x[2] !== 'mir'), deOf = o => DE.find(x => x[0] === String(o.dc0 ?? '1')) || DE[0];   // 床頭不掛鏡子
  const BC = [['白色', '#FBFAF6'], ['奶茶色', '#DCC8B0'], ['淺灰色', '#CFCDC9'], ['藍灰色', '#A9B4BE'], ['粉色', '#E6CFC8']], SZ = { 7: '雙人特大', 6: '雙人加大', 5: '雙人標準', 3.5: '單人加大' };
  /* 外形一定要用文字講，生圖工具看圖會漏 */
  const LOOK = {
    motta: '整張床都包同一種布料或皮革，床頭板是左右兩片厚軟墊、中間一條直縫，床架側邊是厚實的包布方框，幾乎貼地，只露出很矮的黑色小腳',
    antw: '實木床頭板，上緣兩角是圓弧、表面有一條細橫線裝飾；床架外圈有一圈比床墊寬的平台邊，下面是圓錐木腳', antf: '床頭板是布面軟墊外圍一圈細木框，木頭床架，圓錐木腳', antb: '沒有床頭板的低木頭床框，圓錐木腳', blair: '直條紋車線的布床頭板，上角圓弧、背後有薄木框，木頭床架，錐形木腳',
    hans: '方正的布床頭板，有格狀車線和拉點，木頭床架，直木腳', nova: '床頭板是米色布面、外圍一圈圓角木框；床架側邊包米色布，四個角是露出來的圓木腳', rund: '直條紋車線的厚布床頭板，上角圓弧，木頭床架，圓角木腳', luna: '簡單的長方形布床頭板，床架側邊也包同色布，床架像懸空，深咖啡色短木腳縮在裡面',
    luft: '木頭格柵床頭板，一根一根直立的紡錘形細木條，上緣微彎，圓錐木腳', rattan: '圓角長方形的藤編床頭板，外圍細木框、中間一根直木條，床頭板和床架之間有空隙，直木腳', alex: '沒有床頭板的低木頭床框，短木腳縮在裡面',
    n_antr: '紅棕色木頭，上下兩個抽屜、小圓金屬把手，圓錐木腳配金色腳套', n_antj: '紅棕色木頭，直條紋對開捲門、中間兩個小圓把手，圓錐木腳配金色腳套', n_anto: '淺橡木色，上下兩個抽屜、小圓金屬把手，圓錐木腳配銀色腳套', n_blair: '淺橡木色，上面開放格、下面一個細橫條紋抽屜、上緣一個灰色小把手，圓角櫃身，錐形木腳', n_lull: '淺木色圓角方盒，上下兩個沒有把手的抽屜，四支斜木腳', n_sway: '淺橡木色，上下兩個抽屜、抽屜上緣是波浪形把手，四支直木腳', n_rund: '淺橡木色圓角方盒，上下兩個抽屜、兩個抽屜中間一條長溝把手，四支圓木腳', n_rattan: '淺木色，上面開放格、下面一個藤編抽屜配小金色把手，四支直木腳', n_nova: '墨綠色櫃身配淺木色桌面，兩個抽屜、木頭小把手，下面一層木條層板，墨綠色腳', n_poise: '黑色外框，正面兩個淺木色抽屜、沒有把手，黑色腳', n_nora: '紅棕色木頭，上面開放格、下面兩個抽屜、抽屜上是橢圓形挖孔把手，四支細木腳配金色腳套', n_joyo: '淺木色，直條紋對開捲門，圓角桌面，四支斜木腳', n_joyw: '深胡桃木色，直條紋對開捲門，圓角桌面，四支斜木腳', n_fish: '淺橡木色，兩個人字拼花抽屜、V 形缺口把手，A 字木腳', n_cane: '淺橡木色，上面一個抽屜、下面開放格，兩側是藤編，圓角木腳', n_cage: '淺木色圓柱形，後面一圈直木條、前面開放，中間一層層板',
    box: '左右兩片側板直接落地；桌面後方是一排矮收納格，桌面右半邊、收納格前面直接站著一面拱形鏡（位置看【鏡子】）；桌面下左邊是櫃子：上面一個薄抽屜、下面一大片有橫線的面板，配小方形淺色皮把手，右邊是放腳的空間、後面有黑色洞洞板', d_pet: '淺橡木色，上半部是淺的開放層架、右邊一片木框拉門鏡，桌面下一排抽屜，四支細木腳', d_antj: '紅棕色木頭，上半部是整片關上的直條紋捲門、看不到鏡子，桌面下一個抽屜配金色長把手，四支圓錐木腳', d_anto: '淺橡木色，上半部是整片關上的直條紋捲門、看不到鏡子，桌面下一個抽屜配銀色長把手，四支圓錐木腳', d_antf: '紅棕色木頭，上半部左邊一片關上的木門、看不到鏡子，右邊三層開放格，桌面下一個抽屜配金色長把手，四支圓錐木腳', d_art: '紅棕色木頭，上半部左邊是拉門、右邊三層開放格，桌面下一個抽屜，拉門和抽屜都是小圓孔把手，四支圓錐木腳', d_cha: '深胡桃色，桌面上翻一面長方鏡，左邊兩個抽屜，黑色細金屬腳架配金色腳尖', d_nora: '紅棕色木頭書桌型，左右各一個櫃子、中間一個抽屜、都是橢圓形挖孔把手，四支細木腳，桌上沒有鏡子',
    s_pet: '深胡桃木色凹面椅座，櫻桃木色四支腳，沒有椅背', s_antr: '灰色布圓椅座，紅棕色木腳配金色腳套，沒有椅背', s_anto: '米白色布圓椅座，淺橡木色木腳，沒有椅背', s_art: '灰色絨布厚圓椅座，四支斜木腳配金色腳尖，沒有椅背', s_cha: '米色布面、矮椅背，四支黑色細腳配金色腳尖', s_nora: '灰色布長方椅座，紅棕色木腳，沒有椅背'
  }, look = k => isBox(k) ? `${boxCol(k)}；${boxPts(k).map(x => x[2].replace(/^這裡是空的。/, '').replace(/。$/, '')).join('；')}` : LOOK[k] + (hollow(k) ? '；' + hollow(k) : '');
  /* 哪裡是空的、哪裡落地：照實品照寫。沒寫，生圖會自己把空的地方補滿 */
  const isBox = k => /^d_(100|82)/.test(k), HOL = {
    d_cha: '左邊的抽屜櫃沒有碰到地板，櫃子底下是空的，只有黑色細鐵腳落地；右邊桌面下也是空的', d_nora: '左右兩個櫃子都沒有碰到地板，櫃子底下是空的，只靠四支細木腳撐著；中間抽屜底下也是空的',
    w_sup: '左邊的小抽屜櫃沒有碰到地板，櫃子底下是空的', n_rattan: '上面的開放格前後打通，看得到後面的牆；抽屜底下是空的，只有四支腳落地', n_nova: '抽屜和木條層板中間是空的，層板底下也是空的', n_cane: '抽屜底下的開放格是空的，看得到後面；最下面也是空的，只有四支腳落地', n_cage: '前面是開放的，看得到裡面的層板，底下是很短的圓木腳',
    r_art: '櫃身離地約 22 公分，底下是空的，只有四支腳落地'
  }, hollow = k => {
    if (isBox(k)) return ''; if (HOL[k]) return HOL[k]; const t = NIGHT[k] || RACK[k];
    if (/^d_/.test(k)) return '抽屜底下全部是空的，只有四支腳落地，看得到後面的牆'; if (/^w_[sf][12]/.test(k)) return '左邊抽屜櫃一路做到地板；右邊放腳的空間是空的，後面的背板只到一半高，下半部看得到牆'; if (/^w_(ao|ar|aud|kiki)$/.test(k)) return '桌面的抽屜底下全部是空的，沒有落地的抽屜櫃'; if (/^w_l/.test(k)) return '桌面底下全部是空的，沒有抽屜';
    return t?.g && (!t.t || t.t === 'dis') ? `櫃身離地約 ${Math.round(t.g)} 公分，底下是空的，只有四支腳落地` : '';
  };
  /* 超級收納化妝桌：照片上的號碼 → 說明。[從左邊算, 從上面算（0～1）, 說明] */
  const boxPts = k => { const big = k.startsWith('d_100'); return [
    [.22, .87, '這裡是空的。左邊櫃子的底部離地約 30 公分，沒有碰到地板，底下看得到後面的牆和地板。不要把櫃子畫到地板、不要補滿。'], [.022, .9, '左右各一整片側板直接落地，整張桌子只靠這兩片站著，沒有別的腳。'],
    [.1, .62, '左邊下面是一大片面板，由 5 片寬木板上下拼成，中間只有 4 條細縫。不是百葉、不是很多條細橫紋。上緣中間一個小皮把手。'], [.1, .425, '左邊上面是一個薄抽屜，上緣中間一個小皮把手。'],
    [big ? .7 : .62, .478, `右邊只有一個寬抽屜，由上下兩片木板拼成，上緣${big ? '左右各一個，共兩個' : '中間一個'}小皮把手。`], [big ? .68 : .7, .575, '桌面下後方是黑色洞洞板，下面接一條橫木板。橫木板底下也是空的，右邊沒有櫃子。'],
    [.3, .285, '桌面後方是一排矮收納格，裡面是黑色，左右兩端各一條細長木把手。'], [big ? .74 : .735, .17, '拱形鏡站在桌面上，鏡面外圍一圈細木框，底部是一塊有橫條紋的木板，頂端一條彎成小圈的細皮提帶。']
  ] };
  const boxCol = k => k.endsWith('c') ? '櫻桃木，淺的蜂蜜橘色，受光面約 #D49D66，不是深紅棕色' : '胡桃木，深紅棕色，受光面約 #7B4C44', bits = k => isBox(k) ? [] : look(k).replace(/。$/, '').split('；').filter(Boolean);
  /* 書桌、椅子、收納櫃、床尾椅凳：照實品照寫 */
  const oak = '淺橡木色', red = '紅棕色木頭', A_LEG = ' 圓錐木腳', md = k => k.endsWith('o') ? '淺原木色' : '紅棕色', CH5 = '黑色五爪輪腳', side2 = '前後腳之間有一根細橫桿';
  Object.assign(LOOK, {
    alex: '沒有床頭板的低木頭床框，短木腳縮在裡面', eva: '深灰色布面床頭板，上角圓弧、外圍一圈紅棕色細木框；床尾也有一片同樣布面的矮床尾板；床的側邊是紅棕色木頭，圓錐木腳', evonne: '米白色布面的長方形床頭板，上角圓弧、外圍一圈細木框；橡木色木頭床架，錐形木腳，沒有床尾板',
    w_ao: `${oak}書桌，桌面下左邊一個抽屜、右邊是直條紋橫拉捲門，小圓把手；四支圓錐木腳配銀色腳套，左右兩側的${side2}`, w_ar: `${red}書桌，桌面下左邊一個抽屜、右邊是直條紋橫拉捲門，金色小圓把手；四支圓錐木腳配金色腳套，左右兩側的${side2}`,
    w_aud: '深紅棕色木頭書桌，桌面後方一排矮開放格、兩端圓弧；桌面下兩個細橫條紋抽屜、金色長把手；四支往外斜的圓錐木腳配金色腳套', w_kiki: '淺木色書桌，薄桌面、下面左右兩個薄抽屜沒有把手；左右兩側是 A 字形斜木腳，中間一根橫桿連起來',
    w_sup: `${oak}，桌面後方立著高櫃：最上層開放、中間長虹玻璃拉門、下面黑色洞洞板；桌面下左邊懸著小抽屜櫃，四支直木腳、後面有橫桿`, w_finn: '淺木色梯形木架書桌，前後四支直木柱；上方是四片小門片的吊櫃，中間是桌面，下面後方有一片橫板，沒有抽屜櫃', w_paco: '淺木色斜靠牆的梯形書桌，只有左右兩支長木柱；上面兩層窄層板，下面一片有矮邊的桌面，沒有其他桌腳',
    w_lg: '淺灰色圓角桌面，左右各一支米白色金屬升降柱、底下是橫的金屬腳板，桌面前緣有黑色控制面板', w_lt: '深灰色圓角桌面，左右各一支黑灰色金屬升降柱、底下是橫的金屬腳板，桌面前緣有黑色控制面板',
    c_cub: `焦糖棕色皮革，一體成型的椅背和椅座，沒有扶手，${CH5}`, c_hog: '灰米色，圓弧包覆的椅背連著扶手，椅座是布面，米色四爪輪腳', c_hot: '內側淺麥色布面、椅背外側是可可棕皮革，圓弧包覆的椅背連著扶手，黑色四爪輪腳', c_mil: `焦糖棕色皮革，椅背和扶手一體、椅背下方有一道開口，${CH5}`, c_oti: '深咖啡色皮革，椅背有十字車線，椅背連著扶手，黑色四支斜金屬腳、沒有輪子', c_pea: '高背人體工學椅，黑色網背和黑色椅座、有頭枕和扶手，淺灰白色框架和五爪輪腳',
    r_a6o: `${oak}圓角矮櫃，兩排各三個抽屜、銀色長把手；四支圓錐木腳配銀色腳套，側面${side2}`, r_a6r: `${red}圓角矮櫃，兩排各三個抽屜、金色長把手；四支圓錐木腳配金色腳套，側面${side2}`, r_ahr: `${red}直立高櫃，由上到下六個抽屜，最上面兩個較薄、配小圓把手，下面四個配金色長把手；四支圓錐木腳配金色腳套`, r_a5o: `${oak}直立高櫃，由上到下五個抽屜，上面兩個較薄、配小圓把手，下面三個配銀色長把手；四支圓錐木腳配銀色腳套`,
    r_bla: `${oak}圓角矮櫃，兩排各三個抽屜，抽屜面是細橫條紋、上緣中間有很小的金屬把手；錐形木腳`, r_nor: `${red}矮櫃，兩排各三個抽屜，每個抽屜上緣中間有一個橢圓形挖孔把手；細圓錐木腳配金屬腳套`, r_poi: '黑色外框矮櫃，兩排各三個淺木色抽屜、沒有把手；黑色細腳架', r_run: `${oak}圓角矮櫃，兩排各三個抽屜，每個抽屜中間一條長溝把手；粗圓的直木腳`,
    r_dbo: `${oak}，下櫃是兩片直條紋對開捲門、中間一對銀色直把手，上面是較窄較淺的三層開放架；四支圓錐木腳配銀色腳套`, r_dbr: `${red}，下櫃是兩片直條紋對開捲門、中間一對金色直把手，上面是較窄較淺的三層開放架；四支圓錐木腳配金色腳套`, r_dso: `${oak}的細長櫃，下櫃四個抽屜（上面兩個較薄）配銀色小圓把手，上面是三層開放架；四支圓錐木腳配銀色腳套`, r_dsr: `${red}的細長櫃，下櫃四個抽屜（上面兩個較薄）配小圓把手，上面是三層開放架；四支圓錐木腳配金色腳套`,
    r_dlo: `${oak}小櫃，四個抽屜（上面兩個較薄）、銀色小圓把手；四支圓錐木腳配銀色腳套，側面${side2}`, r_dlr: `${red}小櫃，四個抽屜（上面兩個較薄）、金色小圓把手；四支圓錐木腳配金色腳套，側面${side2}`,
    r_lyr: `${oak}直立書櫃，左右兩排開放格各五層，最下面是四個沒有把手的抽屜，櫃子直接落地`, r_fin: '淺木色梯形開放架，四支木柱、五層層板，越上面越淺，沒有門片和背板', r_fic: '淺木色梯形開放架，四支木柱；上面三層層板，最下面是對開門櫃，門片中間有橫的木把手', r_pac: '淺木色斜靠牆的梯形層架，只有左右兩支長木柱，五層有矮擋邊的層板，越下面越深', r_art: `${red}矮櫃，左邊是玻璃拉門、看得到裡面一片層板，右邊三個抽屜、抽屜上是小圓孔把手；四支細圓錐木腳配金色腳套`,
    t_ant: `${oak}長板凳，凳面兩端圓弧，四支圓木腳配銀色腳套，沒有椅背`, t_art: '紅棕色長板凳，凳面兩端圓弧，四支圓錐斜木腳，沒有椅背', t_dob: '橡木長板凳，凳面兩端圓弧，上面放一片黑色皮坐墊，坐墊只蓋住大約八成、右端露出木頭凳面；四支圓木腳', t_jef: '深灰色布坐墊、直條車線，淺木色框架，四支方木腳、中間一根長橫桿', t_jel: '紅棕色皮坐墊、直條車線，淺木色框架，四支方木腳、中間一根長橫桿', t_mar: '灰藍色布坐墊、有拉扣，四支木腳，沒有椅背', t_nor: '紅棕色長方形木板凳，四支往外斜的圓錐木腳配金屬腳套', t_osl: `${oak}長方形木板凳，左右兩端各一個ㄇ字形方木腳架，像倒過來的門框`,
    t_luw: '奶油白毛絨布的橢圓胖軟墊，像棉花糖，底下是縮進去的深色矮底座，看不到腳', t_lug: '灰米色毛絨布的橢圓胖軟墊，像棉花糖，底下是縮進去的深色矮底座，看不到腳', t_twi: '米白色布的長方形軟墊，左右兩邊是金色細金屬框腳', t_puw: '奶油白布的圓胖南瓜形，上面一圈車線，直接坐在地上、沒有腳', t_pug: '灰米色布的圓胖南瓜形，上面一圈車線，直接坐在地上、沒有腳', t_ova: '玫瑰粉色布的圓柱形，上面稍窄、下面稍寬，底下是圓胖的木頭小腳', t_vos: `${oak}小木凳，圓角長方形凳面，四支斜圓木腳、中間有橫桿`
  });
  const MODT = { 32: '兩排三欄方格，方格門片和開放格交錯排列', 22: '兩排兩欄方格，兩格有門片、兩格開放，對角交錯', 23: '上排左右兩片方門，下面是四個一整排寬的抽屜', 14: '直立一欄四格，由上到下是開放、門片、開放、門片', 33: '三排三欄方格，門片和開放格交錯排列', 42: '兩排四欄方格，門片和開放格交錯排列' };
  for (const k in RACK) if (k.startsWith('r_m')) LOOK[k] = `${md(k)}方格櫃，${MODT[k.slice(3, 5)]}，方正直角；${{ 14: '門片是按壓式、沒有把手', 23: '兩片方門底部各有一條灰色金屬長把手，抽屜是按壓式、沒有把手' }[k.slice(3, 5)] || '門片底部有一條灰色金屬長把手，開放格上緣也看得到一條金屬把手（拉門收在裡面）'}，櫃子直接落地、沒有腳`;
  for (const k in DESK) if (/^w_[sf][12]/.test(k)) LOOK[k] = `${md(k)}書桌，左右側板直接落地、沒有細桌腳；左邊由上到下三個抽屜配小圓把手，右邊桌面下一個寬抽屜配${k.endsWith('o') ? '銀' : '金'}色長把手、下面是放腳的空間${k[2] === 'f' ? '；桌面後方立著高架：最上層開放、中間長虹玻璃拉門、下面黑色洞洞板' : '；桌面上沒有層架'}`;
  for (const k in STOOL) { if (k.startsWith('c_m') && k !== 'c_mil') LOOK[k] = `${STOOL[k].n.split(' ')[2]}的蛋殼形塑料椅，椅背椅座一體成型、沒有扶手，${CH5}`; if (k.startsWith('c_a')) LOOK[k] = `${STOOL[k].n.split(' ')[2]}的蛋殼形塑料椅，椅背椅座一體成型、沒有扶手，黑色四支斜金屬腳、沒有輪子` }
  const bp = (id, c) => BEDP.bed[`${id}_${id === 'motta' ? c.slice(-3) : c}`], pic = o => { const b = bedOf(o); return bp(b.id, b.col) }, cc = o => { const p = pic(o); return { hb: p.hb || p.fr, fr: p.fr || (bedOf(o).id === 'nova' ? p.hb : p.hb) } };
  /* 系統衣櫃的顏色：沒選就跟著風格（順序照 ST） */
  const WR = [['暖白', '暖白色素面', '#EFEAE0'], ['淺橡木', '淺橡木色、看得到直木紋的', '#D6B88F'], ['奶茶', '奶茶色素面', '#D3C0A8'], ['胡桃木', '胡桃木色、看得到直木紋的', '#855C42'], ['淺灰', '淺灰色素面', '#CBC8C2'], ['灰褐', '灰褐色霧面', '#A89B8C'], ['深灰', '深灰色霧面', '#6B6763'], ['灰綠', '低彩度灰綠色素面', '#A9B09B']], WRA = [1, 1, 2, 4, 5, 3, 6, 0, 3], wrOf = o => WR[o.xwr === '' || o.xwr == null ? WRA[+o.st || 0] : o.xwr] || WR[1];
  const wrRow = o => [['', `<i style="background:${wrOf({ st: o.st })[2]}"></i>跟風格`], ...WR.map((x, k) => [k, `<i style="background:${x[2]}"></i>${x[0]}`])];
  const room = o => ({ wrc: wrOf(o)[2], ...o, fl: (FL[o.fl] || FL[0])[3], wc: (WC[o.wall] || WC[0])[1], bc: (BC[o.bcol] || BC[0])[1], cc: o.bed === 'nova' ? { hb: pic(o).hb, fr: pic(o).hb } : cc(o) }), full = o => roomCm(o.w) && roomCm(o.d);
  const stuff = o => { const b = bedOf(o); return b.id === 'motta' ? /磨砂/.test(b.col) ? '霧面皮革' : /牛皮/.test(b.col) ? '皮革，有自然光澤' : '霧面絨感布，沒有明顯織紋' : b.t === 'cane' ? '藤編' : ['wood', 'slat', ''].includes(b.t) ? '木頭，看得到自然木紋' : '布料，看得到細織紋' };
  const colorLine = o => { const p = pic(o), b = bedOf(o), l = []; if (p.hb) l.push(`${b.id === 'motta' || b.id === 'luna' ? '整張床的' : b.id === 'antw' ? '整張床的木頭' : '床頭板的'}${b.id === 'antw' ? '' : stuff(o).split('，')[0]}受光面色碼 ${p.hb}`); if (p.fr && !(b.id === 'antw')) l.push(`${p.hb ? b.id === 'nova' ? '木框和木腳' : '床架木頭' : '床的木頭'}受光面色碼 ${p.fr}`); return `床是「${b.n} ${b.col}」${b.col.startsWith('復古綠') ? '，床頭板是墨綠色' : ''}。${l.join('，')}，照附圖 4 的特寫和色塊。不要變深、變淺，也不要偏粉、偏灰或偏黃。${nightHue(o)}` };

  /* ── 空間、光線、擺飾：選項清單跟客廳共用（grid4.js），這裡只放主臥自己的 ── */
  const BL = [['檯燈', p => `${p}上各一盞小檯燈`], ['壁燈', p => `${p}正上方的牆上各一盞小壁燈，離地約 130 公分`], ['吊燈', p => `${p}正上方各一盞小吊燈，從天花板垂下來，燈底離地約 100 公分`], ['不要', () => '']];
  function deco(o, P) {
    const [, , ak, wp] = deOf(o), fm = pic(o).m.front, a = P.sl ? 0 : r1((P.N1 ? P.n1x : P.x0) - P.xa), b = P.sr ? 0 : r1(P.xb - (P.N2 ? P.n2x + P.N2.w : P.x0 + P.bw)), ok = { l: a >= 45, r: b >= 45 }, w = o.win || (a >= b ? 'l' : 'r'), x = w === 'l' ? 'r' : 'l';
    const put = s => { if (!s) return null; const d = Math.min(30, (s === 'l' ? a : b) / 2); return { s, x: s === 'l' ? P.xa + d : P.xb - d, z: 26 } }, ls = P.ls, ps = wp ? [w, x].find(s => ok[s] && s !== ls) : '', sd = ls === 'l' ? '左' : '右';
    return { plant: put(ps), lamp: ls ? { s: ls, x: P.lx, z: 26, at: (ls === 'l' ? P.N1 : P.N2) ? `床頭牆${sd}邊，床頭櫃和${P.dp === ls ? P.dn : P.rp === ls ? '收納櫃' : '牆'}中間` : `床的${sd}邊、緊靠床頭` } : null, art: ak ? { k: ak, x: P.cx, z: 2, h: { one: 70, two: 50 }[ak], y: Math.min(Math.max(P.b.h + 22, 95, fm ? fm[3] * P.bw / fm[2] + 8 : 0), 160) } : null, on: dark(o), bed: { k: +o.xbl || 0, x: [P.N1 && [P.n1x + P.N1.w / 2, P.N1.h], P.N2 && [P.n2x + P.N2.w / 2, P.N2.h]].filter(Boolean) } };
  }
  const bedLamp = (o, P) => { const p = P.N1 && P.N2 ? '左右床頭櫃' : P.N1 ? '左邊床頭櫃' : P.N2 ? '右邊床頭櫃' : ''; return p ? at(BL, o.xbl)[1](p).replace('各一盞', P.N1 && P.N2 ? '各一盞' : '一盞') : '' };
  const sees = (c, q) => { const dx = q.x - c.p[0], dz = q.z - c.p[2], fx = c.a[0] - c.p[0], fz = c.a[2] - c.p[2], n = Math.hypot(fx, fz), u = (dx * fx + dz * fz) / n; return u > 0 && Math.abs(dx * -fz + dz * fx) / n / u < c.t };
  function decoSay(o, P, D, k) {
    const an = { one: '掛畫', two: '兩幅小畫', }[D.art?.k], l = [an && [an, D.art], D.plant && ['盆栽', D.plant], D.lamp && ['落地燈', D.lamp]].filter(Boolean); if (!l.length) return ''; const nm = ([n, q]) => q.at ? `床${q.s === 'l' ? '左' : '右'}邊的${n}` : q.s ? `床頭牆${q.s === 'l' ? '左' : '右'}端的${n}` : n;
    if (k === 2) return l.map(([n, q]) => q.s ? `${n}在畫面${q.s === 'l' ? '左' : '右'}上角。` : `${n}貼在牆上，從上面幾乎看不到。`).join(''); if (k === 3 && P.shot === 'sit') return `${l.map(x => x[0]).join('、')}在鏡頭後面，這格拍不到，不要另外補。`;
    const c = Bed3D.cams(P, o).v[k], y = l.filter(x => !x[1].s ? !k || sees(c, x[1]) : View4.span(c, [x[1].x - 17, x[1].x + 17, 0, x[0] === '盆栽' ? 100 : 150, x[1].z - 17, x[1].z + 17])), n = l.filter(x => !y.includes(x)); return `${y.length ? `看得到${y.map(nm).join('、')}。` : ''}${n.length ? `${n.map(x => x[0]).join('、')}在鏡頭外，拍不到。` : ''}`;
  }
  const dText = (o, D) => decoText(o, D).replace(/沙發正上方的牆面中間/g, '床頭正上方、對齊床的中間').replace(/沙發背牆/g, '床頭牆').replace(/(一盞落地燈：[^。]*?)立在床頭牆[左右]端的地上/, (x, a) => `${a}立在${D.lamp.at}的地上`);
  const lightText = (o, P, D) => { const b = bedLamp(o, P), c = at(CL, o.xcl)[0], l = [c === '平頂' ? '吸頂燈' : c, b && `床頭的${at(BL, o.xbl)[0]}`, D.lamp && '落地燈'].filter(Boolean); return `${at(TM, o.xtm)[1]}。${dark(o) ? `燈光色溫一致，是${lc(o)[1]}；${l.join('、')}都開著，亮度足夠看清楚家具的顏色和細節，不要拍得太暗。` : '室內燈沒有開。'}四格的光線要一樣` };
  const nightHue = o => dark(o) ? `這是白天自然光下的顏色，照到${lc(o)[0]}可以${lc(o)[2] ? lc(o)[2] + '、' : ''}稍微變暗，但要看得出是同一個材質，不可以換成別的顏色。` : '';
  const rugText = o => +o.rug ? at(RG, o.rug)[1].replace('沙發前一張', '床下一張').replace('；', '，露出在床的兩側和床尾；') : '不要地毯；';
  const z0 = { xtm: 0, xlc: 0, xcl: 0, xbw: 0, xlp: 0, xpt: 0, xwk: 0, xbl: 0, dc0: '1', rug: 1, bcol: 0, xwr: '' }, SC = [
    ['白天無印', { st: 0, fl: 0, wall: 0 }], ['午後奶油', { st: 2, fl: 3, wall: 1, xtm: 1, xbw: 2, dc0: '1', xpt: 4, bcol: 1 }], ['晚上黃光', { st: 0, fl: 0, wall: 0, xtm: 4, xcl: 1, xbw: 1, xlp: 1 }], ['飯店夜景', { st: 8, fl: 1, wall: 4, xtm: 4, xcl: 1, xbw: 4, xbl: 2, xwk: 1, rug: 3, dc0: '0' }],
    ['北歐早晨', { st: 1, fl: 3, wall: 5, dc0: '4', xpt: 1, bcol: 3, rug: 2 }], ['侘寂灰泥', { st: 4, fl: 5, wall: 1, xtm: 2, xbw: 3, dc0: '3', xpt: 4, xbl: 1, rug: 4, bcol: 2 }], ['中古傍晚', { st: 5, fl: 3, wall: 0, xtm: 3, xlp: 3, xwk: 3, xpt: 2, dc0: '4', rug: 4, bcol: 1 }], ['現代白光', { st: 3, fl: 4, wall: 2, xtm: 4, xlc: 2, xcl: 2, xbl: 2, dc0: '2', rug: 3, bcol: 2 }]].map(([n, x]) => [n, { ...z0, ...x }]);
  const SCK = [...Object.keys(z0), 'st', 'fl', 'wall'], sk = o => SCK.map(k => String(o[k] ?? z0[k])).join(), scOf = o => SC.findIndex(x => sk(x[1]) === sk(o));
  function dice(o) {
    const r = L => Math.floor(Math.random() * L.length), x = { ...z0, xtm: r(TM), xlc: r(LC), xcl: r(CL), xbw: r(BW), xwk: r(WK), xpt: r(PT), xbl: Math.floor(Math.random() * 3), st: r(ST), fl: r(FL), wall: r(WC), rug: r(RG), bcol: r(BC), dc0: DE[r(DE)][0] };
    x.xlp = x.xtm >= 3 ? r(LP) : 0; return sk(x) === sk(o) ? dice(o) : x;
  }
  function lookUI(o, P, has, row, seg) {
    const D = has ? deco(o, P) : null, wp = deOf(o)[3], s = scOf(o), p = tip, box = (...a) => fold(o, ...a), win = o.win === P.wr ? '' : o.win || '', night = P.N1 || P.N2, miss = D && wp && !D.plant ? ['盆栽'] : [];
    return `<section class="card"><h2>${P.b.c.length > 1 || P.ls ? 3 : 2} 換個樣子</h2>${p('一鍵情境，床和家具不會變')}<div class="scroll" data-r="sc">${SC.map((x, k) => `<button type="button" class="chip${k === s ? ' on' : ''}" data-sc="${k}" aria-pressed="${k === s}">${x[0]}</button>`).join('')}</div><button type="button" class="btn line" data-dice style="width:100%;margin-top:12px">隨機換一組</button>
      ${p('時段')}${row('xtm', opts(TM), o.xtm || 0)}${dark(o) ? p('燈光顏色') + seg('xlc', LC.map((x, k) => [k, `${x[0]}<small>${['3000K', '4000K', '6000K'][k]}</small>`]), o.xlc || 0) : ''}${night ? p('床頭燈') + seg('xbl', opts(BL), o.xbl || 0) : ''}${miss?.length ? `<p class="hint g4t">床頭兩邊沒有足夠的空位（要 45 公分），${miss.join('和')}不會放。</p>` : ''}
      ${box('a', '風格和顏色', `${pickd(ST, o.st)}・${pickd(FL, o.fl)}・${pickd(WC, o.wall)}`, p('風格') + row('st', opts(ST), o.st || 0) + p('寢具') + row('bcol', BC.map((x, k) => [k, `<i style="background:${x[1]}"></i>${x[0]}`]), o.bcol || 0) + (P.wr ? p('衣櫃') + row('xwr', wrRow(o), o.xwr ?? '') : '') + p('地板') + row('fl', opts(FL), o.fl || 0) + p('牆色') + row('wall', WC.map((x, k) => [k, `<i style="background:${x[1]}"></i>${x[0]}`]), o.wall || 0))}
      ${box('b', '窗戶和角度', win ? (win === 'l' ? '左邊' : '右邊') + pickd(WK, o.xwk) : '窗戶不指定', p('窗戶（面向床頭牆時）') + seg('win', [['', '不指定'], ['l', '左邊', P.wr === 'l'], ['r', '右邊', P.wr === 'r']], win) + (win ? p('窗戶樣子') + row('xwk', opts(WK), o.xwk || 0) : '') + p('斜角從哪邊拍') + seg('xcs', [['', '自動'], ['l', '左前方'], ['r', '右前方']], o.xcs || ''))}
      ${box('c', '牆面和天花板', `${pickd(BW, o.xbw)}・${pickd(CL, o.xcl)}`, p('床頭牆') + row('xbw', opts(BW), o.xbw || 0) + p('天花板') + row('xcl', opts(CL), o.xcl || 0))}
      ${box('d', '擺飾', `${deOf(o)[1]}・地毯${pickd(RG, o.rug)}`, p('牆上和盆栽') + row('dc0', DE.map(x => [x[0], x[1]]), deOf(o)[0]) + (wp ? p('植物') + row('xpt', opts(PT), o.xpt || 0) : '') + p('地毯') + row('rug', opts(RG), +o.rug || 0))}</section>`;
  }

  /* 鏡子：放在哪裡、每個角度看起來怎樣，都要講清楚，不然生圖會亂放 */
  const mirror = o => /^d_(100|82)/.test(o.desk) ? '拱形鏡，寬約 30、高約 43 公分，底部是一塊橫條紋木板。它直接站在化妝桌的桌面上、桌面的右半邊，立在右邊收納格的前面，擋住一部分收納格；鏡子頂端離地約 120 公分，比收納格頂高出約 22 公分。它不是放在收納格頂上，也不是掛在牆上' : o.desk === 'd_pet' ? '化妝桌上半部右邊的木框拉門鏡，是櫃子的一部分，鏡面跟層架前緣切齊' : o.desk === 'd_cha' ? '化妝桌的長方形上掀鏡，往上掀開立著，下緣接在桌面後方，鏡面朝前' : '';
  const footL = P => [P.wr === 'f' && '衣櫃', P.rp === 'f' && P.rack.n, P.dp === 'f' && P.desk.n].filter(Boolean);
  const headRow = P => [P.N1 && { n: P.N1.n, x: P.n1x, w: P.N1.w }, { n: '床', x: P.x0, w: P.bw }, P.N2 && { n: P.N2.n, x: P.n2x, w: P.N2.w }, P.desk && P.dp !== 'f' && { n: P.desk.n, x: P.dx, w: P.desk.w }, P.rack && P.rp !== 'f' && { n: P.rack.n, x: P.rx, w: P.rack.w }].filter(Boolean).sort((a, b) => a.x - b.x);
  const footRow = P => [P.wr === 'f' && { n: '衣櫃', x: P.wx, w: P.wfw }, P.door?.f && { n: '房門', x: P.door.x, w: P.door.W }, P.rp === 'f' && { n: P.rack.n, x: P.rx, w: P.rack.w }, P.dp === 'f' && { n: P.desk.n, x: P.dx, w: P.desk.w }].filter(Boolean);
  /* 房門在每一格看不看得到：正面和斜角拍不到床尾牆，斜角也拍不到鏡頭那側的牆 */
  function doorSay(P, o, k) {
    const D = P.door; if (!D) return ''; const s = D.L ? '左' : '右'; if (k === 2) return D.f ? `房門在畫面最下方那面牆的${s}邊，從上面看只剩一條細邊。` : `房門在畫面${s}邊那面牆的最下端，從上面看只剩一條細邊。`;
    const V = Bed3D.cams(P, o), sit = k === 3 && P.shot === 'sit', off = '房門在鏡頭外，這格拍不到，不要畫到別的牆。'; if (sit && D.f) return `看得到床尾牆${D.L ? '右' : '左'}端關著的房門（轉身看，左右相反）。`; if (D.f || k === 1 && D.L !== V.L) return off;
    const n = [D.z + 8, D.z + D.W / 2, D.z + D.W - 8].filter(z => sees(V.v[k], { x: D.x, z })).length; return n === 3 ? `看得到${sit ? `畫面${D.L ? '右' : '左'}` : s}邊牆上關著的房門。` : n ? `房門在畫面邊緣，只露出一部分。` : off;
  }
  const wardText = P => P.wr === 'f' ? P.both ? `床尾牆${P.wx ? '' : '左邊'}（面向床頭牆時），寬 ${P.wfw} 公分，右邊是${footN(P)}，` : P.wcut ? `床尾牆，寬 ${P.wfw} 公分，旁邊留給房門，沒有做滿，` : '床尾牆整面' : `${P.wr === 'l' ? '左' : '右'}邊${P.wcut ? `的牆，從床頭牆開始、長 ${P.wlen} 公分，靠床尾那段留給房門，沒有做滿，` : '整面牆'}`;
  function shotsOf(P, o) {
    const V = Bed3D.cams(P, o), s = V.L ? '右' : '左', F = footL(P), hid = F.length ? `。床尾牆的${F.join('、')}在鏡頭後面，這格拍不到，不要畫到別的牆` : '', sdN = P.sd && (P.sd.t === P.desk ? P.dn + (P.stool ? '和椅子' : '') : '收納櫃');
    const E = P.shot === 'sit' ? ['坐在床上看床尾', `坐在床上靠著床頭，正對床尾那面牆。前景只看得到床尾的被子，床頭牆、枕頭和床頭櫃都在鏡頭後面`] : P.shot === 'desk' ? [`${P.sd.t === P.desk ? P.dn : '收納櫃'}這一側`, `站在床尾往床頭牆看，主角是床${P.sd.s === 'l' ? '左' : '右'}邊的${sdN}，整件入鏡、正面朝鏡頭，旁邊看得到一部分的床`] : ['床邊近景', '站在床尾角落，靠近看床頭板、枕頭和床頭櫃'];
    const flat = [mirror(o) && '鏡子', +o.xbl === 1 && (P.N1 || P.N2) && '壁燈'].filter(Boolean);
    return [['左上', '正面', `站在床尾外面，正對床頭牆拍，鏡頭保持水平，${Math.abs(P.cx - V.v[0].p[0]) < 12 ? '床大約在畫面中間' : `床在畫面中間偏${P.cx < V.v[0].p[0] ? '左' : '右'}`}${P.bench ? '，床尾椅凳在床的前面' : ''}${hid}`], ['右上', '斜角 45 度', `站在床尾${s}邊的角落，斜看床頭牆，看得到床的${s}側面和整張床的長度${hid}`], ['左下', '俯瞰', `從正上方垂直往下看，只看得到家具的頂面和地板。床頭靠畫面上方的牆，床尾在下方，左右跟正面那格一樣${flat.length ? `。${flat.join('、')}從上面看只剩一條細邊，看不到正面` : ''}`], ['右下', E[0], E[1]]];
  }
  const szT = x => x.o ? `直徑 ${x.w}、高 ${x.hh || x.h}` : `寬 ${x.w}、深 ${x.d}、高 ${x.hh || x.h}`;
  function items(o, P) {
    const l = [], same = P.N1 && P.N2 && o.nl === o.nr, two = P.desk && P.rack && P.dp === P.rp, lr = s => s === 'l' ? '左' : '右';
    if (P.N1) l.push({ k: o.nl, x: P.N1, where: same ? '床頭左右兩邊各一個，緊靠床，兩個一模一樣' : '床頭左邊，緊靠床' }); if (P.N2 && !same) l.push({ k: o.nr, x: P.N2, where: '床頭右邊，緊靠床' });
    if (P.desk) l.push({ k: o.desk, x: P.desk, where: P.dp === 'f' ? `靠床尾牆，面向床${two ? '，在收納櫃右邊' : P.both ? '，在衣櫃旁邊' : ''}` : `靠床頭牆，在床的${lr(P.dp)}邊牆角` }); if (P.stool) l.push({ k: o.st2, x: P.stool, where: P.stool.ch ? `${P.dn}前面，椅子面向桌子` : `${P.dn}正前方，半收在桌下` });
    if (P.rack) l.push({ k: o.dr, x: P.rack, where: P.rp === 'f' ? `靠床尾牆，正面朝床${two ? `，在${P.dn}左邊` : P.both ? '，在衣櫃旁邊' : ''}` : `靠床頭牆，在床的${lr(P.rp)}邊${two ? `，${P.dn}和床中間` : '牆角'}，正面朝房間` });
    if (P.bench) l.push({ k: o.be, x: P.bench, where: `床尾正前方${Math.abs(P.bx + P.bench.w / 2 - P.cx) < 1 ? '中間' : P.pos === 'l' ? '，左端靠著左牆' : '，右端靠著右牆'}，貼著床尾，長邊跟床尾平行` });
    return l.map(i => ({ ...i, n: i.x.n, size: szT(i.x) }));
  }
  const dets = l => l.flatMap(x => (BEDP.it[x.k].d || []).map((d, i) => ({ n: x.n, f: d[0], t: d[1], i }))).map((x, j) => ({ ...x, j })).sort((a, b) => a.i - b.i || a.j - b.j).slice(0, 12).sort((a, b) => a.j - b.j);   // 最多 12 張，每件先輪一張
  function scene(o, P) {   // 給 view4.js 算每件家具在畫面哪裡
    const D = deco(o, P), I = [], add = (n, x, w, h, z, d, e) => I.push({ n, b: [x, x + w, 0, h, z, z + d], ...e }), hh = q => q.hh || q.h, V = Bed3D.cams(P, o), q = P.door;
    add('床', P.x0, P.bw, 50, 0, P.bl, { main: 1 }); if (P.N1) add('左邊床頭櫃', P.n1x, P.N1.w, hh(P.N1), 2, P.N1.d); if (P.N2) add('右邊床頭櫃', P.n2x, P.N2.w, hh(P.N2), 2, P.N2.d); if (P.desk) add(P.dn, P.dx, P.desk.w, hh(P.desk), P.dz, P.desk.d, { foot: P.dp === 'f' }); if (P.rack) add('收納櫃', P.rx, P.rack.w, hh(P.rack), P.rz, P.rack.d, { foot: P.rp === 'f' }); if (P.bench) add('床尾椅凳', P.bx, P.bench.w, P.bench.h, P.bl + 2, P.bench.d);
    if (P.wr === 'f') add('衣櫃', P.wx, P.wfw, 225, P.d - WD, WD, { foot: 1 }); else if (P.wr) add('衣櫃', P.wr === 'l' ? 0 : P.w - WD, WD, 225, 0, P.wlen); if (q) q.f ? add('房門', q.x, q.W, 205, P.d - 2, 2, { foot: 1 }) : add('房門', q.L ? 0 : P.w - 2, 2, 205, q.z, q.W, { wall: q.L ? 'l' : 'r' });
    if (D.plant) add('盆栽', D.plant.x - 17, 34, 100, D.plant.z - 17, 34); if (D.lamp) add('落地燈', D.lamp.x - 17, 34, 150, D.lamp.z - 17, 34); const HO = [], wn = o.win && o.win !== P.wr ? o.win : ''; if (wn) { const z0 = Math.min(P.d * .55, P.bl * .5), same = q && q.k === wn, z = same ? Math.min(z0, q.z - 100) : z0, l = same ? Math.min(140, P.d * .42, q.z - 12 - z) : Math.min(140, P.d * .42), x = wn === 'l' ? 0 : P.w; HO.push({ n: '窗戶', s: wn, t: `有${at(WK, o.xwk)[1]}`, b: [x - 2, x + 2, ...Shell.winY(o), z, z + l] }) } if (q) HO.push({ at: q.f ? '床尾牆' : '', s: q.L ? 'l' : 'r', t: `${q.f ? `的${q.L ? '左' : '右'}端` : '最靠近床尾的地方'}有一扇關著的房門`, quiet: 1 });
    return { room: '主臥', holes: HO, w: P.w, d: P.d, back: '床頭牆', front: '床尾牆', main: '床', c: V.v, L: V.L, items: I };
  }
  const extra = (o, P, k) => `${shotsOf(P, o)[k][2]}。${doorSay(P, o, k)}${decoSay(o, P, deco(o, P), k)}`;
  function words(o, P, k) {
    const DC = deco(o, P), it = items(o, P), b = P.b, wall = WC[o.wall] || WC[0], none = !b.t, win = o.win && o.win !== P.wr ? o.win : '', flip = P.shot === 'sit', bl = bedLamp(o, P), mr = mirror(o), bn = P.N1 && P.N2 ? 2 : 1;
    const add = [DC.plant && { n: '盆栽', x: DC.plant.x }, DC.lamp && { n: '落地燈', x: DC.lamp.x }], fr = footRow(P);
    const all = count([['床', 1, '張'], ...it.map(x => [x.n, /兩個一模一樣/.test(x.where) ? 2 : 1]), P.wr && ['衣櫃', 1, '組'], P.door && ['房門', 1, '扇'], bl && [`床頭${at(BL, o.xbl)[0]}`, bn, '盞'], +o.rug && ['地毯', 1, '張'], DC.art && (DC.art.k === 'two' ? ['小掛畫', 2, '幅'] : ['掛畫', 1, '幅']), DC.plant && ['盆栽', 1, '盆'], DC.lamp && ['落地燈', 1, '盞']]);
    const note = [`${none ? '' : '床頭板、'}抽屜、門片、腳的樣子和數量都不要自己加、不要自己改。抽屜和門片都是關上的。`, `被子和床單只蓋住床墊，不要垂下來蓋到床架。${none ? '床架側邊和床腳' : '床頭板、床架側邊和床腳'}都要看得到。`, mr && `鏡子只有 1 面，就是${P.dn}上那面，牆上沒有掛鏡子。`].filter(Boolean);
    if (isBox(o.desk) && P.desk) note.push('化妝桌左邊的櫃子沒有碰到地板：櫃底離地約 30 公分，底下整塊是空的，看得到後面的牆和地板。只有最外側的左右兩片側板落地。四格都要這樣，不要把櫃子畫到地板。');
    if (none) note.push('這張床沒有床頭板，枕頭後面直接是牆，不要自己加床頭板。'); if (b.ft) note.push('這張床床頭和床尾都有布面板子，不要漏掉床尾那片。'); if (P.size === 3.5) note.push('這是單人加大的床，床墊寬約 105 公分，不要畫成雙人床。'); if (b.id === 'motta') note.push('這張床很低、幾乎貼地，不要畫出長的床腳。');
    return View4.words({
      R: '主臥', S: scene(o, P), T: shotsOf(P, o), see: m => extra(o, P, m), all,
      pos: `床頭貼著床頭牆${P.pos === 'c' ? '' : `，床的${P.pos === 'l' ? '左' : '右'}邊貼牆`}，${P.bench ? '床尾椅凳後面' : '床尾'}留 ${P.foot} 公分走道。床頭牆由左到右，單位公分：${strip(headRow(P), [P.xa, P.xb], add)}。${fr.length > 1 || fr.length && P.wr !== 'f' ? `床尾牆，坐在床上看過去由左到右：${strip(fr, [P.xa, P.xb], [], 1)}。` : ''}`,
      body: `【床】PDF 附圖 3 是外形，附圖 4 是材質和顏色。${b.n} ${b.col}，${SZ[P.size]}，外寬 ${P.bw}、長 ${P.bl}、高 ${b.h} 公分。${LOOK[b.id]}。
床的顏色：${colorLine(o)}
【寢具】${(BC[o.bcol] || BC[0])[0]}素面床包和被子，${P.size === 3.5 ? '一個枕頭' : '兩個枕頭並排靠著床頭'}，布面平整、只有幾道自然的淺皺褶，床墊厚約 25 公分。
${it.length ? `【其他家具】PDF 附圖 5 是實品照，每件都有照片、特寫和說明。照片裡的書和小東西不要畫。\n${it.map(x => `・${x.n}：${look(x.k)}。${x.size} 公分，${x.where}。`).join('\n')}\n` : ''}${mr ? `【鏡子】${mr}。鏡面只映出對面的淺色牆，沒有人、相機和其他家具。\n` : ''}${P.wr ? `【衣櫃】${wardText(P)}是${wrOf(o)[1]}系統衣櫃，受光面色碼 ${wrOf(o)[2]}，四格都是這個顏色${wrOf(o) === WR[0] ? '' : '，不要畫成白色'}。深 60 公分、到頂，線條簡單，門片全部關上。\n` : ''}${P.door ? `【房門】只有 1 扇，淺木色素面門片，寬 ${P.door.W}、高約 205 公分，關著。${P.wr ? '房門和衣櫃是分開的，不要疊在一起。' : ''}\n` : ''}【要注意】
${note.map(x => '・' + x).join('\n')}
【擺飾】${rugText(o)}${bl ? `${bl}，${dark(o) ? '開著' : '沒有開'}；` : '不要床頭燈；'}${dText(o, DC)}${DC.art ? '' : '床頭正上方的牆面是空的。'}不要加電視。`,
      room: `${(FL[o.fl] || FL[0])[1]}，${wall[2]}，${(ST[o.st] || ST[0])[1]}；風格只影響材質和氣氛，不要因為風格多加東西。${at(CL, o.xcl)[1]}。${at(BW, o.xbw)[1] ? `床頭牆${at(BW, o.xbw)[1]}。` : ''}${win && dark(o) ? `窗外是${+o.xtm === 3 ? '傍晚的天色' : '夜景'}。` : ''}`,
      light: `${lightText(o, P, DC)}。${sunText(o, win, flip)}床要看得出原本的顏色。`,
      check: `${none ? '床架' : '床頭板'}、床腳和寢具；該空的地方是空的${isBox(o.desk) && P.desk ? '，化妝桌左邊櫃子底下看得到牆和地板' : ''}；${mr ? '鏡子站在桌面上，牆上沒有鏡子；' : ''}`
    }, k);
  }

  /* ── PDF 每一頁 ── */
  const pText = (o, P) => tPage('AI 四宮格　主臥　請照這份附件生圖', words(o, P));
  async function pShots(o, P) {
    return View4.basePage(await Bed3D.shots({ ...room(o), dc: deco(o, P), sh: o }, 1280, 960), shotsOf(P, o));
  }
  const img = k => { const u = BEDP.it[k], a = u.m.front || u.m.ang; return { f: u.f, a, b: u.m.front ? u.m.ang || u.m.side : null, bn: u.m.front && u.m.ang ? '斜角' : '側面' } };
  async function pPlan(o, P) {
    const [c, g] = page('附圖 2　配置圖：照公分等比例'), z = Math.min(640 / P.w, 880 / P.d), X = 140 + (640 - P.w * z) / 2, Y = 180, px = v => X + v * z, py = v => Y + v * z;
    const box = (x, y, w, d, t, fill, rd) => { g.fillStyle = fill; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); rd ? g.ellipse(px(x + w / 2), py(y + d / 2), w * z / 2, d * z / 2, 0, 0, 7) : g.rect(px(x), py(y), w * z, d * z); g.fill(); g.stroke(); if (t) { let n = 22; g.font = f(n, 1); while (n > 14 && g.measureText(t).width > w * z - 6) g.font = f(--n, 1); if (g.measureText(t).width <= w * z - 2) say(g, t, px(x + w / 2), py(y + d / 2) + 8, n, INK, 1, 'center') } };
    g.fillStyle = '#FAF7F2'; g.fillRect(X, Y, P.w * z, P.d * z); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(X, Y, P.w * z, P.d * z);
    if (P.wr === 'f') box(P.wx, P.d - WD, P.wfw, WD, '衣櫃', wrOf(o)[2] + '99'); else if (P.wr) box(P.wr === 'l' ? 0 : P.w - WD, 0, WD, P.wlen, '衣櫃', wrOf(o)[2] + '99');
    if (P.door) { const D = P.door, [hx, hz] = D.H; g.strokeStyle = '#F4EADB'; g.lineWidth = 9; g.beginPath(); g.moveTo(px(hx), py(hz)); g.lineTo(px(hx + D.C[0] * D.W), py(hz + D.C[1] * D.W)); g.stroke(); g.strokeStyle = LINE; g.lineWidth = 3; g.stroke(); say(g, '房門', px(hx + D.C[0] * D.W / 2 + D.N[0] * 24), py(hz + D.C[1] * D.W / 2 + D.N[1] * 14) + 7, 20, INK, 1, 'center') }
    box(P.x0, 0, P.bw, P.bl, '', cc(o).hb + '66'); const mw = P.mw, one = P.size === 3.5, mz = Math.max(3, P.bl - P.ml - (P.b.ft ? 8 : 5)); g.fillStyle = '#FFFFFFCC'; g.fillRect(px(P.cx - mw / 2), py(mz), mw * z, P.ml * z); g.strokeRect(px(P.cx - mw / 2), py(mz), mw * z, P.ml * z);(one ? [0] : [-1, 1]).forEach(s => { g.strokeRect(px(P.cx + (one ? -34 : s < 0 ? -mw / 2 + 8 : 5)), py(mz + 8), (one ? 68 : mw / 2 - 13) * z, 42 * z) }); say(g, `${P.b.n.replace(/ .*?(床[架框])/, ' $1')}`, px(P.cx), py(P.bl * .55), 26, INK, 1, 'center'); say(g, `${P.bw}×${P.bl}`, px(P.cx), py(P.bl * .55) + 34, 24, INK, 0, 'center');
    if (P.N1) box(P.n1x, 2, P.N1.w, P.N1.d, '床頭櫃', '#EADBC5', P.N1.o); if (P.N2) box(P.n2x, 2, P.N2.w, P.N2.d, '床頭櫃', '#EADBC5', P.N2.o);
    const so = P.stool?.ch ? 16 : 6; if (P.bench) box(P.bx, P.bl + 2, P.bench.w, P.bench.d, '椅凳', '#F1E6D6', P.bench.o); if (P.rack) box(P.rx, P.rz, P.rack.w, P.rack.d, '收納櫃', '#E6D3B8'); if (P.stool) box(P.sx - P.stool.w / 2, P.dp === 'f' ? P.dz - P.stool.d / 2 - so : P.desk.d + so - P.stool.d / 2, P.stool.w, P.stool.d, '', '#F6EFE4', P.stool.o); if (P.desk) box(P.dx, P.dz, P.desk.w, P.desk.d, P.dn, '#E2CBAE');
    dim(g, X, Y - 36, X + P.w * z, Y - 36, `床頭牆 ${P.w}`); dim(g, X - 62, Y, X - 62, Y + P.d * z, `深 ${P.d}`); const yy = py(P.bl * .8); if (P.left > 0) dim(g, px(P.xa), yy, px(P.x0), yy, String(P.left)); if (P.right > 0) dim(g, px(P.x0 + P.bw), yy, px(P.xb), yy, String(P.right));
    const F = [P.wr === 'f' && [Math.max(P.wx + 15, Math.min(P.wx + P.wfw - 15, P.both ? P.wx + P.wfw / 2 : P.cx + (P.bench ? P.bw * .3 : 0))), P.d - WD, P.footW], P.rp === 'f' && [P.rx + P.rack.w * .3, P.rz, P.footR], P.dp === 'f' && [P.dx + P.desk.w * .25, P.dz, P.footD]].filter(Boolean); if (!F.length) F.push([P.cx, P.d, P.foot]); for (const [x, e, v] of F) if (v > 0) dim(g, px(x), py(P.bl + P.be), px(x), py(e), String(v));
    const DC = deco(o, P); for (const [n, q, c] of [['盆栽', DC.plant, '#B9C9A8'], ['燈', DC.lamp, '#F3DFA9']]) if (q) { box(q.x - 16, q.z - 16, 32, 32, '', c, 1); say(g, n, px(q.x), py(q.z) + 7, 18, INK, 1, 'center') }
    say(g, '上方＝床頭牆　下方＝床尾牆', X + P.w * z / 2, Y + P.d * z + 44, 24, SUB, 0, 'center');
    /* 右邊：牆的正面 */
    const q = Math.min(640 / P.w, 400 / 240), EX = 900 + (640 - P.w * q) / 2, face = (y, t) => { g.fillStyle = '#F7F4EF'; g.fillRect(EX, y, P.w * q, 240 * q); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(EX, y, P.w * q, 240 * q); say(g, t, EX + P.w * q / 2, y - 14, 24, SUB, 0, 'center'); return y + 240 * q };
    const stand = async (u, m, x, w, y, H) => { const h = H || m[3] * w / m[2]; g.globalCompositeOperation = 'multiply'; g.drawImage(await load(u), m[0], m[1], m[2], m[3], EX + x * q, y - h * q, w * q, h * q); g.globalCompositeOperation = 'source-over' }, item = (k, x, w, y) => { const u = img(k); return stand(u.f, u.a, x, w, y) }, robe = (x, w, y) => { g.fillStyle = wrOf(o)[2] + '99'; g.fillRect(EX + x * q, y - 225 * q, w * q, 225 * q); g.strokeStyle = LINE; g.lineWidth = 1.5; g.strokeRect(EX + x * q, y - 225 * q, w * q, 225 * q); say(g, '衣櫃', EX + (x + w / 2) * q, y - 112 * q, 22, INK, 0, 'center') };
    const y1 = face(150, `床頭牆：寬 ${P.w}，高約 240`), p = pic(o); if (P.wr === 'l') robe(0, WD, y1); if (P.wr === 'r') robe(P.w - WD, WD, y1);
    if (P.N1) await item(o.nl, P.n1x, P.N1.w, y1); if (P.N2) await item(o.nr, P.n2x, P.N2.w, y1); if (P.desk && P.dp !== 'f') await item(o.desk, P.dx, P.desk.w, y1); if (P.rack && P.rp !== 'f') await item(o.dr, P.rx, P.rack.w, y1);
    if (p.m.front) await stand(p.f, p.m.front, P.x0, P.bw, y1, P.size === 3.5 && P.b.z[6] ? p.m.front[3] * P.b.z[6] / p.m.front[2] : 0); else { g.fillStyle = cc(o).hb; if (P.b.t) g.fillRect(EX + (P.x0 + (P.b.hw || 0) / 2) * q, y1 - P.b.h * q, (P.bw - (P.b.hw || 0)) * q, (P.b.h - 28) * q); g.fillStyle = '#F7F4EE'; g.fillRect(EX + (P.cx - P.mw / 2) * q, y1 - 50 * q, P.mw * q, 24 * q); g.fillStyle = shadeC(cc(o).fr); g.fillRect(EX + P.x0 * q, y1 - 28 * q, P.bw * q, 9 * q);[P.x0 + 14, P.x0 + P.bw - 18].forEach(x => g.fillRect(EX + x * q, y1 - 19 * q, 4 * q, 19 * q)) }
    decoFront(g, DC, EX, q, y1); { const X = v => EX + v * q, Y = v => y1 - v * q; for (const [x, y] of DC.bed.x) { g.fillStyle = '#F3DFA9'; if (DC.bed.k === 0) { g.fillRect(X(x - 10), Y(y + 28), 20 * q, 15 * q); g.fillRect(X(x - 1), Y(y + 14), 2 * q, 14 * q) } if (DC.bed.k === 1) g.fillRect(X(x - 7), Y(146), 14 * q, 14 * q); if (DC.bed.k === 2) { g.fillRect(X(x - 9), Y(114), 18 * q, 14 * q); g.fillStyle = '#6B5A4A'; g.fillRect(X(x) - 1, Y(240), 2, 126 * q) } } }
    dim(g, EX + P.x0 * q, y1 + 30, EX + (P.x0 + P.bw) * q, y1 + 30, `床 ${P.bw}`); if (P.desk && P.dp !== 'f') dim(g, EX + P.dx * q, y1 + 30, EX + (P.dx + P.desk.w) * q, y1 + 30, String(P.desk.w)); if (P.rack && P.rp !== 'f') dim(g, EX + P.rx * q, y1 + 30, EX + (P.rx + P.rack.w) * q, y1 + 30, String(P.rack.w));
    const y2 = face(y1 + 120, P.any || P.wr === 'f' || P.door?.f ? '床尾牆（轉身看，左右相反）' : '床尾牆：沒有放家具'); if (P.wr === 'f') robe(P.w - P.wx - P.wfw, P.wfw, y2); if (P.door?.f) { const x = P.w - P.door.x - P.door.W; g.fillStyle = '#E6D8C4'; g.fillRect(EX + x * q, y2 - 205 * q, P.door.W * q, 205 * q); g.strokeStyle = LINE; g.lineWidth = 1.5; g.strokeRect(EX + x * q, y2 - 205 * q, P.door.W * q, 205 * q); say(g, '房門', EX + (x + P.door.W / 2) * q, y2 - 100 * q, 22, SUB, 0, 'center') } for (const [on, k, t, x0, n] of [[P.dp === 'f', o.desk, P.desk, P.dx, P.dn], [P.rp === 'f', o.dr, P.rack, P.rx, '收納櫃']]) if (on) { const x = P.w - x0 - t.w; await item(k, x, t.w, y2); dim(g, EX + x * q, y2 + 30, EX + (x + t.w) * q, y2 + 30, `${n} ${t.w}`) } return c;
  }
  const shadeC = h => h;
  async function pBed(o, P) {
    const p = pic(o), i = await load(p.f), b = P.b, [c, g] = page(`附圖 3　床的實品照：${b.n} ${b.col}　${SZ[P.size]}`); say(g, `外寬 ${P.bw}・長 ${P.bl}・高 ${b.h} 公分${P.b.id === 'antb' && (P.size === 7 || P.size === 3.5) ? `（照片是別的尺寸，寬度和長度照這裡的數字）` : ''}`, 60, 130, 27, SUB); const F = p.m.front, S = p.m.side;
    if (!F) { put(g, i, p.m.ang, 160, 180, 1280, 820); say(g, '外形、床頭板和床腳以這張為準（床墊不用照畫）', PW / 2, 1080, 28, INK, 1, 'center'); return c }
    put(g, i, p.m.ang, 160, 155, 1280, 520); say(g, '外形、床頭板和床腳以這張為準（床墊不用照畫）', PW / 2, 725, 26, INK, 1, 'center'); put(g, i, F, S ? 90 : 450, 765, 700, 330); say(g, '正面', S ? 440 : 800, 1140, 26, INK, 1, 'center'); if (S) { put(g, i, S, 830, 765, 700, 330); say(g, '側面', 1180, 1140, 26, INK, 1, 'center') } return c;
  }
  async function pCloth(o) {
    const p = pic(o), b = bedOf(o), [c, g] = page(`附圖 4　床的材質和顏色：${b.n} ${b.col}`), all = ['motta', 'luna', 'antw'].includes(b.id), L = [[p.hb, p.hs, all ? '整張床' : '床頭板'], [p.fr, p.fs, b.id === 'nova' ? '木框和木腳' : p.hb ? '床架木頭' : '整張床的木頭']].filter(x => x[0] && !(b.id === 'antw' && x[2] === '床架木頭')), W = L.length > 1 ? 720 : 1480;
    if (b.id === 'antw') L[0][1] = p.hs || p.fs; for (let n = 0; n < L.length; n++) { const [h, s, t] = L[n], x = 60 + n * 760, two = s && W > 1000, sw = two ? 960 : W; if (s) { const i = await load(s); g.drawImage(i, x, 130, sw, two ? 640 : 400) } g.fillStyle = h; two ? g.fillRect(x + 1000, 130, 480, 640) : g.fillRect(x, s ? 530 : 130, W, s ? 240 : 640); say(g, two ? `${t}特寫：${stuff(o)}` : `${t}　受光面 ${h}`, x + sw / 2, 822, 28, INK, 1, 'center'); if (two) say(g, `受光面 ${h}`, x + 1240, 822, 28, INK, 1, 'center') }
    say(g, '四格裡的床都是這個顏色', 60, 905, 30, INK, 1); put(g, await load(p.f), p.m.front || p.m.ang, 60, 930, 700, 230); say(g, '跟牆、地板放在一起看', 860, 905, 30, INK, 1);
    const T = [[(WC[o.wall] || WC[0])[1], '牆'], ...L.map(x => [x[0], x[2].replace('整張床的木頭', '床').replace('整張床', '床')]), [(FL[o.fl] || FL[0])[2], '地板']], tw = 680 / T.length; T.forEach(([a, t], k) => { g.fillStyle = a; g.fillRect(860 + k * tw, 930, tw, 180); say(g, t, 860 + (k + .5) * tw, 1150, 26, INK, 0, 'center') }); return c;
  }
  /* 附圖 5：每件家具的照片、特寫和說明放在同一塊。超級收納化妝桌一件一頁、照片上標號碼；其他一頁兩件 */
  async function pItems(o, P) {
    const l = items(o, P); if (!l.length) return []; const G = [], rest = []; for (const x of l) isBox(x.k) ? G.push([x]) : rest.push(x); for (let n = 0; n < rest.length; n += 2) G.push(rest.slice(n, n + 2));
    const para = (g, s, x, y, w, n, lh, c = INK, b) => { g.font = f(n, b); const L = wrap(g, s, w); L.forEach((q, i) => say(g, q, x, y + i * lh, n, c, b)); return L.length * lh }, tall = (g, L, w, n, lh, gap) => { g.font = f(n); return L.reduce((a, s) => a + wrap(g, s, w).length * lh + gap, 0) };
    const cap = (g, t, x, y, w) => { g.font = f(22); wrap(g, t, w).slice(0, 2).forEach((q, i) => say(g, q, x + w / 2, y + i * 27, 22, INK, 0, 'center')) }, dot = (g, n, x, y, r = 19) => { g.fillStyle = '#A33A28'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); say(g, String(n), x, y + r * .45, r * 1.25, '#fff', 1, 'center') };
    const out = []; for (let p = 0; p < G.length; p++) {
      const [c, g] = page(`附圖 5${G.length > 1 ? `（${p + 1}／${G.length}）` : ''}　其他家具實品照：照片和旁邊的說明一起看`), A = G[p], H = 1090 / A.length;
      for (let n = 0; n < A.length; n++) {
        const it = A[n], y = 108 + n * H, u = BEDP.it[it.k], i = await load(u.f), D = u.d || []; if (n) { g.fillStyle = '#E6DACB'; g.fillRect(60, y - 4, 1480, 2) }
        say(g, it.n, 60, y + 36, 30, INK, 1); g.font = f(30, 1); say(g, it.size + ' 公分', 84 + g.measureText(it.n).width, y + 36, 24, SUB);
        if (isBox(it.k)) {
          const m = u.m.front, k = Math.min(560 / m[2], 640 / m[3]), w = m[2] * k, h = m[3] * k, X = 60 + (560 - w) / 2, Y = y + 56, Q = boxPts(it.k); g.drawImage(i, m[0], m[1], m[2], m[3], X, Y, w, h); Q.forEach(([a, b], j) => dot(g, j + 1, X + w * a, Y + h * b));
          let ty = y + 84; ty += para(g, `顏色：${boxCol(it.k)}。`, 660, ty, 880, 25, 33, INK, 1) + 8; Q.forEach(([, , s], j) => { dot(g, j + 1, 676, ty - 9, 16); ty += para(g, s, 706, ty, 834, 24, 32, j ? INK : '#A33A28', !j) + 9 });
          const w4 = 355; put(g, i, u.m.ang, 60, y + 722, w4, 300); cap(g, '斜角：左邊櫃子底下是空的', 60, y + 1052, w4); for (let j = 0; j < D.length; j++) { const x = 60 + (j + 1) * 375; put(g, await load(D[j][0]), null, x, y + 722, w4, 300); cap(g, D[j][1], x, y + 1052, w4) } continue;
        }
        const one = A.length === 1, V = [u.m.front || u.m.ang, u.m.front ? u.m.ang || u.m.side : null].filter(Boolean), y0 = y + 54, hh = H - 74, vn = one ? 1 : V.length, vw = 760 / vn, vh = one ? hh / V.length : hh;   // 左邊大照片，右邊說明＋特寫
        for (let j = 0; j < V.length; j++) { const x = 60 + (one ? 0 : j * vw), v = y0 + (one ? j * vh : 0); put(g, i, V[j], x, v, vw - 24, vh - 40); say(g, j ? u.m.ang ? '斜角' : '側面' : u.m.front ? '正面' : '斜角', x + vw / 2 - 12, v + vh - 10, 22, INK, 1, 'center') }
        const B = bits(it.k); let z = 25; while (z > 19 && tall(g, B, 660, z, z + 8, 8) > hh * (D.length ? .5 : .9)) z--; let ty = y0 + 14; say(g, '看照片要注意：', 850, ty, z, '#A33A28', 1); ty += z + 12; for (const s of B) { say(g, '・', 850, ty, z); ty += para(g, s, 876, ty, 660, z, z + 8) + 8 }
        ty -= 14; const left = y0 + hh - ty, dn = one ? 1 : Math.max(D.length, 2), dw = 690 / dn, dh = one ? Math.min(430, left / Math.max(D.length, 1)) : left; for (let j = 0; j < D.length; j++) { const x = 850 + (one ? 0 : j * dw), v = ty + (one ? j * dh : 0); put(g, await load(D[j][0]), null, x, v, dw - 16, dh - 40); say(g, '特寫：' + D[j][1], x + dw / 2 - 8, v + dh - 10, 22, INK, 1, 'center') }
      } out.push(c);
    } return out;
  }
  async function make(o) { const P = plan(room(o)); return [pText(o, P), await pShots(o, P), await pPlan(o, P), await pBed(o, P), await pCloth(o), ...await pItems(o, P)] }

  /* 修正句：每一句都是「只改這件事」＋「回去看 PDF，款式照實品照」。只寫「其他不要動」，生圖搬了位置就會順手換款式 */
  const mirLook = o => isBox(o.desk) ? `上緣是半圓的拱形鏡，鏡面外圍一圈細木框，木頭顏色跟化妝桌一樣；鏡面下方接一塊有橫條紋的木板；頂端一條彎成小圈的細皮提帶。寬約 30、高約 43 公分` : o.desk === 'd_pet' ? '直的長方形鏡子，外圍是淺橡木色木框，跟櫃子同一種木頭' : o.desk === 'd_cha' ? '橫的長方形鏡子，外圍是深胡桃色木框，跟桌子同一種木頭' : '';
  const keep = (o, no = '', one) => {
    const P = plan(room(o)), L = no === 'items' ? [] : items(o, P), l = [no !== 'bed' && `・床（附圖 3）：${LOOK[bedOf(o).id]}。`, ...L.map(x => `・${x.n}（附圖 5）：${look(x.k)}。`), P.wr && `・衣櫃：${wrOf(o)[1]}系統衣櫃，色碼 ${wrOf(o)[2]}。`].filter(Boolean);
    return `\n\n【款式不能跟著變，這點最重要】\n動手前先回去看我一開始附的 PDF：附圖 3 是床${items(o, P).length ? '，附圖 5 是其他家具' : ''}，照片、特寫和旁邊的說明一起看。這次只改上面那件事，不要重新設計家具。外形、抽屜數量、把手、腳、材質和顏色，都以 PDF 的實品照為準，不是以剛剛生成的圖為準：\n${l.join('\n')}\n改完再拿 PDF 的實品照逐件對一次，${one ? '這一格' : '四格'}裡有哪一件的款式不一樣，就照實品照畫回來。`;
  };
  const deskPg = (cs, o) => { const l = items(o, plan(room(o))), B = l.filter(x => isBox(x.k)).length, n = isBox(o.desk) ? 0 : B + Math.floor(l.filter(x => !isBox(x.k)).findIndex(x => x.k === o.desk) / 2); return cs.slice(5 + n, 6 + n) };   // 化妝桌在附圖 5 的哪一頁，跟 items.js 的分頁一樣
  const holes = o => items(o, plan(room(o))).map(x => isBox(x.k) ? `・${x.n}：${boxPts(x.k)[0][2].replace('這裡是空的。', '')}` : hollow(x.k) && `・${x.n}：${hollow(x.k)}。`).filter(Boolean);
  const has = o => mirror(o) && plan(room(o)).desk, GO = '請編輯剛剛那張四宮格，';
  const REDO = [
    ['鏡子怪怪的', '化妝桌照片', (cs, o) => has(o) && deskPg(cs, o), o => `${GO}只改鏡子的位置，四格都要改。我剛貼的是這張化妝桌的實品照，鏡子要放在哪裡、長什麼樣子，都照這張。\n・放哪裡：整個房間只有 1 面鏡子。${mirror(o)}。\n・長什麼樣子：${mirLook(o)}。換位置的時候，鏡子的形狀、邊框和大小都不能變，不要換成別款鏡子。\n・牆上如果有鏡子就拿掉，那塊牆補成跟旁邊一樣的牆面。\n・左下俯瞰那格從正上方看，鏡子只剩一條細邊。\n化妝桌也要跟實品照一樣，不要因為移動鏡子就改掉桌子。光線和鏡頭角度不要動。${keep(o)}`],
    ['空的地方被補滿', '家具照', (cs, o) => cs.length > 5 && holes(o).length && cs.slice(5), o => `${GO}只改家具底下的空間，四格都要改。照我剛貼的實品照，該空的地方要空出來，看得到後面的牆和地板：\n${holes(o).join('\n')}\n只把多補的板子拿掉，抽屜、門片和把手維持實品照的樣子。家具的位置和大小、光線、鏡頭角度都不要動。${keep(o)}`],
    ['其他家具不對', '家具照', cs => cs.length > 5 && cs.slice(5), o => `${GO}只改下面這些家具，照我剛貼的實品照重畫，四格都要改：\n${items(o, plan(room(o))).map(x => `・${x.n}：${look(x.k)}。`).join('\n')}\n每件都留在原本的位置，大小不變。寢具、牆、地板、光線和四個鏡頭角度都維持原樣。${keep(o, 'items')}`],
    ['床的外形不對', '床的照片', cs => [cs[3]], o => `${GO}只改床的外形，照我剛貼的實品照重畫，四格都要改：${LOOK[bedOf(o).id]}。照片裡的床墊和白色背景不要照畫。床的位置、大小和顏色不要動，寢具、牆、地板、光線和四個鏡頭角度都維持原樣。${keep(o, 'bed')}`],
    ['床的顏色不對', '床的照片', cs => [cs[3], cs[4]], o => `${GO}只改床頭板和床架的顏色、材質，四格都要改。${colorLine(o).replace('附圖 4 ', '我剛貼的圖')}床的位置和大小不要動，寢具、牆、地板、光線和四個鏡頭角度都維持原樣。${keep(o)}`]];
  const fix = (o, k) => `請把四宮格${shotsOf(plan(room(o)), o)[k][0]}那一格單獨重畫成一張完整的橫式 4:3 圖片，畫質提高。鏡頭角度、位置和光線都跟那一格一樣，不要加文字。放大後看得更清楚的細節，照 PDF 的實品照畫，不要自己想像；這一格拍不到的家具不要加進來。${keep(o, '', 1)}`;
  const FIX = [
    ['多了一面鏡子', o => `${GO}只把鏡子拿掉，四格都要改。這個房間沒有獨立的鏡子，牆上的鏡子全部拿掉，那塊牆補成跟旁邊一樣的牆面。光線和鏡頭角度不要動。${keep(o)}`, o => !has(o)],
    ['牆變走道、牆不一樣', o => { const P = plan(room(o)); return View4.fixWall(GO, scene(o, P), shotsOf(P, o), keep(o)) }],
    ['角度不對', o => { const P = plan(room(o)); return View4.fixCam(GO, scene(o, P), shotsOf(P, o), k => extra(o, P, k), keep(o)) }],
    ['位置跑掉了', o => { const P = plan(room(o)), F = footRow(P); return `${GO}只移動家具的位置，四格都要一致，是同一間主臥。${View4.BACK}位置和大小照它，也對一下 PDF 附圖 2 的公分數：\n・床頭牆，站在床尾看由左到右，單位公分：${strip(headRow(P), [P.xa, P.xb])}\n${F.length > 1 || F.length && P.wr !== 'f' ? `・床尾牆，坐在床上看過去由左到右，單位公分：${strip(F, [P.xa, P.xb], [], 1)}\n` : ''}${items(o, P).map(x => `・${x.n}：${x.where}。\n`).join('')}3D 圖只看位置和大小，外形照實品照。光線和鏡頭角度不要動。${keep(o)}` }],
    ['被子蓋住床架', o => `${GO}只改被子，四格都要改。被子收短，只蓋住床墊，不要垂下來，床架側邊和床腳要露出來。露出來的床架照 PDF 附圖 3 的實品照畫。光線和鏡頭角度不要動。${keep(o)}`],
    ['擺飾不一致', o => { const P = plan(room(o)), D = deco(o, P); return `${GO}只改擺飾，四格要一致：\n${bedLamp(o, P) ? bedLamp(o, P) + '。\n' : ''}${dText(o, D)}\n${shotsOf(P, o).map((x, k) => [x[0], decoSay(o, P, D, k)]).filter(x => x[1]).map(x => x.join('：')).join('\n')}\n家具的位置、牆、地板、光線和鏡頭角度都維持原樣。${keep(o)}` }],
    ['衣櫃顏色不對', o => `${GO}只改衣櫃門片的顏色，四格都要改：${wrOf(o)[1]}系統衣櫃，受光面色碼 ${wrOf(o)[2]}。衣櫃的位置、寬度和門片數量不要動，其他家具、牆、地板、光線和鏡頭角度都維持原樣。${keep(o)}`, o => plan(room(o)).wr],
    ['光線不對', o => { const P = plan(room(o)); return `${GO}只改光線，四格都要改：${lightText(o, P, deco(o, P))}。${colorLine(o).replace('，照附圖 4 的特寫和色塊', '')}家具的位置、擺飾、牆、地板和鏡頭角度都維持原樣。${keep(o)}` }],
    ...['放大左上', '放大右上', '放大左下', '放大右下'].map((t, k) => [t, o => fix(o, k)])];

  /* ── 畫面 ── */
  const CARD = '這是 AI 示意圖，實際尺寸、顏色請以現場展示實品為準。', NUM = ['size', 'fl', 'wall', 'st', 'rug', 'bcol'];
  const PK = { bed: ['床', BEDS], nl: ['左邊床頭櫃', NIGHT], nr: ['右邊床頭櫃', NIGHT], desk: ['桌子', DESK, [['', '全部'], ['d', '化妝桌'], ['w', '書桌']]], st2: ['椅子', STOOL, [['', '全部'], ['s', '化妝凳'], ['c', '書桌椅']]], dr: ['收納櫃', RACK], be: ['床尾椅凳', BENCH] };
  const picOf = (k, i) => { if (k === 'bed') { const p = bp(i, BEDS[i].c[0]); return [p.f, p.m.ang] } const p = BEDP.it[i]; return [p.f, p.m.ang || p.m.front] }, rank = c => c === 'bad' ? 2 : c === 'warn' ? 1 : 0;
  const thumbs = el => $$('canvas[data-t]', el).forEach(async c => { const [k, i] = c.dataset.t.split('|'); c.removeAttribute('data-t'); try { const [u, m] = picOf(k, i), im = await load(u), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 192, 192); put(g, im, m, 10, 10, 172, 172) } catch (e) { console.error(e) } });
  const th = (k, i) => `<canvas class="b4t" width="192" height="192" data-t="${k}|${i}" aria-hidden="true"></canvas>`;
  /* 化妝桌取代那一側的床頭櫃；換邊時，床頭櫃搬到化妝桌原本那邊。a＝改之前的設定 */
  const van = o => !!DESK[o.desk] && !DESK[o.desk].wk, nk = s => s === 'l' ? 'nl' : 'nr';
  const settle = (o, a = {}) => { if (!van(o)) return o; const P = plan(room(o)), s = P.dp, p = van(a) && a.dp !== 'f' ? plan(room(a)).dp : ''; if (p !== s) { if (p && p !== P.pos && !o[nk(p)]) o[nk(p)] = o[nk(s)]; o[nk(s)] = '' } o.dp = s; return o };
  const VT = '化妝桌放床旁邊，取代那邊的床頭櫃，鏡子才不會對著床。';
  const withK = (o, k, i) => { const x = { ...o, [k]: i }; if (k === 'bed') { x.col = BEDS[i].c[0]; if (!bedOf(x).z[o.size]) x.size = SIZES(bedOf(x)).find(s => s <= o.size) || SIZES(bedOf(x))[0] } if (k === 'desk' && i) { const w = i[0] === 'w'; if (x.st2 && x.st2[0] !== (w ? 'c' : 's')) x.st2 = w ? 'c_cub' : 's_pet'; if (!w) { if (!van(o)) x.dp = ['l', 'r'].includes(o.wr) ? o.wr : ['r', 'l'].find(s => s !== o.pos && !(o.dr && o.rp === s) && !(+o.xlp && o.ls === s)) || 'r'; settle(x, o) } } return x };
  const left = P => P.over > 0 ? `床頭牆超過 ${P.over}` : P.foot < 0 ? `深度超過 ${r1(-P.foot)}` : P.wide > 0 ? `床尾牆超過 ${P.wide}` : P.both && P.wfw < 80 ? '床尾牆的衣櫃會放不下' : `床頭牆剩 ${P.free}・床尾剩 ${P.foot}`;
  function choose(o, k, done) {
    const [name, set, tabs] = PK[k], on = full(o); let tab = tabs && o[k] ? o[k][0] : '';
    const rows = Object.keys(set).map(i => { const x = withK(o, k, i), P = on && plan(room(x)), c = P ? verdict(P)[0] : '', q = set[i]; return { i, q, c, s: P ? left(P) : '', d: k === 'bed' ? SIZES(bedOf(x)).map(s => SZ[s]).join('、') + (q.c.length > 1 ? `・${q.c.length} 色` : '') : szT(q) } }).sort((a, b) => (a.c === 'bad') - (b.c === 'bad'));
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>選${name}</h1></div></div></header><main class="wrap rm g4" style="padding-top:8px">${tabs ? `<div class="seg" style="margin-bottom:12px">${tabs.map(([a, b]) => `<button type="button" data-tab="${a}">${b}</button>`).join('')}</div>` : ''}<div data-list></div></main>`);
    const draw = () => { $$('[data-tab]', el).forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); $('[data-list]', el).innerHTML = `${on ? '' : '<p class="hint">先填空間尺寸，這裡就會標剩幾公分。</p>'}${k === 'bed' ? '' : '<button type="button" class="btn soft" data-pick="" style="width:100%;margin-bottom:10px">不放</button>'}${rows.filter(r => !tab || r.i[0] === tab).map(r => `<button type="button" class="fit${o[k] === r.i ? ' on' : ''}" data-pick="${r.i}">${th(k, r.i)}<span><b>${esc(r.q.n)}</b><small>${r.d}</small>${r.s ? `<small class="g4t ${r.c}">${r.s}</small>` : ''}</span></button>`).join('')}`; thumbs(el) };
    draw(); el.addEventListener('click', async e => { const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close(); if (b = h('[data-tab]')) { tab = b.dataset.tab; return draw() } if (b = h('[data-pick]')) { await close(); done(b.dataset.pick) } });
  }
  /* 上面固定的小平面圖：上面是床頭牆，下面是床尾牆；紅色＝超出或撞到。跟客廳（grid4.js 的 mini）同一種畫法 */
  function mini(o, P) {
    const { w, d, xa, xb, over } = P, R = (x, y, a, b, c, e = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, a))}" height="${r1(Math.max(0, b))}" fill="${c}" ${e}/>`, st = 'stroke="#8B7355" stroke-width="2"', wood = '#D9BE98', cream = '#EADBC5', red = 'opacity=".75"';
    const ov = Math.max(0, over), L = P.pos === 'r' ? -ov : 0, G = P.pos === 'r' ? 0 : ov;   // 放不下時：靠左牆那邊的往左推、靠右牆那邊的往右推，看得出多出來多少
    const at = (x, side) => x + (side === 'l' ? L : side === 'r' ? G : 0), C = cc(o), sq = (t, x, y, c) => t.o ? `<ellipse cx="${r1(x + t.w / 2)}" cy="${r1(y + t.d / 2)}" rx="${t.w / 2}" ry="${t.d / 2}" fill="${c}" ${st}/>` : R(x, y, t.w, t.d, c, st + ' rx="3"');
    const s = [R(0, 0, w, d, '#FBF8F2', 'stroke="#4A372B" stroke-width="5"')], wd = (x, y, a, b) => s.push(R(x, y, a, b, '#DDD3C6', st) + `<path d="${a > b ? `M${r1(x + a / 2)} ${y}v${b}` : `M${x} ${r1(y + b / 2)}h${a}`}" ${st}/>`);
    if (P.wr === 'l') wd(0, 0, WD, P.wlen); if (P.wr === 'r') wd(w - WD, 0, WD, P.wlen); if (P.wr === 'f') wd(P.wx, d - WD, Math.max(0, P.wfw), WD);
    if (P.door) { const D = P.door, [a, b] = D.H, k = D.W, p = (v, u) => `${r1(a + v[0] * u)} ${r1(b + v[1] * u)}`; s.push(`<path d="M${p(D.C, k)}A${k} ${k} 0 0 ${D.f === D.L ? 0 : 1} ${p(D.N, k)}L${p(D.N, 0)}Z" fill="#EFE3D2" stroke="#8B7355" stroke-width="2"/><path d="M${p(D.C, 0)}L${p(D.C, k)}" stroke="#FBF8F2" stroke-width="7"/>`) }
    if (P.rack) s.push(sq(P.rack, at(P.rx, P.rp), P.rz, wood)); if (P.desk) s.push(sq(P.desk, at(P.dx, P.dp), P.dz, wood));
    if (P.stool) { const t = P.stool, a = t.ch ? 16 : 6; s.push(sq(t, at(P.sx, P.dp) - t.w / 2, P.dp === 'f' ? P.dz - t.d / 2 - a : P.desk.d + a - t.d / 2, cream)) }
    if (P.N1) s.push(sq(P.N1, P.n1x, 2, cream)); if (P.N2) s.push(sq(P.N2, P.n2x, 2, cream));
    s.push(R(P.x0, 2, P.bw, P.bl - 2, C.fr, st + ' rx="6"')); if (P.b.t) s.push(R(P.x0 + (P.b.hw || 0) / 2, 2, P.bw - (P.b.hw || 0), 12, C.hb, st + ' rx="4"'));
    const mw = P.mw, my = Math.max(P.b.t ? 15 : 5, P.bl - P.ml - 5), one = P.size === 3.5, pw = one ? 64 : mw / 2 - 14; s.push(R(P.cx - mw / 2, my, mw, P.ml, '#FFFDF9', st + ' rx="8"'));
    for (const x of one ? [P.cx - pw / 2] : [P.cx - mw / 2 + 9, P.cx + 5]) s.push(R(x, my + 8, pw, 38, '#F1E8DB', st + ' rx="8"')); s.push(`<path d="M${r1(P.cx - mw / 2)} ${r1(my + 62)}h${mw}" ${st}/>`);
    if (P.bench) s.push(sq(P.bench, P.bx, P.bl + 2, cream));
    const pl = deco(o, P).plant; if (pl) s.push(`<circle cx="${r1(pl.x)}" cy="${pl.z}" r="15" fill="#A9BF97" ${st}/>`);
    if (P.ls) s.push(`<circle cx="${r1(P.lx)}" cy="26" r="18" fill="#F6CF62" ${st}/><circle cx="${r1(P.lx)}" cy="26" r="4" fill="#8B7355"/>`);
    const e = P.bl + P.be, mid = y => Math.max(P.N1?.d || 0, P.N2?.d || 0, P.desk && P.dp !== 'f' ? P.desk.d : 0, P.rack && P.rp !== 'f' ? P.rack.d : 0, 60);
    if (ov) s.push(P.pos === 'r' ? R(xa - ov, 0, ov, mid(), '#C2402A', red) : R(xb, 0, ov, mid(), '#C2402A', red)); if (P.foot < 0) s.push(R(P.x0, e + P.foot, P.bw, -P.foot, '#C2402A', red)); if (P.wide > 0) s.push(R(P.fx, d - 60, P.wide, 60, '#C2402A', red));
    const l = Math.min(0, P.pos === 'r' ? xa - ov : 0, P.wide > 0 ? P.fx : 0), rr = Math.max(w, P.pos === 'r' ? 0 : xb + ov), b = Math.max(d, e);
    return `<svg viewBox="${r1(l - 6)} -6 ${r1(rr - l + 12)} ${r1(b + 12)}" aria-hidden="true">${s.join('')}</svg>`;
  }
  function topCard(o, P, c, t, fx) {
    const tile = (n, x, bad) => `<div class="${bad ? 'bad' : ''}"><span>${n}</span><b>${x}</b></div>`, cg = P.wr === 'l' ? P.left : P.wr === 'r' ? P.right : null;
    const a = [P.over > 0 ? tile('床頭牆超過', P.over, 1) : tile('床頭牆剩', P.free), P.over > 0 ? tile('牆寬', P.w) : tile('床左／右', `${P.left}／${P.right}`, Math.max(P.left, P.right) < 45),
      P.foot < 0 ? tile('深度超過', r1(-P.foot), 1) : tile(P.be ? '椅凳後面剩' : '床尾剩', P.foot, P.foot < 45), P.wide > 0 ? tile('床尾牆超過', P.wide, 1) : cg !== null && P.over <= 0 ? tile('床到衣櫃', cg, cg < 45) : tile('床外寬', P.bw)];
    return `<div class="g4m">${mini(o, P)}<div class="g4n">${a.join('')}</div></div>${P.ls || deco(o, P).plant ? `<p class="g4l">${P.ls ? `<i style="background:#F6CF62"></i>落地燈在床${P.ls === 'l' ? '左' : '右'}邊` : ''}${deco(o, P).plant ? '<i style="background:#A9BF97"></i>盆栽' : ''}</p>` : ''}<p class="g4s ${c}">${t}</p>${fx.length ? `<div class="scroll g4x">${fx.map((x, n) => `<button class="chip" data-use="${n}">${x[0]}</button>`).join('')}</div>` : c === 'bad' ? '<p class="hint">改一兩樣還是放不下，換小一點的床，或先拿掉一兩件家具。</p>' : ''}`;
  }

  /* 四宮格的配置一律讀「主臥與走道」那一份（BedWalk.cur），這裡只調配色和風格。from＝從 3D 那頁進來，返回就回到 3D */
  function openB(again, from) {
    const base = { fl: 0, wall: 0, st: 0, bcol: 0, rug: 0, win: '' }, o = { ...base, ...(store.get('bed4', null) || {}) }; const lay = () => { const c = BedWalk.cur(); for (const k of BedWalk.KEYS) o[k] = c[k] }; lay();
    let out = null, dl = null, busy = 0, turn = 0, S3 = null, wait; try { window.claude?.use('downloads').then(d => dl = d, () => { }) } catch { }
    const seg = (k, l, v) => `<div class="seg">${l.map(([a, b, x]) => `<button type="button" data-k="${k}" data-a="${a}" class="${String(v) === String(a) ? 'on' : ''}" ${x ? 'disabled' : ''} aria-pressed="${String(v) === String(a)}">${b}</button>`).join('')}</div>`;
    const row = (k, l, v, c = '') => `<div class="scroll ${c}" data-r="${k}">${l.map(([a, b, x]) => `<button type="button" class="chip${String(v ?? '') === String(a) ? ' on' : ''}" data-k="${k}" data-a="${a}" ${x ? 'disabled' : ''} aria-pressed="${String(v ?? '') === String(a)}">${b}</button>`).join('')}</div>`;
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>AI 四宮格　主臥</h1></div></div></header><main class="wrap rm g4">
      <div class="stage"><canvas aria-label="主臥 3D 示意圖，左右滑可以轉"></canvas><canvas class="ov" aria-hidden="true"></canvas><div class="vw">${[['tilt', '斜看'], ['top', '俯視']].map(([a, b], n) => `<button data-vw="${a}" class="${n ? '' : 'on'}">${b}</button>`).join('')}</div><button class="shotb" data-3d>改配置</button><p class="say" aria-live="polite"></p></div>
      <div id="ctl"></div><button class="btn main g4go" data-go>做成 PDF</button><div id="out"></div>${wmCard}</main>`), [cv, ov] = $$('.stage canvas', el), say3 = $('.say', el); wmBind(el); foldBind(el, o, () => store.set('bed4', o));
    function ctl() {
      const pos = Object.fromEntries($$('[data-r]', el).map(x => [x.dataset.r, x.scrollLeft])), P = plan(room(o)), b = P.b, on = full(o), [c, t] = on ? verdict(P) : ['warn', '先到 3D 填空間尺寸，再回來做四宮格'], l = [`空間 ${P.w}×${P.d}`, `${b.n} ${SZ[P.size]}`, ...items(o, P).map(x => x.n + (/兩個一模一樣/.test(x.where) ? ' ×2' : '')), P.ls && '落地燈', P.wr && '衣櫃', P.door && `房門在${P.door.t}`].filter(Boolean);
      say3.className = 'say ' + c; say3.textContent = t; S3?.set(P, o, look(o, P));
      $('#ctl', el).innerHTML = `<section class="card"><h2>1 配置</h2><p style="margin:0 0 12px">${l.map(esc).join('・')}</p><button type="button" class="btn line" data-3d style="width:100%">回 3D 改配置</button><p class="hint" style="margin:10px 0 0">家具、位置、衣櫃和房門都照 3D，這裡只調配色和風格。</p></section>
        ${b.c.length > 1 || P.ls ? `<section class="card"><h2>2 床${b.c.length > 1 ? '的顏色' : ''}${P.ls ? `${b.c.length > 1 ? '、' : '邊的'}落地燈` : ''}</h2>${b.c.length > 1 ? row('col', b.c.map(x => { const p = bp(b.id, x); return [x, `<i style="background:${p.hb || p.fr}"></i>${x}`, !bedOf({ ...o, col: x }).z[P.size]] }), b.col, 'sub') : ''}${P.ls ? `<p class="hint">落地燈的樣子</p>${row('xlp', opts(LP).slice(1), o.xlp)}` : ''}</section>` : ''}
        ${on ? lookUI(o, P, on, row, seg) : ''}`;
      $$('[data-r]', el).forEach(x => { x.scrollLeft = pos[x.dataset.r] || 0; const c = $('.on', x); if (c && (c.offsetLeft - x.offsetLeft < x.scrollLeft || c.offsetLeft - x.offsetLeft + c.offsetWidth > x.scrollLeft + x.clientWidth)) x.scrollLeft = c.offsetLeft - x.offsetLeft - 16 });
      $('[data-go]', el).disabled = !on || c === 'bad' || !!busy;
    }
    const look = (o, P) => ({ sh: o, shl: 1, dc: deco(o, P), rug: +o.rug, flc: (FL[o.fl] || FL[0])[2], win: o.win });
    const stale = () => { turn++; out = null; $('#out', el).innerHTML = '' }, upd = () => { store.set('bed4', o); BedWalk.put({ col: o.col, xlp: o.xlp, xwr: o.xwr ?? '' }); stale(); ctl() };
    const mood = x => { const had = +o.xlp || 0; Object.assign(o, x); o.xlp = had ? +o.xlp || had : 0 };   // 換情境只換樣子：3D 沒放落地燈就不加，有放就不拿掉
    function show() {
      $('#out', el).innerHTML = `${View4.send(shotsOf(plan(room(o)), o))}
        <section class="card"><h2>內容先看一下</h2><div class="g4p">${out.urls.map((u, n) => `<button data-see="${n}"><img src="${u}" alt="第 ${n + 1} 頁"></button>`).join('')}</div></section>
        <section class="card"><h2>生出來不滿意</h2><p class="hint">在同一個對話裡改，一次改一件。有照片的，照片和修正句要一起送出。</p>${REDO.map((x, n) => x[2](out.cs, o) ? `<h3>${x[0]}</h3><div class="two"><button class="btn line" data-ri="${n}">① 複製${x[1]}</button><button class="btn line" data-rt="${n}">② 複製修正句</button></div>` : '').join('')}<h3>其他</h3><div class="chips">${FIX.map((x, n) => x[2] && !x[2](o) ? '' : `<button class="chip" data-fx="${n}">${x[0]}</button>`).join('')}</div></section>`;
      $('#out', el).scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    ctl(); stay('bed', el, () => out); if (again) setTimeout(() => $('[data-go]', el).click(), 50);
    Room3D.kit.load().then(T3 => { if (!el.isConnected) return; S3 = BedWalk.stage(T3, cv, ov); ctl(); const w = setInterval(() => { if (!el.isConnected) { clearInterval(w); S3.end(); S3 = null } }, 800) }).catch(e => { if (e) console.error(e); $$('.stage canvas', el).forEach(x => x.hidden = true); $('.vw', el).style.display = 'none' });
    const name = () => { const P = plan(room(o)); return `主臥四宮格_${P.b.n}${SZ[P.size]}_牆${P.w}`.replace(/\s/g, '') };
    el.addEventListener('click', async e => {
      const h = s => e.target.closest(s); let b; if (h('[data-back]')) return close(); if (h('[data-3d]')) { await close(); if (!from) BedWalk.open(); return }
      if (b = h('[data-vw]')) { $$('[data-vw]', el).forEach(x => x.classList.toggle('on', x === b)); return S3?.view(b.dataset.vw) }
      if (b = h('[data-sc]')) { mood(SC[b.dataset.sc][1]); toast('已換成：' + SC[b.dataset.sc][0]); return upd() } if (h('[data-dice]')) { mood(dice(o)); toast('已隨機換一組'); return upd() }
      if (b = h('[data-k]')) { const k = b.dataset.k, a = b.dataset.a; o[k] = NUM.includes(k) ? +a : a; return upd() }
      if (h('[data-go]')) { clearTimeout(wait); upd(); const me = turn, g = $('[data-go]', el); if (g.disabled) return; busy = 1; g.disabled = true; g.textContent = '製作中…'; try { const cs = await make({ ...o }); if (me === turn && el.isConnected) { out = { cs, urls: cs.map(c => c.toDataURL('image/jpeg', .9)) }; show() } } catch (x) { console.error(x); toast('有圖沒載到，請再按一次') } busy = 0; g.textContent = '做成 PDF'; return ctl() }
      if (!out) return; if (View4.click(el, h, { out, T: () => shotsOf(plan(room(o)), o), one: k => words(o, plan(room(o)), k) })) return;
      if (h('[data-pr]')) return copy(words(o, plan(room(o))), '已複製，到 Gemini 貼上');
      if (h('[data-pdf]')) { if (!dl) return toast('這裡不能下載，請改用「複製成一張圖」'); try { await Place.save(dl, { filename: name() + '.pdf', data: QB.pdf(out.urls, out.cs.map(c => [c.width, c.height])) }); toast('已下載，到 Gemini 附上') } catch (x) { if (!['declined', 'rate_limited'].includes(x?.code)) toast('沒有下載成功，請改用「複製成一張圖」') } return }
      if (h('[data-one]')) return copyImg({ name: name(), file: out.one ||= sheetImg(out.cs), ok: '已複製，到 Gemini 貼上，再貼提示詞' });
      if (b = h('[data-ri]')) return copyImg({ name: name(), file: stack(REDO[b.dataset.ri][2](out.cs, o)), ok: '已複製，貼到 Gemini，先不要送出' }); if (b = h('[data-rt]')) return copy(REDO[b.dataset.rt][3](o), '已複製，貼在照片後面一起送出');
      if (b = h('[data-see]')) return viewer(out.urls.map((u, n) => ({ name: `第 ${n + 1} 頁`, file: u })), +b.dataset.see);
      if (b = h('[data-fx]')) return copy(FIX[b.dataset.fx][1](o), '已複製，貼回 Gemini');
    });
  }
  return { scene, extra, keep, shotsOf, wrRow, kit: { shade: Room3D.kit.shade, PK, SZ, szT, th, thumbs, choose, bp, full, settle, VT }, open: openB, words, shotsOf, withK, make, room, items, look, REDO, FIX };
})();
