'use strict';

const assert = require('assert');
const hc = require('../main/hub-code');
const cf = require('../main/curseforge');

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); console.log('  ok  ' + name); pass++; }
  catch (e) { console.error('  FAIL ' + name + ': ' + e.message); fail++; }
}

console.log('hub-code 测试');

test('生成码格式为 4 组 5 位数字', () => {
  const code = hc.generateRoomCode();
  assert.match(code, /^\d{5}:\d{5}:\d{5}:\d{5}$/);
  assert.strictEqual(hc.normalizeCode(code).length, 20);
});

test('生成码自带校验位正确', () => {
  for (let i = 0; i < 50; i++) {
    const code = hc.generateRoomCode();
    assert.ok(hc.checkCode(code).valid, '生成码应通过校验：' + code);
  }
});

test('校验位算法与广场应用一致：前15位和 % 100000', () => {
  const head = '360453567183926';
  let s = 0;
  for (let i = 0; i < 15; i++) s += parseInt(head.charAt(i), 10);
  const expect = String(s % 100000).padStart(5, '0');
  assert.strictEqual(hc.checksum(head), expect);
  const code = hc.formatDigits(head + expect);
  assert.ok(hc.checkCode(code).valid, '带正确校验位的码应通过：' + code);
  assert.strictEqual(hc.checkCode('36045:35671:83926:00068').valid, true, '产品展示的示例码应自带合法校验位');
  assert.strictEqual(hc.checkCode('36045:35671:83926:71342').valid, false, '校验位非算法值的码应被拒绝');
});

test('输入容错：忽略冒号/空格/横杠', () => {
  const code = hc.generateRoomCode();
  const messy = code.replace(/:/g, ' ').slice(0, 6) + '-' + code.slice(6).replace(/:/g, '');
  assert.ok(hc.checkCode(messy).valid, '带空格横杠也应通过');
  assert.ok(hc.checkCode(code.replace(/:/g, '')).valid, '纯数字应通过');
});

test('错误长度被拒', () => {
  assert.strictEqual(hc.checkCode('12345:12345').valid, false);
  assert.strictEqual(hc.checkCode('abc').valid, false);
});

test('校验位错误被拒（改一位数字）', () => {
  const code = hc.generateRoomCode();
  const digits = hc.normalizeCode(code);
  const bad = digits.slice(0, 2) + ((parseInt(digits.charAt(2), 10) + 1) % 10) + digits.slice(3);
  assert.strictEqual(hc.checkCode(hc.formatDigits(bad)).valid, false);
});

test('networkFromCode 派生稳定且同码同网络', () => {
  const code = hc.generateRoomCode();
  const a = hc.networkFromCode(code);
  const b = hc.networkFromCode(code);
  assert.ok(a.ok);
  assert.strictEqual(a.networkName, b.networkName);
  assert.strictEqual(a.networkSecret, b.networkSecret);
  assert.ok(a.networkName.startsWith('ncl-hub-'));
  assert.strictEqual(a.networkName, 'ncl-hub-' + hc.normalizeCode(code).slice(0, 15));
});

test('不同码派生不同网络', () => {
  const a = hc.networkFromCode(hc.generateRoomCode());
  const b = hc.networkFromCode(hc.generateRoomCode());
  assert.notStrictEqual(a.networkName, b.networkName);
  assert.notStrictEqual(a.networkSecret, b.networkSecret);
});

test('无效码 networkFromCode 返回失败', () => {
  const r = hc.networkFromCode('00000:00000:00000:11111');
  assert.strictEqual(r.ok, false);
});

test('parseServerHostname 只认 ncl-hub-server- 前缀', () => {
  assert.strictEqual(hc.parseServerHostname('ncl-hub-server-51234'), 51234);
  assert.strictEqual(hc.parseServerHostname('scaffolding-mc-server-51234'), null);
  assert.strictEqual(hc.parseServerHostname('ncl-hub-server-80'), null);
});

test('与陶瓦房间码体系隔离', () => {
  const taowa = cf && require('../main/scaffolding').generateRoomCode();
  assert.ok(taowa.startsWith('U/'));
  assert.strictEqual(hc.checkCode(taowa).valid, false);
});

console.log('结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
