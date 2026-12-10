'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const mainSrc = fs.readFileSync(path.join(ROOT, 'main', 'main.js'), 'utf8');

let passed = 0;
function test(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}
async function atest(name, fn) {
  try { await fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}

function extractSegment() {
  const s = mainSrc.indexOf('function createModpackTarget(');
  const e = mainSrc.indexOf('async function installSingleFile(');
  assert.ok(s >= 0 && e > s, '应能定位整合包安装函数段');
  return mainSrc.slice(s, e);
}

function makeEnv(opts) {
  opts = opts || {};
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-audit1025-'));
  const manifestObj = opts.manifest || { minecraft: { version: '1.20.1' }, files: [], overridesName: 'overrides' };
  const sandbox = {};
  const mockFs = {
    existsSync(p) { return String(p).indexOf('manifest.json') >= 0 ? true : fs.existsSync(p); },
    readFileSync(p, enc) { return String(p).indexOf('manifest.json') >= 0 ? JSON.stringify(manifestObj) : fs.readFileSync(p, enc); },
    rmSync(p, o) {
      if (opts.throwExtractRm && String(p).indexOf('cfmodpack-') >= 0) throw new Error('EBUSY rmSync');
      return fs.rmSync(p, o);
    },
    mkdirSync: (...a) => fs.mkdirSync(...a),
    statSync: (...a) => fs.statSync(...a),
    readdirSync: (...a) => fs.readdirSync(...a),
    writeFileSync: (...a) => fs.writeFileSync(...a),
    unlinkSync: (...a) => fs.unlinkSync(...a),
  };
  let instances = { list: [] };
  sandbox.fs = mockFs;
  sandbox.path = path;
  sandbox.crypto = crypto;
  sandbox.Buffer = Buffer;
  sandbox.console = console;
  sandbox.setTimeout = setTimeout;
  sandbox.clearTimeout = clearTimeout;
  sandbox.ensureDir = (d) => { try { fs.mkdirSync(d, { recursive: true }); } catch {} };
  sandbox.paths = () => ({ launcher: tmpRoot });
  sandbox.loadInstances = () => instances;
  sandbox.saveInstances = (v) => { instances = v; };
  sandbox.contentGameDir = () => tmpRoot;
  sandbox.loadSettings = () => ({ global: {} });
  sandbox.exists = (p) => mockFs.existsSync(p);
  sandbox.extractZip = (src, dest) => { fs.mkdirSync(dest, { recursive: true }); };
  sandbox.downloadFile = opts.downloadFile || (async () => {});
  sandbox.copyDirAsync = async () => {};
  sandbox.readLocalVersionJSON = () => true;
  sandbox.installVersion = async () => {};
  sandbox.installFabric = async () => 'fabric-1.20.1';
  sandbox.curseforge = {
    resolveApiKey: () => '',
    parseManifest: (j) => (typeof j === 'string' ? JSON.parse(j) : j),
    getFileById: async () => ({ url: 'http://x.example/m.jar', fileName: 'm.jar' }),
    cdnCandidates: () => [],
  };
  sandbox.mapLimit = async function (items, limit, fn) {
    const ret = new Array(items.length);
    let idx = 0, stopped = false;
    async function worker() {
      while (!stopped && idx < items.length) {
        const cur = idx++;
        try { ret[cur] = await fn(items[cur], cur); }
        catch (e) { stopped = true; throw e; }
      }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
    return ret;
  };
  vm.createContext(sandbox);
  vm.runInContext(extractSegment(), sandbox);
  return {
    sandbox,
    tmpRoot,
    getInstances: () => instances.list,
    getTargetDirs: () => {
      const dir = path.join(tmpRoot, 'instances');
      return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
    },
    cleanup: () => { try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch {} },
  };
}

(async () => {
  console.log('1.0.25 审查报告整合包回滚回归测试');

  test('Bug1 源码：installCurseModpack 含 installOk 与 finally 回滚', () => {
    const s = mainSrc.indexOf('async function installCurseModpack(');
    const fn = mainSrc.slice(s, s + 3200);
    assert.ok(/createdTarget = target/.test(fn), '应记录 createdTarget');
    assert.ok(/if \(r && r\.failedRequired > 0\)/.test(fn), '应检查 failedRequired（必需文件失败才回滚）');
    assert.ok(/if \(!installOk\) rollbackModpackTarget\(createdTarget\)/.test(fn), '失败应回滚');
  });

  test('Bug2 源码：installModpack 的 finally rmSync 包 try/catch', () => {
    const s = mainSrc.indexOf('async function installModpack(');
    const fn = mainSrc.slice(s);
    const fin = fn.indexOf('} finally {');
    const block = fn.slice(fin, fin + 220);
    assert.ok(/try \{ fs\.rmSync\(extractDir/.test(block), 'rmSync 应包 try/catch');
    assert.ok(/if \(!installOk\) rollbackModpackTarget/.test(block), '回滚仍应执行');
  });

  test('Bug3 源码：installCfFromDir 取消错误不被吞', () => {
    const s = mainSrc.indexOf('async function installCfFromDir(');
    const fn = mainSrc.slice(s, s + 2600);
    assert.ok(/if \(e && e\.cancelled\) throw e/.test(fn), '取消错误应重抛');
  });

  test('isPclDirectory 已导出且能识别 PCL 标记', () => {
    const gl = require('../main/game-layout.js');
    assert.strictEqual(typeof gl.isPclDirectory, 'function');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-pcl-'));
    fs.mkdirSync(path.join(root, 'PCL'));
    assert.strictEqual(gl.isPclDirectory(root), true);
    assert.strictEqual(gl.detectLayout(root), 'pcl');
    fs.rmSync(root, { recursive: true, force: true });
  });

  await atest('Bug1 CF 在线安装失败时回滚目录与实例记录', async () => {
    const env = makeEnv();
    env.sandbox.installCfFromDir = async () => { throw new Error('Fabric install failed'); };
    let threw = false;
    try { await env.sandbox.installCurseModpack({ source: 'curseforge', projectId: 'p1', url: 'http://x' }, () => {}); }
    catch (e) { threw = /Fabric install failed/.test(e.message); }
    assert.ok(threw, '应抛出安装失败错误');
    assert.strictEqual(env.getInstances().length, 0, '实例记录应被移除');
    assert.strictEqual(env.getTargetDirs().length, 0, '实例目录应被删除');
    env.cleanup();
  });

  await atest('Bug2 rmSync 抛错时回滚仍执行', async () => {
    const env = makeEnv({ throwExtractRm: true });
    env.sandbox.installCfFromDir = async () => { throw new Error('install failed'); };
    try { await env.sandbox.installCurseModpack({ source: 'curseforge', projectId: 'p2', url: 'http://x' }, () => {}); } catch {}
    assert.strictEqual(env.getInstances().length, 0, 'rmSync 抛错后实例记录仍应移除');
    assert.strictEqual(env.getTargetDirs().length, 0, 'rmSync 抛错后实例目录仍应删除');
    env.cleanup();
  });

  await atest('Bug3 必需文件下载失败视为失败并回滚', async () => {
    const env = makeEnv();
    env.sandbox.installCfFromDir = async () => ({ failedRequired: 2, failedOptional: 0, failedFiles: 2, totalFiles: 5 });
    let threw = false;
    try { await env.sandbox.installCurseModpack({ source: 'curseforge', projectId: 'p3', url: 'http://x' }, () => {}); }
    catch (e) { threw = /必需文件下载失败/.test(e.message); }
    assert.ok(threw, '必需文件失败应抛错');
    assert.strictEqual(env.getInstances().length, 0, '实例记录应被移除');
    env.cleanup();
  });

  await atest('Bug3 取消错误在 installCfFromDir 中上抛不被吞', async () => {
    const env = makeEnv();
    env.sandbox.downloadFile = async () => { const e = new Error('已取消安装'); e.cancelled = true; throw e; };
    const manifest = { mc: '1.20.1', loaderType: '', files: [{ fileID: 1, projectID: 1 }], overridesName: 'overrides' };
    let cancelled = false;
    try { await env.sandbox.installCfFromDir(manifest, '/tmp/x', () => {}, '', '', '/tmp/g'); }
    catch (e) { cancelled = !!(e && e.cancelled); }
    assert.ok(cancelled, '取消错误应上抛而非被吞');
    env.cleanup();
  });

  await atest('Bug3 普通下载失败计入 failedRequired 而非抛错', async () => {
    const env = makeEnv();
    env.sandbox.downloadFile = async () => { throw new Error('HTTP 500'); };
    const manifest = { mc: '1.20.1', loaderType: '', files: [{ fileID: 1, projectID: 1 }], overridesName: 'overrides' };
    const r = await env.sandbox.installCfFromDir(manifest, '/tmp/x', () => {}, '', '', '/tmp/g');
    assert.ok(r.failedRequired >= 1, '必需文件失败应计入 failedRequired');
    env.cleanup();
  });

  console.log('通过 ' + passed + ' 项');
})();
