'use strict';



function parseFabric(json) {
  const out = { id: '', name: '', version: '', mc: [], depends: [], breaks: [], recommends: [] };
  try {
    const o = typeof json === 'string' ? JSON.parse(json) : json;
    out.id = String(o.id || '').toLowerCase();
    out.name = String(o.name || o.id || '');
    out.version = String(o.version || '');
    const env = o.environment || {};
    if (env.client != null) out.side = env.client ? 'client' : 'server';
    const deps = o.depends || {};
    for (const k of Object.keys(deps)) {
      out.depends.push({ id: k.toLowerCase(), range: String(deps[k]), mandatory: true });
    }
    const rec = o.recommends || {};
    for (const k of Object.keys(rec)) {
      out.recommends.push({ id: k.toLowerCase(), range: String(rec[k]) });
    }
    const breaks = o.breaks || {};
    for (const k of Object.keys(breaks)) {
      out.breaks.push({ id: k.toLowerCase(), range: String(breaks[k]) });
    }
  } catch (_) {}
  return out;
}

function tomlValue(s) {
  if (s == null) return '';
  let v = String(s).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
  }
  return v;
}

function parseToml(text) {
  const out = { id: '', name: '', version: '', mc: [], depends: [], breaks: [] };
  const lines = String(text || '').split(/\r?\n/);
  let section = '';
  let cur = null;
  const flush = () => { if (cur && cur.modId) out.depends.push(cur); cur = null; };
  for (const raw of lines) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    if (line.startsWith('[[dependencies.')) {
      flush();
      section = 'dep';
      cur = { modId: '', versionRange: '', mandatory: true, ordering: 'NONE', side: 'BOTH' };
      continue;
    }
    if (line.startsWith('[[conflicts.')) {
      flush(); section = 'conflict'; cur = { modId: '', versionRange: '' }; continue;
    }
    if (line.startsWith('[')) { flush(); section = ''; cur = null; continue; }
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const k = line.slice(0, eq).trim().toLowerCase();
    const v = tomlValue(line.slice(eq + 1));
    if (section === 'dep' && cur) {
      if (k === 'modid') cur.modId = v.toLowerCase();
      else if (k === 'versionrange') cur.versionRange = v;
      else if (k === 'mandatory') cur.mandatory = v === 'true';
      else if (k === 'ordering') cur.ordering = v;
      else if (k === 'side') cur.side = v;
    } else if (section === 'conflict' && cur) {
      if (k === 'modid') cur.modId = v.toLowerCase();
      else if (k === 'versionrange') cur.versionRange = v;
    } else {
      if (k === 'modid') out.id = v.toLowerCase();
      else if (k === 'displayname' || k === 'name') out.name = v;
      else if (k === 'version') out.version = v;
      else if (k === 'minecraftversion' || k === 'mcversion') out.mc.push(v);
    }
  }
  flush();
  out.breaks = (out.breaks || []).concat([]);
  return out;
}

function minVersion(range) {
  const m = String(range || '').match(/(\d+(?:\.\d+){0,3})/);
  return m ? m[1] : '';
}

function cmpVersion(a, b) {
  const pa = String(a || '0').split(/[.\-+]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '0').split(/[.\-+]/).map((x) => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function numParts(v) {
  const s = String(v == null ? '0' : v).trim();
  const m = s.match(/(\d+(?:\.\d+)*)/);
  if (!m) return [0];
  return m[1].split('.').map((x) => parseInt(x, 10) || 0);
}

function padParts(a, b) {
  const n = Math.max(a.length, b.length);
  const x = a.slice(), y = b.slice();
  while (x.length < n) x.push(0);
  while (y.length < n) y.push(0);
  return [x, y];
}

function cmpParts(a, b) {
  const [x, y] = padParts(numParts(a), numParts(b));
  for (let i = 0; i < x.length; i++) {
    if (x[i] > y[i]) return 1;
    if (x[i] < y[i]) return -1;
  }
  return 0;
}

function bump(parts, idx) {
  const p = parts.slice();
  while (p.length <= idx) p.push(0);
  p[idx] += 1;
  for (let i = idx + 1; i < p.length; i++) p[i] = 0;
  return p.join('.');
}

function hasWildcard(tok) {
  return /(^|[.\-])\*[xX]?$/.test(tok)
    || /(^|[.\-])[xX](\.|$)/.test(tok)
    || /^[xX](\.|$)/.test(tok);
}

function wildcardMatch(version, tok) {
  const vp = numParts(version);
  const tp = String(tok).replace(/[xX]/g, '*').split(/[.\-*]/).filter((x) => x !== '');
  const tn = tp.map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < tn.length; i++) {
    if (vp[i] === undefined || vp[i] !== tn[i]) return false;
  }
  return true;
}

function matchOne(version, tok) {
  tok = String(tok || '').trim();
  if (!tok || tok === '*' || tok === '*.*' || tok === 'x' || /^[xX]$/.test(tok)) return true;
  if (hasWildcard(tok)) return wildcardMatch(version, tok);

  const mr = /^([\[(])\s*([^,]*)\s*,\s*([^)\]]*)\s*([\])])$/.exec(tok);
  if (mr) {
    const loInclusive = mr[1] === '[';
    const hiInclusive = mr[4] === ']';
    const lo = mr[2].trim(), hi = mr[3].trim();
    if (lo) {
      const c = cmpParts(version, lo);
      if (c < 0 || (c === 0 && !loInclusive)) return false;
    }
    if (hi) {
      const c = cmpParts(version, hi);
      if (c > 0 || (c === 0 && !hiInclusive)) return false;
    }
    return true;
  }

  const op = /^(>=|<=|>|<|~|\^|=)?\s*(.+)$/.exec(tok);
  const kind = op && op[1] ? op[1] : '>=';
  const target = op ? op[2].trim() : tok;
  const c = cmpParts(version, target);
  if (kind === '>=') return c >= 0;
  if (kind === '<=') return c <= 0;
  if (kind === '>') return c > 0;
  if (kind === '<') return c < 0;
  if (kind === '=') return c === 0;
  if (kind === '~') {
    if (c < 0) return false;
    const p = numParts(target);
    const upper = p.length >= 2 ? bump(p, 1) : bump(p, 0);
    return cmpParts(version, upper) < 0;
  }
  if (kind === '^') {
    if (c < 0) return false;
    const p = numParts(target);
    const major = p[0] || 0;
    const idx = major > 0 ? 0 : (p[1] || 0) > 0 ? 1 : 2;
    return cmpParts(version, bump(p, idx)) < 0;
  }
  return c >= 0;
}

