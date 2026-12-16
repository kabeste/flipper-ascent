// The Spare Horns icon as 1x pixel art, at whatever size an icon needs. Modelled on the demon's
// own horns in its head sprite (assets/sprites/demon-ball.png): a tapering horn leaning outward,
// lit from the top left, dark outline. The sprite's colours are near-black against its red head,
// so the same shading is lightened here to read on the dark HUD.

export const HORN_COLORS = { o: 0x1e070d, d: 0xd88aa8, f: 0x8c4c6c, c: 0x5a2438, r: 0x6e3450 };

/** One horn, pointing up and leaning left, as rows of letters. `h` is its height in pixels. */
function horn(h) {
  const base = Math.max(2, h * 0.21); // half-width at the base
  const lean = h * 0.3; // how far the tip leans out
  const w = Math.ceil(base * 2 + lean) + 3;
  const grid = Array.from({ length: h + 3 }, () => Array(w).fill('.'));
  const bx = w - base - 1.5; // centre of the base
  const inside = (x, y) => {
    const t = (h - y) / h; // 0 at the base, 1 at the tip
    if (t < 0 || t > 1) return null;
    const cx = bx - lean * t * t; // curves outward toward the tip
    const half = base * Math.pow(1 - t, 0.85) + 0.35;
    const u = (x + 0.5 - cx) / half;
    return Math.abs(u) <= 1 ? { u, t } : null;
  };
  for (let y = 0; y <= h; y++) {
    for (let x = 0; x < w; x++) {
      const p = inside(x, y);
      if (!p) continue;
      // Lit on the outer (left) side, shadowed on the inner, with faint rings down the horn.
      const ring = h >= 24 && Math.round(p.t * h) % 6 === 0 && p.t > 0.08 && p.t < 0.8;
      grid[y + 1][x] = p.u < -0.3 ? 'd' : p.u > 0.45 ? 'c' : ring ? 'r' : 'f';
    }
  }
  // Outline: every empty pixel touching the horn, which also closes off the base.
  const filled = (x, y) => grid[y]?.[x] && grid[y][x] !== '.' && grid[y][x] !== 'o';
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] !== '.') continue;
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) grid[y][x] = 'o';
    }
  }
  // Trim empty rows and columns.
  const rows = grid.map((r) => r.join('')).filter((r) => r.replace(/\./g, '').length);
  const used = (x) => rows.some((r) => r[x] !== '.');
  let a = 0;
  let b = w - 1;
  while (!used(a)) a++;
  while (!used(b)) b--;
  return rows.map((r) => r.slice(a, b + 1));
}

const cache = new Map();

/** A pair of horns about `h` pixels tall, as rows of letters: the left one, a gap, and it mirrored. */
export function hornPair(h) {
  if (!cache.has(h)) {
    const left = horn(h);
    const gap = '.'.repeat(Math.max(2, Math.round(h / 8)));
    cache.set(h, left.map((row) => row + gap + [...row].reverse().join('')));
  }
  return cache.get(h);
}
