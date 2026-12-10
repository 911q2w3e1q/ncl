'use strict';
const assert = require('assert');
const lib = require('../main/skin-library');

let pass = 0;
function ok(name, cond) { assert.ok(cond, name); pass++; console.log('  ✓', name); }

const fakeList = {
  skins: [
    { id: 1, url: 'http://textures.minecraft.net/texture/708b8d302221135572cea0e01bac3696f174c69ca481ac6f158f4bd0d6eac57f', model: 'slim', name: 'A' },
    { id: 2, url: 'https://textures.minecraft.net/texture/aeda63e9e7b94065b42d338166ab3d8b3f18c0e34e5e1b2c3d4e5f60718293a4', name: 'B' },
    { id: 3, url: 'not a texture' },
  ],
};

(async () => {
  console.log('=== 皮肤库与世界下载 ===');
  const norm = lib.normalizeListing(fakeList, 10);
  ok('解析 MineSkin 列表', norm.length === 2);
  ok('纹理 URL 统一为 https', norm[0].url.startsWith('https://textures.minecraft.net/texture/'));
  ok('识别 slim 模型', norm[0].model === 'slim');
  ok('默认 steve 模型', norm[1].model === 'steve');
  ok('limit 生效', lib.normalizeListing(fakeList, 1).length === 1);

  const fakeFetch = async () => fakeList;
  const popular = await lib.listPopular(fakeFetch, { limit: 2 });
  ok('listPopular 返回皮肤', popular.length === 2);

  const byUuid = await lib.listByUuid('853c80ef3c3749fdaa49938b674adae6', fakeFetch);
  ok('按 UUID 取 Crafatar 皮肤', byUuid && byUuid.url === 'https://crafatar.com/skins/853c80ef3c3749fdaa49938b674adae6');
  ok('非法 UUID 返回空', (await lib.listByUuid('bad', fakeFetch)) === null);
  ok('UUID 去横线', (await lib.listByUuid('853c80ef-3c37-49fd-aa49-938b674adae6', fakeFetch)).hash === '853c80ef3c3749fdaa49938b674adae6');

  ok('识别纹理直链', lib.isTextureUrl('https://textures.minecraft.net/texture/abc'));
  ok('识别 Crafatar 链接', lib.isTextureUrl('https://crafatar.com/skins/abc'));
  ok('拒绝非皮肤链接', !lib.isTextureUrl('https://evil.com/skin.png'));
  ok('皮肤文件名安全', /^skin-[0-9a-f]{16}\.png$/.test(lib.fileNameFor({ hash: '708b8d302221135572cea0e01bac3696f174c69ca481ac6f158f4bd0d6eac57f' })));

  const dlSchema = require('../main/dl-schema');
  ok('多源分片开关存在', dlSchema.SCHEMA.some((f) => f.id === 'multiConn'));
  ok('多源分片默认开启', dlSchema.buildDefaults().multiConn === true);

  console.log('\n' + pass + ' 项通过 ✔');
})().catch((e) => { console.error(e); process.exit(1); });
