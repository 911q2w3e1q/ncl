'use strict';
process.env.CUBE_TEST_MODE = '1';
process.env.CUBE_LAUNCHER_ROOT = '/tmp/ncl-resume-test';
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const core = require('../main/main.js');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra !== undefined ? '→ ' + JSON.stringify(extra) : ''); }
}
const SIZE = 2 * 1024 * 1024 + 4096;
const payload = Buffer.alloc(SIZE);
for (let i = 0; i < SIZE; i++) payload[i] = i % 251;
const sha1 = crypto.createHash('sha1').update(payload).digest('hex');

function startServer({ cutAt = -1 } = {}) {
  let cuts = 0;
  const ranges = [];
  const server = http.createServer((req, res) => {
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d+)-/.exec(range);
      const s = m ? parseInt(m[1], 10) : 0;
      ranges.push(s);
      const part = payload.subarray(s);
      res.writeHead(206, { 'content-length': part.length, 'content-range': `bytes ${s}-${SIZE - 1}/${SIZE}` });
      res.end(part);
      return;
    }
    if (cuts === 0 && cutAt > 0) {
      cuts++;
      res.writeHead(200, { 'content-length': SIZE });
      res.write(payload.subarray(0, cutAt));
      setTimeout(() => res.destroy(), 50);
      return;
    }
    res.writeHead(200, { 'content-length': SIZE });
    res.end(payload);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}/f.bin`,
    ranges, close: () => new Promise((r) => server.close(r)),
  })));
}

(async () => {
  core.setGameRoot(process.env.CUBE_LAUNCHER_ROOT);
  const dest = path.join(os.tmpdir(), 'ncl-resume-' + Date.now() + '.bin');
  try { fs.unlinkSync(dest); } catch (_) {}
  core.clearPartFiles(dest);

  console.log('=== 1. 正常下载 + 元信息 ===');
  const s0 = await startServer();
  await core.downloadFile(s0.url, dest, { sha1 });
  check('文件完整', fs.readFileSync(dest).equals(payload));
  check('完成后清理 .part', !fs.existsSync(core.partFilePath(dest)));
  check('完成后清理 meta', !fs.existsSync(core.partMetaPath(dest)));
  await s0.close();

  console.log('=== 2. 中断续传 ===');
  try { fs.unlinkSync(dest); } catch (_) {}
  core.clearPartFiles(dest);
  const server = await startServer({ cutAt: 300 * 1024 });
  let threw = false;
  try { await core.downloadFile(server.url, dest, { sha1, retries: 0 }); }
  catch (e) { threw = true; }
  check('首次中断应失败', threw);
  check('保留 .part 分片', fs.existsSync(core.partFilePath(dest)));
  const partSize = fs.existsSync(core.partFilePath(dest)) ? fs.statSync(core.partFilePath(dest)).size : 0;
  check('分片非空且小于完整文件', partSize > 0 && partSize < SIZE, partSize);
  check('保存了续传 meta', !!core.readPartMeta(dest));
  await core.downloadFile(server.url, dest, { sha1, retries: 0 });
  check('续传后文件完整', fs.readFileSync(dest).equals(payload));
  check('续传使用了 Range 请求', server.ranges.some((s) => s > 0), server.ranges);
  check('续传完成后清理分片', !fs.existsSync(core.partFilePath(dest)));
  await server.close();

  console.log('=== 3. meta URL 不匹配则从零重下 ===');
  try { fs.unlinkSync(dest); } catch (_) {}
  core.clearPartFiles(dest);
  const s2 = await startServer({ cutAt: 100 * 1024 });
  try { await core.downloadFile(s2.url, dest, { sha1, retries: 0 }); } catch (e) {}
  fs.writeFileSync(core.partMetaPath(dest), JSON.stringify({ url: 'http://other.invalid/x', total: SIZE, sha1, size: partSize }));
  await core.downloadFile(s2.url, dest, { sha1, retries: 0 });
  check('URL 不匹配仍能得到完整文件', fs.readFileSync(dest).equals(payload));
  await s2.close();

  try { fs.unlinkSync(dest); } catch (_) {}
  core.clearPartFiles(dest);
  console.log(`\n${pass} 通过，${fail} 失败`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
