import Phaser from 'phaser';
import type { Run } from '../core/run';
import { runDraftPool } from '../config/zones';
import { WALL } from '../config/constants';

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
    this.add.text(W / 2, 120, 'CONCESSION STAND', { ...DISPLAY, fontSize: '42px', color: '#4e342e' }).setOrigin(0.5).setDepth(2);
    this.add.text(W / 2, 180, `Keys on hand: ${this.run.keys}`, { ...MONO, fontSize: '20px', color: '#b3541e' }).setOrigin(0.5).setDepth(2);
    button(this, W / 2, 500, 420, 56, 'REPAIR WALL +25  ·  40 keys', () => {
      if (this.run.keys < 40) return;
      this.run.keys -= 40;
      this.run.wallHp = Math.min(WALL.maxHp, this.run.wallHp + 25);
      this.scene.restart();
    });
    button(this, W / 2, 600, 420, 56, 'ADD A RANDOM CARD  ·  60 keys', () => {
      if (this.run.keys < 60) return;
      this.run.keys -= 60;
      const pool = runDraftPool();
      this.run.deck.push(pool[Math.floor(Math.random() * pool.length)]);
      this.scene.restart();
    });
    button(this, W / 2, 900, 420, 56, 'LEAVE', () => this.scene.start('Map'));
  }
}

export class RestScene extends NodeScene {
  private thinMode = false;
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
    button(this, W / 2, 420, 420, 56, 'REPAIR WALL +25', () => {
      this.run.wallHp = Math.min(WALL.maxHp, this.run.wallHp + 25);
      this.scene.start('Map');
    });
    button(this, W / 2, 520, 420, 56, 'THIN THE DECK (remove 1)', () => this.toggleThin());
    this.buildThinGrid();
  }
  private toggleThin(): void {
    this.thinMode = !this.thinMode;
    this.thinGrid.setVisible(this.thinMode);
  }
  private thinGrid!: Phaser.GameObjects.Container;
  private buildThinGrid(): void {
    const { width: W } = this.scale;
    this.thinGrid = this.add.container(0, 0).setDepth(3).setVisible(false);
    const cw = 96;
    const ch = 120;
    const gap = 12;
    const perRow = 4;
    this.run.deck.forEach((cardId, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      const rowCount = Math.min(perRow, this.run.deck.length - row * perRow);
      const total = rowCount * cw + (rowCount - 1) * gap;
      const x = W / 2 - total / 2 + cw / 2 + col * (cw + gap);
      const y = 760 + row * (ch + 14);
      const c = this.add.container(x, y);
      const bg = this.add.rectangle(0, 0, cw, ch, 0xfaf3dc).setStrokeStyle(2, 0x4e342e);
      const t = this.add.text(0, 0, cardId.split('_')[0], { ...MONO, fontSize: '13px', color: '#4e342e' }).setOrigin(0.5);
      c.add([bg, t]);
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