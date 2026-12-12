'use strict';
const crypto = require('crypto');

function randSeed() {
  const n = crypto.randomBytes(6).readUIntBE(0, 6);
  return String(n > 0x7fffffffffff ? n - 0x1000000000000 : n);
}

function seedFromText(text) {
  const s = String(text == null ? '' : text);
  const h = crypto.createHash('sha256').update(s, 'utf8').digest();
  return String(h.readInt32BE(0));
}

function overworldToNether(x, z) {
  return { x: Math.floor(Number(x) / 8), z: Math.floor(Number(z) / 8) };
}

function netherToOverworld(x, z) {
  return { x: Math.round(Number(x) * 8), z: Math.round(Number(z) * 8) };
}

function toChunk(x, z) {
  return { cx: Math.floor(Number(x) / 16), cz: Math.floor(Number(z) / 16) };
}

function toRegion(x, z) {
  const cx = Math.floor(Number(x) / 16);
  const cz = Math.floor(Number(z) / 16);
  return { rx: Math.floor(cx / 32), rz: Math.floor(cz / 32), file: `r.${Math.floor(cx / 32)}.${Math.floor(cz / 32)}.mca`, inRegionX: ((cx % 32) + 32) % 32, inRegionZ: ((cz % 32) + 32) % 32 };
}

function distance2d(x1, z1, x2, z2) {
  const dx = Number(x2) - Number(x1);
  const dz = Number(z2) - Number(z1);
  return Math.round(Math.sqrt(dx * dx + dz * dz) * 100) / 100;
}

function distance3d(x1, y1, z1, x2, y2, z2) {
  const dx = Number(x2) - Number(x1);
  const dy = Number(y2) - Number(y1);
  const dz = Number(z2) - Number(z1);
  return Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) * 100) / 100;
}

const TPS = 20;

function ticksFromDuration(days, hours, minutes, seconds) {
  const d = Number(days) || 0;
  const h = Number(hours) || 0;
  const m = Number(minutes) || 0;
  const s = Number(seconds) || 0;
  const secondsTotal = ((d * 24 + h) * 60 + m) * 60 + s;
  return Math.round(secondsTotal * TPS);
}

function durationFromTicks(ticks) {
  let totalSeconds = Math.floor((Number(ticks) || 0) / TPS);
  const days = Math.floor(totalSeconds / 86400);
  totalSeconds -= days * 86400;
  const hours = Math.floor(totalSeconds / 3600);
  totalSeconds -= hours * 3600;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds - minutes * 60;
  return { days, hours, minutes, seconds, mcDays: Math.floor((Number(ticks) || 0) / 24000) };
}

function ticksToMcClock(ticks) {
  const t = ((Number(ticks) || 0) % 24000 + 24000) % 24000;
  const totalMinutes = Math.floor((t / 1000 + 6) * 60) % 1440;
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function levelToXp(level) {
  const L = Math.max(0, Math.floor(Number(level) || 0));
  if (L <= 15) return L * L + 6 * L;
  if (L <= 31) return Math.floor(2.5 * L * L - 40.5 * L + 360);
  return Math.floor(4.5 * L * L - 162.5 * L + 2220);
}

function xpToLevel(totalXp) {
  const xp = Math.max(0, Number(totalXp) || 0);
  let lo = 0;
  let hi = 100000;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (levelToXp(mid) <= xp) lo = mid; else hi = mid - 1;
  }
  return lo;
}

function colorToSection(text) {
  return String(text == null ? '' : text).replace(/&([0-9a-fk-or])/gi, (m, c) => '\u00a7' + c.toLowerCase());
}

function sectionToColor(text) {
  return String(text == null ? '' : text).replace(/\u00a7([0-9a-fk-or])/gi, (m, c) => '&' + c.toLowerCase());
}

function parseServerAddress(input) {
  const raw = String(input == null ? '' : input).trim();
  if (!raw || /[\s/]/.test(raw)) return { ok: false, error: '地址不能为空或包含空格' };
  let host = raw;
  let port = 25565;
  const ipv6 = raw.startsWith('[');
  if (ipv6) {
    const close = raw.indexOf(']');
    if (close < 0) return { ok: false, error: 'IPv6 地址缺少右方括号' };
    host = raw.slice(1, close);
    const rest = raw.slice(close + 1);
    if (rest) {
      if (!rest.startsWith(':')) return { ok: false, error: '端口格式错误' };
      port = Number(rest.slice(1));
    }
  } else {
    const idx = raw.lastIndexOf(':');
    if (idx >= 0) {
      if (idx === 0 || !/^\d+$/.test(raw.slice(idx + 1))) return { ok: false, error: '端口格式错误' };
      host = raw.slice(0, idx);
      port = Number(raw.slice(idx + 1));
    }
  }
  if (!host) return { ok: false, error: '主机名不能为空' };
  if (!Number.isInteger(port) || port < 1 || port > 65535) return { ok: false, error: '端口需在 1-65535 之间' };
  return { ok: true, host, port, address: `${ipv6 ? '[' + host + ']' : host}:${port}`, ipv6 };
}

