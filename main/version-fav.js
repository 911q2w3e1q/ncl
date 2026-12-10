
function isSnapshot(v) {
  const id = String((v && (v.id || v.mc || v.version)) || '').toLowerCase();
  return /snapshot|\d{2}w\d{2}[a-z]?|pre\d|rc\d/.test(id) || (v && v.type === 'snapshot');
}

function loaderOf(v) {
  if (!v) return null;
  if (v.loader) return String(v.loader).toLowerCase();
  const id = String(v.id || '').toLowerCase();
  for (const k of ['fabric', 'forge', 'neoforge', 'quilt', 'liteloader', 'optifine']) {
    if (id.includes(k)) return k;
  }
  return null;
}

function mcOf(v) {
  if (!v) return '';
  if (v.mc) return String(v.mc);
  const id = String(v.id || '');
  const all = id.match(/\d+\.\d+(?:\.\d+)?/g);
  if (!all || !all.length) return '';
  return all[all.length - 1];
}

function classify(list) {
  const groups = { favorite: [], release: [], snapshot: [], loader: [], other: [] };
  const favs = new Set();
  for (const v of Array.isArray(list) ? list : []) {
    if (v && v.favorite) favs.add(v.id || v.mc || v.version);
  }
  for (const v of Array.isArray(list) ? list : []) {
    if (!v) continue;
    const id = v.id || v.mc || v.version;
    if (favs.has(id)) { groups.favorite.push(v); continue; }
    if (loaderOf(v)) { groups.loader.push(v); continue; }
    if (isSnapshot(v)) { groups.snapshot.push(v); continue; }
    if (v.type === 'release' || /^\d+\.\d+/.test(String(id))) { groups.release.push(v); continue; }
    groups.other.push(v);
  }
  return groups;
}

function toggle(list, id) {
  let changed = false;
  let favorite = false;
  const next = (Array.isArray(list) ? list : []).map((v) => {
    if (!v || (v.id || v.mc || v.version) !== id) return v;
    changed = true;
    favorite = !v.favorite;
    return { ...v, favorite };
  });
  const count = next.filter((v) => v && v.favorite).length;
  return { list: next, changed, favorite, count };
}

function search(list, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return Array.isArray(list) ? list.slice() : [];
  return (Array.isArray(list) ? list : []).filter((v) => {
    const hay = [v && v.id, v && v.mc, loaderOf(v), v && v.type].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

function groupByMc(list) {
  const map = new Map();
  for (const v of Array.isArray(list) ? list : []) {
    const mc = mcOf(v) || '其他';
    if (!map.has(mc)) map.set(mc, []);
    map.get(mc).push(v);
  }
  const cmp = (a, b) => {
    const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      const d = (pb[i] || 0) - (pa[i] || 0);
      if (d) return d;
    }
    return 0;
  };
  return Array.from(map.entries())
    .sort((a, b) => (a[0] === '其他' ? 1 : b[0] === '其他' ? -1 : cmp(a[0], b[0])))
    .map(([mc, versions]) => ({ mc, versions }));
}

module.exports = {
  isSnapshot,
  loaderOf,
  mcOf,
  classify,
  toggle,
  search,
  groupByMc,
};
