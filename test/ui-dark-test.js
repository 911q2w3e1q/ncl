'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'ui-themes.js'), 'utf8');
const start = src.indexOf('function applyDark(on)');
const end = src.indexOf('function persist()');
assert.ok(start >= 0 && end > start, '定位 applyDark 源码');
const fnSrc = src.slice(start, end);

const state = { dark: false };
const bodyClasses = {};
const nodes = {
  'ui-dark-toggle': { checked: false },
  'ui-dark-state': { textContent: '' }
};
const sandbox = {
  state: state,
  document: {
    body: { classList: { toggle: function (c, on) { bodyClasses[c] = !!on; } } },
    getElementById: function (id) { return nodes[id] || null; }
  }
};
vm.createContext(sandbox);
vm.runInContext(fnSrc + '\nthis.applyDark = applyDark;', sandbox);

let pass = 0;
function ok(name, cond) { assert.ok(cond, name); pass++; console.log('  ✓', name); }

console.log('=== 界面明暗：applyDark 状态机 ===');
sandbox.applyDark(true);
ok('开黑色 -> state.dark 为真', state.dark === true);
ok('开黑色 -> body 挂 ui-dark', bodyClasses['ui-dark'] === true);
ok('开黑色 -> 开关同步为勾中', nodes['ui-dark-toggle'].checked === true);
ok('开黑色 -> 状态文字为黑色', nodes['ui-dark-state'].textContent === '黑色');

sandbox.applyDark(false);
ok('关回白色 -> state.dark 为假', state.dark === false);
ok('关回白色 -> body 去 ui-dark', bodyClasses['ui-dark'] === false);
ok('关回白色 -> 开关取消勾中', nodes['ui-dark-toggle'].checked === false);
ok('关回白色 -> 状态文字为白色', nodes['ui-dark-state'].textContent === '白色');

console.log('\n=== 默认行为 ===');
ok('默认 state.dark 为 false（白色）', new Function('return ' + src.match(/var state = (\{[^}]*\})/)[1])().dark === false);

console.log('\n=== CSS 契约 ===');
const css = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'styles.css'), 'utf8');
ok(':root 定义 --surface 默认白色', /:root\s*\{[\s\S]*?--surface:\s*#ffffff/.test(css));
ok('body.ui-dark 覆盖 --surface 为深色', /body\.ui-dark\s*\{[\s\S]*?--surface:\s*#[0-9a-f]{6}/i.test(css));
ok('深色背景遮罩规则存在', /body\.ui-dark\.has-bg\s+#main\s*\{[^}]*rgba\(10, 12, 16/.test(css));
ok('表面白底已改走变量（无残留大面积 #fff 表面）', (css.match(/background:\s*var\(--surface\)/g) || []).length >= 40);
ok('深色下 accent-tint 强制覆盖（压过 applyAccent 内联色）', /body\.ui-dark\s*\{[\s\S]*?--accent-tint:[^;]*!important/.test(css));
ok('下载页详情面板深色覆盖', /body\.ui-dark\s+\.dl-detail\s*\{[^}]*--surface/.test(css));
ok('联机陶瓦房主按钮深色覆盖', /body\.ui-dark\s+\.tw-role-pill\.active\s*\{[^}]*#[0-9a-f]{6}/i.test(css));

const themesCss = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'ui-themes.css'), 'utf8');
ok('主题选项卡片走 --surface 变量', /\.ui-theme-opt\s*\{[^}]*background:\s*var\(--surface\)/.test(themesCss));
ok('hero 启动区深色覆盖', /body\.ui-dark\[data-ui="hero"\][\s\S]*?launch-area\{[^}]*linear-gradient/.test(themesCss));
ok('hero 标题字色提亮', /body\.ui-dark\[data-ui="hero"\][\s\S]*?launch-area::before\{[^}]*color:#c4b5fd/.test(themesCss));
ok('workbench 启动区深色覆盖', /body\.ui-dark\[data-ui="workbench"\][\s\S]*?launch-area\{[^}]*linear-gradient/.test(themesCss));
ok('dashboard 启动区字色提亮', /body\.ui-dark\[data-ui="dashboard"\][\s\S]*?launch-area::before\{[^}]*color:#f472b6/.test(themesCss));

console.log('\n' + pass + ' 项通过 ✔');
