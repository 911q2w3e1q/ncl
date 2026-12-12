'use strict';
const assert = require('assert');
const m = require('../main/download-engine.js');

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

console.log('=== 令牌桶限速 ===');
ok('不限速时不产生延迟、charge 恒为 0', () => {
  const b = new m.TokenBucket(0);
  assert.equal(b.enabled, false);
  assert.equal(b.charge(10 * 1024 * 1024), 0);
});
ok('桶内有足够令牌时不等待', () => {
  const b = new m.TokenBucket(10240, () => 0);
  assert.equal(b.capacity, 1024);
  assert.equal(b.charge(512), 0);
  assert.equal(b.tokens, 512);
});
ok('令牌不足时按速率计算等待毫秒', () => {
  const b = new m.TokenBucket(10240, () => 0);
  assert.equal(b.charge(20480), 1900);
});
ok('随时间补充令牌', () => {
  let now = 0;
  const b = new m.TokenBucket(10240, () => now);
  b.charge(1024);
  assert.equal(b.tokens, 0);
  now = 500;
  assert.equal(b.charge(512), 0);
  assert.equal(b.tokens, 512);
});
ok('改速率保留已用额度比例', () => {
  let now = 0;
  const b = new m.TokenBucket(10000, () => now);
  b.charge(500);
  b.setRate(20000);
  assert.equal(b.rate, 20000);
  assert.equal(b.capacity, 2000);
  assert.equal(b.tokens, 1500);
});
ok('KB/s 转换正确', () => {
  assert.equal(m.bytesPerSecondFromKB(512), 524288);
  assert.equal(m.bytesPerSecondFromKB(0), 0);
});
ok('LimiterGroup 批量改速率即时作用于成员（50-02）', () => {
  const g = new m.LimiterGroup();
  g.setRate(10240);
  g.join();
  const b1 = new m.TokenBucket(0, () => 0, g);
  const b2 = new m.TokenBucket(0, () => 0, g);
  assert.equal(b1.rate, 10240);
  assert.equal(b2.rate, 10240);
  m.setActiveSpeedLimitKB(20);
  assert.equal(b1.rate, 20480);
  assert.equal(b2.rate, 20480);
  g.leave();
  m.setActiveSpeedLimitKB(0);
  assert.equal(b1.rate, 20480, 'leave 后保持最后速率，不再受全局设置影响');
});
ok('setActiveSpeedLimitKB 只影响已 join 的组（50-02）', () => {
  const joined = new m.LimiterGroup();
  joined.join();
  const detached = new m.LimiterGroup();
  detached.setRate(100);
  const bJoin = new m.TokenBucket(0, undefined, joined);
  const bDetached = new m.TokenBucket(0, undefined, detached);
  m.setActiveSpeedLimitKB(10);
  assert.equal(bJoin.rate, 10240);
  assert.equal(bDetached.rate, 100);
  joined.leave();
});
ok('wait 在不限速时不调用 sleep', async () => {
  const b = new m.TokenBucket(0);
  let called = false;
  await b.wait(1024, () => { called = true; });
  assert.equal(called, false);
});

