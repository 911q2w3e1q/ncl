const assert = require('assert');
const fs = require('fs');
const net = require('net');
const ot = require('../main/online-tunnel');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? ' → ' + JSON.stringify(extra) : '')); }
}
function rd(p) { return fs.readFileSync(require('path').join(__dirname, '..', p), 'utf8'); }

(async () => {
  const main = rd('main/main.js');
  const ren = rd('renderer/renderer.js');
  const aip = rd('renderer/ai-panel.js');

  console.log('Bug 1 / Bug 5 — 启动锁所有权');
  check('launchGame 用 try/catch 包住 prepareLaunch 并复位锁',
    /try\s*\{[\s\S]{0,120}prep = await prepareLaunch[\s\S]{0,160}catch \(e\) \{[\s\S]{0,60}launching = false/.test(main));
  check('joinServer 记录进入时锁状态', main.includes('const launchedElsewhere = launching;'));
  check('joinServer catch 仅在非他人持锁时复位',
    /catch \(e\) \{\s*if \(!launchedElsewhere\) launching = false;/.test(main));
  check('joinServer watchGameExit finally 同样受保护',
    /finally\(\(\) => \{ if \(!launchedElsewhere\) launching = false; \}\)/.test(main));

  console.log('Bug 2 — 联机页竞态');
  check('onlineOpen 守卫判断数据就绪', /if \(!state \|\| !state\.installed\) await refresh\(\)/.test(ren));
  check('refresh 完成后按当前页重绘联机版本', /if \(currentPage === 'online'\) onlineRenderVersions\(\)/.test(ren));

  console.log('Bug 3 — Fabric API 目录');
  check('installFabric 用新版本目录而非 contentGameDir',
    /const apiDir = opts\.targetGameDir \|\| resolveVersionGameDir\(profile\.id, loadSettings\(\)\)/.test(main));
  check('installFabricApi 使用 apiDir',
    /installFabricApi\(mcVersion, apiDir, onProgress/.test(main));

  console.log('Bug 4 / Bug 7 — renderer 本地 state 同步');
  check('设置页 save 更新本地 global', /Object\.assign\(state\.settings\.global, patch\)/.test(ren));
  check('设置页 save 同步 perVersion', /state\.settings\.perVersion\[vid\] = state\.settings\.perVersion\[vid\] \|\| \{\}/.test(ren));
  check('sp-server 走 save 而非直接 api',
    /save\(\{ serverAddress: val \}, vid \? \{ \[vid\]: \{ serverAddress: null \} \}/.test(ren));
  check('版本弹窗 save 同步 perVersion 状态',
    /state\.settings\.perVersion\[vid\] = \{ \.\.\.\(state\.settings\.perVersion\[vid\] \|\| \{\}\), \.\.\.patch \}/.test(ren));

  console.log('Bug 6 — ai-panel 本地模式隐藏');
  check('不再强制显示云端框', !/autoCard\.hidden = false/.test(aip));
  check('崩溃时自动分析开关卡片始终可见', !/cloud\.hidden = local/.test(aip));
  check('云端专属 base/key/model 仍按模式隐藏',
    /if \(base\) base\.hidden = local;/.test(aip) && /if \(key\) key\.hidden = local;/.test(aip));

  console.log('Bug 8 — settings 缺 global 深合并');
  check('存在默认 global 常量', main.includes('DEFAULT_GLOBAL_SETTINGS'));
  check('loadSettings 对 global 做默认合并',
    /s\.global = \{ \.\.\.DEFAULT_GLOBAL_SETTINGS, \.\.\.\(s\.global \|\| \{\}\) \}/.test(main));
  check('loadSettings 对 ai 做默认合并',
    /s\.global\.ai = \{ \.\.\.aiAnalyzer\.AI_DEFAULTS, \.\.\.\(s\.global\.ai \|\| \{\}\) \}/.test(main));

  console.log('疑点 A — MC 探测协议');
  const hs = ot.buildHandshake('127.0.0.1', 25565, 47);
  check('握手 protocolVersion 为数字 47', hs.includes(Buffer.from([47])), hs.toString('hex'));
  function vi(n) {
    const out = [];
    let v = n >>> 0;
    do { let b = v & 0x7f; v >>>= 7; if (v > 0) b |= 0x80; out.push(b); } while (v > 0);
    return Buffer.from(out);
  }
  const fake = net.createServer((s) => {
    s.on('data', () => {
      const json = Buffer.from('{"players":{"online":3},"description":{"text":"Hi"}}', 'utf8');
      const payload = Buffer.concat([Buffer.from([0x00]), vi(json.length), json]);
      s.write(Buffer.concat([vi(payload.length), payload]));
    });
    s.on('error', () => {});
  });
  await new Promise((r) => fake.listen(0, '127.0.0.1', r));
  const fp = fake.address().port;
  const local = await ot.probeMinecraftPort(fp);
  check('本地端口探测识别真实 STATUS 响应', !!(local && local.packetId === 0x00), local);
  const remote = await ot.probeRemoteServer('127.0.0.1', fp);
  check('远程探测解析 motd 与在线人数',
    !!(remote && remote.ok === true && remote.online === 3 && /Hi/.test(remote.motd)), remote);
  fake.close();

  console.log('\n通过 ' + pass + ' 项，失败 ' + fail + ' 项');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
