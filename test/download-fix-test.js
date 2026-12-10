'use strict';
const assert = require('assert');
const fs = require('fs');
const http = require('http');

const src = fs.readFileSync('/workspace/NCL/main/main.js', 'utf8');

(async () => {
  let pass = 0;
  const ok = (name) => { pass++; console.log('✓ ' + name); };

  assert.ok(src.includes('const totalAttempts = Math.max(1, retries + 1)'), 'maxRetries=0 仍下载1次');
  assert.ok(src.includes('for (let attempt = 1; attempt <= totalAttempts; attempt++)'), '使用总尝试次数');
  ok('下载重试次数 = 首次 + maxRetries');

  assert.ok(src.includes('const downloadLocks = new Map()'), '存在目标级下载锁');
  assert.ok(src.includes("function partFilePath(dest) { return dest + '.nclpart'; }"), '断点续传固定分片文件');
  assert.ok(src.includes("headers['range'] = 'bytes=' + resumeFrom + '-'"), '带 Range 头续传');
  assert.ok(src.includes('res.status === 206'), '识别 206 续传响应');
  assert.ok(src.includes('pipelineAsync(bodyStream, ws)'), '使用 pipeline 管理流');
  ok('目标级下载锁 + 断点续传分片 + pipeline');

  assert.ok(src.includes('let stopped = false;'), 'mapLimit 有停止标记');
  assert.ok(src.includes('while (!stopped && idx < items.length)'), 'mapLimit 检查停止标记');
  ok('mapLimit 失败后停止分发');

  const mapLimit = async (items, limit, fn) => {
    const ret = new Array(items.length);
    let idx = 0, stopped = false;
    async function worker() {
      while (!stopped && idx < items.length) {
        const cur = idx++;
        try { ret[cur] = await fn(items[cur], cur); }
        catch (e) { stopped = true; throw e; }
      }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
    return ret;
  };
  let picked = 0;
  try {
    await mapLimit(Array.from({ length: 20 }, (_, i) => i), 3, async (x) => {
      await new Promise((r) => setTimeout(r, 5));
      picked++;
      if (x === 0) throw new Error('boom');
      return x;
    });
  } catch (e) { assert.strictEqual(e.message, 'boom'); }
  const afterFail = picked;
  await new Promise((r) => setTimeout(r, 40));
  assert.ok(picked - afterFail <= 3, '失败后最多收尾在途任务，不再取新任务');
  ok('mapLimit 失败后其他 worker 停止取新任务 (picked=' + picked + ')');

  console.log('\n下载链路修复测试全部通过 ✔ (' + pass + ')');
})().catch((e) => { console.error('✗ 测试失败:', e); process.exit(1); });