function satisfiesRange(version, range) {
  const v = String(version == null ? '' : version).trim();
  const r = String(range == null ? '' : range).trim();
  if (!r) return true;
  const groups = r.split('||');
  for (const g of groups) {
    const tokens = g.trim().match(/([\[(][^\])]*[\])])|([^\s,]+)/g) || [];
    if (!tokens.length) return true;
    let ok = true;
    for (const t of tokens) {
      if (!matchOne(v, t)) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

function analyze(modsDir, deps) {
  const mods = [];
  const files = deps.listMods ? deps.listMods(modsDir) : [];
  for (const f of files) {
    const name = f.name || '';
    let meta = null;
    if (f.isDir) {
      const fj = f.path + '/fabric.mod.json';
      const ft = f.path + '/mods.toml';
      const fn = f.path + '/neoforge.mods.toml';
      try {
        if (deps.exists(fj)) meta = parseFabric(deps.readText(fj));
        else if (deps.exists(fn)) meta = parseToml(deps.readText(fn));
        else if (deps.exists(ft)) meta = parseToml(deps.readText(ft));
      } catch (_) {}
    }
    if (!meta && deps.readZipEntry) {
      let raw = null;
      for (const entry of ['fabric.mod.json', 'mods.toml', 'neoforge.mods.toml', 'mcmod.info']) {
        try { raw = deps.readZipEntry(f.path, entry); } catch (_) {}
        if (raw) {
          if (entry === 'fabric.mod.json') meta = parseFabric(raw);
          else if (entry === 'mcmod.info') {
            try {
              const arr = JSON.parse(raw);
              const o = Array.isArray(arr) ? arr[0] : arr;
              meta = { id: String(o.modid || '').toLowerCase(), name: o.name || o.modid || '', version: o.version || '', depends: (o.requiredMods || []).map((x) => ({ id: String(x).toLowerCase(), range: '', mandatory: true })), breaks: [], recommends: [] };
            } catch (_) {}
          } else meta = parseToml(raw);
          break;
        }
      }
    }
    if (!meta) meta = { id: name.replace(/\.jar$/, '').toLowerCase(), name, version: '', depends: [], breaks: [], recommends: [] };
    mods.push({ file: name, path: f.path, id: meta.id, name: meta.name || meta.id, version: meta.version, depends: meta.depends || [], breaks: meta.breaks || [], recommends: meta.recommends || [] });
  }

  const byId = new Map();
  const duplicates = [];
  for (const m of mods) {
    if (!m.id) continue;
    if (byId.has(m.id)) duplicates.push({ id: m.id, files: [byId.get(m.id).file, m.file] });
    else byId.set(m.id, m);
  }

  const missing = [];
  const conflicts = [];
  const recommendations = [];
  const IGNORE = new Set(['minecraft', 'java', 'fabricloader', 'fabric', 'forge', 'neoforge', 'quiltloader', 'quilt']);
  for (const m of mods) {
    for (const d of (m.depends || [])) {
      if (IGNORE.has(d.id)) continue;
      if (!byId.has(d.id)) {
        if (d.mandatory !== false) missing.push({ mod: m.name, file: m.file, need: d.id, range: d.range });
      } else {
        const have = byId.get(d.id).version;
        const min = minVersion(d.range);
        if (min && have && !satisfiesRange(have, d.range)) {
          missing.push({ mod: m.name, file: m.file, need: d.id, range: d.range, have, versionMismatch: true });
        }
      }
    }
    for (const b of (m.breaks || [])) {
      if (IGNORE.has(b.id)) continue;
      if (byId.has(b.id)) conflicts.push({ mod: m.name, conflictsWith: byId.get(b.id).name, range: b.range });
    }
    for (const r of (m.recommends || [])) {
      if (IGNORE.has(r.id)) continue;
      if (!byId.has(r.id)) recommendations.push({ mod: m.name, need: r.id, range: r.range });
    }
  }

  return {
    ok: true,
    total: mods.length,
    mods: mods.map((m) => ({ file: m.file, id: m.id, name: m.name, version: m.version, deps: m.depends.length })),
    duplicates, missing, conflicts, recommendations,
    healthy: duplicates.length === 0 && missing.length === 0 && conflicts.length === 0,
  };
}

module.exports = { parseFabric, parseToml, cmpVersion, minVersion, cmpParts, satisfiesRange, analyze };
