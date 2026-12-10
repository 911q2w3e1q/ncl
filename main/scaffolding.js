'use strict';

const crypto = require('crypto');
const net = require('net');
const os = require('os');

const ALPHABET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const BASE = 34n;
const CODE_LENGTH = 16;
const BASE_PROTOCOLS = ['c:ping', 'c:protocols', 'c:server_port', 'c:player_ping', 'c:player_profiles_list'];
const SERVER_HOSTNAME_PREFIX = 'scaffolding-mc-server-';
const STATUS_OK = 0;
const STATUS_SERVER_NOT_STARTED = 32;
const STATUS_UNKNOWN = 255;

function charToVal(ch) {
  const i = ALPHABET.indexOf(String(ch));
  return i < 0 ? null : i;
}

function valToChar(v) {
  return ALPHABET[v] || '';
}

function randomDigit() {
  return crypto.randomInt(0, 34);
}

function codeIsValid(chars) {
  if (!Array.isArray(chars) || chars.length !== CODE_LENGTH) return false;
  let value = 0n;
  let place = 1n;
  for (const ch of chars) {
    const d = charToVal(ch);
    if (d === null) return false;
    value += BigInt(d) * place;
    place *= BASE;
  }
  return value % 7n === 0n;
}

function formatCode(all) {
  const n = all.slice(0, 8);
  const s = all.slice(8, 16);
  return 'U/' + n.slice(0, 4) + '-' + n.slice(4, 8) + '-' + s.slice(0, 4) + '-' + s.slice(4, 8);
}

function generateRoomCode() {
  const chars = [];
  for (let i = 0; i < CODE_LENGTH - 1; i++) chars.push(valToChar(randomDigit()));
  for (let d = 0; d < 34; d++) {
    const candidate = valToChar(d);
    if (codeIsValid(chars.concat(candidate))) return formatCode(chars.concat(candidate).join(''));
  }
  return formatCode(chars.concat(valToChar(randomDigit())).join(''));
}

function normalizeCode(code) {
  let s = String(code == null ? '' : code).trim().toUpperCase();
  if (s.startsWith('U/')) s = s.slice(2);
  s = s.replace(/[^0-9A-Z]/g, '');
  return s;
}

function parseRoomCode(code) {
  const raw = normalizeCode(code);
  if (raw.length !== CODE_LENGTH) return { ok: false, error: '房间码长度不对（应为 U/NNNN-NNNN-SSSS-SSSS）' };
  const chars = raw.split('');
  if (!codeIsValid(chars)) return { ok: false, error: '房间码校验失败，请检查是否输错' };
  const nnnn = raw.slice(0, 4) + '-' + raw.slice(4, 8);
  const ssss = raw.slice(8, 12) + '-' + raw.slice(12, 16);
  return { ok: true, code: formatCode(raw), nnnn, ssss, chars };
}

function networkFromCode(code) {
  const parsed = parseRoomCode(code);
  if (!parsed.ok) return parsed;
  return {
    ok: true,
    code: parsed.code,
    networkName: 'scaffolding-mc-' + parsed.nnnn,
    networkSecret: parsed.ssss,
  };
}

function parseServerHostname(hostname) {
  const m = String(hostname == null ? '' : hostname).match(/^scaffolding-mc-server-(\d+)$/);
  if (!m) return null;
  const port = parseInt(m[1], 10);
  if (!Number.isInteger(port) || port <= 1024 || port > 65535) return null;
  return port;
}

function machineId() {
  const parts = [];
  try {
    const ifs = os.networkInterfaces();
    for (const name of Object.keys(ifs).sort()) {
      for (const it of ifs[name] || []) {
        if (it.mac && it.mac !== '00:00:00:00:00:00') parts.push(it.mac);
      }
    }
  } catch {}
  parts.push(os.hostname(), os.platform(), os.arch(), os.release());
  return crypto.createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 32);
}

function encodeRequest(type, body) {
  const t = Buffer.from(String(type), 'ascii');
  const b = body && Buffer.isBuffer(body) ? body : Buffer.alloc(0);
  const header = Buffer.alloc(1 + t.length + 4);
  header.writeUInt8(t.length, 0);
  t.copy(header, 1);
  header.writeUInt32BE(b.length, 1 + t.length);
  return Buffer.concat([header, b]);
}

