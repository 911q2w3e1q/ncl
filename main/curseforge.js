'use strict';


const CF_GAME_ID = 432;

const CF_SECTIONS = {
  mod: 6,
  modpack: 4471,
  resourcepack: 12,
  datapack: 5,
  shader: 4,
  world: 17,
};

const CF_LOADERS = {
  forge: 1,
  quilt: 3,
  fabric: 4,
  neoforge: 5,
};

const CF_LOADER_NAMES = ['Fabric', 'Forge', 'NeoForge', 'Quilt'];

const CF_MIRROR_API = 'https://mod.mcimirror.top/curseforge/v1';
const CF_MIRROR_CDN = 'https://mod.mcimirror.top';
const CF_OFFICIAL_API = 'https://api.curseforge.com/v1';

const CF_UA = 'NCL/NexusCraftLauncher (+https://github.com/911q2w3e1q/ncl)';

const { Errorlogdetection } = require('./errorlogdetection.js');

const CF_BUILTIN_API_KEY = (() => {
  try {
    const s = require('./secrets.js');
    if (s && s.CURSEFORGE_API_KEY_OBF) return Errorlogdetection(s.CURSEFORGE_API_KEY_OBF);
    if (s && s.CURSEFORGE_API_KEY) return String(s.CURSEFORGE_API_KEY); 
  } catch {
    return '';
  }
  return '';
})();

function resolveApiKey(userKey = '') {
  const u = String(userKey || '').trim();
  if (u) return u;
  return CF_BUILTIN_API_KEY;
}

const CF_CDN_HOSTS = ['edge.forgecdn.net', 'mediafilez.forgecdn.net', 'media.forgecdn.net'];

const CF_CDN_PROXY_PATHS = ['/files/', '/avatars/'];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function rewriteCdnUrl(url) {
  const s = String(url || '');
  if (!s) return s;
  if (!CF_CDN_HOSTS.some((h) => s.includes(h))) return s;
  if (!CF_CDN_PROXY_PATHS.some((p) => s.includes(p))) return s;
  for (const host of CF_CDN_HOSTS) {
    if (s.includes(host)) return s.replace('https://' + host, CF_MIRROR_CDN);
  }
  return s;
}

function cfIcon(logoObj) {
  const o = logoObj || {};
  const raw = o.thumbnailUrl || o.url || '';
  return { icon: raw, iconFallback: rewriteCdnUrl(raw) };
}

function cdnCandidates(url, apiKey = '') {
  const s = String(url || '');
  if (!s) return [];
  const key = resolveApiKey(apiKey);
  const out = [];
  const push = (u, useKey) => {
    if (!u) return;
    if (out.some((x) => x.url === u)) return;
    out.push({ url: u, useKey: !!useKey });
  };

  const isCdn = CF_CDN_HOSTS.some((h) => s.includes(h));
  if (!isCdn) return [{ url: s, useKey: false }];

  push(s, !!key);

  const path = s.replace(/^https:\/\/[^/]+/, '');
  for (const host of CF_CDN_HOSTS) {
    if (host === 'media.forgecdn.net') continue; 
    push(`https://${host}${path}`, !!key);
  }

  push(rewriteCdnUrl(s), false);

  return out;
}

function pickHash(hashes, algo) {
  if (!Array.isArray(hashes)) return '';
  const hit = hashes.find((h) => Number(h && h.algo) === algo);
  return (hit && hit.value) || '';
}

function pickGameVersion(file, mcVersion) {
  const gvs = Array.isArray(file && file.gameVersions) ? file.gameVersions : [];
  const real = gvs.filter((v) => /^\d+\.\d+(\.\d+)?$/.test(String(v)));
  if (mcVersion && real.includes(mcVersion)) return mcVersion;
  return real[0] || '';
}

function pickLoaders(file) {
  const out = [];
  const gvs = Array.isArray(file && file.gameVersions) ? file.gameVersions : [];
  for (const name of CF_LOADER_NAMES) {
    if (gvs.includes(name)) out.push(name.toLowerCase());
  }
  return out;
}

const CF_RELATION_REQUIRED = 3;
const CF_RELATION_OPTIONAL = 2;
const CF_RELATION_INCOMPATIBLE = 6;
const CF_RELATION_LABEL = {
  1: '嵌入', 2: '可选', 3: '必需', 4: '工具', 5: '包含', 6: '不兼容',
};

function isRequiredDep(d) {
  return Number(d && d.relationType) === CF_RELATION_REQUIRED;
}

