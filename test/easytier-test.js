'use strict';

const assert = require('assert');
const et = require('../main/easytier');
const s = require('../main/scaffolding');

let passed = 0;
function test(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}

console.log('EasyTier 解析测试');

const peerJson = `[
  {
    "cidr": "10.126.126.1/24",
    "ipv4": "10.126.126.1",
    "hostname": "scaffolding-mc-server-33768",
    "cost": "1",
    "lat_ms": "12"
  },
  {
    "cidr": "10.126.126.2/24",
    "ipv4": "10.126.126.2",
    "hostname": "ncl-guest-abc",
    "cost": "1",
    "lat_ms": "9"
  }
]`;

test('解析 cli peer JSON 数组', () => {
  const d = et.parseCliJson(peerJson);
  assert.ok(Array.isArray(d));
  assert.strictEqual(d.length, 2);
});

test('解析带前缀文本的 JSON', () => {
  const d = et.parseCliJson('some log\n' + peerJson);
  assert.ok(Array.isArray(d));
  assert.strictEqual(d.length, 2);
});

test('提取 hostname 与虚拟 IP', () => {
  const d = et.parseCliJson(peerJson);
  assert.strictEqual(et.peerHostname(d[0]), 'scaffolding-mc-server-33768');
  assert.strictEqual(et.pickPeerIp(d[0]), '10.126.126.1');
});

test('从 hostname 解析联机中心端口', () => {
  const d = et.parseCliJson(peerJson);
  assert.strictEqual(s.parseServerHostname(et.peerHostname(d[0])), 33768);
  assert.strictEqual(s.parseServerHostname(et.peerHostname(d[1])), null);
});

test('兼容 peer_info 嵌套字段', () => {
  const p = { peer_info: { hostname: 'scaffolding-mc-server-40000', virtual_ipv4: '10.0.0.5' } };
  assert.strictEqual(et.peerHostname(p), 'scaffolding-mc-server-40000');
  assert.strictEqual(et.pickPeerIp(p), '10.0.0.5');
});

test('no-tun 时空 IP 不被误判', () => {
  const p = { hostname: 'scaffolding-mc-server-50000', ipv4: '' };
  assert.strictEqual(et.pickPeerIp(p), '');
});

test('二进制信息结构完整', () => {
  const info = et.binInfo();
  assert.ok(Object.prototype.hasOwnProperty.call(info, 'core'));
  assert.ok(Object.prototype.hasOwnProperty.call(info, 'cli'));
  assert.ok(Object.prototype.hasOwnProperty.call(info, 'ready'));
});

console.log(`通过 ${passed} 项`);
