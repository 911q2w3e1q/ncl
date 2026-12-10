
function pathKey(p) {
  return String(p || '').trim().replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
}

function normalizeEntry(input) {
  const o = input && typeof input === 'object' ? input : {};
  const dir = String(o.dir || o.path || '').trim();
  if (!dir) return null;
  return {
    id: String(o.id || ('root-' + pathKey(dir).replace(/[^a-z0-9]+/g, '-').slice(0, 32))),
    dir,
    alias: String(o.alias || '').slice(0, 40),
    kind: o.kind === 'external' ? 'external' : 'instance',
    addedAt: Number(o.addedAt) || Date.now(),
    lastUsedAt: Number(o.lastUsedAt) || 0,
  };
}

function dedupe(entries) {
  const map = new Map();
  for (const raw of Array.isArray(entries) ? entries : []) {
    const e = normalizeEntry(raw);
    if (!e) continue;
    const k = pathKey(e.dir);
    const prev = map.get(k);
    if (!prev || (e.lastUsedAt || 0) >= (prev.lastUsedAt || 0)) map.set(k, e);
  }
  return Array.from(map.values());
}

function upsert(entries, dir, alias, kind) {
  const list = dedupe(entries);
  const e = normalizeEntry({ dir, alias, kind, addedAt: Date.now() });
  if (!e) return { list, changed: false, error: '目录不能为空' };
  const k = pathKey(e.dir);
  const idx = list.findIndex((x) => pathKey(x.dir) === k);
  if (idx >= 0) {
    const old = list[idx];
    const merged = { ...old, alias: e.alias || old.alias, lastUsedAt: Date.now() };
    list[idx] = merged;
    return { list, changed: true, exists: true, entry: merged };
  }
  list.push(e);
  return { list, changed: true, exists: false, entry: e };
}

function remove(entries, id) {
  const list = dedupe(entries);
  const next = list.filter((x) => x.id !== id);
  return { list: next, changed: next.length !== list.length };
}

function touch(entries, id) {
  const now = Date.now();
  const list = (Array.isArray(entries) ? entries : []).map((x) =>
    x && x.id === id ? { ...x, lastUsedAt: now } : x
  );
  return dedupe(list);
}

function sortRecent(entries) {
  return dedupe(entries).sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
}

function describe(entry, deps) {
  const e = normalizeEntry(entry);
  if (!e) return null;
  const readdir = deps && typeof deps.readdir === 'function' ? deps.readdir : () => [];
  const exists = deps && typeof deps.exists === 'function' ? deps.exists : () => true;
  let versions = 0;
  let mods = 0;
  try {
    if (exists(e.dir)) {
      try {
        versions = readdir(require('path').join(e.dir, 'versions')).filter((n) => /\.json$/.test(n)).length;
      } catch (_) { versions = 0; }
      try {
        mods = readdir(require('path').join(e.dir, 'mods')).filter((n) => /\.jar$/i.test(n)).length;
      } catch (_) { mods = 0; }
    }
  } catch (_) {  }
  return { ...e, exists: exists(e.dir), versions, mods };
}

module.exports = {
  pathKey,
  normalizeEntry,
  dedupe,
  upsert,
  remove,
  touch,
  sortRecent,
  describe,
};
