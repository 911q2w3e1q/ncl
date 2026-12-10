'use strict';

const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

app.commandLine.appendSwitch('no-sandbox');
app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1280, height: 860, show: true,
    backgroundColor: '#0f1116',
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  await win.loadFile(path.join(ROOT, 'renderer', 'index.html'));
  await sleep(2000);

  await win.webContents.executeJavaScript(`
    (() => {
      const navs = [...document.querySelectorAll('[data-page], .nav-item, .tab')];
      for (const n of navs) { if (/下载/.test(n.textContent || '')) { n.click(); break; } }
      return true;
    })()
  `);
  await sleep(1200);

  const btns = await win.webContents.executeJavaScript(`
    [...document.querySelectorAll('.src-btn')].map(b => ({
      source: b.dataset.source, text: b.textContent.trim(), title: b.title,
    }))
  `);
  console.log('来源按钮（' + btns.length + ' 个）：');
  for (const b of btns) console.log('  ' + b.source.padEnd(11) + ' | ' + b.text.padEnd(10) + ' | ' + b.title);

  for (const src of ['curseforge', 'cfmirror']) {
    await win.webContents.executeJavaScript(`
      (() => { const b = document.querySelector('.src-btn[data-source="${src}"]'); if (b) b.click(); return !!b; })()
    `);
    await sleep(1500);
    const state = await win.webContents.executeJavaScript(`
      (() => ({
        source: (typeof dl !== 'undefined') ? dl.source : null,
        note: (document.getElementById('dl-source-note') || {}).textContent,
        active: [...document.querySelectorAll('.src-btn.active')].map(b => b.dataset.source),
      }))()
    `);
    console.log('点击 ' + src + ' →', JSON.stringify(state));
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(OUT, 'NCL界面-下载页-' + src + '.png'), img.toPNG());
    console.log('  已保存 NCL界面-下载页-' + src + '.png');
  }

  app.quit();
});
