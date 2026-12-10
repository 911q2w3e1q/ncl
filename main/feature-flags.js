
const FEATURES = [
  { id: 'game', label: '游戏', core: true },
  { id: 'download', label: '下载', core: true },
  { id: 'settings', label: '设置', core: true },
  { id: 'wiki', label: 'Wiki 整合', core: false },
  { id: 'online', label: '联机', core: false },
  { id: 'manage', label: '管理', core: false },
  { id: 'tools', label: '工具箱', core: false },
  { id: 'bgm', label: '背景音乐', core: false },
  { id: 'favorites', label: '版本收藏夹', core: false },
];

function defaults() {
  const o = {};
  for (const f of FEATURES) o[f.id] = true;
  return o;
}

function normalize(input) {
  const d = defaults();
  const o = input && typeof input === 'object' ? input : {};
  for (const f of FEATURES) {
    if (f.core) { d[f.id] = true; continue; }
    if (typeof o[f.id] === 'boolean') d[f.id] = o[f.id];
  }
  return d;
}

function set(flags, id, value) {
  const f = FEATURES.find((x) => x.id === id);
  if (!f) return { flags: normalize(flags), changed: false, error: '未知功能：' + id };
  if (f.core && value === false) {
    return { flags: normalize(flags), changed: false, error: `『${f.label}』是核心页面，不能隐藏` };
  }
  const next = normalize(flags);
  next[id] = value === true;
  return { flags: next, changed: true };
}

function visibleNav(flags) {
  const f = normalize(flags);
  return FEATURES.filter((x) => x.id !== 'bgm' && x.id !== 'favorites' && f[x.id]).map((x) => x.id);
}

function enabled(flags, id) {
  return normalize(flags)[id] !== false;
}

module.exports = { FEATURES, defaults, normalize, set, visibleNav, enabled };
