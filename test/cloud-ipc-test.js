'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'main', 'main.js'), 'utf8');
const preload = fs.readFileSync(path.join(root, 'main', 'preload.js'), 'utf8');

const expected = ['cloud:status', 'cloud:register', 'cloud:login', 'cloud:logout',
  'cloud:syncNow', 'cloud:setUrl', 'cloud:getProfile'];

for (const ch of expected) {
  assert.ok(main.includes("ipcMain.handle('" + ch + "'"), ch + ' 未注册');
}
console.log('✓ cloud-ipc: 7个通道全部注册');

for (const ch of expected) {
  const re = new RegExp("'" + ch.replace(':', ':') + "'");
  assert.ok(re.test(preload), ch + ' 未加入preload白名单');
}
console.log('✓ cloud-ipc: preload白名单一一对应');

assert.ok(fs.existsSync(path.join(root, 'main', 'cloud-client.js')));
assert.ok(fs.existsSync(path.join(root, 'main', 'cloud-auth.js')));
assert.ok(fs.existsSync(path.join(root, 'main', 'cloud-sync.js')));
assert.ok(fs.existsSync(path.join(root, 'renderer', 'cloud-settings.js')));
console.log('✓ cloud-ipc: 云同步模块文件齐全');

const html = fs.readFileSync(path.join(root, 'renderer', 'index.html'), 'utf8');
assert.ok(html.includes('data-spane="nclaccount"'));
assert.ok(html.includes('data-scat="nclaccount"'));
assert.ok(html.includes('NCL账号'));
assert.ok(html.includes('cloud-settings.js'));
assert.ok(html.includes('cloud-btn-sync'));
console.log('✓ cloud-ipc: 设置页NCL账号分类已接入');

const allFiles = ['main/cloud-client.js', 'main/cloud-auth.js', 'main/cloud-sync.js',
  'renderer/cloud-settings.js'];
for (const f of allFiles) {
  const s = fs.readFileSync(path.join(root, f), 'utf8');
  const lines = s.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('* ') || t.endsWith('*/')) {
      assert.fail(f + ':' + (i + 1) + ' 发现注释: ' + t.slice(0, 60));
    }
  }
}
console.log('✓ cloud-ipc: 新增代码零注释');

const ms = fs.readFileSync(path.join(root, 'main', 'main.js'), 'utf8');
const seg = ms.slice(ms.indexOf("ipcMain.handle('launcher:getState'"), ms.indexOf("ipcMain.handle('account:loginOffline'"));
for (const line of seg.split('\n')) {
  const t = line.trim();
  if (t.startsWith('//') || t.startsWith('/*')) assert.fail('main.js新增段发现注释: ' + t.slice(0, 60));
}
console.log('✓ cloud-ipc: main.js新增段零注释');

console.log('✓ cloud-ipc: 全部通过');
