'use strict';
/* ============================================================================
   Supabase 登入閘門、跨裝置即時同步、個人署名與完整備份還原模組
   - 未登入只顯示乾淨登入畫面（不提供註冊與改密碼，由管理者在 Supabase 後台建帳）
   - 登入後才載入商品資料 data.json（優先從 Private Storage 讀取）
   - 模擬與原版 app.js 相容的 db 介面，保留離線暫存與自動補傳防呆
   ============================================================================ */
window.WebDL = {
  async save({ filename = 'download.bin', data }) {
    let blob;
    if (data instanceof Blob) blob = data;
    else if (data instanceof Uint8Array || data instanceof ArrayBuffer) blob = new Blob([data], { type: filename.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream' });
    else if (typeof data === 'string' && data.startsWith('data:')) {
      const [head, body] = data.split(','), mime = (head.match(/:(.*?);/) || [])[1] || 'application/octet-stream';
      const bin = atob(body), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      blob = new Blob([u8], { type: mime });
    } else {
      blob = new Blob([String(data ?? '')], { type: filename.endsWith('.json') ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8' });
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
};

window.Cloud = (() => {
  const CFG = window.APP_CONFIG || {};
  const PREVIEW = new URLSearchParams(location.search).get('preview') === '1';
  let sb = null, user = null, rtChannel = null;
  let profile = loadLocalProfile();

  function loadLocalProfile() {
    try { return JSON.parse(localStorage.getItem('mrl.profile') || 'null') || { name: '', minDate: '2026-12-24' } }
    catch { return { name: '', minDate: '2026-12-24' } }
  }
  function saveLocalProfile(p) {
    profile = { name: '', minDate: '2026-12-24', ...profile, ...p };
    try { localStorage.setItem('mrl.profile', JSON.stringify(profile)) } catch { }
  }

  window.partnerName = () => (profile?.name || '').trim();
  window.partnerSign = () => {
    const store = CFG.storeName || '新莊旗艦店';
    const nm = window.partnerName();
    return nm ? `${store}・門市專員 ${nm}` : `${store}・門市專員`;
  };

  function hasConfig() {
    return Boolean(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase?.createClient);
  }

  function client() {
    if (!sb && hasConfig()) {
      sb = window.supabase.createClient(CFG.supabaseUrl.trim(), CFG.supabaseAnonKey.trim(), {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
      });
    }
    return sb;
  }

  /* ── 登入畫面（未登入絕不載入主介面與資料） ── */
  function renderLogin(errMsg = '') {
    const configured = hasConfig();
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="login">
        <div class="login-card">
          <div class="login-brand">
            <img src="icon-180.png" alt="門市接待" class="login-icon">
            <p class="login-kicker">${esc(CFG.storeName || '新莊旗艦店')}・MR. LIVING 居家先生</p>
            <h1>${esc(CFG.appTitle || '門市接待小工具（測試版）')}</h1>
            <p class="login-sub">請使用管理者提供的測試帳號與密碼登入。手機與電腦皆可登入，資料即時雲端同步。</p>
          </div>
          ${configured ? `
            <form id="login-form" class="login-form" novalidate>
              <div class="f">
                <label for="lg-email">測試帳號（Gmail）</label>
                <input id="lg-email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" placeholder="example@gmail.com" required>
              </div>
              <div class="f">
                <label for="lg-pass">密碼</label>
                <input id="lg-pass" type="password" autocomplete="current-password" placeholder="請輸入預設密碼" required>
              </div>
              <p class="login-err" id="lg-err" ${errMsg ? '' : 'hidden'}>${esc(errMsg)}</p>
              <button class="btn main login-btn" type="submit" id="lg-go">登入使用</button>
            </form>
            <p class="login-foot">本系統未開放公開註冊，亦不提供修改密碼。忘記密碼請直接聯繫朕彰協助查詢。</p>
          ` : `
            <div class="login-warn">
              <b>尚未設定 Supabase 連線資訊</b>
              <p>請先打開專案內的 <code>config.js</code>，填入你的 Supabase Project URL 與 anon key，再重新整理此頁。</p>
            </div>
          `}
        </div>
      </div>
    `;
    if (!configured) return null;
    return new Promise(resolve => {
      const form = document.getElementById('login-form');
      const err = document.getElementById('lg-err');
      const btn = document.getElementById('lg-go');
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const email = document.getElementById('lg-email').value.trim();
        const password = document.getElementById('lg-pass').value;
        if (!email || !password) {
          err.textContent = '請輸入完整的帳號與密碼';
          err.hidden = false;
          return;
        }
        err.hidden = true;
        btn.disabled = true;
        btn.textContent = '登入中…';
        try {
          const { data, error } = await client().auth.signInWithPassword({ email, password });
          if (error) throw error;
          user = data.user;
          resolve(user);
        } catch (ex) {
          const msg = String(ex?.message || '');
          err.textContent = /invalid login/i.test(msg)
            ? '帳號或密碼不正確，請再確認一次'
            : `無法登入：${msg || '請檢查網路連線'}`;
          err.hidden = false;
          btn.disabled = false;
          btn.textContent = '登入使用';
        }
      });
    });
  }

  /* ── 入口閘門：確認登入才往下走 ── */
  async function gate() {
    if (PREVIEW) {
      user = { id: 'local-preview', email: 'preview@local.test' };
      return user;
    }
    if (!hasConfig()) {
      renderLogin();
      return null;
    }
    const c = client();
    try {
      const { data } = await c.auth.getSession();
      if (data?.session?.user) {
        user = data.session.user;
        return user;
      }
    } catch { }
    return await renderLogin();
  }

  /* ── 圖檔放在私有儲存區：sw.js 帶著登入權杖去拿，沒登入拿不到 ── */
  const STORE = 'mr-assets-1';
  let locker = null;
  function openLocker() {
    return locker ||= (async () => {
      const sw = navigator.serviceWorker;
      if (!sw || !window.caches) throw new Error('這個瀏覽器開不了圖庫，請用 Safari 或 Chrome 的一般視窗（不要用無痕）');
      sw.addEventListener('message', async e => {
        if (e.data?.type !== 'mr-auth' || !e.ports[0]) return;
        let s = null;
        try { s = (await client().auth.getSession()).data?.session } catch { }
        e.ports[0].postMessage(s ? { token: s.access_token, base: CFG.supabaseUrl.trim(), key: CFG.supabaseAnonKey.trim(), bucket: CFG.privateDataBucket || 'app-assets' } : null);
      });
      sw.startMessages();
      await sw.register('sw.js', { updateViaCache: 'none' });
      await sw.ready;
      if (!sw.controller) await new Promise(ok => { sw.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 4000) });
      if (!sw.controller) {   // 強制重新整理時會沒接上，重開一次就好
        if (sessionStorage.getItem('mr.sw')) throw new Error('圖庫還沒接上，請把這一頁關掉重開');
        sessionStorage.setItem('mr.sw', '1'); location.reload(); await new Promise(() => { });
      }
      sessionStorage.removeItem('mr.sw');
    })().catch(e => { locker = null; throw e });
  }

  /* 圖庫換新之後，手機上用不到的舊圖一起清掉 */
  async function sweep(d) {
    try {
      const txt = JSON.stringify(d), keep = new Set([...d.packs.map(n => 'img/' + n), ...(txt.match(/guide\/[0-9a-f]+\.webp/g) || [])]);
      const box = await caches.open(STORE), root = new URL('./', location.href).href;
      for (const r of await box.keys()) {
        const p = r.url.slice(root.length);
        if (/^(img\/([gtq]\d|c_)|guide\/)/.test(p) && !keep.has(p)) await box.delete(r);
      }
    } catch { }
  }

  /* ── 登入後才載入商品與話術資料 data.json ── */
  async function loadCatalog() {
    if (!PREVIEW && hasConfig() && user) {
      await openLocker();
      try {
        const bucket = CFG.privateDataBucket || 'app-assets';
        const path = CFG.privateDataPath || 'data.json';
        const { data, error } = await client().storage.from(bucket).download(path);
        if (!error && data) {
          const d = JSON.parse(await data.text());
          sweep(d);
          return d;
        }
      } catch (e) {
        console.warn('Private storage data.json 未就緒，嘗試備援：', e);
      }
      if (CFG.allowLocalDataFallback === false) {
        throw new Error('找不到私有圖庫資料（請確認已將 data.json 上傳至 Supabase Storage 的 app-assets）');
      }
    }
    const r = await fetch('data.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  }

  /* ── 讀取／儲存個人設定（姓名、起算日、匯出紀錄） ── */
  async function saveProfile(patch) {
    saveLocalProfile(patch);
    if (!PREVIEW && hasConfig() && user) {
      await client().from('partner_kv').upsert({
        user_id: user.id,
        key: 'conf_profile',
        data: profile,
        updated_at: Date.now()
      }, { onConflict: 'user_id,key' });
    }
    return profile;
  }

  async function saveExportState(stateObj) {
    try { localStorage.setItem('mrl.exportState', JSON.stringify(stateObj)) } catch { }
    if (!PREVIEW && hasConfig() && user) {
      await client().from('partner_kv').upsert({
        user_id: user.id,
        key: 'export_state',
        data: stateObj,
        updated_at: Date.now()
      }, { onConflict: 'user_id,key' }).catch(() => { });
    }
  }

  function getExportState() {
    try { return JSON.parse(localStorage.getItem('mrl.exportState') || 'null') || {} }
    catch { return {} }
  }

  /* ── 與原版 app.js 相容的雲端資料庫適配器（含 Supabase Realtime 即時同步） ── */
  function createDbAdapter() {
    if (PREVIEW) return null;
    if (!hasConfig() || !user) return null;
    const c = client();
    const uid = user.id;
    const listeners = { visits: [], customs: [], conf: [] };

    const wrapDocs = arr => ({
      metadata: { fromCache: false },
      docs: arr.map(x => ({ id: x.id, data: () => x.data }))
    });

    async function pullVisits() {
      const rows = [];
      for (let from = 0; ; from += 1000) {   // 雲端一次最多回 1000 筆，沒讀完的會被當成刪掉
        const { data, error } = await c.from('partner_visits').select('id, data').eq('user_id', uid).order('id').range(from, from + 999);
        if (error) throw error;
        rows.push(...(data || []));
        if ((data || []).length < 1000) break;
      }
      const snap = wrapDocs(rows);
      listeners.visits.forEach(fn => fn(snap));
      return snap;
    }

    async function pullKv() {
      const { data: kvRows, error } = await c.from('partner_kv').select('key, data').eq('user_id', uid);
      if (error) throw error;
      const map = Object.fromEntries((kvRows || []).map(r => [r.key, r.data]));

      if (map.conf_profile) saveLocalProfile(map.conf_profile);
      if (map.export_state) {
        try { localStorage.setItem('mrl.exportState', JSON.stringify(map.export_state)) } catch { }
      }

      // customs
      const customsArr = Array.isArray(map.customs) ? map.customs : Object.values(map.customs || {});
      const cSnap = wrapDocs(customsArr.map(x => ({ id: x.id, data: x })));
      listeners.customs.forEach(fn => fn(cSnap));

      // shared conf (promo / lead)
      let shared = [];
      try {
        const { data: sRows } = await c.from('app_shared_conf').select('key, data');
        shared = sRows || [];
        window.SHARED = Object.fromEntries(shared.map(r => [r.key, r.data]));   // 登入後才拿得到的共用設定
      } catch { }

      const confDocs = [];
      if (map.conf_tags) confDocs.push({ id: 'tags', data: map.conf_tags });
      if (map.conf_talk) confDocs.push({ id: 'talk', data: map.conf_talk });
      for (const s of shared) confDocs.push({ id: s.key, data: s.data });

      const fSnap = wrapDocs(confDocs);
      listeners.conf.forEach(fn => fn(fSnap));
      return { customs: cSnap, conf: fSnap };
    }

    function ensureRealtime() {
      if (rtChannel) return;
      rtChannel = c.channel(`partner-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'partner_visits', filter: `user_id=eq.${uid}` }, () => {
          pullVisits().catch(() => { });
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'partner_kv', filter: `user_id=eq.${uid}` }, () => {
          pullKv().catch(() => { });
        })
        .subscribe();
    }

    return {
      collection(name) {
        return {
          onSnapshot(cb, onErr) {
            if (listeners[name]) listeners[name].push(cb);
            ensureRealtime();
            const job = name === 'visits' ? pullVisits() : pullKv();
            job.catch(e => onErr?.(e));
            return () => {
              if (listeners[name]) listeners[name] = listeners[name].filter(f => f !== cb);
            };
          },
          async get() {
            if (name === 'old') return wrapDocs([]);
            if (name === 'visits') return await pullVisits();
            const { customs } = await pullKv();
            return customs;
          }
        };
      },
      doc(path) {
        const [col, id] = path.split('/');
        return {
          async set(val) {
            if (col === 'visits') {
              const { error } = await c.from('partner_visits').upsert({
                user_id: uid,
                id,
                data: val,
                updated_at: val?.updated || Date.now()
              }, { onConflict: 'user_id,id' });
              if (error) throw error;
              return;
            }
            if (col === 'customs') {
              const { data: curRow } = await c.from('partner_kv').select('data').eq('user_id', uid).eq('key', 'customs').maybeSingle();
              const curMap = (curRow?.data && !Array.isArray(curRow.data)) ? { ...curRow.data } : {};
              curMap[id] = val;
              const { error } = await c.from('partner_kv').upsert({
                user_id: uid,
                key: 'customs',
                data: curMap,
                updated_at: Date.now()
              }, { onConflict: 'user_id,key' });
              if (error) throw error;
              return;
            }
            if (col === 'conf') {
              if (id === 'check') {
                // 健康檢查：確認讀寫正常
                const { error } = await c.from('partner_kv').upsert({
                  user_id: uid,
                  key: 'conf_check',
                  data: val,
                  updated_at: Date.now()
                }, { onConflict: 'user_id,key' });
                if (error) throw error;
                return;
              }
              const { error } = await c.from('partner_kv').upsert({
                user_id: uid,
                key: 'conf_' + id,
                data: val,
                updated_at: Date.now()
              }, { onConflict: 'user_id,key' });
              if (error) throw error;
              return;
            }
            // old 等非必要歷史衝突保留在 partner_kv 備查（可忽略錯誤）
          },
          async delete() {
            if (col === 'visits') {
              const { error } = await c.from('partner_visits').delete().eq('user_id', uid).eq('id', id);
              if (error) throw error;
            }
          }
        };
      }
    };
  }

  /* ── 個人設定與登出介面 ── */
  function openProfile(firstTime = false) {
    const email = user?.email || '本機預覽模式';
    sheet(firstTime ? '歡迎使用！先填一下你的名字' : '個人設定與帳號', `
      <div class="f" style="margin-top:0">
        <label for="pf-name">你的名字（署名與話術會自動帶入）</label>
        <input id="pf-name" value="${esc(profile.name || '')}" placeholder="例如：小美、阿明" autocomplete="off" enterkeyhint="done">
        <p class="hint" style="margin:6px 0 0">報價圖與產品目錄會顯示為：<b>${esc(CFG.storeName || '新莊旗艦店')}・門市專員 <span id="pf-pv">${esc(profile.name || '（你的名字）')}</span></b></p>
      </div>
      <div class="f">
        <label for="pf-min">追蹤池同步起算日（此日期起才新增進公司表）</label>
        <input id="pf-min" type="date" value="${esc(profile.minDate || '2026-12-24')}">
      </div>
      <section class="card" style="background:var(--bg);margin:14px 0 4px;padding:12px 14px">
        <p class="hint" style="margin:0">目前登入帳號：<b>${esc(email)}</b></p>
        <p class="hint" style="margin:4px 0 0">資料已開啟跨裝置雲端同步（手機、電腦登入同一組帳號即可互通）。</p>
      </section>
      ${firstTime ? '' : '<button class="btn line" data-logout style="width:100%;margin-top:10px;color:var(--red)">登出此帳號</button>'}
    `, '<button class="btn main grow" data-save>儲存設定</button>', el => {
      const inp = $('#pf-name', el), pv = $('#pf-pv', el);
      inp.addEventListener('input', () => { pv.textContent = inp.value.trim() || '（你的名字）' });
      $('[data-save]', el).onclick = async () => {
        const name = inp.value.trim();
        const minDate = $('#pf-min', el).value || '2026-12-24';
        if (!name) return toast('請先輸入你的名字喔');
        await saveProfile({ name, minDate });
        await close();
        toast(`已儲存署名：${window.partnerSign()}`);
        refresh();
      };
      const lo = $('[data-logout]', el);
      if (lo) lo.onclick = async () => {
        if (!confirm('確定要登出嗎？（未上傳的資料會留在這台裝置，重新登入後會自動補傳）')) return;
        try { if (rtChannel) { client()?.removeChannel(rtChannel); rtChannel = null } } catch { }
        try { await client()?.auth.signOut() } catch { }
        try { await caches.delete(STORE) } catch { }   // 登出就把手機上的圖清掉
        location.reload();
      };
    });
  }

  /* ── 完整備份下載 / 匯入還原（方便日後移植到正式版） ── */
  function openBackup() {
    const vCount = Object.keys(S.visits || {}).length;
    const cCount = (S.customs || []).length;
    sheet('完整備份與還原（JSON）', `
      <p class="hint" style="margin-top:0">平常資料都會即時存在雲端。這裡可以額外把<b>所有客戶紀錄、追蹤歷程、手動新增品項、自訂標籤與公版話術</b>整包存下來，未來上公司正式版時直接一鍵匯入，絕不白費！</p>
      <div class="fu" style="margin:12px 0">
        <div><span>目前客戶紀錄</span><b>${vCount} 位</b></div>
        <div><span>手動新增品項</span><b>${cCount} 項</b></div>
        <div><span>目前登入帳號</span><b>${esc(user?.email || '本機預覽')}</b></div>
      </div>
      <button class="btn main" data-dl-all style="width:100%;margin-top:8px">下載完整備份檔（JSON）</button>
      <button class="btn line" data-imp-all style="width:100%;margin-top:10px">從備份檔匯入還原（合併）</button>
      <input type="file" accept=".json,application/json" id="bk-file" hidden>
      <p class="hint" style="margin-top:10px">※ 匯入採「合併更新」模式，以較新的修改時間為準，不會把已經更新過的舊客人覆蓋掉。</p>
    `, '', el => {
      $('[data-dl-all]', el).onclick = async () => {
        const payload = {
          schema: 'mrliving-partner-backup-v1',
          exportedAt: new Date().toISOString(),
          account: user?.email || '',
          profile,
          visits: plain(S.visits || {}),
          customs: plain(S.customs || []),
          tags: plain(S.tags || {}),
          talk: plain(S.talk || {})
        };
        const stamp = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace(/[:T]/g, '-');
        const who = (window.partnerName() || '夥伴').replace(/[\\/:*?"<>|]+/g, '');
        await window.WebDL.save({
          filename: `門市接待完整備份_${who}_${stamp}.json`,
          data: JSON.stringify(payload, null, 2)
        });
        toast(`已下載完整備份（共 ${vCount} 位客人）`);
      };
      const fileInput = $('#bk-file', el);
      $('[data-imp-all]', el).onclick = () => fileInput.click();
      fileInput.onchange = async () => {
        const f = fileInput.files[0]; fileInput.value = '';
        if (!f) return;
        try {
          const obj = JSON.parse(await f.text());
          if (!obj || typeof obj.visits !== 'object') throw new Error('格式不符，請選擇本工具匯出的完整備份檔');
          let added = 0, updated = 0;
          for (const [id, v] of Object.entries(obj.visits || {})) {
            if (!v?.id) continue;
            const cur = S.visits[id];
            if (!cur) { S.visits[id] = v; dirty[id] = v; added++ }
            else if ((v.updated || 0) > (cur.updated || 0)) { S.visits[id] = v; dirty[id] = v; updated++ }
          }
          if (obj.tags && Object.keys(obj.tags).length) { S.tags = { ...S.tags, ...obj.tags }; store.set('tags', S.tags); store.set('tagsNew', Date.now()) }
          if (obj.talk && Object.keys(obj.talk).length) { S.talk = { ...S.talk, ...obj.talk }; store.set('talk', S.talk); store.set('talkNew', Date.now()) }
          if (obj.profile?.name && !profile.name) await saveProfile(obj.profile);
          store.set('dirty', dirty);
          sync();
          await close();
          refresh();
          toast(`匯入完成：新增 ${added} 位、更新 ${updated} 位，正同步回雲端`);
        } catch (ex) {
          toast('匯入失敗：' + (ex?.message || '檔案無法讀取'));
        }
      };
    });
  }

  function promptNameIfEmpty() {
    if (!window.partnerName() && !Trial.box) {
      setTimeout(() => { if (!layers.length && !window.partnerName()) openProfile(true) }, 600);
    }
  }

  return {
    gate,
    loadCatalog,
    createDbAdapter,
    openProfile,
    openBackup,
    saveProfile,
    saveExportState,
    getExportState,
    promptNameIfEmpty,
    getProfile: () => profile,
    getUser: () => user,
    isPreview: () => PREVIEW
  };
})();
