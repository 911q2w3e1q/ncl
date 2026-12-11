'use strict';

const assert = require('assert');
const path = require('path');
const fs = require('fs');
const gm = require('../main/game-monitor');

let pass = 0;
let fail = 0;
function ok(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.log('  ✗ ' + name + ' -> ' + e.message); }
}
function okAsync(name, fn) {
  return Promise.resolve().then(fn).then(() => { pass++; console.log('  ✓ ' + name); })
    .catch((e) => { fail++; console.log('  ✗ ' + name + ' -> ' + e.message); });
}

function main() {
  console.log('game-monitor 单元测试');

  ok('parseGlobalNvidia 解析单卡三字段', () => {
    const r = gm.parseGlobalNvidia('42, 2048, 8192\n');
    assert.equal(r.percent, 42);
    assert.equal(r.memUsedMB, 2048);
    assert.equal(r.memTotalMB, 8192);
    assert.equal(r.source, 'nvidia-smi');
  });

  ok('parseGlobalNvidia 空输出返回 null', () => {
    assert.equal(gm.parseGlobalNvidia('  \n'), null);
  });

  ok('parseGlobalNvidia 多卡取平均利用率、显存求和', () => {
    const r = gm.parseGlobalNvidia('40, 1000, 4000\n80, 2000, 4000\n');
    assert.equal(r.gpuCount, 2);
    assert.equal(r.percent, 60);
    assert.equal(r.memUsedMB, 3000);
    assert.equal(r.memTotalMB, 8000);
  });

  ok('parseGlobalNvidia 利用率钳制在 0-100', () => {
    assert.equal(gm.parseGlobalNvidia('150, 1, 2').percent, 100);
    assert.equal(gm.parseGlobalNvidia('-5, 1, 2').percent, 0);
  });

  ok('parsePmon 解析多进程 GPU 占用', () => {
    const out = '# gpu pid type sm mem enc dec\n    0   1234 C   35  512  -   -\n    0   5678 C   80 1024  -   -';
    const r = gm.parsePmon(out);
    assert.equal(r[1234].gpu, 35);
    assert.equal(r[1234].gpuMemMB, 512);
    assert.equal(r[5678].gpu, 80);
  });

  ok('parsePmon 忽略表头与残行', () => {
    assert.deepEqual(gm.parsePmon('# header\nabc'), {});
  });

  ok('parseProcRows 解析进程行', () => {
    const out = '100|java.exe|2147483648|123456789|net.minecraft.client.main.Main\n200|chrome.exe|524288000|99999999|chrome';
    const r = gm.parseProcRows(out);
    assert.equal(r.length, 2);
    assert.equal(r[0].pid, 100);
    assert.equal(r[0].memMB, 2048);
    assert.equal(r[0].cmd, 'net.minecraft.client.main.Main');
  });

  ok('parseProcRows 跳过残行', () => {
    assert.deepEqual(gm.parseProcRows('bad|line\n1|a|2'), []);
  });

  ok('round 精度正确', () => {
    assert.equal(gm.round(1.2345, 2), 1.23);
    assert.equal(gm.round(99.99, 0), 100);
  });

  const cpuSeq = [
    { idle: 100, total: 200 }, { idle: 150, total: 400 },
  ];
  let ci = 0;
  const fakeOs = {
    cpus: () => [{ model: 'Fake CPU', times: { user: cpuSeq[ci].total - cpuSeq[ci].idle, idle: cpuSeq[ci].idle, sys: 0, nice: 0, irq: 0 } }],
    totalmem: () => 8 * 1048576 * 1024,
    freemem: () => 3 * 1048576 * 1024,
  };
  let tick = 1000;
  const procRows = '100|java.exe|1048576000|1000000|net.minecraft.client.main.Main\n200|explorer.exe|104857600|50000|explorer';
  const nvidiaGlobalOut = '42, 2048, 8192';
  const nvidiaPmonOut = '# gpu pid type sm mem\n    0   100 C   55  512';

  function fakeExec(file, args, timeout, cb) {
    if (/nvidia-smi/.test(file)) {
      if (args && args[0] === 'pmon') cb(null, nvidiaPmonOut);
      else cb(null, nvidiaGlobalOut);
      return;
    }
    if (/powershell/.test(file)) { cb(null, procRows); return; }
    if (/taskkill/.test(file)) { cb(null, ''); return; }
    cb(new Error('unknown cmd ' + file));
  }

  return okAsync('snapshot 采集合规结构（Windows 模拟）', () => {
    const mon = gm.createMonitor({
      exec: fakeExec,
      platform: 'win32',
      os: fakeOs,
      now: () => tick,
      getGamePid: () => 100,
    });
    return new Promise((resolve, reject) => {
      ci = 0;
      mon.snapshot((err, snap) => {
        try {
          assert.ifError(err);
          assert.equal(snap.ok, true);
          assert.equal(snap.platform, 'win32');
          assert.equal(snap.global.cpu.cores, 1);
          assert.equal(snap.global.gpu.percent, 42);
          assert.equal(snap.global.memory.totalMB, 8192);
          assert.equal(snap.game.processCount, 1);
          assert.equal(snap.game.processes[0].pid, 100);
          assert.equal(snap.game.processes[0].gpu, 55);
          assert.equal(snap.game.processes[0].gpuMemMB, 512);
          assert.equal(snap.game.totalMemMB, 1000);
          assert.equal(snap.history.cpu.length, 1);
          resolve();
        } catch (e) { reject(e); }
      });
    });
  })
  .then(() => okAsync('snapshot 只纳入游戏进程，排除 explorer', () => {
    const mon = gm.createMonitor({ exec: fakeExec, platform: 'win32', os: fakeOs, now: () => tick, getGamePid: () => 100 });
    return new Promise((resolve, reject) => {
      mon.snapshot((err, snap) => {
        try {
          assert.equal(snap.game.processCount, 1);
          assert.equal(snap.game.processes[0].name, 'java.exe');
          resolve();
        } catch (e) { reject(e); }
      });
    });
  }))
  .then(() => okAsync('kill 无效 pid 返回 invalid', () => {
    const mon = gm.createMonitor({ exec: fakeExec, platform: 'win32', os: fakeOs });
    return new Promise((resolve, reject) => {
      mon.kill(0, (r) => { try { assert.equal(r.ok, false); assert.equal(r.reason, 'invalid'); resolve(); } catch (e) { reject(e); } });
    });
  }))
  .then(() => okAsync('kill 有效 pid 调用 taskkill 成功', () => {
    const mon = gm.createMonitor({ exec: fakeExec, platform: 'win32', os: fakeOs });
    return new Promise((resolve, reject) => {
      mon.kill(100, (r) => { try { assert.equal(r.ok, true); assert.equal(r.pid, 100); resolve(); } catch (e) { reject(e); } });
    });
  }))
  .then(() => okAsync('snapshot 无 N卡时 GPU 降级为 none', () => {
    const noGpuExec = (file, args, t, cb) => {
      if (/nvidia-smi/.test(file)) { cb(new Error('not found')); return; }
      if (/powershell/.test(file)) { cb(null, procRows); return; }
      cb(new Error('unknown'));
    };
    const mon = gm.createMonitor({ exec: noGpuExec, platform: 'win32', os: fakeOs, now: () => tick, getGamePid: () => 100 });
    return new Promise((resolve, reject) => {
      mon.snapshot((err, snap) => {
        try {
          assert.equal(snap.global.gpu.source, 'none');
          assert.equal(snap.game.processes[0].gpu, null);
          assert.equal(snap.history.gpu.length, 0, '无 N卡时不记录 GPU 历史，避免画 0% 假曲线');
          resolve();
        } catch (e) { reject(e); }
      });
    });
  }))
  .then(() => okAsync('CPU 占用率量纲正确：两帧 ticks 差值得出合理百分比（非恒0、非虚高1000倍）', () => {
    const cores = 8;
    const eightCoreOs = {
      cpus: () => Array.from({ length: cores }, () => ({ model: 'Fake', times: { user: 100, idle: 100, sys: 0, nice: 0, irq: 0 } })),
      totalmem: () => 8 * 1048576 * 1024,
      freemem: () => 3 * 1048576 * 1024,
    };
    let frame = 0;
    const ticksA = 1000000;
    const ticksB = 9000000;
    const cpuExec = (file, args, t, cb) => {
      if (/powershell/.test(file)) {
        const ticks = frame === 0 ? ticksA : ticksB;
        cb(null, `100|java.exe|1048576000|${ticks}|net.minecraft.client.main.Main`);
        return;
      }
      cb(new Error('unknown ' + file));
    };
    let clock = 1000;
    const mon = gm.createMonitor({ exec: cpuExec, platform: 'win32', os: eightCoreOs, now: () => clock, getGamePid: () => 100 });
    const snap = () => new Promise((resolve, reject) => mon.snapshot((err, s) => err ? reject(err) : resolve(s)));
    return snap().then((first) => {
      assert.equal(first.game.processes[0].cpu, 0, '首帧无基准，CPU 应为 0');
      frame = 1;
      clock = 3000;
      return snap();
    }).then((second) => {
      const cpu = second.game.processes[0].cpu;
      const expected = (ticksB - ticksA) / (2000 * 10000 * cores) * 100;
      assert.ok(Math.abs(cpu - expected) < 0.1, '期望约 ' + expected + '%，实际 ' + cpu + '%');
      assert.ok(cpu > 0 && cpu < 100, 'CPU 应在合理区间，非恒0也非被钳到100');
    });
  }))
  .then(() => {
    console.log('\n' + pass + ' 通过，' + fail + ' 失败');
    if (fail > 0) process.exitCode = 1;
  });
}

main();
