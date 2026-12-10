'use strict';
const assert = require('assert');
const vf = require('../main/version-filter');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); console.log('  ✓ ' + name); pass++; }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + e.message); fail++; }
}

console.log('=== version-filter 单测 ===');

const mr = (id, mc, loaders) => ({
  id, number: id, date: '2024-01-01',
  gameVersions: Array.isArray(mc) ? mc : [mc],
  loaders: Array.isArray(loaders) ? loaders : [loaders],
  url: 'http://x/' + id, fileName: id + '.jar',
});
const cf = (id, mc, loaderTag) => ({
  id, number: id, date: '2024-01-01',
  gameVersions: [mc, loaderTag, 'Client'],
  loaders: [],
  url: 'http://x/' + id, fileName: id + '.jar',
});

t('canonLoader 别名归一', () => {
  assert.strictEqual(vf.canonLoader('NeoForge'), 'neoforge');
  assert.strictEqual(vf.canonLoader('neoforge'), 'neoforge');
  assert.strictEqual(vf.canonLoader('Fabric'), 'fabric');
  assert.strictEqual(vf.canonLoader('forge'), 'forge');
  assert.strictEqual(vf.canonLoader(''), '');
});

t('realMcVersions 过滤掉加载器/Client 标记', () => {
  assert.deepStrictEqual(
    vf.realMcVersions({ gameVersions: ['1.21.11', 'Fabric', 'Client', '1.20.1'] }),
    ['1.21.11', '1.20.1']
  );
});

console.log('--- 用户报的串味场景 ---');

t('fabric 筛选下 forge 版被拒（Modrinth）', () => {
  const r = vf.matchVersion(mr('x', '1.20.1', 'forge'), '1.20.1', 'fabric');
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /加载器不符/);
});

t('1.21.11 筛选下 1.16.1 版被拒', () => {
  const r = vf.matchVersion(mr('y', '1.16.1', 'fabric'), '1.21.11', 'fabric');
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /MC 版本不符/);
});

t('forge 筛选下 fabric 版被拒（CurseForge 风格）', () => {
  const r = vf.matchVersion(cf('z', '1.20.1', 'Fabric'), '1.20.1', 'forge');
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /加载器不符/);
});

t('完全匹配放行（Modrinth）', () => {
  assert.strictEqual(vf.matchVersion(mr('a', '1.21.11', 'fabric'), '1.21.11', 'fabric').ok, true);
});

t('完全匹配放行（CurseForge 风格）', () => {
  assert.strictEqual(vf.matchVersion(cf('b', '1.20.1', 'Forge'), '1.20.1', 'forge').ok, true);
});

t('不限版本/加载器时放行', () => {
  assert.strictEqual(vf.matchVersion(mr('c', '1.16.1', 'forge'), '', '').ok, true);
  assert.strictEqual(vf.matchVersion(mr('c', '1.16.1', 'forge'), '1.16.1', '').ok, true);
  assert.strictEqual(vf.matchVersion(mr('c', '1.16.1', 'forge'), '', 'forge').ok, true);
});

t('多加载器 mod：fabric 命中之一即放行', () => {
  assert.strictEqual(vf.matchVersion(mr('d', '1.20.1', ['fabric', 'forge']), '1.20.1', 'fabric').ok, true);
});

console.log('--- filterDetail 详情层过滤 ---');

t('详情层只保留匹配版本，并重算 latest', () => {
  const detail = {
    id: 'p', versions: [
      mr('old', '1.16.1', 'fabric'),   
      mr('fg', '1.21.11', 'forge'),    
      mr('ok1', '1.21.11', 'fabric'),  
      mr('ok2', '1.21.11', 'fabric'),  
    ],
  };
  detail.versions[3].date = '2025-01-01';
  const out = vf.filterDetail(detail, '1.21.11', 'fabric');
  assert.strictEqual(out.versions.length, 2);
  assert.deepStrictEqual(out.versions.map((v) => v.id), ['ok1', 'ok2']);
  assert.strictEqual(out.latest.id, 'ok2');
  assert.strictEqual(out.oldest.id, 'ok1');
  assert.strictEqual(out._filtered.matched, 2);
  assert.strictEqual(out._filtered.dropped, 2);
  assert.strictEqual(out._filtered.active, true);
});

t('详情层无匹配版本时 versions 为空、latest 为 null', () => {
  const detail = { id: 'p', versions: [mr('old', '1.16.1', 'fabric')] };
  const out = vf.filterDetail(detail, '1.21.11', 'fabric');
  assert.strictEqual(out.versions.length, 0);
  assert.strictEqual(out.latest, null);
  assert.strictEqual(out._filtered.matched, 0);
  assert.strictEqual(out.allVersions.length, 1); 
});

t('详情层不修改原对象', () => {
  const detail = { id: 'p', versions: [mr('a', '1.16.1', 'fabric'), mr('b', '1.21.11', 'fabric')] };
  const out = vf.filterDetail(detail, '1.21.11', 'fabric');
  assert.strictEqual(detail.versions.length, 2);  
  assert.strictEqual(out.versions.length, 1);
});

t('未筛选(active=false)时原样返回全部', () => {
  const detail = { id: 'p', versions: [mr('a', '1.16.1', 'fabric'), mr('b', '1.21.11', 'forge')] };
  const out = vf.filterDetail(detail, '', '');
  assert.strictEqual(out.versions.length, 2);
  assert.strictEqual(out._filtered.active, false);
  assert.strictEqual(out.latest.id, 'b'); 
});

console.log(`\n结果: ${pass} 通过, ${fail} 失败`);
process.exit(fail ? 1 : 0);
