'use strict';
const assert = require('assert');
const path = require('path');
const zlib = require('zlib');
const nbt = require('../main/nbt-editor');
const anvil = require('../main/anvil');
const we = require('../main/world-editor');

let pass = 0, fail = 0;
function ok(name, fn) {
  try { fn(); console.log('PASS  ' + name); pass++; }
  catch (e) { console.error('FAIL  ' + name + ' → ' + (e.stack || e.message)); fail++; }
}
const T = nbt.T;
const C = (k, n) => ({ k, n });
const N = (t, v) => ({ t, v });

function memFS() {
  const map = new Map();
  const norm = (p) => path.posix.normalize(p);
  const deps = {
    exists: (p) => map.has(norm(p)),
    readFile: (p) => { const v = map.get(norm(p)); if (!Buffer.isBuffer(v)) throw new Error('不是文件: ' + p); return v; },
    writeFile: (p, b) => map.set(norm(p), Buffer.from(b)),
    copyFile: (a, b) => map.set(norm(b), Buffer.from(map.get(norm(a)))),
    mkdir: (p) => { map.set(norm(p), {}); },
    readDir: (p) => {
      const prefix = norm(p).replace(/\/$/, '') + '/';
      const out = [];
      for (const [k, v] of map) {
        if (!k.startsWith(prefix)) continue;
        const rest = k.slice(prefix.length);
        if (!rest.includes('/')) out.push({ name: rest, isDirectory: () => !Buffer.isBuffer(v), isFile: () => Buffer.isBuffer(v) });
      }
      return out;
    },
    rm: (p) => { const pre = norm(p); for (const k of Array.from(map.keys())) if (k === pre || k.startsWith(pre + '/')) map.delete(k); },
    stat: (p) => ({ size: map.get(norm(p)).length }),
    _map: map,
    _set: (p, v) => map.set(norm(p), v),
  };
  return deps;
}

function chunkDoc(cx, cz, inhabited, paletteIds) {
  const pal = (paletteIds || []).map((id) => N(T.STRING, id));
  return { rootName: '', root: N(T.COMPOUND, [
    C('xPos', N(T.INT, cx)), C('zPos', N(T.INT, cz)),
    C('InhabitedTime', N(T.LONG, String(inhabited))),
    C('sections', N(T.LIST, [
      N(T.COMPOUND, [
        C('Y', N(T.BYTE, 0)),
        C('block_states', N(T.COMPOUND, [C('palette', N(T.LIST, pal))])),
      ]),
    ])),
  ]) };
}
function buildRegionBuf(chunks) {
  const SECTOR = 4096;
  const packed = chunks.map((c) => {
    const raw = nbt.serializeDoc(c.doc); const comp = zlib.gzipSync(raw); const len = comp.length + 1;
    const p = Buffer.allocUnsafe(5 + comp.length); p.writeUInt32BE(len, 0); p[4] = 1; comp.copy(p, 5);
    return { ...c, payload: p };
  });
  let cursor = 2;
  const placed = packed.map((p) => { const s = Math.ceil(p.payload.length / SECTOR); const r = { ...p, sectorOffset: cursor, sectors: s }; cursor += s; return r; });
  const buf = Buffer.alloc(cursor * SECTOR);
  for (const p of placed) { buf.writeUInt32BE(((p.sectorOffset << 8) | p.sectors) >>> 0, p.index * 4); buf.writeUInt32BE(1700000000, 4096 + p.index * 4); p.payload.copy(buf, p.sectorOffset * SECTOR); }
  return buf;
}

console.log('=== 存档编辑器整合层测试 ===\n');

ok('analyze 只读分析世界', () => {
  const fs = memFS();
  const src = '/world1';
  fs.mkdir(src); fs.mkdir(src + '/region');
  const buf = buildRegionBuf([
    { index: anvil.chunkIndex(0, 0), doc: chunkDoc(0, 0, 0, ['minecraft:stone', 'minecraft:dirt']) },
    { index: anvil.chunkIndex(5, 5), doc: chunkDoc(5, 5, 500, ['minecraft:grass_block', 'minecraft:dirt']) },
  ]);
  fs._set(src + '/region/r.0.0.mca', buf);
  const r = we.analyze(src, {}, fs);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.chunks, 2);
  assert.ok(r.topBlocks.find((b) => b.id === 'minecraft:dirt'));
  assert.strictEqual(fs.readFile(src + '/region/r.0.0.mca').length, buf.length);
});

