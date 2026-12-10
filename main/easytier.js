'use strict';

const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn, execFile } = require('child_process');

const scaffolding = require('./scaffolding');

let customBinDir = '';

function candidates() {
  const list = [];
  if (customBinDir) list.push(customBinDir);
  const res = process.resourcesPath || '';
  const platformDir = process.platform === 'win32' ? 'win32' : process.platform === 'darwin' ? 'darwin' : 'linux';
  if (res) {
    list.push(path.join(res, 'easytier'));
    list.push(path.join(res, 'easytier', platformDir));
  }
  list.push(path.join(__dirname, '..', 'easytier'));
  list.push(path.join(__dirname, '..', 'easytier', platformDir));
  list.push(path.join(process.cwd(), 'easytier'));
  list.push(path.join(process.cwd(), 'easytier', platformDir));
  return list;
}

function binaryName(base) {
  return process.platform === 'win32' ? base + '.exe' : base;
}

function resolveBinary(base) {
  const name = binaryName(base);
  for (const dir of candidates()) {
    const p = path.join(dir, name);
    try { if (fs.existsSync(p) && fs.statSync(p).isFile()) return p; } catch {}
  }
  return '';
}

function setBinDir(dir) {
  customBinDir = String(dir || '').trim();
}

function binInfo() {
  const core = resolveBinary('easytier-core');
  const cli = resolveBinary('easytier-cli');
  return { core, cli, ready: !!core && !!cli, dir: core ? path.dirname(core) : '' };
}

function runCli(args, timeoutMs) {
  const cli = resolveBinary('easytier-cli');
  if (!cli) return Promise.reject(new Error('未找到 easytier-cli，请先在联机设置里安装 EasyTier 组件'));
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;
    try {
      execFile(cli, args, { timeout: timeoutMs || 8000, maxBuffer: 8 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (err) return reject(new Error((stderr || err.message || 'easytier-cli 执行失败').trim().slice(0, 300)));
        resolve(stdout || '');
      });
      timer = setTimeout(() => {
        if (!settled) { settled = true; reject(new Error('easytier-cli 查询超时')); }
      }, (timeoutMs || 8000) + 500);
    } catch (e) {
      settled = true;
      reject(e);
    }
  });
}

