'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloud = require('./cloud-client');

const SCHEMA = 1;
const PREFS_WHITELIST = [
  'accent', 'backgroundName', 'memory', 'width', 'height',
  'fullscreen', 'jvmArgs', 'isolation', 'mirror',
  'autoInstallPrereq', 'versionDisplayNames'
];
const SENSITIVE_KEYS = ['apiKey', 'dl', 'gameRoot', 'gameRootPrev', 'password', 'token', 'accessToken'];

function profilePath(launcherDir) {
  return path.join(launcherDir, 'cloud-profile.json');
}

function logPath(launcherDir) {
  return path.join(launcherDir, 'cloud-sync.log');
}

function log(launcherDir, msg) {
  try {
    fs.mkdirSync(launcherDir, { recursive: true });
    fs.appendFileSync(logPath(launcherDir),
      '[' + new Date().toISOString() + '] ' + msg + '\n');
  } catch (e) { }
}

function loadLocal(launcherDir) {
  try {
    const d = JSON.parse(fs.readFileSync(profilePath(launcherDir), 'utf8'));
    if (!d.deviceId) d.deviceId = crypto.randomUUID();
    if (!d.schema) d.schema = SCHEMA;
    return d;
  } catch (e) {
    return { schema: SCHEMA, deviceId: crypto.randomUUID(), updatedAt: 0,
      prefs: {}, versions: { current: '', list: [] }, mods: {} };
  }
}

function saveLocal(launcherDir, p) {
  fs.mkdirSync(launcherDir, { recursive: true });
  const tmp = profilePath(launcherDir) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(p));
  fs.renameSync(tmp, profilePath(launcherDir));
}

function clean(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const out = {};
    for (const k of Object.keys(value)) {
      if (SENSITIVE_KEYS.indexOf(k) >= 0) continue;
      out[k] = clean(value[k]);
    }
    return out;
  }
  if (Array.isArray(value)) return value.map(clean);
  return value;
}

function buildProfile(settings, instances, launcherDir) {
  const local = loadLocal(launcherDir);
  const g = (settings && settings.global) || {};
  const prefs = {};
  for (const k of PREFS_WHITELIST) {
    if (Object.prototype.hasOwnProperty.call(g, k)) prefs[k] = clean(g[k]);
  }
  const list = [];
  const srcList = (instances && instances.list) || [];
  for (const it of srcList) {
    list.push({
      id: String(it.id || ''),
      name: String(it.name || ''),
      versionId: String(it.versionId || ''),
      gameRootRef: String(it.gameRootRef || it.id || '.')
    });
  }
  return {
    schema: SCHEMA,
    deviceId: local.deviceId,
    updatedAt: Date.now(),
    prefs,
    versions: {
      current: String((instances && instances.current) || ''),
      list
    },
    mods: clean(local.mods || {})
  };
}

function validateProfile(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return false;
  if (p.schema !== SCHEMA) return false;
  if (!p.prefs || typeof p.prefs !== 'object') return false;
  if (!p.versions || typeof p.versions !== 'object') return false;
  if (!p.mods || typeof p.mods !== 'object') return false;
  return true;
}

function mergeById(left, right, keyField) {
  const map = new Map();
  for (const item of (left || []).concat(right || [])) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item[keyField] || item.id || item.name || '');
    if (!key) continue;
    const prev = map.get(key);
    if (!prev) { map.set(key, item); continue; }
    const aTs = Number(prev.updatedAt || 0);
    const bTs = Number(item.updatedAt || 0);
    map.set(key, bTs > aTs ? item : prev);
  }
  return Array.from(map.values());
}

function mergeProfiles(remote, local, mode) {
  if (mode === 'cloud') return clean(remote);
  if (mode === 'local') return clean(local);
  const out = clean(remote);
  out.prefs = Object.assign({}, local.prefs || {}, remote.prefs || {});
  out.versions = out.versions || { current: '', list: [] };
  out.versions.list = mergeById(local.versions && local.versions.list,
    remote.versions && remote.versions.list, 'id');
  if (!out.versions.current && local.versions && local.versions.current) {
    out.versions.current = local.versions.current;
  }
  out.mods = out.mods || {};
  for (const inst of Object.keys(local.mods || {})) {
    out.mods[inst] = mergeById(local.mods[inst], out.mods[inst], 'modId');
  }
  return out;
}

function hasConflict(remote, local) {
  if (!remote || !local) return false;
  const rt = Number(remote.updatedAt || 0);
  const lt = Number(local.updatedAt || 0);
  return rt > lt && remote.deviceId !== local.deviceId;
}

function isRemoteNewer(remote, baseline) {
  if (!remote) return false;
  const rt = Number(remote.updatedAt || 0);
  const bt = Number(baseline && baseline.updatedAt || 0);
  const rd = String(remote.deviceId || '');
  const bd = String(baseline && baseline.deviceId || '');
  if (rd && bd && rd === bd) return false;
  return rt > bt;
}

