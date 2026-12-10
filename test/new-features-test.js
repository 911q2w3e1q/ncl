'use strict';

const assert = require('assert');
const path = require('path');
const M = path.join(__dirname, '..', 'main');

let pass = 0, fail = 0;
const results = [];
function test(name, fn) {
  try { fn(); pass++; results.push(['PASS', name]); }
  catch (e) { fail++; results.push(['FAIL', name + ' -> ' + (e && e.message)]); }
}

const gc = require(path.join(M, 'game-config'));
test('gc.parse 基本解析', () => {
  const r = gc.parse('renderDistance:12\nfullscreen:true\nmaxFps:120\n');
  assert.strictEqual(r.known.renderDistance, 12);
  assert.strictEqual(r.known.fullscreen, true);
  assert.strictEqual(r.known.maxFps, 120);
});
test('gc.parse 保留未知项', () => {
  const r = gc.parse('renderDistance:8\ncustomModSetting:xyz\n');
  assert.strictEqual(r.unknown.customModSetting, 'xyz');
});
test('gc.coerce 边界钳制', () => {
  assert.strictEqual(gc.coerce(gc.SCHEMA.renderDistance, 999), 32);
  assert.strictEqual(gc.coerce(gc.SCHEMA.renderDistance, -5), 2);
  assert.strictEqual(gc.coerce(gc.SCHEMA.maxFps, 'abc'), 120);
  assert.strictEqual(gc.coerce(gc.SCHEMA.fullscreen, 'true'), true);
});
test('gc.coerce enum 非法回退默认', () => {
  assert.strictEqual(gc.coerce(gc.SCHEMA.graphicsMode, 'ultra'), 'fancy');
  assert.strictEqual(gc.coerce(gc.SCHEMA.graphicsMode, 'fast'), 'fast');
});
test('gc.view 分组完整', () => {
  const v = gc.view('renderDistance:8\n');
  assert(v.groups.length >= 4);
  const video = v.groups.find((g) => g.id === 'video');
  assert(video.items.some((i) => i.id === 'renderDistance' && i.value === 8));
});
test('gc.apply 保留未知项', () => {
  const out = gc.apply('renderDistance:8\ncustomThing:keep\n', { renderDistance: 16 });
  assert(out.includes('renderDistance:16'));
  assert(out.includes('customThing:keep'));
});
test('gc.apply 新增缺失项', () => {
  const out = gc.apply('fullscreen:true\n', { maxFps: 90 });
  assert(out.includes('maxFps:90'));
  assert(out.includes('fullscreen:true'));
});
test('gc.diff 只列实际变化', () => {
  const d = gc.diff('renderDistance:8\n', { renderDistance: 8, maxFps: 90 });
  assert.strictEqual(d.length, 1);
  assert.strictEqual(d[0].id, 'maxFps');
});
test('gc.preset 三种方案可用', () => {
  for (const n of ['performance', 'balanced', 'quality']) {
    const p = gc.preset(n, 'renderDistance:12\n');
    assert.strictEqual(p.ok, true);
    assert(p.applied.includes('renderDistance:'));
  }
  assert.strictEqual(gc.preset('nope', '').ok, false);
});