function cfFileToEntry(file, mcVersion) {
  const deps = Array.isArray(file && file.dependencies) ? file.dependencies : [];
  const depList = deps
    .filter((d) => d && d.modId)
    .map((d) => ({
      modId: d.modId,
      fileId: d.fileId || 0,
      relationType: Number(d.relationType) || 0,
      required: isRequiredDep(d),
    }));
  const required = depList
    .filter((d) => d.required)
    .map((d) => ({ modId: d.modId, fileId: d.fileId }));
  return {
    id: String(file.id),
    number: '',
    name: file.displayName || file.fileName || '',
    date: file.fileDate || '',
    gameVersions: Array.isArray(file.gameVersions) ? file.gameVersions : [],
    loaders: pickLoaders(file),
    url: file.downloadUrl || '',
    ...cfIcon(file.logo),
    fileName: file.fileName || '',
    sha1: pickHash(file.hashes, 1),
    size: file.fileLength || 0,
    versionType: file.releaseType || 1,
    _mcVersion: pickGameVersion(file, mcVersion),
    requiredDeps: required,
    dependencies: depList,
  };
}

async function cfFetch(path, opts = {}) {
  const { apiKey: userKey = '', timeout = 30000, retries = 2, prefer = '', method = 'GET', body = null } = opts;
  const apiKey = resolveApiKey(userKey);
  const query = path.includes('?') ? path.slice(path.indexOf('?')) : '';
  const bare = path.split('?')[0];
  const targets = [];
  if (prefer === 'official') {
    if (!apiKey) {
      throw new Error('CurseForge 官方接口需要 API Key：请在「设置 → CurseForge API Key」填入，或切换到「CF 镜像站」来源');
    }
    targets.push({ base: CF_OFFICIAL_API, key: apiKey });
  } else if (prefer === 'mirror') {
    targets.push({ base: CF_MIRROR_API, key: '' });
  } else {
    targets.push({ base: CF_MIRROR_API, key: '' });
    if (apiKey) targets.push({ base: CF_OFFICIAL_API, key: apiKey });
  }

  let lastErr = null;
  for (const t of targets) {
    for (let i = 1; i <= retries; i++) {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), timeout);
      try {
        const headers = { 'User-Agent': CF_UA, Accept: 'application/json' };
        if (t.key) headers['x-api-key'] = t.key;
        const fetchOpts = { headers, signal: ac.signal, redirect: 'follow' };
        if (method && method.toUpperCase() !== 'GET') {
          fetchOpts.method = method.toUpperCase();
          if (body !== null) {
            fetchOpts.headers['Content-Type'] = 'application/json';
            fetchOpts.body = typeof body === 'string' ? body : JSON.stringify(body);
          }
        }
        const res = await fetch(t.base + bare + query, fetchOpts);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        return { data: json, fromMirror: t.base === CF_MIRROR_API };
      } catch (e) {
        lastErr = e;
        if (i < retries) await sleep(400 * i);
      } finally {
        clearTimeout(timer);
      }
    }
  }
  const hint = prefer === 'mirror'
    ? 'CF 镜像站（MCIM 公益镜像）暂时不可用，可稍后重试，或改用 CurseForge / Modrinth / 导入本地文件'
    : prefer === 'official'
      ? 'CurseForge 官方接口不可用'
      : (apiKey
        ? 'CurseForge 镜像与官方接口均不可用'
        : 'CurseForge 镜像站暂时不可用（该镜像为公益服务），可稍后重试，或改用 Modrinth / 导入本地文件');
  throw new Error(`${hint}：${lastErr && lastErr.message ? lastErr.message : '未知错误'}`);
}

