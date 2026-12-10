'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ENC_PREFIX = 'enc:v1:';
const TOKEN_FIELDS = ['accessToken', 'refreshToken', 'clientToken'];

function normalizeAccount(a) {
  if (!a || typeof a !== 'object') return a;
  return {
    ...a,
    note: typeof a.note === 'string' ? a.note : '',
    group: typeof a.group === 'string' ? a.group : '',
    locked: !!a.locked,
    hidden: !!a.hidden,
    uuidMode: ['auto', 'custom', 'random'].includes(a.uuidMode) ? a.uuidMode : 'auto',
    skinModel: ['default', 'slim'].includes(a.skinModel) ? a.skinModel : '',
    localSkin: typeof a.localSkin === 'string' ? a.localSkin : '',
    localCape: typeof a.localCape === 'string' ? a.localCape : '',
    localElytra: typeof a.localElytra === 'string' ? a.localElytra : '',
    localHead: typeof a.localHead === 'string' ? a.localHead : '',
    boundInstance: typeof a.boundInstance === 'string' ? a.boundInstance : '',
    allowedVersions: Array.isArray(a.allowedVersions) ? a.allowedVersions.filter((x) => typeof x === 'string') : [],
    proxy: typeof a.proxy === 'string' ? a.proxy : '',
    accessLog: Array.isArray(a.accessLog) ? a.accessLog.slice(0, 200) : [],
    autoRelogin: a.autoRelogin !== false,
    needsRelogin: !!a.needsRelogin,
  };
}

function normalizeStore(d) {
  const store = d && typeof d === 'object' ? d : { accounts: [], selectedId: null };
  return {
    ...store,
    accounts: Array.isArray(store.accounts) ? store.accounts.map(normalizeAccount) : [],
    selectedId: store.selectedId || null,
    encryptTokens: !!store.encryptTokens,
  };
}


function md5Uuid(text) {
  const h = crypto.createHash('md5').update(String(text)).digest('hex');
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
}

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

function normalizeUuid(s) {
  const h = String(s || '').trim().replace(/-/g, '');
  if (!/^[0-9a-fA-F]{32}$/.test(h)) return null;
  const v = h.toLowerCase();
  return [v.slice(0, 8), v.slice(8, 12), v.slice(12, 16), v.slice(16, 20), v.slice(20)].join('-');
}

function offlineUuid(name, mode, customUuid) {
  if (mode === 'random') return crypto.randomUUID();
  if (mode === 'custom') {
    const u = normalizeUuid(customUuid);
    if (!u) throw new Error('自定义 UUID 格式无效（需 32 位十六进制，可带连字符）');
    return u;
  }
  return md5Uuid('Offline:' + name);
}

const NAME_RE = /^[A-Za-z0-9_]{3,16}$/;
function validateName(name) {
  const n = String(name || '').trim();
  if (!NAME_RE.test(n)) throw new Error('玩家名需为 3-16 位字母、数字或下划线');
  return n;
}


const EDITABLE = [
  'name', 'note', 'group', 'locked', 'hidden', 'uuid', 'uuidMode',
  'skinModel', 'localSkin', 'localCape', 'localElytra', 'localHead',
  'boundInstance', 'allowedVersions', 'proxy', 'autoRelogin',
];

function applyPatch(account, patch) {
  const a = normalizeAccount(account);
  const p = patch && typeof patch === 'object' ? patch : {};
  for (const k of EDITABLE) {
    if (!(k in p)) continue;
    let v = p[k];
    if (k === 'name') v = validateName(v);
    else if (k === 'note' || k === 'group' || k === 'boundInstance' || k === 'proxy') v = String(v == null ? '' : v).slice(0, 500);
    else if (k === 'localSkin' || k === 'localCape' || k === 'localElytra' || k === 'localHead') v = String(v == null ? '' : v);
    else if (k === 'locked' || k === 'hidden' || k === 'autoRelogin') v = !!v;
    else if (k === 'uuid') { const u = normalizeUuid(v); if (!u) throw new Error('UUID 格式无效'); v = u; a.uuidMode = 'custom'; }
    else if (k === 'uuidMode') v = ['auto', 'custom', 'random'].includes(v) ? v : 'auto';
    else if (k === 'skinModel') v = ['default', 'slim'].includes(v) ? v : '';
    else if (k === 'allowedVersions') v = Array.isArray(v) ? v.map(String).filter(Boolean).slice(0, 100) : [];
    a[k] = v;
  }
  return a;
}

