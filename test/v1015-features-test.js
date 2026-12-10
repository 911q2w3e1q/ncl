const assert = require('assert');
const path = require('path');
const bgm = require('../main/bgm');
const roots = require('../main/game-roots');
const fav = require('../main/version-fav');
const script = require('../main/script-export');
const pack = require('../main/modpack-export');
const loader = require('../main/loader-extra');
const home = require('../main/home-editor');
const flags = require('../main/feature-flags');
const help = require('../main/help-library');

let pass = 0, fail = 0;
function t(name, fn) {
  try { fn(); pass++; console.log('  PASS', name); }
  catch (e) { fail++; console.log('  FAIL', name, '-', e.message); }
}
function section(name) { console.log('\n[' + name + ']'); }

section('bgm 背景音乐');
t('normalizeTracks 去重且按路径判断可播放', () => {
  const r = bgm.normalizeTracks(['/a/1.mp3', 'A:\\music\\2.WAV', '/a/1.mp3', { path: '/b/3.txt', name: 'x' }]);
  assert.strictEqual(r.length, 3);
  assert.strictEqual(r[0].playable, true);
  assert.strictEqual(r[1].playable, true);
  assert.strictEqual(r[2].playable, false);
});
t('shuffleWithSeed 同种子结果一致且不改原数组', () => {
  const a = [0, 1, 2, 3, 4];
  const x = bgm.shuffleWithSeed(a, 42), y = bgm.shuffleWithSeed(a, 42);
  assert.deepStrictEqual(x, y);
  assert.deepStrictEqual(a, [0, 1, 2, 3, 4]);
});
t('nextTrack 顺序模式循环', () => {
  assert.strictEqual(bgm.nextTrack({ mode: 'sequential', pos: 0 }, 3).index, 0);
  assert.strictEqual(bgm.nextTrack({ mode: 'sequential', pos: 2 }, 3).index, 2);
  assert.strictEqual(bgm.nextTrack({ mode: 'sequential', pos: 2 }, 3).pos, 0);
});
t('nextTrack 单曲模式固定', () => {
  assert.strictEqual(bgm.nextTrack({ mode: 'single', pos: 2 }, 5).index, 2);
});
t('nextTrack shuffle 避免连续重复', () => {
  const r = bgm.nextTrack({ mode: 'shuffle', order: [], pos: 0, seed: 7, lastIndex: 2 }, 5);
  assert.ok(r.order.length === 5);
  assert.notStrictEqual(r.order[0], 2, '第一首不应是刚播过的');
  assert.strictEqual(r.order[r.order.length - 1], 2, '刚播过的应被挪到末尾');
  assert.strictEqual(r.lastIndex, r.index);
});
t('nextTrack 空列表安全', () => {
  assert.strictEqual(bgm.nextTrack({}, 0).index, -1);
});
t('fadeGain 淡入淡出包络', () => {
  assert.strictEqual(bgm.fadeGain(0, 10000, 1000, 1000), 0);
  assert.strictEqual(bgm.fadeGain(500, 10000, 1000, 1000), 0.5);
  assert.strictEqual(bgm.fadeGain(5000, 10000, 1000, 1000), 1);
  assert.strictEqual(bgm.fadeGain(10000, 10000, 1000, 1000), 0);
});
t('normalizeConfig 钳制脏值', () => {
  const c = bgm.normalizeConfig({ mode: 'bad', volume: 5, fadeInMs: -1 });
  assert.strictEqual(c.mode, 'shuffle');
  assert.strictEqual(c.volume, 1);
  assert.strictEqual(c.fadeInMs, 0);
});

