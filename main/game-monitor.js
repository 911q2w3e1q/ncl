'use strict';

const os = require('os');
const { execFile } = require('child_process');

const GAME_NAMES = new Set(['java', 'javaw', 'java.exe', 'javaw.exe', 'minecraft', 'minecraft.exe']);
const MAX_HISTORY = 90;

function isWindows() { return process.platform === 'win32'; }

function round(n, d) {
  const p = Math.pow(10, d || 0);
  return Math.round((Number(n) || 0) * p) / p;
}

function runCmd(file, args, timeout, cb) {
  try {
    execFile(file, args, { windowsHide: true, timeout: timeout || 8000, maxBuffer: 4 * 1024 * 1024 }, cb);
  } catch (e) { cb(e); }
}

function runPS(script, cb, exec) {
  (exec || runCmd)('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], 12000, cb);
}

function parseGlobalNvidia(stdout) {
  const lines = String(stdout || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  if (!lines.length) return null;
  let pctSum = 0, pctCount = 0, usedSum = 0, totalSum = 0, hasUsed = false, hasTotal = false;
  for (const line of lines) {
    const parts = line.split(',').map((x) => x.trim());
    const gpu = parseFloat(parts[0]);
    if (!isFinite(gpu)) continue;
    pctSum += Math.min(100, Math.max(0, gpu));
    pctCount++;
    if (parts.length > 1 && isFinite(parseFloat(parts[1]))) { usedSum += parseFloat(parts[1]); hasUsed = true; }
    if (parts.length > 2 && isFinite(parseFloat(parts[2]))) { totalSum += parseFloat(parts[2]); hasTotal = true; }
  }
  if (!pctCount) return null;
  return {
    percent: round(pctSum / pctCount, 1),
    memUsedMB: hasUsed ? round(usedSum, 0) : null,
    memTotalMB: hasTotal ? round(totalSum, 0) : null,
    gpuCount: pctCount,
    source: 'nvidia-smi',
  };
}

function parsePmon(stdout) {
  const out = {};
  const lines = String(stdout || '').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^#/.test(line)) continue;
    const parts = line.split(/\s+/);
    if (parts.length < 5) continue;
    const pid = parseInt(parts[1], 10);
    const sm = parseFloat(parts[3]);
    const mem = parseFloat(parts[4]);
    if (!pid) continue;
    out[pid] = {
      gpu: isFinite(sm) ? round(Math.min(100, Math.max(0, sm)), 1) : 0,
      gpuMemMB: isFinite(mem) ? round(mem, 0) : 0,
    };
  }
  return out;
}

function parseProcRows(stdout) {
  const rows = [];
  const lines = String(stdout || '').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split('|');
    if (parts.length < 4) continue;
    const pid = parseInt(parts[0], 10);
    const name = parts[1] || '';
    const memMB = parseFloat(parts[2]);
    const cpuTicks = parseFloat(parts[3]);
    if (!pid || !name) continue;
    rows.push({
      pid,
      name,
      memMB: isFinite(memMB) ? round(memMB / 1048576, 1) : 0,
      cpuTicks: isFinite(cpuTicks) ? cpuTicks : 0,
      cmd: parts.slice(4).join('|'),
    });
  }
  return rows;
}

function cpuSnapshot(osMod) {
  const sys = osMod || os;
  const cpus = sys.cpus() || [];
  let idle = 0;
  let total = 0;
  for (const c of cpus) {
    const t = c.times || {};
    const all = (t.user || 0) + (t.nice || 0) + (t.sys || 0) + (t.idle || 0) + (t.irq || 0);
    idle += t.idle || 0;
    total += all;
  }
  return { idle, total, cores: cpus.length || 1, model: cpus.length ? cpus[0].model : '' };
}

