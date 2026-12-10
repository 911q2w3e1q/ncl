'use strict';
const assert = require('assert');
const path = require('path');
const zlib = require('zlib');
const nbt = require('../main/nbt-editor');
const anvil = require('../main/anvil');
const mc = require('../main/mod-content');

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
  return {
    exists: (p) => map.has(norm(p)),
    readFile: (p) => { const v = map.get(norm(p)); if (!Buffer.isBuffer(v)) throw new Error('不是文件: ' + p); return v; },
    readDir: (p) => {
      const pre = norm(p).replace(/\/$/, '') + '/';
      const out = [];
      for (const [k, v] of map) {
        if (!k.startsWith(pre)) continue;
        const rest = k.slice(pre.length);
        if (!rest.includes('/')) out.push({ name: rest, isDirectory: () => !Buffer.isBuffer(v), isFile: () => Buffer.isBuffer(v) });
      }
      return out;
    },
    stat: (p) => ({ size: (map.get(norm(p)) || Buffer.alloc(0)).length }),
    _set: (p, v) => map.set(norm(p), v),
    _map: map,
  };
}

function chunkDoc(paletteIds) {
  const pal = (paletteIds || []).map((id) => N(T.STRING, id));
  return { rootName: '', root: N(T.COMPOUND, [
    C('sections', N(T.LIST, [ N(T.COMPOUND, [ C('block_states', N(T.COMPOUND, [C('palette', N(T.LIST, pal))])) ]) ])),
  ]) };
}
function buildRegionBuf(chunks) {
  const SECTOR = 4096;
  const packed = chunks.map((c) => {
    const comp = zlib.gzipSync(nbt.serializeDoc(c.doc));
    const len = comp.length + 1;
    const p = Buffer.allocUnsafe(5 + comp.length); p.writeUInt32BE(len, 0); p[4] = 1; comp.copy(p, 5);
    return { ...c, payload: p };
  });
  let cursor = 2;
  const placed = packed.map((p) => { const s = Math.ceil(p.payload.length / SECTOR); const r = { ...p, sectorOffset: cursor, sectors: s }; cursor += s; return r; });
  const buf = Buffer.alloc(cursor * SECTOR);
  for (const p of placed) { buf.writeUInt32BE(((p.sectorOffset << 8) | p.sectors) >>> 0, p.index * 4); buf.writeUInt32BE(1700000000, 4096 + p.index * 4); p.payload.copy(buf, p.sectorOffset * SECTOR); }
  return buf;
}

console.log('=== 非原版内容检测测试 ===\n');

ok('isVanillaId：正确区分原版/模组/数字ID', () => {
  assert.strictEqual(mc.isVanillaId('minecraft:stone'), true);
  assert.strictEqual(mc.isVanillaId('stone'), true);
  assert.strictEqual(mc.isVanillaId('1'), true);
  assert.strictEqual(mc.isVanillaId('twilightforest:twilight_oak_log'), false);
  assert.strictEqual(mc.isVanillaId('botania:mana_table'), false);
  assert.strictEqual(mc.isVanillaId(null), true);
});

ok('splitId：拆命名空间与路径', () => {
  assert.deepStrictEqual(mc.splitId('minecraft:stone'), { ns: 'minecraft', path: 'stone' });
  assert.deepStrictEqual(mc.splitId('TwilightForest:Twilight_Oak'), { ns: 'twilightforest', path: 'Twilight_Oak' });
  assert.deepStrictEqual(mc.splitId('stone'), { ns: 'minecraft', path: 'stone' });
});

ok('langKeys：覆盖 1.13+ 与旧版写法', () => {
  const keys = mc.langKeys('twilightforest:twilight_oak_log');
  assert.ok(keys.includes('block.twilightforest.twilight_oak_log'));
  assert.ok(keys.includes('item.twilightforest.twilight_oak_log'));
  assert.ok(keys.includes('tile.twilight_oak_log.name'));
});

ok('extractModName：解析 fabric / forge / mcmod 元数据', () => {
  assert.strictEqual(mc.extractModName('{"id":"twilightforest","name":"The Twilight Forest"}', 'fabric.mod.json'), 'The Twilight Forest');
  assert.strictEqual(mc.extractModName('modId="botania"\ndisplayName="Botania"', 'META-INF/mods.toml'), 'Botania');
  assert.strictEqual(mc.extractModName('[{"modid":"test","name":"测试模组"}]', 'mcmod.info'), '测试模组');
});

