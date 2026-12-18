// Touch or keyboard: which controls to show. It starts from what the browser says about the main
// pointer (a finger on phones and tablets), then follows what the player actually uses: the first
// touch on the screen switches to touch controls, the first key press back to the keyboard. So a
// touchscreen laptop, or a tablet with a keyboard, shows whichever is in use.
import Phaser from 'phaser';

let touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const listeners = new Set();

function set(on) {
  if (on === touch) return;
  touch = on;
  for (const fn of [...listeners]) fn(on);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') set(true); }, true);
  window.addEventListener('keydown', (e) => { if (!e.repeat) set(false); }, true);
}

export const isTouch = () => touch;

/** Calls `fn(isTouch)` whenever the controls in use change, for as long as `scene` runs. */
export function onTouchChange(scene, fn) {
  listeners.add(fn);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => listeners.delete(fn));
}
