'use strict';

function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findFileByName(mods, name) {
  const target = norm(name);
  if (!target) return null;
  for (const m of mods || []) {
    if (norm(m.name) === target || norm(m.id) === target || norm(m.fileName || m.file) === target) {
      return m.fileName || m.file || null;
    }
  }
  return null;
}

function buildPlan(analysis, mods) {
  const a = analysis || {};
  const list = Array.isArray(mods) ? mods : [];
  const disable = [];
  const download = [];
  const unresolved = [];
  const seenDisable = new Set();
  const seenDownload = new Set();

  for (const c of (a.conflicts || [])) {
    const file = findFileByName(list, c.conflictsWith);
    if (file && !seenDisable.has(norm(file))) {
      seenDisable.add(norm(file));
      disable.push({ file, reason: `${c.mod} 与 ${c.conflictsWith} 冲突`, target: c.conflictsWith });
    } else {
      unresolved.push({ type: 'conflict', label: `${c.mod} ↔ ${c.conflictsWith}（未定位到文件）` });
    }
  }

  for (const x of (a.missing || [])) {
    const key = norm(x.need) + ':' + norm(x.range);
    if (seenDownload.has(key)) continue;
    seenDownload.add(key);
    download.push({
      modId: x.need,
      range: x.range || '',
      query: x.need,
      reason: x.versionMismatch
        ? `${x.mod} 需要 ${x.need} ${x.range || ''}（当前 ${x.have || '无'}）`
        : `${x.mod} 缺少前置 ${x.need} ${x.range || ''}`,
      versionMismatch: !!x.versionMismatch,
    });
  }

  return {
    ok: true,
    healthy: !!(a.healthy && !disable.length && !download.length),
    disable,
    download,
    unresolved,
    counts: { disable: disable.length, download: download.length, unresolved: unresolved.length },
  };
}

function summarize(applied) {
  const list = Array.isArray(applied) ? applied : [];
  return {
    ok: list.filter((r) => r && r.ok).length,
    failed: list.filter((r) => r && !r.ok).length,
    total: list.length,
  };
}

module.exports = { norm, findFileByName, buildPlan, summarize };