const md = require(path.join(M, 'mod-deps'));
test('md.parseFabric 基本', () => {
  const r = md.parseFabric(JSON.stringify({ id: 'sodium', name: 'Sodium', version: '0.5.8', depends: { fabricloader: '>=0.14' } }));
  assert.strictEqual(r.id, 'sodium');
  assert.strictEqual(r.depends[0].id, 'fabricloader');
});
test('md.parseToml 依赖', () => {
  const toml = `modId="jei"\nversion="15.0"\ndisplayName="JEI"\n[[dependencies.jei]]\nmodId="forge"\nversionRange="[43,)"\nmandatory=true\n`;
  const r = md.parseToml(toml);
  assert.strictEqual(r.id, 'jei');
  assert(r.depends.some((d) => d.modId === 'forge' && d.mandatory === true));
});
test('md.cmpVersion 比较', () => {
  assert.strictEqual(md.cmpVersion('1.2.3', '1.2.2'), 1);
  assert.strictEqual(md.cmpVersion('0.5.8', '0.5.9'), -1);
  assert.strictEqual(md.cmpVersion('1.0', '1.0.0'), 0);
});
test('md.analyze 检测缺失前置', () => {
  const mods = [
    { name: 'a.jar', path: '/m/a.jar', isDir: false },
    { name: 'b.jar', path: '/m/b.jar', isDir: false },
  ];
  const deps = {
    listMods: () => mods,
    exists: () => false,
    readZipEntry: (p, entry) => {
      if (entry !== 'fabric.mod.json') return null;
      if (p.includes('a.jar')) return JSON.stringify({ id: 'moda', name: 'Mod A', version: '1.0', depends: { modb: '>=2.0' } });
      if (p.includes('b.jar')) return JSON.stringify({ id: 'modb', name: 'Mod B', version: '1.0', depends: {} });
      return null;
    },
  };
  const r = md.analyze('/m', deps);
  assert.strictEqual(r.total, 2);
  assert(r.missing.some((x) => x.need === 'modb' && x.versionMismatch));
});
test('md.analyze 检测冲突', () => {
  const deps = {
    listMods: () => [{ name: 'a.jar', path: '/m/a.jar' }],
    exists: () => false,
    readZipEntry: (p, e) => e === 'fabric.mod.json' ? JSON.stringify({ id: 'moda', name: 'A', version: '1', breaks: { optifine: 'any' } }) : null,
  };
  const r = md.analyze('/m', deps);
  assert.strictEqual(r.conflicts.length, 0);
});

const si = require(path.join(M, 'save-insight'));
test('si.humanSize', () => {
  assert.strictEqual(si.humanSize(512), '512 B');
  assert(si.humanSize(2048).includes('KB'));
  assert(si.humanSize(10485760).includes('MB'));
});
test('si.extractLevelScalars 空输入', () => {
  const r = si.extractLevelScalars(Buffer.alloc(4));
  assert.deepStrictEqual(r, {});
});
test('si.analyzeWorld 结构', () => {
  const deps = {
    listDir: (p) => {
      if (p === '/w') return [
        { name: 'level.dat', size: 1024, isDir: false, path: '/w/level.dat' },
        { name: 'region', isDir: true, path: '/w/region' },
        { name: 'playerdata', isDir: true, path: '/w/playerdata' },
      ];
      if (p === '/w/region') return [
        { name: 'r.0.0.mca', size: 4096, isDir: false },
        { name: 'r.0.1.mca', size: 0, isDir: false },
      ];
      if (p === '/w/playerdata') return [{ name: 'abc.dat', size: 512, isDir: false }];
      return [];
    },
    readBytes: () => Buffer.alloc(16),
  };
  const r = si.analyzeWorld('/w', deps);
  assert.strictEqual(r.regions, 2);
  assert.strictEqual(r.players, 1);
  assert.strictEqual(r.hasLevelDat, true);
  assert(r.suspicious.some((s) => /0 字节/.test(s.reason)));
  assert.strictEqual(r.healthy, false);
});