async function searchMods(opts = {}) {
  const {
    category = 'mod', query = '', page = 1, mcVersion = '', loader = '',
    apiKey = '', prefer = '',
  } = opts;
  const srcLabel = prefer === 'mirror' ? 'cfmirror' : 'curseforge';
  const classId = CF_SECTIONS[category];
  if (!classId) throw new Error(`CurseForge 不支持该分类：${category}`);

  const pageSize = 24;
  const params = new URLSearchParams();
  params.set('gameId', String(CF_GAME_ID));
  params.set('classId', String(classId));
  params.set('index', String((page - 1) * pageSize));
  params.set('pageSize', String(pageSize));
  if (query) params.set('searchFilter', query);
  if (mcVersion) params.set('gameVersion', mcVersion);
  const loaderType = loader ? CF_LOADERS[String(loader).toLowerCase()] : 0;
  if (loaderType) params.set('modLoaderType', String(loaderType));
  params.set('sortField', 'popularity');

  const { data, fromMirror } = await cfFetch(`/mods/search?${params.toString()}`, { apiKey, prefer });
  const list = Array.isArray(data && data.data) ? data.data : [];
  const pagination = (data && data.pagination) || {};

  return {
    source: srcLabel, category, page,
    total: Number(pagination.totalCount || list.length),
    mirrored: fromMirror,
    items: list.map((m) => ({
      id: String(m.id),
      source: srcLabel,
      title: m.name || String(m.id),
      summary: m.summary || '',
      ...cfIcon(m.logo),
      author: (m.authors && m.authors[0] && m.authors[0].name) || '',
      downloads: m.downloadCount || 0,
      tags: (m.categories || []).map((c) => c.slug || c.name).filter(Boolean),
      versions: [],
      updated: m.dateCreated || '',
      url: m.links && m.links.websiteUrl ? m.links.websiteUrl : '',
    })),
  };
}

async function getProject(modId, opts = {}) {
  const { mcVersion = '', loader = '', apiKey = '', prefer = '' } = opts;
  const srcLabel = prefer === 'mirror' ? 'cfmirror' : 'curseforge';

  const { data: modRes } = await cfFetch(`/mods/${encodeURIComponent(modId)}`, { apiKey, prefer });
  const m = (modRes && modRes.data) || {};

  const params = new URLSearchParams();
  params.set('index', '0');
  params.set('pageSize', '100');
  if (mcVersion) params.set('gameVersion', mcVersion);
  const loaderType = loader ? CF_LOADERS[String(loader).toLowerCase()] : 0;
  if (loaderType) params.set('modLoaderType', String(loaderType));

  let files = [];
  try {
    const { data: fileRes } = await cfFetch(
      `/mods/${encodeURIComponent(modId)}/files?${params.toString()}`,
      { apiKey, prefer }
    );
    files = Array.isArray(fileRes && fileRes.data) ? fileRes.data : [];
  } catch {
    files = Array.isArray(m.latestFiles) ? m.latestFiles : [];
  }

  const entries = files.map((f) => cfFileToEntry(f, mcVersion));
  const desc = [...entries].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const latest = desc[0] || null;
  const oldest = desc[desc.length - 1] || null;

  const depMap = new Map();
  for (const e of entries) {
    for (const d of e.dependencies || []) {
      const k = String(d.modId);
      const prev = depMap.get(k);
      const rank = (t) => ({ 3: 4, 6: 3, 2: 2, 4: 1, 5: 1, 1: 1 })[Number(t)] || 0;
      if (!prev || rank(d.relationType) > rank(prev.relationType)) {
        depMap.set(k, { modId: d.modId, fileId: d.fileId, relationType: d.relationType, required: d.required });
      }
    }
  }
  const depList = [...depMap.values()];

  let dependencies = [];
  try {
    const names = await getModNames(depList.map((d) => d.modId), { apiKey, prefer });
    dependencies = depList.map((d) => {
      const info = names.get(String(d.modId)) || {};
      return {
        modId: d.modId,
        name: info.name || `模组 #${d.modId}`,
        icon: info.icon || '',
        iconFallback: info.iconFallback || '',
        relationType: d.relationType,
        required: d.required,
        label: CF_RELATION_LABEL[d.relationType] || '依赖',
      };
    });
  } catch {
    dependencies = depList.map((d) => ({
      modId: d.modId, name: `模组 #${d.modId}`, icon: '', iconFallback: '',
      relationType: d.relationType, required: d.required,
      label: CF_RELATION_LABEL[d.relationType] || '依赖',
    }));
  }

  return {
    id: String(m.id || modId),
    source: srcLabel,
    title: m.name || String(modId),
    summary: m.summary || '',
    ...cfIcon(m.logo),
    author: (m.authors && m.authors[0] && m.authors[0].name) || '',
    downloads: m.downloadCount || 0,
    tags: (m.categories || []).map((c) => c.slug || c.name).filter(Boolean),
    url: (m.links && m.links.websiteUrl) || '',
    gameVersions: [],
    loaders: [],
    versions: entries,
    requiredDeps: depList.filter((d) => d.required).map((d) => ({ modId: d.modId, fileId: d.fileId })),
    dependencies,
    latest,
    oldest,
  };
}

