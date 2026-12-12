'use strict';
const path = require('path');
const { Worker } = require('worker_threads');

class WorkerPool {
  constructor(size, options) {
    const opts = options || {};
    this.size = Math.max(1, Math.min(16, Math.floor(Number(size) || 4)));
    this.script = opts.script || path.join(__dirname, 'download-worker.js');
    this.workerData = opts.workerData || {};
    this.slots = [];
    this.queue = [];
    this.seq = 0;
    this.closed = false;
    for (let i = 0; i < this.size; i++) this.slots.push(this._spawn(i));
  }

  _spawn(i) {
    const worker = new Worker(this.script, { workerData: this.workerData });
    const slot = { index: i, worker, busy: false, job: null, dead: false };
    worker.on('message', (msg) => this._onMessage(slot, msg));
    worker.on('error', () => this._onCrash(slot));
    worker.on('exit', () => this._onCrash(slot));
    return slot;
  }

  _onMessage(slot, msg) {
    if (slot.dead) return;
    const job = slot.job;
    slot.busy = false;
    slot.job = null;
    if (job) {
      if (!msg || msg.id !== job.id) {
        job.reject(new Error('worker 返回了不匹配的响应'));
      } else if (msg.ok === false) {
        job.reject(new Error(msg.error || 'worker 任务失败'));
      } else {
        job.resolve(msg);
      }
    }
    this._pump();
  }

  _onCrash(slot) {
    if (slot.dead || this.closed) return;
    slot.dead = true;
    const job = slot.job;
    slot.job = null;
    slot.busy = false;
    if (job) job.reject(new Error('下载 worker 异常退出'));
    const idx = this.slots.indexOf(slot);
    if (idx >= 0) {
      try { slot.worker.terminate(); } catch (_) {}
      this.slots[idx] = this._spawn(slot.index);
    }
    this._pump();
  }

  _pump() {
    if (this.closed) return;
    for (const slot of this.slots) {
      if (!slot.busy && this.queue.length) {
        const job = this.queue.shift();
        slot.busy = true;
        slot.job = job;
        try {
          slot.worker.postMessage(job.task, job.transfer || []);
        } catch (e) {
          slot.busy = false;
          slot.job = null;
          job.reject(e);
        }
      }
    }
  }

  submit(task, transfer) {
    if (this.closed) return Promise.reject(new Error('worker 池已关闭'));
    const id = typeof task.id === 'number' || typeof task.id === 'string' ? task.id : ++this.seq;
    const full = { ...task, id };
    return new Promise((resolve, reject) => {
      this.queue.push({ id, task: full, transfer: transfer || [], resolve, reject });
      this._pump();
    });
  }

  terminate() {
    if (this.closed) return;
    this.closed = true;
    const jobs = this.queue.splice(0);
    for (const job of jobs) job.reject(new Error('worker 池已关闭'));
    for (const slot of this.slots) {
      slot.dead = true;
      if (slot.job) { slot.job.reject(new Error('worker 池已关闭')); slot.job = null; }
      try { slot.worker.terminate(); } catch (_) {}
    }
    this.slots.length = 0;
  }
}

module.exports = { WorkerPool };
