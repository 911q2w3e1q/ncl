'use strict';

const activeLimiterGroups = new Set();

class ProbeCache {
  constructor(ttlMs, now, maxEntries) {
    this.ttl = Math.max(0, Number(ttlMs) || 0);
    this._now = typeof now === 'function' ? now : () => Date.now();
    this.max = Math.max(1, Number(maxEntries) || 32);
    this.map = new Map();
  }
  static keyOf(sources) {
    return (sources || []).map((s) => s && s.url ? s.url : '').sort().join('|');
  }
  get(key) {
    const hit = this.map.get(key);
    if (!hit) return null;
    if (this.ttl > 0 && this._now() - hit.at > this.ttl) {
      this.map.delete(key);
      return null;
    }
    return hit.value;
  }
  set(key, value) {
    if (!key) return false;
    this.map.delete(key);
    this.map.set(key, { at: this._now(), value });
    while (this.map.size > this.max) {
      const oldest = this.map.keys().next().value;
      this.map.delete(oldest);
    }
    return true;
  }
  clear() { this.map.clear(); }
  get size() { return this.map.size; }
}

const sharedProbeCache = new ProbeCache(30000);

function setActiveSpeedLimitKB(kb) {
  const bps = bytesPerSecondFromKB(kb);
  for (const group of activeLimiterGroups) group.setRate(bps);
}

class LimiterGroup {
  constructor() {
    this.rate = 0;
    this.members = new Set();
  }
  setRate(bps) {
    this.rate = Math.max(0, Number(bps) || 0);
    for (const m of this.members) m.setRate(this.rate);
  }
  attach(bucket) {
    this.members.add(bucket);
    bucket.setRate(this.rate);
    return bucket;
  }
  detach(bucket) { this.members.delete(bucket); }
  join() { activeLimiterGroups.add(this); }
  leave() { activeLimiterGroups.delete(this); }
}

class TokenBucket {
  constructor(bytesPerSecond, now, group) {
    this.rate = Math.max(0, Number(bytesPerSecond) || 0);
    this._now = typeof now === 'function' ? now : () => Date.now();
    this.capacity = this.rate > 0 ? Math.max(1, Math.ceil(this.rate * 0.1)) : 0;
    this.tokens = this.capacity;
    this._last = this._now();
    if (group && typeof group.attach === 'function') group.attach(this);
  }
  setRate(bytesPerSecond) {
    const next = Math.max(0, Number(bytesPerSecond) || 0);
    const used = this.capacity - this.tokens;
    this.rate = next;
    this.capacity = next > 0 ? Math.max(1, Math.ceil(next * 0.1)) : 0;
    this.tokens = this.capacity > 0 ? Math.max(0, this.capacity - used) : 0;
    this._last = this._now();
  }
  _refill() {
    if (this.rate <= 0) return;
    const t = this._now();
    const dt = Math.max(0, t - this._last);
    this._last = t;
    this.tokens = Math.min(this.capacity, this.tokens + dt / 1000 * this.rate);
  }
  charge(bytes) {
    if (this.rate <= 0) return 0;
    this._refill();
    const need = Math.max(0, Number(bytes) || 0);
    if (need <= 0) return 0;
    if (this.tokens >= need) {
      this.tokens -= need;
      return 0;
    }
    const deficit = need - this.tokens;
    this.tokens = 0;
    return Math.ceil(deficit / this.rate * 1000);
  }
  async wait(bytes, sleep) {
    const delay = this.charge(bytes);
    if (delay > 0) await (sleep || ((ms) => new Promise((r) => setTimeout(r, ms))))(delay);
    return delay;
  }
  get enabled() { return this.rate > 0; }
}

class ChunkCheckpoint {
  constructor(pathname, io) {
    this.path = pathname;
    this.io = io || require('fs');
    this.version = 1;
    this.fingerprint = '';
    this.completed = [];
  }
  static fingerprintOf(sources, dest, total, chunk) {
    const parts = (sources || []).map((s) => s && s.url ? s.url : '').sort();
    return `${parts.join('|')}::${dest}::${total}::${chunk}`;
  }
  load() {
    try {
      if (!this.io.existsSync(this.path)) return false;
      const raw = JSON.parse(this.io.readFileSync(this.path, 'utf8'));
      if (!raw || raw.version !== this.version || !Array.isArray(raw.completed)) return false;
      this.fingerprint = String(raw.fingerprint || '');
      this.completed = raw.completed.filter((x) => Number.isInteger(x) && x >= 0).sort((a, b) => a - b);
      return true;
    } catch (_) { return false; }
  }
  validFor(fingerprint) { return this.fingerprint === fingerprint && this.completed.length > 0; }
  save() {
    try {
      this.io.writeFileSync(this.path, JSON.stringify({ version: this.version, fingerprint: this.fingerprint, completed: this.completed }));
      return true;
    } catch (_) { return false; }
  }
  mark(index) {
    if (!Number.isInteger(index) || index < 0) return false;
    if (this.completed.indexOf(index) >= 0) return false;
    this.completed.push(index);
    this.completed.sort((a, b) => a - b);
    return true;
  }
  markThrottled(index, intervalMs, maxPending, now) {
    const marked = this.mark(index);
    if (!marked) return false;
    const t = typeof now === 'function' ? now() : Date.now();
    if (this._lastSave === undefined) this._lastSave = t;
    this._pending = (this._pending || 0) + 1;
    const gap = Math.max(0, Number(intervalMs) || 0);
    const limit = Math.max(1, Number(maxPending) || 1);
    if (this._pending >= limit || t - this._lastSave >= gap) {
      this.save();
      this._pending = 0;
      this._lastSave = t;
    }
    return true;
  }
  flush() {
    this.save();
    this._pending = 0;
    this._lastSave = Date.now();
    return true;
  }
  has(index) { return this.completed.indexOf(index) >= 0; }
  get count() { return this.completed.length; }
  clear() {
    this.completed = [];
    this.fingerprint = '';
    try { if (this.io.existsSync(this.path)) this.io.unlinkSync(this.path); } catch (_) {}
  }
}

