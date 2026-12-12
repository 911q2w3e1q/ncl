'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WorkerPool } = require('./download-worker-pool.js');

const WORKER = path.join(__dirname, 'mod-scan-worker.js');
const pools = new Map();

function wanted(size) {
  const cpus = (os.cpus() || []).length || 4;
  return Math.max(1, Math.min(8, Math.floor(Number(size) || Math.min(8, cpus))));
}

function getPool(size) {
  const n = wanted(size);
  let p = pools.get(n);
  if (!p) {
    p = new WorkerPool(n, { script: WORKER });
    pools.set(n, p);
  }
  return p;
}

function jarFiles(modsDir) {
  let names = [];
  try { names = fs.readdirSync(modsDir); } catch { return []; }
  const out = [];
  for (const n of names) {
    if (!/\.jar(\.disabled)?$/i.test(n)) continue;
    const abs = path.join(modsDir, n);
    try { if (!fs.statSync(abs).isFile()) continue; } catch { continue; }
    out.push(abs);
  }
  return out;
}

function fallbackMeta(file) {
  const n = path.basename(file);
  const meta = {
    file: n, fileName: n, id: '', name: n.replace(/\.jar(\.disabled)?$/i, ''),
    version: '', loader: '', mcVersion: '', sha1: '',
    disabled: /\.disabled$/i.test(file), size: 0,
  };
  try { meta.size = fs.statSync(file).size; } catch {}
  return meta;
}

function fallbackParse(file) {
  const base = fallbackMeta(file);
  try {
    const meta = require('./mod-updater.js').readModMeta(file);
    if (!meta.name) meta.name = base.name;
    if (!meta.sha1) meta.sha1 = base.sha1;
    return meta;
  } catch (_) { return base; }
}

const PARALLEL_MIN_JARS = 6;
const PARALLEL_MIN_BYTES = 4 * 1024 * 1024;

function scanSync(files) {
  const out = files.map((f) => {
    const meta = require('./mod-updater.js').readModMeta(f);
    if (!meta.name) meta.name = path.basename(f).replace(/\.jar(\.disabled)?$/i, '');
    return meta;
  });
  return out.sort((a, b) => a.fileName.localeCompare(b.fileName));
}

async function scanModsParallel(modsDir, options) {
  const o = options || {};
  const files = jarFiles(modsDir);
  if (!files.length) return [];
  let total = 0;
  for (const f of files) { try { total += fs.statSync(f).size; } catch {} }
  if (o.forceParallel !== true && (files.length < PARALLEL_MIN_JARS || total < PARALLEL_MIN_BYTES)) {
    return scanSync(files);
  }
  const p = getPool(o.concurrency);
  const results = await Promise.all(files.map((f) => p.submit({ type: 'scan', file: f })
    .then((r) => (r && r.meta) ? r.meta : fallbackParse(f))
    .catch(() => fallbackParse(f))));
  return results.sort((a, b) => a.fileName.localeCompare(b.fileName));
}

function closePool() {
  for (const p of pools.values()) { try { p.terminate(); } catch (_) {} }
  pools.clear();
}

module.exports = { scanModsParallel, closePool, jarFiles, fallbackMeta, fallbackParse, getPool, pools };
