'use strict';

const fs = require('fs');
const path = require('path');
const anvil = require('./anvil');
const nbt = require('./nbt-editor');
const blockReplacer = require('./block-replacer');
const itemReplacer = require('./item-replacer');
const worldSlim = require('./world-slim');

function makeDeps(overrides) {
  return Object.assign({
    exists: (p) => fs.existsSync(p),
    readFile: (p) => fs.readFileSync(p),
    writeFile: (p, b) => fs.writeFileSync(p, b),
    copyFile: (a, b) => fs.copyFileSync(a, b),
    mkdir: (p) => fs.mkdirSync(p, { recursive: true }),
    readDir: (p) => fs.readdirSync(p, { withFileTypes: true }),
    rm: (p) => fs.rmSync(p, { recursive: true, force: true }),
    rename: (a, b) => fs.renameSync(a, b),
    stat: (p) => fs.statSync(p),
  }, overrides || {});
}

function isWithin(child, parent) {
  const c = path.resolve(child), p = path.resolve(parent);
  return c === p || c.startsWith(p + path.sep);
}

function verifyRegion(buf, rx, rz) {
  if (!Buffer.isBuffer(buf) || buf.length < anvil.HEADER) throw new Error('重建结果不是合法 region 文件');
  anvil.listChunks(buf, rx, rz);
}

function copyDir(src, dst, deps, filter) {
  deps.mkdir(dst);
  let count = 0;
  for (const e of deps.readDir(src)) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) count += copyDir(s, d, deps, filter);
    else if (e.isFile()) {
      if (filter && !filter(s, e.name)) continue;
      deps.copyFile(s, d);
      count++;
    }
  }
  return count;
}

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
  const top = ['region', 'entities', 'poi'];
  for (const d of top) {
    const p = path.join(worldDir, d);
    if (deps.exists(p)) dirs.push({ rel: d, path: p });
  }
  const entries = deps.exists(worldDir) ? deps.readDir(worldDir) : [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    if (/^DIM-?\d+$/.test(e.name)) {
      for (const sub of ['region', 'entities', 'poi']) {
        const p = path.join(worldDir, e.name, sub);
        if (deps.exists(p)) dirs.push({ rel: path.join(e.name, sub), path: p });
      }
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

function analyze(worldDir, opts, overrides) {
  const deps = makeDeps(overrides);
  const out = { ok: true, worldDir, name: path.basename(worldDir), totalBytes: 0, fileCount: 0, regionFiles: 0, chunks: 0 };
  if (!deps.exists(worldDir)) return { ok: false, error: '世界目录不存在' };

  const walk = (d) => {
    for (const e of deps.readDir(d)) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) { out.fileCount++; try { out.totalBytes += deps.stat(p).size; } catch (_) {} }
    }
  };
  walk(worldDir);

  const dirs = allRegionDirs(worldDir, deps);
  const samples = { blocks: {}, items: {} };
  for (const dir of dirs) {
    for (const f of listMca(worldDir, dir.rel, deps)) {
      out.regionFiles++;
      let buf;
      try { buf = deps.readFile(f.path); } catch (_) { continue; }
      let metas;
      try { metas = anvil.listChunks(buf, f.rx, f.rz); } catch (_) { continue; }
      out.chunks += metas.length;
      for (const m of metas) {
        let doc;
        try { doc = anvil.readChunk(buf, m); } catch (_) { continue; }
        const fsec = blockReplacer.findSections(doc.root);
        if (fsec) {
          for (const sec of fsec.sections.v) {
            const pal = blockReplacer.findPalette(sec);
            if (!pal) continue;
            for (const entry of pal.v) {
              const id = blockReplacer.paletteId(entry);
              if (id) samples.blocks[id] = (samples.blocks[id] || 0) + 1;
            }
          }
        }
        for (const root of [doc.root]) {
          const be = (root.v || []).find((x) => x.k === 'block_entities' && x.n && x.n.t === nbt.T.LIST);
          if (be) for (const ent of be.n.v) {
            const items = (ent.v || []).find((x) => x.k === 'Items' && x.n && x.n.t === nbt.T.LIST);
            if (items) for (const st of items.n.v) {
              const id = itemReplacer.stackId(st);
              if (id) samples.items[id] = (samples.items[id] || 0) + 1;
            }
          }
        }
      }
    }
  }
  const topN = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id, count]) => ({ id, count }));
  out.topBlocks = topN(samples.blocks);
  out.topItems = topN(samples.items);
  out.humanSize = worldSlim.humanSize(out.totalBytes);
  return out;
}

function previewSlim(worldDir, opts, overrides) {
  const deps = makeDeps(overrides);
  const plan = worldSlim.buildSlimPlan(worldDir, opts, { readBytes: deps.readFile, listRegionFiles: (wd, d) => listMca(wd, d, deps) });
  plan.humanFree = worldSlim.humanSize(plan.freeBytes);
  return plan;
}

