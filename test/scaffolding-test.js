'use strict';

const assert = require('assert');
const s = require('../main/scaffolding');

let passed = 0;
function test(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}

console.log('Scaffolding 协议测试');

test('字母表为 34 字符且不含 I/O', () => {
  assert.strictEqual(s.ALPHABET.length, 34);
  assert.strictEqual(s.ALPHABET.indexOf('I'), -1);
  assert.strictEqual(s.ALPHABET.indexOf('O'), -1);
});

test('映射与反映射一致', () => {
  for (let i = 0; i < 34; i++) assert.strictEqual(s.charToVal(s.valToChar(i)), i);
  assert.strictEqual(s.charToVal('I'), null);
  assert.strictEqual(s.charToVal('O'), null);
});

test('生成的房间码校验通过且格式正确', () => {
  for (let i = 0; i < 200; i++) {
    const code = s.generateRoomCode();
    assert.ok(/^U\/[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(code), code);
    const parsed = s.parseRoomCode(code);
    assert.strictEqual(parsed.ok, true, code);
  }
});

test('房间码推导网络名与密钥', () => {
  const code = 'U/YNZE-U61D-2206-HXRG';
  const n = s.networkFromCode(code);
  assert.strictEqual(n.ok, true);
  assert.strictEqual(n.networkName, 'scaffolding-mc-YNZE-U61D');
  assert.strictEqual(n.networkSecret, '2206-HXRG');
});

test('错误房间码被拒绝', () => {
  assert.strictEqual(s.parseRoomCode('U/YNZE-U61D-2206-HXRQ').ok, false);
  assert.strictEqual(s.parseRoomCode('U/YNZE-U61D-2206-HXR').ok, false);
  assert.strictEqual(s.parseRoomCode('U/YNZE-U61D-2206-HXRI').ok, false);
});

test('小写和无分隔符输入可归一化', () => {
  const p = s.parseRoomCode('u/ynzeu61d2206hxrg');
  assert.strictEqual(p.ok, true);
  assert.strictEqual(p.code, 'U/YNZE-U61D-2206-HXRG');
});

test('联机中心 hostname 解析', () => {
  assert.strictEqual(s.parseServerHostname('scaffolding-mc-server-33768'), 33768);
  assert.strictEqual(s.parseServerHostname('scaffolding-mc-server-77844'), null);
  assert.strictEqual(s.parseServerHostname('scaffolding-mc-server-n8'), null);
  assert.strictEqual(s.parseServerHostname('scaffolding-mc-server-1024'), null);
  assert.strictEqual(s.parseServerHostname('scaffolding-mc-server-1025'), 1025);
});

test('请求帧编解码往返', () => {
  const frame = s.encodeRequest('c:server_port', Buffer.alloc(0));
  const dec = s.decodeRequest(frame);
  assert.strictEqual(dec.type, 'c:server_port');
  assert.strictEqual(dec.body.length, 0);
  assert.strictEqual(dec.consumed, frame.length);
});

test('响应帧编解码往返', () => {
  const body = Buffer.from([0x12, 0x34]);
  const frame = s.encodeResponse(0, body);
  const dec = s.decodeResponse(frame);
  assert.strictEqual(dec.status, 0);
  assert.strictEqual(dec.body.readUInt16BE(0), 0x1234);
});

test('粘包逐帧解析', () => {
  const a = s.encodeRequest('c:ping', Buffer.from('abc'));
  const b = s.encodeRequest('c:server_port', Buffer.alloc(0));
  const merged = Buffer.concat([a, b]);
  const first = s.decodeRequest(merged);
  assert.strictEqual(first.type, 'c:ping');
  const second = s.decodeRequest(merged.slice(first.consumed));
  assert.strictEqual(second.type, 'c:server_port');
  assert.strictEqual(first.consumed + second.consumed, merged.length);
});

test('半包返回 null', () => {
  const frame = s.encodeRequest('c:protocols', Buffer.from('a\0b'));
  assert.strictEqual(s.decodeRequest(frame.slice(0, 3)), null);
  assert.ok(s.decodeRequest(frame));
});

test('协议列表编解码', () => {
  const list = ['c:ping', 'c:server_port'];
  assert.deepStrictEqual(s.bufferToList(s.listToBuffer(list)), list);
});

test('c:ping 回显', () => {
  const ctx = s.createCenterContext({ mcPort: 51234 });
  const res = s.handleRequest(ctx, 'c:ping', Buffer.from('hello'));
  assert.strictEqual(res.status, 0);
  assert.strictEqual(res.body.toString(), 'hello');
});

test('c:server_port 返回大端 u16', () => {
  const ctx = s.createCenterContext({ mcPort: 51234 });
  const res = s.handleRequest(ctx, 'c:server_port', Buffer.alloc(0));
  assert.strictEqual(res.status, 0);
  assert.strictEqual(res.body.readUInt16BE(0), 51234);
});

test('未开局域网时 c:server_port 返回 32', () => {
  const ctx = s.createCenterContext({ mcPort: 0 });
  const res = s.handleRequest(ctx, 'c:server_port', Buffer.alloc(0));
  assert.strictEqual(res.status, 32);
});

test('c:protocols 返回标准协议列表', () => {
  const ctx = s.createCenterContext({ mcPort: 1 });
  const res = s.handleRequest(ctx, 'c:protocols', Buffer.alloc(0));
  assert.deepStrictEqual(s.bufferToList(res.body), s.BASE_PROTOCOLS);
});

test('玩家心跳登记并进入列表', () => {
  const ctx = s.createCenterContext({ mcPort: 1, vendor: 'NCL' });
  s.handleRequest(ctx, 'c:player_ping', Buffer.from(JSON.stringify({ name: 'Alice', machine_id: 'm1', vendor: 'PCL' })));
  const res = s.handleRequest(ctx, 'c:player_profiles_list', Buffer.alloc(0));
  const list = JSON.parse(res.body.toString());
  assert.strictEqual(list.length, 2);
  assert.strictEqual(list[0].kind, 'HOST');
  assert.strictEqual(list[1].name, 'Alice');
  assert.strictEqual(list[1].kind, 'GUEST');
});

test('未知协议返回 255', () => {
  const ctx = s.createCenterContext({ mcPort: 1 });
  const res = s.handleRequest(ctx, 'x:whatever', Buffer.alloc(0));
  assert.strictEqual(res.status, 255);
});

console.log(`通过 ${passed} 项`);
