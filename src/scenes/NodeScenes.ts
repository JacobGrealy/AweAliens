import Phaser from 'phaser';
import type { Run } from '../core/run';
import { runDraftPool } from '../config/zones';
import { getCardDef } from '../config/registry';
import { SPRITE_IDS, spriteKey } from '../ui/icons';
import { ARTIFACTS, type ArtifactDef } from '../config/artifacts';
import { RNG } from '../core/rng';

const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;
const MONO = { fontFamily: 'monospace' } as const;
const INK = { stroke: '#1b1b1b', strokeThickness: 8 } as const;

function pulpTitle(scene: Phaser.Scene, x: number, y: number, text: string, color = '#f5f0e1', size = '42px'): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { ...DISPLAY, fontSize: size, color, ...INK }).setOrigin(0.5).setDepth(2);
}

function pulpButton(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, onClick: () => void): void {
  const c = scene.add.container(x, y).setDepth(3);
  const bg = scene.add.rectangle(0, 0, w, h, 0xff8a3d).setStrokeStyle(4, 0x1b1b1b);
  const t = scene.add.text(0, 0, label, { ...MONO, fontSize: '18px', color: '#1b1b1b', fontStyle: 'bold' }).setOrigin(0.5);
  c.add([bg, t]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', onClick);
}

/** Shared base for the between-fight node scenes. */
abstract class NodeScene extends Phaser.Scene {
  run!: Run;
  constructor(key: string) {
    super(key);
  }
  preload(): void {
    for (const id of SPRITE_IDS) {
      if (!this.textures.exists(spriteKey(id))) this.load.image(spriteKey(id), `sprites/${id}.png`);
    }
  }
  create(): void {
    this.run = this.game.registry.get('run') as Run;
  }
}

/** Diegetic: Rascal's outdoor concession stall — awning, shelf of jars, counter. */
function shopBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0x14283c, 1);
  g.fillRect(0, 0, w, h);
  g.fillStyle(0x5d4037, 1);
  g.fillRect(0, 170, w, h - 170);
  g.lineStyle(2, 0x4e342e, 0.7);
  for (let y = 210; y < h; y += 56) g.lineBetween(0, y, w, y);
  for (let x = 0; x < w; x += 60) {
    const col = (x / 60) % 2 ? 0xf5f0e1 : 0xd8433b;
    g.fillStyle(col, 1);
    g.fillRect(x, 0, 60, 100);
    g.fillTriangle(x, 100, x + 60, 100, x + 30, 132);
  }
  g.fillStyle(0xffd700, 0.95);
  for (let x = 30; x < w; x += 70) g.fillCircle(x, 150, 6);
  g.fillStyle(0x6d4c41, 1);
  g.fillRect(0, h - 250, w, 130);
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(0, h - 258, w, 10);
  g.lineStyle(2, 0x4e342e, 0.6);
  for (let x = 40; x < w; x += 80) g.lineBetween(x, h - 248, x, h - 122);
  // Rascal the raccoon peeking over the counter
  g.fillStyle(0x9e9e9e, 1);
  g.fillCircle(96, h - 286, 30);
  g.fillTriangle(74, h - 306, 88, h - 322, 96, h - 300);
  g.fillTriangle(118, h - 306, 104, h - 322, 96, h - 300);
  g.fillStyle(0x212121, 1);
  g.fillRect(76, h - 296, 40, 14);
  g.fillStyle(0xffd700, 1);
  g.fillCircle(86, h - 290, 4);
  g.fillCircle(106, h - 290, 4);
}

