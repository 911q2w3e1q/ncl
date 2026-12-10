'use strict';

const path = require('path');

const OPTIFINE_LIST = 'https://bmclapi2.bangbang93.com/optifine';
const LEGACY_FABRIC_META = 'https://meta.legacyfabric.net/v2';
const LEGACY_FABRIC_INSTALLER = 'https://maven.legacyfabric.net/net/legacyfabric/fabric-installer/0.11.1/fabric-installer-0.11.1.jar';
const LEGACY_FABRIC_INSTALLER_MIRROR = 'https://bmclapi2.bangbang93.com/maven/net/legacyfabric/fabric-installer/0.11.1/fabric-installer-0.11.1.jar';
const CLEANROOM_FORGE_INSTALLER = 'https://maven.cleanroommc.com/net/minecraftforge/forge/1.12.2-14.23.5.2847/forge-1.12.2-14.23.5.2847-installer.jar';
const CLEANROOM_UNIVERSAL = 'https://maven.cleanroommc.com/com/cleanroommc/cleanroom/1.12.2/cleanroom-1.12.2-universal.jar';

const ONE_CLICK = { optifine: 1, legacyfabric: 1, cleanroom: 1 };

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

module.exports = {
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
