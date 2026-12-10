'use strict';

const assert = require('assert');
const script = require('../main/script-export');

const plan = {
  javaPath: 'C:/Program Files/Java/bin/java.exe',
  jvmArgs: ['-Xmx2048M', '-Djava.library.path=C:/game/natives', '-cp', 'C:/game/versions/1.20.1/1.20.1.jar'],
  mainClass: 'net.minecraft.client.main.Main',
  gameArgs: ['--username', 'Steve', '--accessToken', 'secret-token', '--version', '1.20.1'],
  gameDir: 'C:/game',
};

const argv = script.buildArgv(plan);
assert.deepStrictEqual(argv, [
  plan.javaPath,
  ...plan.jvmArgs,
  plan.mainClass,
  ...plan.gameArgs,
]);

const win = script.generate(plan, 'win', { name: '测试启动', keepToken: false });
assert.strictEqual(win.ext, 'bat');
assert.ok(!win.content.includes('[object Object]'));
assert.ok(win.content.includes('"C:/Program Files/Java/bin/java.exe"'), 'Java 路径含空格应加引号');
assert.ok(win.content.includes('net.minecraft.client.main.Main'));
assert.ok(win.content.includes('<YOUR_TOKEN>'), '令牌应被脱敏');
assert.ok(!win.content.includes('secret-token'));
assert.ok(win.content.includes('chcp 65001'));

const kept = script.generate(plan, 'linux', { keepToken: true });
assert.strictEqual(kept.ext, 'sh');
assert.ok(kept.content.includes('secret-token'));
assert.ok(!kept.content.includes('<YOUR_TOKEN>'));

assert.deepStrictEqual(
  script.sanitizeArgv(['--accessToken', 'abc', '--uuid', 'u-1', '-Dauth_player_name=Steve'], false),
  ['--accessToken', '<YOUR_TOKEN>', '--uuid', '<YOUR_UUID>', '-Dauth_player_name=<PLAYER_NAME>'],
);

const legacy = script.generate('java -Xmx4G -jar game.jar', 'win', { javaPath: 'C:\\java\\java.exe' });
assert.ok(legacy.content.includes('C:\\java\\java.exe'));
assert.strictEqual(script.sanitize('java -Dauth_access_token=abc123 -Xmx4G').includes('<YOUR_TOKEN>'), true);
assert.strictEqual(script.preview('java --accessToken secret -Xmx4G').hasSensitive, true);

console.log('✓ script-export 按 launchPlan/argv 正确序列化 Java 路径、平台引号与令牌脱敏');
