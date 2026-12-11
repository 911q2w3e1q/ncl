'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');

const INVOKE_CHANNELS = new Set([
  'launcher:getState', 'launcher:setGameRoot', 'launcher:migrateGameRoot',
  'cloud:status', 'cloud:register', 'cloud:login', 'cloud:logout', 'cloud:syncNow', 'cloud:setUrl', 'cloud:getProfile',
  'cleaner:catalog', 'cleaner:scan', 'cleaner:setConfig', 'cleaner:clean',
  'account:loginOffline', 'account:loginYggdrasil', 'account:loginMicrosoft', 'account:loginMicrosoftPassword', 'account:select', 'account:remove', 'account:refreshTextures',
  'account:update', 'account:duplicate', 'account:clearToken', 'account:relogin', 'account:checkStatus',
  'account:accessLog', 'account:export', 'account:backup', 'account:import', 'account:security',
  'skin:fetch', 'skin:upload', 'skin:read', 'skin:download', 'skin:library', 'skin:libraryDownload',
  'versions:manifest', 'versions:install', 'versions:installFabric', 'versions:loaderCatalog', 'versions:loaderVersions', 'versions:installLoader', 'versions:cancelInstall', 'versions:select', 'versions:delete',
  'settings:save', 'dl:schema', 'dl:get', 'dl:reset', 'dialog:pickJava', 'dialog:pickGameRoot',
  'assets:check', 'assets:repair',
  'saves:list', 'saves:import', 'saves:scanOtherLaunchers', 'saves:pickOtherRoot', 'saves:listServers',
  'ai:deviceInfo',
  'theme:pickBackground', 'theme:resetBackground',
  'game:launch', 'game:stop', 'game:integrityCheck', 'game:integrityCancel',
  'mem:status', 'mem:scan', 'mem:optimize', 'mem:clean',
  'monitor:snapshot', 'monitor:kill', 'monitor:reset',
  'overlay:show', 'overlay:hide', 'overlay:toggle', 'overlay:status', 'overlay:getConfig', 'overlay:setConfig',
  'ai:getConfig', 'ai:setConfig', 'ai:test', 'ai:analyze', 'ai:applyActions', 'ai:rollback',
  'ai:localModels', 'ai:localDownload', 'ai:localRemove', 'ai:localReady',
  'download:search', 'download:detail', 'download:install', 'download:queueList', 'download:queuePause', 'download:queueResume', 'download:queueCancel', 'download:queueSpeed', 'content:importFile', 'content:importPath',
  'wiki:versionInfo', 'wiki:patchNotes', 'wiki:target',
  'fabricApi:versions',
  'java:list', 'java:install', 'versions:setDisplayName',
  'online:scanPorts', 'online:startTunnel', 'online:stopTunnel', 'online:status',
  'online:probe', 'online:joinServer', 'online:getConfig', 'online:saveConfig',
  'easytier:install',
  'taowa:binInfo', 'taowa:setBinDir', 'taowa:genCode', 'taowa:checkCode',
  'taowa:host', 'taowa:setHostPort', 'taowa:scanHostPort', 'taowa:join',
  'taowa:status', 'taowa:stop', 'taowa:joinGame',
  'hub:binInfo', 'hub:setBinDir', 'hub:genCode', 'hub:checkCode',
  'hub:host', 'hub:setHostPort', 'hub:scanHostPort', 'hub:join',
  'hub:status', 'hub:stop', 'hub:joinGame', 'hub:quickJoin',
  'updater:check', 'updater:download', 'updater:apply',
  'instance:list', 'instance:switch', 'instance:create', 'instance:rename', 'instance:delete', 'instance:openDir',
  'instance:pickRoot', 'instance:scanImport', 'instance:import',
  'shell:openPath', 'shell:openExternal', 'web:openInternal', 'web:closeInternal',
  'mods:scan', 'mods:checkUpdates', 'mods:update',
  'crash:diagnose', 'crash:rules', 'crash:fix',
  'crash:autoFix', 'crash:autoFixRollback',
  'template:groups', 'template:export', 'template:import',
  'saves:detail', 'saves:backups', 'saves:backup', 'saves:restore',
  'crash:parse', 'deps:advisory', 'deps:launchCheck', 'download:sources',
  'nbt:files', 'nbt:read', 'nbt:edit', 'nbt:save', 'nbt:backups', 'nbt:restore',
  'nbt:presets', 'nbt:savePreset', 'nbt:applyPreset', 'nbt:deletePreset',
  'packs:list', 'packs:toggle', 'packs:reorder', 'packs:openFolder',
  'modpack:pick', 'modpack:scan',
  'modmgr:list', 'modmgr:toggle', 'modmgr:delete', 'modmgr:batch',
  'modmgr:add', 'modmgr:addPaths', 'modmgr:openFolder', 'modmgr:updateDisableOld',
  'saves:export',
  'cfg:optionsPath', 'cfg:readOptions', 'cfg:writeOptions', 'cfg:optionsPreset', 'cfg:parseOptions',
  'mods:depsAnalyze', 'mods:conflictPlan', 'mods:conflictApply',
  'saves:insight',
  'backup:export', 'backup:validate', 'backup:import',
  'launch:preview',
  'log:insight', 'log:readLatest',
  'java:doctor', 'java:supported',
  'bgm:config', 'bgm:pick',
  'roots:list', 'roots:add', 'roots:remove', 'roots:switch',
  'fav:list', 'fav:toggle',
  'script:generate', 'script:save',
  'pack:scan', 'pack:export',
  'loader:check',
  'home:get', 'home:save', 'home:reset',
  'flags:get', 'flags:set',
  'help:list', 'help:get', 'help:search',
  'mcutil:tools', 'mcutil:run',
  'world:analyze', 'world:previewSlim', 'world:apply', 'world:pickOutput', 'world:detectMods',
  'window:minimize', 'window:maximize', 'window:close',
]);
const EVENT_CHANNELS = new Set(['launcher://progress', 'launcher://log', 'launcher://game-log', 'launcher://game-exit', 'launcher://dl-progress', 'launcher://ms-code', 'launcher://ms-password-status', 'launcher://up-progress', 'launcher://up-available', 'launcher://ai-analysis', 'launcher://game-crashed', 'launcher://ai-local-progress', 'launcher://assets-progress', 'launcher://dep-check', 'launcher://integrity-progress', 'launcher://overlay-state', 'perf-overlay:data', 'perf-overlay:config']);

contextBridge.exposeInMainWorld('cube', {
  invoke(channel, ...args) {
    if (!INVOKE_CHANNELS.has(channel)) throw new Error(`非法通道: ${channel}`);
    return ipcRenderer.invoke(channel, ...args);
  },
  on(channel, cb) {
    if (!EVENT_CHANNELS.has(channel)) throw new Error(`非法事件: ${channel}`);
    ipcRenderer.on(channel, (_e, ...a) => cb(...a));
  },
  

  getPathForFile(file) {
    try { return webUtils.getPathForFile(file); } catch { return null; }
  },
});
