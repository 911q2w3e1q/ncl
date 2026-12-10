function tokenize(cmd) {
  const out = [];
  let cur = '';
  let quote = null;
  for (const ch of String(cmd || '')) {
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = ''; } continue; }
    cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

function quoteWin(arg) {
  const s = String(arg);
  if (!/[\s&|^<>"]/.test(s)) return s;
  return '"' + s.replace(/"/g, '""') + '"';
}

function quotePosix(arg) {
  const s = String(arg);
  if (!/[\s$`"\\'!*?[\]{}();<>|&]/.test(s)) return s;
  return "'" + s.replace(/'/g, "'\\''") + "'";
}

const SENSITIVE_RULES = [
  { flag: /^(-Dauth_access_token=|--accessToken=)(.*)$/i, pair: /^--accessToken$/i, mask: '<YOUR_TOKEN>' },
  { flag: /^(-Dauth_uuid=|--uuid=)(.*)$/i, pair: /^--uuid$/i, mask: '<YOUR_UUID>' },
  { flag: /^(-Dauth_player_name=|--username=)(.*)$/i, pair: /^--username$/i, mask: '<PLAYER_NAME>' },
];

function sanitizeArgv(argv, keepToken) {
  const list = Array.isArray(argv) ? argv.map((a) => String(a)) : [];
  if (keepToken) return list;
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const cur = list[i];
    let handled = false;
    for (const rule of SENSITIVE_RULES) {
      if (rule.pair.test(cur)) {
        out.push(cur);
        if (i + 1 < list.length) { out.push(rule.mask); i++; }
        handled = true;
        break;
      }
      const m = rule.flag.exec(cur);
      if (m) { out.push(m[1] + rule.mask); handled = true; break; }
    }
    if (!handled) out.push(cur);
  }
  return out;
}

function sanitize(cmd, keepToken) {
  if (Array.isArray(cmd)) return sanitizeArgv(cmd, keepToken);
  return sanitizeArgv(tokenize(cmd), keepToken).join(' ');
}

function buildArgv(plan, options) {
  const o = options || {};
  if (Array.isArray(plan)) return plan.map((a) => String(a));
  if (!plan || typeof plan !== 'object') return [];
  if (Array.isArray(plan.argv)) return plan.argv.map((a) => String(a));
  const java = String(o.javaPath || plan.javaPath || 'java').trim() || 'java';
  const parts = [java];
  if (Array.isArray(plan.jvmArgs)) for (const a of plan.jvmArgs) parts.push(String(a));
  if (plan.mainClass) parts.push(String(plan.mainClass));
  if (Array.isArray(plan.gameArgs)) for (const a of plan.gameArgs) parts.push(String(a));
  return parts.filter((p) => p !== '');
}

function quoteFor(platform, arg) {
  return platform === 'win' ? quoteWin(arg) : quotePosix(arg);
}

function serializeArgv(argv, platform) {
  return (Array.isArray(argv) ? argv : []).map((a) => quoteFor(platform, a)).join(' ');
}

function generate(input, platform, options) {
  const o = options || {};
  let body;
  if (Array.isArray(input) || (input && typeof input === 'object')) {
    const argv = buildArgv(input, o);
    body = serializeArgv(sanitizeArgv(argv, o.keepToken === true), platform);
  } else {
    body = String(sanitize(input, o.keepToken === true) || '').trim();
    const java = String(o.javaPath || 'java').trim() || 'java';
    if (body && /^"?java(\.exe)?"?\s/i.test(body) && o.javaPath) {
      body = body.replace(/^"?java(\.exe)?"?\s/i, quoteFor(platform, java) + ' ');
    }
  }
  const command = body;
  if (platform === 'win') {
    const lines = [
      '@echo off',
      'chcp 65001 >nul',
      `REM ${o.name || 'NCL 一键启动'}`,
      'cd /d "%~dp0"',
      body,
    ];
    if (o.pause !== false) lines.push('if errorlevel 1 pause');
    return { ext: 'bat', filename: (o.name || '启动游戏') + '.bat', content: lines.join('\r\n') + '\r\n', command };
  }
  if (platform === 'mac') {
    const lines = [
      '#!/bin/bash',
      `# ${o.name || 'NCL 一键启动'}`,
      'cd "$(dirname "$0")"',
      body,
    ];
    return { ext: 'command', filename: (o.name || '启动游戏') + '.command', content: lines.join('\n') + '\n', command };
  }
  const lines = [
    '#!/bin/bash',
    `# ${o.name || 'NCL 一键启动'}`,
    'cd "$(dirname "$0")"',
    body,
  ];
  return { ext: 'sh', filename: (o.name || '启动游戏') + '.sh', content: lines.join('\n') + '\n', command };
}

function preview(input) {
  const tokens = Array.isArray(input) ? input.map(String) : tokenize(input);
  const tokensLower = tokens.map((t) => t.toLowerCase());
  const hasToken = tokensLower.some((t) => /token|access/i.test(t) && t !== '<your_token>');
  return {
    tokenCount: tokens.length,
    tokens,
    hasSensitive: hasToken,
    tip: hasToken ? '当前命令含登录令牌，导出时建议关闭"保留令牌"' : '当前命令未发现登录令牌',
  };
}

module.exports = {
  tokenize, quoteWin, quotePosix, sanitize, sanitizeArgv, buildArgv,
  quoteFor, serializeArgv, toCommandString: serializeArgv, generate, preview,
};
