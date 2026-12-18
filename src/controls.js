// Flipper and jump keys, read by where the key is on the keyboard (event.code), not by the
// letter it types. Phaser goes by the letter, so on keyboards where "/" lives elsewhere
// (German, French and others) that key never worked.
const BINDINGS = {
  left: ['KeyZ', 'ArrowLeft'],
  right: ['Slash', 'ArrowRight'],
  jumpLeft: ['KeyX'],
  jumpRight: ['Period'],
  slow: ['Enter', 'NumpadEnter'], // only does something while wearing an hourglass item
};
const ACTION = Object.fromEntries(Object.entries(BINDINGS).flatMap(([action, codes]) => codes.map((c) => [c, action])));

export class Controls {
  /** `onPress(action)` runs once per press, not on key repeat. `onLostFocus` when the page loses the keyboard. */
  constructor({ onPress, onLostFocus }) {
    this.held = new Set();
    this.onKeyDown = (e) => {
      const action = ACTION[e.code];
      if (!action) return;
      // Stop the browser acting on these keys too: "/" opens Firefox's quick find, which
      // then swallows every key after it.
      e.preventDefault();
      if (e.repeat || this.held.has(e.code)) return;
      this.held.add(e.code);
      onPress(action);
    };
    this.onKeyUp = (e) => {
      if (ACTION[e.code]) e.preventDefault();
      this.held.delete(e.code);
    };
    // Clicking outside the game (itch.io runs it in a frame) sends keys elsewhere, and any
    // key held at that moment never reports being let go.
    this.onBlur = () => {
      this.held.clear();
      onLostFocus?.();
    };
    window.addEventListener('keydown', this.onKeyDown, true);
    window.addEventListener('keyup', this.onKeyUp, true);
    window.addEventListener('blur', this.onBlur);
    // Phones switch apps without always blurring the window first.
    this.onHidden = () => { if (document.hidden) this.onBlur(); };
    document.addEventListener('visibilitychange', this.onHidden);
  }

  isDown(action) {
    return BINDINGS[action].some((code) => this.held.has(code));
  }

  releaseAll() {
    this.held.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown, true);
    window.removeEventListener('keyup', this.onKeyUp, true);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onHidden);
  }
}
