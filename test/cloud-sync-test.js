'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cs = require('../main/cloud-sync');
const cloud = require('../main/cloud-client');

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

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-sync-e2e-'));
const origGet = cloud.get;
const origPost = cloud.post;

function mkDir(name) {
  const d = path.join(root, name);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

function mkSync(dir, settings, instances, applied) {
  const cfg = path.join(dir, 'cfg.json');
  fs.writeFileSync(cfg, JSON.stringify({ url: 'http://127.0.0.1:9/?sharecode=X' }));
  const apply = (p) => {
    applied.p = p;
    if (p.prefs && settings.global) {
      for (const k of Object.keys(p.prefs)) settings.global[k] = p.prefs[k];
    }
  };
  return cs.makeSync(cfg, dir, () => settings, () => instances, apply);
}

let store = null;
cloud.get = async () => (store ? { ok: true, profile: store.profile, updatedAt: store.updatedAt } : { ok: true });
cloud.post = async (_cfg, _p, body) => {
  store = { profile: body.profile, updatedAt: Date.now() + 1 };
  return { ok: true, updatedAt: store.updatedAt };
};

const dirA = mkDir('devA');
const appliedA = {};
const settingsA = { global: { accent: 'pink', gameRoot: '/absA', ai: { apiKey: 'SECRET' } } };
const instancesA = { current: 'a', list: [{ id: 'a', name: 'A', versionId: '1.20.1' }] };
const syA = mkSync(dirA, settingsA, instancesA, appliedA);
fs.writeFileSync(cs.profilePath(dirA), JSON.stringify({
  schema: 1, deviceId: 'dev-A', updatedAt: 0,
  prefs: {}, versions: { current: '', list: [] }, mods: {}
}));
const rA = await syA.syncNow('t', {});
assert.strictEqual(rA.ok, true);
assert.strictEqual(store.profile.prefs.accent, 'pink', 'A 上传后云端应有 pink');
assert.strictEqual(store.profile.versions.list[0].id, 'a', 'A 上传后云端应有版本 a');
assert.strictEqual(JSON.stringify(store.profile).includes('SECRET'), false, 'apiKey 不应上云');
console.log('✓ syncNow E2E: 设备A 首次上传');

const storeAfterA = JSON.parse(JSON.stringify(store.profile));
const dirB = mkDir('devB');
const appliedB = {};
const settingsB = { global: { accent: 'blue' } };
const instancesB = { current: 'b', list: [{ id: 'b', name: 'B' }] };
const syB = mkSync(dirB, settingsB, instancesB, appliedB);
const rB = await syB.syncNow('t', {});
assert.strictEqual(rB.ok, true);
assert.strictEqual(rB.conflict, true, '换设备登录应触发冲突');
assert.strictEqual(rB.remoteNewer, true, '应识别云端较新');
assert.strictEqual(store.profile.prefs.accent, 'pink', '冲突合并后云端应保留 A 的 pink（不被 B 的 blue 清空）');
assert.ok(store.profile.versions.list.some((v) => v.id === 'a'), '合并后应保留 A 的版本 a');
assert.ok(store.profile.versions.list.some((v) => v.id === 'b'), '合并后应保留 B 的版本 b');
console.log('✓ syncNow E2E: 设备B 换机冲突检测 + 合并保留云端数据');

const rB2 = await syB.syncNow('t', {});
assert.strictEqual(rB2.ok, true);
assert.strictEqual(rB2.conflict, false, '同一设备连续同步不应再报冲突');
assert.strictEqual(store.profile.prefs.accent, 'pink', '同设备二次同步不应把云端改回本地旧值');
assert.ok(store.profile.versions.list.some((v) => v.id === 'a'), '同设备二次同步后仍应保留 A 的版本 a，不应收缩覆盖云端');
console.log('✓ syncNow E2E: 同设备二次同步无冲突且不覆盖云端');

settingsB.global.accent = 'green';
const rB3 = await syB.syncNow('t', {});
assert.strictEqual(rB3.ok, true);
assert.strictEqual(rB3.action, 'upload_local', '同设备改偏好后应走本地上传分支');
assert.strictEqual(store.profile.prefs.accent, 'green', '偏好改动应同步上云');
assert.ok(store.profile.versions.list.some((v) => v.id === 'a'), '同设备改偏好后再同步仍应保留 A 的版本 a，不应收缩覆盖云端');
assert.ok(store.profile.versions.list.some((v) => v.id === 'b'), '同设备改偏好后再同步仍应保留 B 的版本 b');
settingsB.global.accent = 'pink';
await syB.syncNow('t', {});
console.log('✓ syncNow E2E: 同设备改偏好后再同步不收缩云端版本清单');

const dirC = mkDir('devC');
const appliedC = {};
const syC = mkSync(dirC, { global: { accent: 'white' } }, { current: '', list: [] }, appliedC);
const rC = await syC.syncNow('t', {});
assert.strictEqual(rC.ok, true);
assert.strictEqual(rC.conflict, true, '全新设备带本地默认偏好时应报冲突');
assert.strictEqual(store.profile.prefs.accent, 'pink', '合并后云端应保留 pink');
console.log('✓ syncNow E2E: 全新设备冲突合并保留云端数据');

const dirD = mkDir('devD');
const appliedD = {};
const syD = mkSync(dirD, { global: {} }, { current: '', list: [] }, appliedD);
fs.writeFileSync(cs.profilePath(dirD), JSON.stringify({
  schema: 1, deviceId: 'dev-D', updatedAt: 0,
  prefs: {}, versions: { current: '', list: [] }, mods: {}
}));
const rD = await syD.syncNow('t', {});
assert.strictEqual(rD.ok, true);
assert.strictEqual(rD.action, 'restore_remote', '本地与基线一致且云端较新时应恢复云端');
assert.strictEqual(appliedD.p.prefs.accent, 'pink', '应以云端数据恢复本地');
console.log('✓ syncNow E2E: 无本地改动时恢复云端');

cloud.get = origGet;
cloud.post = origPost;
fs.rmSync(root, { recursive: true, force: true });
console.log('✓ cloud-sync E2E: 全部通过');
console.log('✓ cloud-sync: 全部通过');
fs.rmSync(tmp, { recursive: true, force: true });

})().catch((e) => { console.error(e); process.exit(1); });
