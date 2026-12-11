'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const m = require('../main/instance-import');

let pass = 0;
let fail = 0;
function ok(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + ' -> ' + e.message); }
}

function main() {
  console.log('instance-import 单元测试');

  ok('parseInstanceCfg 解析 Java properties', () => {
    const cfg = m.parseInstanceCfg('name=My Pack\nIconKey=stone\n#note\nCoreDir=.minecraft\n\n');
    assert.equal(cfg.name, 'My Pack');
    assert.equal(cfg.IconKey, 'stone');
    assert.equal(cfg.CoreDir, '.minecraft');
  });

  ok('parsePack 识别 minecraft + fabric loader', () => {
    const p = m.parsePack({ components: [
      { uid: 'net.minecraft', version: '1.20.1' },
      { uid: 'net.fabricmc.fabric-loader', version: '0.15.11' },
    ] });
    assert.equal(p.mc, '1.20.1');
    assert.equal(p.loader.kind, 'fabric');
    assert.equal(p.loader.version, '0.15.11');
  });

  ok('parsePack 识别 forge / neoforge / quilt UID', () => {
    assert.equal(m.parsePack({ components: [{ uid: 'net.minecraft', version: '1.20.1' }, { uid: 'net.minecraftforge.forge', version: '47.2.0' }] }).loader.kind, 'forge');
    assert.equal(m.parsePack({ components: [{ uid: 'net.minecraft', version: '1.21.1' }, { uid: 'net.neoforged.neoforge', version: '21.1.72' }] }).loader.kind, 'neoforge');
    assert.equal(m.parsePack({ components: [{ uid: 'net.minecraft', version: '1.20.4' }, { uid: 'org.quiltmc.quilt-loader', version: '0.26.0' }] }).loader.kind, 'quilt');
  });

  ok('parsePack 无组件返回空', () => {
    const p = m.parsePack({});
    assert.equal(p.mc, '');
    assert.equal(p.loader, null);
  });

  ok('loaderVersionId 各加载器版本 ID 格式', () => {
    assert.equal(m.loaderVersionId('1.20.1', { kind: 'fabric', version: '0.15.11' }), 'fabric-loader-0.15.11-1.20.1');
    assert.equal(m.loaderVersionId('1.20.1', { kind: 'forge', version: '47.2.0' }), '1.20.1-forge-47.2.0');
    assert.equal(m.loaderVersionId('', { kind: 'fabric', version: 'x' }), '');
  });

  ok('scanDir 扫描真实 MultiMC 目录结构', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-mmc-'));
    const inst = path.join(root, 'MyPack');
    fs.mkdirSync(path.join(inst, '.minecraft'), { recursive: true });
    fs.writeFileSync(path.join(inst, 'instance.cfg'), 'name=My Pack\nCoreDir=.minecraft\n');
    fs.writeFileSync(path.join(inst, 'mmc-pack.json'), JSON.stringify({ components: [
      { uid: 'net.minecraft', version: '1.20.1' },
      { uid: 'net.fabricmc.fabric-loader', version: '0.15.11' },
    ] }));
    const other = path.join(root, 'EmptyDir');
    fs.mkdirSync(other, { recursive: true });

    const items = m.scanDir(root);
    assert.equal(items.length, 1, '只识别含 mmc-pack 的实例目录');
    assert.equal(items[0].name, 'My Pack');
    assert.equal(items[0].mc, '1.20.1');
    assert.equal(items[0].loader.kind, 'fabric');
    assert.equal(items[0].loaderVersionId, 'fabric-loader-0.15.11-1.20.1');
    assert.ok(items[0].gameDir.endsWith(path.join('MyPack', '.minecraft')));
    fs.rmSync(root, { recursive: true, force: true });
  });

  console.log('\n' + pass + ' 通过，' + fail + ' 失败');
  if (fail > 0) process.exitCode = 1;
}

main();
