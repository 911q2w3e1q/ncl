
const AUDIO_EXT = ['.mp3', '.ogg', '.wav', '.m4a', '.flac', '.aac'];

function normalizeTracks(input) {
  const arr = Array.isArray(input) ? input : [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const p = typeof item === 'string' ? item : (item && item.path);
    if (!p || typeof p !== 'string') continue;
    const key = p.toLowerCase().replace(/\\/g, '/');
    if (seen.has(key)) continue;
    seen.add(key);
    const name = (item && item.name) || p.split(/[\\/]/).pop() || p;
    out.push({
      path: p,
      name: String(name),
      playable: AUDIO_EXT.includes(String(p).toLowerCase().slice(String(p).lastIndexOf('.'))),
    });
  }
  return out;
}

function shuffleWithSeed(list, seed) {
  const out = Array.isArray(list) ? list.slice() : [];
  let s = (Number(seed) || 0) >>> 0;
  const rnd = () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

function nextTrack(state, trackCount) {
  const n = Number(trackCount) || 0;
  const empty = { index: -1, order: [], pos: 0, seed: 0, lastIndex: -1 };
  if (n <= 0) return empty;
  const mode = (state && state.mode) || 'sequential';
  let order = Array.isArray(state && state.order) ? state.order.slice() : [];
  let pos = Number(state && state.pos) || 0;
  let seed = Number(state && state.seed) || 0;
  const lastIndex = Number(state && state.lastIndex);

  if (mode === 'single') {
    const idx = pos % n;
    return { index: idx, order, pos, seed, lastIndex: idx };
  }

  if (mode === 'shuffle') {
    if (order.length !== n) {
      seed = seed || (Date.now() & 0xffffffff);
      order = shuffleWithSeed(Array.from({ length: n }, (_, i) => i), seed);
      if (Number.isFinite(lastIndex) && lastIndex >= 0 && n > 1) {
        const at = order.indexOf(lastIndex);
        if (at >= 0) { order.splice(at, 1); order.push(lastIndex); }
      }
    }
    const index = order[pos % order.length];
    return { index, order, pos: (pos + 1) % order.length, seed, lastIndex: index };
  }

  const index = pos % n;
  return { index, order: [], pos: (pos + 1) % n, seed, lastIndex: index };
}

function reshuffle(state, trackCount) {
  const n = Number(trackCount) || 0;
  if (n <= 0) return { order: [], pos: 0, seed: 0, index: -1, lastIndex: -1 };
  const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  let order = shuffleWithSeed(Array.from({ length: n }, (_, i) => i), seed);
  const prev = Number(state && state.lastIndex);
  if (Number.isFinite(prev) && prev >= 0 && n > 1) {
    const at = order.indexOf(prev);
    if (at >= 0) { order.splice(at, 1); order.push(prev); }
  }
  return { order, pos: 0, seed, index: order[0], lastIndex: order[0] };
}

function fadeGain(elapsedMs, totalMs, fadeInMs, fadeOutMs) {
  const t = Math.max(0, Number(elapsedMs) || 0);
  const total = Math.max(1, Number(totalMs) || 1);
  const fi = Math.max(0, Number(fadeInMs) || 0);
  const fo = Math.max(0, Number(fadeOutMs) || 0);
  let g = 1;
  if (fi > 0 && t < fi) g = Math.min(g, t / fi);
  if (fo > 0 && t > total - fo) g = Math.min(g, Math.max(0, (total - t) / fo));
  return Math.max(0, Math.min(1, g));
}

function normalizeConfig(input) {
  const o = input && typeof input === 'object' ? input : {};
  const mode = ['sequential', 'shuffle', 'single'].includes(o.mode) ? o.mode : 'shuffle';
  const clamp = (v, lo, hi, def) => {
    const x = Number(v);
    return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : def;
  };
  return {
    enabled: o.enabled === true,
    mode,
    volume: clamp(o.volume, 0, 1, 0.25),
    fadeInMs: clamp(o.fadeInMs, 0, 5000, 1200),
    fadeOutMs: clamp(o.fadeOutMs, 0, 5000, 1200),
    playOnLaunch: o.playOnLaunch !== false,
    tracks: normalizeTracks(o.tracks),
  };
}

module.exports = {
  AUDIO_EXT,
  normalizeTracks,
  shuffleWithSeed,
  nextTrack,
  reshuffle,
  fadeGain,
  normalizeConfig,
};
