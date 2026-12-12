'use strict';
const path = require('path');
const { parentPort } = require('worker_threads');
const { readModMeta } = require('./mod-updater.js');

parentPort.on('message', (m) => {
  const id = m && m.id;
  try {
    if (!m || !m.file) throw new Error('missing file');
    const meta = readModMeta(m.file);
    if (!meta.name) meta.name = path.basename(m.file).replace(/\.jar(\.disabled)?$/i, '');
    parentPort.postMessage({ id, ok: true, meta });
  } catch (e) {
    parentPort.postMessage({ id, ok: false, error: e && e.message ? e.message : String(e) });
  }
});
