'use strict';

const nbt = require('./nbt-editor');
const T = nbt.T;
const lname = (s) => String(s == null ? '' : s).toLowerCase();

function stackId(node) {
  if (!node || node.t !== T.COMPOUND) return null;
  const e = node.v.find((x) => x.k === 'id' && x.n && x.n.t === T.STRING);
  return e ? lname(e.n.v) : null;
}

function setStackId(node, newId) {
  const e = node.v.find((x) => x.k === 'id');
  if (e) e.n.v = String(newId);
  else node.v.unshift({ k: 'id', n: { t: T.STRING, v: String(newId) } });
}

function matchId(actual, rule) {
  const a = lname(actual), r = lname(rule);
  if (!r || r === '*' || r === 'all') return true;
  if (a === r) return true;
  if (r.indexOf(':') < 0 && a.endsWith(':' + r)) return true;
  return false;
}

function processItemList(listNode, rules, report) {
  if (!listNode || listNode.t !== T.LIST) return 0;
  let changed = 0;
  const keep = [];
  for (const stack of listNode.v) {
    if (!stack || stack.t !== T.COMPOUND) { keep.push(stack); continue; }
    const id = stackId(stack);
    let deleted = false;
    if (id) {
      for (let r = 0; r < rules.length; r++) {
        const rule = rules[r];
        if (!matchId(id, rule.from)) continue;
        if (rule.mode === 'delete') {
          report.byRule[r].count++;
          report.matched++;
          changed++;
          deleted = true; 
          break;
        }
        const to = rule.to || 'minecraft:stone';
        if (lname(id) !== lname(to)) {
          setStackId(stack, to);
          report.byRule[r].count++;
          report.matched++;
          changed++;
        }
        break; 
      }
    }
    if (!deleted) keep.push(stack);
    const comp = stack.v.find((x) => x.k === 'components' && x.n && x.n.t === T.COMPOUND);
    if (comp) changed += processComponents(comp.n, rules, report);
    const tag = stack.v.find((x) => x.k === 'tag' && x.n && x.n.t === T.COMPOUND);
    if (tag) changed += processComponents(tag.n, rules, report);
  }
  listNode.v = keep;
  return changed;
}

function processComponents(compound, rules, report) {
  let changed = 0;
  for (const key of ['Items', 'items']) {
    const e = compound.v.find((x) => x.k === key && x.n && x.n.t === T.LIST);
    if (e) changed += processItemList(e.n, rules, report);
  }
  const container = compound.v.find((x) => x.k === 'minecraft:container' && x.n && x.n.t === T.LIST);
  if (container) {
    for (const ent of container.n.v) {
      if (!ent || ent.t !== T.COMPOUND) continue;
      const item = ent.v.find((x) => x.k === 'item' && x.n && x.n.t === T.COMPOUND);
      if (!item) continue;
      const id = stackId(item);
      if (!id) continue;
      for (let r = 0; r < rules.length; r++) {
        if (!matchId(id, rules[r].from)) continue;
        if (rules[r].mode === 'delete') {
          container.n.v = container.n.v.filter((x) => x !== ent);
          report.matched++; report.byRule[r].count++; changed++;
        } else {
          setStackId(item, rules[r].to || 'minecraft:stone');
          report.matched++; report.byRule[r].count++; changed++;
        }
        break;
      }
    }
  }
  return changed;
}

function processEntity(entity, rules, report) {
  if (!entity || entity.t !== T.COMPOUND) return 0;
  let changed = 0;
  for (const key of ['Items', 'Inventory']) {
    const e = entity.v.find((x) => x.k === key && x.n && x.n.t === T.LIST);
    if (e) changed += processItemList(e.n, rules, report);
  }
  const entId = (() => {
    const e = entity.v.find((x) => x.k === 'id' && x.n && x.n.t === T.STRING);
    return e ? lname(e.n.v) : null;
  })();
  if (entId === 'minecraft:item') {
    const itemEntry = entity.v.find((x) => x.k === 'Item' && x.n && x.n.t === T.COMPOUND);
    const item = itemEntry ? itemEntry.n : null;
    if (item) {
      const iid = stackId(item);
      if (iid) {
        for (let r = 0; r < rules.length; r++) {
          if (!matchId(iid, rules[r].from)) continue;
          if (rules[r].mode === 'delete') {
            report.matched++; report.byRule[r].count++; changed++;
            entity.__nclDelete = true;
          } else {
            setStackId(item, rules[r].to || 'minecraft:stone');
            report.matched++; report.byRule[r].count++; changed++;
          }
          break;
        }
      }
    }
  }
  const pass = entity.v.find((x) => x.k === 'Passengers' && x.n && x.n.t === T.LIST);
  if (pass) {
    for (const sub of pass.n.v) changed += processEntity(sub, rules, report);
    pass.n.v = pass.n.v.filter((e) => !e.__nclDelete);
  }
  return changed;
}

function replaceInChunk(doc, opts) {
  const rules = (opts && opts.rules) || [];
  const report = { changed: false, matched: 0, byRule: rules.map((r) => ({ from: r.from, to: r.to, count: 0 })), __rules: rules };
  if (!rules.length) return report;
  const root = doc.root;

  for (const key of ['block_entities', 'BlockEntities']) {
    const be = (root.v || []).find((x) => x.k === key && x.n && x.n.t === T.LIST);
    if (!be) continue;
    for (const ent of be.n.v) {
      if (!ent || ent.t !== T.COMPOUND) continue;
      for (const ik of ['Items', 'items']) {
        const items = ent.v.find((x) => x.k === ik && x.n && x.n.t === T.LIST);
        if (items) report.changed = processItemList(items.n, rules, report) > 0 || report.changed;
      }
      const comp = ent.v.find((x) => x.k === 'components' && x.n && x.n.t === T.COMPOUND);
      if (comp) report.changed = processComponents(comp.n, rules, report) > 0 || report.changed;
    }
  }

  for (const key of ['entities', 'Entities']) {
    const en = (root.v || []).find((x) => x.k === key && x.n && x.n.t === T.LIST);
    if (!en) continue;
    const before = en.n.v.length;
    for (const ent of en.n.v) processEntity(ent, rules, report);
    en.n.v = en.n.v.filter((e) => !e.__nclDelete);
    if (en.n.v.length !== before) report.changed = true;
  }

  delete report.__rules;
  if (report.matched) report.changed = true;
  return report;
}

function replaceInPlayer(doc, opts) {
  const rules = (opts && opts.rules) || [];
  const report = { changed: false, matched: 0, byRule: rules.map((r) => ({ from: r.from, to: r.to, count: 0 })) };
  if (!rules.length) return report;
  const root = doc.root;
  for (const key of ['Inventory', 'EnderItems']) {
    const e = (root.v || []).find((x) => x.k === key && x.n && x.n.t === T.LIST);
    if (e) {
      const n = processItemList(e.n, rules, report);
      if (n) report.changed = true;
    }
  }
  if (report.matched) report.changed = true;
  return report;
}

module.exports = {
  lname, stackId, setStackId, matchId,
  processItemList, replaceInChunk, replaceInPlayer,
};
