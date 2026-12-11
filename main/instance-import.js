'use strict';

const LOADER_UIDS = [
  { uid: 'net.fabricmc.fabric-loader', kind: 'fabric' },
  { uid: 'net.minecraftforge.forge', kind: 'forge' },
  { uid: 'net.neoforged.neoforge', kind: 'neoforge' },
  { uid: 'org.quiltmc.quilt-loader', kind: 'quilt' },
  { uid: 'com.mumfrey.liteloader', kind: 'liteloader' },
  { uid: 'net.legacyfabric.fabric', kind: 'legacyfabric' },
];

function parseInstanceCfg(text) {
  const out = {};
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('!')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return out;
}

function parsePack(json) {
  const comps = (json && Array.isArray(json.components)) ? json.components : [];
  let mc = '';
  let loader = null;
  for (const c of comps) {
    if (!c || !c.uid) continue;
    const uid = String(c.uid).toLowerCase();
    if (uid === 'net.minecraft') mc = String(c.version || '').trim();
    if (!loader) {
      for (const m of LOADER_UIDS) {
        if (uid === m.uid) {
          loader = { kind: m.kind, version: String(c.version || '').trim() };
          break;
        }
      }
    }
  }
  return { mc, loader, components: comps.length };
}

function loaderVersionId(mc, loader) {
  if (!mc || !loader || !loader.kind) return '';
  const v = loader.version;
  if (!v) return '';
  if (loader.kind === 'fabric' || loader.kind === 'legacyfabric') return `fabric-loader-${v}-${mc}`;
  if (loader.kind === 'forge') return `${mc}-forge-${v}`;
  if (loader.kind === 'neoforge') return `${mc}-neoforge-${v}`;
  if (loader.kind === 'quilt') return `quilt-loader-${v}-${mc}`;
  if (loader.kind === 'liteloader') return `liteloader-${v}-${mc}`;
  return '';
}

function gameDirOf(instanceDir, cfg, fs) {
  const core = String((cfg && cfg.CoreDir) || '').trim();
  const candidates = [];
  if (core && core !== '.' && !/^\.minecraft$/i.test(core)) candidates.push(core);
  candidates.push('.minecraft');
  const fsm = fs || require('fs');
  const path = require('path');
  const base = path.resolve(instanceDir);
  for (const c of candidates) {
    const p = path.isAbsolute(c) ? path.resolve(c) : path.resolve(base, c);
    if (p !== base && !p.startsWith(base + path.sep)) continue;
    try { if (fsm.existsSync(p) && fsm.statSync(p).isDirectory()) return p; } catch {}
  }
  return path.join(instanceDir, '.minecraft');
}

function scanDir(rootDir, fs, pathMod) {
  const fsMod = fs || require('fs');
  const path = pathMod || require('path');
  const out = [];
  let entries = [];
  try { entries = fsMod.readdirSync(rootDir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const dir = path.join(rootDir, e.name);
    const cfgPath = path.join(dir, 'instance.cfg');
    const packPath = path.join(dir, 'mmc-pack.json');
    try {
      if (!fsMod.existsSync(cfgPath)) continue;
      const cfg = parseInstanceCfg(fsMod.readFileSync(cfgPath, 'utf8'));
      let pack = { mc: '', loader: null, components: 0 };
      if (fsMod.existsSync(packPath)) {
        try { pack = parsePack(JSON.parse(fsMod.readFileSync(packPath, 'utf8'))); } catch {}
      }
      if (!pack.mc) continue;
      out.push({
        dir,
        name: cfg.name || e.name,
        mc: pack.mc,
        loader: pack.loader,
        loaderVersionId: loaderVersionId(pack.mc, pack.loader),
        gameDir: gameDirOf(dir, cfg, fsMod),
        components: pack.components,
      });
    } catch {}
  }
  return out;
}

module.exports = {
  LOADER_UIDS,
  parseInstanceCfg,
  parsePack,
  loaderVersionId,
  gameDirOf,
  scanDir,
};
