'use strict';


const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const ALWAYS_PROVIDED = new Set(['minecraft', 'java']);

const META_RELS = [
  { file: 'fabric.mod.json', kind: 'fabric' },
  { file: 'quilt.mod.json', kind: 'quilt' },
  { file: 'META-INF/mods.toml', kind: 'forge' },
  { file: 'META-INF/neoforge.mods.toml', kind: 'forge' },
  { file: 'mcmod.info', kind: 'mcmod' },
];

async function isOnlineQuick() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const res = await fetch('https://mod.mcimirror.top/', { method: 'HEAD', signal: ctrl.signal });
    clearTimeout(timer);
    return res.ok || res.status < 500;
  } catch {
    clearTimeout(timer);
    return false;
  }
}

function collectJars(modsDir) {
  const out = [];
  let entries;
  try { entries = fs.readdirSync(modsDir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.isFile() && /\.jar$/i.test(e.name)) out.push(path.join(modsDir, e.name));
  }
  return out;
}

function openZip(src) {
  try { return new AdmZip(src); } catch { return null; }
}

function readMeta(src) {
  const zip = openZip(src);
  if (!zip) return null;
  for (const rel of META_RELS) {
    const entry = zip.getEntry(rel.file);
    if (!entry) continue;
    let text;
    try { text = entry.getData().toString('utf8'); } catch { continue; }
    try {
      let info = null;
      if (rel.kind === 'fabric') info = parseFabric(text);
      else if (rel.kind === 'quilt') info = parseQuilt(text);
      else if (rel.kind === 'forge') info = parseForgeToml(text);
      else if (rel.kind === 'mcmod') info = parseMcmodInfo(text);
      if (info) { info.kind = rel.kind; return info; }
    } catch {  }
  }
  return null;
}

function parseJar(jarPath) {
  const info = readMeta(jarPath);
  if (!info) return null;
  const zip = openZip(jarPath);
  if (zip) {
    const nested = [];
    for (const entry of zip.getEntries()) {
      if (!/^META-INF\/jars\/.*\.jar$/i.test(entry.entryName)) continue;
      let sub = null;
      try { sub = readMeta(entry.getData()); } catch {  }
      if (sub) nested.push(sub);
    }
    if (nested.length) info.nested = nested;
  }
  return info;
}

function parseFabric(text) {
  const j = JSON.parse(text);
  const id = j.id || j.modid || '';
  if (!id) return null;
  const depends = collectRanges(j.depends).map(([modId, range]) => ({ modId, range, required: true }));
  const provides = Array.isArray(j.provides) ? j.provides.map((x) => String(x || '').trim()).filter(Boolean) : [];
  return { modId: id, provides, name: j.name || id, depends };
}

function parseQuilt(text) {
  const j = JSON.parse(text);
  const loader = j.quilt_loader || {};
  const id = loader.id || '';
  if (!id) return null;
  const depends = collectQuiltDepends(loader.depends);
  const provides = Array.isArray(loader.provides) ? loader.provides.map((x) => String(x || '').trim()).filter(Boolean) : [];
  return { modId: id, provides, name: loader.metadata && loader.metadata.name || id, depends };
}

function collectQuiltDepends(value) {
  const out = [];
  if (!Array.isArray(value)) return out;
  for (const entry of value) {
    if (Array.isArray(entry)) {
      const group = [];
      for (const alt of entry) group.push(...collectQuiltDepends([alt]));
      const ids = group.map((d) => d.modId);
      const anyOf = ids.length > 1 ? ids : null;
      for (const d of group) d.anyOf = anyOf;
      out.push(...group);
      continue;
    }
    if (!entry || typeof entry !== 'object') continue;
    const modId = String(entry.id || entry.modId || '').trim();
    if (!modId) continue;
    const v = entry.versions;
    const range = typeof v === 'string' ? v : (v && (v.versionRange || v.versions)) || '*';
    out.push({ modId, range: String(range), required: true, anyOf: null });
  }
  return out;
}

function parseForgeToml(text) {
  const { mods, deps } = parseModsToml(text);
  if (!mods.length) return null;
  const depends = [];
  for (const d of deps) {
    if (!d.modId) continue;
    const type = String(d.type || '').toLowerCase();
    const mandatory = d.mandatory !== false && d.mandatory !== 'false';
    const side = String(d.side || 'BOTH').toLowerCase();
    const required = mandatory && type !== 'optional' && type !== 'incompatible' && side !== 'server';
    depends.push({ modId: d.modId, range: d.versionRange || '', required, side, ownerId: d.ownerId || '' });
  }
  const provides = mods.map((m) => String(m.modId || '').trim()).filter(Boolean);
  if (!provides.length) return null;
  const primary = mods[0];
  return {
    modId: primary.modId || '',
    provides: [...new Set(provides)],
    name: primary.displayName || primary.modId || '',
    depends,
  };
}

function parseMcmodInfo(text) {
  let arr;
  try { arr = JSON.parse(text); } catch { return null; }
  const list = Array.isArray(arr) ? arr : [arr];
  const provides = list.map((m) => m && String(m.modid || '').trim()).filter(Boolean);
  if (!provides.length) return null;
  const depends = [];
  for (const m of list) {
    const raw = m.dependencies || [];
    for (const d of (Array.isArray(raw) ? raw : [raw])) {
      const modId = typeof d === 'string' ? d : (d.modid || d.id || '');
      if (modId && modId !== 'required-after') depends.push({ modId, range: '', required: true });
    }
  }
  const primary = list[0];
  return { modId: primary.modid, provides: [...new Set(provides)], name: primary.name || primary.modid, depends };
}

