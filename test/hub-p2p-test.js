'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Module = require('module');

const ROOT = path.join(__dirname, '..');
const rendererSrc = fs.readFileSync(path.join(ROOT, 'renderer', 'renderer.js'), 'utf8');
const mainSrc = fs.readFileSync(path.join(ROOT, 'main', 'main.js'), 'utf8');
const preloadSrc = fs.readFileSync(path.join(ROOT, 'main', 'preload.js'), 'utf8');
const easytierSrc = fs.readFileSync(path.join(ROOT, 'main', 'easytier.js'), 'utf8');

let passed = 0;
let failed = 0;
function test(name, fn) {
  try { fn(); console.log('  ok  ' + name); passed++; }
  catch (e) { console.error('  FAIL ' + name + ': ' + e.message); failed++; }
}
async function atest(name, fn) {
  try { await fn(); console.log('  ok  ' + name); passed++; }
  catch (e) { console.error('  FAIL ' + name + ': ' + e.message); failed++; }
}

console.log('NCL 枢纽 P2P 测试');

test('hub-p2p 模块可加载且导出完整', () => {
  const hub = require('../main/hub-p2p');
  for (const k of ['stop', 'runOp', 'genCode', 'checkCode', 'host', 'setHostPort', 'scanHostPort', 'join', 'status']) {
    assert.strictEqual(typeof hub[k], 'function', '缺少导出 ' + k);
  }
  assert.strictEqual(hub.VENDOR, 'NCL-HUB');
});

test('genCode/checkCode 走数字房间码规则', () => {
  const hub = require('../main/hub-p2p');
  const code = hub.genCode();
  assert.match(code, /^\d{5}:\d{5}:\d{5}:\d{5}$/);
  const r = hub.checkCode(code);
  assert.strictEqual(r.valid, true);
});

test('host 用 hub-code 派生 ncl-hub 网络名（mock 依赖）', async () => {
  const hubCode = require('../main/hub-code');
  const parsed = hubCode.networkFromCode(hubCode.generateRoomCode());
  assert.ok(parsed.networkName.startsWith('ncl-hub-'));
  assert.ok(!parsed.networkName.startsWith('scaffolding-mc-'));
});

test('easytier findCenter 支持自定义 hostname 解析器', () => {
  const start = easytierSrc.indexOf('async findCenter(');
  const end = easytierSrc.indexOf('\n  }\n}', start);
  const slice = easytierSrc.slice(start, end);
  assert.ok(/parseHostname/.test(slice), 'findCenter 应接受 parseHostname 参数');
  assert.ok(/typeof parseHostname === 'function'/.test(slice), '应做函数类型守卫');
  assert.ok(/const parse = /.test(slice), '应优先用自定义解析器');
});

test('hub host/join 使用 hubCode.parseServerHostname 隔离陶瓦', () => {
  const hubSrc = fs.readFileSync(path.join(ROOT, 'main', 'hub-p2p.js'), 'utf8');
  assert.ok(/findCenter\(25000, hubCode\.parseServerHostname\)/.test(hubSrc), 'join 应传 hub 的解析器');
  assert.ok(/hubCode\.SERVER_HOSTNAME_PREFIX \+ centerPort/.test(hubSrc), 'host 应用 hub 前缀');
  assert.ok(!/scaffolding\.networkFromCode/.test(hubSrc), '不应使用陶瓦房间码');
});

test('main.js 注册全部 hub IPC 通道', () => {
  const channels = ['hub:binInfo', 'hub:setBinDir', 'hub:genCode', 'hub:checkCode', 'hub:host',
    'hub:setHostPort', 'hub:scanHostPort', 'hub:join', 'hub:status', 'hub:stop', 'hub:joinGame'];
  for (const c of channels) {
    assert.ok(mainSrc.includes("ipcMain.handle('" + c + "'"), 'main 缺少 handler ' + c);
  }
});

