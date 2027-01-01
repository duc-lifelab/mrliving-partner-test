'use strict';
/* ============================================================================
   小工具「夥伴專用」：如何串接自動化門市追蹤（App 內建互動圖解 4 步驟教學）
   - 全程以純 HTML/CSS 繪製擬真操作畫面示意（無 AI 生圖）
   - 自動帶入夥伴個人姓名產生專屬 Apps Script 程式碼，一鍵複製貼上即可完成安裝
   ============================================================================ */
window.AutoGuide = (() => {
  const GS_TEMPLATE = `/**
 * ============================================================================
 * 居家先生（Mr. Living）新莊旗艦店｜客戶追蹤池自動同步（門市夥伴手動交接箱版）
 * ============================================================================
 */

const CONFIG = {
  // ★ 唯一必填：改成你在公司追蹤池 B 欄「接待夥伴」的完整名字（例如 '小美'）
  PARTNER_NAME: '__PARTNER_NAME__',

  // 公司「新莊店_客戶追蹤表」試算表 ID（預設已填入正式表 ID）
  SHEET_ID: '16LIQ4xnnxKfwrE2oaVYINe7O-YSC5wZ1jIHWGhrsKUs',
  SHEET_NAME: '追蹤池',

  // 雲端資料夾名稱（會在你的「我的雲端硬碟」根目錄自動建立）
  ROOT_FOLDER_NAME: '追蹤池自動同步',
  PENDING_FOLDER_NAME: '待同步',
  DONE_FOLDER_NAME: '已同步',

  // 摘要通知信箱（留空代表自動寄給目前登入的你的公司 Gmail）
  NOTIFY_EMAIL: '',

  // 是否寫入 Z 欄「約定再聯繫日」（僅在空白且無公式時寫入真日期）
  WRITE_NEXT_CONTACT_Z: true,

  VALID_TRACK_RESULTS: [
    '成功下單',
    '已約回店／丈量',
    '仍觀望中',
    '未回訊息',
    '已選購他家',
    '不需要了',
    '約定再聯繫'
  ]
};

const STATUS_RANK = { '未下單': 1, '報價單': 2, '已購買': 3 };

function setupFolders() {
  if (!CONFIG.PARTNER_NAME || CONFIG.PARTNER_NAME === '請改為你的名字') {
    throw new Error('請先將 PARTNER_NAME 改成你在公司追蹤表 B 欄的名字，再按儲存並執行！');
  }
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  const pending = getOrCreateFolder_(root, CONFIG.PENDING_FOLDER_NAME);
  const done = getOrCreateFolder_(root, CONFIG.DONE_FOLDER_NAME);
  Logger.log('✅ 資料夾建立完成！');
  Logger.log('待同步資料夾：' + pending.getUrl());
  Logger.log('已同步資料夾：' + done.getUrl());
}

function installHourlyTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'syncPendingJson') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('syncPendingJson').timeBased().everyHours(1).create();
  Logger.log('✅ 已設定每小時自動執行一次 syncPendingJson！');
}

function syncPendingJson() {
  if (!CONFIG.PARTNER_NAME || CONFIG.PARTNER_NAME === '請改為你的名字') {
    throw new Error('請先設定 CONFIG.PARTNER_NAME（你在追蹤表 B 欄的名字）。');
  }
  const root = findFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  if (!root) { Logger.log('找不到資料夾，請先執行 setupFolders()。'); return; }
  const pending = findFolder_(root, CONFIG.PENDING_FOLDER_NAME);
  const done = getOrCreateFolder_(root, CONFIG.DONE_FOLDER_NAME);
  if (!pending) { Logger.log('找不到待同步資料夾，請先執行 setupFolders()。'); return; }

  const files = pending.getFiles();
  const jsonFiles = [];
  while (files.hasNext()) {
    const f = files.next();
    if (/\\.json$/i.test(f.getName())) jsonFiles.push(f);
  }
  if (!jsonFiles.length) return;
  jsonFiles.sort(function (a, b) { return a.getName().localeCompare(b.getName()); });

  const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  const sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) throw new Error('找不到工作表分頁：' + CONFIG.SHEET_NAME);

  const summary = { added: [], updated: [], tracksAdded: [], skipped: [], alerts: [], files: [] };

  for (let fi = 0; fi < jsonFiles.length; fi++) {
    const file = jsonFiles[fi];
    const fname = file.getName();
    let records;
    try {
      const parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      records = Array.isArray(parsed) ? parsed : [parsed];
    } catch (err) {
      summary.alerts.push('檔案無法解析（非合法 JSON）：' + fname + ' → ' + err.message);
      continue;
    }
    processBatch_(sheet, records, summary);
    done.addFile(file);
    pending.removeFile(file);
    summary.files.push(fname);
  }
  sendSummaryEmail_(summary);
}

function processBatch_(sheet, records, summary) {
  const maxRows = Math.max(sheet.getLastRow(), 2);
  const aToI = sheet.getRange(2, 1, maxRows - 1, 9).getValues();
  const kToR = sheet.getRange(2, 11, maxRows - 1, 8).getValues();
  const kToRFormulas = sheet.getRange(2, 11, maxRows - 1, 8).getFormulas();
  const zVals = sheet.getRange(2, 26, maxRows - 1, 1).getValues();
  const zFormulas = sheet.getRange(2, 26, maxRows - 1, 1).getFormulas();

  let lastDataIdx = -1;
  for (let r = aToI.length - 1; r >= 0; r--) {
    let hasAny = false;
    for (let c = 0; c < 8; c++) { if (String(aToI[r][c] || '').trim() !== '') { hasAny = true; break; } }
    if (hasAny) { lastDataIdx = r; break; }
  }

  for (let i = 0; i < records.length; i++) {
    const rec = records[i] || {};
    const visitDate = parseDate_(rec.date);
    const lineName = String(rec.lineName || '').trim();
    if (!visitDate || !lineName) {
      summary.alerts.push('略過異常資料（缺日期或 LINE 名稱）：' + JSON.stringify(rec).slice(0, 80));
      continue;
    }
    if (lineName.indexOf('測試') !== -1) {
      summary.skipped.push(rec.date + ' ' + lineName + '（測試客人不寫入正式表）');
      continue;
    }

    const visitKey = dateKey_(visitDate);
    const lineKey = lineName.toLowerCase();
    const matches = [];
    for (let r = 0; r <= lastDataIdx; r++) {
      if (String(aToI[r][1] || '').trim() !== CONFIG.PARTNER_NAME) continue;
      if (String(aToI[r][2] || '').trim().toLowerCase() !== lineKey) continue;
      const rowDate = parseDate_(aToI[r][0]);
      if (!rowDate || dateKey_(rowDate) !== visitKey) continue;
      matches.push(r);
    }

    if (matches.length >= 2) {
      summary.alerts.push('找到 ' + matches.length + ' 列重複，安全略過：' + visitKey + ' ' + lineName);
      continue;
    }

    let rowIdx = -1;
    let isNew = false;

    if (matches.length === 0) {
      if (rec.trackOnly) {
        summary.alerts.push('舊客僅補追蹤但在表上找不到列（絕不新增）：' + visitKey + ' ' + lineName);
        continue;
      }
      if (!STATUS_RANK[rec.status]) {
        summary.alerts.push('購買狀態不合法，略過新增：' + visitKey + ' ' + lineName);
        continue;
      }
      lastDataIdx += 1;
      rowIdx = lastDataIdx;
      const sheetRow = rowIdx + 2;
      const reasonVal = (rec.status === '已購買' || rec.status === '報價單') ? '' : String(rec.reason || '');
      const newRow = [visitDate, CONFIG.PARTNER_NAME, lineName, rec.status, reasonVal, String(rec.progress || ''), String(rec.timeline || ''), String(rec.note || ''), Boolean(rec.lineSent)];
      sheet.getRange(sheetRow, 1, 1, 9).setValues([newRow]);
      aToI[rowIdx] = newRow;
      kToR[rowIdx] = ['', '', '', '', '', '', '', ''];
      kToRFormulas[rowIdx] = ['', '', '', '', '', '', '', ''];
      zVals[rowIdx] = [''];
      zFormulas[rowIdx] = [''];
      isNew = true;
      summary.added.push(visitKey + ' ' + lineName + '（' + rec.status + '）');
    } else {
      rowIdx = matches[0];
      const sheetRow = rowIdx + 2;
      if (!rec.trackOnly) {
        const cur = aToI[rowIdx];
        let changed = false;
        const curStatus = String(cur[3] || '').trim();
        const newStatus = String(rec.status || '').trim();
        if (STATUS_RANK[newStatus] && (!STATUS_RANK[curStatus] || STATUS_RANK[newStatus] > STATUS_RANK[curStatus])) { cur[3] = newStatus; changed = true; }
        if (cur[3] === '已購買' || cur[3] === '報價單') { if (String(cur[4] || '').trim() !== '') { cur[4] = ''; changed = true; } }
        else if (rec.reason && String(cur[4] || '').trim() === '') { cur[4] = rec.reason; changed = true; }
        if (rec.progress && cur[5] !== rec.progress) { cur[5] = rec.progress; changed = true; }
        if (rec.timeline && cur[6] !== rec.timeline) { cur[6] = rec.timeline; changed = true; }
        const curNote = String(cur[7] || '');
        if (rec.note && (curNote.trim() === '' || curNote.indexOf('1. 客戶需求：') === 0) && curNote !== rec.note) { cur[7] = rec.note; changed = true; }
        if (rec.lineSent === true && cur[8] !== true) { cur[8] = true; changed = true; }
        if (changed) {
          sheet.getRange(sheetRow, 4, 1, 6).setValues([[cur[3], cur[4], cur[5], cur[6], cur[7], cur[8]]]);
          summary.updated.push(visitKey + ' ' + lineName + '（' + cur[3] + '）');
        }
      }
    }

    if (Array.isArray(rec.tracks) && rec.tracks.length) {
      writeTracks_(sheet, rowIdx, visitKey, lineName, rec.tracks, rec.nextContact, kToR, kToRFormulas, zVals, zFormulas, summary);
    } else if (!isNew) {
      summary.skipped.push(visitKey + ' ' + lineName + '（無需變更）');
    }
  }
}

function writeTracks_(sheet, rowIdx, visitKey, lineName, tracks, nextContact, kToR, kToRFormulas, zVals, zFormulas, summary) {
  const sheetRow = rowIdx + 2;
  const rowVals = kToR[rowIdx];
  const rowFms = kToRFormulas[rowIdx];
  const existingByDate = {};
  let lastExistingKey = '';
  const emptyPairs = [];

  for (let p = 0; p < 4; p++) {
    const dCol = p * 2, rCol = p * 2 + 1;
    const dVal = rowVals[dCol], rVal = String(rowVals[rCol] || '').trim();
    if (String(dVal || '').trim() === '' && rVal === '' && !rowFms[dCol] && !rowFms[rCol]) {
      emptyPairs.push(p);
    } else {
      const parsed = parseDate_(dVal);
      if (parsed) {
        const dk = dateKey_(parsed);
        existingByDate[dk] = rVal;
        if (dk > lastExistingKey) lastExistingKey = dk;
      }
    }
  }

  for (let t = 0; t < tracks.length; t++) {
    const item = tracks[t] || {};
    const tDate = parseDate_(item.date);
    const tRes = String(item.result || '').trim();
    if (!tDate || CONFIG.VALID_TRACK_RESULTS.indexOf(tRes) === -1) continue;
    const tk = dateKey_(tDate);
    if (existingByDate[tk] !== undefined) {
      if (existingByDate[tk] !== tRes) {
        summary.alerts.push(visitKey + ' ' + lineName + '：' + tk + ' 表上已填「' + existingByDate[tk] + '」，與匯入「' + tRes + '」不同（保留原資料）');
      }
      continue;
    }
    if (lastExistingKey && tk < lastExistingKey) {
      summary.alerts.push(visitKey + ' ' + lineName + '：匯入追蹤日 ' + tk + ' 早於最後追蹤日 ' + lastExistingKey + '（略過）');
      continue;
    }
    if (!emptyPairs.length) break;
    const pairIdx = emptyPairs.shift();
    sheet.getRange(sheetRow, 11 + pairIdx * 2, 1, 2).setValues([[tDate, tRes]]);
    rowVals[pairIdx * 2] = tDate;
    rowVals[pairIdx * 2 + 1] = tRes;
    existingByDate[tk] = tRes;
    if (tk > lastExistingKey) lastExistingKey = tk;
    summary.tracksAdded.push(visitKey + ' ' + lineName + ' → ' + tk + ' ' + tRes);
  }

  if (CONFIG.WRITE_NEXT_CONTACT_Z && nextContact) {
    const ncDate = parseDate_(nextContact);
    if (ncDate) {
      const ncKey = dateKey_(ncDate);
      if (String(zVals[rowIdx][0] || '').trim() === '' && !zFormulas[rowIdx][0] && (!lastExistingKey || ncKey > lastExistingKey)) {
        sheet.getRange(sheetRow, 26).setValue(ncDate);
        zVals[rowIdx][0] = ncDate;
      }
    }
  }
}

function sendSummaryEmail_(summary) {
  const to = CONFIG.NOTIFY_EMAIL || Session.getActiveUser().getEmail();
  if (!to) return;
  const lines = [
    '夥伴：' + CONFIG.PARTNER_NAME,
    '已處理檔案（已移至「已同步」）：' + (summary.files.join('、') || '無'),
    '',
    '【新增來客】' + summary.added.length + ' 筆',
    summary.added.length ? summary.added.map(function (s) { return '・' + s; }).join('\\n') : '（無）',
    '',
    '【更新既有客戶 A～I】' + summary.updated.length + ' 筆',
    summary.updated.length ? summary.updated.map(function (s) { return '・' + s; }).join('\\n') : '（無）',
    '',
    '【新增追蹤紀錄 K～R】' + summary.tracksAdded.length + ' 筆',
    summary.tracksAdded.length ? summary.tracksAdded.map(function (s) { return '・' + s; }).join('\\n') : '（無）'
  ];
  if (summary.alerts.length) {
    lines.push('', '【需要留意／安全略過】' + summary.alerts.length + ' 筆');
    lines.push(summary.alerts.map(function (s) { return '⚠️ ' + s; }).join('\\n'));
  }
  MailApp.sendEmail(to, '[追蹤池同步完成] ' + CONFIG.PARTNER_NAME + '｜新增 ' + summary.added.length + '・更新 ' + summary.updated.length + '・追蹤 ' + summary.tracksAdded.length, lines.join('\\n'));
}

function parseDate_(v) {
  if (!v) return null;
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) return new Date(v.getFullYear(), v.getMonth(), v.getDate());
  const m = String(v).match(/(\\d{4})[/-](\\d{1,2})[/-](\\d{1,2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
function dateKey_(d) { return d.getFullYear() + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2); }
function findFolder_(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : null; }
function getOrCreateFolder_(parent, name) { return findFolder_(parent, name) || parent.createFolder(name); }`;

  function buildCode(name) {
    const clean = String(name || '').trim() || '請改為你的名字';
    return GS_TEMPLATE.replace('__PARTNER_NAME__', clean.replace(/'/g, "\\'"));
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
                <div class="cm">// 確認這裡的名字跟公司追蹤表 B 欄一模一樣</div>
                <div>const CONFIG = {</div>
                <div class="hl">  PARTNER_NAME: '${esc(display)}',  // ← 已自動幫你填好！</div>
                <div>  SHEET_ID: '16LIQ4xnnxKfwrE2oaVYINe7O-YSC5wZ1jIHWGhrsKUs',</div>
                <div>  SHEET_NAME: '追蹤池', ...</div>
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
              <li>回到 Apps Script 工具列下拉選單，切換成 <b><code>installHourlyTrigger</code></b>，點 <b>「▶ 執行」</b>。</li>
              <li>下方執行記錄出現 <code>✅ 已設定每小時自動執行一次 syncPendingJson！</code> 就綁定成功了！</li>
              <li>裝完後建議把下拉選單切回 <b><code>syncPendingJson</code></b>；以後剛丟檔案不想等整點，直接按 ▶ 執行就能立刻寫入。</li>
            </ol>
            <div class="ag-mock">
              <div class="ag-mtop"><i></i><i></i><i></i><span>Apps Script 工具列 → 綁定每小時自動排程</span></div>
              <div class="ag-gbar">
                <span class="ag-gbtn hl">▶ 執行</span>
                <span class="ag-gsel">installHourlyTrigger ▾</span>
              </div>
              <div class="ag-okbar">⏰ 排程已綁定：每小時自動掃描「待同步」資料夾（沒新檔不耗額度）</div>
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
        if (!nm) toast('提醒：尚未輸入名字，已複製公版程式碼（記得填上你的名字）');
        return copy(buildCode(nm), nm ? `已複製「${nm}」專屬程式碼！請到 Apps Script 貼上` : '已複製公版程式碼');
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