function collectRanges(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
  return Object.entries(obj).map(([k, v]) => [k, typeof v === 'string' ? v : (v && (v.versions || v.versionRange)) || '*']);
}

function parseModsToml(text) {
  const mods = [];
  const deps = [];
  let cur = null;
  let curPath = '';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim();
    if (!line) continue;
    const arrM = /^\[\[(.+)\]\]$/.exec(line);
    const tblM = /^\[(.+)\]$/.exec(line);
    if (arrM || tblM) {
      curPath = (arrM ? arrM[1] : tblM[1]).trim();
      cur = {};
      if (curPath === 'mods') mods.push(cur);
      const depM = /^dependencies\.(.+)$/.exec(curPath);
      if (depM) { cur.ownerId = depM[1]; deps.push(cur); }
      continue;
    }
    const kv = /^([A-Za-z0-9_.\-]+)\s*=\s*(.+)$/.exec(line);
    if (kv && cur) cur[kv[1]] = tomlValue(kv[2]);
  }
  return { mods, deps };
}

function tomlValue(v) {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

function scanMissingDeps(modsDir) {
  const jars = collectJars(modsDir);
  const present = new Set(ALWAYS_PROVIDED);
  const parsed = [];
  for (const jar of jars) {
    let info = null;
    try { info = parseJar(jar); } catch {  }
    if (!info) continue;
    for (const part of [info, ...(Array.isArray(info.nested) ? info.nested : [])]) {
      if (!part || !part.modId) continue;
      present.add(part.modId);
      for (const id of part.provides || []) if (id) present.add(id);
      parsed.push(part);
    }
  }

  for (const info of parsed) {
    if (info.kind === 'fabric' || info.kind === 'quilt') { present.add('fabricloader'); present.add('mixin'); }
    if (info.kind === 'quilt') present.add('quilt_loader');
    if (info.kind === 'forge' || info.kind === 'mcmod') {
      present.add('forge'); present.add('fml'); present.add('fmlcore'); present.add('fmlloader'); present.add('mcp');
    }
  }

  const ecosystemOf = (info) => {
    if (info.kind === 'fabric' || info.kind === 'quilt') return 'fabric';
    if (info.kind === 'forge' || info.kind === 'mcmod') return 'forge';
    if (/quilt|fabric/i.test(info.modId)) return 'fabric';
    if (/forge|neoforge/i.test(info.modId)) return 'forge';
    return '';
  };
  const FORGE_ONLY = /^(forge|neoforge|minecraftforge|fml|fmlcore|fmlloader)$/i;
  const FABRIC_ONLY = /^(fabricloader|quilt_loader)$/i;
  const crossEco = (depId, eco) => {
    if (!eco) return false;
    if (eco === 'fabric' && FORGE_ONLY.test(depId)) return true;
    if (eco === 'forge' && FABRIC_ONLY.test(depId)) return true;
    return false;
  };

  const missingMap = new Map();
  for (const info of parsed) {
    const eco = ecosystemOf(info);
    for (const dep of info.depends || []) {
      if (!dep.required) continue;
      const depId = String(dep.modId || '').trim();
      if (!depId || present.has(depId)) continue;
      if (dep.anyOf && dep.anyOf.some((x) => present.has(x))) continue;
      if (crossEco(depId, eco)) continue;
      if (!missingMap.has(depId)) missingMap.set(depId, { modId: depId, range: dep.range || '', requiredBy: [] });
      missingMap.get(depId).requiredBy.push({ modId: info.modId, name: info.name || info.modId, ownerId: dep.ownerId || '' });
    }
  }
  return { modCount: parsed.length, missing: [...missingMap.values()] };
}

async function checkLaunchDeps(modsDir, opts = {}) {
  const onLog = typeof opts.onLog === 'function' ? opts.onLog : () => {};
  const result = { checked: false, skipped: false, reason: '', modCount: 0, missing: [] };

  const jars = collectJars(modsDir);
  if (!jars.length) {
    result.checked = true;
    result.reason = '未发现已安装模组，跳过';
    onLog('[前置检测] 未发现已安装模组，跳过前置依赖检查');
    return result;
  }

  const scan = scanMissingDeps(modsDir);
  result.checked = true;
  result.modCount = scan.modCount;
  result.missing = scan.missing;

  onLog(`[前置检测] 已检查 ${scan.modCount} 个模组的前置依赖`);
  if (scan.missing.length) {
    for (const m of scan.missing) {
      const by = [...new Set(m.requiredBy.map((r) => r.name))].join('、');
      onLog(`[前置检测] ⚠ 缺失必需前置：${m.modId}${m.range ? ` (版本 ${m.range})` : ''}（被 ${by} 需要）`);
    }
    onLog(`[前置检测] 共发现 ${scan.missing.length} 个缺失的前置，建议到「下载」页补齐后再启动`);
  } else {
    onLog('[前置检测] 未发现缺失的必需前置依赖');
  }
  return result;
}

module.exports = { checkLaunchDeps, scanMissingDeps, isOnlineQuick, parseJar, collectJars };
