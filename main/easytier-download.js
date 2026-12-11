'use strict';

const path = require('path');
const fs = require('fs');

const API_LATEST = 'https://api.github.com/repos/EasyTier/EasyTier/releases/latest';
const RELEASE_BASE = 'https://github.com/EasyTier/EasyTier/releases/download';
const FALLBACK_VERSION = 'v2.6.4';

function platformKey() {
  if (process.platform === 'win32') return 'windows';
  if (process.platform === 'darwin') return 'macos';
  return 'linux';
}

function archKey() {
  const a = String(process.arch || '').toLowerCase();
  if (a === 'x64' || a === 'amd64') return 'x86_64';
  if (a === 'ia32' || a === 'x86') return 'i686';
  if (a === 'arm64') return 'aarch64';
  if (a === 'arm') return 'arm';
  return 'x86_64';
}

function assetName(version, platform, arch) {
  const v = String(version || FALLBACK_VERSION).replace(/^v/, '');
  const p = platform || platformKey();
  const a = arch || archKey();
  let archPart = a;
  if (p === 'windows' && a === 'i686') archPart = 'i686';
  else if (p === 'windows' && a === 'aarch64') archPart = 'arm64';
  return `easytier-${p}-${archPart}-v${v}.zip`;
}

function assetUrl(version, platform, arch, name) {
  const v = String(version || FALLBACK_VERSION);
  const file = name || assetName(version, platform, arch);
  return `${RELEASE_BASE}/${encodeURIComponent(v)}/${file}`;
}

async function latestVersion(fetchJSON) {
  try {
    const d = await fetchJSON(API_LATEST, 2);
    const tag = d && (d.tag_name || d.tagName);
    if (typeof tag === 'string' && /^v?\d+\.\d+\.\d+/.test(tag)) return tag;
  } catch {}
  return FALLBACK_VERSION;
}

function findBinary(dir, base) {
  const names = process.platform === 'win32' ? [`${base}.exe`, base] : [base, `${base}.exe`];
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const full = path.join(cur, e.name);
      if (e.isDirectory()) { stack.push(full); continue; }
      if (names.includes(e.name)) return full;
    }
  }
  return '';
}

function installDir(launcherDir) {
  const platform = platformKey();
  return path.join(String(launcherDir || process.cwd()), 'easytier', platform);
}

async function installEasyTier(opts = {}) {
  const fetchJSON = opts.fetchJSON;
  const downloadFile = opts.downloadFile;
  const extractZip = opts.extractZip;
  const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};
  if (typeof fetchJSON !== 'function' || typeof downloadFile !== 'function' || typeof extractZip !== 'function') {
    return { ok: false, error: '安装组件所需的下载通道不可用' };
  }
  const version = opts.version || await latestVersion(fetchJSON);
  const platform = platformKey();
  const arch = archKey();
  const name = assetName(version, platform, arch);
  const url = assetUrl(version, platform, arch, name);
  const destDir = opts.targetDir || installDir(opts.launcherDir);
  try { fs.mkdirSync(destDir, { recursive: true }); } catch (e) {
    return { ok: false, error: '无法创建组件目录：' + e.message };
  }
  const zipPath = path.join(destDir, name);
  onProgress({ stage: 'easytier', message: `下载 EasyTier ${version}（约 31 MB）…`, percent: 0, speed: 0 });
  try {
    await downloadFile(url, zipPath, {
      retries: 3,
      onProgress: (p) => onProgress({
        stage: 'easytier',
        message: `下载 EasyTier ${version} ${p.percent || 0}%`,
        percent: p.total ? Math.round((p.loaded / p.total) * 100) : (p.percent || 0),
        speed: p.speed || 0,
      }),
    });
  } catch (e) {
    return { ok: false, error: `下载 EasyTier 失败：${e.message || String(e)}` };
  }
  const unpackDir = path.join(destDir, '.unpack-' + Date.now().toString(36));
  try {
    onProgress({ stage: 'easytier', message: '解压 EasyTier 组件…', percent: 95, speed: 0 });
    await extractZip(zipPath, unpackDir);
    const core = findBinary(unpackDir, 'easytier-core');
    const cli = findBinary(unpackDir, 'easytier-cli');
    if (!core || !cli) {
      return { ok: false, error: '组件包内未找到 easytier-core / easytier-cli，未做更改' };
    }
    for (const src of [core, cli]) {
      const dst = path.join(destDir, path.basename(src));
      try { if (fs.existsSync(dst)) fs.unlinkSync(dst); } catch {}
      fs.copyFileSync(src, dst);
      try { fs.chmodSync(dst, 0o755); } catch {}
    }
    onProgress({ stage: 'easytier', message: 'EasyTier 组件安装完成', percent: 100, speed: 0 });
    return { ok: true, version, platform, arch, dir: destDir, core: path.join(destDir, path.basename(core)), cli: path.join(destDir, path.basename(cli)) };
  } catch (e) {
    return { ok: false, error: `解压 EasyTier 失败：${e.message || String(e)}` };
  } finally {
    try { fs.rmSync(unpackDir, { recursive: true, force: true }); } catch {}
    try { if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath); } catch {}
  }
}

module.exports = {
  API_LATEST,
  FALLBACK_VERSION,
  platformKey,
  archKey,
  assetName,
  assetUrl,
  latestVersion,
  findBinary,
  installDir,
  installEasyTier,
};