const lb = require(path.join(M, 'launcher-backup'));
test('lb.buildSnapshot 脱敏', () => {
  const snap = lb.buildSnapshot({
    launcherVersion: '1.0.13',
    settings: { a: 1 },
    accounts: [{ id: 'x', name: 'Steve', accessToken: 'SECRET', password: 'PWD' }],
    instances: [{ id: 'i', name: 'Test', mcVersion: '1.20.1' }],
  });
  assert.strictEqual(snap.accounts[0].accessToken, undefined);
  assert.strictEqual(snap.accounts[0].password, undefined);
  assert.strictEqual(snap.accounts[0].name, 'Steve');
  assert.strictEqual(snap.meta.sanitized, true);
});
test('lb.buildSnapshot keepTokens', () => {
  const snap = lb.buildSnapshot({ accounts: [{ id: 'x', accessToken: 'TOK' }] }, { keepTokens: true });
  assert.strictEqual(snap.accounts[0].accessToken, 'TOK');
});
test('lb.validate 合法', () => {
  const s = lb.buildSnapshot({ launcherVersion: '1.0.13', accounts: [{ id: 'a' }] });
  const v = lb.validate(lb.serialize(s));
  assert.strictEqual(v.ok, true);
  assert.strictEqual(v.data.accounts.length, 1);
});
test('lb.validate 非法 JSON', () => {
  assert.strictEqual(lb.validate('not json').ok, false);
  assert.strictEqual(lb.validate('{}').ok, true);
});
test('lb.mergeSettings replace / merge', () => {
  assert.deepStrictEqual(lb.mergeSettings({ a: 1, b: 2 }, { b: 9 }, 'replace'), { b: 9 });
  assert.deepStrictEqual(lb.mergeSettings({ a: 1, b: 2 }, { b: 9 }, 'merge'), { a: 1, b: 9 });
});
test('lb.mergeAccounts 去重', () => {
  const r = lb.mergeAccounts([{ id: 'a', name: 'old' }], [{ id: 'a', name: 'new' }, { id: 'b' }]);
  assert.strictEqual(r.length, 2);
  assert.strictEqual(r.find((x) => x.id === 'a').name, 'new');
});

const lp = require(path.join(M, 'launch-preview'));
test('lp.tokenize 引号感知', () => {
  const t = lp.tokenize('java -jar "C:\\Program Files\\a.jar" -Xmx2G');
  assert.strictEqual(t.length, 4);
  assert.strictEqual(t[2], 'C:\\Program Files\\a.jar');
});
test('lp.parseMem 单位', () => {
  assert.strictEqual(lp.parseMem('2G'), 2048);
  assert.strictEqual(lp.parseMem('512M'), 512);
  assert.strictEqual(lp.parseMem('1048576k'), 1024);
});
test('lp.analyze 内存超限告警', () => {
  const r = lp.analyze('java -Xmx16G -jar game.jar', { totalMemoryMB: 8192 });
  assert(r.warnings.some((w) => w.level === 'high' && /80%/.test(w.msg)));
  assert.strictEqual(r.healthy, false);
});
test('lp.analyze Xms>Xmx', () => {
  const r = lp.analyze('java -Xmx2G -Xms4G -jar game.jar', { totalMemoryMB: 16384 });
  assert(r.warnings.some((w) => /初始内存/.test(w.msg)));
});
test('lp.analyze CMS on Java17', () => {
  const r = lp.analyze('java -XX:+UseConcMarkSweepGC -jar game.jar', { javaMajor: 17 });
  assert(r.warnings.some((w) => /CMS/.test(w.msg)));
});
test('lp.analyze 正常命令', () => {
  const r = lp.analyze('java -Xmx4G -XX:+UseG1GC -jar game.jar', { totalMemoryMB: 16384, javaMajor: 17 });
  assert.strictEqual(r.healthy, true);
  assert(r.segments.length > 0);
});

const li = require(path.join(M, 'log-insight'));
test('li.parseLine', () => {
  const l = li.parseLine('[12:34:56] [main/ERROR] Something failed');
  assert.strictEqual(l.time, '12:34:56');
  assert.strictEqual(l.level, 'ERROR');
});
test('li.cluster 归并', () => {
  const lines = [
    li.parseLine('[00:00:01] [ERROR] Error at block 123'),
    li.parseLine('[00:00:02] [ERROR] Error at block 456'),
  ];
  const c = li.cluster(lines, 2);
  assert.strictEqual(c.length, 1);
  assert.strictEqual(c[0].count, 2);
});
test('li.timeline 提取事件', () => {
  const lines = [li.parseLine('[10:00:00] [INFO] Preparing level "world"')];
  const t = li.timeline(lines);
  assert(t.some((e) => e.type === 'world'));
});
test('li.performance tick 统计', () => {
  const lines = [li.parseLine('[10:00:00] [WARN] Can\'t keep up! 150 ms for tick')];
  const p = li.performance(lines, lines.map((l) => l.text).join('\n'));
  assert(p.ticks.length > 0);
  assert(p.maxTickMs >= 150);
});
test('li.analyze 汇总', () => {
  const text = '[10:00:00] [INFO] Starting\n[10:00:01] [ERROR] Boom\n[10:00:02] [ERROR] Boom 2\n';
  const r = li.analyze(text);
  assert.strictEqual(r.counts.error, 2);
  assert.strictEqual(r.lineCount, 3);
  assert.strictEqual(r.healthy, false);
});

