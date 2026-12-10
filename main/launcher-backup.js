'use strict';


const SNAPSHOT_VERSION = 1;

const ALLOWED = ['launcherVersion', 'exportedAt', 'settings', 'accounts', 'instances', 'meta'];

const SENSITIVE_FIELD = /(api[-_]?key|token|password|secret|credential|authorization|cookie|session|private[-_]?key|access[-_]?key|^key$)/i;

function sanitizeFields(value) {
  if (Array.isArray(value)) return value.map(sanitizeFields);
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value)) {
      if (SENSITIVE_FIELD.test(k)) continue;
      out[k] = sanitizeFields(value[k]);
    }
    return out;
  }
  return value;
}

function sanitizeAccount(acc, keepTokens) {
  if (!acc || typeof acc !== 'object') return acc;
  const out = {};
  for (const k of Object.keys(acc)) {
    const lower = k.toLowerCase();
    if (!keepTokens && /token|password|secret|code|session/i.test(lower)) continue;
    out[k] = acc[k];
  }
  return out;
}

function buildSnapshot(input, opts = {}) {
  const keepTokens = !!opts.keepTokens;
  const rawSettings = input.settings && typeof input.settings === 'object' ? input.settings : {};
  const settings = keepTokens ? rawSettings : sanitizeFields(rawSettings);
  const accounts = Array.isArray(input.accounts) ? input.accounts.map((a) => sanitizeAccount(a, keepTokens)) : [];
  const instances = Array.isArray(input.instances) ? input.instances.map((i) => {
    if (!i || typeof i !== 'object') return i;
    const out = {};
    for (const k of ['id', 'name', 'mcVersion', 'loader', 'loaderVersion', 'displayName']) {
      if (i[k] != null) out[k] = i[k];
    }
    return out;
  }) : [];
  const snap = {
    launcherVersion: String(input.launcherVersion || ''),
    exportedAt: new Date().toISOString(),
    settings,
    accounts,
    instances,
    meta: {
      accountCount: accounts.length,
      instanceCount: instances.length,
      sanitized: !keepTokens,
      format: 'ncl-launcher-backup',
    },
  };
  return snap;
}

function serialize(snap) {
  return JSON.stringify(snap, null, 2);
}

function validate(text) {
  let o;
  try { o = typeof text === 'string' ? JSON.parse(text) : text; }
  catch (e) { return { ok: false, error: '不是合法的 JSON' }; }
  if (!o || typeof o !== 'object') return { ok: false, error: '快照格式错误' };
  const warnings = [];
  const version = Number(o.meta && o.meta.format === 'ncl-launcher-backup' ? SNAPSHOT_VERSION : 0);
  if (!version) warnings.push('缺少 NCL 备份标识，仍尝试按兼容格式恢复');
  const data = {};
  for (const k of ALLOWED) {
    if (Object.prototype.hasOwnProperty.call(o, k)) data[k] = o[k];
  }
  if (data.settings && typeof data.settings !== 'object') { delete data.settings; warnings.push('settings 字段被忽略'); }
  if (!Array.isArray(data.accounts)) { data.accounts = []; warnings.push('accounts 字段被忽略'); }
  if (!Array.isArray(data.instances)) { data.instances = []; warnings.push('instances 字段被忽略'); }
  data.accounts = data.accounts.filter((a) => a && typeof a === 'object').map((a) => {
    const out = {};
    for (const k of ['id', 'type', 'name', 'uuid', 'uuidMode', 'customUuid', 'selected', 'skin', 'cape', 'lastUsed']) {
      if (a[k] != null) out[k] = a[k];
    }
    return out;
  });
  if (!data.accounts.length) warnings.push('快照内没有可恢复的账户');
  return { ok: true, data, warnings, version };
}

function mergeSettings(current, incoming, strategy) {
  const cur = current && typeof current === 'object' ? { ...current } : {};
  if (!incoming || typeof incoming !== 'object') return cur;
  if (strategy === 'replace') return { ...incoming };
  return { ...cur, ...incoming };
}

function mergeAccounts(current, incoming) {
  const byId = new Map();
  for (const a of (Array.isArray(current) ? current : [])) if (a && a.id) byId.set(a.id, a);
  for (const a of (Array.isArray(incoming) ? incoming : [])) if (a && a.id) byId.set(a.id, a);
  return Array.from(byId.values());
}

function summarize(snap) {
  return {
    launcherVersion: snap.launcherVersion || '',
    exportedAt: snap.exportedAt || '',
    accounts: (snap.accounts || []).length,
    instances: (snap.instances || []).length,
    sanitized: !!(snap.meta && snap.meta.sanitized),
  };
}

module.exports = {
  SNAPSHOT_VERSION, ALLOWED, sanitizeFields, sanitizeAccount, buildSnapshot, serialize,
  validate, mergeSettings, mergeAccounts, summarize,
};
