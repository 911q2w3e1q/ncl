'use strict';
const { parentPort, workerData } = require('worker_threads');

if (!parentPort) {
  throw new Error('download-worker.js 必须在 worker 线程中运行');
}

const config = workerData || {};
const timeout = Math.max(1000, Number(config.timeout) || 30000);

async function fetchRange(task) {
  const { id, url, headers, start, end } = task;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeout);
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      headers: { ...(headers || {}), Range: `bytes=${start}-${end}` },
      signal: ac.signal,
      redirect: 'follow',
    });
    if (res.status !== 206) throw new Error('源不支持分片 (HTTP ' + res.status + ')');
    const ab = await res.arrayBuffer();
    const ms = Math.max(1, Date.now() - t0);
    parentPort.postMessage({ id, ok: true, buffer: ab, speed: ab.byteLength / (ms / 1000) }, [ab]);
  } catch (e) {
    parentPort.postMessage({ id, ok: false, error: (e && e.message) || String(e) });
  } finally {
    clearTimeout(timer);
  }
}

async function hashFile(task) {
  const { id, path: p, algo } = task;
  try {
    const crypto = require('crypto');
    const fs = require('fs');
    const h = crypto.createHash(algo || 'sha1');
    const s = fs.createReadStream(p, { highWaterMark: 1024 * 1024 });
    const digest = await new Promise((resolve, reject) => {
      s.on('data', (d) => h.update(d));
      s.on('end', () => resolve(h.digest('hex')));
      s.on('error', reject);
    });
    parentPort.postMessage({ id, ok: true, digest });
  } catch (e) {
    parentPort.postMessage({ id, ok: false, error: (e && e.message) || String(e) });
  }
}

parentPort.on('message', (task) => {
  if (!task || typeof task !== 'object') return;
  if (task.type === 'fetchRange') fetchRange(task);
  else if (task.type === 'hash') hashFile(task);
  else parentPort.postMessage({ id: task.id, ok: false, error: '未知任务类型' });
});
