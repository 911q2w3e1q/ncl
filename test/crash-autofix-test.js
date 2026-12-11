'use strict';

const assert = require('assert');
const m = require('../main/crash-autofix');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + ' -> ' + e.message); }
}

console.log('crash-autofix 单元测试');

t('isAutoFix 识别 patch 类修复', () => {
  assert.equal(m.isAutoFix({ kind: 'setMemory', patch: { memory: 4096 } }), true);
  assert.equal(m.isAutoFix({ kind: 'addJvmArg', arg: '-XX:+UseG1GC' }), true);
  assert.equal(m.isAutoFix({ kind: 'disableMod', target: 'optifine' }), true);
  assert.equal(m.isAutoFix({ kind: 'backupWorld' }), true);
});

t('isAutoFix 排除需手动导航的修复', () => {
  assert.equal(m.isAutoFix({ kind: 'scanMods' }), false);
  assert.equal(m.isAutoFix({ kind: 'relogin' }), false);
  assert.equal(m.isAutoFix({ kind: 'pickJava' }), false);
  assert.equal(m.isAutoFix(null), false);
});

t('planFixes 分离自动/手动项', () => {
  const plan = m.planFixes([
    { kind: 'setMemory', patch: { memory: 4096 }, label: '内存' },
    { kind: 'disableMod', target: 'optifine', label: '禁用' },
    { kind: 'scanMods', label: '扫描' },
    { kind: 'relogin', label: '重登' },
  ]);
  assert.equal(plan.auto.length, 2);
  assert.equal(plan.manual.length, 2);
  assert.equal(plan.total, 4);
});

t('planFixes 去重', () => {
  const plan = m.planFixes([
    { kind: 'addJvmArg', arg: 'x' },
    { kind: 'addJvmArg', arg: 'x' },
  ]);
  assert.equal(plan.auto.length, 1);
});

t('mergePatches 合并多个 patch（后覆盖前）', () => {
  const merged = m.mergePatches([
    { kind: 'a', patch: { memory: 2048, width: 854 } },
    { kind: 'b', patch: { memory: 4096 } },
    { kind: 'c' },
  ]);
  assert.deepEqual(merged, { memory: 4096, width: 854 });
});

t('splitKinds 分类 patch/jvmArg/disableMod', () => {
  const r = m.splitKinds([
    { kind: 'setMemory', patch: { memory: 4096 } },
    { kind: 'addJvmArg', arg: '-XX:+UseG1GC' },
    { kind: 'disableMod', target: 'optifine' },
    { kind: 'backupWorld' },
  ]);
  assert.equal(r.patches.length, 1);
  assert.deepEqual(r.jvmArgs, ['-XX:+UseG1GC']);
  assert.equal(r.disableMods.length, 1);
  assert.equal(r.others.length, 1);
});

t('summarize 统计成功/失败/跳过', () => {
  const s = m.summarize([{ ok: true }, { ok: true }, { ok: false }, { skipped: true }]);
  assert.deepEqual(s, { applied: 2, failed: 1, skipped: 1, total: 4 });
});

console.log('\n' + pass + ' 通过，' + fail + ' 失败');
if (fail > 0) process.exitCode = 1;
