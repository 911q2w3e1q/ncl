'use strict';


const path = require('path');

function buildTargets(vjson, deps, opts = {}) {
  const P = deps.paths();
  const id = vjson.id;
  const out = [];
  const BMCL = deps.BMCLAPI || 'https://bmclapi2.bangbang93.com';

  const client = vjson.downloads && vjson.downloads.client;
  if (client) {
    out.push({
      kind: 'client', label: `客户端 ${id}.jar`,
      dest: path.join(P.versions, id, `${id}.jar`),
      sha1: client.sha1 || '', size: client.size || 0,
      urls: [client.url].filter(Boolean),
    });
  }

  const logFile = vjson.logging && vjson.logging.client && vjson.logging.client.file;
  if (logFile) {
    out.push({
      kind: 'logging', label: '日志配置 log4j2.xml',
      dest: path.join(P.versions, id, 'log4j2.xml'),
      sha1: logFile.sha1 || '', size: logFile.size || 0,
      urls: [logFile.url].filter(Boolean),
    });
  }

  const os = deps.osName();
  for (const { lib, artifact, mirrors } of deps.applicableLibraries(vjson)) {
    const artPath = String(artifact.path || '');
    if (!artPath) continue;
    const dest = path.resolve(P.libraries, artPath);
    const root = path.resolve(P.libraries);
    if (dest !== root && !dest.startsWith(root + path.sep)) continue;
    out.push({
      kind: 'library', label: `依赖库 ${lib.name || artPath}`,
      dest, sha1: artifact.sha1 || '', size: artifact.size || 0,
      urls: (mirrors && mirrors.length ? mirrors : [artifact.url]).filter(Boolean),
    });
    if (lib.natives && lib.natives[os]) {
      const cls = lib.downloads && lib.downloads.classifiers && lib.downloads.classifiers[lib.natives[os]];
      if (cls && cls.path) {
        const ndest = path.resolve(P.libraries, String(cls.path));
        if (ndest !== root && ndest.startsWith(root + path.sep)) {
          out.push({
            kind: 'library', label: `原生库 ${lib.name || cls.path}`,
            dest: ndest, sha1: cls.sha1 || '', size: cls.size || 0,
            urls: [cls.url, `${BMCL}/maven/${cls.path}`].filter(Boolean),
          });
        }
      }
    }
  }

  const ai = vjson.assetIndex || {};
  const indexId = ai.id || vjson.assets || 'legacy';
  const indexFile = path.join(P.indexes, `${indexId}.json`);
  if (ai.url) {
    out.push({
      kind: 'index', label: `资源索引 ${indexId}`,
      dest: indexFile, sha1: ai.sha1 || '', size: 0,
      urls: [ai.url].filter(Boolean),
    });
  }

  if (opts.skipAssets) return out;
  const index = deps.loadJSON(indexFile, { objects: {} });
  for (const [name, obj] of Object.entries(index.objects || {})) {
    if (!obj || !obj.hash) continue;
    const h = obj.hash;
    out.push({
      kind: 'asset', label: `资源文件 ${name}`, name,
      dest: path.join(P.objects, h.slice(0, 2), h),
      sha1: '', verifySha1: h, size: obj.size || 0,
      urls: [`${BMCL}/assets/${h.slice(0, 2)}/${h}`, `https://resources.download.minecraft.net/${h.slice(0, 2)}/${h}`],
    });
  }

  return out;
}

async function check(vjson, deps, opts = {}) {
  const deep = !!opts.deep;
  const targets = buildTargets(vjson, deps, { skipAssets: !!opts.skipAssets });
  const missing = [];
  const corrupted = [];
  let checked = 0;

  await deps.mapLimit(targets, 12, async (t) => {
    checked++;
    let st = null;
    try { st = await deps.stat(t.dest); } catch { st = null; }
    if (!st || !st.isFile() || st.size <= 0) { missing.push(strip(t)); return; }
    if (t.size && st.size !== t.size) { corrupted.push({ ...strip(t), reason: 'size' }); return; }
    if (deep && t.sha1) {
      try {
        const got = await deps.sha1File(t.dest);
        if (got !== t.sha1) { corrupted.push({ ...strip(t), reason: 'sha1' }); return; }
      } catch { corrupted.push({ ...strip(t), reason: 'sha1' }); return; }
    }
  });

  return {
    ok: missing.length === 0 && corrupted.length === 0,
    total: targets.length,
    checked,
    missing,
    corrupted,
    issueCount: missing.length + corrupted.length,
  };
}

function strip(t) {
  return {
    kind: t.kind, label: t.label, dest: t.dest,
    sha1: t.sha1 || t.verifySha1 || '', size: t.size || 0,
    urls: t.urls, name: t.name,
  };
}

async function repair(issues, deps, onProgress) {
  const all = [...(issues.missing || []), ...(issues.corrupted || [])];
  if (!all.length) return { ok: true, total: 0, repaired: 0, failed: [], cancelled: false };
  const token = deps.beginInstall ? deps.beginInstall('integrity') : null;
  let done = 0, repaired = 0, cancelled = false;
  const failed = [];
  try {
    for (const t of all) {
      if (token && deps.isCancelled && deps.isCancelled(token)) { cancelled = true; break; }
      if (t.kind === 'corrupted') { try { deps.unlink(t.dest); } catch {} }
      let lastErr = null;
      for (const url of (t.urls || [])) {
        if (!url) continue;
        try {
          await deps.downloadFile(url, t.dest, {
            sha1: t.sha1 || undefined,
            token,
            onProgress: onProgress ? (p) => onProgress({ phase: 'download', label: t.label, file: p.file, percent: p.percent || 0, speed: p.speed || 0 }) : undefined,
          });
          lastErr = null;
          break;
        } catch (e) {
          if (e && e.cancelled) { cancelled = true; break; }
          lastErr = e;
        }
      }
      if (cancelled) break;
      if (lastErr) failed.push({ label: t.label, dest: t.dest, error: lastErr.message || String(lastErr) });
      else repaired++;
      done++;
      if (onProgress) onProgress({ phase: 'item', label: t.label, done, total: all.length, repaired, percent: Math.round((done / all.length) * 100) });
    }
  } catch (e) {
    if (e && (e.cancelled || (token && deps.isCancelled && deps.isCancelled(token)))) cancelled = true;
    else failed.push({ label: '完整性修复', dest: '', error: e.message || String(e) });
  } finally {
    if (token && deps.endInstall) deps.endInstall(token);
  }
  return { ok: !cancelled && failed.length === 0, total: all.length, repaired, failed, cancelled };
}

module.exports = { buildTargets, check, repair, strip };
