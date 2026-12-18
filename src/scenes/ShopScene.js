import Phaser from 'phaser';
import { VIEW_W, VIEW_H, COLORS } from '../constants.js';
import { FONT } from '../ui.js';
import { ITEMS, SLOT_NAMES, addItemSprite, castDown, drawItem } from '../items.js';
import { drawCrystal } from '../tableView.js';
import { sfx } from '../sfx.js';
import { isTouch, onTouchChange } from '../touch.js';

const CARD = { x: 50, w: VIEW_W - 100, h: 140, top: 300, gap: 18 };
const LEAVE_Y = 830;

/**
 * A stop on the pipe between tables. Opened over the paused Game scene with
 * { shop, game, then }; `then` carries on up once you leave.
 */
export class ShopScene extends Phaser.Scene {
  constructor() {
    super('Shop');
  }

  create({ shop, game, then }) {
    this.shop = shop;
    this.game_ = game;
    this.then = then;
    shop.sold ??= []; // indexes of cards bought, kept for the run
    this.choice = this.stops[0]; // first item still for sale, or Leave
    this.confirming = -1; // card waiting for a second press because it would replace a worn item

    const cx = VIEW_W / 2;
    this.add.rectangle(cx, VIEW_H / 2, VIEW_W, VIEW_H, COLORS.bg, 0.94).setInteractive();
    if (shop.cast) {
      // The end of the climb: one last purchase, for whoever climbs next.
      this.add.text(cx, 95, 'YOU REACHED HEAVEN', { fontFamily: FONT, fontSize: '36px', color: '#bfe8ff' }).setOrigin(0.5);
      if (game.timeLine) this.add.text(cx, 132, game.timeLine(), { fontFamily: FONT, fontSize: '18px', color: '#e9dcff' }).setOrigin(0.5);
      this.add.text(cx, 272, 'Cast one item down into the Inferno for the next climber.',
        { fontFamily: FONT, fontSize: '16px', color: '#e9dcff' }).setOrigin(0.5);
    }
    this.add.text(cx, 175, shop.name.toUpperCase(), { fontFamily: FONT, fontSize: '30px', color: '#f2c14e' }).setOrigin(0.5);
    this.purse = this.add.text(cx + 14, 228, '', { fontFamily: FONT, fontSize: '22px', color: '#bff4ff' }).setOrigin(0, 0.5);
    this.gfx = this.add.graphics();
    this.texts = [];
    const help = this.add.text(cx, LEAVE_Y + 70, '', { fontFamily: FONT, fontSize: '15px', color: '#8a78a8' }).setOrigin(0.5);
    const word = () => {
      help.setText(isTouch()
        ? `Tap an item to ${shop.cast ? 'cast it down' : 'buy it'}, or Leave`
        : `↑ ↓  choose      SPACE or ENTER  ${shop.cast ? 'cast' : 'buy'}      ESC  leave`);
      this.draw?.();
    };
    onTouchChange(this, word);
    this.wordHelp = word;

    // Mouse: click a card to choose and buy it, or Leave.
    shop.items.forEach((_id, i) => {
      this.add.zone(CARD.x + CARD.w / 2, this.cardY(i) + CARD.h / 2, CARD.w, CARD.h)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { this.select(i); this.buy(); });
    });
    this.add.zone(cx, LEAVE_Y, 200, 50).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.leave());

    const K = Phaser.Input.Keyboard.KeyCodes;
    const keys = this.input.keyboard.addKeys({ up: K.UP, down: K.DOWN, space: K.SPACE, esc: K.ESC });
    keys.up.on('down', () => this.move(-1));
    keys.down.on('down', () => this.move(1));
    keys.space.on('down', (_k, e) => { if (!e.repeat) this.activate(); });
    keys.esc.on('down', () => this.leave());
    // Enter works like Space. The game's own controls already claim Enter (slow time) before
    // Phaser sees it, so listen for it directly.
    const onEnter = (e) => {
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) this.activate();
    };
    window.addEventListener('keydown', onEnter, true);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onEnter, true));
    this.wordHelp();
  }

  cardY(i) {
    return CARD.top + i * (CARD.h + CARD.gap);
  }

  /** 'sold' or 'owned' for a card that can't be bought, else null. Sold wins; casting ignores what you wear. */
  state(i) {
    const id = this.shop.items[i];
    if (this.shop.sold.includes(i)) return 'sold';
    if (!this.shop.cast && Object.values(this.game_.gear).some((w) => w?.id === id)) return 'owned';
    return null;
  }

  /** Moves between the cards still for sale and Leave. */
  get stops() {
    return [...this.shop.items.keys()].filter((i) => !this.state(i)).concat(this.shop.items.length);
  }

  move(step) {
    const { stops } = this;
    const at = Math.max(0, stops.indexOf(this.choice));
    this.select(stops[(at + step + stops.length) % stops.length]);
  }

  select(i) {
    if (i !== this.choice) this.confirming = -1;
    this.choice = i;
    this.draw();
  }

  activate() {
    if (this.choice >= this.shop.items.length) this.leave();
    else this.buy();
  }

  buy() {
    const i = this.choice;
    const id = this.shop.items[i];
    if (!id || this.state(i)) return;
    const item = ITEMS[id];
    const game = this.game_;
    if (game.crystals < item.cost) {
      sfx.nope();
      this.cameras.main.shake(120, 0.004);
      return;
    }
    if (this.shop.cast) {
      game.crystals -= item.cost;
      castDown(id);
      sfx.buy();
      this.leave();
      return;
    }
    // Ask first if this would take the place of something already worn.
    if (game.gear[item.slot] && this.confirming !== i) {
      this.confirming = i;
      sfx.step();
      this.draw();
      return;
    }
    game.crystals -= item.cost;
    game.wear(id);
    this.shop.sold.push(i); // stays sold out, even on a later visit
    this.confirming = -1;
    sfx.buy();
    this.select(this.stops.find((s) => s > i)); // the next card down, or Leave
  }

  leave() {
    this.scene.stop();
    this.game_.scene.resume();
    this.then();
  }

  draw() {
    const g = this.gfx.clear();
    const game = this.game_;
    for (const t of this.texts) t.destroy();
    this.texts = [];
    const text = (x, y, str, size, color, extra = {}) => {
      const t = this.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, ...extra });
      this.texts.push(t);
      return t;
    };

    drawCrystal(g, VIEW_W / 2 - 8, 228, 9);
    this.purse.setText(`${game.crystals}`);

    this.shop.items.forEach((id, i) => {
      const y = this.cardY(i);
      const chosen = i === this.choice;
      const state = this.state(i);
      const item = ITEMS[id];
      const afford = !state && game.crystals >= item.cost;
      g.fillStyle(0x140c22, 1).fillRoundedRect(CARD.x, y, CARD.w, CARD.h, 10);
      g.lineStyle(chosen ? 3 : 1, chosen ? COLORS.platform : COLORS.hudLine, 1).strokeRoundedRect(CARD.x, y, CARD.w, CARD.h, 10);
      const icon = addItemSprite(this, id, CARD.x + 52, y + 58, false, afford ? 1 : 0.4);
      if (icon) this.texts.push(icon); // cleared with the texts on the next draw
      else drawItem(g, id, CARD.x + 52, y + 58, 24, afford ? 1 : 0.4);
      text(CARD.x + 100, y + 16, item.name, 24, afford ? '#ffffff' : '#7a6a98');
      text(CARD.x + 100, y + 48, SLOT_NAMES[item.slot], 15, '#b9a6d6');
      for (let c = 0; c < item.cost; c++) drawCrystal(g, CARD.x + CARD.w - 24 - c * 22, y + 26, 7, afford ? 1 : 0.35);
      const worn = game.gear[item.slot];
      const line = this.confirming === i && worn
        ? `This replaces your ${ITEMS[worn.id].name}. ${isTouch() ? 'Tap' : 'Press'} again to buy.`
        : isTouch() ? item.text.replace('Press Enter', 'Tap the hourglass') : item.text;
      text(CARD.x + 100, y + 74, line, 15, this.confirming === i ? '#ff9aa8' : '#e9dcff', { wordWrap: { width: CARD.w - 120 } });
      if (state) {
        // Faded under a stamp: still there to see, but not for sale.
        for (const t of this.texts.slice(-3)) t.setAlpha(0.35); // name, slot and description
        g.fillStyle(COLORS.bg, 0.45).fillRoundedRect(CARD.x, y, CARD.w, CARD.h, 10);
        const color = state === 'owned' ? 0x7fe8ff : 0xff6b81;
        const label = text(VIEW_W / 2, y + CARD.h / 2, state === 'owned' ? 'OWNED' : 'SOLD OUT', 34,
          `#${color.toString(16)}`).setOrigin(0.5);
        g.fillStyle(0x140c22, 1).fillRoundedRect(label.x - label.width / 2 - 16, label.y - label.height / 2 - 4,
          label.width + 32, label.height + 8, 6);
        g.lineStyle(3, color, 0.9).strokeRoundedRect(label.x - label.width / 2 - 16, label.y - label.height / 2 - 4,
          label.width + 32, label.height + 8, 6);
      }
    });

    const leaving = this.choice >= this.shop.items.length;
    g.lineStyle(leaving ? 3 : 1, leaving ? COLORS.platform : COLORS.hudLine, 1).strokeRoundedRect(VIEW_W / 2 - 100, LEAVE_Y - 25, 200, 50, 10);
    text(VIEW_W / 2, LEAVE_Y, this.shop.cast ? 'Cast nothing' : 'Leave', 22, '#ffffff').setOrigin(0.5);
  }
}
