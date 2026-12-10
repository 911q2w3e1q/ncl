'use strict';
const fs = require('fs');
const path = require('path');
const saves = require('./saves');

const DIFFICULTY = ['和平', '简单', '普通', '困难'];
const GAMETYPE = ['生存', '创造', '冒险', '旁观'];

function difficultyLabel(n) {
  const i = Number(n);
  return Number.isInteger(i) && i >= 0 && i < DIFFICULTY.length ? DIFFICULTY[i] : '未知';
}
function gameTypeLabel(n) {
  const i = Number(n);
  return Number.isInteger(i) && i >= 0 && i < GAMETYPE.length ? GAMETYPE[i] : '未知';
}
function formatPlayTime(ticks, unit) {
  const t = Number(ticks) || 0;
  if (t <= 0) return '0 分钟';
  const sec = unit === 'ms' ? Math.floor(t / 1000) : Math.floor(t / 20);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  if (h >= 24) return `${Math.floor(h / 24)} 天 ${h % 24} 小时`;
  if (h) return `${h} 小时 ${m} 分钟`;
  return `${m} 分钟`;
}

function extractSeed(d) {
  const wgs = d.WorldGenSettings || d.world_gen_settings;
  if (wgs && wgs.seed !== undefined) return String(wgs.seed);
  if (d.RandomSeed !== undefined) return String(d.RandomSeed);
  if (d.randomSeed !== undefined) return String(d.randomSeed);
  return '';
}

function summarizeNbt(d, base) {
  const o = {
    seed: extractSeed(d),
    difficulty: difficultyLabel(d.Difficulty),
    difficultyLocked: !!(d.DifficultyLocked === 1 || d.DifficultyLocked === true),
    gameType: gameTypeLabel(d.GameType),
    allowCommands: !!(d.allowCommands === 1 || d.allowCommands === true),
    hardcore: !!(d.hardcore === 1 || d.hardcore === true),
    playTicks: Number(d.Time || d.time || 0),
    dayTime: Number(d.DayTime || 0),
    lastPlayedNbt: Number(d.LastPlayed || 0),
    spawn: d.SpawnX !== undefined ? [Number(d.SpawnX), Number(d.SpawnY), Number(d.SpawnZ)] : null,
  };
  o.playTimeText = formatPlayTime(o.playTicks);
  o.dayCount = Math.floor(Number(d.Time || 0) / 24000);
  return { ...(base || {}), ...o };
}

function worldDetail(dir) {
  const base = saves.worldInfo(dir);
  const out = {
    ...base,
    seed: '', difficulty: '未知', difficultyLocked: false, gameType: '未知',
    allowCommands: false, playTicks: 0, playTimeText: '0 分钟', dayCount: 0,
    spawn: null, icon: '', backups: [],
  };
  const icon = path.join(dir, 'icon.png');
  if (fs.existsSync(icon)) {
    try { out.icon = 'data:image/png;base64,' + fs.readFileSync(icon).toString('base64'); } catch {}
  }
  if (base.hasLevelDat && !base.corrupted) {
    try {
      const nbt = saves.readGzipNbt(path.join(dir, 'level.dat'));
      if (nbt && nbt.data) {
        const dataRoot = (nbt.data.Data && typeof nbt.data.Data === 'object') ? nbt.data.Data : nbt.data;
        Object.assign(out, summarizeNbt(dataRoot, {}));
      }
    } catch {}
  }
  out.backups = listBackups(dir);
  return out;
}

function listWorldsDetail(gameDir) {
  let names = [];
  try { names = fs.readdirSync(path.join(gameDir, 'saves')); } catch { return []; }
  return names
    .filter((n) => { try { return fs.statSync(path.join(gameDir, 'saves', n)).isDirectory(); } catch { return false; } })
    .map((n) => worldDetail(path.join(gameDir, 'saves', n)))
    .sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
}

function backupRoot(gameDir) { return path.join(gameDir, 'backups', 'worlds'); }