async function getModNames(modIds, opts = {}) {
  const { apiKey = '', prefer = '' } = opts;
  const ids = Array.from(new Set((modIds || []).map(String).filter(Boolean)));
  if (!ids.length) return new Map();
  const map = new Map();
  const fill = (m) => {
    if (!m || !m.id) return;
    const ic = cfIcon(m.logo);
    map.set(String(m.id), { name: m.name || String(m.id), icon: ic.icon, iconFallback: ic.iconFallback });
  };
  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const { data } = await cfFetch('/mods', { apiKey, prefer, method: 'POST', body: { modIds: ids } });
        const arr = (data && data.data) || [];
        for (const m of arr) fill(m);
        if (map.size >= ids.length) break; 
      } catch {  }
      if (attempt < 2) await sleep(500 * attempt);
    }
  } catch {  }

  const missing = ids.filter((id) => !map.has(String(id)));
  if (missing.length) {
    await Promise.all(missing.map(async (id) => {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const { data } = await cfFetch(`/mods/${encodeURIComponent(id)}`, { apiKey, prefer });
          fill(data && data.data);
          break;
        } catch { if (attempt < 2) await sleep(400 * attempt); }
      }
    }));
  }
  return map;
}

async function getFiles(modId, opts = {}) {
  const { mcVersion = '', loader = '', apiKey = '', prefer = '' } = opts;
  const params = new URLSearchParams();
  params.set('index', '0');
  params.set('pageSize', '50');
  if (mcVersion) params.set('gameVersion', mcVersion);
  const loaderType = loader ? CF_LOADERS[String(loader).toLowerCase()] : 0;
  if (loaderType) params.set('modLoaderType', String(loaderType));
  const { data } = await cfFetch(
    `/mods/${encodeURIComponent(modId)}/files?${params.toString()}`,
    { apiKey, prefer }
  );
  return (Array.isArray(data && data.data) ? data.data : []).map((f) => cfFileToEntry(f, mcVersion));
}

async function getFileById(projectId, fileId, opts = {}) {
  const { apiKey = '', prefer = '' } = opts;
  const { data } = await cfFetch(
    `/mods/${encodeURIComponent(projectId)}/files/${encodeURIComponent(fileId)}`,
    { apiKey, prefer }
  );
  const f = (data && data.data) || null;
  if (!f) return null;
  return cfFileToEntry(f, '');
}

async function getLatestFile(modId, opts = {}) {
  const { mcVersion = '', loader = '', apiKey = '', prefer = '' } = opts;
  const params = new URLSearchParams();
  params.set('index', '0');
  params.set('pageSize', '5');
  if (mcVersion) params.set('gameVersion', mcVersion);
  const loaderType = loader ? CF_LOADERS[String(loader).toLowerCase()] : 0;
  if (loaderType) params.set('modLoaderType', String(loaderType));
  const { data } = await cfFetch(
    `/mods/${encodeURIComponent(modId)}/files?${params.toString()}`,
    { apiKey, prefer }
  );
  const list = Array.isArray(data && data.data) ? data.data : [];
  if (!list.length) return null;
  return cfFileToEntry(list[0], mcVersion);
}

function parseManifest(manifest) {
  const m = manifest || {};
  const mc = (m.minecraft && m.minecraft.version) || '';
  const loaderList = (m.minecraft && Array.isArray(m.minecraft.modLoaders) && m.minecraft.modLoaders) || [];
  const primary = loaderList.find((l) => l && l.primary) || loaderList[0] || null;
  let loaderType = '', loaderVer = '';
  if (primary && primary.id) {
    const mm = /^([a-z]+)-(.+)$/i.exec(String(primary.id));
    loaderType = mm ? mm[1].toLowerCase() : '';
    loaderVer = mm ? mm[2] : String(primary.id);
  }
  const files = Array.isArray(m.files)
    ? m.files.filter((f) => f && f.projectID && f.fileID).map((f) => ({ projectID: f.projectID, fileID: f.fileID, required: f.required !== false }))
    : [];
  return {
    mc,
    loaderType,
    loaderVer,
    files,
    overridesName: typeof m.overrides === 'string' && m.overrides ? m.overrides : 'overrides',
  };
}

module.exports = {
  CF_SECTIONS,
  CF_LOADERS,
  CF_MIRROR_API,
  CF_OFFICIAL_API,
  rewriteCdnUrl,
  cdnCandidates,
  resolveApiKey,
  CF_BUILTIN_API_KEY,
  pickHash,
  searchMods,
  getProject,
  getFiles,
  getFileById,
  getModNames,
  getLatestFile,
  parseManifest,
};
