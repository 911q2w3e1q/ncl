'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { TokenBucket, LimiterGroup, ChunkCheckpoint, bytesPerSecondFromKB, ProbeCache, sharedProbeCache } = require('./download-engine.js');
const { WorkerPool } = require('./download-worker-pool.js');

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function isWorkerable(src) {
  return !!(src && typeof src.url === 'string' && typeof src.fetchImpl !== 'function' && typeof src.proxyFetch !== 'function');
}

function ensureDir(dir) { if (dir) { try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {} } }

function sha1File(p) {
  return new Promise((resolve, reject) => {
    const h = require('crypto').createHash('sha1');
    const s = fs.createReadStream(p, { highWaterMark: 1024 * 1024 });
    s.on('data', (d) => h.update(d));
    s.on('end', () => resolve(h.digest('hex')));
    s.on('error', reject);
  });
}

function autoPlan(total, sourceCount, cpuCount) {
  const cpus = cpuCount || (os.cpus() || []).length || 4;
  let threads = clamp(cpus * 2, 4, 16);
  threads = Math.max(threads, Math.min(sourceCount * 2, 16));
  if (total < 1024 * 1024) threads = 1;                       
  else if (total < 4 * 1024 * 1024) threads = clamp(threads, 2, 4);
  let chunk = Math.floor(total / Math.max(1, threads) / 4);    
  chunk = clamp(chunk, 256 * 1024, 8 * 1024 * 1024);
  chunk = Math.max(chunk, 64 * 1024);
  const chunks = Math.max(1, Math.ceil(total / chunk));
  threads = Math.min(threads, chunks);
  return { threads, chunk, chunks };
}

function defaultFetch(url, opts) { return fetch(url, opts); }

async function doFetch(src, url, opts) {
  const fn = typeof src.fetchImpl === 'function' ? src.fetchImpl : defaultFetch;
  if (typeof src.proxyFetch === 'function') return src.proxyFetch(url, opts);
  return fn(url, opts);
}

async function probeSource(src, timeoutMs) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs || 5000);
  const probeBytes = 64 * 1024;
  try {
    const t0 = Date.now();
    const res = await doFetch(src, src.url, {
      headers: { ...(src.headers || {}), Range: `bytes=0-${probeBytes - 1}` },
      signal: ac.signal,
      redirect: 'follow',
    });
    const status = res.status;
    const cr = res.headers.get('content-range') || '';
    const cl = res.headers.get('content-length') || '';
    let total = 0;
    let supportsRange = false;
    if (status === 206) {
      supportsRange = true;
      const m = /\/(\d+)/.exec(cr);
      if (m) total = parseInt(m[1], 10);
    } else if (status === 200 && cl) {
      total = parseInt(cl, 10);
    }
    let got = 0;
    if (res.body && res.body.getReader) {
      const reader = res.body.getReader();
      while (got < probeBytes) {
        const { done, value } = await reader.read();
        if (done) break;
        got += value.length;
      }
      try { await reader.cancel(); } catch (_) {}
    }
    const ms = Math.max(1, Date.now() - t0);
    return {
      ...src,
      supportsRange,
      total: total || 0,
      latency: ms,
      speed: got / (ms / 1000),
      ok: status >= 200 && status < 400,
    };
  } catch (e) {
    return { ...src, supportsRange: false, total: 0, latency: 1e9, speed: 0, ok: false, error: e && e.message };
  } finally {
    clearTimeout(timer);
  }
}

function pickSource(weights, rand) {
  const rnd = typeof rand === 'function' ? rand : Math.random;
  let sum = 0;
  const w = weights.map((x) => Math.max(1, Number(x) || 0));
  for (const x of w) sum += x;
  let r = rnd() * sum;
  for (let i = 0; i < w.length; i++) {
    r -= w[i];
    if (r <= 0) return i;
  }
  return w.length - 1;
}

