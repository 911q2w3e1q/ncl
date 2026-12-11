'use strict';

const DEFAULT_FIELDS = { fps: false, gameMem: true, cpu: true, gpu: true, gpuMem: false, sysMem: false, procCount: false };
const FIELD_LABELS = {
  fps: '平均帧率',
  gameMem: '游戏内存',
  cpu: 'CPU',
  gpu: 'GPU',
  gpuMem: '显存',
  sysMem: '系统内存',
  procCount: '游戏进程',
};
const WINDOW_WIDTH = 210;
const WINDOW_HEIGHT = 132;
const EDGE_MARGIN = 24;

function normalizeConfig(cfg) {
  const c = cfg || {};
  const fields = {};
  for (const key of Object.keys(DEFAULT_FIELDS)) {
    fields[key] = (c.fields && typeof c.fields[key] === 'boolean') ? c.fields[key] : DEFAULT_FIELDS[key];
  }
  let opacity = Number(c.opacity);
  if (!isFinite(opacity) || opacity < 0.25 || opacity > 1) opacity = 0.72;
  return { enabled: !!c.enabled, fields, opacity };
}

function formatSnapshot(snap) {
  if (!snap || !snap.ok) return null;
  const g = snap.game || {};
  const global = snap.global || {};
  return {
    ok: true,
    ts: snap.ts,
    fps: (typeof snap.fps === 'number' && isFinite(snap.fps)) ? Math.round(snap.fps) : null,
    gameMemMB: (typeof g.totalMemMB === 'number') ? g.totalMemMB : null,
    cpu: (typeof g.totalCpu === 'number') ? g.totalCpu : null,
    gpu: (typeof g.totalGpu === 'number') ? g.totalGpu : null,
    gpuMemMB: (global.gpu && typeof global.gpu.memUsedMB === 'number') ? global.gpu.memUsedMB : null,
    sysMemPercent: (global.memory && typeof global.memory.percent === 'number') ? global.memory.percent : null,
    procCount: (typeof g.processCount === 'number') ? g.processCount : null,
  };
}

function formatLine(data, fields) {
  if (!data) return [];
  const lines = [];
  if (fields.fps) lines.push(['平均帧率', data.fps === null ? '—' : String(data.fps) + ' FPS']);
  if (fields.gameMem) lines.push(['游戏内存', data.gameMemMB === null ? '—' : Math.round(data.gameMemMB) + ' MB']);
  if (fields.cpu) lines.push(['CPU', data.cpu === null ? '—' : String(data.cpu) + ' %']);
  if (fields.gpu) lines.push(['GPU', data.gpu === null ? '—' : String(data.gpu) + ' %']);
  if (fields.gpuMem) lines.push(['显存', data.gpuMemMB === null ? '—' : Math.round(data.gpuMemMB) + ' MB']);
  if (fields.sysMem) lines.push(['系统内存', data.sysMemPercent === null ? '—' : String(data.sysMemPercent) + ' %']);
  if (fields.procCount) lines.push(['游戏进程', data.procCount === null ? '—' : String(data.procCount)]);
  return lines;
}

function rightMiddlePosition(workArea) {
  const area = workArea || { x: 0, y: 0, width: 1920, height: 1080 };
  return {
    x: Math.round(area.x + area.width - WINDOW_WIDTH - EDGE_MARGIN),
    y: Math.round(area.y + (area.height - WINDOW_HEIGHT) / 2),
  };
}

function createOverlay(opts) {
  const o = opts || {};
  const electron = o.electron || require('electron');
  const getSnapshot = o.getSnapshot || (async () => null);
  const getConfig = o.getConfig || (() => normalizeConfig(null));
  const setConfig = o.setConfig || (() => {});
  const logger = o.logger || (() => {});
  let overlay = null;
  let timer = null;

  function buildUrl() {
    const { pathToFileURL } = require('url');
    return pathToFileURL(require('path').join(__dirname, '..', 'renderer', 'perf-overlay.html')).href;
  }

  function pushData() {
    if (!overlay || overlay.isDestroyed()) return;
    Promise.resolve()
      .then(() => getSnapshot())
      .then((snap) => {
        if (!overlay || overlay.isDestroyed()) return;
        const data = formatSnapshot(snap);
        const cfg = normalizeConfig(getConfig());
        overlay.webContents.send('perf-overlay:data', { data, lines: formatLine(data, cfg.fields) });
      })
      .catch((e) => logger('overlay snapshot error: ' + e.message));
  }

  function startTimer() {
    stopTimer();
    timer = setInterval(pushData, 1000);
    pushData();
  }

  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function show() {
    if (overlay && !overlay.isDestroyed()) {
      overlay.show();
      startTimer();
      return true;
    }
    const cfg = normalizeConfig(getConfig());
    const pos = rightMiddlePosition(electron.screen ? electron.screen.getPrimaryDisplay().workArea : null);
    overlay = new electron.BrowserWindow({
      width: WINDOW_WIDTH,
      height: WINDOW_HEIGHT,
      x: pos.x,
      y: pos.y,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      resizable: true,
      skipTaskbar: true,
      hasShadow: false,
      opacity: cfg.opacity,
      backgroundColor: '#00000000',
      webPreferences: {
        preload: require('path').join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
      },
    });
    overlay.loadURL(buildUrl());
    overlay.on('closed', () => { overlay = null; stopTimer(); });
    startTimer();
    return true;
  }

  function hide() {
    stopTimer();
    if (overlay && !overlay.isDestroyed()) overlay.hide();
    return true;
  }

  function toggle() {
    if (overlay && !overlay.isDestroyed() && overlay.isVisible()) { hide(); return false; }
    show();
    return true;
  }

  function isVisible() {
    return !!(overlay && !overlay.isDestroyed() && overlay.isVisible());
  }

  function refreshConfig() {
    if (!overlay || overlay.isDestroyed()) return false;
    const cfg = normalizeConfig(getConfig());
    overlay.setOpacity(cfg.opacity);
    overlay.webContents.send('perf-overlay:config', cfg);
    pushData();
    return true;
  }

  function destroy() {
    stopTimer();
    if (overlay && !overlay.isDestroyed()) overlay.destroy();
    overlay = null;
  }

  return {
    show, hide, toggle, isVisible, refreshConfig, destroy,
    pushData, normalizeConfig: (c) => normalizeConfig(c),
  };
}

module.exports = {
  DEFAULT_FIELDS,
  FIELD_LABELS,
  WINDOW_WIDTH,
  WINDOW_HEIGHT,
  EDGE_MARGIN,
  normalizeConfig,
  formatSnapshot,
  formatLine,
  rightMiddlePosition,
  createOverlay,
};