/** Diegetic: keeper's break room — plank wall, lantern glow, bench, pegboard. */
function restBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0x3e2723, 1);
  g.fillRect(0, 0, w, h);
  g.lineStyle(2, 0x4e342e, 0.7);
  for (let y = 60; y < h; y += 64) g.lineBetween(0, y, w, y);
  g.fillStyle(0xffd700, 0.16);
  g.fillCircle(w / 2, 150, 110);
  g.lineStyle(3, 0x1b1b1b, 1);
  g.lineBetween(w / 2, 0, w / 2, 110);
  g.fillStyle(0xff8a3d, 1);
  g.fillRect(w / 2 - 16, 110, 32, 44);
  g.fillStyle(0x5d4037, 1);
  g.fillRect(50, 240, 170, 130);
  g.lineStyle(4, 0x9e9e9e, 0.9);
  g.lineBetween(80, 260, 80, 340);
  g.lineBetween(120, 260, 150, 300);
  g.lineBetween(160, 260, 160, 330);
  g.fillStyle(0x6d4c41, 1);
  g.fillRect(w / 2 - 170, h - 200, 340, 34);
  g.fillStyle(0x4e342e, 1);
  g.fillRect(w / 2 - 150, h - 166, 26, 60);
  g.fillRect(w / 2 + 124, h - 166, 26, 60);
  g.fillStyle(0x37474f, 1);
  g.fillRect(w - 190, h - 150, 150, 40);
}

/** Diegetic: a bank of keeper lockers — the three offers sit in open doors. */
function lockerBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0x263238, 1);
  g.fillRect(0, 0, w, h);
  g.lineStyle(2, 0x1b1b1b, 0.6);
  for (let y = 40; y < h; y += 48) g.lineBetween(0, y, w, y);
  const cw = 190;
  const gap = 25;
  const x0 = w / 2 - ((3 * cw + 2 * gap) / 2) + cw / 2;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    g.fillStyle(i === 1 ? 0x455a64 : 0x37474f, 1);
    g.fillRect(x - cw / 2 - 8, 430, cw + 16, 260);
    g.lineStyle(4, 0x1b1b1b, 1);
    g.strokeRect(x - cw / 2 - 8, 430, cw + 16, 260);
    g.lineStyle(3, 0x1b1b1b, 0.8);
    for (let v = 0; v < 3; v++) g.lineBetween(x - 30, 450 + v * 14, x + 30, 450 + v * 14);
    g.fillStyle(0xffd700, 1);
    g.fillRect(x + cw / 2 - 6, 550, 10, 26);
    g.fillStyle(0xf5f0e1, 1);
    g.fillRect(x - 24, 660, 48, 20);
  }
  g.fillStyle(0x5d4037, 1);
  g.fillRect(0, h - 120, w, 120);
}

/** Diegetic: the lost & found storeroom — shelved crates, floor pile, stray hat. */
function lostFoundBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0x37474f, 1);
  g.fillRect(0, 0, w, h);
  g.lineStyle(2, 0x263238, 0.8);
  for (let y = 50; y < h; y += 52) g.lineBetween(0, y, w, y);
  for (const sy of [250, 340]) {
    g.fillStyle(0x4e342e, 1);
    g.fillRect(30, sy, w - 60, 10);
    for (let i = 0; i < 5; i++) {
      const bw = 60 + ((i * 37) % 40);
      g.fillStyle(i % 2 ? 0x8d6e63 : 0x6d4c41, 1);
      g.fillRect(50 + i * ((w - 120) / 5), sy - 40, bw, 40);
    }
  }
  g.lineStyle(3, 0x1b1b1b, 1);
  g.lineBetween(w / 2 - 120, 0, w / 2 - 120, 60);
  g.lineBetween(w / 2 + 120, 0, w / 2 + 120, 60);
  g.fillStyle(0x8d6e63, 1);
  g.fillRect(40, h - 160, 120, 90);
  g.fillRect(90, h - 220, 90, 60);
  g.fillStyle(0x6d4c41, 1);
  g.fillRect(w - 160, h - 150, 120, 80);
  g.fillStyle(0xd8433b, 1);
  g.fillCircle(w - 90, h - 170, 18);
}

interface Offer {
  c: Phaser.GameObjects.Container;
  cost: number;
  kind: 'card' | 'artifact';
  id: string;
  sold: boolean;
}

