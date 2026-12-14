// Things every screen shares.
import Phaser from 'phaser';

export const FONT = 'Georgia, serif';
export const CONTROLS = [
  ['Flippers', 'Z   /'],
  ['Air-jump', 'X   .'],
  ['Launch', 'hold Space'],
  ['Pause', 'P'],
];

export function addBloom(scene) {
  Phaser.Actions.AddEffectBloom(scene.cameras.main, { threshold: 0.4, blurRadius: 3, blurSteps: 4, blendAmount: 0.6 });
}

/**
 * Call `fn` when Space is pressed and then let go. Waiting for the release means a held key
 * can't skip a screen, or carry on and charge the launcher.
 */
export function onSpaceTap(scene, fn) {
  const key = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  let armed = false;
  const down = (_key, event) => { armed = armed || !event.repeat; };
  const up = () => {
    if (!armed) return;
    key.off('down', down);
    key.off('up', up);
    fn();
  };
  key.on('down', down);
  key.on('up', up);
}
