'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const AdmZip = require('adm-zip');

const updater = require('../main/mod-updater.js');
const { scanModsParallel, closePool, jarFiles, fallbackMeta, fallbackParse, getPool, pools } = require('../main/mod-scan-parallel.js');

let pass = 0, fail = 0;
function ok(name, fn) {
  try { fn(); console.log('  ✓ ' + name); pass++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); fail++; }
}
async function aok(name, fn) {
  try { await fn(); console.log('  ✓ ' + name); pass++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); fail++; }
}

function makeJar(dir, fileName, entries) {
  const zip = new AdmZip();
  for (const [name, content] of Object.entries(entries || {})) zip.addFile(name, Buffer.from(content, 'utf8'));
  const p = path.join(dir, fileName);
  zip.writeZip(p);
  return p;
}

function fixtureDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-modscan-'));
  makeJar(dir, 'fabric-api-0.91.jar', {
    'fabric.mod.json': JSON.stringify({ id: 'fabric-api', name: 'Fabric API', version: '0.91', depends: { minecraft: '1.20.1' } }),
  });
  makeJar(dir, 'jei-15.jar', {
    'fabric.mod.json': JSON.stringify({ id: 'jei', name: 'JEI', version: '15', depends: { minecraft: '1.20.1' } }),
  });
  makeJar(dir, 'forge-mod-1.2.jar', {
    'META-INF/mods.toml': 'modId="foragemod"\ndisplayName="Forge Mod"\nversion="1.2"\n',
  });
  makeJar(dir, 'old-mod.jar', {
    'mcmod.info': JSON.stringify([{ modid: 'oldmod', name: 'Old Mod', version: '1.0' }]),
  });
  fs.writeFileSync(path.join(dir, 'not-a-jar.txt'), 'ignore me');
  makeJar(dir, 'broken.jar.disabled', {});
  return dir;
}

