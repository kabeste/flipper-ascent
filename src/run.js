// One climb: the three hand-made tables with generated ones in between. Each table lets
// you in on the same side the one below let you out.
import { entryFrom, exitSide, hell, purgatory, heavensGate } from './tables.js';
import { capsuleGap, generatedTable, makeRng } from './generate.js';
import { FIELD as F, PHYS } from './constants.js';
import { SEEDS } from './seeds.js';

const PER_GAP = 2; // generated tables between each pair of hand-made ones

/** Build a run. The same `seed` gives the same run; leave it out for a new one each time. */
export function buildRun(seed = Math.floor(Math.random() * 2 ** 32)) {
  const rng = makeRng(seed);
  const tables = [hell()];
  const next = (make) => tables.push(make(entryFrom(exitSide(tables[tables.length - 1]))));
  const generated = (tier) => {
    const pool = [...SEEDS[tier]];
    const names = new Set();
    for (let i = 0; i < PER_GAP; i++) {
      // Pick seeds without repeats, and skip any whose name is already in this stretch.
      let pick;
      do pick = pool.splice(Math.floor(rng() * pool.length), 1)[0];
      while (pool.length && names.has(generatedTable(pick, tier, entryFrom('left')).name));
      names.add(generatedTable(pick, tier, entryFrom('left')).name);
      next((entry) => generatedTable(pick, tier, entry));
    }
  };
  generated(0);
  tables[tables.length - 1].art = 'lower-top'; // the floor just below Mortal Realm dresses differently
  next(purgatory);
  generated(1);
  next(heavensGate);
  for (const table of tables) table.crystal = placeCrystal(table, rng);
  return tables;
}

const CRYSTAL_R = 9;
const CLEAR = 2 * PHYS.ballR; // one ball width between a crystal and anything else

/** One soul crystal somewhere open on the table, clear of walls and obstacles and out of the exit. */
function placeCrystal(table, rng) {
  const solids = [
    ...table.walls,
    ...table.slings.map((s) => ({ ...s, r: 4 })),
    ...table.bumpers.map((b) => ({ ax: b.x, ay: b.y, bx: b.x, by: b.y, r: b.r })),
    ...(table.targets || []),
    { ax: table.platform.ax, ay: table.platform.y, bx: table.platform.bx, by: table.platform.y, r: table.platform.r },
  ];
  if (table.door) {
    // Everywhere the door can swing.
    const d = table.door;
    for (let i = 0; i <= 4; i++) {
      const a = d.closed + ((d.open - d.closed) * i) / 4;
      solids.push({ ax: d.x, ay: d.y, bx: d.x + Math.cos(a) * d.len, by: d.y + Math.sin(a) * d.len, r: d.r });
    }
  }
  const p = table.platform;
  const inExit = (x, y) => (p.dir === 0
    ? x > p.ax - 20 && x < p.bx + 20 && y < p.y + 50 // inside the Firmament's gate
    : y < p.y + 60 && (p.dir < 0 ? x < p.openX + 20 : x > p.openX - 20));
  for (let tries = 0; tries < 500; tries++) {
    const x = F.left + rng() * (F.right - F.left);
    const y = 60 + rng() * 660;
    const spot = { ax: x, ay: y, bx: x, by: y, r: CRYSTAL_R };
    if (!inExit(x, y) && solids.every((s) => capsuleGap(spot, s) >= CLEAR)) return { x: Math.round(x), y: Math.round(y), r: CRYSTAL_R };
  }
  return null; // nowhere fits; no crystal on this table
}
