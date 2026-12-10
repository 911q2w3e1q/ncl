'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const anvil = require('../main/anvil');
const nbt = require('../main/nbt-editor');

let pass = 0, fail = 0;
function ok(name, fn) {
  try { fn(); console.log('PASS  ' + name); pass++; }
  catch (e) { console.error('FAIL  ' + name + ' → ' + e.message); fail++; }
}

const C = (name, node) => ({ k: name, n: node });
const node = (t, v) => ({ t, v });
function makeChunkDoc(x, z, inhabited) {
  return {
    rootName: '',
    root: { t: nbt.T.COMPOUND, v: [
      C('xPos', node(nbt.T.INT, x)),
      C('zPos', node(nbt.T.INT, z)),
      C('InhabitedTime', node(nbt.T.LONG, String(inhabited))),
      C('Level', node(nbt.T.COMPOUND, [
        C('xPos', node(nbt.T.INT, x)),
        C('Sections', node(nbt.T.LIST, [])),
      ])),
    ] },
  };
}
function field(doc, name) {
  const e = doc.root.v.find((x) => x.k === name);
  return e ? e.n.v : undefined;
}

function buildRegion(chunks) {
  const SECTOR = 4096, HEADER = 8192;
  const packed = chunks.map((c) => {
    const raw = nbt.serializeDoc(c.doc);
    const comp = c.compression === 2 ? zlib.deflateSync(raw) : zlib.gzipSync(raw);
    const len = comp.length + 1;
    const payload = Buffer.allocUnsafe(4 + 1 + comp.length);
    payload.writeUInt32BE(len, 0);
    payload[4] = c.compression === 2 ? 2 : 1;
    comp.copy(payload, 5);
    return { ...c, payload };
  });
  let cursor = 2;
  const placed = packed.map((p) => {
    const sectors = Math.ceil(p.payload.length / SECTOR);
    const r = { ...p, sectorOffset: cursor, sectors };
    cursor += sectors;
    return r;
  });
  const buf = Buffer.alloc(cursor * SECTOR);
  for (const p of placed) {
    buf.writeUInt32BE(((p.sectorOffset << 8) | p.sectors) >>> 0, p.index * 4);
    buf.writeUInt32BE(1700000000, SECTOR + p.index * 4);
    p.payload.copy(buf, p.sectorOffset * SECTOR);
  }
  return buf;
}

console.log('=== Anvil 模块测试 ===\n');

ok('regionFileName / chunkIndex 坐标换算', () => {
  assert.strictEqual(anvil.regionFileName(5, 10), 'r.0.0.mca');
  assert.strictEqual(anvil.regionFileName(35, -3), 'r.1.-1.mca');
  assert.strictEqual(anvil.chunkIndex(0, 0), 0);
  assert.strictEqual(anvil.chunkIndex(31, 31), 1023);
  assert.strictEqual(anvil.chunkIndex(32, 0), 0);
});

ok('parseRegionName 解析区域坐标', () => {
  assert.deepStrictEqual(anvil.parseRegionName('r.-2.3.mca'), { rx: -2, rz: 3 });
  assert.strictEqual(anvil.parseRegionName('level.dat'), null);
});

ok('listChunks 正确列出区块元信息', () => {
  const buf = buildRegion([
    { index: 0, doc: makeChunkDoc(0, 0, 100), compression: 1 },
    { index: 5, doc: makeChunkDoc(5, 0, 200), compression: 2 },
  ]);
  const metas = anvil.listChunks(buf, 0, 0);
  assert.strictEqual(metas.length, 2);
  assert.strictEqual(metas[0].cx, 0);
  assert.strictEqual(metas[0].cz, 0);
  assert.strictEqual(metas[1].cx, 5);
  assert.strictEqual(metas[1].compression, 2);
});

ok('readChunk gzip 往返', () => {
  const doc = makeChunkDoc(3, 7, 999);
  const buf = buildRegion([{ index: anvil.chunkIndex(3, 7), doc, compression: 1 }]);
  const metas = anvil.listChunks(buf, 0, 0);
  const got = anvil.readChunk(buf, metas[0]);
  const x = { value: field(got, 'xPos') };
  assert.strictEqual(x.value, 3);
});

ok('readChunk zlib 往返', () => {
  const doc = makeChunkDoc(9, 9, 555);
  const buf = buildRegion([{ index: anvil.chunkIndex(9, 9), doc, compression: 2 }]);
  const metas = anvil.listChunks(buf, 0, 0);
  const got = anvil.readChunk(buf, metas[0]);
  const ih = { value: field(got, 'InhabitedTime') };
  assert.strictEqual(ih.value, '555');
});

ok('rebuildRegion 修改一个区块后读回正确', () => {
  const buf = buildRegion([
    { index: 0, doc: makeChunkDoc(0, 0, 100), compression: 1 },
    { index: 1, doc: makeChunkDoc(1, 0, 200), compression: 1 },
  ]);
  const changed = makeChunkDoc(0, 0, 88888);
  const out = anvil.rebuildRegion(buf, 0, 0, new Map([[0, changed]]));
  const metas = anvil.listChunks(out, 0, 0);
  assert.strictEqual(metas.length, 2);
  const got = anvil.readChunk(out, metas.find((m) => m.index === 0));
  assert.strictEqual(field(got, 'InhabitedTime'), '88888');
  const got2 = anvil.readChunk(out, metas.find((m) => m.index === 1));
  assert.strictEqual(field(got2, 'InhabitedTime'), '200');
});

ok('rebuildRegion 删除区块', () => {
  const buf = buildRegion([
    { index: 0, doc: makeChunkDoc(0, 0, 100), compression: 1 },
    { index: 1, doc: makeChunkDoc(1, 0, 200), compression: 1 },
  ]);
  const out = anvil.rebuildRegion(buf, 0, 0, new Map([[0, null]]));
  const metas = anvil.listChunks(out, 0, 0);
  assert.strictEqual(metas.length, 1);
  assert.strictEqual(metas[0].index, 1);
});

ok('rebuildRegion 追加新区块', () => {
  const buf = buildRegion([{ index: 0, doc: makeChunkDoc(0, 0, 100), compression: 1 }]);
  const out = anvil.rebuildRegion(buf, 0, 0, new Map([[42, makeChunkDoc(10, 1, 777)]]));
  const metas = anvil.listChunks(out, 0, 0);
  assert.strictEqual(metas.length, 2);
  const got = anvil.readChunk(out, metas.find((m) => m.index === 42));
  assert.strictEqual(field(got, 'InhabitedTime'), '777');
});

ok('safeRegionFile 拒绝路径逃逸', () => {
  const wd = path.join(os.tmpdir(), 'ncl-world-test');
  assert.throws(() => anvil.safeRegionFile(wd, 'region', '../evil.mca'), /逃逸|非法/);
  assert.throws(() => anvil.safeRegionFile(wd, 'region', 'level.dat'), /非法 region/);
});

ok('writeRegionAtomic 原子写盘 + 读回', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-anvil-'));
  const file = path.join(dir, 'r.0.0.mca');
  const buf = buildRegion([{ index: 0, doc: makeChunkDoc(0, 0, 12345), compression: 1 }]);
  anvil.writeRegionAtomic(file, buf);
  const got = anvil.readRegion(file);
  const metas = anvil.listChunks(got, 0, 0);
  assert.strictEqual(field(anvil.readChunk(got, metas[0]), 'InhabitedTime'), '12345');
  fs.rmSync(dir, { recursive: true, force: true });
});

console.log(`\n结果：${pass} 通过 / ${fail} 失败 / 共 ${pass + fail}`);
process.exit(fail ? 1 : 0);
