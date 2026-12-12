'use strict';
const assert = require('assert');
const m = require('../main/dimension-boost.js');

let passed = 0, failed = 0;
function ok(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ' — ' + e.message); failed++; }
}

console.log('四维度补强测试');

ok('加载器兼容：NeoForge 需 1.20.1+', () => {
  assert.equal(m.loaderCompat('1.20.1', 'neoforge').ok, true);
  assert.equal(m.loaderCompat('1.19.2', 'neoforge').ok, false);
});

ok('加载器兼容：LiteLoader 仅旧版', () => {
  assert.equal(m.loaderCompat('1.12.2', 'liteloader').ok, true);
  assert.equal(m.loaderCompat('1.20.1', 'liteloader').ok, false);
});

ok('加载器兼容：Legacy Fabric 面向旧版', () => {
  assert.equal(m.loaderCompat('1.12.2', 'legacyfabric').ok, true);
  assert.equal(m.loaderCompat('1.20.1', 'legacyfabric').ok, false);
});

ok('加载器兼容：未知加载器', () => {
  assert.equal(m.loaderCompat('1.20.1', 'bogus').ok, false);
  assert.equal(m.loaderCompat('1.20.1', 'fabric').label === undefined, true);
  assert.equal(m.loaderCompat('1.20.1', 'fabric').loader, 'Fabric');
});

ok('服务端核心识别', () => {
  assert.equal(m.serverCoreInfo('paper-1.20.1.jar').key, 'paper');
  assert.equal(m.serverCoreInfo('purpur').java, 17);
  assert.equal(m.serverCoreInfo('neoforge-server').java, 21);
  assert.equal(m.serverCoreInfo('unknown').key, 'vanilla');
});

ok('版本元数据：Java 需求', () => {
  assert.equal(m.versionMeta('1.20.5').javaMajor, 21);
  assert.equal(m.versionMeta('1.20.1').javaMajor, 17);
  assert.equal(m.versionMeta('1.18.2').javaMajor, 17);
  assert.equal(m.versionMeta('1.12.2').javaMajor, 8);
  assert.equal(m.versionMeta('1.21.1').javaMajor, 21);
  assert.equal(m.versionMeta('1.21.4').javaMajor, 21);
  assert.equal(m.versionMeta('1.22').javaMajor, 21);
  assert.equal(m.versionMeta('1.17').javaMajor, 16);
  assert.equal(m.versionMeta('1.17.1').javaMajor, 16);
});

ok('版本元数据：类型判断', () => {
  assert.equal(m.versionMeta('1.20.1').type, 'release');
  assert.equal(m.versionMeta('23w14a').type, 'snapshot');
  assert.equal(m.versionMeta('1.7.10').type, 'old');
  assert.equal(m.versionMeta('bad').ok, false);
});

ok('启动前体检：全就绪', () => {
  const r = m.flightChecklist({ javaPath: 'java', memory: 4096, versionId: '1.20.1', account: 'Steve' });
  assert.equal(r.ready, true);
  assert.equal(r.passed, 4);
});

ok('启动前体检：缺项提示', () => {
  const r = m.flightChecklist({ memory: 1024 });
  assert.equal(r.ready, false);
  assert(r.items.some((x) => !x.ok && x.label.includes('Java')));
  assert(r.items.some((x) => !x.ok && x.label.includes('内存')));
});

ok('快捷键清单', () => {
  const list = m.shortcutList();
  assert(list.length >= 5);
  assert(list.some((x) => x.keys.includes('Ctrl')));
});

ok('镜像源评分排序', () => {
  const r = m.mirrorScore([
    { name: 'slow', delay: 900, success: 9, total: 10 },
    { name: 'fast', delay: 50, success: 10, total: 10 },
  ]);
  assert.equal(r.ok, true);
  assert.equal(r.best.name, 'fast');
  assert(r.ranked[0].score >= r.ranked[1].score);
});

ok('镜像源评分空样本', () => {
  assert.equal(m.mirrorScore([]).ok, false);
});

ok('下载耗时估算', () => {
  const r = m.downloadPlan(1048576, 1048576, 4);
  assert.equal(r.ok, true);
  assert.equal(r.seconds, 1);
  assert.equal(r.chunks, 4);
  assert.equal(r.human, '1 秒');
  assert.equal(m.downloadPlan(104857600, 1048576, 1).human.includes('分'), true);
});

ok('重试退避递增且有上限', () => {
  assert.equal(m.retryBackoff(0).ok, true);
  assert(m.retryBackoff(2).delayMs > m.retryBackoff(0).delayMs);
  assert(m.retryBackoff(100).delayMs <= 30250);
  assert.equal(m.retryBackoff(100).maxReached, true);
});

ok('资源类型识别', () => {
  assert.equal(m.resourceKind('sodium.jar'), 'mod');
  assert.equal(m.resourceKind('BSL_shaders.zip'), 'shader');
  assert.equal(m.resourceKind('Faithful_resourcepack.zip'), 'resourcepack');
  assert.equal(m.resourceKind('my_datapack.zip'), 'datapack');
  assert.equal(m.resourceKind('mypack.mrpack'), 'modpack');
  assert.equal(m.resourceKind('something.xyz'), 'unknown');
});

ok('资源筛选按类型', () => {
  const list = [
    { name: 'a.jar', kind: 'mod', mcVersion: '1.20.1' },
    { name: 'b.zip', kind: 'shader', mcVersion: '1.20.1' },
    { name: 'c.jar', kind: 'mod', mcVersion: '1.19.2' },
  ];
  assert.equal(m.resourceFilter(list, 'mod').count, 2);
  assert.equal(m.resourceFilter(list, 'mod', '1.20.1').count, 1);
  assert.equal(m.resourceFilter(list, 'all').count, 3);
});

ok('资源筛选按加载器', () => {
  const list = [
    { name: 'a.jar', kind: 'mod', loaders: ['fabric'] },
    { name: 'b.jar', kind: 'mod', loaders: ['forge'] },
  ];
  assert.equal(m.resourceFilter(list, 'mod', '', 'fabric').count, 1);
});

ok('整合包内容统计', () => {
  const r = m.packSummary({ name: 'Test', mcVersion: '1.20.1', loader: 'fabric', files: [{ name: 'a.jar' }, { name: 'shader.zip' }, { name: 'b.jar' }] });
  assert.equal(r.ok, true);
  assert.equal(r.totalFiles, 3);
  const mod = r.byKind.find((x) => x.kind === 'mod');
  assert.equal(mod.count, 2);
});

ok('补强工具清单完整', () => {
  assert(m.BOOST_TOOLS.length >= 11);
  const keys = new Set(m.BOOST_TOOLS.map((t) => t.key));
  assert.equal(keys.size, m.BOOST_TOOLS.length);
  const dims = new Set(m.BOOST_TOOLS.map((t) => t.dim));
  assert(dims.has('game') && dims.has('exp') && dims.has('dl') && dims.has('res'));
});

console.log(`\n结果：${passed} 通过, ${failed} 失败`);
process.exit(failed ? 1 : 0);
