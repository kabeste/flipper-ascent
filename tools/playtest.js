// Plays thousands of balls with simulated players and reports how hard each table is.
// Usage: npm run playtest [-- balls [table name]]
import { Sim } from '../src/sim.js';
import { TABLES } from '../src/tables.js';
import { FLIPPER } from '../src/constants.js';

const BALLS = Number(process.argv[2]) || 1500;
const DT = 1 / 60;
const LIMIT = 120; // seconds before giving up on a ball

let seed = 1;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function playBall(table, { jumps }) {
  const sim = new Sim(table);
  const b = sim.ball;
  if (!table.lane) b.vy *= 0.97 + 0.06 * rand();
  const r = { flips: 0, jumps: 0, unstick: 0, time: 0, end: 'timeout' };
  const hold = { left: 0, right: 0 };
  const aim = { left: rand(), right: rand() };
  const charge = rand();
  while (r.time < LIMIT) {
    if (sim.readyToLaunch) sim.launch(Math.min(1, charge + r.time * 0.1));
    for (const side of ['left', 'right']) {
      const f = sim.flippers[side === 'left' ? 0 : 1];
      hold[side] -= DT;
      // Flip when the ball reaches a randomly chosen spot along the flipper.
      const along = (b.x - f.pivot.x) * f.side / FLIPPER.length;
      const surfaceY = f.pivot.y + along * Math.sin(FLIPPER.restAngle) * FLIPPER.length;
      if (hold[side] < -0.15 && along > 0.2 + aim[side] * 0.7 && along < 1.15 && b.y > surfaceY - 40 && b.y < surfaceY + 10 && b.vy > -50) {
        hold[side] = 0.15;
        aim[side] = rand();
        r.flips++;
      }
      sim[side] = hold[side] > 0;
    }
    if (jumps && b.canJump) {
      const p = table.platform;
      const away = (p.openX - b.x) * p.dir;
      const nearExit = away > 0 && away < 130 && b.y > p.y - 105 && b.y < p.y + 10 && b.vy > -300;
      const draining = b.y > 895 && b.vy > 0;
      if (nearExit && rand() < 0.25 && sim.jump(p.dir)) r.jumps++;
      else if (draining && rand() < 0.15 && sim.jump(rand() < 0.5 ? -1 : 1)) r.jumps++;
    }
    for (const e of sim.update(DT)) {
      if (e.type === 'unstick') r.unstick++;
      if (e.type === 'door' && e.value) r.opened = 1;
      if (e.type === 'drain') r.side = b.x < table.pivots[0].x - 20 ? 'left' : b.x > table.pivots[1].x + 20 ? 'right' : 'middle';
      if (['landed', 'drain', 'escaped'].includes(e.type)) r.end = e.type;
    }
    r.time += DT;
    if (r.end !== 'timeout') break;
  }
  return r;
}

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
    if (table.door) console.log(`   knocked the door open ${pct(count((r) => r.opened))}`);
    if (!table.lane) console.log(`   drained left ${pct(count((r) => r.side === 'left'))}, middle ${pct(count((r) => r.side === 'middle'))}, right ${pct(count((r) => r.side === 'right'))}`);
    console.log(`   per ball: ${mean('time')}s, ${mean('flips')} flips, ${mean('jumps')} jumps`);
    console.log(`   problems: ${count((r) => r.end === 'escaped')} escaped, ${count((r) => r.end === 'timeout')} timed out, ${count((r) => r.unstick)} got stuck`);
  }
}
