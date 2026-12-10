'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const modUpdater = require('./mod-updater');

const OFF_SUFFIX = '.off';
const LEGACY_OFF_SUFFIX = '.disabled';
const MOD_FILE_RE = /\.jar(\.off|\.disabled)?$/i;

function stateOf(name) {
  if (typeof name !== 'string' || !name) return null;
  if (/[/\\]/.test(name) || name === '.' || name === '..') return null;
  if (!MOD_FILE_RE.test(name)) return null;
  const m = /\.(off|disabled)$/i.exec(name);
  const suffix = m ? m[1].toLowerCase() : '';
  return {
    enabled: !suffix,
    suffix,
    base: suffix ? name.slice(0, name.length - suffix.length - 1) : name,
  };
}

function enabledName(name) { const s = stateOf(name); return s ? s.base : null; }
function disabledName(name) { const s = stateOf(name); return s ? s.base + OFF_SUFFIX : null; }

function safeJoin(modsDir, name) {
  const s = stateOf(name);
  if (!s) throw new Error('非法的模组文件名：' + name);
  if (path.basename(name) !== name) throw new Error('非法的模组文件名：' + name);
  const root = path.resolve(modsDir);
  const p = path.resolve(path.join(root, name));
  if (path.dirname(p) !== root) throw new Error('路径越界：' + name);
  return path.join(root, name);
}

function sha1File(file) {
  return crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex');
}

function fmtSize(n) {
  const b = Number(n) || 0;
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
  return (b / 1024 / 1024).toFixed(1) + ' MB';
}

function findConflicts(mods) {
  const byId = new Map();
  for (const m of (mods || [])) {
    if (!m.enabled || !m.id) continue;
    const k = String(m.id).toLowerCase();
    if (!byId.has(k)) byId.set(k, []);
    byId.get(k).push(m.fileName);
  }
  return [...byId.entries()]
    .filter(([, files]) => files.length > 1)
    .map(([id, files]) => ({ id, files }));
}

function stripVersion(s) {
  return String(s || '').toLowerCase()
    .replace(/[-_\s]?(fabric|forge|neoforge|quilt)[-_\s]?/gi, '')
    .replace(/[-_\s]?v?\d+(?:\.\d+){1,4}(?:[-+._a-z0-9]*)?/gi, '')
    .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
}

function matchOldVersions(mods, newMeta, newFileName) {
  const id = String((newMeta && newMeta.id) || '').toLowerCase();
  const stem = stripVersion(String(newFileName || '').replace(MOD_FILE_RE, ''));
  const out = [];
  for (const m of (mods || [])) {
    if (!m.enabled || m.fileName === newFileName) continue;
    if (id && String(m.id || '').toLowerCase() === id) { out.push(m.fileName); continue; }
    if (!id && stem && stripVersion(String(m.fileName).replace(MOD_FILE_RE, '')) === stem) out.push(m.fileName);
  }
  return out;
}


function listMods(modsDir) {
  const missing = !fs.existsSync(modsDir);
  let names = [];
  if (!missing) { try { names = fs.readdirSync(modsDir); } catch { names = []; } }
  const mods = [];
  for (const n of names) {
    const s = stateOf(n);
    if (!s) continue;
    const abs = path.join(modsDir, n);
    let st;
    try { st = fs.statSync(abs); } catch { continue; }
    if (!st.isFile()) continue;
    let meta = {};
    try { meta = modUpdater.readModMeta(abs); } catch {  }
    mods.push({
      fileName: n,
      name: meta.name || n.replace(MOD_FILE_RE, ''),
      id: meta.id || '',
      version: meta.version || '',
      loader: meta.loader || '',
      mcVersion: meta.mcVersion || '',
      sha1: meta.sha1 || '',
      size: st.size,
      sizeText: fmtSize(st.size),
      mtime: st.mtimeMs || 0,
      enabled: s.enabled,
      suffix: s.suffix,
      enabledName: s.base,
    });
  }
  mods.sort((a, b) => String(a.name).localeCompare(String(b.name)) || a.fileName.localeCompare(b.fileName));
  const enabled = mods.filter((m) => m.enabled).length;
  const loaders = {};
  for (const m of mods) { const k = m.loader || 'unknown'; loaders[k] = (loaders[k] || 0) + 1; }
  return {
    ok: true, modsDir, missing, mods,
    conflicts: findConflicts(mods),
    summary: {
      total: mods.length,
      enabled,
      disabled: mods.length - enabled,
      size: mods.reduce((n, m) => n + m.size, 0),
      sizeText: fmtSize(mods.reduce((n, m) => n + m.size, 0)),
      loaders,
    },
  };
}

function setEnabled(modsDir, fileName, enabled) {
  const src = safeJoin(modsDir, fileName);
  if (!fs.existsSync(src)) throw new Error('找不到模组文件：' + fileName);
  const s = stateOf(fileName);
  const targetName = enabled ? s.base : s.base + OFF_SUFFIX;
  if (targetName === fileName) return { ok: true, fileName, enabled: !!enabled };
  const dest = safeJoin(modsDir, targetName);
  if (fs.existsSync(dest)) throw new Error('目标文件已存在，无法切换状态：' + targetName);
  fs.renameSync(src, dest);
  return { ok: true, fileName: targetName, enabled: !!enabled };
}

