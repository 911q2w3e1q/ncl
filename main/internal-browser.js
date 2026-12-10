'use strict';
const { BrowserWindow, shell } = require('electron');

let win = null;

function openInternal(url, parent, opts = {}) {
  const target = String(url || '').trim();
  if (!/^https?:\/\//i.test(target)) return { ok: false, error: '无效的网址' };

  if (win && !win.isDestroyed()) {
    win.focus();
    try { win.loadURL(target); } catch (_) {}
    return { ok: true, reused: true };
  }

  const width = Number(opts.width) || 780;
  const height = Number(opts.height) || 900;
  win = new BrowserWindow({
    width,
    height,
    minWidth: 520,
    minHeight: 560,
    parent: parent || undefined,
    modal: false,
    show: true,
    title: opts.title || 'NCL · 内置浏览',
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      partition: 'ncl-internal-web',
    },
  });

  let allowedHost = '';
  try { allowedHost = new URL(target).hostname; } catch (_) {}
  const isSameSite = (u) => {
    try {
      const hu = new URL(u).hostname;
      return !allowedHost || hu === allowedHost || hu.endsWith('.' + allowedHost);
    } catch { return false; }
  };

  win.webContents.on('will-navigate', (e, u) => {
    if (/^https?:/i.test(u) && !isSameSite(u)) { e.preventDefault(); shell.openExternal(u); }
  });
  win.webContents.setWindowOpenHandler(({ url: u }) => {
    if (/^https?:/i.test(u)) {
      if (isSameSite(u) && win && !win.isDestroyed()) win.loadURL(u);
      else shell.openExternal(u);
    }
    return { action: 'deny' };
  });

  win.on('closed', () => { win = null; });

  try {
    win.loadURL(target);
  } catch (e) {
    try { if (win && !win.isDestroyed()) win.destroy(); } catch (_) {}
    win = null;
    return { ok: false, error: e.message };
  }
  return { ok: true };
}

function closeInternal() {
  if (win && !win.isDestroyed()) { try { win.close(); } catch (_) {} }
  win = null;
  return { ok: true };
}

module.exports = { openInternal, closeInternal };
