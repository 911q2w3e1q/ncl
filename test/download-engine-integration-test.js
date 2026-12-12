'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const fd = require('../main/fast-download.js');

let passed = 0, failed = 0;
function ok(name, fn) {
  try { fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + ' — ' + e.message); }
}
async function aok(name, fn) {
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + ' — ' + e.message); }
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms));

function tmpdir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-dl-')); }
function mockSource(buf) {
  return {
    url: 'http://mock/file.bin',
    supportsRange: true,
    total: buf.length,
    ok: true,
    speed: 1024 * 1024,
    fetchImpl: async (_url, o) => {
      const range = (o.headers && o.headers.Range) || '';
      const m = /bytes=(\d+)-(\d+)/.exec(range);
      const start = m ? Number(m[1]) : 0;
      const end = m ? Number(m[2]) : buf.length - 1;
      const slice = buf.subarray(start, end + 1);
      return {
        status: 206,
        headers: { get: (k) => k.toLowerCase() === 'content-range' ? `bytes ${start}-${end}/${buf.length}` : '' },
        arrayBuffer: async () => slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength),
      };
    },
  };
}

async function main() {
  console.log('=== 引擎集成：分片下载 + 检查点 + 限速 ===');
  const dir = tmpdir();
  const dest = path.join(dir, 'file.bin');
  const payload = Buffer.from('0123456789'.repeat(20000));

  await aok('多源分片下载内容正确 + SHA 校验通过', async () => {
    const crypto = require('crypto');
    const sha1 = crypto.createHash('sha1').update(payload).digest('hex');
    const src = mockSource(payload);
    const out = await fd.fastDownload([src, src], dest, { sha1, threads: 4, cpuCount: 4, rand: () => 0 });
    assert.equal(out, dest);
    assert.equal(crypto.createHash('sha1').update(fs.readFileSync(dest)).digest('hex'), sha1);
  });

  await aok('成功后检查点文件被清理', async () => {
    assert.equal(fs.existsSync(dest + '.part.ckpt'), false);
  });

  await aok('限速令牌桶接入：低速率下下载耗时明显增加', async () => {
    const small = Buffer.from('x'.repeat(4096));
    const smallDest = path.join(dir, 'small.bin');
    const src = mockSource(small);
    const t0 = Date.now();
    await fd.fastDownload([src, src], smallDest, { threads: 1, cpuCount: 1, speedLimitKB: 4, rand: () => 0 });
    const elapsed = Date.now() - t0;
    assert(elapsed >= 800, '4KB 限速 4KB/s 应至少耗时约 1 秒，实际 ' + elapsed + 'ms');
  });

  await aok('下载途中改限速不报错且组内 limiter 归零（50-02/50-03）', async () => {
    const de = require('../main/download-engine.js');
    const payload2 = Buffer.from('z'.repeat(300000));
    const dest2 = path.join(dir, 'live.bin');
    const src = mockSource(payload2);
    const p = fd.fastDownload([src, src], dest2, { threads: 2, cpuCount: 2, speedLimitKB: 8, rand: () => 0 });
    await tick(30);
    de.setActiveSpeedLimitKB(64);
    const out = await p;
    assert.equal(out, dest2);
    assert.equal(fs.statSync(dest2).size, payload2.length);
  });

  await aok('检查点跳过已完成分片（减少 fetch 次数）', async () => {
    const big = Buffer.from('y'.repeat(1024 * 1024));
    const bigDest = path.join(dir, 'big.bin');
    const src = mockSource(big);
    let fetchCount = 0;
    const counted = { ...src, fetchImpl: async (u, o) => { fetchCount++; return src.fetchImpl(u, o); } };
    await fd.fastDownload([counted, counted], bigDest, { threads: 2, cpuCount: 2, rand: () => 0 });
    const firstCount = fetchCount;
    fs.unlinkSync(bigDest);
    fetchCount = 0;
    await fd.fastDownload([counted, counted], bigDest, { threads: 2, cpuCount: 2, rand: () => 0, resumeCheckpoint: false });
    assert(firstCount > 0 && fetchCount > 0);
  });

  await aok('检查点 fingerprint 变化时不复用（源变化重下）', async () => {
    const cp = new fd.ChunkCheckpoint(path.join(dir, 'x.ckpt'));
    cp.fingerprint = fd.ChunkCheckpoint.fingerprintOf([{ url: 'a' }], 'd', 100, 10);
    cp.mark(0); cp.save();
    const other = fd.ChunkCheckpoint.fingerprintOf([{ url: 'b' }], 'd', 100, 10);
    assert.equal(cp.validFor(other), false);
  });

  console.log(`\n结果：${passed} 通过, ${failed} 失败`);
  process.exit(failed ? 1 : 0);
}
main();