function removeMod(modsDir, fileName) {
  const p = safeJoin(modsDir, fileName);
  if (!fs.existsSync(p)) throw new Error('找不到模组文件：' + fileName);
  fs.rmSync(p, { force: true });
  return { ok: true, fileName };
}

function batch(modsDir, fileNames, action) {
  const results = [];
  for (const n of (Array.isArray(fileNames) ? fileNames : [])) {
    try {
      let r;
      if (action === 'enable') r = setEnabled(modsDir, n, true);
      else if (action === 'disable') r = setEnabled(modsDir, n, false);
      else if (action === 'delete') r = removeMod(modsDir, n);
      else throw new Error('未知的批量操作：' + action);
      results.push({ fileName: n, ok: true, ...r });
    } catch (e) { results.push({ fileName: n, ok: false, error: e.message }); }
  }
  return { ok: results.every((r) => r.ok), results, done: results.filter((r) => r.ok).length };
}

function addMod(modsDir, srcFile, opts) {
  const o = opts || {};
  if (!srcFile || !fs.existsSync(srcFile)) throw new Error('找不到要导入的文件');
  const raw = path.basename(String(srcFile));
  if (!/\.jar$/i.test(raw)) throw new Error('只支持 .jar 模组文件');
  fs.mkdirSync(modsDir, { recursive: true });
  let destName = raw;
  if (fs.existsSync(path.join(modsDir, destName))) {
    if (o.overwrite) fs.rmSync(path.join(modsDir, destName), { force: true });
    else {
      const stem = raw.slice(0, -4);
      let i = 1;
      while (fs.existsSync(path.join(modsDir, stem + '-' + i + '.jar'))) i++;
      destName = stem + '-' + i + '.jar';
    }
  }
  const dest = safeJoin(modsDir, destName);
  fs.copyFileSync(srcFile, dest);
  const disabledOld = [];
  if (o.disableOld) {
    let meta = {};
    try { meta = modUpdater.readModMeta(dest); } catch { }
    const olds = matchOldVersions(listMods(modsDir).mods, meta, destName);
    for (const name of olds) {
      try { setEnabled(modsDir, name, false); disabledOld.push(name); } catch { }
    }
  }
  return { ok: true, fileName: destName, disabledOld };
}

async function updateDisableOld(modsDir, item, downloader) {
  const o = item || {};
  const oldName = o.fileName;
  const newName = o.fileNameNew || oldName;
  if (!stateOf(newName) || stateOf(newName).suffix) throw new Error('非法的新版本文件名');
  if (!o.downloadUrl) throw new Error('缺少下载地址');
  if (typeof downloader !== 'function') throw new Error('缺少下载器');
  fs.mkdirSync(modsDir, { recursive: true });
  const tmp = path.join(modsDir, '.ncl-up-' + process.pid + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.part');
  const disabled = [];
  let moved = false;
  try {
    await downloader(o.downloadUrl, tmp, o.sha1New);
    if (!fs.existsSync(tmp)) throw new Error('新版本下载失败');
    if (o.sha1New && sha1File(tmp).toLowerCase() !== String(o.sha1New).toLowerCase()) {
      throw new Error('新版本 SHA1 校验不通过，已放弃更新');
    }
    let meta = {};
    try { meta = modUpdater.readModMeta(tmp); } catch { }
    const list = listMods(modsDir).mods;
    const olds = new Set(matchOldVersions(list, meta, newName));
    if (oldName && stateOf(oldName) && oldName !== newName) olds.add(oldName);
    for (const name of olds) {
      const target = list.find((m) => m.fileName === name);
      if (!target || !target.enabled) continue;
      const r = setEnabled(modsDir, name, false);
      disabled.push({ from: name, to: r.fileName });
    }
    let destName = newName;
    if (fs.existsSync(path.join(modsDir, destName))) {
      const stem = newName.slice(0, -4);
      let i = 1;
      while (fs.existsSync(path.join(modsDir, stem + '-' + i + '.jar'))) i++;
      destName = stem + '-' + i + '.jar';
    }
    const dest = safeJoin(modsDir, destName);
    fs.renameSync(tmp, dest);
    moved = true;
    return { ok: true, fileName: destName, newVersion: o.newVersion || '', disabledOld: disabled };
  } catch (e) {
    try { if (fs.existsSync(tmp)) fs.rmSync(tmp, { force: true }); } catch { }
    if (!moved) {
      for (const d of disabled.reverse()) {
        try { if (fs.existsSync(path.join(modsDir, d.to))) setEnabled(modsDir, d.to, true); } catch { }
      }
    }
    return { ok: false, error: e.message, disabledOld: [] };
  }
}

function openFolder(modsDir) {
  fs.mkdirSync(modsDir, { recursive: true });
  return { ok: true, path: modsDir };
}

module.exports = {
  OFF_SUFFIX, LEGACY_OFF_SUFFIX, MOD_FILE_RE,
  stateOf, enabledName, disabledName, safeJoin, sha1File, fmtSize,
  findConflicts, stripVersion, matchOldVersions,
  listMods, setEnabled, removeMod, batch, addMod, updateDisableOld, openFolder,
};
