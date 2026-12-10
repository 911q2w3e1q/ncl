
function includeMod(filename) {
  const f = String(filename || '');
  if (!/\.jar$/i.test(f)) return false;
  if (/\.disabled$/i.test(f)) return false;
  if (/^(~|\.)/.test(f)) return false;
  if (/\.bak$/i.test(f)) return false;
  return true;
}

function parseModFilename(filename) {
  const base = String(filename || '').replace(/\.jar$/i, '');
  const m = base.match(/^(.+?)-(\d+\.\d+[\w.\-+]*)$/);
  if (m) return { id: m[1], version: m[2] };
  return { id: base, version: '' };
}

function buildModList(filenames) {
  const seen = new Set();
  const list = [];
  for (const f of Array.isArray(filenames) ? filenames : []) {
    if (!includeMod(f)) continue;
    const meta = parseModFilename(f);
    const key = meta.id.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({ file: f, ...meta });
  }
  list.sort((a, b) => a.id.localeCompare(b.id, 'zh-CN'));
  return list;
}

function validate(input) {
  const o = input || {};
  const errors = [];
  if (!o.name || !String(o.name).trim()) errors.push('整合包名称不能为空');
  if (!o.mcVersion || !String(o.mcVersion).trim()) errors.push('MC 版本不能为空');
  if (o.version && !/^[\w.\-+]+$/.test(String(o.version))) errors.push('整合包版本含非法字符');
  if (o.loader && !['fabric', 'forge', 'neoforge', 'quilt', 'liteloader', 'optifine', ''].includes(String(o.loader))) {
    errors.push('不支持的加载器：' + o.loader);
  }
  return { ok: errors.length === 0, errors };
}

function buildNclManifest(input) {
  const o = input || {};
  const mods = buildModList(o.mods);
  return {
    format: 'nclpack',
    formatVersion: 1,
    name: String(o.name || '未命名整合包'),
    version: String(o.version || '1.0.0'),
    mcVersion: String(o.mcVersion || ''),
    loader: o.loader || null,
    loaderVersion: String(o.loaderVersion || ''),
    description: String(o.description || ''),
    author: String(o.author || ''),
    createdAt: new Date().toISOString(),
    mods,
    configFiles: (Array.isArray(o.configFiles) ? o.configFiles : []).filter((p) => typeof p === 'string'),
    counts: { mods: mods.length, configs: (o.configFiles || []).length },
  };
}

function buildCurseManifest(input) {
  const o = input || {};
  const mods = buildModList(o.mods);
  return {
    manifestType: 'minecraftModpack',
    manifestVersion: 1,
    name: String(o.name || '未命名整合包'),
    version: String(o.version || '1.0.0'),
    author: String(o.author || ''),
    minecraft: {
      version: String(o.mcVersion || ''),
      modLoaders: o.loader ? [{ id: `${o.loader}-${o.loaderVersion || 'unknown'}`, primary: true }] : [],
    },
    files: mods.map((m) => ({ projectID: m.projectID || 0, fileID: m.fileID || 0, required: true })),
    overrides: 'overrides',
    _comment: '由 NCL 导出；projectID/fileID 为 0 的条目需在 CurseForge 侧手动关联',
  };
}

function estimateSize(filesizes) {
  const m = filesizes && typeof filesizes === 'object' ? filesizes : {};
  let total = 0;
  for (const k of Object.keys(m)) if (includeMod(k)) total += Number(m[k]) || 0;
  return total;
}

function humanSize(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GB';
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
  return n + ' B';
}

module.exports = {
  includeMod,
  parseModFilename,
  buildModList,
  validate,
  buildNclManifest,
  buildCurseManifest,
  estimateSize,
  humanSize,
};
