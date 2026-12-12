'use strict';

const LOADER_ALIASES = {
  fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt',
  optifine: 'OptiFine', legacyfabric: 'Legacy Fabric', cleanroom: 'Cleanroom', liteloader: 'LiteLoader',
};

function loaderCompat(mcVersion, loader) {
  const v = String(mcVersion || '');
  const m = v.match(/^(\d+)\.(\d+)/);
  const major = m ? Number(m[1]) : 0;
  const minor = m ? Number(m[2]) : 0;
  const id = String(loader || '').toLowerCase();
  if (!LOADER_ALIASES[id]) return { ok: false, error: '未知加载器' };
  let ok = true;
  let note = '兼容';
  if (id === 'neoforge' && !(major > 1 || (major === 1 && minor >= 20))) { ok = false; note = 'NeoForge 需 MC 1.20.1+'; }
  if (id === 'liteloader' && !(major === 1 && minor <= 12)) { ok = false; note = 'LiteLoader 仅支持 1.12 及以下'; }
  if (id === 'legacyfabric' && !(major === 1 && minor <= 12)) { ok = false; note = 'Legacy Fabric 面向 1.12 及以下'; }
  if (id === 'optifine' && !/^\d+\.\d+/.test(v)) { ok = false; note = '版本号无法识别'; }
  return { ok, loader: LOADER_ALIASES[id], mcVersion: v, note };
}

function serverCoreInfo(core) {
  const c = String(core || '').toLowerCase();
  const map = {
    paper: { name: 'Paper', java: 17, note: '高性能 Bukkit 分支，插件生态最广' },
    purpur: { name: 'Purpur', java: 17, note: 'Paper 分支，更多可配置项' },
    spigot: { name: 'Spigot', java: 8, note: '经典 Bukkit 服务端' },
    bukkit: { name: 'Bukkit', java: 8, note: '经典插件 API' },
    fabric: { name: 'Fabric Server', java: 17, note: '轻量模组服务端' },
    forge: { name: 'Forge Server', java: 17, note: '主流模组服务端' },
    neoforge: { name: 'NeoForge Server', java: 21, note: 'Forge 分支，1.20.2+' },
    vanilla: { name: 'Vanilla', java: 17, note: '官方原版服务端' },
  };
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  const key = keys.find((k) => c.includes(k)) || 'vanilla';
  return { ok: true, key, ...map[key] };
}

function versionMeta(mcVersion) {
  const v = String(mcVersion || '').trim();
  const snap = /^\d{2}w\d{2}[a-z]?$/i.test(v);
  const m = v.match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!m && !snap) return { ok: false, error: '版本号格式无法识别' };
  const major = m ? Number(m[1]) : 0;
  const minor = m ? Number(m[2]) : 0;
  const patch = m && m[3] ? Number(m[3]) : 0;
  const isOld = !snap && major === 1 && minor <= 7;
  const isSnapshot = snap || /snapshot|pre|rc|w\d/i.test(v);
  let java = 8;
  if (major === 1 && minor === 17) java = 16;
  else if (major > 1 || (major === 1 && minor >= 21) || (major === 1 && minor === 20 && patch >= 5)) java = 21;
  else if (major === 1 && minor >= 18) java = 17;
  return {
    ok: true,
    version: v,
    type: isSnapshot ? 'snapshot' : isOld ? 'old' : 'release',
    javaMajor: java,
    generation: isOld ? '旧世代' : major >= 1 && minor >= 13 ? '现代' : '过渡期',
  };
}

function flightChecklist(ctx) {
  const c = ctx || {};
  const items = [];
  if (!c.javaPath) items.push({ ok: false, label: '未指定 Java 路径', hint: '到 Java 诊断页自动检测' });
  else items.push({ ok: true, label: 'Java 已配置' });
  const mem = Number(c.memory) || 0;
  if (mem < 2048) items.push({ ok: false, label: '内存分配偏低（<2GB）', hint: '建议分配 2GB 以上' });
  else items.push({ ok: true, label: `内存分配 ${mem} MB` });
  if (!c.versionId) items.push({ ok: false, label: '未选择游戏版本', hint: '先在游戏页选择版本' });
  else items.push({ ok: true, label: '已选择游戏版本' });
  if (!c.account) items.push({ ok: false, label: '未选择账户', hint: '离线登录即可游玩' });
  else items.push({ ok: true, label: '账户已就绪' });
  const passed = items.filter((x) => x.ok).length;
  return { ok: true, items, passed, total: items.length, ready: passed === items.length };
}

function shortcutList() {
  return [
    { keys: 'Ctrl + L', action: '快速启动游戏' },
    { keys: 'Ctrl + K', action: '打开工具百宝箱' },
    { keys: 'Ctrl + ,', action: '打开设置' },
    { keys: 'Ctrl + R', action: '刷新当前页面' },
    { keys: 'Esc', action: '关闭弹窗/面板' },
    { keys: 'F11', action: '全屏切换' },
  ];
}

