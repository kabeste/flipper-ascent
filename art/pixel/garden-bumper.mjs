// The bumper for Mortal Realm and the tables above it: a tuft of overgrown garden. A round mound of
// leaves, with grass and weeds sticking out past its edge, a vine curling round it, small wildflowers,
// and two butterflies flapping over it. 4 frames: the grass sways and the butterflies flap and bob.
// The round part is 50 px across, the bumper in play.
// node art/pixel/garden-bumper.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const S = 64, C = 31.5, R = 24.5, FRAMES = 4;
const P = {
  out: '0e1a0c',
  g0: '16301a', g1: '23482a', g2: '33642f', g3: '4f8a37', g4: '79b048', g5: 'a8d468',
  vine: '2c5a22', vine2: '5a8a30',
  white: 'f2f0e0', yellow: 'f2d04e', pink: 'e88ab0', violet: 'a07ae0', mid: 'f2a43a',
  fly0: 'e8803a', fly1: 'f4c050', fly2: '7fb8f0', fly3: 'c8e4ff', body: '1a1210',
};
const rgba = (hex) => (hex ? [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 255] : [0, 0, 0, 0]);
const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

function frame(f) {
  const px = Array.from({ length: S }, () => Array(S).fill(null));
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < S && y < S) px[y][x] = c; };
  const sway = Math.sin((f / FRAMES) * Math.PI * 2);

  // Grass tufts round the edge, sticking out past the mound: tapering blades that curve, in clumps.
  const blade = (a, len, curl, k) => {
    for (let t = 0; t <= len; t += 0.4) {
      const rr = R - 4 + t;
      const aa = a + curl * (t / len) ** 2 + (t > len - 2 ? sway * 0.06 : 0);
      const x = C + Math.cos(aa) * rr, y = C + Math.sin(aa) * rr;
      const c = t > len - 1.5 ? P.g4 : t > len * 0.5 ? P.g3 : P.g2;
      put(x, y, c);
      if (t < len * 0.45) put(x + Math.cos(aa + Math.PI / 2), y + Math.sin(aa + Math.PI / 2), P.g1); // thicker at the root
    }
  };
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * Math.PI * 2 + hash(k, 1, 1) * 0.35;
    for (let b = 0; b < 3; b++) blade(a + (b - 1) * 0.13, 6 + hash(k, b, 2) * 6, (b - 1) * 0.35 + (hash(k, b, 3) - 0.5) * 0.3, k);
  }
  // A couple of taller weeds with pairs of leaves.
  for (const [a, len] of [[-2.2, 15], [0.5, 13], [2.6, 14]]) {
    for (let t = 0; t <= len; t += 0.4) {
      const rr = R - 6 + t;
      const aa = a + 0.15 * (t / len) + (t > len - 3 ? sway * 0.05 : 0);
      const x = C + Math.cos(aa) * rr, y = C + Math.sin(aa) * rr;
      put(x, y, P.g2);
      if (Math.abs(t - len * 0.6) < 0.3 || Math.abs(t - len * 0.85) < 0.3) {
        const nx = Math.cos(aa + Math.PI / 2), ny = Math.sin(aa + Math.PI / 2);
        put(x + nx, y + ny, P.g4); put(x + nx * 2, y + ny * 2, P.g3); put(x - nx, y - ny, P.g3); put(x - nx * 2, y - ny * 2, P.g2);
      }
    }
  }
  // The mound: a dark core covered in overlapping leaves, each lit on its own top-left, and the
  // whole mound lit from the top left.
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot(x + 0.5 - C - 0.5, y + 0.5 - C - 0.5);
    if (r < R - 0.5) px[y][x] = P.g0;
  }
  const leaves = [];
  for (let k = 0; k < 90; k++) {
    const a = hash(k, 5, 4) * Math.PI * 2, rr = Math.sqrt(hash(k, 6, 4)) * (R - 3);
    leaves.push([C + Math.cos(a) * rr, C + Math.sin(a) * rr, 2 + hash(k, 7, 4) * 1.8, hash(k, 8, 4) * Math.PI]);
  }
  leaves.sort((p, q) => p[1] - q[1]);
  for (const [lx, ly, size, rot] of leaves) {
    const whole = (-(lx - C) - (ly - C)) / (R * 1.5) + 0.3; // the mound's own light
    for (let y = Math.floor(ly - size - 1); y <= ly + size + 1; y++) for (let x = Math.floor(lx - size - 1); x <= lx + size + 1; x++) {
      const dx = x + 0.5 - lx, dy = y + 0.5 - ly;
      const u = dx * Math.cos(rot) + dy * Math.sin(rot), v = -dx * Math.sin(rot) + dy * Math.cos(rot);
      const d = (u / size) ** 2 + (v / (size * 0.6)) ** 2;
      if (d > 1 || Math.hypot(x + 0.5 - C - 0.5, y + 0.5 - C - 0.5) > R - 0.5) continue;
      const own = (-dx - dy) / (size * 2);
      const level = Math.round(1.8 + whole * 2.4 + own * 1.6 - (d > 0.7 ? 1 : 0));
      put(x, y, [P.g0, P.g1, P.g2, P.g3, P.g4, P.g5][Math.max(0, Math.min(5, level))]);
    }
  }
  // The mound's rim, so the bumper reads clearly.
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.hypot(x + 0.5 - C - 0.5, y + 0.5 - C - 0.5);
    if (r >= R - 0.5 && r < R + 0.5 && !px[y][x]) px[y][x] = P.out;
  }
  // A vine curling round the mound, with small leaves.
  for (let t = 0; t < Math.PI * 1.3; t += 0.03) {
    const a = t + 0.4;
    const rr = R - 4 + Math.sin(t * 4) * 2.5;
    const x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr;
    put(x, y, P.vine); put(x + 1, y, P.vine);
    if (Math.abs(Math.sin(t * 4 + 0.8)) > 0.985) { put(x + 1, y - 1, P.vine2); put(x + 2, y - 2, P.g4); put(x + 2, y - 1, P.vine2); }
  }
  // Wildflowers: a few petals round a centre, scattered over the mound.
  const flowers = [[22, 21, P.white], [39, 16, P.yellow], [45, 32, P.pink], [26, 38, P.violet], [36, 44, P.white], [17, 31, P.yellow], [32, 26, P.white], [41, 39, P.violet]];
  for (const [fx, fy, c] of flowers) {
    for (const [ox, oy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) put(fx + ox, fy + oy, c);
    put(fx, fy, P.mid);
  }
  // Two butterflies, flapping (wings open, then folded up) and bobbing over the mound.
  const flies = [[15, 11, P.fly0, P.fly1, 0], [48, 47, P.fly2, P.fly3, 1]];
  for (const [bx, by, w0, w1, ph] of flies) {
    const open = (f + ph) % 2 === 0;
    const y = by + ((f + ph) % 4 < 2 ? 0 : -1);
    for (const s2 of [-1, 1]) {
      if (open) {
        // Upper wing 3x3 with a bright spot, lower wing 2x2.
        for (let i = 1; i <= 3; i++) for (let j = -2; j <= 0; j++) put(bx + s2 * i, y + j, P.body);
        for (let i = 1; i <= 2; i++) for (let j = -1; j <= 0; j++) put(bx + s2 * i, y + j, w0);
        put(bx + s2 * 2, y - 1, w1);
        put(bx + s2, y + 1, w0); put(bx + s2 * 2, y + 1, w0); put(bx + s2 * 2, y + 2, P.body);
      } else {
        put(bx + s2, y - 1, w0); put(bx + s2, y - 2, w0); put(bx + s2, y, w1);
      }
    }
    put(bx, y - 1, P.body); put(bx, y, P.body); put(bx, y + 1, P.body);
  }
  return (x, y) => px[y][x];
}

