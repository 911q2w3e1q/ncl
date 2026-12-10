'use strict';
let U = null;
let loadError = '';
try { U = require('undici'); } catch (e) { loadError = e && e.message ? e.message : 'undici 不可用'; }

const pool = new Map();

function dispatcherFor(proxy) {
  const p = String(proxy || '').trim();
  if (!p || !U) return undefined;
  if (pool.has(p)) return pool.get(p);
  let d;
  try {
    d = /^socks5?:\/\//i.test(p) ? new U.Agent({ connect: { uri: p } }) : new U.ProxyAgent(p);
  } catch {
    try { d = new U.ProxyAgent(p); } catch { return undefined; }
  }
  pool.set(p, d);
  return d;
}

async function accountFetch(proxy, url, opts) {
  const p = String(proxy || '').trim();
  if (!p || !U) return fetch(url, opts);
  const d = dispatcherFor(p);
  if (!d) return fetch(url, opts);
  const o = { ...(opts || {}) };
  o.dispatcher = d;
  try { return await U.fetch(url, o); }
  catch (e) {
    try { await d.close(); } catch {}
    pool.delete(p);
    return fetch(url, opts);
  }
}

function closeAll() {
  for (const d of pool.values()) { try { d.close(); } catch {} }
  pool.clear();
}

function status() {
  return { available: !!U, degraded: !U, error: U ? '' : loadError, pooled: pool.size };
}

module.exports = { accountFetch, dispatcherFor, closeAll, status };
