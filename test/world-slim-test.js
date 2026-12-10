'use strict';
const assert = require('assert');
const nbt = require('../main/nbt-editor');
const anvil = require('../main/anvil');
const slim = require('../main/world-slim');

let pass = 0, fail = 0;
function ok(name, fn) {
  try { fn(); console.log('PASS  ' + name); pass++; }
  catch (e) { console.error('FAIL  ' + name + ' → ' + (e.stack || e.message)); fail++; }
}
const T = nbt.T;
const C = (k, n) => ({ k, n });
const N = (t, v) => ({ t, v });
function chunkDoc(cx, cz, inhabited) {
  return { rootName: '', root: N(T.COMPOUND, [
    C('xPos', N(T.INT, cx)), C('zPos', N(T.INT, cz)),
    C('InhabitedTime', N(T.LONG, String(inhabited))),
  ]) };
}
function buildRegion(chunks) {
  const SECTOR = 4096, HEADER = 8192;
  const packed = chunks.map((c) => {
    const raw = nbt.serializeDoc(c.doc);
    const zlib = require('zlib'); const comp = zlib.gzipSync(raw); const len = comp.length + 1;
    const p = Buffer.allocUnsafe(5 + comp.length); p.writeUInt32BE(len, 0); p[4] = 1; comp.copy(p, 5);
    return { ...c, payload: p };
  });
  let cursor = 2;
  const placed = packed.map((p) => { const s = Math.ceil(p.payload.length / SECTOR); const r = { ...p, sectorOffset: cursor, sectors: s }; cursor += s; return r; });
  const buf = Buffer.alloc(cursor * SECTOR);
  for (const p of placed) { buf.writeUInt32BE(((p.sectorOffset << 8) | p.sectors) >>> 0, p.index * 4); buf.writeUInt32BE(1700000000, SECTOR + p.index * 4); p.payload.copy(buf, p.sectorOffset * SECTOR); }
  return buf;
}

console.log('=== 存档瘦身引擎测试 ===\n');

ok('inhabitedOf 读取 Long 与缺省', () => {
  assert.strictEqual(slim.inhabitedOf(chunkDoc(0, 0, 12345)), 12345);
  assert.strictEqual(slim.inhabitedOf({ rootName: '', root: N(T.COMPOUND, []) }), 0);
});

ok('chunkPos 读取坐标', () => {
  assert.deepStrictEqual(slim.chunkPos(chunkDoc(-5, 9, 1)), { x: -5, z: 9 });
});

ok('scanRegionDir：阈值判断 + 出生点保护', () => {
  const buf = buildRegion([
    { index: anvil.chunkIndex(0, 0), doc: chunkDoc(0, 0, 0) },      
    { index: anvil.chunkIndex(10, 10), doc: chunkDoc(10, 10, 0) },  
    { index: anvil.chunkIndex(20, 20), doc: chunkDoc(20, 20, 500) },
  ]);
  const deps = {
    readBytes: () => buf,
    listRegionFiles: () => [{ name: 'r.0.0.mca', path: 'x', rx: 0, rz: 0 }],
  };
  const orig = anvil.listRegionFiles;
  anvil.listRegionFiles = deps.listRegionFiles;
  try {
    const r = slim.scanRegionDir('/fake', 'region', { threshold: 100, protectRadius: 2 }, { readBytes: deps.readBytes });
    assert.strictEqual(r.totalChunks, 3);
    const chunks = r.files[0].chunks;
    const c00 = chunks.find((c) => c.cx === 0 && c.cz === 0);
    const c10 = chunks.find((c) => c.cx === 10 && c.cz === 10);
    const c20 = chunks.find((c) => c.cx === 20 && c.cz === 20);
    assert.strictEqual(c00.deletable, false); assert.strictEqual(c00.keepReason, '出生点保护区');
    assert.strictEqual(c10.deletable, true);
    assert.strictEqual(c20.deletable, false); assert.strictEqual(c20.keepReason, '活跃区块');
  } finally { anvil.listRegionFiles = orig; }
});

ok('scanRegionDir：解析失败的区块保留', () => {
  const buf = buildRegion([{ index: anvil.chunkIndex(10, 10), doc: chunkDoc(10, 10, 0) }]);
  buf[2 * 4096 + 4] = 99;
  const orig = anvil.listRegionFiles;
  anvil.listRegionFiles = () => [{ name: 'r.0.0.mca', path: 'x', rx: 0, rz: 0 }];
  try {
    const r = slim.scanRegionDir('/fake', 'region', { threshold: 0, protectRadius: 0 }, { readBytes: () => buf });
    const c = r.files[0].chunks[0];
    assert.strictEqual(c.deletable, false);
    assert.strictEqual(c.keepReason, '无法解析（保留）');
  } finally { anvil.listRegionFiles = orig; }
});

ok('buildSlimPlan：三文件锁步', () => {
  const buf = buildRegion([
    { index: anvil.chunkIndex(0, 0), doc: chunkDoc(0, 0, 0) },
    { index: anvil.chunkIndex(15, 15), doc: chunkDoc(15, 15, 0) },
  ]);
  const orig = anvil.listRegionFiles;
  anvil.listRegionFiles = (wd, dir) => [{ name: 'r.0.0.mca', path: 'x', rx: 0, rz: 0 }];
  try {
    const plan = slim.buildSlimPlan('/fake', { threshold: 0, protectRadius: 2 }, { readBytes: () => buf });
    assert.strictEqual(plan.plan.length, 3); 
    const dirs = plan.plan.map((p) => p.dir).sort();
    assert.deepStrictEqual(dirs, ['entities', 'poi', 'region']);
    for (const p of plan.plan) assert.deepStrictEqual(p.indexes, [anvil.chunkIndex(15, 15)]);
  } finally { anvil.listRegionFiles = orig; }
});

ok('humanSize 格式化', () => {
  assert.strictEqual(slim.humanSize(512), '512 B');
  assert.strictEqual(slim.humanSize(2048), '2.0 KB');
  assert.strictEqual(slim.humanSize(5 * 1048576), '5.0 MB');
});

console.log(`\n结果：${pass} 通过 / ${fail} 失败 / 共 ${pass + fail}`);
process.exit(fail ? 1 : 0);
