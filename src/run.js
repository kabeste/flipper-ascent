// One climb: the three hand-made tables with generated ones in between. Each table lets
// you in on the same side the one below let you out.
import { entryFrom, exitSide, hell, purgatory, heavensGate } from './tables.js';
import { generatedTable, makeRng } from './generate.js';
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
  next(purgatory);
  generated(1);
  next(heavensGate);
  return tables;
}
