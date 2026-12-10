'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const src = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'ui-themes.js'), 'utf8');
const start = src.indexOf('function bindLight()');
const end = src.indexOf('function init()');
assert.ok(start >= 0 && end > start, '定位 bindLight 源码');
const fnSrc = src.slice(start, end);

let pass = 0;
function ok(name, cond) { assert.ok(cond, name); pass++; console.log('  ✓', name); }

const handlers = {};
const light = { style: { transform: 'translate3d(-2000px,-2000px,0)', opacity: '' } };
let rafQueue = [];
const sandbox = {
  document: {
    getElementById: function (id) { return id === 'ui-cursor-light' ? light : null; },
    addEventListener: function (ev, fn) { handlers[ev] = fn; }
  },
  requestAnimationFrame: function (fn) { rafQueue.push(fn); return rafQueue.length; },
  Math: Math
};
vm.createContext(sandbox);
vm.runInContext(fnSrc + '\nbindLight();', sandbox);

function flush(n) {
  for (let i = 0; i < (n || 1); i++) {
    const q = rafQueue; rafQueue = [];
    q.forEach(function (fn) { fn(); });
  }
}

console.log('=== 鼠标光源：移开自动恢复 ===');
handlers.pointermove({ clientX: 500, clientY: 400 });
flush(50);
ok('移入后光源跟随到鼠标位置', light.style.transform.indexOf('500') >= 0);
ok('移入后 opacity 恢复显示', light.style.opacity === '');

handlers.pointerleave();
ok('移开后调度了重绘', rafQueue.length > 0);
flush(50);
ok('移开后光源归位到 -2000', light.style.transform.indexOf('-2000') >= 0);
ok('移开后 opacity 淡出', light.style.opacity === '0');

handlers.pointermove({ clientX: 300, clientY: 200 });
flush(50);
ok('再次移入后光源重新跟随', light.style.transform.indexOf('300') >= 0);
ok('再次移入后 opacity 恢复', light.style.opacity === '');

console.log('\n' + pass + ' 项通过 ✔');
