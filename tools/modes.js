// Compares Easy and Hard: bot escape rates per table over several runs.
// Usage: node tools/modes.js [runs] [balls]
import { buildRun } from '../src/run.js';
import { playBall, reseed } from './bot.js';

const [runs = 6, balls = 60] = process.argv.slice(2).map(Number);
for (const mode of ['easy', 'hard']) {
  const sums = Array(7).fill(0);
  let stuck = 0;
  for (let r = 1; r <= runs; r++) {
    buildRun(r, mode).forEach((table, i) => {
      reseed(r * 100 + i);
      const rs = Array.from({ length: balls }, () => playBall(table, { jumps: false }));
      sums[i] += rs.filter((x) => x.end === 'landed').length / balls;
      stuck += rs.filter((x) => x.end === 'escaped').length;
    });
  }
  console.log(mode.padEnd(5), sums.map((s) => `${Math.round((100 * s) / runs)}%`.padStart(4)).join(' '), stuck ? `(${stuck} balls left the table)` : '');
}