function parseCliJson(text) {
  const s = String(text || '').trim();
  if (!s) return null;
  const start = s.search(/[[{]/);
  if (start < 0) return null;
  try { return JSON.parse(s.slice(start)); } catch {}
  const lines = s.split(/\r?\n/).filter((l) => /^\s*[[{]/.test(l));
  for (const line of lines) {
    try { return JSON.parse(line); } catch {}
  }
  return null;
}

function pickPeerIp(peer) {
  if (!peer || typeof peer !== 'object') return '';
  const keys = ['ipv4', 'virtual_ipv4', 'virtual_ip', 'ip', 'virtualIpv4'];
  for (const k of keys) {
    const v = peer[k];
    if (typeof v === 'string' && /^\d+\.\d+\.\d+\.\d+$/.test(v.trim())) return v.trim();
  }
  if (peer.peer_info) return pickPeerIp(peer.peer_info);
  if (Array.isArray(peer.ipv4_addr)) {
    for (const v of peer.ipv4_addr) {
      if (typeof v === 'string' && /^\d+\.\d+\.\d+\.\d+$/.test(v)) return v;
    }
  }
  return '';
}

function peerHostname(peer) {
  if (!peer || typeof peer !== 'object') return '';
  const keys = ['hostname', 'host_name', 'nickname', 'name'];
  for (const k of keys) {
    if (typeof peer[k] === 'string' && peer[k].trim()) return peer[k].trim();
  }
  if (peer.peer_info) return peerHostname(peer.peer_info);
  return '';
}

class EasyTierNode {
  constructor() {
    this.proc = null;
    this.rpcPortal = 0;
    this.networkName = '';
    this.hostname = '';
    this.logLines = [];
    this.onLog = null;
    this.onExit = null;
    this.startedAt = 0;
  }

  get running() { return !!(this.proc && !this.proc.killed); }

  _push(line) {
    const t = String(line || '').trim();
    if (!t) return;
    this.logLines.push(t);
    if (this.logLines.length > 300) this.logLines.shift();
    if (this.onLog) { try { this.onLog(t); } catch {} }
  }

  async start(opts) {
    const o = opts || {};
    const core = resolveBinary('easytier-core');
    if (!core) throw new Error('未找到 easytier-core，请先在联机设置里安装 EasyTier 组件');
    if (!o.networkName || !o.networkSecret) throw new Error('缺少 EasyTier 网络名或密钥');
    this.stop();

    const rpcPortal = Number(o.rpcPortal) || await scaffolding.pickFreePort();
    const args = [
      '--network-name', String(o.networkName),
      '--network-secret', String(o.networkSecret),
      '--dhcp',
      '--rpc-portal', String(rpcPortal),
      '--console-log-level', 'info',
    ];
    if (o.hostname) args.push('--hostname', String(o.hostname));
    if (o.instanceName) args.push('--instance-name', String(o.instanceName));
    if (o.noTun) args.push('--no-tun');
    if (Array.isArray(o.extraArgs)) args.push(...o.extraArgs.map(String));

    this.rpcPortal = rpcPortal;
    this.networkName = String(o.networkName);
    this.hostname = String(o.hostname || '');
    this.logLines = [];
    this.startedAt = Date.now();

    return new Promise((resolve, reject) => {
      let settled = false;
      let proc;
      try {
        proc = spawn(core, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
      } catch (e) {
        return reject(new Error('无法启动 easytier-core：' + e.message));
      }
      this.proc = proc;
      const onChunk = (buf) => {
        const text = buf.toString('utf8');
        for (const line of text.split(/\r?\n/)) {
          if (!line.trim()) continue;
          this._push(line);
          if (!settled && /easytier.*(running|started)|TUN device|network.*(ready|started)|New peer connection/i.test(line)) {
            settled = true;
            resolve({ ok: true, rpcPortal, hostname: this.hostname, networkName: this.networkName });
          }
        }
      };
      proc.stdout.on('data', onChunk);
      proc.stderr.on('data', onChunk);
      proc.on('error', (e) => {
        this._push('easytier-core 启动失败：' + e.message);
        if (!settled) { settled = true; reject(new Error('easytier-core 启动失败：' + e.message)); }
      });
      proc.on('exit', (code) => {
        this._push('easytier-core 退出（code=' + code + '）');
        if (this.proc === proc) this.proc = null;
        if (!settled) { settled = true; reject(new Error('easytier-core 意外退出，code=' + code)); }
        if (this.onExit) { try { this.onExit(code); } catch {} }
      });
      setTimeout(() => {
        if (!settled && this.running) {
          settled = true;
          resolve({ ok: true, rpcPortal, hostname: this.hostname, networkName: this.networkName, warning: '启动后未捕获就绪日志，请查看节点状态' });
        }
      }, 6000).unref?.();
    });
  }

  stop() {
    const had = !!this.proc;
    try { if (this.proc) this.proc.kill(); } catch {}
    this.proc = null;
    this.rpcPortal = 0;
    this.networkName = '';
    this.hostname = '';
    this.startedAt = 0;
    this.logLines = [];
    return had;
  }

  status() {
    return {
      running: this.running,
      rpcPortal: this.rpcPortal,
      networkName: this.networkName,
      hostname: this.hostname,
      startedAt: this.startedAt,
      logs: this.logLines.slice(-30),
    };
  }

  async peers() {
    if (!this.rpcPortal) return [];
    const text = await runCli(['-p', '127.0.0.1:' + this.rpcPortal, '-o', 'json', 'peer']);
    const data = parseCliJson(text);
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.peers)) return data.peers;
    if (data && Array.isArray(data.data)) return data.data;
    return [];
  }

  async selfInfo() {
    if (!this.rpcPortal) return null;
    const text = await runCli(['-p', '127.0.0.1:' + this.rpcPortal, '-o', 'json', 'node', 'info']);
    return parseCliJson(text);
  }

  async findCenter(timeoutMs, parseHostname) {
    const parse = typeof parseHostname === 'function' ? parseHostname : scaffolding.parseServerHostname;
    const deadline = Date.now() + (timeoutMs || 20000);
    let lastErr = null;
    while (Date.now() < deadline) {
      try {
        const peers = await this.peers();
        for (const peer of peers) {
          const hostname = peerHostname(peer);
          const centerPort = parse(hostname);
          if (!centerPort) continue;
          const ip = pickPeerIp(peer);
          if (!ip) continue;
          return { ok: true, host: ip, centerPort, hostname };
        }
      } catch (e) { lastErr = e; }
      await new Promise((r) => setTimeout(r, 900));
    }
    return { ok: false, error: lastErr ? lastErr.message : '未在网络中找到联机中心（房主）' };
  }
}

module.exports = {
  EasyTierNode,
  setBinDir,
  binInfo,
  resolveBinary,
  runCli,
  parseCliJson,
  pickPeerIp,
  peerHostname,
};