function createMonitor(opts) {
  const o = opts || {};
  const exec = o.exec || runCmd;
  const platform = o.platform || process.platform;
  const osMod = o.os || os;
  const now = o.now || (() => Date.now());
  const getGamePid = o.getGamePid || (() => null);
  const history = { cpu: [], gpu: [], mem: [], gameMem: [] };
  let lastCpu = null;
  let lastProc = new Map();
  let lastTs = 0;

  function push(arr, v) {
    arr.push(v);
    if (arr.length > MAX_HISTORY) arr.shift();
  }

  function globalCpu() {
    const c = cpuSnapshot(osMod);
    let percent = 0;
    if (lastCpu && c.total > lastCpu.total) {
      const dTotal = c.total - lastCpu.total;
      const dIdle = c.idle - lastCpu.idle;
      percent = round(((dTotal - dIdle) / dTotal) * 100, 1);
    }
    lastCpu = c;
    return { percent, cores: c.cores, model: c.model };
  }

  function globalMem() {
    const total = osMod.totalmem();
    const free = osMod.freemem();
    return {
      totalMB: round(total / 1048576, 0),
      freeMB: round(free / 1048576, 0),
      usedMB: round((total - free) / 1048576, 0),
      percent: total ? round(((total - free) / total) * 100, 1) : 0,
    };
  }

  function nvidiaGlobal(cb) {
    if (platform !== 'win32') { cb(null); return; }
    exec('nvidia-smi', ['--query-gpu=utilization.gpu,memory.used,memory.total', '--format=csv,noheader,nounits'], 8000, (err, stdout) => {
      if (err) { cb(null); return; }
      cb(parseGlobalNvidia(stdout));
    });
  }

  function nvidiaProcesses(cb) {
    if (platform !== 'win32') { cb({}); return; }
    exec('nvidia-smi', ['pmon', '-c', '1'], 8000, (err, stdout) => {
      if (err) { cb({}); return; }
      cb(parsePmon(stdout));
    });
  }

  function winProcRows(cb) {
    if (platform !== 'win32') { cb([]); return; }
    const script = [
      '$ErrorActionPreference = "SilentlyContinue"',
      'Get-CimInstance Win32_Process | ForEach-Object {',
      '  $cpu = [double]$_.KernelModeTime + [double]$_.UserModeTime',
      '  "{0}|{1}|{2}|{3}|{4}" -f $_.ProcessId, $_.Name, $_.WorkingSetSize, $cpu, $_.CommandLine',
      '}',
    ].join('\n');
    runPS(script, (err, stdout) => {
      if (err) { cb(null, []); return; }
      cb(null, parseProcRows(stdout));
    }, exec);
  }

  function unixProcRows(cb) {
    if (platform === 'win32') { cb([]); return; }
    exec('ps', ['-eo', 'pid=,comm=,rss=,time='], 8000, (err, stdout) => {
      if (err) { cb(null, []); return; }
      const rows = [];
      for (const raw of String(stdout || '').split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
        const parts = line.split(/\s+/);
        if (parts.length < 4) continue;
        const pid = parseInt(parts[0], 10);
        const name = parts[1] || '';
        const rss = parseFloat(parts[2]);
        const tstr = parts[3] || '00:00:00';
        const seg = tstr.split(':').map(Number);
        let secs = 0;
        for (const s of seg) secs = secs * 60 + (isFinite(s) ? s : 0);
        if (!pid) continue;
        rows.push({ pid, name, memMB: isFinite(rss) ? round(rss / 1024, 1) : 0, cpuTicks: round(secs * 10000000, 0), cmd: '' });
      }
      cb(null, rows);
    });
  }

  function snapshot(cb) {
    const ts = now();
    const dt = lastTs ? Math.max(1, ts - lastTs) : 1000;
    lastTs = ts;
    const cpu = globalCpu();
    const mem = globalMem();
    const gamePid = getGamePid();
    const collectRows = platform === 'win32' ? winProcRows : unixProcRows;

    collectRows((rowsErr, rows) => {
      nvidiaGlobal((gpuInfo) => {
        nvidiaProcesses((gpuProcs) => {
          const curProcs = new Map();
          const processes = [];
          for (const r of rows) {
            const lower = String(r.name).toLowerCase().replace(/\.exe$/, '');
            const prev = lastProc.get(r.pid);
            let cpuPct = 0;
            if (prev !== undefined && r.cpuTicks >= prev) {
              const dTicks = r.cpuTicks - prev;
              cpuPct = round((dTicks / (dt * 10000 * cpu.cores)) * 100, 1);
              cpuPct = Math.min(100, Math.max(0, cpuPct));
            }
            curProcs.set(r.pid, r.cpuTicks);
            const isGame = GAME_NAMES.has(lower) || r.pid === gamePid;
            const gp = gpuProcs[r.pid] || null;
            if (!isGame) continue;
            processes.push({
              pid: r.pid,
              name: r.name,
              cpu: cpuPct,
              memMB: r.memMB,
              gpu: gp ? gp.gpu : null,
              gpuMemMB: gp ? gp.gpuMemMB : null,
              isGame: true,
              isTracked: r.pid === gamePid,
            });
          }
          lastProc = curProcs;
          processes.sort((a, b) => b.memMB - a.memMB);

          let gameMem = 0;
          let gameCpu = 0;
          let gpuVals = 0;
          let gpuCount = 0;
          for (const p of processes) {
            gameMem += p.memMB;
            gameCpu += p.cpu;
            if (typeof p.gpu === 'number') { gpuVals += p.gpu; gpuCount++; }
          }

          push(history.cpu, cpu.percent);
          if (gpuInfo) push(history.gpu, gpuInfo.percent);
          else history.gpu = [];
          push(history.mem, mem.percent);
          push(history.gameMem, round(gameMem, 1));

          cb(null, {
            ok: true,
            supported: platform === 'win32' || platform === 'linux' || platform === 'darwin',
            platform,
            ts,
            global: {
              cpu,
              gpu: gpuInfo || { percent: null, memUsedMB: null, memTotalMB: null, source: 'none' },
              memory: mem,
            },
            game: {
              processCount: processes.length,
              totalMemMB: round(gameMem, 1),
              totalCpu: round(gameCpu, 1),
              totalGpu: gpuCount ? round(gpuVals / gpuCount, 1) : null,
              processes,
            },
            history: {
              cpu: history.cpu.slice(),
              gpu: history.gpu.slice(),
              mem: history.mem.slice(),
              gameMem: history.gameMem.slice(),
            },
          });
        });
      });
    });
  }

  function kill(pid, cb) {
    const id = parseInt(pid, 10);
    if (!id || id <= 0) { cb({ ok: false, reason: 'invalid' }); return; }
    if (platform !== 'win32') {
      try { process.kill(id, 'SIGKILL'); cb({ ok: true, pid: id }); }
      catch (e) { cb({ ok: false, reason: e.message, pid: id }); }
      return;
    }
    exec('taskkill.exe', ['/PID', String(id), '/F', '/T'], 12000, (err) => {
      if (err) { cb({ ok: false, reason: err.message, pid: id }); return; }
      cb({ ok: true, pid: id });
    });
  }

  function reset() {
    lastCpu = null;
    lastProc = new Map();
    lastTs = 0;
    history.cpu = [];
    history.gpu = [];
    history.mem = [];
    history.gameMem = [];
  }

  return { snapshot, kill, reset, parseGlobalNvidia, parsePmon, parseProcRows };
}

module.exports = { createMonitor, isWindows, round, parseGlobalNvidia, parsePmon, parseProcRows };
