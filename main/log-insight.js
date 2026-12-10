'use strict';


const RE = {
  time: /^\[(\d{2}:\d{2}:\d{2})\]/,
  level: /\[(?:[^\]]*\/)?(INFO|WARN|ERROR|FATAL|DEBUG)\]/i,
  thread: /\[([^\]]+)\]/,
};

function parseLine(line) {
  const m = line.match(RE.time);
  const lm = line.match(RE.level);
  return {
    time: m ? m[1] : '',
    level: lm ? lm[1].toUpperCase() : 'INFO',
    text: String(line || ''),
  };
}

function cluster(lines, minCount) {
  const norm = (s) => String(s)
    .replace(/\[\d{2}:\d{2}:\d{2}\]/g, '[time]')
    .replace(/\d{4}-\d{2}-\d{2}/g, '[date]')
    .replace(/0x[0-9a-fA-F]+/g, '[hex]')
    .replace(/\d+/g, '#')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
  const map = new Map();
  for (const l of lines) {
    const key = norm(l.text);
    if (!key) continue;
    let e = map.get(key);
    if (!e) { e = { key, count: 0, sample: l.text, level: l.level, firstTime: l.time, lastTime: l.time }; map.set(key, e); }
    e.count++;
    e.lastTime = l.time || e.lastTime;
    if (l.level === 'ERROR' || l.level === 'FATAL') e.level = l.level;
  }
  const threshold = minCount || 1;
  return Array.from(map.values()).filter((e) => e.count >= threshold).sort((a, b) => b.count - a.count);
}

const MARKERS = [
  { id: 'launch', re: /Starting minecraft server|Launching|Preparing game|version manifest/i, label: '启动' },
  { id: 'forge', re: /Forge mod loading|Loading [0-9]+ mods|Mod List|NeoForge/i, label: '加载器初始化' },
  { id: 'world', re: /Preparing level|Loading world|Opening level|Spawn prepared/i, label: '载入世界' },
  { id: 'join', re: /logged in with entity id|Joined the game|Client connected/i, label: '进入游戏' },
  { id: 'crash', re: /Exception|Crash|Caused by|OutOfMemoryError|FATAL/i, label: '异常' },
  { id: 'save', re: /Saving chunks|ThreadedAnvilChunkStorage|Flushing| Saving/i, label: '保存' },
];

function timeline(lines) {
  const out = [];
  for (const l of lines) {
    for (const m of MARKERS) {
      if (m.re.test(l.text)) {
        out.push({ time: l.time, level: l.level, type: m.id, label: m.label, text: l.text.slice(0, 160) });
        break;
      }
    }
  }
  return out;
}

function performance(lines, text) {
  const out = { ticks: [], memoryPeakMB: 0, gcCount: 0, lagWarningCount: 0, sampleCount: 0 };
  const tickRe = /(\d+(?:\.\d+)?)\s*ms\s*(?:for tick|ticks?)|Can't keep up!.*?(\d+(?:\.\d+)?)\s*ms/i;
  const gcRe = /\bFull\s+GC\b|\bGC\s*\(|\bGC\(\d+\)|\[GC\b|\bgarbage collection\b|\bG1 Evacuation Pause\b/i;
  for (const l of lines) {
    const m = l.text.match(tickRe);
    if (m) out.ticks.push(parseFloat(m[1] || m[2]));
    if (/Can't keep up|Running behind|overloaded/i.test(l.text)) out.lagWarningCount++;
    if (gcRe.test(l.text)) out.gcCount++;
  }
  const mems = String(text || '').match(/(\d+)\s*MB\s*\/?\s*\d+\s*MB/g) || [];
  for (const s of mems) {
    const nums = s.match(/\d+/g);
    if (nums) out.memoryPeakMB = Math.max(out.memoryPeakMB, parseInt(nums[0], 10));
  }
  out.sampleCount = out.ticks.length;
  out.avgTickMs = out.ticks.length ? Math.round(out.ticks.reduce((a, b) => a + b, 0) / out.ticks.length * 100) / 100 : 0;
  out.maxTickMs = out.ticks.length ? Math.max.apply(null, out.ticks) : 0;
  return out;
}

function analyze(text, opts = {}) {
  const raw = String(text || '');
  const lines = raw.split(/\r?\n/).filter(Boolean).map(parseLine);
  const errors = lines.filter((l) => l.level === 'ERROR' || l.level === 'FATAL');
  const warns = lines.filter((l) => l.level === 'WARN');
  const clusters = cluster(errors.concat(warns), opts.minCount || 2);
  const tl = timeline(lines);
  const perf = performance(lines, raw);
  const first = lines[0] ? lines[0].time : '';
  const last = lines[lines.length - 1] ? lines[lines.length - 1].time : '';
  return {
    ok: true,
    lineCount: lines.length,
    timeSpan: { first, last },
    counts: { info: lines.filter((l) => l.level === 'INFO').length, warn: warns.length, error: errors.length },
    clusters, timeline: tl.slice(0, 100),
    performance: perf,
    topIssue: clusters.length ? clusters[0].sample : '',
    healthy: errors.length === 0,
  };
}

module.exports = { parseLine, cluster, timeline, performance, analyze };
