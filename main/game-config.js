'use strict';


const SCHEMA = {
  renderDistance: { group: 'video', type: 'int', label: '渲染距离', min: 2, max: 32, def: 12, unit: '区块' },
  simulationDistance: { group: 'video', type: 'int', label: '模拟距离', min: 5, max: 32, def: 12, unit: '区块' },
  graphicsMode: { group: 'video', type: 'enum', label: '画面模式', values: ['fast', 'fancy', 'balanced'], def: 'fancy' },
  fancyGraphics: { group: 'video', type: 'bool', label: '精细画面', def: true },
  ao: { group: 'video', type: 'enum', label: '环境光遮蔽', values: ['off', 'low', 'high'], def: 'high' },
  smoothLighting: { group: 'video', type: 'enum', label: '平滑光照', values: ['off', 'low', 'high'], def: 'high' },
  maxFps: { group: 'video', type: 'int', label: '帧率上限', min: 10, max: 360, def: 120, unit: 'FPS' },
  fullscreen: { group: 'video', type: 'bool', label: '全屏', def: false },
  vsync: { group: 'video', type: 'bool', label: '垂直同步', def: false },
  guiScale: { group: 'video', type: 'int', label: '界面缩放', min: 0, max: 4, def: 0 },
  brightness: { group: 'video', type: 'float', label: '亮度', min: 0, max: 1, def: 0.5 },
  fov: { group: 'video', type: 'int', label: '视野', min: 30, max: 110, def: 70, unit: '°' },
  viewBobbing: { group: 'video', type: 'bool', label: '视角摇晃', def: true },
  clouds: { group: 'video', type: 'bool', label: '云', def: true },
  weather: { group: 'video', type: 'bool', label: '天气', def: true },
  particles: { group: 'video', type: 'enum', label: '粒子效果', values: ['minimal', 'decreased', 'all'], def: 'all' },
  soundCategory_master: { group: 'audio', type: 'float', label: '主音量', min: 0, max: 1, def: 1 },
  soundCategory_music: { group: 'audio', type: 'float', label: '音乐', min: 0, max: 1, def: 1 },
  soundCategory_records: { group: 'audio', type: 'float', label: '唱片', min: 0, max: 1, def: 1 },
  soundCategory_weather: { group: 'audio', type: 'float', label: '天气', min: 0, max: 1, def: 1 },
  soundCategory_blocks: { group: 'audio', type: 'float', label: '方块', min: 0, max: 1, def: 1 },
  soundCategory_mobs: { group: 'audio', type: 'float', label: '生物', min: 0, max: 1, def: 1 },
  soundCategory_ambient: { group: 'audio', type: 'float', label: '环境', min: 0, max: 1, def: 1 },
  soundCategory_voice: { group: 'audio', type: 'float', label: '语音', min: 0, max: 1, def: 1 },
  mouseSensitivity: { group: 'control', type: 'float', label: '鼠标灵敏度', min: 0, max: 1, def: 0.5 },
  invertYMouse: { group: 'control', type: 'bool', label: '反转 Y 轴', def: false },
  rawInput: { group: 'control', type: 'bool', label: '原始输入', def: false },
  toggleCrouch: { group: 'control', type: 'bool', label: '切换潜行', def: false },
  toggleSprint: { group: 'control', type: 'bool', label: '切换疾跑', def: false },
  difficulty: { group: 'gameplay', type: 'enum', label: '难度', values: ['peaceful', 'easy', 'normal', 'hard'], def: 'normal' },
  overrideWidth: { group: 'gameplay', type: 'int', label: '窗口宽度', min: 0, max: 3840, def: 0 },
  overrideHeight: { group: 'gameplay', type: 'int', label: '窗口高度', min: 0, max: 2160, def: 0 },
  resourcePacks: { group: 'gameplay', type: 'list', label: '资源包', def: '[]' },
  lang: { group: 'gameplay', type: 'enum', label: '语言', values: ['zh_cn', 'en_us', 'zh_tw', 'ja_jp'], def: 'zh_cn' },
};

const GROUPS = {
  video: '视频', audio: '音频', control: '控制', gameplay: '游戏',
};

const DISK_ALIAS = {
  brightness: 'gamma',
  clouds: 'renderClouds',
};

const UI_ALIAS = {
  gamma: 'brightness',
  renderClouds: 'clouds',
};

