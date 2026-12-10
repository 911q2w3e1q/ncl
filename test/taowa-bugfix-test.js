'use strict';

const assert = require('assert');
const net = require('net');
const s = require('../main/scaffolding');
const joinServer = require('../main/join-server');
const launchExtras = require('../main/launch-extras');

let passed = 0;
function test(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}
async function atest(name, fn) {
  try { await fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}

console.log('陶瓦联机 Bug 修复回归测试');

test('Bug1 SERVER_HOSTNAME_PREFIX 已导出', () => {
  assert.strictEqual(s.SERVER_HOSTNAME_PREFIX, 'scaffolding-mc-server-');
});

test('Bug1 从 main.js 视角拼 hostname 得到合法格式（非 NaN）', () => {
  const hostname = (s.SERVER_HOSTNAME_PREFIX || 'scaffolding-mc-server-') + 51234;
  assert.strictEqual(hostname, 'scaffolding-mc-server-51234');
  assert.strictEqual(s.parseServerHostname(hostname), 51234);
});

test('Bug6 联机地址 override 优先于版本设置端口', () => {
  const vs = { serverAddress: '1.2.3.4:11111', serverPort: 22222 };
  assert.strictEqual(joinServer.resolveServerAddress(vs, '10.126.1.5:51234'), '10.126.1.5:51234');
  assert.strictEqual(joinServer.resolveServerAddress(vs, undefined), '1.2.3.4:11111');
});

test('Bug6 传联机地址时跳过 quickPlay 的 server 目标', () => {
  const vs = { quickPlayMode: 'multiplayer', quickPlayTarget: 'example.com:25565' };
  const withServer = launchExtras.applyGameExtras(vs, [], '1.21', { skipServerTarget: true });
  assert.strictEqual(withServer.indexOf('--quickPlayMultiplayer'), -1);
  const withoutServer = launchExtras.applyGameExtras(vs, [], '1.21', {});
  assert.ok(withoutServer.indexOf('--quickPlayMultiplayer') >= 0);
});

test('Bug3 quickPlay 的所有模式（含 realms/path）在联机地址下均跳过', () => {
  for (const mode of ['multiplayer', 'singleplayer', 'realms', 'path']) {
    const vs = { quickPlayMode: mode, quickPlayTarget: 'some-target' };
    const withServer = launchExtras.applyGameExtras(vs, [], '1.21', { skipServerTarget: true });
    assert.strictEqual(withServer.length, 0, mode + ' 应被跳过');
    const withoutServer = launchExtras.applyGameExtras(vs, [], '1.21', {});
    assert.ok(withoutServer.length > 0, mode + ' 非联机时应保留');
  }
});

async function startSlowServer(delays) {
  const server = net.createServer((socket) => {
    let buf = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (true) {
        const req = s.decodeRequest(buf);
        if (!req) break;
        buf = buf.slice(req.consumed);
        const res = s.handleRequest({ mcPort: 25565, vendor: 'NCL', players: new Map(), baseProtocols: s.BASE_PROTOCOLS.slice() }, req.type, req.body);
        const payload = s.encodeResponse(res.status, res.body);
        const delay = delays[req.type] || 0;
        setTimeout(() => { try { socket.write(payload); } catch {} }, delay);
      }
    });
    socket.on('error', () => {});
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

(async () => {
  await atest('Bug2 超时后迟到响应不串包（下一个请求不被错误答复）', async () => {
    const server = await startSlowServer({ 'c:ping': 600, 'c:server_port': 900 });
    const port = server.address().port;
    const client = new s.ScaffoldingClient('127.0.0.1', port, { timeoutMs: 250 });
    try {
      let timedOut = false;
      try { await client.request('c:ping', Buffer.alloc(0)); }
      catch (e) { timedOut = /无响应/.test(e.message); }
      assert.ok(timedOut, 'c:ping 应超时');
      client.timeoutMs = 1500;
      const r = await client.request('c:server_port', Buffer.alloc(0));
      assert.ok(r.body.length >= 2, 'server_port 应有响应');
      const parsedPort = r.body.readUInt16BE(0);
      assert.strictEqual(parsedPort, 25565, '端口应为 25565，不应是迟到的 ping 响应');
    } finally {
      client.close();
      server.close();
    }
  });

  await atest('Bug4 请求超时后 socket 被销毁（不泄漏连接）', async () => {
    const server = await startSlowServer({ 'c:ping': 900 });
    const port = server.address().port;
    const client = new s.ScaffoldingClient('127.0.0.1', port, { timeoutMs: 200 });
    try {
      try { await client.request('c:ping', Buffer.alloc(0)); } catch {}
      assert.ok(client.destroyed(), '超时后 socket 应被销毁');
      assert.strictEqual(client.buffer.length, 0, '超时后 buffer 应清空');
    } finally {
      client.close();
      server.close();
    }
  });

  console.log('通过 ' + passed + ' 项');
})();
