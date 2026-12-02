'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cs = require('../main/cloud-sync');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-sync-'));

function mkBase(ts, dev, accent, mods, versions) {
  return {
    schema: 1, deviceId: dev, updatedAt: ts,
    prefs: { accent, memory: 2048 },
    versions: { current: versions ? versions.current : 'a', list: versions ? versions.list : [] },
    mods: mods || {}
  };
}

const local = mkBase(1000, 'dev-A', 'pink',
  { inst: [{ modId: 'm1', versionId: '1', source: 'modrinth' }] },
  { current: 'a', list: [{ id: 'a', name: 'A' }] });

const remote = mkBase(2000, 'dev-B', 'blue',
  { inst: [{ modId: 'm2', versionId: '2', source: 'curseforge' }] },
  { current: 'b', list: [{ id: 'b', name: 'B' }] });

assert.strictEqual(cs.hasConflict(remote, local), true);
const merged = cs.mergeProfiles(remote, local, 'merge');
assert.strictEqual(merged.prefs.accent, 'blue');
assert.deepStrictEqual(merged.versions.list.map((v) => v.id).sort(), ['a', 'b']);
assert.deepStrictEqual(merged.mods.inst.map((m) => m.modId).sort(), ['m1', 'm2']);
console.log('✓ cloud-sync: 时间戳+设备冲突与清单并集');

assert.strictEqual(cs.mergeProfiles(remote, local, 'cloud').prefs.accent, 'blue');
assert.strictEqual(cs.mergeProfiles(remote, local, 'local').prefs.accent, 'pink');
console.log('✓ cloud-sync: 云端覆盖/本地覆盖');

const localPath = cs.profilePath(tmp);
fs.writeFileSync(localPath, JSON.stringify(local));
assert.strictEqual(cs.loadLocal(tmp).deviceId, 'dev-A');
cs.saveLocal(tmp, merged);
assert.strictEqual(cs.loadLocal(tmp).prefs.accent, 'blue');
console.log('✓ cloud-sync: profile本地读写');

const installed = { inst: ['m1:1'] };
const missing = cs.missingMods(merged, installed);
assert.strictEqual(missing.length, 1);
assert.strictEqual(missing[0].modId, 'm2');
assert.strictEqual(cs.missingMods(merged, { inst: ['m1:1', 'm2:2'] }).length, 0);
console.log('✓ cloud-sync: 缺失Mod检测');

const built = cs.buildProfile({ global: { accent: 'pink', gameRoot: '/abs', ai: { apiKey: 'K' } } },
  { current: 'x', list: [{ id: 'x', versionId: '1.20.1' }] }, tmp);
assert.strictEqual(JSON.stringify(built).includes('/abs'), false);
assert.strictEqual(JSON.stringify(built).includes('apiKey'), false);
console.log('✓ cloud-sync: 构建profile过滤敏感字段');

function makeSyncWith(handler) {
  const cfgPath = path.join(tmp, 'cfg.json');
  fs.writeFileSync(cfgPath, JSON.stringify({ url: 'http://127.0.0.1:9/?sharecode=X' }));
  const cloud = require('../main/cloud-client');
  cloud.get = handler.get;
  cloud.post = handler.post;
  let applied = null;
  const sy = cs.makeSync(cfgPath, tmp, () => ({ global: { accent: 'pink' } }),
    () => ({ current: 'a', list: [] }), (p) => { applied = p; });
  return { sy, applied: () => applied };
}

(async () => {
let caseSync = makeSyncWith({
  get: async () => { const e = new Error('offline'); e.kind = 'network'; throw e; },
  post: async () => { const e = new Error('offline'); e.kind = 'network'; throw e; }
});
let r = await caseSync.sy.syncNow('token', {});
assert.strictEqual(r.ok, false);
assert.strictEqual(cs.loadLocal(tmp).schema, 1, '离线失败不应破坏本地');
console.log('✓ cloud-sync: 离线失败不影响本地');

caseSync = makeSyncWith({
  get: async () => { const e = new Error('expired'); e.kind = 'unauthorized'; throw e; },
  post: async () => { return { ok: true, updatedAt: Date.now() }; }
});
r = await caseSync.sy.syncNow('token', {});
assert.strictEqual(r.ok, false);
assert.strictEqual(r.unauthorized, true);
console.log('✓ cloud-sync: 401自动登出提示');

console.log('✓ cloud-sync: 全部通过');
fs.rmSync(tmp, { recursive: true, force: true });

})().catch((e) => { console.error(e); process.exit(1); });
