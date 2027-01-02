'use strict';
/* 小工具「夥伴專用」：自動化門市追蹤教學。步驟和圖在 autosteps.js；這裡放程式碼公版和畫面 */
window.AutoGuide = (() => {
  /* 跟朕彰實際在跑的那份 Apps Script 一字不差，只有名字換成夥伴的。不要在這裡加檔頭或改寫 */
  const GS_TEMPLATE = `const CONFIG = {
  SPREADSHEET_ID: '__SHEET_ID__',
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
    const sheet = window.SHARED?.track?.sheet || '';   // 公司試算表的代號放雲端，登入後才拿得到
    if (!sheet) return '';
    return GS_TEMPLATE.replace('__SHEET_ID__', () => sheet).replaceAll('__PARTNER_NAME__', () => clean.replace(/'/g, "\\'"));
  }

  const btns = (s, n) => [s.cp && `<button type="button" class="btn main" data-cp-code>${n ? '複製程式碼' : '先填名字，再複製程式碼'}</button>`, s.go && '<a class="btn line" href="https://script.google.com/home" target="_blank" rel="noopener">開啟 Apps Script</a>', s.exp && '<button type="button" class="btn line" data-go-exp>前往輸出頁</button>', s.drv && '<a class="btn line" href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener">開啟雲端硬碟</a>'].filter(Boolean).join('');
  const stepHtml = (s, n) => `<section class="card ag-one"><h2>${s.t}</h2>${s.pic ? `<div class="ag-pic">${s.pic}</div>` : ''}
    ${s.l ? `<${s.plain ? 'ul' : 'ol'} class="ag-li">${s.l.map(x => `<li>${x}</li>`).join('')}</${s.plain ? 'ul' : 'ol'}>` : ''}${(s.qa || []).map(([q, a]) => `<div class="ag-qa"><b>${q}</b><p>${a}</p></div>`).join('')}
    ${s.tip ? `<p class="ag-tip">${s.tip}</p>` : ''}${(b => b && `<div class="ag-bt">${b}</div>`)(btns(s, n))}</section>`;

  let sheetName = null;   // 沒改過就用個人設定的名字
  const nameNow = () => (sheetName ?? window.partnerName?.() ?? '').trim(), marks = () => store.get('ag.ch', {});
  /* 頁面一直開著沒重新整理，會複製到舊程式碼：打開教學時先跟線上比版本，舊的就不給複製，先更新 */
  let stale = false;
  const verOf = h => (h.match(/autoguide\.js\?v=(\w+)/) || [])[1];
  async function checkVer() {
    try {
      const r = await fetch('index.html', { cache: 'reload' }), now = r.ok && verOf(await r.text()), me = verOf($('script[src*="autoguide.js"]')?.getAttribute('src') || '');
      stale = Boolean(now && me && now !== me);
    } catch { }   // 沒網路就照常用
  }
  async function act(e) {   // 步驟裡的按鈕
    const h = q => e.target.closest(q);
    if (h('[data-cp-code]')) { if (stale) { toast('程式碼有新版，正在更新，請重新打開再複製'); setTimeout(() => location.reload(), 1500); return true }
      const n = nameNow(); if (!n) { toast('先填你在追蹤表 B 欄的名字'); return true } const code = buildCode(n); if (!code) { toast('程式碼還沒準備好，請確認有登入、網路正常再按一次'); return true } await copy(code, `已複製「${n}」的程式碼，到 Apps Script 全部貼上`, true); return true }
    if (h('[data-go-exp]')) { window.Exporter?.open(); return true }
    return false;
  }

  function openPage() {
    checkVer();
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>自動化追蹤教學</h1></div></div></header><main class="wrap ag-wrap" id="ag-main"></main>`, null, () => draw());
    function draw() {
      const C = AutoSteps.chapters(nameNow()), m = marks(), next = C.find(c => !m[c.id] && c.id !== 'help' && c.id !== 'daily');
      const row = c => `<button type="button" class="card ag-ch${c === next ? ' on' : ''}" data-ch="${c.id}"><span class="ag-num${m[c.id] ? ' ok' : ''}">${m[c.id] ? '✓' : C.indexOf(c) + 1}</span><span><b>${c.t}</b><small>${c.s}${c.steps.length > 1 ? `・${c.steps.length} 張圖` : ''}</small></span></button>`;
      $('#ag-main', el).innerHTML = `<p class="hint" style="margin:0 2px 12px">每天把客人資料輸出、放進雲端硬碟，系統每 4 小時自動寫進公司追蹤表。</p>
        <section class="card"><div class="f" style="margin:0"><label for="ag-nm">你在公司追蹤表 B 欄的名字（要一字不差）</label><input id="ag-nm" value="${esc(sheetName ?? window.partnerName?.() ?? '')}" placeholder="例如：佩純" autocomplete="off" enterkeyhint="done"></div><button type="button" class="btn main" data-cp-code style="width:100%;margin-top:10px">複製程式碼</button></section>
        <h2 class="gh">第一次安裝，照順序做</h2>${C.slice(0, 4).map(row).join('')}<h2 class="gh">裝好之後</h2>${C.slice(4).map(row).join('')}`;
    }
    el.addEventListener('input', e => { if (e.target.id === 'ag-nm') sheetName = e.target.value });
    el.addEventListener('click', async e => {
      if (e.target.closest('[data-back]')) return close(); if (await act(e)) return;
      const b = e.target.closest('[data-ch]'); if (b) openChapter(b.dataset.ch);
    });
    draw();
  }

  function openChapter(id) {   // 一次只看一步，看完最後一步才打勾
    const C = AutoSteps.chapters(nameNow()), c = C.find(x => x.id === id), N = c.steps.length; let n = 0;
    const el = open('full', `<header><div class="wrap"><div class="row"><button class="ib" data-back aria-label="返回">${ic.back}</button><h1>${c.t}</h1><span class="ag-cnt" aria-live="polite"></span></div></div></header><main class="wrap ag-wrap" id="ag-st"></main><div class="bar"><div class="wrap"><button type="button" class="btn line" data-pv>上一步</button><button type="button" class="btn main grow" data-nx></button></div></div>`);
    const draw = () => {
      $('#ag-st', el).innerHTML = stepHtml(c.steps[n], nameNow()); $('.ag-cnt', el).textContent = N > 1 ? `${n + 1}／${N}` : '';
      $('[data-pv]', el).hidden = !n; $('[data-nx]', el).textContent = n + 1 < N ? '做好了，下一步' : id === 'help' ? '返回' : '看完了，打勾'; el.scrollTop = 0;
    };
    el.addEventListener('click', async e => {
      const h = q => e.target.closest(q); if (h('[data-back]')) return close(); if (await act(e)) return;
      if (h('[data-pv]')) { n--; return draw() }
      if (h('[data-nx]')) { if (n + 1 < N) { n++; return draw() } if (id !== 'help') store.set('ag.ch', { ...marks(), [id]: 1 }); return close() }
    });
    draw();
  }

  // 註冊到小工具清單「夥伴專用」分類
  if (typeof TOOLS !== 'undefined' && Array.isArray(TOOLS)) TOOLS.push({ name: '如何串接自動化門市追蹤', g: '夥伴專用', sub: '一步一張圖：安裝、上傳、每天下班怎麼用', run: () => openPage() });

  return { open: openPage, buildCode };
})();