test('preload 白名单与 main handler 一一对应', () => {
  const mainSet = new Set((mainSrc.match(/ipcMain\.handle\('(hub:[a-zA-Z]+)'/g) || []).map((m) => m.match(/'(hub:[a-zA-Z]+)'/)[1]));
  const preSet = new Set((preloadSrc.match(/'(hub:[a-zA-Z]+)'/g) || []).map((m) => m.slice(1, -1)));
  assert.strictEqual(mainSet.size, 11, 'main 应有 11 个 hub 通道');
  for (const c of mainSet) assert.ok(preSet.has(c), 'preload 缺少 ' + c);
});

test('退出清理调用 hubP2p.stop', () => {
  assert.ok(/hubP2p\.stop\(\)/.test(mainSrc), '应在退出时清理枢纽节点');
});

test('index.html 有第三个 tab 与枢纽内容区', () => {
  const html = fs.readFileSync(path.join(ROOT, 'renderer', 'index.html'), 'utf8');
  assert.ok(/id="tw-mode-hub"/.test(html), '缺少 NCL 枢纽 tab');
  assert.ok(/id="page-online-hub"/.test(html), '缺少枢纽内容区');
  assert.ok(/36045:35671:83926:00068/.test(html), '说明文字应含合法的数字房间码示例');
});

function rendererEnv(source) {
  const start = source.indexOf('const taowaUI = ');
  const end = source.indexOf('const crashReportState = ');
  assert.ok(start >= 0 && end > start, '应能定位 UI 函数区');
  const code = source.slice(start, end);
  const els = {};
  const state = { timerActive: false, timerId: 0, statusResolve: null };
  const makeEl = () => ({
    hidden: true, textContent: '', innerHTML: '', className: '',
    classList: { toggle() {}, contains() { return false; } },
  });
  const sandbox = {
    console,
    $: (id) => (els[id] || (els[id] = makeEl())),
    api: (name) => {
      if (name === 'hub:status') return new Promise((resolve) => { state.statusResolve = resolve; });
      if (name === 'hub:join') return new Promise((resolve) => { state.joinResolve = resolve; });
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
  vm.runInContext(code + '\nglobalThis.__u = { hubRefreshStatus, hubResetUI, hubInvalidateOps, hubJoinRoom, hubUI, taowaUI };', sandbox);
  return { u: sandbox.__u, els, state, el: (id) => sandbox.$(id) };
}

async function lateStatus(source, running) {
  const env = rendererEnv(source);
  env.u.taowaUI.mode = 'hub';
  env.u.hubUI.generation = 0;
  env.u.hubUI.timer = 123;
  env.state.timerActive = true;
  const p = env.u.hubRefreshStatus();
  env.u.hubResetUI('联机已停止');
  env.state.statusResolve({ status: { running, logs: [] } });
  await p;
  return env;
}

(async () => {
  await atest('Bug1 停止后迟到 running:true 响应不覆盖消息、不重启幽灵定时器', async () => {
    const env = await lateStatus(rendererSrc, true);
    assert.strictEqual(env.state.timerActive, false, '不应重启定时器');
  });

  await atest('Bug1 停止后迟到 running:false 响应不覆盖消息', async () => {
    const env = await lateStatus(rendererSrc, false);
    assert.strictEqual(env.els['hub-status-pill'].textContent, '未运行');
  });

  await atest('Bug2 hubInvalidateOps 复位运行态 UI 但保留失败消息', () => {
    const env = rendererEnv(rendererSrc);
    env.u.hubUI.generation = 5;
    env.u.hubUI.address = '10.0.0.1:25565';
    env.el('hub-status-pill').textContent = '房主运行中';
    env.el('hub-stop').hidden = false;
    env.el('hub-join-game').hidden = false;
    env.u.hubInvalidateOps();
    assert.strictEqual(env.u.hubUI.address, '', '地址应清空');
    assert.strictEqual(env.u.hubUI.generation, 6, 'generation 应自增');
    assert.strictEqual(env.el('hub-status-pill').textContent, '未运行', '胶囊应复位');
    assert.strictEqual(env.el('hub-stop').hidden, true, '停止按钮应隐藏');
    assert.strictEqual(env.el('hub-join-game').hidden, true, '进服按钮应隐藏');
  });

  await atest('Bug1 A/B 变异：删掉 gen 守卫后断言转红', async () => {
    const mutated = rendererSrc.replace(
      "const r = await api('hub:status');\n    if (gen !== hubUI.generation) return;",
      "const r = await api('hub:status');"
    );
    assert.notStrictEqual(mutated, rendererSrc, '变异应生效');
    const env = await lateStatus(mutated, true);
    assert.strictEqual(env.state.timerActive, true, '删守卫后应重启定时器（证明测试有效）');
  });

  await atest('Bug2 A/B 变异：hubInvalidateOps 不复位则断言转红', () => {
    const mutated = rendererSrc.replace('function hubInvalidateOps() {\n  hubResetUI(\'\');\n}', 'function hubInvalidateOps() {\n  hubUI.generation++;\n  hubClearTimer();\n}');
    assert.notStrictEqual(mutated, rendererSrc, '变异应生效');
    const env = rendererEnv(mutated);
    env.u.hubUI.address = '10.0.0.1:25565';
    env.u.hubInvalidateOps();
    assert.strictEqual(env.u.hubUI.address, '10.0.0.1:25565', '不调 resetUI 应残留地址（证明测试有效）');
  });

  console.log('结果: ' + passed + ' 通过, ' + failed + ' 失败');
  process.exit(failed ? 1 : 0);
})();
