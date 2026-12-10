'use strict';


function extractLevelScalars(bytes) {
  const out = {};
  if (!bytes || bytes.length < 8) return out;
  try {
    const keys = ['LevelName', 'Time', 'LastPlayed', 'Difficulty', 'version', 'DataVersion', 'allowCommands', 'hardcore'];
    const buf = Buffer.from(bytes);
    for (const key of keys) {
      const kb = Buffer.from(key, 'utf8');
      let idx = -1;
      for (let i = 0; i <= buf.length - kb.length; i++) {
        let ok = true;
        for (let j = 0; j < kb.length; j++) { if (buf[i + j] !== kb[j]) { ok = false; break; } }
        if (ok && i + kb.length + 5 <= buf.length) { idx = i + kb.length; break; }
      }
      if (idx < 0) continue;
      const type = buf[idx];
      if (type === 0x08) { 
        const len = buf.readUInt16BE(idx + 1);
        if (len > 0 && len < 512 && idx + 3 + len <= buf.length) {
          out[key] = buf.slice(idx + 3, idx + 3 + len).toString('utf8');
        }
      } else if (type === 0x03) { 
        if (idx + 5 <= buf.length) out[key] = buf.readInt32BE(idx + 1);
      } else if (type === 0x01) { 
        out[key] = buf[idx + 1];
      } else if (type === 0x00) { 
        out[key] = null;
      }
    }
  } catch (_) {}
  return out;
}

function analyzeWorld(worldPath, deps) {
  const result = {
    path: worldPath, name: '', levelName: '',
    totalBytes: 0, fileCount: 0,
    regions: 0, regionBytes: 0,
    players: 0, playerBytes: 0,
    dimensions: [],
    suspicious: [],
    lastPlayed: null,
    dataVersion: null,
  };
  const entries = deps.listDir ? deps.listDir(worldPath) : [];
  const topDirs = new Set();
  for (const e of entries) {
    result.fileCount++;
    const size = e.size || 0;
    result.totalBytes += size;
    const lower = (e.name || '').toLowerCase();
    if (lower === 'level.dat' && !e.isDir) {
      try {
        const bytes = deps.readBytes(e.path || (worldPath + '/' + e.name));
        const sc = extractLevelScalars(bytes);
        result.levelName = sc.LevelName || '';
        result.name = result.levelName;
        result.lastPlayed = sc.LastPlayed || null;
        result.dataVersion = sc.DataVersion || sc.version || null;
      } catch (_) { result.suspicious.push({ name: 'level.dat', reason: '无法读取' }); }
    } else if (lower === 'playerdata' && e.isDir) {
      try {
        const p = deps.listDir(e.path || (worldPath + '/' + e.name));
        result.players = p.filter((x) => /\.dat$/i.test(x.name)).length;
        result.playerBytes = p.reduce((s, x) => s + (x.size || 0), 0);
      } catch (_) {}
    } else if (e.isDir && /^(region|entities)$/.test(lower)) {
      try {
        const p = deps.listDir(e.path || (worldPath + '/' + e.name));
        const mca = p.filter((x) => /\.mca$/i.test(x.name));
        result.regions += mca.length;
        result.regionBytes += mca.reduce((s, x) => s + (x.size || 0), 0);
        for (const m of mca) {
          if ((m.size || 0) === 0) result.suspicious.push({ name: `${lower}/${m.name}`, reason: '空的区块文件（0 字节）' });
        }
      } catch (_) {}
    } else if (e.isDir && /^dimensions?$/.test(lower)) {
      topDirs.add(lower);
      try {
        const dims = deps.listDir(e.path || (worldPath + '/' + e.name));
        for (const d of dims) if (d.isDir) result.dimensions.push(d.name);
      } catch (_) {}
    }
  }
  if (!result.name) result.name = worldPath.split(/[\\/]/).pop() || '';
  result.hasLevelDat = entries.some((e) => (e.name || '').toLowerCase() === 'level.dat');
  if (!result.hasLevelDat) result.suspicious.push({ name: 'level.dat', reason: '缺失（不是有效世界目录？）' });
  result.healthy = result.suspicious.length === 0;
  return result;
}

function analyzeAll(root, deps) {
  const worlds = deps.listWorlds ? deps.listWorlds(root) : [];
  const results = worlds.map((w) => analyzeWorld(w.path, deps));
  results.sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
  return {
    ok: true, root, count: results.length,
    worlds: results,
    totalBytes: results.reduce((s, w) => s + w.totalBytes, 0),
    totalRegions: results.reduce((s, w) => s + w.regions, 0),
    unhealthy: results.filter((w) => !w.healthy).length,
  };
}

function humanSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
  return (n / 1073741824).toFixed(2) + ' GB';
}

module.exports = { extractLevelScalars, analyzeWorld, analyzeAll, humanSize };
