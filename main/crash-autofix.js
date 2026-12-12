'use strict';

const AUTO_KINDS = new Set(['patch', 'setMemory', 'setFlag', 'addJvmArg', 'disableMod', 'backupWorld', 'openGameDir']);

function isAutoFix(fix) {
  if (!fix || !fix.kind) return false;
  if (fix.patch && typeof fix.patch === 'object') return true;
  return AUTO_KINDS.has(fix.kind);
}

function planFixes(fixes) {
  const list = Array.isArray(fixes) ? fixes : [];
  const auto = [];
  const manual = [];
  const seen = new Set();
  for (const f of list) {
    if (!f || !f.kind) continue;
    const key = f.kind + ':' + (f.label || '') + ':' + JSON.stringify(f.patch || f.arg || f.target || '');
    if (seen.has(key)) continue;
    seen.add(key);
    if (isAutoFix(f)) auto.push(f);
    else manual.push(f);
  }
  return { auto, manual, total: auto.length + manual.length };
}

function mergePatches(fixes) {
  const merged = {};
  for (const f of fixes) {
    if (!f || !f.patch || typeof f.patch !== 'object') continue;
    for (const [k, v] of Object.entries(f.patch)) merged[k] = v;
  }
  return merged;
}

function splitKinds(fixes) {
  const patches = [];
  const jvmArgs = [];
  const disableMods = [];
  const others = [];
  for (const f of fixes) {
    if (!f) continue;
    if (f.patch && typeof f.patch === 'object') patches.push(f);
    else if (f.kind === 'addJvmArg' && f.arg) jvmArgs.push(f.arg);
    else if (f.kind === 'disableMod') disableMods.push(f);
    else others.push(f);
  }
  return { patches, jvmArgs, disableMods, others };
}

function summarize(results) {
  const list = Array.isArray(results) ? results : [];
  return {
    applied: list.filter((r) => r && r.ok).length,
    skipped: list.filter((r) => r && r.skipped).length,
    failed: list.filter((r) => r && !r.ok && !r.skipped).length,
    total: list.length,
  };
}

function segments(value) {
  return String(value == null ? '' : value).toLowerCase()
    .replace(/\.jar(\.disabled)?$/i, '')
    .split(/[^a-z0-9]+/).filter(Boolean);
}

function matchModTargets(mods, target) {
  const raw = String(target == null ? '' : target).trim().toLowerCase();
  if (!raw) return [];
  const t = segments(raw);
  if (!t.length) return [];
  const allowSubseq = t.join('').length >= 4;
  const list = Array.isArray(mods) ? mods : [];
  return list.filter((m) => {
    if (!m || m.disabled) return false;
    return [m.fileName, m.id, m.name].some((c) => {
      const s = segments(c);
      if (!s.length) return false;
      if (s.join('') === t.join('')) return true;
      if (!allowSubseq) return false;
      for (let i = 0; i + t.length <= s.length; i++) {
        let same = true;
        for (let j = 0; j < t.length; j++) {
          if (s[i + j] !== t[j]) { same = false; break; }
        }
        if (same) return true;
      }
      return false;
    });
  });
}

function modRestorePlan(renamed) {
  const list = Array.isArray(renamed) ? renamed : [];
  const out = [];
  for (const r of list) {
    if (!r || !r.from || !r.to) continue;
    out.push({ from: r.to, to: r.from });
  }
  return out;
}

module.exports = { AUTO_KINDS, isAutoFix, planFixes, mergePatches, splitKinds, summarize, matchModTargets, modRestorePlan };
