'use strict';
process.env.CUBE_TEST_MODE='1';
const assert=require('assert');
const schema=require('../main/dl-schema');
const accountNet=require('../main/account-net');
let pass=0;
function ok(n,c){assert.ok(c,n);pass++;console.log('  ✓',n);}
console.log('=== 下载代理接线 ===');
ok('dl-schema 定义 proxy 配置项', schema.SCHEMA.some(f=>f.id==='proxy'));
ok('proxy 默认空并归一化为字符串', schema.normalize({}).proxy==='');
ok('proxy 归一化保留 socks5 地址', schema.normalize({proxy:'socks5://127.0.0.1:1080'}).proxy==='socks5://127.0.0.1:1080');
const st=accountNet.status();
ok('account-net 代理模块可用', typeof st.available==='boolean');
ok('dispatcherFor 空代理返回 undefined', accountNet.dispatcherFor('')===undefined);
console.log(`\n${pass} 项通过 ✔`);
