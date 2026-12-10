'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cleaner = require('../main/cleaner');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try { fn(); passed++; console.log('  PASS ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + ' - ' + e.message); }
}

function mkGame() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-cleaner-'));
  fs.mkdirSync(path.join(root, 'crash-reports'), { recursive: true });
  fs.mkdirSync(path.join(root, 'mods'), { recursive: true });
  fs.mkdirSync(path.join(root, 'versions'), { recursive: true });
  fs.mkdirSync(path.join(root, 'saves'), { recursive: true });
  return root;
}

function touch(file, daysAgo) {
  fs.writeFileSync(file, 'x'.repeat(100));
  if (daysAgo !== undefined) {
    const t = Date.now() - daysAgo * 86400000;
    fs.utimesSync(file, t / 1000, t / 1000);
  }
}

console.log('=== cleaner 模块测试 ===');

test('模块导出完整', () => {
  for (const k of ['scan', 'clean', 'catalog', 'formatBytes', 'isInside', 'clampKeepDays']) {
    assert.strictEqual(typeof cleaner[k], 'function', k + ' 应为函数');
  }
});

test('分类目录包含四类', () => {
  const c = cleaner.catalog();
  assert.strictEqual(c.length, 4);
  assert.deepStrictEqual(c.map((x) => x.id).sort(), ['crashReports', 'hsErr', 'partials', 'temp'].sort());
});

test('clampKeepDays 边界', () => {
  assert.strictEqual(cleaner.clampKeepDays(-5), 0);
  assert.strictEqual(cleaner.clampKeepDays(9999), 365);
  assert.strictEqual(cleaner.clampKeepDays('abc'), 7);
  assert.strictEqual(cleaner.clampKeepDays(3), 3);
});

test('isInside 拦截越界与路径穿越', () => {
  const root = path.join(os.tmpdir(), 'ncl-root');
  assert.strictEqual(cleaner.isInside(root, path.join(root, 'a', 'b.txt')), true);
  assert.strictEqual(cleaner.isInside(root, root), false);
  assert.strictEqual(cleaner.isInside(root, path.join(root, '..', 'evil.txt')), false);
});

test('formatBytes 格式化', () => {
  assert.strictEqual(cleaner.formatBytes(512), '512 B');
  assert.ok(cleaner.formatBytes(2048).indexOf('KB') > 0);
  assert.ok(cleaner.formatBytes(3 * 1024 * 1024).indexOf('MB') > 0);
});

test('scan 正确分类各类垃圾', () => {
  const root = mkGame();
  touch(path.join(root, 'crash-reports', 'crash-2024-01-01_01.01.01-client.txt'), 30);
  touch(path.join(root, 'hs_err_pid1234.log'), 30);
  touch(path.join(root, 'download.part'), 2);
  touch(path.join(root, 'latest.log.1'), 2);
  touch(path.join(root, 'mods', 'foo.jar'), 30);
  touch(path.join(root, 'versions', '1.20.1.json'), 30);
  const r = cleaner.scan(root, { keepDays: 7 });
  assert.strictEqual(r.ok, true);
  const byId = {};
  r.categories.forEach((c) => { byId[c.id] = c; });
  assert.strictEqual(byId.crashReports.count, 1);
  assert.strictEqual(byId.hsErr.count, 1);
  assert.strictEqual(byId.partials.count, 1);
  assert.strictEqual(byId.temp.count, 1);
  assert.strictEqual(r.cleanableFiles, 4);
  fs.rmSync(root, { recursive: true, force: true });
});

test('scan 保留近期崩溃日志', () => {
  const root = mkGame();
  touch(path.join(root, 'crash-reports', 'crash-2024-06-01_12.00.00-client.txt'), 1);
  touch(path.join(root, 'crash-reports', 'crash-2023-01-01_01.00.00-client.txt'), 30);
  const r = cleaner.scan(root, { keepDays: 7 });
  const c = r.categories.find((x) => x.id === 'crashReports');
  assert.strictEqual(c.count, 2);
  assert.strictEqual(c.cleanableCount, 1);
  assert.strictEqual(c.files.filter((f) => f.recent).length, 1);
  fs.rmSync(root, { recursive: true, force: true });
});

test('keepDays 为 0 时清理全部', () => {
  const root = mkGame();
  touch(path.join(root, 'crash-reports', 'crash-2024-06-01_12.00.00-client.txt'), 0);
  const r = cleaner.scan(root, { keepDays: 0 });
  const c = r.categories.find((x) => x.id === 'crashReports');
  assert.strictEqual(c.cleanableCount, 1);
  fs.rmSync(root, { recursive: true, force: true });
});

test('scan 不碰 mods/versions/saves 内容', () => {
  const root = mkGame();
  touch(path.join(root, 'mods', 'foo.jar'), 30);
  touch(path.join(root, 'versions', '1.20.1.jar.part'), 30);
  fs.mkdirSync(path.join(root, 'saves', 'world'), { recursive: true });
  touch(path.join(root, 'saves', 'world', 'level.dat'), 30);
  const r = cleaner.scan(root, { keepDays: 7 });
  assert.strictEqual(r.totalFiles, 0, '子目录内容不应被扫描');
  fs.rmSync(root, { recursive: true, force: true });
});