(async () => {
  console.log('\n模组并行扫描测试');
  const dir = fixtureDir();

  ok('jarFiles 只列 jar/jar.disabled，忽略其他', () => {
    const files = jarFiles(dir).map((f) => path.basename(f)).sort();
    assert.deepStrictEqual(files, ['broken.jar.disabled', 'fabric-api-0.91.jar', 'forge-mod-1.2.jar', 'jei-15.jar', 'old-mod.jar']);
  });

  ok('fallbackMeta 解析 disabled 与文件名', () => {
    const m = fallbackMeta(path.join(dir, 'broken.jar.disabled'));
    assert.equal(m.name, 'broken');
    assert.equal(m.disabled, true);
    assert.equal(m.fileName, 'broken.jar.disabled');
  });

  await aok('并行扫描结果与同步扫描逐字段一致', async () => {
    const sync = updater.scanMods(dir);
    const par = await scanModsParallel(dir, { concurrency: 4, forceParallel: true });
    assert.equal(par.length, sync.length);
    const norm = (m) => ({ fileName: m.fileName, id: m.id, name: m.name, version: m.version, loader: m.loader, mcVersion: m.mcVersion, sha1: m.sha1, disabled: m.disabled, size: m.size });
    const a = sync.map(norm).sort((x, y) => x.fileName.localeCompare(y.fileName));
    const b = par.map(norm).sort((x, y) => x.fileName.localeCompare(y.fileName));
    assert.deepStrictEqual(b, a);
  });

  await aok('并行扫描正确解析各加载器元数据', async () => {
    const par = await scanModsParallel(dir, { concurrency: 4, forceParallel: true });
    const byName = Object.fromEntries(par.map((m) => [m.fileName, m]));
    assert.equal(byName['fabric-api-0.91.jar'].loader, 'fabric');
    assert.equal(byName['fabric-api-0.91.jar'].id, 'fabric-api');
    assert.equal(byName['forge-mod-1.2.jar'].loader, 'forge');
    assert.equal(byName['forge-mod-1.2.jar'].id, 'foragemod');
    assert.equal(byName['old-mod.jar'].id, 'oldmod');
    assert.equal(byName['broken.jar.disabled'].disabled, true);
  });

  await aok('不同并发度结果一致（1/2/8）', async () => {
    const base = await scanModsParallel(dir, { concurrency: 1, forceParallel: true });
    const ids = base.map((m) => m.fileName).sort();
    for (const c of [2, 8]) {
      const r = await scanModsParallel(dir, { concurrency: c, forceParallel: true });
      assert.deepStrictEqual(r.map((m) => m.fileName).sort(), ids);
    }
  });

  await aok('小项目自动走同步阈值（结果仍正确）', async () => {
    const r = await scanModsParallel(dir, { concurrency: 8 });
    assert.equal(r.length, 5);
    assert.equal(r.find((m) => m.fileName === 'fabric-api-0.91.jar').id, 'fabric-api');
  });

  await aok('空目录返回空数组', async () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-modscan-empty-'));
    assert.deepStrictEqual(await scanModsParallel(empty), []);
  });

  await aok('损坏/非 zip jar 不导致崩溃，走回退元数据', async () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-modscan-bad-'));
    fs.writeFileSync(path.join(d, 'garbage.jar'), 'this is not a zip file at all');
    const r = await scanModsParallel(d, { concurrency: 2 });
    assert.equal(r.length, 1);
    assert.equal(r[0].fileName, 'garbage.jar');
    assert.equal(r[0].name, 'garbage');
  });

  ok('池工厂按并发度上限归一（1..8）', () => {
    const p = getPool(999);
    assert.ok(p.size >= 1 && p.size <= 8);
    closePool();
  });

  await aok('53-02：不同并发度各有独立池，切换不 terminate 旧池', async () => {
    const p4a = getPool(4);
    const p8 = getPool(8);
    const p4b = getPool(4);
    assert.strictEqual(p4a, p4b, '相同并发度应复用同一池');
    assert.notStrictEqual(p4a, p8, '不同并发度应各有独立池');
    assert.ok(pools.size >= 2, '池映射表应维护多个池');
    const r4 = await scanModsParallel(dir, { concurrency: 4, forceParallel: true });
    assert.equal(r4.length, 5, '切换到并发度 4 后扫描仍正常');
    const r8 = await scanModsParallel(dir, { concurrency: 8, forceParallel: true });
    assert.equal(r8.length, 5, '切换到并发度 8 后扫描仍正常');
    closePool();
  });

  await aok('53-02：在飞任务期间切换并发度不丢失结果', async () => {
    const dir2 = fixtureDir();
    const [a, b] = await Promise.all([
      scanModsParallel(dir2, { concurrency: 2, forceParallel: true }),
      scanModsParallel(dir2, { concurrency: 6, forceParallel: true }),
    ]);
    assert.equal(a.length, 5);
    assert.equal(b.length, 5);
    assert.ok(a.every((m) => m.sha1 || m.disabled), '并发度 2 的任务未被误伤，sha1 保留');
    assert.ok(b.every((m) => m.sha1 || m.disabled), '并发度 6 的任务未被误伤，sha1 保留');
    try { fs.rmSync(dir2, { recursive: true, force: true }); } catch (_) {}
    closePool();
  });

  ok('53-01：fallbackParse 对有效 jar 保留 SHA1 与元数据（与同步扫描一致）', () => {
    const jar = path.join(dir, 'fabric-api-0.91.jar');
    const viaFallback = fallbackParse(jar);
    const viaSync = updater.readModMeta(jar);
    assert.equal(viaFallback.sha1, viaSync.sha1, '回退解析应保留与同步扫描相同的 SHA1');
    assert.equal(viaFallback.id, viaSync.id);
    assert.equal(viaFallback.loader, viaSync.loader);
  });

  await aok('53-01：损坏 jar 走 worker 回退时保留 sha1（不再字段全空）', async () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-modscan-fb-'));
    fs.writeFileSync(path.join(d, 'garbage.jar'), 'this is not a zip file at all');
    const r = await scanModsParallel(d, { concurrency: 2, forceParallel: true });
    assert.equal(r.length, 1);
    assert.equal(r[0].fileName, 'garbage.jar');
    assert.equal(r[0].name, 'garbage');
    assert.ok(r[0].sha1, '损坏 jar 走回退仍应保留 SHA1（供更新比对）');
    assert.equal(r[0].sha1, updater.readModMeta(path.join(d, 'garbage.jar')).sha1);
    try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {}
  });

  await aok('closePool 后进程可正常退出（无 worker 泄漏）', async () => {
    await scanModsParallel(dir, { concurrency: 8, forceParallel: true });
    closePool();
  });

  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  process.exitCode = fail ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
