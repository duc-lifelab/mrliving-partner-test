'use strict';
/* ============================================================================
   小工具「夥伴專用」：如何串接自動化門市追蹤（App 內建互動圖解 4 步驟教學）
   - 全程以純 HTML/CSS 繪製擬真操作畫面示意（無 AI 生圖）
   - 自動帶入夥伴個人姓名產生專屬 Apps Script 程式碼，一鍵複製貼上即可完成安裝
   ============================================================================ */
window.AutoGuide = (() => {
  /* 跟朕彰實際在跑的那份 Apps Script 一字不差，只有名字換成夥伴的。不要在這裡加檔頭或改寫 */
  const GS_TEMPLATE = `const CONFIG = {
  SPREADSHEET_ID: '16LIQ4xnnxKfwrE2oaVYINe7O-YSC5wZ1jIHWGhrsKUs',
  SHEET_NAME: '追蹤池',
  ROOT_FOLDER_NAME: '追蹤池自動同步',
  PENDING_FOLDER_NAME: '待同步',
  DONE_FOLDER_NAME: '已同步',
  PARTNER_NAME: '__PARTNER_NAME__',
  SEND_SUMMARY_EMAIL: true,
  WRITE_NEXT_CONTACT_Z: true, // 約定再聯繫日（只填空白且無公式的 Z 欄）

  TIMEZONE: 'Asia/Taipei',
  STATUS_RANK: { '未下單': 1, '報價單': 2, '已購買': 3 },
  VALID_STATUS: ['已購買', '報價單', '未下單'],
  VALID_REASONS: [
    '回去考慮款式', '需求不急', '尺寸待測量',
    '自主無法決定（等家人或設計師）', '要再多看其他家',
    '商品款式不符合', '覺得太貴', '商品交期太久',
    '要客製尺寸', '單純逛沒有需求'
  ],
  VALID_PROGRESS: [
    '新家未交屋', '新家剛交屋', '新家裝潢中',
    '新家可入住', '汰舊換新', '添購'
  ],
  VALID_TIMELINE: [
    '優惠檔期內', '1個月內', '1～2個月',
    '2～3個月', '3～6個月', '6個月以上'
  ],
  VALID_TRACK_RESULTS: [
    '成功下單', '已約回店／丈量', '仍觀望中',
    '未回訊息', '已選購他家', '不需要了', '約定再聯繫'
  ],
  TRACK_PAIR_COLS: [[11, 12], [13, 14], [15, 16], [17, 18]], // K/L, M/N, O/P, Q/R
  NEXT_CONTACT_COL: 26, // Z 欄
};

function getOrCreateFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function setupFolders() {
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  getOrCreateFolder_(root, CONFIG.PENDING_FOLDER_NAME);
  getOrCreateFolder_(root, CONFIG.DONE_FOLDER_NAME);
  Logger.log('建立完成！資料夾位置：我的雲端硬碟/' + CONFIG.ROOT_FOLDER_NAME);
}

function parseDateOnly_(val) {
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return null;
    const key = Utilities.formatDate(val, CONFIG.TIMEZONE, 'yyyy/MM/dd');
    const parts = key.split('/').map(Number);
    return { key: key, dateObj: new Date(parts[0], parts[1] - 1, parts[2]) };
  }
  const s = String(val || '').trim();
  const m = s.match(/^(\\d{4})[/-](\\d{1,2})[/-](\\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return { key: Utilities.formatDate(dt, CONFIG.TIMEZONE, 'yyyy/MM/dd'), dateObj: dt };
}

function normalizeDate_(val) {
  const p = parseDateOnly_(val);
  return p ? p.key : '';
}

function isCellEmpty_(val, formula) {
  if (formula && String(formula).trim() !== '') return false;
  if (val === '' || val === null || val === undefined) return true;
  if (val instanceof Date) return isNaN(val.getTime());
  return String(val).trim() === '';
}

function syncTracksForRow_(sheet, rowNum, lineName, dateStr, r, trackLogs, warnings) {
  const rawTracks = Array.isArray(r.tracks) ? r.tracks : [];
  if (rawTracks.length === 0) return;

  const byDate = new Map();
  for (const t of rawTracks) {
    if (!t || typeof t !== 'object') continue;
    const result = String(t.result || '').trim();
    if (!CONFIG.VALID_TRACK_RESULTS.includes(result)) continue;
    const parsed = parseDateOnly_(t.date);
    if (!parsed) continue;
    byDate.set(parsed.key, { key: parsed.key, dateObj: parsed.dateObj, result: result });
  }
  if (byDate.size === 0) return;

  const sortedTracks = Array.from(byDate.values()).sort((a, b) => a.key.localeCompare(b.key));
  const krRange = sheet.getRange(rowNum, 11, 1, 8);
  const krVals = krRange.getValues()[0];
  const krForms = krRange.getFormulas()[0];

  const existingDates = new Map();
  let lastTrackKey = '';
  const emptyPairIndices = [];

  for (let p = 0; p < CONFIG.TRACK_PAIR_COLS.length; p++) {
    const dVal = krVals[p * 2], rVal = krVals[p * 2 + 1];
    const dForm = krForms[p * 2], rForm = krForms[p * 2 + 1];
    if (isCellEmpty_(dVal, dForm) && isCellEmpty_(rVal, rForm)) {
      emptyPairIndices.push(p);
      continue;
    }
    const dParsed = parseDateOnly_(dVal);
    if (dParsed) {
      existingDates.set(dParsed.key, String(rVal || '').trim());
      if (!lastTrackKey || dParsed.key > lastTrackKey) lastTrackKey = dParsed.key;
    }
  }

  const written = [];
  for (const t of sortedTracks) {
    if (existingDates.has(t.key)) {
      const sheetResult = existingDates.get(t.key);
      if (sheetResult !== t.result) {
        warnings.push(
          '第 ' + rowNum + ' 列｜' + dateStr + '｜' + lineName +
          '：' + t.key + ' 已有結果「' + (sheetResult || '空') +
          '」，與 App「' + t.result + '」不同，未覆蓋'
        );
      }
      continue;
    }
    if (lastTrackKey && t.key < lastTrackKey) {
      warnings.push(
        '第 ' + rowNum + ' 列｜' + dateStr + '｜' + lineName +
        '：' + t.key + ' 早於表上最後追蹤日 ' + lastTrackKey + '，未寫入'
      );
      continue;
    }
    if (emptyPairIndices.length === 0) break;

    const pairIdx = emptyPairIndices.shift();
    const pairRange = sheet.getRange(rowNum, CONFIG.TRACK_PAIR_COLS[pairIdx][0], 1, 2);
    const curVals = pairRange.getValues()[0];
    const curForms = pairRange.getFormulas()[0];
    if (!isCellEmpty_(curVals[0], curForms[0]) || !isCellEmpty_(curVals[1], curForms[1])) {
      warnings.push('第 ' + rowNum + ' 列第 ' + (pairIdx + 1) + ' 對追蹤格非空白，已跳過');
      continue;
    }

    pairRange.setValues([[t.dateObj, t.result]]);
    existingDates.set(t.key, t.result);
    if (!lastTrackKey || t.key > lastTrackKey) lastTrackKey = t.key;
    written.push('第' + (pairIdx + 1) + '次 ' + t.key + ' ' + t.result);
  }

  if (CONFIG.WRITE_NEXT_CONTACT_Z && r.nextContact && lastTrackKey) {
    const nc = parseDateOnly_(r.nextContact);
    if (nc && nc.key > lastTrackKey) {
      const zCell = sheet.getRange(rowNum, CONFIG.NEXT_CONTACT_COL);
      if (isCellEmpty_(zCell.getValue(), zCell.getFormula())) {
        zCell.setValue(nc.dateObj);
        written.push('約定再聯繫日 ' + nc.key);
      }
    }
  }

  if (written.length > 0) {
    trackLogs.push('第 ' + rowNum + ' 列｜' + dateStr + '｜' + lineName + '（' + written.join('、') + '）');
  }
}

function syncPendingJson() {
  const rootIt = DriveApp.getRootFolder().getFoldersByName(CONFIG.ROOT_FOLDER_NAME);
  if (!rootIt.hasNext()) {
    throw new Error('找不到「' + CONFIG.ROOT_FOLDER_NAME + '」資料夾，請先執行 setupFolders()');
  }
  const root = rootIt.next();
  const pendingFolder = getOrCreateFolder_(root, CONFIG.PENDING_FOLDER_NAME);
  const doneFolder = getOrCreateFolder_(root, CONFIG.DONE_FOLDER_NAME);

  const files = pendingFolder.getFiles();
  const jsonFiles = [];
  while (files.hasNext()) {
    const f = files.next();
    if (f.getName().toLowerCase().endsWith('.json')) jsonFiles.push(f);
  }
  if (jsonFiles.length === 0) return;
  jsonFiles.sort((a, b) => a.getName().localeCompare(b.getName()));

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
    if (!sheet) throw new Error('找不到分頁：' + CONFIG.SHEET_NAME);

    const maxRows = sheet.getMaxRows();
    const existingAI = maxRows >= 2 ? sheet.getRange(2, 1, maxRows - 1, 9).getValues() : [];

    const partnerGroups = new Map();
    const otherPartnerKeys = new Map();
    let lastDataRow = 1;

    for (let i = 0; i < existingAI.length; i++) {
      const row = existingAI[i];
      if (row.slice(0, 8).some(c => String(c || '').trim() !== '')) lastDataRow = i + 2;

      const d = normalizeDate_(row[0]);
      const name = String(row[2] || '').trim().toLowerCase();
      if (!d || !name) continue;

      const key = d + '||' + name;
      const partnerInSheet = String(row[1] || '').trim();
      if (partnerInSheet === CONFIG.PARTNER_NAME) {
        if (!partnerGroups.has(key)) partnerGroups.set(key, []);
        partnerGroups.get(key).push({ rowNum: i + 2, rowValues: row });
      } else if (partnerInSheet) {
        if (!otherPartnerKeys.has(key)) otherPartnerKeys.set(key, []);
        otherPartnerKeys.get(key).push('第 ' + (i + 2) + ' 列(' + partnerInSheet + ')');
      }
    }

    let nextRow = lastDataRow + 1;
    const added = [], updated = [], trackLogs = [], skipped = [], warnings = [];

    for (const file of jsonFiles) {
      let records;
      try {
        records = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
        if (!Array.isArray(records)) records = records.records || [];
      } catch (err) {
        warnings.push(file.getName() + ' JSON 解析失敗：' + err.message);
        continue;
      }

      let fileHadError = false;
      for (const r of records) {
        const parsedVisit = parseDateOnly_(r.date);
        const dateStr = parsedVisit ? parsedVisit.key : '';
        const partner = CONFIG.PARTNER_NAME;
        const lineName = String(r.lineName || '').trim();
        const trackOnly = r.trackOnly === true;
        const status = String(r.status || '').trim();

        if (!dateStr || !lineName) {
          skipped.push((dateStr || '無日期') + '｜' + (lineName || '缺 LINE 名稱') + '（缺必填欄位）');
          continue;
        }
        if (!trackOnly && !CONFIG.VALID_STATUS.includes(status)) {
          skipped.push(dateStr + '｜' + lineName + '（購買狀態不合法：' + status + '）');
          continue;
        }

        const key = dateStr + '||' + lineName.toLowerCase();
        const matches = partnerGroups.get(key) || [];

        if (matches.length >= 2) {
          warnings.push(dateStr + '｜' + lineName + ' 找到 ' + matches.length + ' 列（' + matches.map(m => '第 ' + m.rowNum + ' 列').join('、') + '），已整筆跳過未寫入');
          skipped.push(dateStr + '｜' + lineName + '（同名多列，略過）');
          continue;
        }

        if (trackOnly) {
          if (matches.length === 0) {
            warnings.push(dateStr + '｜' + lineName + '（trackOnly）找不到__PARTNER_NAME__的既有列，未新增也未寫入');
            skipped.push(dateStr + '｜' + lineName + '（trackOnly 找不到舊列）');
            continue;
          }
          syncTracksForRow_(sheet, matches[0].rowNum, lineName, dateStr, r, trackLogs, warnings);
          continue;
        }

        let reason = (status === '已購買' || status === '報價單') ? '' : String(r.reason || '').trim();
        if (reason && !CONFIG.VALID_REASONS.includes(reason)) {
          warnings.push(lineName + ' 未下單原因不合法，已留空：' + reason);
          reason = '';
        }
        let progress = String(r.progress || '').trim();
        if (progress && !CONFIG.VALID_PROGRESS.includes(progress)) {
          warnings.push(lineName + ' 目前進度不合法，已留空：' + progress);
          progress = '';
        }
        let timeline = String(r.timeline || '').trim();
        if (timeline && !CONFIG.VALID_TIMELINE.includes(timeline)) {
          warnings.push(lineName + ' 需求時間不合法，已留空：' + timeline);
          timeline = '';
        }
        const note = String(r.note || '').trim();
        const lineSent = Boolean(r.lineSent);

        if (matches.length === 1) {
          const entry = matches[0];
          const rowNum = entry.rowNum;
          const cur = entry.rowValues;
          const curStatus = String(cur[3] || '').trim();
          const curReason = String(cur[4] || '').trim();
          const curProgress = String(cur[5] || '').trim();
          const curTimeline = String(cur[6] || '').trim();
          const curNote = String(cur[7] || '');
          const curSent = cur[8] === true;
          const changes = [];

          const nextStatus = (CONFIG.STATUS_RANK[status] || 0) > (CONFIG.STATUS_RANK[curStatus] || 0) ? status : curStatus;
          if (nextStatus !== curStatus) {
            sheet.getRange(rowNum, 4).setValue(nextStatus);
            cur[3] = nextStatus;
            changes.push('狀態：' + (curStatus || '空') + '→' + nextStatus);
          }

          let nextReason = curReason;
          if (nextStatus === '已購買' || nextStatus === '報價單') {
            nextReason = '';
          } else if (reason) {
            nextReason = reason;
          }
          if (nextReason !== curReason) {
            sheet.getRange(rowNum, 5).setValue(nextReason);
            cur[4] = nextReason;
            changes.push(nextReason ? ('未下單原因→' + nextReason) : '清空未下單原因');
          }

          if (progress && progress !== curProgress) {
            sheet.getRange(rowNum, 6).setValue(progress);
            cur[5] = progress;
            changes.push('目前進度→' + progress);
          }
          if (timeline && timeline !== curTimeline) {
            sheet.getRange(rowNum, 7).setValue(timeline);
            cur[6] = timeline;
            changes.push('需求時間→' + timeline);
          }

          const isAutoNote = !curNote.trim() || curNote.trim().startsWith('1. 客戶需求：');
          if (note && note !== curNote.trim()) {
            if (isAutoNote) {
              sheet.getRange(rowNum, 8).setValue(note);
              cur[7] = note;
              changes.push('更新備註');
            } else {
              warnings.push('第 ' + rowNum + ' 列 ' + lineName + ' 備註含人工文字，未覆蓋');
            }
          }

          if (lineSent && !curSent) {
            sheet.getRange(rowNum, 9).setValue(true);
            cur[8] = true;
            changes.push('補打勾已傳商品資訊');
          }

          if (changes.length > 0) {
            updated.push('第 ' + rowNum + ' 列｜' + dateStr + '｜' + lineName + '（' + changes.join('、') + '）');
          } else if (!Array.isArray(r.tracks) || r.tracks.length === 0) {
            skipped.push(dateStr + '｜' + lineName + '（已存在且無變更，略過）');
          }

          syncTracksForRow_(sheet, rowNum, lineName, dateStr, r, trackLogs, warnings);
          continue;
        }

        if (otherPartnerKeys.has(key)) {
          warnings.push(dateStr + '｜' + lineName + ' 同日另有其他夥伴紀錄：' + otherPartnerKeys.get(key).join('、') + '（未動對方資料）');
        }
        if (nextRow > maxRows) {
          warnings.push('追蹤池列數已達上限（' + maxRows + ' 列），請先往下新增空白列');
          fileHadError = true;
          break;
        }
        const checkRow = sheet.getRange(nextRow, 1, 1, 8).getValues()[0];
        if (checkRow.some(c => String(c || '').trim() !== '')) {
          warnings.push('第 ' + nextRow + ' 列非空白，已停止寫入以防覆蓋');
          fileHadError = true;
          break;
        }

        const newRowValues = [parsedVisit.dateObj, partner, lineName, status, reason, progress, timeline, note];
        sheet.getRange(nextRow, 1, 1, 8).setValues([newRowValues]);
        sheet.getRange(nextRow, 9).setValue(lineSent);

        partnerGroups.set(key, [{ rowNum: nextRow, rowValues: newRowValues.concat([lineSent]) }]);
        added.push('第 ' + nextRow + ' 列｜' + dateStr + '｜' + lineName + '｜' + status);
        syncTracksForRow_(sheet, nextRow, lineName, dateStr, r, trackLogs, warnings);
        nextRow++;
      }

      if (!fileHadError) file.moveTo(doneFolder);
    }

    if (CONFIG.SEND_SUMMARY_EMAIL && (added.length || updated.length || trackLogs.length || skipped.length || warnings.length)) {
      const me = Session.getActiveUser().getEmail();
      if (me) {
        const body = [
          '追蹤池自動同步結果',
          '',
          '【新增 (' + added.length + ')】',
          added.length ? added.join('\\n') : '無',
          '',
          '【更新 A～I (' + updated.length + ')】',
          updated.length ? updated.join('\\n') : '無',
          '',
          '【追蹤寫入 K～R／Z (' + trackLogs.length + ')】',
          trackLogs.length ? trackLogs.join('\\n') : '無',
          '',
          '【跳過 (' + skipped.length + ')】',
          skipped.length ? skipped.join('\\n') : '無',
          '',
          '【提醒 (' + warnings.length + ')】',
          warnings.length ? warnings.join('\\n') : '無',
        ].join('\\n');
        MailApp.sendEmail(me, '[追蹤池自動同步] 新增 ' + added.length + '｜更新 ' + updated.length + '｜追蹤 ' + trackLogs.length, body);
      }
    }
  } finally {
    lock.releaseLock();
  }
}`;

  function buildCode(name) {
    const clean = String(name || '').trim() || '請改為你的名字';
    return GS_TEMPLATE.replaceAll('__PARTNER_NAME__', () => clean.replace(/'/g, "\\'"));
  }

  function openPage() {
    let sheetName = window.partnerName?.() || '';
    let showGuide = false;
    const done = store.get('ag.done', {});

    const el = open('full', `
      <header><div class="wrap"><div class="row">
        <button class="ib" data-back aria-label="返回">${ic.back}</button>
        <h1>如何自動化追蹤</h1>
      </div></div></header>
      <main class="wrap ag-wrap" id="ag-main"></main>
    `, null, () => draw());

    function draw() {
      const display = sheetName.trim() || '你的名字';
      const doneCount = [1, 2, 3, 4].filter(n => done[n]).length;
      $('#ag-main', el).innerHTML = `
        <section class="ag-hero">
          <span class="ag-badge">夥伴專用・3 分鐘自助安裝</span>
          <h2>如何串接自動化門市追蹤</h2>
          <p>只要在公司電腦照著下方 4 個步驟設定一次，之後每天按「一鍵輸出」把檔案丟進 Google Drive，系統每小時就會自動幫你填好公司追蹤池，完全不用手打！</p>
          <div class="ag-hero-btns">
            <button type="button" class="btn ag-cta" data-start-guide>${showGuide ? '收起教學步驟' : '點我看教學（4 步驟圖解）'}</button>
          </div>
        </section>

        <section class="card ag-gen">
          <h2>⚡ 你的專屬同步程式碼</h2>
          <p class="hint" style="margin:2px 0 10px">先確認下面名字跟<b>公司追蹤表 B 欄「接待夥伴」</b>一字不差，按一下就能直接複製貼進 Apps Script！</p>
          <div class="f" style="margin:0">
            <label for="ag-nm">我在公司追蹤表 B 欄的名字</label>
            <input id="ag-nm" value="${esc(sheetName)}" placeholder="例如：佩純、Cindy、晉緯" autocomplete="off" enterkeyhint="done">
          </div>
          <div class="two" style="margin-top:12px">
            <button type="button" class="btn main" data-cp-code>一鍵複製程式碼</button>
            <a class="btn line" href="https://script.google.com" target="_blank" rel="noopener" style="display:grid;place-items:center;text-decoration:none">開啟 Apps Script ↗</a>
          </div>
          <p class="hint" style="margin:8px 0 0">💡 建議在<b>公司電腦 Chrome</b> 打開本網頁登入，直接按「一鍵複製程式碼」貼過去最省事！</p>
        </section>

        <div id="ag-steps" ${showGuide ? '' : 'hidden'}>
          <div class="ag-prog">
            <span>安裝進度：<b>${doneCount}／4 步</b></span>
            <i><u style="width:${doneCount * 25}%"></u></i>
          </div>

          <!-- 步驟 1 -->
          <section class="card ag-step">
            <div class="ag-sh">
              <span class="ag-num">1</span>
              <div><h3>建立專案並貼上專屬程式碼</h3><small>請用自己的公司 Gmail（@mrliving.com.tw）登入操作</small></div>
              <button type="button" class="sm ${done[1] ? 'ag-ok' : ''}" data-ck="1">${done[1] ? '✓ 已完成' : '標記完成'}</button>
            </div>
            <ol class="ag-ol">
              <li>在公司電腦用 Chrome 打開 <b>script.google.com</b>（可點上方按鈕直接開）。</li>
              <li>點左上角 <b>「＋ 新專案」</b>，把專案標題改成 <b>追蹤池自動同步_${esc(display)}</b>。</li>
              <li>把編輯器原本的 <code>function myFunction() {}</code> 全部刪除，貼上剛剛複製好的專屬程式碼。</li>
              <li>確認 <code>PARTNER_NAME</code> 是 <b>'${esc(display)}'</b>，按上方 <b>💾 儲存</b>（或 <code>Ctrl+S</code>）。</li>
            </ol>
            <div class="ag-mock">
              <div class="ag-mtop"><i></i><i></i><i></i><span>script.google.com/home/projects/.../edit</span></div>
              <div class="ag-gbar">
                <b>📄 追蹤池自動同步_${esc(display)}</b>
                <span class="ag-gbtn hl">💾 儲存</span>
                <span class="ag-gbtn">▶ 執行</span>
                <span class="ag-gsel">setupFolders ▾</span>
              </div>
              <div class="ag-code">
                <div>const CONFIG = {</div>
                <div>  SPREADSHEET_ID: '16LIQ4…',</div>
                <div class="hl">  PARTNER_NAME: '${esc(display)}',  // ← 已自動幫你填好！</div>
                <div>  SEND_SUMMARY_EMAIL: true, ...</div>
              </div>
            </div>
          </section>

          <!-- 步驟 2 -->
          <section class="card ag-step">
            <div class="ag-sh">
              <span class="ag-num">2</span>
              <div><h3>一鍵自動建立資料夾（與首次授權）</h3><small>不用自己手動建資料夾！跑程式就會建在正確位置</small></div>
              <button type="button" class="sm ${done[2] ? 'ag-ok' : ''}" data-ck="2">${done[2] ? '✓ 已完成' : '標記完成'}</button>
            </div>
            <ol class="ag-ol">
              <li>在工具列中間下拉選單選 <b><code>setupFolders</code></b>，按左邊 <b>「▶ 執行」</b>。</li>
              <li>第一次會跳出「審查權限」視窗，依下方 3 格順序點選允許即可（這是你自己帳號的腳本，請安心）。</li>
              <li>完成後打開 <b>Google 雲端硬碟</b>，就會看到自動建好的資料夾！建議把 <b>「待同步」</b> 按右鍵 <b>「加到已加星號」</b>，以後丟檔案 1 秒找到。</li>
            </ol>
            <div class="ag-mock">
              <div class="ag-mtop"><i></i><i></i><i></i><span>Google 第一次授權（僅需做這一次）</span></div>
              <div class="ag-oauth">
                <div><b>① 選公司帳號</b>點選你的 <code>@mrliving.com.tw</code> 帳號。</div>
                <div><b>② 點左下角「進階」</b>看到「尚未驗證」別緊張，點 <b>進階</b> → 點 <b>前往專案（不安全）</b>。</div>
                <div><b>③ 點右下角「允許」</b>同意讀寫自己的雲端硬碟與試算表即完成。</div>
              </div>
            </div>
            <div class="ag-mock">
              <div class="ag-mtop"><i></i><i></i><i></i><span>Google 雲端硬碟 → 我的雲端硬碟</span></div>
              <div class="ag-tree">
                <div class="ag-fd">📂 <b>追蹤池自動同步</b> <small>（自動建在我的雲端硬碟最外層）</small></div>
                <div class="ag-fd sub hl">📥 <b>待同步</b> <em>平常把輸出檔丟這裡！</em></div>
                <div class="ag-fd sub">✅ <b>已同步</b> <em class="g">寫完會自動移過來</em></div>
              </div>
            </div>
          </section>

          <!-- 步驟 3 -->
          <section class="card ag-step">
            <div class="ag-sh">
              <span class="ag-num">3</span>
              <div><h3>一鍵開啟「每小時自動掃描」</h3><small>每天自動跑 24 次（遠低於上限），丟檔後不用管它</small></div>
              <button type="button" class="sm ${done[3] ? 'ag-ok' : ''}" data-ck="3">${done[3] ? '✓ 已完成' : '標記完成'}</button>
            </div>
            <ol class="ag-ol">
              <li>回到 Apps Script，點左邊的 <b>鬧鐘圖示「觸發條件」</b>。</li>
              <li>按右下角 <b>「＋ 新增觸發條件」</b>。</li>
              <li>執行的功能選 <b><code>syncPendingJson</code></b>；活動來源選 <b>時間驅動</b>；類型選 <b>小時計時器</b>；間隔選 <b>每小時</b>。</li>
              <li>按 <b>「儲存」</b>。剛丟檔案不想等的話，回程式畫面選 <code>syncPendingJson</code> 按 ▶ 執行。</li>
            </ol>
            <div class="ag-mock">
              <div class="ag-mtop"><i></i><i></i><i></i><span>Apps Script → 觸發條件</span></div>
              <div class="ag-okbar">⏰ 清單出現一列：根據時間｜syncPendingJson，就完成了</div>
            </div>
          </section>

          <!-- 步驟 4 -->
          <section class="card ag-step">
            <div class="ag-sh">
              <span class="ag-num">4</span>
              <div><h3>平常怎麼輸出與更新？（3 秒搞定）</h3><small>新來客、更新購買狀態、補寫追蹤紀錄，全部用同一招</small></div>
              <button type="button" class="sm ${done[4] ? 'ag-ok' : ''}" data-ck="4">${done[4] ? '✓ 已完成' : '標記完成'}</button>
            </div>
            <div class="ag-daily">
              <div><b>① App 一鍵輸出</b>點底部「追蹤」→「輸出檔案」下載 <code>.json</code></div>
              <span>➜</span>
              <div><b>② 丟進待同步</b>拖進（或手機傳進）雲端硬碟「<b>追蹤池自動同步／待同步</b>」</div>
              <span>➜</span>
              <div><b>③ 自動寫入＋收信</b>每小時自動寫好公司表並寄確認信給你</div>
            </div>
            <div class="ag-safe">
              <b>🛡️ 五大防呆保護，放心用不怕弄壞表：</b>
              只寫「接待夥伴＝自己名字」的列・自動查重絕不重複新增・絕不覆蓋手動填過的格子・不動任何公式欄・自動剝除客人電話／地址／Email 個資。
            </div>
            <details class="ag-raw">
              <summary>展開查看完整程式碼（共 1 份，不用自己改）</summary>
              <pre>${esc(buildCode(sheetName))}</pre>
            </details>
            <button type="button" class="btn main" data-go-exp style="width:100%;margin-top:14px">設定好了！馬上前往「一鍵輸出追蹤池檔案」</button>
          </section>
        </div>
      `;
    }

    el.addEventListener('input', e => {
      if (e.target.id === 'ag-nm') {
        sheetName = e.target.value;
        const pre = $('.ag-raw pre', el);
        if (pre) pre.textContent = buildCode(sheetName);
      }
    });

    el.addEventListener('click', async e => {
      const h = s => e.target.closest(s);
      if (h('[data-back]')) return close();
      if (h('[data-start-guide]')) {
        showGuide = !showGuide;
        draw();
        if (showGuide) setTimeout(() => $('#ag-steps', el)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        return;
      }
      if (h('[data-cp-code]')) {
        const nm = sheetName.trim();
        if (!nm) return toast('請先在上面填你在追蹤表 B 欄的名字');
        return copy(buildCode(nm), `已複製「${nm}」的程式碼，到 Apps Script 全部貼上`, true);
      }
      const ck = h('[data-ck]');
      if (ck) {
        const n = ck.dataset.ck;
        done[n] = !done[n];
        store.set('ag.done', done);
        draw();
        return;
      }
      if (h('[data-go-exp]')) {
        await close();
        return window.Exporter?.open();
      }
    });

    draw();
  }

  // 註冊到小工具清單「夥伴專用」分類
  if (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) {
    TOOLS.push({
      name: '如何串接自動化門市追蹤',
      g: '夥伴專用',
      sub: '點我看 4 步驟教學＋一鍵複製專屬程式碼，自己就能完成建置',
      run: () => openPage()
    });
  }

  return { open: openPage };
})();
