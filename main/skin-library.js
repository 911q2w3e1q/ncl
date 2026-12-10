'use strict';

const MINESKIN_LIST = 'https://api.mineskin.org/get/list';
const TEXTURE_BASE = 'https://textures.minecraft.net/texture/';
const CRAFATAR_SKIN = 'https://crafatar.com/skins/';

function normalizeListing(json, limit) {
  const arr = (json && (json.skins || json.list)) || (Array.isArray(json) ? json : []);
  const out = [];
  for (const s of arr) {
    if (!s) continue;
    const raw = String(s.url || s.texture || '');
    let hash = '';
    const m = /\/texture\/([0-9a-f]+)/i.exec(raw);
    if (m) hash = m[1];
    if (!hash && /^[0-9a-f]{32}$/i.test(raw)) hash = raw;
    if (!hash) continue;
    out.push({
      id: String(s.id || s.skinUuid || hash),
      hash,
      url: `${TEXTURE_BASE}${hash}`,
      name: String(s.name || ''),
      model: /slim|alex/i.test(String(s.model || s.type || '')) ? 'slim' : 'steve',
      time: Number(s.time || 0) || 0,
    });
  }
  return typeof limit === 'number' && limit > 0 ? out.slice(0, limit) : out;
}

async function listPopular(fetchJSON, opts = {}) {
  const limit = opts.limit || 24;
  const sort = opts.sort || 'latest';
  try {
    const json = await fetchJSON(`${MINESKIN_LIST}?limit=${limit}&sort=${encodeURIComponent(sort)}`, 2);
    return normalizeListing(json, limit);
  } catch { return []; }
}

async function listByUuid(uuid, fetchJSON) {
  const clean = String(uuid || '').replace(/[^0-9a-f]/gi, '').toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(clean)) return null;
  return {
    id: clean,
    hash: clean,
    url: `${CRAFATAR_SKIN}${clean}`,
    name: '',
    model: 'steve',
    time: 0,
  };
}

function isTextureUrl(url) {
  return /^https?:\/\/(textures\.minecraft\.net|crafatar\.com)\//i.test(String(url || ''));
}

function fileNameFor(skin) {
  const hash = String((skin && (skin.hash || skin.id)) || '').replace(/[^0-9a-f]/gi, '').toLowerCase();
  return /^[0-9a-f]{32,64}$/.test(hash) ? `skin-${hash.slice(0, 16)}.png` : `skin-${Date.now()}.png`;
}

module.exports = { listPopular, listByUuid, normalizeListing, isTextureUrl, fileNameFor, MINESKIN_LIST, TEXTURE_BASE, CRAFATAR_SKIN };
