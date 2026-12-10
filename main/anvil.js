'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const nbt = require('./nbt-editor');

const SECTOR = 4096;
const HEADER = SECTOR * 2; 
const CHUNKS_PER_REGION = 1024; 
const MAX_REGION = 512 * 1024 * 1024;
const MAX_CHUNK = 64 * 1024 * 1024;
const REGION_RE = /^r\.-?\d+\.-?\d+\.mca$/i;

function regionFileName(cx, cz) {
  const rx = Math.floor(cx / 32), rz = Math.floor(cz / 32);
  return `r.${rx}.${rz}.mca`;
}
function parseRegionName(name) {
  const m = /^r\.(-?\d+)\.(-?\d+)\.mca$/i.exec(name || '');
  return m ? { rx: Number(m[1]), rz: Number(m[2]) } : null;
}
function chunkIndex(cx, cz) {
  const lx = ((cx % 32) + 32) % 32, lz = ((cz % 32) + 32) % 32;
  return lx + lz * 32;
}

function safeRegionFile(worldDir, relDir, name) {
  if (!REGION_RE.test(name)) throw new Error('非法 region 文件名：' + name);
  if (name.includes('..') || name.includes('/') || name.includes('\\')) throw new Error('非法 region 路径');
  const dir = path.resolve(worldDir, relDir || 'region');
  const base = path.resolve(worldDir);
  if (dir !== base && !dir.startsWith(base + path.sep)) throw new Error('region 路径逃逸');
  return path.join(dir, name);
}

function readRegion(file) {
  const st = fs.statSync(file);
  if (st.size > MAX_REGION) throw new Error('region 文件过大：' + st.size);
  const buf = fs.readFileSync(file);
  if (buf.length < HEADER) throw new Error('region 文件小于头部长度');
  return buf;
}

function listChunks(buf, rx, rz) {
  const out = [];
  for (let i = 0; i < CHUNKS_PER_REGION; i++) {
    const entry = buf.readUInt32BE(i * 4);
    const offset = entry >>> 8;
    const sectors = entry & 0xff;
    if (offset === 0 || sectors === 0) continue; 
    const dataStart = offset * SECTOR;
    if (dataStart + 5 > buf.length) continue; 
    const length = buf.readUInt32BE(dataStart); 
    const compression = buf[dataStart + 4];
    const timestamp = buf.readUInt32BE(SECTOR + i * 4);
    out.push({
      index: i,
      cx: rx * 32 + (i % 32),
      cz: rz * 32 + Math.floor(i / 32),
      offset, sectors, timestamp,
      length, compression,
    });
  }
  return out;
}

function decompressChunk(buf, meta) {
  const start = meta.offset * SECTOR + 5;
  const end = start + meta.length - 1; 
  if (end > buf.length) throw new Error('区块数据越界');
  const raw = buf.subarray(start, end);
  if (meta.compression === 1) return zlib.gunzipSync(raw);
  if (meta.compression === 2) return zlib.inflateSync(raw);
  if (meta.compression === 3) return Buffer.from(raw);
  throw new Error('未知区块压缩类型：' + meta.compression);
}

function readChunk(buf, meta) {
  if (meta.length > MAX_CHUNK) throw new Error('区块数据过大：' + meta.length);
  const nbtBuf = decompressChunk(buf, meta);
  return nbt.parseDoc(nbtBuf);
}

function compressChunk(doc, compression = 1) {
  const raw = nbt.serializeDoc(doc);
  let packed;
  if (compression === 2) packed = zlib.deflateSync(raw);
  else if (compression === 3) packed = raw;
  else packed = zlib.gzipSync(raw);
  const len = packed.length + 1;
  const out = Buffer.allocUnsafe(4 + 1 + packed.length);
  out.writeUInt32BE(len, 0);
  out[4] = compression === 2 ? 2 : compression === 3 ? 3 : 1;
  packed.copy(out, 5);
  return out;
}

function rebuildRegion(buf, rx, rz, chunkDocs) {
  const metas = listChunks(buf, rx, rz);
  const final = new Map(); 
  for (const m of metas) final.set(m.index, { doc: readChunk(buf, m), compression: m.compression });
  for (const [idx, doc] of chunkDocs) {
    if (doc === null || doc === undefined) {
      final.delete(idx);
    } else {
      const old = final.get(idx);
      const comp = old && old.compression === 2 ? 2 : 1;
      final.set(idx, { doc, compression: comp });
    }
  }

  const recognized = new Set(metas.map((m) => m.index));
  const rawSlots = [];
  for (let i = 0; i < CHUNKS_PER_REGION; i++) {
    if (recognized.has(i) || final.has(i)) continue;
    const entry = buf.readUInt32BE(i * 4);
    const offset = entry >>> 8, sectors = entry & 0xff;
    if (offset === 0 || sectors === 0) continue;
    const start = offset * SECTOR, len = sectors * SECTOR;
    if (start < HEADER || start + len > buf.length) throw new Error('region 存在无法保留的损坏槽位：' + i);
    rawSlots.push({ index: i, start, len, sectors, timestamp: buf.readUInt32BE(SECTOR + i * 4) });
  }

  const indices = Array.from(final.keys()).sort((a, b) => a - b);
  const blocks = []; 
  let cursor = 2; 
  for (const idx of indices) {
    const { doc, compression } = final.get(idx);
    const payload = compressChunk(doc, compression);
    const sectors = Math.ceil(payload.length / SECTOR);
    blocks.push({ index: idx, payload, sectorOffset: cursor, sectors });
    cursor += sectors;
  }
  for (const slot of rawSlots) {
    blocks.push({
      index: slot.index, payload: buf.subarray(slot.start, slot.start + slot.len),
      sectorOffset: cursor, sectors: slot.sectors, timestamp: slot.timestamp,
    });
    cursor += slot.sectors;
  }

  const out = Buffer.alloc(cursor * SECTOR);
  for (const b of blocks) {
    const entry = (b.sectorOffset << 8) | (b.sectors & 0xff);
    out.writeUInt32BE(entry >>> 0, b.index * 4);
    let ts = b.timestamp;
    if (ts === undefined) {
      const oldMeta = metas.find((m) => m.index === b.index);
      ts = oldMeta ? oldMeta.timestamp : Math.floor(Date.now() / 1000);
    }
    out.writeUInt32BE(ts, SECTOR + b.index * 4);
  }
  for (const b of blocks) {
    const start = b.sectorOffset * SECTOR;
    b.payload.copy(out, start);
    const pad = b.sectors * SECTOR - b.payload.length;
    if (pad > 0) out.fill(0, start + b.payload.length, start + b.payload.length + pad);
  }
  return out;
}

function writeRegionAtomic(file, buf) {
  const tmp = file + '.ncl-tmp-' + process.pid;
  fs.writeFileSync(tmp, buf);
  try {
    fs.renameSync(tmp, file);
  } catch (e) {
    try { fs.unlinkSync(tmp); } catch (_) {}
    throw e;
  }
}

function listRegionFiles(worldDir, relDir = 'region') {
  const dir = path.join(worldDir, relDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((n) => REGION_RE.test(n)).map((n) => ({
    name: n,
    path: path.join(dir, n),
    ...(parseRegionName(n) || {}),
  }));
}

module.exports = {
  SECTOR, HEADER, CHUNKS_PER_REGION, REGION_RE,
  regionFileName, parseRegionName, chunkIndex, safeRegionFile,
  readRegion, listChunks, decompressChunk, readChunk, compressChunk,
  rebuildRegion, writeRegionAtomic, listRegionFiles,
};
