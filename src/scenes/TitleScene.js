import Phaser from 'phaser';
import { VIEW_W, VIEW_H, COLORS } from '../constants.js';
import { drawUncurled } from '../demon.js';
import { drawHorde, hordeSprites } from '../horde.js';
import { addSprite, loadArt, present, setUpArt } from '../art.js';
import { unlockAudio } from '../sfx.js';
import { addBloom, FONT, gothicReady, onSpaceTap, PURPLE, STONE, STONE_HEX } from '../ui.js';
import { goldTitle, lavaTitle } from '../titleText.js';
import { drawKeyboard } from './KeysScene.js';
import { ITEMS, addItemSprite, bequest, drawItem } from '../items.js';
import { addHeadItems, diaperKey, placeHeadItem } from '../stinker.js';
import { bestTime, formatTime, getMode, reducedEffects, setMode, setReducedEffects } from '../settings.js';
import { Atmosphere } from '../effects.js';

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

    // The title, once the gothic font has loaded so the canvases paint with it.
    gothicReady().then(() => {
      if (!this.sys.isActive()) return;
      lavaTitle(this, cx, 165, 'FLIPPER', 92);
      goldTitle(this, cx, 248, 'ASCENT', 92);
    });
    text(cx, 575, 'Climb out of the Inferno.\nThree falls into the horde and you are theirs.', 20, PURPLE).setLineSpacing(8);
    drawKeyboard(this, 655); // the controls, shown on a keyboard
    // An item cast down by the last climber to reach Heaven waits for the next one.
    const gift = bequest();
    if (gift) {
      const note = text(cx + 14, 852, `The next climber starts with the ${ITEMS[gift].name}`, 18, '#f2c14e');
      if (!addItemSprite(this, gift, note.x - note.width / 2 - 18, 852, true)) drawItem(this.add.graphics(), gift, note.x - note.width / 2 - 18, 852, 11);
    }
    const start = text(cx, gift ? 886 : 866, 'Press Space', 28, PURPLE);
    this.tweens.add({ targets: start, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.addModeToggle(cx, gift ? 926 : 914);
    this.addEffectsToggle();

    this.atmosphere = new Atmosphere(this);
    this.atmosphere.setHeat(1);
    this.gfx = this.add.graphics();
    // Stinker in the circle: its sprite if there is one, else the code drawing in update(). It wears
    // the item waiting for the next climber: a legs item colours the diaper, a head item sits on its head.
    this.outfit = { legs: gift && ITEMS[gift].slot === 'legs' ? gift : null, head: gift && ITEMS[gift].slot === 'head' ? gift : null };
    if (present.has('title-demon')) {
      this.headItems = addHeadItems(this, true); // spare horns go behind Stinker
      this.demon = addSprite(this, diaperKey('title-demon', this.outfit.legs), cx, 420);
      for (const halo of [this.headItems.gildedHalo, this.headItems.crackedHalo]) if (halo) this.children.bringToTop(halo);
      this.fidgetLater();
    } else this.demon = null;
    this.horde = hordeSprites(this, { x0: 0, width: VIEW_W, rows: 4 });
    this.input.keyboard.on('keydown', unlockAudio);
    onSpaceTap(this, () => this.scene.start('Game'));
  }

  /** Easy or Hard, chosen with a click or the arrow keys, and remembered. */
  addModeToggle(cx, y) {
    const pill = this.add.graphics();
    const options = ['easy', 'hard'].map((mode, i) => {
      const label = this.add.text(cx + (i ? 62 : -62), y, mode.toUpperCase(), { fontFamily: FONT, fontSize: '22px', color: PURPLE })
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      label.on('pointerdown', () => choose(mode));
      // The best time to reach Heaven on this difficulty, beside its button.
      const best = bestTime(mode);
      if (best) {
        this.add.text(cx + (i ? 126 : -126), y, `Best ${formatTime(best)}`, { fontFamily: FONT, fontSize: '16px', color: PURPLE })
          .setOrigin(i ? 0 : 1, 0.5);
      }
      return { mode, label };
    });
    const draw = () => {
      pill.clear();
      for (const { mode, label } of options) {
        const on = mode === getMode();
        label.setColor(on ? '#f2c14e' : STONE);
        if (on) pill.lineStyle(2, COLORS.platform, 0.9).strokeRoundedRect(label.x - 52, y - 16, 104, 32, 8);
        else pill.lineStyle(1, STONE_HEX, 1).strokeRoundedRect(label.x - 52, y - 16, 104, 32, 8);
      }
    };
    const choose = (mode) => { setMode(mode); draw(); };
    this.input.keyboard.on('keydown-LEFT', () => choose('easy'));
    this.input.keyboard.on('keydown-RIGHT', () => choose('hard'));
    draw();
  }

  /** Reduce effects, top right: a box to tick, by click or the F key. Remembered. */
  addEffectsToggle() {
    const label = this.add.text(VIEW_W - 16, 18, '', { fontFamily: FONT, fontSize: '16px', color: PURPLE })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    const draw = () => label.setText(`${reducedEffects() ? '☑' : '☐'} Reduce effects (F)`).setColor(reducedEffects() ? '#f2c14e' : PURPLE);
    const flip = () => { setReducedEffects(!reducedEffects()); this.scene.restart(); }; // so the title shows the change too
    label.on('pointerdown', flip);
    this.input.keyboard.on('keydown-F', flip);
    draw();
  }

  /** Every few seconds Stinker smiles wide, yawns or blinks, then goes back to idling. */
  fidgetLater() {
    const extras = ['smile', 'yawn', 'blink'].map((e) => `title-demon-${e}`).filter((k) => present.has(k));
    if (!extras.length) return;
    this.time.delayedCall(Phaser.Math.Between(3000, 6000), () => {
      this.demon.play(diaperKey(Phaser.Utils.Array.GetRandom(extras), this.outfit.legs));
      this.demon.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        this.demon.play(diaperKey('title-demon', this.outfit.legs));
        this.fidgetLater();
      });
    });
  }

  update() {
    const now = this.time.now / 1000;
    this.atmosphere.update(now);
    const g = this.gfx;
    g.clear();
    const bob = Math.sin(now * 1.6) * 1.5;
    if (this.demon) {
      this.demon.y = 420 + Math.round(bob); // whole pixels, so the art stays crisp
      placeHeadItem(this.headItems, this.outfit.head, this.demon);
    } else {
      g.save();
      g.translateCanvas(VIEW_W / 2, 420);
      g.scaleCanvas(3, 3);
      drawUncurled(g, 0, bob, COLORS.demon, 1, 'walk', now * 3);
      g.restore();
    }
    drawHorde(g, now, { y: VIEW_H - 85, x0: 0, spacing: 20, count: 28, sprites: this.horde });
  }
}