test('clean 按勾选分类删除', () => {
  const root = mkGame();
  const p1 = path.join(root, 'crash-reports', 'crash-2023-01-01_01.00.00-client.txt');
  const p2 = path.join(root, 'download.part');
  touch(p1, 30);
  touch(p2, 30);
  const r = cleaner.clean(root, { keepDays: 7 }, ['partials']);
  assert.strictEqual(r.freedFiles, 1);
  assert.strictEqual(fs.existsSync(p1), true, '未勾选的崩溃报告应保留');
  assert.strictEqual(fs.existsSync(p2), false, '勾选的分片应删除');
  fs.rmSync(root, { recursive: true, force: true });
});

test('clean 保留近期日志不删', () => {
  const root = mkGame();
  const p = path.join(root, 'crash-reports', 'crash-2024-06-01_12.00.00-client.txt');
  touch(p, 1);
  const r = cleaner.clean(root, { keepDays: 7 }, ['crashReports']);
  assert.strictEqual(r.freedFiles, 0);
  assert.strictEqual(fs.existsSync(p), true);
  fs.rmSync(root, { recursive: true, force: true });
});

test('clean 全选删除全部可清理项', () => {
  const root = mkGame();
  touch(path.join(root, 'crash-reports', 'crash-2023-01-01_01.00.00-client.txt'), 30);
  touch(path.join(root, 'hs_err_pid9.log'), 30);
  touch(path.join(root, 'a.part'), 30);
  touch(path.join(root, 'b.tmp'), 30);
  const r = cleaner.clean(root, { keepDays: 7 });
  assert.strictEqual(r.freedFiles, 4);
  assert.strictEqual(r.failed.length, 0);
  fs.rmSync(root, { recursive: true, force: true });
});

test('clean 不传 selected 时默认全选', () => {
  const root = mkGame();
  const p = path.join(root, 'x.part');
  touch(p, 30);
  const r = cleaner.clean(root, { keepDays: 7 }, undefined);
  assert.strictEqual(r.freedFiles, 1);
  assert.strictEqual(fs.existsSync(p), false);
  fs.rmSync(root, { recursive: true, force: true });
});

test('scan/clean 对不存在目录返回失败', () => {
  const bad = path.join(os.tmpdir(), 'ncl-no-such-dir-' + Date.now());
  assert.strictEqual(cleaner.scan(bad, {}).ok, false);
  assert.strictEqual(cleaner.clean(bad, {}, []).ok, false);
});

test('拒绝非法分类 id', () => {
  const root = mkGame();
  const p = path.join(root, 'x.part');
  touch(p, 30);
  const r = cleaner.clean(root, { keepDays: 7 }, ['not-a-category']);
  assert.strictEqual(r.freedFiles, 0, '非法分类不应删除任何文件');
  assert.strictEqual(fs.existsSync(p), true, '非法分类不应删除文件');
  fs.rmSync(root, { recursive: true, force: true });
});

test('回归: 根目录 options.txt 与用户 .txt 不被当作崩溃报告', () => {
  const root = mkGame();
  const opt = path.join(root, 'options.txt');
  const note = path.join(root, '我的笔记.txt');
  const server = path.join(root, 'server.properties');
  touch(opt, 30);
  touch(note, 30);
  touch(server, 30);
  touch(path.join(root, 'crash-reports', 'crash-2024-01-02_03.04.05-client.txt'), 30);
  const r = cleaner.scan(root, { keepDays: 7 });
  const c = r.categories.find((x) => x.id === 'crashReports');
  assert.strictEqual(c.count, 1, '只应命中 crash-reports 目录内的真实崩溃报告');
  const cleaned = cleaner.clean(root, { keepDays: 7 }, ['crashReports', 'temp', 'partials', 'hsErr']);
  assert.strictEqual(fs.existsSync(opt), true, 'options.txt 必须保留');
  assert.strictEqual(fs.existsSync(note), true, '用户 .txt 必须保留');
  assert.strictEqual(fs.existsSync(server), true, 'server.properties 必须保留');
  assert.strictEqual(cleaned.freedFiles, 1, '只删除真实崩溃报告');
  fs.rmSync(root, { recursive: true, force: true });
});

test('回归: crash-reports 内非崩溃命名的 .txt 不被误删', () => {
  const root = mkGame();
  const keep = path.join(root, 'crash-reports', 'readme.txt');
  touch(keep, 30);
  const r = cleaner.scan(root, { keepDays: 7 });
  assert.strictEqual(r.categories.find((x) => x.id === 'crashReports').count, 0);
  assert.strictEqual(fs.existsSync(keep), true);
  fs.rmSync(root, { recursive: true, force: true });
});

console.log(`结果: ${passed} 通过 / ${failed} 失败`);
process.exit(failed ? 1 : 0);