console.log('=== 分片续传检查点 ===');
function memIO(initial) {
  const store = { ...(initial || {}) };
  return {
    existsSync: (p) => Object.prototype.hasOwnProperty.call(store, p),
    readFileSync: (p) => store[p],
    writeFileSync: (p, v) => { store[p] = v; },
    unlinkSync: (p) => { delete store[p]; },
    _store: store,
  };
}
const fp = 'srcA|srcB::dest::1000::256';
ok('空检查点载入返回 false', () => {
  const cp = new m.ChunkCheckpoint('/cp', memIO());
  assert.equal(cp.load(), false);
});
ok('标记与去重、排序', () => {
  const cp = new m.ChunkCheckpoint('/cp', memIO());
  assert.equal(cp.mark(3), true);
  assert.equal(cp.mark(1), true);
  assert.equal(cp.mark(3), false);
  assert.equal(cp.mark(-1), false);
  assert.deepEqual(cp.completed, [1, 3]);
  assert.equal(cp.has(1), true);
  assert.equal(cp.has(2), false);
  assert.equal(cp.count, 2);
});
ok('保存后载入还原 fingerprint 与 completed', () => {
  const io = memIO();
  const cp = new m.ChunkCheckpoint('/cp', io);
  cp.fingerprint = fp;
  cp.mark(0); cp.mark(2);
  assert.equal(cp.save(), true);
  const cp2 = new m.ChunkCheckpoint('/cp', io);
  assert.equal(cp2.load(), true);
  assert.equal(cp2.fingerprint, fp);
  assert.deepEqual(cp2.completed, [0, 2]);
});
ok('fingerprint 变化则不复用', () => {
  const io = memIO();
  const cp = new m.ChunkCheckpoint('/cp', io);
  cp.fingerprint = fp; cp.mark(0); cp.save();
  const cp2 = new m.ChunkCheckpoint('/cp', io);
  cp2.load();
  assert.equal(cp2.validFor('other'), false);
  assert.equal(cp2.validFor(fp), true);
});
ok('损坏的元数据不载入', () => {
  const io = memIO({ '/cp': '{broken' });
  const cp = new m.ChunkCheckpoint('/cp', io);
  assert.equal(cp.load(), false);
});
ok('fingerprint 计算包含源/目标/总量/分片', () => {
  const f = m.ChunkCheckpoint.fingerprintOf([{ url: 'b' }, { url: 'a' }], 'd', 100, 20);
  assert.equal(f, 'a|b::d::100::20');
});
ok('clear 删除持久化文件', () => {
  const io = memIO({ '/cp': 'x' });
  const cp = new m.ChunkCheckpoint('/cp', io);
  cp.clear();
  assert.equal(io.existsSync('/cp'), false);
  assert.equal(cp.count, 0);
});

