// The Inferno's bumper: an iron brazier with a 4-frame flame, placed pixel by pixel. Drawn at
// 64x64 and shown at 1x, the same pixel size as the demon. Writes a sprite sheet (256x64) and
// enlarged previews.
// node art/pixel/brazier.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const S = 64;
// The design was first drawn on a 32 px grid; K scales it up. The bowl comes out 50 px across,
// the size of the bumper in play.
const K = 1.78;
const FRAMES = 4;

// A small palette pulled from the mood board: blackened iron, old gold, coals and fire.
const P = {
  outline: '0b070d',
  iron0: '1e1620',
  iron1: '3a2f40',
  iron2: '5c4e66',
  gold0: '6e4a16',
  gold1: 'c99a3a',
  gold2: 'f2c14e',
  coal0: '2a0a0e',
  coal1: '6a1410',
  coal2: 'a81e1a',
  fire0: 'c8321a',
  fire1: 'ff6a1f',
  fire2: 'ffab2e',
  fire3: 'ffdf7a',
  fire4: 'fff6c8',
};
const rgba = (hex) => [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255];

// Fixed noise, so each coal keeps its place from frame to frame.
const noise = (x, y, k = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

function frame(f) {
  const px = Array.from({ length: S }, () => Array(S).fill(null));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < S && y < S) px[y][x] = c; };
  const cx = S / 2 - 0.5;
  const cy = cx + 2 * K; // the bowl sits a little low, leaving room for the flame above it
  // From the old 32 px design's coordinates to this one's.
  const X = (v) => cx + (v - 15.5) * K;
  const Y = (v) => cy + (v - 17.5) * K;

  // The bowl, from the outside in. Lit from the top left.
  const R = { outer: 14.2 * K, rim: 13.2 * K + 0.6, inner: 11.0 * K, wall: 10.0 * K + 0.4, coals: 8.4 * K };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      const light = (-dx - dy) / (d || 1); // 1 facing the light, -1 away
      if (d > R.outer) continue;
      if (d > R.rim) set(x, y, P.outline);
      else if (d > R.inner) {
        // The gold rim, with a bright line along its lit edge.
        const edge = d > R.rim - 1.2 && light > 0.2;
        set(x, y, edge ? P.gold2 : light > 0.45 ? P.gold2 : light > -0.35 ? P.gold1 : P.gold0);
      } else if (d > R.wall) set(x, y, P.outline);
      else if (d > R.coals) set(x, y, light < -0.2 ? P.iron2 : light < 0.5 ? P.iron1 : P.iron0); // inside wall: lit on the far side
      else {
        // The coal bed: hotter in the middle, flickering a little each frame.
        const heat = 1 - d / R.coals + (noise(x >> 1, y >> 1) - 0.5) * 0.7 + (noise(x, y, f) - 0.5) * 0.22;
        const lump = noise(x >> 1, y >> 1, 9) > 0.64; // darker lumps of coal
        const c = lump ? (heat > 0.75 ? P.coal2 : P.coal0) : heat > 0.85 ? P.fire2 : heat > 0.6 ? P.fire1 : heat > 0.35 ? P.coal2 : P.coal1;
        set(x, y, c);
      }
    }
  }
  // Rivets on the rim, eight of them: a dark stud with a glint.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.round(cx + Math.cos(a) * 12.1 * K);
    const y = Math.round(cy + Math.sin(a) * 12.1 * K);
    set(x, y, P.gold0); set(x + 1, y, P.gold0); set(x, y + 1, P.gold0); set(x + 1, y + 1, P.outline);
    set(x, y, P.gold2);
  }

  // The flame: three tongues rising from the coals, swaying with the frame. Drawn as nested
  // bands, outer and darker to inner and brighter.
  const phase = (f / FRAMES) * Math.PI * 2;
  const tongues = [
    { x: X(15.5), base: Y(18), top: Y(1 + Math.sin(phase) * 1.2), w: 4.0 * K, sway: 1.6 * K, k: 0 },
    { x: X(11.5), base: Y(19), top: Y(7 + Math.sin(phase + 2.1) * 1.5), w: 2.5 * K, sway: 1.3 * K, k: 1.7 },
    { x: X(19.5), base: Y(19), top: Y(6 + Math.sin(phase + 4.2) * 1.5), w: 2.6 * K, sway: 1.3 * K, k: 3.1 },
  ];
  const bands = [
    [1.0, P.fire0],
    [0.8, P.fire1],
    [0.56, P.fire2],
    [0.32, P.fire3],
    [0.13, P.fire4],
  ];
  for (const [scale, color] of bands) {
    for (const t of tongues) {
      const h = t.base - t.top;
      for (let y = Math.floor(t.top); y <= Math.ceil(t.base); y++) {
        const u = Math.max(0, (y - t.top) / h); // 0 at the tip, 1 at the base
        // A teardrop: thin at the tip, widest two thirds down, narrowing into the coals.
        const width = t.w * scale * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) * (u > 0.85 ? 1 - (u - 0.85) * 1.5 : 1);
        const top = t.top + (1 - scale) * h * 0.55; // brighter bands start lower
        if (y < top) continue;
        const sway = Math.sin(phase + (y / K) * 0.45 + t.k) * t.sway * (1 - u);
        const mid = t.x + sway;
        for (let x = Math.floor(mid - width); x <= Math.ceil(mid + width); x++) {
          if (Math.abs(x + 0.5 - mid) <= width) set(x, y, color);
        }
      }
    }
  }
  // Sparks rising and drifting, a step higher each frame.
  for (const [sx, sy, drift] of [[9, 14, -1], [22, 12, 1], [14, 6, 1], [18, 16, -1], [12, 3, -1], [20, 4, 1]]) {
    const y = Math.round(Y(sy) - f * 3 * K);
    const x = Math.round(X(sx) + f * drift);
    if (y >= 0) set(x, y, f % 2 ? P.fire3 : P.fire2);
  }

  // A one-pixel dark outline round the flame where it stands against the rim or the air.
  const out = px.map((row) => row.slice());
  const fire = new Set([P.fire0, P.fire1, P.fire2, P.fire3, P.fire4]);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (px[y][x] !== null) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => fire.has(px[y + b]?.[x + a]));
      if (near) out[y][x] = P.outline;
    }
  }
  return out;
}

