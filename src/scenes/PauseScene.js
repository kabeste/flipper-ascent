import Phaser from 'phaser';
import { VIEW_W, VIEW_H, COLORS } from '../constants.js';
import { FONT } from '../ui.js';
import { isTouch, onTouchChange } from '../touch.js';

/** Sits on top of the frozen game until P is pressed again. */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create() {
    const cx = VIEW_W / 2;
    const text = (y, str, size, color) => this.add.text(cx, y, str, { fontFamily: FONT, fontSize: `${size}px`, color }).setOrigin(0.5);
    this.add.rectangle(cx, VIEW_H / 2, VIEW_W, VIEW_H, COLORS.bg, 0.75);
    text(480, 'PAUSED', 44, '#f2c14e');
    const how = text(540, '', 22, '#e9dcff');
    const hint = text(580, 'Keys not working? Click the game first.', 16, '#b9a6d6');
    const word = () => {
      how.setText(isTouch() ? 'Tap to continue' : 'Press P to continue');
      hint.setVisible(!isTouch());
    };
    word();
    onTouchChange(this, word);
    const resume = () => {
      this.scene.resume('Game');
      this.scene.stop();
    };
    this.input.keyboard.on('keydown-P', (event) => {
      if (!event.repeat) resume(); // a repeat is P still held from pausing
    });
    this.input.on('pointerdown', resume); // a new touch: the one that paused lifts in the game
  }
}