section('game-roots 多游戏目录');
t('pathKey 统一斜杠与大小写', () => {
  assert.strictEqual(roots.pathKey('C:\\Minecraft\\.minecraft\\'), roots.pathKey('c:/minecraft/.minecraft'));
});
t('dedupe 同一路径去重', () => {
  const r = roots.dedupe([{ dir: 'C:\\a' }, { dir: 'c:/a', alias: '新' }]);
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].alias, '新');
});
t('upsert 新增与存在', () => {
  let s = roots.upsert([], '/tmp/game', '主目录', 'external');
  assert.strictEqual(s.exists, false);
  assert.strictEqual(s.list.length, 1);
  s = roots.upsert(s.list, '/tmp/game', '改名', 'external');
  assert.strictEqual(s.exists, true);
  assert.strictEqual(s.list[0].alias, '改名');
});
t('remove 按 id 移除', () => {
  const s = roots.upsert([], '/tmp/x', 'x');
  const r = roots.remove(s.list, s.entry.id);
  assert.strictEqual(r.list.length, 0);
  assert.strictEqual(r.changed, true);
});
t('touch + sortRecent 最近使用排序', () => {
  let list = roots.upsert([], '/a', 'a').list;
  list = roots.upsert(list, '/b', 'b').list;
  list = roots.touch(list, list[0].id);
  const sorted = roots.sortRecent(list);
  assert.strictEqual(sorted[0].alias, 'a');
});
t('describe 用注入 fs 统计', () => {
  const dep = {
    exists: () => true,
    readdir: (d) => d.endsWith('versions') ? ['1.20.json', '1.19.json', 'x.txt'] : ['a.jar', 'b.jar', 'c.disabled'],
  };
  const r = roots.describe({ dir: '/g' }, dep);
  assert.strictEqual(r.versions, 2);
  assert.strictEqual(r.mods, 2);
  assert.strictEqual(r.exists, true);
});

section('version-fav 版本收藏分类');
t('loaderOf / isSnapshot / mcOf', () => {
  assert.strictEqual(fav.loaderOf({ id: 'fabric-loader-0.16-1.20.1' }), 'fabric');
  assert.strictEqual(fav.loaderOf({ id: '1.20.1', loader: 'forge' }), 'forge');
  assert.strictEqual(fav.isSnapshot({ id: '24w10a' }), true);
  assert.strictEqual(fav.isSnapshot({ id: '1.20.1', type: 'release' }), false);
  assert.strictEqual(fav.mcOf({ id: 'fabric-loader-0.16-1.20.1' }), '1.20.1');
});
t('toggle 收藏/取消', () => {
  const list = [{ id: 'a' }, { id: 'b', favorite: true }];
  const on = fav.toggle(list, 'a');
  assert.strictEqual(on.favorite, true);
  assert.strictEqual(on.count, 2);
  const off = fav.toggle(on.list, 'b');
  assert.strictEqual(off.count, 1);
});
t('classify 分组', () => {
  const g = fav.classify([
    { id: '1.20.1', type: 'release', favorite: true },
    { id: '1.20.1-forge', type: 'release' },
    { id: '24w10a', type: 'snapshot' },
    { id: '1.19.2', type: 'release' },
  ]);
  assert.strictEqual(g.favorite.length, 1);
  assert.strictEqual(g.loader.length, 1);
  assert.strictEqual(g.snapshot.length, 1);
  assert.strictEqual(g.release.length, 1);
});
t('search 关键词', () => {
  const r = fav.search([{ id: '1.20.1-fabric' }, { id: '1.19-forge' }], 'FABRIC');
  assert.strictEqual(r.length, 1);
});
t('groupByMc 按 MC 版本聚合且降序', () => {
  const g = fav.groupByMc([{ id: '1.20.1' }, { id: '1.20.1-fabric' }, { id: '1.19.2' }]);
  assert.strictEqual(g.length, 2);
  assert.strictEqual(g[0].mc, '1.20.1');
  assert.strictEqual(g[0].versions.length, 2);
});

