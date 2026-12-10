'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_URL = 'https://acc3017b2fd5712d7.app.workbuddy.host/?sharecode=WEESZBU7NF';

function parseUrl(raw) {
  const u = new URL(raw);
  const sharecode = u.searchParams.get('sharecode') || '';
  const base = u.origin + u.pathname.replace(/\/?$/, '/');
  return { base, sharecode };
}

function buildUrl(cfg, apiPath) {
  const url = new URL(apiPath, cfg.base);
  if (cfg.sharecode) url.searchParams.set('sharecode', cfg.sharecode);
  return url.toString();
}

class CloudError extends Error {
  constructor(message, status, kind) {
    super(message);
    this.status = status;
    this.kind = kind;
  }
}

function classify(status, payload) {
  if (status === 401) return 'unauthorized';
  if (status === 413) return 'too_large';
  if (status === 409) return 'conflict';
  if (status >= 500) return 'server';
  if (status < 200 || status >= 300) return 'http';
  if (payload && payload.error) return 'http';
  return 'ok';
}

async function request(cfg, apiPath, options) {
  const opt = options || {};
  const url = buildUrl(cfg, apiPath);
  const headers = { Accept: 'application/json' };
  if (opt.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opt.token) headers['X-Cloud-Token'] = opt.token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res, text;
  try {
    res = await fetch(url, {
      method: opt.method || 'GET',
      headers,
      body: opt.body !== undefined ? JSON.stringify(opt.body) : undefined,
      signal: controller.signal
    });
    text = await res.text();
  } catch (e) {
    clearTimeout(timer);
    const kind = e && e.name === 'AbortError' ? 'timeout' : 'network';
    throw new CloudError(e && e.message ? e.message : 'network error', 0, kind);
  }
  clearTimeout(timer);
  let payload = {};
  try { payload = text ? JSON.parse(text) : {}; } catch (e) { payload = {}; }
  const kind = classify(res.status, payload);
  if (kind !== 'ok') {
    throw new CloudError(payload.error || ('HTTP ' + res.status), res.status, kind);
  }
  return payload;
}

function get(cfg, apiPath, token) {
  return request(cfg, apiPath, { method: 'GET', token });
}

function post(cfg, apiPath, data, token) {
  return request(cfg, apiPath, { method: 'POST', body: data || {}, token });
}

function readConfig(configPath) {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    return { url: String(raw.url || DEFAULT_URL), autoSync: !!raw.autoSync };
  } catch (e) {
    return { url: DEFAULT_URL, autoSync: false };
  }
}

function writeConfig(configPath, cfg) {
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  const tmp = configPath + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({
    url: String(cfg.url || ''),
    autoSync: !!cfg.autoSync
  }));
  fs.renameSync(tmp, configPath);
}

module.exports = { parseUrl, buildUrl, request, get, post, readConfig, writeConfig, CloudError };
