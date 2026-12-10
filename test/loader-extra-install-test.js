'use strict';
const assert = require('assert');
const le = require('../main/loader-install-extra');
const loaderExtra = require('../main/loader-extra');

let pass = 0;
function ok(name, cond) { assert.ok(cond, name); pass++; console.log('  ✓', name); }

const fakeFetch = async (url) => {
  if (url.includes('/optifine/1.20.1')) return [{ patch: 'I5', type: 'HD_U', filename: 'OptiFine_1.20.1_HD_U_I5.jar' }, { patch: 'I6', type: 'HD_U' }];
  if (url.includes('legacyfabric.net/v2/versions/loader')) return [{ loader: { version: '0.20.1' } }, { loader: { version: '0.19.2' } }];
  return [];
};

(async () => {
  console.log('=== 额外加载器一键安装 ===');
  ok('OptiFine 属于一键安装', le.isOneClick('optifine'));
  ok('Legacy Fabric 属于一键安装', le.isOneClick('legacyfabric'));
  ok('Cleanroom 属于一键安装', le.isOneClick('cleanroom'));
  ok('LiteLoader 不属于一键安装', le.isOneClick('liteloader') === false);
  ok('Fabric 不占用额外安装', le.isOneClick('fabric') === false);

  const url = await le.optiFineInstallerUrl('optifine', '1.20.1', 'HD_U_I6', fakeFetch);
  ok('OptiFine URL 拆分 HD_U/I6', url === 'https://bmclapi2.bangbang93.com/optifine/1.20.1/HD_U/I6');

  ok('Legacy Fabric 安装器含主源', le.installerUrls('legacyfabric').some((u) => u.includes('legacyfabric')));
  ok('Cleanroom 安装器含 cleanroommc 源', le.installerUrls('cleanroom').some((u) => u.includes('cleanroommc')));
  ok('普通加载器无额外安装器 URL', le.installerUrls('forge').length === 0);

  ok('OptiFine jar 文件名', le.optiFineJarName('1.20.1', 'HD_U_I6') === 'OptiFine_1.20.1_HD_U_I6.jar');
  ok('OptiFine jar 文件名清洗', !/[^A-Za-z0-9_.-]/.test(le.optiFineJarName('1.20.1', 'HD U/I6')));

  ok('版本降序排列', le.sortVersionsDesc(['1.2.0', '1.10.0', '1.9.0'])[0] === '1.10.0');
  ok('版本去重', le.sortVersionsDesc(['1.0', '1.0']).length === 1);

  const of = await le.listVersions('optifine', '1.20.1', fakeFetch);
  ok('OptiFine 版本列表映射为 TYPE_PATCH', Array.isArray(of) && of.includes('HD_U_I6'));
  const lf = await le.listVersions('legacyfabric', '1.12.2', fakeFetch);
  ok('Legacy Fabric 版本列表降序', lf.length >= 1 && le.sortVersionsDesc(lf)[0] === '0.20.1');
  const cr = await le.listVersions('cleanroom', '1.12.2', fetch);
  ok('Cleanroom 仅 1.12.2', cr.length === 1 && cr[0] === '1.12.2');

  ok('loader-extra 标记 OptiFine 可装', loaderExtra.check('1.20.1', 'optifine').installable === true);
  ok('loader-extra 标记 Legacy Fabric 可装', loaderExtra.check('1.12.2', 'legacyfabric').installable === true);
  ok('loader-extra 保持 LiteLoader 手动', loaderExtra.check('1.12.2', 'liteloader').installable === false);
  ok('loader-extra 支持 MC 1.6 Legacy Fabric', loaderExtra.check('1.6.4', 'legacyfabric').supported);

  console.log('\n' + pass + ' 项通过 ✔');
})().catch((e) => { console.error(e); process.exit(1); });