/** ShopScene — Rascal the raccoon's concession stand, pulp-poster styling. */
export class ShopScene extends NodeScene {
  private offers: Offer[] = [];
  private keysText!: Phaser.GameObjects.Text;
  private carriedText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('Shop');
  }

  override create(): void {
    super.create();
    this.offers = [];
    this.carriedText = null;
    const { width: W, height: H } = this.scale;
    shopBG(this, W, H);
    const run = this.run;
    const rng = new RNG((run.seed ^ (run.battlesFought * 131 + ++run.shopVisits * 9771)) >>> 0);

    pulpTitle(this, W / 2, 180, 'CONCESSION STAND');
    this.add
      .text(W / 2, 235, '🦝 Rascal runs this stand — hot dogs, cold brew, and questionable science', {
        ...MONO,
        fontSize: '15px',
        color: '#9fd8cb',
        wordWrap: { width: W - 60 },
      })
      .setOrigin(0.5)
      .setDepth(2);
    this.keysText = this.add
      .text(W / 2, 285, `KEYS: ${run.keys}`, { ...DISPLAY, fontSize: '24px', color: '#ffd700', ...INK })
      .setOrigin(0.5)
      .setDepth(2);
    pulpTitle(this, W / 2, 340, 'TRAINING MANUALS', '#64ffda', '24px');

    const pool = runDraftPool();
    const offers: string[] = [];
    while (offers.length < 3 && pool.length) offers.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    const cw = 180;
    const gap = 30;
    let x = W / 2 - (offers.length * cw + (offers.length - 1) * gap) / 2 + cw / 2;
    for (const cardId of offers) {
      this.makeOffer(x, 470, cw, 230, 'card', cardId, 60);
      x += cw + gap;
    }

    const avail = ARTIFACTS.filter((a) => !run.artifacts.includes(a.id));
    const artOffers: ArtifactDef[] = [];
    while (artOffers.length < 2 && avail.length) artOffers.push(avail.splice(rng.int(0, avail.length - 1), 1)[0]);
    pulpTitle(this, W / 2, 650, 'STAND SPECIALS', '#64ffda', '24px');
    const aw = 250;
    let ax = W / 2 - (artOffers.length * aw + (artOffers.length - 1) * 40) / 2 + aw / 2;
    for (const a of artOffers) {
      this.makeOffer(ax, 830, aw, 190, 'artifact', a.id, a.cost);
      ax += aw + 40;
    }

    pulpButton(this, W / 2, 1070, 420, 52, 'REPAIR WALL +25 · 40 keys', () => {
      if (run.keys < 40) return;
      run.keys -= 40;
      run.wallHp = Math.min(run.maxWallHp, run.wallHp + 25);
      this.repaint();
    });
    pulpButton(this, W / 2, 1150, 420, 52, 'LEAVE', () => this.scene.start('Map'));
    this.carriedText = this.add
      .text(W / 2, 1240, this.carriedLabel(), { ...MONO, fontSize: '18px', color: '#9fd8cb' })
      .setOrigin(0.5)
      .setDepth(2)
      .setVisible(run.artifacts.length > 0);
  }

  private carriedLabel(): string {
    const owned = this.run.artifacts.map((id) => ARTIFACTS.find((a) => a.id === id)?.glyph ?? '').join(' ');
    return `carried: ${owned}`;
  }

  private makeOffer(x: number, y: number, w: number, h: number, kind: 'card' | 'artifact', id: string, cost: number): void {
    const c = this.add.container(x, y).setDepth(3);
    if (kind === 'card') {
      const def = getCardDef(id)!;
      const isSpell = def.type === 'spell';
      const frame = this.add.rectangle(0, 0, w, h, 0x1b1b1b);
      const bg = this.add.rectangle(0, 0, w - 8, h - 8, isSpell ? 0x7e57c2 : 0xf5f0e1);
      const icon = this.add.image(0, -52, spriteKey(id)).setScale(1.3);
      const name = this.add
        .text(0, 42, def.name, {
          ...MONO,
          fontSize: '15px',
          color: isSpell ? '#ffffff' : '#1b1b1b',
          fontStyle: 'bold',
          wordWrap: { width: w - 20 },
        })
        .setOrigin(0.5);
      const price = this.add.text(0, 88, `${cost} keys`, { ...MONO, fontSize: '14px', color: '#b3541e', fontStyle: 'bold' }).setOrigin(0.5);
      c.add([frame, bg, icon, name, price]);
    } else {
      const a = ARTIFACTS.find((x2) => x2.id === id)!;
      const frame = this.add.rectangle(0, 0, w, h, 0x1b1b1b);
      const bg = this.add.rectangle(0, 0, w - 8, h - 8, 0xf5f0e1);
      const glyph = this.add.text(0, -58, a.glyph, { fontSize: '34px' }).setOrigin(0.5);
      const name = this.add.text(0, -14, a.name, { ...MONO, fontSize: '16px', color: '#1b1b1b', fontStyle: 'bold' }).setOrigin(0.5);
      const desc = this.add.text(0, 26, a.desc, { ...MONO, fontSize: '12px', color: '#5d4037', wordWrap: { width: w - 24 } }).setOrigin(0.5);
      const price = this.add.text(0, 70, `${cost} keys`, { ...MONO, fontSize: '14px', color: '#b3541e', fontStyle: 'bold' }).setOrigin(0.5);
      c.add([frame, bg, glyph, name, desc, price]);
    }
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    const offer: Offer = { c, cost, kind, id, sold: false };
    c.on('pointerdown', () => this.buy(offer));
    this.offers.push(offer);
  }

  private buy(o: Offer): void {
    if (o.sold || this.run.keys < o.cost) return;
    this.run.keys -= o.cost;
    if (o.kind === 'card') this.run.deck.push(o.id);
    else this.run.addArtifact(o.id);
    o.sold = true;
    o.c.setAlpha(0.35);
    o.c.disableInteractive();
    this.repaint();
  }

  private repaint(): void {
    this.keysText.setText(`KEYS: ${this.run.keys}`);
    if (this.carriedText) {
      this.carriedText.setText(this.carriedLabel());
      this.carriedText.setVisible(this.run.artifacts.length > 0);
    }
  }
}

