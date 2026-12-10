'use strict';
const assert = require('assert');
const { satisfiesRange, cmpParts } = require('../main/mod-deps');

let pass = 0;
function ok(name, cond) { assert.ok(cond, name); pass++; console.log('  ✓', name); }

console.log('=== semver 范围解析 ===');
ok('^1.2.3 接受 1.9.0', satisfiesRange('1.9.0', '^1.2.3'));
ok('^1.2.3 拒绝 2.0.0', !satisfiesRange('2.0.0', '^1.2.3'));
ok('^0.2.3 拒绝 0.3.0', !satisfiesRange('0.3.0', '^0.2.3'));
ok('~1.2.3 接受 1.2.9', satisfiesRange('1.2.9', '~1.2.3'));
ok('~1.2.3 拒绝 1.3.0', !satisfiesRange('1.3.0', '~1.2.3'));
ok('~1.2 接受 1.2.9', satisfiesRange('1.2.9', '~1.2'));
ok('~1.2 拒绝 1.3.0', !satisfiesRange('1.3.0', '~1.2'));
ok('~1.2 拒绝 1.9.9', !satisfiesRange('1.9.9', '~1.2'));
ok('~1 接受 1.9.9', satisfiesRange('1.9.9', '~1'));
ok('~1 拒绝 2.0.0', !satisfiesRange('2.0.0', '~1'));
ok('|| 或关系命中右支', satisfiesRange('2.0.0', '1.x || 2.x'));
ok('|| 或关系都不命中', !satisfiesRange('3.0.0', '1.x || 2.x'));
ok('通配符 1.* 命中', satisfiesRange('1.7.2', '1.*'));
ok('通配符 1.* 拒绝', !satisfiesRange('2.0.0', '1.*'));
ok('Maven 区间 [1.0,2.0)', satisfiesRange('1.9.0', '[1.0,2.0)'));
ok('Maven 区间上界不含', !satisfiesRange('2.0.0', '[1.0,2.0)'));
ok('Maven 开区间 (1.0,2.0]', !satisfiesRange('1.0', '(1.0,2.0]'));
ok('Maven 半开区间含上界', satisfiesRange('2.0', '(1.0,2.0]'));
ok('>= 操作符', satisfiesRange('1.5.0', '>=1.2.3'));
ok('< 操作符', !satisfiesRange('1.5.0', '<1.2.3'));
ok('多条件 AND', satisfiesRange('1.5.0', '>=1.0 <2.0'));
ok('多条件 AND 失败', !satisfiesRange('2.5.0', '>=1.0 <2.0'));
ok('空范围视为任意', satisfiesRange('9.9.9', ''));
ok('cmpParts 数值比较', cmpParts('1.10.0', '1.9.0') > 0);

console.log(`\n${pass} 项通过 ✔`);
