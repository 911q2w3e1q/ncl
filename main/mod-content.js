'use strict';

const fs = require('fs');
const path = require('path');
const anvil = require('./anvil');
const nbt = require('./nbt-editor');
const blockReplacer = require('./block-replacer');
const itemReplacer = require('./item-replacer');

function makeDeps(overrides) {
  const AdmZip = require('adm-zip');
  return Object.assign({
    exists: (p) => { try { return fs.existsSync(p); } catch (_) { return false; } },
    readFile: (p) => fs.readFileSync(p),
    readDir: (p) => fs.readdirSync(p, { withFileTypes: true }),
    stat: (p) => fs.statSync(p),
    listJars: (dir) => {
      const out = [];
      const walk = (d, depth) => {
        let entries;
        try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return; }
        for (const e of entries) {
          const full = path.join(d, e.name);
          if (e.isDirectory()) { if (depth < 3) walk(full, depth + 1); }
          else if (e.isFile() && /\.jar$/i.test(e.name)) out.push(full);
        }
      };
      walk(dir, 0);
      return out;
    },
    readZipNames: (jar) => {
      try { return new AdmZip(jar).getEntries().map((e) => e.entryName); } catch (_) { return []; }
    },
    readZipEntry: (jar, entry) => {
      try { const e = new AdmZip(jar).getEntry(entry); return e ? e.getData().toString('utf8') : null; } catch (_) { return null; }
    },
  }, overrides || {});
}

const isComp = (n) => !!(n && n.t === nbt.T.COMPOUND);

function listMca(worldDir, relDir, deps) {
  const dir = path.join(worldDir, relDir);
  if (!deps.exists(dir)) return [];
  const out = [];
  for (const e of deps.readDir(dir)) {
    if (!e.isFile() || !anvil.REGION_RE.test(e.name)) continue;
    const parsed = anvil.parseRegionName(e.name) || {};
    out.push({ name: e.name, path: path.join(dir, e.name), ...parsed });
  }
  return out;
}

function allRegionDirs(worldDir, deps) {
  const dirs = [];
  for (const d of ['region', 'entities', 'poi']) {
    const p = path.join(worldDir, d);
    if (deps.exists(p)) dirs.push({ rel: d, path: p });
  }
  const entries = deps.exists(worldDir) ? deps.readDir(worldDir) : [];
  for (const e of entries) {
    if (!e.isDirectory() || !/^DIM-?\d+$/.test(e.name)) continue;
    for (const sub of ['region', 'entities', 'poi']) {
      const p = path.join(worldDir, e.name, sub);
      if (deps.exists(p)) dirs.push({ rel: path.join(e.name, sub), path: p });
    }
  }
  const dimsRoot = path.join(worldDir, 'dimensions');
  if (deps.exists(dimsRoot)) {
    for (const ns of deps.readDir(dimsRoot)) {
      if (!ns.isDirectory()) continue;
      for (const dim of deps.readDir(path.join(dimsRoot, ns.name))) {
        if (!dim.isDirectory()) continue;
        for (const sub of ['region', 'entities', 'poi']) {
          const p = path.join(dimsRoot, ns.name, dim.name, sub);
          if (deps.exists(p)) dirs.push({ rel: path.join('dimensions', ns.name, dim.name, sub), path: p });
        }
      }
    }
  }
  return dirs;
}

function isVanillaId(id) {
  if (id == null) return true;
  const s = String(id).trim();
  if (!s) return true;
  if (/^\d+$/.test(s)) return true; 
  const i = s.indexOf(':');
  if (i < 0) return true; 
  return s.slice(0, i).toLowerCase() === 'minecraft';
}

function splitId(id) {
  const s = String(id == null ? '' : id).trim();
  const i = s.indexOf(':');
  return i < 0
    ? { ns: 'minecraft', path: s }
    : { ns: s.slice(0, i).toLowerCase(), path: s.slice(i + 1) };
}

function langKeys(id) {
  const { ns, path } = splitId(id);
  const p = path.replace(/^minecraft:/, '');
  const keys = [];
  const push = (k) => { if (k && keys.indexOf(k) < 0) keys.push(k); };
  push('block.' + ns + '.' + p);
  push('item.' + ns + '.' + p);
  if (ns !== 'minecraft') { push('block.' + p); push('item.' + p); }
  push('tile.' + p + '.name');
  push('item.' + p + '.name');
  push('block.' + path);
  push('item.' + path);
  return keys;
}

