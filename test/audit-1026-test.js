'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const mainSrc = fs.readFileSync(path.join(ROOT, 'main', 'main.js'), 'utf8');
const rendererSrc = fs.readFileSync(path.join(ROOT, 'renderer', 'renderer.js'), 'utf8');
const cfSrc = fs.readFileSync(path.join(ROOT, 'main', 'curseforge.js'), 'utf8');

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
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-audit1026-'));
  const manifestObj = opts.manifest || { minecraft: { version: '1.20.1' }, files: [], overridesName: 'overrides' };
  const sandbox = {};
  const mockFs = {
    existsSync(p) { return String(p).indexOf('manifest.json') >= 0 ? true : fs.existsSync(p); },
    readFileSync(p, enc) { return String(p).indexOf('manifest.json') >= 0 ? JSON.stringify(manifestObj) : fs.readFileSync(p, enc); },
    rmSync(p, o) { return fs.rmSync(p, o); },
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
  console.log('1.0.26 审查报告回归测试');

  test('Bug1 源码：installCurseModpack 用 failedRequired 判断回滚', () => {
    const s = mainSrc.indexOf('async function installCurseModpack(');
    const fn = mainSrc.slice(s, s + 3200);
    assert.ok(/if \(r && r\.failedRequired > 0\)/.test(fn), '必需文件失败才回滚');
    assert.ok(!/if \(r && r\.failedFiles > 0\)/.test(fn), '不应再用 failedFiles 一刀切');
  });

  test('Bug1 源码：installCfFromDir 区分 failedRequired/failedOptional', () => {
    const s = mainSrc.indexOf('async function installCfFromDir(');
    const fn = mainSrc.slice(s, s + 2800);
    assert.ok(/failedRequired\+\+/.test(fn), '必需失败计数');
    assert.ok(/failedOptional\+\+/.test(fn), '可选失败计数');
    assert.ok(/failedRequired,\s*failedOptional,\s*failedFiles/.test(fn), '返回值含两类计数');
  });

  test('Bug1 parseManifest 保留 required 字段', () => {
    const cf = require('../main/curseforge.js');
    const m = { minecraft: { version: '1.20.1' }, files: [
      { projectID: 1, fileID: 1, required: false },
      { projectID: 2, fileID: 2 },
    ] };
    const parsed = cf.parseManifest(m);
    assert.strictEqual(parsed.files[0].required, false, '可选文件应保留 required:false');
    assert.strictEqual(parsed.files[1].required, true, '未标注文件默认必需');
  });

  test('Bug2 源码：renderer layout 提示改用 pcl', () => {
    assert.ok(/r\.layout === 'pcl'/.test(rendererSrc), '应判断 pcl');
    assert.ok(!/r\.layout === 'external'/.test(rendererSrc), '不应再判断 external');
  });

  await atest('Bug1 可选文件失败不回滚，实例保留', async () => {
    const env = makeEnv();
    env.sandbox.installCfFromDir = async () => ({ failedRequired: 0, failedOptional: 3, failedFiles: 3, totalFiles: 8 });
    let result = null;
    try { result = await env.sandbox.installCurseModpack({ source: 'curseforge', projectId: 'p1', url: 'http://x' }, () => {}); }
    catch (e) { assert.fail('可选文件失败不应抛错: ' + e.message); }
    assert.ok(result && result.instanceId, '应返回成功结果');
    assert.strictEqual(env.getInstances().length, 1, '实例记录应保留');
    assert.strictEqual(env.getTargetDirs().length, 1, '实例目录应保留');
    env.cleanup();
  });

  await atest('Bug1 必需文件失败仍回滚', async () => {
    const env = makeEnv();
    env.sandbox.installCfFromDir = async () => ({ failedRequired: 1, failedOptional: 2, failedFiles: 3, totalFiles: 8 });
    let threw = false;
    try { await env.sandbox.installCurseModpack({ source: 'curseforge', projectId: 'p2', url: 'http://x' }, () => {}); }
    catch (e) { threw = /必需文件/.test(e.message); }
    assert.ok(threw, '必需文件失败应抛错');
    assert.strictEqual(env.getInstances().length, 0, '实例记录应被移除');
    env.cleanup();
  });

  await atest('Bug1 真实 installCfFromDir 区分可选与必需失败', async () => {
    const env = makeEnv();
    let n = 0;
    env.sandbox.downloadFile = async () => { n++; if (n === 1) throw new Error('HTTP 500'); };
    const manifest = { mc: '1.20.1', loaderType: '', files: [
      { fileID: 1, projectID: 1, required: false },
      { fileID: 2, projectID: 2, required: true },
    ], overridesName: 'overrides' };
    const r = await env.sandbox.installCfFromDir(manifest, '/tmp/x', () => {}, '', '', '/tmp/g');
    assert.strictEqual(r.failedOptional, 1, '可选失败应为 1');
    assert.strictEqual(r.failedRequired, 0, '必需失败应为 0');
    env.cleanup();
  });

  console.log('通过 ' + passed + ' 项');
})();
