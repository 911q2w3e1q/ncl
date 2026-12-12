'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const fd = require('../main/fast-download.js');
const { WorkerPool } = require('../main/download-worker-pool.js');

let passed = 0, failed = 0;
async function aok(name, fn) {
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + ' — ' + e.message); }
}
function tmpdir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-worker-')); }
const tick = (ms) => new Promise((r) => setTimeout(r, ms));

function startRangeServer(payload) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const range = req.headers.range || '';
      const m = /bytes=(\d+)-(\d+)/.exec(range);
      if (m) {
        const start = Number(m[1]);
        const end = Math.min(Number(m[2]), payload.length - 1);
        const slice = payload.subarray(start, end + 1);
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${payload.length}`,
          'Content-Length': slice.length,
          'Access-Control-Allow-Origin': '*',
        });
        res.end(slice);
      } else {
        res.writeHead(200, { 'Content-Length': payload.length });
        res.end(payload);
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({ server, url: `http://127.0.0.1:${port}/file.bin` });
    });
  });
}

async function main() {
  console.log('=== 多线程分片下载（worker_threads 真实路径）===');
  const dir = tmpdir();
  const payload = Buffer.from(crypto.randomBytes(1).toString('hex').repeat(40000));
  const sha1 = crypto.createHash('sha1').update(payload).digest('hex');
  const { server, url } = await startRangeServer(payload);

  await aok('可序列化源判定为 workerable', () => {
    assert.equal(fd.isWorkerable({ url }), true);
    assert.equal(fd.isWorkerable({ url, fetchImpl: async () => {} }), false);
    assert.equal(fd.isWorkerable({ url, proxyFetch: async () => {} }), false);
  });

  const dest = path.join(dir, 'w.bin');
  await aok('worker 池多线程分片下载 + SHA 校验通过', async () => {
    const src = { url, supportsRange: true, total: payload.length, ok: true, speed: 1024 * 1024 };
    const out = await fd.fastDownload([src, src], dest, { sha1, threads: 4, cpuCount: 4, timeout: 10000 });
    assert.equal(out, dest);
    assert.equal(crypto.createHash('sha1').update(fs.readFileSync(dest)).digest('hex'), sha1);
  });

  await aok('worker 下载文件内容与源逐字节一致', () => {
    assert.ok(fs.readFileSync(dest).equals(payload));
  });

  await aok('worker 池 terminate 后不再接受任务', async () => {
    const pool = new WorkerPool(2, { workerData: { timeout: 5000 } });
    pool.terminate();
    let rejected = false;
    try { await pool.submit({ type: 'hash', path: dest, algo: 'sha1' }); }
    catch (_) { rejected = true; }
    assert.equal(rejected, true);
  });

  await aok('worker 池 hash 任务结果正确', async () => {
    const pool = new WorkerPool(2, { workerData: { timeout: 5000 } });
    try {
      const r = await pool.submit({ type: 'hash', path: dest, algo: 'sha1' });
      assert.equal(r.digest, sha1);
    } finally { pool.terminate(); }
  });

  await aok('带自定义 fetch 的源回退主线程仍可下载', async () => {
    const src = {
      url, supportsRange: true, total: payload.length, ok: true, speed: 1024 * 1024,
      fetchImpl: async (_u, o) => {
        const m = /bytes=(\d+)-(\d+)/.exec((o.headers && o.headers.Range) || '');
        const start = m ? Number(m[1]) : 0;
        const end = m ? Math.min(Number(m[2]), payload.length - 1) : payload.length - 1;
        const slice = payload.subarray(start, end + 1);
        return {
          status: 206,
          headers: { get: (k) => k.toLowerCase() === 'content-range' ? `bytes ${start}-${end}/${payload.length}` : '' },
          arrayBuffer: async () => slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength),
        };
      },
    };
    const out2 = path.join(dir, 'fallback.bin');
    await fd.fastDownload([src], out2, { sha1, threads: 2, cpuCount: 2 });
    assert.ok(fs.readFileSync(out2).equals(payload));
  });

  await new Promise((r) => server.close(r));
  console.log('\n' + passed + ' 通过, ' + failed + ' 失败');
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
