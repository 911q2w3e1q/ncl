'use strict';

const assert = require('assert');
const path = require('path');
const os = require('os');
const fs = require('fs');
const cs = require('../main/cloud-sync');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-schema-'));

const settings = {
  global: {
    accent: 'pink', backgroundName: 'sky.png', memory: 2048, width: 854,
    height: 480, fullscreen: false, jvmArgs: '', isolation: true, mirror: false,
    autoInstallPrereq: false, versionDisplayNames: { a: 'A' },
    gameRoot: 'C:/absolute/path', gameRootPrev: 'D:/old',
    ai: { apiKey: 'SECRET_AI_KEY' }, dl: { key: 'SECRET_DL' },
    password: 'SECRET_PW', token: 'SECRET_TOKEN'
  }
};
const instances = { current: 'inst-1', list: [
  { id: 'inst-1', name: 'A', versionId: '1.20.1-fabric', gameRootRef: '.' }
] };

const p = cs.buildProfile(settings, instances, tmp);
assert.strictEqual(p.schema, cs.SCHEMA);
assert.strictEqual(p.prefs.accent, 'pink');
assert.strictEqual(p.prefs.backgroundName, 'sky.png');
assert.ok(!('background' in p.prefs), '背景图本体不应同步');
assert.ok(!('gameRoot' in p.prefs) && !('gameRootPrev' in p.prefs), '绝对路径不应同步');
assert.ok(!Object.keys(p.prefs).some((k) => /apiKey|dl|password|token/i.test(k)), '敏感字段不应同步');
assert.strictEqual(p.versions.current, 'inst-1');
assert.strictEqual(p.versions.list.length, 1);
assert.strictEqual(p.versions.list[0].gameRootRef, '.');
assert.ok(!JSON.stringify(p).includes('SECRET'), 'profile 不含任何密文');
assert.strictEqual(cs.validateProfile(p), true);
assert.strictEqual(cs.validateProfile({}), false);
assert.strictEqual(cs.validateProfile({ schema: 999, prefs: {}, versions: {}, mods: {} }), false);
assert.strictEqual(cs.SENSITIVE_KEYS.includes('apiKey'), true);
console.log('✓ cloud-schema: 结构/白名单/敏感字段全部通过');

const remote = JSON.parse(JSON.stringify(p));
remote.updatedAt = p.updatedAt + 1000;
remote.deviceId = 'other-device';
remote.prefs.accent = 'blue';
assert.strictEqual(cs.hasConflict(remote, p), true, '远端更新且设备不同应冲突');
const merged = cs.mergeProfiles(remote, p, 'merge');
assert.strictEqual(merged.prefs.accent, 'blue');
console.log('✓ cloud-schema: 冲突检测与合并通过');

fs.rmSync(tmp, { recursive: true, force: true });
