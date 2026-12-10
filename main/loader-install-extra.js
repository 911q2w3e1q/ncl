'use strict';

const path = require('path');

const OPTIFINE_LIST = 'https://bmclapi2.bangbang93.com/optifine';
const LEGACY_FABRIC_META = 'https://meta.legacyfabric.net/v2';
const LEGACY_FABRIC_INSTALLER = 'https://maven.legacyfabric.net/net/legacyfabric/fabric-installer/0.11.1/fabric-installer-0.11.1.jar';
const LEGACY_FABRIC_INSTALLER_MIRROR = 'https://bmclapi2.bangbang93.com/maven/net/legacyfabric/fabric-installer/0.11.1/fabric-installer-0.11.1.jar';
const CLEANROOM_FORGE_INSTALLER = 'https://maven.cleanroommc.com/net/minecraftforge/forge/1.12.2-14.23.5.2847/forge-1.12.2-14.23.5.2847-installer.jar';
const CLEANROOM_UNIVERSAL = 'https://maven.cleanroommc.com/com/cleanroommc/cleanroom/1.12.2/cleanroom-1.12.2-universal.jar';
const LITELOADER_MIRROR = 'https://mirrors.qlu.edu.cn/bmclapi/com/mumfrey/liteloader';
const LITELOADER_VERSIONS_URL = `${LITELOADER_MIRROR}/versions.json`;

const ONE_CLICK = { optifine: 1, legacyfabric: 1, cleanroom: 1, liteloader: 1 };

function sortVersionsDesc(vers) {
  const key = (v) => {
    const stable = !/beta|alpha|pre|rc|snapshot/i.test(String(v)) ? 1 : 0;
    const nums = String(v).replace(/[^\d.]/g, ' ').trim().split(/[\s.]+/).filter(Boolean).map(Number);
    return [stable, nums];
  };
  return [...new Set(vers)].sort((a, b) => {
    const ka = key(a), kb = key(b);
    if (ka[0] !== kb[0]) return kb[0] - ka[0];
    const n = Math.max(ka[1].length, kb[1].length);
    for (let i = 0; i < n; i++) {
      const d = (kb[1][i] || 0) - (ka[1][i] || 0);
      if (d) return d;
    }
    return String(a).localeCompare(String(b));
  });
}

function isOneClick(kind) { return !!ONE_CLICK[String(kind || '').toLowerCase().replace(/[^a-z]/g, '')]; }

async function listOptiFineVersions(mc, fetchJSON) {
  try {
    const d = await fetchJSON(`${OPTIFINE_LIST}/${encodeURIComponent(mc)}`, 2);
    if (!Array.isArray(d)) return [];
    return d.map((x) => ({
      patch: String(x.patch || ''),
      type: String(x.type || ''),
      fileName: String(x.filename || ''),
      forge: String(x.forge || ''),
    })).filter((x) => x.patch && x.type).sort((a, b) => b.patch.localeCompare(a.patch));
  } catch { return []; }
}

async function optiFineInstallerUrl(kind, mc, version, fetchJSON) {
  if (kind === 'optifine') {
    const v = String(version || '');
    if (!v) return null;
    const sep = v.lastIndexOf('_');
    if (sep > 0) return `${OPTIFINE_LIST}/${encodeURIComponent(mc)}/${encodeURIComponent(v.slice(0, sep))}/${encodeURIComponent(v.slice(sep + 1))}`;
    return `${OPTIFINE_LIST}/${encodeURIComponent(mc)}/${encodeURIComponent(v)}`;
  }
  return null;
}

async function listLegacyFabricVersions(mc, fetchJSON) {
  try {
    const d = await fetchJSON(`${LEGACY_FABRIC_META}/versions/loader/${encodeURIComponent(mc)}`, 2);
    if (!Array.isArray(d)) return [];
    return sortVersionsDesc(d.map((x) => x && x.loader && x.loader.version).filter(Boolean));
  } catch { return []; }
}

function installerUrls(kind, mc, ver) {
  if (kind === 'legacyfabric') {
    return [
      LEGACY_FABRIC_INSTALLER,
      LEGACY_FABRIC_INSTALLER_MIRROR,
    ];
  }
  if (kind === 'cleanroom') {
    return [
      CLEANROOM_FORGE_INSTALLER,
      CLEANROOM_UNIVERSAL,
    ];
  }
  return [];
}

async function listVersions(kind, mc, fetchJSON) {
  const k = String(kind || '').toLowerCase().replace(/[^a-z]/g, '');
  if (k === 'optifine') {
    const vs = await listOptiFineVersions(mc, fetchJSON);
    return vs.map((x) => `${x.type}_${x.patch}`);
  }
  if (k === 'legacyfabric') return await listLegacyFabricVersions(mc, fetchJSON);
  if (k === 'cleanroom') return ['1.12.2'];
  return [];
}

