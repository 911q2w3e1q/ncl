const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const cf = require(path.join(__dirname, '..', 'main', 'curseforge.js'));

const htmlPath = path.join(__dirname, 'dl-search-real.html');
const preloadPath = path.join(__dirname, 'cf-preload.js');
const outPath = path.join(__dirname, '..', 'docs', 'NCL界面-下载页-真实搜索-完整.png');

ipcMain.handle('cf-search', (e, q) =>
  cf.searchMods({ query: q, prefer: 'official', apiKey: cf.resolveApiKey('') })
);

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1120,
    height: 820,
    webPreferences: { preload: preloadPath },
  });
  ipcMain.once('ready', async () => {
    await new Promise((r) => setTimeout(r, 900));
    const png = await win.webContents.capturePage();
    fs.writeFileSync(outPath, png.toPNG());
    console.log('SHOT OK ->', outPath);
    app.quit();
  });
  await win.loadFile(htmlPath);
  setTimeout(async () => {
    const png = await win.webContents.capturePage();
    fs.writeFileSync(outPath, png.toPNG());
    console.log('SHOT TIMEOUT FALLBACK ->', outPath);
    app.quit();
  }, 16000);
});
