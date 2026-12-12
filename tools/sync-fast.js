'use strict';

const { execFile, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const REPO = '911q2w3e1q/ncl';
const BRANCH = process.argv[2] || 'main';
const TAG = process.argv[3] || '';
const CONCURRENCY = 8;
const THROTTLE_MS = 150;

const INCLUDE_DIRS = ['main', 'renderer', 'assets', 'core', 'tools', 'test', 'build', 'ai', 'dotnet/NCL.NET/Core', 'dotnet/NCL.NET/Forms', 'dotnet/NCL.NET/Resources', 'docs'];
const INCLUDE_FILES = ['package.json', 'package-lock.json', 'README.md', 'HANDOFF.md', 'LICENSE', '.gitignore'];
const IGNORE = [
  (p) => p.includes('node_modules'),
  (p) => p.includes('/obj/') || p.includes('/bin/'),
  (p) => p.endsWith('.log'),
  (p) => p.endsWith('ai/ai-runtime.js'),
  (p) => p.startsWith('ai/ort/'),
  (p) => p.endsWith('/.DS_Store'),
  (p) => p.includes('release/') || p.includes('release-linux-test/'),
  (p) => p.includes('electron-dists'),
];

const transient = /TLS handshake timeout|ECONNRESET|ETIMEDOUT|i\/o timeout|dial tcp|connect:|network is unreachable|rate limit|secondary rate|Server Error|HTTP 5\d\d|bad gateway|socket hang up/i;
const authTemporary = /Bad credentials|HTTP 401/i;

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function ghSync(args, input) {
  let lastErr = null;
  const MAX = 12;
  for (let attempt = 1; attempt <= MAX; attempt++) {
    try {
      const out = execFileSync('gh', args, {
        input: input || '', encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, timeout: 45000,
      });
      return out.trim() ? JSON.parse(out) : null;
    } catch (e) {
      lastErr = e;
      const msg = String((e && e.stderr) || e.message || '');
      const retryable = transient.test(msg) || authTemporary.test(msg);
      if (retryable && attempt < MAX) {
        const wait = authTemporary.test(msg) ? Math.min(30000, 15000 + 3000 * attempt) : Math.min(10000, 1000 * attempt);
        console.error(`  API 重试 ${attempt}/${MAX}（${wait}ms）: ${msg.slice(0, 70)}`);
        execFileSync('sleep', [String(Math.ceil(wait / 1000))]);
        continue;
      }
      throw e;
    }
  }
  throw lastErr;
}

const uploaderScript = path.join(__dirname, 'blob-uploader.js');
function uploadBlob(absPath) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [uploaderScript, absPath], {
      encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 600000,
    }, (err, stdout) => {
      if (err) return reject(new Error(`上传失败 ${path.basename(absPath)}: ${String(err.message || err)}`));
      try {
        const r = JSON.parse(stdout.trim());
        if (!r.ok) return reject(new Error(`上传失败 ${path.basename(absPath)}: ${r.error}`));
        resolve({ sha: r.sha });
      } catch (e) { reject(e); }
    });
  });
}

function walk(dir, base, out) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    const rel = base ? `${base}/${e.name}` : e.name;
    if (IGNORE.some((fn) => fn(rel))) continue;
    if (e.isDirectory()) walk(abs, rel, out);
    else if (e.isFile()) out.push(rel);
  }
}

function collect() {
  const files = [];
  for (const d of INCLUDE_DIRS) walk(path.join(ROOT, d), d, files);
  for (const f of INCLUDE_FILES) if (fs.existsSync(path.join(ROOT, f))) files.push(f);
  return files.sort();
}

async function main() {
  const files = collect();
  console.log(`待上传 ${files.length} 个文件（并发 ${CONCURRENCY}，节流 ${THROTTLE_MS}ms）`);
  const entries = new Array(files.length);
  let cursor = 0;
  let done = 0;
  let gate = Promise.resolve();

  async function takeSlot() {
    const my = gate;
    gate = gate.then(() => sleep(THROTTLE_MS));
    await my;
  }

  async function worker() {
    while (cursor < files.length) {
      const i = cursor++;
      const rel = files[i];
      const abs = path.join(ROOT, rel);
      const content = fs.readFileSync(abs);
      await takeSlot();
      const blob = await uploadBlob(abs);
      const isExec = (content[0] === 0x23 && content[1] === 0x21) || rel.endsWith('.sh');
      entries[i] = { path: rel, mode: isExec ? '100755' : '100644', type: 'blob', sha: blob.sha };
      done++;
      if (done % 25 === 0) console.log(`  已上传 ${done}/${files.length}`);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`全部 blob 上传完成（${done}）`);

  const tree = ghSync(['api', `repos/${REPO}/git/trees`, '--input', '-'], JSON.stringify({ tree: entries }));
  console.log(`新 tree ${tree.sha.slice(0, 8)}`);

  const cur = ghSync(['api', `repos/${REPO}/git/ref/heads/${BRANCH}`]);
  const parent = cur.object.sha;
  const message = TAG ? `NCL ${TAG}：${process.env.NCL_MSG || ''}`.trim() : (process.env.NCL_MSG || 'NCL 同步');
  const commit = ghSync(['api', `repos/${REPO}/git/commits`, '--input', '-'], JSON.stringify({ message, tree: tree.sha, parents: [parent] }));
  console.log(`新 commit ${commit.sha.slice(0, 8)}（父 ${parent.slice(0, 8)}）`);

  ghSync(['api', `repos/${REPO}/git/refs/heads/${BRANCH}`, '--method', 'PATCH', '--input', '-'], JSON.stringify({ sha: commit.sha, force: true }));
  console.log(`分支 ${BRANCH} 已更新`);

  if (TAG) {
    const tagObj = ghSync(['api', `repos/${REPO}/git/tags`, '--input', '-'], JSON.stringify({
      tag: TAG, message: `NCL ${TAG}`, object: commit.sha, type: 'commit',
      tagger: { name: 'NCL', email: 'ncl@local', date: new Date().toISOString() },
    }));
    try {
      ghSync(['api', `repos/${REPO}/git/refs`, '--input', '-'], JSON.stringify({ ref: `refs/tags/${TAG}`, sha: tagObj.sha }));
      console.log(`tag ${TAG} 已创建（对象 ${tagObj.sha.slice(0, 8)}）`);
    } catch (e) {
      console.log(`tag ${TAG} 创建失败：${e.message}`);
    }
  }

  console.log(`\n完成。commit=${commit.sha}`);
}

main().catch((e) => { console.error('同步失败：', String((e && e.stderr) || e.message || e)); process.exit(1); });
