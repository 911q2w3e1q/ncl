'use strict';

const fs = require('fs');
const path = require('path');
const cloud = require('./cloud-client');

function statePath(launcherDir) {
  return path.join(launcherDir, 'cloud-auth.json');
}

function loadState(launcherDir) {
  try {
    const d = JSON.parse(fs.readFileSync(statePath(launcherDir), 'utf8'));
    return {
      token: String(d.token || ''),
      userId: String(d.userId || ''),
      username: String(d.username || '')
    };
  } catch (e) {
    return { token: '', userId: '', username: '' };
  }
}

function saveState(launcherDir, s) {
  fs.mkdirSync(launcherDir, { recursive: true });
  const tmp = statePath(launcherDir) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({
    token: String(s.token || ''),
    userId: String(s.userId || ''),
    username: String(s.username || '')
  }));
  fs.renameSync(tmp, statePath(launcherDir));
}

function makeAuth(configPath, launcherDir) {
  const cfg = cloud.readConfig(configPath);
  if (!cfg.url) throw new cloud.CloudError('云端地址未配置', 0, 'no_url');
  const parsed = cloud.parseUrl(cfg.url);
  const client = { base: parsed.base, sharecode: parsed.sharecode };

  async function register(email, username, password) {
    const r = await cloud.post(client, 'api/register', { email, username, password });
    if (!r.ok || !r.token) throw new cloud.CloudError('注册失败', 200, 'http');
    const s = { token: r.token, userId: r.userId || '', username: username || email };
    saveState(launcherDir, s);
    return { ok: true, userId: s.userId, username: s.username };
  }

  async function login(account, password) {
    const r = await cloud.post(client, 'api/login', { account, password });
    if (!r.ok || !r.token) throw new cloud.CloudError('账号或密码错误', 200, 'http');
    const s = { token: r.token, userId: r.userId || '', username: account };
    saveState(launcherDir, s);
    return { ok: true, userId: s.userId, username: s.username };
  }

  async function logout() {
    const cur = loadState(launcherDir);
    if (cur.token) {
      try { await cloud.post(client, 'api/logout', {}, cur.token); } catch (e) { }
    }
    saveState(launcherDir, { token: '', userId: '', username: '' });
    return { ok: true };
  }

  function status() {
    const cur = loadState(launcherDir);
    return {
      loggedIn: !!cur.token,
      userId: cur.userId,
      username: cur.username,
      cloudUrl: cfg.url
    };
  }

  async function health() {
    return cloud.get(client, 'api/health');
  }

  return { register, login, logout, status, health, client, loadState, saveState };
}

module.exports = { makeAuth, loadState, saveState, statePath };