ok('apply 方块替换：只改副本，原档不变', () => {
  const fs = memFS();
  const src = '/world2', dst = '/world2-edit';
  fs.mkdir(src); fs.mkdir(src + '/region');
  const buf = buildRegionBuf([{ index: 0, doc: chunkDoc(0, 0, 100, ['minecraft:dirt', 'minecraft:stone']) }]);
  fs._set(src + '/region/r.0.0.mca', buf);
  const origFirstByte = buf[2 * 4096 + 4]; 
  const r = we.apply(src, dst, [{ type: 'block', rules: [{ from: 'dirt', to: 'minecraft:stone' }] }], fs);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.steps[0].blockMatched, 1);
  const dstBuf = fs.readFile(dst + '/region/r.0.0.mca');
  const metas = anvil.listChunks(dstBuf, 0, 0);
  const sec = anvil.readChunk(dstBuf, metas[0]).root.v.find((x) => x.k === 'sections').n.v[0];
  const ids = sec.v.find((x) => x.k === 'block_states').n.v.find((x) => x.k === 'palette').n.v.map((e) => e.v);
  assert.deepStrictEqual(ids, ['minecraft:stone', 'minecraft:stone']);
  assert.strictEqual(fs.readFile(src + '/region/r.0.0.mca')[2 * 4096 + 4], origFirstByte);
});

ok('apply 拒绝输出=源目录', () => {
  const fs = memFS();
  fs.mkdir('/w');
  const r = we.apply('/w', '/w', [], fs);
  assert.strictEqual(r.ok, false);
  assert.match(r.error, /不能等于/);
});

ok('apply 瘦身：删除低活跃区块，保护出生点', () => {
  const fs = memFS();
  const src = '/world3', dst = '/world3-slim';
  fs.mkdir(src); fs.mkdir(src + '/region');
  const buf = buildRegionBuf([
    { index: anvil.chunkIndex(0, 0), doc: chunkDoc(0, 0, 0, ['minecraft:stone']) },
    { index: anvil.chunkIndex(15, 15), doc: chunkDoc(15, 15, 0, ['minecraft:stone']) },
    { index: anvil.chunkIndex(20, 20), doc: chunkDoc(20, 20, 900, ['minecraft:stone']) },
  ]);
  fs._set(src + '/region/r.0.0.mca', buf);
  const r = we.apply(src, dst, [{ type: 'slim', threshold: 100, protectRadius: 2 }], fs);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.steps[0].deletedChunks, 1); 
  const dstBuf = fs.readFile(dst + '/region/r.0.0.mca');
  const metas = anvil.listChunks(dstBuf, 0, 0);
  assert.strictEqual(metas.length, 2); 
});

ok('previewSlim 只读估算', () => {
  const fs = memFS();
  const src = '/world4';
  fs.mkdir(src); fs.mkdir(src + '/region');
  const buf = buildRegionBuf([
    { index: anvil.chunkIndex(0, 0), doc: chunkDoc(0, 0, 0, ['minecraft:stone']) },
    { index: anvil.chunkIndex(15, 15), doc: chunkDoc(15, 15, 0, ['minecraft:stone']) },
  ]);
  fs._set(src + '/region/r.0.0.mca', buf);
  const p = we.previewSlim(src, { threshold: 0, protectRadius: 2 }, fs);
  assert.strictEqual(p.deleteCount, 1);
  assert.ok(p.freeBytes > 0);
  assert.ok(p.humanFree);
  assert.strictEqual(fs.readFile(src + '/region/r.0.0.mca').length, buf.length);
});

console.log(`\n结果：${pass} 通过 / ${fail} 失败 / 共 ${pass + fail}`);
process.exit(fail ? 1 : 0);
