// Compares Easy and Hard for each climber's ball weight: bot escape rates per table over several runs.
// Usage: node tools/modes.js [runs] [balls] [climber id]
import { buildRun } from '../src/run.js';
import { CHARACTERS } from '../src/characterList.js';
import { playBall, reseed } from './bot.js';

const [runs = 6, balls = 60] = process.argv.slice(2, 4).map(Number);
const only = process.argv[4];
for (const c of CHARACTERS.filter((ch) => !only || ch.id === only))
for (const mode of ['easy', 'hard']) {
  const sums = Array(7).fill(0);
  let stuck = 0;
  for (let r = 1; r <= runs; r++) {
    buildRun(r, mode).forEach((table, i) => {
      reseed(r * 100 + i);
      const rs = Array.from({ length: balls }, () => playBall(table, { jumps: false, weight: c.weight }));
      sums[i] += rs.filter((x) => x.end === 'landed').length / balls;
      stuck += rs.filter((x) => x.end === 'escaped').length;
    });
  }
  console.log(c.name.padEnd(8), mode.padEnd(5), sums.map((s) => `${Math.round((100 * s) / runs)}%`.padStart(4)).join(' '), stuck ? `(${stuck} balls left the table)` : '');
}
