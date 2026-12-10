'use strict';

const assert = require('assert');
const backup = require('../main/launcher-backup');

const settings = {
  global: {
    ai: { apiKey: 'sk-super-secret', baseUrl: 'https://api.example.com/v1', enabled: true },
    accessToken: 'tok-123',
    clientSecret: 'sec-456',
  },
  ui: { keybind: 'Ctrl+K', theme: 'dark' },
  list: [{ apiKey: 'sk-nested', name: 'ok' }],
  legacyKey: 'legacy-value',
};

const snap = backup.buildSnapshot({
  launcherVersion: '1.0.19',
  settings,
  accounts: [{ id: 'a1', name: 'Steve', accessToken: 'tok-acc', uuid: '0' }],
  instances: [{ id: 'i1', name: 'Inst', apiKey: 'should-not-appear' }],
});

assert.strictEqual(snap.meta.sanitized, true);
assert.strictEqual(snap.settings.global.ai.apiKey, undefined, 'global.ai.apiKey 应被脱敏');
assert.strictEqual(snap.settings.global.ai.baseUrl, 'https://api.example.com/v1');
assert.strictEqual(snap.settings.global.ai.enabled, true);
assert.strictEqual(snap.settings.global.accessToken, undefined);
assert.strictEqual(snap.settings.global.clientSecret, undefined);
assert.strictEqual(snap.settings.ui.keybind, 'Ctrl+K', 'keybind 非凭据字段应保留');
assert.strictEqual(snap.settings.ui.theme, 'dark');
assert.strictEqual(snap.settings.list[0].apiKey, undefined, '数组内嵌套 apiKey 应被脱敏');
assert.strictEqual(snap.settings.list[0].name, 'ok');
assert.strictEqual(snap.settings.legacyKey, 'legacy-value', '非敏感字段名应保留');
assert.strictEqual(snap.accounts[0].accessToken, undefined);
assert.strictEqual(snap.instances[0].apiKey, undefined);

const kept = backup.buildSnapshot({ settings }, { keepTokens: true });
assert.strictEqual(kept.meta.sanitized, false);
assert.strictEqual(kept.settings.global.ai.apiKey, 'sk-super-secret');

const roundtrip = backup.validate(backup.serialize(snap));
assert.strictEqual(roundtrip.ok, true);
assert.strictEqual(roundtrip.data.settings.global.ai.apiKey, undefined);

console.log('✓ launcher-backup settings 递归字段级脱敏，meta.sanitized 与实际一致');