/** RestScene — Keeper's Rest, pulp-poster styling. */
export class RestScene extends NodeScene {
  private thinMode = false;
  private thinGrid!: Phaser.GameObjects.Container;
  constructor() {
    super('Rest');
  }
  override create(): void {
    super.create();
    const { width: W, height: H } = this.scale;
    restBG(this, W, H);
    this.thinMode = false;
    pulpTitle(this, W / 2, 120, "KEEPER'S REST");
    this.add
      .text(W / 2, 180, 'catch your breath — choose one', { ...MONO, fontSize: '18px', color: '#9fd8cb' })
      .setOrigin(0.5)
      .setDepth(2);
    pulpButton(this, W / 2, 380, 420, 56, 'REPAIR WALL +25', () => {
      this.run.wallHp = Math.min(this.run.maxWallHp, this.run.wallHp + 25);
      this.scene.start('Map');
    });
    pulpButton(this, W / 2, 470, 420, 56, 'THIN THE DECK (remove 1)', () => {
      this.thinMode = !this.thinMode;
      this.thinGrid.setVisible(this.thinMode);
    });
    this.buildThinGrid();
  }
  private buildThinGrid(): void {
    const { width: W } = this.scale;
    this.thinGrid = this.add.container(0, 0).setDepth(3).setVisible(false);
    const cw = 110;
    const ch = 130;
    const gap = 14;
    const perRow = 5;
    this.run.deck.forEach((cardId, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const rowCount = Math.min(perRow, this.run.deck.length - row * perRow);
      const total = rowCount * cw + (rowCount - 1) * gap;
      const x = W / 2 - total / 2 + cw / 2 + col * (cw + gap);
      const y = 640 + row * (ch + 16);
      const def = getCardDef(cardId)!;
      const c = this.add.container(x, y);
      const frame = this.add.rectangle(0, 0, cw, ch, 0x1b1b1b);
      const bg = this.add.rectangle(0, 0, cw - 6, ch - 6, def.type === 'spell' ? 0x7e57c2 : 0xf5f0e1);
      const icon = this.add.image(0, -26, spriteKey(cardId)).setScale(0.8);
      const name = this.add
        .text(0, 44, def.name.split(' ')[0], { ...MONO, fontSize: '11px', color: def.type === 'spell' ? '#ffffff' : '#1b1b1b' })
        .setOrigin(0.5);
      c.add([frame, bg, icon, name]);
      c.setSize(cw, ch);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => {
        this.run.pickThin(cardId);
        this.scene.start('Map');
      });
      this.thinGrid.add(c);
    });
  }
}

