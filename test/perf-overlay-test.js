'use strict';

const assert = require('assert');
const p = require('../main/perf-overlay');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + ' -> ' + e.message); }
}

console.log('perf-overlay 单元测试');

t('normalizeConfig 默认值：全部按 DEFAULT_FIELDS，enabled=false', () => {
  const c = p.normalizeConfig(null);
  assert.equal(c.enabled, false);
  for (const k of Object.keys(p.DEFAULT_FIELDS)) assert.equal(c.fields[k], p.DEFAULT_FIELDS[k]);
  assert.equal(c.opacity, 0.72);
});

t('normalizeConfig 保留用户勾选与开关', () => {
  const c = p.normalizeConfig({ enabled: true, opacity: 0.5, fields: { fps: true, gameMem: false } });
  assert.equal(c.enabled, true);
  assert.equal(c.opacity, 0.5);
  assert.equal(c.fields.fps, true);
  assert.equal(c.fields.gameMem, false);
  assert.equal(c.fields.cpu, p.DEFAULT_FIELDS.cpu);
});

t('normalizeConfig 过滤非法 opacity', () => {
  assert.equal(p.normalizeConfig({ opacity: 99 }).opacity, 0.72);
  assert.equal(p.normalizeConfig({ opacity: 0.1 }).opacity, 0.72);
  assert.equal(p.normalizeConfig({ opacity: 0.9 }).opacity, 0.9);
});

t('formatSnapshot 提取真实采样字段', () => {
  const d = p.formatSnapshot({
    ok: true, ts: 1,
    game: { totalMemMB: 2048.4, totalCpu: 23.6, totalGpu: 45.1, processCount: 1 },
    global: { cpu: { percent: 30 }, gpu: { memUsedMB: 1024 }, memory: { percent: 60 } },
  });
  assert.equal(d.gameMemMB, 2048.4);
  assert.equal(d.cpu, 23.6);
  assert.equal(d.gpu, 45.1);
  assert.equal(d.gpuMemMB, 1024);
  assert.equal(d.sysMemPercent, 60);
  assert.equal(d.procCount, 1);
  assert.equal(d.fps, null);
});

t('formatSnapshot 无真实 fps 时保持 null（不造假数据）', () => {
  const d = p.formatSnapshot({ ok: true, fps: undefined, game: {}, global: {} });
  assert.equal(d.fps, null);
  const d2 = p.formatSnapshot({ ok: true, fps: 59.7, game: {}, global: {} });
  assert.equal(d2.fps, 60);
});

t('formatSnapshot 失败快照返回 null', () => {
  assert.equal(p.formatSnapshot({ ok: false }), null);
  assert.equal(p.formatSnapshot(null), null);
});

t('formatLine 只输出勾选的项', () => {
  const data = { fps: null, gameMemMB: 2048, cpu: 23, gpu: null, gpuMemMB: null, sysMemPercent: 60, procCount: 1 };
  const lines = p.formatLine(data, { fps: false, gameMem: true, cpu: true, gpu: false, gpuMem: false, sysMem: false, procCount: false });
  assert.equal(lines.length, 2);
  assert.deepEqual(lines[0], ['游戏内存', '2048 MB']);
  assert.deepEqual(lines[1], ['CPU', '23 %']);
});

t('formatLine 缺失值显示 —', () => {
  const data = { fps: null, gameMemMB: null, cpu: null, gpu: null, gpuMemMB: null, sysMemPercent: null, procCount: null };
  const lines = p.formatLine(data, { fps: true, gameMem: true, cpu: false, gpu: false, gpuMem: false, sysMem: false, procCount: false });
  assert.deepEqual(lines[0], ['平均帧率', '—']);
  assert.deepEqual(lines[1], ['游戏内存', '—']);
});

t('rightMiddlePosition 落在屏幕右侧中间', () => {
  const pos = p.rightMiddlePosition({ x: 0, y: 0, width: 1920, height: 1080 });
  assert.equal(pos.x, 1920 - p.WINDOW_WIDTH - p.EDGE_MARGIN);
  assert.equal(pos.y, Math.round((1080 - p.WINDOW_HEIGHT) / 2));
});

t('FIELD_LABELS 覆盖全部字段', () => {
  for (const k of Object.keys(p.DEFAULT_FIELDS)) assert.ok(p.FIELD_LABELS[k], k + ' 缺标签');
});

console.log('\n' + pass + ' 通过，' + fail + ' 失败');
if (fail > 0) process.exitCode = 1;
