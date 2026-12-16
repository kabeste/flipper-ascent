import Phaser from 'phaser';
import { VIEW_W, VIEW_H, COLORS } from '../constants.js';
import { drawUncurled } from '../demon.js';
import { drawHorde, hordeSprites } from '../horde.js';
import { loadArt, setUpArt } from '../art.js';
import { unlockAudio } from '../sfx.js';
import { addBloom, FONT, onSpaceTap } from '../ui.js';
import { drawKeyboard } from './KeysScene.js';
import { ITEMS, bequest, drawItem } from '../items.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  preload() {
    loadArt(this); // sprites from assets/sprites, where there are any
  }

  create() {
    setUpArt(this);
    addBloom(this);
    const cx = VIEW_W / 2;
    const text = (x, y, str, size, color) => this.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5);

    // Halo behind the demon.
    const halo = this.add.graphics();
    halo.fillStyle(COLORS.wallDim, 0.5).fillCircle(cx, 420, 96);
    halo.lineStyle(4, COLORS.platform, 0.9).strokeCircle(cx, 420, 96);
    halo.lineStyle(1, COLORS.platform, 0.6).strokeCircle(cx, 420, 108);

    text(cx, 170, 'FLIPPER', 68, '#ff6b81');
    text(cx, 240, 'ASCENT', 68, '#f2c14e');
    text(cx, 575, 'Climb out of the Inferno.\nThree falls into the horde and you are theirs.', 20, '#e9dcff').setLineSpacing(8);
    drawKeyboard(this, 655); // the controls, shown on a keyboard
    // An item cast down by the last climber to reach Heaven waits for the next one.
    const gift = bequest();
    if (gift) {
      const note = text(cx + 14, 862, `The next climber starts with the ${ITEMS[gift].name}`, 18, '#f2c14e');
      drawItem(this.add.graphics(), gift, note.x - note.width / 2 - 18, 862, 11);
    }
    const start = text(cx, gift ? 912 : 880, 'Press Space', 28, '#ffffff');
    this.tweens.add({ targets: start, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.gfx = this.add.graphics();
    this.horde = hordeSprites(this, { x0: 0, width: VIEW_W, rows: 4 });
    this.input.keyboard.on('keydown', unlockAudio);
    onSpaceTap(this, () => this.scene.start('Game'));
  }

  update() {
    const now = this.time.now / 1000;
    const g = this.gfx;
    g.clear();
    g.save();
    g.translateCanvas(VIEW_W / 2, 420);
    g.scaleCanvas(3, 3);
    drawUncurled(g, 0, Math.sin(now * 1.6) * 1.5, COLORS.demon, 1, 'walk', now * 3);
    g.restore();
    drawHorde(g, now, { y: VIEW_H - 85, x0: 0, spacing: 20, count: 28, sprites: this.horde });
  }
}
