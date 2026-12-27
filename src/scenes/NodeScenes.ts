import Phaser from 'phaser';
import type { Run } from '../core/run';
import { runDraftPool } from '../config/zones';
import { getCardDef } from '../config/registry';
import { SPRITE_IDS, spriteKey } from '../ui/icons';
import { ARTIFACTS, type ArtifactDef } from '../config/artifacts';
import { RNG } from '../core/rng';

const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;
const MONO = { fontFamily: 'monospace' } as const;

function paper(scene: Phaser.Scene, w: number, h: number): void {
  scene.add.rectangle(w / 2, h / 2, w, h, 0xf2e8d5).setDepth(0);
  const b = scene.add.graphics().setDepth(1);
  b.lineStyle(6, 0x4e342e, 1);
  b.strokeRect(14, 14, w - 28, h - 28);
}

function button(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, onClick: () => void): void {
  const c = scene.add.container(x, y).setDepth(3);
  const bg = scene.add.rectangle(0, 0, w, h, 0x4e342e);
  const t = scene.add.text(0, 0, label, { ...MONO, fontSize: '18px', color: '#f6e7c1' }).setOrigin(0.5);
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
    const { width: W, height: H } = this.scale;
    paper(this, W, H);
  }
}

export class ShopScene extends NodeScene {
  constructor() {
    super('Shop');
  }
  override create(): void {
    super.create();
    const { width: W } = this.scale;
    const run = this.run;
    const rng = new RNG((run.seed ^ (run.battlesFought * 131 + ++run.shopVisits * 9771)) >>> 0);

    this.add.text(W / 2, 90, 'CONCESSION STAND', { ...DISPLAY, fontSize: '42px', color: '#4e342e' }).setOrigin(0.5).setDepth(2);
    this.add.text(W / 2, 150, `Keys on hand: ${run.keys}`, { ...MONO, fontSize: '20px', color: '#b3541e' }).setOrigin(0.5).setDepth(2);
    this.add.text(W / 2, 210, 'CARDS ON OFFER', { ...DISPLAY, fontSize: '22px', color: '#6d4c41' }).setOrigin(0.5).setDepth(2);

    // three visible card offers, buy individually
    const pool = runDraftPool();
    const offers: string[] = [];
    while (offers.length < 3 && pool.length) offers.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
    const cw = 180;
    const gap = 30;
    let x = W / 2 - (offers.length * cw + (offers.length - 1) * gap) / 2 + cw / 2;
    for (const cardId of offers) {
      this.offerCard(x, 400, cw, 230, cardId, 60);
      x += cw + gap;
    }

    // two visible artifact offers (not already owned)
    const avail = ARTIFACTS.filter((a) => !run.artifacts.includes(a.id));
    const artOffers: ArtifactDef[] = [];
    while (artOffers.length < 2 && avail.length) artOffers.push(avail.splice(rng.int(0, avail.length - 1), 1)[0]);
    this.add.text(W / 2, 620, 'ARTIFACTS (passive)', { ...DISPLAY, fontSize: '22px', color: '#6d4c41' }).setOrigin(0.5).setDepth(2);
    const aw = 250;
    let ax = W / 2 - (artOffers.length * aw + (artOffers.length - 1) * 40) / 2 + aw / 2;
    for (const a of artOffers) {
      this.offerArtifact(ax, 800, aw, 190, a);
      ax += aw + 40;
    }

    button(this, W / 2, 1060, 420, 52, `REPAIR WALL +25  ·  40 keys`, () => {
      if (run.keys < 40) return;
      run.keys -= 40;
      run.wallHp = Math.min(run.maxWallHp, run.wallHp + 25);
      this.scene.restart();
    });
    button(this, W / 2, 1140, 420, 52, 'LEAVE', () => this.scene.start('Map'));
    if (run.artifacts.length) {
      const owned = run.artifacts.map((id) => ARTIFACTS.find((a) => a.id === id)?.glyph ?? '').join(' ');
      this.add.text(W / 2, 1230, `carried: ${owned}`, { ...MONO, fontSize: '18px', color: '#6d4c41' }).setOrigin(0.5).setDepth(2);
    }
  }

