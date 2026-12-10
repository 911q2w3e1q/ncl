'use strict';

const fs = require('fs');

const KEEP_TRAILING = process.argv.includes('--keep-trailing');

function isRegexStart(src, i) {
  let j = i - 1;
  while (j >= 0 && /\s/.test(src[j])) j--;
  if (j < 0) return true;
  const c = src[j];
  if (/[A-Za-z0-9_$)\]}'"`]/.test(c)) {
    const before = src.slice(Math.max(0, j - 12), j + 1);
    if (/\b(return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else)$/.test(before)) return true;
    return false;
  }
  return true;
}

function stripBlockComments(text) {
  let out = '';
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    const c2 = text[i + 1];
    if (c === '"' || c === "'" || c === '`') {
      const quote = c;
      out += c; i++;
      while (i < n) {
        if (text[i] === '\\') { out += text[i] + (text[i + 1] || ''); i += 2; continue; }
        out += text[i];
        if (text[i] === quote) { i++; break; }
        i++;
      }
      continue;
    }
    if (c === '/' && c2 !== '/' && c2 !== '*' && isRegexStart(text, i)) {
      let j = i + 1;
      let inClass = false;
      let ok = false;
      while (j < n) {
        const ch = text[j];
        if (ch === '\\') { j += 2; continue; }
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '\n') break;
        else if (ch === '/' && !inClass) { ok = true; break; }
        j++;
      }
      if (ok) {
        out += text.slice(i, j + 1);
        i = j + 1;
        while (i < n && /[gimsuy]/.test(text[i])) { out += text[i]; i++; }
        continue;
      }
    }
    if (c === '/' && c2 === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      out += '\n';
      continue;
    }
    if (c === '/' && c2 === '/') {
      const end = text.indexOf('\n', i);
      const line = text.slice(i, end === -1 ? n : end);
      i = end === -1 ? n : end;
      const before = out.replace(/[ \t]+$/, '');
      const isTrailing = before.length > 0 && !before.endsWith('\n');
      if (isTrailing && KEEP_TRAILING) {
        const body = line.replace(/^\/\/\s*/, '').trim();
        if (body) out += ' // ' + body;
      } else if (isTrailing) {
        out = before;
      }
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

function stripCssComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/[ \t]+$/gm, '');
}

function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, '').replace(/^[ \t]*\n/gm, '');
}

function squeezeBlank(text) {
  return text.replace(/\n{3,}/g, '\n\n');
}

function processFile(f) {
  const orig = fs.readFileSync(f, 'utf8');
  let out;
  if (f.endsWith('.css')) out = stripCssComments(orig);
  else if (f.endsWith('.html')) out = stripHtmlComments(orig);
  else out = stripBlockComments(orig);
  out = squeezeBlank(out).replace(/\n+$/, '\n');
  if (out !== orig) {
    fs.writeFileSync(f, out);
    console.log(`  ${f}: ${orig.split('\n').length} → ${out.split('\n').length} 行`);
  }
}

for (const f of process.argv.slice(2)) {
  if (f.startsWith('--')) continue;
  if (!fs.existsSync(f)) { console.log(`  跳过（不存在）：${f}`); continue; }
  processFile(f);
}
console.log('完成');