async function streamDownload(src, dest, opts) {
  const { onProgress, sha1, retries = 3, timeout = 120000, limiter } = opts || {};
  ensureDir(path.dirname(dest));
  let lastErr = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    let timer = null;
    try {
      const ac = new AbortController();
      timer = setTimeout(() => ac.abort(), timeout);
      const res = await doFetch(src, src.url, { headers: src.headers || {}, signal: ac.signal, redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const total = Number(res.headers.get('content-length') || 0);
      const tmp = dest + '.part';
      const ws = fs.createWriteStream(tmp);
      const { Readable, Transform, pipeline } = require('stream');
      const pipelineAsync = pipeline.promises || require('stream').promises.pipeline;
      const body = Readable.fromWeb(res.body);
      let loaded = 0;
      let lastTick = Date.now();
      let lastLoaded = 0;
      const rateTransform = new Transform({
        transform(chunk, _enc, cb) {
          loaded += chunk.length;
          const now = Date.now();
          if (onProgress && now - lastTick >= 200) {
            const speed = (loaded - lastLoaded) / ((now - lastTick) / 1000);
            lastTick = now; lastLoaded = loaded;
            onProgress({ loaded, total, speed, percent: total ? Math.min(100, Math.round(loaded / total * 100)) : 0, file: path.basename(dest) });
          }
          if (limiter && limiter.enabled) {
            const delay = limiter.charge(chunk.length);
            if (delay > 0) setTimeout(() => cb(null, chunk), delay);
            else cb(null, chunk);
          } else cb(null, chunk);
        },
      });
      await pipelineAsync(body, rateTransform, ws);
      if (sha1) {
        const got = await sha1File(tmp);
        if (String(got).toLowerCase() !== String(sha1).toLowerCase()) {
          try { fs.unlinkSync(tmp); } catch (_) {}
          throw new Error('SHA1 校验失败 ' + path.basename(dest));
        }
      }
      fs.renameSync(tmp, dest);
      return dest;
    } catch (e) {
      lastErr = e;
      try { if (fs.existsSync(dest + '.part')) fs.unlinkSync(dest + '.part'); } catch (_) {}
      if (attempt < retries) await new Promise((r) => setTimeout(r, 600 * attempt));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw new Error(`下载失败 -> ${(lastErr && lastErr.message) || '未知错误'}`);
}

async function fastDownload(sources, dest, opts = {}) {
  const {
    onProgress, sha1, retries = 3, timeout = 60000,
    threads: threadOverride = 0, cpuCount = 0, rand,
    speedLimitKB = 0, resumeCheckpoint = true,
    probeCache = null, noProbeCache = false,
  } = opts;
  const group = new LimiterGroup();
  group.rate = bytesPerSecondFromKB(speedLimitKB);
  group.join();
  const limiter = new TokenBucket(group.rate, undefined, group);
  const list = (sources || []).filter((s) => s && s.url);
  if (!list.length) { group.leave(); throw new Error('没有可用的下载地址'); }
  ensureDir(path.dirname(dest));

  const cache = noProbeCache ? null : (probeCache || sharedProbeCache);
  const probeKey = cache ? ProbeCache.keyOf(list) : '';
  const cached = cache && probeKey ? cache.get(probeKey) : null;
  let probed;
  try {
    probed = cached || await Promise.all(list.map((s) => probeSource(s, Math.min(timeout, 5000))));
    if (cache && probeKey && !cached && probed.length) cache.set(probeKey, probed);
  } catch (e) { group.leave(); throw e; }
  const usable = probed.filter((p) => p.ok && p.total > 0);
  if (!usable.length) { group.leave(); throw new Error('所有下载源均不可用'); }
  const total = usable[0].total;

  const rangeSources = usable.filter((p) => p.supportsRange);
  if (!rangeSources.length) {
    const best = usable.slice().sort((a, b) => b.speed - a.speed)[0];
    try {
      return await streamDownload(best, dest, { onProgress, sha1, retries, timeout, limiter });
    } finally { group.leave(); }
  }

  const plan = autoPlan(total, rangeSources.length, cpuCount);
  const threads = threadOverride > 0 ? Math.min(threadOverride, plan.chunks) : plan.threads;
  const chunk = plan.chunk;
  const chunkCount = plan.chunks;
  const ranked = rangeSources.slice().sort((a, b) => (b.speed || 0) - (a.speed || 0));
  const speeds = ranked.map((p, i) => Math.max(1024, p.speed || 1024) * (1 + (ranked.length - 1 - i)));
  const rangeRanked = ranked;
  const allWorkerable = rangeRanked.every(isWorkerable);
  const workerThreads = Math.max(1, Math.min(16, Math.min(threads, chunkCount)));
  const pool = allWorkerable ? new WorkerPool(workerThreads, { workerData: { timeout } }) : null;
  const health = rangeRanked.map(() => ({ fails: 0, disabled: false }));
  const tmp = dest + '.part';
  const fingerprint = ChunkCheckpoint.fingerprintOf(rangeRanked, dest, total, chunk);
  const ckpt = new ChunkCheckpoint(tmp + '.ckpt');
  ckpt._lastSave = Date.now();
  ckpt._pending = 0;
  const CKPT_FLUSH_MS = 1000;
  const CKPT_FLUSH_N = 8;
  let resumed = false;
  if (resumeCheckpoint && fs.existsSync(tmp) && fs.statSync(tmp).size === total && ckpt.load() && ckpt.validFor(fingerprint)) {
    resumed = true;
  }
  const fh = await fs.promises.open(tmp, resumed ? 'r+' : 'w+');
  if (!resumed) await fh.truncate(total);

  const bytesForIndex = (i) => Math.min(chunk, total - i * chunk);
  let nextIdx = 0;
  let completedBytes = 0;
  if (resumed) {
    for (const i of ckpt.completed) completedBytes += bytesForIndex(i);
    ckpt.fingerprint = fingerprint;
  }
  let lastTick = Date.now();
  let tickBytes = 0;
  let failed = false;
  let firstErr = null;

  function report(force) {
    if (!onProgress) return;
    const now = Date.now();
    if (force || now - lastTick >= 200) {
      const speed = tickBytes / Math.max(0.001, (now - lastTick) / 1000);
      lastTick = now; tickBytes = 0;
      onProgress({
        loaded: completedBytes,
        total,
        speed,
        percent: total ? Math.min(100, Math.round(completedBytes / total * 100)) : 0,
        file: path.basename(dest),
      });
    }
  }

  async function worker() {
    while (nextIdx < chunkCount && !failed) {
      const idx = nextIdx++;
      if (resumed && ckpt.has(idx)) continue;
      const start = idx * chunk;
      const end = Math.min(total - 1, start + chunk - 1);
      const need = end - start + 1;
      let done = false;
      for (let attempt = 0; attempt < retries && !done && !failed; attempt++) {
        const live = health.map((h, i) => h.disabled ? -1 : i).filter((i) => i >= 0);
        if (!live.length) { failed = true; firstErr = firstErr || new Error('所有分片源均已失效'); break; }
        const weights = live.map((i) => speeds[i]);
        const si = live[pickSource(weights, rand)];
        const src = rangeRanked[si];
        let timer = null;
        try {
          const t0 = Date.now();
          let buf;
          let inst;
          if (pool) {
            const r = await pool.submit({ type: 'fetchRange', url: src.url, headers: src.headers || {}, start, end });
            buf = Buffer.from(r.buffer);
            if (buf.length !== need) throw new Error(`分片长度不符 ${buf.length}/${need}`);
            const ms = Math.max(1, Date.now() - t0);
            inst = buf.length / (ms / 1000);
          } else {
            const ac = new AbortController();
            timer = setTimeout(() => ac.abort(), timeout);
            const res = await doFetch(src, src.url, {
              headers: { ...(src.headers || {}), Range: `bytes=${start}-${end}` },
              signal: ac.signal,
              redirect: 'follow',
            });
            if (res.status !== 206) throw new Error('源不支持分片 (HTTP ' + res.status + ')');
            buf = Buffer.from(await res.arrayBuffer());
            if (buf.length !== need) throw new Error(`分片长度不符 ${buf.length}/${need}`);
            const ms = Math.max(1, Date.now() - t0);
            inst = buf.length / (ms / 1000);
          }
          if (limiter.enabled) await limiter.wait(buf.length);
          await fh.write(buf, 0, buf.length, start);
          speeds[si] = speeds[si] * 0.6 + inst * 0.4;
          health[si].fails = 0;
          completedBytes += need;
          tickBytes += need;
          if (resumeCheckpoint) ckpt.markThrottled(idx, CKPT_FLUSH_MS, CKPT_FLUSH_N);
          done = true;
          report(false);
        } catch (e) {
          speeds[si] = speeds[si] * 0.4;
          health[si].fails++;
          if (health[si].fails >= 2) health[si].disabled = true;
          if (attempt === retries - 1) { failed = true; firstErr = e; }
        } finally {
          if (timer) clearTimeout(timer);
        }
      }
    }
  }

  try {
    try {
      await Promise.all(Array.from({ length: Math.min(threads, chunkCount) }, worker));
    } finally {
      await fh.close().catch(() => {});
    }

    if (failed) {
      try { fs.unlinkSync(tmp); } catch (_) {}
      ckpt.clear();
      throw new Error('分片下载失败：' + ((firstErr && firstErr.message) || '未知错误'));
    }
    report(true);

    if (sha1) {
      let got;
      if (pool) {
        const r = await pool.submit({ type: 'hash', path: tmp, algo: 'sha1' });
        got = r.digest;
      } else {
        got = await sha1File(tmp);
      }
      if (String(got).toLowerCase() !== String(sha1).toLowerCase()) {
        try { fs.unlinkSync(tmp); } catch (_) {}
        ckpt.clear();
        throw new Error('SHA1 校验失败 ' + path.basename(dest));
      }
    }
    fs.renameSync(tmp, dest);
    ckpt.clear();
    return dest;
  } finally {
    if (pool) pool.terminate();
    group.leave();
  }
}

module.exports = { fastDownload, autoPlan, probeSource, pickSource, streamDownload, sha1File, TokenBucket, ChunkCheckpoint, isWorkerable };