function extractModName(text, rel) {
  try {
    if (/fabric\.mod\.json$/.test(rel) || /quilt\.mod\.json$/.test(rel)) {
      const j = JSON.parse(text);
      return j.name || j.id || '';
    }
    if (/mods\.toml$/i.test(rel)) {
      const m = text.match(/displayName\s*=\s*["']([^"']+)["']/);
      return m ? m[1] : '';
    }
    if (/mcmod\.info$/i.test(rel)) {
      const arr = JSON.parse(text);
      const a = Array.isArray(arr) ? arr[0] : arr;
      return (a && (a.name || a.modid)) || '';
    }
  } catch (_) {}
  return '';
}

function buildLangMap(modsDir, deps) {
  const map = Object.create(null);
  if (!modsDir || !deps.exists(modsDir)) return { map, jars: 0, entries: 0, mods: [] };
  const jars = deps.listJars(modsDir);
  const mods = [];
  for (const jar of jars) {
    const names = deps.readZipNames(jar) || [];
    let modName = '';
    for (const rel of names) {
      if (/(^|\/)(fabric\.mod\.json|quilt\.mod\.json|META-INF\/mods\.toml|META-INF\/neoforge\.mods\.toml|mcmod\.info)$/i.test(rel)) {
        const txt = deps.readZipEntry(jar, rel);
        if (txt) { modName = extractModName(txt, rel); if (modName) break; }
      }
    }
    const langFiles = names.filter((n) => /^assets\/[^/]+\/lang\/(zh_cn|en_us)\.json$/i.test(n));
    langFiles.sort((a, b) => (/zh_cn/i.test(a) ? 1 : 0) - (/zh_cn/i.test(b) ? 1 : 0));
    for (const rel of langFiles) {
      const txt = deps.readZipEntry(jar, rel);
      if (!txt) continue;
      let obj;
      try { obj = JSON.parse(txt); } catch (_) { continue; }
      const isZh = /zh_cn/i.test(rel);
      for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (typeof v !== 'string' || !v) continue;
        const cur = map[k] || (map[k] = { zh: '', en: '', mod: '' });
        if (isZh) cur.zh = v; else if (!cur.en) cur.en = v;
        if (modName && !cur.mod) cur.mod = modName;
      }
    }
    if (modName) mods.push({ name: modName, jar: path.basename(jar) });
  }
  return { map, jars: jars.length, entries: Object.keys(map).length, mods };
}

function translateId(id, langMap) {
  const keys = langKeys(id);
  for (const k of keys) {
    const hit = langMap[k];
    if (hit) {
      const name = hit.zh || hit.en || '';
      if (name) return { name, key: k, mod: hit.mod || '', lang: hit.zh ? 'zh' : 'en' };
    }
  }
  return null;
}