// ---- PNG writing ------------------------------------------------------------------------------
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
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// The doorway comes in two layers so the demon walks through it: the back (the arch, the
// opening and the jamb it passes first) behind the demon, and the jamb it passes second in front.
// Two frames each: 0 for an exit on the right (the demon walks right, so the right jamb is in
// front), 1 for an exit on the left.
const frontJamb = (x, y, f) => y >= SPRING && (f === 0 ? x >= DW - 5 : x < 5);
const sheet = (pick) => png(DW * 2, DH, (x, y) => {
  const f = Math.floor(x / DW);
  const lx = x % DW;
  return rgba(pick(lx, y, f) ? doorway(lx, y) : null);
});
const frames = Array.from({ length: FRAMES }, (_, f) => frame(f));
writeFileSync(new URL('../../assets/sprites/bumper@mortal-realm.png', import.meta.url),
  png(S * FRAMES, S, (x, y) => rgba(frames[Math.floor(x / S)](x % S, y))));
const Z = 5;
writeFileSync(new URL('./garden-bumper-preview.png', import.meta.url), png((S + 4) * FRAMES * Z, (S + 4) * Z, (qx, qy) => {
  const gx = Math.floor(qx / Z), f = Math.floor(gx / (S + 4)), x = gx - f * (S + 4) - 2, y = Math.floor(qy / Z) - 2;
  const c = x >= 0 && x < S && y >= 0 && y < S ? frames[f](x, y) : null;
  return rgba(c ?? '1a1e1c');
}));
console.log('wrote assets/sprites/bumper@mortal-realm.png and art/pixel/garden-bumper-preview.png');