const ENUM_CODES = {
  graphicsMode: { fast: 0, fancy: 1, balanced: 2 },
  ao: { off: 0, low: 1, high: 2 },
  smoothLighting: { off: 0, low: 1, high: 2 },
  particles: { all: 0, decreased: 1, minimal: 2 },
  difficulty: { peaceful: 0, easy: 1, normal: 2, hard: 3 },
};

const ENUM_NAMES = {};
for (const id of Object.keys(ENUM_CODES)) {
  ENUM_NAMES[id] = {};
  for (const name of Object.keys(ENUM_CODES[id])) ENUM_NAMES[id][ENUM_CODES[id][name]] = name;
}

function fmtFloat(n) {
  const v = Math.round(n * 10000) / 10000;
  const s = String(v);
  return s.indexOf('.') >= 0 ? s : s + '.0';
}

function profileOf(text) {
  const raw = String(text || '');
  const m = /\bversion\s*:\s*(\d+)/.exec(raw);
  const version = m ? parseInt(m[1], 10) : null;
  const legacy = (version != null && version < 2504) || /\bfancyGraphics\s*:/.test(raw);
  return { version, legacy };
}

function coerce(def, raw) {
  if (!def) return raw;
  if (def.type === 'bool') return raw === true || raw === 'true' || raw === '1' || raw === 1;
  if (def.type === 'int') {
    const n = parseInt(String(raw), 10);
    if (!Number.isFinite(n)) return def.def;
    if (def.min != null && n < def.min) return def.min;
    if (def.max != null && n > def.max) return def.max;
    return n;
  }
  if (def.type === 'float') {
    const n = parseFloat(String(raw));
    if (!Number.isFinite(n)) return def.def;
    if (def.min != null && n < def.min) return def.min;
    if (def.max != null && n > def.max) return def.max;
    return Math.round(n * 1000) / 1000;
  }
  if (def.type === 'enum') return def.values.indexOf(String(raw)) >= 0 ? String(raw) : def.def;
  return String(raw);
}

function diskKeyOf(id) {
  return DISK_ALIAS[id] || id;
}

function uiIdOf(key) {
  if (UI_ALIAS[key]) return UI_ALIAS[key];
  return SCHEMA[key] ? key : '';
}

function decode(id, raw, profile) {
  const def = SCHEMA[id];
  if (!def) return null;
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  if (ENUM_CODES[id]) {
    const names = ENUM_NAMES[id];
    if (!profile.legacy) {
      const n = parseInt(s, 10);
      if (Number.isFinite(n) && names[n] != null) return names[n];
    }
    if (def.values.indexOf(s) >= 0) return s;
    const lower = s.toLowerCase();
    if (lower === 'true' || lower === 'false') {
      if (id === 'ao' || id === 'smoothLighting') return lower === 'true' ? 'high' : 'off';
      if (id === 'graphicsMode') return lower === 'true' ? 'fancy' : 'fast';
    }
    return null;
  }
  if (id === 'fov') {
    const n = parseFloat(s);
    if (!Number.isFinite(n)) return null;
    if (n > 1 && n <= 110) return coerce(def, n);
    const deg = Math.round((40 * n + 70) * 1000) / 1000;
    if (deg < 30 || deg > 110) return null;
    return coerce(def, deg);
  }
  if (id === 'clouds') {
    const lower = s.toLowerCase();
    if (lower === 'true' || lower === 'false') return lower === 'true';
    if (lower === 'fast') return true;
    return null;
  }
  return coerce(def, s);
}

function encode(id, value, profile) {
  const def = SCHEMA[id];
  if (!def) return String(value);
  if (ENUM_CODES[id]) {
    const code = ENUM_CODES[id][String(value)];
    if (code == null) return String(coerce(def, value));
    if (!profile.legacy) return String(code);
    if (id === 'graphicsMode') return value === 'fast' ? 'false' : 'true';
    return value === 'off' ? 'false' : 'true';
  }
  if (id === 'fov') return fmtFloat((coerce(def, value) - 70) / 40);
  if (id === 'clouds') return coerce(def, value) ? 'true' : 'false';
  return String(coerce(def, value));
}

function normalizeUi(id, raw, profile) {
  const def = SCHEMA[id];
  if (!def) return raw;
  if (def.type === 'enum' && ENUM_NAMES[id]) {
    const s = String(raw == null ? '' : raw).trim();
    const n = parseInt(s, 10);
    if (Number.isFinite(n) && ENUM_NAMES[id][n] != null) return ENUM_NAMES[id][n];
  }
  return coerce(def, raw);
}