function applyUpdate(account, patch) {
  const before = normalizeAccount(account);
  const p = patch && typeof patch === 'object' ? patch : {};
  const a = applyPatch(account, patch);
  if (a.type !== 'offline' || 'uuid' in p) return a;
  const modeRequested = 'uuidMode' in p && (p.uuidMode === 'random' || p.uuidMode === 'auto' || p.uuidMode === 'custom');
  const nameChanged = 'name' in p && a.name !== before.name;
  if (modeRequested) {
    if (p.uuidMode === 'random') a.uuid = crypto.randomUUID();
    else if (p.uuidMode === 'auto') a.uuid = offlineUuid(a.name, 'auto');
    else if ('customUuid' in p) a.uuid = offlineUuid(a.name, 'custom', p.customUuid);
  } else if (nameChanged && a.uuidMode === 'auto') {
    a.uuid = offlineUuid(a.name, 'auto');
  }
  return a;
}

function canDelete(account) { return !normalizeAccount(account).locked; }
function isVisible(account, showHidden) { return showHidden || !normalizeAccount(account).hidden; }

function duplicateAccount(account, newName) {
  const a = normalizeAccount(account);
  const copy = {
    ...a,
    id: crypto.randomUUID(),
    name: newName ? validateName(newName) : a.name,
    note: a.note,
    locked: false,
    hidden: false,
    accessLog: [],
    createdAt: Date.now(),
  };
  for (const f of TOKEN_FIELDS) delete copy[f];
  delete copy.expiresAt;
  return copy;
}

function clearToken(account) {
  const a = { ...normalizeAccount(account) };
  for (const f of TOKEN_FIELDS) delete a[f];
  delete a.expiresAt;
  delete a.profiles;
  a.skinUrl = a.type === 'offline' ? null : a.skinUrl;
  return a;
}


function checkVersionQuota(account, versionId) {
  const a = normalizeAccount(account);
  if (!a.allowedVersions.length) return { allowed: true, reason: '' };
  const ok = a.allowedVersions.some((v) => v === versionId || (v.endsWith('*') && versionId.startsWith(v.slice(0, -1))));
  return ok
    ? { allowed: true, reason: '' }
    : { allowed: false, reason: `账户「${a.name}」被限制为只能启动：${a.allowedVersions.join('、')}` };
}

function appendAccessLog(account, entry) {
  const a = normalizeAccount(account);
  const row = {
    at: Date.now(),
    versionId: String((entry && entry.versionId) || ''),
    instanceId: String((entry && entry.instanceId) || ''),
    instanceName: String((entry && entry.instanceName) || ''),
    result: String((entry && entry.result) || 'launch'),
  };
  a.accessLog = [row, ...a.accessLog].slice(0, 200);
  return a;
}

function accountForInstance(accounts, instanceId) {
  if (!instanceId) return null;
  const hit = (accounts || []).find((a) => normalizeAccount(a).boundInstance === instanceId);
  return hit ? hit.id : null;
}

function needsRefresh(account, nowMs, marginMs) {
  const a = normalizeAccount(account);
  if (a.type === 'offline') return false;
  if (!a.expiresAt) return false;
  return Number(a.expiresAt) - nowMs < (marginMs == null ? 5 * 60 * 1000 : marginMs);
}

