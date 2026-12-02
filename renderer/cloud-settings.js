'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  let status = null;
  let conflictMode = null;

  function invoke(ch, payload) {
    if (!window.cube || !window.cube.invoke) return Promise.resolve({ ok: false, error: '环境不支持' });
    return window.cube.invoke(ch, payload).catch((e) => ({ ok: false, error: String(e && e.message || e) }));
  }

  function msg(text) {
    const el = $('cloud-msg');
    if (el) el.textContent = text;
  }

  function fmtTime(ms) {
    if (!ms) return '从未同步';
    try { return new Date(Number(ms)).toLocaleString(); } catch (e) { return String(ms); }
  }

  function setRegisterMode(on) {
    const u = $('cloud-username');
    if (u) u.style.display = on ? '' : 'none';
  }

  async function refresh() {
    const r = await invoke('cloud:status');
    if (!r || !r.ok) { msg('状态读取失败'); return; }
    status = r;
    const url = $('cloud-url');
    if (url && r.cloudUrl) url.value = r.cloudUrl;
    const logged = !!r.loggedIn;
    const card = $('cloud-status-card');
    if (card) card.hidden = !logged;
    const loginCard = $('cloud-login-card');
    if (loginCard) loginCard.hidden = logged;
    if (logged) {
      const u = $('cloud-user'); if (u) u.textContent = '已登录：' + (r.username || r.userId);
      const s = $('cloud-lastsync'); if (s) s.textContent = '上次同步：' + fmtTime(r.lastSyncAt);
    }
  }

  async function doRegister() {
    const val = ($('cloud-url') && $('cloud-url').value || '').trim();
    if (val && (!status || status.cloudUrl !== val)) {
      const set = await invoke('cloud:setUrl', { url: val });
      if (!set || !set.ok) { msg('云端地址保存失败：' + (set && set.error)); return; }
    }
    const account = ($('cloud-account') && $('cloud-account').value || '').trim();
    const username = ($('cloud-username') && $('cloud-username').value || '').trim();
    const password = ($('cloud-password') && $('cloud-password').value || '');
    const isEmail = account.indexOf('@') > 0;
    const payload = { email: isEmail ? account : (username ? username + '@local.invalid' : ''),
      username: isEmail ? (username || account.split('@')[0]) : account, password };
    if (!payload.email || !payload.username || !password) { msg('请填写账号、用户名和密码'); return; }
    msg('正在注册…');
    const r = await invoke('cloud:register', payload);
    if (!r || !r.ok) { msg('注册失败：' + (r && r.error)); return; }
    msg('注册成功，正在首次同步…');
    await refresh();
    await doSync();
  }

  async function doLogin() {
    const val = ($('cloud-url') && $('cloud-url').value || '').trim();
    if (val && (!status || status.cloudUrl !== val)) {
      const set = await invoke('cloud:setUrl', { url: val });
      if (!set || !set.ok) { msg('云端地址保存失败：' + (set && set.error)); return; }
    }
    const account = ($('cloud-account') && $('cloud-account').value || '').trim();
    const password = ($('cloud-password') && $('cloud-password').value || '');
    if (!account || !password) { msg('请填写账号和密码'); return; }
    msg('正在登录…');
    const r = await invoke('cloud:login', { account, password });
    if (!r || !r.ok) { msg('登录失败：' + (r && r.error)); return; }
    msg('登录成功，正在同步…');
    await refresh();
    await doSync();
  }

  async function doLogout() {
    const r = await invoke('cloud:logout');
    msg(r && r.ok ? '已退出登录（本地数据保留）' : '退出失败：' + (r && r.error));
    await refresh();
  }

  async function doSync(resolve) {
    const payload = {
      prefs: !($('cloud-opt-prefs') && $('cloud-opt-prefs').checked === false),
      versions: !($('cloud-opt-versions') && $('cloud-opt-versions').checked === false),
      mods: !($('cloud-opt-mods') && $('cloud-opt-mods').checked === false)
    };
    if (resolve) payload.resolve = resolve;
    msg('正在同步…');
    const r = await invoke('cloud:syncNow', payload);
    if (!r) { msg('同步失败'); return; }
    if (!r.ok) {
      if (r.unauthorized) { msg('登录已过期，请重新登录'); await refresh(); return; }
      msg('同步失败：' + (r.error || '未知错误'));
      return;
    }
    const cc = $('cloud-conflict-card');
    if (cc) cc.hidden = !r.conflict;
    msg('同步完成：偏好 ' + r.prefs + ' 项，版本 ' + r.versions + ' 个，Mod 分组 ' + r.mods);
    await refresh();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const urlInput = $('cloud-url');
    if (urlInput) urlInput.addEventListener('change', async () => {
      const r = await invoke('cloud:setUrl', { url: urlInput.value.trim() });
      if (r && r.ok) msg('云端地址已保存');
    });
    const regBtn = $('cloud-btn-register');
    if (regBtn) regBtn.addEventListener('click', doRegister);
    const loginBtn = $('cloud-btn-login');
    if (loginBtn) loginBtn.addEventListener('click', doLogin);
    const logoutBtn = $('cloud-btn-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', doLogout);
    const syncBtn = $('cloud-btn-sync');
    if (syncBtn) syncBtn.addEventListener('click', () => doSync());
    document.querySelectorAll('[data-resolve]').forEach((b) => {
      b.addEventListener('click', () => { conflictMode = b.dataset.resolve; doSync(conflictMode); });
    });
    const acc = $('cloud-account');
    if (acc) acc.addEventListener('input', () => setRegisterMode(acc.value.indexOf('@') < 0));
    refresh();
  });
})();
