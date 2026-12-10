'use strict';
const assert = require('assert');
const nbt = require('../main/nbt-editor');
const ir = require('../main/item-replacer');

let pass = 0, fail = 0;
function ok(name, fn) {
  try { fn(); console.log('PASS  ' + name); pass++; }
  catch (e) { console.error('FAIL  ' + name + ' → ' + (e.stack || e.message)); fail++; }
}
const T = nbt.T;
const C = (k, n) => ({ k, n });
const N = (t, v) => ({ t, v });
const fld = (node, key) => (node.v || []).find((x) => x.k === key);
const val = (node, key) => { const e = fld(node, key); return e ? e.n : undefined; };

function stackOld(id, count, tag) {
  const v = [C('id', N(T.STRING, id)), C('Count', N(T.BYTE, count)), C('Slot', N(T.BYTE, 0))];
  if (tag) v.push(C('tag', N(T.COMPOUND, tag)));
  return N(T.COMPOUND, v);
}
function stackNew(id, count, comps) {
  const v = [C('id', N(T.STRING, id)), C('count', N(T.INT, count))];
  if (comps) v.push(C('components', N(T.COMPOUND, comps)));
  return N(T.COMPOUND, v);
}
function chunkWith(items) {
  return { rootName: '', root: N(T.COMPOUND, [
    C('block_entities', N(T.LIST, [
      N(T.COMPOUND, [C('id', N(T.STRING, 'minecraft:chest')), C('Items', N(T.LIST, items))]),
    ])),
  ]) };
}
function itemsOf(doc) {
  return val(val(doc.root, 'block_entities').v[0], 'Items');
}
const idsOf = (doc) => itemsOf(doc).v.map((s) => val(s, 'id').v);

console.log('=== 物品替换引擎测试 ===\n');

ok('stackId / setStackId', () => {
  const s = stackOld('minecraft:dirt', 1);
  assert.strictEqual(ir.stackId(s), 'minecraft:dirt');
  ir.setStackId(s, 'minecraft:stone');
  assert.strictEqual(ir.stackId(s), 'minecraft:stone');
  assert.strictEqual(val(s, 'Count').v, 1); 
});

ok('旧格式容器：替换 dirt → stone，保留数量/tag', () => {
  const doc = chunkWith([stackOld('minecraft:dirt', 5, [C('display', N(T.COMPOUND, []))]), stackOld('minecraft:stone', 2)]);
  const r = ir.replaceInChunk(doc, { rules: [{ from: 'dirt', to: 'minecraft:stone' }] });
  assert.strictEqual(r.matched, 1);
  assert.deepStrictEqual(idsOf(doc), ['minecraft:stone', 'minecraft:stone']);
  assert.strictEqual(val(itemsOf(doc).v[0], 'Count').v, 5);
  assert.ok(fld(itemsOf(doc).v[0], 'tag')); 
});

ok('新格式容器：count/components 保留', () => {
  const doc = chunkWith([stackNew('minecraft:diamond_sword', 1, [C('minecraft:damage', N(T.INT, 50))])]);
  const r = ir.replaceInChunk(doc, { rules: [{ from: 'diamond_sword', to: 'minecraft:iron_sword' }] });
  assert.strictEqual(r.matched, 1);
  const s = itemsOf(doc).v[0];
  assert.strictEqual(val(s, 'id').v, 'minecraft:iron_sword');
  assert.strictEqual(val(val(s, 'components'), 'minecraft:damage').v, 50);
});

ok('delete 模式：从容器列表移除堆栈', () => {
  const doc = chunkWith([stackOld('minecraft:dirt', 1), stackOld('minecraft:stone', 2), stackOld('minecraft:dirt', 3)]);
  const r = ir.replaceInChunk(doc, { rules: [{ from: 'dirt', mode: 'delete' }] });
  assert.strictEqual(r.matched, 2);
  assert.deepStrictEqual(idsOf(doc), ['minecraft:stone']);
});

ok('多规则一次执行', () => {
  const doc = chunkWith([stackOld('minecraft:dirt', 1), stackOld('minecraft:cobblestone', 1), stackOld('minecraft:stone', 1)]);
  const r = ir.replaceInChunk(doc, { rules: [
    { from: 'dirt', to: 'minecraft:coarse_dirt' },
    { from: 'cobblestone', mode: 'delete' },
  ] });
  assert.strictEqual(r.matched, 2);
  assert.deepStrictEqual(idsOf(doc), ['minecraft:coarse_dirt', 'minecraft:stone']);
});

ok('玩家数据 Inventory / EnderItems 替换', () => {
  const doc = { rootName: '', root: N(T.COMPOUND, [
    C('Inventory', N(T.LIST, [stackOld('minecraft:dirt', 7)])),
    C('EnderItems', N(T.LIST, [stackOld('minecraft:dirt', 9)])),
  ]) };
  const r = ir.replaceInPlayer(doc, { rules: [{ from: 'dirt', to: 'minecraft:grass' }] });
  assert.strictEqual(r.matched, 2);
  assert.strictEqual(val(val(doc.root, 'Inventory').v[0], 'id').v, 'minecraft:grass');
  assert.strictEqual(val(val(doc.root, 'EnderItems').v[0], 'id').v, 'minecraft:grass');
});

ok('区块掉落物实体 Item 替换', () => {
  const doc = { rootName: '', root: N(T.COMPOUND, [
    C('entities', N(T.LIST, [
      N(T.COMPOUND, [C('id', N(T.STRING, 'minecraft:item')), C('Item', stackOld('minecraft:dirt', 1))]),
    ])),
  ]) };
  const r = ir.replaceInChunk(doc, { rules: [{ from: 'dirt', to: 'minecraft:stone' }] });
  assert.strictEqual(r.matched, 1);
  const item = val(val(doc.root, 'entities').v[0], 'Item');
  assert.strictEqual(val(item, 'id').v, 'minecraft:stone');
});

ok('区块掉落物 delete 删除整个实体', () => {
  const doc = { rootName: '', root: N(T.COMPOUND, [
    C('entities', N(T.LIST, [
      N(T.COMPOUND, [C('id', N(T.STRING, 'minecraft:item')), C('Item', stackOld('minecraft:dirt', 1))]),
      N(T.COMPOUND, [C('id', N(T.STRING, 'minecraft:item')), C('Item', stackOld('minecraft:stone', 1))]),
    ])),
  ]) };
  const r = ir.replaceInChunk(doc, { rules: [{ from: 'dirt', mode: 'delete' }] });
  assert.strictEqual(r.matched, 1);
  assert.strictEqual(val(doc.root, 'entities').v.length, 1); 
});

console.log(`\n结果：${pass} 通过 / ${fail} 失败 / 共 ${pass + fail}`);
process.exit(fail ? 1 : 0);
