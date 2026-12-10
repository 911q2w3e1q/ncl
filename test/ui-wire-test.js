'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const sl = require('../main/skin-library');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

let pass = 0;
let fail = 0;
async function ok(name, fn) {
  try { await fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + ' -> ' + e.message); }
}

async function main() {
  console.log('UI 接线与下载分片单元测试');

  const html = read('renderer/index.html');
  const acc = read('renderer/account-settings.js');
  const renderer = read('renderer/renderer.js');
  const mainJs = read('main/main.js');
  const preload = read('main/preload.js');

  await ok('皮肤库搜索 UI 元素存在', () => {
    for (const id of ['as-lib-uuid', 'as-lib-search', 'as-lib-grid', 'as-lib-status']) {
      assert.ok(html.includes('id="' + id + '"'), '缺少 #' + id);
    }
  });

  await ok('皮肤库逻辑调用 skin:library 与 libraryDownload', () => {
    assert.ok(acc.includes("ctx.api('skin:library'"), '未调用 skin:library');
    assert.ok(acc.includes("ctx.api('skin:libraryDownload'"), '未调用 skin:libraryDownload');
  });

  await ok('皮肤库通道已在 preload 白名单', () => {
    assert.ok(preload.includes("'skin:library'"), 'skin:library 未列入白名单');
    assert.ok(preload.includes("'skin:libraryDownload'"), 'skin:libraryDownload 未列入白名单');
  });

  await ok('世界地图分类按钮已加入下载页', () => {
    assert.ok(/data-cat="world"/.test(html), '下载页无 world 分类');
  });

  await ok('世界地图分类已在 renderer 标签与来源表放行', () => {
    assert.ok(/world:\s*'世界地图'/.test(renderer), 'DL_CAT_LABELS 缺 world');
    assert.ok(/curseforge:\s*\[[^\]]*'world'/.test(renderer), 'curseforge 未放行 world');
    assert.ok(/cfmirror:\s*\[[^\]]*'world'/.test(renderer), 'cfmirror 未放行 world');
  });

  await ok('后端 DL_CATEGORIES 含 world 且下载解压到 saves', () => {
    assert.ok(/world:\s*\{\s*label:\s*'世界地图'/.test(mainJs), '后端无 world 分类');
    assert.ok(mainJs.includes("payload.category === 'world'"), '后端无 world 解压逻辑');
  });

  await ok('依赖库下载使用 candidates 多源', () => {
    const m = /async function downloadArtifact[\s\S]*?\n}/.exec(mainJs);
    assert.ok(m, '未找到 downloadArtifact');
    assert.ok(m[0].includes('candidates'), 'downloadArtifact 未传 candidates');
  });

  await ok('客户端 jar 下载使用 candidates 多源', () => {
    assert.ok(/clientCandidates\s*=/.test(mainJs), '客户端未构造 candidates');
    assert.ok(/candidates:\s*clientCandidates/.test(mainJs), '客户端未传 candidates');
  });

  await ok('资源对象下载使用 candidates 多源', () => {
    assert.ok(/objCandidates\s*=/.test(mainJs), '资源对象未构造 candidates');
    assert.ok(/candidates:\s*objCandidates/.test(mainJs), '资源对象未传 candidates');
  });

  await ok('启动更新检查改为空闲后延迟 8s', () => {
    assert.ok(mainJs.includes('checkUpdateOnIdle'), '未改为空闲检查');
    assert.ok(mainJs.includes('}, 8000);'), '延迟不是 8000ms');
    assert.ok(!/\}, 4000\);[\s\S]{0,120}updaterCheck/.test(mainJs), '仍保留启动即查');
  });

  await ok('skin-library 解析 MineSkin 热门列表', () => {
    const json = { skins: [
      { id: 'a', url: 'https://textures.minecraft.net/texture/abcdef0123456789abcdef0123456789', name: 'A', model: 'slim' },
      { id: 'b', texture: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', model: 'steve' },
    ] };
    const out = sl.normalizeListing(json, 10);
    assert.equal(out.length, 2);
    assert.equal(out[0].model, 'slim');
    assert.equal(out[1].hash, 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb');
  });

  await ok('后端 skin:library 的按 UUID 查询有 await', () => {
    assert.ok(/const one = await skinLibrary\.listByUuid\(o\.uuid/.test(mainJs), 'UUID 分支缺少 await');
  });

  await ok('skin-library 按 UUID 生成 Crafatar 链接', async () => {
    const one = await sl.listByUuid('0123456789abcdef0123456789abcdef', () => Promise.resolve({}));
    assert.ok(one);
    assert.equal(one.url, 'https://crafatar.com/skins/0123456789abcdef0123456789abcdef');
    assert.equal(await sl.listByUuid('bad', () => Promise.resolve({})), null);
  });

  await ok('skin-library 拒绝非纹理站 URL', () => {
    assert.equal(sl.isTextureUrl('https://evil.example/skin.png'), false);
    assert.equal(sl.isTextureUrl('https://textures.minecraft.net/texture/abc'), true);
  });

  await ok('skin-library 文件名兼容 32/64 位 hash', () => {
    assert.ok(/^skin-[0-9a-f]{16}\.png$/.test(sl.fileNameFor({ hash: '0123456789abcdef0123456789abcdef' })));
    assert.ok(/^skin-[0-9a-f]{16}\.png$/.test(sl.fileNameFor({ hash: 'a'.repeat(64) })));
  });

  console.log('\nUI 接线测试：' + pass + ' 通过 / ' + fail + ' 失败');
  if (fail) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