  private offerCard(x: number, y: number, w: number, h: number, cardId: string, cost: number): void {
    const def = getCardDef(cardId)!;
    const isSpell = def.type === 'spell';
    const c = this.add.container(x, y).setDepth(3);
    const frame = this.add.rectangle(0, 0, w, h, 0x5d4037);
    const bg = this.add.rectangle(0, 0, w - 8, h - 8, isSpell ? 0x7e57c2 : 0xfaf3dc);
    const icon = this.add.image(0, -52, spriteKey(cardId)).setScale(1.3);
    const name = this.add
      .text(0, 42, def.name, { ...MONO, fontSize: '15px', color: isSpell ? '#ffffff' : '#4e342e', fontStyle: 'bold', wordWrap: { width: w - 20 } })
      .setOrigin(0.5);
    const price = this.add.text(0, 88, `${cost} keys`, { ...MONO, fontSize: '14px', color: '#b3541e' }).setOrigin(0.5);
    c.add([frame, bg, icon, name, price]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => {
      if (this.run.keys < cost) return;
      this.run.keys -= cost;
      this.run.deck.push(cardId);
      this.scene.restart();
    });
  }

  private offerArtifact(x: number, y: number, w: number, h: number, a: ArtifactDef): void {
    const c = this.add.container(x, y).setDepth(3);
    const frame = this.add.rectangle(0, 0, w, h, 0x4e342e);
    const bg = this.add.rectangle(0, 0, w - 8, h - 8, 0xfaf3dc);
    const glyph = this.add.text(0, -58, a.glyph, { fontSize: '34px' }).setOrigin(0.5);
    const name = this.add.text(0, -14, a.name, { ...MONO, fontSize: '16px', color: '#4e342e', fontStyle: 'bold' }).setOrigin(0.5);
    const desc = this.add
      .text(0, 26, a.desc, { ...MONO, fontSize: '12px', color: '#6d4c41', wordWrap: { width: w - 24 } })
      .setOrigin(0.5);
    const price = this.add.text(0, 70, `${a.cost} keys`, { ...MONO, fontSize: '14px', color: '#b3541e' }).setOrigin(0.5);
    c.add([frame, bg, glyph, name, desc, price]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => {
      if (this.run.keys < a.cost) return;
      this.run.keys -= a.cost;
      this.run.addArtifact(a.id);
      this.scene.restart();
    });
    void glyph;
  }
}

export class RestScene extends NodeScene {
  private thinMode = false;
  private thinGrid!: Phaser.GameObjects.Container;
  constructor() {
    super('Rest');
  }
  override create(): void {
    super.create();
    const { width: W } = this.scale;
    this.thinMode = false;
    this.add.text(W / 2, 120, "KEEPER'S REST", { ...DISPLAY, fontSize: '42px', color: '#4e342e' }).setOrigin(0.5).setDepth(2);
    this.add
      .text(W / 2, 180, 'catch your breath — choose one', { ...MONO, fontSize: '18px', color: '#6d4c41' })
      .setOrigin(0.5)
      .setDepth(2);
    button(this, W / 2, 380, 420, 56, 'REPAIR WALL +25', () => {
      this.run.wallHp = Math.min(this.run.maxWallHp, this.run.wallHp + 25);
      this.scene.start('Map');
    });
    button(this, W / 2, 470, 420, 56, 'THIN THE DECK (remove 1)', () => {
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
      const frame = this.add.rectangle(0, 0, cw, ch, 0x5d4037);
      const bg = this.add.rectangle(0, 0, cw - 6, ch - 6, def.type === 'spell' ? 0x7e57c2 : 0xfaf3dc);
      const icon = this.add.image(0, -26, spriteKey(cardId)).setScale(0.8);
      const name = this.add
        .text(0, 44, def.name.split(' ')[0], { ...MONO, fontSize: '11px', color: def.type === 'spell' ? '#ffffff' : '#4e342e' })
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

export class TreasureScene extends NodeScene {
  constructor() {
    super('Treasure');
  }
  override create(): void {
    super.create();
    const { width: W } = this.scale;
    this.add.text(W / 2, 120, 'SUPPLY CRATE', { ...DISPLAY, fontSize: '42px', color: '#4e342e' }).setOrigin(0.5).setDepth(2);
    this.add.text(W / 2, 180, 'leftover zoo supplies', { ...MONO, fontSize: '18px', color: '#6d4c41' }).setOrigin(0.5).setDepth(2);
    button(this, W / 2, 500, 420, 56, 'OPEN CRATE (gain a card)', () => {
      const pool = runDraftPool();
      this.run.deck.push(pool[Math.floor(Math.random() * pool.length)]);
      this.scene.start('Map');
    });
  }
}