function backupTag(d) {
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${p(d.getMilliseconds(), 3)}`;
}

function uniqueBackupName(root, base) {
  let name = base, i = 1;
  while (fs.existsSync(path.join(root, name))) name = `${base}-${i++}`;
  return name;
}

function listBackups(worldDir) {
  const gameDir = path.resolve(path.dirname(path.dirname(worldDir))); 
  const root = backupRoot(gameDir);
  const world = path.basename(worldDir);
  let names = [];
  try { names = fs.readdirSync(root); } catch { return []; }
  return names
    .filter((n) => n.startsWith(world + '@'))
    .map((n) => { try { const st = fs.statSync(path.join(root, n)); return { name: n, dir: path.join(root, n), size: 0, createdAt: st.mtimeMs }; } catch { return null; } })
    .filter(Boolean)
    .sort((a, b) => b.createdAt - a.createdAt);
}

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dest, e.name);
    if (e.isDirectory()) copyDirSync(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

function backupWorld(worldDir, gameDir) {
  const root = backupRoot(gameDir);
  const name = uniqueBackupName(root, path.basename(worldDir) + '@' + backupTag(new Date()));
  const dest = path.join(root, name);
  if (!fs.existsSync(worldDir)) throw new Error('世界目录不存在');
  copyDirSync(worldDir, dest);
  return { ok: true, name, dir: dest, createdAt: Date.now() };
}

function verifyCopy(src, dest) {
  const walk = (d, base) => {
    const out = [];
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name), rel = path.join(base, e.name);
      if (e.isDirectory()) out.push(...walk(full, rel));
      else if (e.isFile()) out.push({ rel, size: fs.statSync(full).size });
    }
    return out;
  };
  const a = walk(src, '').sort((x, y) => x.rel.localeCompare(y.rel));
  const b = walk(dest, '').sort((x, y) => x.rel.localeCompare(y.rel));
  if (!a.some((x) => x.rel === 'level.dat')) throw new Error('备份缺少 level.dat，拒绝恢复');
  if (a.length !== b.length) throw new Error('备份与恢复副本文件数量不一致');
  for (let i = 0; i < a.length; i++) {
    if (a[i].rel !== b[i].rel || a[i].size !== b[i].size) throw new Error('备份与恢复副本内容不一致');
  }
}

function restoreWorld(worldDir, gameDir, backupName) {
  if (!isSafeName(backupName)) throw new Error('备份名非法');
  const absWorld = path.resolve(worldDir);
  const world = path.basename(absWorld);
  if (!backupName.startsWith(world + '@')) throw new Error('备份不属于该世界');
  const src = path.join(backupRoot(gameDir), backupName);
  if (!fs.existsSync(src)) throw new Error('备份不存在');
  const pre = backupWorld(worldDir, gameDir);

  const parent = path.dirname(absWorld);
  const tag = process.pid + '-' + Date.now().toString(36);
  const staging = path.join(parent, '.' + world + '.ncl-restore-' + tag);
  const retired = path.join(parent, '.' + world + '.ncl-old-' + tag);
  let movedOld = false;
  try {
    copyDirSync(src, staging);
    verifyCopy(src, staging);
    if (fs.existsSync(absWorld)) {
      fs.renameSync(absWorld, retired);
      movedOld = true;
    }
    fs.renameSync(staging, absWorld);
    const oldToClean = movedOld ? retired : null;
    movedOld = false;
    if (oldToClean) fs.rmSync(oldToClean, { recursive: true, force: true });
    return { ok: true, restoredFrom: backupName, preRollbackBackup: pre.name };
  } catch (e) {
    try { fs.rmSync(staging, { recursive: true, force: true }); } catch (_) {}
    if (movedOld) {
      try { fs.renameSync(retired, absWorld); } catch (_) {}
    }
    throw e;
  }
}

function isSafeName(n) {
  return !!n && typeof n === 'string' && !n.includes('..') && !/[\\/]/.test(n) && !path.isAbsolute(n);
}

module.exports = {
  DIFFICULTY, GAMETYPE, difficultyLabel, gameTypeLabel, formatPlayTime,
  extractSeed, summarizeNbt, worldDetail, listWorldsDetail,
  backupRoot, backupTag, uniqueBackupName, listBackups, backupWorld, restoreWorld, isSafeName,
};
