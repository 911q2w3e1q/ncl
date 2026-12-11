'use strict';

const DEFAULT_SKINS = {
  steve: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABZElEQVR42u2aIU/DQBSAXwluBrvwD3Akk0vqFhh+CZwZCQ6BwzDHMCjwKJIGNkUIGwmuDjFNwg8g0wgECnSX5S7Nu0t36/fJa9+Jr++9W9eXiIN0Z/vPdv24s2uN79+8JLLCbEjNQQACEIAABNSZxHXOhyb/+ErIgArZdN1wfphar18/5HGXwOTyKGgJuARFUQLdQSbdQeZcW9tTwLRHMh2awtp0aMS0R+vfA0REzN6ziIhkr+/F9X137PfPb/wCREQu7t6Wrl2ddOJugosLrdattSnOZmf2pjUe65pqr6fb3xXP7wAEIKD4LpA+qmo2P11wOJ/bA5pN3f2eewrvAt53LPvEtE+YHrBqGeCZyeeTKv6ADEAAAhCAAMsp0GjcK7fokwEAAAAAAAAAADHhfUAp+HxBye//LvhTFAH0AB3e5wvKouwJlAACak7l8wGhv/+TAQhAAAIQEPIU0M8XbJEBVfIPFuxN42uw7TQAAAAASUVORK5CYII=',
  alex: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABdklEQVR42u2asUvDQBSHfxEnJwfp4OwkUkK3FioODlYcipMU1zpY+i+IiH+AUCsOjpLJwUGkg5ODBQeHDp06d+gg4uCqcxTuDJeQJvm+8eVy0C/v3l2T58nC/XH52zhgZcN4uXkWeJpjFlRwEIAABCAAAUXGs+7zCdO8GnlkQIos2gaU1jeN12fj52wLsP3AvAv61xKodnqqdnrWWG53gUa7rmG/G4oN+1012vX81wBJOvF9SdJl8BiOt3at906mn9kXIEkvTw+qlP7Gatt72T4H/A7sVNaM54LB28S4b5eDQ6dzxah16zS/7X7OAQhAQLgGHGz5Tmt2fBR+J/g1/TCOX1pddhofd03hv0DcE0Z9Yq5PmBowbxkQN9fvbhlSIwMQgAAEIMCwC5zf3DlNsP96SgYAAAAAAAAAAGSJ2Hv0ku4viPr93wYvRRFADXAj7v6CqLjWBJYAAgpO6v0BSX//JwMQgAAEICDJXcC1v2A2uCAD0uQHY2JUv33ceb8AAAAASUVORK5CYII=',
};

const DIST_AUTHOR_INFO = null; 

function applyDistAuthorInfo() {
  const injected = (typeof window !== 'undefined' && window.__DIST_AUTHOR_TEST__) ? window.__DIST_AUTHOR_TEST__ : null;
  const a = injected || ((typeof DIST_AUTHOR_INFO !== 'undefined' && DIST_AUTHOR_INFO) ? DIST_AUTHOR_INFO : null);
  const title = $('dist-author-title');
  const card = $('dist-author-card');
  if (!a) { if (title) title.hidden = true; if (card) card.hidden = true; return; }
  if (title) title.hidden = false;
  if (card) card.hidden = false;
  const put = (id, val) => { const el = $(id); if (el) el.textContent = val || '—'; };
  put('dist-author-name', a.author);
  put('dist-author-bili', a.bili);
  put('dist-author-qq', a.qq);
  put('dist-author-group', a.group);
}

const mockState = {
  gameRoot: '/预览模式',
  launcherVersion: '1.0.13',
  sysMemoryMB: 16384,
  accountSecurity: { encryptTokens: false },
  instances: { current: 'inst-default', list: [{ id: 'inst-default', name: '默认实例', gameRoot: '/预览模式', versionId: null }] },
  accounts: [{ id: 'mock-1', type: 'offline', name: 'Steve', uuid: '8f14e45f-ceea-467a-9f0c-8b8b0b0a1b2c', skinUrl: null, capeUrl: null, model: null, uuidMode: 'auto', note: '', group: '', locked: false, hidden: false, allowedVersions: [], accessLog: [], autoRelogin: true }],
  selectedAccount: { id: 'mock-1', type: 'offline', name: 'Steve', uuid: '8f14e45f-ceea-467a-9f0c-8b8b0b0a1b2c', skinUrl: null, capeUrl: null, model: null, uuidMode: 'auto', note: '', group: '', locked: false, hidden: false, allowedVersions: [], accessLog: [], autoRelogin: true },
  settings: {
    selectedVersionId: '1.20.1',
    global: { memory: 4096, javaPath: '', width: 854, height: 480, fullscreen: false, jvmArgs: '', isolation: true, serverAddress: '', mirror: false, accent: 'pink', background: '', backgroundName: '', gameRoot: '/预览模式/.minecraft', gameRootPrev: '/预览模式/旧目录', ai: { enabled: true, baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-mock-key', model: 'gpt-4o-mini', autoAnalyze: true } },
    perVersion: {},
    versionDisplayNames: {},
  },
  installed: [
    { id: '1.20.1', type: 'release', time: '2023-06-12', fabric: false, loader: null, mc: '1.20.1' },
    { id: '1.16.5', type: 'release', time: '2021-01-15', fabric: false, loader: null, mc: '1.16.5' },
    { id: 'fabric-loader-0.16.9-1.20.1', type: 'release', time: '2024-06-01', fabric: true, loader: 'fabric', mc: '1.20.1' },
  ],
  running: false,
};
const mockManifest = {
  latest: { release: '26.3', snapshot: '26.4-snapshot-5' },
  versions: [
    { id: '26.3', type: 'release', releaseTime: '2026-09-15', installed: true },
    { id: '26.2', type: 'release', releaseTime: '2026-06-16' },
    { id: '26.1.2', type: 'release', releaseTime: '2026-04-09' },
    { id: '26.4-snapshot-5', type: 'snapshot', releaseTime: '2026-10-20' },
    { id: '1.21.4', type: 'release', releaseTime: '2024-12-03' },
    { id: '1.21.1', type: 'release', releaseTime: '2024-08-08' },
    { id: '1.20.1', type: 'release', releaseTime: '2023-06-12', installed: true },
    { id: '1.16.5', type: 'release', releaseTime: '2021-01-15', installed: true },
    { id: '1.12.2', type: 'release', releaseTime: '2017-09-18' },
    { id: '1.7.10', type: 'release', releaseTime: '2014-05-14' },
    { id: '1.21.4-rc3', type: 'old_beta', releaseTime: '2024-11-28' },
    { id: 'b1.7.3', type: 'old_alpha', releaseTime: '2011-03-08' },
    { id: 'fabric-loader-0.16.9-1.20.1', type: 'release', releaseTime: '2024-06-01', installed: true },
  ],
};
const mockListeners = {};

const mockDLItems = [
  { id: 'sodium', title: 'Sodium', summary: '现代渲染引擎，大幅提升游戏帧数与兼容性', author: 'jellysquid3', downloads: 128000000, tags: ['fabric', '优化'], versions: ['1.21.4', '1.21.1'], icon: '' },
  { id: 'iris', title: 'Iris & Sodium 光影', summary: '兼容 OptiFine 光影包的 Fabric 光影模组', author: 'IMS212', downloads: 46000000, tags: ['fabric', '光影'], versions: ['1.21.4', '1.20.1'], icon: '' },
  { id: 'create', title: 'Create 机械动力', summary: '添加大量机械结构与自动化装置的科技模组', author: 'simibubi', downloads: 92000000, tags: ['forge', '科技'], versions: ['1.20.1', '1.19.2'], icon: '' },
  { id: 'jei', title: 'JEI 物品管理器', summary: '查看物品合成表与用途的物品管理工具', author: 'mezz', downloads: 210000000, tags: ['forge', 'fabric', '工具'], versions: ['1.21.4', '1.16.5'], icon: '' },
  { id: 'fabric-api', title: 'Fabric API', summary: 'Fabric 模组的基础依赖库，大多数 Fabric 模组都需要', author: 'FabricMC', downloads: 180000000, tags: ['fabric', '库'], versions: ['1.21.4', '1.20.1'], icon: '' },
  { id: 'lithium', title: 'Lithium 服务端优化', summary: '不改变游戏逻辑的服务器性能优化模组', author: 'jellysquid3', downloads: 38000000, tags: ['fabric', '服务端'], versions: ['1.21.4', '1.20.4'], icon: '' },
  { id: 'terralith', title: 'Terralith 世界生成', summary: '重写世界生成，新增 100 余种生物群系与结构', author: 'Starmute', downloads: 24000000, tags: ['fabric', '世界生成'], versions: ['1.21.4', '1.20.1'], icon: '' },
  { id: 'supplementaries', title: 'Supplementaries 装饰', summary: '为原版增添大量实用小物件与装饰方块', author: 'MehVahdJukaar', downloads: 31000000, tags: ['forge', 'fabric', '装饰'], versions: ['1.20.1', '1.19.2'], icon: '' },
];
const mockDLDetail = (id, source) => {
  const base = mockDLItems.find((m) => m.id === id) || mockDLItems[0];
  const mkVersions = (v, date, gvs) => ({ id: `${id}-${v}`, number: v, name: v, date, gameVersions: gvs, loaders: base.tags.includes('fabric') ? ['fabric'] : ['forge'], url: 'https://example.invalid/mock.jar', fileName: `${id}-${v}.jar`, sha1: '', size: 2345678 });
  const versions = [mkVersions('2.1.0', '2025-03-18', ['1.21.4', '1.21.1']), mkVersions('2.0.9', '2025-01-22', ['1.21.4', '1.21.1']), mkVersions('1.9.4', '2024-06-10', ['1.20.1', '1.19.2']), mkVersions('0.8.2', '2023-02-14', ['1.18.2', '1.16.5'])];
  const sorted = [...versions].sort((a, b) => a.date.localeCompare(b.date));
  const advisory = {
    ok: true, level: id === 'create' ? 'warn' : 'ok',
    title: id === 'create' ? '缺少 2 个必需前置' : '前置依赖已满足',
    items: id === 'create'
      ? [{ name: 'Flywheel', kind: 'required', satisfied: false }, { name: 'Forge', kind: 'required', satisfied: true }, { name: 'JEI', kind: 'optional', satisfied: true }]
      : [{ name: 'Fabric API', kind: 'required', satisfied: true }],
    missing: id === 'create' ? [{ name: 'Flywheel' }] : [], incompatible: [],
    counts: id === 'create' ? { required: 2, optional: 1, missing: 1 } : { required: 1, optional: 0, missing: 0 },
    needsConfirm: id === 'create',
    notice: id === 'create'
      ? '「Create 机械动力」还需要 2 个必需前置：Flywheel、Forge。\n缺少前置会在启动加载阶段直接崩溃，安装前请先确认已装齐。'
      : '前置依赖已满足，可以放心安装。',
  };
  return {
    id: base.id, source: source || 'modrinth', title: base.title, summary: base.summary,
    icon: base.icon, author: base.author, downloads: base.downloads, tags: base.tags,
    url: 'https://modrinth.com/mod/' + base.id,
    gameVersions: ['1.21.4', '1.21.1', '1.20.1', '1.19.2', '1.18.2', '1.16.5'], loaders: base.tags.includes('fabric') ? ['fabric'] : ['forge'],
    versions, latest: sorted[sorted.length - 1], oldest: sorted[0], advisory,
  };
};

const mockExtraItems = {
  ftb: [
    { id: '8', title: 'FTB Sky Odyssey', summary: 'A casual Sky Block adventure pack.', author: 'FTB Team', downloads: 1240000, tags: ['1.12.2', 'Tech'], versions: ['1.4.0'], icon: '', url: 'https://www.feed-the-beast.com/modpacks/8' },
    { id: '19', title: 'FTB Revelation', summary: 'A general purpose expert-style modpack.', author: 'FTB Team', downloads: 980000, tags: ['1.12.2', 'Expert'], versions: ['3.5.0'], icon: '', url: 'https://www.feed-the-beast.com/modpacks/19' },
  ],
  polymart: [
    { id: '9422', title: 'Syncmoney', summary: 'Cross-server economy synchronization plugin', author: 'Noie-Lin', downloads: 868, tags: ['1.21'], versions: [], icon: '', url: 'https://polymart.org/resource/9422' },
    { id: '1024', title: 'Better Structures', summary: 'Custom structure generation pack', author: 'Polymart', downloads: 4210, tags: ['1.20.1'], versions: [], icon: '', url: 'https://polymart.org/resource/1024' },
  ],
};
const mockExtraDetail = (source, id) => {
  const it = (mockExtraItems[source] || []).find((x) => x.id === String(id)) || (mockExtraItems[source] || [])[0] || {};
  return {
    ...it, source, webOnly: true, installable: false,
    versions: [], latest: null, oldest: null, gameVersions: it.tags || [], loaders: [],
    webHint: source === 'ftb'
      ? '请在官网下载整合包文件，再用下载页「导入本地文件」装入；本目录不提供免鉴权直链。'
      : '这是第三方资源目录：请在站点获取文件后，用下载页「导入本地文件」装入；免费资源可直接下载，付费资源需先购买。',
  };
};
const MOCK_CRASH_LOG = [
  '---- Minecraft Crash Report ----',
  'Time: 2026-11-07 19:40:00',
  'Description: Ticking entity',
  'java.lang.NullPointerException: Cannot invoke "net.minecraft.entity.Entity.getName()" because "entity" is null',
  '\tat me.jellysquid.mods.sodium.client.render.SodiumWorldRenderer.renderEntities(SodiumWorldRenderer.java:142)',
  '\tat net.minecraft.client.renderer.LevelRenderer.renderLevel(LevelRenderer.java:1180)',
  '\tat java.base/java.lang.Thread.run(Thread.java:833)',
  'Caused by: java.lang.NoClassDefFoundError: mezz/jei/api/runtime/IJeiRuntime',
  '\tat com.example.mymod.integration.JeiHook.onTick(JeiHook.java:33)',
  '[19:40:01] [main/ERROR] Failed to load mod \'sodium\'',
  'Memory: 1200 MB / 4096 MB up to 4096 MB',
  'Java Version: 17.0.8', 'Minecraft Version: 1.20.1',
  'Operating System: Windows 11 (amd64)', 'OpenGL: NVIDIA GeForce RTX 3060',
].join('\n');

function crashParsePreview(log) {
  const lines = String(log || '').split(/\r?\n/);
  const exRe = /^\s*(?:[\w$.]+\.)?([\w$]*(?:Exception|Error|Throwable))(?:\s*:\s*(.*))?\s*$/;
  let primary = null; const chain = [];
  for (const l of lines) {
    const cb = /^\s*Caused by:\s*(?:[\w$.]+\.)?([\w$]*(?:Exception|Error|Throwable))(?:\s*:\s*(.*))?\s*$/.exec(l);
    if (cb) { chain.push({ type: cb[1], message: (cb[2] || '').trim(), via: 'causedBy' }); continue; }
    const m = exRe.exec(l);
    if (m && !primary) primary = { type: m[1], message: (m[2] || '').trim(), raw: l.trim() };
  }
  const frameRe = /^\s*at\s+([\w$./]+)\.([\w$<>]+)\(([^)]*)\)\s*$/;
  const frames = [];
  for (const l of lines) {
    const m = frameRe.exec(l);
    if (!m) continue;
    const cls = m[1].replace(/\//g, '.').replace(/^[^/]*\//, '');
    if (/^(java|javax|jdk|sun|com\.sun|reflect)/.test(cls)) continue;
    frames.push({ raw: l.trim(), cls, method: m[2], file: m[3], isMc: /^(net\.minecraft|com\.mojang)/.test(cls), isMod: !/^(net\.minecraft|net\.minecraftforge|net\.fabricmc|com\.mojang|cpw\.mods|org\.spongepowered)/.test(cls) });
    if (frames.length >= 24) break;
  }
  const strong = [primary && primary.raw, ...chain.map((c) => `${c.type} ${c.message}`)].filter(Boolean).join('\n');
  const HINTS = [
    [/optifine/i, 'OptiFine'], [/jellysquid|sodium/i, 'Sodium'], [/irisshaders|oculus|iris\b/i, 'Iris / Oculus'],
    [/mezz\.jei|\bjei\b/i, 'JEI'], [/fabric\.api|fabricapi/i, 'Fabric API'],
    [/embeddium|rubidium|magnesium/i, '渲染优化类模组'], [/twilightforest|galacticraft/i, '大型冒险类模组'],
  ];
  const found = new Map();
  const add = (name, reason) => { const k = name.toLowerCase(); if (!found.has(k)) found.set(k, { name, reason, hits: 1 }); else found.get(k).hits++; };
  for (const re of [/(?:Failed to load mod|Missing mod|Required mod|Mod)\s*['"]([\w.\-]+)['"]/gi, /mod\s*['"]?([\w.\-]+)['"]?\s+requires/gi, /(?:requires|required by)\s*:?\s*(?:mod\s*)?['"]?([\w.\-]+)['"]?/gi]) {
    let m; while ((m = re.exec(strong))) add(m[1], '异常点名');
  }
  for (const f of frames) for (const [re, label] of HINTS) if (re.test(f.cls)) { add(label, '堆栈帧 ' + f.cls); break; }
  for (const [re, label] of HINTS) {
    if (!re.test(strong)) continue;
    let clean = false;
    for (const ln of strong.split(/\r?\n/)) { if (re.test(ln) && !/\b(loaded ok|cached|config loaded|successfully|initialized)\b/i.test(ln)) { clean = true; break; } }
    if (clean) add(label, '异常文本关键字');
  }
  for (const f of frames.filter((x) => x.isMod).slice(0, 8)) {
    const segs = f.pkg ? f.pkg.split('.').filter((s) => s && !/^(com|net|org|io|me|dev|mod|mods|client|common|api|impl|lib|util|utils|core)$/i.test(s)) : [];
    if (segs.length) add((segs[Math.min(segs.length - 1, 1)] || segs[0]).replace(/[._-]/g, ' '), '堆栈包名');
  }
  const mods = [...found.values()].sort((a, b) => b.hits - a.hits).slice(0, 8);
  const type = primary ? primary.type : (chain[0] && chain[0].type) || '';
  const typeChain = [primary && primary.type, ...chain.map((c) => c.type)].filter(Boolean).join(' ');
  const desc = (String(log).match(/Description:\s*([^\n]+)/i) || [])[1] || '';
  const phaseSrc = desc + '\n' + strong;
  const PHASES = [
    ['world', '世界 / 存档', /Ticking (entity|block)|Exception in server tick loop|level\.dat|Corrupted chunk|Save.*world/i],
    ['render', '渲染 / 图形', /Rendering|OpenGL|GLFW|Shader|Tessellat|Framebuffer|renderEntities/i],
    ['network', '网络 / 联机', /io\.netty|NetworkManager|packet|Disconnected|Authentication/i],
    ['bootstrap', '启动 / 加载模组', /ModLoading|Mixin|FabricLoader|Entrypoint|Failed to load mod|DuplicateMod|Duplicate mod|Missing mandatory|Constructing mod/i],
    ['shutdown', '退出 / 关闭', /Shutting down|Stopping server|Saving and pausing/i],
  ];
  let phase = { key: 'runtime', label: '运行期 / 未知' };
  if (/(?:[\w$.]*\.)?(?:ResolutionException|FindException|InvalidModuleDescriptorException|LayerInstantiationException)\b/i.test(phaseSrc)) {
    phase = { key: 'bootstrap', label: '启动 / 加载模组' };
  } else {
    for (const [key, label, re] of PHASES) if (re.test(phaseSrc)) { phase = { key, label }; break; }
  }
  const matched = !!(primary || chain.length || frames.length);
  const severity = /OutOfMemoryError|StackOverflowError|InternalError/i.test(typeChain) ? 'fatal' : matched ? 'error' : 'unknown';
  const advice = [];
  if (/OutOfMemoryError/i.test(typeChain)) advice.push('分配内存不足：在版本设置里把内存提到 4096 MB 以上，并检查大型材质包 / 光影。');
  else if (/UnsupportedClassVersionError/i.test(typeChain)) advice.push('Java 版本不匹配：按游戏版本切换 Java（1.16- 用 8，1.17 用 16，1.18~1.20.4 用 17，1.20.5+ 用 21）。');
  else if (/ResolutionException|FindException|InvalidModuleDescriptor|LayerInstantiation|java\.module/i.test(typeChain)) advice.push('Java 模块解析失败（ResolutionException）：JPMS 模块冲突/缺失，通常是 mods 里有重复 jar 或两个 mod 导出了同一个包。用对应 MC 版本的推荐 Java，逐个排查重复/同名 jar；也可在版本设置里关闭额外 JVM 模块参数后重试。');
  else if (/NoClassDefFoundError|ClassNotFoundException|NoSuchMethodError|NoSuchFieldError/i.test(typeChain)) advice.push('类 / 方法缺失：多半是缺少前置模组，或模组版本与游戏版本、加载器不匹配。');
  else if (/Mixin/i.test(typeChain)) advice.push('Mixin 注入失败：通常是两个模组改了同一处，或版本不配套；优先更新点名的模组。');
  else if (/DuplicateMod|Duplicate mod/i.test(typeChain)) advice.push('重复模组：mods 目录里存在相同 modId 的多个 jar，删掉旧的。');
  else if (matched) advice.push('把「关键堆栈帧」里最靠前的模组更新到适配当前游戏版本的版本，或临时单独禁用定位冲突源。');
  if (phase.key === 'world') advice.push('崩溃发生在世界读写阶段：先备份存档，再排查实体 / 区块数据。');
  else if (phase.key === 'render') advice.push('崩溃发生在渲染阶段：优先检查光影包、显卡驱动与渲染优化类模组。');
  else if (phase.key === 'bootstrap') advice.push('崩溃发生在启动加载阶段：优先检查前置依赖是否齐全、加载器版本是否匹配。');
  if (!advice.length) advice.push('日志中未识别到明确异常，可查看原始日志与关键行进一步排查。');
  const parts = [];
  if (primary) parts.push(`${primary.type}${primary.message ? '：' + primary.message : ''}`);
  else if (chain.length) parts.push(`${chain[0].type}${chain[0].message ? '：' + chain[0].message : ''}`);
  parts.push(`崩溃阶段「${phase.label}」`);
  if (mods.length) parts.push(`可能涉及 ${mods.slice(0, 3).map((m) => m.name).join('、')}`);
  if (chain.length) parts.push(`另有 ${chain.length} 层原因链`);
  const summary = matched ? parts.join('；') + '。' : '未从日志中识别出标准异常堆栈，可能是正常退出或被外部终止；可查看原始日志与关键行。';
  const env = { java: (String(log).match(/Java Version:\s*([^\n]+)/i) || [])[1] || '', mc: (String(log).match(/Minecraft Version:\s*(\S+)/i) || [])[1] || '', gpu: (String(log).match(/OpenGL:\s*([^\n]+)/i) || [])[1] || '', memory: (String(log).match(/Memory:\s*([^\n]+)/i) || [])[1] || '', os: (String(log).match(/Operating System:\s*([^\n]+)/i) || [])[1] || '' };
  return { ok: true, lines: lines.length, exception: primary, chain, frames, frameCount: frames.length,
    mods, phase, env, highlights: [], description: desc, severity, matched, summary, advice };
}

const mockApi = (channel, ...args) => new Promise((resolve) => {
  setTimeout(() => {
    switch (channel) {
      case 'launcher:getState': resolve(JSON.parse(JSON.stringify(mockState))); break;
      case 'versions:manifest': resolve(mockManifest); break;
      case 'wiki:versionInfo': {
        const id = args[0] || '1.20.1';
        const entry = mockManifest.versions.find((v) => v.id === id);
        const isSnap = entry ? entry.type === 'snapshot' : /snapshot|pre|rc\d/.test(id);
        resolve({
          ok: true,
          info: {
            id,
            type: entry ? entry.type : (isSnap ? 'snapshot' : 'release'),
            releaseTime: entry ? entry.releaseTime : '2023-06-12',
            installed: entry ? !!entry.installed : false,
            fabric: false,
            javaMajor: 17,
            assetIndex: id,
            mainClass: 'net.minecraft.client.main.Main',
            clientSha1: 'a1b2c3d4e5f60718a1b2c3d4e5f60718a1b2c3d4',
            jarSize: 23456789,
            inheritsFrom: null,
            wikiUrl: 'https://minecraft.wiki/w/Java_Edition_' + id,
          },
        });
        break;
      }
      case 'skin:fetch': resolve(DEFAULT_SKINS.steve); break;
      case 'account:loginOffline': {
        const acc = { id: 'mock-' + Date.now(), type: 'offline', name: args[0], uuid: '00000000-0000-0000-0000-000000000000', skinUrl: null, capeUrl: null, model: null };
        mockState.accounts.push(acc); mockState.selectedAccount = acc; resolve(acc); break;
      }
      case 'account:loginYggdrasil': {
        const acc = { id: 'mock-ys', type: 'yggdrasil', name: 'LittleSkinPlayer', uuid: '069a79f4-44e9-4726-a5be-fca90e38aaf5', apiRoot: args[0].apiRoot, skinUrl: null, capeUrl: null, model: 'slim' };
        mockState.accounts.push(acc); mockState.selectedAccount = acc; resolve(acc); break;
      }
      case 'account:loginMicrosoft': {
        setTimeout(() => (mockListeners['launcher://ms-code'] || []).forEach((cb) => cb({ userCode: 'ABC123XY', verificationUri: 'https://www.microsoft.com/link', message: '' })), 250);
        setTimeout(() => {
          const acc = { id: 'mock-ms', type: 'microsoft', name: 'MsPlayer', uuid: '069a79f4-44e9-4726-a5be-fca90e38aaf6', xuid: '1234567890', skinUrl: null, capeUrl: null, model: 'default', lastLoginAt: Date.now() };
          mockState.accounts.push(acc); mockState.selectedAccount = acc;
          resolve({ ok: true, account: acc });
        }, 1800);
        break;
      }
      case 'account:loginMicrosoftPassword': {
        const acc = { id: 'mock-pwd', type: 'microsoft', name: 'PwdPlayer', uuid: '069a79f4-44e9-4726-a5be-fca90e38aaf7', xuid: '9876543210', skinUrl: null, capeUrl: null, model: 'default', lastLoginAt: Date.now() };
        mockState.accounts.push(acc); mockState.selectedAccount = acc;
        setTimeout(() => resolve({ ok: true, channel: 'microsoft', account: acc }), 600);
        break;
      }
      case 'account:select': { mockState.selectedAccount = mockState.accounts.find((a) => a.id === args[0]); resolve(mockState); break; }
      case 'account:remove': { mockState.accounts = mockState.accounts.filter((a) => a.id !== args[0]); resolve({ ok: true, state: mockState }); break; }
      case 'account:update': {
        const a = mockState.accounts.find((x) => x.id === args[0]);
        if (a) Object.assign(a, args[1] || {});
        if (a && mockState.selectedAccount && mockState.selectedAccount.id === a.id) Object.assign(mockState.selectedAccount, a);
        resolve({ ok: true, state: mockState }); break;
      }
      case 'account:duplicate': {
        const src = mockState.accounts.find((x) => x.id === args[0]);
        const copy = { ...(src || {}), id: 'mock-' + Date.now(), name: args[1] || (src && src.name) || 'Copy', accessToken: undefined, locked: false, hidden: false, accessLog: [] };
        mockState.accounts.push(copy); resolve({ ok: true, id: copy.id, state: mockState }); break;
      }
      case 'account:clearToken': { resolve({ ok: true, state: mockState }); break; }
      case 'account:relogin': { resolve({ ok: true, info: '令牌已刷新（预览）' }); break; }
      case 'account:checkStatus': { resolve({ ok: true, valid: true, reason: '预览模式：模拟有效' }); break; }
      case 'account:accessLog': { resolve({ ok: true, log: (mockState.accounts.find((x) => x.id === args[0]) || {}).accessLog || [] }); break; }
      case 'account:export': { resolve({ ok: true, text: JSON.stringify({ format: 'ncl-accounts', accounts: mockState.accounts }, null, 2), count: mockState.accounts.length, fileName: 'ncl-accounts-preview.json' }); break; }
      case 'account:backup': { resolve({ ok: true, file: '/预览模式/backups/accounts-backup.json', count: mockState.accounts.length }); break; }
      case 'account:import': { resolve({ ok: false, error: '预览模式不支持导入，请在正式启动器中操作' }); break; }
      case 'account:security': { mockState.accountSecurity = { encryptTokens: !!args[0] }; resolve({ ok: true, state: mockState }); break; }
      case 'skin:upload': { resolve({ ok: true, rel: 'local/preview.png', dataURL: args[0] && args[0].dataURL }); break; }
      case 'skin:read': { resolve({ ok: false, error: '预览模式无本地文件' }); break; }
      case 'skin:download': { resolve({ ok: false, error: '预览模式不可下载' }); break; }
      case 'account:refreshTextures': { resolve(mockState); break; }
      case 'versions:select': { mockState.settings.selectedVersionId = args[0]; resolve(mockState); break; }
      case 'versions:setDisplayName': {
        const p = args[0] || {};
        if (!mockState.settings.versionDisplayNames) mockState.settings.versionDisplayNames = {};
        if (p.name) mockState.settings.versionDisplayNames[p.versionId] = p.name;
        else delete mockState.settings.versionDisplayNames[p.versionId];
        resolve({ ok: true, versionId: p.versionId, name: p.name }); break;
      }
      case 'versions:loaderCatalog': resolve({
        ok: true,
        catalog: {
          forge: { '26.3': '58.1.0', '1.21.4': '54.1.3', '1.21.1': '52.1.0', '1.20.1': '47.1.3', '1.20.4': '49.0.19', '1.19.2': '43.3.13' },
          neoforge: { '1.21.4': '21.4.100', '1.21.1': '21.1.72', '1.20.4': '20.4.100' },
          quilt: { '1.21.4': '0.29.3', '1.21.1': '0.28.1', '1.20.1': '0.23.0' },
        },
      }); break;
      case 'versions:loaderVersions': {
        const { loader, mc } = args[0] || {};
        
        const pool = {
          fabric: ['0.20.1', '0.20.0', '0.19.5', '0.19.4', '0.19.3'],
          forge: ['58.1.0', '54.1.3', '52.1.0', '47.1.3', '43.3.13'],
          neoforge: ['21.4.100', '21.1.72', '20.4.100', '20.4.95'],
          quilt: ['0.20.0-beta.9', '0.19.4', '0.18.2', '0.17.0'],
        }[loader] || [];
        resolve({ ok: true, loader, mc, versions: pool });
      } break;
      case 'fabricApi:versions': {
        const mc = (args[0] || {}).mc || '1.21.4';
        const v = mc === '26.1.2' ? '0.155.3+26.1.2' : '0.116.0+' + mc;
        resolve({ ok: true, versions: [{ id: 'mock-' + mc, versionNumber: v, date: '2026-04-09' }] });
      } break;
      case 'java:list': resolve({ ok: true, java: [
        { major: 8, component: 'jre-legacy', installed: false, path: '' },
        { major: 17, component: 'java-runtime-gamma', installed: false, path: '' },
        { major: 21, component: 'java-runtime-delta', installed: true, path: '/预览模式/runtime/java-runtime-delta/bin/java' },
        { major: 25, component: 'java-runtime-epsilon', installed: false, path: '' },
      ] }); break;
      case 'java:install': { const mj = Number((args[0] || {}).major || 21); resolve({ ok: true, result: { major: mj, path: '/预览模式/runtime/java/bin/java', source: 'downloaded' } }); break; }
      case 'versions:installFabric': {
        const { mc, version } = args[0] || {};
        const id = `fabric-loader-${version}-${mc}`;
        mockState.installed.push({ id, type: 'release', time: '2026-01-01', fabric: true, loader: 'fabric', mc });
        const finish = () => resolve({ ok: true, id, result: { id } });
        if (typeof window !== 'undefined' && window.__SLOW_INSTALL__) setTimeout(finish, 2200);
        else finish();
        break;
      }
      case 'versions:installLoader': {
        const { loader, mc } = args[0] || {};
        const verMap = { forge: '47.1.3', neoforge: '20.4.100', quilt: '0.23.0' }[loader] || '1.0.0';
        const id = loader === 'forge' ? `${mc}-${verMap}` : loader === 'neoforge' ? `neoforge-${verMap}` : `quilt-loader-${verMap}-${mc}`;
        mockState.installed.push({ id, type: 'release', time: '2026-01-01', fabric: false, loader, mc });
        resolve({ ok: true, id }); break;
      }
      case 'theme:pickBackground': {
        mockState.settings.global.background = 'mock:';
        mockState.settings.global.backgroundName = 'mock-像素晚霞.svg';
        resolve({ ok: true, background: 'mock:', backgroundName: 'mock-像素晚霞.svg' }); break;
      }
      case 'theme:resetBackground': {
        mockState.settings.global.background = '';
        mockState.settings.global.backgroundName = '';
        resolve({ ok: true }); break;
      }
      case 'settings:save': {
        const patch = args[0] || {};
        if (patch.global) Object.assign(mockState.settings.global, patch.global);
        if (patch.perVersion) Object.assign(mockState.settings.perVersion, patch.perVersion);
        resolve(mockState); break;
      }
      case 'dl:schema': {
        const ds = window.NCL_DL_SCHEMA;
        resolve(ds ? { ok: true, groups: ds.GROUPS, schema: ds.SCHEMA } : { ok: false }); break;
      }
      case 'dl:get': {
        const ds = window.NCL_DL_SCHEMA;
        const values = ds ? ds.normalize(mockState.settings.global.dl) : {};
        resolve({ ok: true, values }); break;
      }
      case 'dl:reset': {
        const ds = window.NCL_DL_SCHEMA;
        const values = ds ? ds.buildDefaults() : {};
        mockState.settings.global.dl = values;
        resolve({ ok: true, values }); break;
      }
      case 'content:importFile': resolve({ ok: true, name: 'mock-file.jar', path: '/预览模式' }); break;
      case 'content:importPath': resolve({ ok: true, name: String((args[0] || {}).filePath || '').split(/[\\/]/).pop() || 'mock-file', path: '/预览模式' }); break;
      case 'modpack:pick': resolve({ ok: true, zipPath: '/预览模式/示例整合包.zip' }); break;
      case 'modpack:scan': resolve({ ok: true, type: 'curseforge', name: '示例整合包', mc: '1.20.1', loaderType: 'forge', loaderVer: '47.1.0', modCount: 120, overrideCount: 15 }); break;

      case 'mods:scan': resolve({ ok: true, gameDir: '/预览模式/.minecraft', modsDir: '/预览模式/.minecraft/mods', mods: [
        { fileName: 'sodium-fabric-1.20.1-0.5.3.jar', name: 'Sodium', id: 'sodium', version: '0.5.3', loader: 'fabric', mcVersion: '1.20.1', sha1: 'm1', size: 812344, disabled: false },
        { fileName: 'iris-1.6.4.jar', name: 'Iris Shaders', id: 'iris', version: '1.6.4', loader: 'fabric', mcVersion: '1.20.1', sha1: 'm2', size: 1503221, disabled: false },
        { fileName: 'fabric-api-0.91.0.jar', name: 'Fabric API', id: 'fabric-api', version: '0.91.0', loader: 'fabric', mcVersion: '1.20.1', sha1: 'm3', size: 2100332, disabled: false },
        { fileName: 'jei-1.20.1-forge.jar', name: 'JEI', id: 'jei', version: '15.2.0', loader: 'forge', mcVersion: '1.20.1', sha1: 'm4', size: 990122, disabled: false },
      ] }); break;
      case 'mods:checkUpdates': resolve({ ok: true, plan: [
        { fileName: 'sodium-fabric-1.20.1-0.5.3.jar', name: 'Sodium', id: 'sodium', version: '0.5.3', status: 'updatable', currentVersion: '0.5.3', newVersion: '0.5.8', fileNameNew: 'sodium-fabric-1.20.1-0.5.8.jar', downloadUrl: 'mock://sodium', loader: 'fabric' },
        { fileName: 'iris-1.6.4.jar', name: 'Iris Shaders', id: 'iris', version: '1.6.4', status: 'updatable', currentVersion: '1.6.4', newVersion: '1.6.11', fileNameNew: 'iris-1.6.11.jar', downloadUrl: 'mock://iris', loader: 'fabric' },
        { fileName: 'fabric-api-0.91.0.jar', name: 'Fabric API', id: 'fabric-api', version: '0.91.0', status: 'latest', currentVersion: '0.91.0', loader: 'fabric' },
        { fileName: 'jei-1.20.1-forge.jar', name: 'JEI', id: 'jei', version: '15.2.0', status: 'unknown', loader: 'forge' },
      ], summary: { total: 4, updatable: 2, latest: 1, unknown: 1 } }); break;
      case 'mods:update': resolve({ ok: true, updated: (args[0] && args[0].items || []).length, results: (args[0] && args[0].items || []).map((i) => ({ fileName: i.fileName, ok: true, to: i.newVersion })) }); break;

      case 'modmgr:list': {
        if (!mockState.modmgr) mockState.modmgr = [
          { fileName: 'sodium-fabric-1.20.1-0.5.3.jar', name: 'Sodium', id: 'sodium', version: '0.5.3', loader: 'fabric', mcVersion: '1.20.1', size: 812344, sizeText: '793.3 KB', enabled: true, suffix: '' },
          { fileName: 'iris-1.6.4.jar', name: 'Iris Shaders', id: 'iris', version: '1.6.4', loader: 'fabric', mcVersion: '1.20.1', size: 1503221, sizeText: '1.4 MB', enabled: true, suffix: '' },
          { fileName: 'jei-1.20.1-forge.jar', name: 'JEI', id: 'jei', version: '15.2.0', loader: 'forge', mcVersion: '1.20.1', size: 990122, sizeText: '967 KB', enabled: true, suffix: '' },
          { fileName: 'optifine-1.20.1.jar.off', name: 'OptiFine', id: 'optifine', version: 'HD U I6', loader: '', mcVersion: '', size: 4321000, sizeText: '4.1 MB', enabled: false, suffix: 'off' },
          { fileName: 'old-mod-1.0.jar.disabled', name: '旧版示例模组', id: '', version: '1.0', loader: '', mcVersion: '', size: 123456, sizeText: '120.6 KB', enabled: false, suffix: 'disabled' },
        ];
        const mods = mockState.modmgr.slice();
        const en = mods.filter((m) => m.enabled).length;
        resolve({ ok: true, modsDir: '/预览模式/.minecraft/mods', mods, conflicts: [],
          summary: { total: mods.length, enabled: en, disabled: mods.length - en, sizeText: '7.4 MB' } });
        break;
      }
      case 'modmgr:toggle': {
        const o = args[0] || {};
        const m = (mockState.modmgr || []).find((x) => x.fileName === o.fileName);
        if (!m) { resolve({ ok: false, error: '找不到模组（预览模式）' }); break; }
        const base = m.fileName.replace(/\.jar(\.off|\.disabled)?$/i, '.jar');
        m.fileName = o.enabled ? base : base + '.off';
        m.enabled = !!o.enabled; m.suffix = o.enabled ? '' : 'off';
        resolve({ ok: true, fileName: m.fileName, enabled: m.enabled }); break;
      }
      case 'modmgr:delete': {
        const o = args[0] || {};
        mockState.modmgr = (mockState.modmgr || []).filter((x) => x.fileName !== o.fileName);
        resolve({ ok: true, fileName: o.fileName }); break;
      }
      case 'modmgr:batch': {
        const o = args[0] || {};
        let done = 0;
        for (const n of (o.fileNames || [])) {
          const m = (mockState.modmgr || []).find((x) => x.fileName === n);
          if (!m) continue;
          if (o.action === 'delete') { mockState.modmgr = mockState.modmgr.filter((x) => x !== m); done++; }
          else {
            const base = m.fileName.replace(/\.jar(\.off|\.disabled)?$/i, '.jar');
            m.enabled = o.action === 'enable'; m.suffix = m.enabled ? '' : 'off';
            m.fileName = m.enabled ? base : base + '.off'; done++;
          }
        }
        resolve({ ok: true, done, results: [] }); break;
      }
      case 'modmgr:add': case 'modmgr:addPaths': {
        const o = args[0] || {};
        const paths = o.paths || ['示例模组.jar'];
        if (!mockState.modmgr) mockState.modmgr = [];
        let old = 0;
        for (const p of paths) {
          const name = String(p).split(/[\\/]/).pop() || '示例模组.jar';
          if (o.disableOld) {
            mockState.modmgr.forEach((m) => {
              if (m.enabled && m.fileName !== name) {
                m.enabled = false; m.suffix = 'off';
                m.fileName = m.fileName.replace(/\.jar$/i, '.jar.off'); old++;
              }
            });
          }
          mockState.modmgr.push({ fileName: name, name: name.replace(/\.jar$/i, ''), id: '', version: '1.0',
            loader: '', mcVersion: '', size: 102400, sizeText: '100 KB', enabled: true, suffix: '' });
        }
        resolve({ ok: true, added: paths.length, results: [{ ok: true, disabledOld: old ? ['旧版'] : [] }] }); break;
      }
      case 'modmgr:openFolder': resolve({ ok: true, path: '/预览模式/.minecraft/mods' }); break;
      case 'modmgr:updateDisableOld': {
        const o = args[0] || {};
        const items = o.items || [];
        if (!mockState.modmgr) mockState.modmgr = [];
        for (const it of items) {
          const m = mockState.modmgr.find((x) => x.fileName === it.fileName);
          if (m) { m.enabled = false; m.suffix = 'off'; m.fileName = m.fileName.replace(/\.jar$/i, '.jar.off'); }
          mockState.modmgr.push({ fileName: it.fileNameNew || '新版模组.jar', name: it.name || '新版模组',
            id: it.id || '', version: it.newVersion || '2.0', loader: it.loader || '', mcVersion: '',
            size: 900000, sizeText: '879 KB', enabled: true, suffix: '' });
        }
        resolve({ ok: true, updated: items.length, results: items.map((i) => ({ fileName: i.fileName, ok: true })) }); break;
      }
      case 'crash:diagnose': {
        const sample = '[NCL] 上次运行日志（预览模式示例）\njava.lang.OutOfMemoryError: Java heap space\n  at net.minecraft.client.renderer.RenderGlobal.renderEntities(RenderGlobal.java:642)\n  at net.minecraft.client.renderer.EntityRenderer.renderWorld(EntityRenderer.java:1318)\n[NCL] 进程退出，exitCode 1';
        const raw = (args[0] && args[0].log);
        const log = raw !== undefined && raw !== '' ? String(raw) : sample;
        const oom = /OutOfMemory|heap space/i.test(log), mix = /Mixin|OptiFine|Sodium/i.test(log);
        resolve({ ok: true, logTail: log, matched: oom || mix || log.length > 0,
          causes: oom ? [{ title: '内存不足（Java 堆溢出）', detail: 'JVM 堆内存不足，调大分配内存即可。' }]
            : mix ? [{ title: 'OptiFine 与 Sodium 类模组冲突', detail: '两者改写同一批渲染类，需禁用其中一个。' }]
            : log.length ? [{ title: '未匹配到已知特征', detail: '日志已收录，可尝试联网 AI 分析。' }] : [],
          solutions: [], fixes: oom ? [{ kind: 'setMemory', label: '把分配内存提到 4096 MB', patch: { memory: 4096 } }]
            : mix ? [{ kind: 'disableMod', label: '禁用 OptiFine', target: 'optifine' }] : [],
          summary: log.length ? '离线诊断完成' : '请先粘贴日志', ruleCount: 17 });
        break;
      }
      case 'crash:rules': resolve({ ok: true, total: 17, rules: [
        { id: 'oom', title: '内存不足（Java 堆溢出）' }, { id: 'unsupported_class', title: 'Java 版本不匹配' },
        { id: 'mixin', title: 'Mixin 注入失败' }, { id: 'missing_mod', title: '缺少依赖模组' },
        { id: 'loader_mismatch', title: '加载器不匹配' }, { id: 'lwjgl_gl', title: 'OpenGL 初始化失败' },
        { id: 'optifine_sodium', title: 'OptiFine 与 Sodium 冲突', extra: true },
        { id: 'shaderpack', title: '光影 / 着色器编译失败', extra: true },
      ] }); break;
      case 'crash:fix': resolve({ ok: true, applied: ['memory'], message: '已应用：' + ((args[0] && args[0].label) || '修复动作') }); break;
      case 'crash:parse': {
        const log = String((args[0] && args[0].log) || MOCK_CRASH_LOG);
        const report = crashParsePreview(log);
        resolve({ ok: true, report, text: '=== 崩溃日志解析报告 ===\n\n' + report.summary + '\n\n（本地离线解析，不上传任何数据）' });
        break;
      }
      case 'deps:advisory': resolve({ ok: true, advisory: mockDLDetail((args[0] && args[0].projectName) || 'sodium').advisory }); break;
      case 'deps:launchCheck': resolve({ ok: true, level: 'warn', count: 2, title: '发现 2 个缺失的必需前置',
        notice: '启动前检测到 2 个缺失必需前置，直接启动很可能崩溃：\nmalilib（版本 >=0.16） — 被 Litematica 需要\narchitectury — 被 Create 需要\n建议到下载页补齐后再启动。',
        lines: ['malilib（版本 >=0.16） — 被 Litematica 需要', 'architectury — 被 Create 需要'],
        scan: { modCount: 12, missing: [{ modId: 'malilib', range: '>=0.16', requiredBy: [{ name: 'Litematica' }] }, { modId: 'architectury', requiredBy: [{ name: 'Create' }] }] } }); break;
      case 'download:sources': resolve({ ok: true, sources: [
        { id: 'mrmirror', label: 'MR 镜像站', note: '与 Modrinth 官方完全同构，免 Key、国内加速，可直接安装', installable: true, webOnly: false },
        { id: 'ftb', label: 'FTB 整合包', note: '仅整合包分类；下载后请用「导入本地文件」装入', installable: false, webOnly: true },
        { id: 'polymart', label: 'Polymart', note: '第三方资源目录；下载后请用「导入本地文件」装入', installable: false, webOnly: true },
      ] }); break;
      case 'template:groups': resolve({ ok: true, groups: [
        { id: 'mods', label: '模组（mods/）' }, { id: 'config', label: '模组配置（config/）' },
        { id: 'resourcepacks', label: '资源包（resourcepacks/）' }, { id: 'shaderpacks', label: '光影包（shaderpacks/）' },
        { id: 'options', label: '游戏设置（options.txt）' }, { id: 'launch', label: '启动设置（隔离参数）' },
      ] }); break;
      case 'template:export': resolve({ ok: true, file: '/预览模式/.minecraft/templates/我的实例.ncltemplate', count: 23, size: 15820331, manifest: { name: (args[0] && args[0].name) || '我的实例' } }); break;
      case 'template:import': resolve({ ok: true, summary: { total: 23, copy: 20, skip: 3, overwrite: 0, written: 20 }, settingsApplied: true, manifest: { name: '导入的模板' } }); break;
      case 'saves:detail': resolve({ ok: true, gameDir: '/预览模式/.minecraft', worlds: [
        { name: '生存主世界', dir: '/预览模式/.minecraft/saves/生存主世界', levelName: '生存主世界', gameVersion: '1.20.1', seed: '-4172144997902289642', difficulty: '普通', gameType: '生存', playTimeText: '38 小时 12 分钟', dayCount: 143, lastPlayed: Date.now() - 3600000, hasLevelDat: true, corrupted: false, icon: '', backups: [] },
        { name: '创造测试', dir: '/预览模式/.minecraft/saves/创造测试', levelName: '创造测试', gameVersion: '1.20.1', seed: '123456789', difficulty: '和平', gameType: '创造', playTimeText: '2 小时 5 分钟', dayCount: 9, lastPlayed: Date.now() - 86400000, hasLevelDat: true, corrupted: false, icon: '', backups: [] },
      ] }); break;
      case 'saves:backups': resolve({ ok: true, backups: [] }); break;
      case 'saves:backup': resolve({ ok: true, name: '生存主世界@20261107-193000-001', createdAt: Date.now() }); break;
      case 'saves:restore': resolve({ ok: true, restoredFrom: 'mock', preRollbackBackup: 'mock-pre' }); break;
      case 'saves:export': resolve({ ok: true, path: '/预览模式/生存主世界.zip', size: 14889779 }); break;
      case 'nbt:files': resolve({ ok: true, files: [
        { rel: 'level.dat', group: '主文件', name: 'level.dat', size: 304, mtime: Date.now(), compressed: true },
        { rel: 'level.dat_old', group: '主文件', name: 'level.dat_old', size: 300, mtime: Date.now() - 86400000, compressed: true },
        { rel: 'playerdata/2f1a4b7c-0000-0000-0000-000000000000.dat', group: '玩家数据', name: '玩家数据.dat', size: 2048, mtime: Date.now(), compressed: true },
        { rel: 'data/map_0.dat', group: '世界数据', name: 'map_0.dat', size: 512, mtime: Date.now(), compressed: true },
      ] }); break;
      case 'nbt:read': {
        const mn = mockNbtState();
        const rel = (args[0] && args[0].rel) || 'level.dat';
        const doc = /playerdata/i.test(rel) ? mockNbtPlayerDoc() : JSON.parse(JSON.stringify(mn.doc));
        resolve({
          ok: true, rel, doc, tree: mockNbtTree(doc),
          quick: mockNbtQuick(doc, rel), diff: [], stat: mockNbtStat(doc),
          meta: { size: 304, sha256: 'mock-sha256', compressed: true },
          backups: mn.backups,
        });
        break;
      }
      case 'nbt:edit': {
        const p = args[0] || {};
        try {
          const doc = JSON.parse(JSON.stringify(p.doc));
          for (const e of (p.edits || [])) {
            const loc = mockNbtLocate(doc, e.path);
            if (e.op === 'set') loc.node.v = mockNbtCoerce(loc.node.t, e.value);
            else if (e.op === 'rename') {
              if (!loc.item) throw new Error('只能在 Compound 内重命名');
              loc.item.k = String(e.newKey);
            } else if (e.op === 'delete') {
              if (!loc.parent) throw new Error('不能删除根节点');
              if (loc.parent.t === 10) loc.parent.v.splice(loc.parent.v.indexOf(loc.item), 1);
              else loc.parent.v.splice(loc.key, 1);
            } else if (e.op === 'add') {
              const t = Number(e.type);
              const child = { t, v: mockNbtDefault(t) };
              if (t === 9) { child.et = 0; child.v = []; }
              if (t === 10) child.v = [];
              if (e.value !== undefined && e.value !== '') child.v = mockNbtCoerce(t, e.value);
              if (loc.node.t === 10) {
                if (loc.node.v.some((x) => x.k === e.key)) throw new Error('键名已存在');
                loc.node.v.push({ k: String(e.key), n: child });
              } else if (loc.node.t === 9) loc.node.v.push(child);
              else throw new Error('只能向 Compound / List 添加');
            }
          }
          resolve({
            ok: true, doc, tree: mockNbtTree(doc), quick: mockNbtQuick(doc, p.rel),
            diff: mockNbtDiff(p.original || doc, doc), stat: mockNbtStat(doc), changes: [],
          });
        } catch (err) { resolve({ ok: false, error: err.message }); }
        break;
      }
      case 'nbt:save': {
        const mn = mockNbtState(), p = args[0] || {};
        const b = { name: 'level.dat@20261107-210000-000.bak', size: 304, mtime: Date.now() };
        mn.backups.unshift(b);
        mn.original = JSON.parse(JSON.stringify(p.doc));
        resolve({ ok: true, backup: b.name, oldSize: 304, newSize: 320, sha256: 'mock-saved' });
        break;
      }
      case 'nbt:backups': { const mn = mockNbtState(); resolve({ ok: true, backups: mn.backups }); break; }
      case 'nbt:restore': { resolve({ ok: true, restoredFrom: (args[0] && args[0].backupName) || 'mock', preRestoreBackup: 'mock-pre' }); break; }
      case 'nbt:presets': { const mn = mockNbtState(); resolve({ ok: true, presets: mn.presets }); break; }
      case 'nbt:savePreset': {
        const mn = mockNbtState(), p = args[0] || {};
        const file = (p.name || 'preset').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) + '.nclpreset';
        const preset = { file, name: p.name || '未命名预设', scope: p.scope || 'any', note: '', editCount: (p.edits || []).length, createdAt: Date.now(), edits: p.edits || [] };
        const i = mn.presets.findIndex((x) => x.file === file);
        if (i >= 0) mn.presets[i] = preset; else mn.presets.unshift(preset);
        resolve({ ok: true, file, preset });
        break;
      }
      case 'nbt:applyPreset': {
        const mn = mockNbtState(), p = args[0] || {};
        try {
          const d = JSON.parse(JSON.stringify(p.doc));
          for (const e of (p.edits || [])) {
            const loc = mockNbtLocate(d, e.path);
            if (e.op === 'set') loc.node.v = mockNbtCoerce(loc.node.t, e.value);
            else if (e.op === 'add') {
              const t = Number(e.type), child = { t, v: mockNbtDefault(t) };
              if (t === 9) { child.et = 0; child.v = []; } if (t === 10) child.v = [];
              if (e.value !== undefined && e.value !== '') child.v = mockNbtCoerce(t, e.value);
              if (loc.node.t === 10) { if (loc.node.v.some((x) => x.k === e.key)) throw new Error('键名已存在'); loc.node.v.push({ k: String(e.key), n: child }); }
              else if (loc.node.t === 9) loc.node.v.push(child);
              else throw new Error('只能向 Compound / List 添加');
            }
          }
          resolve({ ok: true, doc: d, changes: [], diff: mockNbtDiff(p.doc, d) });
        } catch (err) { resolve({ ok: false, error: err.message }); }
        break;
      }
      case 'nbt:deletePreset': {
        const mn = mockNbtState(), f = (args[0] && args[0].file) || '';
        mn.presets = mn.presets.filter((x) => x.file !== f);
        resolve({ ok: true }); break;
      }
      case 'packs:list': {
        const rp = [
          { name: '示例资源包 A.zip', enabled: true },
          { name: '示例资源包 B.zip', enabled: false },
        ];
        const sp = [
          { name: '示例光影包.zip', enabled: false },
        ];
        resolve({ ok: true, packs: { resourcepacks: rp, shaderpacks: sp } }); break;
      }
      case 'packs:toggle': case 'packs:reorder': case 'packs:openFolder': {
        resolve({ ok: true }); break;
      }
      case 'game:launch': {
        resolve({ ok: true });
        const lines = ['[NCL] 预览模式：模拟启动中…', 'Setting user: Steve', 'Loaded 88 libraries', 'LWJGL Version: 3.3.3', 'Backend library: LWJGL 3.3.3 SNAPSHOT', 'OpenAL initialized.', 'Narrator library loaded.', 'Created: 1024x512 textures-atlas'];
        lines.forEach((l, i) => setTimeout(() => (mockListeners['launcher://game-log'] || []).forEach((cb) => cb(l)), 350 * (i + 1)));
        setTimeout(() => (mockListeners['launcher://game-exit'] || []).forEach((cb) => cb({ code: 0, signal: null })), 350 * (lines.length + 1) + 800);
        break;
      }
      case 'game:stop': {
        setTimeout(() => (mockListeners['launcher://game-exit'] || []).forEach((cb) => cb({ code: 0, signal: null })), 120);
        resolve({ ok: true }); break;
      }
      case 'ai:getConfig': resolve({
        ok: true,
        enabled: !!mockState.settings.global.ai.enabled,
        baseUrl: (mockState.settings.global.ai && mockState.settings.global.ai.baseUrl) || 'https://api.openai.com/v1',
        model: (mockState.settings.global.ai && mockState.settings.global.ai.model) || 'gpt-4o-mini',
        apiKeyMasked: (mockState.settings.global.ai && mockState.settings.global.ai.apiKey) ? 'sk-a****b123' : '',
        hasKey: !!(mockState.settings.global.ai && mockState.settings.global.ai.apiKey),
        autoAnalyze: mockState.settings.global.ai ? mockState.settings.global.ai.autoAnalyze !== false : true,
        mode: (mockState.settings.global.ai && mockState.settings.global.ai.mode) || 'cloud',
        localModelId: (mockState.settings.global.ai && mockState.settings.global.ai.localModelId) || 'smollm2-135m',
        aiDevice: (mockState.settings.global.ai && mockState.settings.global.ai.aiDevice) || 'auto',
      }); break;
      case 'ai:setConfig': {
        const patch = args[0] || {};
        if (!mockState.settings.global.ai) mockState.settings.global.ai = {};
        Object.assign(mockState.settings.global.ai, patch);
        resolve({ ok: true, config: mockState.settings.global.ai }); break;
      }
      case 'ai:test': resolve({ ok: true, message: '连接成功：OK（预览模式）' }); break;
      case 'ai:analyze': {
        const payload = {
            trigger: 'manual', ok: true,
            analysis: {
              summary: '示例：Java 内存不足导致 OutOfMemoryError，建议把内存上限调到 4GB。',
              confidence: 'high',
              causes: [
                { title: '内存不足', detail: '日志中出现 java.lang.OutOfMemoryError: Java heap space，当前分配的 2GB 无法满足模组需求。' },
                { title: '模组负载偏高', detail: '同时加载了 30+ 模组，实体与区块占用较大。' },
              ],
              solutions: [
                { title: '把内存上限提高到 4GB', detail: '在版本设置里把内存上限从 2GB 调为 4096MB。', risk: 'low', actions: [{ type: 'setMemory', target: '*', value: '4096', description: '内存上限改为 4096 MB' }] },
                { title: '追加 G1GC 参数', detail: '为大堆启用 G1GC，降低停顿并改善内存回收。', risk: 'low', actions: [{ type: 'setJvmArgs', target: '*', value: '-XX:+UseG1GC', description: '追加 JVM 参数 -XX:+UseG1GC' }] },
                { title: '关闭版本隔离', detail: '让该版本与其他版本共用游戏目录。', risk: 'medium', actions: [{ type: 'setIsolation', target: '*', value: 'false', description: '关闭版本隔离' }] },
              ],
              actions: [],
            },
            versionId: mockState.settings.selectedVersionId || '1.20.1',
        };
        setTimeout(() => {
          (mockListeners['launcher://ai-analysis'] || []).forEach((cb) => cb(payload));
        }, 400);
        resolve({ ok: true, analysis: payload.analysis, error: null }); break;
      }
      case 'ai:applyActions': {
        const actions = (args[0] && args[0].actions) || [];
        const applied = actions.map((a) => ({ action: a, description: a.description || a.type }));
        resolve({ ok: true, applied, failed: [], gameDir: '/预览模式' }); break;
      }
      case 'ai:rollback': resolve({ ok: true }); break;
      case 'shell:openPath': resolve({ ok: true }); break;
      case 'web:openInternal': {
        mockState.__internalWeb = { url: args[0], opts: args[1] || {}, at: Date.now() };
        resolve({ ok: true });
        break;
      }
      case 'web:closeInternal': mockState.__internalWeb = null; resolve({ ok: true }); break;
      case 'dialog:pickGameRoot': resolve('/预览模式/新的游戏目录'); break;
      case 'launcher:setGameRoot': { mockState.gameRoot = args[0]; mockState.settings.global.gameRootPrev = '/预览模式/.minecraft'; mockState.settings.global.gameRoot = args[0]; resolve({ ok: true, state: JSON.parse(JSON.stringify(mockState)) }); break; }
      case 'launcher:migrateGameRoot': { mockState.settings.global.gameRootPrev = ''; resolve({ ok: true, state: JSON.parse(JSON.stringify(mockState)) }); break; }
      case 'saves:list': resolve({ ok: true, gameDir: '/预览模式/.minecraft', savesDir: '/预览模式/.minecraft/saves', worlds: [
        { name: '极限世界', levelName: '极限世界', path: '/预览模式/.minecraft/saves/极限世界', hardcore: true, corrupted: false, newLayout: true, oldLayout: false, gameVersion: '26.3', dataVersion: 4325, lastPlayed: Date.now() },
        { name: '生存世界', levelName: '生存世界', path: '/预览模式/.minecraft/saves/生存世界', hardcore: false, corrupted: false, newLayout: false, oldLayout: true, gameVersion: '1.21.8', dataVersion: 3953, lastPlayed: Date.now() - 86400000 },
      ] }); break;
      case 'saves:scanOtherLaunchers': resolve({ ok: true, candidates: [
        { path: '/预览模式/第三方启动器/.minecraft', label: '第三方启动器（示例）', savesDir: '/预览模式/第三方启动器/.minecraft/saves', exists: true, worldCount: 2, worlds: [] },
      ] }); break;
      case 'saves:import': resolve({ ok: true, imported: ['极限世界'], skipped: [], worlds: [] }); break;
      case 'saves:pickOtherRoot': resolve('/预览模式/别人的/.minecraft'); break;
      case 'assets:check': resolve({ ok: true, reason: 'missing', missing: [{ name: 'minecraft/lang/zh_cn.json' }], installed: ['minecraft/lang/en_us.json'], indexId: '34', target: 'minecraft/lang/zh_cn.json', targetKnown: true, targetInstalled: false }); break;
      case 'assets:repair': resolve({ ok: true, downloaded: 1, files: ['minecraft/lang/zh_cn.json'], targetInstalled: true }); break;
      case 'ai:deviceInfo': resolve({ ok: true, device: 'webgpu', variant: 'q4f16', adapterInfo: { vendor: 'amd', architecture: 'rdna-2', device: '820m', description: 'Radeon 820M' }, f16: false, hasWebGPU: true, hasWebNN: false, webnnReason: '浏览器未提供 WebNN', gpuReason: '', crossOriginIsolated: true, hardwareConcurrency: 16, variantInstalled: true }); break;
      case 'wiki:patchNotes': {
        const id = args[0] || '1.20.1';
        resolve({
          ok: true,
          notes: {
            found: true,
            entry: {
              title: `Java Edition ${id}`,
              type: 'release',
              version: id,
              image: null,
              body:
                '<p><strong>更改</strong></p>' +
                `<p>${id} 是 Minecraft 的一个版本更新（此为浏览器预览用的示例正文，实际内容来自 Mojang 官方更新日志）。</p>` +
                '<ul><li>新增与调整的游戏特性</li><li>方块、物品与生物的改动</li><li>技术性更改与漏洞修复</li></ul>' +
                '<p>更多细节可点击下方按钮前往 Minecraft Wiki 查看完整条目。</p>',
            },
          },
        });
        break;
      }
      case 'wiki:target': {
        const id = args[0] || '1.20.1';
        
        const page = `Java版${id}`;
        resolve({
          ok: true,
          target: {
            lang: 'zh',
            host: 'https://zh.minecraft.wiki',
            page,
            url: `https://zh.minecraft.wiki/w/${encodeURIComponent(page)}`,
          },
        });
        break;
      }
      case 'online:scanPorts': resolve({ ok: true, ports: [51234] }); break;
      case 'online:startTunnel': resolve({ ok: true, address: 'serveousercontent.com:23308', provider: 'serveo', localPort: 51234 }); break;
      case 'online:stopTunnel': resolve({ ok: true }); break;
      case 'online:status': resolve({ ok: true, tunnel: { running: false } }); break;
      case 'online:probe': resolve({ ok: true, result: { ok: true, offline: true } }); break;
      case 'online:joinServer': resolve({ ok: true, address: (args[0] || {}).address }); break;
      case 'online:getConfig': resolve({ ok: true, config: { provider: 'serveo', ngrokToken: '', tunnel: { running: false } } }); break;
      case 'online:saveConfig': resolve({ ok: true }); break;
      case 'easytier:install': resolve({ ok: true, version: 'v2.6.4', preview: true }); break;
      case 'taowa:binInfo': resolve({ ok: true, bin: { ready: false, core: '', cli: '', dir: '' } }); break;
      case 'taowa:setBinDir': resolve({ ok: true, bin: { ready: false } }); break;
      case 'taowa:genCode': resolve({ ok: true, code: 'U/0000-0000-0000-0000' }); break;
      case 'taowa:checkCode': resolve({ ok: true, result: { ok: false, error: '演示模式' } }); break;
      case 'taowa:host': resolve({ ok: false, error: '演示模式：需在 NCL 客户端使用' }); break;
      case 'taowa:setHostPort': resolve({ ok: true }); break;
      case 'taowa:scanHostPort': resolve({ ok: true, ports: [51234], selected: 51234 }); break;
      case 'taowa:join': resolve({ ok: false, error: '演示模式：需在 NCL 客户端使用' }); break;
      case 'taowa:status': resolve({ ok: true, status: { running: false, role: '', logs: [], bin: { ready: false } } }); break;
      case 'taowa:stop': resolve({ ok: true }); break;
      case 'taowa:joinGame': resolve({ ok: false, error: '演示模式：需在 NCL 客户端使用' }); break;
      case 'updater:check': {
        const noUpd = new URLSearchParams(location.search).get('upd') === 'noupd';
        resolve({
          ok: true,
          info: {
            hasUpdate: !noUpd,
            current: '1.3.0',
            latest: noUpd ? '1.3.0' : '1.4.0',
            notes: noUpd ? '' : '## NCL 1.3.0\n\n- 新增：启动器检查更新后可一键下载并安装\n- 优化：版本弹窗 Fabric 列表支持全量搜索\n- 修复：切换游戏目录后旧数据迁移入口\n\n[查看完整说明](https://github.com/911q2w3e1q/ncl/releases)',
            publishedAt: new Date().toISOString(),
            url: 'https://github.com/911q2w3e1q/ncl/releases/latest',
            asset: noUpd ? null : { name: 'NCL-1.3.0-win64.zip', size: 140000000, url: 'https://example.invalid/mock.zip' },
          },
        });
        break;
      }
      case 'updater:download': {
        let p = 0;
        const timer = setInterval(() => {
          p += Math.random() * 22;
          (mockListeners['launcher://up-progress'] || []).forEach((cb) => cb({ stage: 'update', percent: Math.min(99, Math.round(p)), speed: 3.5 * 1048576, received: Math.min(99, Math.round(p)) * 1.4e6, total: 1.4e8, message: `下载 NCL-1.3.0-win64.zip ${Math.min(99, Math.round(p))}%` }));
        }, 350);
        setTimeout(() => {
          clearInterval(timer);
          (mockListeners['launcher://up-progress'] || []).forEach((cb) => cb({ stage: 'done', percent: 100, message: '下载完成', received: 1.4e8, total: 1.4e8 }));
          resolve({ ok: true, file: '/预览模式/NCL-1.3.0-win64.zip', info: { latest: '1.3.0' } });
        }, 2600);
        break;
      }
      case 'updater:apply': resolve({ ok: true }); break;
      case 'download:search': {
        const opts = args[0] || {};
        if (opts.source === 'ftb' || opts.source === 'polymart') {
          const arr = mockExtraItems[opts.source] || [];
          const q = String(opts.query || '').toLowerCase();
          const items = arr.filter((m) => !q || (m.title + ' ' + m.summary).toLowerCase().includes(q))
            .map((m) => ({ ...m, source: opts.source, webOnly: true }));
          resolve({ source: opts.source, category: opts.category, total: items.length, items, webOnly: true });
          break;
        }
        if (opts.category === 'vanilla') {
          const rel = mockManifest.versions.filter((v) => v.type === 'release');
          resolve({
            source: opts.source, category: 'vanilla', total: rel.length,
            items: rel.slice(0, 12).map((v) => ({ id: v.id, source: 'modrinth', title: v.id, summary: 'Mojang 正式版', icon: '', author: 'Mojang', downloads: 0, tags: ['release'], versions: [v.id], updated: v.releaseTime, installed: !!v.installed, url: '' })),
          });
        } else {
          const src = opts.source === 'mrmirror' ? 'mrmirror' : 'modrinth';
          resolve({
            source: opts.source, category: opts.category, total: mockDLItems.length,
            items: mockDLItems.map((m) => ({ ...m, source: src })),
          });
        }
        break;
      }
      case 'download:detail': {
        const p = args[0] || {};
        resolve(p.source === 'ftb' || p.source === 'polymart'
          ? mockExtraDetail(p.source, p.id) : mockDLDetail(p.id, p.source));
        break;
      }
      case 'download:install': {
        const finish = () => resolve({ ok: true, result: { path: '/预览模式' } });
        if (typeof window !== 'undefined' && window.__SLOW_INSTALL__) {
          let pct = 0;
          mockState.__dlTimer = setInterval(() => {
            pct += 7;
            (mockListeners['launcher://dl-progress'] || []).forEach((cb) =>
              cb({ stage: 'downloading', percent: Math.min(100, pct), message: '正在下载原版游戏…', speed: 524288 }));
            if (pct >= 100) {
              clearInterval(mockState.__dlTimer); mockState.__dlTimer = null;
              finish();
            }
          }, 220);
        } else finish();
        break;
      }
      case 'versions:cancelInstall': {
        if (mockState.__dlTimer) { clearInterval(mockState.__dlTimer); mockState.__dlTimer = null; }
        (mockListeners['launcher://dl-progress'] || []).forEach((cb) =>
          cb({ stage: 'cancelled', message: '已取消安装', percent: 0, speed: 0 }));
        resolve({ ok: true });
        break;
      }
      case 'game:integrityCheck': {
        const slow = typeof window !== 'undefined' && window.__SLOW_INTEGRITY__;
        if (!slow) {
          resolve({ ok: true, versionId: (args[0] && args[0].versionId) || '1.20.1', total: 42, checked: 42, missing: 0, corrupted: 0, repaired: 0, failed: [] });
          break;
        }
        let pct = 0;
        mockState.__intTimer = setInterval(() => {
          pct += 10;
          (mockListeners['launcher://integrity-progress'] || []).forEach((cb) =>
            cb({ phase: 'item', label: `依赖库 #${Math.ceil(pct / 10)}`, done: Math.ceil(pct / 10), total: 10, repaired: Math.ceil(pct / 10), percent: Math.min(100, pct) }));
          if (pct >= 100) {
            clearInterval(mockState.__intTimer); mockState.__intTimer = null;
            resolve({ ok: true, versionId: '1.20.1', total: 42, checked: 42, missing: 2, corrupted: 0, repaired: 2, failed: [] });
          }
        }, 200);
        break;
      }
      case 'game:integrityCancel': {
        if (mockState.__intTimer) { clearInterval(mockState.__intTimer); mockState.__intTimer = null; }
        (mockListeners['launcher://integrity-progress'] || []).forEach((cb) =>
          cb({ stage: 'cancelled', message: '已取消完整性修复', percent: 0 }));
        resolve({ ok: true });
        break;
      }
      case 'mem:status': {
        const total = mockState.sysMemoryMB || 16384;
        const used = mockState.__memFreed ? Math.round(total * 0.42) : Math.round(total * 0.68);
        resolve({ platform: 'win32', totalMB: total, freeMB: total - used, usedMB: used, percent: Math.round((used / total) * 100), canOptimize: true });
        break;
      }
      case 'mem:optimize': {
        const total = mockState.sysMemoryMB || 16384;
        const beforeUsed = Math.round(total * 0.68);
        mockState.__memFreed = true;
        const afterUsed = Math.round(total * 0.42);
        resolve({ ok: true, before: { freeMB: total - beforeUsed }, after: { freeMB: total - afterUsed }, freedMB: beforeUsed - afterUsed });
        break;
      }
      case 'mem:scan': {
        resolve({ ok: true, supported: true, processes: [
          { pid: 9104, name: 'chrome.exe', mb: 1240.5, label: 'Chrome 浏览器', note: '结束会关闭 Chrome，请先保存网页' },
          { pid: 9320, name: 'Steam.exe', mb: 380.2, label: 'Steam 客户端', note: '结束会关闭 Steam（非游戏中）' },
          { pid: 9512, name: 'GoogleUpdate.exe', mb: 42.8, label: 'Google 更新程序', note: '后台更新，可安全结束' },
        ] });
        break;
      }
      case 'mem:clean': {
        const pids = (args[0] && args[0].pids) || [];
        resolve({ ok: true, killed: pids.length, skipped: 0 });
        break;
      }
      case 'cfg:readOptions': {
        const text = mockState.__optionsText || 'renderDistance:12\nfullscreen:true\nmaxFps:120\n';
        resolve({ ok: true, path: 'C:\\mock\\.minecraft\\options.txt', exists: true, text, view: {
          groups: [{ id: 'video', label: '视频', items: [{ id: 'renderDistance', label: '渲染距离', type: 'int', value: 12, unit: '区块' }] }],
          rawKeys: 3, unknownCount: 0,
        } });
        break;
      }
      case 'cfg:writeOptions': resolve({ ok: true, diff: [], bytes: 100 }); break;
      case 'cfg:optionsPreset': resolve({ ok: true, applied: '', diff: [{ id: 'renderDistance', before: '12', after: '8' }] }); break;
      case 'cfg:parseOptions': resolve({ ok: true, view: { groups: [], rawKeys: 0, unknownCount: 0 } }); break;
      case 'cfg:optionsPath': resolve({ ok: true, path: 'options.txt' }); break;
      case 'mods:depsAnalyze': resolve({ ok: true, total: 0, mods: [], missing: [], conflicts: [], duplicates: [], recommendations: [], healthy: true, empty: true }); break;
      case 'saves:insight': resolve({ ok: true, count: 0, worlds: [], totalBytes: 0, totalRegions: 0, unhealthy: 0 }); break;
      case 'world:analyze': resolve({ ok: true, worldDir: (args[0]&&args[0].worldDir)||'', name:'预览世界', totalBytes: 1562044928, fileCount: 412, regionFiles: 26, chunks: 4820,
        topBlocks:[{id:'minecraft:stone',count:182340},{id:'minecraft:dirt',count:96210},{id:'minecraft:grass_block',count:71380},{id:'minecraft:oak_log',count:8420},{id:'minecraft:water',count:5310}],
        topItems:[{id:'minecraft:diamond_pickaxe',count:12},{id:'minecraft:torch',count:486},{id:'minecraft:iron_ingot',count:92}], humanSize:'1.5 GB' }); break;
      case 'world:previewSlim': resolve({ ok: true, deleteCount: 318, freeBytes: 264241152, humanFree:'252 MB' }); break;
      case 'world:pickOutput': resolve({ ok: true, path:'/预览模式/导出' }); break;
      case 'world:apply': resolve({ ok: true, outDir:'/预览模式/导出/预览世界-edited', copiedFiles:412, steps:[{type:'edit',changedChunks:24,blockMatched:186,itemMatched:12}], errors:[] }); break;
      case 'world:detectMods': resolve({ ok: true,
        worldDir:(args[0]&&args[0].worldDir)||'', name:'极限世界',
        scanned:{ chunks:4820, regionFiles:26, blockIds:143, itemIds:97 },
        modsDir:'/预览模式/.minecraft/mods',
        lang:{ jars:12, entries:8421, mods:[
          {name:'暮色森林',jar:'TwilightForest-1.20.1.jar'},{name:'植物魔法',jar:'Botania-1.20.1-forge.jar'},
          {name:'等价交换',jar:'ProjectE-1.20.1.jar'},{name:'jei',jar:'jei-1.20.1.jar'}] },
        hasMods:true,
        modBlocks:[
          {id:'twilightforest:twilight_oak_log',kind:'block',ns:'twilightforest',path:'twilight_oak_log',count:1240,zh:'暮色橡木原木',en:'Twilight Oak Log',name:'暮色橡木原木',mod:'暮色森林',lang:'zh'},
          {id:'botania:mana_table',kind:'block',ns:'botania',path:'mana_table',count:8,zh:'魔力台',en:'Mana Table',name:'魔力台',mod:'植物魔法',lang:'zh'},
          {id:'twilightforest:twilight_grass_block',kind:'block',ns:'twilightforest',path:'twilight_grass_block',count:536,zh:'暮色草方块',en:'Twilight Grass Block',name:'暮色草方块',mod:'暮色森林',lang:'zh'},
          {id:'projecte:transmutation_table',kind:'block',ns:'projecte',path:'transmutation_table',count:2,zh:'',en:'Transmutation Table',name:'Transmutation Table',mod:'等价交换',lang:'en'},
          {id:'twilightforest:uncrafting_table',kind:'block',ns:'twilightforest',path:'uncrafting_table',count:1,zh:'',en:'',name:'',mod:'',lang:''},
        ],
        modItems:[
          {id:'twilightforest:fiery_sword',kind:'item',ns:'twilightforest',path:'fiery_sword',count:3,zh:'炽铁剑',en:'Fiery Sword',name:'炽铁剑',mod:'暮色森林',lang:'zh'},
          {id:'botania:mana_table',kind:'item',ns:'botania',path:'mana_table',count:6,zh:'魔力台',en:'Mana Table',name:'魔力台',mod:'植物魔法',lang:'zh'},
          {id:'projecte:philosopher_stone',kind:'item',ns:'projecte',path:'philosopher_stone',count:1,zh:'贤者之石',en:"Philosopher's Stone",name:'贤者之石',mod:'等价交换',lang:'zh'},
        ],
        namespaces:[
          {ns:'twilightforest',blocks:3,items:1,occurrences:1777},{ns:'botania',blocks:1,items:1,occurrences:14},
          {ns:'projecte',blocks:1,items:1,occurrences:3}] }); break;
      case 'backup:export': resolve({ ok: true, json: '{}', snapshot: {}, summary: { launcherVersion: '1.0.14', accounts: 0, instances: 0, sanitized: true } }); break;
      case 'backup:validate': resolve({ ok: true, data: { accounts: [], instances: [] }, warnings: [] }); break;
      case 'backup:import': resolve({ ok: true, applied: true, preview: {} }); break;
      case 'launch:preview': resolve({ ok: true, healthy: true, tokenCount: 0, segments: [], warnings: [], tips: [], memoryMB: 0 }); break;
      case 'log:readLatest': resolve({ ok: false, error: 'mock 环境无日志' }); break;
      case 'log:insight': resolve({ ok: true, lineCount: 0, counts: { info: 0, warn: 0, error: 0 }, clusters: [], timeline: [], performance: { sampleCount: 0 }, healthy: true, timeSpan: {} }); break;
      case 'java:supported': resolve({ ok: true, list: [{ major: 8, label: 'Java 8', note: '老版本' }, { major: 17, label: 'Java 17', note: '推荐' }, { major: 21, label: 'Java 21', note: '新版' }] }); break;
      case 'java:doctor': resolve({ ok: true, compatible: true, java: { major: 17, bits: 64 }, requirement: { reason: '需要 Java 17' }, warnings: [], tips: [] }); break;
      case 'bgm:config': {
        const cur = mockState.__bgm || (mockState.__bgm = { enabled: false, mode: 'shuffle', volume: 0.25, playOnLaunch: true, tracks: [] });
        if (args[0] && typeof args[0] === 'object') Object.assign(cur, args[0]);
        resolve({ ok: true, config: Object.assign({}, cur) }); break;
      }
      case 'bgm:pick': resolve({ ok: true, canceled: true, tracks: [] }); break;
      case 'roots:list': resolve({ ok: true, current: 'root-current', list: [{ id: 'root-current', dir: '/预览模式/.minecraft', alias: '当前目录', kind: 'external', addedAt: 1, lastUsedAt: 1, exists: true, versions: 3, mods: 12 }] }); break;
      case 'roots:add': resolve({ ok: true, canceled: true, exists: false }); break;
      case 'roots:remove': resolve({ ok: true, current: 'root-current' }); break;
      case 'roots:switch': resolve({ ok: true, dir: '/预览模式/.minecraft' }); break;
      case 'fav:list': {
        const versions = [{ id: '1.20.1', type: 'release', mc: '1.20.1', favorite: true }, { id: 'fabric-loader-0.16-1.20.1', type: 'release', mc: '1.20.1', loader: 'fabric', favorite: false }];
        resolve({ ok: true, versions, groups: { favorite: [versions[0]], release: [versions[1]], snapshot: [], loader: [], other: [] }, byMc: [] }); break;
      }
      case 'fav:toggle': resolve({ ok: true, favorite: true, count: 1 }); break;
      case 'script:generate': resolve({ ok: true, filename: '启动游戏.bat', ext: 'bat', content: '@echo off\r\njava -Xmx4G -jar game.jar\r\n', command: 'java -Xmx4G -jar game.jar' }); break;
      case 'script:save': resolve({ ok: true, canceled: true }); break;
      case 'pack:scan': resolve({ ok: true, mods: ['jei-1.20.1.jar', 'sodium-0.5.8.jar'], dir: '/预览模式/.minecraft', modsDir: '/预览模式/.minecraft/mods', size: 2097152, sizeLabel: '2.0 MB', suggestMc: '1.20.1', suggestLoader: '' }); break;
      case 'pack:export': resolve({ ok: true, canceled: true, count: 0 }); break;
      case 'loader:check': resolve({ ok: true, result: { ok: true, supported: true, loader: 'Fabric', installable: true, java: 17, note: '轻量' }, available: [{ key: 'fabric', label: 'Fabric', installable: true, note: '轻量' }] }); break;
      case 'home:get': resolve({ ok: true, isDefault: true, page: { title: 'NCL 启动器', blocks: [{ type: 'text', text: '欢迎使用' }] }, html: '<h1>NCL 启动器</h1><p>欢迎使用</p>' }); break;
      case 'home:save': resolve({ ok: true, html: '<h1>预览</h1>' }); break;
      case 'home:reset': resolve({ ok: true, html: '<h1>NCL 启动器</h1>' }); break;
      case 'flags:get': resolve({ ok: true, flags: { game: true, download: true, settings: true, wiki: true, online: true, manage: true, tools: true, bgm: true, favorites: true } }); break;
      case 'flags:set': resolve({ ok: true, flags: {} }); break;
      case 'help:list': resolve({ ok: true, categories: ['入门', '账号', '进阶'], articles: [{ id: 'start', title: '第一次启动游戏', category: '入门', tags: [] }] }); break;
      case 'help:get': resolve({ ok: true, article: { id: 'start', title: '第一次启动游戏', body: '安装版本后点启动', related: [] } }); break;
      case 'help:search': resolve({ ok: true, articles: [{ id: 'start', title: '第一次启动游戏', category: '入门', tags: [] }] }); break;
      case 'instance:pickRoot': resolve({ ok: false, canceled: true }); break;
      case 'instance:scanImport': resolve({ ok: true, items: [] }); break;
      case 'instance:import': resolve({ ok: false, error: '预览模式不可导入实例' }); break;
      default: resolve(null);
    }
  }, 120);
});
const mockOn = (channel, cb) => { (mockListeners[channel] = mockListeners[channel] || []).push(cb); };

const api = window.cube
  ? (ch, ...a) => window.cube.invoke(ch, ...a)
  : mockApi;
const onEvent = window.cube ? (ch, cb) => window.cube.on(ch, cb) : mockOn;

let state = {};
let manifestCache = null;
let installing = null;
let logLines = 0;
let currentPage = 'game';

const $ = (id) => document.getElementById(id);
const fmtBytes = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1024).toFixed(0) + ' KB');
const fmtSpeed = (s) => (s >= 1048576 ? (s / 1048576).toFixed(1) + ' MB/s' : (s / 1024).toFixed(0) + ' KB/s');

function toast(msg, ok = false) {
  const t = $('toast');
  t.textContent = msg;
  t.className = ok ? 'ok' : '';
  t.hidden = false;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => (t.hidden = true), 3600);
}

function drawAvatar(dataURL) {
  const canvas = $('avatar');
  const ctx = canvas.getContext('2d');
  const W = (canvas.width = 216), H = (canvas.height = 216);
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#f3f4f6'); g.addColorStop(1, '#e5e7eb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const img = new Image();
  img.onload = () => {
    ctx.imageSmoothingEnabled = false;
    const scale = 25, off = 8, size = 8 * scale;
    try {
      if (img.width < 64 || img.height < 64) {
        ctx.drawImage(img, 0, 0, img.width, img.height, off, off, size, size);
        return;
      }
      const s = img.width / 64;
      ctx.drawImage(img, 8 * s, 8 * s, 8 * s, 8 * s, off, off, size, size);
      if (img.height >= 64 * s) ctx.drawImage(img, 40 * s, 8 * s, 8 * s, 8 * s, off, off, size, size);
    } catch {}
  };
  img.onerror = () => {
    ctx.fillStyle = '#2a3448';
    ctx.font = '72px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', W / 2, H / 2 + 1);
  };
  img.src = dataURL || DEFAULT_SKINS.steve;
}

async function renderAccountCard() {
  const acc = state.selectedAccount;
  const nameEl = $('acc-name'), typeEl = $('acc-type'), uuidEl = $('acc-uuid'), texEl = $('acc-tex');
  if (!acc) {
    nameEl.textContent = '未登录';
    typeEl.textContent = '离线'; typeEl.className = 'badge badge-offline';
    uuidEl.textContent = '—';
    texEl.innerHTML =
      '<span class="tex-item">皮肤模型：<b>—</b></span>' +
      '<span class="tex-item">披风：<b>—</b></span>' +
      '<span class="tex-item" id="acc-api">接口：—</span>';
    $('btn-account').textContent = '登录账户';
    drawAvatar(DEFAULT_SKINS.steve);
    return;
  }
  nameEl.textContent = acc.name;
  const isYs = acc.type === 'yggdrasil';
  const isMs = acc.type === 'microsoft';
  typeEl.textContent = isMs ? '微软正版' : isYs ? 'LittleSkin' : '离线账户';
  typeEl.className = 'badge' + (isYs || isMs ? '' : ' badge-offline');
  uuidEl.textContent = acc.uuid;
  texEl.innerHTML =
    `<span class="tex-item">皮肤模型：<b>${acc.model === 'slim' ? 'Alex（纤细）' : acc.model === 'default' ? 'Steve（经典）' : '默认'}</b></span>` +
    `<span class="tex-item">披风：<b>${acc.capeUrl ? '已佩戴' : '无'}</b></span>` +
    `<span class="tex-item">上次登录：<b>${acc.lastLoginAt ? new Date(acc.lastLoginAt).toLocaleString('zh-CN', { hour12: false }) : '本地'}</b></span>` +
    '<span class="tex-item" id="acc-api"></span>';
  
  
  const apiEl = $('acc-api');
  if (apiEl) apiEl.textContent = '接口：' + (isMs ? 'Microsoft' : isYs ? acc.apiRoot : '离线模式');
  $('btn-account').textContent = '管理账户';
  let avatarData = null;
  try {
    if (acc.localHead) { const r = await api('skin:read', acc.localHead); if (r && r.ok) avatarData = r.dataURL; }
    else if (acc.localSkin) { const r = await api('skin:read', acc.localSkin); if (r && r.ok) avatarData = r.dataURL; }
    else if (acc.skinUrl) avatarData = await api('skin:fetch', acc.skinUrl);
  } catch {}
  drawAvatar(avatarData || DEFAULT_SKINS.steve);
}

function renderVersionCard() {
  const vid = state.settings.selectedVersionId;
  const inst = state.installed.find((v) => v.id === vid);
  $('ver-id').textContent = vid || '未选择版本';
  const curLoader = inst ? (inst.loader || (inst.fabric ? 'fabric' : 'vanilla')) : null;
  $('ver-type').textContent = curLoader ? (LOADER_LABELS[curLoader] || curLoader) : '—';
  const st = $('ver-status');
  if (!vid) { st.textContent = '请选择版本'; st.className = 'ver-status'; }
  else if (inst) { st.textContent = '已安装'; st.className = 'ver-status ok'; }
  else { st.textContent = '未安装（启动时自动下载）'; st.className = 'ver-status'; }
  $('launch-hint').textContent = vid ? `当前版本 ${vid}` : '未选择版本';
}

function sysMemMaxGB() {
  const sysMB = (state && state.sysMemoryMB) || 8192;
  return Math.max(2, Math.min(32, Math.floor((sysMB - 512) / 1024)));
}
function currentVS() {
  const st = state.settings || {};
  const vid = st.selectedVersionId;
  const g = st.global || {};
  const p = (vid && (st.perVersion || {})[vid]) || {};
  return { ...g, ...p };
}
function effectiveServerAddress() {
  const st = state.settings || {};
  const vid = st.selectedVersionId;
  const g = (st.global || {}).serverAddress || '';
  const p = ((vid && (st.perVersion || {})[vid]) || {}).serverAddress || '';
  return String(p).trim() || String(g).trim();
}
const RENDERER_LABELS = {
  default: '默认',
  opengl: 'OpenGL',
  vulkan: 'Vulkan',
  'opengl-software': '软件渲染',
};
function mcSupportsGraphicsBackendJS(vid) {
  if (!vid) return false;
  const snap = /^(\d{2})w(\d{2})/i.exec(vid);
  if (snap) {
    const yy = parseInt(snap[1], 10), ww = parseInt(snap[2], 10);
    return yy > 25 || (yy === 25 && ww >= 8);
  }
  const rel = /^(\d+)\.(\d+)(?:\.(\d+))?/.exec(vid);
  if (!rel) return false;
  const maj = parseInt(rel[1], 10), min = parseInt(rel[2], 10), pat = rel[3] ? parseInt(rel[3], 10) : 0;
  if (maj > 1) return true;
  if (maj === 1 && min > 21) return true;
  if (maj === 1 && min === 21 && pat >= 5) return true;
  return false;
}
function renderSettingsCard() {
  const vs = currentVS();
  const maxGB = sysMemMaxGB();
  const memGB = Math.max(1, Math.min(maxGB, Math.round((vs.memory || 2048) / 1024)));
  const slider = $('set-memory');
  slider.max = maxGB;
  slider.value = memGB;
  $('set-memory-val').textContent = memGB + ' GB';
  $('set-min-memory').value = vs.minMemory || 0;
  $('set-width').value = vs.width;
  $('set-height').value = vs.height;
  const wmode = vs.windowMode || 'window';
  $('set-window-mode').value = wmode;
  $('set-fullscreen').checked = (wmode === 'fullscreen');
  $('set-jvmargs').value = vs.jvmArgs || '';
  $('set-jvm-preset').value = vs.jvmPreset || 'none';
  $('set-gameargs').value = vs.gameArgs || '';
  $('set-language').value = vs.language || 'zh_cn';
  $('set-server-addr').value = vs.serverAddress || '';
  $('set-server-port').value = vs.serverPort || '';
  $('set-launcher-behavior').value = vs.launcherBehavior || 'keep';
  $('set-debug').checked = !!vs.debug;
  $('set-skip-verify').checked = !!vs.skipVerify;
  $('set-java-major').value = String(vs.javaMajor || 0);
  $('set-isolation').checked = !!vs.isolation;
  $('set-renderer').value = vs.renderer || 'default';
  const sv = (id, v) => { const el = $(id); if (el) el.value = v; };
  const sc = (id, v) => { const el = $(id); if (el) el.checked = !!v; };
  sv('set-gc-type', vs.gcType || 'default');
  sv('set-java-agent', vs.javaAgent || '');
  sv('set-process-priority', vs.processPriority || 'normal');
  sv('set-wrapper-command', vs.wrapperCommand || '');
  sv('set-env-vars', vs.envVars || '');
  sv('set-quick-play-mode', vs.quickPlayMode || 'off');
  sv('set-quick-play-target', vs.quickPlayTarget || '');
  const qpTarget = $('set-quick-play-target');
  if (qpTarget) qpTarget.disabled = (vs.quickPlayMode || 'off') === 'off';
  sc('set-demo-mode', vs.demoMode);
  sv('set-pre-launch', vs.preLaunchCommand || '');
  sv('set-post-exit', vs.postExitCommand || '');
  sc('set-log-to-file', vs.logToFile);
  sc('set-exit-launcher-on-game-exit', vs.exitLauncherOnGameExit);
  const curVid = (state.settings && state.settings.selectedVersionId) || '';
  const gsSupport = mcSupportsGraphicsBackendJS(curVid);
  const rSel = $('set-renderer');
  if (rSel) {
    for (const opt of rSel.options) {
      if (opt.value === 'opengl' || opt.value === 'vulkan') {
        if (!gsSupport) {
          opt.disabled = true;
          opt.textContent = (opt.value === 'opengl' ? 'OpenGL' : 'Vulkan') + '（需 1.21.5+，当前版本不可用）';
        } else {
          opt.disabled = false;
          opt.textContent = opt.value === 'opengl' ? 'OpenGL（兼容性最好）' : 'Vulkan（现代后端，需显卡支持）';
        }
      }
    }
  }
  const js = $('set-java-status');
  if (vs.javaPath) {
    js.textContent = vs.javaPath;
    js.title = vs.javaPath;
  } else {
    js.textContent = state.settings.selectedVersionId
      ? '自动匹配 / 缺失时自动下载'
      : '选择版本后自动匹配';
    js.title = '';
  }
  
  const javaText = vs.javaPath ? '手动指定' : '自动匹配';
  const rLabel = RENDERER_LABELS[vs.renderer || 'default'] || '默认';
  const wLabel = wmode === 'fullscreen' ? '全屏' : (wmode === 'borderless' ? '无边框' : `${vs.width} × ${vs.height}`);
  const bLabel = ({ keep: '保持', minimize: '最小化', close: '关闭' })[vs.launcherBehavior || 'keep'] || '保持';
  $('vsettings-summary').innerHTML =
    `<span class="ss-item">内存 <b>${memGB} GB</b></span><span class="ss-dot">·</span>` +
    `<span class="ss-item">Java <b>${javaText}</b></span><span class="ss-dot">·</span>` +
    `<span class="ss-item">窗口 <b>${wLabel}</b></span><span class="ss-dot">·</span>` +
    `<span class="ss-item">渲染器 <b>${rLabel}</b></span><span class="ss-dot">·</span>` +
    `<span class="ss-item">启动后 <b>${bLabel}</b></span>`;
  $('vsettings-version').textContent = state.settings.selectedVersionId ? `· ${state.settings.selectedVersionId}` : '';
  const curInst = state.installed.find((v) => v.id === state.settings.selectedVersionId);
  const curL = curInst ? (curInst.loader || (curInst.fabric ? 'fabric' : 'vanilla')) : 'vanilla';
  $('vs-loader-cur').textContent = LOADER_LABELS[curL] || (curL === 'vanilla' ? '原版' : curL);
  $('set-loader-mc').value = (curInst && curInst.mc) || (state.settings.selectedVersionId || '');
}
function openVSettingsModal() {
  renderSettingsCard();
  $('modal-vsettings').hidden = false;
}
function bindSettings() {
  const save = (patch) => {
    const vid = state.settings.selectedVersionId;
    if (vid) {
      api('settings:save', { perVersion: { [vid]: patch } }).then(() => {
        state.settings.perVersion = state.settings.perVersion || {};
        state.settings.perVersion[vid] = { ...(state.settings.perVersion[vid] || {}), ...patch };
      });
    } else {
      api('settings:save', { global: patch }).then(() => { Object.assign(state.settings.global, patch); });
    }
  };
  $('set-memory').addEventListener('input', (e) => {
    $('set-memory-val').textContent = e.target.value + ' GB';
  });
  $('set-memory').addEventListener('change', (e) => save({ memory: Number(e.target.value) * 1024 }));
  $('set-width').addEventListener('change', (e) => save({ width: Number(e.target.value) }));
  $('set-height').addEventListener('change', (e) => save({ height: Number(e.target.value) }));
  $('set-fullscreen').addEventListener('change', (e) => save({ fullscreen: e.target.checked, windowMode: e.target.checked ? 'fullscreen' : 'window' }));
  $('set-jvmargs').addEventListener('change', (e) => save({ jvmArgs: e.target.value }));
  $('set-isolation').addEventListener('change', (e) => save({ isolation: e.target.checked }));
  $('set-min-memory').addEventListener('change', (e) => save({ minMemory: Number(e.target.value) || 0 }));
  $('set-java-major').addEventListener('change', (e) => save({ javaMajor: Number(e.target.value) || 0 }));
  $('set-window-mode').addEventListener('change', (e) => save({ windowMode: e.target.value, fullscreen: e.target.value === 'fullscreen' }));
  $('set-jvm-preset').addEventListener('change', (e) => save({ jvmPreset: e.target.value }));
  $('set-gameargs').addEventListener('change', (e) => save({ gameArgs: e.target.value.trim() }));
  $('set-language').addEventListener('change', (e) => save({ language: e.target.value }));
  $('set-server-addr').addEventListener('change', (e) => save({ serverAddress: e.target.value.trim() }));
  $('set-server-port').addEventListener('change', (e) => save({ serverPort: e.target.value.trim() }));
  $('set-launcher-behavior').addEventListener('change', (e) => save({ launcherBehavior: e.target.value }));
  $('set-debug').addEventListener('change', (e) => save({ debug: e.target.checked }));
  $('set-skip-verify').addEventListener('change', (e) => save({ skipVerify: e.target.checked }));
  $('set-renderer').addEventListener('change', (e) => {
    const v = e.target.value;
    save({ renderer: v });
    const vid = (state.settings && state.settings.selectedVersionId) || '';
    if ((v === 'opengl' || v === 'vulkan') && !mcSupportsGraphicsBackendJS(vid)) {
      toast(`当前版本 ${vid || '未知'} 不支持渲染器选择（需 1.21.5+），将按游戏默认启动`);
    }
  });
  const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('change', fn); };
  on('set-gc-type', (e) => save({ gcType: e.target.value }));
  on('set-java-agent', (e) => save({ javaAgent: e.target.value.trim() }));
  on('set-process-priority', (e) => save({ processPriority: e.target.value }));
  on('set-wrapper-command', (e) => save({ wrapperCommand: e.target.value.trim() }));
  on('set-env-vars', (e) => save({ envVars: e.target.value }));
  on('set-quick-play-mode', (e) => {
    save({ quickPlayMode: e.target.value });
    const t = $('set-quick-play-target');
    if (t) t.disabled = e.target.value === 'off';
  });
  on('set-quick-play-target', (e) => save({ quickPlayTarget: e.target.value.trim() }));
  on('set-demo-mode', (e) => save({ demoMode: e.target.checked }));
  on('set-pre-launch', (e) => save({ preLaunchCommand: e.target.value.trim() }));
  on('set-post-exit', (e) => save({ postExitCommand: e.target.value.trim() }));
  on('set-log-to-file', (e) => save({ logToFile: e.target.checked }));
  on('set-exit-launcher-on-game-exit', (e) => save({ exitLauncherOnGameExit: e.target.checked }));
  $('btn-pick-java').addEventListener('click', async () => {
    const info = await api('dialog:pickJava');
    if (info) { toast(`已选择 Java ${info.major}`, true); save({ javaPath: info.path }); refresh(); }
  });
}

const ACCENTS = {
  pink:     { accent: '#ec4899', deep: '#db2777', tint: '#fdf2f8', border: '#fbcfe8' },
  red:      { accent: '#e5484d', deep: '#c93539', tint: '#fef2f2', border: '#fecaca' },
  orange:   { accent: '#f97316', deep: '#c2410c', tint: '#fff7ed', border: '#fed7aa' },
  yellow:   { accent: '#f59e0b', deep: '#b45309', tint: '#fffbeb', border: '#fde68a' },
  green:    { accent: '#22c55e', deep: '#15803d', tint: '#f0fdf4', border: '#bbf7d0' },
  cyan:     { accent: '#06b6d4', deep: '#0e7490', tint: '#ecfeff', border: '#a5f3fc' },
  blue:     { accent: '#3b82f6', deep: '#2563eb', tint: '#eff6ff', border: '#bfdbfe' },
  purple:   { accent: '#8b5cf6', deep: '#6d28d9', tint: '#f5f3ff', border: '#ddd6fe' },
  graphite: { accent: '#64748b', deep: '#475569', tint: '#f8fafc', border: '#cbd5e1' },
};
function applyAccent(name) {
  const a = ACCENTS[name] || ACCENTS.pink;
  const s = document.documentElement.style;
  s.setProperty('--accent', a.accent);
  s.setProperty('--accent-deep', a.deep);
  s.setProperty('--accent-tint', a.tint);
  s.setProperty('--accent-tint-border', a.border);
}

const MOCK_BG_DATAURI = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">' +
  '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">' +
  '<stop offset="0" stop-color="#1e3a8a"/><stop offset=".55" stop-color="#7c3aed"/><stop offset="1" stop-color="#ec4899"/>' +
  '</linearGradient></defs><rect width="1280" height="720" fill="url(%23sky)"/>' +
  '<circle cx="1050" cy="150" r="62" fill="#fde68a" opacity=".9"/>' +
  '<path d="M0 520 L180 380 L340 500 L520 350 L700 520 L880 420 L1060 540 L1280 440 L1280 720 L0 720 Z" fill="#0f172a" opacity=".82"/>' +
  '<path d="M0 600 L220 500 L420 610 L640 520 L900 620 L1120 540 L1280 610 L1280 720 L0 720 Z" fill="#020617" opacity=".9"/>' +
  '</svg>');

function applyTheme(g) {
  applyAccent((g && g.accent) || 'pink');
  const layer = $('bg-layer');
  if (!layer) return;
  const bg = (g && g.background) || '';
  if (!bg) { layer.hidden = true; layer.style.backgroundImage = 'none'; document.body.classList.remove('has-bg'); return; }
  const url = bg === 'mock:' ? MOCK_BG_DATAURI : `ncl-bg://bg/${encodeURIComponent(bg)}`;
  layer.hidden = false;
  layer.style.backgroundImage = `url("${url}")`;
  document.body.classList.add('has-bg');
}

function bgDisplayName(g) {
  const bg = (g && g.background) || '';
  if (!bg) return '默认背景';
  return (g && g.backgroundName) || bg;
}
const ACCOUNT_TYPE_LABELS = { offline: '离线', yggdrasil: 'LittleSkin', microsoft: '微软正版' };

let dlSchemaCache = null;      
let dlValues = null;           
let dlDirty = false;

function dlFieldHtml(f, val) {
  let ctrl = '';
  if (f.type === 'toggle') {
    ctrl = `<label class="set-toggle"><input type="checkbox" data-dl="${f.id}" ${val ? 'checked' : ''}/><span class="set-toggle-slider"></span></label>`;
  } else if (f.type === 'range') {
    ctrl = `<div class="dl-ctrl-range"><input type="range" data-dl="${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" value="${val}"/><b id="dlv-${f.id}">${fmtDlVal(f, val)}</b></div>`;
  } else if (f.type === 'number') {
    ctrl = `<div class="dl-ctrl-range"><input type="number" data-dl="${f.id}" min="${f.min}" max="${f.max}" step="${f.step}" value="${val}" style="width:120px"/><b id="dlv-${f.id}">${esc(f.unit || '')}</b></div>`;
  } else if (f.type === 'select') {
    ctrl = `<div class="dl-ctrl-select"><select data-dl="${f.id}">${(f.options || []).map((o) => `<option value="${esc(o[0])}" ${String(val) === String(o[0]) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>`;
  } else {
    ctrl = `<div class="dl-ctrl-text"><input type="text" data-dl="${f.id}" value="${esc(String(val == null ? '' : val))}" placeholder="${esc(f.def || '')}"/></div>`;
  }
  return `<div class="set-card dl-field ${f.expert ? 'dl-hidden dl-expert' : ''}" data-dlfield="${f.id}">
    <div class="set-info"><div class="set-name">${esc(f.label)}${f.expert ? '<span class="dl-field-badge">高级</span>' : ''}</div><div class="set-desc">${esc(f.desc)}</div></div>
    <div class="set-ctrl">${ctrl}</div>
  </div>`;
}

function fmtDlVal(f, val) {
  const n = Number(val);
  const step = Number(f.step || 1);
  const shown = step < 1 ? n.toFixed(1) : String(Math.round(n));
  return shown + (f.unit ? ' ' + f.unit : '');
}

function renderDownloadConsole() {
  const box = $('dl-console');
  if (!box || !dlSchemaCache || !dlValues) return;
  const { schema } = dlSchemaCache;
  box.innerHTML = schema.map((f) => dlFieldHtml(f, dlValues[f.id])).join('');
  bindDlFields();
}

function dlMarkDirty() {
  if (dlDirty) return;
  dlDirty = true;
  const s = $('dl-console-status'); if (s) { s.textContent = '有未保存的修改'; s.style.color = '#f0a020'; }
}

function bindDlFields() {
  const box = $('dl-console');
  box.querySelectorAll('[data-dl]').forEach((el) => {
    const id = el.dataset.dl;
    const f = dlSchemaCache.schema.find((x) => x.id === id);
    const handler = () => {
      let v;
      if (f.type === 'toggle') v = el.checked;
      else if (f.type === 'range' || f.type === 'number') v = Number(el.value);
      else v = el.value;
      dlValues[id] = v;
      if (f.type === 'range' || f.type === 'number') {
        const b = $('dlv-' + id); if (b) b.textContent = fmtDlVal(f, v);
      }
      if (f.type === 'range') el.style.setProperty('--range-pct', ((v - f.min) / (f.max - f.min) * 100) + '%');
      const card = el.closest('.dl-field'); if (card) card.classList.add('dl-dirty');
      dlMarkDirty();
    };
    el.addEventListener(f.type === 'toggle' || f.type === 'select' ? 'change' : 'input', handler);
    if (f.type === 'range') {
      const v = Number(el.value);
      el.style.setProperty('--range-pct', ((v - f.min) / (f.max - f.min) * 100) + '%');
    }
  });
}

async function dlSave() {
  try {
    const r = await api('settings:save', { global: { dl: dlValues } });
    Object.assign(state.settings.global, { dl: JSON.parse(JSON.stringify(dlValues)) });
    dlDirty = false;
    $('dl-console').querySelectorAll('.dl-field').forEach((c) => c.classList.remove('dl-dirty'));
    const s = $('dl-console-status'); if (s) { s.textContent = '✓ 已保存并生效'; s.style.color = '#16a34a'; }
    toast('下载设置已保存', true);
  } catch (e) {
    const s = $('dl-console-status'); if (s) { s.textContent = '保存失败：' + (e && e.message || e); s.style.color = '#e5484d'; }
    toast('保存失败：' + (e && e.message || e));
  }
}

async function dlInit() {
  if (dlSchemaCache) return; 
  try {
    const [s, v] = await Promise.all([api('dl:schema'), api('dl:get')]);
    if (!s || !s.ok) return;
    dlSchemaCache = { groups: s.groups || [], schema: s.schema || [] };
    dlValues = Object.assign({}, (v && v.values) || {});
    renderDownloadConsole();
  } catch (e) {  }
}

function bindDownloadConsole() {
  const adv = $('dl-show-advanced');
  if (adv) adv.onchange = () => {
    document.querySelectorAll('.dl-field.dl-expert').forEach((c) => c.classList.toggle('dl-hidden', !adv.checked));
  };
  const reset = $('dl-btn-reset');
  if (reset) reset.onclick = async () => {
    if (!window.confirm('确定把所有下载参数恢复为推荐默认值吗？')) return;
    try {
      const r = await api('dl:reset');
      dlValues = Object.assign({}, (r && r.values) || {});
      dlDirty = false;
      renderDownloadConsole();
      Object.assign(state.settings.global, { dl: JSON.parse(JSON.stringify(dlValues)) });
      const s = $('dl-console-status'); if (s) { s.textContent = '已恢复默认'; s.style.color = '#16a34a'; }
      toast('已恢复默认并生效', true);
    } catch (e) { toast('恢复失败：' + (e && e.message || e)); }
  };
  const saveBottom = $('dl-btn-save-bottom'); if (saveBottom) saveBottom.onclick = dlSave;
}

function renderSettingsPage() {
  if (!state || !state.settings) return;
  const g = state.settings.global || {};
  
  const maxGB = sysMemMaxGB();
  const memGB = Math.max(1, Math.min(maxGB, Math.round((g.memory || 2048) / 1024)));
  const spMem = $('sp-memory');
  spMem.max = maxGB;
  spMem.value = memGB;
  $('sp-memory-val').textContent = memGB + ' GB';
  const pct = ((memGB - 1) / (maxGB - 1)) * 100;
  spMem.style.setProperty('--range-pct', pct + '%');
  
  const js = $('sp-java-status');
  if (g.javaPath) { js.textContent = g.javaPath; js.title = g.javaPath; $('sp-btn-java-auto').hidden = false; }
  else { js.textContent = '自动匹配 / 缺失时自动下载'; js.title = ''; $('sp-btn-java-auto').hidden = true; }
  
  $('sp-width').value = g.width || 854;
  $('sp-height').value = g.height || 480;
  $('sp-fullscreen').checked = !!g.fullscreen;
  
  $('sp-jvmargs').value = g.jvmArgs || '';
  $('sp-isolation').checked = !!g.isolation;
  if ($('sp-auto-prereq')) $('sp-auto-prereq').checked = !!g.autoInstallPrereq;
  const effServer = effectiveServerAddress();
  $('sp-server').value = effServer;
  const sHint = $('sp-server-hint');
  if (sHint) {
    const vid = state.settings.selectedVersionId;
    const pv = (vid && (state.settings.perVersion || {})[vid]) || {};
    const hasVersionLevel = !!(pv.serverAddress || '').trim();
    sHint.hidden = !hasVersionLevel;
    sHint.textContent = hasVersionLevel
      ? `注意：版本 ${vid} 单独设置了自动进服地址（${pv.serverAddress}），会覆盖上面这个全局值`
      : '';
  }
  $('sp-mirror').checked = !!g.mirror;
  const cfKey = $('sp-cfkey');
  if (cfKey) cfKey.value = g.curseforgeApiKey || '';
  
  applyTheme(g);
  document.querySelectorAll('.set-swatch').forEach((b) => b.classList.toggle('active', b.dataset.accent === (g.accent || 'pink')));
  
  const bgName = $('sp-bg-name');
  if (bgName) { bgName.textContent = bgDisplayName(g); bgName.title = g.backgroundName || ''; }
  const bgReset = $('sp-btn-reset-bg');
  if (bgReset) bgReset.hidden = !g.background;
  
  $('sp-gameroot').textContent = state.gameRoot || '—';
  $('sp-gameroot').title = state.gameRoot || '';
  
  const prev = (state.settings.global || {}).gameRootPrev;
  const mig = $('sp-btn-migrate-root');
  if (mig) mig.hidden = !prev;
  $('sp-about-version').textContent = 'v' + (state.launcherVersion || '1.0.7');
  applyDistAuthorInfo();
  const memAuto = $('sp-mem-auto');
  if (memAuto) memAuto.checked = !!g.memoryOptimize;
  refreshMemStatus();

  const list = $('sp-account-list');
  const accs = state.accounts || [];
  if (!accs.length) list.innerHTML = '<span class="set-account-empty">尚未登录账户</span>';
  else {
    const cur = state.selectedAccount && state.selectedAccount.id;
    list.innerHTML = accs.map((a) => `
      <span class="set-account-chip${a.id === cur ? ' current' : ''}">
        ${esc(a.name)}<span class="sac-type">${ACCOUNT_TYPE_LABELS[a.type] || a.type}</span>
      </span>`).join('');
  }
  renderSaves();
  checkLangAssets();
}
function bindSettingsPage() {
  bindDownloadConsole();
  dlInit(); 

  const save = (patch, perVersionPatch) => api('settings:save', { global: patch, ...(perVersionPatch ? { perVersion: perVersionPatch } : {}) }).then(() => {
    Object.assign(state.settings.global, patch);
    if (perVersionPatch) {
      state.settings.perVersion = state.settings.perVersion || {};
      for (const [vid, cfg] of Object.entries(perVersionPatch)) {
        const cur = state.settings.perVersion[vid] = state.settings.perVersion[vid] || {};
        for (const [k, v] of Object.entries(cfg || {})) { if (v === null) delete cur[k]; else cur[k] = v; }
      }
    }
  });
  
  document.querySelectorAll('.set-rail-item').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('.set-rail-item').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.set-pane').forEach((p) => p.classList.toggle('active', p.dataset.spane === btn.dataset.scat));
    };
  });
  
  $('sp-memory').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    $('sp-memory-val').textContent = v + ' GB';
    e.target.style.setProperty('--range-pct', ((v - 1) / (Number(e.target.max) - 1)) * 100 + '%');
  });
  $('sp-memory').addEventListener('change', (e) => save({ memory: Number(e.target.value) * 1024 }));
  
  $('sp-btn-pick-java').addEventListener('click', async () => {
    const info = await api('dialog:pickJava');
    if (info) { toast(`已选择 Java ${info.major}`, true); await save({ javaPath: info.path }); refresh(); renderSettingsPage(); }
  });
  $('sp-btn-java-auto').addEventListener('click', async () => {
    await save({ javaPath: '' }); toast('已恢复自动匹配 Java', true); refresh(); renderSettingsPage();
  });
  const javaInstallBtn = $('sp-btn-java-install');
  if (javaInstallBtn) javaInstallBtn.addEventListener('click', async () => {
    const major = Number(($('sp-java-install-ver') || {}).value || 21);
    const st = $('sp-java-install-status');
    javaInstallBtn.disabled = true;
    if (st) st.textContent = `正在下载 Java ${major}…`;
    try {
      const r = await api('java:install', { major });
      if (r && r.ok) {
        const p = (r.result && r.result.major) || major;
        if (st) st.textContent = `Java ${p} 已安装`;
        toast(`Java ${p} 安装完成`, true);
      } else {
        if (st) st.textContent = '安装失败';
        toast('Java 安装失败：' + ((r && r.error) || '未知错误'), false);
      }
    } catch (e) {
      if (st) st.textContent = '安装失败';
      toast('Java 安装失败：' + e.message, false);
    } finally { javaInstallBtn.disabled = false; }
  });
  
  $('sp-width').addEventListener('change', (e) => save({ width: Number(e.target.value) || 854 }));
  $('sp-height').addEventListener('change', (e) => save({ height: Number(e.target.value) || 480 }));
  $('sp-fullscreen').addEventListener('change', (e) => save({ fullscreen: e.target.checked }));
  
  $('sp-jvmargs').addEventListener('change', (e) => save({ jvmArgs: e.target.value.trim() }));
  $('sp-isolation').addEventListener('change', (e) => save({ isolation: e.target.checked }));
  if ($('sp-auto-prereq')) $('sp-auto-prereq').addEventListener('change', (e) => {
    save({ autoInstallPrereq: e.target.checked });
    const fab = $('dl-fabric-api'); if (fab) fab.checked = e.target.checked;
  });
  $('sp-server').addEventListener('change', (e) => {
    const val = e.target.value.trim();
    const vid = state.settings.selectedVersionId;
    save({ serverAddress: val }, vid ? { [vid]: { serverAddress: null } } : undefined);
  });
  $('sp-mirror').addEventListener('change', (e) => save({ mirror: e.target.checked }));
  const cfKeyInput = $('sp-cfkey');
  if (cfKeyInput) {
    cfKeyInput.addEventListener('change', (e) => save({ curseforgeApiKey: e.target.value.trim() }));
  }
  
  document.querySelectorAll('.set-swatch').forEach((btn) => {
    btn.onclick = async () => {
      applyAccent(btn.dataset.accent);
      await save({ accent: btn.dataset.accent });
      document.querySelectorAll('.set-swatch').forEach((b) => b.classList.toggle('active', b === btn));
      toast('主题强调色已更新', true);
    };
  });
  
  $('sp-btn-pick-bg').addEventListener('click', async () => {
    const btn = $('sp-btn-pick-bg');
    btn.disabled = true; btn.textContent = '处理中…';
    try {
      const r = await api('theme:pickBackground');
      if (r && r.ok === false) { toast(r.error || '设置背景失败'); return; }
      if (r && r.canceled) return;
      Object.assign(state.settings.global, { background: r.background || '', backgroundName: r.backgroundName || '' });
      applyTheme(state.settings.global);
      $('sp-bg-name').textContent = bgDisplayName(state.settings.global);
      $('sp-bg-name').title = r.backgroundName || '';
      $('sp-btn-reset-bg').hidden = !r.background;
      toast('背景图片已更新', true);
    } finally { btn.disabled = false; btn.textContent = '更改背景…'; }
  });
  $('sp-btn-reset-bg').addEventListener('click', async () => {
    const r = await api('theme:resetBackground');
    if (r && r.ok === false) return toast(r.error || '恢复默认失败');
    Object.assign(state.settings.global, { background: '', backgroundName: '' });
    applyTheme(state.settings.global);
    $('sp-bg-name').textContent = '默认背景';
    $('sp-bg-name').title = '';
    $('sp-btn-reset-bg').hidden = true;
    toast('已恢复默认背景', true);
  });
  
  $('sp-btn-open-root').addEventListener('click', async () => {
    if (!state.gameRoot) return toast('尚未设置游戏目录');
    const r = await api('shell:openPath', state.gameRoot);
    if (r && r.ok === false) toast('打开文件夹失败：' + (r.error || '未知错误'));
  });
  
  $('sp-btn-change-root').addEventListener('click', async () => {
    const dir = await api('dialog:pickGameRoot');
    if (!dir) return;
    const r = await api('launcher:setGameRoot', dir);
    if (!r || !r.ok) return toast('切换目录失败：' + ((r && r.error) || '未知错误'));
    state = r.state || state;
    const carried = r.carried || [];
    const layoutTip = r.layout === 'pcl' ? '；已识别为 PCL 目录布局' : '';
    toast(carried.length
      ? `游戏目录已切换，${carried.join('、')}已一并搬入${layoutTip}`
      : '游戏目录已切换，重启后旧数据可通过「迁移旧数据」搬入' + layoutTip, true);
    renderSettingsPage();
  });
  
  $('sp-btn-migrate-root').addEventListener('click', async () => {
    const r = await api('launcher:migrateGameRoot');
    if (!r || !r.ok) return toast('迁移失败：' + ((r && r.error) || '未知错误'));
    state = r.state || state;
    toast('旧数据已迁移到新游戏目录', true);
    await refresh();
  });

  $('sp-btn-saves-refresh').addEventListener('click', () => renderSaves());
  $('sp-btn-saves-scan').addEventListener('click', () => scanOtherSaves());

  const langCheck = $('sp-btn-lang-check');
  if (langCheck) langCheck.addEventListener('click', () => checkLangAssets());
  const langRepair = $('sp-btn-lang-repair');
  if (langRepair) langRepair.addEventListener('click', () => repairLangAssets());
  const intCheck = $('sp-btn-integrity-check');
  if (intCheck) intCheck.addEventListener('click', () => runIntegrityCheckUI());
  const intCancel = $('sp-btn-integrity-cancel');
  if (intCancel) intCancel.addEventListener('click', () => cancelIntegrityUI());

  $('sp-btn-check-update').addEventListener('click', () => checkUpdate(true));

  const memAuto = $('sp-mem-auto');
  if (memAuto) memAuto.addEventListener('change', async () => {
    await save({ memoryOptimize: !!memAuto.checked });
    toast(memAuto.checked ? '已开启：启动游戏前自动释放内存' : '已关闭启动前内存优化', true);
  });
  const memOpt = $('sp-btn-mem-optimize');
  if (memOpt) memOpt.addEventListener('click', () => doMemOptimize());
  const memScan = $('sp-btn-mem-scan');
  if (memScan) memScan.addEventListener('click', () => scanMemProcesses());
  const memClean = $('sp-btn-mem-clean');
  if (memClean) memClean.addEventListener('click', () => cleanMemProcesses());
  const memAll = $('sp-btn-mem-select-all');
  if (memAll) memAll.addEventListener('click', () => {
    document.querySelectorAll('#mem-proc-list input[type=checkbox]').forEach((c) => { c.checked = true; });
    updateMemCleanHint();
  });

  $('sp-btn-open-account').addEventListener('click', () => openAccountModal());
}

async function checkLangAssets() {
  const el = $('sp-lang-status');
  if (!el) return { ok: false };
  el.textContent = '正在检测…';
  const r = await api('assets:check', {});
  if (!r || !r.ok) {
    el.textContent = '检测失败：' + ((r && r.error) || '未知错误');
    return { ok: false };
  }
  if (r.reason === 'no-index') {
    el.textContent = '这个版本没有资源索引（老版本自带语言文件），一般不会缺中文';
    return { ok: true, reason: 'no-index' };
  }
  if (r.targetInstalled) {
    el.textContent = '中文语言文件已就位（' + (r.installed || []).length + ' 个语言包）';
    return { ok: true, reason: 'ok' };
  }
  el.textContent = '缺少中文语言文件（zh_cn.json），点「补全中文」下载';
  return { ok: false, reason: 'missing', target: r.target };
}

async function repairLangAssets() {
  const el = $('sp-lang-status');
  if (!el) return;
  el.textContent = '正在补全…';
  const r = await api('assets:repair', {});
  if (!r || !r.ok) {
    el.textContent = '补全失败：' + ((r && r.error) || '未知错误');
    toast('补全中文失败：' + ((r && r.error) || '未知错误'), false);
    return;
  }
  el.textContent = '已补全 ' + (r.downloaded || 0) + ' 个语言文件';
  toast('中文语言资源已补全，重进游戏即为中文', true);
}

let integrityRunning = false;
function setIntegrityUI({ running, text, percent, showProgress }) {
  const status = $('sp-integrity-status');
  const checkBtn = $('sp-btn-integrity-check');
  const cancelBtn = $('sp-btn-integrity-cancel');
  const prog = $('int-progress');
  const fill = $('int-progress-fill');
  const ptext = $('int-progress-text');
  if (status && text != null) status.textContent = text;
  if (checkBtn) checkBtn.disabled = !!running;
  if (cancelBtn) cancelBtn.hidden = !running;
  if (prog && showProgress != null) prog.hidden = !showProgress;
  if (fill && percent != null) fill.style.width = Math.max(0, Math.min(100, percent)) + '%';
  if (ptext && text != null) ptext.textContent = text;
}
async function runIntegrityCheckUI() {
  if (integrityRunning) { toast('正在检查中，请稍候'); return; }
  integrityRunning = true;
  setIntegrityUI({ running: true, text: '正在检查游戏文件…', percent: 0, showProgress: true });
  let r;
  try {
    r = await api('game:integrityCheck', {});
  } catch (e) {
    r = { ok: false, error: (e && e.message) || String(e) };
  }
  integrityRunning = false;
  if (!r || !r.ok) {
    if (r && r.cancelled) {
      setIntegrityUI({ running: false, text: '已取消', showProgress: false });
      toast('已取消完整性修复');
      return;
    }
    const err = (r && r.error) || '检查失败';
    setIntegrityUI({ running: false, text: err, showProgress: false });
    toast('检查失败：' + err, false);
    return;
  }
  const total = (r.missing || 0) + (r.corrupted || 0);
  if (total === 0) {
    setIntegrityUI({ running: false, text: `检查通过（${r.checked || 0} 项全部正常）`, showProgress: false });
    toast('游戏文件完整，无需修复', true);
  } else {
    setIntegrityUI({ running: false, text: `已修复 ${r.repaired || 0} 项`, showProgress: false });
    toast(`已修复 ${r.repaired || 0} 项游戏文件`, true);
  }
}
async function cancelIntegrityUI() {
  const r = await api('game:integrityCancel', {});
  if (r && r.error) toast(r.error, false);
}

let memBusy = false;
function fmtMB(mb) {
  if (mb >= 1024) return (mb / 1024).toFixed(1) + ' GB';
  return Math.max(0, mb) + ' MB';
}
async function refreshMemStatus() {
  const fill = $('mem-bar-fill');
  const text = $('mem-text');
  if (!fill || !text) return;
  try {
    const m = await api('mem:status', {});
    if (!m) return;
    fill.style.width = Math.max(0, Math.min(100, m.percent || 0)) + '%';
    text.textContent = `已用 ${fmtMB(m.usedMB)} / ${fmtMB(m.totalMB)}（${m.percent || 0}%）`;
    text.title = m.canOptimize ? '支持释放工作集' : '当前系统不支持释放工作集（仅 Windows）';
  } catch (e) {
    text.textContent = '内存信息不可用';
  }
}
async function doMemOptimize() {
  if (memBusy) { toast('正在处理中，请稍候'); return; }
  memBusy = true;
  const status = $('sp-mem-status');
  const btn = $('sp-btn-mem-optimize');
  if (status) status.textContent = '正在释放内存…';
  if (btn) btn.disabled = true;
  try {
    const r = await api('mem:optimize', {});
    if (!r || !r.ok) {
      const why = (r && r.reason === 'unsupported') ? '当前系统不支持（仅 Windows）' : ((r && r.error) || '释放失败');
      if (status) status.textContent = why;
      toast('内存释放：' + why, false);
    } else {
      const t = `已释放约 ${fmtMB(r.freedMB || 0)} 内存`;
      if (status) status.textContent = t;
      toast(t, true);
      await refreshMemStatus();
    }
  } catch (e) {
    if (status) status.textContent = '释放失败：' + ((e && e.message) || '未知错误');
  } finally {
    memBusy = false;
    if (btn) btn.disabled = false;
  }
}
function renderMemProcList(procs) {
  const list = $('mem-proc-list');
  const bar = $('mem-clean-bar');
  if (!list || !bar) return;
  if (!procs || !procs.length) {
    list.innerHTML = '<div class="mem-proc-row"><span class="mem-proc-note">没有发现可安全清理的多余进程</span></div>';
    list.hidden = false;
    bar.hidden = true;
    return;
  }
  list.innerHTML = procs.map((p, i) => `
    <div class="mem-proc-row">
      <label><input type="checkbox" class="mem-proc-check" data-pid="${p.pid}" ${i === 0 ? '' : ''}/>
        <span class="mem-proc-name">${esc(p.label || p.name)}</span>
        <span class="mem-proc-note">${esc(p.note || '')}</span>
      </label>
      <span class="mem-proc-mb">${esc(p.mb || 0)} MB</span>
    </div>`).join('');
  list.hidden = false;
  bar.hidden = false;
  updateMemCleanHint();
}
function updateMemCleanHint() {
  const hint = $('mem-clean-hint');
  if (!hint) return;
  const n = document.querySelectorAll('#mem-proc-list .mem-proc-check:checked').length;
  hint.textContent = n ? `已选 ${n} 个进程` : '请勾选要结束的进程';
}
async function scanMemProcesses(opts) {
  const quiet = !!(opts && opts.quiet);
  const status = $('sp-mem-status');
  if (status && !quiet) status.textContent = '正在扫描…';
  try {
    const r = await api('mem:scan', {});
    if (!r || !r.ok) {
      if (status) status.textContent = '扫描失败：' + ((r && r.error) || '未知错误');
      return;
    }
    if (!r.supported) {
      if (status) status.textContent = r.reason || '当前系统不支持进程清理';
      renderMemProcList([]);
      return;
    }
    renderMemProcList(r.processes || []);
    if (status && !quiet) status.textContent = `发现 ${(r.processes || []).length} 个可清理进程（请勾选确认）`;
    document.querySelectorAll('#mem-proc-list .mem-proc-check').forEach((c) => {
      c.addEventListener('change', updateMemCleanHint);
    });
  } catch (e) {
    if (status) status.textContent = '扫描失败：' + ((e && e.message) || '未知错误');
  }
}
async function cleanMemProcesses() {
  const checked = Array.from(document.querySelectorAll('#mem-proc-list .mem-proc-check:checked'));
  if (!checked.length) { toast('请先勾选要清理的进程'); return; }
  const pids = checked.map((c) => Number(c.dataset.pid));
  const status = $('sp-mem-status');
  if (status) status.textContent = '正在清理…';
  try {
    const r = await api('mem:clean', { pids });
    if (!r || !r.ok) {
      if (status) status.textContent = '清理失败：' + ((r && r.error) || (r && r.reason) || '未知错误');
      toast('清理失败', false);
      return;
    }
    const msg = `已结束 ${r.killed || 0} 个进程${r.skipped ? `，跳过 ${r.skipped} 个` : ''}`;
    if (status) status.textContent = msg;
    toast(msg, true);
    await scanMemProcesses({ quiet: true });
    await refreshMemStatus();
  } catch (e) {
    if (status) status.textContent = '清理失败：' + ((e && e.message) || '未知错误');
  }
}

function fmtWorldTime(ms) {
  if (!ms) return '未知时间';
  try {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  } catch { return '未知时间'; }
}

async function renderSaves() {
  const list = $('sp-saves-list');
  if (!list) return;
  const r = await api('saves:detail', {});
  if (!r || !r.ok) {
    list.innerHTML = '<div class="saves-empty">读取存档失败：' + esc((r && r.error) || '未知错误') + '</div>';
    return;
  }
  $('sp-saves-dir').textContent = (r.gameDir ? r.gameDir + '\\saves' : '—');

  const sv = await api('saves:listServers', {});
  let serverBlock = '';
  if (sv && sv.ok) {
    if (!sv.exists) {
      serverBlock = '<div class="saves-empty" style="padding:10px 0">当前游戏目录没有 servers.dat，'
        + '游戏里的多人服务器列表会是空的。切换游戏目录或「从其他启动器导入」时会自动帮你搬。</div>';
    } else if (!(sv.servers || []).length) {
      serverBlock = '<div class="saves-empty" style="padding:10px 0">servers.dat 存在，但里面没有服务器条目。</div>';
    } else {
      serverBlock = '<div class="saves-servers-head">多人服务器列表（' + sv.servers.length + '）</div>'
        + sv.servers.map((s) => '<div class="saves-row">'
          + '<span class="saves-name">' + esc(s.name || '(未命名)') + '</span>'
          + '<span class="saves-meta">' + esc(s.address || '(无地址)') + (s.hidden ? ' · 隐藏' : '') + '</span>'
          + '</div>').join('');
    }
  }

  const worlds = r.worlds || [];
  if (!worlds.length) {
    list.innerHTML = serverBlock
      + '<div class="saves-empty">当前游戏目录里没有存档。如果你在别的启动器里玩过，先把游戏目录设成同一个，或用下面的「从其他启动器导入」把存档搬过来。</div>';
    return;
  }
  list.innerHTML = serverBlock + worlds.map((w) => {
    const tags = [];
    if (w.hardcore) tags.push('<span class="saves-tag hc">极限模式</span>');
    if (w.corrupted) tags.push('<span class="saves-tag warn">level.dat 读不出</span>');
    else if (w.oldLayout) tags.push('<span class="saves-tag warn">旧目录结构</span>');
    if (!w.hardcore && !w.corrupted && !w.oldLayout) tags.push('<span class="saves-tag">生存模式</span>');
    const ver = w.gameVersion ? w.gameVersion : '未知版本';
    const detail = [
      '难度 ' + esc(w.difficulty || '未知'),
      '模式 ' + esc(w.gameType || '未知'),
      '种子 ' + esc(w.seed || '—'),
      '游玩 ' + esc(w.playTimeText || '0 分钟'),
      '天数 ' + (w.dayCount || 0),
    ].join(' · ');
    return '<div class="saves-row">'
      + '<span class="saves-name">' + esc(w.levelName || w.name) + '</span>'
      + tags.join('')
      + '<span class="saves-meta">' + esc(ver) + ' · ' + esc(fmtWorldTime(w.lastPlayed)) + '</span>'
      + '<span class="saves-meta">' + detail + '</span>'
      + '</div>';
  }).join('');
}

async function scanOtherSaves() {
  const list = $('sp-saves-list');
  const r = await api('saves:scanOtherLaunchers', {});
  if (!r || !r.ok) return toast('扫描失败：' + ((r && r.error) || '未知错误'));
  const candidates = (r.candidates || []).filter((c) => c.exists && c.worldCount > 0);
  if (!candidates.length) {
    list.innerHTML = '<div class="saves-empty">没有在其他位置找到存档。可以点下面的按钮手动选择游戏目录。</div>';
    list.insertAdjacentHTML('beforeend',
      '<button class="btn-ghost btn-sm" id="sp-btn-saves-manual">手动选择目录…</button>');
    const mb = $('sp-btn-saves-manual');
    if (mb) mb.addEventListener('click', () => manualImport());
    return;
  }
  list.innerHTML = '<div class="saves-empty">在其他位置找到以下存档目录，勾选后导入：</div>'
    + candidates.map((c, i) => '<div class="saves-source">'
      + '<input type="checkbox" class="saves-src-cb" data-i="' + i + '" />'
      + '<span class="saves-name">' + esc(c.label) + '</span>'
      + '<span class="saves-meta">' + c.worldCount + ' 个存档 · ' + esc(c.savesDir) + '</span>'
      + '<button class="btn-ghost btn-sm" data-import="' + i + '">导入</button>'
      + '</div>').join('');
  list.querySelectorAll('[data-import]').forEach((btn) => {
    btn.addEventListener('click', () => doImport(candidates[Number(btn.dataset.import)]));
  });
  const mb = list.querySelector('#sp-btn-saves-manual');
  if (mb) mb.addEventListener('click', () => manualImport());
  list.insertAdjacentHTML('beforeend', '<button class="btn-ghost btn-sm" id="sp-btn-saves-manual">手动选择目录…</button>');
  const m2 = $('sp-btn-saves-manual');
  if (m2) m2.addEventListener('click', () => manualImport());
}

async function manualImport() {
  const dir = await api('saves:pickOtherRoot');
  if (!dir) return;
  const list = $('sp-saves-list');
  const info = await api('saves:list', { gameDir: dir });
  if (!info || !info.ok) return toast('读取失败：' + ((info && info.error) || '未知错误'));
  const worlds = info.worlds || [];
  if (!worlds.length) return toast('该目录里没有存档');
  list.innerHTML = '<div class="saves-empty">来自 ' + esc(dir) + '，勾选后导入：</div>'
    + worlds.map((w, i) => '<div class="saves-source">'
      + '<input type="checkbox" class="saves-world-cb" data-n="' + esc(w.name) + '" ' + (i < 99 ? 'checked' : '') + ' />'
      + '<span class="saves-name">' + esc(w.levelName || w.name) + '</span>'
      + (w.hardcore ? '<span class="saves-tag hc">极限模式</span>' : '')
      + '<span class="saves-meta">' + esc(w.gameVersion || '未知版本') + '</span>'
      + '</div>').join('')
    + '<button class="btn btn-sm" id="sp-btn-saves-do-import">导入所选</button>';
  const doBtn = $('sp-btn-saves-do-import');
  if (doBtn) doBtn.addEventListener('click', () => doImport({ path: dir }, true));
}

async function doImport(candidate, pickWorlds) {
  if (!candidate || !candidate.path) return;
  let names = null;
  if (pickWorlds) {
    names = [];
    document.querySelectorAll('.saves-world-cb:checked').forEach((cb) => names.push(cb.dataset.n));
    if (!names.length) return toast('请至少勾选一个存档');
  }
  let dest = (state && state.gameDir) || (state && state.gameRoot) || '';
  if (!dest) {
    const cur = await api('saves:list', {});
    if (cur && cur.ok) dest = cur.gameDir || '';
  }
  const r = await api('saves:import', { srcRoot: candidate.path, destRoot: dest, names });
  if (!r || !r.ok) return toast('导入失败：' + ((r && r.error) || '未知错误'));
  const imp = r.imported || [];
  const skip = r.skipped || [];
  const extras = r.extras || [];
  let msg = imp.length ? '已导入 ' + imp.length + ' 个存档' : '没有可导入的新存档';
  if (skip.length) msg += '，跳过 ' + skip.length + ' 个同名存档';
  if (extras.length) msg += '；已一并搬入 ' + extras.join('、');
  toast(msg, true);
  await renderSaves();
}

const up = { checking: false, downloading: false, info: null };
function fmtUpdateNotes(md) {
  
  const lines = String(md || '').split(/\r?\n/);
  const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inline = (s) => escHtml(s)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="#" data-url="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  const out = [];
  let inList = false;
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (/^\s*[-*]\s+/.test(line)) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${inline(line.replace(/^\s*[-*]\s+/, ''))}</li>`);
      continue;
    }
    if (inList) { out.push('</ul>'); inList = false; }
    if (!line.trim()) continue;
    if (/^#{1,4}\s+/.test(line)) out.push(`<div class="un-h">${inline(line.replace(/^#{1,4}\s+/, ''))}</div>`);
    else out.push(`<p>${inline(line)}</p>`);
  }
  if (inList) out.push('</ul>');
  return out.join('') || '<p class="dim">该版本没有提供说明</p>';
}
async function checkUpdate(manual) {
  if (up.checking || up.downloading) return;
  up.checking = true;
  const btn = $('sp-btn-check-update');
  if (btn) { btn.disabled = true; btn.textContent = '检查中…'; }
  try {
    const r = await api('updater:check');
    if (!r || r.ok === false) { toast('检查更新失败：' + ((r && r.error) || '未知错误')); return; }
    up.info = r.info;
    if (!r.info.hasUpdate) {
      if (manual !== false) toast(`当前已是最新版本 v${r.info.current}`, true);
      return;
    }
    openUpdateModal(r.info);
  } catch (e) {
    toast('检查更新失败：' + ((e && e.message) || e));
  } finally {
    up.checking = false;
    if (btn) { btn.disabled = false; btn.textContent = '检查更新'; }
  }
}
function openUpdateModal(info) {
  up.info = info;
  up.updateReady = false;
  $('um-cur').textContent = 'v' + (info.current);
  $('um-new').textContent = 'v' + info.latest;
  $('um-notes').innerHTML = fmtUpdateNotes(info.notes);
  
  $('um-notes').onclick = (e) => {
    const a = e.target.closest('a[data-url]');
    if (a) { e.preventDefault(); api('shell:openExternal', a.dataset.url); }
  };
  const asset = $('um-asset');
  asset.textContent = info.asset ? `${info.asset.name} · ${fmtBytes(info.asset.size)}` : '未找到适用于本平台的安装包';
  const dlBtn = $('um-btn-download');
  dlBtn.disabled = !info.asset;
  dlBtn.textContent = info.asset ? '下载并安装' : '无可用安装包';
  $('um-progress').hidden = true;
  $('um-open').onclick = () => api('shell:openExternal', info.url);
  $('modal-update').hidden = false;
}
function bindUpdateModal() {
  const btn = $('um-btn-download');
  btn.onclick = async () => {
    if (up.downloading) return;
    if (up.updateReady) {
      btn.disabled = true; btn.textContent = '正在重启…';
      const ar = await api('updater:apply');
      if (ar && ar.ok === false) {
        toast('安装失败：' + (ar.error || '未知错误'));
        btn.disabled = false; btn.textContent = '立即重启并安装';
      }
      return;
    }
    up.downloading = true;
    btn.disabled = true; btn.textContent = '下载中 0%';
    $('um-progress').hidden = false;
    $('um-pfill').style.width = '0%';
    $('um-ptext').textContent = '正在连接…';
    try {
      const r = await api('updater:download');
      if (!r || !r.ok) {
        toast('下载失败：' + ((r && r.error) || '未知错误'));
        btn.textContent = '重试下载';
        btn.disabled = false;
        return;
      }
      $('um-pfill').style.width = '100%';
      $('um-ptext').textContent = '下载完成，可以安装了';
      up.updateReady = true;
      btn.textContent = '立即重启并安装';
      btn.disabled = false;
    } catch (e) {
      toast('下载失败：' + ((e && e.message) || e));
      btn.textContent = '重试下载';
      btn.disabled = false;
    } finally {
      up.downloading = false;
    }
  };
  onEvent('launcher://up-progress', (p) => {
    if ($('modal-update').hidden) return;
    if (p.stage === 'error') { $('um-ptext').textContent = p.message || '下载出错'; return; }
    $('um-pfill').style.width = (p.percent || 0) + '%';
    $('um-ptext').textContent = `${p.message || ''}${p.speed ? ' · ' + fmtSpeed(p.speed) : ''}`;
    const btn = $('um-btn-download');
    if (btn && up.downloading) btn.textContent = `下载中 ${p.percent || 0}%`;
  });
}

let verTab = 'installed';
let verSearch = '';
const LOADER_TABS = ['fabric', 'forge', 'neoforge', 'quilt', 'optifine', 'legacyfabric', 'cleanroom', 'liteloader'];
const LOADER_LABELS = { fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt', optifine: 'OptiFine', legacyfabric: 'Legacy Fabric', cleanroom: 'Cleanroom', liteloader: 'LiteLoader' };
let loaderCatalogCache = null;
async function getLoaderCatalog() {
  if (!loaderCatalogCache) {
    const r = await api('versions:loaderCatalog');
    loaderCatalogCache = (r && r.ok && r.catalog) || {};
  }
  return loaderCatalogCache;
}
async function pickLoaderVersion(loader, mc, defaultVer) {
  const label = LOADER_LABELS[loader] || loader;
  let want = String(defaultVer || '').trim();
  let list = [];
  let recommend = want;
  try {
    const cat = await getLoaderCatalog();
    const vers = await api('versions:loaderVersions', { loader, mc });
    list = (vers && vers.ok && vers.versions) || [];
    recommend = (cat[loader] || {})[mc] || list[0] || want;
  } catch (_) {  }
  if (list.length) {
    const tip = `为 ${mc} 选择 ${label} 版本（可直接输入其它版本号）：\n推荐版本：${recommend}`;
    const picked = window.prompt(tip, want || recommend);
    if (picked == null) return null; 
    want = String(picked).trim();
  }
  return want || recommend;
}

function openVersionModal() { $('modal-version').hidden = false; loadVerList(); }
function closeModal(id) { $(id).hidden = true; }
function openModal(id) { $(id).hidden = false; }

async function loadVerList() {
  if (!manifestCache) manifestCache = await api('versions:manifest');
  const installedIds = new Set(state.installed.map((v) => v.id));
  
  const loaderInstalledMC = (loader) => new Set(
    state.installed.filter((v) => (v.loader || (v.fabric ? 'fabric' : null)) === loader && v.mc).map((v) => v.mc)
  );
  
  const loaderInstanceOf = (loader, mc) => {
    const hit = state.installed.find((v) =>
      (v.loader || (v.fabric ? 'fabric' : null)) === loader && v.mc === mc);
    return hit ? hit.id : '';
  };
  let list = [];
  if (verTab === 'installed') {
    
    
    
    
    
    list = state.installed.map((v) => ({
      id: v.id,
      type: 'installed',
      loaderKind: v.loader || (v.fabric ? 'fabric' : ''),
      time: v.time,
      installed: true,
    }));
  } else if (LOADER_TABS.includes(verTab)) {
    
    const catalog = await getLoaderCatalog();
    const catMap = catalog[verTab] || {};
    const installedMC = loaderInstalledMC(verTab);
    list = manifestCache.versions
      .filter((v) => v.type === 'release' || v.type === 'snapshot')
      .slice(0, 400)
      .map((v) => ({
        ...v,
        type: verTab,
        installed: installedMC.has(v.id),
        loaderVer: catMap[v.id] || '',
        loaderInstance: installedMC.has(v.id) ? loaderInstanceOf(verTab, v.id) : '',
      }));
  } else if (verTab === 'old') {
    list = manifestCache.versions.filter((v) => v.type.startsWith('old_'));
  } else {
    list = manifestCache.versions.filter((v) => v.type === verTab);
  }
  if (verSearch) list = list.filter((v) => v.id.includes(verSearch));
  const box = $('ver-list');
  if (!list.length) { box.innerHTML = '<div class="ver-empty">没有匹配的版本</div>'; return; }
  box.innerHTML = '';
  for (const v of list) {
    const row = document.createElement('div');
    row.className = 'ver-row';
    
    const shownType = v.loaderKind || v.type;
    const typeLabel = v.loaderKind
      ? LOADER_LABELS[v.loaderKind]
      : ({ release: '正式版', snapshot: '快照', old_beta: 'Beta', old_alpha: 'Alpha', fabric: 'Fabric', forge: 'Forge', neoforge: 'NeoForge', quilt: 'Quilt', installed: '已安装' }[v.type] || v.type);
    const inst = installedIds.has(v.id);
    const sel = state.settings.selectedVersionId === v.id;
    const displayNames = (state.settings && state.settings.versionDisplayNames) || {};
    const alias = displayNames[v.id] || (v.loaderInstance && displayNames[v.loaderInstance]) || '';
    row.innerHTML =
      `<span class="vname">${esc(alias || v.id)}${alias ? ` <span class="dim" style="font-weight:400;font-size:11px">(${esc(v.id)})</span>` : ''}</span>` +
      `<span class="vtype ${shownType}">${typeLabel}</span>` +
      `<span class="vmeta">${(v.releaseTime || v.time || '').slice(0, 10)}${v.loaderVer ? ` · ${LOADER_LABELS[v.type]} ${v.loaderVer}` : ''}${sel ? ' · <b style="color:#93c5fd">当前选择</b>' : ''}</span>` +
      `<span class="vstate">${inst ? '已装' : ''}</span>`;
    const btn = document.createElement('button');
    btn.className = 'btn';
    const delTarget = (v.type === 'installed' || v.installed) ? (v.loaderInstance || v.id) : '';
    const del = document.createElement('button');
    del.className = 'btn-ghost btn-sm ver-del';
    del.textContent = '删除';
    del.title = `删除版本 ${delTarget}`;
    del.style.marginLeft = '6px';
    del.onclick = async () => {
      if (!delTarget) return;
      const label = LOADER_LABELS[v.loaderKind] || '原版';
      if (!window.confirm(`确定删除 ${label} 版本「${delTarget}」吗？\n\n该版本的 jar、依赖库与配置都会被移除，此操作不可撤销。`)) return;
      del.disabled = true;
      del.textContent = '删除中…';
      const r = await api('versions:delete', delTarget);
      if (r && r.ok !== false && (!r || !r.error)) {
        toast(`已删除 ${delTarget}`, true);
        if (state.settings.selectedVersionId === delTarget) {
          await api('versions:select', null);
        }
        await refresh();
        loadVerList();
      } else {
        del.disabled = false;
        del.textContent = '删除';
        toast((r && r.error) || '删除失败', false);
      }
    };
    if (delTarget) {
      const rename = document.createElement('button');
      rename.className = 'btn-ghost btn-sm';
      rename.textContent = alias ? '改名' : '起名';
      rename.title = '给这个版本起个好记的名字（不影响启动）';
      rename.style.marginLeft = '6px';
      rename.onclick = async () => {
        const cur = alias || v.id;
        const name = window.prompt(`给版本「${v.id}」起个显示名（留空恢复默认）：`, cur === v.id ? '' : cur);
        if (name === null) return;
        const r = await api('versions:setDisplayName', { versionId: v.id, name: name.trim() });
        if (r && r.ok) {
          toast(name.trim() ? `已改名为「${name.trim()}」` : '已恢复默认名称', true);
          await refresh(); loadVerList();
        } else toast((r && r.error) || '改名失败', false);
      };
      row.appendChild(rename);
    }
    if (LOADER_TABS.includes(v.type)) {
      
      const label = LOADER_LABELS[v.type];
      if (v.installed) {
        
        
        btn.textContent = `已装 ${label}`;
        btn.onclick = async () => {
          const target = v.loaderInstance || v.id;
          await api('versions:select', target);
          closeModal('modal-version');
          await refresh();
          toast(`已切换到 ${target}`, true);
        };
        const more = document.createElement('button');
        more.className = 'btn-ghost btn-sm';
        more.style.marginLeft = '6px';
        more.textContent = '装其它版本';
        more.onclick = async () => {
          const want = await pickLoaderVersion(v.type, v.id, v.loaderVer || '');
          if (want == null) return; 
          const orig = more.textContent;
          more.disabled = true; more.textContent = '0%';
          installing = { id: v.id, btn: more, label: orig };
          const r = v.type === 'fabric'
            ? await api('versions:installFabric', { mc: v.id, version: want })
            : await api('versions:installLoader', { loader: v.type, mc: v.id, version: want });
          installing = null;
          if (r && r.ok) {
            toast(`${v.id} ${label} ${want} 安装完成`, true);
            const newId = (r.result && r.result.id) || r.id;
            if (newId) await api('versions:select', newId);
            await refresh(); loadVerList();
          } else {
            more.disabled = false; more.textContent = orig;
            toast((r && r.cancelled) ? '已取消安装' : ((r && r.error) || '安装失败'));
          }
        };
        row.appendChild(btn);
        row.appendChild(more);
        if (delTarget) row.appendChild(del);
        box.appendChild(row);
        continue;
      } else {
        btn.textContent = '选择';
        btn.onclick = async () => {
          const want = await pickLoaderVersion(v.type, v.id, v.loaderVer || '');
          if (want == null) return; 
          btn.disabled = true; btn.textContent = '0%';
          installing = { id: v.id, btn, label: '选择' };
          const r = v.type === 'fabric'
            ? await api('versions:installFabric', { mc: v.id, version: want })
            : await api('versions:installLoader', { loader: v.type, mc: v.id, version: want });
          installing = null;
          if (r && r.ok) {
            toast(`${v.id} ${label} ${want} 安装完成`, true);
            const newId = (r.result && r.result.id) || r.id || v.loaderInstance;
            if (newId) await api('versions:select', newId);
            await refresh(); loadVerList();
          } else {
            btn.disabled = false; btn.textContent = '选择';
            toast((r && r.cancelled) ? '已取消安装' : ((r && r.error) || '安装失败'));
          }
        };
      }
    } else if (inst) {
      btn.textContent = '选择';
      btn.onclick = async () => { await api('versions:select', v.id); closeModal('modal-version'); await refresh(); };
    } else {
      btn.textContent = '安装';
      btn.onclick = async () => {
        btn.disabled = true; btn.textContent = '0%';
        installing = { id: v.id, btn };
        const r = await api('versions:install', v.id);
        installing = null;
        if (r && r.ok) { toast(`${v.id} 安装完成`, true); await api('versions:select', v.id); closeModal('modal-version'); await refresh(); }
        else { toast(r.error); btn.disabled = false; btn.textContent = '安装'; }
      };
    }
    row.appendChild(btn);
    if (delTarget) row.appendChild(del);
    box.appendChild(row);
  }
}

function openAccountModal() {
  $('modal-account').hidden = false;
  renderAccountList();
  if (window.AccountSettings) window.AccountSettings.onTabOpen();
}
function visibleAccounts() {
  const show = window.AccountSettings ? window.AccountSettings.isShowHidden() : false;
  return (state.accounts || []).filter((a) => show || !a.hidden);
}
function renderAccountSwitch() {
  const sel = $('acc-switch');
  if (!sel) return;
  const list = visibleAccounts();
  const cur = state.selectedAccount ? state.selectedAccount.id : '';
  sel.innerHTML = list.length
    ? list.map((a) => `<option value="${esc(a.id)}"${a.id === cur ? ' selected' : ''}>${esc(a.name)}${a.group ? ' · ' + esc(a.group) : ''}</option>`).join('')
    : '<option value="">未登录账户</option>';
  sel.onchange = async () => {
    if (!sel.value) return;
    await api('account:select', sel.value);
    await refresh();
  };
}
function renderAccountList() {
  const wrap = $('account-list-wrap');
  const list = $('account-list');
  const accs = visibleAccounts();
  renderAccountSwitch();
  if (!accs.length) { wrap.hidden = true; return; }
  wrap.hidden = false;
  list.innerHTML = '';
  for (const a of accs) {
    const row = document.createElement('div');
    row.className = 'acc-row' + (state.selectedAccount && state.selectedAccount.id === a.id ? ' sel' : '');
    row.innerHTML = `<span class="aname">${esc(a.name || '')}${a.locked ? ' 🔒' : ''}${a.hidden ? ' 👁' : ''}</span><span class="atype">${a.type === 'yggdrasil' ? 'LittleSkin' : a.type === 'microsoft' ? '微软正版' : '离线'}${a.group ? ' · ' + esc(a.group) : ''}${a.note ? ' · ' + esc(a.note) : ''} · ${String(a.uuid || '').slice(0, 8)}…</span>`;
    const acts = document.createElement('div');
    acts.className = 'arow-actions';
    if (!(state.selectedAccount && state.selectedAccount.id === a.id)) {
      const sel = document.createElement('button');
      sel.className = 'btn-ghost btn-sm'; sel.textContent = '切换';
      sel.onclick = async () => { await api('account:select', a.id); await refresh(); renderAccountList(); };
      acts.appendChild(sel);
    }
    if (!a.locked) {
      const del = document.createElement('button');
      del.className = 'btn-ghost btn-sm'; del.textContent = '删除';
      del.onclick = async () => {
        const r = await api('account:remove', a.id);
        if (r && r.ok === false) { toast(r.error || '删除失败'); return; }
        await refresh(); renderAccountList();
      };
      acts.appendChild(del);
    }
    row.appendChild(acts);
    list.appendChild(row);
  }
}

function setLaunchButton(mode) {
  const btn = $('btn-launch'), txt = $('btn-launch-text'), prog = $('launch-progress');
  if (mode === 'running') { btn.classList.add('running'); btn.disabled = false; txt.textContent = '结束游戏'; prog.hidden = true; }
  else if (mode === 'installing') { btn.classList.remove('running'); btn.disabled = true; txt.textContent = '下载中…'; prog.hidden = false; }
  else if (mode === 'busy') { btn.classList.remove('running'); btn.disabled = true; txt.textContent = '启动中…'; prog.hidden = true; }
  else { btn.classList.remove('running'); btn.disabled = false; txt.textContent = '开始游戏'; prog.hidden = true; }
}
function appendLog(line) {
  const box = $('log-box');
  box.textContent += line + '\n';
  box.scrollTop = box.scrollHeight;
  logLines++;
  $('log-count').textContent = `(${logLines} 行)`;
  
  if (!state.running && line && !/^\s*\[NCL\]/.test(String(line))) {
    state.running = true; setLaunchButton('running');
  }
}

let launching = false;
async function onLaunchClick() {
  if (launching) return;
  if (state.running) { await api('game:stop'); return; }
  if (!state.selectedAccount) { toast('请先登录账户'); openAccountModal(); return; }
  const vid = state.settings.selectedVersionId;
  if (!vid) { toast('请先选择版本'); openVersionModal(); return; }
  const installed = state.installed.some((v) => v.id === vid);
  launching = true;
  try {
    if (!installed) {
      setLaunchButton('installing');
      $('ip-text').textContent = '准备下载…';
      const ir = await api('versions:install', vid);
      if (!ir.ok) { toast('安装失败：' + ir.error); setLaunchButton('idle'); return; }
      await refresh();
    }
    setLaunchButton('busy');
    const r = await api('game:launch', vid);
    if (!r.ok) { toast('启动失败：' + r.error); setLaunchButton('idle'); return; }
    
  } catch (e) {
    toast('启动失败：' + ((e && e.message) || e));
    setLaunchButton('idle');
  } finally {
    launching = false;
  }
}

function resetInstallBtn() {
  if (installing && installing.btn) {
    installing.btn.disabled = false;
    installing.btn.textContent = installing.label || '安装';
  }
}
function onProgress(p) {
  if (p.stage === 'cancelled') {
    toast('已取消安装');
    setLaunchButton('idle');
    resetInstallBtn();
    installing = null;
    $('install-progress').hidden = true;
    return;
  }
  if (p.stage === 'error') {
    toast(p.message);
    setLaunchButton('idle');
    resetInstallBtn();
    installing = null;
    $('install-progress').hidden = true;
    return;
  }
  const pct = p.percent || 0;
  $('lp-fill').style.width = pct + '%';
  $('lp-text').textContent = `${p.message || ''}${p.speed ? ' · ' + fmtSpeed(p.speed) : ''}`;
  if (installing && installing.btn) installing.btn.textContent = pct + '%';
  if (p.stage === 'done') { setTimeout(() => { if (!state.running) setLaunchButton('idle'); }, 800); installing = null; }

  const vid = state.settings.selectedVersionId;
  const installingNow = !!(installing && installing.showProgress !== false);
  if (installingNow || (vid && !state.installed.some((v) => v.id === vid))) {
    $('install-progress').hidden = false;
    $('ip-fill').style.width = pct + '%';
    $('ip-text').textContent = p.message || '';
  } else {
    $('install-progress').hidden = true;
  }
}

let refreshSeq = 0;
async function refresh() {
  const seq = ++refreshSeq;
  const s = await api('launcher:getState');
  if (seq !== refreshSeq) return;
  state = s || {};
  await renderAccountCard();
  if (seq !== refreshSeq) return;
  renderVersionCard();
  renderSettingsCard();
  renderInstanceBar();
  renderAccountSwitch();
  setLaunchButton(state.running ? 'running' : 'idle');
  applyTheme(state.settings.global || {});
  if (currentPage === 'settings') renderSettingsPage();
  if (currentPage === 'online') onlineRenderVersions();
  if (window.AccountSettings) window.AccountSettings.onStateUpdated();
}

function shortPath(p) { if (!p) return ''; const parts = String(p).split(/[\\/]/); return parts.length > 4 ? '…' + parts.slice(-3).join('/') : p; }
async function switchInstance(id) {
  const r = await api('instance:switch', id);
  if (!r.ok) { toast(r.error || '切换失败'); return; }
  const m = $('instance-menu'); if (m) m.hidden = true;
  await refresh();
}
function renderInstanceBar() {
  const nameEl = $('instance-current-name');
  const insts = (state.instances && state.instances.list) || [];
  const cur = (state.instances && state.instances.current) || '';
  const curInst = insts.find((i) => i.id === cur);
  if (nameEl) nameEl.textContent = curInst ? curInst.name : '实例';
  const list = $('instance-list');
  if (!list) return;
  list.innerHTML = '';
  insts.forEach((i) => {
    const div = document.createElement('div');
    div.className = 'instance-item' + (i.id === cur ? ' active' : '');
    div.innerHTML =
      `<div class="ii-main" data-id="${i.id}">` +
        `<span class="ii-name">${esc(i.name || '实例')}</span>` +
        `<span class="ii-path">${esc(shortPath(i.gameRoot))}</span>` +
      `</div>` +
      `<div class="ii-actions">` +
        `<button class="ii-btn" data-act="rename" data-id="${i.id}">重命名</button>` +
        `<button class="ii-btn" data-act="open" data-id="${i.id}">打开目录</button>` +
        `<button class="ii-btn danger" data-act="delete" data-id="${i.id}">删除</button>` +
      `</div>`;
    list.appendChild(div);
  });
}
function bindInstanceUI() {
  const btn = $('btn-instance');
  if (btn) btn.onclick = (e) => { e.stopPropagation(); const m = $('instance-menu'); if (m) m.hidden = !m.hidden; };
  document.addEventListener('click', (e) => {
    const m = $('instance-menu');
    if (m && !m.hidden && !m.contains(e.target) && e.target !== btn) m.hidden = true;
  });
  const list = $('instance-list');
  if (list) list.onclick = async (e) => {
    const actBtn = e.target.closest('.ii-btn');
    const main = e.target.closest('.ii-main');
    if (actBtn) {
      e.stopPropagation();
      const id = actBtn.dataset.id; const act = actBtn.dataset.act;
      if (act === 'rename') {
        const cur = (state.instances.list.find((x) => x.id === id) || {}).name || '';
        const name = window.prompt('实例名称', cur);
        if (name) { await api('instance:rename', { id, name }); await refresh(); }
      } else if (act === 'open') {
        await api('instance:openDir', id);
      } else if (act === 'delete') {
        if (!window.confirm('删除该实例？将切换回其他实例。')) return;
        const removeDir = window.confirm('是否同时删除该实例的游戏目录（含存档/模组）？');
        const r = await api('instance:delete', { id, removeDir });
        if (!r.ok) toast(r.error || '删除失败');
        await refresh();
      }
      return;
    }
    if (main) { await switchInstance(main.dataset.id); }
  };
  const newBtn = $('btn-instance-new');
  if (newBtn) newBtn.onclick = async () => {
    const name = window.prompt('新实例名称', '新实例');
    if (!name) return;
    const copyFrom = (state.instances && state.instances.current) || null;
    const r = await api('instance:create', { name, copyFrom });
    if (!r.ok) { toast(r.error || '创建失败'); return; }
    toast('已创建并切换：' + name, true);
    await refresh();
  };
  const importBtn = $('btn-instance-import');
  if (importBtn) importBtn.onclick = async () => {
    const picked = await api('instance:pickRoot');
    if (!picked || !picked.ok || !picked.dir) return;
    const scan = await api('instance:scanImport', { dir: picked.dir });
    if (!scan || !scan.ok) { toast((scan && scan.error) || '扫描失败'); return; }
    const list = scan.items || [];
    if (!list.length) { toast('该目录下未找到 MultiMC / Prism 实例'); return; }
    const lines = list.map((it, i) => {
      const ld = it.loader ? ` · ${it.loader.kind} ${it.loader.version}` : '';
      return `${i + 1}. ${it.name} (${it.mc}${ld})`;
    });
    const ans = window.prompt('发现以下实例，输入序号导入（多个用逗号）：\n\n' + lines.join('\n'), '1');
    if (!ans) return;
    const pickedIdx = String(ans).split(/[,，\s]+/).map((x) => parseInt(x, 10) - 1).filter((n) => n >= 0 && n < list.length);
    if (!pickedIdx.length) return;
    let done = 0;
    for (const idx of pickedIdx) {
      const r = await api('instance:import', { item: list[idx] });
      if (r && r.ok) done++;
      else toast((r && r.error) || '导入失败：' + list[idx].name);
    }
    if (done) { toast('已导入 ' + done + ' 个实例', true); await refresh(); }
  };
}

function bindUI() {
  
  $('win-min').onclick = () => api('window:minimize');
  $('win-max').onclick = () => api('window:maximize');
  $('win-close').onclick = () => api('window:close');
  bindInstanceUI();

  
  const soonTitles = {};
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.onclick = () => {
      const page = btn.dataset.page;
      currentPage = page;
      if (page !== 'game' && page !== 'download' && page !== 'settings' && page !== 'wiki' && page !== 'online' && page !== 'tools') $('soon-title').textContent = `${soonTitles[page] || page}在等你的设计图`;
      document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.page').forEach((p) => p.classList.toggle('active', p.id === 'page-' + page));
      if (page === 'download' && !dl.loaded) dlLoadList();
      if (page === 'settings') renderSettingsPage();
      if (page === 'wiki') wikiOpen();
      if (page === 'online') onlineOpen();
      if (window.NCLMonitor) window.NCLMonitor[page === 'monitor' ? 'start' : 'stop']();
    };
  });
  $('btn-back-game').onclick = () => document.querySelector('.nav-item[data-page="game"]').click();

  
  $('btn-switch-version').onclick = openVersionModal;
  $('btn-account').onclick = openAccountModal;
  $('card-vsettings').onclick = () => openVSettingsModal();
  $('btn-vsettings-save').onclick = async () => {
    const vid = state.settings.selectedVersionId;
    const gv = (id, dflt) => { const el = $(id); return el ? el.value : (dflt || ''); };
    const gc = (id) => { const el = $(id); return el ? !!el.checked : false; };
    const patch = {
      memory: Number($('set-memory').value) * 1024,
      minMemory: Number($('set-min-memory').value) || 0,
      javaMajor: Number($('set-java-major').value) || 0,
      width: Number($('set-width').value),
      height: Number($('set-height').value),
      windowMode: $('set-window-mode').value,
      fullscreen: $('set-fullscreen').checked,
      jvmPreset: $('set-jvm-preset').value,
      jvmArgs: $('set-jvmargs').value,
      gameArgs: $('set-gameargs').value.trim(),
      language: $('set-language').value,
      serverAddress: $('set-server-addr').value.trim(),
      serverPort: $('set-server-port').value.trim(),
      renderer: $('set-renderer').value,
      launcherBehavior: $('set-launcher-behavior').value,
      isolation: $('set-isolation').checked,
      debug: $('set-debug').checked,
      skipVerify: $('set-skip-verify').checked,
      gcType: gv('set-gc-type', 'default'),
      javaAgent: gv('set-java-agent').trim(),
      processPriority: gv('set-process-priority', 'normal'),
      wrapperCommand: gv('set-wrapper-command').trim(),
      envVars: gv('set-env-vars'),
      quickPlayMode: gv('set-quick-play-mode', 'off'),
      quickPlayTarget: gv('set-quick-play-target').trim(),
      demoMode: gc('set-demo-mode'),
      preLaunchCommand: gv('set-pre-launch').trim(),
      postExitCommand: gv('set-post-exit').trim(),
      logToFile: gc('set-log-to-file'),
      exitLauncherOnGameExit: gc('set-exit-launcher-on-game-exit'),
    };
    if (vid) await api('settings:save', { perVersion: { [vid]: patch } });
    else await api('settings:save', { global: patch });
    closeModal('modal-vsettings');
    await refresh();
    toast('版本设置已保存', true);
  };
  $('btn-loader-install').onclick = async () => {
    const btn = $('btn-loader-install');
    const kind = $('set-loader-kind').value;
    const mc = $('set-loader-mc').value.trim();
    let ver = $('set-loader-ver').value.trim();
    if (!mc) return toast('请输入要安装加载器的 MC 版本');
    if (kind !== 'vanilla' && !ver) {
      ver = await pickLoaderVersion(kind, mc, '');
      if (ver == null) return;
    }
    const hint = $('vs-loader-hint');
    const orig = '安装并切换';
    hint.textContent = '正在安装 ' + LOADER_LABELS[kind] + '…';
    btn.disabled = true; btn.textContent = '0%';
    installing = { id: mc, btn, label: orig };
    try {
      let target = mc;
      if (kind === 'vanilla') {
        await api('versions:select', mc);
      } else if (kind === 'fabric') {
        const r = await api('versions:installFabric', { mc, version: ver });
        if (!r || !r.ok) throw Object.assign(new Error((r && r.error) || '安装失败'), { cancelled: r && r.cancelled });
        target = r.result.id;
        await api('versions:select', target);
      } else {
        const r = await api('versions:installLoader', { loader: kind, mc, version: ver });
        if (!r || !r.ok) throw Object.assign(new Error((r && r.error) || '安装失败'), { cancelled: r && r.cancelled });
        target = r.id;
        await api('versions:select', target);
      }
      hint.textContent = '已切换到：' + target;
      toast('加载器已应用：' + target, true);
      await refresh();
    } catch (e) {
      hint.textContent = (e && e.cancelled) ? '已取消' : ('失败：' + (e && e.message || e));
      toast((e && e.cancelled) ? '已取消安装' : ('安装失败：' + (e && e.message || e)));
    } finally {
      installing = null;
      btn.disabled = false; btn.textContent = orig;
      $('install-progress').hidden = true;
    }
  };
  document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => closeModal(b.dataset.close)));
  document.querySelectorAll('.modal-mask').forEach((m) => (m.onclick = (e) => { if (e.target === m) m.hidden = true; }));
  const mpConfirm = $('mp-confirm'); if (mpConfirm) mpConfirm.onclick = () => mpConfirmImport();
  document.querySelectorAll('.mtab[data-tab]').forEach((t) => (t.onclick = () => {
    document.querySelectorAll('.mtab[data-tab]').forEach((x) => x.classList.toggle('active', x === t));
    verTab = t.dataset.tab; loadVerList();
  }));
  document.querySelectorAll('.mtab[data-atab]').forEach((t) => (t.onclick = () => {
    document.querySelectorAll('.mtab[data-atab]').forEach((x) => x.classList.toggle('active', x === t));
    ['offline', 'littleskin', 'password', 'microsoft', 'settings'].forEach((k) => {
      const el = $(`atab-${k}`); if (el) el.hidden = t.dataset.atab !== k;
    });
    if (t.dataset.atab === 'settings' && window.AccountSettings) window.AccountSettings.onTabOpen();
  }));
  $('ver-search').addEventListener('input', (e) => { verSearch = e.target.value.trim(); loadVerList(); });

  
  $('btn-offline-login').onclick = async () => {
    const name = $('offline-name').value.trim();
    if (!name) return toast('请输入玩家名');
    try { await api('account:loginOffline', name); } catch (e) { return toast('登录失败：' + e.message); }
    try { await refresh(); renderAccountList(); toast('离线账户已登录', true); }
    catch (e) { toast('登录成功，但界面刷新出错：' + (e && e.message || e)); }
  };
  $('btn-ys-login').onclick = async () => {
    const apiRoot = $('ys-api').value.trim(), username = $('ys-user').value.trim(), password = $('ys-pass').value;
    if (!apiRoot || !username || !password) return toast('请填写完整的皮肤站地址、用户名与密码');
    
    try { await api('account:loginYggdrasil', { apiRoot, username, password }); }
    catch (e) { return toast('登录失败：' + e.message); }
    try { await refresh(); renderAccountList(); toast('LittleSkin 登录成功', true); }
    catch (e) { toast('登录成功，但界面刷新出错：' + (e && e.message || e)); }
  };

  
  $('btn-ms-login').onclick = async () => {
    const btn = $('btn-ms-login');
    btn.disabled = true; btn.textContent = '等待授权…';
    $('ms-device').hidden = false;
    $('ms-code').textContent = '······';
    $('ms-status').textContent = '正在获取设备码…';
    const r = await api('account:loginMicrosoft');
    if (r && r.ok) {
      $('ms-status').textContent = '登录成功';
      await refresh(); renderAccountList();
      toast(`微软账号 ${r.account.name} 登录成功`, true);
      $('ms-device').hidden = true;
    } else {
      $('ms-status').textContent = '登录失败：' + r.error;
      toast('微软登录失败：' + r.error);
    }
    btn.disabled = false; btn.textContent = '登录微软账号';
  };
  $('btn-ms-open').onclick = () => api('shell:openExternal', 'https://www.microsoft.com/link');
  onEvent('launcher://ms-code', (p) => {
    $('ms-device').hidden = false;
    $('ms-code').textContent = p.userCode;
    $('ms-status').textContent = '等待授权…（在浏览器输入代码完成登录）';
    if (p.verificationUri) $('btn-ms-open').onclick = () => api('shell:openExternal', p.verificationUri);
  });

  const pwdStatus = (text, isErr) => {
    const el = $('pwd-status');
    el.hidden = false;
    el.textContent = text;
    el.style.color = isErr ? 'var(--red, #f85149)' : 'var(--muted)';
  };
  $('btn-pwd-login').onclick = async () => {
    const btn = $('btn-pwd-login');
    const email = $('pwd-user').value.trim();
    const password = $('pwd-pass').value;
    const apiRoot = $('pwd-api').value.trim();
    if (!email || !password) return toast('请输入账号与密码');
    btn.disabled = true; btn.textContent = '登录中…';
    pwdStatus('正在验证账号…');
    try {
      const r = apiRoot
        ? await api('account:loginYggdrasil', { apiRoot: apiRoot.replace(/\/+$/, ''), username: email, password })
        : await api('account:loginMicrosoftPassword', { email, password });
      if (r && r.ok) {
        pwdStatus('登录成功');
        $('pwd-pass').value = '';
        await refresh(); renderAccountList();
        toast(`账号 ${(r.account && r.account.name) || email} 登录成功（${apiRoot ? '皮肤站' : '微软正版'}）`, true);
      } else {
        const msg = (r && r.error) || '登录失败';
        pwdStatus(msg + ((r && r.hint) ? '｜' + r.hint : ''), true);
        toast('登录失败：' + msg);
      }
    } catch (e) {
      pwdStatus('登录失败：' + (e && e.message || e), true);
    }
    btn.disabled = false; btn.textContent = '使用账号密码登录';
  };
  onEvent('launcher://ms-password-status', (p) => {
    if (!p || !p.phase) return;
    if (p.phase === 'filled' && p.field === 'email') pwdStatus('已填入账号，等待微软页面…');
    else if (p.phase === 'filled' && p.field === 'password') pwdStatus('已填入密码，正在提交…');
    else if (p.phase === 'await-password') pwdStatus('账号已提交，等待密码页…');
    else if (p.phase === 'awaiting-token') pwdStatus('正在获取微软令牌…');
  });

  
  $('btn-launch').onclick = onLaunchClick;

  const bugBtn = $('sp-btn-bug-feedback');
  if (bugBtn) bugBtn.onclick = async () => {
    bugBtn.disabled = true;
    try {
      const r = await api('web:openInternal', 'https://acc3017b2fd5712d7.app.workbuddy.host/ncl/bugs/?sharecode=WEESZBU7NF', { title: 'NCL · Bug 反馈', width: 780, height: 900 });
      if (r && r.error) toast('打开反馈页面失败：' + r.error);
      else toast('反馈页面已在启动器内打开', true);
    } catch (e) { toast('打开反馈页面失败：' + (e.message || e)); }
    finally { bugBtn.disabled = false; }
  };

  
  onEvent('launcher://progress', onProgress);
  const cancelBtn = $('btn-install-cancel');
  if (cancelBtn) cancelBtn.onclick = async () => {
    cancelBtn.disabled = true;
    try {
      const r = await api('versions:cancelInstall');
      if (r && r.ok) toast('正在取消…');
      else if (r && r.error && !/没有正在进行/.test(r.error)) toast(r.error);
    } catch (e) { toast(e.message || String(e)); }
    finally { cancelBtn.disabled = false; }
  };
  onEvent('launcher://dl-progress', onDlProgress);
  const dlCancelBtn = $('btn-dl-cancel');
  if (dlCancelBtn) dlCancelBtn.onclick = async () => {
    dlCancelBtn.disabled = true;
    try {
      const r = await api('versions:cancelInstall');
      if (r && r.ok) toast('正在取消…');
      else if (r && r.error && !/没有正在进行/.test(r.error)) toast(r.error);
    } catch (e) { toast(e.message || String(e)); }
    finally { dlCancelBtn.disabled = false; }
  };
  onEvent('launcher://game-log', appendLog);
  onEvent('launcher://log', (p) => {
    const line = p && p.line ? String(p.line) : '';
    if (line) {
      const box = $('log-box');
      if (box) { box.textContent += line + '\n'; box.scrollTop = box.scrollHeight; }
    }
  });
  onEvent('launcher://dep-check', (p) => {
    const list = (p && p.missing) || [];
    if (!list.length) return;
    const names = list.map((m) => m.modId).join('、');
    toast(`检测到 ${list.length} 个缺失的前置依赖：${names}（可在「下载」页补齐）`);
  });
  onEvent('launcher://game-exit', (p) => {
    state.running = false;
    if (p && p.error) toast('游戏异常退出：' + p.error);
    else if (p && p.code === 0) toast('游戏已退出', true);
    else if (p && p.code != null) toast(`游戏已退出（代码 ${p.code}）`);
    else toast('游戏已退出');
    setLaunchButton('idle');
  });
  
  onEvent('launcher://up-available', (p) => {
    if (p && p.latest) toast(`发现新版本 v${p.latest}（当前 v${p.current || ''}），可在「设置 → 启动器」中更新`, false);
  });

  onEvent('launcher://assets-progress', (p) => {
    const el = $('sp-lang-status');
    if (!el || !p) return;
    const pct = p.percent != null ? p.percent
      : (p.total ? Math.round((p.done / p.total) * 100) : 0);
    el.textContent = p.file ? `补全中… ${p.done || 0}/${p.total || 0}（${pct}%）` : `补全中… ${pct}%`;
  });

  onEvent('launcher://integrity-progress', (p) => {
    if (!p) return;
    if (p.stage === 'cancelled') {
      setIntegrityUI({ running: false, text: p.message || '已取消', showProgress: false });
      return;
    }
    const el = $('sp-integrity-status');
    if (el && p.message) el.textContent = p.message;
    const pct = p.percent != null ? p.percent : (p.total ? Math.round(((p.done || 0) / p.total) * 100) : 0);
    setIntegrityUI({
      running: true,
      text: p.phase === 'download' ? `下载 ${p.label || p.file || ''}… ${pct}%` : `修复 ${p.done || 0}/${p.total || 0}… ${pct}%`,
      percent: pct,
      showProgress: true,
    });
  });
}

const DL_MC_VERSIONS = [
  '1.21.11', '1.21.10', '1.21.9', '1.21.8', '1.21.7', '1.21.6', '1.21.5',
  '1.21.4', '1.21.3', '1.21.2', '1.21.1', '1.21', '1.20.6', '1.20.5', '1.20.4', '1.20.2', '1.20.1', '1.20',
  '1.19.4', '1.19.3', '1.19.2', '1.19.1', '1.19', '1.18.2', '1.18.1', '1.18', '1.17.1', '1.17', '1.16.5', '1.16.4', '1.16.1',
  '1.15.2', '1.14.4', '1.13.2', '1.12.2', '1.11.2', '1.10.2', '1.9.4', '1.8.9', '1.7.10', '1.6.4', '1.5.2', '1.4.7', '1.2.5',
];
const DL_CAT_LABELS = { vanilla: '原版游戏', mod: 'Mod', modpack: '整合包', datapack: '数据包', resourcepack: '资源包', shader: '光影包', world: '世界地图' };
const dl = {
  category: 'vanilla', source: 'modrinth',
  query: '', mcVersion: '', loader: '',
  items: [], total: 0,
  activeId: null, hoverTimer: null,
  detail: null, selectedVersionId: null,
  installing: false, loaded: false,
};

const fmtCount = (n) => (n >= 1e4 ? (n / 1e4).toFixed(1).replace(/\.0$/, '') + ' 万' : String(n || 0));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtAddr = (a) => {
  if (a == null) return '';
  if (typeof a === 'string') return a;
  if (typeof a === 'object') {
    const h = a.host || a.address || '';
    const p = a.port || a.remotePort || '';
    if (!h) return '';
    if (typeof h === 'string' && /:\/\/|:\d+$/.test(h)) return h;
    return p ? `${h}:${p}` : String(h);
  }
  return String(a);
};
function verCmp(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
}
function mcVersionRange(detail) {
  const set = new Set();
  for (const v of (detail && detail.versions) || []) {
    for (const g of v.gameVersions || []) if (/^\d+\.\d+(\.\d+)?$/.test(g)) set.add(g);
  }
  if (!set.size) {
    
    const first = ((detail && detail.versions) || [])[0];
    const g = first && (first.gameVersions || [])[0];
    return g || '—';
  }
  const arr = [...set].sort(verCmp);
  return arr.length === 1 ? arr[0] : `${arr[0]} ~ ${arr[arr.length - 1]}`;
}
function fmtDate(d) { return d ? String(d).slice(0, 10) : '—'; }

const CUBE_SVG = '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="#8bc34a" d="M12 3 4 7.5 12 12l8-4.5L12 3Z"/><path fill="#689f38" d="M4 7.5 12 12v9L4 16.5v-9Z"/><path fill="#795548" d="M12 12v9l8-4.5v-9L12 12Z"/></svg>';

function dlIconHTML(item, cls, isVanilla) {
  if (isVanilla) return `<div class="${cls}">${CUBE_SVG}</div>`;
  const label = esc((item.title || '?').trim().charAt(0).toUpperCase());
  const fb = esc(item.iconFallback || '');

  return item.icon
    ? `<div class="${cls}"><span class="dl-icon-fallback">${label}</span><img src="${esc(item.icon)}" data-fb="${fb}" alt="" loading="lazy" onerror="dlIconOnError(this)" /></div>`
    : `<div class="${cls}">${label}</div>`;
}

function dlIconOnError(img) {
  const fb = img.getAttribute('data-fb');
  if (fb && img.dataset.tried !== '1') {
    img.dataset.tried = '1';
    img.src = fb;
  } else {
    img.remove();
  }
}

function dlDepsHTML(d) {
  const deps = (d.dependencies || []);
  if (!deps.length) return '';
  const badgeStyle = (kind) => {
    if (kind === 'bad') return 'background:#fde2e2;color:#c0392b;border:1px solid #f5c6c6';
    if (kind === 'opt') return 'background:#eef3ff;color:#3a6ea5;border:1px solid #cdddff';
    return 'background:#fff3e0;color:#b26a00;border:1px solid #ffd9a0';
  };
  const badge = (dep) => {
    let kind = 'req', text = '必需';
    if (dep.relationType === 6) { kind = 'bad'; text = '不兼容'; }
    else if (dep.relationType === 2) { kind = 'opt'; text = '可选'; }
    return `<span style="font-size:11px;padding:1px 7px;border-radius:10px;margin-left:6px;${badgeStyle(kind)}">${esc(text)}</span>`;
  };
  const items = deps.map((dep) => {
    const ic = dep.icon
      ? `<img style="width:20px;height:20px;border-radius:5px;object-fit:cover;vertical-align:middle;margin-right:7px" src="${esc(dep.icon)}" alt="" loading="lazy" data-fb="${esc(dep.iconFallback || '')}" onerror="dlIconOnError(this)">`
      : '';
    return `<li style="display:flex;align-items:center;padding:5px 0;border-bottom:1px solid rgba(127,127,127,.12)">${ic}` +
      `<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(dep.name)}</span>${badge(dep)}</li>`;
  }).join('');
  const requiredCount = deps.filter((x) => x.required).length;
  return `<div style="margin-top:12px;padding:10px 12px;border:1px solid rgba(127,127,127,.18);border-radius:10px;background:rgba(127,127,127,.04)">` +
    `<div style="font-weight:600;margin-bottom:4px">前置 / 依赖（${deps.length}）</div>` +
    `<ul style="list-style:none;margin:0;padding:0">${items}</ul>` +
    `<div style="font-size:12px;opacity:.7;margin-top:6px">安装时会自动下载标记为「必需」的前置模组${requiredCount ? `（共 ${requiredCount} 个）` : ''}。</div>` +
    `</div>`;
}

function dlAdvisoryHTML(d) {
  const a = d.advisory;
  if (!a || !a.ok) return '';
  const c = a.counts || {};
  const tone = a.level === 'danger'
    ? 'background:#fdecec;border-color:#f3c0c0;color:#a93226'
    : a.level === 'warn'
      ? 'background:#fff6e5;border-color:#f2d59a;color:#8a5a00'
      : 'background:#eaf7ef;border-color:#b9e2c8;color:#1e7145';
  const icon = a.level === 'danger' ? '⛔' : a.level === 'warn' ? '⚠' : '✓';
  const rows = (a.items || []).slice(0, 12).map((x) => {
    const kindText = { required: '必需', optional: '可选', incompatible: '不兼容', embedded: '已内置', include: '已内置', tool: '工具' }[x.kind] || '依赖';
    const kindColor = x.kind === 'incompatible' ? '#c0392b'
      : x.kind === 'required' ? (x.satisfied ? '#1e7145' : '#b26a00')
        : '#5a6b7b';
    const state = x.kind === 'incompatible' ? '不可共存' : x.satisfied ? '已安装' : '未安装';
    return `<div class="dd-dep-row"><span class="dd-dep-name">${esc(x.name)}</span>` +
      `<span class="dd-dep-kind" style="color:${kindColor}">${kindText}</span>` +
      `<span class="dd-dep-state ${x.satisfied ? 'ok' : ''}">${state}</span></div>`;
  }).join('');
  return `<div class="dd-advisory" style="background:${tone.split(';')[0]};border-color:${tone.split(';')[1].replace('border-color:', '')};color:${tone.split(';')[2].replace('color:', '')}">` +
    `<div class="dd-advisory-head">${icon} <b>${esc(a.title)}</b>` +
    `<span class="dd-advisory-counts">必需 ${c.required || 0} · 缺失 ${c.missing || 0} · 可选 ${c.optional || 0}</span></div>` +
    (rows ? `<div class="dd-advisory-list">${rows}</div>` : '') +
    `<div class="dd-advisory-notice">${esc(a.notice).replace(/\n/g, '<br>')}</div>` +
    `</div>`;
}

function dlWebOnlyHTML(d) {
  if (!d.webOnly) return '';
  const label = { ftb: 'FTB', polymart: 'Polymart' }[d.source] || '站点';
  return `<div class="dd-webonly">` +
    `<div class="dd-webonly-title">该来源仅提供目录检索</div>` +
    `<div class="dd-webonly-desc">${esc(d.webHint || '请在站点下载文件后，用「导入本地文件」装入。')}</div>` +
    `<div class="dd-actions">` +
    (d.url ? `<button class="btn" id="dd-open-site">在 ${esc(label)} 打开页面 ↗</button>` : '') +
    `<button class="btn btn-primary" id="dd-import-local">导入本地文件</button>` +
    `</div></div>`;
}

let dlReqSeq = 0;
async function dlLoadList() {
  dl.loaded = true;
  const seq = ++dlReqSeq;
  const box = $('dl-items');
  box.innerHTML = '<div class="dl-empty">正在加载内容列表…</div>';
  $('dl-count').textContent = '加载中…';
  $('dl-source-note').textContent =
    dl.source === 'mirror' ? '镜像站：仅原版分类生效'
    : dl.source === 'curseforge' ? 'CurseForge：直连官方接口，实时全量内容'
    : dl.source === 'cfmirror' ? 'CF 镜像站：MCIM 公益镜像，免 API Key，国内加速'
    : dl.source === 'mrmirror' ? 'MR 镜像站：与 Modrinth 官方完全同构，免 Key、国内加速，可直接安装'
    : dl.source === 'ftb' ? 'FTB 整合包：仅「整合包」分类；下载后请用「导入本地文件」装入'
    : dl.source === 'polymart' ? 'Polymart：第三方资源目录；下载后请用「导入本地文件」装入'
    : '';
  
  const q = dl.query.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
  const r = await api('download:search', {
    category: dl.category, source: dl.source, query: q,
    page: 1, mcVersion: dl.mcVersion, loader: dl.loader,
  });
  if (seq !== dlReqSeq) return;
  if (r && r.error) {
    box.innerHTML = `<div class="dl-empty">${esc(r.error)}</div>`;
    $('dl-count').textContent = '加载失败';
    return;
  }
  dl.items = r.items || [];
  dl.total = r.total || 0;
  $('dl-count').textContent = `${DL_CAT_LABELS[dl.category]} · 共 ${dl.total} 个结果`;
  if (!dl.items.length) {
    box.innerHTML = `<div class="dl-empty">没有找到匹配的内容<br />换个关键词，或取消筛选条件试试</div>`;
    return;
  }
  box.innerHTML = '';
  for (const item of dl.items) {
    const row = document.createElement('div');
    row.className = 'dl-item';
    row.dataset.id = item.id;
    row.innerHTML =
      dlIconHTML(item, 'dl-item-icon', dl.category === 'vanilla') +
      `<div class="dl-item-main"><div class="dl-item-title">${esc(item.title)}</div><div class="dl-item-sub">${esc(item.summary || '')}</div></div>` +
      `<div class="dl-item-side"><span class="dl-item-dl">${item.downloads ? fmtCount(item.downloads) + ' 下载' : ''}</span>` +
      (item.installed ? '<span class="dl-item-tag installed">已安装</span>' : '') + '</div>';
    row.addEventListener('mouseenter', () => {
      clearTimeout(dl.hoverTimer);
      dl.hoverTimer = setTimeout(() => dlShowDetail(item), 120);
    });
    row.addEventListener('mouseleave', () => clearTimeout(dl.hoverTimer));
    row.addEventListener('click', () => {
      
      if (dl.category === 'vanilla' && !item.installed) { openLoaderPicker(item.id); return; }
      dlShowDetail(item);
    });
    box.appendChild(row);
  }
}

async function dlShowDetail(item) {
  dl.activeId = item.id;
  document.querySelectorAll('.dl-item').forEach((r) => r.classList.toggle('active', r.dataset.id === item.id));
  const body = $('dl-detail-body'), empty = $('dl-detail-empty');
  empty.hidden = true; body.hidden = false;
  body.innerHTML = '<div class="dl-empty">加载详情…</div>';
  dl.detail = null; dl.selectedVersionId = null;

  
  if (dl.category === 'vanilla') {
    const entry = { id: item.id, number: item.id, name: item.id, date: item.updated, gameVersions: [item.id], loaders: [] };
    dl.detail = {
      id: item.id, source: dl.source, title: item.title, summary: item.summary,
      icon: '', author: 'Mojang', downloads: 0, url: '',
      gameVersions: [item.id], versions: [entry], latest: entry, oldest: entry,
      _vanilla: true,
    };
    dl.selectedVersionId = entry.id;
    dlRenderDetail();
    return;
  }

  const r = await api('download:detail', {
    source: item.source, id: item.id,
    mcVersion: dl.mcVersion || '', loader: dl.loader || '',
  });
  if (dl.activeId !== item.id) return;
  if (r && r.error) { body.innerHTML = `<div class="dl-empty">${esc(r.error)}</div>`; return; }
  dl.detail = r;
  dl.selectedVersionId = r.latest ? r.latest.id : null;
  dlRenderDetail();
}

function dlRenderDetail() {
  const d = dl.detail;
  if (!d) return;
  const body = $('dl-detail-body');
  const isVanilla = !!d._vanilla;
  const isCF = d.source === 'curseforge' || d.source === 'cfmirror';
  const versions = (d.versions || []).slice(0, 30);
  const range = mcVersionRange(d);
  const loaderSet = new Set();
  if (isCF) for (const v of d.versions || []) for (const l of v.loaders || []) loaderSet.add(l);
  const loaders = isVanilla ? '原版（Vanilla）'
    : (d.loaders && d.loaders.length ? d.loaders.join(' / ')
      : (loaderSet.size ? [...loaderSet].join(' / ') : '—'));
  const installed = isVanilla && dl.items.find((i) => i.id === d.id && i.installed);
  const latestName = (d.latest && (d.latest.number || d.latest.name)) || '—';
  const oldestName = (d.oldest && (d.oldest.number || d.oldest.name)) || '—';
  const depCount = (d.dependencies || []).length;
  body.innerHTML =
    `<div class="dd-head">${dlIconHTML(d, 'dd-icon', isVanilla)}<div><div class="dd-title">${esc(d.title)}</div>` +
    `<div class="dd-author">${esc(d.author || '未知作者')}${d.downloads ? ' · ' + fmtCount(d.downloads) + ' 下载' : ''}</div></div></div>` +
    (d.summary ? `<div class="dd-summary">${esc(d.summary)}</div>` : '') +
    `<div class="dd-facts">` +
    `<div class="dd-fact"><span>最新版本</span><b>${esc(latestName)}</b></div>` +
    `<div class="dd-fact"><span>最老版本</span><b>${esc(oldestName)}</b></div>` +
    `<div class="dd-fact"><span>支持 MC 版本</span><b>${esc(range)}</b></div>` +
    `<div class="dd-fact"><span>加载器</span><b>${esc(loaders)}</b></div>` +
    `</div>` +
    (d.advisory ? dlAdvisoryHTML(d) : (depCount ? dlDepsHTML(d) : '')) +
    (d.webOnly
      ? dlWebOnlyHTML(d)
      : (versions.length > 1 ? `<div class="dd-versions-label">版本列表（${versions.length}）</div><div class="dd-versions" id="dd-versions">` +
        versions.map((v) =>
          `<div class="dd-version${v.id === dl.selectedVersionId ? ' sel' : ''}" data-vid="${esc(v.id)}">` +
          `<span class="vnum">${esc(v.number || v.name)}</span><span class="vdate">${fmtDate(v.date)}</span></div>`).join('') + `</div>` : '') +
        `<div class="dd-actions">` +
        (isVanilla
          ? `<button class="btn" id="dd-install"${installed ? ' title="重新校验并修复该版本（本地文件完整则自动跳过）"' : ''}>${installed ? '重新安装' : '安装该版本'}</button>` +
            `<button class="btn-ghost btn-sm" id="dd-install-loader">用加载器安装</button>`
          : `<button class="btn" id="dd-install">安装${dl.selectedVersionId ? '所选版本' : ''}</button>`) +
        `</div>`) +
    (d.url ? `<div class="dd-open"><a href="#" id="dd-open-url">在 ${isCF ? 'CurseForge' : d.source === 'ftb' ? 'FTB' : d.source === 'polymart' ? 'Polymart' : 'Modrinth'} 上查看 ↗</a></div>` : '');
  body.querySelectorAll('.dd-version').forEach((row) => (row.onclick = () => {
    dl.selectedVersionId = row.dataset.vid;
    body.querySelectorAll('.dd-version').forEach((x) => x.classList.toggle('sel', x === row));
    const btn = $('dd-install');
    if (btn && !isVanilla) btn.textContent = '安装所选版本';
  }));
  const installBtn = $('dd-install');
  if (installBtn) installBtn.onclick = () => dlInstall();
  const loaderBtn = $('dd-install-loader');
  if (loaderBtn) loaderBtn.onclick = () => openLoaderPicker(d.id);
  const openUrl = $('dd-open-url');
  if (openUrl) openUrl.onclick = (e) => { e.preventDefault(); api('shell:openExternal', d.url); };
  const openSite = $('dd-open-site');
  if (openSite) openSite.onclick = () => { if (d.url) api('shell:openExternal', d.url); };
  const importLocal = $('dd-import-local');
  if (importLocal) importLocal.onclick = () => { const b = $('dl-import'); if (b) b.click(); };
}

const dlLoader = { mc: '', loader: 'fabric', versions: [], search: '', selected: '' };

function openLoaderPicker(mcVersion) {
  dlLoader.mc = mcVersion;
  dlLoader.loader = 'fabric';
  dlLoader.versions = [];
  dlLoader.search = '';
  dlLoader.selected = '';
  dlLoaderSyncInstallBtn();
  $('dl-loader-title').textContent = `为 ${mcVersion} 选择模组加载器`;
  $('dl-loader-search').value = '';
  $('modal-loader').hidden = false;
  document.querySelectorAll('#dl-loader-tabs .mtab').forEach((b) => b.classList.toggle('active', b.dataset.loader === 'fabric'));
  dlLoaderSyncApiRow();
  dlLoaderLoadApiVersion();
  dlLoaderRender();
}

function dlLoaderSyncApiRow() {
  const row = $('dl-fabric-api-row');
  if (!row) return;
  row.hidden = dlLoader.loader !== 'fabric';
  const fab = $('dl-fabric-api');
  if (fab && state && state.settings && state.settings.global) {
    fab.checked = !!state.settings.global.autoInstallPrereq;
  }
}

async function dlLoaderLoadApiVersion() {
  const desc = $('dl-fabric-api-desc');
  if (!desc) return;
  try {
    const r = await api('fabricApi:versions', { mc: dlLoader.mc });
    if (r && r.ok && r.versions && r.versions.length) {
      desc.textContent = `（多数 Fabric 模组的必需依赖 · ${r.versions[0].versionNumber}）`;
    } else {
      desc.textContent = '（该游戏版本暂无 Fabric API）';
    }
  } catch {
    desc.textContent = '（多数 Fabric 模组的必需依赖）';
  }
}

let dlLoaderRenderSeq = 0;
async function dlLoaderRender() {
  const seq = ++dlLoaderRenderSeq;
  const loader = dlLoader.loader;
  const mc = dlLoader.mc;
  const search = dlLoader.search;
  const box = $('dl-loader-list');
  box.innerHTML = '<div class="dl-empty">加载中…</div>';
  dlLoaderSyncInstallBtn();
  const r = await api('versions:loaderVersions', { loader, mc });
  if (seq !== dlLoaderRenderSeq) return;
  if (!r || !r.ok) {
    box.innerHTML = `<div class="dl-empty">${esc((r && r.error) || '获取加载器版本失败')}</div>`;
    return;
  }
  const allVersions = r.versions || [];
  dlLoader.versions = allVersions;
  const list = search ? allVersions.filter((v) => String(v).includes(search)) : allVersions;
  if (!list.length) {
    box.innerHTML = `<div class="dl-empty">${esc(r.note || '该游戏版本暂无可用的加载器版本')}</div>`;
    return;
  }
  box.innerHTML = '';
  for (const v of list) {
    const row = document.createElement('div');
    row.className = 'ver-row';
    row.innerHTML = `<span class="vname">${esc(v)}</span>` +
      `<span class="vtype ${loader}">${LOADER_LABELS[loader]}</span>` +
      `<span class="vmeta">${esc(mc)}</span>`;
    const btn = document.createElement('button');
    btn.className = 'btn';
    const isSel = dlLoader.selected === String(v);
    if (isSel) row.classList.add('dl-selected');
    btn.textContent = isSel ? '已选择' : '选择';
    btn.onclick = () => {
      dlLoader.selected = String(v);
      box.querySelectorAll('.ver-row').forEach((x) => x.classList.remove('dl-selected'));
      row.classList.add('dl-selected');
      box.querySelectorAll('.ver-row .btn').forEach((b) => { if (b !== btn) b.textContent = '选择'; });
      btn.textContent = '已选择';
      dlLoaderSyncInstallBtn();
    };
    row.appendChild(btn);
    box.appendChild(row);
  }
}

function dlLoaderSyncInstallBtn() {
  const b = $('dl-loader-install');
  const hint = $('dl-loader-hint');
  if (!b) return;
  const has = !!dlLoader.selected;
  b.disabled = !has;
  if (hint) hint.textContent = has
    ? `已选择 ${LOADER_LABELS[dlLoader.loader] || dlLoader.loader} ${dlLoader.selected}`
    : '先选版本，再点「安装此版本」';
}

async function dlLoaderInstallSelected() {
  if (!dlLoader.selected || dlLoader.installing) return;
  dlLoader.installing = true;
  const b = $('dl-loader-install');
  if (b) { b.disabled = true; b.textContent = '安装中…'; }
  $('modal-loader').hidden = true;
  const loader = dlLoader.loader;
  const mc = dlLoader.mc;
  const v = dlLoader.selected;
  const label = LOADER_LABELS[loader] || loader;

  const gameNav = document.querySelector('.nav-item[data-page="game"]');
  if (gameNav) gameNav.click();
  setLaunchButton('installing');
  installing = { showProgress: true };
  const labelText = `正在安装 ${mc} ${label} ${v}…`;
  $('ip-text').textContent = labelText;
  $('lp-text').textContent = labelText;
  $('ip-fill').style.width = '0%';
  $('lp-fill').style.width = '0%';
  $('install-progress').hidden = false;
  $('launch-progress').hidden = false;
  try {
    const withApi = loader === 'fabric' && ($('dl-fabric-api') || {}).checked !== false;
    const r = loader === 'fabric'
      ? await api('versions:installFabric', { mc, version: v, withFabricApi: withApi })
      : await api('versions:installLoader', { loader, mc, version: v });
    if (r && r.ok) {
      const apiInfo = r.result && r.result.fabricApi;
      let msg = `${mc} ${label} ${v} 安装完成`;
      if (apiInfo && apiInfo.version) msg += `，Fabric API ${apiInfo.version} 已装好`;
      else if (apiInfo && apiInfo.skipped) msg += `（${apiInfo.skipped}）`;
      toast(msg, true);
      dlLoader.selected = '';
      await refresh();
    } else if (!(r && r.cancelled)) {
      toast((r && r.error) || '安装失败', false);
    }
  } finally {
    dlLoader.installing = false;
    installing = null;
    setLaunchButton('idle');
    if (b) { b.textContent = '安装此版本'; dlLoaderSyncInstallBtn(); }
  }
}

function dlLoaderInit() {
  document.querySelectorAll('#dl-loader-tabs .mtab').forEach((b) => {
    b.onclick = () => {
      dlLoader.loader = b.dataset.loader;
      document.querySelectorAll('#dl-loader-tabs .mtab').forEach((x) => x.classList.toggle('active', x === b));
      dlLoader.selected = '';
      dlLoaderSyncApiRow();
      dlLoaderRender();
    };
  });
  const s = $('dl-loader-search');
  if (s) s.oninput = () => { dlLoader.search = s.value.trim(); dlLoader.selected = ''; dlLoaderRender(); };
  const inst = $('dl-loader-install');
  if (inst) inst.onclick = () => dlLoaderInstallSelected();
}

async function dlInstall() {
  const d = dl.detail;
  if (!d || dl.installing) return;
  if (d.advisory && d.advisory.needsConfirm) {
    const a = d.advisory;
    const missing = (a.missing || []).map((x) => x.name).join('、');
    const bad = (a.incompatible || []).map((x) => x.name).join('、');
    let msg = `「${d.title}」前置依赖提醒\n\n`;
    if (missing) msg += `还缺 ${a.missing.length} 个必需前置：${missing}\n`;
    if (bad) msg += `与以下内容不兼容：${bad}\n`;
    msg += '\n缺少前置会导致启动加载阶段直接崩溃。仍要继续安装吗？';
    if (!window.confirm(msg)) return;
  }
  if (dl.category === 'mod' || dl.category === 'modpack') {
    const picked = (d.versions || []).find((x) => x.id === dl.selectedVersionId) || d.latest || {};
    const modLoaders = (picked.loaders || (d.loaders || []) || []).map((x) => String(x).toLowerCase());
    const knownLoaders = modLoaders.filter((x) => ['fabric', 'forge', 'neoforge', 'quilt'].includes(x));
    if (knownLoaders.length) {
      const curInst = (state.installed || []).find((v) => v.id === state.settings.selectedVersionId);
      const curL = curInst ? String(curInst.loader || (curInst.fabric ? 'fabric' : '') || '').toLowerCase() : '';
      if (curL && !knownLoaders.includes(curL)) {
        const compat = knownLoaders.map((x) => LOADER_LABELS[x] || x).join(' / ');
        const ok = window.confirm(
          `加载器可能不兼容\n\n当前游戏版本使用的是「${LOADER_LABELS[curL] || curL}」，`
          + `但你选的「${d.title}」只提供 ${compat} 版本。\n\n`
          + `装进去大概率不会被加载，甚至导致启动崩溃。仍要继续安装吗？`
        );
        if (!ok) return;
      }
    }
  }
  const item = dl.items.find((i) => i.id === d.id) || d;
  let payload;
  if (dl.category === 'vanilla') {
    payload = { category: 'vanilla', source: dl.source, versionId: d.id };
  } else {
    const v = (d.versions || []).find((x) => x.id === dl.selectedVersionId) || d.latest;
    if (!v || !v.url) { toast('该版本没有可用的下载文件'); return; }
    payload = {
      source: d.source, category: dl.category, projectId: d.id, versionId: v.id,
      url: v.url, fileName: v.fileName, sha1: v.sha1,
      requiredDeps: Array.isArray(v.requiredDeps) ? v.requiredDeps : [],
      mcVersion: dl.mcVersion || '', loader: dl.loader || '',
    };
  }
  dl.installing = true;
  $('dl-status').hidden = false;
  $('dl-status-text').textContent = `准备安装 ${d.title}…`;
  const r = await api('download:install', payload);
  dl.installing = false;
  if (r && r.cancelled) { $('dl-status').hidden = true; return; }
  if (!r.ok) { toast('安装失败：' + r.error); $('dl-status').hidden = true; return; }
  $('dl-status-fill').style.width = '100%';
  const dlNote = optMissingNote(r.result);
  toast(`${d.title} 安装完成${dlNote}`, true);
  $('dl-status-text').textContent = `${d.title} 安装完成${dlNote}`;
  setTimeout(() => ($('dl-status').hidden = true), 2500);
  if (r.result && r.result.fabricVersionId) {
    await api('versions:select', r.result.fabricVersionId);
    toast(`已自动切换到 ${r.result.fabricVersionId}`, true);
  }
  await refresh();
  dlLoadList();
}

function optMissingNote(result) {
  const n = result && result.failedOptional;
  return n > 0 ? `（${n} 个可选文件缺失）` : '';
}

function onDlProgress(p) {
  if (p.stage === 'cancelled') {
    toast('已取消安装');
    $('dl-status').hidden = true;
    $('dl-status-fill').style.width = '0%';
    dl.installing = false;
    return;
  }
  if (p.stage === 'done') { $('dl-status').hidden = true; $('dl-status-fill').style.width = '100%'; dl.installing = false; return; }
  if (p.stage === 'error') { toast(p.message); $('dl-status').hidden = true; dl.installing = false; return; }
  $('dl-status').hidden = false;
  $('dl-status-fill').style.width = (p.percent || 0) + '%';
  $('dl-status-text').textContent = p.message || '';
}

function bindDownloadUI() {
  
  const SRC_CATS = {
    modrinth: ['vanilla', 'mod', 'modpack', 'datapack', 'resourcepack', 'shader'],
    mirror: ['vanilla'], curseforge: ['mod', 'modpack', 'datapack', 'resourcepack', 'shader', 'world'],
    cfmirror: ['mod', 'modpack', 'datapack', 'resourcepack', 'shader', 'world'],
    mrmirror: ['mod', 'modpack', 'datapack', 'resourcepack', 'shader'],
    ftb: ['modpack'], polymart: ['mod', 'resourcepack', 'datapack', 'shader'],
  };
  const dlSourceSel = $('dl-source');
  const setCat = (cat) => {
    dl.category = cat;
    document.querySelectorAll('.dl-cat').forEach((b) => b.classList.toggle('active', b.dataset.cat === cat));
    $('dl-loader').disabled = cat !== 'mod';
  };
  const resetDetail = () => {
    dl.activeId = null; dl.detail = null; dl.selectedVersionId = null;
    $('dl-detail-body').hidden = true;
    $('dl-detail-empty').hidden = false;
  };
  const setSource = (src) => {
    if (!SRC_CATS[src]) src = 'modrinth';
    dl.source = src;
    if (dlSourceSel) dlSourceSel.value = src;
    const allowed = SRC_CATS[src] || SRC_CATS.modrinth;
    if (!allowed.includes(dl.category)) setCat(allowed[0]);
    resetDetail();
    dlLoadList();
  };
    document.querySelectorAll('.dl-cat').forEach((btn) => {
      btn.onclick = () => {
        const cat = btn.dataset.cat;
        const allowed = SRC_CATS[dl.source] || SRC_CATS.modrinth;
        if (!allowed.includes(cat)) {
          const next = cat === 'world' ? 'cfmirror' : 'modrinth';
          dl.source = next;
          if (dlSourceSel) dlSourceSel.value = next;
          toast(cat === 'world' ? '世界地图来自 CurseForge 镜像，已自动切换来源' : '当前来源不支持该分类，已切回 Modrinth');
        }
        setCat(cat);
        resetDetail();
        dlLoadList();
      };
    });
  if (dlSourceSel) {
    dlSourceSel.value = dl.source || 'modrinth';
    dlSourceSel.onchange = (e) => setSource(e.target.value);
  }
  
  const sel = $('dl-mcver');
  for (const v of DL_MC_VERSIONS) {
    const o = document.createElement('option');
    o.value = v; o.textContent = v;
    sel.appendChild(o);
  }
  sel.onchange = () => { dl.mcVersion = sel.value; dlLoadList(); };
  $('dl-loader').onchange = (e) => { dl.loader = e.target.value; dlLoadList(); };
  
  let timer = null;
  $('dl-query').addEventListener('input', (e) => {
    dl.query = e.target.value.trim();
    clearTimeout(timer);
    timer = setTimeout(dlLoadList, 350);
  });
  $('dl-query').addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(timer); dlLoadList(); } });
  $('dl-search-btn').onclick = dlLoadList;
  
  $('dl-import').onclick = async () => {
    if (dl.category === 'vanilla') { toast('原版游戏请从列表中安装，不支持导入', false); return; }
    if (dl.category === 'modpack') { await importModpackFlow(); return; }
    const r = await api('content:importFile', { category: dl.category });
    if (!r || r.canceled) return;
    await afterContentImport(r, dl.category);
  };
}

let mpPending = null;
async function importModpackFlow() {
  const pick = await api('modpack:pick', {});
  if (!pick || pick.canceled || !pick.zipPath) return;
  const scan = await api('modpack:scan', { zipPath: pick.zipPath });
  if (!scan || !scan.ok) {
    $('mp-file').textContent = pick.zipPath;
    $('mp-preview').hidden = true;
    $('mp-note').textContent = (scan && scan.error) ? ('无法导入：' + scan.error) : '预览失败';
    $('mp-confirm').disabled = true;
    mpPending = null;
    openModal('modal-modpack-import');
    return;
  }
  mpPending = pick.zipPath;
  const typeLabel = scan.type === 'curseforge' ? 'CurseForge 整合包' : 'Modrinth 整合包';
  const loaderLabel = scan.loaderType ? (`${scan.loaderType}${scan.loaderVer ? ' ' + scan.loaderVer : ''}`) : '原版（无加载器）';
  $('mp-file').textContent = pick.zipPath;
  $('mp-preview').hidden = false;
  $('mp-type').textContent = typeLabel;
  $('mp-name').textContent = scan.name || '（未命名）';
  $('mp-mc').textContent = scan.mc || '未知';
  $('mp-loader').textContent = loaderLabel;
  $('mp-mods').textContent = String(scan.modCount);
  $('mp-overrides').textContent = String(scan.overrideCount);
  $('mp-note').textContent = scan.loaderType && scan.loaderType !== 'fabric'
    ? `注意：该整合包需要 ${scan.loaderType}，NCL 暂未自动安装，请导入后在版本页手动安装并切换`
    : '';
  $('mp-confirm').disabled = false;
  openModal('modal-modpack-import');
}
async function mpConfirmImport() {
  if (!mpPending) return;
  const zipPath = mpPending; mpPending = null;
  closeModal('modal-modpack-import');
  const r = await api('content:importPath', { category: 'modpack', filePath: zipPath });
  await afterContentImport(r, 'modpack');
}

async function afterContentImport(r, category) {
  if (!r.ok) { toast('导入失败：' + (r.error || '未知错误'), false); return; }
  if (r.installed) {
    const impNote = optMissingNote(r.result);
    if (r.result && r.result.fabricVersionId) {
      await api('versions:select', r.result.fabricVersionId);
      await refresh();
      toast(`整合包安装完成，已切换到 ${r.result.fabricVersionId}${impNote}`, true);
    } else {
      await refresh();
      toast(`整合包安装完成${impNote}`, true);
    }
    if (dl.loaded) dlLoadList();
  } else {
    const label = DL_CAT_LABELS[category] || '内容';
    const where = state.settings.selectedVersionId ? `当前版本（${state.settings.selectedVersionId}）` : '游戏根目录';
    toast(`已导入${label}「${r.name}」到${where}`, true);
  }
}

const dropZipQueue = [];

function droppedFilePath(file) {
  if (window.cube && window.cube.getPathForFile) {
    const p = window.cube.getPathForFile(file);
    if (p) return p;
  }
  return file.name;
}

function initDragDrop() {
  const overlay = $('drop-overlay');
  let depth = 0;
  const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  window.addEventListener('dragenter', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth++; overlay.hidden = false;
  });
  window.addEventListener('dragover', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = Math.max(0, depth - 1);
    if (!depth) overlay.hidden = true;
  });
  window.addEventListener('drop', async (e) => {
    e.preventDefault(); overlay.hidden = true; depth = 0;
    const files = [...(e.dataTransfer ? e.dataTransfer.files : [])];
    if (files.length) await handleDroppedFiles(files);
  });
}

async function handleDroppedFiles(files) {
  const jars = [], zips = [], others = [];
  for (const f of files) {
    const n = f.name.toLowerCase();
    if (n.endsWith('.jar')) jars.push(f);
    else if (n.endsWith('.zip') || n.endsWith('.mrpack')) zips.push(f);
    else others.push(f);
  }
  if (others.length) {
    toast(`不支持的格式：${others.map((f) => f.name).join('、')}（仅支持 .jar / .zip / .mrpack）`, false);
  }
  if (!state.settings.selectedVersionId && jars.length) {
    toast('尚未选择版本，Mod 将装入游戏根目录', false);
  }
  
  for (const f of jars) {
    const r = await api('content:importPath', { category: 'mod', filePath: droppedFilePath(f) });
    await afterContentImport(r, 'mod');
  }
  
  if (zips.length) {
    dropZipQueue.length = 0;
    dropZipQueue.push(...zips.map(droppedFilePath));
    openDropTypeModal();
  }
}

function openDropTypeModal() {
  if (!dropZipQueue.length) { closeModal('modal-drop-type'); return; }
  const name = String(dropZipQueue[0]).split(/[\\/]/).pop();
  $('drop-type-file').textContent = name;
  $('modal-drop-type').hidden = false;
}

function bindDropTypeModal() {
  document.querySelectorAll('.drop-type-btn').forEach((btn) => {
    btn.onclick = async () => {
      const filePath = dropZipQueue.shift();
      if (!filePath) { closeModal('modal-drop-type'); return; }
      const r = await api('content:importPath', { category: btn.dataset.cat, filePath });
      await afterContentImport(r, btn.dataset.cat);
      openDropTypeModal();
    };
  });
}

const WIKI_TYPE_LABELS = { release: '正式版', snapshot: '快照', old_beta: 'Beta', old_alpha: 'Alpha', fabric: 'Fabric', installed: '已安装' };
const wiki = {
  tab: 'all',
  query: '',
  selectedId: null,
  view: 'brief',
  detailCache: {},
  targetCache: {},
};

function wikiInstalledSets() {
  const list = state && state.installed ? state.installed : [];
  return { ids: new Set(list.map((v) => v.id)), fab: new Set(list.filter((v) => v.fabric).map((v) => v.id)) };
}

async function wikiLoadManifest() {
  if (!manifestCache) manifestCache = await api('versions:manifest');
  return manifestCache;
}

function wikiFilteredList() {
  const { ids, fab } = wikiInstalledSets();
  const q = wiki.query.trim().toLowerCase();
  if (wiki.tab === 'installed') {
    let list = (state && state.installed ? state.installed : []).map((v) => ({ id: v.id, type: v.fabric ? 'fabric' : 'installed', releaseTime: v.time, installed: true, fabric: !!v.fabric }));
    if (q) list = list.filter((v) => v.id.toLowerCase().includes(q));
    return list;
  }
  const all = (manifestCache && manifestCache.versions) || [];
  let list = all.slice();
  if (wiki.tab === 'release') list = list.filter((v) => v.type === 'release');
  else if (wiki.tab === 'snapshot') list = list.filter((v) => v.type === 'snapshot');
  else if (wiki.tab === 'old') list = list.filter((v) => v.type.startsWith('old_'));
  if (q) {
    list = list.filter((v) => v.id.toLowerCase().includes(q));
    return list.slice(0, 100);
  }
  
  return list.slice(0, 40).map((v) => ({ ...v, installed: ids.has(v.id), fabric: fab.has(v.id) }));
}

function renderWikiList() {
  const box = $('wiki-list');
  let list = wikiFilteredList();
  
  if (wiki.selectedId && !list.some((v) => v.id === wiki.selectedId)) {
    const entry = wikiEntryOf(wiki.selectedId);
    const { ids, fab } = wikiInstalledSets();
    list = [{ ...entry, installed: ids.has(entry.id), fabric: fab.has(entry.id) }, ...list];
  }
  if (!list.length) {
    box.innerHTML = '<div class="wiki-empty-list">没有匹配的版本<br />换个关键词或选项卡试试</div>';
    return;
  }
  box.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const v of list) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'wiki-item' + (v.id === wiki.selectedId ? ' active' : '');
    row.dataset.type = v.type;
    row.innerHTML =
      `<span class="wi-dot"></span><span class="wi-name" title="${v.id}">${v.id}</span>` +
      (v.installed ? '<span class="wi-installed">已装</span>' : '') +
      (v.fabric ? '<span class="wi-fab">Fabric</span>' : '');
    row.onclick = () => wikiShowBrief(v.id);
    frag.appendChild(row);
  }
  box.appendChild(frag);
}

function wikiEntryOf(id) {
  const inManifest = ((manifestCache && manifestCache.versions) || []).find((v) => v.id === id);
  if (inManifest) return inManifest;
  const inst = (state && state.installed ? state.installed : []).find((v) => v.id === id);
  return inst ? { id: inst.id, type: inst.fabric ? 'fabric' : 'installed', releaseTime: inst.time } : { id, type: 'release', releaseTime: '' };
}

function wikiSetView() {
  const has = !!wiki.selectedId;
  $('wiki-empty').hidden = has;
  $('wiki-brief').hidden = !(has && wiki.view === 'brief');
  $('wiki-detail').hidden = !(has && wiki.view === 'detail');
}

function wikiShowBrief(id) {
  wiki.selectedId = id;
  wiki.view = 'brief';
  const entry = wikiEntryOf(id);
  const { ids, fab } = wikiInstalledSets();
  const inst = ids.has(id);
  $('wb-version').textContent = id;
  const badge = $('wb-badge');
  badge.textContent = WIKI_TYPE_LABELS[entry.type] || entry.type;
  badge.dataset.type = entry.type;
  $('wb-facts').innerHTML =
    wikiFact('发布日期', (entry.releaseTime || entry.time || '—').slice(0, 10)) +
    wikiFact('版本类型', WIKI_TYPE_LABELS[entry.type] || entry.type) +
    wikiFact('安装状态', inst ? '已安装' : '未安装') +
    wikiFact('Fabric', !inst ? '—' : fab.has(id) ? '已安装' : '未安装');
  wikiSetView();
  renderWikiList();
  
  const active = document.querySelector('.wiki-item.active');
  if (active) active.scrollIntoView({ block: 'nearest' });
}

const wikiFact = (label, value) => `<div class="wb-fact"><div class="wf-label">${label}</div><div class="wf-value">${value}</div></div>`;

async function wikiShowDetail(id) {
  wiki.selectedId = id;
  wiki.view = 'detail';
  wikiSetView();
  $('wd-title').textContent = `${id} · 详细资料`;
  $('wd-facts').innerHTML = '<div class="wd-fact"><span class="wf-label">状态</span><span class="wf-value">载入中…</span></div>';
  let info = wiki.detailCache[id];
  if (!info) {
    const r = await api('wiki:versionInfo', id);
    info = r && r.ok ? r.info : { error: (r && r.error) || '获取版本信息失败' };
    wiki.detailCache[id] = info;
  }
  
  if (wiki.selectedId !== id || wiki.view !== 'detail') return;
  if (info.error) {
    $('wd-facts').innerHTML = `<div class="wd-fact"><span class="wf-label">出错了</span><span class="wf-value">${info.error}</span></div>`;
    return;
  }
  const entry = wikiEntryOf(id);
  const rows = [
    ['发布日期', (info.releaseTime || '—').slice(0, 10)],
    ['版本类型', WIKI_TYPE_LABELS[entry.type] || entry.type],
    ['安装状态', info.installed ? (info.fabric ? '已安装（Fabric）' : '已安装') : '未安装'],
    ['Java 版本', info.javaMajor ? `Java ${info.javaMajor}` : '—'],
    ['资源索引', info.assetIndex || '—'],
    ['主类', info.mainClass || '—'],
    ['客户端大小', info.jarSize ? fmtBytes(info.jarSize) : '—'],
    ['客户端 SHA1', info.clientSha1 ? info.clientSha1.slice(0, 16) + '…' : '—'],
    ['继承自', info.inheritsFrom || '—'],
  ];
  $('wd-facts').innerHTML = rows
    .map(([label, value]) => `<div class="wd-fact"><span class="wf-label">${label}</span><span class="wf-value">${value}</span></div>`)
    .join('');
  $('wiki-btn-open-text').textContent = `在 Minecraft Wiki 查看 ${id}`;
  $('wiki-btn-open').onclick = () => api('shell:openExternal', info.wikiUrl);
  wikiLoadNotes(id);
  wikiLoadBrowser(id);
}

async function wikiLoadBrowser(id) {
  const wrap = $('wd-browser');
  const view = $('wd-browser-view');
  if (!wrap || !view) return;
  wrap.hidden = false;
  $('wd-browser-label').textContent = '中文 Minecraft Wiki';
  $('wd-browser-url').textContent = '正在定位词条…';

  let target = wiki.targetCache[id];
  if (!target) {
    try {
      const r = await api('wiki:target', id);
      target = r && r.ok ? r.target : null;
    } catch { target = null; }
    wiki.targetCache[id] = target;
  }
  
  if (wiki.selectedId !== id || wiki.view !== 'detail') return;
  if (!target || !target.url) {
    $('wd-browser-url').textContent = '未能定位词条，可点右上角 ↗ 在浏览器打开';
    return;
  }
  $('wd-browser-label').textContent = target.lang === 'zh' ? '中文 Minecraft Wiki' : 'Minecraft Wiki（英文）';
  $('wd-browser-url').textContent = target.url;
  
  if (view.getAttribute('src') !== target.url) {
    view.setAttribute('src', target.url);
  }
  $('wd-browser-external').onclick = () => api('shell:openExternal', target.url);
  $('wd-browser-reload').onclick = () => {
    if (view.getAttribute('src')) view.setAttribute('src', target.url);
  };
}

function wikiBrowserOnReady() {
  const view = $('wd-browser-view');
  if (!view) return;
  
  view.addEventListener('dom-ready', async () => {
    const id = wiki.selectedId;
    if (!id || wiki.view !== 'detail') return;
    try {
      
      await new Promise((r) => setTimeout(r, 1200));
      const scrolled = await view.executeJavaScript(`
        (() => {
          try {
            const info = document.querySelector('.infobox');
            const box = document.querySelector('.mw-parser-output');
            let y = 0;
            if (info) {
              y = info.getBoundingClientRect().top + window.scrollY - 12;
            } else if (box) {
              y = box.getBoundingClientRect().top + window.scrollY - 12;
            }
            window.scrollTo(0, Math.max(0, y));
            return Math.round(window.scrollY);
          } catch (e) { return -1; }
        })()
      `);
      if (scrolled >= 0) {
        
        await new Promise((r) => setTimeout(r, 500));
      }
    } catch {}
  });
}

async function wikiLoadNotes(id) {
  const box = $('wd-notes');
  if (!box) return;
  box.hidden = false;
  box.innerHTML = '<div class="wd-notes-loading">正在载入官方更新日志…</div>';
  const ck = 'notes:' + id;
  let notes = wiki.detailCache[ck];
  if (!notes) {
    try {
      const r = await api('wiki:patchNotes', id);
      notes = r && r.ok ? r.notes : { found: false };
    } catch { notes = { found: false }; }
    wiki.detailCache[ck] = notes;
  }
  if (wiki.selectedId !== id || wiki.view !== 'detail') return;
  if (notes && notes.found) {
    box.innerHTML =
      `<div class="wd-notes-head">官方更新日志 · ${esc(notes.entry.title || id)}</div>` +
      (notes.entry.image ? `<img class="wd-notes-img" src="${esc(notes.entry.image)}" alt="" loading="lazy" onerror="this.remove()" />` : '') +
      `<div class="wiki-doc">${notes.entry.body || ''}</div>`;
  } else {
    
    box.hidden = true;
    box.innerHTML = '';
  }
}

async function wikiOpen() {
  await wikiLoadManifest();
  renderWikiList();
  wikiSetView();
}

function bindWikiPage() {
  let timer = null;
  $('wiki-query').addEventListener('input', (e) => {
    clearTimeout(timer);
    timer = setTimeout(() => { wiki.query = e.target.value.trim(); renderWikiList(); }, 160);
  });
  document.querySelectorAll('.wtab[data-wtab]').forEach((t) => (t.onclick = () => {
    document.querySelectorAll('.wtab[data-wtab]').forEach((x) => x.classList.toggle('active', x === t));
    wiki.tab = t.dataset.wtab;
    renderWikiList();
  }));
  $('wiki-btn-detail').onclick = () => { if (wiki.selectedId) wikiShowDetail(wiki.selectedId); };
  $('wiki-back').onclick = () => { wiki.view = 'brief'; wikiSetView(); };
}

bindUI();
bindSettings();
bindDownloadUI();
bindSettingsPage();
bindUpdateModal();
if (typeof bindAiPanel === 'function') bindAiPanel();
initDragDrop();
bindDropTypeModal();
dlLoaderInit();
bindWikiPage();
wikiBrowserOnReady();
bindOnlinePage();
if (window.AccountSettings) window.AccountSettings.init({
  getState: () => state,
  api,
  refresh,
  defaultSkin: DEFAULT_SKINS.steve,
  onVisibilityChange: () => { renderAccountList(); renderAccountSwitch(); },
});
refresh();
if (typeof aiLoadConfig === 'function') aiLoadConfig();

if (location.search.includes('modal=version')) setTimeout(openVersionModal, 350);
if (location.search.includes('modal=account')) setTimeout(() => {
  openAccountModal();
  const qs = new URLSearchParams(location.search);
  if (qs.get('mstab') === 'microsoft') {
    document.querySelector('.mtab[data-atab="microsoft"]').click();
    if (qs.get('mslogin')) setTimeout(() => $('btn-ms-login').click(), 300);
  }
}, 350);
if (location.search.includes('modal=vsettings')) setTimeout(openVSettingsModal, 350);
if (location.search.includes('modal=update')) setTimeout(() => checkUpdate(true), 500);

(function () {
  const qs = new URLSearchParams(location.search);
  const page = qs.get('page');
  if (page !== 'download' && page !== 'settings' && page !== 'wiki' && page !== 'online' && page !== 'manage') return;
  setTimeout(() => {
    const nav = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (nav) nav.click();
    
    const scat = qs.get('scat');
    if (page === 'settings' && scat) {
      const railBtn = document.querySelector(`.set-rail-item[data-scat="${scat}"]`);
      if (railBtn) railBtn.click();
    }
    
    if (page === 'wiki') {
      const wtab = qs.get('wtab');
      if (wtab) {
        const tabBtn = document.querySelector(`.wtab[data-wtab="${wtab}"]`);
        if (tabBtn) tabBtn.click();
      }
      const wikiv = qs.get('wikiv');
      if (wikiv) {
        const wait = setInterval(() => {
          if (manifestCache) {
            clearInterval(wait);
            if (qs.get('wikiq')) { wiki.query = qs.get('wikiq'); $('wiki-query').value = wiki.query; }
            wikiShowBrief(wikiv);
            if (qs.get('wikidetail')) wikiShowDetail(wikiv);
          }
        }, 200);
      } else if (qs.get('wikiq')) {
        wiki.query = qs.get('wikiq');
        $('wiki-query').value = wiki.query;
        renderWikiList();
      }
    }
    const src = qs.get('dlsrc');
    const srcSel = $('dl-source');
    if (src && srcSel && [...srcSel.options].some((o) => o.value === src)) {
      srcSel.value = src;
      srcSel.dispatchEvent(new Event('change'));
    }
    const cat = qs.get('dlcat');
    const openHover = () => {
      if (qs.get('dlhover')) {
        const timer = setInterval(() => {
          if (dl.loaded && dl.items.length) { clearInterval(timer); dlShowDetail(dl.items[0]); }
        }, 250);
      }
    };
    if (cat) {
      const catBtn = document.querySelector(`.dl-cat[data-cat="${cat}"]`);
      if (catBtn) catBtn.click();
      
      const wait = setInterval(() => { if (dl.loaded && dl.items.length) { clearInterval(wait); openHover(); } }, 250);
    } else {
      openHover();
    }
  }, 400);
})();

(function () {
  const qs = new URLSearchParams(location.search);
  if (qs.get('drop')) $('drop-overlay').hidden = false;
  if (qs.get('droptype')) {
    $('drop-type-file').textContent = qs.get('droptype') === '1' ? '示例整合包.zip' : qs.get('droptype');
    $('modal-drop-type').hidden = false;
  }
})();

window.addEventListener('error', (e) => {
  const msg = (e && e.message) || '未知错误';
  if (/Cannot set properties of null|Cannot read properties of null/.test(msg)) {
    toast('界面出现异常：' + msg + '（可继续操作，欢迎反馈）');
  }
});
window.addEventListener('unhandledrejection', (e) => {
  const msg = (e && e.reason && e.reason.message) || String(e.reason || '未知错误');
  toast('操作未完成：' + msg);
});

const online = {
  versionId: '',
  port: '',
  provider: 'serveo',
  address: '',
  running: false,
  logs: [],
};

function onlineSetStatus(text, kind) {
  const el = $('on-status');
  if (!el) return;
  el.textContent = text;
  el.className = 'on-status' + (kind ? ' ' + kind : '');
}

function onlineRenderVersions() {
  const box = $('on-versions');
  if (!box) return;
  const list = (state && state.installed) || [];
  if (!list.length) {
    box.innerHTML = '<div class="on-ver-empty">还没有已安装的游戏版本。先到「下载」页装一个再来开服。</div>';
    return;
  }
  box.innerHTML = '';
  for (const v of list) {
    const row = document.createElement('div');
    row.className = 'on-ver' + (v.id === online.versionId ? ' active' : '');
    row.dataset.id = v.id;
    const badge = v.loader || (v.fabric ? 'fabric' : '');
    row.innerHTML = `<span class="on-ver-id">${esc(v.id)}</span>` +
      (badge ? `<span class="on-ver-badge">${esc(badge)}</span>` : '') +
      (v.time ? `<span class="on-ver-badge">${esc(v.time)}</span>` : '');
    row.onclick = async () => {
      online.versionId = v.id;
      onlineRenderVersions();
      
      const r = await api('game:launch', v.id);
      if (r && r.ok) {
        onlineSetStatus(`已启动 ${v.id}，请在游戏里「对局域网开放」，然后点「扫描端口」`);
        toast(`已启动 ${v.id}，在游戏里开局域网后回来点「扫描端口」`, true);
      } else {
        onlineSetStatus('启动失败：' + ((r && r.error) || '未知错误'), 'err');
        toast('启动失败：' + ((r && r.error) || '未知错误'));
      }
    };
    box.appendChild(row);
  }
}

async function onlineScanPorts() {
  const result = $('on-scan-result');
  const btn = $('on-scan');
  result.textContent = '正在扫描本机端口…';
  btn.disabled = true;
  try {
    const r = await api('online:scanPorts');
    if (r && r.ok && r.ports && r.ports.length) {
      online.port = String(r.ports[0]);
      $('on-port-input').value = online.port;
      result.innerHTML = `找到 <b>${r.ports.length}</b> 个 Minecraft 服务端端口：<b>${r.ports.join(', ')}</b>` +
        (r.ports.length > 1 ? '（已填入第一个）' : '');
      onlineSetStatus('端口已就绪，点「开始穿透」生成公网地址');
    } else if (r && r.ok) {
      result.innerHTML = '没扫到 Minecraft 服务端。请确认游戏已启动，并在存档里点了「对局域网开放」。';
      onlineSetStatus('未找到 MC 服务端', 'err');
    } else {
      result.textContent = '扫描失败：' + ((r && r.error) || '未知错误');
    }
  } catch (e) {
    result.textContent = '扫描失败：' + (e.message || e);
  }
  btn.disabled = false;
}

function onlineSyncProviderRow() {
  const row = $('on-token-row');
  if (row) row.hidden = online.provider !== 'ngrok';
}

async function onlineStartTunnel() {
  const port = parseInt($('on-port-input').value || online.port, 10);
  if (!port || port < 1 || port > 65535) {
    onlineSetStatus('请先填写或扫描出局域网端口', 'err');
    toast('请先填写或扫描出局域网端口');
    return;
  }
  online.port = String(port);
  const provider = $('on-provider').value || 'serveo';
  online.provider = provider;

  const btn = $('on-start');
  btn.disabled = true;
  onlineSetStatus('正在建立隧道…');
  $('on-logs').textContent = '';
  online.logs = [];

  try {
    const r = await api('online:startTunnel', { port, provider });
    if (r && r.ok && r.address) {
      const addrText = fmtAddr(r.address);
      online.address = addrText;
      online.running = true;
      $('on-address').textContent = addrText;
      $('on-copy').disabled = false;
      $('on-stop').hidden = false;
      onlineSetStatus(`隧道已建立（${provider}），把这个地址发给朋友：${addrText}`, 'ok');
      toast('公网地址：' + addrText, true);
    } else {
      onlineSetStatus('隧道建立失败：' + ((r && r.error) || '未知错误'), 'err');
      toast('隧道建立失败：' + ((r && r.error) || '未知错误'));
    }
  } catch (e) {
    onlineSetStatus('隧道建立失败：' + (e.message || e), 'err');
  }
  btn.disabled = false;
}

async function onlineStopTunnel() {
  try { await api('online:stopTunnel'); } catch {}
  online.running = false;
  online.address = '';
  $('on-address').textContent = '—';
  $('on-copy').disabled = true;
  $('on-stop').hidden = true;
  onlineSetStatus('隧道已停止');
}

async function onlineJoin() {
  const input = $('on-join-input').value.trim();
  const msg = $('on-join-msg');
  const btn = $('on-join');
  if (!input) {
    msg.className = 'on-join-msg err';
    msg.textContent = '请先粘贴对方的公网地址';
    return;
  }
  btn.disabled = true;
  msg.className = 'on-join-msg';
  msg.textContent = '正在连接…';
  try {
    const versionId = online.versionId || (state && state.settings && state.settings.selectedVersionId);
    if (!versionId) {
      msg.className = 'on-join-msg err';
      msg.textContent = '请先在左边选一个已安装的版本（进服用同一个版本）';
      btn.disabled = false;
      return;
    }
    let warn = '';
    try {
      const probe = await api('online:probe', { address: input });
      if (probe && probe.ok && probe.result && probe.result.ok === false) {
        warn = '（探测未通过：' + (probe.result.reason || '未知原因') + '，仍会尝试启动）';
      }
    } catch {}

    msg.textContent = '正在启动游戏…';
    const r = await api('online:joinServer', { address: input, versionId });
    if (r && r.ok) {
      msg.className = 'on-join-msg ok';
      msg.textContent = '已启动游戏，正在自动连接 ' + input
        + (warn || '') + '（仅本次生效，不会保存；想永久自动进服请在「设置 → 自动进入服务器」里填）';
      toast('正在启动游戏并连接 ' + input, true);
    } else {
      msg.className = 'on-join-msg err';
      msg.textContent = '加入失败：' + ((r && r.error) || '未知错误');
    }
  } catch (e) {
    msg.className = 'on-join-msg err';
    msg.textContent = '加入失败：' + (e.message || e);
  }
  btn.disabled = false;
}

async function onlineOpen() {
  if (!state || !state.installed) await refresh();
  onlineRenderVersions();
  onlineSyncProviderRow();
  twSwitchMode(taowaUI.mode);
  
  try {
    const r = await api('online:getConfig');
    if (r && r.ok && r.config) {
      if (r.config.provider) {
        online.provider = r.config.provider;
        $('on-provider').value = r.config.provider;
        onlineSyncProviderRow();
      }
      if (r.config.ngrokToken) $('on-token').value = r.config.ngrokToken;
      
      if (r.config.tunnel && r.config.tunnel.running && r.config.tunnel.address) {
        online.address = fmtAddr(r.config.tunnel.address);
        online.running = true;
        $('on-address').textContent = online.address;
        $('on-copy').disabled = false;
        $('on-stop').hidden = false;
        onlineSetStatus('隧道运行中（' + (r.config.tunnel.provider || '') + '）', 'ok');
      }
    }
  } catch {}
}

function bindOnlinePage() {
  $('on-scan').onclick = onlineScanPorts;
  $('on-start').onclick = onlineStartTunnel;
  $('on-stop').onclick = onlineStopTunnel;
  $('on-join').onclick = onlineJoin;
  $('on-provider').onchange = (e) => {
    online.provider = e.target.value;
    onlineSyncProviderRow();
  };
  $('on-token-save').onclick = async () => {
    const token = $('on-token').value.trim();
    const r = await api('online:saveConfig', { provider: online.provider, ngrokToken: token });
    if (r && r.ok) toast('已保存', true);
    else toast('保存失败');
  };
  $('on-copy').onclick = async () => {
    if (!online.address) return;
    try {
      await navigator.clipboard.writeText(online.address);
      toast('已复制：' + online.address, true);
    } catch {
      
      const el = $('on-address');
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      toast('已选中地址，按 Ctrl+C 复制');
    }
  };
  for (const tab of document.querySelectorAll('.on-mode-tab')) {
    tab.onclick = () => twSwitchMode(tab.getAttribute('data-mode'));
  }
  $('tw-bin-save').onclick = twSaveBinDir;
  if ($('tw-bin-install')) $('tw-bin-install').onclick = () => installEasyTier('tw');
  $('tw-gen-code').onclick = twGenCode;
  $('tw-create').onclick = twCreateRoom;
  $('tw-scan-port').onclick = twScanPort;
  $('tw-set-port').onclick = twSetPort;
  $('tw-join-room').onclick = twJoinRoom;
  $('tw-join-game').onclick = twJoinGame;
  $('tw-stop').onclick = twStop;
  $('tw-copy-code').onclick = twCopyCode;
  $('hub-bin-save').onclick = hubSaveBinDir;
  if ($('hub-bin-install')) $('hub-bin-install').onclick = () => installEasyTier('hub');
  $('hub-gen-code').onclick = hubGenCode;
  $('hub-create').onclick = hubCreateRoom;
  $('hub-scan-port').onclick = hubScanPort;
  $('hub-set-port').onclick = hubSetPort;
  $('hub-join-room').onclick = hubJoinRoom;
  if ($('hub-quick-join')) $('hub-quick-join').onclick = hubQuickJoin;
  $('hub-join-game').onclick = hubJoinGame;
  $('hub-stop').onclick = hubStop;
  $('hub-copy-code').onclick = hubCopyCode;
  for (const pill of document.querySelectorAll('.tw-role-pill')) {
    pill.onclick = () => {
      const role = pill.getAttribute('data-role');
      if (pill.closest('#page-online-hub')) hubSwitchRole(role);
      else twSwitchRole(role);
    };
  }
}

const taowaUI = { mode: 'standard', role: 'host', address: '', logs: [], timer: null, generation: 0 };

function twClearTimer() {
  if (taowaUI.timer) { clearInterval(taowaUI.timer); taowaUI.timer = null; }
}

function twInvalidateOps() {
  twResetUI('');
}

function twResetUI(message) {
  taowaUI.generation++;
  taowaUI.address = '';
  twClearTimer();
  twStatus('未运行', false);
  const stop = $('tw-stop');
  if (stop) stop.hidden = true;
  const joinGame = $('tw-join-game');
  if (joinGame) joinGame.hidden = true;
  const codeBox = $('tw-code-box');
  if (codeBox) codeBox.hidden = true;
  const joinResult = $('tw-join-result');
  if (joinResult) joinResult.hidden = true;
  if (message) {
    twMsg('tw-host-msg', message);
    twMsg('tw-guest-msg', message);
  }
}

function twSwitchMode(mode) {
  taowaUI.mode = mode;
  for (const tab of document.querySelectorAll('.on-mode-tab')) {
    tab.classList.toggle('active', tab.getAttribute('data-mode') === mode);
  }
  const std = $('page-online-standard');
  const tw = $('page-online-taowa');
  const hub = $('page-online-hub');
  if (std) std.hidden = mode !== 'standard';
  if (tw) tw.classList.toggle('active', mode === 'taowa');
  if (hub) hub.classList.toggle('active', mode === 'hub');
  if (mode === 'taowa') { twRefreshStatus(); twLoadBinInfo(); }
  else if (mode === 'hub') { hubRefreshStatus(); hubLoadBinInfo(); }
  else { twClearTimer(); hubClearTimer(); }
}

function twSwitchRole(role) {
  taowaUI.role = role;
  for (const pill of document.querySelectorAll('.tw-role-pill')) {
    pill.classList.toggle('active', pill.getAttribute('data-role') === role);
  }
  $('tw-host-pane').hidden = role !== 'host';
  $('tw-guest-pane').hidden = role !== 'guest';
}

function twMsg(id, text, kind) {
  const el = $(id);
  if (!el) return;
  el.textContent = text || '';
  el.className = 'tw-msg' + (kind ? ' ' + kind : '');
}

function twStatus(text, on) {
  const el = $('tw-status-pill');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('on', !!on);
}

async function twLoadBinInfo() {
  try {
    const r = await api('taowa:binInfo');
    const bin = r && r.bin;
    if (!bin) return;
    const el = $('tw-bin-status');
    if (bin.ready) {
      el.textContent = '已就绪：' + (bin.dir || '随包组件');
      el.style.color = 'var(--green-deep)';
    } else {
      el.textContent = '未安装 EasyTier 组件（联机不可用）';
      el.style.color = 'var(--red-deep)';
    }
  } catch {}
}

async function installEasyTier(side) {
  const prefix = side === 'hub' ? 'hub' : 'tw';
  const btn = $(prefix + '-bin-install');
  const msgId = prefix + '-bin-msg';
  const msg = side === 'hub' ? hubMsg : twMsg;
  if (btn) { btn.disabled = true; btn.textContent = '安装中…'; }
  msg(msgId, '正在下载并安装 EasyTier 组件，请稍候…', '');
  try {
    const r = await api('easytier:install');
    if (r && r.ok) {
      if (r.already) {
        msg(msgId, r.message || 'EasyTier 组件已就绪，无需重复安装', 'ok');
        toast('EasyTier 组件已就绪', true);
      } else {
        msg(msgId, 'EasyTier 组件安装完成（' + (r.version || '') + '）', 'ok');
        toast('EasyTier 组件已安装', true);
      }
      if (side === 'hub') await hubLoadBinInfo(); else await twLoadBinInfo();
    } else {
      msg(msgId, '安装失败：' + ((r && r.error) || '未知错误'), 'err');
    }
  } catch (e) {
    msg(msgId, '安装失败：' + (e.message || e), 'err');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '一键安装组件'; }
  }
}

async function twSaveBinDir() {
  const dir = $('tw-bin-dir').value.trim();
  try {
    const r = await api('taowa:setBinDir', { dir });
    if (r && r.ok) {
      toast('已保存', true);
      twMsg('tw-bin-msg', r.bin && r.bin.ready ? '组件已就绪' : '该目录未找到 easytier-core / easytier-cli', r.bin && r.bin.ready ? 'ok' : 'err');
      twLoadBinInfo();
    } else twMsg('tw-bin-msg', '保存失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { twMsg('tw-bin-msg', '保存失败：' + (e.message || e), 'err'); }
}

async function twGenCode() {
  try {
    const r = await api('taowa:genCode');
    if (r && r.ok) { $('tw-room-input').value = r.code; twMsg('tw-host-msg', '已生成房间码，点「创建联机房间」生效', 'ok'); }
    else twMsg('tw-host-msg', '生成失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { twMsg('tw-host-msg', '生成失败：' + (e.message || e), 'err'); }
}

async function twCreateRoom() {
  const code = $('tw-room-input').value.trim();
  twMsg('tw-host-msg', '正在创建房间并启动 P2P 节点…');
  const btn = $('tw-create'); btn.disabled = true;
  const gen = taowaUI.generation;
  try {
    const r = await api('taowa:host', { code });
    if (gen !== taowaUI.generation) return;
    if (r && r.ok) {
      $('tw-code').textContent = r.code;
      $('tw-code-box').hidden = false;
      twMsg('tw-host-msg', '房间已创建。现在启动游戏并对局域网开放，然后设置端口。', 'ok');
      twStatus('房主运行中', true);
      $('tw-stop').hidden = false;
      twStartLogTimer();
    } else {
      twInvalidateOps();
      twMsg('tw-host-msg', '创建失败：' + ((r && r.error) || ''), 'err');
    }
  } catch (e) { if (gen === taowaUI.generation) { twInvalidateOps(); twMsg('tw-host-msg', '创建失败：' + (e.message || e), 'err'); } }
  finally { btn.disabled = false; }
}

async function twScanPort() {
  twMsg('tw-host-msg', '正在扫描本机 Minecraft 端口…');
  try {
    const r = await api('taowa:scanHostPort');
    if (r && r.ok && r.ports && r.ports.length) {
      $('tw-mc-port').value = String(r.selected || r.ports[0]);
      twMsg('tw-host-msg', '找到端口：' + r.ports.join(', ') + '（已填入第一个），点「设置端口」确认', 'ok');
    } else {
      twMsg('tw-host-msg', '未找到端口。请确认游戏已启动且已「对局域网开放」，或手动填写。', 'err');
    }
  } catch (e) { twMsg('tw-host-msg', '扫描失败：' + (e.message || e), 'err'); }
}

async function twSetPort() {
  const port = parseInt($('tw-mc-port').value, 10);
  if (!port || port < 1 || port > 65535) { twMsg('tw-host-msg', '请填写有效端口', 'err'); return; }
  try {
    const r = await api('taowa:setHostPort', { port });
    if (r && r.ok) twMsg('tw-host-msg', '端口已设为 ' + port + '，房客现在可以加入并进服了', 'ok');
    else twMsg('tw-host-msg', '设置失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { twMsg('tw-host-msg', '设置失败：' + (e.message || e), 'err'); }
}

async function twJoinRoom() {
  const code = $('tw-join-code').value.trim();
  if (!code) { twMsg('tw-guest-msg', '请填写房主给的房间码', 'err'); return; }
  twMsg('tw-guest-msg', '正在加入 P2P 网络并寻找房主…（最多约 25 秒）');
  const btn = $('tw-join-room'); btn.disabled = true;
  const gen = taowaUI.generation;
  try {
    const r = await api('taowa:join', { code });
    if (gen !== taowaUI.generation) return;
    if (r && r.ok) {
      taowaUI.address = r.address;
      twMsg('tw-guest-msg', '已连上房主：' + r.address, 'ok');
      const result = $('tw-join-result');
      result.hidden = false;
      result.innerHTML = '<b>联机地址：</b>' + r.address + '<br><b>房间码：</b>' + r.code;
      $('tw-join-game').hidden = false;
      twStatus('房客已连接', true);
      $('tw-stop').hidden = false;
      twStartLogTimer();
    } else {
      twInvalidateOps();
      twMsg('tw-guest-msg', '加入失败：' + ((r && r.error) || ''), 'err');
    }
  } catch (e) { if (gen === taowaUI.generation) { twInvalidateOps(); twMsg('tw-guest-msg', '加入失败：' + (e.message || e), 'err'); } }
  finally { btn.disabled = false; }
}

async function twJoinGame() {
  if (!taowaUI.address) { twMsg('tw-guest-msg', '请先加入房间', 'err'); return; }
  const versionId = online.versionId || (state && state.settings && state.settings.selectedVersionId);
  if (!versionId) { twMsg('tw-guest-msg', '请先在左边选一个已安装的版本', 'err'); return; }
  twMsg('tw-guest-msg', '正在启动游戏并连接…');
  try {
    const r = await api('taowa:joinGame', { address: taowaUI.address, versionId });
    if (r && r.ok) twMsg('tw-guest-msg', '已启动游戏，正在自动连接 ' + taowaUI.address, 'ok');
    else twMsg('tw-guest-msg', '启动失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { twMsg('tw-guest-msg', '启动失败：' + (e.message || e), 'err'); }
}

async function twStop() {
  try { await api('taowa:stop'); } catch {}
  twResetUI('联机已停止');
}

async function twCopyCode() {
  const text = $('tw-code').textContent;
  if (!text || text === '—') return;
  try { await navigator.clipboard.writeText(text); toast('房间码已复制', true); }
  catch { toast('复制失败，请手动选择'); }
}

function twStartLogTimer() {
  twClearTimer();
  taowaUI.timer = setInterval(twRefreshStatus, 2500);
}

async function twRefreshStatus() {
  const gen = taowaUI.generation;
  try {
    const r = await api('taowa:status');
    if (gen !== taowaUI.generation) return;
    const st = r && r.status;
    if (!st) return;
    const logs = $('tw-logs');
    if (logs && Array.isArray(st.logs)) {
      const text = st.logs.slice(-15).join('\n');
      if (text !== taowaUI.logs.join('\n')) { taowaUI.logs = st.logs.slice(-15); logs.textContent = text; }
    }
    if (st.running) {
      if (!taowaUI.timer && taowaUI.mode === 'taowa') twStartLogTimer();
    } else {
      twResetUI('节点已退出，联机已断开');
    }
  } catch {}
}

const hubUI = { role: 'host', address: '', logs: [], timer: null, generation: 0 };

function hubClearTimer() {
  if (hubUI.timer) { clearInterval(hubUI.timer); hubUI.timer = null; }
}

function hubInvalidateOps() {
  hubResetUI('');
}

function hubResetUI(message) {
  hubUI.generation++;
  hubUI.address = '';
  hubClearTimer();
  hubStatus('未运行', false);
  const stop = $('hub-stop');
  if (stop) stop.hidden = true;
  const joinGame = $('hub-join-game');
  if (joinGame) joinGame.hidden = true;
  const codeBox = $('hub-code-box');
  if (codeBox) codeBox.hidden = true;
  const joinResult = $('hub-join-result');
  if (joinResult) joinResult.hidden = true;
  if (message) {
    hubMsg('hub-host-msg', message);
    hubMsg('hub-guest-msg', message);
  }
}

function hubSwitchRole(role) {
  hubUI.role = role;
  for (const pill of document.querySelectorAll('#page-online-hub .tw-role-pill')) {
    pill.classList.toggle('active', pill.getAttribute('data-role') === role);
  }
  const hostPane = $('hub-host-pane');
  const guestPane = $('hub-guest-pane');
  if (hostPane) hostPane.hidden = role !== 'host';
  if (guestPane) guestPane.hidden = role !== 'guest';
}

function hubMsg(id, text, kind) {
  const el = $(id);
  if (!el) return;
  el.textContent = text || '';
  el.className = 'tw-msg' + (kind ? ' ' + kind : '');
}

function hubStatus(text, on) {
  const el = $('hub-status-pill');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('on', !!on);
}

async function hubLoadBinInfo() {
  try {
    const r = await api('hub:binInfo');
    const bin = r && r.bin;
    if (!bin) return;
    const el = $('hub-bin-status');
    if (!el) return;
    if (bin.ready) {
      el.textContent = '已就绪：' + (bin.dir || '随包组件');
      el.style.color = 'var(--green-deep)';
    } else {
      el.textContent = '未安装 EasyTier 组件（联机不可用）';
      el.style.color = 'var(--red-deep)';
    }
  } catch {}
}

async function hubSaveBinDir() {
  const dirEl = $('hub-bin-dir');
  const dir = dirEl ? dirEl.value.trim() : '';
  try {
    const r = await api('hub:setBinDir', { dir });
    if (r && r.ok) {
      toast('已保存', true);
      hubMsg('hub-bin-msg', r.bin && r.bin.ready ? '组件已就绪' : '该目录未找到 easytier-core / easytier-cli', r.bin && r.bin.ready ? 'ok' : 'err');
      hubLoadBinInfo();
    } else hubMsg('hub-bin-msg', '保存失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { hubMsg('hub-bin-msg', '保存失败：' + (e.message || e), 'err'); }
}

async function hubGenCode() {
  try {
    const r = await api('hub:genCode');
    const input = $('hub-room-input');
    if (r && r.ok) {
      if (input) input.value = r.code;
      hubMsg('hub-host-msg', '已生成 4 组 5 位房间码，点「创建联机房间」生效', 'ok');
    } else hubMsg('hub-host-msg', '生成失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { hubMsg('hub-host-msg', '生成失败：' + (e.message || e), 'err'); }
}

async function hubCreateRoom() {
  const input = $('hub-room-input');
  const code = input ? input.value.trim() : '';
  hubMsg('hub-host-msg', '正在创建枢纽房间并启动 P2P 节点…');
  const btn = $('hub-create'); btn.disabled = true;
  const gen = hubUI.generation;
  try {
    const r = await api('hub:host', { code });
    if (gen !== hubUI.generation) return;
    if (r && r.ok) {
      const codeEl = $('hub-code');
      if (codeEl) codeEl.textContent = r.code;
      const codeBox = $('hub-code-box');
      if (codeBox) codeBox.hidden = false;
      hubMsg('hub-host-msg', '房间已创建。现在启动游戏并对局域网开放，然后设置端口。', 'ok');
      hubStatus('房主运行中', true);
      const stop = $('hub-stop');
      if (stop) stop.hidden = false;
      hubStartLogTimer();
    } else {
      hubInvalidateOps();
      hubMsg('hub-host-msg', '创建失败：' + ((r && r.error) || ''), 'err');
    }
  } catch (e) { if (gen === hubUI.generation) { hubInvalidateOps(); hubMsg('hub-host-msg', '创建失败：' + (e.message || e), 'err'); } }
  finally { btn.disabled = false; }
}

async function hubScanPort() {
  hubMsg('hub-host-msg', '正在扫描本机 Minecraft 端口…');
  try {
    const r = await api('hub:scanHostPort');
    const portInput = $('hub-mc-port');
    if (r && r.ok && r.ports && r.ports.length) {
      if (portInput) portInput.value = String(r.selected || r.ports[0]);
      hubMsg('hub-host-msg', '找到端口：' + r.ports.join(', ') + '（已填入第一个），点「设置端口」确认', 'ok');
    } else {
      hubMsg('hub-host-msg', '未找到端口。请确认游戏已启动且已「对局域网开放」，或手动填写。', 'err');
    }
  } catch (e) { hubMsg('hub-host-msg', '扫描失败：' + (e.message || e), 'err'); }
}

async function hubSetPort() {
  const portInput = $('hub-mc-port');
  const port = parseInt(portInput ? portInput.value : '', 10);
  if (!port || port < 1 || port > 65535) { hubMsg('hub-host-msg', '请填写有效端口', 'err'); return; }
  try {
    const r = await api('hub:setHostPort', { port });
    if (r && r.ok) hubMsg('hub-host-msg', '端口已设为 ' + port + '，房客现在可以加入并进服了', 'ok');
    else hubMsg('hub-host-msg', '设置失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { hubMsg('hub-host-msg', '设置失败：' + (e.message || e), 'err'); }
}

async function hubJoinRoom() {
  const input = $('hub-join-code');
  const code = input ? input.value.trim() : '';
  if (!code) { hubMsg('hub-guest-msg', '请填写房主给的房间码', 'err'); return; }
  hubMsg('hub-guest-msg', '正在加入枢纽 P2P 网络并寻找房主…（最多约 25 秒）');
  const btn = $('hub-join-room'); btn.disabled = true;
  const gen = hubUI.generation;
  try {
    const r = await api('hub:join', { code });
    if (gen !== hubUI.generation) return;
    if (r && r.ok) {
      hubUI.address = r.address;
      hubMsg('hub-guest-msg', '已连上房主：' + r.address, 'ok');
      const result = $('hub-join-result');
      if (result) {
        result.hidden = false;
        result.innerHTML = '<b>联机地址：</b>' + r.address + '<br><b>房间码：</b>' + r.code;
      }
      const joinGame = $('hub-join-game');
      if (joinGame) joinGame.hidden = false;
      hubStatus('房客已连接', true);
      const stop = $('hub-stop');
      if (stop) stop.hidden = false;
      hubStartLogTimer();
    } else {
      hubInvalidateOps();
      hubMsg('hub-guest-msg', '加入失败：' + ((r && r.error) || ''), 'err');
    }
  } catch (e) { if (gen === hubUI.generation) { hubInvalidateOps(); hubMsg('hub-guest-msg', '加入失败：' + (e.message || e), 'err'); } }
  finally { btn.disabled = false; }
}

async function hubQuickJoin() {
  const input = $('hub-join-code');
  const code = input ? input.value.trim() : '';
  if (!code) { hubMsg('hub-guest-msg', '请填写房主给的房间码', 'err'); return; }
  const versionId = online.versionId || (state && state.settings && state.settings.selectedVersionId);
  if (!versionId) { hubMsg('hub-guest-msg', '请先在左边选一个已安装的版本', 'err'); return; }
  hubMsg('hub-guest-msg', '一键联机：正在组网并启动游戏…（最多约 25 秒）');
  const qbtn = $('hub-quick-join'); if (qbtn) qbtn.disabled = true;
  const jbtn = $('hub-join-room'); if (jbtn) jbtn.disabled = true;
  try {
    const r = await api('hub:quickJoin', { code, versionId });
    if (r && r.ok) {
      hubUI.address = r.address;
      hubMsg('hub-guest-msg', '已一键联机：启动游戏连接 ' + r.address, 'ok');
      const result = $('hub-join-result');
      if (result) { result.hidden = false; result.innerHTML = '<b>联机地址：</b>' + r.address + '<br><b>房间码：</b>' + r.code; }
      const joinGame = $('hub-join-game'); if (joinGame) joinGame.hidden = true;
      hubStatus('一键联机已启动', true);
      const stop = $('hub-stop'); if (stop) stop.hidden = false;
      hubStartLogTimer();
    } else {
      hubMsg('hub-guest-msg', '一键联机失败' + ((r && r.stage) ? '（' + r.stage + '）' : '') + '：' + ((r && r.error) || ''), 'err');
    }
  } catch (e) { hubMsg('hub-guest-msg', '一键联机失败：' + (e.message || e), 'err'); }
  finally { if (qbtn) qbtn.disabled = false; if (jbtn) jbtn.disabled = false; }
}

async function hubJoinGame() {
  if (!hubUI.address) { hubMsg('hub-guest-msg', '请先加入房间', 'err'); return; }
  const versionId = online.versionId || (state && state.settings && state.settings.selectedVersionId);
  if (!versionId) { hubMsg('hub-guest-msg', '请先在左边选一个已安装的版本', 'err'); return; }
  hubMsg('hub-guest-msg', '正在启动游戏并连接…');
  try {
    const r = await api('hub:joinGame', { address: hubUI.address, versionId });
    if (r && r.ok) hubMsg('hub-guest-msg', '已启动游戏，正在自动连接 ' + hubUI.address, 'ok');
    else hubMsg('hub-guest-msg', '启动失败：' + ((r && r.error) || ''), 'err');
  } catch (e) { hubMsg('hub-guest-msg', '启动失败：' + (e.message || e), 'err'); }
}

async function hubStop() {
  try { await api('hub:stop'); } catch {}
  hubResetUI('联机已停止');
}

async function hubCopyCode() {
  const el = $('hub-code');
  const text = el ? el.textContent : '';
  if (!text || text === '—') return;
  try { await navigator.clipboard.writeText(text); toast('房间码已复制', true); }
  catch { toast('复制失败，请手动选择'); }
}

function hubStartLogTimer() {
  hubClearTimer();
  hubUI.timer = setInterval(hubRefreshStatus, 2500);
}

async function hubRefreshStatus() {
  const gen = hubUI.generation;
  try {
    const r = await api('hub:status');
    if (gen !== hubUI.generation) return;
    const st = r && r.status;
    if (!st) return;
    const logs = $('hub-logs');
    if (logs && Array.isArray(st.logs)) {
      const text = st.logs.slice(-15).join('\n');
      if (text !== hubUI.logs.join('\n')) { hubUI.logs = st.logs.slice(-15); logs.textContent = text; }
    }
    if (st.running) {
      if (!hubUI.timer && taowaUI.mode === 'hub') hubStartLogTimer();
    } else {
      hubResetUI('节点已退出，联机已断开');
    }
  } catch {}
}

const crashReportState = { report: null, text: '', diagnosis: null, logTail: '' };

function crEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderCrashReportModal(st) {
  const $ = (id) => document.getElementById(id);
  const r = st.report;
  if (!r) return;
  crashReportState.report = r; crashReportState.text = st.text || '';
  crashReportState.diagnosis = st.diagnosis || null; crashReportState.logTail = st.logTail || '';

  const sev = { fatal: '致命', error: '错误', unknown: '未识别' }[r.severity] || r.severity;
  const sevCls = r.severity === 'fatal' ? 'fatal' : r.severity === 'error' ? 'err' : '';
  if ($('cr-summary')) $('cr-summary').innerHTML =
    `<div class="cr-summary-top"><span class="cr-sev ${sevCls}">${crEsc(sev)}</span>` +
    `<span class="cr-phase">崩溃阶段：${crEsc(r.phase && r.phase.label || '未知')}</span>` +
    `<span class="cr-lines">${r.lines || 0} 行日志</span></div>` +
    `<div class="cr-summary-text">${crEsc(r.summary)}</div>` +
    (r.description ? `<div class="cr-desc">${crEsc(r.description)}</div>` : '');

  const chain = [];
  if (r.exception) chain.push({ type: r.exception.type, message: r.exception.message, via: '顶层异常' });
  for (const c of (r.chain || [])) chain.push({ type: c.type, message: c.message, via: c.via === 'suppressed' ? 'Suppressed' : 'Caused by' });
  const show = (id, on, html) => { const w = $(id), b = $(id.replace('-wrap', '')); if (w) w.hidden = !on; if (b && html !== undefined) b.innerHTML = html; };
  show('cr-chain-wrap', chain.length,
    chain.map((c) => `<div class="cr-chain-row"><span class="cr-via">${crEsc(c.via)}</span><b>${crEsc(c.type)}</b><span>${crEsc(c.message)}</span></div>`).join(''));

  const mods = r.mods || [];
  show('cr-mods-wrap', mods.length,
    mods.map((m) => `<span class="cr-chip" title="${crEsc(m.reason)}">${crEsc(m.name)}</span>`).join(''));

  const frames = (r.frames || []).slice(0, 12);
  show('cr-frames-wrap', frames.length,
    frames.map((f) => `<div class="cr-frame ${f.isMc ? 'mc' : f.isMod ? 'mod' : ''}">at ${crEsc(f.cls)}.${crEsc(f.method)}(${crEsc(f.file)}${f.line ? ':' + f.line : ''})</div>`).join(''));

  const envNames = { java: 'Java', mc: '游戏版本', loader: '加载器', forge: 'Forge 版本', memory: '内存', gpu: '显卡 / 渲染器', os: '系统', launcher: '启动器标记' };
  const env = Object.entries(r.env || {}).filter(([, v]) => v);
  show('cr-env-wrap', env.length,
    env.map(([k, v]) => `<div class="cr-env-row"><span>${crEsc(envNames[k] || k)}</span><b>${crEsc(v)}</b></div>`).join(''));

  const advice = r.advice || [];
  show('cr-advice-wrap', advice.length,
    advice.map((a, i) => `<div class="cr-advice-row"><span>${i + 1}</span>${crEsc(a)}</div>`).join(''));

  const d = st.diagnosis;
  const hasDiag = !!(d && ((d.causes || []).length || (d.fixes || []).length));
  const diagWrap = $('cr-diag-wrap');
  if (diagWrap) diagWrap.hidden = !hasDiag;
  if (hasDiag) {
    if ($('cr-causes')) $('cr-causes').innerHTML = (d.causes || []).map((c) =>
      `<div class="cr-cause"><b>${crEsc(c.title)}</b><span>${crEsc(c.detail)}</span></div>`).join('');
    if ($('cr-fixes')) {
      $('cr-fixes').innerHTML = (d.fixes || []).map((f, i) => `<button class="cr-fix" data-crfix="${i}">${crEsc(f.label)}</button>`).join('');
      $('cr-fixes').querySelectorAll('[data-crfix]').forEach((b) => {
        b.onclick = async () => {
          const f = d.fixes[Number(b.dataset.crfix)];
          const x = await api('crash:fix', f);
          b.textContent = x && x.ok ? '✓ ' + (x.message || '已应用') : '✗ ' + ((x && x.error) || '失败');
          b.disabled = true;
        };
      });
    }
    const afBar = $('cr-autofix-bar');
    if (afBar) {
      afBar.hidden = !(d.fixes || []).length;
      const afMsg = $('cr-autofix-msg'); if (afMsg) afMsg.textContent = '';
      const rb = $('cr-autofix-rollback'); if (rb) rb.hidden = true;
      window.__crAutoFixFixes = d.fixes || [];
    }
  }
  if ($('cr-raw-log')) $('cr-raw-log').textContent = st.logTail || '';
  const modal = $('modal-crash-report');
  if (modal) modal.hidden = false;
}

function bindCrashReportModal() {
  const $ = (id) => document.getElementById(id);
  if ($('cr-autofix-run')) $('cr-autofix-run').onclick = async () => {
    const fixes = window.__crAutoFixFixes || [];
    const btn = $('cr-autofix-run'), msg = $('cr-autofix-msg');
    btn.disabled = true;
    if (msg) msg.textContent = '正在应用可自动执行的修复…';
    try {
      const r = await api('crash:autoFix', { fixes });
      if (r && r.ok) {
        const s = r.summary || {};
        if (msg) msg.textContent = `已应用 ${s.applied || 0} 项${s.failed ? `，失败 ${s.failed} 项` : ''}${r.manual && r.manual.length ? `；${r.manual.length} 项需手动处理` : ''}`;
        const rb = $('cr-autofix-rollback'); if (rb && r.snapshotPath) { rb.hidden = false; rb.dataset.snapshot = r.snapshotPath; }
        document.querySelectorAll('#cr-fixes [data-crfix]').forEach((b, i) => {
          const res = r.results && r.results.find((z) => z.label === (fixes[i] && fixes[i].label) || z.kind === (fixes[i] && fixes[i].kind));
          if (res) { b.textContent = '✓ ' + (res.message || '已应用'); b.disabled = true; }
        });
        toast('一键修复完成', true);
      } else {
        if (msg) msg.textContent = '一键修复失败：' + ((r && r.error) || '无可自动修复项');
      }
    } catch (e) { if (msg) msg.textContent = '一键修复失败：' + e.message; }
    finally { btn.disabled = false; }
  };
  if ($('cr-autofix-rollback')) $('cr-autofix-rollback').onclick = async () => {
    const snapshotPath = $('cr-autofix-rollback').dataset.snapshot;
    try {
      const r = await api('crash:autoFixRollback', { snapshotPath });
      toast(r && r.ok ? '已回滚设置' : ((r && r.error) || '回滚失败'), !!(r && r.ok));
    } catch (e) { toast('回滚失败：' + e.message); }
  };
  if ($('cr-btn-copy')) $('cr-btn-copy').onclick = async () => {
    const text = crashReportState.text || (crashReportState.report ? crashReportState.report.summary : '');
    try { await navigator.clipboard.writeText(text); toast('解析报告已复制', true); }
    catch { toast('复制失败，请手动选择文本'); }
  };
  if ($('cr-btn-ai')) $('cr-btn-ai').onclick = async () => {
    const btn = $('cr-btn-ai'), wrap = $('cr-ai-wrap'), out = $('cr-ai-result');
    if (wrap) wrap.hidden = false;
    if (out) out.innerHTML = '<div class="dim">AI 正在分析，请稍候…</div>';
    btn.disabled = true;
    try {
      const r = await api('ai:analyze', { trigger: 'manual', log: crashReportState.logTail || '' });
      if (!r || !r.ok) {
        if (out) out.innerHTML = `<div class="dim">AI 解读失败：${esc((r && r.error) || '未配置 AI 或网络错误')}</div>`;
        toast((r && r.error) || 'AI 解读失败', false);
        return;
      }
      const a = r.analysis || {};
      const causes = (a.causes || []).map((c) =>
        `<div class="cr-ai-cause"><b>${crEsc(c.title || '')}</b><div>${crEsc(c.detail || '')}</div></div>`).join('');
      if (out) out.innerHTML =
        `<div class="cr-ai-summary">${crEsc(a.summary || '（无结论）')}</div>`
        + (causes ? `<div class="cr-ai-causes">${causes}</div>` : '');
      toast('AI 解读完成', true);
    } catch (e) {
      if (out) out.innerHTML = `<div class="dim">AI 解读失败：${esc(e.message)}</div>`;
    } finally { btn.disabled = false; }
  };
  if ($('cr-btn-manage')) $('cr-btn-manage').onclick = () => {
    const modal = $('modal-crash-report'); if (modal) modal.hidden = true;
    const nav = document.querySelector('.nav-item[data-page="manage"]'); if (nav) nav.click();
    const tab = document.querySelector('.mg-tab[data-mtab="crash"]'); if (tab) tab.click();
    const ta = $('mg-crash-log'); if (ta && crashReportState.logTail) ta.value = crashReportState.logTail;
    const box = $('mg-crash-parse-box');
    if (box && crashReportState.report) box.innerHTML = mgParseHTML(crashReportState.report);
  };
  onEvent('launcher://game-crashed', (p) => {
    if (!p || !p.report) return;
    renderCrashReportModal({
      report: p.report, text: '', diagnosis: p.diagnosis, logTail: p.logTail || '',
    });
    api('crash:parse', { log: p.logTail || '' }).then((r) => {
      if (r && r.ok) crashReportState.text = r.text;
    }).catch(() => {});
  });
}

function mgParseHTML(r) {
  const chain = [r.exception && { type: r.exception.type, message: r.exception.message, via: '顶层' }, ...(r.chain || [])].filter(Boolean);
  const env = Object.entries(r.env || {}).filter(([, v]) => v);
  return `<div class="mg-parse-card">` +
    `<div class="mg-parse-head"><b>${crEsc(r.summary)}</b></div>` +
    `<div class="mg-parse-meta">严重度：${crEsc({ fatal: '致命', error: '错误', unknown: '未识别' }[r.severity] || '')} · 阶段：${crEsc((r.phase || {}).label || '')} · ${r.lines} 行日志 · ${(r.frames || []).length} 个关键帧</div>` +
    (chain.length ? `<div class="mg-parse-sec"><span>异常链</span>${chain.map((c) => `<div class="mg-parse-line"><i>${crEsc(c.via)}</i><b>${crEsc(c.type)}</b> ${crEsc(c.message)}</div>`).join('')}</div>` : '') +
    ((r.mods || []).length ? `<div class="mg-parse-sec"><span>可能涉及的模组</span>${r.mods.map((m) => `<span class="cr-chip">${crEsc(m.name)}</span>`).join(' ')}</div>` : '') +
    ((r.frames || []).length ? `<div class="mg-parse-sec"><span>关键堆栈帧</span>${(r.frames || []).slice(0, 8).map((f) => `<div class="mg-parse-frame">at ${crEsc(f.cls)}.${crEsc(f.method)}</div>`).join('')}</div>` : '') +
    (env.length ? `<div class="mg-parse-sec"><span>运行环境</span>${env.map(([k, v]) => `${crEsc(k)}: ${crEsc(v)}`).join(' · ')}</div>` : '') +
    ((r.advice || []).length ? `<div class="mg-parse-sec"><span>排查方向</span>${r.advice.map((a, i) => `<div class="mg-parse-line">${i + 1}. ${crEsc(a)}</div>`).join('')}</div>` : '') +
    `<div class="mg-parse-foot">本地离线解析，日志不会上传</div></div>`;
}

function bindManagePage() {
  const $m = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let modPlan = [], worlds = [], tplPath = '';

  document.querySelectorAll('.mg-tab').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('.mg-tab').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.mg-panel').forEach((p) => p.classList.toggle('active', p.dataset.mpanel === btn.dataset.mtab));
      if (btn.dataset.mtab === 'packs') pkLoad();
      if (btn.dataset.mtab === 'modmgr') mmLoad();
    };
  });
  const status = (id, text, kind) => {
    const e = $m(id);
    if (e) { e.textContent = text; e.className = 'mg-status' + (kind ? ' ' + kind : ''); }
  };

  let mmMods = [], mmConflicts = [], mmSelected = new Set(), mmPath = '';
  let mmSummary = { total: 0, enabled: 0, disabled: 0, sizeText: '0 B' };
  const mmEsc = esc;
  const mmSay = (t) => { const e = $m('mm-stat'); if (e) e.textContent = t; };
  const mmDisableOld = () => !!($m('mm-disable-old') && $m('mm-disable-old').checked);

  function mmFiltered() {
    const q = String(($m('mm-search') && $m('mm-search').value) || '').trim().toLowerCase();
    const st = ($m('mm-filter-state') && $m('mm-filter-state').value) || 'all';
    const ld = ($m('mm-filter-loader') && $m('mm-filter-loader').value) || '';
    return mmMods.filter((m) => {
      if (st === 'enabled' && !m.enabled) return false;
      if (st === 'disabled' && m.enabled) return false;
      if (ld === 'unknown' ? !!m.loader : (ld && m.loader !== ld)) return false;
      if (!q) return true;
      return [m.name, m.id, m.fileName, m.version, m.loader]
        .some((x) => String(x || '').toLowerCase().includes(q));
    });
  }

  function mmRender() {
    const box = $m('mm-list');
    if (!box) return;
    const list = mmFiltered();
    if (!list.length) {
      box.innerHTML = '<div class="mg-empty">' +
        (mmMods.length ? '没有符合筛选条件的模组' : 'mods 目录里还没有模组，点「导入模组 .jar」或直接把文件拖进来') +
        '</div>';
    } else {
      box.innerHTML = list.map((m) => {
        const bits = [m.id && 'ID ' + m.id, m.version && 'v' + m.version,
          m.mcVersion && 'MC ' + m.mcVersion, m.sizeText].filter(Boolean);
        return `<div class="mm-row${m.enabled ? '' : ' off'}">
          <label class="mm-check"><input type="checkbox" data-mmsel="${mmEsc(m.fileName)}"${mmSelected.has(m.fileName) ? ' checked' : ''} /></label>
          <div class="mm-icon ${mmEsc(m.loader || 'unknown')}">${mmEsc(String(m.name || '?').slice(0, 1).toUpperCase())}</div>
          <div class="mm-info">
            <div class="mm-name">${mmEsc(m.name || m.fileName)}
              <span class="mm-pill ${m.enabled ? 'on' : 'off'}">${m.enabled ? '已启用' : '已禁用'}</span>
              <span class="mm-loader">${mmEsc(m.loader || '未识别')}</span>
            </div>
            <div class="mm-meta">${mmEsc(bits.join(' · ') || '无元数据')}</div>
            <div class="mm-file" title="${mmEsc(m.fileName)}">${mmEsc(m.fileName)}${m.suffix && m.suffix !== 'off' ? ' <i>（旧禁用后缀 .' + mmEsc(m.suffix) + '）</i>' : ''}</div>
          </div>
          <div class="mm-ops">
            <label class="mm-switch" title="${m.enabled ? '点击禁用' : '点击启用'}"><input type="checkbox" data-mmtoggle="${mmEsc(m.fileName)}"${m.enabled ? ' checked' : ''} /><span></span></label>
            <button class="btn-ghost btn-sm" data-mmupd="${mmEsc(m.fileName)}"${m.enabled ? '' : ' disabled'} title="${m.enabled ? '检查该模组的新版本并禁用旧版' : '先启用该模组再检查更新'}">更新</button>
            <button class="btn-ghost btn-sm mm-danger" data-mmdel="${mmEsc(m.fileName)}">删除</button>
          </div>
        </div>`;
      }).join('');
      box.querySelectorAll('[data-mmsel]').forEach((cb) => {
        cb.onchange = () => { if (cb.checked) mmSelected.add(cb.dataset.mmsel); else mmSelected.delete(cb.dataset.mmsel); };
      });
      box.querySelectorAll('[data-mmtoggle]').forEach((cb) => {
        cb.onchange = async () => {
          const r = await api('modmgr:toggle', { fileName: cb.dataset.mmtoggle, enabled: cb.checked });
          if (!r || !r.ok) { toast((r && r.error) || '操作失败'); cb.checked = !cb.checked; return; }
          await mmLoad();
        };
      });
      box.querySelectorAll('[data-mmupd]').forEach((b) => { b.onclick = () => mmUpdateOne(b.dataset.mmupd); });
      box.querySelectorAll('[data-mmdel]').forEach((b) => {
        b.onclick = async () => {
          const name = b.dataset.mmdel;
          if (!confirm('确定删除模组文件「' + name + '」吗？此操作不可撤销。')) return;
          const r = await api('modmgr:delete', { fileName: name });
          if (!r || !r.ok) { toast((r && r.error) || '删除失败'); return; }
          mmSelected.delete(name);
          await mmLoad();
        };
      });
    }
    mmSay(`共 ${mmSummary.total} 个 · 启用 ${mmSummary.enabled} · 禁用 ${mmSummary.disabled} · ${mmSummary.sizeText}` +
      (list.length !== mmMods.length ? ' · 筛出 ' + list.length : ''));
    const cf = $m('mm-conflicts');
    if (cf) {
      if (mmConflicts.length) {
        cf.hidden = false;
        cf.innerHTML = '<b>可能重复安装：</b>' +
          mmConflicts.map((c) => mmEsc(c.id) + '（' + c.files.length + ' 个启用文件）').join('、');
      } else { cf.hidden = true; cf.innerHTML = ''; }
    }
  }

  async function mmLoad() {
    const r = await api('modmgr:list', {});
    if (!r || !r.ok) { mmSay((r && r.error) || '读取失败'); return; }
    mmMods = r.mods || [];
    mmSummary = r.summary || mmSummary;
    mmConflicts = r.conflicts || [];
    mmPath = r.modsDir || '';
    if ($m('mm-path')) $m('mm-path').textContent = mmPath || '当前实例的 mods 目录';
    const keep = new Set(mmMods.map((m) => m.fileName));
    mmSelected = new Set([...mmSelected].filter((n) => keep.has(n)));
    mmRender();
  }

  async function mmApplyUpdate(items) {
    if (!items.length) { toast('没有可更新的模组'); return; }
    mmSay('正在下载新版并禁用旧版…');
    const r = await api('modmgr:updateDisableOld', { items });
    if (r && r.ok) toast('已更新 ' + r.updated + ' 个，旧版已禁用（可一键切回）', true);
    else {
      const errs = ((r && r.results) || []).filter((x) => !x.ok).map((x) => x.error).filter(Boolean);
      toast('部分更新失败：' + (errs.slice(0, 2).join('；') || (r && r.error) || '未知错误'));
    }
    await mmLoad();
  }

  async function mmUpdateOne(fileName) {
    mmSay('正在检查「' + fileName + '」的更新…');
    const chk = await api('mods:checkUpdates', {});
    if (!chk || !chk.ok) { toast((chk && chk.error) || '检查更新失败'); await mmLoad(); return; }
    const hit = (chk.plan || []).find((p) => p.fileName === fileName && p.status === 'updatable');
    if (!hit) { toast('这个模组已是最新，或来源未识别；可离线导入新版 .jar 换代'); await mmLoad(); return; }
    await mmApplyUpdate([hit]);
  }

  async function mmBatch(action) {
    const names = [...mmSelected];
    if (!names.length) { toast('请先勾选模组'); return; }
    if (action === 'delete' && !confirm('确定删除选中的 ' + names.length + ' 个模组文件吗？此操作不可撤销。')) return;
    const r = await api('modmgr:batch', { fileNames: names, action });
    if (r && r.ok) toast('已完成 ' + (r.done || 0) + ' 项', true);
    else {
      const errs = ((r && r.results) || []).filter((x) => !x.ok).map((x) => x.error).filter(Boolean);
      toast('部分操作失败：' + (errs.slice(0, 2).join('；') || (r && r.error) || '未知错误'));
    }
    mmSelected.clear();
    await mmLoad();
  }

  if ($m('mm-refresh')) $m('mm-refresh').onclick = mmLoad;
  if ($m('mm-add')) $m('mm-add').onclick = async () => {
    const r = await api('modmgr:add', { disableOld: mmDisableOld() });
    if (r && r.canceled) return;
    if (r && r.ok) {
      const anyOld = ((r.results || []).some((x) => x.disabledOld && x.disabledOld.length));
      toast('已导入 ' + r.added + ' 个模组' + (anyOld ? '，旧版已禁用' : ''), true);
    } else toast((r && r.error) || '导入失败');
    await mmLoad();
  };
  if ($m('mm-open')) $m('mm-open').onclick = () => api('modmgr:openFolder', {});
  if ($m('mm-search')) $m('mm-search').oninput = mmRender;
  if ($m('mm-filter-state')) $m('mm-filter-state').onchange = mmRender;
  if ($m('mm-filter-loader')) $m('mm-filter-loader').onchange = mmRender;
  if ($m('mm-enable')) $m('mm-enable').onclick = () => mmBatch('enable');
  if ($m('mm-disable')) $m('mm-disable').onclick = () => mmBatch('disable');
  if ($m('mm-delete')) $m('mm-delete').onclick = () => mmBatch('delete');
  if ($m('mm-select-all')) $m('mm-select-all').onchange = (e) => {
    mmFiltered().forEach((m) => { if (e.target.checked) mmSelected.add(m.fileName); else mmSelected.delete(m.fileName); });
    mmRender();
  };
  if ($m('mm-update')) $m('mm-update').onclick = async () => {
    mmSay('正在联网检查可更新项…');
    const chk = await api('mods:checkUpdates', {});
    if (!chk || !chk.ok) { toast((chk && chk.error) || '检查更新失败'); await mmLoad(); return; }
    const items = (chk.plan || []).filter((p) => p.status === 'updatable');
    if (!items.length) {
      toast('没有可更新的模组；离线可「导入模组 .jar」并勾选禁用同 ID 旧版');
      await mmLoad(); return;
    }
    await mmApplyUpdate(items);
  };

  const mmEntry = $m('btn-open-modmgr');
  if (mmEntry) mmEntry.onclick = () => {
    closeModal('modal-vsettings');
    const nav = document.querySelector('.nav-item[data-page="manage"]'); if (nav) nav.click();
    const tab = document.querySelector('.mg-tab[data-mtab="modmgr"]'); if (tab) tab.click();
  };

  const mmDrop = $m('mm-drop');
  if (mmDrop) {
    mmDrop.ondragover = (e) => { e.preventDefault(); mmDrop.classList.add('over'); };
    mmDrop.ondragleave = () => mmDrop.classList.remove('over');
    mmDrop.ondrop = async (e) => {
      e.preventDefault(); mmDrop.classList.remove('over');
      const files = [...((e.dataTransfer && e.dataTransfer.files) || [])];
      const paths = files
        .map((f) => (window.cube && window.cube.getPathForFile ? window.cube.getPathForFile(f) : null))
        .filter(Boolean);
      if (!paths.length) { toast('无法读取拖入文件的路径，请改用「导入模组 .jar」'); return; }
      const r = await api('modmgr:addPaths', { paths, disableOld: mmDisableOld() });
      if (r && r.ok) toast('已导入 ' + r.added + ' 个模组', true);
      else toast((r && r.error) || '导入失败');
      await mmLoad();
    };
  }

  function pkRender(id, list, kind, reorderable) {
    const box = $m(id); if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="mg-empty">暂无（把 ' + (kind === 'resourcepacks' ? '资源包' : '光影包') +
        ' .zip 放进 ' + (kind === 'resourcepacks' ? 'resourcepacks' : 'shaderpacks') + ' 后点刷新）</div>';
      return;
    }
    box.innerHTML = list.map((p, i) => `<div class="mg-pack-row${p.enabled ? ' enabled' : ''}">
      <label class="mg-pack-enable"><input type="checkbox" data-pkenable="${esc(p.name)}" data-pkkind="${kind}"${p.enabled ? ' checked' : ''}/> ${esc(p.name)}</label>
      ${reorderable ? `<button class="btn-ghost btn-sm" data-pkup="${esc(p.name)}"${i === 0 ? ' disabled' : ''}>↑</button><button class="btn-ghost btn-sm" data-pkdown="${esc(p.name)}"${i === list.length - 1 ? ' disabled' : ''}>↓</button>` : ''}
    </div>`).join('');
    box.querySelectorAll('[data-pkenable]').forEach((cb) => { cb.onchange = async () => {
      const r = await api('packs:toggle', { kind: cb.dataset.pkkind, name: cb.dataset.pkenable, enabled: cb.checked });
      if (!r || !r.ok) { toast((r && r.error) || '操作失败'); cb.checked = !cb.checked; return; }
      await pkLoad();
    }; });
    box.querySelectorAll('[data-pkup]').forEach((b) => { b.onclick = async () => { await api('packs:reorder', { kind: 'resourcepacks', name: b.dataset.pkup, dir: -1 }); await pkLoad(); }; });
    box.querySelectorAll('[data-pkdown]').forEach((b) => { b.onclick = async () => { await api('packs:reorder', { kind: 'resourcepacks', name: b.dataset.pkdown, dir: 1 }); await pkLoad(); }; });
  }
  async function pkLoad() {
    const r = await api('packs:list', { gameDir: '' });
    const data = (r && r.ok && r.packs) || { resourcepacks: [], shaderpacks: [] };
    pkRender('mg-packs-rp', data.resourcepacks || [], 'resourcepacks', true);
    pkRender('mg-packs-sp', data.shaderpacks || [], 'shaderpacks', false);
  }
  const pkOrp = $m('mg-packs-open-rp'); if (pkOrp) pkOrp.onclick = () => api('packs:openFolder', { kind: 'resourcepacks' });
  const pkOsp = $m('mg-packs-open-sp'); if (pkOsp) pkOsp.onclick = () => api('packs:openFolder', { kind: 'shaderpacks' });

  function renderMods(plan, summary) {
    modPlan = plan || [];
    const box = $m('mg-mod-list');
    if (!box) return;
    if (!modPlan.length) { box.innerHTML = '<div class="mg-empty">mods 目录里没有找到 .jar</div>'; return; }
    box.innerHTML = modPlan.map((m) => {
      const st = m.status || 'unknown';
      const cls = st === 'updatable' ? 'up' : st === 'latest' ? 'ok' : st === 'unknown' ? 'unk' : 'err';
      const label = st === 'updatable' ? '可更新' : st === 'latest' ? '已最新' : st === 'unknown' ? '未识别' : '失败';
      const sub = st === 'updatable'
        ? `${esc(m.currentVersion || m.version)} → <b>${esc(m.newVersion)}</b>`
        : `${esc(m.version || '版本未知')}${m.loader ? ' · ' + esc(m.loader) : ''}${m.mcVersion ? ' · MC ' + esc(m.mcVersion) : ''}`;
      return `<div class="mg-row">
        <div class="mg-row-main">
          <div class="mg-row-title">${esc(m.name || m.fileName)}</div>
          <div class="mg-row-sub">${esc(m.fileName)} · ${sub}</div>
        </div>
        <span class="mg-tag ${cls}">${label}</span>
      </div>`;
    }).join('');
    if ($m('mg-mod-stat')) {
      $m('mg-mod-stat').textContent = summary
        ? `共 ${summary.total} 个 · 可更新 ${summary.updatable} · 已最新 ${summary.latest} · 未识别 ${summary.unknown}`
        : `共 ${modPlan.length} 个模组`;
    }
  }
  async function scanMods() {
    const r = await api('mods:scan');
    if (!r || !r.ok) { status('mg-mod-stat', (r && r.error) || '扫描失败'); return; }
    renderMods((r.mods || []).map((m) => ({ ...m, status: 'unknown' })));
  }
  if ($m('mg-mod-scan')) $m('mg-mod-scan').onclick = scanMods;
  if ($m('mg-mod-check')) $m('mg-mod-check').onclick = async () => {
    status('mg-mod-stat', '正在比对版本…');
    const r = await api('mods:checkUpdates');
    if (!r || !r.ok) { $m('mg-mod-stat').textContent = (r && r.error) || '检查失败'; return; }
    renderMods(r.plan, r.summary);
  };
  if ($m('mg-mod-update')) $m('mg-mod-update').onclick = async () => {
    const items = modPlan.filter((m) => m.status === 'updatable');
    if (!items.length) { $m('mg-mod-stat').textContent = '没有可更新的模组'; return; }
    $m('mg-mod-stat').textContent = `正在更新 ${items.length} 个…`;
    const r = await api('mods:update', { items });
    if (r && r.ok) {
      modPlan = modPlan.map((m) => (m.status === 'updatable' ? { ...m, status: 'latest', version: m.newVersion } : m));
      renderMods(modPlan, { total: modPlan.length, updatable: 0, latest: modPlan.filter((x) => x.status === 'latest').length, unknown: modPlan.filter((x) => x.status === 'unknown').length });
      $m('mg-mod-stat').textContent = `已更新 ${r.updated} 个，旧文件保留为 .nclbak`;
    } else $m('mg-mod-stat').textContent = (r && r.error) || '更新失败';
  };

  function renderCrash(r) {
    const res = $m('mg-crash-result'), fixes = $m('mg-crash-fixes');
    if (!res || !fixes) return;
    if (!r || !r.ok) { res.innerHTML = `<div class="mg-cause"><b>诊断失败</b><span>${esc((r && r.error) || '未知错误')}</span></div>`; fixes.innerHTML = ''; return; }
    res.innerHTML = `<div class="mg-note">${esc(r.summary)}</div>` + (r.causes || []).map((c) =>
      `<div class="mg-cause"><b>${esc(c.title)}</b><span>${esc(c.detail)}</span></div>`).join('');
    fixes.innerHTML = (r.fixes || []).map((f, i) => `<button class="mg-fix" data-fix="${i}">${esc(f.label)}</button>`).join('');
    fixes.querySelectorAll('[data-fix]').forEach((b) => {
      b.onclick = async () => {
        const f = r.fixes[Number(b.dataset.fix)];
        const x = await api('crash:fix', f);
        b.textContent = x && x.ok ? '✓ ' + (x.message || '已应用') : '✗ ' + ((x && x.error) || '失败');
        b.disabled = true;
      };
    });
  }
  if ($m('mg-crash-run')) $m('mg-crash-run').onclick = async () => renderCrash(await api('crash:diagnose', { log: $m('mg-crash-log').value }));
  if ($m('mg-crash-last')) $m('mg-crash-last').onclick = async () => {
    const r = await api('crash:diagnose', {});
    if (r && r.logTail) $m('mg-crash-log').value = r.logTail;
    renderCrash(r);
  };
  if ($m('mg-crash-rules')) $m('mg-crash-rules').onclick = async () => {
    const r = await api('crash:rules');
    const res = $m('mg-crash-result');
    if (res) res.innerHTML = `<div class="mg-note">离线规则库共 ${r.total} 条，全部本地匹配、不联网。</div>` +
      (r.rules || []).map((x) => `<div class="mg-cause"><b>${esc(x.title)}${x.extra ? ' <span class="mg-tag ok">1.12.8 新增</span>' : ''}</b><span>${esc(x.id)}</span></div>`).join('');
    if ($m('mg-crash-fixes')) $m('mg-crash-fixes').innerHTML = '';
  };
  if ($m('mg-crash-parse')) $m('mg-crash-parse').onclick = async () => {
    const box = $m('mg-crash-parse-box');
    if (box) box.innerHTML = '<div class="mg-note">正在解析…</div>';
    const r = await api('crash:parse', { log: $m('mg-crash-log').value });
    if (!r || !r.ok) { if (box) box.innerHTML = `<div class="mg-empty">${esc((r && r.error) || '解析失败')}</div>`; return; }
    if (box) box.innerHTML = mgParseHTML(r.report);
    $m('mg-crash-stat').textContent = `已解析 ${r.report.lines} 行 · 本地离线`;
    renderCrash(await api('crash:diagnose', { log: $m('mg-crash-log').value }));
  };
  if ($m('mg-crash-copy')) $m('mg-crash-copy').onclick = async () => {
    const r = await api('crash:parse', { log: $m('mg-crash-log').value });
    const text = (r && r.text) || '';
    try { await navigator.clipboard.writeText(text); toast('解析报告已复制', true); }
    catch { toast('复制失败'); }
  };

  if ($m('mg-deps-check')) $m('mg-deps-check').onclick = async () => {
    const box = $m('mg-deps-result');
    if (box) box.innerHTML = '<div class="mg-note">正在读取已装模组元数据…</div>';
    const r = await api('deps:launchCheck');
    if (!box) return;
    if (!r || !r.ok) { box.innerHTML = `<div class="mg-empty">${esc((r && r.error) || '检查失败')}</div>`; return; }
    const tone = r.level === 'warn' ? 'warn' : 'ok';
    const items = Array.isArray(r.missingItems) && r.missingItems.length
      ? r.missingItems
      : (r.lines || []).map((x) => ({ modId: String(x).split(/[（—]/)[0].trim(), range: '', requiredBy: [] }));
    box.innerHTML = `<div class="mg-dep-summary ${tone}"><b>${esc(r.title)}</b><span>${esc(r.notice).replace(/\n/g, '<br>')}</span></div>` +
      items.map((m, i) => {
        const by = (m.requiredBy || []).join('、');
        return `<div class="mg-row"><div class="mg-row-main">`
          + `<div class="mg-row-title">${esc(m.modId)}${m.range ? ' <span class="dim">（版本 ' + esc(m.range) + '）</span>' : ''}</div>`
          + (by ? `<div class="mg-note" style="padding:2px 0">被 ${esc(by)} 需要</div>` : '')
          + `</div><button class="btn-ghost btn-sm" data-depdl="${i}">去下载</button><span class="mg-tag unk">缺失</span></div>`;
      }).join('');
    box.querySelectorAll('[data-depdl]').forEach((b) => {
      b.onclick = () => {
        const m = items[Number(b.dataset.depdl)];
        if (!m) return;
        const q = $('dl-query'); if (q) q.value = m.modId;
        const nav = document.querySelector('.nav-item[data-page="download"]'); if (nav) nav.click();
        setTimeout(() => { const sb = $('dl-search-btn'); if (sb) sb.click(); }, 120);
        toast('已为你搜索：' + m.modId);
      };
    });
    $m('mg-deps-stat').textContent = `已检查 ${(r.scan && r.scan.modCount) || 0} 个模组 · 缺失 ${r.count || 0}`;
  };

  api('template:groups').then((r) => {
    const box = $m('mg-tpl-groups');
    if (!box || !r || !r.ok) return;
    box.innerHTML = (r.groups || []).map((g) =>
      `<label><input type="checkbox" value="${esc(g.id)}" ${['mods', 'config', 'options', 'launch'].includes(g.id) ? 'checked' : ''} /> ${esc(g.label)}</label>`).join('');
  });
  if ($m('mg-tpl-file')) $m('mg-tpl-file').onchange = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) { tplPath = ''; return; }
    try { tplPath = (window.cube && window.cube.getPathForFile) ? window.cube.getPathForFile(f) : f.name; }
    catch { tplPath = f.name; }
    status('mg-tpl-import-status', '已选择：' + f.name);
  };
  if ($m('mg-tpl-export')) $m('mg-tpl-export').onclick = async () => {
    const includes = [...($m('mg-tpl-groups') ? $m('mg-tpl-groups').querySelectorAll('input:checked') : [])].map((x) => x.value);
    const r = await api('template:export', { name: $m('mg-tpl-name').value.trim() || '我的实例', includes });
    status('mg-tpl-export-status', r && r.ok ? `已导出 ${r.count} 个文件 → ${r.file}` : ((r && r.error) || '导出失败'), r && r.ok ? 'ok' : 'err');
  };
  if ($m('mg-tpl-import')) $m('mg-tpl-import').onclick = async () => {
    if (!tplPath) { status('mg-tpl-import-status', '请先选择模板文件', 'err'); return; }
    const r = await api('template:import', {
      filePath: tplPath,
      strategy: $m('mg-tpl-strategy').value,
      applySettings: $m('mg-tpl-settings').checked,
    });
    const s = r && r.summary;
    status('mg-tpl-import-status', r && r.ok
      ? `导入完成：写入 ${s.written} · 跳过 ${s.skip} · 覆盖 ${s.overwrite}${r.settingsApplied ? ' · 已应用启动设置' : ''}`
      : ((r && r.error) || '导入失败'), r && r.ok ? 'ok' : 'err');
  };

  function renderWorlds(list) {
    worlds = list || [];
    const box = $m('mg-saves-list');
    if (!box) return;
    if (!worlds.length) { box.innerHTML = '<div class="mg-empty">saves 目录里没有世界</div>'; return; }
    box.innerHTML = worlds.map((w, i) => `<div class="mg-world">
      ${w.icon ? `<img class="mg-world-icon" src="${w.icon}" alt="" />` : '<div class="mg-world-icon"></div>'}
      <div class="mg-row-main">
        <div class="mg-row-title">${esc(w.levelName || w.name)}${w.corrupted ? ' <span class="mg-tag err">数据损坏</span>' : ''}</div>
        <div class="mg-world-meta">
          <span>种子 <b>${esc(w.seed || '—')}</b></span>
          <span>难度 <b>${esc(w.difficulty || '未知')}</b></span>
          <span>模式 <b>${esc(w.gameType || '未知')}</b></span>
          <span>游玩 <b>${esc(w.playTimeText || '0 分钟')}</b></span>
          <span>游戏天数 <b>${w.dayCount || 0}</b></span>
          <span>版本 <b>${esc(w.gameVersion || '—')}</b></span>
        </div>
        <div class="mg-world-actions">
          <button class="mg-mini primary" data-editnbt="${i}">编辑存档</button>
          <button class="mg-mini" data-applypreset="${i}">应用预设</button>
          <button class="mg-mini" data-backup="${i}">备份</button>
          <button class="mg-mini" data-exportworld="${i}">导出存档</button>
          <button class="mg-mini" data-restore="${i}">回滚</button>
        </div>
        <div class="mg-status" id="mg-world-status-${i}"></div>
      </div>
    </div>`).join('');
    box.querySelectorAll('[data-editnbt]').forEach((b) => { b.onclick = () => openNbtEditor(worlds[Number(b.dataset.editnbt)]); });
    box.querySelectorAll('[data-exportworld]').forEach((b) => { b.onclick = async () => {
      const i = Number(b.dataset.exportworld), r = await api('saves:export', { worldDir: worlds[i].dir });
      status('mg-world-status-' + i, r && r.ok ? '已导出：' + r.path : (r && r.canceled ? '已取消' : ((r && r.error) || '导出失败')), r && r.ok ? 'ok' : 'err');
    }; });
    box.querySelectorAll('[data-backup]').forEach((b) => { b.onclick = async () => {
      const i = Number(b.dataset.backup), r = await api('saves:backup', { dir: worlds[i].dir });
      status('mg-world-status-' + i, r && r.ok ? '已备份：' + r.name : ((r && r.error) || '备份失败'), r && r.ok ? 'ok' : 'err');
    }; });
    box.querySelectorAll('[data-restore]').forEach((b) => { b.onclick = async () => {
      const i = Number(b.dataset.restore), w = worlds[i];
      const bl = await api('saves:backups', { dir: w.dir });
      const list = (bl && bl.backups) || [];
      if (!list.length) { status('mg-world-status-' + i, '还没有备份，先点「备份」', 'err'); return; }
      const r = await api('saves:restore', { dir: w.dir, backupName: list[0].name });
      status('mg-world-status-' + i, r && r.ok ? `已回滚到 ${r.restoredFrom}（回滚前另存 ${r.preRollbackBackup}）` : ((r && r.error) || '回滚失败'), r && r.ok ? 'ok' : 'err');
    }; });
    box.querySelectorAll('[data-applypreset]').forEach((b) => { b.onclick = async () => {
      await openNbtEditor(worlds[Number(b.dataset.applypreset)]);
      const t = document.querySelector('.nbe-tab[data-nbtab="preset"]');
      if (t) t.click();
    }; });
  }
  async function refreshWorlds() {
    const r = await api('saves:detail');
    if (r && r.ok) renderWorlds(r.worlds);
    else if ($m('mg-saves-list')) $m('mg-saves-list').innerHTML = `<div class="mg-empty">${esc((r && r.error) || '读取失败')}</div>`;
  }
  if ($m('mg-saves-refresh')) $m('mg-saves-refresh').onclick = refreshWorlds;

  scanMods();
  refreshWorlds();
}
bindManagePage();
bindCrashReportModal();

const NBE_TYPES = ['End', 'Byte', 'Short', 'Int', 'Long', 'Float', 'Double',
  'ByteArray', 'String', 'List', 'Compound', 'IntArray', 'LongArray'];
const NBE = {
  world: null, worldDir: '', gameDir: '', rel: 'level.dat',
  original: null, doc: null, tree: null, quick: null, gamerules: [], player: {}, diff: [], stat: null, meta: null,
  files: [], expanded: new Set(['[]', '["Data"]']), search: '', inline: null, pendingEdits: [], lastPreset: null,
};
const nbeEl = (id) => document.getElementById(id);
function nbeMsg(text, warn) {
  const el = nbeEl('nbe-msg');
  if (!el) return;
  el.textContent = text || '写盘前自动备份原始文件，可随时恢复';
  el.classList.toggle('nbe-warn', !!warn);
}

async function nbeLoad(rel) {
  const r = await api('nbt:read', { worldDir: NBE.worldDir, rel: rel || NBE.rel, gameDir: NBE.gameDir });
  if (!r || !r.ok) { nbeMsg((r && r.error) || '读取失败', true); return false; }
  NBE.rel = r.rel; NBE.original = r.doc; NBE.doc = r.doc; NBE.tree = r.tree;
  NBE.quick = r.quick; NBE.gamerules = r.gamerules || []; NBE.player = r.player || {};
  NBE.diff = r.diff || []; NBE.stat = r.stat; NBE.meta = r.meta; NBE.pendingEdits = []; NBE.lastPreset = null;
  NBE.expanded = new Set(['[]', '["Data"]']);
  NBE.search = ''; NBE.inline = null;
  const s = nbeEl('nbe-search'); if (s) s.value = '';
  nbeRenderAll();
  nbeMsg(`已读取 ${r.rel} · ${r.stat.nodes} 个节点 · ${r.meta.compressed ? 'gzip' : '未压缩'} · ${(r.meta.size / 1024).toFixed(1)} KB`);
  return true;
}

function nbeRenderAll() {
  nbeRenderFileSelect(); nbeRenderQuick(); nbeRenderTree();
  nbeRenderDiff(); nbeRenderInline();
  const save = nbeEl('nbe-save');
  if (save) {
    save.disabled = !NBE.diff.length;
    save.textContent = NBE.diff.length ? `保存 ${NBE.diff.length} 处修改` : '保存到文件';
  }
  const st = nbeEl('nbe-stat');
  if (st) st.textContent = NBE.stat ? `${NBE.stat.nodes} 节点 · 深度 ${NBE.stat.maxDepth}` : '';
}

function nbeRenderFileSelect() {
  const sel = nbeEl('nbe-file'); if (!sel) return;
  const groups = {};
  NBE.files.forEach((f) => { (groups[f.group] = groups[f.group] || []).push(f); });
  sel.innerHTML = Object.keys(groups).map((g) =>
    `<optgroup label="${esc(g)}">${groups[g].map((f) =>
      `<option value="${esc(f.rel)}"${f.rel === NBE.rel ? ' selected' : ''}>${esc(f.name)} · ${(f.size / 1024).toFixed(1)} KB</option>`
    ).join('')}</optgroup>`).join('') || '<option value="level.dat">level.dat</option>';
}

function nbeQuickRow(f) {
  const disabled = f.missing ? ' disabled' : '';
  const path = esc(JSON.stringify(f.path));
  const val = f.value === null ? '' : String(f.value);
  let control;
  if (f.options) {
    control = `<select data-qpath="${path}"${disabled}>${f.options.map((o) =>
      `<option value="${esc(o[0])}"${String(f.value) === String(o[0]) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  } else if (f.bool) {
    control = `<select data-qpath="${path}"${disabled}><option value="0"${String(f.value) === '0' ? ' selected' : ''}>否</option><option value="1"${String(f.value) === '1' ? ' selected' : ''}>是</option></select>`;
  } else {
    control = `<input type="text" data-qpath="${path}" value="${esc(val)}"${disabled} />`;
  }
  const tn = f.actualType !== null && f.actualType !== f.type
    ? `${NBE_TYPES[f.actualType] || '?'}` : f.typeName;
  return `<div class="nbe-qrow${f.missing ? ' nbe-missing' : ''}">
    <div class="nbe-qlabel">${esc(f.label)}${f.missing ? '（此存档无此字段）' : ''}</div>
    ${control}
    <div class="nbe-qtype">${esc(tn)}</div>
    ${f.hint ? `<div class="nbe-qhint">${esc(f.hint)}</div>` : ''}
  </div>`;
}

function nbeGameRulesGroup() {
  const gr = NBE.gamerules || [];
  const rows = gr.map((r) => {
    const path = esc(JSON.stringify(['Data', 'GameRules', r.name]));
    let control;
    if (r.kind === 'bool') {
      control = `<select data-grpath="${path}"><option value="false"${r.value === 'false' ? ' selected' : ''}>否</option><option value="true"${r.value === 'true' ? ' selected' : ''}>是</option></select>`;
    } else {
      control = `<input type="text" data-grpath="${path}" value="${esc(r.value)}" />`;
    }
    return `<div class="nbe-qrow"><div class="nbe-qlabel" title="${esc(r.name)}">${esc(r.name)}</div>${control}<div class="nbe-qtype">${esc(r.kind)}</div><button class="nbe-top danger" data-grdel="${esc(r.name)}" title="删除规则">✕</button></div>`;
  }).join('');
  return `<div class="nbe-qgroup"><div class="nbe-qgroup-title">游戏规则 (GameRules)
    <button class="btn-ghost btn-sm" id="nbe-gr-add">+ 新增规则</button></div>
    ${rows || '<div class="nbe-diff-empty">该存档暂无游戏规则</div>'}</div>`;
}

function nbePlayerExtraGroup() {
  const p = NBE.player || {};
  const row = (label, val) => `<div class="nbe-qrow nbe-readonly"><div class="nbe-qlabel">${esc(label)}</div><div class="nbe-qval">${esc(val === undefined || val === null ? '—' : String(val))}</div></div>`;
  const pos = (p.pos && p.pos.length) ? p.pos.map((x) => (x === null ? '?' : String(x))).join(', ') : '—';
  return `<div class="nbe-qgroup"><div class="nbe-qgroup-title">玩家补充信息（只读）</div>
    ${row('坐标 X / Y / Z', pos)}
    ${row('当前维度', p.dimension || '—')}
    ${row('经验进度 (0~1)', p.xpP === undefined ? '—' : String(p.xpP))}
    ${row('总分 (Score)', p.score === undefined ? '—' : String(p.score))}
  </div>`;
}

function nbeRenderQuick() {
  const box = nbeEl('nbe-quick'); if (!box) return;
  const isPlayer = /playerdata/i.test(NBE.rel || '');
  let html = '';
  if (NBE.quick && NBE.quick.length) {
    html += NBE.quick.map((g) =>
      `<div class="nbe-qgroup"><div class="nbe-qgroup-title">${esc(g.group)}</div>${g.fields.map(nbeQuickRow).join('')}</div>`
    ).join('');
  }
  html += isPlayer ? nbePlayerExtraGroup() : nbeGameRulesGroup();
  box.innerHTML = html || '<div class="nbe-empty">没有可用的快捷字段</div>';

  box.querySelectorAll('[data-qpath]').forEach((inp) => {
    inp.onchange = () => nbeEdit([{ op: 'set', path: JSON.parse(inp.dataset.qpath), value: inp.value }]);
  });
  if (!isPlayer) {
    box.querySelectorAll('[data-grpath]').forEach((inp) => {
      inp.onchange = () => nbeEdit([{ op: 'set', path: JSON.parse(inp.dataset.grpath), value: inp.value }]);
    });
    box.querySelectorAll('[data-grdel]').forEach((btn) => {
      btn.onclick = () => {
        if (window.confirm('删除游戏规则「' + btn.dataset.grdel + '」？')) {
          nbeEdit([{ op: 'delete', path: ['Data', 'GameRules', btn.dataset.grdel] }]);
        }
      };
    });
    const add = nbeEl('nbe-gr-add');
    if (add) add.onclick = () => {
      const name = window.prompt('新规则名（如 doDaylightCycle）：'); if (!name) return;
      if (!/^[A-Za-z0-9_.\-]+$/.test(name)) { nbeMsg('规则名只能含字母、数字、下划线、点、减号', true); return; }
      const val = window.prompt('规则值（true/false 或数值/文本）：', 'true'); if (val === null) return;
      nbeEdit([{ op: 'add', path: ['Data', 'GameRules'], key: name, type: 8, value: val }]);
    };
  }
}

function nbeMatches(node, q) {
  if (String(node.key).toLowerCase().includes(q)) return true;
  return (node.children || []).some((c) => nbeMatches(c, q));
}
function nbeRenderTree() {
  const box = nbeEl('nbe-tree'); if (!box || !NBE.tree) return;
  const q = (NBE.search || '').trim().toLowerCase();
  const rows = [];
  const walk = (node, depth) => {
    if (q && !nbeMatches(node, q)) return;
    const key = JSON.stringify(node.path);
    const open = NBE.expanded.has(key);
    const leaf = !node.expandable;
    const val = node.editable ? esc(String(node.value)) : esc(node.display);
    rows.push(`<div class="nbe-trow${q ? ' nbe-hit' : ''}" data-nbkey="${esc(key)}" data-nbedit="${node.editable ? 1 : 0}" style="padding-left:${9 + depth * 15}px">
      <div class="nbe-tkey"><span class="nbe-caret${leaf ? ' leaf' : ''}" data-nbact="toggle">${leaf ? '·' : (open ? '▾' : '▸')}</span>${esc(node.key)}</div>
      <div class="nbe-ttype">${esc(node.typeName)}</div>
      <div class="nbe-tval${node.editable ? ' editable' : ''}" data-nbact="value" data-nbvalue="${val}" title="${val}">${val}</div>
      <div class="nbe-tops">
        ${node.expandable ? '<button class="nbe-top" data-nbact="add" title="添加子键">＋</button>' : ''}
        ${node.path.length ? '<button class="nbe-top" data-nbact="rename" title="重命名">✎</button><button class="nbe-top danger" data-nbact="delete" title="删除">✕</button>' : ''}
      </div>
    </div>`);
    if (!leaf && open) node.children.forEach((c) => walk(c, depth + 1));
  };
  walk(NBE.tree, 0);
  box.innerHTML = rows.length ? rows.join('') : '<div class="nbe-empty">没有匹配的节点</div>';
  box.onclick = nbeTreeClick;
}

function nbeStartValueEdit(cell, row) {
  if (!cell || cell.querySelector('input')) return;
  const old = cell.dataset.nbvalue || '';
  const inp = document.createElement('input');
  inp.value = old;
  cell.innerHTML = ''; cell.appendChild(inp);
  inp.focus(); inp.select();
  let done = false;
  const commit = () => {
    if (done) return; done = true;
    if (inp.value === old) { nbeRenderTree(); return; }
    nbeEdit([{ op: 'set', path: JSON.parse(row.dataset.nbkey), value: inp.value }]);
  };
  inp.onkeydown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') { done = true; nbeRenderTree(); }
  };
  inp.onblur = commit;
}

function nbeTreeClick(e) {
  const row = e.target.closest('.nbe-trow');
  if (!row) return;
  const path = JSON.parse(row.dataset.nbkey);
  const act = e.target.dataset.nbact;
  const toggle = () => {
    const key = row.dataset.nbkey;
    if (NBE.expanded.has(key)) NBE.expanded.delete(key); else NBE.expanded.add(key);
    nbeRenderTree();
  };
  if (act === 'toggle' || (!act && e.target.closest('.nbe-tkey'))) {
    if (row.dataset.nbedit === '1' && !act) return; 
    toggle();
  } else if (act === 'value' && row.dataset.nbedit === '1') {
    nbeStartValueEdit(e.target.closest('.nbe-tval'), row);
  } else if (act === 'add') {
    NBE.inline = { mode: 'add', path }; nbeRenderInline();
  } else if (act === 'rename') {
    NBE.inline = { mode: 'rename', path, old: path[path.length - 1] }; nbeRenderInline();
  } else if (act === 'delete') {
    if (window.confirm('删除该节点？删除后可点「重新载入」放弃改动。')) nbeEdit([{ op: 'delete', path }]);
  }
}

function nbeRenderInline() {
  const box = nbeEl('nbe-inline'); if (!box) return;
  if (!NBE.inline) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  const it = NBE.inline;
  if (it.mode === 'add') {
    const types = NBE_TYPES.slice(1).map((t, i) => `<option value="${i + 1}">${t}</option>`).join('');
    box.innerHTML = `<span class="nbe-inline-title">在 ${esc(String(it.path[it.path.length - 1] || '(root)'))} 添加子键</span>
      <input id="nbe-i-key" placeholder="键名" />
      <select id="nbe-i-type">${types}</select>
      <input id="nbe-i-val" placeholder="初始值（可空）" />
      <button class="btn btn-primary btn-sm" id="nbe-i-ok">确定</button>
      <button class="btn-ghost btn-sm" id="nbe-i-cancel">取消</button>`;
    nbeEl('nbe-i-ok').onclick = () => nbeEdit([{
      op: 'add', path: it.path, key: nbeEl('nbe-i-key').value,
      type: Number(nbeEl('nbe-i-type').value), value: nbeEl('nbe-i-val').value,
    }]);
  } else {
    box.innerHTML = `<span class="nbe-inline-title">重命名 ${esc(String(it.old))}</span>
      <input id="nbe-i-key" value="${esc(String(it.old))}" />
      <button class="btn btn-primary btn-sm" id="nbe-i-ok">确定</button>
      <button class="btn-ghost btn-sm" id="nbe-i-cancel">取消</button>`;
    nbeEl('nbe-i-ok').onclick = () => nbeEdit([{ op: 'rename', path: it.path, newKey: nbeEl('nbe-i-key').value }]);
  }
  nbeEl('nbe-i-cancel').onclick = () => { NBE.inline = null; nbeRenderInline(); };
}

function nbeRenderDiff() {
  const box = nbeEl('nbe-diff'); if (!box) return;
  if (!NBE.diff.length) {
    box.innerHTML = '<div class="nbe-diff-empty">暂无修改。改动先记录在这里，点「保存」才写入文件。</div>';
    return;
  }
  box.innerHTML = `<div class="nbe-diff-title">待写入 ${NBE.diff.length} 处修改（保存时自动备份，可恢复）</div>` +
    NBE.diff.slice(0, 60).map((d) => `<div class="nbe-diff-row">
      <span class="nbe-diff-kind">${esc(d.kind)}</span><span title="${esc(d.path)}">${esc(d.path)}</span>
      <span title="${esc(d.from)}">${esc(d.from)}</span><span title="${esc(d.to)}">${esc(d.to)}</span>
    </div>`).join('');
}

async function nbeEdit(edits) {
  const r = await api('nbt:edit', { doc: NBE.doc, original: NBE.original, edits, rel: NBE.rel });
  if (!r || !r.ok) { nbeMsg((r && r.error) || '编辑失败', true); return false; }
  NBE.doc = r.doc; NBE.tree = r.tree; NBE.quick = r.quick;
  NBE.diff = r.diff; NBE.stat = r.stat; NBE.inline = null;
  NBE.pendingEdits.push(...edits);
  nbeRenderAll();
  nbeMsg(edits.length ? `已应用 ${edits.length} 处编辑，尚未写入磁盘` : '文档已更新，尚未写入磁盘');
  return true;
}

async function nbeSave() {
  if (!NBE.diff.length) return;
  if (!window.confirm(`将 ${NBE.diff.length} 处修改写入 ${NBE.rel}？\n写入前会自动备份原始文件。`)) return;
  const r = await api('nbt:save', {
    worldDir: NBE.worldDir, rel: NBE.rel, doc: NBE.doc,
    baseSha256: NBE.meta && NBE.meta.sha256, gameDir: NBE.gameDir,
  });
  if (!r || !r.ok) {
    nbeMsg(r && r.conflict ? r.error + '（请点「重新载入」）' : ((r && r.error) || '保存失败'), true);
    return;
  }
  await nbeLoad(NBE.rel);
  nbeMsg(`已写入，自动备份：${r.backup}`);
  toast('存档已保存');
}

async function nbeShowBackups() {
  const box = nbeEl('nbe-backups-box'); if (!box) return;
  const r = await api('nbt:backups', { worldDir: NBE.worldDir, rel: NBE.rel, gameDir: NBE.gameDir });
  const list = (r && r.backups) || [];
  box.hidden = false;
  box.innerHTML = `<div class="nbe-diff-title">备份记录（${list.length}）</div>` +
    (list.length ? list.map((b) => `<div class="nbe-backup-row"><b>${esc(b.name)}</b>
      <span class="nbe-bsize">${(b.size / 1024).toFixed(1)} KB</span>
      <button class="nbe-top" data-nbrestore="${esc(b.name)}">恢复</button></div>`).join('')
      : '<div class="nbe-diff-empty">还没有备份；保存一次即自动生成。</div>');
  box.querySelectorAll('[data-nbrestore]').forEach((btn) => {
    btn.onclick = async () => {
      if (!window.confirm('用该备份覆盖当前文件？恢复前会把当前内容另存一份。')) return;
      const rr = await api('nbt:restore', {
        worldDir: NBE.worldDir, rel: NBE.rel, backupName: btn.dataset.nbrestore, gameDir: NBE.gameDir,
      });
      if (!rr || !rr.ok) { nbeMsg((rr && rr.error) || '恢复失败', true); return; }
      await nbeLoad(NBE.rel);
      nbeMsg(`已从备份恢复：${rr.restoredFrom}`);
    };
  });
}

async function openNbtEditor(world) {
  if (!world || !world.dir) { toast('没有可用的世界目录'); return; }
  NBE.world = world; NBE.worldDir = world.dir; NBE.gameDir = ''; NBE.rel = 'level.dat';
  const t = nbeEl('nbe-world'); if (t) t.textContent = world.levelName || world.name || '';
  const bk = nbeEl('nbe-backups-box'); if (bk) { bk.hidden = true; bk.innerHTML = ''; }
  const mask = nbeEl('modal-nbt'); if (mask) mask.hidden = false;
  nbeMsg('正在读取存档…');
  const fl = await api('nbt:files', { worldDir: world.dir });
  NBE.files = (fl && fl.files) || [];
  nbeRenderFileSelect();
  await nbeLoad('level.dat');
  nbeLoadPresets();
}

async function nbeLoadPresets() {
  const r = await api('nbt:presets', { gameDir: NBE.gameDir });
  const sel = nbeEl('nbe-pa-sel'); if (!sel) return;
  const list = (r && r.presets) || [];
  sel.innerHTML = list.length
    ? list.map((p) => `<option value="${esc(p.file)}">${esc(p.name)}（${p.editCount} 项·${esc(p.scope)}）${p.error ? ' ⚠' : ''}</option>`).join('')
    : '<option value="">（无预设，先在上方保存一个）</option>';
  const apply = nbeEl('nbe-pa-apply'); if (apply) apply.disabled = true;
  const pv = nbeEl('nbe-pa-preview-box');
  if (pv) pv.innerHTML = list.length
    ? '<div class="nbe-diff-empty">选择预设后点「预览」查看将应用的改动</div>'
    : '<div class="nbe-diff-empty">还没有预设，先在上方把当前改动保存为预设</div>';
}

function nbePresetPreviewMsg(text, warn) {
  const pv = nbeEl('nbe-pa-preview-box'); if (!pv) return;
  pv.innerHTML = `<div class="nbe-diff-empty${warn ? ' nbe-warn' : ''}">${esc(text)}</div>`;
}

async function nbeSavePreset() {
  const nameEl = nbeEl('nbe-ps-name'); if (!nameEl) return;
  const name = nameEl.value.trim();
  if (!name) { nbeMsg('请填写预设名称', true); return; }
  if (!NBE.pendingEdits.length) { nbeMsg('当前没有待保存的改动（先在快捷编辑或树里改点东西）', true); return; }
  const scope = nbeEl('nbe-ps-scope') ? nbeEl('nbe-ps-scope').value : 'any';
  const r = await api('nbt:savePreset', { name, scope, edits: NBE.pendingEdits, gameDir: NBE.gameDir });
  if (!r || !r.ok) { nbeMsg((r && r.error) || '保存预设失败', true); return; }
  nbeMsg('已保存预设：' + name); toast('预设已保存');
  await nbeLoadPresets();
}

async function nbePreviewPreset() {
  const sel = nbeEl('nbe-pa-sel'); if (!sel) return;
  const file = sel.value; if (!file) return;
  const r = await api('nbt:presets', { gameDir: NBE.gameDir });
  const list = (r && r.presets) || [];
  const p = list.find((x) => x.file === file);
  if (!p || !p.edits) { nbePresetPreviewMsg('预设读取失败', true); return; }
  const isPlayer = /playerdata/i.test(NBE.rel || '');
  if (p.scope === 'level' && isPlayer) { nbePresetPreviewMsg('该预设仅适用于 level.dat，请切换到 level.dat'); return; }
  if (p.scope === 'player' && !isPlayer) { nbePresetPreviewMsg('该预设仅适用于玩家数据，请切换到玩家数据'); return; }
  const pr = await api('nbt:applyPreset', { doc: NBE.doc, edits: p.edits });
  if (!pr || !pr.ok) { nbePresetPreviewMsg((pr && pr.error) || '预览失败', true); return; }
  NBE.lastPreset = { doc: pr.doc, name: p.name };
  const pv = nbeEl('nbe-pa-preview-box');
  if (pv) pv.innerHTML = `<div class="nbe-diff-title">将应用预设「${esc(p.name)}」：${pr.diff.length ? pr.diff.length + ' 处改动' : '无改动（与当前一致）'}</div>` +
    pr.diff.slice(0, 40).map((d) => `<div class="nbe-diff-row"><span class="nbe-diff-kind">${esc(d.kind)}</span><span title="${esc(d.path)}">${esc(d.path)}</span><span title="${esc(d.from)}">${esc(d.from)}</span><span title="${esc(d.to)}">${esc(d.to)}</span></div>`).join('');
  const apply = nbeEl('nbe-pa-apply'); if (apply) apply.disabled = false;
}

async function nbeApplyPreset() {
  if (!NBE.lastPreset) return;
  NBE.doc = NBE.lastPreset.doc;
  await nbeEdit([]); 
  nbeMsg('已应用预设「' + NBE.lastPreset.name + '」，尚未写入磁盘');
  NBE.lastPreset = null;
  const apply = nbeEl('nbe-pa-apply'); if (apply) apply.disabled = true;
  const pv = nbeEl('nbe-pa-preview-box'); if (pv) pv.innerHTML = '';
}

async function nbeDeletePreset() {
  const sel = nbeEl('nbe-pa-sel'); if (!sel) return;
  const file = sel.value; if (!file) return;
  if (!window.confirm('删除该预设？此操作不可撤销。')) return;
  const r = await api('nbt:deletePreset', { file, gameDir: NBE.gameDir });
  if (!r || !r.ok) { nbeMsg((r && r.error) || '删除失败', true); return; }
  await nbeLoadPresets(); nbeMsg('已删除预设');
}

function bindNbtEditor() {
  const file = nbeEl('nbe-file');
  if (file) file.onchange = () => nbeLoad(file.value);
  const reload = nbeEl('nbe-reload');
  if (reload) reload.onclick = () => nbeLoad(NBE.rel);
  const save = nbeEl('nbe-save');
  if (save) save.onclick = nbeSave;
  const bk = nbeEl('nbe-backups');
  if (bk) bk.onclick = nbeShowBackups;
  const search = nbeEl('nbe-search');
  if (search) search.oninput = () => { NBE.search = search.value; nbeRenderTree(); };
  document.querySelectorAll('.nbe-tab').forEach((tab) => {
    tab.onclick = () => {
      document.querySelectorAll('.nbe-tab').forEach((b) => b.classList.toggle('active', b === tab));
      document.querySelectorAll('.nbe-panel').forEach((p) => p.classList.toggle('active', p.dataset.nbpanel === tab.dataset.nbtab));
    };
  });
  const exp = nbeEl('nbe-export-json');
  if (exp) exp.onclick = () => {
    if (!NBE.doc) return;
    const blob = new Blob([JSON.stringify(NBE.doc, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (NBE.world ? (NBE.world.levelName || NBE.world.name) : 'world') + '-' + NBE.rel.replace(/[^\w.]/g, '_') + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    nbeMsg('已导出当前文档 JSON（含未保存的修改）');
  };
  const imp = nbeEl('nbe-import-json'), input = nbeEl('nbe-json-input');
  if (imp && input) {
    imp.onclick = () => input.click();
    input.onchange = () => {
      const f = input.files && input.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !parsed.root || parsed.root.t !== 10) throw new Error('不是有效的 NBT 文档');
          const r = await api('nbt:edit', { doc: parsed, original: NBE.original, edits: [], rel: NBE.rel });
          if (!r || !r.ok) throw new Error((r && r.error) || '导入失败');
          NBE.doc = r.doc; NBE.tree = r.tree; NBE.quick = r.quick; NBE.diff = r.diff; NBE.stat = r.stat;
          NBE.inline = null; nbeRenderAll();
          nbeMsg(`已导入 ${f.name}，请核对下方改动后保存`);
        } catch (e) { nbeMsg('导入失败：' + e.message, true); }
        input.value = '';
      };
      reader.readAsText(f);
    };
  }
  const psSave = nbeEl('nbe-ps-save'); if (psSave) psSave.onclick = nbeSavePreset;
  const paPreview = nbeEl('nbe-pa-preview'); if (paPreview) paPreview.onclick = nbePreviewPreset;
  const paApply = nbeEl('nbe-pa-apply'); if (paApply) paApply.onclick = nbeApplyPreset;
  const paDel = nbeEl('nbe-pa-del'); if (paDel) paDel.onclick = nbeDeletePreset;
}
bindNbtEditor();

function mockNbtDoc() {
  const c = (k, t, v) => ({ k, n: { t, v } });
  const data = [
    c('LevelName', 8, '生存主世界'), c('GameType', 3, 0), c('Difficulty', 1, 2),
    c('DifficultyLocked', 1, 0), c('hardcore', 1, 0), c('allowCommands', 1, 0),
    c('RandomSeed', 4, '-4172144997902289642'), c('Time', 4, '2750400'), c('DayTime', 4, '6000'),
    c('SpawnX', 3, 0), c('SpawnY', 3, 64), c('SpawnZ', 3, 0),
    c('raining', 1, 0), c('thundering', 1, 0), c('rainTime', 3, 12000),
    c('thunderTime', 3, 12000), c('clearWeatherTime', 3, 0),
    { k: 'Version', n: { t: 10, v: [c('Name', 8, '1.20.1'), c('Id', 3, 3465)] } },
    { k: 'ServerBrands', n: { t: 9, et: 8, v: [{ t: 8, v: 'vanilla' }] } },
    { k: 'GameRules', n: { t: 10, v: [c('doDaylightCycle', 8, 'true'), c('keepInventory', 8, 'false')] } },
  ];
  return { rootName: '', root: { t: 10, v: [{ k: 'Data', n: { t: 10, v: data } }] } };
}
function mockNbtPlayerDoc() {
  const c = (k, t, v) => ({ k, n: { t, v } });
  return { rootName: '', root: { t: 10, v: [
    c('Health', 5, 20), c('foodLevel', 3, 20), c('foodSaturationLevel', 5, 5),
    c('XpLevel', 3, 30), c('XpTotal', 3, 1234), c('playerGameType', 3, 0),
    { k: 'abilities', n: { t: 10, v: [
      c('flying', 1, 0), c('mayfly', 1, 0), c('invulnerable', 1, 0),
      c('mayBuild', 1, 1), c('walkingspeed', 5, 0.1), c('flySpeed', 5, 0.05),
    ] } },
    { k: 'Pos', n: { t: 9, et: 6, v: [{ t: 6, v: 0.5 }, { t: 6, v: 64 }, { t: 6, v: 0.5 }] } },
  ] } };
}
function mockNbtState() {
  if (!window.__MOCK_NBT__) {
    const doc = mockNbtDoc();
    window.__MOCK_NBT__ = {
      doc, original: JSON.parse(JSON.stringify(doc)), backups: [],
      presets: [{
        file: 'demo.nclpreset', name: '生存优化（示例）', scope: 'level', note: '', editCount: 2, createdAt: Date.now(),
        edits: [
          { op: 'set', path: ['Data', 'Difficulty'], value: 2 },
          { op: 'set', path: ['Data', 'GameRules', 'keepInventory'], value: 'true' },
        ],
      }],
    };
  }
  return window.__MOCK_NBT__;
}
function mockNbtCoerce(t, v) {
  if (t === 4 || t === 7 || t === 8 || t === 12) return String(v);
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error('需要数值');
  return n;
}
function mockNbtDefault(t) { return (t === 4) ? '0' : (t === 8 || t === 7) ? '' : (t === 11 || t === 12) ? [] : 0; }
function mockNbtLocate(doc, p) {
  let node = doc.root, parent = null, key = null, item = null;
  for (const seg of (p || [])) {
    if (node.t === 10) {
      const e = node.v.find((x) => x.k === String(seg));
      if (!e) throw new Error('找不到键：' + seg);
      parent = node; key = String(seg); item = e; node = e.n;
    } else if (node.t === 9) {
      const i = Number(seg);
      if (!node.v[i]) throw new Error('列表下标越界');
      parent = node; key = i; node = node.v[i];
    } else throw new Error('路径指向标量');
  }
  return { node, parent, key, item };
}
function mockNbtPreview(n) {
  if (n.t === 10) return `${n.v.length} 项`;
  if (n.t === 9) return `${n.v.length} 项`;
  if (n.t === 7) return '字节数组';
  if (n.t === 11 || n.t === 12) return `${Array.isArray(n.v) ? n.v.length : 0} 项`;
  return String(n.v);
}
function mockNbtTree(doc) {
  const walk = (n, k, p, d) => {
    const scalar = n.t !== 10 && n.t !== 9;
    const out = {
      key: k, path: p, type: n.t, typeName: NBE_TYPES[n.t] || '?',
      value: scalar ? n.v : null, display: mockNbtPreview(n),
      editable: scalar, expandable: !scalar, children: [], truncated: false,
    };
    if (!scalar && d < 8) {
      if (n.t === 10) out.children = n.v.map((e) => walk(e.n, e.k, p.concat(e.k), d + 1));
      else out.children = n.v.map((c, i) => walk(c, `[${i}]`, p.concat(i), d + 1));
    } else if (!scalar) out.truncated = true;
    return out;
  };
  return walk(doc.root, doc.rootName || '(root)', [], 0);
}
const MOCK_NBT_QUICK = [
  { group: '基本', fields: [
    { p: ['Data', 'LevelName'], label: '世界名称', type: 8 },
    { p: ['Data', 'GameType'], label: '游戏模式', type: 3, options: [[0, '生存'], [1, '创造'], [2, '冒险'], [3, '旁观']] },
    { p: ['Data', 'Difficulty'], label: '难度', type: 1, options: [[0, '和平'], [1, '简单'], [2, '普通'], [3, '困难']] },
    { p: ['Data', 'DifficultyLocked'], label: '锁定难度', type: 1, bool: true },
    { p: ['Data', 'hardcore'], label: '极限模式', type: 1, bool: true, hint: '开启后死亡将删除世界，谨慎' },
    { p: ['Data', 'allowCommands'], label: '允许作弊', type: 1, bool: true },
  ] },
  { group: '世界数据', fields: [
    { p: ['Data', 'RandomSeed'], label: '世界种子（旧版）', type: 4 },
    { p: ['Data', 'WorldGenSettings', 'seed'], label: '世界种子（1.16+）', type: 4 },
    { p: ['Data', 'Time'], label: '世界总时间 (tick)', type: 4 },
    { p: ['Data', 'DayTime'], label: '当天时间 (tick)', type: 4 },
    { p: ['Data', 'SpawnX'], label: '出生点 X', type: 3 },
    { p: ['Data', 'SpawnY'], label: '出生点 Y', type: 3 },
    { p: ['Data', 'SpawnZ'], label: '出生点 Z', type: 3 },
  ] },
  { group: '天气', fields: [
    { p: ['Data', 'raining'], label: '正在下雨', type: 1, bool: true },
    { p: ['Data', 'thundering'], label: '正在打雷', type: 1, bool: true },
    { p: ['Data', 'rainTime'], label: '降雨剩余 (tick)', type: 3 },
    { p: ['Data', 'thunderTime'], label: '雷暴剩余 (tick)', type: 3 },
    { p: ['Data', 'clearWeatherTime'], label: '晴朗剩余 (tick)', type: 3 },
  ] },
];
function mockNbtQuick(doc, rel) {
  if (/playerdata/i.test(rel || '')) return [
    { group: '状态', fields: [
      { p: ['Health'], label: '生命值', type: 5 }, { p: ['foodLevel'], label: '饥饿值', type: 3 },
      { p: ['XpLevel'], label: '经验等级', type: 3 }, { p: ['XpTotal'], label: '总经验', type: 3 },
      { p: ['playerGameType'], label: '游戏模式', type: 3, options: [[0, '生存'], [1, '创造'], [2, '冒险'], [3, '旁观']] },
    ] },
    { group: '能力', fields: [
      { p: ['abilities', 'flying'], label: '正在飞行', type: 1, bool: true },
      { p: ['abilities', 'mayfly'], label: '允许飞行', type: 1, bool: true },
      { p: ['abilities', 'invulnerable'], label: '无敌', type: 1, bool: true },
      { p: ['abilities', 'walkingspeed'], label: '移动速度', type: 5 },
    ] },
  ].map((g) => ({ group: g.group, fields: g.fields.map((f) => {
    let found = null; try { found = mockNbtLocate(doc, f.p).node; } catch (_) {}
    return { path: f.p, label: f.label, type: f.type, typeName: NBE_TYPES[f.type],
      options: f.options || null, bool: !!f.bool, hint: '',
      actualType: found ? found.t : null, missing: !found, value: found ? found.v : null };
  }) }));
  return MOCK_NBT_QUICK.map((g) => ({ group: g.group, fields: g.fields.map((f) => {
    let found = null; try { found = mockNbtLocate(doc, f.p).node; } catch (_) {}
    return { path: f.p, label: f.label, type: f.type, typeName: NBE_TYPES[f.type],
      options: f.options || null, bool: !!f.bool, hint: f.hint || '',
      actualType: found ? found.t : null, missing: !found || found.t === 10 || found.t === 9,
      value: found && found.t !== 10 && found.t !== 9 ? found.v : null };
  }) }));
}
function mockNbtStat(doc) {
  let nodes = 0, maxDepth = 0;
  const types = {};
  const walk = (n, d) => {
    nodes++; maxDepth = Math.max(maxDepth, d);
    const t = NBE_TYPES[n.t] || '?'; types[t] = (types[t] || 0) + 1;
    if (n.t === 10) n.v.forEach((e) => walk(e.n, d + 1));
    else if (n.t === 9) n.v.forEach((c) => walk(c, d + 1));
  };
  walk(doc.root, 0);
  return { nodes, maxDepth, types, rootName: doc.rootName || '' };
}
function mockNbtDiff(a, b) {
  const out = [];
  const walk = (x, y, p) => {
    if (!x || !y || x.t !== y.t) return;
    if (x.t === 10) {
      const keys = [...new Set([...x.v.map((e) => e.k), ...y.v.map((e) => e.k)])];
      for (const k of keys) {
        const xe = x.v.find((e) => e.k === k), ye = y.v.find((e) => e.k === k);
        if (!xe) out.push({ kind: '新增', path: p.concat(k).join('.'), from: '', to: '新节点' });
        else if (!ye) out.push({ kind: '删除', path: p.concat(k).join('.'), from: '节点', to: '' });
        else walk(xe.n, ye.n, p.concat(k));
      }
    } else if (x.t === 9) {
      for (let i = 0; i < Math.max(x.v.length, y.v.length); i++) {
        if (x.v[i] && y.v[i]) walk(x.v[i], y.v[i], p.concat(i));
        else if (y.v[i]) out.push({ kind: '新增', path: p.concat(i).join('.'), from: '', to: '新元素' });
        else out.push({ kind: '删除', path: p.concat(i).join('.'), from: '元素', to: '' });
      }
    } else if (String(x.v) !== String(y.v)) {
      out.push({ kind: '改值', path: p.join('.'), from: String(x.v), to: String(y.v) });
    }
  };
  walk(a.root, b.root, []);
  return out.slice(0, 200);
}

(function initTools() {
  const $t = (id) => document.getElementById(id);
  const panel = $('t-panel') || $('tool-panel'); 
  const body = $('tool-panel-body');
  const title = $('tool-panel-title');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (!body || !panel) return;

  function showPanel(name, html) {
    title.textContent = name;
    body.innerHTML = html;
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function closePanel() { panel.hidden = true; body.innerHTML = ''; }

  const loaders = {
    cfg: async () => {
      const cfgInstance = (state.settings && state.settings.selectedVersionId) || '';
      const r = await api('cfg:readOptions', { instance: cfgInstance });
      if (!r || !r.ok) return `<div class="tool-empty">读取失败：${esc(r && r.error)}</div>`;
      const groups = (r.view && r.view.groups) || [];
      let html = `<div class="tool-badge ${r.exists ? 'ok' : 'warn'}">${r.exists ? '已读取 options.txt' : '文件不存在，将创建新文件'}</div>`;
      html += `<div class="tool-desc">${esc(r.path)} · 共 ${r.view.rawKeys} 项，其中 ${r.view.unknownCount} 项为未知配置（会原样保留）</div>`;
      html += `<div class="tool-row"><label>一键方案</label>
        <button class="btn-ghost" data-preset="performance">流畅优先</button>
        <button class="btn-ghost" data-preset="balanced">均衡</button>
        <button class="btn-ghost" data-preset="quality">画质优先</button></div>`;
      html += '<div id="cfg-fields">';
      for (const g of groups) {
        html += `<div class="tool-group"><h4>${esc(g.label)}</h4>`;
        for (const it of g.items) {
          let ctrl = '';
          if (it.type === 'bool') ctrl = `<select data-k="${esc(it.id)}" data-orig="${it.value === true ? 'true' : 'false'}"><option value="true"${it.value === true ? ' selected' : ''}>开</option><option value="false"${it.value === false ? ' selected' : ''}>关</option></select>`;
          else if (it.type === 'enum') ctrl = `<select data-k="${esc(it.id)}" data-orig="${esc(it.value)}">${(it.values || []).map((v) => `<option value="${esc(v)}"${v === it.value ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
          else ctrl = `<input class="tool-input" type="${it.type === 'int' ? 'number' : 'text'}" data-k="${esc(it.id)}" data-orig="${esc(it.value)}" value="${esc(it.value)}"${it.min != null ? ` min="${it.min}"` : ''}${it.max != null ? ` max="${it.max}"` : ''} />`;
          html += `<div class="tool-kv"><span>${esc(it.label)}</span>${ctrl}${it.unit ? `<span>${esc(it.unit)}</span>` : ''}</div>`;
        }
        html += '</div>';
      }
      html += '</div><div class="tool-row"><button class="btn-ghost" id="cfg-save">保存改动</button><span class="tool-desc" id="cfg-msg"></span></div>';
      showPanel('游戏配置编辑器', html);

      body.querySelectorAll('[data-preset]').forEach((b) => b.onclick = async () => {
        const p = await api('cfg:optionsPreset', { name: b.dataset.preset, text: r.text });
        if (!p || !p.ok) { $('cfg-msg').textContent = '方案应用失败'; return; }
        $('cfg-msg').textContent = `已选「${b.dataset.preset}」，点保存生效（改动 ${p.diff.length} 项）`;
        for (const d of p.diff) {
          const el = body.querySelector(`[data-k="${d.id}"]`);
          if (el) el.value = d.after;
        }
      });
      $('cfg-save').onclick = async () => {
        const changes = {};
        body.querySelectorAll('#cfg-fields [data-k]').forEach((el) => {
          if (el.value !== (el.dataset.orig != null ? el.dataset.orig : '')) changes[el.dataset.k] = el.value;
        });
        if (!Object.keys(changes).length) { $('cfg-msg').textContent = '没有改动需要保存'; return; }
        const w = await api('cfg:writeOptions', { changes, instance: cfgInstance });
        $('cfg-msg').textContent = w && w.ok ? `已保存，改动 ${w.diff.length} 项（原文件已备份为 .nclbak）` : ('保存失败：' + (w && w.error));
      };
    },
    deps: async () => {
      const r = await api('mods:depsAnalyze', {});
      if (!r || !r.ok) return `<div class="tool-empty">扫描失败：${esc(r && r.error)}</div>`;
      let html = `<div class="tool-badge ${r.healthy ? 'ok' : 'err'}">${r.healthy ? '依赖关系健康' : '发现问题'}</div>`;
      html += `<div class="tool-desc">共 ${r.total} 个模组${r.empty ? '（mods 目录不存在或为空）' : ''}</div>`;
      if (r.missing && r.missing.length) {
        html += '<div class="tool-group"><h4>缺失前置 / 版本不符</h4><ul class="tool-list">';
        for (const x of r.missing) html += `<li>${esc(x.mod)} 需要 <b>${esc(x.need)}</b> ${esc(x.range || '')}${x.have ? `（当前 ${esc(x.have)}）` : ''}</li>`;
        html += '</ul></div>';
      }
      if (r.conflicts && r.conflicts.length) {
        html += '<div class="tool-group"><h4>冲突</h4><ul class="tool-list">';
        for (const x of r.conflicts) html += `<li>${esc(x.mod)} 与 ${esc(x.conflictsWith)} 冲突</li>`;
        html += '</ul></div>';
      }
      if (r.duplicates && r.duplicates.length) {
        html += '<div class="tool-group"><h4>重复模组</h4><ul class="tool-list">';
        for (const x of r.duplicates) html += `<li>${esc(x.id)}：${esc(x.files.join(' / '))}</li>`;
        html += '</ul></div>';
      }
      if (r.recommends && r.recommends.length) {
        html += '<div class="tool-group"><h4>推荐但未安装</h4><ul class="tool-list">';
        for (const x of r.recommends) html += `<li>${esc(x.mod)} 推荐 ${esc(x.need)}</li>`;
        html += '</ul></div>';
      }
      if (!r.missing.length && !r.conflicts.length && !r.duplicates.length) html += '<div class="tool-empty">没有发现问题，模组依赖完整。</div>';
      html += '<div class="tool-row" style="margin-top:12px"><button class="btn" id="dep-autofix-btn">一键解决</button><span class="tool-desc" id="dep-autofix-msg">自动禁用冲突模组、列出缺失前置的下载入口</span></div><div id="dep-autofix-plan"></div>';
      showPanel('模组依赖分析', html);
      const afBtn = $('dep-autofix-btn');
      if (afBtn) afBtn.onclick = async () => {
        const msg = $('dep-autofix-msg'), planBox = $('dep-autofix-plan');
        afBtn.disabled = true;
        if (msg) msg.textContent = '正在生成修复方案…';
        try {
          const plan = await api('mods:conflictPlan', {});
          if (!plan || !plan.ok) { if (msg) msg.textContent = '生成方案失败：' + ((plan && plan.error) || ''); return; }
          let ph = '';
          if (plan.disable && plan.disable.length) {
            ph += '<div class="tool-group"><h4>可自动禁用（解决冲突）</h4>';
            for (const d of plan.disable) ph += `<label class="tool-kv"><input type="checkbox" class="dep-disable" data-file="${esc(d.file)}" checked /><span>${esc(d.target)} — ${esc(d.reason)}（${esc(d.file)}）</span></label>`;
            ph += '</div>';
          }
          if (plan.download && plan.download.length) {
            ph += '<div class="tool-group"><h4>缺失前置（点「去下载」跳转下载页）</h4>';
            for (const d of plan.download) ph += `<div class="tool-kv"><span>${esc(d.reason)}</span><button class="btn-ghost btn-sm dep-dl" data-q="${esc(d.query)}">去下载</button></div>`;
            ph += '</div>';
          }
          if (!(plan.disable || []).length && !(plan.download || []).length) ph = '<div class="tool-empty">依赖健康，无需修复。</div>';
          ph += (plan.disable || []).length ? '<div class="tool-row"><button class="btn" id="dep-autofix-apply">应用：禁用所选冲突模组</button><span class="tool-desc" id="dep-autofix-result"></span></div>' : '';
          if (planBox) planBox.innerHTML = ph;
          if (msg) msg.textContent = `方案：禁用 ${plan.counts.disable} 项 / 下载 ${plan.counts.download} 项 / 待手动 ${plan.counts.unresolved} 项`;
          const apply = $('dep-autofix-apply');
          if (apply) apply.onclick = async () => {
            const files = Array.from(document.querySelectorAll('.dep-disable:checked')).map((el) => el.dataset.file);
            if (!files.length) { if ($('dep-autofix-result')) $('dep-autofix-result').textContent = '未勾选任何模组'; return; }
            if (!confirm('确定禁用所选 ' + files.length + ' 个模组？随时可在模组管理里重新启用。')) return;
            apply.disabled = true;
            try {
              const rr = await api('mods:conflictApply', { files });
              if ($('dep-autofix-result')) $('dep-autofix-result').textContent = rr && rr.ok ? `已禁用 ${rr.summary.ok} 个（可随时恢复）` : ((rr && rr.error) || '应用失败');
              if (rr && rr.ok) afBtn.click();
            } catch (e) { if ($('dep-autofix-result')) $('dep-autofix-result').textContent = '应用失败：' + e.message; }
            finally { apply.disabled = false; }
          };
          document.querySelectorAll('.dep-dl').forEach((b) => b.onclick = () => {
            const nav = document.querySelector('.nav-item[data-page="download"]'); if (nav) nav.click();
            const inp = $('dl-search') || $('download-search');
            if (inp) { inp.value = b.dataset.q; inp.dispatchEvent(new Event('input', { bubbles: true })); }
          });
        } catch (e) { if (msg) msg.textContent = '生成方案失败：' + e.message; }
        finally { afBtn.disabled = false; }
      };
    },
    saves: async () => {
      const r = await api('saves:insight', {});
      if (!r || !r.ok) return `<div class="tool-empty">分析失败：${esc(r && r.error)}</div>`;
      let html = `<div class="tool-badge ${r.unhealthy ? 'warn' : 'ok'}">${r.count} 个世界，${r.unhealthy} 个存在异常</div>`;
      const fmt = (n) => n >= 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1024).toFixed(0) + ' KB';
      html += `<div class="tool-desc">总占用 ${fmt(r.totalBytes)} · 区块文件 ${r.totalRegions} 个</div>`;
      if (!r.worlds.length) html += '<div class="tool-empty">还没有存档。</div>';
      for (const w of r.worlds) {
        html += `<div class="tool-group"><h4>${esc(w.name || w.path)} <span class="tool-badge ${w.healthy ? 'ok' : 'warn'}">${w.healthy ? '正常' : '异常'}</span></h4>`;
        html += `<div class="tool-kv"><span>大小</span>${fmt(w.totalBytes)}　<span>区块</span>${w.regions}　<span>玩家</span>${w.players}</div>`;
        if (w.lastPlayed) html += `<div class="tool-kv"><span>最后游玩</span>${new Date(w.lastPlayed).toLocaleString()}</div>`;
        if (w.suspicious.length) {
          html += '<ul class="tool-list">';
          for (const s of w.suspicious) html += `<li>${esc(s.name)}：${esc(s.reason)}</li>`;
          html += '</ul>';
        }
        html += '</div>';
      }
      showPanel('存档洞察', html);
    },
    backup: async () => {
      const r = await api('backup:export', {});
      if (!r || !r.ok) return `<div class="tool-empty">生成快照失败：${esc(r && r.error)}</div>`;
      let jsonText = r.json || '{}';
      let html = `<div class="tool-desc">把账户、设置、实例打包成一个备份文件，换电脑或重装时一键恢复。默认不导出登录令牌，避免泄露。</div>`;
      html += `<div class="tool-badge ok">快照已就绪 · ${esc(r.summary.launcherVersion)} · ${r.summary.accounts} 账户 · ${r.summary.instances} 实例</div>`;
      html += `<div class="tool-group"><h4>① 导出备份</h4>
        <div class="tool-row"><label><input type="checkbox" id="bk-tokens" /> 包含登录令牌（不推荐，分享时请勿勾选）</label></div>
        <div class="bk-actions">
          <button class="btn" id="bk-download">⬇ 保存备份文件</button>
          <button class="btn-ghost" id="bk-copy">复制备份内容</button>
        </div>
        <div class="tool-desc" id="bk-export-msg">点「保存备份文件」选个位置存好即可，不需要看懂内容。</div></div>`;
      html += `<div class="tool-group"><h4>② 从备份恢复</h4>
        <div class="tool-desc">选择之前导出的备份文件，先预览确认，再点恢复。</div>
        <div class="bk-actions">
          <input type="file" id="bk-file" accept=".json,application/json" />
          <label>设置策略</label><select id="bk-strategy"><option value="merge">合并（推荐）</option><option value="replace">替换</option></select>
        </div>
        <div class="tool-desc" id="bk-msg" style="min-height:20px"></div>
        <div class="bk-actions"><button class="btn-ghost" id="bk-preview">预览内容</button>
          <button class="btn" id="bk-apply" disabled>确认恢复</button></div></div>`;
      html += `<details class="tool-adv"><summary>高级：查看 / 粘贴备份内容（JSON）</summary>
        <textarea class="tool-textarea" id="bk-text" style="margin-top:8px">${esc(jsonText)}</textarea></details>`;
      showPanel('配置备份 / 迁移', html);

      const readFile = () => new Promise((resolve) => {
        const fi = $('bk-file');
        if (!fi || !fi.files || !fi.files[0]) return resolve(null);
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => resolve(null);
        fr.readAsText(fi.files[0]);
      });
      const doDownload = () => {
        const blob = new Blob([$('bk-text').value], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'ncl-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        $('bk-export-msg').textContent = '已开始下载，请保存到安全的位置。';
      };
      $('bk-download').onclick = doDownload;
      $('bk-copy').onclick = async () => {
        const t = $('bk-text').value;
        try { await navigator.clipboard.writeText(t); $('bk-export-msg').textContent = '已复制到剪贴板'; }
        catch (_) { $('bk-text').select(); document.execCommand && document.execCommand('copy'); $('bk-export-msg').textContent = '已选中，按 Ctrl+C 复制'; }
      };
      $('bk-tokens').onchange = async (e) => {
        const rr = await api('backup:export', { keepTokens: e.target.checked });
        if (rr && rr.ok) { jsonText = rr.json || '{}'; $('bk-text').value = jsonText; }
      };
      $('bk-file').onchange = async () => {
        const text = await readFile();
        $('bk-apply').disabled = true;
        if (!text) { $('bk-msg').textContent = ''; return; }
        const v = await api('backup:validate', { text });
        if (v && v.ok) {
          $('bk-msg').textContent = `✓ 文件有效：${v.data.accounts.length} 账户 / ${v.data.instances.length} 实例${v.warnings && v.warnings.length ? '；' + v.warnings.join('；') : ''}`;
          $('bk-apply').disabled = false;
        } else { $('bk-msg').textContent = '✗ 文件无效：' + (v && v.error || '格式不对'); }
      };
      $('bk-preview').onclick = async () => {
        const text = $('bk-file').files && $('bk-file').files[0] ? await readFile() : $('bk-text').value;
        const v = await api('backup:validate', { text });
        $('bk-msg').textContent = v && v.ok ? `有效：${v.data.accounts.length} 账户 / ${v.data.instances.length} 实例（还没写入，点「确认恢复」才会应用）` : ('无效：' + (v && v.error));
      };
      $('bk-apply').onclick = async () => {
        const text = await readFile();
        if (!text) return;
        const v = await api('backup:import', { text, settingsStrategy: $('bk-strategy').value, confirm: true });
        $('bk-msg').textContent = v && v.ok ? '已恢复，建议重启启动器' : ('恢复失败：' + (v && v.error));
        if (v && v.ok) $('bk-apply').disabled = true;
      };
    },
    launch: async () => {
      let st = {};
      try { st = await api('launcher:getState', {}) || {}; } catch (_) {}
      const gs = (st.settings && st.settings.global) || {};
      const ver = (st.settings && st.settings.selectedVersionId) || (st.instances && st.instances.current) || '当前版本';
      const mem = gs.memory || 2;
      const jvm = gs.jvmArgs || '';
      const cmd = `java -Xmx${mem}G ${jvm} -cp "libraries/*;${ver}.jar" net.minecraft.client.main.Main --version ${ver} --gameDir ".minecraft"`;
      const render = (r) => {
        if (!r || !r.ok) { $('lp-result').innerHTML = '<div class="tool-empty">诊断失败：' + esc(r && r.error) + '</div>'; return; }
        let out = `<div class="tool-badge ${r.healthy ? 'ok' : 'err'}">${r.healthy ? '未发现高风险问题' : `发现 ${r.warnings.filter((w) => w.level === 'high').length} 个高风险问题`}</div>`;
        out += `<div class="tool-desc">共 ${r.tokenCount} 段 · 最大内存 ${r.memoryMB || '未设置'} MB</div>`;
        if (r.warnings && r.warnings.length) {
          out += '<div class="tool-group"><h4>警告</h4><ul class="tool-list">';
          for (const w of r.warnings) out += `<li><span class="tool-badge ${w.level === 'high' ? 'err' : 'warn'}">${esc(w.level)}</span>${esc(w.msg)}</li>`;
          out += '</ul></div>';
        }
        if (r.tips && r.tips.length) {
          out += '<div class="tool-group"><h4>建议</h4><ul class="tool-list">';
          for (const t of r.tips) out += `<li>${esc(t)}</li>`;
          out += '</ul></div>';
        }
        out += '<div class="tool-group"><h4>命令分段</h4><ul class="tool-list">';
        for (const s of (r.segments || []).slice(0, 40)) out += `<li><b>${esc(s.label)}</b>　<code>${esc(s.raw)}</code></li>`;
        out += '</ul></div>';
        $('lp-result').innerHTML = out;
      };
      let html = `<div class="tool-desc">已自动读取你当前的配置（版本 ${esc(ver)} · 内存 ${mem} GB），直接给出诊断。改了设置后点「重新诊断」即可。</div>`;
      html += `<div class="tool-row"><label>Java 主版本</label><select id="lp-java"><option value="">自动</option><option value="8">8</option><option value="17">17</option><option value="21">21</option></select>
        <button class="btn" id="lp-run">重新诊断</button></div><div id="lp-result"></div>`;
      html += `<details class="tool-adv"><summary>高级：查看生成的完整命令 / 粘贴自己的命令</summary>
        <textarea class="tool-textarea" id="lp-cmd" style="margin-top:8px">${esc(cmd)}</textarea></details>`;
      showPanel('启动命令诊断', html);
      const run = async () => {
        const jm = $('lp-java').value;
        const textarea = $('lp-cmd');
        const useCustom = textarea && textarea.value.trim() && textarea.value.trim() !== cmd.trim();
        const command = useCustom ? textarea.value : cmd;
        const r = await api('launch:preview', { command, javaMajor: jm ? Number(jm) : undefined });
        render(r);
      };
      $('lp-run').onclick = run;
      run(); 
    },
    log: async () => {
      const r = await api('log:readLatest', {});
      const hasLog = r && r.ok;
      let html = `<div class="tool-desc">自动读取当前实例的最新日志并分析，找出高频报错、事件时间线和帧率/内存数据，不需要你粘贴任何内容。</div>`;
      html += `<div class="tool-row"><button class="btn" id="lg-analyze">分析最新日志</button><button class="btn-ghost" id="lg-refresh">重新读取</button><span class="tool-desc" id="lg-msg"></span></div>`;
      html += '<div id="lg-result"></div>';
      if (hasLog) html += `<details class="tool-adv"><summary>查看原始日志片段（${esc(r.path)}${r.truncated ? '，已截断到 4MB' : ''}）</summary>
        <textarea class="tool-textarea" id="lg-text" style="margin-top:8px" readonly>${esc((r.text || '').slice(0, 200000))}</textarea></details>`;
      else html += `<div class="tool-empty">没找到 latest.log。先启动一次游戏，或手动粘贴日志：<textarea class="tool-textarea" id="lg-text" style="margin-top:8px" placeholder="粘贴日志内容…"></textarea></div>`;
      showPanel('日志洞察', html);
      if (hasLog) $('lg-msg').textContent = `已读取 ${esc(r.path)}${r.truncated ? '（已截断到 4MB）' : ''}`;
      const analyze = async () => {
        const text = ($('lg-text') && $('lg-text').value) || (hasLog ? r.text : '');
        const rr = await api('log:insight', { text });
        if (!rr || !rr.ok) { $('lg-result').innerHTML = '<div class="tool-empty">分析失败：' + esc(rr && rr.error) + '</div>'; return; }
        let out = `<div class="tool-badge ${rr.healthy ? 'ok' : 'err'}">${rr.lineCount} 行 · 错误 ${rr.counts.error} · 警告 ${rr.counts.warn}</div>`;
        if (rr.timeSpan && rr.timeSpan.first) out += `<div class="tool-desc">时间跨度 ${esc(rr.timeSpan.first)} → ${esc(rr.timeSpan.last)}</div>`;
        if (rr.performance && rr.performance.sampleCount) out += `<div class="tool-desc">Tick 平均 ${rr.performance.avgTickMs}ms / 最大 ${rr.performance.maxTickMs}ms（超过 50ms 会掉帧）</div>`;
        if (rr.clusters && rr.clusters.length) {
          out += '<div class="tool-group"><h4>高频问题</h4><ul class="tool-list">';
          for (const c of rr.clusters.slice(0, 15)) out += `<li><span class="tool-badge ${c.level === 'ERROR' ? 'err' : 'warn'}">×${c.count}</span>${esc(c.sample)}</li>`;
          out += '</ul></div>';
        }
        if (rr.timeline && rr.timeline.length) {
          out += '<div class="tool-group"><h4>事件时间线</h4><ul class="tool-list">';
          for (const e of rr.timeline.slice(0, 30)) out += `<li>${esc(e.time)}　<span class="tool-badge ${e.level === 'ERROR' ? 'err' : 'ok'}">${esc(e.label)}</span>　${esc(e.text)}</li>`;
          out += '</ul></div>';
        }
        $('lg-result').innerHTML = out;
      };
      $('lg-analyze').onclick = analyze;
      if ($('lg-refresh')) $('lg-refresh').onclick = () => loaders.log();
      if (hasLog) analyze(); 
    },
    java: async () => {
      const sup = await api('java:supported', {});
      let st = {};
      try { st = await api('launcher:getState', {}) || {}; } catch (_) {}
      const gs = (st.settings && st.settings.global) || {};
      const javaPath = gs.javaPath || '';
      let mcVer = (st.settings && st.settings.selectedVersionId) || '1.20.1';
      const render = (r) => {
        if (!r || !r.ok) { $('jd-result').innerHTML = '<div class="tool-empty">检查失败：' + esc(r && r.error) + '</div>'; return; }
        let out = `<div class="tool-badge ${r.compatible ? 'ok' : 'err'}">${r.compatible ? '兼容' : '不兼容'}</div>`;
        out += `<div class="tool-desc">识别为 Java ${r.java.major || '?'} ${r.java.full ? '(' + esc(r.java.full) + ')' : ''} · ${r.java.bits} 位${r.java.vendor ? ' · ' + esc(r.java.vendor) : ''}</div>`;
        out += `<div class="tool-desc">${esc(r.requirement.reason)}</div>`;
        if (r.warnings && r.warnings.length) {
          out += '<div class="tool-group"><h4>警告</h4><ul class="tool-list">';
          for (const w of r.warnings) out += `<li><span class="tool-badge ${w.level === 'high' ? 'err' : 'warn'}">${esc(w.level)}</span>${esc(w.msg)}</li>`;
          out += '</ul></div>';
        }
        if (r.tips && r.tips.length) {
          out += '<div class="tool-group"><h4>说明</h4><ul class="tool-list">';
          for (const t of r.tips) out += `<li>${esc(t)}</li>`;
          out += '</ul></div>';
        }
        $('jd-result').innerHTML = out;
      };
      let html = `<div class="tool-desc">已自动检测你当前使用的 Java${javaPath ? '（' + esc(javaPath) + '）' : '（自动匹配）'}，选好 MC 版本和加载器就给出兼容性结论，不用手动执行命令。</div>`;
      html += `<div class="tool-row"><label>MC 版本</label><input class="tool-input" id="jd-mc" value="${esc(mcVer)}" />
        <label>加载器</label><select id="jd-loader"><option value="">无</option><option value="fabric">Fabric</option><option value="forge">Forge</option><option value="neoforge">NeoForge</option><option value="quilt">Quilt</option></select>
        <button class="btn" id="jd-run">检查兼容性</button></div><div id="jd-result"></div>`;
      html += `<details class="tool-adv"><summary>高级：手动粘贴 java -version 输出</summary>
        <textarea class="tool-textarea" id="jd-out" style="margin-top:8px" placeholder='java version "1.8.0_372"'></textarea></details>`;
      if (sup && sup.ok) {
        html += '<div class="tool-group"><h4>版本对照</h4><ul class="tool-list">';
        for (const j of sup.list) html += `<li><b>${esc(j.label)}</b>　${esc(j.note)}</li>`;
        html += '</ul></div>';
      }
      showPanel('Java 兼容性诊断', html);
      const run = async () => {
        const manual = $('jd-out') && $('jd-out').value.trim();
        const payload = manual
          ? { output: manual, mcVersion: $('jd-mc').value, loader: $('jd-loader').value }
          : { javaPath, mcVersion: $('jd-mc').value, loader: $('jd-loader').value };
        const r = await api('java:doctor', payload);
        render(r);
      };
      $('jd-run').onclick = run;
      run();
    },
  };

  window.__toolLoaders = Object.assign(window.__toolLoaders || {}, loaders);
  if ($('tool-panel-close')) $('tool-panel-close').onclick = closePanel;
})();

(function initToolsV1015() {
  const $ = (id) => document.getElementById(id);
  const panel = $('tool-panel');
  const body = $('tool-panel-body');
  const title = $('tool-panel-title');
  if (!panel || !body || !title) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>\"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function show(name, html) {
    title.textContent = name;
    body.innerHTML = html;
    panel.hidden = false;
  }
  const kv = (k, v) => `<div class="tool-kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;

  const loaders = {
    v15bgm: async () => {
      const c = await api('bgm:config', {});
      const cfg = (c && c.config) || {};
      const tracks = (cfg.tracks || []);
      let html = `<div class="tool-desc">添加本地音乐文件，启动器运行时循环播放。切歌带淡入淡出，不会突然响/断。</div>`;
      html += `<div class="tool-row"><label>播放模式</label>
        <select id="b-mode">
          <option value="shuffle"${cfg.mode === 'shuffle' ? ' selected' : ''}>随机（不连续重复）</option>
          <option value="sequential"${cfg.mode === 'sequential' ? ' selected' : ''}>顺序</option>
          <option value="single"${cfg.mode === 'single' ? ' selected' : ''}>单曲循环</option>
        </select>
        <label>音量</label><input class="tool-input" id="b-vol" type="number" min="0" max="1" step="0.05" value="${cfg.volume || 0.25}" />
        <label><input type="checkbox" id="b-on"${cfg.enabled ? ' checked' : ''} /> 启用</label>
        <label><input type="checkbox" id="b-launch"${cfg.playOnLaunch !== false ? ' checked' : ''} /> 启动时播放</label></div>`;
      html += `<div class="tool-group"><h4>播放列表（${tracks.length} 首）</h4>`;
      if (!tracks.length) html += `<div class="tool-empty">还没有音乐，点下面按钮添加。</div>`;
      else { html += '<ul class="tool-list">'; for (const t of tracks) html += `<li>${esc(t.name)} ${t.playable ? '' : '<span class="tool-badge warn">格式不支持</span>'}</li>`; html += '</ul>'; }
      html += `</div><div class="tool-row">
        <button class="btn-ghost" id="b-pick">+ 添加音乐</button>
        <button class="btn-ghost" id="b-clear">清空列表</button>
        <button class="btn-ghost" id="b-save">保存设置</button>
        <span class="tool-desc" id="b-msg"></span></div>`;
      show('背景音乐', html);

      const collect = () => ({
        enabled: $('b-on').checked, mode: $('b-mode').value,
        volume: Number($('b-vol').value), playOnLaunch: $('b-launch').checked,
        tracks: tracks.map((t) => ({ path: t.path, name: t.name })),
      });
      $('b-pick').onclick = async () => {
        const r = await api('bgm:pick', {});
        if (!r || !r.ok) { $('b-msg').textContent = '选择失败'; return; }
        if (r.canceled) return;
        const cur = collect();
        cur.tracks = cur.tracks.concat(r.tracks.map((t) => ({ path: t.path, name: t.name })));
        const saved = await api('bgm:config', cur);
        if (saved && saved.ok) loaders.v15bgm();
      };
      $('b-clear').onclick = async () => {
        const cur = collect(); cur.tracks = [];
        await api('bgm:config', cur); loaders.v15bgm();
      };
      $('b-save').onclick = async () => {
        const r = await api('bgm:config', collect());
        $('b-msg').textContent = r && r.ok ? '已保存（音乐会在启动器内循环播放）' : '保存失败';
      };
    },

    v15roots: async () => {
      const r = await api('roots:list', {});
      if (!r || !r.ok) return show('多游戏目录', `<div class="tool-empty">读取失败：${esc(r && r.error)}</div>`);
      let html = `<div class="tool-desc">登记多个游戏目录，随时切换，不需要来回迁移文件。切换后新版本会装到对应目录。</div>`;
      html += '<div class="tool-group"><h4>已登记目录</h4><ul class="tool-list">';
      for (const e of r.list) {
        html += `<li><b>${esc(e.alias || e.dir)}</b>${e.id === r.current ? ' <span class="tool-badge ok">当前</span>' : ''}
          ${e.exists ? '' : '<span class="tool-badge err">目录不存在</span>'}
          <div class="tool-desc">${esc(e.dir)} · ${e.versions} 个版本 · ${e.mods} 个模组</div>
          <div class="tool-row">
            ${e.id === r.current ? '' : `<button class="btn-ghost" data-switch="${esc(e.id)}">切换到此目录</button>`}
            <button class="btn-ghost" data-remove="${esc(e.id)}">移除登记</button>
          </div></li>`;
      }
      html += '</ul></div>';
      html += `<div class="tool-row"><button class="btn-ghost" id="r-add">+ 添加目录</button><span class="tool-desc" id="r-msg"></span></div>`;
      show('多游戏目录', html);
      $('r-add').onclick = async () => {
        const x = await api('roots:add', {});
        if (!x || !x.ok) { $('r-msg').textContent = '添加失败：' + (x && x.error); return; }
        if (x.canceled) return;
        $('r-msg').textContent = x.exists ? '该目录已在列表中' : '已添加';
        loaders.v15roots();
      };
      body.querySelectorAll('[data-switch]').forEach((b) => b.onclick = async () => {
        const x = await api('roots:switch', b.dataset.switch);
        if (x && x.ok) { $('r-msg').textContent = '已切换：' + x.dir; loaders.v15roots(); }
        else $('r-msg').textContent = '切换失败：' + (x && x.error);
      });
      body.querySelectorAll('[data-remove]').forEach((b) => b.onclick = async () => {
        const x = await api('roots:remove', b.dataset.remove);
        if (x && x.ok) loaders.v15roots();
      });
    },

    v15fav: async () => {
      const r = await api('fav:list', {});
      if (!r || !r.ok) return show('版本收藏夹', `<div class="tool-empty">读取失败：${esc(r && r.error)}</div>`);
      const groups = r.groups || {};
      const groupName = { favorite: '我的收藏', release: '正式版', snapshot: '快照', loader: '带加载器', other: '其他' };
      let html = `<div class="tool-desc">点星标收藏常用版本，收藏的会出现在最上面。共 ${(r.versions || []).length} 个已安装版本。</div>`;
      for (const g of ['favorite', 'release', 'loader', 'snapshot', 'other']) {
        const arr = groups[g] || [];
        if (!arr.length) continue;
        html += `<div class="tool-group"><h4>${groupName[g]}（${arr.length}）</h4><ul class="tool-list">`;
        for (const v of arr) {
          html += `<li>${esc(v.id)} <span class="tool-desc">${esc(v.mc || '')} ${esc(v.loader || '')}</span>
            <button class="btn-ghost" data-fav="${esc(v.id)}">${v.favorite ? '★ 取消收藏' : '☆ 收藏'}</button></li>`;
        }
        html += '</ul></div>';
      }
      if (!(r.versions || []).length) html += '<div class="tool-empty">还没有安装任何版本，先到下载页装一个。</div>';
      show('版本收藏夹', html);
      body.querySelectorAll('[data-fav]').forEach((b) => b.onclick = async () => {
        await api('fav:toggle', b.dataset.fav);
        loaders.v15fav();
      });
    },

    v15script: async () => {
      let html = `<div class="tool-desc">导出一键启动脚本：Windows 用 .bat，Mac 用 .command，Linux 用 .sh。默认脱敏令牌，避免分享时泄露登录凭证。</div>`;
      html += `<div class="tool-row"><label>平台</label><select id="s-plat">
        <option value="win">Windows (.bat)</option><option value="mac">macOS (.command)</option><option value="linux">Linux (.sh)</option></select>
        <label><input type="checkbox" id="s-token" /> 保留登录令牌（不推荐分享）</label>
        <button class="btn-ghost" id="s-gen">生成</button></div><div id="s-out"></div>`;
      show('一键启动脚本', html);
      $('s-gen').onclick = async () => {
        const r = await api('script:generate', { platform: $('s-plat').value, options: { keepToken: $('s-token').checked } });
        if (!r || !r.ok) { $('s-out').innerHTML = `<div class="tool-empty">生成失败：${esc(r && r.error)}</div>`; return; }
        let out = kv('文件', r.filename) + kv('平台', r.ext);
        out += `<textarea class="tool-textarea" id="s-text" readonly>${esc(r.content)}</textarea>`;
        out += `<div class="tool-row"><button class="btn-ghost" id="s-save">保存到文件</button><span class="tool-desc" id="s-msg"></span></div>`;
        $('s-out').innerHTML = out;
        $('s-save').onclick = async () => {
          const x = await api('script:save', { filename: r.filename, content: r.content });
          $('s-msg').textContent = x && x.ok ? ('已保存：' + x.path) : (x && x.canceled ? '已取消' : '保存失败');
        };
      };
    },

    v15pack: async () => {
      const r = await api('pack:scan', {});
      if (!r || !r.ok) return show('整合包导出', `<div class="tool-empty">扫描失败：${esc(r && r.error)}</div>`);
      let html = `<div class="tool-desc">把当前目录的模组打包成 .nclpack 分享。扫描到 ${r.mods.length} 个模组，约 ${esc(r.sizeLabel)}。</div>`;
      html += `<div class="tool-row"><label>名称</label><input class="tool-input" id="p-name" value="我的整合包" />
        <label>MC 版本</label><input class="tool-input" id="p-mc" value="${esc(r.suggestMc)}" />
        <label>加载器</label><select id="p-loader">
          <option value="">无</option>
          ${['fabric', 'forge', 'neoforge', 'quilt', 'optifine'].map((l) => `<option value="${l}"${l === r.suggestLoader ? ' selected' : ''}>${l}</option>`).join('')}
        </select></div>`;
      html += `<div class="tool-row"><label>作者</label><input class="tool-input" id="p-author" value="" />
        <label>说明</label><input class="tool-input" id="p-desc" value="" /></div>`;
      html += `<div class="tool-group"><h4>将打包的模组（${r.mods.length}）</h4><div class="tool-desc">${esc(r.mods.slice(0, 30).join('、'))}${r.mods.length > 30 ? ' …' : ''}</div></div>`;
      html += `<div class="tool-row"><button class="btn-ghost" id="p-export">导出 .nclpack</button><span class="tool-desc" id="p-msg"></span></div>`;
      show('整合包导出', html);
      $('p-export').onclick = async () => {
        const x = await api('pack:export', {
          name: $('p-name').value, mcVersion: $('p-mc').value,
          loader: $('p-loader').value, author: $('p-author').value, description: $('p-desc').value,
          version: '1.0.0', mods: r.mods, gameDir: r.dir,
        });
        $('p-msg').textContent = x && x.ok ? (x.canceled ? '已取消' : `已导出 ${x.count} 个模组：${x.path}`) : ('导出失败：' + (x && x.error));
      };
    },

    v15loader: async () => {
      let html = `<div class="tool-desc">输入 MC 版本，查看能装哪些加载器。标注"需手动安装"的是 NCL 暂不提供一键安装的加载器。</div>`;
      html += `<div class="tool-row"><label>MC 版本</label><input class="tool-input" id="l-mc" value="1.20.1" />
        <button class="btn-ghost" id="l-run">查询</button></div><div id="l-out"></div>`;
      show('加载器兼容矩阵', html);
      $('l-run').onclick = async () => {
        const r = await api('loader:check', { mcVersion: $('l-mc').value });
        if (!r || !r.ok) { $('l-out').innerHTML = '<div class="tool-empty">查询失败</div>'; return; }
        let out = '<div class="tool-group"><h4>可用加载器</h4><ul class="tool-list">';
        for (const a of r.available || []) {
          out += `<li><b>${esc(a.label)}</b> <span class="tool-badge ${a.installable ? 'ok' : 'warn'}">${a.installable ? '可一键安装' : '需手动安装'}</span><div class="tool-desc">${esc(a.note)}</div></li>`;
        }
        out += '</ul></div>';
        $('l-out').innerHTML = out;
      };
    },

    v15home: async () => {
      const r = await api('home:get', {});
      if (!r || !r.ok) return show('自定义主页', `<div class="tool-empty">读取失败：${esc(r && r.error)}</div>`);
      let blocks = Array.isArray(r.page.blocks) ? r.page.blocks.slice() : [];
      const BLOCK_TYPES = [ ['title','大标题'], ['text','文字'], ['notice','公告卡片'], ['link','链接'] ];
      const typeLabel = (t) => (BLOCK_TYPES.find((x) => x[0] === t) || ['?', t])[1];
      const esc = (s) => String(s == null ? '' : s).replace(/[&<>\"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));

      function renderBlocks() {
        const wrap = $('h-blocks');
        if (!wrap) return;
        if (!blocks.length) { wrap.innerHTML = '<div class="tool-empty">还没有区块，点下面「+ 添加区块」开始拼主页。</div>'; return; }
        let h = '';
        blocks.forEach((b, i) => {
          h += `<div class="hb-item" data-i="${i}">
            <div class="hb-bar"><span class="hb-num">#${i + 1}</span>
              <select class="hb-type" data-i="${i}">${BLOCK_TYPES.map((t) => `<option value="${t[0]}"${b.type === t[0] ? ' selected' : ''}>${t[1]}</option>`).join('')}</select>
              <span class="hb-flex"></span>
              <button class="btn-ghost btn-sm hb-up" data-i="${i}" title="上移">↑</button>
              <button class="btn-ghost btn-sm hb-down" data-i="${i}" title="下移">↓</button>
              <button class="btn-ghost btn-sm hb-del" data-i="${i}" title="删除">✕</button></div>
            <div class="hb-fields">`;
          if (b.type === 'link') {
            h += `<input class="tool-input hb-text" data-i="${i}" placeholder="显示文字" value="${esc(b.text || '')}" />
                  <input class="tool-input hb-url" data-i="${i}" placeholder="链接地址 https://…" value="${esc(b.url || '')}" />`;
          } else {
            h += `<input class="tool-input hb-text" data-i="${i}" placeholder="${b.type === 'title' ? '标题文字' : (b.type === 'notice' ? '公告内容（支持 **粗体**）' : '正文（支持 Markdown 子集）')}" value="${esc(b.text || '')}" />`;
          }
          h += `</div></div>`;
        });
        wrap.innerHTML = h;
        wrap.querySelectorAll('.hb-type').forEach((el) => el.onchange = () => {
          const i = +el.dataset.i; blocks[i].type = el.value;
          if (el.value === 'link' && !blocks[i].url) blocks[i].url = '';
          renderBlocks();
        });
        wrap.querySelectorAll('.hb-text').forEach((el) => el.oninput = () => { blocks[+el.dataset.i].text = el.value; });
        wrap.querySelectorAll('.hb-url').forEach((el) => el.oninput = () => { blocks[+el.dataset.i].url = el.value; });
        wrap.querySelectorAll('.hb-up').forEach((el) => el.onclick = () => {
          const i = +el.dataset.i; if (i > 0) { const t = blocks[i-1]; blocks[i-1] = blocks[i]; blocks[i] = t; renderBlocks(); }
        });
        wrap.querySelectorAll('.hb-down').forEach((el) => el.onclick = () => {
          const i = +el.dataset.i; if (i < blocks.length - 1) { const t = blocks[i+1]; blocks[i+1] = blocks[i]; blocks[i] = t; renderBlocks(); }
        });
        wrap.querySelectorAll('.hb-del').forEach((el) => el.onclick = () => {
          blocks.splice(+el.dataset.i, 1); renderBlocks();
        });
      }

      let html = `<div class="tool-desc">像搭积木一样拼自己的主页：加标题、文字、公告、链接，右侧实时预览。文字支持 **粗体**、列表等 Markdown 子集。</div>`;
      html += `<div class="tool-row"><label>主页标题</label><input class="tool-input" id="h-title" style="flex:1" value="${esc(r.page.title)}" /></div>`;
      html += `<div class="hb-layout"><div class="hb-editor">
        <div class="tool-group"><h4>页面区块</h4><div id="h-blocks"></div>
          <div class="tool-row" style="margin-top:8px">
            ${BLOCK_TYPES.map((t) => `<button class="btn-ghost btn-sm hb-add" data-type="${t[0]}">+ ${t[1]}</button>`).join('')}
          </div></div>
        <div class="tool-row"><button class="btn btn-sm" id="h-save">保存主页</button>
          <button class="btn-ghost btn-sm" id="h-reset">恢复默认</button>
          <span class="tool-desc" id="h-msg">${r.isDefault ? '当前是默认主页' : '当前是自定义主页'}</span></div>
      </div><div class="hb-preview"><h4>实时预览</h4><div id="h-out" class="tool-result">（点「预览效果」查看）</div>
        <button class="btn-ghost btn-sm" id="h-preview">预览效果</button></div></div>`;
      show('自定义主页', html);
      renderBlocks();
      $('h-blocks').parentElement.querySelectorAll('.hb-add').forEach((el) => el.onclick = () => {
        const t = el.dataset.type;
        const nb = { type: t, text: '' };
        if (t === 'link') nb.url = '';
        blocks.push(nb); renderBlocks();
        const inputs = $('h-blocks').querySelectorAll('.hb-text');
        if (inputs.length) inputs[inputs.length - 1].focus();
      });
      const collect = () => ({ title: $('h-title').value, blocks: blocks.filter((b) => (b.text || '').trim() || (b.url || '').trim()) });
      const doPreview = async () => {
        const x = await api('home:save', collect());
        if (x && x.ok) $('h-out').innerHTML = x.html;
        else $('h-out').innerHTML = '<div class="tool-empty">预览失败：' + esc(x && x.error) + '</div>';
      };
      $('h-save').onclick = async () => {
        const page = collect();
        await api('home:save', page);
        const x = await api('home:get', {});
        $('h-msg').textContent = '已保存' + (r && r.ok ? '' : '');
        if (x && x.ok) $('h-out').innerHTML = x.html || '';
      };
      $('h-preview').onclick = doPreview;
      $('h-reset').onclick = async () => {
        const x = await api('home:reset', {});
        $('h-msg').textContent = '已恢复默认';
        if (x && x.ok) loaders.v15home();
      };
      doPreview();
    },

    v15flags: async () => {
      const r = await api('flags:get', {});
      if (!r || !r.ok) return show('功能入口开关', `<div class="tool-empty">读取失败：${esc(r && r.error)}</div>`);
      let html = `<div class="tool-desc">关掉不用的功能页，让界面更清爽。游戏/下载/设置是核心页，不能隐藏。</div>`;
      html += '<div class="tool-group"><ul class="tool-list">';
      for (const [id, on] of Object.entries(r.flags)) {
        const core = ['game', 'download', 'settings'].includes(id);
        html += `<li><label class="check"><input type="checkbox" data-flag="${esc(id)}"${on ? ' checked' : ''}${core ? ' disabled' : ''} /> ${esc(id)} ${core ? '<span class="tool-badge ok">核心</span>' : ''}</label></li>`;
      }
      html += '</ul></div><div class="tool-row"><span class="tool-desc" id="f-msg">改动即时生效，可能需重启启动器</span></div>';
      show('功能入口开关', html);
      body.querySelectorAll('[data-flag]').forEach((el) => el.onchange = async () => {
        const x = await api('flags:set', { id: el.dataset.flag, value: el.checked });
        $('f-msg').textContent = x && x.ok ? '已保存' : ('失败：' + (x && x.error));
      });
    },

    v15help: async () => {
      const r = await api('help:list', {});
      if (!r || !r.ok) return show('帮助中心', `<div class="tool-empty">读取失败：${esc(r && r.error)}</div>`);
      let html = `<div class="tool-desc">按分类浏览，或直接搜索关键词（如"内存""崩溃""模组"）。</div>`;
      html += `<div class="tool-row"><input class="tool-input" id="q-search" placeholder="搜索帮助…" style="flex:1" /><button class="btn-ghost" id="q-go">搜索</button></div>`;
      html += '<div id="q-list">';
      html += renderHelpArticles(r.articles);
      html += '</div><div id="q-detail" class="tool-result"></div>';
      show('帮助中心', html);
      $('q-go').onclick = async () => {
        const s = await api('help:search', $('q-search').value);
        $('q-list').innerHTML = s && s.ok ? renderHelpArticles(s.articles) : '<div class="tool-empty">无结果</div>';
      };
      body.querySelectorAll('[data-article]').forEach((b) => b.onclick = async () => {
        const a = await api('help:get', b.dataset.article);
        if (a && a.ok) {
          $('q-detail').innerHTML = `<h3>${esc(a.article.title)}</h3><div style="white-space:pre-wrap;line-height:1.8">${esc(a.article.body)}</div>` +
            (a.article.related && a.article.related.length ? `<div class="tool-group"><h4>相关</h4>${a.article.related.map((x) => `<div><button class="btn-ghost" data-article="${esc(x.id)}">${esc(x.title)}</button></div>`).join('')}</div>` : '');
          $('q-detail').querySelectorAll('[data-article]').forEach((x) => x.onclick = async () => {
            const aa = await api('help:get', x.dataset.article);
            if (aa && aa.ok) $('q-detail').innerHTML = `<h3>${esc(aa.article.title)}</h3><div style="white-space:pre-wrap;line-height:1.8">${esc(aa.article.body)}</div>`;
          });
        }
      });
    },
  };
  function renderHelpArticles(articles) {
    if (!articles || !articles.length) return '<div class="tool-empty">没有匹配的文章</div>';
    let h = '<ul class="tool-list">';
    for (const a of articles) h += `<li><button class="btn-ghost" data-article="${esc(a.id)}">${esc(a.title)}</button> <span class="tool-badge">${esc(a.category)}</span></li>`;
    h += '</ul>';
    return h;
  }

  window.__toolLoaders = Object.assign(window.__toolLoaders || {}, loaders);
})();


(function initToolEntries() {
  const panel = document.getElementById('tool-panel');
  const body = document.getElementById('tool-panel-body');
  if (!panel || !body) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.openToolPanel = async function openToolPanel(key) {
    const loaders = window.__toolLoaders || {};
    const fn = loaders[key];
    if (!fn) { if (window.toast) toast('功能未找到：' + key); return; }
    document.getElementById('tool-panel-title').textContent = '加载中…';
    body.innerHTML = '<div class="tool-empty">加载中…</div>';
    panel.hidden = false;
    try { await fn(); }
    catch (e) { body.innerHTML = `<div class="tool-empty">出错：${esc(e && e.message || e)}</div>`; }
  };
  document.querySelectorAll('[data-tool-open]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      window.openToolPanel(btn.getAttribute('data-tool-open'));
    });
  });
  const helpBtn = document.getElementById('btn-help');
  if (helpBtn) helpBtn.addEventListener('click', () => window.openToolPanel('v15help'));
  const closeBtn = document.getElementById('tool-panel-close');
  if (closeBtn) closeBtn.addEventListener('click', () => { panel.hidden = true; body.innerHTML = ''; });
  panel.addEventListener('click', (e) => { if (e.target === panel) { panel.hidden = true; body.innerHTML = ''; } });
})();


(function initMcToolbox() {
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const body = () => document.getElementById('tool-panel-body');
  const title = () => document.getElementById('tool-panel-title');
  let TOOLS = [];
  let active = '';

  const form = {
    randSeed: () => `<div class="tool-row"><button class="btn" data-act="run">生成种子</button></div>`,
    seedFromText: () => `<div class="tool-row"><label>文字</label><input class="tool-input" data-f="text" placeholder="输入任意文字" /></div><div class="tool-row"><button class="btn" data-act="run">转换</button></div>`,
    coord: () => `<div class="tool-row"><label>换算方式</label><select class="tool-input" data-f="mode"><option value="ow2nether">主世界→地狱</option><option value="nether2ow">地狱→主世界</option><option value="chunk">坐标→区块</option><option value="region">坐标→区域文件</option><option value="dist2d">二维距离</option><option value="dist3d">三维距离</option></select></div><div class="tool-row" data-cond="pair"><label>X / Z</label><input class="tool-input" data-f="x" placeholder="X" /><input class="tool-input" data-f="z" placeholder="Z" /></div><div class="tool-row" data-cond="dist" hidden><label>起点</label><input class="tool-input" data-f="x1" placeholder="X1" /><input class="tool-input" data-f="y1" placeholder="Y1" /><input class="tool-input" data-f="z1" placeholder="Z1" /></div><div class="tool-row" data-cond="dist" hidden><label>终点</label><input class="tool-input" data-f="x2" placeholder="X2" /><input class="tool-input" data-f="y2" placeholder="Y2" /><input class="tool-input" data-f="z2" placeholder="Z2" /></div><div class="tool-row"><button class="btn" data-act="run">计算</button></div>`,
    tick: () => `<div class="tool-row"><label>换算方式</label><select class="tool-input" data-f="mode"><option value="toTicks">时长→Tick</option><option value="toDuration">Tick→时长</option><option value="toClock">Tick→MC时钟</option></select></div><div class="tool-row" data-cond="dur"><label>天/时/分/秒</label><input class="tool-input" data-f="days" placeholder="天" /><input class="tool-input" data-f="hours" placeholder="时" /><input class="tool-input" data-f="minutes" placeholder="分" /><input class="tool-input" data-f="seconds" placeholder="秒" /></div><div class="tool-row" data-cond="ticks" hidden><label>Tick 数</label><input class="tool-input" data-f="ticks" placeholder="如 24000" /></div><div class="tool-row"><button class="btn" data-act="run">计算</button></div>`,
    xp: () => `<div class="tool-row"><label>换算方式</label><select class="tool-input" data-f="mode"><option value="levelToXp">等级→经验</option><option value="xpToLevel">经验→等级</option></select></div><div class="tool-row"><label>数值</label><input class="tool-input" data-f="level" placeholder="等级" /><input class="tool-input" data-f="xp" placeholder="经验" hidden /></div><div class="tool-row"><button class="btn" data-act="run">计算</button></div>`,
    color: () => `<div class="tool-row"><label>换算方式</label><select class="tool-input" data-f="mode"><option value="toSection">& → §</option><option value="toColor">§ → &</option></select></div><div class="tool-row"><label>文本</label><input class="tool-input" data-f="text" placeholder="&c红色 &l粗体" /></div><div class="tool-row"><button class="btn" data-act="run">转换</button></div>`,
    server: () => `<div class="tool-row"><label>地址</label><input class="tool-input" data-f="address" placeholder="mc.example.com:25565" /></div><div class="tool-row"><button class="btn" data-act="run">解析</button></div>`,
    version: () => `<div class="tool-row"><label>版本 A / B</label><input class="tool-input" data-f="a" placeholder="1.20.1" /><input class="tool-input" data-f="b" placeholder="1.20" /></div><div class="tool-row"><button class="btn" data-act="run">比较</button></div>`,
    base64: () => `<div class="tool-row"><label>方式</label><select class="tool-input" data-f="mode"><option value="encode">编码</option><option value="decode">解码</option></select></div><div class="tool-row"><label>文本</label><textarea class="tool-input" data-f="text" rows="3" placeholder="输入文本"></textarea></div><div class="tool-row"><button class="btn" data-act="run">执行</button></div>`,
    hash: () => `<div class="tool-row"><label>算法</label><select class="tool-input" data-f="algo"><option value="sha256">SHA256</option><option value="sha1">SHA1</option><option value="md5">MD5</option></select></div><div class="tool-row"><label>文本</label><textarea class="tool-input" data-f="text" rows="3" placeholder="输入文本"></textarea></div><div class="tool-row"><button class="btn" data-act="run">计算摘要</button></div>`,
    jvm: () => `<div class="tool-row"><label>物理内存(GB)</label><input class="tool-input" data-f="gb" placeholder="16" /></div><div class="tool-row"><button class="btn" data-act="run">生成建议</button></div>`,
    exitcode: () => `<div class="tool-row"><label>退出码</label><input class="tool-input" data-f="code" placeholder="137" /></div><div class="tool-row"><button class="btn" data-act="run">查询</button></div>`,
    uuid: () => `<div class="tool-row"><label>数量(1-100)</label><input class="tool-input" data-f="count" placeholder="1" /></div><div class="tool-row"><button class="btn" data-act="run">生成</button></div>`,
    bytes: () => `<div class="tool-row"><label>方式</label><select class="tool-input" data-f="mode"><option value="parse">容量→字节</option><option value="format">字节→容量</option></select></div><div class="tool-row"><label>输入</label><input class="tool-input" data-f="text" placeholder="1.5 GB" /><input class="tool-input" data-f="bytes" placeholder="1048576" hidden /></div><div class="tool-row"><button class="btn" data-act="run">换算</button></div>`,
    compat: () => `<div class="tool-row"><label>MC 版本 / 加载器</label><input class="tool-input" data-f="v" placeholder="1.20.1" /><select class="tool-input" data-f="loader"><option value="fabric">Fabric</option><option value="forge">Forge</option><option value="neoforge">NeoForge</option><option value="quilt">Quilt</option><option value="legacyfabric">Legacy Fabric</option><option value="liteloader">LiteLoader</option><option value="optifine">OptiFine</option></select></div><div class="tool-row"><button class="btn" data-act="run">查询兼容性</button></div>`,
    server: () => `<div class="tool-row"><label>核心名/文件名</label><input class="tool-input" data-f="core" placeholder="paper-1.20.1.jar" /></div><div class="tool-row"><button class="btn" data-act="run">查询</button></div>`,
    vmeta: () => `<div class="tool-row"><label>MC 版本</label><input class="tool-input" data-f="v" placeholder="1.20.5 或 23w14a" /></div><div class="tool-row"><button class="btn" data-act="run">查询</button></div>`,
    preflight: () => `<div class="tool-row"><label>Java 路径</label><input class="tool-input" data-f="javaPath" placeholder="留空视为未配置" /></div><div class="tool-row"><label>内存(MB) / 版本 / 账户</label><input class="tool-input" data-f="memory" placeholder="4096" /><input class="tool-input" data-f="versionId" placeholder="1.20.1" /><input class="tool-input" data-f="account" placeholder="Steve" /></div><div class="tool-row"><button class="btn" data-act="run">开始体检</button></div>`,
    shortcut: () => `<div class="tool-row"><button class="btn" data-act="run">列出快捷键</button></div>`,
    mirror: () => `<div class="tool-desc">输入测速样本 JSON：[{"name":"A","delay":50,"success":10,"total":10}, ...]</div><div class="tool-row"><label>样本 JSON</label><textarea class="tool-input" data-f="samples" rows="3" placeholder='[{"name":"A","delay":50,"success":10,"total":10}]'></textarea></div><div class="tool-row"><button class="btn" data-act="run">评分排序</button></div>`,
    dlplan: () => `<div class="tool-row"><label>大小(字节) / 速度(B/s) / 并发</label><input class="tool-input" data-f="size" placeholder="1048576" /><input class="tool-input" data-f="speed" placeholder="1048576" /><input class="tool-input" data-f="concurrency" placeholder="4" /></div><div class="tool-row"><button class="btn" data-act="run">估算</button></div>`,
    backoff: () => `<div class="tool-row"><label>第几次重试(从0)</label><input class="tool-input" data-f="attempt" placeholder="0" /></div><div class="tool-row"><button class="btn" data-act="run">计算退避</button></div>`,
    rkind: () => `<div class="tool-row"><label>文件名</label><input class="tool-input" data-f="name" placeholder="sodium.jar" /></div><div class="tool-row"><button class="btn" data-act="run">识别</button></div>`,
    rfilter: () => `<div class="tool-desc">输入资源列表 JSON：[{"name":"a.jar","kind":"mod","mcVersion":"1.20.1","loaders":["fabric"]}, ...]</div><div class="tool-row"><label>列表 JSON / 类型 / 版本 / 加载器</label><textarea class="tool-input" data-f="list" rows="3" placeholder='[{"name":"a.jar","kind":"mod"}]'></textarea></div><div class="tool-row"><input class="tool-input" data-f="kind" placeholder="类型(留空=全部)" /><input class="tool-input" data-f="mcVersion" placeholder="MC版本" /><input class="tool-input" data-f="loader" placeholder="加载器" /></div><div class="tool-row"><button class="btn" data-act="run">筛选</button></div>`,
    psummary: () => `<div class="tool-desc">输入整合包 JSON：{"name":"Pack","mcVersion":"1.20.1","loader":"fabric","files":[{"name":"a.jar"}, ...]}</div><div class="tool-row"><label>整合包 JSON</label><textarea class="tool-input" data-f="pack" rows="3" placeholder='{"name":"Pack","files":[{"name":"a.jar"}]}'></textarea></div><div class="tool-row"><button class="btn" data-act="run">统计</button></div>`,
  };

  const reveal = (key) => {
    const root = body();
    const area = root.querySelector('.mcutil-result');
    if (!area) return;
    const modeSel = root.querySelector('[data-f="mode"]');
    const mode = modeSel ? modeSel.value : '';
    if (key === 'coord') {
      const isDist = mode === 'dist2d' || mode === 'dist3d';
      root.querySelectorAll('[data-cond="pair"]').forEach((el) => { el.hidden = isDist; });
      root.querySelectorAll('[data-cond="dist"]').forEach((el) => { el.hidden = !isDist; });
      const y1 = root.querySelector('[data-f="y1"]');
      const y2 = root.querySelector('[data-f="y2"]');
      if (y1) y1.hidden = mode !== 'dist3d';
      if (y2) y2.hidden = mode !== 'dist3d';
    }
    if (key === 'tick') {
      root.querySelectorAll('[data-cond="dur"]').forEach((el) => { el.hidden = mode !== 'toTicks'; });
      root.querySelectorAll('[data-cond="ticks"]').forEach((el) => { el.hidden = mode === 'toTicks'; });
    }
    if (key === 'xp') {
      const lvl = root.querySelector('[data-f="level"]');
      const xp = root.querySelector('[data-f="xp"]');
      if (lvl) lvl.hidden = mode === 'xpToLevel';
      if (xp) xp.hidden = mode !== 'xpToLevel';
    }
    if (key === 'bytes') {
      const t = root.querySelector('[data-f="text"]');
      const b = root.querySelector('[data-f="bytes"]');
      if (t) t.hidden = mode === 'format';
      if (b) b.hidden = mode !== 'format';
    }
  };

  const collect = (key) => {
    const root = body();
    const args = {};
    root.querySelectorAll('[data-f]').forEach((el) => { args[el.getAttribute('data-f')] = el.value; });
    const jsonFields = { mirror: ['samples'], rfilter: ['list'], psummary: ['pack'] };
    for (const f of (jsonFields[key] || [])) {
      try { args[f] = JSON.parse(args[f] || '[]'); }
      catch (e) { args[f] = null; args.__jsonError = f; }
    }
    return args;
  };

  const showResult = (r) => {
    const area = body().querySelector('.mcutil-result');
    if (!area) return;
    if (!r || !r.ok) { area.innerHTML = `<div class="mcutil-out err">失败：${esc(r && r.error)}</div>`; return; }
    const v = r.result;
    let html = '';
    if (v == null) html = '（空）';
    else if (typeof v === 'string') html = esc(v);
    else if (typeof v === 'number' || typeof v === 'boolean') html = String(v);
    else if (Array.isArray(v)) html = v.map((x) => esc(String(x))).join('\n');
    else html = Object.keys(v).map((k) => `<div class="mcutil-kv"><span>${esc(k)}</span><b>${esc(String(v[k]))}</b></div>`).join('');
    area.innerHTML = `<div class="mcutil-out">${html}</div>`;
  };

  const run = async () => {
    const btn = body().querySelector('[data-act="run"]');
    if (btn) { btn.disabled = true; btn.textContent = '执行中…'; }
    try {
      const args = collect(active);
      if (args.__jsonError) { showResult({ ok: false, error: 'JSON 格式错误：' + args.__jsonError }); return; }
      const r = await api('mcutil:run', active, args);
      showResult(r);
    } catch (e) {
      showResult({ ok: false, error: e.message });
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || '执行'; }
    }
  };

  const renderTool = (key) => {
    active = key;
    const t = TOOLS.find((x) => x.key === key) || { name: key, desc: '' };
    const list = TOOLS.map((x) => `<button class="mcutil-item ${x.key === key ? 'active' : ''}" data-tool="${x.key}"><b>${esc(x.name)}</b><span>${esc(x.desc)}</span></button>`).join('');
    title().textContent = 'MC 工具百宝箱';
    body().innerHTML = `<div class="mcutil-wrap"><div class="mcutil-list">${list}</div><div class="mcutil-main"><div class="mcutil-head"><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p></div><div class="mcutil-form">${(form[key] || (() => ''))()}</div><div class="mcutil-result"><div class="mcutil-out hint">结果会显示在这里</div></div></div></div>`;
    body().querySelectorAll('.mcutil-item').forEach((it) => {
      it.onclick = () => renderTool(it.getAttribute('data-tool'));
    });
    body().querySelectorAll('[data-f="mode"]').forEach((sel) => { sel.onchange = () => reveal(key); });
    const rb = body().querySelector('[data-act="run"]');
    if (rb) { rb.dataset.label = rb.textContent; rb.onclick = run; }
    reveal(key);
  };

  window.__toolLoaders = window.__toolLoaders || {};
  window.__toolLoaders.mcutil = async () => {
    if (!TOOLS.length) {
      const r = await api('mcutil:tools');
      const base = (r && r.tools) || [];
      const boost = (r && r.boostTools) || [];
      const dimName = { game: '游戏支持', exp: '整体体验', dl: '下载逻辑', res: '可下载资源' };
      TOOLS = base.concat(boost.map((t) => ({ ...t, name: `[${dimName[t.dim] || '补强'}] ${t.name}` })));
    }
    renderTool(TOOLS[0] ? TOOLS[0].key : 'randSeed');
  };
})();


(function initWorldEditor() {
  const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const fmt = (b) => { const n = Number(b)||0; return n>=1073741824 ? (n/1073741824).toFixed(2)+' GB' : n>=1048576 ? (n/1048576).toFixed(1)+' MB' : n>=1024 ? (n/1024).toFixed(0)+' KB' : n+' B'; };

  let W = { worlds: [], selected: '', mode: 'block', rules: [], slim: { threshold: 300, protectRadius: 2 }, analysis: null, preview: null, modReport: null, outDir: '', lastResult: '' };
  const body = () => document.getElementById('tool-panel-body');

  let _dlCache = null;
  function ensureDatalist() {
    if (_dlCache) return _dlCache;
    const N = window.NCLNames;
    if (!N || !N.CANDIDATES) return '';
    _dlCache = '<datalist id="ncl-names">' + N.CANDIDATES.map(function (p) {
      return '<option value="' + esc(p[0]) + '"></option>';
    }).join('') + '</datalist>';
    return _dlCache;
  }
  function resolvedHint(text) {
    const N = window.NCLNames;
    if (!N || !text || !text.trim()) return '<span class="we-zh" style="visibility:hidden">&nbsp;</span>';
    const t = text.trim();
    const zh = N.ID2ZH[t] || N.ID2ZH['minecraft:' + t] || (N.ZH2ID[t] ? t : '');
    if (zh) return '<span class="we-zh">→ ' + esc(zh) + '</span>';
    return '<span class="we-zh we-zh-custom">自定义 ID</span>';
  }
  function ruleRow(r, i) {
    const isDel = r.mode === 'delete';
    const fromZh = r.fromZh != null ? r.fromZh : r.from;
    const toZh = r.toZh != null ? r.toZh : r.to;
    return '<div class="we-rule" data-idx="'+i+'">'
      + '<div class="we-ipt"><input class="tool-input we-from" list="ncl-names" autocomplete="off" placeholder="搜中文名，如 泥土" value="'+esc(fromZh||'')+'">'+resolvedHint(fromZh)+'</div>'
      + '<span class="we-arrow">→</span>'
      + '<div class="we-ipt"><input class="tool-input we-to" list="ncl-names" autocomplete="off" placeholder="搜中文名" value="'+esc(toZh||'')+'" '+(isDel?'disabled':'')+'>'+(isDel?'':resolvedHint(toZh))+'</div>'
      + '<select class="tool-select we-mode"><option value="replace"'+(!isDel?' selected':'')+'>替换成</option><option value="delete"'+(isDel?' selected':'')+'>删除</option></select>'
      + '<button class="btn-ghost btn-sm we-del" type="button" title="移除规则">×</button>'
      + '</div>';
  }
  function render() {
    const el = body(); if (!el) return;
    const worldOpts = W.worlds.map((w) => '<option value="'+esc(w.path)+'"'+(w.path===W.selected?' selected':'')+'>'+esc(w.name)+'</option>').join('');
    const tabs = [['block','方块替换'],['item','物品替换'],['slim','存档瘦身'],['mods','模组检测']]
      .map(([k,label]) => '<button class="btn-ghost we-tab'+(W.mode===k?' active':'')+'" data-mode="'+k+'" type="button">'+label+'</button>').join('');
    let cfg = '';
    if (W.mode === 'mods') {
      cfg = '<div class="we-mods">'
        + '<div class="we-hint">只读扫描这个存档，找出<strong>不属于原版（minecraft:）的方块和物品</strong>，'
        + '并尝试从你已安装的模组 jar 语言文件（zh_cn.json）里读出它们的中文名。'
        + '这样你就能在替换前先看清存档里有没有模组内容、都是些什么，避免误伤。</div>'
        + '<div class="we-hint we-hint-safe">本功能<strong>完全只读</strong>：不改存档、不写文件。检测结果仅供查看。</div>'
        + '</div>';
    } else if (W.mode === 'slim') {
      cfg = '<div class="we-slim">'
        + '<div class="we-field"><label>活跃度阈值（秒） <span class="tool-badge">低于此值的区块可清理</span></label>'
        + '<input type="range" class="we-threshold" min="0" max="1200" step="60" value="'+esc(W.slim.threshold)+'"><span class="we-thv">'+esc(W.slim.threshold)+' 秒</span></div>'
        + '<div class="we-field"><label>出生点保护半径（区块）</label><input type="number" class="tool-input we-radius" min="0" max="32" value="'+esc(W.slim.protectRadius)+'"></div>'
        + '<div class="we-hint">清理"路过但从未建设"的低活跃区块；出生点附近、强制加载区、解析失败的区块一律保留。region / entities / poi 三文件同步处理，不会出现有地形没实体的错位。</div>'
        + '</div>';
    } else {
      cfg = ensureDatalist()
        + '<div class="we-rules">' + W.rules.map(ruleRow).join('') + '</div>'
        + '<button class="btn-ghost we-add" type="button">+ 添加规则</button>'
        + '<div class="we-hint">' + (W.mode==='block'
            ? '输入中文名（如「泥土」「钻石矿石」）从列表选择，自动转成游戏 ID；也可直接输入 ID。选「删除」会换成空气。现代版本（1.13+）直接改调色板不改地形；旧版（1.12-）按数字 ID 替换。'
            : '输入中文名（如「钻石剑」「箱子」）从列表选择，自动转成游戏 ID；也可直接输入 ID。支持替换箱子/桶/漏斗等容器、掉落物、玩家背包与末影箱里的物品；选「删除」会把该物品移除。')
        + '</div>';
    }
    let result = '';
    if (W.modReport) {
      const m = W.modReport;
      if (!m.ok) {
        result += '<div class="we-report we-mod"><b>模组检测失败</b>：'+esc(m.error||'未知错误')+'</div>';
      } else if (!m.hasMods) {
        result += '<div class="we-report we-mod we-mod-clean"><b>✓ 纯原版存档</b>：扫描 '+esc(m.scanned.chunks)+' 个区块，未发现任何模组方块/物品，可以放心编辑。'
          + '<div class="we-sub">已扫描 '+esc(m.scanned.blockIds)+' 种方块 ID、'+esc(m.scanned.itemIds)+' 种物品 ID</div></div>';
      } else {
        const row = (it) => {
          const label = it.zh || it.en || '';
          return '<div class="we-mod-row"><span class="we-mod-id">'+esc(it.id)+'</span>'
            + '<span class="we-mod-name">'+esc(label ? '→ '+label : '（未能翻译，显示为原始 ID）')+'</span>'
            + '<span class="we-mod-meta">'+(it.mod?'来自 '+esc(it.mod)+' · ':'')+'出现 '+esc(it.count)+' 次</span></div>';
        };
        const ns = (m.namespaces||[]).map((g)=>esc(g.ns)+'（方块 '+g.blocks+' · 物品 '+g.items+'）').join('、');
        result += '<div class="we-report we-mod we-mod-dirty"><b>⚠ 发现非原版内容</b>：'
          + '扫描 '+esc(m.scanned.chunks)+' 个区块，发现 '+esc(m.modBlocks.length)+' 种模组方块、'+esc(m.modItems.length)+' 种模组物品。'
          + '<div class="we-sub">涉及命名空间：'+(ns||'—')+'</div>'
          + '<div class="we-sub">模组翻译来源：读取 '+esc((m.lang&&m.lang.jars)||0)+' 个模组 jar 的 '+esc((m.lang&&m.lang.entries)||0)+' 条语言项'
          + ((m.lang&&m.lang.mods&&m.lang.mods.length)?'（识别到 '+esc(m.lang.mods.slice(0,6).map((x)=>x.name).join('、'))+'）':'')+'</div>'
          + (m.modBlocks.length ? '<div class="we-mod-sec"><b>模组方块</b>'+m.modBlocks.slice(0,40).map(row).join('')+'</div>' : '')
          + (m.modItems.length ? '<div class="we-mod-sec"><b>模组物品</b>'+m.modItems.slice(0,40).map(row).join('')+'</div>' : '')
          + '<div class="we-mod-tip">提示：上面的模组内容<strong>不会被原版替换规则误改</strong>（替换按 ID 精确匹配）。'
          + '若你确实要替换某个模组物品，可直接在规则里输入它的完整 ID。翻译不出来不影响功能，仅表示模组未提供语言文件。</div>'
          + '</div>';
      }
    }
    if (W.analysis) {
      const nm = window.NCLNames;
      const ab = (W.analysis.topBlocks||[]).slice(0,6).map((b)=>esc((nm&&nm.toZh(b.id))||b.id)+' ×'+b.count).join('　');
      const ai = (W.analysis.topItems||[]).slice(0,6).map((b)=>esc((nm&&nm.toZh(b.id))||b.id)+' ×'+b.count).join('　');
      result += '<div class="we-report"><b>世界概况</b>：'+esc(W.analysis.fileCount)+' 个文件 · '+fmt(W.analysis.totalBytes)+' · '+esc(W.analysis.regionFiles)+' 个区块文件 · '+esc(W.analysis.chunks)+' 个区块'
        + '<div class="we-sub">常见方块：'+(ab||'无')+'</div><div class="we-sub">常见物品：'+(ai||'无')+'</div></div>';
    }
    if (W.preview) {
      result += '<div class="we-report we-preview"><b>瘦身预览</b>：可清理 '+esc(W.preview.deleteCount)+' 个区块，预计释放 '+esc(W.preview.humanFree||fmt(W.preview.freeBytes))
        + '<div class="we-sub">仅统计，不改动任何文件</div></div>';
    }
    if (W.lastResult) {
      result += '<div class="we-report we-done"><b>执行完成</b>：'+esc(W.lastResult)+'</div>';
    }
    el.innerHTML = '<div class="we-root">'
      + '<div class="we-field"><label>选择世界</label><select class="tool-input we-world">'+(worldOpts||'<option>无存档</option>')+'</select></div>'
      + '<div class="we-tabs">'+tabs+'</div>'
      + '<div class="we-cfg">'+cfg+'</div>'
      + '<div class="we-actions">'
      +   '<button class="btn btn-primary we-analyze" type="button">分析世界</button>'
      +   (W.mode==='slim'?'<button class="btn-ghost we-preview-btn" type="button">预览可清理</button>':'')
      +   (W.mode==='mods'?'<button class="btn btn-primary we-detect" type="button">检测非原版内容</button>':'<button class="btn we-run" type="button">选择输出目录并执行</button>')
      + '</div>'
      + result
      + '<div class="we-safety"><b>安全说明</b>：'+(W.mode==='mods'
          ? '模组检测为<strong>纯只读</strong>操作，不修改、不写入任何文件，原存档一个字节都不会动。'
          : '所有修改都在<strong>新目录的副本</strong>上进行，原存档一个字节都不会动。执行后可在输出目录得到「世界名-edited」，确认无误再自行替换。')+'</div>'
      + '</div>';

    el.querySelector('.we-world').addEventListener('change', (e)=>{ W.selected=e.target.value; W.analysis=null; W.preview=null; W.modReport=null; render(); });
    el.querySelectorAll('.we-tab').forEach((b)=>b.addEventListener('click',()=>{ W.mode=b.dataset.mode; W.preview=null; W.modReport=null; render(); }));
    if (W.mode==='slim') {
      el.querySelector('.we-threshold').addEventListener('input',(e)=>{ W.slim.threshold=Number(e.target.value); el.querySelector('.we-thv').textContent=W.slim.threshold+' 秒'; });
      el.querySelector('.we-radius').addEventListener('change',(e)=>{ W.slim.protectRadius=Number(e.target.value)||0; });
    } else if (W.mode!=='mods') {
      el.querySelectorAll('.we-rule').forEach((row, i)=>{
        row.querySelector('.we-from').addEventListener('input',(e)=>{
          W.rules[i].fromZh=e.target.value;
          W.rules[i].from=(window.NCLNames&&window.NCLNames.toId(e.target.value))||e.target.value;
          const h=row.querySelector('.we-from').parentElement.querySelector('.we-zh');
          if(h){const nz=window.NCLNames; const zh=nz&&(nz.ID2ZH[W.rules[i].from]||nz.ID2ZH['minecraft:'+W.rules[i].from]); h.textContent=zh?('→ '+zh):'自定义 ID'; h.className='we-zh'+(zh?'':' we-zh-custom'); h.style.visibility='visible';}
        });
        row.querySelector('.we-to').addEventListener('input',(e)=>{
          W.rules[i].toZh=e.target.value;
          W.rules[i].to=(window.NCLNames&&window.NCLNames.toId(e.target.value))||e.target.value;
          const h=row.querySelector('.we-to').parentElement.querySelector('.we-zh');
          if(h){const nz=window.NCLNames; const zh=nz&&(nz.ID2ZH[W.rules[i].to]||nz.ID2ZH['minecraft:'+W.rules[i].to]); h.textContent=zh?('→ '+zh):'自定义 ID'; h.className='we-zh'+(zh?'':' we-zh-custom'); h.style.visibility='visible';}
        });
        row.querySelector('.we-mode').addEventListener('change',(e)=>{ W.rules[i].mode=e.target.value; render(); });
        row.querySelector('.we-del').addEventListener('click',()=>{ W.rules.splice(i,1); render(); });
      });
      el.querySelector('.we-add').addEventListener('click',()=>{ W.rules.push({from:'',to:'',fromZh:'',toZh:'',mode:'replace'}); render(); });
    }
    if (W.mode === 'mods') {
      el.querySelector('.we-analyze').addEventListener('click', detectMods);
      const db = el.querySelector('.we-detect'); if (db) db.addEventListener('click', detectMods);
    } else {
      el.querySelector('.we-analyze').addEventListener('click', analyze);
    }
    const pb = el.querySelector('.we-preview-btn'); if (pb) pb.addEventListener('click', previewSlim);
    const rb = el.querySelector('.we-run'); if (rb) rb.addEventListener('click', run);
  }

  function needWorld() {
    if (!W.selected) { if (window.toast) toast('请先选择世界'); return false; }
    return true;
  }
  function ops() {
    if (W.mode==='slim') return [{ type:'slim', threshold:W.slim.threshold, protectRadius:W.slim.protectRadius }];
    const valid = W.rules.filter((r)=>r.from && r.from.trim());
    if (!valid.length) { if (window.toast) toast('请至少添加一条规则'); return null; }
    return [{ type: W.mode, rules: valid.map((r)=>({ from:r.from.trim(), to:(r.to||'').trim(), mode:r.mode })) }];
  }
  async function analyze() {
    if (!needWorld()) return;
    const btn = body().querySelector('.we-analyze'); btn.disabled=true; btn.textContent='分析中…';
    try {
      const r = await api('world:analyze', { worldDir: W.selected });
      if (!r || !r.ok) { if (window.toast) toast('分析失败：'+((r&&r.error)||'未知错误')); }
      else { W.analysis=r; render(); }
    } catch(e) { if (window.toast) toast('分析出错：'+e.message); }
  }
  async function previewSlim() {
    if (!needWorld()) return;
    const btn = body().querySelector('.we-preview-btn'); btn.disabled=true; btn.textContent='预览中…';
    try {
      const r = await api('world:previewSlim', { worldDir: W.selected, threshold:W.slim.threshold, protectRadius:W.slim.protectRadius });
      if (!r || !r.ok) { if (window.toast) toast('预览失败：'+((r&&r.error)||'未知错误')); }
      else { W.preview=r; render(); }
    } catch(e) { if (window.toast) toast('预览出错：'+e.message); }
  }
  async function detectMods() {
    if (!needWorld()) return;
    const btn = body().querySelector('.we-detect') || body().querySelector('.we-analyze');
    if (btn) { btn.disabled=true; btn.textContent='检测中…（大世界需要几秒）'; }
    try {
      const r = await api('world:detectMods', { worldDir: W.selected });
      if (!r || !r.ok) { if (window.toast) toast('检测失败：'+((r&&r.error)||'未知错误')); W.modReport={ok:false,error:(r&&r.error)||'未知错误'}; render(); }
      else { W.modReport=r; render(); }
    } catch(e) { if (window.toast) toast('检测出错：'+e.message); }
  }
  async function run() {
    if (!needWorld()) return;
    const o = ops(); if (!o) return;
    if (window.toast) toast('请选择输出目录（将在其中创建编辑后的副本）');
    try {
      const pick = await api('world:pickOutput');
      if (!pick || !pick.ok || !pick.path) return;
      W.outDir = pick.path;
      const btn = body().querySelector('.we-run'); btn.disabled=true; btn.textContent='处理中…（大世界可能需要几分钟）';
      const r = await api('world:apply', { worldDir: W.selected, outDir: W.outDir, ops: o });
      if (!r || !r.ok) { if (window.toast) toast('执行失败：'+((r&&r.error)||'未知错误')); render(); return; }
      let msg = '完成：已在 '+r.outDir+' 生成副本（复制 '+r.copiedFiles+' 个文件）';
      for (const st of r.steps) {
        if (st.type==='slim') msg += '；清理 '+st.deletedChunks+' 个区块';
        else msg += '；替换方块 '+st.blockMatched+' 处、物品 '+st.itemMatched+' 处';
      }
      if (r.errors && r.errors.length) msg += '（'+r.errors.length+' 项警告，详见控制台）';
      if (window.toast) toast(msg);
      body().insertAdjacentHTML('beforeend', '<div class="we-report we-done"><b>执行完成</b>：'+esc(msg)+'</div>');
      if (r.errors && r.errors.length) console.warn('[存档编辑] 警告', r.errors);
      W.lastResult = msg;
      render();
    } catch(e) { if (window.toast) toast('执行出错：'+e.message); render(); }
  }

  const loaders = window.__toolLoaders || (window.__toolLoaders = {});
  loaders.wedit = async function () {
    document.getElementById('tool-panel-title').textContent = '存档编辑（方块 / 物品 / 瘦身）';
    W = { worlds: [], selected: '', mode: 'block', rules: [{from:'',to:'',fromZh:'',toZh:'',mode:'replace'}], slim:{threshold:300,protectRadius:2}, analysis:null, preview:null, modReport:null, outDir:'', lastResult:'' };
    body().innerHTML = '<div class="tool-empty">正在读取存档列表…</div>';
    try {
      const r = await api('saves:list', {});
      W.worlds = (r && r.worlds) || [];
      if (W.worlds.length) W.selected = W.worlds[0].path;
      render();
    } catch(e) { body().innerHTML = '<div class="tool-empty">读取存档失败：'+esc(e.message)+'</div>'; }
  };
})();

(function () {
  const $ = (id) => document.getElementById(id);
  const escM = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const APIM = window.cube ? (ch, ...a) => window.cube.invoke(ch, ...a) : api;
  let timer = null;
  let busy = false;
  function sparkline(el, values, color) {
    if (!el || !values || !values.length) { if (el) el.innerHTML = ''; return; }
    const w = 200, h = 26;
    const max = Math.max.apply(null, values.concat([1]));
    const min = Math.min.apply(null, values.concat([0]));
    const span = Math.max(1, max - min);
    const pts = values.map((v, i) => {
      const x = values.length === 1 ? 0 : (i / (values.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    el.innerHTML = '<polyline fill="none" stroke="' + color + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" points="' + pts + '" />';
  }

  function chart(el, values, color) {
    if (!el) return;
    const w = 600, h = 150, pad = 8;
    if (!values || !values.length) { el.innerHTML = '<text x="300" y="80" text-anchor="middle" fill="#9ca3af" font-size="12">等待采样数据…</text>'; return; }
    const max = Math.max.apply(null, values.concat([1])) * 1.15;
    const pts = values.map((v, i) => {
      const x = pad + (values.length === 1 ? 0 : (i / (values.length - 1)) * (w - pad * 2));
      const y = h - pad - (v / max) * (h - pad * 2);
      return x.toFixed(1) + ',' + y.toFixed(1);
    });
    const line = pts.join(' ');
    const area = pad + ',' + (h - pad) + ' ' + line + ' ' + (w - pad) + ',' + (h - pad);
    el.innerHTML =
      '<defs><linearGradient id="monGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + color + '" stop-opacity=".28"/><stop offset="100%" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon points="' + area + '" fill="url(#monGrad)" />' +
      '<polyline fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" points="' + line + '" />';
  }

  function setMeter(idV, idBar, val, unit, max) {
    const v = $(idV), bar = $(idBar);
    if (typeof val === 'number' && isFinite(val)) {
      v.innerHTML = escM(Math.round(val * 10) / 10) + '<small>' + unit + '</small>';
      bar.style.width = Math.max(0, Math.min(100, (val / max) * 100)) + '%';
    } else {
      v.innerHTML = '—<small>' + unit + '</small>';
      bar.style.width = '0%';
      bar.classList.add('none');
    }
  }

  function renderProcs(snap) {
    const box = $('mon-procs');
    $('mon-count').textContent = snap.game && snap.game.processCount ? '(' + snap.game.processCount + ')' : '';
    const list = (snap.game && snap.game.processes) || [];
    if (!list.length) {
      box.innerHTML = '<div class="monitor-empty">当前没有检测到运行中的游戏进程。<br/>启动游戏后，这里会按进程显示 CPU / 内存 / GPU 占用。</div>';
      return;
    }
    let html = '<table class="proc-table"><thead><tr><th>进程</th><th>PID</th><th>CPU</th><th>内存</th><th>GPU</th><th></th></tr></thead><tbody>';
    for (const p of list) {
      const cpu = typeof p.cpu === 'number' ? p.cpu.toFixed(1) + '%' : '—';
      const gpu = typeof p.gpu === 'number' ? p.gpu.toFixed(0) + '%' : '—';
      html += '<tr>' +
        '<td><div class="proc-name">' + escM(p.name) + (p.isTracked ? '<span class="proc-tag">当前</span>' : '') + '</div></td>' +
        '<td>' + escM(p.pid) + '</td>' +
        '<td>' + cpu + '<div class="proc-mini"><i style="width:' + Math.min(100, p.cpu || 0) + '%"></i></div></td>' +
        '<td>' + escM(Math.round(p.memMB)) + ' MB</td>' +
        '<td>' + gpu + '</td>' +
        '<td><button class="proc-kill" data-pid="' + escM(p.pid) + '" title="强制结束该游戏进程">强停</button></td>' +
        '</tr>';
    }
    html += '</tbody></table>';
    box.innerHTML = html;
    box.querySelectorAll('.proc-kill').forEach((b) => {
      b.onclick = async () => {
        const pid = b.getAttribute('data-pid');
        if (!window.confirm('强制结束进程 PID ' + pid + '？未保存的游戏进度会丢失。')) return;
        try {
          const r = await APIM('monitor:kill', Number(pid));
          if (window.toast) toast(r && r.ok ? '已结束进程 ' + pid : '结束失败：' + ((r && r.reason) || '未知错误'));
          refreshM();
        } catch (e) { if (window.toast) toast('结束失败：' + e.message); }
      };
    });
  }

  async function refreshM() {
    if (busy) return;
    busy = true;
    try {
      const snap = await APIM('monitor:snapshot');
      const badge = $('mon-status');
      if (!snap || !snap.ok) {
        badge.textContent = '读取失败 · ' + ((snap && snap.error) || '监测服务不可用');
        badge.classList.add('off');
        $('mon-procs').innerHTML = '<div class="monitor-empty">监测服务暂时不可用，请稍后重试。</div>';
        return;
      }
      badge.textContent = '监测中 · ' + new Date().toLocaleTimeString('zh-CN', { hour12: false });
      badge.classList.remove('off');
      const g = snap.global || {};
      setMeter('mon-cpu-v', 'mon-cpu-bar', g.cpu && g.cpu.percent, '%', 100);
      setMeter('mon-gpu-v', 'mon-gpu-bar', g.gpu && g.gpu.percent, '%', 100);
      setMeter('mon-mem-v', 'mon-mem-bar', g.memory && g.memory.percent, '%', 100);
      const gameMB = snap.game && snap.game.totalMemMB;
      setMeter('mon-game-v', 'mon-game-bar', gameMB, 'MB', g.memory && g.memory.totalMB ? g.memory.totalMB : 8192);
      sparkline($('mon-cpu-spark'), snap.history && snap.history.cpu, '#3b82f6');
      sparkline($('mon-gpu-spark'), snap.history && snap.history.gpu, '#8b5cf6');
      sparkline($('mon-mem-spark'), snap.history && snap.history.mem, '#16a34a');
      sparkline($('mon-game-spark'), snap.history && snap.history.gameMem, '#ec4899');
      chart($('mon-chart'), snap.history && snap.history.gameMem, '#ec4899');
      renderProcs(snap);
      $('mon-note').textContent = 'CPU 核心 ' + ((g.cpu && g.cpu.cores) || '—') + ' · 内存 ' + ((g.memory && g.memory.usedMB) || '—') + '/' + ((g.memory && g.memory.totalMB) || '—') + ' MB · GPU 来源：' + (((g.gpu && g.gpu.source) === 'nvidia-smi') ? 'nvidia-smi' : '不可用（显示 —）');
    } catch (e) {
      const badge = $('mon-status');
      badge.textContent = '读取失败';
      badge.classList.add('off');
    } finally { busy = false; }
  }

  const ctrl = {
    start() {
      if (timer) return;
      refreshM();
      timer = setInterval(refreshM, 2000);
    },
    stop() {
      if (timer) { clearInterval(timer); timer = null; }
      const badge = $('mon-status');
      if (badge) { badge.textContent = '已暂停'; badge.classList.add('off'); }
    },
  };
  window.NCLMonitor = ctrl;
  const rb = $('mon-refresh');
  if (rb) rb.onclick = () => refreshM();
  const ob = $('mon-overlay');
  if (ob) {
    APIM('overlay:status').then((r) => {
      ob.textContent = r && r.visible ? '关闭浮窗' : '性能浮窗';
      ob.classList.toggle('active', !!(r && r.visible));
    }).catch(() => {});
    ob.onclick = async () => {
      try {
        const r = await APIM('overlay:toggle');
        ob.textContent = r && r.visible ? '关闭浮窗' : '性能浮窗';
        ob.classList.toggle('active', !!(r && r.visible));
      } catch (e) { toast && toast('浮窗切换失败：' + e.message); }
    };
  }
})();

if (window.NCLExtraWire) window.NCLExtraWire.init(api, toast);
