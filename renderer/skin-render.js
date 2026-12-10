'use strict';
(function (global) {
  const UV = {
    head: {
      front: [8, 8, 8, 8], back: [24, 8, 8, 8],
      hatFront: [40, 8, 8, 8], hatBack: [56, 8, 8, 8],
    },
    body: {
      front: [20, 20, 8, 12], back: [32, 20, 8, 12],
      overFront: [20, 36, 8, 12], overBack: [32, 36, 8, 12],
    },
    armR: {
      front: [44, 20, 4, 12], back: [52, 20, 4, 12],
      overFront: [44, 36, 4, 12], overBack: [52, 36, 4, 12],
    },
    armL: {
      front: [36, 52, 4, 12], back: [44, 52, 4, 12],
      overFront: [52, 52, 4, 12], overBack: [60, 52, 4, 12],
    },
    legR: {
      front: [4, 20, 4, 12], back: [12, 20, 4, 12],
      overFront: [4, 36, 4, 12], overBack: [12, 36, 4, 12],
    },
    legL: {
      front: [20, 52, 4, 12], back: [28, 52, 4, 12],
      overFront: [4, 52, 4, 12], overBack: [12, 52, 4, 12],
    },
  };

  function layoutOf(w, h, model) {
    const scale = (w || 64) / 64;
    const legacy = (h || 64) < 64 * scale; 
    const slim = model === 'slim';
    const armW = slim ? 3 : 4;
    return { s: scale, legacy, slim, armW };
  }

  function part(ctx, img, L, sx, sy, sw, sh, dx, dy, dw, dh) {
    if (!img) return;
    const s = L.s;
    try { ctx.drawImage(img, sx * s, sy * s, sw * s, sh * s, dx, dy, dw, dh); } catch {}
  }

  function blit(ctx, img, L, rect, dx, dy, dw, dh) {
    if (!img || !rect) return;
    part(ctx, img, L, rect[0], rect[1], rect[2], rect[3], dx, dy, dw, dh);
  }

  function overlay(ctx, img, L, sx, sy, sw, sh, dx, dy, dw, dh) {
    if (L.legacy || !img) return;
    part(ctx, img, L, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function drawBody(canvas, skin, opts) {
    const o = opts || {};
    const ctx = canvas.getContext('2d');
    const L = layoutOf(skin && skin.width, skin && skin.height, o.model);
    const u = o.scale || 6;               
    const pad = Math.round(u * 2);
    const W = u * (L.armW * 2 + 8) + pad * 2;  
    const H = u * 32 + pad * 2;                 
    canvas.width = W; canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    if (o.bg) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H); }

    const back = !!o.back;
    const side = back ? 'back' : 'front';
    const hatSide = back ? 'hatBack' : 'hatFront';
    const overSide = back ? 'overBack' : 'overFront';
    const ox = pad, oy = pad;
    const aw = u * L.armW;                 
    const bx = ox + aw, by = oy;          
    const laX = ox, raX = bx + u * 8;     
    const ly = by + u * 20;               
    const llX = bx, lrX = bx + u * 4;     

    blit(ctx, skin, L, UV.head[side], bx, by, u * 8, u * 8);
    if (!L.legacy) blit(ctx, skin, L, UV.head[hatSide], bx, by, u * 8, u * 8);

    const by2 = by + u * 8;
    blit(ctx, skin, L, UV.body[side], bx, by2, u * 8, u * 12);
    if (!L.legacy) blit(ctx, skin, L, UV.body[overSide], bx, by2, u * 8, u * 12);

    const leftArm = back ? (L.legacy ? UV.armR : UV.armL) : UV.armR;
    const rightArm = back ? UV.armR : (L.legacy ? UV.armR : UV.armL);
    blit(ctx, skin, L, leftArm[side], laX, by2, aw, u * 12);
    blit(ctx, skin, L, rightArm[side], raX, by2, aw, u * 12);
    if (!L.legacy) {
      blit(ctx, skin, L, leftArm[overSide], laX, by2, aw, u * 12);
      blit(ctx, skin, L, rightArm[overSide], raX, by2, aw, u * 12);
    }

    const leftLeg = back ? (L.legacy ? UV.legR : UV.legL) : UV.legR;
    const rightLeg = back ? UV.legR : (L.legacy ? UV.legR : UV.legL);
    blit(ctx, skin, L, leftLeg[side], llX, ly, u * 4, u * 12);
    blit(ctx, skin, L, rightLeg[side], lrX, ly, u * 4, u * 12);
    if (!L.legacy) {
      blit(ctx, skin, L, leftLeg[overSide], llX, ly, u * 4, u * 12);
      blit(ctx, skin, L, rightLeg[overSide], lrX, ly, u * 4, u * 12);
    }
    return { width: W, height: H, layout: L };
  }

  function drawCape(canvas, cape, opts) {
    const o = opts || {};
    const ctx = canvas.getContext('2d');
    const s = (cape && cape.width ? cape.width : 64) / 64;
    const u = o.scale || 5;
    const W = u * 10 + 16, H = u * 16 + 16;
    canvas.width = W; canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    if (o.bg) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H); }
    part(ctx, cape, { s, legacy: false }, o.back ? 12 : 0, 0, 10, 16, 8, 8, u * 10, u * 16);
    return { width: W, height: H };
  }

  function drawElytra(canvas, elytra, opts) {
    const o = opts || {};
    const ctx = canvas.getContext('2d');
    const s = (elytra && elytra.width ? elytra.width : 64) / 64;
    const u = o.scale || 5;
    const W = u * 22 + 16, H = u * 17 + 16;
    canvas.width = W; canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    if (o.bg) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H); }
    part(ctx, elytra, { s, legacy: false }, 0, 0, 22, 17, 8, 8, u * 22, u * 17);
    return { width: W, height: H };
  }

  function drawHead(canvas, skin, opts) {
    const o = opts || {};
    const ctx = canvas.getContext('2d');
    const L = layoutOf(skin && skin.width, skin && skin.height, o.model);
    const size = o.size || 128;
    canvas.width = size; canvas.height = size;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    blit(ctx, skin, L, UV.head.front, 0, 0, size, size);
    if (!L.legacy) blit(ctx, skin, L, UV.head.hatFront, 0, 0, size, size);
  }

  function loadImage(dataURL) {
    return new Promise((resolve, reject) => {
      if (!dataURL) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('图片加载失败'));
      img.src = dataURL;
    });
  }

  global.SkinRender = { drawBody, drawCape, drawElytra, drawHead, loadImage, layoutOf };
})(typeof window !== 'undefined' ? window : globalThis);