function optiFineJarName(mc, version) {
  const v = String(version || '').replace(/[^A-Za-z0-9_.-]/g, '_');
  return `OptiFine_${mc}_${v}.jar`;
}

function parseArtifact(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const file = String(entry.file || '');
  if (!file) return null;
  const stream = String(entry.stream || 'RELEASE');
  const md5 = String(entry.md5 || '');
  const version = String(entry.version || '');
  const tweakClass = String(entry.tweakClass || 'com.mumfrey.liteloader.launch.LiteLoaderTweaker');
  const libs = Array.isArray(entry.libraries) ? entry.libraries.map((l) => String(l && l.name || l || '')).filter(Boolean) : [];
  return { file, stream, md5, version, tweakClass, libraries: libs };
}

function latestArtifact(catalog, mc) {
  const node = catalog && catalog.versions && catalog.versions[mc];
  if (!node) return null;
  const art = node.artefacts && node.artefacts['com.mumfrey:liteloader'];
  const snap = node.snapshots && node.snapshots['com.mumfrey:liteloader'];
  const bag = art && Object.keys(art).length ? art : snap;
  if (!bag || typeof bag !== 'object') return null;
  if (bag.latest) {
    const a = parseArtifact(bag.latest);
    if (a) return a;
  }
  const parsed = Object.keys(bag).map((k) => parseArtifact(bag[k])).filter(Boolean);
  parsed.sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0));
  return parsed[0] || null;
}

function liteloaderJarUrl(mc, artifact) {
  if (!artifact || !artifact.file) return null;
  const folder = artifact.stream === 'SNAPSHOT' ? `${mc}-SNAPSHOT` : mc;
  return `${LITELOADER_MIRROR}/${folder}/${artifact.file}`;
}

function buildLiteLoaderProfile(catalog, mc) {
  const art = latestArtifact(catalog, mc);
  if (!art) return null;
  const jarUrl = liteloaderJarUrl(mc, art);
  if (!jarUrl) return null;
  const pathFor = (name) => {
    const p = String(name || '').split(':');
    if (p.length < 3) return null;
    return `${p[0].replace(/\./g, '/')}/${p[1]}/${p[2]}/${p[1]}-${p[2]}.jar`;
  };
  const libraries = [];
  const mavenCentral = 'https://repo1.maven.org/maven2';
  const mojangLibs = 'https://libraries.minecraft.net';
  const launchwrapper = art.libraries.find((n) => /^net\.minecraft:launchwrapper:/.test(n)) || 'net.minecraft:launchwrapper:1.12';
  const asm = art.libraries.find((n) => /^org\.ow2\.asm:asm-all:/.test(n)) || 'org.ow2.asm:asm-all:5.0.3';
  for (const name of [launchwrapper, asm]) {
    const libPath = pathFor(name);
    if (!libPath) continue;
    const base = /^net\.minecraft:/.test(name) ? mojangLibs : mavenCentral;
    libraries.push({ name, downloads: { artifact: { path: libPath, url: `${base}/${libPath}` } } });
  }
  const llPath = pathFor(`com.mumfrey:liteloader:${art.version || art.file}`);
  libraries.push({
    name: `com.mumfrey:liteloader:${art.version || 'latest'}`,
    downloads: { artifact: { path: llPath || `com/mumfrey/liteloader/${art.version || 'latest'}/liteloader.jar`, url: jarUrl } },
  });
  return {
    id: `liteloader-${art.version || 'latest'}-${mc}`,
    inheritsFrom: mc,
    mainClass: 'net.minecraft.launchwrapper.Launch',
    arguments: { game: ['--tweakClass', art.tweakClass] },
    libraries,
    _liteloader: true,
  };
}

async function fetchLiteLoaderCatalog(fetchJSON) {
  try { return await fetchJSON(LITELOADER_VERSIONS_URL, 2); }
  catch (e) { return null; }
}

function liteloaderSupported(catalog) {
  const out = [];
  const vers = catalog && catalog.versions || {};
  for (const mc of Object.keys(vers)) {
    const a = latestArtifact(catalog, mc);
    if (a && a.file) out.push(mc);
  }
  return out.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

module.exports = {
  LITELOADER_MIRROR,
  LITELOADER_VERSIONS_URL,
  parseArtifact,
  latestArtifact,
  liteloaderJarUrl,
  buildLiteLoaderProfile,
  fetchLiteLoaderCatalog,
  liteloaderSupported,
  isOneClick,
  listVersions,
  listOptiFineVersions,
  optiFineInstallerUrl,
  listLegacyFabricVersions,
  installerUrls,
  optiFineJarName,
  sortVersionsDesc,
  OPTIFINE_LIST,
  LEGACY_FABRIC_META,
};