function decodeRequest(buf) {
  if (!buf || buf.length < 5) return null;
  const typeLen = buf.readUInt8(0);
  if (buf.length < 1 + typeLen + 4) return null;
  const type = buf.toString('ascii', 1, 1 + typeLen);
  const bodyLen = buf.readUInt32BE(1 + typeLen);
  const start = 1 + typeLen + 4;
  if (buf.length < start + bodyLen) return null;
  return { type, body: buf.slice(start, start + bodyLen), consumed: start + bodyLen };
}

function encodeResponse(status, body) {
  const b = body && Buffer.isBuffer(body) ? body : Buffer.alloc(0);
  const header = Buffer.alloc(5);
  header.writeUInt8(status, 0);
  header.writeUInt32BE(b.length, 1);
  return Buffer.concat([header, b]);
}

function decodeResponse(buf) {
  if (!buf || buf.length < 5) return null;
  const status = buf.readUInt8(0);
  const len = buf.readUInt32BE(1);
  if (buf.length < 5 + len) return null;
  const body = len > 0 ? buf.slice(5, 5 + len) : Buffer.alloc(0);
  return { status, body, consumed: 5 + len };
}

function listToBuffer(list) {
  return Buffer.from((Array.isArray(list) ? list : []).join('\0'), 'ascii');
}

function bufferToList(buf) {
  return String(buf == null ? '' : buf.toString ? buf.toString('utf8') : buf).split('\0').filter(Boolean);
}

function createCenterContext(opts) {
  return {
    mcPort: Number(opts && opts.mcPort) || 0,
    vendor: (opts && opts.vendor) || 'NCL',
    players: new Map(),
    baseProtocols: BASE_PROTOCOLS.slice(),
  };
}

function handleRequest(ctx, type, body) {
  if (type === 'c:ping') {
    const b = body && body.length <= 32 ? body : Buffer.alloc(0);
    return { status: STATUS_OK, body: b };
  }
  if (type === 'c:protocols') {
    return { status: STATUS_OK, body: listToBuffer(ctx.baseProtocols) };
  }
  if (type === 'c:server_port') {
    if (!ctx.mcPort || ctx.mcPort < 1 || ctx.mcPort > 65535) {
      return { status: STATUS_SERVER_NOT_STARTED, body: Buffer.alloc(0) };
    }
    const b = Buffer.alloc(2);
    b.writeUInt16BE(ctx.mcPort, 0);
    return { status: STATUS_OK, body: b };
  }
  if (type === 'c:player_ping') {
    try {
      const info = JSON.parse(body.toString('utf8'));
      const id = String(info.machine_id || info.name || 'unknown');
      const item = {
        name: String(info.name || ''),
        machine_id: id,
        vendor: String(info.vendor || ''),
        kind: 'GUEST',
        seenAt: Date.now(),
      };
      if (info.easytier_id) item.easytier_id = String(info.easytier_id);
      ctx.players.set(id, item);
    } catch {}
    return { status: STATUS_OK, body: Buffer.alloc(0) };
  }
  if (type === 'c:player_profiles_list') {
    const list = [{
      name: String(ctx.vendor || 'NCL'),
      machine_id: machineId(),
      vendor: String(ctx.vendor || 'NCL'),
      kind: 'HOST',
    }];
    const now = Date.now();
    for (const v of ctx.players.values()) {
      if (now - v.seenAt > 30000) continue;
      const item = { name: v.name, machine_id: v.machine_id, vendor: v.vendor, kind: 'GUEST' };
      if (v.easytier_id) item.easytier_id = v.easytier_id;
      list.push(item);
    }
    return { status: STATUS_OK, body: Buffer.from(JSON.stringify(list), 'utf8') };
  }
  return { status: STATUS_UNKNOWN, body: Buffer.from('unsupported protocol: ' + type, 'utf8') };
}

function createCenterServer(ctx) {
  const server = net.createServer((socket) => {
    let buffer = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (true) {
        const req = decodeRequest(buffer);
        if (!req) break;
        buffer = buffer.slice(req.consumed);
        const res = handleRequest(ctx, req.type, req.body);
        try { socket.write(encodeResponse(res.status, res.body)); } catch { break; }
      }
    });
    socket.on('error', () => {});
  });
  return server;
}

class ScaffoldingClient {
  constructor(host, port, opts) {
    const o = opts || {};
    this.host = host;
    this.port = Number(port);
    this.timeoutMs = o.timeoutMs || 4000;
    this.socket = null;
    this.buffer = Buffer.alloc(0);
    this.queue = [];
    this.closed = false;
  }

  destroyed() {
    return !this.socket || this.socket.destroyed;
  }