section('script-export 启动脚本');
t('tokenize 保留引号内空格', () => {
  assert.deepStrictEqual(script.tokenize('java -Xmx4G -Dpath="C:\\Program Files\\x" main'),
    ['java', '-Xmx4G', '-Dpath=C:\\Program Files\\x', 'main']);
});
t('quoteWin / quotePosix', () => {
  assert.strictEqual(script.quoteWin('C:\\Program Files\\java.exe'), '"C:\\Program Files\\java.exe"');
  assert.strictEqual(script.quoteWin('simple'), 'simple');
  assert.strictEqual(script.quotePosix("it's"), "'it'\\''s'");
});
t('sanitize 脱敏令牌', () => {
  const s = script.sanitize('java -Dauth_access_token=abc123 -Xmx4G');
  assert.ok(s.includes('<YOUR_TOKEN>'));
  assert.ok(!s.includes('abc123'));
  assert.strictEqual(script.sanitize('-Dauth_access_token=abc', true), '-Dauth_access_token=abc');
});
t('generate 生成三平台脚本', () => {
  const cmd = 'java -Xmx4G -jar game.jar';
  const w = script.generate(cmd, 'win', { name: '测试', javaPath: 'C:\\java\\java.exe' });
  assert.strictEqual(w.ext, 'bat');
  assert.ok(w.content.includes('chcp 65001'));
  assert.ok(w.content.includes('C:\\java\\java.exe'));
  const m = script.generate(cmd, 'mac', {});
  assert.strictEqual(m.ext, 'command');
  assert.ok(m.content.startsWith('#!/bin/bash'));
  const l = script.generate(cmd, 'linux', {});
  assert.strictEqual(l.ext, 'sh');
});
t('preview 检测敏感信息', () => {
  const p = script.preview('java --accessToken secret -Xmx4G');
  assert.strictEqual(p.hasSensitive, true);
  assert.ok(p.tokenCount >= 3);
});

section('modpack-export 整合包导出');
t('includeMod 过滤', () => {
  assert.strictEqual(pack.includeMod('jei-1.20.1.jar'), true);
  assert.strictEqual(pack.includeMod('x.jar.disabled'), false);
  assert.strictEqual(pack.includeMod('~tmp.jar'), false);
  assert.strictEqual(pack.includeMod('readme.txt'), false);
});
t('parseModFilename 解析 id/版本', () => {
  const r = pack.parseModFilename('jei-1.20.1-forge.jar');
  assert.strictEqual(r.id, 'jei');
  assert.strictEqual(r.version, '1.20.1-forge');
  const r2 = pack.parseModFilename('sodium-0.5.8.jar');
  assert.strictEqual(r2.id, 'sodium');
  assert.strictEqual(r2.version, '0.5.8');
});
t('buildModList 去重排序', () => {
  const l = pack.buildModList(['zeta-1.0.jar', 'alpha-2.0.jar', 'zeta-1.1.jar', 'x.jar.disabled']);
  assert.strictEqual(l.length, 2);
  assert.strictEqual(l[0].id, 'alpha');
});
t('validate 校验', () => {
  assert.strictEqual(pack.validate({ name: '', mcVersion: '1.20.1' }).ok, false);
  assert.strictEqual(pack.validate({ name: 'x', mcVersion: '1.20.1', loader: 'fabric' }).ok, true);
  assert.strictEqual(pack.validate({ name: 'x', mcVersion: '1.20.1', loader: 'weird' }).ok, false);
});
t('buildNclManifest 结构', () => {
  const m = pack.buildNclManifest({ name: '测试包', mcVersion: '1.20.1', loader: 'fabric', mods: ['a-1.0.jar'] });
  assert.strictEqual(m.format, 'nclpack');
  assert.strictEqual(m.counts.mods, 1);
  assert.ok(m.createdAt);
});
t('buildCurseManifest 结构', () => {
  const m = pack.buildCurseManifest({ name: 'x', mcVersion: '1.20.1', loader: 'forge', loaderVersion: '47.0', mods: ['a-1.0.jar'] });
  assert.strictEqual(m.manifestType, 'minecraftModpack');
  assert.strictEqual(m.minecraft.modLoaders[0].primary, true);
  assert.strictEqual(m.files.length, 1);
});
t('humanSize', () => {
  assert.strictEqual(pack.humanSize(1048576), '1.0 MB');
});

