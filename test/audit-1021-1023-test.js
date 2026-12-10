'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const net = require('net');
const ot = require('../main/online-tunnel.js');
const launchExtras = require('../main/launch-extras.js');

let passed = 0;
function test(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}
async function atest(name, fn) {
  try { await fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}

console.log('1.0.21~1.0.23 审查报告 Bug 回归测试');

test('Bug1 installFabric 整合包调用点均传 targetGameDir', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main', 'main.js'), 'utf8');
  const calls = [...src.matchAll(/installFabric\(mc,\s*onProgress,\s*\w+\s*,\s*\{\s*targetGameDir/g)];
  assert.ok(calls.length >= 2, '至少两个整合包调用点应传 targetGameDir，实际 ' + calls.length);
});

test('Bug1 版本页手动安装保留默认目录', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main', 'main.js'), 'utf8');
  assert.ok(/installFabric\(mcVersion,[\s\S]*?\{ withFabricApi \}\)/.test(src));
});

test('Bug5 launchGame 带 launchedElsewhere 守卫', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main', 'main.js'), 'utf8');
  const start = src.indexOf('async function launchGame(');
  const fn = src.slice(start, start + 1800);
  assert.ok(fn.indexOf('launchedElsewhere') >= 0, 'launchGame 应有 launchedElsewhere 守卫');
  assert.ok(/if \(!launchedElsewhere\) launching = false/.test(fn), '应仅在未在他处启动时复位锁');
});

test('Bug6 切回陶瓦模式由 twRefreshStatus 恢复日志定时器', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'renderer.js'), 'utf8');
  const start = src.indexOf('async function twRefreshStatus(');
  const fn = src.slice(start, start + 700);
  assert.ok(/st\.running[\s\S]*?twStartLogTimer\(\)/.test(fn), 'running 时应恢复定时器');
});

test('Bug7 _discardSocket 先 _rejectAll 再 destroy', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'main', 'scaffolding.js'), 'utf8');
  const start = src.indexOf('_discardSocket() {');
  const fn = src.slice(start, start + 320);
  const ra = fn.indexOf('_rejectAll');
  const de = fn.indexOf('destroy');
  assert.ok(ra >= 0 && de >= 0 && ra < de, '应先 _rejectAll 再 destroy');
});

test('Bug3 quickPlay 全模式在联机地址下跳过', () => {
  for (const mode of ['multiplayer', 'singleplayer', 'realms', 'path']) {
    const vs = { quickPlayMode: mode, quickPlayTarget: 't' };
    assert.strictEqual(launchExtras.applyGameExtras(vs, [], '1.21', { skipServerTarget: true }).length, 0, mode);
  }
});

function varIntBuf(n) {
  const out = [];
  let v = n;
  do { let b = v & 0x7f; v >>>= 7; if (v) b |= 0x80; out.push(b); } while (v);
  return Buffer.from(out);
}
function makeStatusServer(jsonText) {
  const body = Buffer.from(jsonText, 'utf8');
  const payload = Buffer.concat([Buffer.from([0x00]), varIntBuf(body.length), body]);
  const packet = Buffer.concat([varIntBuf(payload.length), payload]);
  const server = net.createServer((sock) => { sock.on('data', () => { try { sock.write(packet); } catch {} }); sock.on('error', () => {}); });
  return server;
}

(async () => {
  await atest('Bug2 0x00 分支：无效 JSON 不误判为 MC 服务器', async () => {
    const server = makeStatusServer('NOT_JSON');
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const r = await ot.probeRemoteServer('127.0.0.1', server.address().port, 1500);
    server.close();
    assert.strictEqual(r.ok, false, '无效 JSON 应判为非 MC');
  });

  await atest('Bug2 0x00 分支：含 players 的合法 STATUS 应识别', async () => {
    const server = makeStatusServer(JSON.stringify({ players: { online: 1, max: 20 } }));
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const r = await ot.probeRemoteServer('127.0.0.1', server.address().port, 1500);
    server.close();
    assert.strictEqual(r.ok, true, '合法 STATUS 应识别');
  });

  await atest('Bug2 0x01 pong 分支已删除（不再误判）', async () => {
    const packet = Buffer.concat([varIntBuf(2), Buffer.from([0x01, 0x00])]);
    const server = net.createServer((sock) => { sock.on('data', () => { try { sock.write(packet); } catch {} }); sock.on('error', () => {}); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const r = await ot.probeRemoteServer('127.0.0.1', server.address().port, 1500);
    server.close();
    assert.strictEqual(r.ok, false, '0x01 应判为非 MC');
  });

  console.log('通过 ' + passed + ' 项');
})();
