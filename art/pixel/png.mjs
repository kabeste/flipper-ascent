// Minimal RGBA PNG read/write (8-bit, colour types 2/6, and 3 with palette).
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';

export function readPng(path) {
  const b = readFileSync(path);
  let p = 8, w, h, ct, bd, idat = [], plte, trns;
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; }
    else if (type === 'PLTE') plte = d;
    else if (type === 'tRNS') trns = d;
    else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  if (bd !== 8) throw new Error('bit depth ' + bd);
  const ch = { 2: 3, 6: 4, 3: 1, 0: 1, 4: 2 }[ct];
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * ch, out = Buffer.alloc(w * h * 4), cur = Buffer.alloc(stride), prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    raw.copy(cur, 0, y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0, up = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let v = cur[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pp = a + up - c, pa = Math.abs(pp - a), pb = Math.abs(pp - up), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (ct === 6) cur.copy(out, o, x * 4, x * 4 + 4);
      else if (ct === 2) { cur.copy(out, o, x * 3, x * 3 + 3); out[o + 3] = 255; }
      else if (ct === 3) { const k = cur[x]; plte.copy(out, o, k * 3, k * 3 + 3); out[o + 3] = trns && k < trns.length ? trns[k] : 255; }
      else if (ct === 0) { out[o] = out[o + 1] = out[o + 2] = cur[x]; out[o + 3] = 255; }
      else if (ct === 4) { out[o] = out[o + 1] = out[o + 2] = cur[x * 2]; out[o + 3] = cur[x * 2 + 1]; }
    }
    cur.copy(prev);
  }
  return { w, h, data: out };
}

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(type), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };

export function writePng(path, { w, h, data }) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

export const blank = (w, h) => ({ w, h, data: Buffer.alloc(w * h * 4) });

/** Copy src rect (sx,sy,sw,sh) into dst at (dx,dy). */
export function blit(src, dst, sx, sy, sw, sh, dx, dy) {
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const X = dx + x, Y = dy + y, SX = sx + x, SY = sy + y;
    if (X < 0 || Y < 0 || X >= dst.w || Y >= dst.h || SX < 0 || SY < 0 || SX >= src.w || SY >= src.h) continue;
    src.data.copy(dst.data, (Y * dst.w + X) * 4, (SY * src.w + SX) * 4, (SY * src.w + SX) * 4 + 4);
  }
}

/** Bounding box of pixels with alpha > t: [x0,y0,x1,y1] inclusive, or null. */
export function bbox(img, t = 0, rect = [0, 0, img.w, img.h]) {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = rect[1]; y < rect[1] + rect[3]; y++) for (let x = rect[0]; x < rect[0] + rect[2]; x++)
    if (img.data[(y * img.w + x) * 4 + 3] > t) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}

/** Nearest-neighbour enlargement on a dark checker, for previews. */
export function preview(img, k, path) {
  const o = blank(img.w * k, img.h * k);
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
    const s = ((Math.floor(y / k) * img.w + Math.floor(x / k)) * 4), d = (y * o.w + x) * 4, a = img.data[s + 3] / 255;
    const bg = ((Math.floor(x / 8) + Math.floor(y / 8)) & 1) ? 40 : 28;
    for (let c = 0; c < 3; c++) o.data[d + c] = Math.round(img.data[s + c] * a + bg * (1 - a));
    o.data[d + 3] = 255;
  }
  writePng(path, o);
}
