'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');

const REPO = '911q2w3e1q/ncl';
const filePath = process.argv[2];
const transient = /TLS handshake timeout|ECONNRESET|ETIMEDOUT|i\/o timeout|dial tcp|connect:|network is unreachable|rate limit|secondary rate|Server Error|HTTP 5\d\d|bad gateway|socket hang up/i;
const authTemporary = /Bad credentials|HTTP 401/i;

function gh(args, input) {
  const MAX = 12;
  let lastErr = null;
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
        process.stderr.write(`  API 重试 ${attempt}/${MAX}（${wait}ms）: ${msg.slice(0, 70)}\n`);
        execFileSync('sleep', [String(Math.ceil(wait / 1000))]);
        continue;
      }
      throw e;
    }
  }
  throw lastErr;
}

try {
  const content = fs.readFileSync(filePath);
  const b64 = content.toString('base64');
  const blob = gh(['api', `repos/${REPO}/git/blobs`, '--input', '-'], JSON.stringify({ content: b64, encoding: 'base64' }));
  process.stdout.write(JSON.stringify({ ok: true, sha: blob.sha }));
} catch (e) {
  process.stdout.write(JSON.stringify({ ok: false, error: String((e && e.stderr) || e.message || e) }));
  process.exit(1);
}
