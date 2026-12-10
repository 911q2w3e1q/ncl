'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'main', 'secrets.js');

function readKey() {
  const raw = process.env.NCL_CURSEFORGE_API_KEY || process.env.CURSEFORGE_API_KEY || '';
  const key = String(raw).trim();
  if (!key) return '';
  if (!/^\$?2[aby]\$\d{2}\$/.test(key)) {
    console.warn('  [secrets] NCL_CURSEFORGE_API_KEY 格式不像 CurseForge Key（应形如 $2a$10$...），已忽略');
    return '';
  }
  return key;
}

function injectSecrets(key) {
  if (!key) {
    try { if (fs.existsSync(OUT)) fs.unlinkSync(OUT); } catch {  }
    return { injected: false, path: OUT };
  }
  const body = `/* 自动生成，请勿手动修改，也不要提交到版本库。
 * 由 tools/build-electron.js 在构建时依据环境变量 NCL_CURSEFORGE_API_KEY 生成。
 * 生成时间：${new Date().toISOString()}
 */
'use strict';

// CurseForge API Key：编译期内置，作为用户自填 Key 之外的兜底。
// 官方接口与 CDN 下载在需要时会带上它。
const CURSEFORGE_API_KEY = ${JSON.stringify(key)};

module.exports = { CURSEFORGE_API_KEY };
`;
  fs.writeFileSync(OUT, body, 'utf8');
  return { injected: true, path: OUT };
}

module.exports = { injectSecrets, readKey };

if (require.main === module) {
  const k = readKey();
  const r = injectSecrets(k);
  console.log(r.injected
    ? `  [secrets] 已注入 CurseForge Key → ${path.relative(ROOT, r.path)}`
    : '  [secrets] 未设置 NCL_CURSEFORGE_API_KEY，本次构建不含内置 Key');
}
