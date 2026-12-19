import Phaser from 'phaser';
import { VIEW_W, VIEW_H, COLORS } from '../constants.js';
import { drawUncurled } from '../demon.js';
import { drawHorde, hordeSprites } from '../horde.js';
import { addSprite, loadArt, present, setUpArt } from '../art.js';
import { playMusic, sfx, unlockAudio } from '../sfx.js';
import { addBloom, FONT, GOTHIC, gothicReady, onSpaceTap, PURPLE, STONE, STONE_HEX } from '../ui.js';
import { goldTitle, steelTitle } from '../titleText.js';
import { drawKeyboard } from './KeysScene.js';
import { ITEMS, addItemSprite, bequest, drawItem } from '../items.js';
import { addHeadItems, character, outfitKey, pickNext, placeHeadItem } from '../characters.js';
import { ascensionCount, bestTime, formatTime, getMode, reducedEffects, setMode, setReducedEffects } from '../settings.js';
import { Atmosphere } from '../effects.js';
import { drawTouchGuide } from '../touchGuide.js';
import { isTouch, onTouchChange } from '../touch.js';

/** Where the climber stands in the circle: a little above its middle, to leave room for its name. */
const DEMON_Y = 410;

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
      steelTitle(this, cx, 165, 'FLIPPER', 92);
      goldTitle(this, cx, 248, 'ASCENT', 92);
    });
    text(cx, 575, 'Climb out of the Inferno.\nThree falls into the horde and you are theirs.', 20, PURPLE).setLineSpacing(8);
    // The controls: on a keyboard, or a guide to the touch controls, whichever is in use.
    const grab = (draw) => {
      const before = new Set(this.children.list);
      draw();
      return this.children.list.filter((o) => !before.has(o));
    };
    const keyboard = grab(() => drawKeyboard(this, 655));
    const guide = grab(() => drawTouchGuide(this, 650));
    // An item cast down by the last climber to reach Heaven waits for the next one.
    const gift = bequest();
    this.gift = gift;
    if (gift) this.giftNote = text(cx + 14, 852, '', 18, '#f2c14e'); // filled in by showClimber
    const start = text(cx, gift ? 886 : 866, '', 28, PURPLE);
    this.tweens.add({ targets: start, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // On touch it's a button, with an outline to show it: the whole pill takes the tap.
    const startPill = this.add.graphics();
    startPill.lineStyle(2, COLORS.titlePurple, 0.9).strokeRoundedRect(cx - 110, start.y - 22, 220, 44, 12);
    const startZone = this.add.zone(cx, start.y, 220, 44).setInteractive({ useHandCursor: true });
    const showControls = () => {
      const touch = isTouch();
      for (const o of keyboard) o.setVisible(!touch);
      for (const o of guide) o.setVisible(touch);
      start.setText(touch ? 'Tap to start' : 'Press Space');
      startPill.setVisible(touch);
      this.drawEffects?.();
    };
    this.addModeToggle(cx, gift ? 926 : 914);
    this.addEffectsToggle();
    this.addAscensions();

    this.atmosphere = new Atmosphere(this);
    this.atmosphere.setHeat(1);
    this.gfx = this.add.graphics();
    // The picked climber in the circle: its sprite if there is one, else the code drawing in update().
    // It wears the item waiting for the next climber: a legs item colours its outfit, a head item sits
    // on its head. Its name is under it; the arrows either side pick another.
    this.outfit = { legs: gift && ITEMS[gift].slot === 'legs' ? gift : null, head: gift && ITEMS[gift].slot === 'head' ? gift : null };
    this.headItems = addHeadItems(this, true); // spare horns go behind the climber
    this.demon = addSprite(this, character().keys.title, cx, DEMON_Y).setVisible(false);
    for (const halo of [this.headItems.gildedHalo, this.headItems.crackedHalo]) if (halo) this.children.bringToTop(halo);
    this.climberName = this.add.container(cx, 420); // the name, bent along the inside of the circle
    gothicReady().then(() => { if (this.sys.isActive()) this.curveName(); });
    this.addPicker(cx);
    this.showClimber();
    // Click the climber in the circle and it laughs, each in its own voice.
    this.add.zone(cx, 420, 180, 180)
      .setInteractive(new Phaser.Geom.Circle(90, 90, 90), Phaser.Geom.Circle.Contains)
      .on('pointerdown', () => { unlockAudio(); sfx.laugh(character().id); })
      .input.cursor = 'pointer';
    this.horde = hordeSprites(this, { x0: 0, width: VIEW_W, rows: 4 });
    this.input.keyboard.on('keydown', unlockAudio);
    this.input.on('pointerdown', unlockAudio); // a click on the picker or a button starts the sound too
    playMusic('inferno'); // starts once the browser allows sound, with the first key or click
    onSpaceTap(this, () => this.scene.start('Game'), { tap: startZone });
    showControls();
    onTouchChange(this, showControls);
  }

  /** Easy or Hard, chosen with a click or the arrow keys, and remembered. */
  addModeToggle(cx, y) {
    this.bestTexts = {};
    const pill = this.add.graphics();
    const options = ['easy', 'hard'].map((mode, i) => {
      const label = this.add.text(cx + (i ? 62 : -62), y, mode.toUpperCase(), { fontFamily: FONT, fontSize: '22px', color: PURPLE })
        .setOrigin(0.5).setInteractive({ useHandCursor: true });
      label.on('pointerdown', () => choose(mode));
      // The picked climber's best time to reach Heaven on this difficulty, beside its button.
      this.bestTexts[mode] = this.add.text(cx + (i ? 126 : -126), y, '', { fontFamily: FONT, fontSize: '16px', color: PURPLE })
        .setOrigin(i ? 0 : 1, 0.5);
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

  /** Top left, once anyone has reached Heaven: the picked climber's angel, flapping, and how many times. */
  addAscensions() {
    const n = ascensionCount();
    if (n < 1) return;
    const x = 50, y = 38; // the angel's origin is its head, 33 px in from the left and 24 down
    this.ascensionAngel = present.has(character().keys.angel) ? addSprite(this, character().keys.angel, x, y) : null;
    this.add.text(x + 20, y + 8, `× ${n}`, { fontFamily: FONT, fontSize: '22px', color: '#f2c14e' }).setOrigin(0, 0.5);
  }

  /** Reduce effects, top right: a box to tick, by click or the F key. Remembered. */
  addEffectsToggle() {
    const label = this.add.text(VIEW_W - 16, 18, '', { fontFamily: FONT, fontSize: '16px', color: PURPLE })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    const draw = () => label.setText(`${reducedEffects() ? '☑' : '☐'} Reduce effects${isTouch() ? '' : ' (F)'}`)
      .setColor(reducedEffects() ? '#f2c14e' : PURPLE);
    this.drawEffects = draw;
    const flip = () => { setReducedEffects(!reducedEffects()); this.scene.restart(); }; // so the title shows the change too
    label.on('pointerdown', flip);
    this.input.keyboard.on('keydown-F', flip);
    draw();
  }

  /** Each difficulty's best time for the picked climber, beside its button. */
  showBest() {
    for (const [mode, text] of Object.entries(this.bestTexts ?? {})) {
      const best = bestTime(mode, character().id);
      text.setText(best ? `Best ${formatTime(best)}` : '');
    }
  }

  /**
   * Writes the picked climber's name along the bottom of the circle, each letter upright to the
   * curve, so it follows the ring instead of cutting across it.
   */
  curveName() {
    const R = 80; // from the circle's middle to the letters' middles, just inside its 96 px ring
    this.climberName.removeAll(true);
    const letters = [...character().name].map((ch) => this.add.text(0, 0, ch, { fontFamily: GOTHIC, fontSize: '24px', color: '#f2c14e' }).setOrigin(0.5));
    const gap = 1;
    const total = letters.reduce((sum, t) => sum + t.width, 0) + gap * (letters.length - 1);
    let along = -total / 2; // arc length from the bottom of the circle, left of it negative
    for (const t of letters) {
      const a = Math.PI / 2 - (along + t.width / 2) / R; // left to right along the bottom runs clockwise
      t.setPosition(Math.cos(a) * R, Math.sin(a) * R).setRotation(a - Math.PI / 2);
      along += t.width + gap;
      this.climberName.add(t);
    }
  }

  /** Small gold triangles just outside the circle, left and right: a click picks the next climber. */
  addPicker(cx) {
    for (const step of [-1, 1]) {
      const x = cx + step * 124;
      const pts = step > 0 ? [0, 0, 0, 24, 16, 12] : [16, 0, 16, 24, 0, 12]; // pointing away from the circle
      const arrow = this.add.triangle(x, DEMON_Y + 10, ...pts, COLORS.platform);
      arrow.setInteractive(new Phaser.Geom.Rectangle(-12, -10, 40, 44), Phaser.Geom.Rectangle.Contains); // bigger than the arrow, easy to hit
      arrow.input.cursor = 'pointer';
      arrow.on('pointerover', () => arrow.setFillStyle(0xfff0b0));
      arrow.on('pointerout', () => arrow.setFillStyle(COLORS.platform));
      arrow.on('pointerdown', () => { pickNext(step); this.showClimber(); });
    }
  }

  /** Shows the picked climber: its sprite, idling, its name, and the cast-down item as it would wear it. */
  showClimber() {
    const c = character();
    this.curveName();
    this.showBest();
    const angel = this.ascensionAngel;
    if (angel && present.has(c.keys.angel) && angel.texture.key !== c.keys.angel) {
      angel.setTexture(c.keys.angel, 0);
      if (this.anims.exists(c.keys.angel)) angel.play(c.keys.angel);
    }
    if (this.gift) {
      this.giftIcon?.destroy();
      const note = this.giftNote.setText(`The next climber starts with the ${ITEMS[this.gift].name}`);
      const x = note.x - note.width / 2 - 18;
      this.giftIcon = addItemSprite(this, this.gift, x, 852, true);
      if (!this.giftIcon) {
        this.giftIcon = this.add.graphics();
        drawItem(this.giftIcon, this.gift, x, 852, 11);
      }
    }
    this.fidget?.remove();
    this.demon.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
    if (!present.has(c.keys.title)) {
      this.demon.setVisible(false);
      return;
    }
    this.demon.setVisible(true).play(outfitKey(c.keys.title, this.outfit.legs));
    this.fidgetLater();
  }

  /** Every few seconds the climber does one of its extras (a smile, a yawn, a blink...), then idles again. */
  fidgetLater() {
    const c = character();
    const extras = Object.keys(c.extras).map((e) => `${c.keys.title}-${e}`).filter((k) => present.has(k));
    if (!extras.length) return;
    this.fidget = this.time.delayedCall(Phaser.Math.Between(3000, 6000), () => {
      this.demon.play(outfitKey(Phaser.Utils.Array.GetRandom(extras), this.outfit.legs));
      this.demon.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        this.demon.play(outfitKey(c.keys.title, this.outfit.legs));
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
    if (this.demon.visible) {
      this.demon.y = DEMON_Y + Math.round(bob); // whole pixels, so the art stays crisp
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
