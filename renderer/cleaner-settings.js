'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  let scanResult = null;
  let catalog = null;

  function invoke(ch, payload) {
    if (!window.cube || !window.cube.invoke) return Promise.resolve({ ok: false, error: '环境不支持' });
    return window.cube.invoke(ch, payload).catch((e) => ({ ok: false, error: String(e && e.message || e) }));
  }

  function fmtBytes(n) {
    const v = Number(n) || 0;
    if (v < 1024) return v + ' B';
    if (v < 1024 * 1024) return (v / 1024).toFixed(1) + ' KB';
    if (v < 1024 * 1024 * 1024) return (v / 1024 / 1024).toFixed(1) + ' MB';
    return (v / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }

  function msg(text) {
    const el = $('cleaner-msg');
    if (el) el.textContent = text;
  }

  function labelOf(id) {
    const c = (catalog || []).find((x) => x.id === id);
    return c ? c.label : id;
  }

  async function init() {
    const r = await invoke('cleaner:catalog');
    if (!r || !r.ok) { msg('初始化失败：' + (r && r.error)); return; }
    catalog = r.categories || [];
    const dir = $('cleaner-gamedir');
    if (dir) dir.textContent = r.gameDir || '—';
    const kd = $('cleaner-keepdays');
    if (kd && r.config) kd.value = r.config.keepDays;
  }

  async function doScan() {
    const kd = $('cleaner-keepdays');
    const payload = { keepDays: kd ? Number(kd.value) : undefined };
    msg('正在扫描…');
    const r = await invoke('cleaner:scan', payload);
    if (!r || !r.ok) { msg('扫描失败：' + (r && r.error)); return; }
    scanResult = r;
    if (kd) kd.value = r.keepDays;
    renderList();
    const sum = $('cleaner-summary');
    if (sum) sum.textContent = `可清理 ${r.cleanableFiles} 项 / ${fmtBytes(r.cleanableBytes)}`;
    msg(r.cleanableFiles ? '已扫描，勾选要清理的项目后点「一键清理」' : '没有需要清理的文件');
  }

  function renderList() {
    const box = $('cleaner-list');
    if (!box) return;
    const cats = (scanResult && scanResult.categories) || [];
    const parts = [];
    for (const c of cats) {
      const checked = c.cleanableCount > 0 ? 'checked' : '';
      const remain = c.count - c.cleanableCount;
      const note = c.keepRecent && remain > 0 ? `（保留 ${remain} 个近期文件）` : '';
      parts.push('<div class="set-card">');
      parts.push('<div class="set-info"><div class="set-name"><label class="set-toggle"><input type="checkbox" class="cleaner-cat" data-cat="' + c.id + '" ' + checked + ' /><span class="set-toggle-slider"></span></label> ' + esc(c.label) + '</div>');
      parts.push('<div class="set-desc">' + esc(c.desc) + note + ' · 可清理 ' + c.cleanableCount + ' 项 / ' + fmtBytes(c.cleanableBytes) + '</div></div>');
      parts.push('</div>');
      if (c.files && c.files.length) {
        parts.push('<div class="cleaner-files">');
        for (const f of c.files) {
          const flag = f.recent ? ' · 保留' : '';
          parts.push('<div class="cleaner-file">' + esc(f.rel) + ' · ' + fmtBytes(f.size) + flag + '</div>');
        }
        parts.push('</div>');
      }
    }
    box.innerHTML = parts.join('');
  }

  async function doClean() {
    if (!scanResult || !scanResult.cleanableFiles) { msg('请先扫描并确认有可清理项'); return; }
    const selected = [];
    document.querySelectorAll('.cleaner-cat').forEach((el) => { if (el.checked) selected.push(el.dataset.cat); });
    if (!selected.length) { msg('请至少勾选一个分类'); return; }
    const btn = $('cleaner-btn-clean');
    if (btn) btn.disabled = true;
    msg('正在清理…');
    const r = await invoke('cleaner:clean', { selected });
    if (btn) btn.disabled = false;
    if (!r || !r.ok) { msg('清理失败：' + (r && r.error)); return; }
    msg(`已清理 ${r.freedFiles} 项 / ${fmtBytes(r.freedBytes)}`);
    if (r.failed && r.failed.length) msg(`已清理 ${r.freedFiles} 项，${r.failed.length} 项删除失败`);
    await doScan();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);
  }

  function bind() {
    const scan = $('cleaner-btn-scan');
    const clean = $('cleaner-btn-clean');
    const kd = $('cleaner-keepdays');
    if (scan) scan.onclick = doScan;
    if (clean) clean.onclick = doClean;
    if (kd) kd.onchange = async () => {
      await invoke('cleaner:setConfig', { keepDays: Number(kd.value) || 0 });
      if (scanResult) await doScan();
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init(); bind(); });
  } else {
    init(); bind();
  }
})();
