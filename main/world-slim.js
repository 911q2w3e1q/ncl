'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const anvil = require('./anvil');
const nbt = require('./nbt-editor');
const T = nbt.T;

const findEntry = (node, key) => (node && node.t === T.COMPOUND ? (node.v || []).find((x) => x.k === key) : null);
const findChild = (node, key) => {
  const e = findEntry(node, key);
  return e && e.n && e.n.t === T.COMPOUND ? e.n : null;
};
const intOf = (node, key) => {
  const e = findEntry(node, key);
  return e && e.n && (e.n.t === T.INT || e.n.t === T.LONG) ? Number(e.n.v) : null;
};

function inhabitedInfo(doc) {
  const root = doc && doc.root;
  if (!root || root.t !== T.COMPOUND) return { value: 0, known: false };
  const pick = (node) => findEntry(node, 'InhabitedTime');
  let e = pick(root);
  if (!e) {
    const level = findChild(root, 'Level');
    if (level) e = pick(level);
  }
  if (!e || !e.n || (e.n.t !== T.LONG && e.n.t !== T.INT)) return { value: 0, known: false };
  const n = Number(e.n.v);
  return Number.isFinite(n) ? { value: n, known: true } : { value: 0, known: false };
}

function inhabitedOf(doc) { return inhabitedInfo(doc).value; }

function chunkPos(doc) {
  const root = doc && doc.root;
  const level = findChild(root, 'Level');
  const x = intOf(root, 'xPos');
  const z = intOf(root, 'zPos');
  return {
    x: x === null && level ? (intOf(level, 'xPos') ?? 0) : (x ?? 0),
    z: z === null && level ? (intOf(level, 'zPos') ?? 0) : (z ?? 0),
  };
}

function parseNbtBytes(raw) {
  const plain = nbt.isGzip(raw) ? zlib.gunzipSync(raw) : raw;
  return nbt.parseDoc(plain);
}

function collectForceCoords(node, out, depth) {
  if (!node || depth > 12) return;
  if (node.t === T.COMPOUND) {
    for (const e of node.v || []) {
      if (/forc/i.test(e.k) && e.n && e.n.t === T.LIST) collectForceCoords(e.n, out, depth + 1);
      else if (e.n && (e.n.t === T.COMPOUND || e.n.t === T.LIST)) collectForceCoords(e.n, out, depth + 1);
    }
  } else if (node.t === T.LIST) {
    for (const c of node.v || []) {
      if (c && c.t === T.INT_ARRAY && c.v.length >= 2) {
        const x = Number(c.v[0]), z = Number(c.v[1]);
        if (Number.isInteger(x) && Number.isInteger(z)) out.push({ x, z });
      } else if (c && c.t === T.COMPOUND) {
        const x = intOf(c, 'x'), z = intOf(c, 'z');
        if (x !== null && z !== null && Number.isInteger(x) && Number.isInteger(z)) out.push({ x, z });
      } else if (c && (c.t === T.COMPOUND || c.t === T.LIST)) collectForceCoords(c, out, depth + 1);
    }
  }
}

function readWorldMeta(worldDir, opts, deps) {
  const meta = { spawn: null, force: [], known: false, warnings: [] };
  if (opts && opts.worldMeta) return Object.assign(meta, opts.worldMeta);
  const readBytes = (deps && deps.readBytes) || ((f) => fs.readFileSync(f));
  let doc;
  try {
    const raw = readBytes(path.join(worldDir, 'level.dat'));
    doc = parseNbtBytes(raw);
  } catch (e) {
    meta.warnings.push('无法读取 level.dat，出生点与强制加载保护降级为保守策略');
    return meta;
  }
  const root = doc && doc.root;
  if (!root || root.t !== T.COMPOUND) {
    meta.warnings.push('level.dat 根节点异常，出生点保护降级为保守策略');
    return meta;
  }
  const data = findChild(root, 'Data') || root;
  const sx = intOf(data, 'SpawnX'), sz = intOf(data, 'SpawnZ');
  if (sx !== null && sz !== null && Number.isFinite(sx) && Number.isFinite(sz)) {
    meta.spawn = { x: Math.floor(sx / 16), z: Math.floor(sz / 16) };
    meta.known = true;
  } else {
    meta.warnings.push('level.dat 未找到有效出生点，出生点保护降级为保守策略');
  }
  const forces = findEntry(data, 'Forces');
  if (forces && forces.n && forces.n.t === T.LIST) collectForceCoords(forces.n, meta.force, 0);
  for (const name of ['forcedchunks.dat', 'forcechunks.dat', 'forcedchunks.nbt']) {
    try {
      const raw = readBytes(path.join(worldDir, 'data', name));
      const extra = parseNbtBytes(raw);
      const before = meta.force.length;
      collectForceCoords(extra && extra.root, meta.force, 0);
      if (meta.force.length > before) break;
    } catch (_) {}
  }
  return meta;
}

