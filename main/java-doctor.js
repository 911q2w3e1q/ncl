'use strict';


function parseVersion(output) {
  const text = String(output || '');
  const out = { raw: text.trim(), major: 0, full: '', vendor: '', bits: 64 };
  let m = text.match(/(?:java|openjdk|temurin|zulu|graalvm)\s+version\s+"?([^"\r\n]+)"?/i);
  if (!m) m = text.match(/\b(1\.[89]|9|1[0-9]|2[0-9]|3[0-9])(?:[.\-_][^\s"]+)*/);
  if (m) {
    const v = m[1];
    out.full = v;
    if (/^1\.(\d+)/.test(v)) out.major = parseInt(v.match(/^1\.(\d+)/)[1], 10);
    else out.major = parseInt(v.split(/[.\-_]/)[0], 10);
  }
  if (/64-?[Bb]it|x86_64|amd64|aarch64/i.test(text)) out.bits = 64;
  else if (/32-?[Bb]it/i.test(text)) out.bits = 32;
  const vm = text.match(/OpenJDK|Java HotSpot|Eclipse Temurin|Zulu|GraalVM/i);
  if (vm) out.vendor = vm[0];
  return out;
}

function javaFromVersion(versionJSON) {
  if (versionJSON == null) return null;
  if (typeof versionJSON === 'number' || /^\d+$/.test(String(versionJSON).trim())) {
    const n = parseInt(versionJSON, 10);
    return n >= 8 && n <= 100 ? { major: n, reason: `版本清单要求 Java ${n}` } : null;
  }
  if (typeof versionJSON === 'object') {
    const jv = versionJSON.javaVersion || versionJSON;
    const n = parseInt(jv.majorVersion || jv.major || 0, 10);
    if (n >= 8 && n <= 100) return { major: n, reason: `版本清单 javaVersion 要求 Java ${n}` };
  }
  return null;
}

function requiredJava(mcVersion, versionJSON) {
  const fromJson = javaFromVersion(versionJSON);
  if (fromJson) return fromJson;
  const v = String(mcVersion || '');
  const m = v.match(/(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!m) return { major: 8, reason: '无法识别版本，按最低要求 Java 8 处理' };
  const first = parseInt(m[1], 10);
  const minor = first === 1 ? parseInt(m[2], 10) : first;
  const patch = first === 1 ? (m[3] ? parseInt(m[3], 10) : 0) : parseInt(m[2], 10);
  if (minor > 20 || (minor === 20 && patch >= 5)) return { major: 21, reason: `${v} 需要 Java 21+` };
  if (minor >= 18) return { major: 17, reason: `${v} 需要 Java 17+` };
  if (minor === 17) return { major: 16, reason: `${v} 需要 Java 16+，推荐 Java 17` };
  if (minor >= 13) return { major: 8, reason: `1.${minor} 可用 Java 8，Java 17+ 兼容性更好` };
  return { major: 8, reason: `1.${minor} 使用 Java 8` };
}

function loaderJava(loader, loaderVersion) {
  const l = String(loader || '').toLowerCase();
  if (l === 'neoforge') return { major: 21, reason: 'NeoForge 需要 Java 21' };
  if (l === 'forge') {
    const m = String(loaderVersion || '').match(/(\d+)/);
    const n = m ? parseInt(m[1], 10) : 0;
    if (n >= 48) return { major: 21, reason: 'Forge 48+ 需要 Java 21' };
    if (n >= 43) return { major: 17, reason: 'Forge 43+ 需要 Java 17' };
    return { major: 8, reason: 'Forge 老版本可用 Java 8' };
  }
  if (l === 'fabric' || l === 'quilt') return { major: 17, reason: 'Fabric/Quilt 推荐 Java 17+' };
  return null;
}

function diagnose(javaInfo, mcVersion, loader, loaderVersion, versionJSON) {
  const java = javaInfo.major ? javaInfo : parseVersion(javaInfo.raw || javaInfo.output || '');
  const need = requiredJava(mcVersion, versionJSON);
  const lneed = loaderJava(loader, loaderVersion);
  const required = lneed && lneed.major > need.major ? lneed : need;
  const warnings = [];
  const tips = [];

  if (!java.major) {
    warnings.push({ level: 'high', msg: '无法解析 Java 版本，请确认路径指向 java.exe' });
  } else {
    if (java.major < required.major) {
      warnings.push({ level: 'high', msg: `当前 Java ${java.major}，但 ${mcVersion || '游戏'} 需要 Java ${required.major}+` });
    } else if (java.major > required.major + 4) {
      tips.push(`Java ${java.major} 远高于所需的 ${required.major}，某些老模组可能不兼容`);
    }
    if (java.bits === 32) {
      warnings.push({ level: 'high', msg: '检测到 32 位 Java，无法分配超过 1.5GB 内存，建议换 64 位' });
    }
  }
  if (lneed && java.major && java.major < lneed.major) {
    warnings.push({ level: 'high', msg: `${loader} 要求 Java ${lneed.major}+，当前 ${java.major}` });
  }
  tips.push(required.reason);
  if (lneed && lneed.major > need.major) tips.push(lneed.reason);

  return {
    ok: true,
    java: { major: java.major, full: java.full, vendor: java.vendor, bits: java.bits },
    requirement: required,
    compatible: java.major >= required.major && java.bits === 64,
    warnings, tips,
    jdkDownload: `https://www.java.com/download/`,
  };
}

function supportedJavas() {
  return [
    { major: 8, label: 'Java 8', note: '老版本 1.16.5 及以下' },
    { major: 17, label: 'Java 17', note: '1.18 ~ 1.20.4，兼容性最好' },
    { major: 21, label: 'Java 21', note: '1.20.5+ / NeoForge' },
  ];
}

module.exports = { parseVersion, requiredJava, loaderJava, diagnose, supportedJavas };
