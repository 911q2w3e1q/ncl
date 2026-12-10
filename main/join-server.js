'use strict';


function normalizeAddress(v) {
  return String(v == null ? '' : v).trim();
}

function resolveServerAddress(vs, override) {
  const raw = (override !== undefined && override !== null)
    ? normalizeAddress(override)
    : normalizeAddress(vs && vs.serverAddress);
  if (!raw) return '';
  const withPort = /:\d{1,5}$/.test(raw) ? raw : `${raw}:25565`;
  return withPort;
}

function purgeLegacyPerVersionServerAddress(settings) {
  let changed = false;
  const pv = settings && settings.perVersion;
  if (!pv || typeof pv !== 'object') return false;
  for (const vid of Object.keys(pv)) {
    const cfg = pv[vid];
    if (cfg && typeof cfg === 'object' && 'serverAddress' in cfg) {
      delete cfg.serverAddress;
      changed = true;
    }
  }
  return changed;
}

module.exports = {
  resolveServerAddress,
  purgeLegacyPerVersionServerAddress,
  normalizeAddress,
};
