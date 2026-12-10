'use strict';

const crypto = require('crypto');

const GROUP_COUNT = 4;
const GROUP_LEN = 5;
const CODE_DIGITS = GROUP_COUNT * GROUP_LEN;
const NETWORK_PREFIX = 'ncl-hub-';
const SERVER_HOSTNAME_PREFIX = 'ncl-hub-server-';

function randomGroup() {
  return String(crypto.randomInt(0, 100000)).padStart(GROUP_LEN, '0');
}

function checksum(first15) {
  let sum = 0;
  for (let i = 0; i < first15.length; i++) sum += parseInt(first15.charAt(i), 10);
  return String(sum % 100000).padStart(GROUP_LEN, '0');
}

function formatDigits(digits) {
  const parts = [];
  for (let i = 0; i < GROUP_COUNT; i++) parts.push(digits.slice(i * GROUP_LEN, (i + 1) * GROUP_LEN));
  return parts.join(':');
}

function normalizeCode(code) {
  return String(code == null ? '' : code).replace(/\D/g, '');
}

function generateRoomCode() {
  const head = randomGroup() + randomGroup() + randomGroup();
  const tail = checksum(head);
  return formatDigits(head + tail);
}

function isValidDigits(digits) {
  if (typeof digits !== 'string' || digits.length !== CODE_DIGITS) return false;
  if (!/^\d+$/.test(digits)) return false;
  return checksum(digits.slice(0, 15)) === digits.slice(15);
}

function checkCode(code) {
  const digits = normalizeCode(code);
  if (!isValidDigits(digits)) {
    return {
      ok: false,
      valid: false,
      error: digits.length !== CODE_DIGITS
        ? '房间码应为 4 组 5 位数字（共 20 位）'
        : '房间码校验失败，请检查是否输错',
    };
  }
  return { ok: true, valid: true, digits, code: formatDigits(digits) };
}

function parseRoomCode(code) {
  return checkCode(code);
}

function networkFromCode(code) {
  const parsed = checkCode(code);
  if (!parsed.ok) return parsed;
  const digits = parsed.digits;
  const head = digits.slice(0, 15);
  const networkName = NETWORK_PREFIX + head;
  const networkSecret = crypto.createHash('sha256').update('ncl-hub|' + digits).digest('hex').slice(0, 24);
  return { ok: true, code: parsed.code, digits, networkName, networkSecret };
}

function parseServerHostname(hostname) {
  const m = String(hostname == null ? '' : hostname).match(/^ncl-hub-server-(\d+)$/);
  if (!m) return null;
  const port = parseInt(m[1], 10);
  if (!Number.isInteger(port) || port <= 1024 || port > 65535) return null;
  return port;
}

module.exports = {
  GROUP_COUNT,
  GROUP_LEN,
  CODE_DIGITS,
  NETWORK_PREFIX,
  SERVER_HOSTNAME_PREFIX,
  randomGroup,
  checksum,
  formatDigits,
  normalizeCode,
  generateRoomCode,
  isValidDigits,
  checkCode,
  parseRoomCode,
  networkFromCode,
  parseServerHostname,
};