function scanRegionDir(worldDir, relDir, opts, deps) {
  const readBytes = (deps && deps.readBytes) || ((f) => fs.readFileSync(f));
  const threshold = (opts && Number(opts.threshold)) || 0; 
  const protectRadius = (opts && Number(opts.protectRadius)) || 2; 
  const protectSet = (opts && opts.protectChunks) || []; 
  const spawnCx = opts && Number.isFinite(opts.spawnCx) ? opts.spawnCx : 0;
  const spawnCz = opts && Number.isFinite(opts.spawnCz) ? opts.spawnCz : 0;
  const listRegion = (deps && deps.listRegionFiles) || anvil.listRegionFiles;
  const files = listRegion(worldDir, relDir);
  const out = { dir: relDir, files: [], totalChunks: 0, totalBytes: 0, deletableChunks: 0, deletableBytes: 0 };

  for (const f of files) {
    let buf;
    try { buf = readBytes(f.path); } catch (_) { continue; }
    let metas;
    try { metas = anvil.listChunks(buf, f.rx, f.rz); } catch (_) { continue; }
    const chunks = [];
    for (const m of metas) {
      let inhabited = 0, inhabitedKnown = false, parseOk = true;
      try {
        const doc = anvil.readChunk(buf, m);
        const info = inhabitedInfo(doc);
        inhabited = info.value;
        inhabitedKnown = info.known;
      } catch (_) { parseOk = false; }
      let keepReason = null;
      if (!parseOk) keepReason = '无法解析（保留）';
      else if (Math.abs(m.cx - spawnCx) <= protectRadius && Math.abs(m.cz - spawnCz) <= protectRadius) keepReason = '出生点保护区';
      else if (protectSet.some((p) => p.x === m.cx && p.z === m.cz)) keepReason = '强制加载区';
      else if (!inhabitedKnown) keepReason = '活跃时间未知（保留）';
      else if (inhabited > threshold) keepReason = '活跃区块';
      const bytes = m.sectors * anvil.SECTOR;
      const deletable = !keepReason && parseOk;
      chunks.push({ index: m.index, cx: m.cx, cz: m.cz, inhabited, sectors: m.sectors, bytes, deletable, keepReason });
      out.totalChunks++;
      out.totalBytes += bytes;
      if (deletable) { out.deletableChunks++; out.deletableBytes += bytes; }
    }
    out.files.push({ name: f.name, path: f.path, rx: f.rx, rz: f.rz, chunks });
  }
  return out;
}

function buildSlimPlan(worldDir, opts, deps) {
  const dirs = ['region', 'entities', 'poi'];
  const meta = readWorldMeta(worldDir, opts, deps);
  const protectChunks = [];
  if (opts && Array.isArray(opts.protectChunks)) for (const p of opts.protectChunks) protectChunks.push(p);
  for (const c of meta.force) protectChunks.push(c);
  const scanOpts = Object.assign({}, opts || {}, {
    protectChunks,
    spawnCx: meta.spawn ? meta.spawn.x : 0,
    spawnCz: meta.spawn ? meta.spawn.z : 0,
  });
  const primary = scanRegionDir(worldDir, 'region', scanOpts, deps);
  const delMap = new Map(); 
  for (const f of primary.files) {
    const idx = f.chunks.filter((c) => c.deletable).map((c) => c.index);
    if (!idx.length) continue;
    delMap.set('region|' + f.name, new Set(idx));
  }
  for (const dir of dirs) {
    if (dir === 'region') continue;
    for (const key of Array.from(delMap.keys())) {
      const file = key.split('|')[1];
      delMap.set(dir + '|' + file, new Set(delMap.get('region|' + file)));
    }
  }
  const plan = [];
  let deleteCount = 0, freeBytes = 0;
  for (const [key, indexes] of delMap) {
    const [dir, file] = key.split('|');
    let bytes = 0;
    const pf = primary.files.find((f) => f.name === file);
    if (pf) for (const c of pf.chunks) if (indexes.has(c.index)) bytes += c.bytes;
    plan.push({ dir, file, indexes: Array.from(indexes) });
    if (dir === 'region') { deleteCount += indexes.size; freeBytes += bytes; }
  }
  return { ok: true, plan, deleteCount, freeBytes, warnings: meta.warnings, spawn: meta.spawn, primary: { totalChunks: primary.totalChunks, totalBytes: primary.totalBytes } };
}

function humanSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
  return (n / 1073741824).toFixed(2) + ' GB';
}

module.exports = {
  inhabitedOf, inhabitedInfo, chunkPos, scanRegionDir, buildSlimPlan, readWorldMeta, humanSize,
};
