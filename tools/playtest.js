// Plays thousands of balls with simulated players and reports how hard each table is.
// Usage: npm run playtest [-- balls [table name]]
import { buildRun } from '../src/run.js';
import { playBall } from './bot.js';

const BALLS = Number(process.argv[2]) || 1500;
const TABLES = buildRun(Number(process.env.RUN) || 1); // RUN=n picks another climb

const pct = (n) => `${((100 * n) / BALLS).toFixed(1)}%`;
const only = process.argv[3]; // optional table name
for (const table of TABLES.filter((t) => !only || t.name === only)) {
  console.log(`\n${table.name} (${BALLS} balls each)`);
  for (const jumps of [false, true]) {
    const rs = Array.from({ length: BALLS }, () => playBall(table, { jumps }));
    const count = (f) => rs.filter(f).length;
    const mean = (k) => (rs.reduce((s, r) => s + r[k], 0) / BALLS).toFixed(1);
    console.log(jumps ? ' with air-jumps' : ' flippers only');
    console.log(`   reached platform ${pct(count((r) => r.end === 'landed'))}, before any flip ${pct(count((r) => r.end === 'landed' && !r.flips))}`);
    console.log(`   drained ${pct(count((r) => r.end === 'drain'))}, before any flip ${pct(count((r) => r.end === 'drain' && !r.flips))}`);
    if (table.targets) console.log(`   dropped a target ${pct(count((r) => r.targets))}, targets per ball ${(rs.reduce((s, r) => s + (r.targets || 0), 0) / BALLS).toFixed(1)}`);
    if (table.door) console.log(`   knocked the door open ${pct(count((r) => r.opened))}`);
    if (!table.lane) console.log(`   drained left ${pct(count((r) => r.side === 'left'))}, middle ${pct(count((r) => r.side === 'middle'))}, right ${pct(count((r) => r.side === 'right'))}`);
    console.log(`   per ball: ${mean('time')}s, ${mean('flips')} flips, ${mean('jumps')} jumps`);
    console.log(`   problems: ${count((r) => r.end === 'escaped')} escaped, ${count((r) => r.end === 'timeout')} timed out, ${count((r) => r.unstick)} got stuck`);
  }
}