const jd = require(path.join(M, 'java-doctor'));
test('jd.parseVersion java8', () => {
  const r = jd.parseVersion('java version "1.8.0_372"\nJava(TM) SE Runtime Environment (build 1.8.0_372-b07)\n64-Bit');
  assert.strictEqual(r.major, 8);
  assert.strictEqual(r.bits, 64);
});
test('jd.parseVersion java17/21', () => {
  assert.strictEqual(jd.parseVersion('openjdk version "17.0.8" 2023-07-18').major, 17);
  assert.strictEqual(jd.parseVersion('openjdk 21.0.2 2024-01-16').major, 21);
});
test('jd.requiredJava 版本映射', () => {
  assert.strictEqual(jd.requiredJava('1.16.5').major, 8);
  assert.strictEqual(jd.requiredJava('1.18.2').major, 17);
  assert.strictEqual(jd.requiredJava('1.21.1').major, 21);
});
test('jd.loaderJava', () => {
  assert.strictEqual(jd.loaderJava('neoforge').major, 21);
  assert.strictEqual(jd.loaderJava('fabric').major, 17);
});
test('jd.diagnose 不兼容', () => {
  const r = jd.diagnose(jd.parseVersion('java version "1.8.0_372"'), '1.20.1', null, null);
  assert.strictEqual(r.compatible, false);
  assert(r.warnings.some((w) => w.level === 'high' && /Java 17/.test(w.msg)));
});
test('jd.diagnose 兼容', () => {
  const r = jd.diagnose(jd.parseVersion('openjdk version "17.0.8"'), '1.20.1', 'fabric', null);
  assert.strictEqual(r.compatible, true);
});

const tu = require(path.join(M, 'text-utils'));
test('tu.escapeHtml', () => {
  assert.strictEqual(tu.escapeHtml('<a href="x">&\''), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
});
test('tu.stripHtml', () => {
  assert.strictEqual(tu.stripHtml('<b>Hello</b> <i>World</i>'), 'Hello World');
  assert.strictEqual(tu.stripHtml('<script>x</script>ok'), 'ok');
});
test('tu.safeName', () => {
  assert.strictEqual(tu.safeName('a/b:c*d'), 'abcd');
  assert.strictEqual(tu.safeName('  a   b  '), 'a b');
});
test('tu.semverCompare', () => {
  assert.strictEqual(tu.semverCompare('1.20.1', '1.19.4'), 1);
  assert.strictEqual(tu.semverCompare('0.5.8', '0.5.9'), -1);
});
test('tu.groupBy', () => {
  const g = tu.groupBy([{ t: 'a' }, { t: 'b' }, { t: 'a' }], (x) => x.t);
  assert.strictEqual(g.a.length, 2);
});
test('tu.chunk', () => {
  const c = tu.chunk([1, 2, 3, 4, 5], 2);
  assert.strictEqual(c.length, 3);
  assert.deepStrictEqual(c[0], [1, 2]);
});
test('tu.formatBytes / formatDuration', () => {
  assert(tu.formatBytes(1048576).includes('MB'));
  assert.strictEqual(tu.formatDuration(3661), '1小时1分');
});
test('tu.deepClone', () => {
  const o = { a: { b: 1 } };
  const c = tu.deepClone(o);
  c.a.b = 9;
  assert.strictEqual(o.a.b, 1);
});
test('tu.clamp', () => {
  assert.strictEqual(tu.clamp(999, 0, 100), 100);
  assert.strictEqual(tu.clamp(-5, 0, 100), 0);
  assert.strictEqual(tu.clamp(50, 0, 100), 50);
});

console.log('\n===== 新增功能模块测试 =====');
for (const [status, name] of results) console.log(`${status}  ${name}`);
console.log(`\n通过 ${pass} / ${pass + fail}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
