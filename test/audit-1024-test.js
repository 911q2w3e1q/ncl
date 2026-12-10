'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const rendererSrc = fs.readFileSync(path.join(ROOT, 'renderer', 'renderer.js'), 'utf8');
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

function rendererEnv(source) {
  const start = source.indexOf('const taowaUI = ');
  const end = source.indexOf('const crashReportState = ');
  assert.ok(start >= 0 && end > start, '应能定位陶瓦 UI 函数区');
  const code = source.slice(start, end);
  const els = {};
  const state = { timerActive: false, timerId: 0, statusResolve: null };
  const makeEl = () => ({
    hidden: true,
    textContent: '',
    innerHTML: '',
    className: '',
    classList: { toggle() {}, contains() { return false; } },
  });
  const sandbox = {
    console,
    $: (id) => (els[id] || (els[id] = makeEl())),
    api: (name) => {
      if (name === 'taowa:status') return new Promise((resolve) => { state.statusResolve = resolve; });
      return Promise.resolve({ ok: true });
    },
    setInterval: () => { state.timerActive = true; return ++state.timerId; },
    clearInterval: () => { state.timerActive = false; },
    navigator: { clipboard: { writeText: async () => {} } },
    toast: () => {},
    online: {},
    state: null,
    document: { querySelectorAll: () => [] },
    setTimeout,
  };
  vm.createContext(sandbox);
  vm.runInContext(code + '\nglobalThis.__t = { twRefreshStatus, twResetUI, twInvalidateOps, taowaUI };', sandbox);
  const el = (id) => sandbox.$(id);
  return { t: sandbox.__t, els, state, el };
}

async function lateStatus(source, running) {
  const env = rendererEnv(source);
  env.t.taowaUI.mode = 'taowa';
  env.t.taowaUI.generation = 0;
  env.t.taowaUI.timer = 123;
  env.state.timerActive = true;
  const p = env.t.twRefreshStatus();
  env.t.twResetUI('联机已停止');
  env.state.statusResolve({ status: { running, logs: [] } });
  await p;
  return env;
}

function mutantWithoutGuard() {
  const rsStart = rendererSrc.indexOf('async function twRefreshStatus(');
  const rsEnd = rendererSrc.indexOf('const crashReportState');
  const block = rendererSrc.slice(rsStart, rsEnd);
  const mutantBlock = block.replace('if (gen !== taowaUI.generation) return;', '');
  assert.ok(mutantBlock !== block, '变异应删除 gen 守卫');
  return rendererSrc.slice(0, rsStart) + mutantBlock + rendererSrc.slice(rsEnd);
}