function parseProxy(s) {
  const v = String(s || '').trim();
  if (!v) return { enabled: false, url: '' };
  if (!/^(https?|socks5?):\/\//i.test(v)) return { enabled: false, error: '代理需以 http:// / socks5:// 开头' };
  return { enabled: true, url: v };
}


function exportAccounts(accounts, opts) {
  const o = opts || {};
  const list = (Array.isArray(accounts) ? accounts : []).filter((a) => {
    if (!o.ids || !o.ids.length) return true;
    return o.ids.includes(a.id);
  });
  return JSON.stringify({
    format: 'ncl-accounts',
    version: 1,
    exportedAt: new Date().toISOString(),
    includeTokens: !!o.includeTokens,
    accounts: list.map((a) => {
      const n = normalizeAccount(a);
      if (!o.includeTokens) {
        const c = { ...n };
        for (const f of TOKEN_FIELDS) delete c[f];
        delete c.expiresAt;
        delete c.profiles;
        return c;
      }
      return n;
    }),
  }, null, 2);
}

function importAccounts(raw, existing, opts) {
  const o = opts || {};
  let data;
  try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; }
  catch { throw new Error('文件不是有效的 JSON'); }
  if (!data || !Array.isArray(data.accounts)) throw new Error('不是有效的账户备份文件（缺少 accounts 数组）');
  const cur = (Array.isArray(existing) ? existing : []).map(normalizeAccount);
  const out = cur.slice();
  let added = 0, skipped = 0;
  for (const item of data.accounts) {
    if (!item || typeof item !== 'object' || !item.name || !item.type) { skipped++; continue; }
    const key = (a) => `${a.type}:${a.uuid || a.name}`;
    const cand = normalizeAccount({
      ...item,
      id: crypto.randomUUID(),
      locked: false,
      hidden: false,
      accessLog: [],
      createdAt: Date.now(),
    });
    if (!o.includeTokens) for (const f of TOKEN_FIELDS) delete cand[f];
    if (out.some((a) => key(a) === key(cand))) { skipped++; continue; }
    out.push(cand);
    added++;
  }
  return { accounts: out, added, skipped };
}

function backupFileName() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `accounts-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.json`;
}

function loadOrCreateKey(dir) {
  const keyFile = path.join(dir, '.account-key');
  try {
    const raw = fs.readFileSync(keyFile, 'utf8').trim();
    if (/^[0-9a-f]{64}$/.test(raw)) return Buffer.from(raw, 'hex');
  } catch {}
  const key = crypto.randomBytes(32);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(keyFile, key.toString('hex'), { mode: 0o600 });
  return key;
}

function encryptValue(plain, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  const tag = c.getAuthTag();
  return ENC_PREFIX + Buffer.concat([iv, tag, enc]).toString('base64');
}

function decryptValue(stored, key) {
  const s = String(stored || '');
  if (!s.startsWith(ENC_PREFIX)) return s; 
  try {
    const buf = Buffer.from(s.slice(ENC_PREFIX.length), 'base64');
    const iv = buf.subarray(0, 12), tag = buf.subarray(12, 28), enc = buf.subarray(28);
    const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch { return ''; }
}

function encryptStore(d, key) {
  const store = { ...d };
  store.accounts = (store.accounts || []).map((a) => {
    const c = { ...a };
    for (const f of TOKEN_FIELDS) {
      if (typeof c[f] === 'string' && c[f] && !c[f].startsWith(ENC_PREFIX)) c[f] = encryptValue(c[f], key);
    }
    return c;
  });
  return store;
}

function decryptStore(d, key) {
  const store = { ...d };
  store.accounts = (store.accounts || []).map((a) => {
    const c = { ...a };
    for (const f of TOKEN_FIELDS) {
      if (typeof c[f] === 'string' && c[f].startsWith(ENC_PREFIX)) c[f] = decryptValue(c[f], key);
    }
    return c;
  });
  return store;
}

function sanitizeForState(a, encryptEnabled) {
  const n = normalizeAccount(a);
  return {
    ...n,
    accessToken: undefined,
    refreshToken: undefined,
    clientToken: undefined,
    hasToken: !!(a && (a.accessToken || a.refreshToken)),
    tokenEncrypted: !!(encryptEnabled && a && (a.accessToken || a.refreshToken)),
  };
}

function skinLayout(width, height) {
  const w = Number(width) || 64, h = Number(height) || 64;
  const scale = w / 64;                 
  const legacy = h < scale * 64 + 1;   
  return { scale, legacy, width: w, height: h };
}

module.exports = {
  ENC_PREFIX, TOKEN_FIELDS, EDITABLE, UUID_RE,
  normalizeAccount, normalizeStore, sanitizeForState,
  md5Uuid, normalizeUuid, offlineUuid, validateName, NAME_RE,
  applyPatch, applyUpdate, canDelete, isVisible, duplicateAccount, clearToken,
  checkVersionQuota, appendAccessLog, accountForInstance, needsRefresh, parseProxy,
  exportAccounts, importAccounts, backupFileName,
  loadOrCreateKey, encryptValue, decryptValue, encryptStore, decryptStore,
  skinLayout,
};