function compareVersion(a, b) {
  const parse = (v) => String(v == null ? '' : v).trim().match(/\d+/g)?.map(Number) || [];
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function base64Encode(text) {
  return Buffer.from(String(text == null ? '' : text), 'utf8').toString('base64');
}

function base64Decode(text) {
  try {
    return Buffer.from(String(text == null ? '' : text), 'base64').toString('utf8');
  } catch (e) {
    return '';
  }
}

function hashText(text, algo) {
  const a = ['sha256', 'sha1', 'md5'].includes(String(algo || '').toLowerCase()) ? String(algo).toLowerCase() : 'sha256';
  return crypto.createHash(a).update(String(text == null ? '' : text), 'utf8').digest('hex');
}

function jvmMemoryAdvice(totalGb) {
  const g = Math.max(1, Number(totalGb) || 8);
  const xmxGb = Math.max(1, Math.floor(g * 0.5));
  const xmsGb = Math.max(1, Math.min(2, Math.floor(xmxGb / 2)));
  return { xmx: `-Xmx${xmxGb}G`, xms: `-Xms${xmsGb}G`, xmxGb, xmsGb, args: `${xmsGb >= 1 ? `-Xms${xmsGb}G` : ''} ${`-Xmx${xmxGb}G`}`.trim() };
}

const EXIT_CODES = {
  '0': '正常退出',
  '1': '一般错误，查看日志定位',
  '-1': '被强制终止',
  '2': 'Java 参数错误',
  '255': '崩溃或端口被占用',
  '137': '内存不足被系统杀掉（OOM）',
  '143': '收到终止信号（SIGTERM）',
  '9': '收到强制终止信号（SIGKILL）',
};

function explainExitCode(code) {
  const c = String(code == null ? '' : code);
  return { code: c, meaning: EXIT_CODES[c] || '未知退出码，请查日志', known: Object.prototype.hasOwnProperty.call(EXIT_CODES, c) };
}

function newUuid() {
  try { return crypto.randomUUID(); } catch (e) {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = crypto.randomBytes(1)[0] & 15;
      const v = c === 'x' ? r : (r & 3) | 8;
      return v.toString(16);
    });
  }
}

function formatBytes(bytes) {
  const n = Math.max(0, Number(bytes) || 0);
  if (n >= 1073741824) return `${(n / 1073741824).toFixed(2)} GB`;
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

function parseBytes(text) {
  const m = String(text == null ? '' : text).trim().match(/^([\d.]+)\s*(gb|mb|kb|b)?$/i);
  if (!m) return 0;
  const n = Number(m[1]) || 0;
  const u = (m[2] || 'b').toLowerCase();
  const mul = u === 'gb' ? 1073741824 : u === 'mb' ? 1048576 : u === 'kb' ? 1024 : 1;
  return Math.round(n * mul);
}

const TOOLS = [
  { key: 'randSeed', name: '随机世界种子', desc: '生成 64 位以内的 Minecraft 世界种子' },
  { key: 'seedFromText', name: '文字转种子', desc: '把任意文字稳定映射成数字种子' },
  { key: 'coord', name: '坐标换算', desc: '主世界↔地狱、区块、区域文件、距离' },
  { key: 'tick', name: 'Tick / 时间换算', desc: '游戏刻与现实时间、MC 时钟互换' },
  { key: 'xp', name: '经验等级换算', desc: '等级与经验球累计值互换' },
  { key: 'color', name: '颜色代码转换', desc: '& 与 § 颜色代码互转' },
  { key: 'server', name: '服务器地址解析', desc: '校验并规范化 IP/域名:端口' },
  { key: 'version', name: '版本号比较', desc: '按数字段比较两个版本号大小' },
  { key: 'base64', name: 'Base64 编解码', desc: 'UTF-8 安全的编码与解码' },
  { key: 'hash', name: '文本哈希', desc: 'SHA256 / SHA1 / MD5 摘要' },
  { key: 'jvm', name: 'JVM 内存建议', desc: '按物理内存给出 -Xmx/-Xms' },
  { key: 'exitcode', name: '退出码速查', desc: '解释游戏崩溃退出码含义' },
  { key: 'uuid', name: 'UUID 生成器', desc: '生成 v4 随机 UUID' },
  { key: 'bytes', name: '容量换算', desc: '字节与 KB/MB/GB 互转' },
];

module.exports = {
  TPS,
  TOOLS,
  randSeed,
  seedFromText,
  overworldToNether,
  netherToOverworld,
  toChunk,
  toRegion,
  distance2d,
  distance3d,
  ticksFromDuration,
  durationFromTicks,
  ticksToMcClock,
  levelToXp,
  xpToLevel,
  colorToSection,
  sectionToColor,
  parseServerAddress,
  compareVersion,
  base64Encode,
  base64Decode,
  hashText,
  jvmMemoryAdvice,
  explainExitCode,
  newUuid,
  formatBytes,
  parseBytes,
};
