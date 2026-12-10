'use strict';
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { fastDownload, autoPlan, pickSource } = require('../main/fast-download');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra !== undefined ? '→ ' + JSON.stringify(extra) : ''); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SIZE = 3 * 1024 * 1024 + 12345;
const payload = Buffer.alloc(SIZE);
for (let i = 0; i < SIZE; i++) payload[i] = i % 251;
const sha1 = crypto.createHash('sha1').update(payload).digest('hex');

function startSource({ delayMs = 0, noRange = false, failFirst = 0, failAfter = 0 } = {}) {
  let hitCount = 0;
  const server = http.createServer(async (req, res) => {
    hitCount++;
    if (failFirst > 0 && hitCount <= failFirst) {
      failFirst--;
      res.writeHead(500); res.end('fail'); return;
    }
    if (failAfter > 0 && hitCount > failAfter) {
      res.writeHead(500); res.end('fail'); return;
    }
    if (delayMs) await sleep(delayMs);
    const range = req.headers.range;
    if (!range || noRange) {
      res.writeHead(200, { 'content-length': SIZE });
      res.end(payload);
      return;
    }
    const m = /bytes=(\d+)-(\d+)/.exec(range);
    if (!m) { res.writeHead(416); res.end(); return; }
    const s = parseInt(m[1], 10), e = Math.min(parseInt(m[2], 10), SIZE - 1);
    const part = payload.subarray(s, e + 1);
    res.writeHead(206, { 'content-length': part.length, 'content-range': `bytes ${s}-${e}/${SIZE}` });
    res.end(part);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    server, url: `http://127.0.0.1:${server.address().port}/f.bin`,
    hits: () => hitCount, close: () => new Promise((r) => server.close(r)),
  })));
}

(async () => {
  console.log('=== 1. autoPlan 自动线程/分片规划 ===');
  const p1 = autoPlan(2 * 1024 * 1024, 3, 8);
  check('2MB 文件线程受控(>=2)', p1.threads >= 2, p1);
  const p2 = autoPlan(500 * 1024 * 1024, 4, 8);
  check('500MB 文件线程上限<=16', p2.threads <= 16, p2);
  check('500MB 分片数充足(>=4)', p2.chunks >= 4, p2);
  const p3 = autoPlan(100 * 1024, 1, 8);
  check('小文件单线程', p3.threads === 1, p3);

  console.log('=== 2. pickSource 速度加权选源 ===');
  const cnt = [0, 0, 0];
  for (let i = 0; i < 3000; i++) cnt[pickSource([100, 1, 1])]++;
  check('快源被选中占比 > 90%', cnt[0] / 3000 > 0.9, cnt);

  console.log('=== 3. 多源分片下载 + SHA1 校验 ===');
  const a = await startSource();
  const b = await startSource();
  const c = await startSource();
  const dest = path.join(os.tmpdir(), 'ncl-fastdl-test.bin');
  try { fs.unlinkSync(dest); } catch (_) {}
  const progresses = [];
  const result = await fastDownload(
    [{ url: a.url }, { url: b.url }, { url: c.url }],
    dest,
    { sha1, onProgress: (p) => progresses.push(p), threads: 6, cpuCount: 8 }
  );
  check('下载返回目标路径', result === dest);
  check('文件字节完全一致', fs.readFileSync(dest).equals(payload));
  check('SHA1 由引擎校验通过', fs.existsSync(dest));
  check('进度回调已触发', progresses.length > 0, progresses.length);
  check('最终进度 100%', progresses[progresses.length - 1].percent === 100, progresses[progresses.length - 1]);
  check('三个源都被使用', a.hits() > 0 && b.hits() > 0 && c.hits() > 0, [a.hits(), b.hits(), c.hits()]);
  await a.close(); await b.close(); await c.close();

  console.log('=== 4. 快源承担更多分片（速度权重生效）===');
  const fastS = await startSource();                 
  const slowS = await startSource({ delayMs: 120 }); 
  const dest2 = path.join(os.tmpdir(), 'ncl-fastdl-weight.bin');
  try { fs.unlinkSync(dest2); } catch (_) {}
  await fastDownload([{ url: fastS.url }, { url: slowS.url }], dest2, { sha1, threads: 6, cpuCount: 8 });
  check('文件仍完整', fs.readFileSync(dest2).equals(payload));
  check('快源分片数 > 慢源', fastS.hits() > slowS.hits(), { fast: fastS.hits(), slow: slowS.hits() });
  await fastS.close(); await slowS.close();

  console.log('=== 5. 分片失败换源重试 ===');
  const bad = await startSource({ failAfter: 1 });
  const good = await startSource();
  const dest3 = path.join(os.tmpdir(), 'ncl-fastdl-retry.bin');
  try { fs.unlinkSync(dest3); } catch (_) {}
  await fastDownload([{ url: bad.url }, { url: good.url }], dest3, { sha1, threads: 4, cpuCount: 8, retries: 4 });
  check('换源重试后文件完整', fs.readFileSync(dest3).equals(payload));
  check('坏源确实进入分片阶段后才失败', bad.hits() > 1, { badHits: bad.hits() });
  await bad.close(); await good.close();

  console.log('=== 6. 不支持 Range 的源降级 ===');
  const nr = await startSource({ noRange: true });
  const dest4 = path.join(os.tmpdir(), 'ncl-fastdl-norange.bin');
  try { fs.unlinkSync(dest4); } catch (_) {}
  await fastDownload([{ url: nr.url }], dest4, { sha1, threads: 6, cpuCount: 8 });
  check('降级流式下载文件完整', fs.readFileSync(dest4).equals(payload));
  await nr.close();

  console.log('=== 7. SHA1 不匹配应失败清理 ===');
  const okS = await startSource();
  const dest5 = path.join(os.tmpdir(), 'ncl-fastdl-badsha.bin');
  try { fs.unlinkSync(dest5); } catch (_) {}
  let threw = false;
  try { await fastDownload([{ url: okS.url }], dest5, { sha1: 'deadbeef', threads: 4, cpuCount: 8 }); }
  catch (e) { threw = /SHA1/.test(e.message); }
  check('错误 SHA1 触发校验失败', threw);
  check('失败后无残留目标文件', !fs.existsSync(dest5));
  await okS.close();

  console.log('=== 8. proxyFetch 注入（代理接入）===');
  const psrc = await startSource();
  const dest6 = path.join(os.tmpdir(), 'ncl-fastdl-proxy.bin');
  try { fs.unlinkSync(dest6); } catch (_) {}
  let proxyCalls = 0;
  const proxyFetch = (url, opts) => { proxyCalls++; return fetch(url, opts); };
  await fastDownload([{ url: psrc.url, proxyFetch }], dest6, { sha1, threads: 4, cpuCount: 8 });
  check('proxyFetch 被注入并调用', proxyCalls > 0, proxyCalls);
  check('代理注入后文件完整', fs.readFileSync(dest6).equals(payload));
  await psrc.close();

  [dest, dest2, dest3, dest4, dest5, dest6].forEach((f) => { try { fs.unlinkSync(f); } catch (_) {} });
  console.log(`\n${pass} 通过，${fail} 失败`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
