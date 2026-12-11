'use strict';
const { spawnSync } = require('child_process');
const path = require('path');

const UNIT = [
  'core-test.js',
  'ai-rules-test.js',
  'ai-analyzer-test.js',
  'ai-context-test.js',
  'anvil-test.js',
  'block-replacer-test.js',
  'item-replacer-test.js',
  'world-slim-test.js',
  'world-editor-test.js',
  'mod-content-test.js',
  'new-features-test.js',
  'v1015-features-test.js',
  'join-server-test.js',
  'version-filter-test.js',
  'fabric-api-test.js',
  'preload-channels-test.js',
  'download-fix-test.js',
  'account-uuid-recompute-test.js',
  'ai-server-traversal-test.js',
  'backup-sanitize-test.js',
  'fix-27-38-test.js',
  'script-export-plan-test.js',
  'online-test.js',
  'bug-report-v111-test.js',
  'coverage-test.js',
  'semver-range-test.js',
  'ui-light-test.js',
  'loader-extra-install-test.js',
  'content-extra-test.js',
  'game-monitor-test.js',
  'resume-download-test.js',
  'download-proxy-test.js',
  'ui-wire-test.js',
  'instance-import-test.js',
  'perf-overlay-test.js',
  'crash-autofix-test.js',
  'mod-conflict-fix-test.js',
  'mc-toolkit-test.js',
  'dimension-boost-test.js',
  'mc-toolkit-wire-test.js',
  'download-engine-test.js',
  'download-engine-integration-test.js',
  'parity-test.js',
];

let pass = 0, fail = 0;
const failures = [];
for (const name of UNIT) {
  const file = path.join(__dirname, name);
  if (!require('fs').existsSync(file)) { console.log('· 跳过（不存在）', name); continue; }
  const r = spawnSync(process.execPath, [file], { cwd: path.dirname(__dirname), encoding: 'utf8', timeout: 90000, env: { ...process.env, CUBE_TEST_MODE: '1' } });
  if (r.status === 0) { pass++; console.log('✓', name); }
  else { fail++; failures.push(name); console.log('✗', name, '(exit ' + r.status + ')'); if (r.stderr) console.log(String(r.stderr).split('\n').slice(-6).join('\n')); }
}
console.log('\n单元测试：' + pass + ' 通过 / ' + fail + ' 失败');
if (failures.length) { console.log('失败：' + failures.join(', ')); process.exit(1); }