  _rejectAll(err) {
    while (this.queue.length) {
      const item = this.queue.shift();
      clearTimeout(item.timer);
      item.reject(err);
    }
  }

  _discardSocket() {
    this.buffer = Buffer.alloc(0);
    this._rejectAll(new Error('联机中心连接已重置'));
    try { if (this.socket) this.socket.destroy(); } catch {}
    this.socket = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      if (this.socket && !this.destroyed()) return resolve();
      const sock = net.connect(this.port, this.host);
      this.socket = sock;
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { sock.destroy(); } catch {}
          reject(new Error('连接联机中心超时'));
        }
      }, this.timeoutMs);
      sock.on('connect', () => {
        clearTimeout(timer);
        if (!settled) { settled = true; resolve(); }
      });
      sock.on('error', (e) => {
        clearTimeout(timer);
        if (!settled) { settled = true; reject(e); }
        else if (this.socket === sock) { this._discardSocket(); this._rejectAll(e); }
      });
      sock.on('data', (chunk) => {
        if (this.socket !== sock) return;
        this.buffer = Buffer.concat([this.buffer, chunk]);
        while (this.queue.length) {
          const res = decodeResponse(this.buffer);
          if (!res) break;
          this.buffer = this.buffer.slice(res.consumed);
          const item = this.queue.shift();
          clearTimeout(item.timer);
          item.resolve(res);
        }
      });
      sock.on('close', () => {
        if (this.socket !== sock) return;
        this.socket = null;
        this._rejectAll(new Error('联机中心连接已关闭'));
      });
    });
  }

  request(type, body) {
    if (this.closed) return Promise.reject(new Error('客户端已关闭'));
    return this.connect().then(() => new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.queue.findIndex((x) => x.timer === timer);
        if (idx >= 0) this.queue.splice(idx, 1);
        this._discardSocket();
        reject(new Error('联机中心无响应'));
      }, this.timeoutMs);
      this.queue.push({ resolve, reject, timer });
      try { this.socket.write(encodeRequest(type, body)); }
      catch (e) { clearTimeout(timer); this._discardSocket(); reject(e); }
    }));
  }

  close() {
    this.closed = true;
    this._rejectAll(new Error('客户端已关闭'));
    try { if (this.socket) this.socket.destroy(); } catch {}
    this.socket = null;
  }
}

async function queryServerPort(host, port, opts) {
  const client = new ScaffoldingClient(host, port, opts);
  try {
    const ping = await client.request('c:ping', Buffer.from('ncl', 'ascii'));
    if (ping.status !== STATUS_OK) throw new Error('联机中心 ping 失败（status=' + ping.status + '）');
    let protoBody = Buffer.alloc(0);
    try { protoBody = (await client.request('c:protocols', listToBuffer(BASE_PROTOCOLS))).body; } catch {}
    const supported = bufferToList(protoBody);
    if (supported.length && supported.indexOf('c:server_port') < 0) {
      throw new Error('联机中心不支持 c:server_port');
    }
    const res = await client.request('c:server_port', Buffer.alloc(0));
    if (res.status === STATUS_SERVER_NOT_STARTED) throw new Error('房主的游戏服务器尚未启动（未对局域网开放）');
    if (res.status !== STATUS_OK) throw new Error('获取端口失败（status=' + res.status + '）');
    if (res.body.length < 2) throw new Error('联机中心返回了无效的端口');
    const mcPort = res.body.readUInt16BE(0);
    if (!mcPort || mcPort === 0xffff) throw new Error('房主的游戏服务器尚未就绪');
    return { ok: true, mcPort, centerPort: Number(port), host, protocols: supported };
  } finally {
    client.close();
  }
}

function pickFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = addr && addr.port;
      srv.close(() => resolve(port));
    });
  });
}

module.exports = {
  ALPHABET,
  BASE_PROTOCOLS,
  SERVER_HOSTNAME_PREFIX,
  STATUS_OK,
  STATUS_SERVER_NOT_STARTED,
  charToVal,
  valToChar,
  codeIsValid,
  generateRoomCode,
  normalizeCode,
  parseRoomCode,
  formatCode,
  networkFromCode,
  parseServerHostname,
  machineId,
  encodeRequest,
  decodeRequest,
  encodeResponse,
  decodeResponse,
  listToBuffer,
  bufferToList,
  createCenterContext,
  handleRequest,
  createCenterServer,
  ScaffoldingClient,
  queryServerPort,
  pickFreePort,
};
