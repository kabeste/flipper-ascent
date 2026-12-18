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

// The best time to reach Heaven, in seconds, for each difficulty.
const BEST = 'flipper-ascent.best.';
const best = {};
for (const m of ['easy', 'hard']) {
  try { const v = parseFloat(localStorage.getItem(BEST + m)); if (v > 0) best[m] = v; } catch { /* none yet */ }
}

/** The best time for `m` in seconds, or undefined if it's never been finished. */
export const bestTime = (m) => best[m];

/** Record a finished climb's time; returns true if it's a new best for that difficulty. */
export function recordTime(m, seconds) {
  if (best[m] && best[m] <= seconds) return false;
  best[m] = seconds;
  try { localStorage.setItem(BEST + m, String(seconds)); } catch { /* keep it in memory only */ }
  return true;
}

/** 83.4 -> "1:23". */
export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