function mirrorScore(samples) {
  const list = Array.isArray(samples) ? samples : [];
  if (!list.length) return { ok: false, error: '没有测速样本' };
  const scored = list.map((s) => {
    const delay = Math.max(0, Number(s.delay) || 0);
    const success = Number(s.success) || 0;
    const total = Math.max(1, Number(s.total) || 0);
    const rate = Math.min(1, success / total);
    const score = Math.round((100 - Math.min(100, delay / 10)) * 0.5 + rate * 50);
    return { name: String(s.name || '未命名'), score, rate: Math.round(rate * 100) };
  });
  scored.sort((a, b) => b.score - a.score);
  return { ok: true, ranked: scored, best: scored[0] };
}

function downloadPlan(size, speed, concurrency) {
  const bytes = Math.max(0, Number(size) || 0);
  const spd = Math.max(1, Number(speed) || 1048576);
  const conc = Math.min(32, Math.max(1, Number(concurrency) || 4));
  const seconds = Math.ceil(bytes / spd);
  const chunkBytes = Math.ceil(bytes / conc);
  return {
    ok: true,
    seconds,
    chunkBytes,
    chunks: conc,
    human: seconds >= 60 ? `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒` : `${seconds} 秒`,
  };
}

function retryBackoff(attempt) {
  const a = Math.max(0, Math.floor(Number(attempt) || 0));
  const base = Math.min(30000, 500 * Math.pow(2, a));
  const jitter = Math.floor(Math.random() * 250);
  return { ok: true, attempt: a, delayMs: base + jitter, maxReached: base >= 30000 };
}

function resourceKind(name) {
  const n = String(name || '').toLowerCase();
  if (/\.mcworld$|\.zip$/.test(n) && /world|map|存档/.test(n)) return 'world';
  if (/shader/.test(n)) return 'shader';
  if (/resource|texture|材质/.test(n)) return 'resourcepack';
  if (/data|datapack|数据包/.test(n)) return 'datapack';
  if (/mrpack$/.test(n) || /manifest\.json$/.test(n)) return 'modpack';
  if (/\.jar$/.test(n)) return 'mod';
  return 'unknown';
}

const RESOURCE_LABELS = {
  mod: '模组', shader: '光影', resourcepack: '材质包', datapack: '数据包',
  modpack: '整合包', world: '世界地图', unknown: '其他',
};

function resourceFilter(list, kind, mcVersion, loader) {
  const arr = Array.isArray(list) ? list : [];
  const k = String(kind || 'all').toLowerCase();
  const out = arr.filter((r) => {
    const rk = r && r.kind ? String(r.kind).toLowerCase() : resourceKind(r && r.name);
    if (k !== 'all' && rk !== k) return false;
    if (mcVersion && r && r.mcVersion && r.mcVersion !== mcVersion) return false;
    if (loader && r && r.loaders && Array.isArray(r.loaders) && r.loaders.length && !r.loaders.map((x) => String(x).toLowerCase()).includes(String(loader).toLowerCase())) return false;
    return true;
  });
  return { ok: true, count: out.length, items: out };
}

function packSummary(pack) {
  const p = pack || {};
  const files = Array.isArray(p.files) ? p.files : [];
  const kinds = {};
  for (const f of files) {
    const k = resourceKind(f && (f.name || f.path));
    kinds[k] = (kinds[k] || 0) + 1;
  }
  return {
    ok: true,
    name: String(p.name || '未命名整合包'),
    mcVersion: String(p.mcVersion || ''),
    loader: String(p.loader || ''),
    totalFiles: files.length,
    byKind: Object.keys(kinds).map((k) => ({ kind: k, label: RESOURCE_LABELS[k] || k, count: kinds[k] })),
  };
}

const BOOST_TOOLS = [
  { key: 'compat', name: '加载器兼容查询', desc: '判断加载器与 MC 版本是否兼容', dim: 'game' },
  { key: 'server', name: '服务端核心速查', desc: 'Paper/Purpur/Forge 等核心的 Java 需求', dim: 'game' },
  { key: 'vmeta', name: '版本元数据', desc: '判断快照/正式/旧版及所需 Java', dim: 'game' },
  { key: 'preflight', name: '启动前体检', desc: '生成四项启动就绪清单', dim: 'exp' },
  { key: 'shortcut', name: '快捷键一览', desc: '列出启动器常用快捷键', dim: 'exp' },
  { key: 'mirror', name: '镜像源评分', desc: '按延迟与成功率给下载源排序', dim: 'dl' },
  { key: 'dlplan', name: '下载耗时估算', desc: '按大小/速度/并发估算分片与耗时', dim: 'dl' },
  { key: 'backoff', name: '重试退避计算', desc: '计算指数退避与抖动的等待时间', dim: 'dl' },
  { key: 'rkind', name: '资源类型识别', desc: '按文件名识别光影/材质/数据包等', dim: 'res' },
  { key: 'rfilter', name: '资源筛选', desc: '按类型/版本/加载器筛选资源', dim: 'res' },
  { key: 'psummary', name: '整合包内容统计', desc: '汇总整合包内各类文件数量', dim: 'res' },
];

module.exports = {
  LOADER_ALIASES,
  RESOURCE_LABELS,
  BOOST_TOOLS,
  loaderCompat,
  serverCoreInfo,
  versionMeta,
  flightChecklist,
  shortcutList,
  mirrorScore,
  downloadPlan,
  retryBackoff,
  resourceKind,
  resourceFilter,
  packSummary,
};
