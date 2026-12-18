// A simulated player, shared by playtest.js and vet.js.
import { Sim } from '../src/sim.js';
import { FLIPPER } from '../src/constants.js';

const DT = 1 / 60;
const LIMIT = 120; // seconds before giving up on a ball

let seed = 1;
export const reseed = (n) => { seed = n; };
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

export function playBall(table, { jumps, weight = 1 }) {
  const sim = new Sim(table, { weight });
  let b = sim.ball;
  if (!table.lane) b.vy *= 0.97 + 0.06 * rand();
  const r = { flips: 0, jumps: 0, unstick: 0, time: 0, end: 'timeout' };
  const hold = { left: 0, right: 0 };
  const aim = { left: rand(), right: rand() };
  const charge = rand();
  while (r.time < LIMIT) {
    b = sim.ball; // a ball save replaces it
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
      // Which way the exit is, and how far. A centre exit (dir 0) is open on both sides.
      const toward = p.dir || Math.sign(p.openX - b.x);
      const away = p.dir ? (p.openX - b.x) * p.dir : Math.abs(p.openX - b.x) - (p.bx - p.ax) / 2;
      const nearExit = away > 0 && away < 130 && b.y > p.y - 105 && b.y < p.y + 10 && b.vy > -300;
      const draining = b.y > 895 && b.vy > 0;
      if (nearExit && rand() < 0.25 && sim.jump(toward)) r.jumps++;
      else if (draining && rand() < 0.15 && sim.jump(rand() < 0.5 ? -1 : 1)) r.jumps++;
    }
    for (const e of sim.update(DT)) {
      if (e.type === 'unstick') r.unstick++;
      if (e.type === 'saved') r.saved = 1;
      if (e.type === 'door' && e.value) r.opened = 1;
      if (e.type === 'target') r.targets = (r.targets || 0) + 1;
      if (e.type === 'drain' || e.type === 'landed') r.side = b.x < table.pivots[0].x - 20 ? 'left' : b.x > table.pivots[1].x + 20 ? 'right' : 'middle';
      if (['landed', 'drain', 'escaped'].includes(e.type)) r.end = e.type;
    }
    r.time += DT;
    if (r.end !== 'timeout') break;
  }
  return r;
}