function parse(text) {
  const raw = String(text || '');
  const profile = profileOf(raw);
  const map = Object.create(null);
  const rawValues = Object.create(null);
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.charAt(0) === '#') continue;
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    if (!key) continue;
    map[key] = line.slice(i + 1).trim();
    rawValues[key] = line.slice(i + 1);
  }
  const known = Object.create(null);
  const unknown = Object.create(null);
  for (const key of Object.keys(map)) {
    const id = uiIdOf(key);
    if (!id || !SCHEMA[id]) { unknown[key] = map[key]; continue; }
    const val = decode(id, map[key], profile);
    if (val != null) known[id] = coerce(SCHEMA[id], val);
  }
  return { map, rawValues, known, unknown, profile };
}

function view(text) {
  const parsed = parse(text);
  const groups = [];
  for (const gid of Object.keys(GROUPS)) {
    const items = [];
    for (const key of Object.keys(SCHEMA)) {
      const def = SCHEMA[key];
      if (def.group !== gid) continue;
      items.push({
        id: key, label: def.label, type: def.type,
        value: parsed.known[key] != null ? parsed.known[key] : def.def,
        min: def.min, max: def.max, unit: def.unit, values: def.values,
      });
    }
    groups.push({ id: gid, label: GROUPS[gid], items });
  }
  return { groups, unknownCount: Object.keys(parsed.unknown).length, rawKeys: Object.keys(parsed.map).length };
}

function apply(text, changes) {
  const raw = String(text || '');
  const parsed = parse(raw);
  const profile = parsed.profile;
  const out = [];
  const handled = new Set();
  for (const line of raw.split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (!line || line.charAt(0) === '#' || i < 0) { out.push(line); continue; }
    const key = line.slice(0, i).trim();
    const id = uiIdOf(key);
    const uiKey = id || key;
    if (handled.has(uiKey)) continue;
    handled.add(uiKey);
    let val = parsed.rawValues[key];
    if (id && changes && Object.prototype.hasOwnProperty.call(changes, id)) {
      const want = normalizeUi(id, changes[id], profile);
      const have = decode(id, parsed.map[key], profile);
      if (have == null || String(have) !== String(want)) val = encode(id, want, profile);
    }
    out.push(`${key}:${val}`);
  }
  if (changes) {
    for (const id of Object.keys(changes)) {
      if (!SCHEMA[id] || handled.has(id)) continue;
      const want = normalizeUi(id, changes[id], profile);
      if (String(want) === String(SCHEMA[id].def)) continue;
      out.push(`${diskKeyOf(id)}:${encode(id, want, profile)}`);
      handled.add(id);
    }
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.join('\n') + '\n';
}

function diff(text, changes) {
  const parsed = parse(text);
  const rows = [];
  if (!changes) return rows;
  for (const id of Object.keys(changes)) {
    if (!SCHEMA[id]) continue;
    const want = normalizeUi(id, changes[id], parsed.profile);
    const before = parsed.known[id] != null ? parsed.known[id] : SCHEMA[id].def;
    if (String(before) !== String(want)) {
      rows.push({ id, label: SCHEMA[id].label, before: String(before), after: String(want) });
    }
  }
  return rows;
}

function preset(name, currentText) {
  const parsed = parse(currentText);
  const presets = {
    performance: {
      renderDistance: 8, simulationDistance: 8, graphicsMode: 'fast',
      ao: 'off', smoothLighting: 'low', particles: 'decreased',
      clouds: false, maxFps: 120, viewBobbing: false,
    },
    balanced: {
      renderDistance: 12, simulationDistance: 12, graphicsMode: 'fancy',
      ao: 'high', smoothLighting: 'high', particles: 'all',
      clouds: true, maxFps: 120, viewBobbing: true,
    },
    quality: {
      renderDistance: 24, simulationDistance: 16, graphicsMode: 'fancy',
      ao: 'high', smoothLighting: 'high', particles: 'all',
      clouds: true, maxFps: 60, viewBobbing: true,
    },
  };
  const p = presets[name];
  if (!p) return { ok: false, error: '未知方案', available: Object.keys(presets) };
  return { ok: true, changes: p, diff: diff(currentText, p), applied: apply(currentText, p) };
}

module.exports = { SCHEMA, GROUPS, coerce, parse, view, apply, diff, preset, profileOf, encode, decode };