const TASK_STATE = Object.freeze({
  QUEUED: 'queued', RUNNING: 'running', PAUSED: 'paused',
  DONE: 'done', ERROR: 'error', CANCELLED: 'cancelled',
});

class DownloadTask {
  constructor(id, runner) {
    this.id = id;
    this.runner = runner;
    this.state = TASK_STATE.QUEUED;
    this.progress = { loaded: 0, total: 0, percent: 0, speed: 0 };
    this.error = null;
    this.result = null;
    this._pauseRequested = false;
    this._cancelRequested = false;
    this._activeRun = false;
    const self = this;
    this.signal = {
      get pauseRequested() { return self._pauseRequested; },
      get cancelRequested() { return self._cancelRequested; },
      get active() { return !self._pauseRequested && !self._cancelRequested; },
    };
  }
  updateProgress(p) { this.progress = { loaded: 0, total: 0, percent: 0, speed: 0, ...(p || {}) }; }
  snapshot() {
    return {
      id: this.id, state: this.state, progress: { ...this.progress },
      error: this.error ? String(this.error.message || this.error) : null,
    };
  }
}

class DownloadQueue {
  constructor(concurrency, scheduler) {
    this.concurrency = Math.max(1, Math.floor(Number(concurrency) || 4));
    this._sleep = scheduler || ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.tasks = new Map();
    this.order = [];
    this.running = 0;
  }
  enqueue(id, runner) {
    if (this.tasks.has(id)) return false;
    this.tasks.set(id, new DownloadTask(id, runner));
    this.order.push(id);
    this._pump();
    return true;
  }
  _nextQueued() {
    for (const id of this.order) {
      const t = this.tasks.get(id);
      if (t && t.state === TASK_STATE.QUEUED && !t._activeRun) return t;
    }
    return null;
  }
  async _pump() {
    while (this.running < this.concurrency) {
      const task = this._nextQueued();
      if (!task) break;
      this.running++;
      task.state = TASK_STATE.RUNNING;
      task._activeRun = true;
      this._run(task).finally(() => {
        task._activeRun = false;
        this.running--;
        this._pump();
      });
    }
  }
  async _run(task) {
    while (task.signal.pauseRequested) await this._sleep(20);
    if (task.signal.cancelRequested) { task.state = TASK_STATE.CANCELLED; return; }
    try {
      const out = await task.runner({
        onProgress: (p) => task.updateProgress(p),
        signal: task.signal,
      });
      if (task.signal.cancelRequested) task.state = TASK_STATE.CANCELLED;
      else if (task.signal.pauseRequested) task.state = TASK_STATE.PAUSED;
      else task.state = TASK_STATE.DONE;
      task.result = out;
      return out;
    } catch (e) {
      if (task.signal.cancelRequested) task.state = TASK_STATE.CANCELLED;
      else if (task.signal.pauseRequested) task.state = TASK_STATE.PAUSED;
      else { task.state = TASK_STATE.ERROR; task.error = e; }
    }
  }
  pause(id) {
    const t = this.tasks.get(id);
    if (!t || (t.state !== TASK_STATE.RUNNING && t.state !== TASK_STATE.QUEUED)) return false;
    t._pauseRequested = true;
    t.state = TASK_STATE.PAUSED;
    return true;
  }
  resume(id) {
    const t = this.tasks.get(id);
    if (!t || t.state !== TASK_STATE.PAUSED) return false;
    t._pauseRequested = false;
    if (t._activeRun) {
      t.state = TASK_STATE.RUNNING;
      return true;
    }
    t.state = TASK_STATE.QUEUED;
    this._pump();
    return true;
  }
  cancel(id) {
    const t = this.tasks.get(id);
    if (!t || t.state === TASK_STATE.DONE || t.state === TASK_STATE.CANCELLED) return false;
    t._cancelRequested = true;
    t.state = TASK_STATE.CANCELLED;
    return true;
  }
  get(id) {
    const t = this.tasks.get(id);
    return t ? t.snapshot() : null;
  }
  getResult(id) {
    const t = this.tasks.get(id);
    return t ? { state: t.state, result: t.result, error: t.error ? String(t.error.message || t.error) : null } : null;
  }
  list() {
    const out = [];
    for (const id of this.order) {
      const t = this.tasks.get(id);
      if (t) out.push(t.snapshot());
    }
    return out;
  }
  remove(id) {
    const t = this.tasks.get(id);
    if (!t || (t.state !== TASK_STATE.DONE && t.state !== TASK_STATE.ERROR && t.state !== TASK_STATE.CANCELLED)) return false;
    this.tasks.delete(id);
    this.order = this.order.filter((x) => x !== id);
    return true;
  }
  clearFinished() {
    for (const id of [...this.order]) this.remove(id);
  }
  get counts() {
    const c = { queued: 0, running: 0, paused: 0, done: 0, error: 0, cancelled: 0 };
    for (const t of this.tasks.values()) if (c[t.state] !== undefined) c[t.state]++;
    return c;
  }
}

function bytesPerSecondFromKB(kb) { return Math.max(0, Number(kb) || 0) * 1024; }

module.exports = { TokenBucket, LimiterGroup, setActiveSpeedLimitKB, ChunkCheckpoint, DownloadQueue, DownloadTask, TASK_STATE, bytesPerSecondFromKB, ProbeCache, sharedProbeCache };