ok('buildLangMap + translateId：从语言文件读中文', () => {
  const jars = ['/mods/a.jar'];
  const zipData = {
    '/mods/a.jar': {
      'fabric.mod.json': '{"id":"twilightforest","name":"暮色森林"}',
      'assets/twilightforest/lang/zh_cn.json': JSON.stringify({ 'block.twilightforest.twilight_oak_log': '暮色橡木原木' }),
      'assets/twilightforest/lang/en_us.json': JSON.stringify({ 'block.twilightforest.twilight_oak_log': 'Twilight Oak Log' }),
    },
  };
  const deps = mc.makeDeps({
    exists: (p) => p === '/mods',
    listJars: () => jars,
    readZipNames: (j) => Object.keys(zipData[j] || {}),
    readZipEntry: (j, e) => (zipData[j] && zipData[j][e]) || null,
  });
  const res = mc.buildLangMap('/mods', deps);
  assert.strictEqual(res.jars, 1);
  assert.strictEqual(res.mods[0].name, '暮色森林');
  const t = mc.translateId('twilightforest:twilight_oak_log', res.map);
  assert.strictEqual(t.name, '暮色橡木原木');
  assert.strictEqual(t.lang, 'zh');
});

ok('translateId：无中文时英文兜底，都没则 null', () => {
  const map = { 'item.botania:mana_table': { zh: '', en: 'Mana Table', mod: '' } };
  const map2 = {};
  for (const k of mc.langKeys('botania:mana_table')) if (k === 'item.botania.mana_table') map2[k] = { zh: '', en: 'Mana Table', mod: '' };
  const t = mc.translateId('botania:mana_table', map2);
  assert.strictEqual(t.name, 'Mana Table');
  assert.strictEqual(t.lang, 'en');
  assert.strictEqual(mc.translateId('xxx:unknown_thing', {}), null);
});

ok('toModList：只列非原版、按次数排序、带翻译', () => {
  const counts = { 'minecraft:stone': 50, 'twilightforest:twilight_oak_log': 3, 'botania:mana_table': 7 };
  const map = {};
  for (const k of mc.langKeys('botania:mana_table')) if (k === 'block.botania.mana_table') map[k] = { zh: '魔力台', en: '', mod: '' };
  const list = mc.toModList(counts, map, 'block');
  assert.strictEqual(list.length, 2); 
  assert.strictEqual(list[0].id, 'botania:mana_table'); 
  assert.strictEqual(list[0].zh, '魔力台');
  assert.strictEqual(list[1].ns, 'twilightforest');
});

ok('scanIds + detect：端到端扫描含模组方块的存档', () => {
  const fs = memFS();
  const src = '/game/saves/modworld';
  fs._set(src, {});
  fs._set(src + '/region', {});
  fs._set(src + '/region/r.0.0.mca', buildRegionBuf([
    { index: anvil.chunkIndex(0, 0), doc: chunkDoc(['minecraft:stone', 'minecraft:dirt']) },
    { index: anvil.chunkIndex(1, 0), doc: chunkDoc(['twilightforest:twilight_oak_log', 'minecraft:grass']) },
  ]));
  const zipData = {
    '/game/mods/twilight.jar': {
      'fabric.mod.json': '{"id":"twilightforest","name":"暮色森林"}',
      'assets/twilightforest/lang/zh_cn.json': JSON.stringify({ 'block.twilightforest.twilight_oak_log': '暮色橡木原木' }),
    },
  };
  fs._set('/game/mods', {});
  const jarDeps = {
    listJars: (d) => d === '/game/mods' ? ['/game/mods/twilight.jar'] : [],
    readZipNames: (j) => Object.keys(zipData[j] || {}),
    readZipEntry: (j, e) => (zipData[j] && zipData[j][e]) || null,
  };
  const r = mc.detect(src, {}, Object.assign({}, fs, jarDeps));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.hasMods, true);
  assert.strictEqual(r.scanned.chunks, 2);
  assert.strictEqual(r.modBlocks.length, 1);
  assert.strictEqual(r.modBlocks[0].id, 'twilightforest:twilight_oak_log');
  assert.strictEqual(r.modBlocks[0].zh, '暮色橡木原木');
  assert.strictEqual(r.modBlocks[0].mod, '暮色森林');
  assert.strictEqual(r.namespaces[0].ns, 'twilightforest');
  assert.ok(fs.readFile(src + '/region/r.0.0.mca').length > 0);
});

ok('detect：纯原版存档 hasMods=false', () => {
  const fs = memFS();
  const src = '/game/saves/vanilla';
  fs._set(src, {});
  fs._set(src + '/region', {});
  fs._set(src + '/region/r.0.0.mca', buildRegionBuf([
    { index: 0, doc: chunkDoc(['minecraft:stone', 'minecraft:dirt']) },
  ]));
  const jarDeps = { listJars: () => [], readZipNames: () => [], readZipEntry: () => null };
  const r = mc.detect(src, {}, Object.assign({}, fs, jarDeps));
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.hasMods, false);
  assert.strictEqual(r.modBlocks.length, 0);
});

ok('detect：世界不存在返回错误', () => {
  const r = mc.detect('/not/exist', {}, { exists: () => false });
  assert.strictEqual(r.ok, false);
  assert.match(r.error, /不存在/);
});

console.log(`\n结果：${pass} 通过 / ${fail} 失败 / 共 ${pass + fail}`);
process.exit(fail ? 1 : 0);