/** StarterScene — the Keeper's Locker opening pick, pulp-poster styling. */
export class StarterScene extends NodeScene {
  constructor() {
    super('Starter');
  }
  override create(): void {
    super.create();
    const { width: W, height: H } = this.scale;
    lockerBG(this, W, H);
    const run = this.run;
    const rng = new RNG((run.seed ^ 0x5eed5701) >>> 0);
    pulpTitle(this, W / 2, 120, "KEEPER'S LOCKER");
    this.add
      .text(W / 2, 180, 'sign in — grab something that sounds useful', { ...MONO, fontSize: '18px', color: '#9fd8cb' })
      .setOrigin(0.5)
      .setDepth(2);
    const avail = [...ARTIFACTS];
    const picks: ArtifactDef[] = [];
    while (picks.length < 3 && avail.length) picks.push(avail.splice(rng.int(0, avail.length - 1), 1)[0]);
    const cw = 190;
    const gap = 25;
    let x = W / 2 - (picks.length * cw + (picks.length - 1) * gap) / 2 + cw / 2;
    for (const a of picks) {
      const c = this.add.container(x, 560).setDepth(3);
      const frame = this.add.rectangle(0, 0, cw, 240, 0x1b1b1b);
      const bg = this.add.rectangle(0, 0, cw - 8, 232, 0xf5f0e1);
      const glyph = this.add.text(0, -70, a.glyph, { fontSize: '40px' }).setOrigin(0.5);
      const name = this.add.text(0, -10, a.name, { ...MONO, fontSize: '16px', color: '#1b1b1b', fontStyle: 'bold' }).setOrigin(0.5);
      const desc = this.add.text(0, 40, a.desc, { ...MONO, fontSize: '12px', color: '#5d4037', wordWrap: { width: cw - 24 } }).setOrigin(0.5);
      c.add([frame, bg, glyph, name, desc]);
      c.setSize(cw, 240);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => {
        run.addArtifact(a.id);
        run.starterChosen = true;
        this.scene.start('Map');
      });
      x += cw + gap;
    }
  }
}

/** TreasureScene — Lost & Found, pulp-poster styling. */
export class TreasureScene extends NodeScene {
  private opened = false;
  constructor() {
    super('Treasure');
  }
  override create(): void {
    super.create();
    const { width: W, height: H } = this.scale;
    lostFoundBG(this, W, H);
    this.opened = false;
    pulpTitle(this, W / 2, 120, 'LOST & FOUND');
    this.add
      .text(W / 2, 180, 'salvage from the bin — one keepsake inside', { ...MONO, fontSize: '18px', color: '#9fd8cb' })
      .setOrigin(0.5)
      .setDepth(2);
    const result = this.add
      .text(W / 2, 380, '', { ...DISPLAY, fontSize: '26px', color: '#ffd700', ...INK })
      .setOrigin(0.5)
      .setDepth(2);
    pulpButton(this, W / 2, 500, 420, 56, 'OPEN THE BIN', () => {
      if (this.opened) return;
      this.opened = true;
      const unowned = ARTIFACTS.filter((a) => !this.run.artifacts.includes(a.id));
      if (unowned.length) {
        const a = unowned[Math.floor(Math.random() * unowned.length)];
        this.run.addArtifact(a.id);
        result.setText(`YOU FOUND: ${a.glyph} ${a.name}`);
      } else {
        this.run.keys += 50;
        result.setText('ALL OWNED: +50 KEYS');
      }
      this.time.delayedCall(1100, () => this.scene.start('Map'));
    });
  }
}