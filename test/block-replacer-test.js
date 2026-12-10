'use strict';
const assert = require('assert');
const nbt = require('../main/nbt-editor');
const br = require('../main/block-replacer');

let pass = 0, fail = 0;
function ok(name, fn) {
  try { fn(); console.log('PASS  ' + name); pass++; }
  catch (e) { console.error('FAIL  ' + name + ' → ' + e.message); fail++; }
}
const T = nbt.T;
const C = (k, n) => ({ k, n });
const N = (t, v) => ({ t, v });
function modernChunk(paletteEntries) {
  const palette = paletteEntries.map((p) => {
    if (typeof p === 'string') return N(T.STRING, p);
    return N(T.COMPOUND, [
      C('id', N(T.STRING, p.id)),
      C('properties', N(T.COMPOUND, Object.keys(p.props || {}).map((k) => C(k, N(T.STRING, p.props[k]))))),
    ]);
  });
  return {
    rootName: '',
    root: N(T.COMPOUND, [
      C('DataVersion', N(T.INT, 3578)),
      C('sections', N(T.LIST, [
        N(T.COMPOUND, [
          C('Y', N(T.BYTE, 0)),
          C('block_states', N(T.COMPOUND, [
            C('palette', N(T.LIST, palette)),
            C('data', N(T.LONG_ARRAY, ['0', '1', '2'])),
          ])),
        ]),
      ])),
    ]),
  };
}
function palIds(doc) {
  const sec = doc.root.v.find((x) => x.k === 'sections').n.v[0];
  const pal = sec.v.find((x) => x.k === 'block_states').n.v.find((x) => x.k === 'palette').n;
  return pal.v.map((e) => e.t === T.STRING ? e.v : e.v.find((x) => x.k === 'id').n.v);
}

console.log('=== 方块替换引擎测试 ===\n');

ok('paletteId 读取 compound 与 string', () => {
  assert.strictEqual(br.paletteId(N(T.STRING, 'minecraft:stone')), 'minecraft:stone');
  assert.strictEqual(br.paletteId(N(T.COMPOUND, [C('id', N(T.STRING, 'minecraft:oak_log'))])), 'minecraft:oak_log');
});

ok('matchId 精确/省略前缀匹配', () => {
  assert.strictEqual(br.matchId('minecraft:dirt', 'minecraft:dirt'), true);
  assert.strictEqual(br.matchId('minecraft:dirt', 'dirt'), true);
  assert.strictEqual(br.matchId('minecraft:stone', 'dirt'), false);
  assert.strictEqual(br.matchId('anything', '*'), true);
});

ok('现代格式：替换 dirt → stone，只改 palette', () => {
  const doc = modernChunk(['minecraft:stone', 'minecraft:dirt', 'minecraft:grass_block']);
  const before = palIds(doc);
  const r = br.replaceInChunk(doc, { rules: [{ from: 'minecraft:dirt', to: 'minecraft:stone' }] });
  assert.strictEqual(r.changed, true);
  assert.strictEqual(r.matched, 1);
  assert.deepStrictEqual(palIds(doc), ['minecraft:stone', 'minecraft:stone', 'minecraft:grass_block']);
  const data = doc.root.v.find((x) => x.k === 'sections').n.v[0].v.find((x) => x.k === 'block_states').n.v.find((x) => x.k === 'data').n;
  assert.deepStrictEqual(data.v, ['0', '1', '2']);
});

ok('delete 模式：替换为 air', () => {
  const doc = modernChunk(['minecraft:stone', 'minecraft:dirt']);
  const r = br.replaceInChunk(doc, { rules: [{ from: 'dirt', mode: 'delete' }] });
  assert.strictEqual(r.matched, 1);
  assert.strictEqual(palIds(doc)[1], 'minecraft:air');
});

ok('带属性方块替换保留 properties', () => {
  const doc = modernChunk([
    { id: 'minecraft:oak_log', props: { axis: 'x' } },
    'minecraft:dirt',
  ]);
  br.replaceInChunk(doc, { rules: [{ from: 'oak_log', to: 'minecraft:birch_log' }] });
  const sec = doc.root.v.find((x) => x.k === 'sections').n.v[0];
  const pal = sec.v.find((x) => x.k === 'block_states').n.v.find((x) => x.k === 'palette').n;
  const log = pal.v[0];
  assert.strictEqual(log.v.find((x) => x.k === 'id').n.v, 'minecraft:birch_log');
  assert.strictEqual(log.v.find((x) => x.k === 'properties').n.v.find((x) => x.k === 'axis').n.v, 'x');
});

ok('多规则一次执行', () => {
  const doc = modernChunk(['minecraft:stone', 'minecraft:dirt', 'minecraft:gravel']);
  const r = br.replaceInChunk(doc, { rules: [
    { from: 'dirt', to: 'minecraft:coarse_dirt' },
    { from: 'gravel', mode: 'delete' },
  ] });
  assert.strictEqual(r.matched, 2);
  assert.deepStrictEqual(palIds(doc), ['minecraft:stone', 'minecraft:coarse_dirt', 'minecraft:air']);
  assert.strictEqual(r.byRule[0].count, 1);
  assert.strictEqual(r.byRule[1].count, 1);
});

ok('旧格式 Level.Sections 也能识别', () => {
  const doc = {
    rootName: '',
    root: N(T.COMPOUND, [
      C('Level', N(T.COMPOUND, [
        C('Sections', N(T.LIST, [
          N(T.COMPOUND, [
            C('block_states', N(T.COMPOUND, [
              C('palette', N(T.LIST, [N(T.STRING, 'minecraft:dirt')])),
            ])),
          ]),
        ])),
      ])),
    ]),
  };
  const r = br.replaceInChunk(doc, { rules: [{ from: 'dirt', to: 'minecraft:stone' }] });
  assert.strictEqual(r.matched, 1);
});

ok('旧版数字 ID：Blocks byte array 替换', () => {
  const blocks = Buffer.from([1, 3, 3, 4, 3]); 
  const doc = {
    rootName: '',
    root: N(T.COMPOUND, [
      C('Level', N(T.COMPOUND, [
        C('Sections', N(T.LIST, [
          N(T.COMPOUND, [
            C('Blocks', N(T.BYTE_ARRAY, blocks.toString('base64'))),
            C('Data', N(T.BYTE_ARRAY, Buffer.alloc(5).toString('base64'))),
          ]),
        ])),
      ])),
    ]),
  };
  const r = br.replaceInChunk(doc, { rules: [{ from: 'dirt', to: 'stone' }] });
  assert.strictEqual(r.matched, 3);
  const sec = doc.root.v.find((x) => x.k === 'Level').n.v.find((x) => x.k === 'Sections').n.v[0];
  const arr = Buffer.from(sec.v.find((x) => x.k === 'Blocks').n.v, 'base64');
  assert.deepStrictEqual(Array.from(arr), [1, 1, 1, 4, 1]);
});

ok('inspectChunk 统计匹配调色板项', () => {
  const doc = modernChunk(['minecraft:stone', 'minecraft:dirt', 'minecraft:dirt']);
  const info = br.inspectChunk(doc, 'dirt');
  assert.strictEqual(info.sections, 1);
  assert.strictEqual(info.matchedEntries, 2);
});

console.log(`\n结果：${pass} 通过 / ${fail} 失败 / 共 ${pass + fail}`);
process.exit(fail ? 1 : 0);
