import Phaser from 'phaser';
import { VIEW_W, VIEW_H, HUD_H, TABLE_H, TABLE_GAP, FIELD, PHYS, COLORS } from '../constants.js';
import { Sim } from '../sim.js';
import { buildRun } from '../run.js';
import { formatTime, getMode, recordAscension, recordTime, reducedEffects } from '../settings.js';
import { Atmosphere, Sparks } from '../effects.js';
import { TableView, PLUNGER_TRAVEL, EXIT_PAD, drawCrystal } from '../tableView.js';
import { drawAngel, drawCurled, drawUncurled } from '../demon.js';
import { drawHorde, hordeSprites } from '../horde.js';
import { addSprite, artFor, faceLeft } from '../art.js';
import { addHeadItems, character, dressSprite, placeHeadItem } from '../characters.js';
import { playMusic, sfx, toggleMute, unlockAudio } from '../sfx.js';
import { addBloom, addKeysButton, FONT, GOTHIC, gothicReady, onSpaceTap } from '../ui.js';
import { Controls } from '../controls.js';
import { TouchPad } from '../touchPad.js';
import { isTouch, onTouchChange } from '../touch.js';
import { ITEMS, addItemSprite, castShop, drawItem, stockShops, takeBequest } from '../items.js';

const LIVES = 3;
const STAND = 26; // height of the standing demon's middle above its feet
const CRAWL_X = 450; // the gap between the horde and the launch lane
const STACK = TABLE_H + TABLE_GAP; // distance from one table to the next
const GONE = { x: 0, y: 5000, pose: 'curled', dir: 1 };
const SLOW_TIME = 3; // seconds of slowed time from an hourglass item
const SLOW_RATE = 0.35; // how fast the game runs meanwhile
const SQUASH_TIME = 0.12; // seconds the ball stays flattened after an impact