(async () => {
  console.log('1.0.24 审查报告新引入 Bug 回归测试');

  test('Bug1 源码：gen 在 await taowa:status 之前读取', () => {
    const start = rendererSrc.indexOf('async function twRefreshStatus(');
    const fn = rendererSrc.slice(start, start + 700);
    const gi = fn.indexOf('const gen = taowaUI.generation');
    const ai = fn.indexOf("await api('taowa:status')");
    assert.ok(gi >= 0 && ai > gi, 'gen 应在 await taowa:status 之前读取');
  });

  await atest('Bug1 停止后迟到 running 响应不覆盖消息、不重启幽灵定时器', async () => {
    const env = await lateStatus(rendererSrc, true);
    assert.strictEqual(env.state.timerActive, false, '不应重启定时器');
    assert.strictEqual(env.t.taowaUI.timer, null, 'timer 应保持 null');
    assert.strictEqual(env.el('tw-status-pill').textContent, '未运行', '状态胶囊不应被覆盖');
    assert.strictEqual(env.el('tw-host-msg').textContent, '联机已停止', '消息不应被覆盖');
  });

  await atest('Bug1 停止后迟到 running:false 响应不覆盖消息', async () => {
    const env = await lateStatus(rendererSrc, false);
    assert.strictEqual(env.el('tw-host-msg').textContent, '联机已停止', '不应被覆盖成节点已退出');
    assert.strictEqual(env.state.timerActive, false, '不应重启定时器');
  });

  await atest('Bug1 A/B 对照：删掉 gen 守卫后幽灵定时器确实重启', async () => {
    const env = await lateStatus(mutantWithoutGuard(), true);
    assert.strictEqual(env.state.timerActive, true, '变异代码应重启幽灵定时器，证明用例有效');
  });

  await atest('Bug2 失败时 twInvalidateOps 复位运行态 UI 但保留失败消息', async () => {
    const env = rendererEnv(rendererSrc);
    env.t.taowaUI.generation = 5;
    env.t.taowaUI.address = '10.0.0.1:25565';
    env.el('tw-status-pill').textContent = '房主运行中';
    env.el('tw-stop').hidden = false;
    env.el('tw-join-game').hidden = false;
    env.el('tw-code-box').hidden = false;
    env.el('tw-join-result').hidden = false;
    env.el('tw-host-msg').textContent = '创建失败：房间码无效';
    env.t.twInvalidateOps();
    assert.strictEqual(env.t.taowaUI.address, '', '地址应清空');
    assert.strictEqual(env.t.taowaUI.generation, 6, 'generation 应自增');
    assert.strictEqual(env.el('tw-status-pill').textContent, '未运行', '胶囊应复位');
    assert.strictEqual(env.el('tw-stop').hidden, true, '停止按钮应隐藏');
    assert.strictEqual(env.el('tw-join-game').hidden, true, '进服按钮应隐藏');
    assert.strictEqual(env.el('tw-code-box').hidden, true, '房间码框应隐藏');
    assert.strictEqual(env.el('tw-join-result').hidden, true, '地址框应隐藏');
    assert.strictEqual(env.el('tw-host-msg').textContent, '创建失败：房间码无效', '失败消息应保留');
  });

  test('Bug2 A/B 对照：旧 twInvalidateOps 不复位 UI', () => {
    const oldBody = 'function twInvalidateOps() {\n  twResetUI(\'\');\n}';
    const oldSrc = rendererSrc.replace(oldBody, 'function twInvalidateOps() {\n  taowaUI.generation++;\n  twClearTimer();\n}');
    assert.notStrictEqual(oldSrc, rendererSrc, '变异应替换 twInvalidateOps');
    const env = rendererEnv(oldSrc);
    env.t.taowaUI.address = '10.0.0.1:25565';
    env.el('tw-status-pill').textContent = '房主运行中';
    env.t.twInvalidateOps();
    assert.strictEqual(env.t.taowaUI.address, '10.0.0.1:25565', '旧代码应残留地址，证明用例有效');
  });

  test('Bug3 源码：finally 在失败时回滚 createdTarget', () => {
    const start = mainSrc.indexOf('async function installModpack(');
    const fn = mainSrc.slice(start, start + 7000);
    assert.ok(/if \(!installOk\) rollbackModpackTarget\(createdTarget\)/.test(fn), 'finally 应在失败时回滚');
    assert.ok(/createdTarget = target/.test(fn), '创建实例的分支应记录 target');
  });

  test('Bug3 rollbackModpackTarget 删除目录并移除实例记录', () => {
    const s2 = mainSrc.indexOf('function createModpackTarget(');
    const e2 = mainSrc.indexOf('async function installCfFromDir(');
    const code = mainSrc.slice(s2, e2);
    const removed = [];
    let saved = null;
    const existing = { id: 'pack-other', name: 'other' };
    const sandbox = {
      console,
      fs: { rmSync: (p) => { removed.push(p); } },
      path: { join: (...a) => a.filter(Boolean).join('/') },
      crypto: { randomBytes: () => Buffer.from('414243', 'hex') },
      ensureDir: () => {},
      loadInstances: () => ({ list: [existing] }),
      saveInstances: (v) => { saved = v; },
      paths: () => ({ launcher: '/launcher' }),
      Date,
      Buffer,
    };
    vm.createContext(sandbox);
    vm.runInContext(code + '\nglobalThis.__m = { createModpackTarget, rollbackModpackTarget };', sandbox);
    const m = sandbox.__m;
    const target = m.createModpackTarget('pack', '1.21');
    assert.ok(saved.list.some((x) => x.id === target.id), '创建后应写入实例记录');
    m.rollbackModpackTarget(target);
    assert.ok(removed.indexOf(target.gameDir) >= 0, '回滚应删除实例目录');
    assert.ok(!saved.list.some((x) => x.id === target.id), '回滚应移除实例记录');
    assert.ok(saved.list.some((x) => x.id === 'pack-other'), '其他实例应保留');
  });

  console.log('通过 ' + passed + ' 项');
})();
