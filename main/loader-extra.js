
function requiredJava(mcVersion) {
  const s = String(mcVersion || '');
  const v = s.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!v) return 8;
  const major = Number(v[1]);
  const minor = Number(v[2]);
  const patch = Number(v[3] || 0);
  if (major > 1) return 21;
  if (minor >= 21) return 21;
  if (minor === 20 && patch >= 5) return 21;
  if (minor >= 18) return 17;
  if (minor >= 13) return 17;
  return 8;
}

const LOADERS = {
  fabric: { label: 'Fabric', min: '1.14', max: null, installable: true, note: '轻量、更新快，推荐大多数玩家' },
  forge: { label: 'Forge', min: '1.7', max: null, installable: true, note: '生态最大，大型整合包首选' },
  neoforge: { label: 'NeoForge', min: '1.20.2', max: null, installable: true, note: 'Forge 社区分支，1.20.2+ 可用' },
  quilt: { label: 'Quilt', min: '1.14', max: null, installable: true, note: 'Fabric 分支，兼容大部分 Fabric 模组' },
  optifine: { label: 'OptiFine', min: '1.7', max: '1.21', installable: true, note: '画质与帧数优化；自动下载并放入 mods 目录' },
  liteloader: { label: 'LiteLoader', min: '1.7', max: '1.12.2', installable: true, note: '老版本轻量加载器；1.8.9~1.12.2 的可用版本支持一键安装' },
  cleanroom: { label: 'Cleanroom', min: '1.12.2', max: '1.12.2', installable: true, note: 'Forge 1.12.2 分支；NCL 可一键安装' },
  legacyfabric: { label: 'Legacy Fabric', min: '1.6', max: '1.13', installable: true, note: '老版本 Fabric；NCL 可一键安装' },
};

function le(a, b) {
  if (!b) return true;
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x < y) return true;
    if (x > y) return false;
  }
  return true;
}
function ge(a, b) {
  if (!b) return true;
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return true;
}

function check(mcVersion, loader) {
  const key = String(loader || '').toLowerCase().replace(/[^a-z]/g, '');
  const l = LOADERS[key];
  if (!l) return { ok: false, supported: false, reason: `未知加载器：${loader}` };
  const mc = String(mcVersion || '');
  const inRange = ge(mc, l.min) && le(mc, l.max);
  const java = requiredJava(mc);
  if (!inRange) {
    return { ok: false, supported: false, loader: l.label, java, reason: `${l.label} 不支持 MC ${mc}（范围 ${l.min}${l.max ? ' ~ ' + l.max : ' +'}）` };
  }
  return {
    ok: true,
    supported: true,
    loader: l.label,
    key,
    java,
    installable: l.installable,
    note: l.note,
    reason: l.installable ? `${l.label} 可用于 ${mc}，NCL 可一键安装` : `${l.label} 可用于 ${mc}，但 NCL 暂不提供一键安装，需手动放入版本目录`,
  };
}

function available(mcVersion) {
  const out = [];
  for (const key of Object.keys(LOADERS)) {
    const r = check(mcVersion, key);
    if (r.supported) out.push({ key, label: r.loader, installable: r.installable, note: r.note });
  }
  return out;
}

module.exports = { LOADERS, requiredJava, check, available, le, ge };
