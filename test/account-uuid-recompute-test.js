'use strict';

const assert = require('assert');
const extras = require('../main/account-extras');

const base = {
  id: 'acc-1',
  name: 'Alice',
  type: 'offline',
  uuid: '11111111-1111-1111-1111-111111111111',
  uuidMode: 'auto',
};

const random = extras.applyUpdate(base, { uuidMode: 'random' });
assert.strictEqual(random.uuidMode, 'random');
assert.match(random.uuid, extras.UUID_RE);
assert.notStrictEqual(random.uuid, base.uuid, 'random 模式必须生成新 UUID');
assert.strictEqual(base.uuid, '11111111-1111-1111-1111-111111111111', '不应修改原对象');

const renamed = extras.applyUpdate(base, { name: 'Bob' });
assert.strictEqual(renamed.name, 'Bob');
assert.strictEqual(renamed.uuid, extras.md5Uuid('Offline:Bob'), 'auto 模式改名必须按名称重算 UUID');
assert.strictEqual(renamed.uuidMode, 'auto');

const backToAuto = extras.applyUpdate(random, { uuidMode: 'auto' });
assert.strictEqual(backToAuto.uuid, extras.md5Uuid('Offline:Alice'), '切回 auto 必须按当前名称重算');

const staleAuto = { ...base, uuid: '00000000-0000-0000-0000-000000000000' };
const reapplied = extras.applyUpdate(staleAuto, { uuidMode: 'auto' });
assert.strictEqual(reapplied.uuid, extras.md5Uuid('Offline:Alice'), '同模式下显式应用也必须重算');

const custom = extras.applyUpdate(base, { uuidMode: 'custom', customUuid: 'abcdef0123456789abcdef0123456789' });
assert.strictEqual(custom.uuidMode, 'custom');
assert.strictEqual(custom.uuid, 'abcdef01-2345-6789-abcd-ef0123456789');
assert.throws(() => extras.applyUpdate(base, { uuidMode: 'custom', customUuid: 'bad' }), /自定义 UUID 格式无效/);

const explicit = extras.applyUpdate(base, { uuid: '22222222-2222-2222-2222-222222222222' });
assert.strictEqual(explicit.uuid, '22222222-2222-2222-2222-222222222222', '显式 uuid 优先');
assert.strictEqual(explicit.uuidMode, 'custom');

const ms = { ...base, type: 'microsoft', uuid: '33333333-3333-3333-3333-333333333333' };
const msRenamed = extras.applyUpdate(ms, { name: 'Carol' });
assert.strictEqual(msRenamed.uuid, ms.uuid, '非离线账户改名不得重算 UUID');
assert.strictEqual(msRenamed.name, 'Carol');

console.log('✓ account-extras UUID 重算：random / auto 改名 / custom / 非离线账户保护');
