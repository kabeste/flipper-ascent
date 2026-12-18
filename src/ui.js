// Things every screen shares.
import Phaser from 'phaser';
import { isTouch, onTouchChange } from './touch.js';

export const FONT = 'Georgia, serif';
/** The slingshots' purple as a text colour, for the title screen and the keyboard. */
export const PURPLE = '#6245b0';
/** The light grey of the Inferno's stone pillars, for the keyboard and the unselected difficulty. */
export const STONE = '#797b80';
export const STONE_HEX = 0x797b80;
/** Blackletter for the title and the table names: Grenze Gotisch (SIL Open Font License), bundled. */
export const GOTHIC = '"Grenze Gotisch", Georgia, serif';

/** Resolves once the gothic font is ready to draw with (or has failed to load, so the fallback shows). */
export const gothicReady = () => Promise.all([
  document.fonts.load('700 80px "Grenze Gotisch"'),
  document.fonts.load('600 24px "Grenze Gotisch"'),
]).catch(() => {});
export function addBloom(scene) {
  Phaser.Actions.AddEffectBloom(scene.cameras.main, { threshold: 0.4, blurRadius: 3, blurSteps: 4, blendAmount: 0.6 });
}

/**
 * Call `fn` when Space is pressed and then let go, or on a tap: anywhere by default, or only on
 * the game object passed as `tap`. Waiting for the release, of a press that started here, means
 * a held key or finger can't skip a screen, or carry on and charge the launcher.
 */
export function onSpaceTap(scene, fn, { tap = scene.input } = {}) {
  const key = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  let armed = false;
  let tapArmed = false;
  const down = (_key, event) => { armed = armed || !event.repeat; };
  const tapDown = () => { tapArmed = true; };
  const finish = () => {
    key.off('down', down);
    key.off('up', up);
    tap.off('pointerdown', tapDown);
    tap.off('pointerup', tapUp);
    fn();
  };
  const up = () => { if (armed) finish(); };
  const tapUp = () => { if (tapArmed) finish(); };
  key.on('down', down);
  key.on('up', up);
  tap.on('pointerdown', tapDown);
  tap.on('pointerup', tapUp);
}

/**
 * A small keyboard icon that opens the controls (KeysScene) over `scene`, which waits
 * underneath. Pass `fixed` for one that stays put when the camera moves.
 */
export function addKeysButton(scene, x, y, { scale = 1, fixed = false } = {}) {
  const [w, h] = [44 * scale, 26 * scale];
  const g = scene.add.graphics({ x, y });
  const draw = (alpha) => {
    g.clear();
    g.lineStyle(2, 0xb9a6d6, alpha).strokeRoundedRect(-w / 2, -h / 2, w, h, 4 * scale);
    g.fillStyle(0xb9a6d6, alpha);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7 - row; i++) {
        const kx = -w / 2 + (5 + row * 2.5 + i * 5) * scale;
        g.fillRect(kx, -h / 2 + (4 + row * 5) * scale, 3 * scale, 3 * scale);
      }
    }
    g.fillRect(-9 * scale, h / 2 - 7 * scale, 18 * scale, 3 * scale);
  };
  draw(0.7);
  const zone = scene.add.zone(x, y, w + 12, h + 12).setInteractive({ useHandCursor: true });
  if (fixed) {
    g.setScrollFactor(0).setDepth(11);
    zone.setScrollFactor(0);
  }
  zone.on('pointerover', () => draw(1));
  zone.on('pointerout', () => draw(0.7));
  zone.on('pointerdown', () => {
    draw(0.7);
    scene.scene.launch('Keys', { from: scene.scene.key });
    scene.scene.pause();
  });
  // Only for keyboard players: on touch the top bar has pause and mute in its place.
  const show = () => {
    g.setVisible(!isTouch());
    if (zone.input) zone.input.enabled = !isTouch();
  };
  show();
  onTouchChange(scene, show);
  return g;
}
