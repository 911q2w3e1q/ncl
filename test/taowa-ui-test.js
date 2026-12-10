'use strict';

const { app, BrowserWindow } = require('electron');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, extra !== undefined ? '→ ' + JSON.stringify(extra) : ''); }
}

app.commandLine.appendSwitch('no-sandbox');
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1360, height: 900, show: false,
    backgroundColor: '#0f1116',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  const errors = [];
  win.webContents.on('pageerror', (e) => errors.push(String(e.message || e)));
  await win.loadFile(path.join(ROOT, 'renderer', 'index.html'));
  await sleep(2200);

  await win.webContents.executeJavaScript(`
    (() => { const n = document.querySelector('.nav-item[data-page="online"]'); if (n) n.click(); return !!n; })()
  `);
  await sleep(1000);

  const r1 = await win.webContents.executeJavaScript(`(() => {
    const ids = ['tw-mode-standard','tw-mode-taowa','page-online-standard','page-online-taowa',
      'tw-bin-dir','tw-bin-save','tw-role-host','tw-role-guest','tw-room-input','tw-gen-code',
      'tw-create','tw-code-box','tw-code','tw-copy-code','tw-mc-port','tw-scan-port','tw-set-port',
      'tw-join-code','tw-join-room','tw-join-result','tw-join-game','tw-stop','tw-logs','tw-status-pill'];
    return ids.filter(id => !document.getElementById(id));
  })()`);
  check('陶瓦 UI 元素齐全', r1.length === 0, r1);

  const mode = await win.webContents.executeJavaScript(`(() => {
    document.getElementById('tw-mode-taowa').click();
    return {
      taowaActive: document.getElementById('page-online-taowa').classList.contains('active'),
      stdHidden: document.getElementById('page-online-standard').hidden,
      tabActive: document.getElementById('tw-mode-taowa').classList.contains('active'),
    };
  })()`);
  check('切换到陶瓦模式生效', mode.taowaActive && mode.stdHidden && mode.tabActive, mode);

  await sleep(600);
  const role = await win.webContents.executeJavaScript(`(() => {
    document.getElementById('tw-role-guest').click();
    return {
      guestPaneShown: !document.getElementById('tw-guest-pane').hidden,
      hostPaneHidden: document.getElementById('tw-host-pane').hidden,
    };
  })()`);
  check('切换到房客视图生效', role.guestPaneShown && role.hostPaneHidden, role);

  const role2 = await win.webContents.executeJavaScript(`(() => {
    document.getElementById('tw-role-host').click();
    return {
      hostPaneShown: !document.getElementById('tw-host-pane').hidden,
      guestPaneHidden: document.getElementById('tw-guest-pane').hidden,
    };
  })()`);
  check('切换回房主视图生效', role2.hostPaneShown && role2.guestPaneHidden, role2);

  await win.webContents.executeJavaScript(`
    (async () => {
      document.getElementById('tw-gen-code').click();
      document.getElementById('tw-scan-port').click();
      await new Promise(r => setTimeout(r, 700));
      return true;
    })()
  `);
  check('生成房间码/扫描端口点击无异常', true);

  const code = await win.webContents.executeJavaScript(`document.getElementById('tw-room-input').value`);
  check('演示模式生成房间码填充', typeof code === 'string' && code.length > 0, code);

  check('页面无 JS 报错', errors.length === 0, errors);

  console.log(`\n陶瓦 UI：${pass} 通过 / ${fail} 失败`);
  app.exit(fail ? 1 : 0);
}).catch((e) => { console.error(e); app.exit(1); });
