'use strict';

const assert = require('assert');
const net = require('net');
const s = require('../main/scaffolding');

async function test(name, fn) {
  try { await fn(); console.log('  ✓ ' + name); return true; }
  catch (e) { console.error('  ✗ ' + name + ': ' + (e.stack || e.message)); return false; }
}

(async () => {
  let ok = 0, total = 0;
  const run = async (n, f) => { total++; if (await test(n, f)) ok++; };
  console.log('Scaffolding 端到端测试');

  await run('中心服务 + 房客查询 server_port', async () => {
    const ctx = s.createCenterContext({ mcPort: 51234, vendor: 'NCL' });
    const server = s.createCenterServer(ctx);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    try {
      const res = await s.queryServerPort('127.0.0.1', port, { timeoutMs: 3000 });
      assert.strictEqual(res.ok, true);
      assert.strictEqual(res.mcPort, 51234);
      assert.ok(res.protocols.indexOf('c:server_port') >= 0);
    } finally {
      await new Promise((r) => server.close(r));
    }
  });

  await run('未开服时查询报错', async () => {
    const ctx = s.createCenterContext({ mcPort: 0 });
    const server = s.createCenterServer(ctx);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    try {
      let threw = false;
      try { await s.queryServerPort('127.0.0.1', port, { timeoutMs: 3000 }); }
      catch (e) { threw = /尚未启动/.test(e.message); }
      assert.strictEqual(threw, true);
    } finally {
      await new Promise((r) => server.close(r));
    }
  });

  await run('原始 TCP 字节级请求符合协议', async () => {
    const ctx = s.createCenterContext({ mcPort: 25565 });
    const server = s.createCenterServer(ctx);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    try {
      const result = await new Promise((resolve, reject) => {
        const sock = net.connect(port, '127.0.0.1');
        let buf = Buffer.alloc(0);
        sock.on('connect', () => sock.write(s.encodeRequest('c:server_port', Buffer.alloc(0))));
        sock.on('data', (d) => {
          buf = Buffer.concat([buf, d]);
          const res = s.decodeResponse(buf);
          if (!res) return;
          sock.destroy();
          resolve(res);
        });
        sock.on('error', reject);
      });
      assert.strictEqual(result.status, 0);
      assert.strictEqual(result.body.readUInt16BE(0), 25565);
    } finally {
      await new Promise((r) => server.close(r));
    }
  });

  await run('多请求复用同一连接', async () => {
    const ctx = s.createCenterContext({ mcPort: 12345, vendor: 'NCL' });
    const server = s.createCenterServer(ctx);
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    const client = new s.ScaffoldingClient('127.0.0.1', port, { timeoutMs: 3000 });
    try {
      const p1 = await client.request('c:ping', Buffer.from('x'));
      assert.strictEqual(p1.body.toString(), 'x');
      const p2 = await client.request('c:protocols', Buffer.alloc(0));
      assert.ok(s.bufferToList(p2.body).length >= 5);
      const p3 = await client.request('c:server_port', Buffer.alloc(0));
      assert.strictEqual(p3.body.readUInt16BE(0), 12345);
    } finally {
      client.close();
      await new Promise((r) => server.close(r));
    }
  });

  await run('房间码批量生成均可解析且可整除', async () => {
    for (let i = 0; i < 500; i++) {
      const code = s.generateRoomCode();
      const raw = s.normalizeCode(code);
      let value = 0n, place = 1n;
      for (const ch of raw) { value += BigInt(s.charToVal(ch)) * place; place *= 34n; }
      assert.strictEqual(value % 7n, 0n);
      assert.strictEqual(s.parseRoomCode(code).ok, true);
    }
  });

  console.log(`通过 ${ok}/${total} 项`);
  if (ok !== total) process.exitCode = 1;
})();
