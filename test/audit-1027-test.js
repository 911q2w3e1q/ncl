'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const rendererSrc = fs.readFileSync(path.join(ROOT, 'renderer', 'renderer.js'), 'utf8');
const mainSrc = fs.readFileSync(path.join(ROOT, 'main', 'main.js'), 'utf8');

let passed = 0;
function test(name, fn) {
  try { fn(); console.log('  ✓ ' + name); passed++; }
  catch (e) { console.error('  ✗ ' + name + ': ' + e.message); process.exitCode = 1; }
}

function loadOptMissingNote(src) {
  const s = src.indexOf('function optMissingNote(');
  const e = src.indexOf('function onDlProgress(');
  assert.ok(s >= 0 && e > s, '应能定位 optMissingNote 函数');
  const sandbox = { console };
  vm.createContext(sandbox);
  vm.runInContext(src.slice(s, e) + '\nglobalThis.__f = optMissingNote;', sandbox);
  return sandbox.__f;
}

console.log('\n[audit-1027] 可选文件缺失提示落地 + 二次覆盖移除');

test('optMissingNote 真实函数：failedOptional>0 拼接提示', () => {
  const f = loadOptMissingNote(rendererSrc);
  assert.strictEqual(f({ failedOptional: 3 }), '（3 个可选文件缺失）');
  assert.strictEqual(f({ failedOptional: 1 }), '（1 个可选文件缺失）');
});

test('optMissingNote 真实函数：无缺失/空值返回空串', () => {
  const f = loadOptMissingNote(rendererSrc);
  assert.strictEqual(f({ failedOptional: 0 }), '');
  assert.strictEqual(f({}), '');
  assert.strictEqual(f(null), '');
  assert.strictEqual(f(undefined), '');
});

test('下载页成功 toast 使用 optMissingNote 拼接（源码断言）', () => {
  const m = rendererSrc.match(/toast\(`\$\{d\.title\} 安装完成\$\{dlNote\}`, true\)/);
  assert.ok(m, '下载页 toast 应拼接 dlNote');
  assert.ok(/const dlNote = optMissingNote\(r\.result\)/.test(rendererSrc), 'dlNote 应取自 r.result');
  assert.ok(/\$\('dl-status-text'\)\.textContent = `\$\{d\.title\} 安装完成\$\{dlNote\}`/.test(rendererSrc), 'dl-status-text 也应拼接');
});

test('整合包导入两条成功 toast 都拼接 impNote', () => {
  assert.ok(/const impNote = optMissingNote\(r\.result\)/.test(rendererSrc), '应计算 impNote');
  assert.ok(/整合包安装完成，已切换到 \$\{r\.result\.fabricVersionId\}\$\{impNote\}/.test(rendererSrc), '带切换的 toast 应拼接');
  assert.ok(/toast\(`整合包安装完成\$\{impNote\}`, true\)/.test(rendererSrc), '普通 toast 应拼接');
});

function downloadInstallHandler(src) {
  const s = src.indexOf("ipcMain.handle('download:install'");
  assert.ok(s >= 0, '应能定位 download:install');
  const e = src.indexOf('ipcMain.handle(', s + 10);
  assert.ok(e > s, '应能定位后续 handler');
  return src.slice(s, e);
}

test('download:install 二次覆盖 done emit 已移除', () => {
  const handler = downloadInstallHandler(mainSrc);
  assert.ok(!/emit\(\{ stage: 'done', message: '安装完成'/.test(handler), '不应再发覆盖用的 done emit');
  assert.ok(/return \{ ok: true, result \}/.test(handler), '应直接返回结果');
});

test('下载页单文件安装进度条归位到 100%', () => {
  const seg = rendererSrc.slice(rendererSrc.indexOf("const r = await api('download:install'"), rendererSrc.indexOf("await refresh();", rendererSrc.indexOf("const r = await api('download:install'")));
  assert.ok(/\$\('dl-status-fill'\)\.style\.width = '100%'/.test(seg), '成功后应将进度条补到 100%');
});

test('A/B 变异：删掉 toast 拼接后源码断言确实失败（证明用例有效）', () => {
  const mutated = rendererSrc.replace('toast(`${d.title} 安装完成${dlNote}`, true);', 'toast(`${d.title} 安装完成`, true);');
  assert.ok(!/toast\(`\$\{d\.title\} 安装完成\$\{dlNote\}`, true\)/.test(mutated), '变异后应检测不到拼接');
});

test('A/B 变异：恢复二次覆盖 emit 后断言确实失败', () => {
  const mutatedHandler = downloadInstallHandler(mainSrc).replace(
    'const result = await installContent(payload, emit);',
    "const result = await installContent(payload, emit);\n      emit({ stage: 'done', message: '安装完成', percent: 100 });"
  );
  assert.ok(/emit\(\{ stage: 'done', message: '安装完成'/.test(mutatedHandler), '变异后应检测到覆盖 emit');
});

console.log(`\n结果：${passed} 项通过`);
