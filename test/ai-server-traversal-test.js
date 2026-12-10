'use strict';

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const aiModels = require('../main/ai-models');
const aiServer = require('../main/ai-server');

const REPO = 'HuggingFaceTB/SmolLM2-135M-Instruct';

function request(baseUrl, pathname) {
  return new Promise((resolve, reject) => {
    http.get(baseUrl + pathname, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    }).on('error', reject);
  });
}

(async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ncl-ai-traversal-'));
  const legit = path.join(root, 'ai-models', REPO, 'config.json');
  fs.mkdirSync(path.dirname(legit), { recursive: true });
  fs.writeFileSync(legit, '{"model_type":"test"}');

  const outsideRoot = path.join(root, 'HuggingFaceTB');
  fs.mkdirSync(outsideRoot, { recursive: true });
  fs.writeFileSync(path.join(outsideRoot, 'config.json'), 'LEAK-ROOT-CONFIG');
  fs.writeFileSync(path.join(root, 'secret.txt'), 'LEAK-SECRET');

  assert.strictEqual(aiModels.isKnownRepo(REPO), true);
  assert.strictEqual(aiModels.isKnownRepo('../HuggingFaceTB'), false);
  assert.throws(() => aiModels.modelDir(root, '../../etc'), /未知模型仓库|非法模型路径/);

  const srv = await aiServer.startModelServer(root);
  try {
    const ok = await request(srv.baseUrl, `model/${REPO}/config.json`);
    assert.strictEqual(ok.status, 200);
    assert.strictEqual(ok.body, '{"model_type":"test"}');

    const badRepo = await request(srv.baseUrl, 'model/..%2fHuggingFaceTB/config.json');
    assert.strictEqual(badRepo.status, 404, '编码父目录段的 repo 应被拒绝');
    assert.ok(!badRepo.body.includes('LEAK-ROOT-CONFIG'));

    const badRel = await request(srv.baseUrl, `model/${REPO}/..%2f..%2f..%2fsecret.txt`);
    assert.strictEqual(badRel.status, 404, '已知 repo 下的相对路径穿越应被拒绝');
    assert.ok(!badRel.body.includes('LEAK-SECRET'));

    const unknown = await request(srv.baseUrl, 'model/evil/repo/config.json');
    assert.strictEqual(unknown.status, 404, '未知 repo 应被拒绝');

    console.log('✓ ai-server 路径穿越被拒绝（repo 白名单 + 固定根边界 + realpath）');
  } finally {
    srv.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
})().catch((e) => { console.error(e); process.exit(1); });
