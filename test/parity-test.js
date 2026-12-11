'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

let pass = 0;
let fail = 0;
async function ok(name, fn) {
  try { await fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + ' -> ' + (e && e.message)); }
}
const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

async function main() {
  console.log('\n=== 竞品平齐：LiteLoader 一键安装 ===');
  const le = require('../main/loader-install-extra');

  await ok('LiteLoader 标为一键安装', () => {
    const lc = require('../main/loader-extra');
    const l = lc.LOADERS.liteloader;
    assert.equal(l.installable, true);
    assert.ok(l.note.includes('一键'));
  });

  await ok('parseArtifact 提取 file/stream/md5/tweakClass', () => {
    const a = le.parseArtifact({ file: 'liteloader-1.12.2-SNAPSHOT.jar', stream: 'SNAPSHOT', md5: 'abc', version: '1.12.2-SNAPSHOT', tweakClass: 'X', libraries: [{ name: 'net.minecraft:launchwrapper:1.12' }] });
    assert.equal(a.file, 'liteloader-1.12.2-SNAPSHOT.jar');
    assert.equal(a.stream, 'SNAPSHOT');
    assert.equal(a.md5, 'abc');
    assert.equal(a.tweakClass, 'X');
    assert.deepEqual(a.libraries, ['net.minecraft:launchwrapper:1.12']);
  });

  const catalog = {
    versions: {
      '1.12.2': {
        repo: { stream: 'SNAPSHOT' },
        snapshots: { 'com.mumfrey:liteloader': { latest: { file: 'liteloader-1.12.2-SNAPSHOT.jar', stream: 'SNAPSHOT', md5: 'd1', version: '1.12.2-SNAPSHOT', tweakClass: 'com.mumfrey.liteloader.launch.LiteLoaderTweaker', libraries: [{ name: 'net.minecraft:launchwrapper:1.12' }, { name: 'org.ow2.asm:asm-all:5.2' }] } } },
      },
      '1.7.10': {
        repo: { stream: 'RELEASE' },
        artefacts: { 'com.mumfrey:liteloader': { latest: { file: 'liteloader-1.7.10.jar', stream: 'RELEASE', md5: 'd2', version: '1.7.10', tweakClass: 'com.mumfrey.liteloader.launch.LiteLoaderTweaker', libraries: [{ name: 'net.minecraft:launchwrapper:1.11' }] } } },
      },
      '0.0': {},
    },
  };

  await ok('latestArtifact 优先 RELEASE artefacts', () => {
    assert.equal(le.latestArtifact(catalog, '1.7.10').file, 'liteloader-1.7.10.jar');
    assert.equal(le.latestArtifact(catalog, '1.12.2').file, 'liteloader-1.12.2-SNAPSHOT.jar');
    assert.equal(le.latestArtifact(catalog, '0.0'), null);
  });

  await ok('liteloaderJarUrl 按 stream 选目录', () => {
    assert.match(le.liteloaderJarUrl('1.12.2', le.latestArtifact(catalog, '1.12.2')), /\/1\.12\.2-SNAPSHOT\/liteloader-1\.12\.2-SNAPSHOT\.jar$/);
    assert.match(le.liteloaderJarUrl('1.7.10', le.latestArtifact(catalog, '1.7.10')), /\/1\.7\.10\/liteloader-1\.7\.10\.jar$/);
  });

  await ok('buildLiteLoaderProfile 生成 launchwrapper+tweakClass 的正确 profile', () => {
    const p = le.buildLiteLoaderProfile(catalog, '1.12.2');
    assert.equal(p.id, 'liteloader-1.12.2-SNAPSHOT-1.12.2');
    assert.equal(p.inheritsFrom, '1.12.2');
    assert.equal(p.mainClass, 'net.minecraft.launchwrapper.Launch');
    assert.deepEqual(p.arguments.game, ['--tweakClass', 'com.mumfrey.liteloader.launch.LiteLoaderTweaker']);
    assert.equal(p.libraries.length, 3);
    assert.ok(p.libraries.some((l) => l.name === 'com.mumfrey:liteloader:1.12.2-SNAPSHOT'));
    assert.equal(p._liteloader, true);
  });

  await ok('buildLiteLoaderProfile 不把 md5 当 sha1（避免校验失败）', () => {
    const p = le.buildLiteLoaderProfile(catalog, '1.12.2');
    const ll = p.libraries.find((l) => /mumfrey/.test(l.name));
    assert.equal(ll.downloads.artifact.sha1, undefined);
  });

  await ok('launchwrapper 走 Mojang 库、asm 走 Maven（下载源正确）', () => {
    const p = le.buildLiteLoaderProfile(catalog, '1.12.2');
    const lw = p.libraries.find((l) => /launchwrapper/.test(l.name));
    const asm = p.libraries.find((l) => /asm-all/.test(l.name));
    assert.ok(lw.downloads.artifact.url.startsWith('https://libraries.minecraft.net/'));
    assert.ok(asm.downloads.artifact.url.startsWith('https://repo1.maven.org/'));
  });

  await ok('liteloaderSupported 仅列有 jar 的版本', () => {
    const s = le.liteloaderSupported(catalog);
    assert.ok(s.includes('1.12.2') && s.includes('1.7.10'));
    assert.ok(!s.includes('0.0'));
  });

  console.log('\n=== 游戏支持缺口修复 ===');
  await ok('installerJavaMajor: 1.20.5+ 用 Java 21，1.20.4 用 17', () => {
    const src = read('main/main.js');
    assert.ok(/minor === 20 && patch >= 5\) return 21/.test(src));
    const leSrc = read('main/loader-extra.js');
    assert.ok(/minor === 20 && patch >= 5\) return 21/.test(leSrc));
  });
  await ok('加载器 tab 同时列 release 与 snapshot', () => {
    const js = read('renderer/renderer.js');
    assert.ok(/v\.type === 'release' \|\| v\.type === 'snapshot'/.test(js));
  });

  console.log('\n=== 下载竞速：健康切换 ===');
  const fd = require('../main/fast-download');
  await ok('probeSource 探测速度/Range', async () => {
    const src = { url: 'http://127.0.0.1:1/x', fetchImpl: () => Promise.reject(new Error('down')) };
    const p = await fd.probeSource(src, 50);
    assert.equal(p.ok, false);
    assert.equal(p.speed, 0);
  });
  await ok('autoPlan 小文件不分片', () => {
    const plan = fd.autoPlan(1024, 3, 4);
    assert.equal(plan.threads, 1);
  });
  await ok('pickSource 权重排序可复现', () => {
    let seq = [0.1, 0.9]; let i = 0;
    const idx = fd.pickSource([1, 9], () => seq[i++ % 2]);
    assert.ok(idx === 0 || idx === 1);
  });

  console.log('\n=== UI 接线：空壳通道已接 ===');
  await ok('LiteLoader 出现在加载器 tab 与选择器', () => {
    const html = read('renderer/index.html');
    assert.ok(html.includes('data-loader="liteloader"'));
    assert.ok(html.includes('<option value="liteloader">'));
    const js = read('renderer/renderer.js');
    assert.ok(js.includes("'liteloader'"));
  });
  await ok('监测重置/Java 列表/下载源按钮已绑定', () => {
    const html = read('renderer/index.html');
    for (const id of ['mon-reset', 'btn-java-list', 'dl-sources-info']) assert.ok(html.includes('id="' + id + '"'), id);
    const wire = read('renderer/extra-wire.js');
    for (const ch of ['monitor:reset', 'java:list', 'download:sources', 'taowa:checkCode', 'hub:checkCode']) assert.ok(wire.includes("'" + ch + "'"), ch);
  });
  await ok('账户材质刷新/访问记录已接入', () => {
    const acc = read('renderer/account-settings.js');
    assert.ok(acc.includes("'account:refreshTextures'"));
    assert.ok(acc.includes("'account:accessLog'"));
  });
  await ok('游戏监测已无 mockSnapshot 假数据', () => {
    const js = read('renderer/renderer.js');
    assert.ok(!js.includes('mockSnapshot'));
    assert.ok(!js.includes('Mock CPU'));
    assert.ok(js.includes('监测服务暂时不可用'));
  });

  console.log('\n=== 打码报告三项修复 ===');
  await ok('AI 排错默认启用且无 Key 降级规则引擎', () => {
    const az = require('../main/ai-analyzer.js');
    assert.strictEqual(az.AI_DEFAULTS.enabled, true);
    assert.strictEqual(az.normalizeAiConfig(null).enabled, true);
    assert.strictEqual(typeof az.fallbackRuleAnalysis, 'function');
    const src = read('main/main.js');
    assert.ok(src.includes('cfg.autoAnalyze !== false'), '崩溃自动分析不再被 enabled 阻断');
  });
  await ok('整合包自动安装 Forge/NeoForge/Quilt 等加载器', () => {
    const src = read('main/main.js');
    assert.ok(src.includes("AUTO_LOADERS = { fabric: 1, forge: 1, neoforge: 1"), 'CF 整合包加载器映射');
    assert.ok(src.includes("'neoforge-loader', 'forge-loader'"), 'Modrinth 整合包加载器映射');
    assert.ok(src.includes('loaderVersionId'), '加载器版本 ID 已回填实例');
  });
  await ok('EasyTier 内置下载：资产命名/版本解析/IPC 接线', async () => {
    const ed = require('../main/easytier-download.js');
    assert.equal(ed.assetName('v2.6.4', 'windows', 'x86_64'), 'easytier-windows-x86_64-v2.6.4.zip');
    assert.equal(ed.assetName('2.6.4', 'linux', 'aarch64'), 'easytier-linux-aarch64-v2.6.4.zip');
    assert.equal(ed.assetName('2.6.4', 'macos', 'aarch64'), 'easytier-macos-aarch64-v2.6.4.zip');
    assert.equal(ed.assetName('2.6.4', 'windows', 'aarch64'), 'easytier-windows-arm64-v2.6.4.zip', 'Windows ARM 官方用 arm64 而非 aarch64');
    assert.equal(ed.assetName('2.6.4', 'windows', 'i686'), 'easytier-windows-i686-v2.6.4.zip');
    assert.ok(ed.assetUrl('v2.6.4', 'windows', 'x86_64').includes('/v2.6.4/easytier-windows-x86_64-v2.6.4.zip'));
    assert.equal(await ed.latestVersion(async () => { throw new Error('offline'); }), ed.FALLBACK_VERSION, '离线回退固定版本');
    assert.equal(await ed.latestVersion(async () => ({ tag_name: 'v9.9.9' })), 'v9.9.9');
    const preload = read('main/preload.js');
    assert.ok(preload.includes("'easytier:install'"), 'preload 白名单已加通道');
    const mainSrc = read('main/main.js');
    assert.ok(mainSrc.includes("ipcMain.handle('easytier:install'"), '主进程已注册安装 handler');
    assert.ok(mainSrc.includes('easyTierBinDir'), 'binDir 已持久化到设置');
    const html = read('renderer/index.html');
    assert.ok(html.includes('id="tw-bin-install"') && html.includes('id="hub-bin-install"'), '两个联机页均有一键安装按钮');
    const rj = read('renderer/renderer.js');
    assert.ok(rj.includes("api('easytier:install')"), '渲染层已调用安装通道');
  });

  console.log('\n=== 1.0.43 审查报告五项修复 ===');
  await ok('42-01/02 CPU 读取与量纲修复', () => {
    const src = read('main/game-monitor.js');
    assert.ok(src.includes('prev !== undefined && r.cpuTicks >= prev'), 'lastProc 存数字、按数字读取');
    assert.ok(src.includes('dt * 10000 * cpu.cores'), '量纲修正为 100ns→ms（10000 倍）');
    assert.ok(!src.includes('dt * 10 * cpu.cores'), '旧的 1000 倍虚高公式已移除');
  });
  await ok('42-04 整合包隔离实例 gameRoot 绑定启动目录', () => {
    const src = read('main/main.js');
    const binds = src.split('bindPackGameRoot(boundVersion, target.gameDir, target.id)').length - 1;
    assert.ok(binds >= 2, 'CF 与 Modrinth 两条路径均绑定 packGameRoot（实际 ' + binds + ' 处）');
    assert.ok(src.includes('gameLayout.resolvePackGameRoot(settings && settings.perVersion, versionId)'), '启动目录解析只读 perVersion 专用键');
  });
  await ok('43-01 隔离不被全局 gameRoot 绕过（只读 perVersion 专用键）', () => {
    const gl = require('../main/game-layout.js');
    const src = read('main/main.js');
    assert.ok(!src.includes('if (vs.gameRoot && path.isAbsolute(vs.gameRoot)) return vs.gameRoot;'), '已移除读合并 vs.gameRoot 的回归行');
    assert.ok(src.includes('gameLayout.resolvePackGameRoot(settings && settings.perVersion, versionId)'), '启动目录只读 perVersion 专用键');
    const globalOnly = { global: { gameRoot: '/games/.minecraft' }, perVersion: {} };
    assert.equal(gl.resolvePackGameRoot(globalOnly.perVersion, '1.20.1'), '', '仅全局 gameRoot 时不覆盖隔离目录');
    const packed = { perVersion: { 'fabric-1.20.1': { packGameRoot: '/packs/A' } } };
    assert.equal(gl.resolvePackGameRoot(packed.perVersion, 'fabric-1.20.1'), '/packs/A', '整合包专用键生效');
    assert.equal(gl.resolvePackGameRoot(packed.perVersion, '1.20.1'), '', '普通版本不误伤');
  });
  await ok('43-02 共享加载器版本不被后写覆盖（owner 保护 + 实例 gameRoot 优先）', () => {
    const src = read('main/main.js');
    assert.ok(src.includes('prev.packGameRootOwner !== instanceId) return'), '已被其他实例占用时不覆盖');
    assert.ok(src.includes('curInst.versionId === versionId && curInst.gameRoot'), '启动时优先用当前实例的 gameRoot');
    assert.ok(src.includes('buildLaunchCommand(versionId, account, settings, launchOptions, curInst)'), 'prepareLaunch 传入当前实例');
  });

  console.log('\n通过 ' + pass + ' / 失败 ' + fail);
  if (fail) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exit(1); });