/** World position of table i: each sits above the last. */
const offsetOf = (i) => -i * STACK;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    // A new climb every time: the generated tables change from run to run.
    this.tables = buildRun(undefined, getMode());
    this.views = this.tables.map((table, i) => new TableView(this, new Sim(table, { weight: character().weight }), offsetOf(i)));
    this.current = 0;
    // Where each zone's music starts: the Inferno's up to Mortal Realm, then Mortal Realm's up to the Firmament.
    this.mortalRealm = this.tables.findIndex((t) => t.name === 'Mortal Realm');
    this.firmament = this.tables.findIndex((t) => t.name === 'The Firmament');
    this.highest = 0;
    this.charge = 0;
    this.charging = false;
    this.spin = 0;
    this.actor = null; // the demon during automatic scenes, in the current table's coordinates
    this.trail = [];
    this.lives = LIVES;
    this.isOver = false;
    this.surge = 0; // how worked up the horde is, 0 to 1
    this.crystals = 0;
    this.gear = { head: null, legs: null }; // worn items: { id, charged }
    this.shops = stockShops();
    this.slowLeft = 0;
    this.hitStop = 0; // seconds the action freezes for on a big hit
    this.mode = getMode(); // the difficulty this climb was started on
    this.elapsed = 0; // seconds of play so far: pauses and shops don't count
    this.timing = true;
    this.reduced = reducedEffects();
    this.squash = null; // the ball flattening after an impact
    this.lastV = { x: 0, y: 0 };

    this.cameras.main.setScroll(0, -HUD_H);
    addBloom(this);
    this.tables.slice(1).forEach((to, i) => this.drawPipe(this.tables[i], to, offsetOf(i)));
    this.demonGfx = this.add.graphics();
    this.atmosphere = new Atmosphere(this);
    this.sparks = new Sparks(this);
    // The picked climber's sprites where the art list has them, one per pose, shown one at a time.
    this.demonSprites = {};
    const keys = character().keys;
    const ballKey = artFor(keys.ball);
    // After-images trailing a fast ball: flat silhouettes, fading.
    this.ghosts = ballKey && !this.reduced ? Array.from({ length: 5 }, () =>
      addSprite(this, ballKey).setVisible(false).setTintMode(Phaser.TintModes.FILL)) : [];
    this.history = [];
    // What the climber wears on its head: spare horns behind the head, so made first; halos brought in front.
    this.headItems = addHeadItems(this, false);
    for (const pose of ['ball', 'leap', 'walk', 'stand']) {
      const key = artFor(keys[pose]);
      if (key) this.demonSprites[pose] = addSprite(this, key).setVisible(false);
    }
    // The ball sits in a box that is turned and scaled to squash and stretch it, while the
    // sprite inside keeps rolling.
    if (this.demonSprites.ball) {
      this.ballItems = addHeadItems(this, false);
      const { spareHorns, ...halos } = this.ballItems;
      this.ballBox = this.add.container(0, 0, [spareHorns, this.demonSprites.ball, ...Object.values(halos)].filter(Boolean)).setVisible(false);
    }
    if (artFor(keys.angel)) this.demonSprites.angel = addSprite(this, keys.angel).setVisible(false);
    for (const halo of [this.headItems.gildedHalo, this.headItems.crackedHalo]) if (halo) this.children.bringToTop(halo);
    // A spent ball is drained of colour: grey with a cold blue cast, like the code drawing's demonSpent.
    if (this.demonSprites.ball) {
      this.spentFilter = this.demonSprites.ball.enableFilters().filters.internal.addColorMatrix();
      // Tint first, then multiply in the greyscale: the matrices compose as tint x grey, so grey is applied first.
      this.spentFilter.colorMatrix.multiply([1.5, 0, 0, 0, 0, 0, 1.65, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1, 0]).grayscale(1, true);
      this.spentFilter.active = false;
    }
    this.hordeGfx = this.add.graphics();
    this.hordeSprites = hordeSprites(this);
    this.createHud();
    this.setupInput();
    this.enter(0, (sim) => sim.arrive());
    // Something the last climber to reach Heaven cast down for you.
    const gift = takeBequest();
    if (gift) {
      this.wear(gift);
      this.say(`Cast down to you: ${ITEMS[gift].name}`, '#f2c14e');
    }
  }

  get view() {
    return this.views[this.current];
  }

  get sim() {
    return this.view.sim;
  }

  get table() {
    return this.view.table;
  }

  // ---------------------------------------------------------------- setup

  /** The way up between two tables, from one's exit shaft to where the next one lets you in. */
  pipePath(from, to) {
    return [
      { x: from.platform.shaftX, y: -20 },
      { x: from.platform.shaftX, y: -55 },
      { x: to.entry.x, y: -TABLE_GAP + 65 },
      { x: to.entry.x, y: -TABLE_GAP + 10 },
    ];
  }

  drawPipe(from, to, offsetY) {
    const path = this.pipePath(from, to);
    const g = this.add.graphics({ y: offsetY });
    for (const [w, c] of [[50, from.theme.wallDim], [44, from.theme.wall], [39, COLORS.bg]]) {
      g.lineStyle(w, c, 1).fillStyle(c, 1);
      for (let i = 1; i < path.length; i++) {
        g.lineBetween(path[i - 1].x, path[i - 1].y, path[i].x, path[i].y);
        if (i < path.length - 1) g.fillCircle(path[i].x, path[i].y, w / 2);
      }
    }
  }

  createHud() {
    const bar = this.add.graphics().setScrollFactor(0).setDepth(10);
    bar.fillStyle(0x07040d, 1).fillRect(0, 0, VIEW_W, HUD_H);
    bar.lineStyle(2, COLORS.hudLine, 1).lineBetween(0, HUD_H - 1, VIEW_W, HUD_H - 1);
    const text = (x, y, str, size, color) => this.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color })
      .setScrollFactor(0).setDepth(11);
    this.hudTable = text(16, 8, '', 28, '#ffffff').setFontFamily(GOTHIC).setFontStyle('600');
    gothicReady().then(() => this.hudTable.setFontFamily(GOTHIC)); // redraw once the font is in
    addKeysButton(this, VIEW_W / 2, 40, { fixed: true });
    this.hudLives = this.add.graphics().setScrollFactor(0).setDepth(11);
    // Lives are the climber's own curled-up head where there's a sprite for it.
    const head = artFor(character().keys.ball) ?? artFor('demon-ball');
    this.lifeSprites = head && Array.from({ length: LIVES }, (_, i) =>
      addSprite(this, head, VIEW_W - 28 - (LIVES - 1 - i) * 34, 29).setScrollFactor(0).setDepth(11));
    this.hudItems = this.add.graphics().setScrollFactor(0).setDepth(11);
    this.hudItemSprites = {}; // worn items with art, by slot
    this.hudCrystals = text(38, 50, '', 18, '#bff4ff');
    this.slowTint = this.add.rectangle(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H, 0x3a7aa8, 0.14)
      .setScrollFactor(0).setDepth(9).setVisible(false);
    // Seconds of slowed time left, big and faint in the middle of the table.
    this.slowCount = this.add.text(VIEW_W / 2, HUD_H + (VIEW_H - HUD_H) / 2, '', { fontFamily: FONT, fontSize: '120px', color: '#bff4ff' })
      .setOrigin(0.5).setScrollFactor(0).setDepth(12).setAlpha(0.35).setVisible(false);
  }

  /** A line of news that rises and fades near the top of the table. */
  say(str, color = '#e9dcff') {
    const t = this.add.text(VIEW_W / 2, HUD_H + 60, str, { fontFamily: FONT, fontSize: '22px', color })
      .setOrigin(0.5).setScrollFactor(0).setDepth(12);
    this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, delay: 900, duration: 700, onComplete: () => t.destroy() });
  }

  updateHud() {
    this.hudTable.setText(this.table.name.toUpperCase()).setColor(this.table.theme.title);
    this.hudLives.clear();
    for (let i = 0; i < LIVES; i++) {
      const left = i < this.lives;
      // A lost life is a dark husk of a head.
      if (this.lifeSprites) this.lifeSprites[i].setTint(left ? 0xffffff : 0x5a4a66).setAlpha(left ? 1 : 0.7);
      else drawCurled(this.hudLives, VIEW_W - 28 - (LIVES - 1 - i) * 34, 29, 11, left ? COLORS.demon : COLORS.lifeLost, 0);
    }
    // Soul crystals on the left, worn items on the right, dim once spent.
    const g = this.hudItems.clear();
    drawCrystal(g, 24, 61, 7);
    this.hudCrystals.setText(`${this.crystals}`);
    ['head', 'legs'].forEach((slot, i) => {
      const worn = this.gear[slot];
      const x = VIEW_W - 62 + i * 34;
      g.lineStyle(1, COLORS.hudLine, 1).strokeRoundedRect(x - 14, 50, 28, 24, 4);
      // The worn item's sprite, swapped when the item changes; drawn in code if it has no art.
      let sprite = this.hudItemSprites[slot];
      if (sprite && sprite.itemId !== worn?.id) { sprite.destroy(); sprite = null; }
      if (!sprite && worn) {
        sprite = addItemSprite(this, worn.id, x, 62, true);
        if (sprite) { sprite.itemId = worn.id; sprite.setScrollFactor(0).setDepth(11); }
      }
      this.hudItemSprites[slot] = sprite;
      if (sprite) sprite.setAlpha(worn.charged ? 1 : 0.3);
      else if (worn) drawItem(g, worn.id, x, 62, 9, worn.charged ? 1 : 0.3);
    });
  }

  setupInput() {
    const K = Phaser.Input.Keyboard.KeyCodes;
    // addKeys also stops the browser acting on these (Space scrolls, / opens Firefox's search).
    this.keys = this.input.keyboard.addKeys({ space: K.SPACE, mute: K.M });
    this.input.keyboard.on('keydown', unlockAudio);
    this.keys.mute.on('down', toggleMute);

    // A flipper, jump or slow-time press, from a key or a finger.
    const act = (action) => {
      unlockAudio();
      if (!this.scene.isActive()) return; // paused
      if (action === 'jumpLeft') this.sim.jump(-1);
      else if (action === 'jumpRight') this.sim.jump(1);
      else if (action === 'slow') this.slowTime();
      else sfx.flipper();
    };
    // Flippers and jumps go by key position, so they work on any keyboard layout.
    this.controls = new Controls({ onPress: act, onLostFocus: () => this.pause() });
    // And by touch, on phones and tablets (see touchPad.js).
    this.pad = new TouchPad(this, {
      onPress: act,
      onPause: () => this.pause(),
      onMute: toggleMute,
      ready: () => this.sim.readyToLaunch && !this.isOver,
      canSlow: () => !!this.wearing('slow')?.charged && this.slowLeft <= 0 && !this.isOver,
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.controls.destroy());

    this.input.keyboard.on('keydown-P', (event) => {
      if (!event.repeat) this.pause();
    });
    // Keys let go while paused would otherwise still count as held.
    const letGo = () => {
      this.input.keyboard.resetKeys();
      this.controls.releaseAll();
      this.pad.releaseAll();
    };
    this.events.on(Phaser.Scenes.Events.RESUME, letGo);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.RESUME, letGo));

    if (import.meta.env.DEV) {
      // Testing only: R restarts the ball on this table, 1 to 7 jump to a table.
      const goTo = (i) => {
        if (!this.sim.active) return;
        this.enter(i, (sim) => sim.arrive());
        this.cameras.main.setScroll(0, offsetOf(i) - HUD_H);
      };
      this.input.keyboard.on('keydown-R', () => goTo(this.current));
      ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN'].forEach((key, i) => {
        this.input.keyboard.on(`keydown-${key}`, () => goTo(Math.min(i, this.tables.length - 1)));
      });
    }
  }

  pause() {
    if (this.isOver || !this.scene.isActive()) return;
    this.scene.launch('Pause');
    this.scene.pause();
  }

  // ---------------------------------------------------------------- update

  update(_t, deltaMs) {
    playMusic(this.current < this.mortalRealm ? 'inferno' : this.current < this.firmament ? 'mortal' : 'firmament');
    const real = Math.min(deltaMs, 50) / 1000;
    if (this.timing) this.elapsed += real; // real time, so slowing time doesn't slow the clock
    // Hit-stop: everything holds still for a moment on a big hit.
    const frozen = this.hitStop > 0;
    this.hitStop = Math.max(0, this.hitStop - real);
    this.slowLeft = Math.max(0, this.slowLeft - real);
    this.slowTint.setVisible(this.slowLeft > 0);
    this.slowCount.setVisible(this.slowLeft > 0).setText(`${Math.ceil(this.slowLeft)}`);
    // Each second starts big and shrinks back.
    this.slowCount.setScale(1 + 0.25 * (this.slowLeft % 1));
    const dt = frozen ? 0 : this.slowLeft > 0 ? real * SLOW_RATE : real;
    const now = this.time.now / 1000;
    this.atmosphere.update(now);
    const k = this.keys;
    const { sim } = this;
    sim.left = this.controls.isDown('left') || this.pad.isDown('left');
    sim.right = this.controls.isDown('right') || this.pad.isDown('right');
    this.pad.draw(real, now);

    const pull = sim.readyToLaunch ? this.pad.pull : null;
    if (pull !== null) {
      // A finger pulling the launch lane down sets the charge directly, like a real plunger.
      this.charging = true;
      this.charge = pull;
    } else if (k.space.isDown && sim.readyToLaunch) {
      this.charging = true;
      this.charge = Math.min(1, this.charge + dt * PHYS.chargeRate);
    } else if (this.charging) {
      sim.launch(this.charge);
      this.charging = false;
      this.charge = 0;
    }

    const { view } = this;
    for (const v of this.views) {
      const events = v.sim.update(dt);
      if (v === view) for (const e of events) this.handle(e);
    }
    for (const v of this.views) v.render(dt, now, v === this.view ? this.charge : 0);
    this.drawDemon(dt, now);
    this.hordeGfx.clear();
    drawHorde(this.hordeGfx, now, { surge: this.surge, prey: this.surge > 0 ? this.actor : null, sprites: this.hordeSprites });
  }

  handle({ type, value }) {
    // Draining into the horde has its own recorded sound; other drains drop you a table.
    if (type === 'drain') (this.current === 0 && !this.wearing('shield')?.charged ? sfx.horde : sfx.drain)();
    else sfx[type]?.(value);
    this.view.hit(type, value);
    this.impact(type, value);
    if (type === 'landed') this.ascend();
    if (type === 'saved') this.trail = []; // popped back up the entry drain
    if (type === 'crystal') {
      this.crystals += 1;
      this.say('+1 soul crystal', '#bff4ff');
      this.updateHud();
    }
    if (type === 'drain') {
      if (this.useShield()) return;
      if (this.current === 0) this.caught();
      else this.fall();
    }
    if (type === 'escaped') this.sim.arrive(); // should never happen; don't strand the player
  }

  /** Sparks and a moment's freeze on bumpers, slingshots and good flipper hits. Only the horde shakes the screen. */
  impact(type, value) {
    const b = this.sim.ball;
    const speed = Math.hypot(b.vx, b.vy);
    const kinds = {
      bumper: { stop: 0.06, strength: 0.6 + speed / 4000 },
      sling: { stop: 0.035, strength: 0.4 + speed / 5000 },
      flipperHit: { stop: value > 900 ? 0.04 : 0, strength: Math.min(1, value / 1500) },
      target: { stop: 0.03, strength: 0.4 },
    };
    const k = kinds[type];
    if (!k) return;
    this.sparks.burst(b.x, b.y + this.view.offsetY, k.strength);
    if (this.reduced) return;
    this.hitStop = Math.max(this.hitStop, k.stop);
  }

  // ---------------------------------------------------------------- moving between tables

  /** Make table i the one in play. `place` puts the ball on it. */
  enter(i, place) {
    for (const { sim } of this.views) {
      sim.active = false;
      sim.left = sim.right = false;
    }
    this.current = i;
    this.highest = Math.max(this.highest, i);
    this.actor = null;
    this.trail = [];
    this.charge = 0;
    this.charging = false;
    // Every table you enter, even after a fall, recharges the items that recharge.
    for (const worn of Object.values(this.gear)) if (worn && ITEMS[worn.id].recharges) worn.charged = true;
    this.applyGear();
    place(this.sim);
    this.lastV = { x: this.sim.ball.vx, y: this.sim.ball.vy };
    this.squash = null;
    this.hideGhosts();
    // Hot and hazy below Mortal Realm, cooling there, still air above.
    const art = this.table.art;
    this.atmosphere.setHeat(art === 'mortal-realm' ? 0.5 : ['inferno', 'lower', 'lower-top'].includes(art) ? 1 : 0);
    this.updateHud();
  }

  // ---------------------------------------------------------------- worn items

  wearing(power) {
    return Object.values(this.gear).find((w) => w && ITEMS[w.id].power === power);
  }

  /** Put on an item, replacing whatever was in its slot. */
  wear(id) {
    this.gear[ITEMS[id].slot] = { id, charged: true };
    this.applyGear();
    this.updateHud();
  }

  applyGear() {
    const jumps = this.wearing('doubleJump') ? 2 : 1;
    for (const { sim } of this.views) sim.maxJumps = jumps;
  }

  /** Used up: one-shot items are gone, recharging ones wait for the next table. */
  spend(worn) {
    const slot = ITEMS[worn.id].slot;
    if (ITEMS[worn.id].recharges) worn.charged = false;
    else this.gear[slot] = null;
    this.updateHud();
  }

  /** A halo catches a drain: pop back up where you came into this table. */
  useShield() {
    const halo = this.wearing('shield');
    if (!halo?.charged) return false;
    this.spend(halo);
    sfx.shield();
    this.say(ITEMS[halo.id].recharges ? 'The halo saves you' : 'The halo shatters', '#f2c14e');
    this.trail = [];
    this.sim.arrive({ save: false });
    return true;
  }

  slowTime() {
    const glass = this.wearing('slow');
    if (!glass?.charged || this.slowLeft > 0 || !this.sim.active) return;
    this.spend(glass);
    this.slowLeft = SLOW_TIME;
    sfx.slow();
  }

  slideCameraTo(i, duration, delay = 0) {
    this.tweens.add({ targets: this.cameras.main, scrollY: offsetOf(i) - HUD_H, duration, delay, ease: 'Sine.easeInOut' });
  }

  /** Uncurl on the platform, walk into the shaft, curl up and fire through the pipe. */
  ascend() {
    const p = this.table.platform;
    const floor = p.y - p.r;
    const next = this.current + 1;
    if (next >= this.tables.length) {
      this.redeem();
      return;
    }
    const a = this.actor = { x: this.sim.ball.x, y: floor - PHYS.ballR, pose: 'curled', dir: p.dir };
    const ride = this.pipePath(this.table, this.tables[next]);
    // The shaft's launcher: curl up on its head, squeeze it down, and get fired up the pipe.
    const view = this.view;
    const pad = view.exitPlunger ? EXIT_PAD : 0;
    this.tweens.chain({
      targets: a,
      tweens: [
        { y: floor - STAND, duration: 120, delay: 250, onStart: () => { a.pose = 'walk'; } },
        { x: p.shaftX, duration: 800, delay: 150 },
        { y: floor - PHYS.ballR - pad, duration: 120, onComplete: () => { a.pose = 'curled'; } },
        {
          y: floor - PHYS.ballR,
          duration: pad ? 250 : 1,
          delay: pad ? 100 : 249,
          ease: 'Sine.easeIn',
          onStart: () => { if (pad) this.tweens.add({ targets: view, exitPress: 1, duration: 250, ease: 'Sine.easeIn' }); },
        },
        {
          ...ride[0],
          duration: 260,
          ease: 'Quad.easeIn',
          onStart: () => {
            sfx.launch(1);
            this.slideCameraTo(next, 750, 120);
            if (pad) {
              this.tweens.chain({
                targets: view,
                tweens: [{ exitPress: -2.2, duration: 70, ease: 'Quad.easeOut' }, { exitPress: 0, duration: 700, ease: 'Elastic.easeOut' }],
              });
            }
          },
        },
        ...ride.slice(1).map((point, i) => ({ ...point, duration: i === 1 ? 380 : 70 })),
      ],
      onComplete: () => this.visitShop(() => this.enter(next, (sim) => sim.arrive())),
    });
  }

  /**
   * On the way up out of the Inferno or Mortal Realm, stop at the shop. Falling skips it,
   * and so does arriving with no crystals or with nothing left you aren't already wearing.
   */
  visitShop(then) {
    const shop = this.shops.find((s) => s.after === this.table.name);
    const wearing = Object.values(this.gear).filter(Boolean).map((w) => w.id);
    const forSale = shop?.items.some((id, i) => !shop.sold?.includes(i) && !wearing.includes(id));
    if (!forSale || this.crystals === 0) {
      then();
      return;
    }
    this.scene.launch('Shop', { shop, game: this, then });
    this.scene.pause();
  }

  /** Through the gate: stand up, burst into light, and float off the top as an angel. */
  redeem() {
    // The clock stops at the gate.
    this.timing = false;
    this.newBest = recordTime(this.mode, character().id, this.elapsed);
    recordAscension();
    const p = this.table.platform;
    const floor = p.y - p.r;
    const a = this.actor = { x: this.sim.ball.x, y: floor - PHYS.ballR, pose: 'curled', dir: 1, glow: 0 };
    this.tweens.chain({
      targets: a,
      tweens: [
        { x: (p.ax + p.bx) / 2, y: floor - STAND, duration: 300, delay: 250, onStart: () => { a.pose = 'stand'; } },
        { glow: 1, duration: 500, ease: 'Quad.easeIn', onStart: () => sfx.ascend() },
        { glow: 0, duration: 700, onStart: () => { a.pose = 'angel'; } },
        { y: -HUD_H - 80, duration: 2600, ease: 'Sine.easeIn' },
      ],
      onComplete: () => this.afterHeaven(),
    });
  }

  /**
   * With crystals left, one last shop: cast an item down for the next climber. Either way the
   * run ends on the title screen.
   */
  afterHeaven() {
    const toTitle = () => this.scene.start('Title');
    if (this.crystals > 0) {
      this.isOver = true;
      this.actor = GONE;
      this.scene.launch('Shop', { shop: castShop(), game: this, then: toTitle });
      this.scene.pause();
    } else {
      this.finish('YOU REACHED HEAVEN', `${this.timeLine()}\nThe horde will have to wait.`, '#bfe8ff', 'continue', toTitle);
    }
  }

  /** The finished climb's time, and whether it beat this climber's best for its difficulty. */
  timeLine() {
    return `${this.mode === 'hard' ? 'Hard' : 'Easy'} in ${formatTime(this.elapsed)}${this.newBest ? ', a new best!' : ''}`;
  }

  /** Drained from a higher table: drop through the ceiling of the one below. */
  fall() {
    const below = this.current - 1;
    const [left, right] = this.tables[below].hatch;
    const x = Phaser.Math.Clamp(this.sim.ball.x, left + 15, right - 15);
    const a = this.actor = { x: this.sim.ball.x, y: this.sim.ball.y, pose: 'curled', dir: 1 };
    this.slideCameraTo(below, 600);
    this.tweens.add({
      targets: a,
      x,
      y: STACK + FIELD.top + 18,
      duration: 600,
      ease: 'Sine.easeIn',
      onComplete: () => this.enter(below, (sim) => sim.fallIn(x)),
    });
  }

  // ---------------------------------------------------------------- the horde

  /** The horde hoists the demon up on its arms, then drags it under. */
  caught() {
    // Spare horns are taken instead of a life. Either way the horde eats your crystals.
    const horns = this.wearing('life');
    if (horns) this.spend(horns);
    else this.lives -= 1;
    if (this.crystals > 0) this.say(`The horde eats ${this.crystals} soul crystal${this.crystals > 1 ? 's' : ''}`, '#ff6b81');
    else if (horns) this.say('The horde takes your spare horns', '#ff6b81');
    this.crystals = 0;
    const a = this.actor = { x: Phaser.Math.Clamp(this.sim.ball.x, 45, 420), y: FIELD.hordeY + 5, pose: 'leap', dir: 1 };
    this.tweens.add({ targets: this, surge: 1, duration: 160, ease: 'Quad.easeOut' });
    if (!this.reduced) this.cameras.main.shake(260, 0.006);
    this.tweens.chain({
      targets: a,
      tweens: [
        { y: FIELD.hordeY - 48, duration: 220, ease: 'Quad.easeOut' },
        { x: a.x + 5, duration: 45, yoyo: true, repeat: 4, onComplete: () => this.updateHud() },
        { y: 1010, duration: 320, ease: 'Quad.easeIn' },
      ],
      onComplete: () => {
        this.tweens.add({ targets: this, surge: 0, duration: 300 });
        if (this.lives > 0) this.crawlOut();
        else this.gameOver();
      },
    });
  }

  /** Struggle along under the horde, climb out of the gap and get into the launcher. */
  crawlOut() {
    const a = this.actor = { x: this.actor.x, y: 1010, pose: 'walk', dir: 1 };
    this.tweens.chain({
      targets: a,
      tweens: [
        { x: CRAWL_X, duration: 500 },
        { y: 930, duration: 350, ease: 'Back.easeOut' },
        { x: FIELD.laneX, duration: 250, delay: 100 },
        { y: FIELD.laneStartY, duration: 200, onComplete: () => { a.pose = 'curled'; } },
      ],
      onComplete: () => this.enter(0, (sim) => sim.arrive()),
    });
  }

  gameOver() {
    sfx.gameOver();
    const line = this.highest === 0 ? 'You never left the Inferno.' : `You climbed as high as ${this.tables[this.highest].name}.`;
    this.finish('THE HORDE KEEPS YOU', line, '#ff6b81');
  }

  /** End of the run, won or lost. */
  finish(title, line, color, again = 'try again', next = () => this.scene.restart()) {
    this.isOver = true;
    this.actor = GONE;
    const cx = VIEW_W / 2;
    const text = (y, str, size, c) => this.add.text(cx, y, str, { fontFamily: FONT, fontSize: `${size}px`, color: c, align: 'center' }).setOrigin(0.5);
    const overlay = this.add.container(0, 0, [
      this.add.rectangle(cx, VIEW_H / 2, VIEW_W, VIEW_H, COLORS.bg, 0.82),
      text(430, title, 36, color),
      text(490, line, 22, '#e9dcff'),
      text(590, '', 24, '#ffffff'),
    ]).setScrollFactor(0, 0, true).setDepth(20).setAlpha(0);
    const prompt = overlay.list[3];
    const word = () => prompt.setText(`${isTouch() ? 'Tap' : 'Press Space'} to ${again}`);
    word();
    onTouchChange(this, word);
    this.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: 500,
      onComplete: () => onSpaceTap(this, next),
    });
  }

  // ---------------------------------------------------------------- the demon

  /**
   * Shows the demon's sprite for `pose` at (x, y) in the current table and hides the rest.
   * Returns false when there's no sprite for that pose, so the code drawing is used instead.
   */
  showDemon(pose, x, y, { dir = 1, rotation = 0, spent = false, shape = null } = {}) {
    const sprites = this.demonSprites;
    for (const s of Object.values(sprites)) s.setVisible(false);
    this.ballBox?.setVisible(false);
    const sprite = sprites[pose];
    const head = this.gear.head?.id;
    if (!sprite) {
      placeHeadItem(this.headItems, null, null);
      return false;
    }
    if (pose === 'ball') {
      // Squash and stretch: the box turns to the axis and scales; the sprite inside rolls.
      const { axis = 0, sx = 1, sy = 1 } = shape ?? {};
      this.ballBox.setVisible(true).setPosition(x, y + this.view.offsetY).setRotation(axis).setScale(sx, sy);
      sprite.setVisible(true).setPosition(0, 0).setRotation(rotation - axis);
      this.spentFilter.active = spent;
      placeHeadItem(this.headItems, null, null);
      placeHeadItem(this.ballItems, head, sprite);
      return true;
    }
    // The outfit in the colour of the legs item worn.
    dressSprite(sprite, sprite.texture.key.split('~')[0], this.gear.legs?.id);
    sprite.setVisible(true).setPosition(x, y + this.view.offsetY).setRotation(rotation);
    faceLeft(sprite, dir < 0);
    placeHeadItem(this.headItems, head, sprite);
    return true;
  }

  /**
   * How the ball is squashed or stretched this frame: stretched along its path when fast,
   * flattened against whatever it just hit (a sudden change of velocity) for a moment after.
   */
  ballShape(b, dt) {
    const dvx = b.vx - this.lastV.x;
    const dvy = b.vy - this.lastV.y;
    const dv = Math.hypot(dvx, dvy);
    if (dt > 0) {
      if (dv > 450) this.squash = { t: SQUASH_TIME, amount: Math.min(0.3, dv / 4500), axis: Math.atan2(dvy, dvx) };
      this.lastV = { x: b.vx, y: b.vy };
    }
    if (this.squash && this.squash.t > 0) {
      const k = this.squash.t / SQUASH_TIME;
      this.squash.t -= dt;
      return { axis: this.squash.axis, sx: 1 - this.squash.amount * k, sy: 1 + this.squash.amount * 0.7 * k };
    }
    const speed = Math.hypot(b.vx, b.vy);
    const sx = 1 + Math.min(0.22, speed / 7000);
    return { axis: Math.atan2(b.vy, b.vx), sx, sy: 1 / sx };
  }

  /** Fading silhouettes along the ball's recent path, when it's moving fast. */
  drawGhosts(b, y, spent) {
    this.history.push({ x: b.x, y: y + this.view.offsetY, r: this.spin });
    if (this.history.length > 12) this.history.shift();
    const speed = Math.hypot(b.vx, b.vy);
    const fade = Phaser.Math.Clamp((speed - 250) / 900, 0, 1);
    this.ghosts.forEach((ghost, i) => {
      const at = this.history[this.history.length - 2 - i];
      if (!at || !fade) return ghost.setVisible(false);
      ghost.setVisible(true).setPosition(at.x, at.y).setRotation(at.r)
        .setTint(spent ? 0x8a9ac0 : 0xd02a40).setAlpha(0.32 * fade * (1 - i / this.ghosts.length));
    });
  }

  hideGhosts() {
    this.history = [];
    for (const ghost of this.ghosts) ghost.setVisible(false);
  }

  drawDemon(dt, now) {
    const g = this.demonGfx;
    g.clear();
    g.y = this.view.offsetY;
    if (this.actor) {
      this.hideGhosts();
      const { x, y, pose, dir, glow } = this.actor;
      const sprite = { curled: 'ball', angel: 'angel', stand: 'stand', leap: 'leap' }[pose] ?? 'walk';
      if (!this.showDemon(sprite, x, y, { dir })) {
        if (pose === 'curled') drawCurled(g, x, y, PHYS.ballR, COLORS.demon, 0);
        else if (pose === 'angel') drawAngel(g, x, y, dir, now);
        else drawUncurled(g, x, y, COLORS.demon, dir, pose, pose === 'stand' ? 0 : now * 16);
      }
      if (glow) g.fillStyle(0xffffff, glow * 0.9).fillCircle(x, y - 6, 14 + glow * 40);
      return;
    }
    const { sim } = this;
    if (!sim.active) {
      this.showDemon(null);
      this.hideGhosts();
      return;
    }
    const b = sim.ball;
    const y = this.charging ? b.y + this.charge * PLUNGER_TRAVEL : b.y;
    // Crimson means the jump is ready; grey means it's spent until a flipper or bumper is hit.
    const color = b.canJump || sim.inLane ? COLORS.demon : COLORS.demonSpent;

    const spent = color !== COLORS.demon;
    if (!this.ballBox) {
      // The code drawing's trail of fading circles.
      this.trail.push({ x: b.x, y });
      if (this.trail.length > 10) this.trail.shift();
      this.trail.forEach((t, i) => g.fillStyle(color, 0.03 * i).fillCircle(t.x, t.y, PHYS.ballR * (i / 10)));
    }

    this.spin += (b.vx / PHYS.ballR) * dt * 0.5;
    const shape = this.ballShape(b, dt);
    if (b.uncurl > 0) {
      this.hideGhosts();
      if (!this.showDemon('leap', b.x, y, { dir: b.jumpDir })) drawUncurled(g, b.x, y, COLORS.demon, b.jumpDir, 'leap');
    } else if (this.showDemon('ball', b.x, y, { rotation: this.spin, spent, shape: sim.inLane ? null : shape })) {
      if (dt > 0) this.drawGhosts(b, y, spent);
    } else {
      drawCurled(g, b.x, y, PHYS.ballR, color, this.spin);
    }
  }
}

