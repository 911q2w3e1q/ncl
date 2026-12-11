'use strict';

const assert = require('assert');
const m = require('../main/mod-conflict-fix');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + ' -> ' + e.message); }
}

console.log('mod-conflict-fix 单元测试');

t('norm 归一化大小写与符号', () => {
  assert.equal(m.norm('JEI-1.20.1'), 'jei1201');
  assert.equal(m.norm('Sodium Extra'), 'sodiumextra');
});

t('findFileByName 按名称/id/文件名定位', () => {
  const mods = [
    { name: 'Just Enough Items', id: 'jei', fileName: 'jei-1.20.jar' },
    { name: 'Sodium', id: 'sodium', fileName: 'sodium.jar' },
  ];
  assert.equal(m.findFileByName(mods, 'JEI'), 'jei-1.20.jar');
  assert.equal(m.findFileByName(mods, 'sodium'), 'sodium.jar');
  assert.equal(m.findFileByName(mods, '不存在'), null);
});

t('buildPlan 从冲突生成禁用动作', () => {
  const analysis = {
    healthy: false,
    conflicts: [{ mod: 'OptiFine', conflictsWith: 'Sodium', range: '' }],
    missing: [],
  };
  const mods = [{ name: 'Sodium', id: 'sodium', fileName: 'sodium.jar' }];
  const plan = m.buildPlan(analysis, mods);
  assert.equal(plan.disable.length, 1);
  assert.equal(plan.disable[0].file, 'sodium.jar');
  assert.equal(plan.disable[0].target, 'Sodium');
  assert.equal(plan.counts.disable, 1);
});

t('buildPlan 从缺失前置生成下载动作', () => {
  const analysis = {
    healthy: false,
    conflicts: [],
    missing: [{ mod: 'JEI', need: 'fabric-api', range: '>=0.90' }],
  };
  const plan = m.buildPlan(analysis, []);
  assert.equal(plan.download.length, 1);
  assert.equal(plan.download[0].query, 'fabric-api');
  assert.equal(plan.download[0].range, '>=0.90');
});

t('buildPlan 版本不符标记 versionMismatch', () => {
  const plan = m.buildPlan({
    conflicts: [],
    missing: [{ mod: 'X', need: 'architectury', range: '>=9', have: '8.0', versionMismatch: true }],
  }, []);
  assert.equal(plan.download[0].versionMismatch, true);
});

t('buildPlan 去重重复下载目标', () => {
  const plan = m.buildPlan({
    conflicts: [],
    missing: [
      { mod: 'A', need: 'fabric-api', range: '>=0.90' },
      { mod: 'B', need: 'fabric-api', range: '>=0.90' },
    ],
  }, []);
  assert.equal(plan.download.length, 1);
});

t('buildPlan 健康分析返回空计划', () => {
  const plan = m.buildPlan({ healthy: true, conflicts: [], missing: [] }, []);
  assert.equal(plan.healthy, true);
  assert.equal(plan.disable.length, 0);
  assert.equal(plan.download.length, 0);
});

t('buildPlan 冲突未定位到文件归入 unresolved', () => {
  const plan = m.buildPlan({ conflicts: [{ mod: 'A', conflictsWith: 'B' }], missing: [] }, []);
  assert.equal(plan.disable.length, 0);
  assert.equal(plan.unresolved.length, 1);
});

t('summarize 统计成功/失败', () => {
  assert.deepEqual(m.summarize([{ ok: true }, { ok: true }, { ok: false }]), { ok: 2, failed: 1, total: 3 });
});

console.log('\n' + pass + ' 通过，' + fail + ' 失败');
if (fail > 0) process.exitCode = 1;
