'use strict';


const GC_FLAGS = {
  g1: ['-XX:+UseG1GC'],
  zgc: ['-XX:+UseZGC'],
  shenandoah: ['-XX:+UseShenandoahGC'],
  parallel: ['-XX:+UseParallelGC'],
  serial: ['-XX:+UseSerialGC'],
};

function gcFlags(vs) {
  const v = vs && vs.gcType;
  return GC_FLAGS[v] ? GC_FLAGS[v].slice() : [];
}

function applyJvmExtras(vs, jvmArgs) {
  const out = Array.isArray(jvmArgs) ? jvmArgs.slice() : [];
  out.push(...gcFlags(vs));
  const agent = String((vs && vs.javaAgent) || '').trim();
  if (agent) out.push('-javaagent:' + agent);
  return out;
}

function mcSupportsQuickPlay(versionId) {
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?/.exec(String(versionId || ''));
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  return a > 1 || (a === 1 && b >= 20);
}

const QUICK_PLAY_FLAGS = {
  singleplayer: '--quickPlaySingleplayer',
  multiplayer: '--quickPlayMultiplayer',
  realms: '--quickPlayRealms',
  path: '--quickPlayPath',
};

function applyGameExtras(vs, gameArgs, versionId, opts) {
  const out = Array.isArray(gameArgs) ? gameArgs.slice() : [];
  if (vs && vs.demoMode && !out.includes('--demo')) out.push('--demo');
  const mode = (vs && vs.quickPlayMode) || 'off';
  const target = String((vs && vs.quickPlayTarget) || '').trim();
  const skipServer = !!(opts && opts.skipServerTarget) && mode !== 'off';
  if (mode !== 'off' && target && mcSupportsQuickPlay(versionId) && !skipServer) {
    const flag = QUICK_PLAY_FLAGS[mode];
    if (flag) out.push(flag, target);
  }
  return out;
}

function parseEnvVars(text) {
  const env = {};
  for (const line of String(text || '').split(/\r?\n/)) {
    const s = line.trim();
    if (!s || s.startsWith('#')) continue;
    const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(s);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

function buildSpawnCommand(vs, javaPath, finalArgs, splitArgs) {
  const args = Array.isArray(finalArgs) ? finalArgs.slice() : [];
  const wrapper = String((vs && vs.wrapperCommand) || '').trim();
  if (!wrapper) return { command: javaPath, args };
  const parts = typeof splitArgs === 'function' ? splitArgs(wrapper) : wrapper.split(/\s+/);
  if (!parts || !parts.length) return { command: javaPath, args };
  return { command: parts[0], args: parts.slice(1).concat([javaPath], args) };
}

const PRIORITY_MAP = { low: 10, normal: 0, high: -10 };
function priorityValue(vs) {
  const v = vs && PRIORITY_MAP[vs.processPriority];
  return v === undefined ? null : v;
}

module.exports = {
  GC_FLAGS,
  QUICK_PLAY_FLAGS,
  gcFlags,
  applyJvmExtras,
  mcSupportsQuickPlay,
  applyGameExtras,
  parseEnvVars,
  buildSpawnCommand,
  priorityValue,
};
