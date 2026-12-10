'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const dir = path.join(__dirname);
const files = fs.readdirSync(dir).filter((f) => /-test\.js$/.test(f)).sort();
let pass = 0, fail = 0;
const failures = [];
for (const name of files) {
  const r = spawnSync(process.execPath, [path.join(dir, name)], { cwd: path.dirname(dir), encoding: 'utf8', timeout: 180000 });
  if (r.status === 0) { pass++; console.log('✓', name); }
  else { fail++; failures.push(name); console.log('✗', name, '(exit ' + r.status + ')'); }
}
console.log('\n全量测试：' + pass + ' 通过 / ' + fail + ' 失败');
if (failures.length) { console.log('失败（含需要网络/Electron/GUI 的测试）：' + failures.join(', ')); }
