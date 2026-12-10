'use strict';

const easyTier = require('./easytier');
const scaffolding = require('./scaffolding');
const hubCode = require('./hub-code');
const onlineTunnel = require('./online-tunnel');

const VENDOR = 'NCL-HUB';

function createState() {
  return {
    node: new easyTier.EasyTierNode(),
    role: '',
    roomCode: '',
    centerPort: 0,
    centerHost: '',
    centerServer: null,
    centerCtx: null,
    mcPort: 0,
    heartbeat: null,
    address: '',
  };
}

const state = createState();

function stop() {
  try { if (state.heartbeat) { clearInterval(state.heartbeat); state.heartbeat = null; } } catch {}
  try { if (state.centerServer) { state.centerServer.close(); state.centerServer = null; } } catch {}
  try { state.node.stop(); } catch {}
  state.role = '';
  state.roomCode = '';
  state.centerPort = 0;
  state.centerHost = '';
  state.centerCtx = null;
  state.mcPort = 0;
  state.address = '';
}

let opChain = Promise.resolve();
function runOp(fn) {
  const result = opChain.then(fn, fn);
  opChain = result.then(() => {}, () => {});
  return result;
}

function genCode() {
  return hubCode.generateRoomCode();
}

function checkCode(code) {
  return hubCode.checkCode(code);
}

async function host(payload) {
  try {
    stop();
    const givenCode = payload && payload.code;
    const netInfo = hubCode.networkFromCode(givenCode || hubCode.generateRoomCode());
    if (!netInfo.ok) return { ok: false, error: netInfo.error };
    const code = netInfo.code;
    const centerPort = await scaffolding.pickFreePort();
    const hostname = hubCode.SERVER_HOSTNAME_PREFIX + centerPort;
    await state.node.start({
      networkName: netInfo.networkName,
      networkSecret: netInfo.networkSecret,
      hostname,
    });
    if (state.role && state.role !== 'HOST') { stop(); return { ok: false, error: '联机操作已被新的操作取代' }; }
    state.centerCtx = scaffolding.createCenterContext({ mcPort: 0, vendor: VENDOR });
    state.centerServer = scaffolding.createCenterServer(state.centerCtx);
    await new Promise((resolve, reject) => {
      state.centerServer.once('error', reject);
      state.centerServer.listen(centerPort, '0.0.0.0', resolve);
    });
    state.role = 'HOST';
    state.roomCode = code;
    state.centerPort = centerPort;
    state.centerHost = '';
    return { ok: true, code, centerPort, hostname, networkName: netInfo.networkName };
  } catch (e) {
    stop();
    return { ok: false, error: e.message };
  }
}

async function setHostPort(portValue) {
  try {
    const port = Number(portValue);
    if (!port || port < 1 || port > 65535) return { ok: false, error: '端口无效' };
    if (!state.centerCtx) return { ok: false, error: '尚未创建联机房间' };
    state.centerCtx.mcPort = port;
    state.mcPort = port;
    return { ok: true, port };
  } catch (e) { return { ok: false, error: e.message }; }
}

async function scanHostPort() {
  try {
    const ports = await onlineTunnel.findMinecraftPorts();
    if (state.centerCtx && ports.length) state.centerCtx.mcPort = ports[0];
    return { ok: true, ports, selected: ports[0] || 0 };
  } catch (e) { return { ok: false, error: e.message }; }
}

async function join(payload) {
  try {
    stop();
    const code = payload && payload.code;
    const netInfo = hubCode.networkFromCode(code);
    if (!netInfo.ok) return { ok: false, error: netInfo.error };
    await state.node.start({
      networkName: netInfo.networkName,
      networkSecret: netInfo.networkSecret,
      hostname: 'ncl-hub-guest-' + scaffolding.machineId().slice(0, 8),
    });
    const found = await state.node.findCenter(25000, hubCode.parseServerHostname);
    if (!found.ok) { stop(); return { ok: false, error: found.error }; }
    const queried = await scaffolding.queryServerPort(found.host, found.centerPort, { timeoutMs: 5000 });
    if (!queried.ok) { stop(); return { ok: false, error: queried.error }; }
    state.role = 'GUEST';
    state.roomCode = netInfo.code;
    state.centerHost = found.host;
    state.centerPort = found.centerPort;
    state.mcPort = queried.mcPort;
    const guestId = scaffolding.machineId();
    try {
      const ping = new scaffolding.ScaffoldingClient(found.host, found.centerPort, { timeoutMs: 5000 });
      try {
        await ping.request('c:player_ping', Buffer.from(JSON.stringify({
          name: (payload && payload.playerName) || 'NCL玩家',
          machine_id: guestId,
          vendor: VENDOR,
        })));
      } finally { ping.close(); }
    } catch {}
    state.heartbeat = setInterval(async () => {
      const hb = new scaffolding.ScaffoldingClient(found.host, found.centerPort, { timeoutMs: 4000 });
      try {
        await hb.request('c:player_ping', Buffer.from(JSON.stringify({
          name: (payload && payload.playerName) || 'NCL玩家',
          machine_id: guestId,
          vendor: VENDOR,
        })));
      } catch {} finally { hb.close(); }
    }, 5000);
    if (state.heartbeat.unref) state.heartbeat.unref();
    const address = found.host + ':' + queried.mcPort;
    state.address = address;
    return { ok: true, code: netInfo.code, address, host: found.host, mcPort: queried.mcPort };
  } catch (e) {
    stop();
    return { ok: false, error: e.message };
  }
}

function status() {
  try {
    return {
      ok: true,
      status: {
        running: state.node.running,
        role: state.role,
        roomCode: state.roomCode,
        host: state.centerHost,
        centerPort: state.centerPort,
        mcPort: state.mcPort,
        address: state.address,
        bin: easyTier.binInfo(),
        logs: state.node.status().logs,
      },
    };
  } catch (e) { return { ok: false, error: e.message }; }
}

module.exports = {
  VENDOR,
  createState,
  stop,
  runOp,
  genCode,
  checkCode,
  host,
  setHostPort,
  scanHostPort,
  join,
  status,
  _state: state,
};
