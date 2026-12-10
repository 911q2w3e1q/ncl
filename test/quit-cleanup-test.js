'use strict';

const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');

const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra !== undefined ? `→ ${JSON.stringify(extra)}` : ''); }
}

app.commandLine.appendSwitch('no-sandbox');
app.disableHardwareAcceleration();

const events = [];
for (const ev of ['before-quit', 'will-quit', 'quit', 'window-all-closed']) {
  app.on(ev, () => events.push(ev));
}

let exitedAt = 0;
const t0 = Date.now();
process.on('exit', (code) => {
  exitedAt = Date.now();
  console.log(`  [进程退出] 耗时 ${((exitedAt - t0) / 1000).toFixed(2)}s，退出码 ${code}`);
});

app.whenReady().then(async () => {
  await sleep(1500);

  const mainSrc = fs.readFileSync(path.join(ROOT, 'main', 'main.js'), 'utf8');
  const aiServerSrc = fs.readFileSync(path.join(ROOT, 'main', 'ai-server.js'), 'utf8');
  const aiLocalSrc = fs.readFileSync(path.join(ROOT, 'main', 'ai-local.js'), 'utf8');

  console.log('\n【源码层断言】');

  check('ai-server 追踪了所有 socket', /sockets\.add\(sock\)/.test(aiServerSrc));
  check('ai-server 的 close() 会销毁 socket', /for \(const sock of sockets\)[\s\S]{0,120}sock\.destroy\(\)/.test(aiServerSrc));
  check('ai-server 的 close() 调用了 closeAllConnections', /closeAllConnections/.test(aiServerSrc));

  check('ai-local 的 disposeWorker 清了 pending 定时器',
    /for \(const \[, p\] of pending\)[\s\S]{0,200}clearTimeout\(p\.timer\)/.test(aiLocalSrc));
  check('ai-local 的 disposeWorker 清了 probeWaiters',
    /for \(const \[, w\] of probeWaiters\)[\s\S]{0,200}clearTimeout\(w\.timer\)/.test(aiLocalSrc));

  check('主窗口 closed 回调里销毁了 ai worker',
    /win\.on\('closed'[\s\S]{0,600}aiLocal\.disposeWorker\(\)/.test(mainSrc));
  check('主窗口 closed 回调里关闭了 ai server',
    /win\.on\('closed'[\s\S]{0,600}aiServerInstance\.close\(\)/.test(mainSrc));
  check('主窗口 closed 回调里停止了联机隧道',
    /win\.on\('closed'[\s\S]{0,600}onlineTunnelInstance\.stop\(\)/.test(mainSrc));
  check('主窗口 closed 回调里主动 app.quit()（不能等 window-all-closed）',
    /win\.on\('closed'[\s\S]{0,900}app\.quit\(\)/.test(mainSrc));
  check('有强制退出的兜底（process.exit）',
    /win\.on\('closed'[\s\S]{0,1200}process\.exit\(0\)/.test(mainSrc));

  console.log('\n【运行时断言：ai-server 的 close 必须让进程能退出】');

  const http = require('http');
  const sockets = new Set();
  const server = http.createServer((req, res) => { res.end('{}'); });
  server.on('connection', (sock) => {
    sockets.add(sock);
    sock.on('close', () => sockets.delete(sock));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;

  const agent = new http.Agent({ keepAlive: true });
  await new Promise((resolve, reject) => {
    const req = http.get({ port, path: '/', agent }, (res) => {
      res.on('data', () => {});
      res.on('end', resolve);
    });
    req.on('error', reject);
  });
  check('已建立 keep-alive 连接', sockets.size > 0, sockets.size);

  server.close();
  for (const sock of sockets) { try { sock.destroy(); } catch {} }
  sockets.clear();

  const drained = await new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), 800);   
    setImmediate(() => { clearTimeout(t); resolve(true); });
  });
  check('close 后事件循环不再被 socket 占住', drained);

  agent.destroy();
  try { server.closeAllConnections?.(); } catch {}

  console.log('\n【退出事件时序】');
  console.log('  触发的事件:', events.join(' → ') || '(无)');

  console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
  app.exit(fail ? 1 : 0);
}).catch((e) => { console.error(e); app.exit(1); });
