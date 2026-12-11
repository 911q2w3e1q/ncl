'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const m = require('../main/mc-toolkit.js');

let passed = 0, failed = 0;
function ok(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ' — ' + e.message); failed++; }
}

console.log('MC 工具百宝箱接线测试');

const root = path.resolve(__dirname, '..');
const mainSrc = fs.readFileSync(path.join(root, 'main/main.js'), 'utf8');
const preloadSrc = fs.readFileSync(path.join(root, 'main/preload.js'), 'utf8');
const htmlSrc = fs.readFileSync(path.join(root, 'renderer/index.html'), 'utf8');
const rendererSrc = fs.readFileSync(path.join(root, 'renderer/renderer.js'), 'utf8');

ok('mcutil 两个通道在 preload 白名单', () => {
  assert(preloadSrc.includes("'mcutil:tools'"));
  assert(preloadSrc.includes("'mcutil:run'"));
});

ok('mcutil 两个通道在主进程实现', () => {
  assert(mainSrc.includes("ipcMain.handle('mcutil:tools'"));
  assert(mainSrc.includes("ipcMain.handle('mcutil:run'"));
});

ok('每个工具 key 都在 dispatch 中有 case', () => {
  const cases = [...mainSrc.matchAll(/case '([a-zA-Z0-9]+)':/g)].map((x) => x[1]);
  const caseSet = new Set(cases);
  for (const tool of m.TOOLS) {
    assert(caseSet.has(tool.key), '工具未接线: ' + tool.key);
  }
});

ok('设置页有百宝箱入口按钮', () => {
  assert(htmlSrc.includes('data-tool-open="mcutil"'));
});

ok('renderer 注册了 mcutil loader', () => {
  assert(rendererSrc.includes('__toolLoaders.mcutil'));
  assert(rendererSrc.includes("api('mcutil:tools')"));
  assert(rendererSrc.includes("api('mcutil:run'"));
});

ok('工具数量达到叠功能目标（>=14）', () => {
  assert(m.TOOLS.length >= 14);
});

console.log(`\n结果：${passed} 通过, ${failed} 失败`);
process.exit(failed ? 1 : 0);
