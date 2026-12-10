'use strict';

const MC_RE = /^\d+\.\d+(\.\d+)?$/;

function normLoader(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/[\s_-]/g, '');
}

const LOADER_ALIAS = {
  neoforge: 'neoforge', neo: 'neoforge', 'neoforge': 'neoforge',
  fabric: 'fabric', forge: 'forge', quilt: 'quilt',
  fabricloader: 'fabric', forgeex: 'forge',
};
function canonLoader(s) {
  const n = normLoader(s);
  return LOADER_ALIAS[n] || n;
}

function realMcVersions(file) {
  const gvs = Array.isArray(file && file.gameVersions) ? file.gameVersions : [];
  return gvs.map(String).filter((v) => MC_RE.test(v));
}

function matchVersion(file, mcVersion, loader) {
  const mcWanted = String(mcVersion == null ? '' : mcVersion).trim();
  const ldWanted = canonLoader(loader);

  const gvs = Array.isArray(file && file.gameVersions) ? file.gameVersions.map(String) : [];
  const loaders = Array.isArray(file && file.loaders) ? file.loaders : [];

  if (mcWanted) {
    const reals = realMcVersions(file);
    const hitMc = reals.includes(mcWanted) || gvs.includes(mcWanted);
    if (!hitMc) return { ok: false, reason: `MC 版本不符（需要 ${mcWanted}）` };
  }

  if (ldWanted) {
    let hit = false;
    for (const l of loaders) {
      if (canonLoader(l) === ldWanted) { hit = true; break; }
    }
    if (!hit) {
      for (const g of gvs) {
        if (canonLoader(g) === ldWanted) { hit = true; break; }
      }
    }
    if (!hit) {
      let declared = null;
      for (const l of [...loaders, ...gvs]) {
        const c = canonLoader(l);
        if (['fabric', 'forge', 'neoforge', 'quilt'].includes(c)) { declared = c; break; }
      }
      return {
        ok: false,
        reason: declared
          ? `加载器不符（这是 ${declared} 版，你要的是 ${ldWanted}）`
          : `未识别到 ${ldWanted} 加载器标记`,
      };
    }
  }

  return { ok: true, reason: '' };
}

function filterDetail(detail, mcVersion, loader, opts = {}) {
  if (!detail || typeof detail !== 'object') return detail;
  const all = Array.isArray(detail.versions) ? detail.versions : [];
  const mcWanted = String(mcVersion == null ? '' : mcVersion).trim();
  const ldWanted = canonLoader(loader);
  const filtered = all.filter((v) => matchVersion(v, mcVersion, loader).ok);

  const asc = [...filtered].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const latest = asc[asc.length - 1] || null;
  const oldest = asc[0] || null;

  return {
    ...detail,
    versions: filtered,
    allVersions: opts.keepAll === false ? undefined : all,
    latest,
    oldest,
    _filtered: {
      mcVersion: mcWanted,
      loader: ldWanted,
      total: all.length,
      matched: filtered.length,
      dropped: all.length - filtered.length,
      active: !!(mcWanted || ldWanted),
    },
  };
}

module.exports = { MC_RE, normLoader, canonLoader, realMcVersions, matchVersion, filterDetail };