// ---- A minimal PNG writer ------------------------------------------------------------------
const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x, y);
      const i = y * (width * 4 + 1) + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ---- Write the sheet and previews ----------------------------------------------------------
const frames = Array.from({ length: FRAMES }, (_, f) => frame(f));
const at = (f, x, y) => frames[f][y]?.[x];
const here = (name) => new URL(`./${name}`, import.meta.url);

// The sheet the game would load: four 32x32 frames side by side, transparent background.
writeFileSync(here('brazier.png'), png(S * FRAMES, S, (x, y) => {
  const c = at(Math.floor(x / S), x % S, y);
  return c ? rgba(c) : [0, 0, 0, 0];
}));

// A preview: each frame at 8x on the table's stone, with a gap between frames.
const Z = 4;
const GAP = 4; // in sprite pixels
const PW = (S * FRAMES + GAP * (FRAMES + 1)) * Z;
const PH = (S + GAP * 2) * Z;
writeFileSync(here('brazier-preview.png'), png(PW, PH, (x, y) => {
  const sx = Math.floor(x / Z);
  const sy = Math.floor(y / Z) - GAP;
  const f = Math.floor((sx - GAP) / (S + GAP));
  const fx = sx - GAP - f * (S + GAP);
  const c = f >= 0 && f < FRAMES && fx >= 0 && fx < S && sy >= 0 && sy < S ? at(f, fx, sy) : null;
  if (c) return rgba(c);
  const stone = noise(sx >> 2, (sy + GAP) >> 2, 5) > 0.5 ? '221a22' : '1c151d';
  return rgba(stone);
}));

// An animated preview page: the sprite at game size and enlarged, looping.
writeFileSync(here('brazier-preview.html'), `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Brazier test sprite</title><style>
  body { margin: 0; padding: 32px; background: #1c151d; color: #b9a6d6; font: 14px Georgia, serif; display: flex; gap: 48px; align-items: end; }
  .sprite { background: url(brazier.png) 0 0 / ${S * FRAMES}px ${S}px; width: ${S}px; height: ${S}px; image-rendering: pixelated; animation: play 0.48s steps(${FRAMES}) infinite; transform-origin: 0 0; }
  @keyframes play { to { background-position: -${S * FRAMES}px 0; } }
  figure { margin: 0; text-align: center; } figcaption { margin-top: 10px; }
</style></head><body>
  ${[1, 2, 4, 8].map((z) => `<figure><div style="width:${S * z}px;height:${S * z}px"><div class="sprite" style="transform: scale(${z})"></div></div><figcaption>${z}x</figcaption></figure>`).join('')}
</body></html>`);
console.log('wrote brazier.png, brazier-preview.png and brazier-preview.html');
