// Settings kept between visits, in the browser's storage where it allows.
const MODE = 'flipper-ascent.mode';

let mode = 'easy';
try { mode = localStorage.getItem(MODE) === 'hard' ? 'hard' : 'easy'; } catch { /* keep the default */ }

/** 'easy' (the default) or 'hard'. See buildRun in src/run.js for what each changes. */
export const getMode = () => mode;

export function setMode(next) {
  mode = next;
  try { localStorage.setItem(MODE, next); } catch { /* keep it in memory only */ }
}

// Reduce effects: no screen shake, heat haze, hit-stop or motion trail, and fewer particles.
const REDUCE = 'flipper-ascent.reduceEffects';

let reduce = false;
try { reduce = localStorage.getItem(REDUCE) === '1'; } catch { /* keep the default */ }

export const reducedEffects = () => reduce;

export function setReducedEffects(on) {
  reduce = on;
  try { localStorage.setItem(REDUCE, on ? '1' : '0'); } catch { /* keep it in memory only */ }
}

// The best time to reach Heaven, in seconds, for each climber and difficulty, kept as
// flipper-ascent.best.<mode>.<climber>. Times from before there were climbers to pick were all
// Stinker's, so they become his.
const BEST = 'flipper-ascent.best.';
const best = {};
const read = (key) => { try { const v = parseFloat(localStorage.getItem(BEST + key)); return v > 0 ? v : undefined; } catch { return undefined; } };
const write = (key, v) => { try { localStorage.setItem(BEST + key, String(v)); } catch { /* keep it in memory only */ } };
for (const m of ['easy', 'hard']) {
  const old = read(m);
  if (old && !read(`${m}.stinker`)) write(`${m}.stinker`, old);
  try { localStorage.removeItem(BEST + m); } catch { /* nothing to tidy */ }
}

/** The best time for climber `who` on difficulty `m`, in seconds, or undefined if never finished. */
export function bestTime(m, who) {
  const key = `${m}.${who}`;
  if (!(key in best)) best[key] = read(key);
  return best[key];
}

/** Record a finished climb's time; returns true if it's a new best for that climber and difficulty. */
export function recordTime(m, who, seconds) {
  const key = `${m}.${who}`;
  const was = bestTime(m, who);
  if (was && was <= seconds) return false;
  best[key] = seconds;
  write(key, seconds);
  return true;
}

/** 83.4 -> "1:23". */
export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// How many times any climber has reached Heaven, on either difficulty, kept as flipper-ascent.ascensions.
const ASCENSIONS = 'flipper-ascent.ascensions';
let ascensions = 0;
try { ascensions = Math.max(0, parseInt(localStorage.getItem(ASCENSIONS), 10) || 0); } catch { /* start from none */ }

/** Ascensions so far. */
export const ascensionCount = () => ascensions;

/** Count one more ascension. */
export function recordAscension() {
  ascensions += 1;
  try { localStorage.setItem(ASCENSIONS, String(ascensions)); } catch { /* keep it in memory only */ }
}
