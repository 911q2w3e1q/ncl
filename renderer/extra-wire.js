'use strict';

(function () {
  const $ = (id) => document.getElementById(id);

  function init(api, toast) {
    const say = (t) => { if (typeof toast === 'function') toast(t); };

    const resetBtn = $('mon-reset');
    if (resetBtn) resetBtn.onclick = async () => {
      try {
        const r = await api('monitor:reset');
        if (r && r.ok) say('监测统计已重置');
      } catch (e) { say('重置失败：' + e.message); }
    };

    const javaBtn = $('btn-java-list');
    if (javaBtn) javaBtn.onclick = async () => {
      try {
        const r = await api('java:list');
        const items = (r && r.java) || [];
        if (!items.length) return say('未检测到已安装的 Java 运行时');
        const lines = items.map((j) => ['Java ' + j.major, j.installed ? (j.path || '已安装') : '未安装'].join('  '));
        window.alert('已识别的 Java：\n\n' + lines.join('\n'));
      } catch (e) { say('读取失败：' + e.message); }
    };

    const srcBtn = $('dl-sources-info');
    if (srcBtn) srcBtn.onclick = async () => {
      try {
        const r = await api('download:sources');
        const sources = (r && r.sources) || [];
        if (!sources.length) return say('暂无可显示的下载源信息');
        const lines = sources.map((s) => {
          if (typeof s === 'string') return s;
          return [s.label || s.name || s.id, s.title || '', s.note || ''].filter(Boolean).join('  ');
        });
        window.alert('可用下载源：\n\n' + lines.join('\n'));
      } catch (e) { say('读取失败：' + e.message); }
    };

    const roomFields = [
      { input: 'tw-join-code', channel: 'taowa:checkCode', label: '陶瓦房间码' },
      { input: 'hub-join-code', channel: 'hub:checkCode', label: '枢纽房间码' },
    ];
    for (const f of roomFields) {
      const el = $(f.input);
      if (!el) continue;
      let seq = 0;
      el.addEventListener('input', () => {
        const value = el.value.trim();
        const my = ++seq;
        if (!value) { el.removeAttribute('data-code-valid'); return; }
        api(f.channel, { code: value }).then((r) => {
          if (my !== seq) return;
          const result = r && r.result;
          const ok = !!(r && r.ok && result && result.ok !== false && !result.error);
          el.setAttribute('data-code-valid', ok ? '1' : '0');
          el.title = ok ? f.label + '格式正确（' + result.code + '）' : ((result && result.error) || f.label + '格式不正确');
        }).catch(() => {});
      });
    }
  }

  window.NCLExtraWire = { init };
})();
