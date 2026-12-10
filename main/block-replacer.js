'use strict';

const nbt = require('./nbt-editor');
const T = nbt.T;

const LEGACY_IDS = {
  air: 0, stone: 1, grass: 2, dirt: 3, cobblestone: 4, oak_planks: 5,
  bedrock: 7, water: 9, lava: 11, sand: 12, gravel: 13, gold_ore: 14,
  iron_ore: 15, coal_ore: 16, oak_log: 17, oak_leaves: 18, sponge: 19,
  glass: 20, lapis_ore: 21, wool: 35, flower: 38, red_flower: 38,
  sandstone: 24, obsidian: 49, diamond_ore: 56, chest: 54, furnace: 62,
  iron_block: 42, gold_block: 41, diamond_block: 57, grass_path: 198,
};

function lname(s) { return String(s == null ? '' : s).toLowerCase(); }

function paletteId(entry) {
  if (!entry) return null;
  if (entry.t === T.STRING) return lname(entry.v);
  if (entry.t === T.COMPOUND) {
    const e = (entry.v || []).find((x) => x.k === 'id' || x.k === 'Name' || x.k === 'name');
    return e ? lname(e.n.v) : null;
  }
  return null;
}

function setPaletteId(entry, newId, keepProperties) {
  if (entry.t === T.STRING) {
    entry.v = String(newId);
    return;
  }
  if (entry.t === T.COMPOUND) {
    const target = entry.v.find((x) => x.k === 'id' || x.k === 'Name' || x.k === 'name');
    const props = entry.v.find((x) => x.k === 'properties' || x.k === 'Properties');
    if (target) target.n.v = String(newId);
    else entry.v.push({ k: 'id', n: { t: T.STRING, v: String(newId) } });
    if (!keepProperties && props) {
      entry.v = entry.v.filter((x) => x !== props);
    }
  }
}

function findSections(root) {
  const containers = [root, ...(root.v || []).filter((e) => e.n && e.n.t === T.COMPOUND).map((e) => e.n)];
  for (const holder of containers) {
    if (!holder || holder.t !== T.COMPOUND) continue;
    for (const key of ['sections', 'Sections']) {
      const e = (holder.v || []).find((x) => x.k === key && x.n && x.n.t === T.LIST);
      if (e) return { holder, key, sections: e.n };
    }
  }
  return null;
}

function findPalette(section) {
  if (!section || section.t !== T.COMPOUND) return null;
  for (const k of ['block_states', 'BlockStates']) {
    const bs = (section.v || []).find((x) => x.k === k && x.n && x.n.t === T.COMPOUND);
    if (!bs) continue;
    const pal = (bs.n.v || []).find((x) => x.k === 'palette' && x.n && x.n.t === T.LIST);
    if (pal) return pal.n;
  }
  return null;
}

function matchId(actual, rule) {
  const a = lname(actual), r = lname(rule);
  if (!r || r === '*' || r === 'all') return true;
  if (a === r) return true;
  if (r.indexOf(':') < 0 && a.endsWith(':' + r)) return true;
  return false;
}

function replaceInChunk(doc, opts) {
  const rules = (opts && opts.rules) || [];
  const legacyIds = Object.assign({}, LEGACY_IDS, (opts && opts.legacyIds) || {});
  const report = { changed: false, matched: 0, byRule: rules.map((r) => ({ from: r.from, to: r.to, count: 0 })) };
  if (!rules.length) return report;
  const fsec = findSections(doc.root);
  if (!fsec) return report;

  for (const sec of fsec.sections.v) {
    if (!sec || sec.t !== T.COMPOUND) continue;

    const palette = findPalette(sec);
    if (palette && palette.v && palette.v.length) {
      for (let i = 0; i < palette.v.length; i++) {
        const entry = palette.v[i];
        const id = paletteId(entry);
        if (id == null) continue;
        for (let r = 0; r < rules.length; r++) {
          const rule = rules[r];
          if (!matchId(id, rule.from)) continue;
          const to = rule.mode === 'delete' ? 'minecraft:air' : (rule.to || 'minecraft:air');
          if (lname(id) === lname(to)) continue;
          setPaletteId(entry, to, rule.mode !== 'delete');
          report.changed = true;
          report.matched++;
          report.byRule[r].count++;
          break; 
        }
      }
      continue;
    }

    const blocks = (sec.v || []).find((x) => (x.k === 'Blocks') && x.n && x.n.t === T.BYTE_ARRAY);
    if (blocks) {
      let arr;
      try { arr = Buffer.from(String(blocks.n.v || ''), 'base64'); } catch (_) { arr = null; }
      if (arr && arr.length) {
        for (let r = 0; r < rules.length; r++) {
          const rule = rules[r];
          const fromId = legacyIds[lname(rule.from)];
          if (fromId == null) continue;
          const toId = rule.mode === 'delete' ? 0 : (legacyIds[lname(rule.to)] != null ? legacyIds[lname(rule.to)] : fromId);
          for (let i = 0; i < arr.length; i++) {
            if ((arr[i] & 0xff) === fromId) { arr[i] = toId & 0xff; report.matched++; report.byRule[r].count++; }
          }
        }
        blocks.n.v = arr.toString('base64');
        if (report.matched) report.changed = true;
      }
    }
  }
  return report;
}

function inspectChunk(doc, blockId) {
  const fsec = findSections(doc.root);
  const out = { sections: 0, paletteEntries: 0, matchedEntries: 0, ids: [] };
  if (!fsec) return out;
  for (const sec of fsec.sections.v) {
    const palette = findPalette(sec);
    if (!palette) continue;
    out.sections++;
    out.paletteEntries += palette.v.length;
    for (const entry of palette.v) {
      const id = paletteId(entry);
      if (id) {
        out.ids.push(id);
        if (matchId(id, blockId)) out.matchedEntries++;
      }
    }
  }
  return out;
}

module.exports = {
  LEGACY_IDS, lname, paletteId, setPaletteId, findSections, findPalette,
  matchId, replaceInChunk, inspectChunk,
};