function apply(worldDir, outDir, ops, overrides) {
  const deps = makeDeps(overrides);
  if (!deps.exists(worldDir)) return { ok: false, error: '源世界不存在' };
  const absSrc = path.resolve(worldDir), absOut = path.resolve(outDir);
  if (absOut === absSrc) return { ok: false, error: '输出目录不能等于源目录（会覆盖原档）' };
  if (isWithin(absSrc, absOut) || isWithin(absOut, absSrc)) return { ok: false, error: '输出目录与源目录不能存在父子关系' };
  if (deps.exists(absOut)) return { ok: false, error: '输出目录已存在，拒绝覆盖' };

  const staging = path.join(path.dirname(absOut), '.' + path.basename(absOut) + '.ncl-staging-' + process.pid + '-' + Math.random().toString(36).slice(2, 8));
  const steps = [], errors = [];
  const abort = (msg) => {
    try { deps.rm(staging); } catch (_) {}
    return { ok: false, error: msg, errors };
  };
  const publish = () => {
    if (!overrides || typeof overrides.rename === 'function') deps.rename(staging, absOut);
    else { copyDir(staging, absOut, deps); deps.rm(staging); }
  };

  let copied = 0;
  try {
    deps.mkdir(path.dirname(absOut));
    copied = copyDir(worldDir, staging, deps);
    const worldMeta = worldSlim.readWorldMeta(staging, null, { readBytes: deps.readFile });

    const slimOp = (ops || []).find((o) => o.type === 'slim');
    if (slimOp) {
      let deleted = 0;
      const pending = [];
      const dirs = allRegionDirs(staging, deps);
      for (const dimDir of uniqueDimBases(dirs)) {
        const dimOpts = Object.assign({}, slimOp, { worldMeta });
        let plan;
        try { plan = worldSlim.buildSlimPlan(path.join(staging, dimDir), dimOpts, { readBytes: deps.readFile, listRegionFiles: (wd, d) => listMca(wd, d, deps) }); }
        catch (e) { errors.push('瘦身扫描失败 ' + dimDir + ': ' + e.message); continue; }
        for (const item of plan.plan) {
          const full = path.join(staging, dimDir, item.dir, item.file);
          if (!deps.exists(full)) continue;
          try {
            const buf = deps.readFile(full);
            const parsed = anvil.parseRegionName(item.file);
            const delDocs = new Map();
            for (const idx of new Set(item.indexes)) delDocs.set(idx, null);
            const newBuf = anvil.rebuildRegion(buf, parsed.rx, parsed.rz, delDocs);
            verifyRegion(newBuf, parsed.rx, parsed.rz);
            pending.push({ full, buf: newBuf });
            deleted += item.indexes.length;
          } catch (e) { errors.push('删除区块失败 ' + item.file + ': ' + e.message); }
        }
      }
      for (const p of pending) deps.writeFile(p.full, p.buf);
      steps.push({ type: 'slim', deletedChunks: deleted, warnings: worldMeta.warnings });
    }

    const blockOp = (ops || []).find((o) => o.type === 'block');
    const itemOp = (ops || []).find((o) => o.type === 'item');
    if (blockOp || itemOp) {
      let changedChunks = 0, blockMatched = 0, itemMatched = 0;
      const pending = [];
      const dirs = allRegionDirs(staging, deps);
      for (const dir of dirs) {
        for (const f of listMca(staging, dir.rel, deps)) {
          let buf;
          try { buf = deps.readFile(f.path); } catch (_) { continue; }
          let metas;
          try { metas = anvil.listChunks(buf, f.rx, f.rz); } catch (_) { continue; }
          const changedDocs = new Map();
          for (const m of metas) {
            let doc;
            try { doc = anvil.readChunk(buf, m); } catch (_) { continue; }
            let dirty = false;
            if (blockOp && /(^|\/)region$/.test(dir.rel)) {
              const r = blockReplacer.replaceInChunk(doc, blockOp);
              if (r.matched) { blockMatched += r.matched; dirty = true; }
            }
            if (itemOp) {
              const r = itemReplacer.replaceInChunk(doc, itemOp);
              if (r.matched) { itemMatched += r.matched; dirty = true; }
            }
            if (dirty) { changedDocs.set(m.index, doc); changedChunks++; }
          }
          if (changedDocs.size) {
            try {
              const newBuf = anvil.rebuildRegion(buf, f.rx, f.rz, changedDocs);
              verifyRegion(newBuf, f.rx, f.rz);
              pending.push({ path: f.path, buf: newBuf });
            } catch (e) { errors.push('写回区块失败 ' + f.name + ': ' + e.message); }
          }
        }
      }
      if (itemOp) {
        const pd = path.join(staging, 'playerdata');
        if (deps.exists(pd)) {
          for (const e of deps.readDir(pd)) {
            if (!e.isFile() || !/\.dat$/.test(e.name)) continue;
            const full = path.join(pd, e.name);
            try {
              const raw = deps.readFile(full);
              const nbtBuf = nbt.isGzip(raw) ? require('zlib').gunzipSync(raw) : raw;
              const doc = nbt.parseDoc(nbtBuf);
              const r = itemReplacer.replaceInPlayer(doc, itemOp);
              if (r.matched) {
                itemMatched += r.matched;
                pending.push({ path: full, buf: require('zlib').gzipSync(nbt.serializeDoc(doc)) });
              }
            } catch (err) { errors.push('处理玩家数据失败 ' + e.name + ': ' + err.message); }
          }
        }
      }
      for (const p of pending) deps.writeFile(p.path, p.buf);
      steps.push({ type: 'edit', changedChunks, blockMatched, itemMatched });
    }
  } catch (e) {
    return abort('应用编辑失败：' + (e && e.message || e));
  }

  if (errors.length) return abort('编辑完成前出现错误，未发布输出：' + errors.join('；'));
  try { publish(); } catch (e) { return abort('发布输出失败：' + (e && e.message || e)); }
  return { ok: true, outDir, copiedFiles: copied, steps, errors };
}

function uniqueDimBases(dirs) {
  const set = new Set();
  for (const d of dirs) {
    const parts = d.rel.split(path.sep);
    set.add(parts.slice(0, -1).join(path.sep) || '.');
  }
  return Array.from(set);
}

module.exports = {
  makeDeps, copyDir, allRegionDirs, analyze, previewSlim, apply, uniqueDimBases,
};
