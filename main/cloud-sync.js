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
      let local = loadLocal(launcherDir);
      const built = buildProfile(settings, instances, launcherDir);
      if (opt.prefs !== false) built.prefs = local.prefs && Object.keys(local.prefs).length ? Object.assign({}, local.prefs, built.prefs) : built.prefs;
      local = built;
      let remote = null;
      let remoteUpdated = 0;
      try {
        const got = await download(token);
        if (got && got.profile && validateProfile(got.profile)) {
          remote = got.profile;
          remoteUpdated = Number(got.updatedAt || 0);
        }
      } catch (e) {
        if (e.kind === 'unauthorized') throw e;
        remote = null;
      }
      let chosen = local;
      let conflict = false;
      if (remote && hasConflict(remote, local)) {
        conflict = true;
        const mode = opt.resolve || 'merge';
        chosen = mergeProfiles(remote, local, mode);
      } else if (remote && remoteUpdated > Number(local.updatedAt || 0)) {
        chosen = mergeProfiles(remote, local, 'merge');
      }
      chosen.updatedAt = Date.now();
      chosen.schema = SCHEMA;
      if (opt.upload !== false) await upload(token, chosen);
      saveLocal(launcherDir, chosen);
      if (opt.apply !== false && typeof applyProfile === 'function') {
        applyProfile(chosen);
      }
      log(launcherDir, 'sync ok conflict=' + conflict + ' mods=' +
        Object.keys(chosen.mods || {}).length);
      return { ok: true, conflict, updatedAt: chosen.updatedAt,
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
    validateProfile, mergeProfiles, hasConflict, missingMods, client };
}

module.exports = {
  SCHEMA, PREFS_WHITELIST, SENSITIVE_KEYS,
  profilePath, logPath, log, loadLocal, saveLocal, buildProfile,
  validateProfile, mergeProfiles, hasConflict, missingMods, makeSync
};