function isLocalDirty(built, baseline) {
  if (!baseline) return true;
  const sig = (p) => JSON.stringify({
    prefs: (p && p.prefs) || {},
    mods: (p && p.mods) || {},
  });
  return sig(built) !== sig(baseline);
}

function missingMods(profile, installedByInstance) {
  const out = [];
  for (const inst of Object.keys(profile.mods || {})) {
    const installed = new Set((installedByInstance && installedByInstance[inst]) || []);
    for (const mod of profile.mods[inst] || []) {
      const key = String(mod.modId || '') + ':' + String(mod.versionId || '');
      if (!installed.has(key)) out.push(Object.assign({ instance: inst }, mod));
    }
  }
  return out;
}

function makeSync(configPath, launcherDir, getSettings, getInstances, applyProfile) {
  const cfg = cloud.readConfig(configPath);
  if (!cfg.url) throw new cloud.CloudError('云端地址未配置', 0, 'no_url');
  const parsed = cloud.parseUrl(cfg.url);
  const client = { base: parsed.base, sharecode: parsed.sharecode };
  let syncing = false;

  async function download(token) {
    return cloud.get(client, 'api/profile', token);
  }

  async function upload(token, profile) {
    return cloud.post(client, 'api/profile', { profile }, token);
  }

  async function syncNow(token, options) {
    if (syncing) return { ok: false, error: '正在同步', busy: true };
    syncing = true;
    const opt = options || {};
    try {
      const settings = getSettings();
      const instances = getInstances();
      const saved = loadLocal(launcherDir);
      const built = buildProfile(settings, instances, launcherDir);
      if (opt.prefs !== false && saved.prefs && Object.keys(saved.prefs).length) {
        built.prefs = Object.assign({}, saved.prefs, built.prefs);
      }
      if (saved.mods && Object.keys(saved.mods).length) built.mods = clean(saved.mods);
      let remote = null;
      try {
        const got = await download(token);
        if (got && got.profile && validateProfile(got.profile)) remote = got.profile;
      } catch (e) {
        if (e.kind === 'unauthorized') throw e;
        remote = null;
      }
      const remoteNewer = isRemoteNewer(remote, saved);
      const localDirty = isLocalDirty(built, saved);
      let chosen;
      let conflict = false;
      let action;
      if (!remote) {
        chosen = built;
        action = 'upload_local';
      } else if (remoteNewer && localDirty) {
        conflict = true;
        chosen = mergeProfiles(remote, built, opt.resolve || 'merge');
        action = 'merge_conflict';
      } else if (remoteNewer && !localDirty) {
        chosen = clean(remote);
        action = 'restore_remote';
      } else if (!remoteNewer && !localDirty) {
        chosen = clean(remote);
        action = 'noop';
      } else {
        chosen = built;
        action = 'upload_local';
      }
      if (action === 'upload_local' && remote) {
        const cv = chosen.versions || (chosen.versions = { current: '', list: [] });
        const rv = remote.versions || {};
        const cl = Array.isArray(cv.list) ? cv.list : [];
        const rl = Array.isArray(rv.list) ? rv.list : [];
        cv.list = mergeById(cl, rl, 'id');
        if (!cv.current && rv.current) cv.current = rv.current;
      }
      chosen.updatedAt = Date.now();
      chosen.schema = SCHEMA;
      chosen.deviceId = saved.deviceId || built.deviceId;
      if (opt.upload !== false) await upload(token, chosen);
      saveLocal(launcherDir, chosen);
      if (opt.apply !== false && typeof applyProfile === 'function') {
        applyProfile(chosen);
      }
      log(launcherDir, 'sync ok action=' + action + ' conflict=' + conflict +
        ' remoteNewer=' + remoteNewer + ' localDirty=' + localDirty +
        ' mods=' + Object.keys(chosen.mods || {}).length);
      return { ok: true, conflict, action, remoteNewer, localDirty,
        updatedAt: chosen.updatedAt,
        prefs: Object.keys(chosen.prefs || {}).length,
        versions: ((chosen.versions && chosen.versions.list) || []).length,
        mods: Object.keys(chosen.mods || {}).length };
    } catch (e) {
      log(launcherDir, 'sync fail ' + (e && e.kind) + ' ' + (e && e.message));
      if (e && e.kind === 'unauthorized') return { ok: false, error: '登录已过期，请重新登录', unauthorized: true };
      return { ok: false, error: e && e.message ? e.message : '同步失败' };
    } finally {
      syncing = false;
    }
  }

  return { syncNow, download, upload, loadLocal, saveLocal, buildProfile,
    validateProfile, mergeProfiles, hasConflict, isRemoteNewer, isLocalDirty,
    missingMods, client };
}

module.exports = {
  SCHEMA, PREFS_WHITELIST, SENSITIVE_KEYS,
  profilePath, logPath, log, loadLocal, saveLocal, buildProfile,
  validateProfile, mergeProfiles, hasConflict, isRemoteNewer, isLocalDirty,
  missingMods, makeSync
};