section('loader-extra 加载器兼容');
t('requiredJava 版本映射', () => {
  assert.strictEqual(loader.requiredJava('1.7.10'), 8);
  assert.strictEqual(loader.requiredJava('1.18.2'), 17);
  assert.strictEqual(loader.requiredJava('1.21.1'), 21);
});
t('le/ge 版本比较', () => {
  assert.strictEqual(loader.le('1.12.2', '1.12.2'), true);
  assert.strictEqual(loader.le('1.13', '1.12.2'), false);
  assert.strictEqual(loader.ge('1.20.1', '1.14'), true);
});
t('check 主流加载器可安装', () => {
  assert.strictEqual(loader.check('1.20.1', 'fabric').installable, true);
  assert.strictEqual(loader.check('1.20.1', 'neoforge').supported, false, 'NeoForge 不支持 1.20.1');
  assert.strictEqual(loader.check('1.20.4', 'neoforge').supported, true);
});
t('check LiteLoader 小众加载器识别且可一键安装', () => {
  const r = loader.check('1.12.2', 'liteloader');
  assert.strictEqual(r.supported, true);
  assert.strictEqual(r.installable, true);
  const r2 = loader.check('1.20.1', 'liteloader');
  assert.strictEqual(r2.supported, false);
});
t('available 列出可用加载器', () => {
  const a = loader.available('1.20.1');
  assert.ok(a.some((x) => x.key === 'fabric'));
  assert.ok(!a.some((x) => x.key === 'liteloader'));
});

section('home-editor 自定义主页');
t('renderMarkdown 基本语法', () => {
  const h = home.renderMarkdown('# 标题\n**粗体** 和 `代码`\n- 列表项');
  assert.ok(h.includes('<h1>标题</h1>'));
  assert.ok(h.includes('<strong>粗体</strong>'));
  assert.ok(h.includes('<code>代码</code>'));
  assert.ok(h.includes('<li>列表项</li>'));
});
t('renderMarkdown XSS 转义', () => {
  const h = home.renderMarkdown('<script>alert(1)</script>');
  assert.ok(!h.includes('<script>'));
  assert.ok(h.includes('&lt;script&gt;'));
});
t('validatePage 校验链接', () => {
  const r = home.validatePage({ title: 'x', blocks: [{ type: 'links', links: [{ label: 'a', url: 'javascript:alert(1)' }] }] });
  assert.strictEqual(r.ok, false);
  const r2 = home.validatePage({ title: 'x', blocks: [{ type: 'text', text: 'hello' }] });
  assert.strictEqual(r2.ok, true);
});
t('renderPage 渲染区块', () => {
  const p = home.validatePage(home.defaultPage()).page;
  const h = home.renderPage(p);
  assert.ok(h.includes('<h1>'));
  assert.ok(h.includes('github.com'));
});
t('esc 转义完整', () => {
  assert.strictEqual(home.esc('<>&"\''), '&lt;&gt;&amp;&quot;&#39;');
});

section('feature-flags 功能开关');
t('defaults 全部开启', () => {
  const d = flags.defaults();
  assert.ok(Object.values(d).every((x) => x === true));
});
t('normalize 核心页强制为 true', () => {
  const n = flags.normalize({ game: false, settings: false, wiki: false });
  assert.strictEqual(n.game, true);
  assert.strictEqual(n.settings, true);
  assert.strictEqual(n.wiki, false);
});
t('set 拒绝关闭核心页', () => {
  const r = flags.set(flags.defaults(), 'game', false);
  assert.strictEqual(r.changed, false);
  assert.ok(r.error);
});
t('set 可关闭非核心页', () => {
  const r = flags.set(flags.defaults(), 'tools', false);
  assert.strictEqual(r.changed, true);
  assert.strictEqual(r.flags.tools, false);
});
t('visibleNav 只返回导航页', () => {
  const v = flags.visibleNav(flags.defaults());
  assert.ok(v.includes('game') && v.includes('tools'));
  assert.ok(!v.includes('bgm') && !v.includes('favorites'));
});

section('help-library 帮助库');
t('categories 非空', () => {
  assert.ok(help.categories().length >= 4);
});
t('byCategory 过滤', () => {
  assert.ok(help.byCategory('入门').every((a) => a.category === '入门'));
  assert.strictEqual(help.byCategory('不存在').length, 0);
});
t('search 命中', () => {
  assert.ok(help.search('内存').length >= 1);
  assert.strictEqual(help.search('').length, help.ARTICLES.length);
});
t('get 返回相关文章', () => {
  const a = help.get('start');
  assert.ok(a);
  assert.ok(Array.isArray(a.related));
  assert.strictEqual(help.get('不存在'), null);
});

console.log('\n========================================');
console.log(`结果：${pass} 通过 / ${fail} 失败 / 共 ${pass + fail}`);
process.exit(fail ? 1 : 0);
