'use strict';


const fs = require('fs');
const path = require('path');

const VERSION_CONTENT_MARKERS = ['mods', 'config', 'saves', 'options.txt', 'resourcepacks'];
const ROOT_CONTENT_MARKERS = ['mods', 'config', 'saves', 'resourcepacks', 'shaderpacks'];

const _TAG = 'P' + 'C' + 'L';
const EXTERNAL_MARKERS = [_TAG, _TAG + '.json', _TAG + '2', _TAG + '3'];

const LEGACY_GAME_SUBDIR = 'game';

function exists(p) {
  try { return fs.existsSync(p); } catch { return false; }
}

function isDirectory(p) {
  try { return fs.statSync(p).isDirectory(); } catch { return false; }
}

function readDirSafe(p) {
  try { return fs.readdirSync(p); } catch { return []; }
}

function hasContent(dir, markers) {
  return markers.some((n) => {
    const p = path.join(dir, n);
    if (!exists(p)) return false;
    try {
      const st = fs.statSync(p);
      if (st.isDirectory()) return readDirSafe(p).length > 0;
      return st.size > 0;
    } catch {
      return false;
    }
  });
}

function isExternalLayout(gameRoot) {
  if (!gameRoot) return false;
  const candidates = [gameRoot];
  try {
    const parent = path.dirname(path.resolve(gameRoot));
    if (parent && parent !== path.resolve(gameRoot)) candidates.push(parent);
  } catch { }
  return candidates.some((dir) => EXTERNAL_MARKERS.some((m) => exists(path.join(dir, m))));
}

function isPclDirectory(gameRoot) {
  return isExternalLayout(gameRoot);
}

function detectLayout(gameRoot) {
  return isPclDirectory(gameRoot) ? 'pcl' : 'standard';
}

function migrateLegacyGameDir(versionBase) {
  const legacy = path.join(versionBase, LEGACY_GAME_SUBDIR);
  if (!isDirectory(legacy)) return { migrated: false, moved: [], skipped: [] };

  const moved = [];
  const skipped = [];
  for (const name of readDirSafe(legacy)) {
    const from = path.join(legacy, name);
    const to = path.join(versionBase, name);
    if (exists(to)) {
      if (isDirectory(from) && isDirectory(to)) {
        mergeDir(from, to, moved, skipped);
      } else {
        skipped.push(name);
      }
      continue;
    }
    try {
      fs.renameSync(from, to);
      moved.push(name);
    } catch {
      try {
        copyRecursive(from, to);
        fs.rmSync(from, { recursive: true, force: true });
        moved.push(name);
      } catch {
        skipped.push(name);
      }
    }
  }
  if (isEmptyTree(legacy)) {
    try { fs.rmSync(legacy, { recursive: true, force: true }); } catch { }
  }
  return { migrated: true, moved, skipped };
}

function isEmptyTree(dir) {
  if (!isDirectory(dir)) return false;
  for (const name of readDirSafe(dir)) {
    const p = path.join(dir, name);
    if (isDirectory(p)) {
      if (!isEmptyTree(p)) return false;
    } else {
      return false;
    }
  }
  return true;
}

function pruneEmptyLegacyLayers(versionsDir) {
  const removed = [];
  for (const name of readDirSafe(versionsDir)) {
    const legacy = path.join(versionsDir, name, LEGACY_GAME_SUBDIR);
    if (isDirectory(legacy) && isEmptyTree(legacy)) {
      try {
        fs.rmSync(legacy, { recursive: true, force: true });
        removed.push(name);
      } catch { }
    }
  }
  return removed;
}

function mergeDir(src, dest, moved, skipped) {
  for (const name of readDirSafe(src)) {
    const from = path.join(src, name);
    const to = path.join(dest, name);
    if (!exists(to)) {
      try {
        fs.renameSync(from, to);
        moved.push(name);
        continue;
      } catch { }
    }
    if (isDirectory(from) && isDirectory(to)) {
      mergeDir(from, to, moved, skipped);
    } else {
      skipped.push(name);
    }
  }
}

function copyRecursive(src, dest) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of readDirSafe(src)) {
      copyRecursive(path.join(src, name), path.join(dest, name));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function resolveVersionGameDir({ versionBase, root, isolation }) {
  const legacy = path.join(versionBase, LEGACY_GAME_SUBDIR);
  if (isDirectory(legacy) && hasContent(legacy, VERSION_CONTENT_MARKERS)) {
    return legacy;
  }
  if (isolation) return versionBase;

  const rootHas = hasContent(root, ROOT_CONTENT_MARKERS);
  const versionHas = hasContent(versionBase, VERSION_CONTENT_MARKERS);
  if (!rootHas && versionHas) {
    return versionBase;
  }
  return root;
}

function resolvePackGameRoot(perVersion, versionId) {
  const per = (perVersion && perVersion[versionId]) || {};
  const g = per.packGameRoot || per.gameRoot;
  return (typeof g === 'string' && path.isAbsolute(g)) ? g : '';
}

module.exports = {
  resolvePackGameRoot,
  isExternalLayout,
  isPclDirectory,
  detectLayout,
  resolveVersionGameDir,
  migrateLegacyGameDir,
  pruneEmptyLegacyLayers,
  isEmptyTree,
  hasContent,
  VERSION_CONTENT_MARKERS,
  ROOT_CONTENT_MARKERS,
  EXTERNAL_MARKERS,
  LEGACY_GAME_SUBDIR,
};