async function main() {
console.log('=== 下载任务队列 ===');
await aok('单任务入队并执行完成', async () => {
  const q = new m.DownloadQueue(4, tick);
  let ran = 0;
  q.enqueue('a', async () => { ran++; });
  await tick(30);
  assert.equal(ran, 1);
  assert.equal(q.get('a').state, m.TASK_STATE.DONE);
});
await aok('重复 id 入队被拒绝', async () => {
  const q = new m.DownloadQueue(4, tick);
  q.enqueue('a', async () => {});
  assert.equal(q.enqueue('a', async () => {}), false);
});
await aok('并发上限生效', async () => {
  const q = new m.DownloadQueue(2, tick);
  let active = 0, max = 0;
  const runner = async () => {
    active++; max = Math.max(max, active);
    await tick(40); active--;
  };
  q.enqueue('a', runner); q.enqueue('b', runner); q.enqueue('c', runner);
  await tick(30);
  assert.equal(max, 2);
  assert.equal(q.get('c').state, m.TASK_STATE.QUEUED);
  await tick(80);
  assert.equal(q.get('c').state, m.TASK_STATE.DONE);
});
await aok('暂停与恢复', async () => {
  const q = new m.DownloadQueue(1, tick);
  let ran = 0;
  q.enqueue('a', async () => { ran++; await tick(20); });
  await tick(5);
  assert.equal(q.pause('a'), true);
  await tick(60);
  assert.equal(q.get('a').state, m.TASK_STATE.PAUSED);
  assert.equal(q.resume('a'), true);
  await tick(10);
  assert.ok(q.get('a').state === m.TASK_STATE.QUEUED || q.get('a').state === m.TASK_STATE.RUNNING);
  await tick(100);
  assert.equal(q.get('a').state, m.TASK_STATE.DONE);
});
await aok('任务失败标记 error', async () => {
  const q = new m.DownloadQueue(4, tick);
  q.enqueue('a', async () => { throw new Error('boom'); });
  await tick(30);
  assert.equal(q.get('a').state, m.TASK_STATE.ERROR);
  assert.equal(q.get('a').error, 'boom');
});
await aok('runner 通过 cancelFlag 感知取消', async () => {
  const q = new m.DownloadQueue(4, tick);
  let observed = null;
  q.enqueue('a', async (ctx) => {
    await tick(20);
    observed = ctx.signal.cancelRequested;
  });
  await tick(5);
  assert.equal(q.cancel('a'), true);
  await tick(40);
  assert.equal(observed, true);
  assert.equal(q.get('a').state, m.TASK_STATE.CANCELLED);
});
await aok('进度回写与快照', async () => {
  const q = new m.DownloadQueue(4, tick);
  q.enqueue('a', async (ctx) => { ctx.onProgress({ loaded: 50, total: 100, percent: 50, speed: 10 }); await tick(20); });
  await tick(30);
  const s = q.get('a');
  assert.equal(s.progress.percent, 50);
  assert.equal(s.progress.speed, 10);
  assert.equal(s.error, null);
});
await aok('list/counts/remove/clearFinished', async () => {
  const q = new m.DownloadQueue(4, tick);
  q.enqueue('a', async () => {});
  q.enqueue('b', async () => { throw new Error('x'); });
  await tick(30);
  assert.equal(q.list().length, 2);
  assert.equal(q.counts.done, 1);
  assert.equal(q.counts.error, 1);
  assert.equal(q.remove('a'), true);
  q.clearFinished();
  assert.equal(q.list().length, 0);
});
await aok('取消已完成/未知任务返回 false', async () => {
  const q = new m.DownloadQueue(4, tick);
  assert.equal(q.cancel('nope'), false);
  q.enqueue('a', async () => {});
  await tick(30);
  assert.equal(q.cancel('a'), false);
});
await aok('暂停正在运行的任务再恢复，runner 只执行一次（50-01）', async () => {
  const q = new m.DownloadQueue(1, tick);
  let ran = 0;
  let release = false;
  q.enqueue('a', async (ctx) => {
    ran++;
    while (!release && !ctx.signal.cancelRequested) await tick(10);
  });
  await tick(25);
  assert.equal(ran, 1);
  assert.equal(q.pause('a'), true);
  assert.equal(q.get('a').state, m.TASK_STATE.PAUSED);
  await tick(30);
  assert.equal(q.resume('a'), true);
  assert.equal(ran, 1, 'resume 不应启动第二个 runner');
  release = true;
  await tick(30);
  assert.equal(ran, 1);
  assert.equal(q.get('a').state, m.TASK_STATE.DONE);
});
await aok('连续多次 pause/resume 不重复执行 runner（50-01）', async () => {
  const q = new m.DownloadQueue(1, tick);
  let ran = 0;
  let release = false;
  q.enqueue('a', async (ctx) => {
    ran++;
    while (!release && !ctx.signal.cancelRequested) await tick(10);
  });
  await tick(25);
  for (let i = 0; i < 3; i++) {
    assert.equal(q.pause('a'), true);
    await tick(10);
    assert.equal(q.resume('a'), true);
    await tick(10);
  }
  assert.equal(ran, 1, '多次切换后 runner 仍只执行一次');
  release = true;
  await tick(30);
  assert.equal(ran, 1);
  assert.equal(q.get('a').state, m.TASK_STATE.DONE);
});
await aok('暂停排队中的任务再恢复，runner 仍只执行一次（50-01）', async () => {
  const q = new m.DownloadQueue(1, tick);
  let ran = 0;
  let release = false;
  q.enqueue('a', async (ctx) => { ran++; while (!release && !ctx.signal.cancelRequested) await tick(10); });
  await tick(10);
  q.enqueue('b', async () => { ran++; });
  assert.equal(q.pause('b'), true);
  await tick(10);
  assert.equal(q.resume('b'), true);
  release = true;
  await tick(60);
  assert.equal(ran, 2, 'a、b 各执行一次');
  assert.equal(q.get('b').state, m.TASK_STATE.DONE);
});

}
main().then(() => {
  console.log(`\n结果：${passed} 通过, ${failed} 失败`);
  process.exit(failed ? 1 : 0);
});
