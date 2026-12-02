'use strict';

const assert = require('assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const cloudAuth = require('../main/cloud-auth');
const cloudClient = require('../main/cloud-client');

const users = {};
const tokens = {};

function hash(pw, salt) {
  const crypto = require('crypto');
  return crypto.scryptSync(pw, Buffer.from(salt, 'hex'), 64).toString('hex');
}

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    res.setHeader('Content-Type', 'application/json');
    const send = (code, obj) => { res.statusCode = code; res.end(JSON.stringify(obj)); };
    let b = {};
    try { b = body ? JSON.parse(body) : {}; } catch (e) { }
    if (p === '/api/health') return send(200, { ok: true, users: Object.keys(users).length });
    if (p === '/api/register') {
      if (users[b.email] || users[b.username]) return send(409, { error: 'exists' });
      const id = 'u' + Object.keys(users).length;
      const salt = require('crypto').randomBytes(16).toString('hex');
      users[b.email] = users[b.username] = { id, salt, hash: hash(b.password, salt) };
      const token = 't' + Object.keys(tokens).length;
      tokens[token] = id;
      return send(200, { ok: true, token, userId: id });
    }
    if (p === '/api/login') {
      const u = users[b.account];
      if (!u || u.hash !== hash(b.password, u.salt)) return send(401, { error: 'invalid' });
      const token = 't' + Object.keys(tokens).length;
      tokens[token] = u.id;
      return send(200, { ok: true, token, userId: u.id });
    }
    if (p === '/api/logout') {
      const h = req.headers.authorization || '';
      const t = h.replace(/^Bearer\s+/, '');
      delete tokens[t];
      return send(200, { ok: true });
    }
    if (p === '/api/profile') {
      const h = req.headers.authorization || '';
      if (!tokens[h.replace(/^Bearer\s+/, '')]) return send(401, { error: 'unauthorized' });
      return send(200, { ok: true, profile: {}, updatedAt: 0 });
    }
    send(404, { error: 'not found' });
  });
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-auth-'));
  const cfgPath = path.join(tmp, 'cloud-config.json');
  const url = 'http://127.0.0.1:' + port + '/?sharecode=STEST';
  cloudClient.writeConfig(cfgPath, { url, autoSync: false });

  const a = cloudAuth.makeAuth(cfgPath, tmp);
  const r1 = await a.register('a@b.com', 'alice', 'pw123');
  assert.strictEqual(r1.ok, true);
  assert.ok(r1.userId);
  assert.strictEqual(cloudAuth.loadState(tmp).token.length > 0, true);
  console.log('✓ cloud-auth: 注册成功');

  await assert.rejects(() => a.register('a@b.com', 'alice', 'pw123'), (e) => e.kind === 'conflict');
  console.log('✓ cloud-auth: 重复用户409');

  await assert.rejects(() => a.login('alice', 'wrong'), (e) => e.kind === 'unauthorized');
  console.log('✓ cloud-auth: 错误密码401');

  const r2 = await a.login('alice', 'pw123');
  assert.strictEqual(r2.ok, true);
  console.log('✓ cloud-auth: 登录成功');

  const st = a.status();
  assert.strictEqual(st.loggedIn, true);
  assert.strictEqual(st.username, 'alice');
  assert.strictEqual(st.cloudUrl, url);
  console.log('✓ cloud-auth: 状态读取');

  const r3 = await a.logout();
  assert.strictEqual(r3.ok, true);
  assert.strictEqual(cloudAuth.loadState(tmp).token, '');
  console.log('✓ cloud-auth: 登出清理token');

  const parsed = cloudClient.parseUrl(url);
  assert.strictEqual(parsed.sharecode, 'STEST');
  assert.strictEqual(parsed.base.indexOf('127.0.0.1') > 0, true);
  console.log('✓ cloud-auth: sharecode解析');

  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('✓ cloud-auth: 全部通过');
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
