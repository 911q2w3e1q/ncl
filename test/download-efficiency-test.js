'use strict';
const assert = require('assert');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ProbeCache, ChunkCheckpoint } = require('../main/download-engine.js');
const { fastDownload } = require('../main/fast-download.js');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra !== undefined ? '→ ' + JSON.stringify(extra) : ''); }
}

const SIZE = 2 * 1024 * 1024 + 4096;
const payload = Buffer.alloc(SIZE);
for (let i = 0; i < SIZE; i++) payload[i] = i % 253;
const sha1 = crypto.createHash('sha1').update(payload).digest('hex');

function startSource() {
  let hits = 0;
  const server = http.createServer((req, res) => {
    hits++;
    const range = req.headers.range;
    if (!range) { res.writeHead(200, { 'content-length': SIZE }); res.end(payload); return; }
    const m = /bytes=(\d+)-(\d+)/.exec(range);
    if (!m) { res.writeHead(416); res.end(); return; }
    const s = parseInt(m[1], 10), e = Math.min(parseInt(m[2], 10), SIZE - 1);
    const part = payload.subarray(s, e + 1);
    res.writeHead(206, { 'content-length': part.length, 'content-range': `bytes ${s}-${e}/${SIZE}` });
    res.end(part);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}/f.bin`,
    hits: () => hits,
    close: () => new Promise((r) => server.close(r)),
  })));
}

(async () => {
  console.log('=== 1. ProbeCache TTL 与淘汰（探测结果复用）===');
  let now = 1000;
  const cache = new ProbeCache(1000, () => now, 3);
  cache.set('a', ['probeA']);
  check('命中缓存返回值', cache.get('a')[0] === 'probeA');
  now += 500;
  check('TTL 内仍命中', cache.get('a')[0] === 'probeA');
  now += 600;
  check('TTL 过期后失效', cache.get('a') === null);
  cache.set('a', 1); cache.set('b', 2); cache.set('c', 3); cache.set('d', 4);
  check('超过 max 后淘汰最旧', cache.size === 3 && cache.get('a') === null, cache.size);
  const key = ProbeCache.keyOf([{ url: 'z' }, { url: 'a' }, { url: 'm' }]);
  check('keyOf 排序后稳定', key === 'a|m|z', key);

  console.log('=== 2. ChunkCheckpoint.markThrottled 批量落盘 ===');
  const writes = [];
  const fakeIo = {
    existsSync: () => false,
    readFileSync: () => '{}',
    writeFileSync: (p, data) => writes.push(data),
    unlinkSync: () => {},
  };
  let clock = 0;
  const cp = new ChunkCheckpoint('/tmp/x.ckpt', fakeIo);
  cp._lastSave = 0;
  cp._pending = 0;
  for (let i = 0; i < 8; i++) cp.markThrottled(i, 100000, 8, () => clock);
  check('累计到 maxPending 才落盘一次', writes.length === 1, writes.length);
  check('8 片进度全部记录', cp.completed.length === 8, cp.completed.length);
  for (let i = 8; i < 10; i++) cp.markThrottled(i, 100000, 100, () => clock);
  check('未达阈值不额外落盘', writes.length === 1, writes.length);
  clock = 200000;
  cp.markThrottled(10, 1000, 100, () => clock);
  check('超过时间间隔触发落盘', writes.length === 2, writes.length);
  cp.flush();
  check('flush 强制落盘', writes.length === 3, writes.length);

  console.log('=== 3. 探测缓存接入：连续两次下载复用探测 ===');
  const src = await startSource();
  const destA = path.join(os.tmpdir(), 'ncl-eff-a.bin');
  const destB = path.join(os.tmpdir(), 'ncl-eff-b.bin');
  for (const f of [destA, destB]) { try { fs.unlinkSync(f); } catch (_) {} }
  let probeOnlyCalls = 0;
  const wrapped = (url, opts) => {
    const range = opts && opts.headers && opts.headers.Range;
    if (range === 'bytes=0-65535') probeOnlyCalls++;
    return fetch(url, opts);
  };
  const probeCache = new ProbeCache(10000);
  const srcWrapped = { url: src.url, fetchImpl: wrapped };
  await fastDownload([srcWrapped], destA, { sha1, threads: 4, cpuCount: 4, probeCache });
  const afterFirst = probeOnlyCalls;
  await fastDownload([srcWrapped], destB, { sha1, threads: 4, cpuCount: 4, probeCache });
  const afterSecond = probeOnlyCalls;
  check('首次下载执行了探测', afterFirst > 0, afterFirst);
  check('第二次命中缓存不再探测', afterSecond === afterFirst, { afterFirst, afterSecond });
  check('两个文件都完整', fs.readFileSync(destA).equals(payload) && fs.readFileSync(destB).equals(payload));
  await src.close();
  for (const f of [destA, destB]) { try { fs.unlinkSync(f); } catch (_) {} }

  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
