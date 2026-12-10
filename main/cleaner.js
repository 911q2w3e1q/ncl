'use strict';
const fs = require('fs');
const path = require('path');

const CRASH_NAME = /^crash[-_]\d{4}-\d{2}-\d{2}/i;
const PROTECTED_NAMES = new Set([
  'options.txt', 'options_history.txt', 'server.properties', 'serverlist.xml',
  'launcher_profiles.json', 'usercache.json', 'version.json', 'pack.mcmeta',
]);

const CATEGORIES = [
  {
    id: 'crashReports',
    label: '崩溃报告',
    desc: '仅 crash-reports 目录内、以 crash- 日期开头的报告',
    subdir: 'crash-reports',
    rule: (name) => CRASH_NAME.test(name),
    keepRecent: true,
  },
  {
    id: 'hsErr',
    label: 'JVM 崩溃日志',
    desc: '游戏目录下的 hs_err_pid / replay_pid 日志',
    rule: (name) => /^(hs_err_pid|replay_pid)\d*\.log$/i.test(name),
    keepRecent: true,
  },
  {
    id: 'partials',
    label: '未完成下载',
    desc: '残留的 .part 下载分片',
    rule: (name) => /\.part(\.[a-z0-9]+)?$/i.test(name),
    keepRecent: false,
  },
  {
    id: 'temp',
    label: '临时文件',
    desc: '游戏日志轮转文件（*.log.N）与 *.tmp',
    rule: (name) => /(\.tmp$|\.log\.\d+$)/i.test(name),
    keepRecent: false,
  },
];

const DEFAULT_CONFIG = { keepDays: 7 };

function clampKeepDays(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_CONFIG.keepDays;
  return Math.max(0, Math.min(365, Math.floor(n)));
}

function normalizeConfig(config) {
  const c = config || {};
  return { keepDays: clampKeepDays(c.keepDays) };
}

function isInside(root, target) {
  const r = path.resolve(root);
  const t = path.resolve(target);
  return t.startsWith(r + path.sep) && t !== r;
}

function listFiles(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => e.name);
  } catch (e) {
    return [];
  }
}

function dirsFor(root, cat) {
  if (cat.subdir) return [path.join(root, cat.subdir)];
  return [root];
}

function collect(root, cat, now, keepDays) {
  const out = [];
  for (const dir of dirsFor(root, cat)) {
    for (const name of listFiles(dir)) {
      if (PROTECTED_NAMES.has(name.toLowerCase())) continue;
      if (!cat.rule(name)) continue;
      const full = path.join(dir, name);
      let st;
      try { st = fs.statSync(full); } catch (e) { continue; }
      if (!st.isFile()) continue;
      const ageDays = (now - st.mtimeMs) / 86400000;
      const recent = !!cat.keepRecent && keepDays > 0 && ageDays < keepDays;
      out.push({
        path: full,
        rel: path.relative(root, full),
        name,
        size: st.size,
        ageDays: Math.round(ageDays * 10) / 10,
        recent,
      });
    }
  }
  return out.sort((a, b) => a.rel.localeCompare(b.rel));
}

function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || null;
}

function scan(gameDir, config) {
  const cfg = normalizeConfig(config);
  const root = path.resolve(String(gameDir || ''));
  const result = {
    ok: true,
    gameDir: root,
    keepDays: cfg.keepDays,
    categories: [],
    totalBytes: 0,
    cleanableBytes: 0,
    totalFiles: 0,
    cleanableFiles: 0,
  };
  if (!gameDir || !fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    result.ok = false;
    result.error = '游戏目录不存在';
    return result;
  }
  const now = Date.now();
  for (const cat of CATEGORIES) {
    const files = collect(root, cat, now, cfg.keepDays);
    const bytes = files.reduce((n, f) => n + f.size, 0);
    const cleanable = files.filter((f) => !f.recent);
    const item = {
      id: cat.id,
      label: cat.label,
      desc: cat.desc,
      keepRecent: !!cat.keepRecent,
      files,
      count: files.length,
      bytes,
      cleanableCount: cleanable.length,
      cleanableBytes: cleanable.reduce((n, f) => n + f.size, 0),
    };
    result.categories.push(item);
    result.totalBytes += bytes;
    result.totalFiles += files.length;
    result.cleanableBytes += item.cleanableBytes;
    result.cleanableFiles += item.cleanableCount;
  }
  return result;
}

function clean(gameDir, config, selected) {
  const cfg = normalizeConfig(config);
  const root = path.resolve(String(gameDir || ''));
  const chosen = Array.isArray(selected) && selected.length
    ? new Set(selected.filter((id) => !!categoryById(id)))
    : new Set(CATEGORIES.map((c) => c.id));
  const result = {
    ok: true,
    gameDir: root,
    keepDays: cfg.keepDays,
    removed: [],
    failed: [],
    freedBytes: 0,
    freedFiles: 0,
  };
  if (!gameDir || !fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    result.ok = false;
    result.error = '游戏目录不存在';
    return result;
  }
  const now = Date.now();
  for (const cat of CATEGORIES) {
    if (!chosen.has(cat.id)) continue;
    for (const f of collect(root, cat, now, cfg.keepDays)) {
      if (f.recent) continue;
      const full = path.resolve(f.path);
      if (!isInside(root, full) || !cat.rule(path.basename(full))) {
        result.failed.push({ rel: f.rel, reason: '安全校验未通过' });
        continue;
      }
      try {
        fs.unlinkSync(full);
        result.removed.push(f.rel);
        result.freedBytes += f.size;
        result.freedFiles += 1;
      } catch (e) {
        result.failed.push({ rel: f.rel, reason: String(e && e.message || e) });
      }
    }
  }
  result.ok = result.failed.length === 0;
  return result;
}

function catalog() {
  return CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    desc: c.desc,
    keepRecent: !!c.keepRecent,
  }));
}

function formatBytes(n) {
  const v = Number(n) || 0;
  if (v < 1024) return v + ' B';
  if (v < 1024 * 1024) return (v / 1024).toFixed(1) + ' KB';
  if (v < 1024 * 1024 * 1024) return (v / 1024 / 1024).toFixed(1) + ' MB';
  return (v / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}

module.exports = {
  CATEGORIES,
  DEFAULT_CONFIG,
  clampKeepDays,
  normalizeConfig,
  isInside,
  categoryById,
  scan,
  clean,
  catalog,
  formatBytes,
};
