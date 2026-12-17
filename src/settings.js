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