function scanIds(worldDir, deps) {
  const blocks = Object.create(null);
  const items = Object.create(null);
  const bump = (o, id) => { if (id) o[id] = (o[id] || 0) + 1; };
  let chunks = 0, regionFiles = 0;

  for (const dir of allRegionDirs(worldDir, deps)) {
    for (const f of listMca(worldDir, dir.rel, deps)) {
      regionFiles++;
      let buf;
      try { buf = deps.readFile(f.path); } catch (_) { continue; }
      let metas;
      try { metas = anvil.listChunks(buf, f.rx, f.rz); } catch (_) { continue; }
      for (const m of metas) {
        let doc;
        try { doc = anvil.readChunk(buf, m); } catch (_) { continue; }
        chunks++;
        const root = doc.root;
        if (/(^|\/)region$/.test(dir.rel)) {
          const fsec = blockReplacer.findSections(root);
          if (fsec) for (const sec of fsec.sections.v) {
            const pal = blockReplacer.findPalette(sec);
            if (!pal) continue;
            for (const entry of pal.v) bump(blocks, blockReplacer.paletteId(entry));
          }
        }
        for (const key of ['block_entities', 'BlockEntities']) {
          const be = (root.v || []).find((x) => x.k === key && x.n && x.n.t === nbt.T.LIST);
          if (!be) continue;
          for (const ent of be.n.v) {
            if (!isComp(ent)) continue;
            for (const ik of ['Items', 'items']) {
              const its = ent.v.find((x) => x.k === ik && x.n && x.n.t === nbt.T.LIST);
              if (its) for (const st of its.n.v) bump(items, itemReplacer.stackId(st));
            }
          }
        }
        for (const key of ['entities', 'Entities']) {
          const en = (root.v || []).find((x) => x.k === key && x.n && x.n.t === nbt.T.LIST);
          if (!en) continue;
          const walk = (e) => {
            if (!isComp(e)) return;
            for (const ik of ['Items', 'Inventory']) {
              const its = e.v.find((x) => x.k === ik && x.n && x.n.t === nbt.T.LIST);
              if (its) for (const st of its.n.v) bump(items, itemReplacer.stackId(st));
            }
            const eid = (e.v.find((x) => x.k === 'id' && x.n && x.n.t === nbt.T.STRING) || {}).n;
            if (eid && String(eid.v).toLowerCase() === 'minecraft:item') {
              const it = e.v.find((x) => x.k === 'Item' && x.n && isComp(x.n));
              if (it) bump(items, itemReplacer.stackId(it.n));
            }
            const pass = e.v.find((x) => x.k === 'Passengers' && x.n && x.n.t === nbt.T.LIST);
            if (pass) for (const sub of pass.n.v) walk(sub);
          };
          for (const e of en.n.v) walk(e);
        }
      }
    }
  }

  const pd = path.join(worldDir, 'playerdata');
  if (deps.exists(pd)) {
    for (const e of deps.readDir(pd)) {
      if (!e.isFile() || !/\.dat$/i.test(e.name)) continue;
      try {
        const raw = deps.readFile(path.join(pd, e.name));
        const doc = nbt.parseDoc(nbt.isGzip(raw) ? require('zlib').gunzipSync(raw) : raw);
        for (const key of ['Inventory', 'EnderItems']) {
          const its = (doc.root.v || []).find((x) => x.k === key && x.n && x.n.t === nbt.T.LIST);
          if (its) for (const st of its.n.v) bump(items, itemReplacer.stackId(st));
        }
      } catch (_) {}
    }
  }

  return { blocks, items, chunks, regionFiles };
}

function toModList(countObj, langMap, kind) {
  const out = [];
  for (const id of Object.keys(countObj)) {
    if (isVanillaId(id)) continue;
    const { ns, path } = splitId(id);
    const t = translateId(id, langMap);
    out.push({
      id,
      kind,
      ns,
      path,
      count: countObj[id],
      zh: t && t.lang === 'zh' ? t.name : '',
      en: t && t.lang === 'en' ? t.name : '',
      name: t ? t.name : '',
      mod: t && t.mod ? t.mod : '',
      lang: t ? t.lang : '',
    });
  }
  out.sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  return out;
}

function detect(worldDir, opts, overrides) {
  const deps = makeDeps(overrides);
  if (!deps.exists(worldDir)) return { ok: false, error: '世界目录不存在' };
  const o = opts || {};
  const gameDir = path.dirname(path.dirname(path.resolve(worldDir)));
  const modsDir = o.modsDir || path.join(gameDir, 'mods');

  const scanned = scanIds(worldDir, deps);
  const lang = buildLangMap(modsDir, deps);
  const modBlocks = toModList(scanned.blocks, lang.map, 'block');
  const modItems = toModList(scanned.items, lang.map, 'item');

  const byNs = Object.create(null);
  for (const it of modBlocks.concat(modItems)) {
    const g = byNs[it.ns] || (byNs[it.ns] = { ns: it.ns, blocks: 0, items: 0, occurrences: 0 });
    if (it.kind === 'block') g.blocks++; else g.items++;
    g.occurrences += it.count;
  }
  const namespaces = Object.keys(byNs).map((k) => byNs[k]).sort((a, b) => b.occurrences - a.occurrences);

  return {
    ok: true,
    worldDir,
    name: path.basename(worldDir),
    scanned: {
      chunks: scanned.chunks,
      regionFiles: scanned.regionFiles,
      blockIds: Object.keys(scanned.blocks).length,
      itemIds: Object.keys(scanned.items).length,
    },
    modsDir,
    lang: { jars: lang.jars, entries: lang.entries, mods: lang.mods },
    hasMods: modBlocks.length > 0 || modItems.length > 0,
    modBlocks,
    modItems,
    namespaces,
  };
}

module.exports = {
  makeDeps, isVanillaId, splitId, langKeys, extractModName,
  buildLangMap, translateId, scanIds, toModList, detect, allRegionDirs, listMca,
};
