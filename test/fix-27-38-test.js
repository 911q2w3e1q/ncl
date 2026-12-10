'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const AdmZip = require('adm-zip');

const gc = require('../main/game-config');
const dc = require('../main/depcheck');
const advisor = require('../main/dep-advisor');
const rules = require('../main/ai-rules');
const jd = require('../main/java-doctor');
const li = require('../main/log-insight');

let pass = 0;
let fail = 0;
const pending = [];
function test(name, fn) {
  try {
    const r = fn();
    if (r && typeof r.then === 'function') pending.push({ name, promise: r });
    else { pass++; console.log('PASS ' + name); }
  } catch (e) { fail++; console.error('FAIL ' + name + ' -> ' + (e && e.message)); }
}

const DISK = [
  'version:3578',
  'renderDistance:12',
  'graphicsMode:1',
  'ao:2',
  'smoothLighting:2',
  'particles:0',
  'renderClouds:fast',
  'fov:0.0',
  'gamma:0.5',
  'difficulty:2',
  'customThing:keep',
  '',
].join('\n');

test('27 view 解码真实 MC 格式', () => {
  const items = gc.view(DISK).groups.flatMap((g) => g.items);
  const get = (id) => items.find((x) => x.id === id).value;
  assert.strictEqual(get('graphicsMode'), 'fancy');
  assert.strictEqual(get('ao'), 'high');
  assert.strictEqual(get('smoothLighting'), 'high');
  assert.strictEqual(get('particles'), 'all');
  assert.strictEqual(get('clouds'), true);
  assert.strictEqual(get('fov'), 70);
  assert.strictEqual(get('brightness'), 0.5);
  assert.strictEqual(get('difficulty'), 'normal');
  assert.strictEqual(gc.view(DISK).unknownCount, 2);
});

