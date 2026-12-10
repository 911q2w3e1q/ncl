'use strict';
(function (global) {
  let ctx = null;
  let showHidden = false;
  let editingId = null;
  let cache = { skin: null, cape: null, elytra: null, head: null };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function S() { return ctx.getState() || {}; }
  function accounts() { return S().accounts || []; }
  function visibleAccounts() { return accounts().filter((a) => showHidden || !a.hidden); }
  function current() { return accounts().find((a) => a.id === editingId) || visibleAccounts()[0] || null; }

  function notifyVisibility() {
    if (ctx && typeof ctx.onVisibilityChange === 'function') {
      try { ctx.onVisibilityChange(); } catch (e) {}
    }
  }

  function status(text, kind) {
    const el = $('as-status-text');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'as-status' + (kind ? ' ' + kind : '');
    if (text) setTimeout(() => { if (el.textContent === text) { el.textContent = ''; el.className = 'as-status'; } }, 6000);
  }
  function backupStatus(text, kind) {
    const el = $('as-backup-status');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'as-status' + (kind ? ' ' + kind : '');
  }

  function renderSelects() {
    const sel = $('as-account-select');
    if (sel) {
      const list = visibleAccounts();
      const prev = editingId;
      sel.innerHTML = '';
      if (!list.length) {
        sel.innerHTML = '<option value="">（无账户）</option>';
        editingId = null;
      } else {
        for (const a of list) {
          const o = document.createElement('option');
          o.value = a.id;
          const tag = a.type === 'microsoft' ? '微软' : a.type === 'yggdrasil' ? '外置' : '离线';
          o.textContent = `${a.name} · ${tag}${a.group ? ' · ' + a.group : ''}${a.hidden ? ' · 已隐藏' : ''}${a.locked ? ' · 已锁定' : ''}`;
          sel.appendChild(o);
        }
        editingId = list.some((a) => a.id === prev) ? prev : list[0].id;
        sel.value = editingId;
      }
    }
    const dl = $('as-group-list');
    if (dl) {
      const groups = [...new Set(accounts().map((a) => a.group).filter(Boolean))];
      dl.innerHTML = groups.map((g) => `<option value="${esc(g)}"></option>`).join('');
    }
    const inst = $('as-bind-instance');
    if (inst) {
      const insts = (S().instances || {}).list || [];
      const prev = inst.value;
      inst.innerHTML = '<option value="">不绑定</option>' +
        insts.map((i) => `<option value="${esc(i.id)}">${esc(i.name || i.id)}</option>`).join('');
      inst.value = prev;
    }
    const hint = $('as-hint'), content = $('as-content');
    if (hint && content) {
      const has = !!current();
      hint.hidden = has;
      content.style.display = has ? '' : 'none';
    }
  }

  function fillForm() {
    const a = current();
    if (!a) return;
    const set = (id, v) => { const el = $(id); if (el) el.value = v == null ? '' : v; };
    const chk = (id, v) => { const el = $(id); if (el) el.checked = !!v; };
    set('as-name', a.name); set('as-note', a.note); set('as-group', a.group);
    set('as-uuid', a.uuid); set('as-uuid-custom', a.uuidMode === 'custom' ? a.uuid : '');
    set('as-allowed-versions', (a.allowedVersions || []).join(', '));
    set('as-proxy', a.proxy); set('as-model', a.skinModel || '');
    chk('as-locked', a.locked); chk('as-hidden', a.hidden); chk('as-auto-relogin', a.autoRelogin !== false);
    const um = $('as-uuid-mode'); if (um) um.value = a.uuidMode || 'auto';
    const bind = $('as-bind-instance'); if (bind) bind.value = a.boundInstance || '';
    const enc = $('as-encrypt'); if (enc) enc.checked = !!(S().accountSecurity || {}).encryptTokens;

    const offline = a.type === 'offline';
    for (const id of ['as-uuid-mode', 'as-uuid-custom', 'as-uuid-apply']) {
      const el = $(id); if (el) el.disabled = !offline;
    }
    const un = $('as-uuid-note');
    if (un) un.textContent = offline ? '' : '仅离线账户可修改 UUID';

    const st = $('as-status-text');
    if (st) {
      const bits = [];
      bits.push(a.type === 'microsoft' ? '微软正版' : a.type === 'yggdrasil' ? '外置登录' : '离线账户');
      if (a.hasToken) bits.push('已保存令牌' + (a.tokenEncrypted ? '（已加密）' : ''));
      else if (a.type !== 'offline') bits.push('无令牌 / 需重新登录');
      if (a.needsRelogin) bits.push('⚠ 需要重新登录');
      if (a.expiresAt) bits.push('到期 ' + new Date(a.expiresAt).toLocaleString('zh-CN', { hour12: false }));
      st.textContent = bits.join(' · ');
      st.className = 'as-status' + (a.needsRelogin ? ' err' : '');
    }
    renderLog(a);
    renderPreview(a);
  }

  function renderLog(a) {
    const el = $('as-access-log');
    if (!el) return;
    const log = a.accessLog || [];
    if (!log.length) { el.textContent = '暂无启动记录'; return; }
    el.innerHTML = log.slice(0, 20).map((r) => {
      const t = r.at ? new Date(r.at).toLocaleString('zh-CN', { hour12: false }) : '—';
      return `<div>${esc(t)} · ${esc(r.versionId || '未知版本')}${r.instanceName ? ' · 实例 ' + esc(r.instanceName) : ''}</div>`;
    }).join('');
  }

  function imgFrom(dataURL) { return SkinRender.loadImage(dataURL); }

  async function resolveAssets(a) {
    const out = { skin: null, cape: null, elytra: null, head: null };
    const read = async (rel, url) => {
      let du = null;
      if (rel) { try { const r = await ctx.api('skin:read', rel); if (r && r.ok) du = r.dataURL; } catch {} }
      if (!du && url) { try { du = await ctx.api('skin:fetch', url); } catch {} }
      return du ? await imgFrom(du).catch(() => null) : null;
    };
    out.skin = await read(a.localSkin, a.skinUrl);
    out.cape = await read(a.localCape, a.capeUrl);
    out.elytra = await read(a.localElytra, null);
    out.head = await read(a.localHead, null);
    if (!out.skin) out.skin = await imgFrom(ctx.defaultSkin || null).catch(() => null);
    cache = out;
    return out;
  }

  async function renderPreview(a) {
    if (!a || !global.SkinRender) return;
    const imgs = await resolveAssets(a);
    if (current() && current().id !== a.id) return;
    const model = (a.skinModel || a.model || 'default');
    const scale = Number(($('as-scale') || {}).value || 7);
    const bg = null;
    try {
      const f = SkinRender.drawBody($('as-canvas-front'), imgs.skin, { model, back: false, scale, bg });
      SkinRender.drawBody($('as-canvas-back'), imgs.skin, { model, back: true, scale, bg });
      const capeImg = imgs.cape;
      const cf = $('as-canvas-cape');
      if (capeImg) SkinRender.drawCape(cf, capeImg, { scale: Math.max(3, scale - 2), back: false, bg });
      else { cf.width = 60; cf.height = 90; const c = cf.getContext('2d'); c.clearRect(0, 0, 60, 90); c.fillStyle = '#9aa3b8'; c.font = '11px sans-serif'; c.textAlign = 'center'; c.fillText('无披风', 30, 48); }
      const ce = $('as-canvas-elytra');
      if (imgs.elytra) SkinRender.drawElytra(ce, imgs.elytra, { scale: Math.max(3, scale - 2), bg });
      else { ce.width = 90; ce.height = 70; const c = ce.getContext('2d'); c.clearRect(0, 0, 90, 70); c.fillStyle = '#9aa3b8'; c.font = '11px sans-serif'; c.textAlign = 'center'; c.fillText('无鞘翅', 45, 38); }
      const head = imgs.head || imgs.skin;
      SkinRender.drawHead($('as-canvas-head'), head, { size: 96, model });
      const info = $('as-preview-info');
      if (info) {
        const w = imgs.skin ? imgs.skin.width : 0, h = imgs.skin ? imgs.skin.height : 0;
        info.textContent = `皮肤 ${w}×${h} · ${model === 'slim' ? 'Alex 纤细' : 'Steve 经典'} · ${f && f.layout.legacy ? '老格式 64×32' : '标准格式'} · 离线渲染`;
      }
    } catch (e) { if ($('as-preview-info')) $('as-preview-info').textContent = '预览失败：' + e.message; }
  }

  async function applyUpdate(patch, okMsg) {
    const a = current();
    if (!a) return status('请先选择账户', 'err');
    const r = await ctx.api('account:update', a.id, patch);
    if (r && r.ok) { await ctx.refresh(); status(okMsg || '已保存', 'ok'); }
    else status((r && r.error) || '保存失败', 'err');
    renderSelects(); fillForm();
  }

  async function applyUuid(patch, okMsg) {
    const a = current();
    if (!a || a.type !== 'offline') return status('仅离线账户可修改 UUID', 'err');
    const r = await ctx.api('account:update', a.id, patch);
    if (r && r.ok) { await ctx.refresh(); status(okMsg || 'UUID 已更新', 'ok'); fillForm(); }
    else status((r && r.error) || 'UUID 更新失败', 'err');
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(new Error('读取文件失败'));
      fr.readAsDataURL(file);
    });
  }

  async function uploadLocal(file, kind) {
    if (!file) return;
    try {
      const dataURL = await readFileAsDataURL(file);
      const r = await ctx.api('skin:upload', { dataURL, kind });
      if (!r || !r.ok) return status((r && r.error) || '上传失败', 'err');
      await applyUpdate({ ['local' + kind[0].toUpperCase() + kind.slice(1)]: r.rel }, '素材已保存到本地并生效');
    } catch (e) { status(e.message, 'err'); }
  }

  function downloadText(name, text) {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function bindSkinLibrary() {
    const grid = $('as-lib-grid');
    const stat = $('as-lib-status');
    if (!grid || !$('as-lib-search')) return;
    const libStatus = (text, kind) => { if (stat) { stat.textContent = text || ''; stat.className = 'as-status' + (kind ? ' ' + kind : ''); } };
    async function search() {
      const uuid = ($('as-lib-uuid').value || '').trim();
      libStatus('搜索中…');
      let r;
      try { r = await ctx.api('skin:library', uuid ? { uuid } : { limit: 24, sort: 'latest' }); }
      catch (e) { return libStatus('皮肤库暂不可用：' + e.message, 'err'); }
      const items = (r && r.items) || [];
      if (!items.length) { grid.innerHTML = '<div class="as-lib-empty">没有找到皮肤，可留空看 MineSkin 热门列表，或输入 32 位 UUID</div>'; return libStatus('没有找到皮肤', 'err'); }
      libStatus(`找到 ${items.length} 个${r.source === 'crafatar' ? '（按 UUID）' : '（MineSkin 热门）'}`);
      grid.innerHTML = items.map((s, i) => {
        const url = String(s.url || '');
        const safe = esc(url);
        const name = esc(s.name || (s.hash || '').slice(0, 10));
        const tag = s.model === 'slim' ? 'Alex' : 'Steve';
        return `<div class="as-lib-item"><img src="${safe}" alt="${name}" /><span>${name}</span><span>${tag}</span><button type="button" class="btn-ghost btn-sm as-lib-use" data-i="${i}">使用</button></div>`;
      }).join('');
      grid.querySelectorAll('.as-lib-use').forEach((btn) => {
        btn.onclick = async () => {
          const s = items[Number(btn.getAttribute('data-i'))];
          if (!s) return;
          libStatus('下载中…');
          btn.classList.add('busy');
          let d;
          try { d = await ctx.api('skin:libraryDownload', { url: s.url, skin: s }); }
          catch (e) { btn.classList.remove('busy'); return libStatus('下载失败：' + e.message, 'err'); }
          btn.classList.remove('busy');
          if (!d || !d.ok) return libStatus((d && d.error) || '下载失败', 'err');
          applyUpdate({ localSkin: d.rel, skinModel: s.model === 'slim' ? 'slim' : 'default' }, '已应用皮肤库皮肤');
          libStatus('已应用：' + (s.name || (s.hash || '').slice(0, 10)), 'ok');
        };
      });
    }
    $('as-lib-search').onclick = search;
    $('as-lib-uuid').onkeydown = (e) => { if (e.key === 'Enter') search(); };
  }

  function bind() {
    $('as-account-select').onchange = (e) => { editingId = e.target.value; fillForm(); };
    $('as-show-hidden').onchange = (e) => { showHidden = e.target.checked; renderSelects(); fillForm(); notifyVisibility(); };

    $('as-save').onclick = () => applyUpdate({
      name: $('as-name').value.trim(), note: $('as-note').value, group: $('as-group').value,
      locked: $('as-locked').checked, hidden: $('as-hidden').checked,
      autoRelogin: $('as-auto-relogin').checked, skinModel: $('as-model').value,
    }, '基本信息已保存');

    $('as-uuid-mode').onchange = (e) => {
      const m = e.target.value;
      $('as-uuid-custom').disabled = m !== 'custom';
      if (m === 'custom') $('as-uuid-note').textContent = '填入 32 位十六进制后点「应用 UUID」';
      else if (m === 'random') { $('as-uuid-note').textContent = '已生成新的随机 UUID'; applyUuid({ uuidMode: 'random' }); }
      else { $('as-uuid-note').textContent = '已按玩家名重新生成 UUID'; applyUuid({ uuidMode: 'auto' }); }
    };
    $('as-uuid-apply').onclick = async () => {
      const m = $('as-uuid-mode').value;
      if (m === 'custom') await applyUuid({ uuidMode: 'custom', customUuid: $('as-uuid-custom').value.trim() });
      else await applyUuid({ uuidMode: m });
    };

    $('as-model').onchange = () => applyUpdate({ skinModel: $('as-model').value }, '皮肤模型已更新');
    $('as-scale').onchange = () => { const a = current(); if (a) renderPreview(a); };
    $('as-preview-refresh').onclick = () => { const a = current(); if (a) renderPreview(a); };

    for (const [id, kind] of [['as-file-skin', 'skin'], ['as-file-cape', 'cape'], ['as-file-elytra', 'elytra'], ['as-file-head', 'head']]) {
      $(id).onchange = async (e) => { await uploadLocal(e.target.files[0], kind); e.target.value = ''; };
    }
    $('as-mirror-download').onclick = async () => {
      const url = $('as-mirror-url').value.trim();
      if (!url) return status('请填写皮肤源地址', 'err');
      const r = await ctx.api('skin:download', { url, kind: $('as-mirror-kind').value });
      if (!r || !r.ok) return status((r && r.error) || '下载失败', 'err');
      const kind = $('as-mirror-kind').value;
      await applyUpdate({ ['local' + kind[0].toUpperCase() + kind.slice(1)]: r.rel }, '已下载并缓存到本地');
    };
    $('as-clear-local').onclick = () => applyUpdate({ localSkin: '', localCape: '', localElytra: '', localHead: '' }, '本地素材已清除');

    bindSkinLibrary();

    $('as-duplicate').onclick = async () => {
      const a = current(); if (!a) return;
      const r = await ctx.api('account:duplicate', a.id, a.name);
      if (r && r.ok) { await ctx.refresh(); editingId = r.id; renderSelects(); fillForm(); status('已复制为新账户（令牌未复制）', 'ok'); }
      else status((r && r.error) || '复制失败', 'err');
    };
    $('as-check-status').onclick = async () => {
      const a = current(); if (!a) return;
      status('正在检测…');
      const r = await ctx.api('account:checkStatus', a.id);
      if (r && r.ok) status((r.valid ? '✓ 有效：' : '✗ 无效：') + (r.reason || ''), r.valid ? 'ok' : 'err');
      else status('检测失败', 'err');
    };
    $('as-refresh-textures').onclick = async () => {
      const a = current(); if (!a) return;
      status('正在刷新材质…');
      try {
        const r = await ctx.api('account:refreshTextures', a.id);
        if (r && r.ok !== false) { await ctx.refresh(); status('材质已重新拉取', 'ok'); }
        else status((r && r.error) || '刷新失败', 'err');
      } catch (e) { status('刷新失败：' + e.message, 'err'); }
    };
    $('as-access-log').onclick = async () => {
      const a = current(); if (!a) return;
      try {
        const r = await ctx.api('account:accessLog', a.id);
        const log = (r && r.log) || [];
        if (!log.length) return status('该账户暂无访问记录', 'ok');
        const lines = log.slice(-12).reverse().map((x) => {
          const t = x.time ? new Date(x.time).toLocaleString('zh-CN') : '—';
          return t + ' · ' + (x.result || x.action || '') + (x.versionId ? ' · ' + x.versionId : '');
        });
        window.alert(lines.join('\n'));
      } catch (e) { status('读取失败：' + e.message, 'err'); }
    };
    $('as-relogin').onclick = async () => {
      const a = current(); if (!a) return;
      status('正在刷新令牌…');
      const r = await ctx.api('account:relogin', a.id);
      if (r && r.ok) { await ctx.refresh(); status('令牌已刷新', 'ok'); fillForm(); }
      else status((r && r.error) || '刷新失败，可能需要重新登录', 'err');
    };
    $('as-clear-token').onclick = async () => {
      const a = current(); if (!a) return;
      const r = await ctx.api('account:clearToken', a.id);
      if (r && r.ok) { await ctx.refresh(); status('令牌已清除；下次启动需重新登录', 'ok'); fillForm(); }
      else status('清除失败', 'err');
    };
    $('as-delete').onclick = async () => {
      const a = current(); if (!a) return;
      if (a.locked) return status('该账户已锁定，请先解除锁定', 'err');
      if (!confirm(`确定删除账户「${a.name}」？此操作不可撤销。`)) return;
      const r = await ctx.api('account:remove', a.id);
      if (r && r.ok === false) return status(r.error || '删除失败', 'err');
      await ctx.refresh(); editingId = null; renderSelects(); fillForm(); status('账户已删除', 'ok');
    };

    $('as-save-bind').onclick = () => {
      const versions = $('as-allowed-versions').value.split(/[,，\s]+/).map((s) => s.trim()).filter(Boolean);
      applyUpdate({ boundInstance: $('as-bind-instance').value, allowedVersions: versions, proxy: $('as-proxy').value.trim() }, '绑定与限制已保存');
    };

    const doExport = async (includeTokens) => {
      const r = await ctx.api('account:export', { includeTokens });
      if (!r || !r.ok) return backupStatus('导出失败', 'err');
      downloadText(r.fileName || 'ncl-accounts.json', r.text);
      backupStatus(`已导出 ${r.count} 个账户${includeTokens ? '（含令牌，请妥善保管）' : '（已脱敏，不含令牌）'}`, 'ok');
    };
    $('as-export').onclick = () => doExport(false);
    $('as-export-tokens').onclick = () => doExport(true);
    $('as-backup').onclick = async () => {
      const r = await ctx.api('account:backup', { includeTokens: false });
      if (r && r.ok) backupStatus(`已备份 ${r.count} 个账户到：${r.file}`, 'ok');
      else backupStatus((r && r.error) || '备份失败', 'err');
    };
    $('as-import-file').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      $('as-import-text').value = await f.text();
      backupStatus('已读取备份文件，点「导入」确认', 'ok');
      e.target.value = '';
    };
    $('as-import-apply').onclick = async () => {
      const text = $('as-import-text').value.trim();
      if (!text) return backupStatus('请先选择备份文件或粘贴 JSON', 'err');
      const r = await ctx.api('account:import', text, { includeTokens: /"accessToken"\s*:/.test(text) });
      if (r && r.ok) { await ctx.refresh(); renderSelects(); fillForm(); backupStatus(`导入完成：新增 ${r.added} 个，跳过 ${r.skipped} 个（重复）`, 'ok'); }
      else backupStatus((r && r.error) || '导入失败', 'err');
    };
    $('as-encrypt').onchange = async (e) => {
      const r = await ctx.api('account:security', e.target.checked);
      if (r && r.ok) { await ctx.refresh(); backupStatus(e.target.checked ? '已开启本地令牌加密（写盘为密文）' : '已关闭加密（写盘为明文）', 'ok'); }
      else { e.target.checked = !e.target.checked; backupStatus('切换失败', 'err'); }
    };

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'H' || e.key === 'h')) {
        const modal = $('modal-account');
        if (modal && !modal.hidden) {
          showHidden = !showHidden;
          const cb = $('as-show-hidden'); if (cb) cb.checked = showHidden;
          renderSelects(); fillForm(); notifyVisibility();
          status(showHidden ? '已显示隐藏账户' : '已隐藏账户');
          e.preventDefault();
        }
      }
    });
  }

  function init(context) {
    ctx = context;
    bind();
    onStateUpdated();
  }

  function onStateUpdated() {
    if (!ctx || !$('as-account-select')) return;
    renderSelects();
    fillForm();
  }

  function onTabOpen() { onStateUpdated(); }

  global.AccountSettings = { init, onStateUpdated, onTabOpen, isShowHidden: () => showHidden };
})(typeof window !== 'undefined' ? window : globalThis);
