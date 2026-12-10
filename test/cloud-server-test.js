'use strict';

const assert = require('assert');
const http = require('http');
const crypto = require('crypto');

const BASE = process.env.CLOUD_TEST_URL || 'http://127.0.0.1:3000';
const SC = process.env.CLOUD_TEST_SHARECODE || 'WEESZBU7NF';

function req(method, p, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(p, BASE);
    url.searchParams.set('sharecode', SC);
    const data = body === undefined ? null : JSON.stringify(body);
    const headers = { Accept: 'application/json' };
    if (data) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(data); }
    if (token) { headers.Authorization = 'Bearer ' + token; headers['X-Cloud-Token'] = token; }
    const r = http.request(url, { method, headers }, (res) => {
      let text = '';
      res.on('data', (c) => { text += c; });
      res.on('end', () => {
        let j = {};
        try { j = JSON.parse(text); } catch (e) { }
        resolve({ status: res.statusCode, body: j, text });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

(async () => {
  let h = await req('GET', '/api/cloud/health');
  assert.strictEqual(h.status, 200);
  assert.strictEqual(h.body.ok, true);
  console.log('✓ cloud-server: health 200');

  const suffix = crypto.randomBytes(4).toString('hex');
  const email = 't' + suffix + '@test.io';
  const username = 'tu' + suffix;
  const password = 'Pw!' + suffix;

  const reg = await req('POST', '/api/cloud/register', { email, username, password });
  assert.strictEqual(reg.status, 200, reg.text);
  assert.ok(reg.body.token && reg.body.userId);
  const token = reg.body.token;
  console.log('✓ cloud-server: 注册返回token');

  const dup = await req('POST', '/api/cloud/register', { email, username, password });
  assert.strictEqual(dup.status, 409);
  console.log('✓ cloud-server: 重复邮箱409');

  const bad = await req('POST', '/api/cloud/login', { account: username, password: 'wrong' });
  assert.strictEqual(bad.status, 401);
  console.log('✓ cloud-server: 错误密码401');

  const login = await req('POST', '/api/cloud/login', { account: email, password });
  assert.strictEqual(login.status, 200);
  console.log('✓ cloud-server: 邮箱登录200');

  const empty = await req('GET', '/api/cloud/profile', undefined, token);
  assert.strictEqual(empty.status, 200);
  assert.deepStrictEqual(empty.body.profile, {});
  console.log('✓ cloud-server: 空profile读取');

  const profile = { schema: 1, deviceId: 'd', updatedAt: Date.now(), prefs: { accent: 'pink' }, versions: { current: 'a', list: [] }, mods: {} };
  const put = await req('POST', '/api/cloud/profile', { profile }, token);
  assert.strictEqual(put.status, 200);
  const read = await req('GET', '/api/cloud/profile', undefined, token);
  assert.deepStrictEqual(read.body.profile, profile);
  console.log('✓ cloud-server: profile写入回读一致');

  const noauth = await req('GET', '/api/cloud/profile');
  assert.strictEqual(noauth.status, 401);
  const badtok = await req('GET', '/api/cloud/profile', undefined, 'invalid');
  assert.strictEqual(badtok.status, 401);
  console.log('✓ cloud-server: 无token/无效token 401');

  const huge = await req('POST', '/api/cloud/profile', { profile: { x: 'a'.repeat(600 * 1024) } }, token);
  assert.strictEqual(huge.status, 413);
  console.log('✓ cloud-server: 超大数据413');

  const cryptoFs = require('fs');
  const dbPath = process.env.CLOUD_TEST_DB || '/workspace/site/data/app.db';
  if (cryptoFs.existsSync(dbPath)) {
    const raw = cryptoFs.readFileSync(dbPath, 'utf8');
    assert.strictEqual(raw.includes(password), false, '数据库不得含明文密码');
    console.log('✓ cloud-server: 密码不明文');
  }

  let ok = 0;
  await Promise.all(Array.from({ length: 6 }, (_, i) =>
    req('POST', '/api/cloud/profile', { profile: { schema: 1, prefs: { n: i }, versions: {}, mods: {} } }, token)
      .then((r) => { if (r.status === 200) ok++; })));
  assert.strictEqual(ok, 6);
  const after = await req('GET', '/api/cloud/profile', undefined, token);
  assert.strictEqual(after.body.ok, true);
  console.log('✓ cloud-server: 并发写后数据合法');

  console.log('✓ cloud-server: 全部通过');
})().catch((e) => { console.error(e); process.exit(1); });
