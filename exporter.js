'use strict';
/* ============================================================================
   手動版「一鍵輸出追蹤池檔案」模組（100% 對齊 sync_tracking_pool.py 規則）
   - 直接在手機／電腦瀏覽器把客戶紀錄轉成去個資、已排版的公司追蹤池專用 JSON
   - 下載後拖進 Google Drive「追蹤池自動同步/待同步/」資料夾，由 Apps Script 自動掃描寫表
   ============================================================================ */
window.Exporter = (() => {
  const CNY_LAST = '2027-02-03';
  const VALID_STATUS = new Set(['已購買', '報價單', '未下單']);
  const VALID_REASONS = new Set([
    '回去考慮款式', '需求不急', '尺寸待測量', '自主無法決定（等家人或設計師）',
    '要再多看其他家', '商品款式不符合', '覺得太貴', '商品交期太久', '要客製尺寸', '單純逛沒有需求'
  ]);
  const VALID_PROGRESS = new Set(['新家未交屋', '新家剛交屋', '新家裝潢中', '新家可入住', '汰舊換新', '添購']);
  const VALID_TIMELINE = new Set(['優惠檔期內', '1個月內', '1～2個月', '2～3個月', '3～6個月', '6個月以上']);
  const VALID_TRACK_RESULTS = new Set(['成功下單', '已約回店／丈量', '仍觀望中', '未回訊息', '已選購他家', '不需要了', '約定再聯繫']);
  const BUY_MAP = { yes: '已購買', quote: '報價單', think: '未下單', no: '未下單' };
  const MARK_MAP = { love: '很喜歡', maybe: '考慮中', buy: '確定要' };
  const RES_MAP = { deal: '成功下單', look: '仍觀望中', visit: '已約回店／丈量', call: '約定再聯繫', other: '已選購他家', none: '不需要了' };

  const stripPii = s => String(s || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '')
    .replace(/\b09\d{2}[-\s]?\d{3}[-\s]?\d{3}\b|\b09\d{8}\b/g, '')
    .trim();

  const fmtSlash = ymd => ymd ? ymd.replaceAll('-', '/') : '';

  function parseIsoDate(s) {
    const m = String(s || '').match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return '';
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }

  function daysBetween(a, b) {
    const da = new Date(a + 'T00:00:00'), db = new Date(b + 'T00:00:00');
    return Math.round((db - da) / 864e5);
  }

  function parseEta(rawEta, visitYmd) {
    const s = String(rawEta || '');
    if (!s) return '';
    if (s.includes('年前') && visitYmd < CNY_LAST) return CNY_LAST;
    const d1 = parseIsoDate(s);
    if (d1) return d1;
    const mXun = s.match(/(\d{4})[-/](\d{1,2})月(上|中|下)旬/);
    if (mXun) {
      const dd = { 上: '05', 中: '15', 下: '25' }[mXun[3]];
      return `${mXun[1]}-${mXun[2].padStart(2, '0')}-${dd}`;
    }
    const mMo = s.match(/(\d{4})[-/](\d{1,2})月/);
    if (mMo) return `${mMo[1]}-${mMo[2].padStart(2, '0')}-15`;
    return '';
  }

  function resolveTimeline(v, visitYmd) {
    const explicit = String(v.when || v.fu?.data?.when || '').trim();
    if (VALID_TIMELINE.has(explicit)) return explicit;
    const eta = parseEta(v.due, visitYmd);
    if (!eta) return '';
    const d = daysBetween(visitYmd, eta);
    if (d <= 30) return '1個月內';
    if (d <= 61) return '1～2個月';
    if (d <= 92) return '2～3個月';
    if (d <= 183) return '3～6個月';
    return '6個月以上';
  }

  function formatPriceAndExtra(rawPrice) {
    const p = String(rawPrice || '').replace(/（自己填的）/, '').trim();
    if (!p) return ['', ''];
    const mPromo = p.match(/優惠價\s*\$?([\d,]+)(?:（原價\s*\$?([\d,]+)）)?/);
    if (mPromo) {
      const price = '$' + mPromo[1].replace(/,/g, '');
      const extra = mPromo[2] ? `原價$${mPromo[2].replace(/,/g, '')}` : '';
      return [price, extra];
    }
    if (p.includes('／') || p.includes('/')) {
      const cleaned = p.replace(/電動\s*/g, '').replace(/\s+/g, '').replace(/／/g, '/').replace(/,/g, '');
      return [cleaned, ''];
    }
    const mNum = p.match(/\$?([\d,]+)/);
    if (mNum) return ['$' + mNum[1].replace(/,/g, ''), ''];
    return [p.replace(/,/g, ''), ''];
  }

  function itemName(i) {
    const nm = [i.name || '未命名品項', i.opt, i.custom ? i.color : '', i.custom ? i.size : ''].filter(Boolean).join(' ');
    return nm + (i.custom ? '（圖庫待補）' : '');
  }

  function formatNote(v, status) {
    const needLines = String(v.needs || '').split('\n').map(l => stripPii(l)).filter(Boolean);
    const need = needLines.length ? needLines.join('、') : '（未填）';
    const focus = stripPii(v.track || '').replace(/\s*；\s*/g, '；') || '（未填）';

    const ordered = [];
    (v.items || []).forEach((it, idx) => {
      const st = MARK_MAP[it.mark] || '';
      if (!st && status === '已購買') return; // 已購買省略未標狀態之舊備選品
      let rank = 4, label = '';
      if (st.includes('很喜歡')) { rank = 0; label = st }
      else if (st.includes('考慮中')) { rank = 1; label = st }
      else if (st.includes('確定要') || st.includes('已購買')) { rank = 2; label = status === '已購買' ? '已購買' : st }
      else if (st) { rank = 3; label = st }
      ordered.push({ rank, idx, it, label });
    });
    ordered.sort((a, b) => a.rank - b.rank || a.idx - b.idx);

    const itemLines = ordered.map(({ it, label }) => {
      const rawPrice = it.price || (typeof priceOf === 'function' ? priceOf(it) : '') || '';
      const [priceStr, priceExtra] = formatPriceAndExtra(rawPrice);
      const notes = [];
      if (label) notes.push(label);
      if (priceExtra) notes.push(priceExtra);
      const n = stripPii(it.note || '');
      if (n) notes.push(n);
      const prefix = priceStr ? `(${priceStr})` : '';
      const suffix = notes.length ? ` (${notes.join('；')})` : '';
      return `${prefix}${itemName(it)}*${it.qty || 1}${suffix}`;
    });

    const out = [`1. 客戶需求：${need}`, `2. 追蹤重點：${focus}`];
    if (itemLines.length) {
      out.push('3. 留意品項：', ...itemLines);
    } else {
      out.push('3. 留意品項：（無）');
    }
    return out.join('\n');
  }

  function extractTracks(v) {
    const ch = v.chase || {};
    const rawLog = Array.isArray(ch.log) ? ch.log : [];
    if (!rawLog.length) return { tracks: [], nextContact: '' };

    // 同一天傳兩次只算最後一筆
    const collapsed = rawLog.filter((x, n) => n + 1 === rawLog.length || rawLog[n + 1]?.d !== x?.d);
    const byDate = new Map();
    collapsed.forEach((x, idx) => {
      let res = RES_MAP[x.res] || ({ yes: '有回', no: '未回訊息' }[x.r] || '等回覆');
      if (res === '有回' && idx === collapsed.length - 1 && v.buy === 'yes') res = '成功下單';
      if (!VALID_TRACK_RESULTS.has(res)) return;
      const ymd = parseIsoDate(x.d);
      if (!ymd) return;
      byDate.set(ymd, res);
    });

    if (!byDate.size) return { tracks: [], nextContact: '' };
    const sorted = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const tracks = sorted.map(([ymd, result]) => ({ date: fmtSlash(ymd), result }));

    let nextContact = '';
    const lastEntry = collapsed[collapsed.length - 1];
    if (lastEntry?.res === 'call' && sorted[sorted.length - 1][1] === '約定再聯繫' && ch.next) {
      const nc = parseIsoDate(ch.next);
      if (nc) nextContact = fmtSlash(nc);
    }
    return { tracks, nextContact };
  }

  function convertVisit(v, minDate) {
    if (!v || !v.id) return { skip: '資料無效' };
    if (v.arch) return { skip: '已封存' };
    if (!v.end) return { skip: '接待中（尚未按「結束」）' };

    const lineName = stripPii(v.line || '');
    if (!lineName) return { skip: '未填 LINE 名稱' };
    if (lineName.includes('測試')) return { skip: '測試用假客人（自動隔離）' };

    const visitYmd = parseIsoDate(v.start);
    if (!visitYmd) return { skip: '缺來店日期' };

    const { tracks, nextContact } = extractTracks(v);

    // 起算日之前的舊客人：只補追蹤紀錄 K~R / Z，絕不新增列或改 A~I
    if (minDate && visitYmd < minDate) {
      if (!tracks.length) return { skip: `早於起算日（${minDate}）且無追蹤紀錄` };
      const rec = {
        date: fmtSlash(visitYmd),
        lineName,
        trackOnly: true,
        tracks
      };
      if (nextContact) rec.nextContact = nextContact;
      return { record: rec, kind: 'trackOnly' };
    }

    const status = BUY_MAP[v.buy] || '';
    if (!VALID_STATUS.has(status)) return { skip: '未選擇是否購買（已購買／報價單／未下單）' };

    const rawReason = status === '未下單' ? String(v.reason || '').trim() : '';
    const reason = VALID_REASONS.has(rawReason) ? rawReason : '';
    const rawProgress = String(v.stage || '').trim();
    const progress = VALID_PROGRESS.has(rawProgress) ? rawProgress : '';
    const rawTimeline = resolveTimeline(v, visitYmd);
    const timeline = VALID_TIMELINE.has(rawTimeline) ? rawTimeline : '';
    const lineSent = v.sent === 'yes';
    const note = formatNote(v, status);

    const rec = {
      date: fmtSlash(visitYmd),
      lineName,
      status,
      reason,
      progress,
      timeline,
      note,
      lineSent
    };
    if (tracks.length) {
      rec.tracks = tracks;
      if (nextContact) rec.nextContact = nextContact;
    }
    return { record: rec, kind: 'full' };
  }

  function fingerprint(rec) {
    return JSON.stringify(rec);
  }

  function buildBatch(allMode = false) {
    const profile = window.Cloud?.getProfile?.() || { minDate: '2026-12-24' };
    const minDate = profile.minDate || '2026-12-24';
    const exported = window.Cloud?.getExportState?.() || {};
    const visits = Object.values(S.visits || {}).sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));

    const ready = [], unchanged = [], skipped = [];
    for (const v of visits) {
      const res = convertVisit(v, minDate);
      if (res.skip) {
        if (!v.arch && !(v.line || '').includes('測試')) skipped.push({ v, why: res.skip });
        continue;
      }
      const fp = fingerprint(res.record);
      if (!allMode && exported[v.id] === fp) {
        unchanged.push({ v, rec: res.record });
        continue;
      }
      ready.push({ v, rec: res.record, fp, kind: res.kind });
    }
    return { ready, unchanged, skipped, minDate, exported };
  }

  function openPage() {
    let allMode = false;
    const el = open('full', `
      <header><div class="wrap"><div class="row">
        <button class="ib" data-back aria-label="返回">${ic.back}</button>
        <h1>輸出追蹤池檔案</h1>
        ${window.AutoGuide ? '<button class="sm" data-ag-help>安裝教學</button>' : ''}
      </div></div></header>
      <main class="wrap" id="exp-main" style="padding-bottom:96px"></main>
      <div class="bar"><div class="wrap" id="exp-bar"></div></div>
    `, null, () => draw());

    function draw() {
      const { ready, unchanged, skipped, minDate } = buildBatch(allMode);
      const me = window.partnerName?.() || '';
      const newFull = ready.filter(x => x.kind === 'full').length;
      const trackOnly = ready.filter(x => x.kind === 'trackOnly').length;

      $('#exp-main', el).innerHTML = `
        <section class="card" style="margin-top:8px">
          <h2>輸出方式</h2>
          <div class="seg" data-mode style="margin-top:8px">
            <button type="button" data-m="0" class="${allMode ? '' : 'on'}">只出有變動的（建議）</button>
            <button type="button" data-m="1" class="${allMode ? 'on' : ''}">全部重新輸出</button>
          </div>
          <p class="hint" style="margin:8px 0 0">
            起算日：<b>${esc(minDate)}</b>（可在「個人設定」調整）${me ? `・夥伴署名：<b>${esc(me)}</b>` : '・<em>提醒：尚未設定你的名字</em>'}
          </p>
        </section>

        <section class="card">
          <h2>本次將輸出 ${ready.length} 筆</h2>
          <div class="fu" style="margin:8px 0">
            <div><span>完整同步（A～I＋追蹤紀錄）</span><b>${newFull} 位</b></div>
            <div><span>舊客僅補追蹤紀錄（K～R／Z）</span><b>${trackOnly} 位</b></div>
            <div><span>上次已輸出且無變動</span><b>${unchanged.length} 位</b></div>
          </div>
          ${ready.length ? `
            <div style="margin-top:10px">
              ${ready.map(x => `
                <div class="lg">
                  <b>${esc(x.rec.date.slice(5))}</b>
                  <div>
                    ${esc(x.rec.lineName)}
                    <span class="tag ${x.rec.status === '已購買' ? 'g' : ''}">${esc(x.kind === 'trackOnly' ? '僅補追蹤' : x.rec.status)}</span>
                    ${x.rec.tracks ? `<small>含 ${x.rec.tracks.length} 筆追蹤紀錄${x.rec.nextContact ? `・約定再聯繫 ${x.rec.nextContact}` : ''}</small>` : ''}
                    ${x.rec.note ? `<small style="white-space:pre-line">${esc(x.rec.note.split('\n').slice(0, 3).join('\n'))}</small>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<p class="hint" style="margin:8px 0 0">目前沒有需要新輸出的客人。若想重新匯出所有符合條件的客人，可點上方「全部重新輸出」。</p>`}
        </section>

        ${skipped.length ? `
          <section class="card">
            <details>
              <summary style="cursor:pointer;font-weight:600">已自動略過 ${skipped.length} 位（點開看原因）</summary>
              <div style="margin-top:8px">
                ${skipped.map(s => `<div class="lg"><b>略過</b><div>${esc(vname(s.v))}<small>${esc(s.why)}</small></div></div>`).join('')}
              </div>
            </details>
          </section>
        ` : ''}

        <section class="card">
          <h2>輸出後怎麼同步到公司追蹤表？</h2>
          <p class="hint" style="margin:4px 0 0">1. 點下方按鈕下載 <code>.json</code> 檔案（已自動去個資，不含電話、地址、Email）。</p>
          <p class="hint" style="margin:4px 0 0">2. 把檔案丟進你的 Google Drive「<b>追蹤池自動同步／待同步</b>」資料夾。</p>
          <p class="hint" style="margin:4px 0 0">3. Apps Script 每小時會自動掃描寫入（也可手動按執行），寫完會自動移到「已同步」並寄確認信給你。</p>
        </section>
      `;

      $('#exp-bar', el).innerHTML = `
        <button class="btn main grow" data-go ${ready.length ? '' : 'disabled'}>
          ${ready.length ? `一鍵下載追蹤池檔案（${ready.length} 筆）` : '目前沒有可輸出的資料'}
        </button>
      `;
    }

    el.addEventListener('click', async e => {
      const h = s => e.target.closest(s);
      if (h('[data-back]')) return close();
      if (h('[data-ag-help]')) return window.AutoGuide?.open();
      const mb = h('[data-m]');
      if (mb) { allMode = mb.dataset.m === '1'; return draw() }
      if (h('[data-go]')) {
        const { ready, exported } = buildBatch(allMode);
        if (!ready.length) return toast('沒有可輸出的資料');
        const records = ready.map(x => x.rec);
        const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4);
        const stamp = nowLocal.toISOString().slice(0, 16).replace('T', '_').replace(':', '');
        const who = (window.partnerName?.() || '夥伴').replace(/[\\/:*?"<>|]+/g, '');
        const filename = `${stamp}_追蹤池_${who}.json`;

        await window.WebDL.save({
          filename,
          data: JSON.stringify(records, null, 2)
        });

        const nextState = { ...exported };
        ready.forEach(x => { nextState[x.v.id] = x.fp });
        await window.Cloud?.saveExportState?.(nextState);

        toast(`已下載 ${filename}（共 ${records.length} 筆），請丟進 Google Drive 待同步資料夾`);
        draw();
      }
    });

    draw();
  }

  return { open: openPage, buildBatch, convertVisit };
})();