test('27 apply 只写真实格式且保留未知与未改项', () => {
  const items = gc.view(DISK).groups.flatMap((g) => g.items);
  const changes = {};
  for (const it of items) changes[it.id] = String(it.value);
  const same = gc.apply(DISK, changes);
  assert.strictEqual(same, DISK);

  const next = gc.apply(DISK, {
    graphicsMode: 'fast', ao: 'off', particles: 'minimal', clouds: 'false',
    fov: '110', brightness: '0.8', difficulty: 'hard',
  });
  assert(next.includes('graphicsMode:0'));
  assert(next.includes('ao:0'));
  assert(next.includes('particles:2'));
  assert(next.includes('renderClouds:false'));
  assert(next.includes('fov:1.0'));
  assert(next.includes('gamma:0.8'));
  assert(next.includes('difficulty:3'));
  assert(next.includes('customThing:keep'));
  assert(next.includes('renderDistance:12'));
  assert(!/graphicsMode:(fast|fancy|balanced)/.test(next));
  assert(!/^fov:70$/m.test(next));
  assert(!/^brightness:/m.test(next));
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-fix-'));
function writeJar(name, files) {
  const zip = new AdmZip();
  for (const key of Object.keys(files)) zip.addFile(key, Buffer.from(files[key]));
  zip.writeZip(path.join(tmp, name));
}

writeJar('qexample.jar', {
  'quilt.mod.json': JSON.stringify({ quilt_loader: { id: 'qexample', depends: [{ id: 'qsl', versions: '>=0.5' }] } }),
});
writeJar('provider.jar', {
  'META-INF/mods.toml': '[[mods]]\nmodId="first"\n[[mods]]\nmodId="second"\n',
});
writeJar('consumer.jar', {
  'META-INF/mods.toml': '[[mods]]\nmodId="consumer"\n[[dependencies.consumer]]\nmodId="second"\nmandatory=true\n',
});
writeJar('example.jar', {
  'META-INF/mods.toml': [
    '[[mods]]', 'modId="example"',
    '[[dependencies.example]]', 'modId="fabric"', 'mandatory=true',
    '[[dependencies.example]]', 'modId="clienttweaks"', 'mandatory=true',
    '[[dependencies.example]]', 'modId="optional_lib"', 'mandatory=false',
    '[[dependencies.example]]', 'modId="server_lib"', 'side="SERVER"', 'mandatory=true',
  ].join('\n'),
});
fs.mkdirSync(path.join(tmp, 'other'), { recursive: true });
writeJar(path.join('other', 'nested.jar').replace(/\\/g, '/'), {
  'fabric.mod.json': JSON.stringify({ id: 'nestedmod', depends: {} }),
});

test('29 Quilt 数组依赖登记真实 id', () => {
  const ids = dc.scanMissingDeps(tmp).missing.map((m) => m.modId);
  assert(ids.includes('qsl'));
  assert(!ids.includes('0'));
});

test('30 Forge 可选与服务端依赖不missing', () => {
  const ids = dc.scanMissingDeps(tmp).missing.map((m) => m.modId);
  assert(!ids.includes('optional_lib'));
  assert(!ids.includes('server_lib'));
});

test('31 同 jar 多 modId 全部登记', () => {
  const ids = dc.scanMissingDeps(tmp).missing.map((m) => m.modId);
  assert(!ids.includes('second'));
});

test('32 普通模组不再静态豁免', () => {
  const ids = dc.scanMissingDeps(tmp).missing.map((m) => m.modId);
  assert(ids.includes('fabric'));
  assert(ids.includes('clienttweaks'));
});

test('34 检测不递归且离线可用', async () => {
  assert.strictEqual(dc.collectJars(tmp).filter((p) => /nested\.jar$/.test(p)).length, 0);
  const oldFetch = global.fetch;
  global.fetch = () => Promise.reject(new Error('offline'));
  try {
    const r = await dc.checkLaunchDeps(tmp, { onLog: () => {} });
    assert.strictEqual(r.checked, true);
    assert.strictEqual(r.skipped, false);
    assert(r.missing.length > 0);
  } finally {
    global.fetch = oldFetch;
  }
});

test('33 sodium-extra 不冒充 sodium', () => {
  assert.strictEqual(advisor.matchesInstalled({ id: 'sodium', name: 'Sodium' }, ['sodium-extra']), false);
  assert.strictEqual(advisor.matchesInstalled({ id: 'sodium', name: 'Sodium' }, ['Sodium-extra-1.0.jar']), false);
  assert.strictEqual(advisor.matchesInstalled({ id: 'sodium', name: 'Sodium' }, ['sodium']), true);
  assert.strictEqual(advisor.matchesInstalled({ id: 'sodium', name: 'Sodium' }, [{ id: 'other', provides: ['sodium'] }]), true);
});

test('35 -Xmx 单位换算与覆盖顺序', () => {
  assert.strictEqual(rules.parseMemoryMB('-Xmx4G'), 4096);
  assert.strictEqual(rules.parseMemoryMB('-Xmx4g'), 4096);
  assert.strictEqual(rules.parseMemoryMB('-Xmx4096M'), 4096);
  assert.strictEqual(rules.parseMemoryMB('-Xmx4194304'), 4);
  assert.strictEqual(rules.parseMemoryMB('-Xmx2048K'), 2);
  assert.strictEqual(rules.parseMemoryMB('-Xmx512M -Xmx4G'), 4096);
  const low = rules.analyzeByRules({ settings: { jvmArgs: '-Xmx4m' } });
  assert(low.causes.some((c) => /分配内存偏小/.test(c.title)));
  assert(low.causes.some((c) => /-Xmx4M/.test(c.detail)));
  const high = rules.analyzeByRules({ settings: { jvmArgs: '-Xmx4G' } });
  assert(!high.causes.some((c) => /分配内存偏小/.test(c.title)));
  const override = rules.analyzeByRules({ settings: { memory: 512, jvmArgs: '-Xmx4G' } });
  assert(!override.causes.some((c) => /分配内存偏小/.test(c.title)));
  const overrideLow = rules.analyzeByRules({ settings: { memory: 4096, jvmArgs: '-Xmx512M' } });
  assert(overrideLow.causes.some((c) => /分配内存偏小/.test(c.title)));
});

test('36 Java 版本建议与版本 JSON 一致', () => {
  assert.strictEqual(jd.requiredJava('1.16.5').major, 8);
  assert.strictEqual(jd.requiredJava('1.17').major, 16);
  assert.strictEqual(jd.requiredJava('1.18.2').major, 17);
  assert.strictEqual(jd.requiredJava('1.20.1').major, 17);
  assert.strictEqual(jd.requiredJava('1.20.5').major, 21);
  assert.strictEqual(jd.requiredJava('1.21.1').major, 21);
  assert.strictEqual(jd.requiredJava('1.21.1', { javaVersion: { majorVersion: 17 } }).major, 17);
  assert.strictEqual(jd.diagnose(jd.parseVersion('java version "1.8.0_372"'), '1.20.5', null, null).compatible, false);
});

test('38 tick 告警与 GC 分开计数', () => {
  const lag = li.performance([li.parseLine('[10:00:00] [WARN] Can\'t keep up! 150 ms for tick')], '');
  assert.strictEqual(lag.lagWarningCount, 1);
  assert.strictEqual(lag.gcCount, 0);
  const gcLines = [li.parseLine('[10:00:01] [INFO] [gc] GC(0) Pause Young (G1 Evacuation Pause) 30M->10M(100M) 2.3ms')];
  const real = li.performance(gcLines, gcLines.map((x) => x.text).join('\n'));
  assert.strictEqual(real.gcCount, 1);
  assert.strictEqual(real.lagWarningCount, 0);
});

(async () => {
  for (const t of pending) {
    try { await t.promise; pass++; console.log('PASS ' + t.name); }
    catch (e) { fail++; console.error('FAIL ' + t.name + ' -> ' + (e && e.message)); }
  }
  console.log('\n通过 ' + pass + ' / 失败 ' + fail);
  process.exit(fail ? 1 : 0);
})();
