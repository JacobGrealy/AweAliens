import Phaser from 'phaser';
import { Battle } from '../core/battle';
import { Run } from '../core/run';
import { GRID, HAND, WALL, LAYOUT } from '../config/constants';
import { runEncounters, runDraftPool, zoneName } from '../config/zones';
import { STARTER_DECK, deckToList } from '../config/deck';
import { getCardDef } from '../config/registry';
import { ANIMALS } from '../config/animals';
import { SPRITE_IDS, spriteKey } from '../ui/icons';
import type { AnimalEntity, AlienEntity } from '../core/types';
import { sfx, unlockAudio } from '../audio/sfx';
import { ARTIFACTS } from '../config/artifacts';

const CARD_W = LAYOUT.cardW;
const CARD_H = LAYOUT.cardH;

const MONO = { fontFamily: 'monospace' } as const;
const DISPLAY = { fontFamily: '"AlfaSlab", monospace' } as const;

/**
 * BattleScene — renders the headless `Battle` and forwards input.
 * Phase 1 controls: click a card then click a cell to play it; click two
 * identical adjacent animals to merge; click a sky Key to collect it.
 */
export class BattleScene extends Phaser.Scene {
  private battle!: Battle;
  private run!: Run;

  private animalViews = new Map<number, Phaser.GameObjects.Container>();
  private alienViews = new Map<number, Phaser.GameObjects.Container>();
  private projViews = new Map<number, Phaser.GameObjects.Container>();
  private keyViews = new Map<number, Phaser.GameObjects.Container>();
  private handViews = new Map<number, Phaser.GameObjects.Container>();

  private selectedCardUid: number | null = null;
  private selectedAnimal: { col: number; row: number } | null = null;

  private keysText!: Phaser.GameObjects.Text;
  private hudPanel!: Phaser.GameObjects.Graphics;
  private wallHpFill!: Phaser.GameObjects.Rectangle;
  private wallHpText!: Phaser.GameObjects.Text;
  private drawFill!: Phaser.GameObjects.Rectangle;
  private drawLabel!: Phaser.GameObjects.Text;
  private deckText!: Phaser.GameObjects.Text;
  private handContainer!: Phaser.GameObjects.Container;
  private hoverGfx!: Phaser.GameObjects.Graphics;
  private selGfx!: Phaser.GameObjects.Graphics;

  private endOverlay: Phaser.GameObjects.Container | null = null;
  private acc = 0;
  private readonly STEP = 1 / 60;

  constructor() {
    super('Battle');
  }

  preload(): void {
    for (const id of SPRITE_IDS) this.load.image(spriteKey(id), `sprites/${id}.png`);
  }

  create(): void {
    this.acc = 0;
    this.selectedCardUid = null;
    this.selectedAnimal = null;
    this.endOverlay = null;
    this.animalViews.clear();
    this.alienViews.clear();
    this.projViews.clear();
    this.keyViews.clear();
    this.handViews.clear();
    this.input.on('pointerdown', () => unlockAudio());

    let run = this.game.registry.get('run') as Run | undefined;
    if (!run || run.status !== 'playing') {
      run = new Run(
        runEncounters(),
        deckToList(STARTER_DECK),
        Math.floor(Math.random() * 0xffffffff),
        runDraftPool(),
      );
      this.game.registry.set('run', run);
    }
    this.run = run;
    this.battle = run.createBattle();

    this.buildBackground();
    this.buildHUD();
    // TEST ONLY: tapping the moon instantly wins the battle.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(p.x, p.y, this.scale.width - 46, 92) < 70) this.debugWin();
    });
    this.hoverGfx = this.add.graphics().setDepth(5);
    this.selGfx = this.add.graphics().setDepth(6);
    this.handContainer = this.add.container(0, 0).setDepth(110);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.keyboard?.on('keydown-R', () => this.newRun());

    if (this.run.battleEncounter.intro) {
      this.float(this.run.battleEncounter.intro, this.scale.width / 2, 300, 0xffffff, 22, 2200);
    }
  }

  update(_time: number, delta: number): void {
    if (this.battle.status === 'playing') {
      this.acc += Math.min(delta / 1000, 0.25);
      while (this.acc >= this.STEP) {
        this.battle.tick(this.STEP);
        this.acc -= this.STEP;
      }
    }
    this.drainEffects();
    this.syncAll();
  }

  // ------------------------------------------------------------- geometry
  /** Bottom edge of the lawn (the Back Wall line). Aliens march down toward it. */
  private lawnBottom(): number {
    return LAYOUT.lawnY + GRID.cols * LAYOUT.cellH;
  }

  // Portrait: grid rows map across x (lanes), grid cols map down y (march depth).
  private cellToXY(col: number, row: number): { x: number; y: number } {
    return {
      x: LAYOUT.lawnX + row * LAYOUT.cellW + LAYOUT.cellW / 2,
      y: this.lawnBottom() - (col + 0.5) * LAYOUT.cellH,
    };
  }

  private xyToCell(x: number, y: number): { col: number; row: number } | null {
    const row = Math.floor((x - LAYOUT.lawnX) / LAYOUT.cellW);
    const col = Math.floor((this.lawnBottom() - y) / LAYOUT.cellH);
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
    return { col, row };
  }

  private alienXY(al: AlienEntity): { x: number; y: number } {
    return {
      x: LAYOUT.lawnX + al.row * LAYOUT.cellW + LAYOUT.cellW / 2,
      y: this.lawnBottom() - (al.x + 0.5) * LAYOUT.cellH,
    };
  }

  // ------------------------------------------------------------- build UI
  private buildBackground(): void {
    const W = this.scale.width;
    const { lawnX, lawnY, cellW, cellH } = LAYOUT;
    const bottom = this.lawnBottom();
    let seed = 1337;
    const rnd = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // ---- atomic-age night sky + stars + ray-ring moon ----
    const sky = this.add.graphics().setDepth(-3);
    sky.fillGradientStyle(0x0b2733, 0x0b2733, 0x175a52, 0x175a52, 1);
    sky.fillRect(0, 0, W, bottom + 90);
    for (let i = 0; i < 90; i++) {
      const sx = rnd() * W;
      const sy = rnd() * (lawnY - 20);
      sky.fillStyle(0xf6e7c1, 0.4 + rnd() * 0.5);
      sky.fillCircle(sx, sy, rnd() > 0.85 ? 2 : 1);
    }
    for (let i = 0; i < 6; i++) {
      const sx = rnd() * W;
      const sy = rnd() * (lawnY - 30);
      sky.lineStyle(1, 0xf6e7c1, 0.8);
      sky.lineBetween(sx - 4, sy, sx + 4, sy);
      sky.lineBetween(sx, sy - 4, sx, sy + 4);
    }
    const mx = W - 46;
    const my = 92;
    sky.lineStyle(2, 0xf6e7c1, 0.25);
    sky.strokeCircle(mx, my, 40);
    sky.strokeCircle(mx, my, 52);
    sky.fillStyle(0xf6e7c1, 0.18);
    sky.fillCircle(mx, my, 34);
    sky.fillStyle(0xfaf3dc, 1);
    sky.fillCircle(mx, my, 26);
    sky.fillStyle(0xe8dcb8, 1);
    sky.fillCircle(mx - 7, my - 5, 5);
    sky.fillCircle(mx + 5, my + 7, 3);

    // ---- distant hills ----
    const hills = this.add.graphics().setDepth(-2);
    hills.fillStyle(0x0d4a44, 1);
    hills.fillEllipse(110, lawnY + 6, 430, 96);
    hills.fillEllipse(580, lawnY + 8, 500, 104);
    hills.fillStyle(0x0a3a36, 1);
    hills.fillEllipse(350, lawnY + 12, 560, 92);

    // ---- zoo tree line (stands on the horizon behind the hedge) ----
    const trees = this.add.graphics().setDepth(-2);
    const tree = (x: number, s: number, tone: number): void => {
      const y = lawnY;
      trees.fillStyle(0x05201d, 1);
      trees.fillRect(x - 3 * s, y - 16 * s, 6 * s, 18 * s);
      trees.fillStyle(tone, 1);
      trees.fillCircle(x, y - 26 * s, 15 * s);
      trees.fillCircle(x - 10 * s, y - 18 * s, 11 * s);
      trees.fillCircle(x + 10 * s, y - 18 * s, 11 * s);
      trees.fillStyle(0xb2dfdb, 0.08);
      trees.fillCircle(x - 5 * s, y - 30 * s, 7 * s);
    };
    tree(60, 1.1, 0x0d4a44);
    tree(200, 0.85, 0x0a3a36);
    tree(410, 1.2, 0x0d4a44);
    tree(600, 0.9, 0x0a3a36);
    tree(695, 0.7, 0x0d4a44);

    // ---- enclosure hedge along the top edge ----
    const hedge = this.add.graphics().setDepth(-1);
    hedge.fillStyle(0x062824, 1);
    hedge.fillRect(0, lawnY - 6, W, 10);
    for (let hx = 8; hx < W; hx += 26) {
      const r = 12 + ((hx * 7919) % 7);
      hedge.fillStyle(hx % 52 === 8 ? 0x0a3a36 : 0x07322d, 1);
      hedge.fillCircle(hx, lawnY - 8, r);
      hedge.fillStyle(0xb2dfdb, 0.06);
      hedge.fillCircle(hx - 4, lawnY - 12, r * 0.4);
    }
    // (night sky: no clouds — stars + moon carry the atmosphere)

    // ---- slow night-mist drift ----
    const mist = (x: number, y: number, s: number, a: number, dur: number): void => {
      const mc = this.add.container(x, y).setDepth(-1);
      const mg = this.add.graphics();
      mg.fillStyle(0xb2dfdb, a);
      mg.fillEllipse(0, 0, 150 * s, 22 * s);
      mc.add(mg);
      this.tweens.add({ targets: mc, x: x + 160, duration: dur, repeat: -1, yoyo: true, ease: 'Sine.inOut' });
    };
    mist(140, 46, 1, 0.06, 30000);
    mist(430, 70, 0.8, 0.05, 38000);

    // ---- lawn: mowed lane stripes + per-cell jitter + scatter ----
    const g = this.add.graphics().setDepth(0);
    const laneW = cellW;
    const lawnW = GRID.rows * laneW;
    const lawnH = GRID.cols * cellH;
    // ---- checkered lawn: every grid slot reads as a mowed tile ----
    for (let col = 0; col < GRID.cols; col++) {
      for (let row = 0; row < GRID.rows; row++) {
        const x = lawnX + row * laneW;
        const y = bottom - (col + 1) * cellH;
        g.fillStyle((col + row) % 2 === 0 ? 0x35a077 : 0x256f52, 1);
        g.fillRect(x, y, laneW, cellH);
        g.fillGradientStyle(0xb2dfdb, 0xb2dfdb, 0x062824, 0x062824, 0.05, 0.05, 0.08, 0.08);
        g.fillRect(x, y, laneW, cellH);
      }
    }
    // slot seams so the grid reads clearly
    g.lineStyle(2, 0x64ffda, 0.1);
    for (let col = 0; col <= GRID.cols; col++) {
      const y = bottom - col * cellH;
      g.lineBetween(lawnX, y, lawnX + lawnW, y);
    }
    for (let row = 0; row <= GRID.rows; row++) {
      const x = lawnX + row * laneW;
      g.lineBetween(x, lawnY, x, bottom);
    }
    // organic sun/moisture patches (ellipses, not rectangles)
    for (let i = 0; i < 26; i++) {
      const px = lawnX + rnd() * lawnW;
      const py = lawnY + rnd() * lawnH;
      g.fillStyle(rnd() > 0.5 ? 0xffffff : 0x1b5e20, 0.03);
      g.fillEllipse(px, py, 60 + rnd() * 80, 30 + rnd() * 40);
    }
    for (let i = 0; i < 300; i++) {
      const x = lawnX + rnd() * lawnW;
      const y = lawnY + rnd() * lawnH;
      const t = rnd();
      if (t < 0.55) {
        g.fillStyle(0x14453c, 0.12);
        g.fillRect(x, y, 2, 4);
      } else if (t < 0.78) {
        g.fillStyle(0xb2dfdb, 0.5);
        g.fillCircle(x, y, 1.5);
      } else if (0.92 > t) {
        g.lineStyle(2, 0x3fa083, 0.75);
        g.lineBetween(x, y, x - 3, y - 6);
        g.lineBetween(x, y, x, y - 8);
        g.lineBetween(x, y, x + 3, y - 6);
      } else {
        g.fillStyle(rnd() > 0.5 ? 0xff8a3d : 0xf6e7c1, 0.9);
        g.fillCircle(x, y, 3);
        g.fillStyle(0xffffff, 0.85);
        g.fillCircle(x, y, 1.2);
      }
    }
    g.lineStyle(4, 0x062824, 0.6);
    g.strokeRect(lawnX, lawnY, lawnW, lawnH);
    g.fillStyle(0x000000, 0.25);
    g.fillRect(lawnX, lawnY, lawnW, 24);

    // ---- side scenery margins (outside the playfield) ----
    const sc = this.add.graphics().setDepth(2);
    const pine = (x: number, y: number, s: number): void => {
      sc.fillStyle(0x05201d, 1);
      sc.fillRect(x - 2 * s, y - 8 * s, 4 * s, 10 * s);
      sc.fillTriangle(x - 12 * s, y - 6 * s, x + 12 * s, y - 6 * s, x, y - 26 * s);
      sc.fillTriangle(x - 9 * s, y - 16 * s, x + 9 * s, y - 16 * s, x, y - 34 * s);
    };
    const rock = (x: number, y: number, s: number): void => {
      sc.fillStyle(0x0a3a36, 1);
      sc.fillEllipse(x, y, 30 * s, 16 * s);
    };
    const crystal = (x: number, y: number, s: number): void => {
      sc.fillStyle(0x64ffda, 0.45);
      sc.fillTriangle(x - 5 * s, y, x + 5 * s, y, x, y - 16 * s);
    };
    for (let y = 250; y < 1180; y += 160) {
      pine(26, y, 1.0);
      rock(46, y + 70, 1.0);
      crystal(20, y + 120, 1.0);
      pine(694, y + 80, 0.9);
      rock(676, y + 150, 0.9);
      crystal(700, y + 40, 0.8);
    }

    // ---- visitor parking lot: the aliens' landing ground (where the apron was) ----
    const lotTop = lawnY - 40;
    const lotH = 130;
    const lotW = GRID.rows * cellW;
    const lot = this.add.graphics().setDepth(0);
    lot.fillStyle(0x2b2f36, 1);
    lot.fillRect(lawnX, lotTop, lotW, lotH);
    lot.fillStyle(0x22262c, 1);
    lot.fillRect(lawnX, lotTop, lotW, 8);
    // stall dividers aligned to the grid lanes: one parking space per lane
    lot.lineStyle(3, 0xd7ccc8, 0.4);
    for (let i = 0; i <= GRID.rows; i++) {
      const sx = lawnX + i * cellW;
      lot.lineBetween(sx, lotTop + 6, sx, lotTop + lotH - 6);
    }
    lot.lineBetween(lawnX, lotTop + lotH - 6, lawnX + lotW, lotTop + lotH - 6);
    // yellow wheel stops at the back of each stall
    for (let i = 0; i < GRID.rows; i++) {
      const cxp = lawnX + i * cellW + cellW / 2;
      lot.fillStyle(0x1b1b1b, 0.6);
      lot.fillRoundedRect(cxp - cellW * 0.28, lotTop + 13, cellW * 0.56, 7, 3);
      lot.fillStyle(0xfbc02d, 1);
      lot.fillRoundedRect(cxp - cellW * 0.28, lotTop + 10, cellW * 0.56, 7, 3);
    }

    // ---- zoo entrance arch at the lot/field boundary (aliens walk under it) ----
    const archY = lotTop + lotH - 15;
    const arch = this.add.graphics().setDepth(25);
    const colH = 124; // ~2x the original stub, extending downward only
    const colL = lawnX - 13;
    const colR = lawnX + lotW - 13;
    arch.fillStyle(0x4e342e, 1);
    arch.fillRect(colL, archY, 26, colH);
    arch.fillRect(colR, archY, 26, colH);
    arch.fillStyle(0x6d4c41, 1);
    arch.fillRect(colL, archY, 26, 8);
    arch.fillRect(colR, archY, 26, 8);
    arch.fillStyle(0x4e342e, 1);
    arch.fillRoundedRect(24, archY, W - 48, 18, 8);
    arch.fillStyle(0xf6e7c1, 1);
    arch.fillRoundedRect(W / 2 - 96, archY - 12, 192, 36, 8);
    arch.lineStyle(3, 0x1b1b1b, 0.9);
    arch.strokeRoundedRect(W / 2 - 96, archY - 12, 192, 36, 8);
    this.add
      .text(W / 2, archY + 6, 'AWÉ ZOO', { fontFamily: '"AlfaSlab", monospace', fontSize: '24px', color: '#b3541e' })
      .setOrigin(0.5)
      .setDepth(26);

    // Back Wall — a rickety zoo fence across the bottom edge.
    const wallH = 36;
    const wallW = GRID.rows * cellW;
    const cx = this.scale.width / 2;
    this.add.rectangle(cx, bottom + wallH / 2, wallW, wallH, 0x263238).setDepth(90);
    const wg = this.add.graphics().setDepth(91);
    wg.lineStyle(3, 0x90a4ae, 1);
    for (let i = 0; i <= GRID.rows * 2; i++) {
      const x = lawnX + (i * wallW) / (GRID.rows * 2);
      wg.lineBetween(x, bottom, x, bottom + wallH);
    }

    // Wall HP bar (horizontal, over the fence).
    const barW = wallW - 20;
    this.add.rectangle(cx, bottom + wallH / 2, barW, 18, 0x263238).setDepth(92);
    this.wallHpFill = this.add
      .rectangle(cx - barW / 2, bottom + wallH / 2, barW, 18, 0x4caf50)
      .setOrigin(0, 0.5)
      .setDepth(93);
    this.wallHpText = this.add
      .text(cx, bottom + wallH / 2, `${WALL.maxHp}`, { ...MONO, fontSize: '16px', color: '#ffffff', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(94);
  }

  private buildHUD(): void {
    // Wooden hand tray so the bottom of the screen reads as a surface, not void.
    const tray = this.add.graphics().setDepth(5);
    tray.fillStyle(0x241a14, 0.97);
    tray.fillRoundedRect(0, 1236, this.scale.width, this.scale.height - 1236, { tl: 26, tr: 26, bl: 0, br: 0 });
    tray.fillStyle(0xf6e7c1, 0.95);
    tray.fillRoundedRect(0, 1236, this.scale.width, 16, { tl: 16, tr: 16, bl: 0, br: 0 });
    tray.fillStyle(0xff8a3d, 0.8);
    tray.fillRect(0, 1252, this.scale.width, 3);

    this.hudPanel = this.add.graphics().setDepth(99);
    this.keysText = this.add
      .text(LAYOUT.hudX, 14, '🔑 0', { ...DISPLAY, fontSize: '30px', color: '#b3541e' })
      .setOrigin(0, 0)
      .setDepth(100);

    // Draw pacer + deck/discard strip (just above the hand).
    const stripY = this.scale.height - 26;
    this.add.text(LAYOUT.lawnX, stripY, 'NEXT DRAW', { ...MONO, fontSize: '12px', color: '#eceff1' })
      .setOrigin(0, 0.5)
      .setDepth(100);
    this.add.rectangle(LAYOUT.lawnX + 130, stripY, 150, 12, 0x1b2631).setDepth(100);
    this.drawFill = this.add
      .rectangle(LAYOUT.lawnX + 55, stripY, 150, 12, 0x64ffda)
      .setOrigin(0, 0.5)
      .setDepth(101);
    this.drawLabel = this.add
      .text(LAYOUT.lawnX + 215, stripY, '', { ...MONO, fontSize: '11px', color: '#d7ccc8' })
      .setOrigin(0, 0.5)
      .setDepth(100);
    this.deckText = this.add
      .text(this.scale.width - 16, stripY, '', { ...MONO, fontSize: '13px', color: '#f6e7c1' })
      .setOrigin(1, 0.5)
      .setDepth(100);
  }

  // ------------------------------------------------------------- input
  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.endOverlay || this.battle.status !== 'playing') return;
    const { x, y } = pointer;

    const hit = this.hitHandCard(x, y);
    if (hit !== null) {
      // Tap selects; re-tap deselects.
      this.selectedAnimal = null;
      this.selectedCardUid = this.selectedCardUid === hit ? null : hit;
      this.syncHand();
      this.updateSelectionVisuals();
      return;
    }

    const cell = this.xyToCell(x, y);
    if (cell) {
      this.handleCellClick(cell.col, cell.row);
      return;
    }

    this.selectedCardUid = null;
    this.selectedAnimal = null;
    this.updateSelectionVisuals();
  }

  private handleCellClick(col: number, row: number): void {
    if (this.selectedCardUid !== null) {
      const uid = this.selectedCardUid;
      const check = this.battle.canPlayAt(uid, col, row);
      if (check.ok) {
        this.battle.playAt(uid, col, row);
        this.selectedCardUid = null;
      } else {
        const p = this.cellToXY(col, row);
        this.float(check.reason ?? 'Invalid', p.x, p.y - 30, 0xff5252, 16);
      }
      this.updateSelectionVisuals();
      return;
    }

    if (this.battle.tryCollectKeyAt(col, row)) {
      this.updateSelectionVisuals();
      return;
    }

    const animal = this.battle.getAnimalAt(col, row);
    if (animal) {
      const s = this.selectedAnimal;
      if (s) {
        if (this.battle.canMergeAt(s.col, s.row, col, row)) {
          this.battle.mergeAt(s.col, s.row, col, row);
          this.selectedAnimal = null;
        } else if (this.battle.canMergeAt(col, row, s.col, s.row)) {
          this.battle.mergeAt(col, row, s.col, s.row);
          this.selectedAnimal = null;
        } else {
          this.selectedAnimal = { col, row };
        }
      } else {
        this.selectedAnimal = { col, row };
      }
    } else {
      this.selectedAnimal = null;
    }
    this.updateSelectionVisuals();
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    this.hoverGfx.clear();
    if (this.endOverlay || this.battle.status !== 'playing') return;
    if (this.selectedCardUid === null) return;
    const cell = this.xyToCell(pointer.x, pointer.y);
    if (!cell) return;
    const ok = this.battle.canPlayAt(this.selectedCardUid, cell.col, cell.row).ok;
    const p = this.cellToXY(cell.col, cell.row);
    this.hoverGfx.fillStyle(ok ? 0x00e676 : 0xff1744, 0.28);
    this.hoverGfx.fillRect(p.x - LAYOUT.cellW / 2, p.y - LAYOUT.cellH / 2, LAYOUT.cellW, LAYOUT.cellH);
  }

  private hitHandCard(x: number, y: number): number | null {
    for (const [uid, view] of this.handViews) {
      if (Math.abs(x - view.x) <= CARD_W / 2 + 4 && Math.abs(y - view.y) <= CARD_H / 2 + 6) {
        return uid;
      }
    }
    return null;
  }

  private updateSelectionVisuals(): void {
    this.hoverGfx.clear();
    for (const [uid, view] of this.handViews) {
      const selected = uid === this.selectedCardUid;
      const border = view.getData('border') as Phaser.GameObjects.Graphics | undefined;
      if (border) border.setVisible(selected);
    }

    this.selGfx.clear();
    if (this.selectedAnimal) {
      const { col, row } = this.selectedAnimal;
      const p = this.cellToXY(col, row);
      this.selGfx.lineStyle(4, 0xffff00, 1);
      this.selGfx.strokeRect(p.x - LAYOUT.cellW / 2 + 3, p.y - LAYOUT.cellH / 2 + 3, LAYOUT.cellW - 6, LAYOUT.cellH - 6);
      const neighbors = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dc, dr] of neighbors) {
        if (this.battle.canMergeAt(col, row, col + dc, row + dr)) {
          const np = this.cellToXY(col + dc, row + dr);
          this.selGfx.lineStyle(3, 0x00e5ff, 0.95);
          this.selGfx.strokeRect(np.x - LAYOUT.cellW / 2 + 6, np.y - LAYOUT.cellH / 2 + 6, LAYOUT.cellW - 12, LAYOUT.cellH - 12);
        }
      }
    }
  }

  // ------------------------------------------------------------- effects
  /** TEST ONLY: force-win the current battle (wired to the moon tap). */
  private debugWin(): void {
    if (this.battle.status !== 'playing') return;
    this.battle.status = 'won';
    this.battle.events.push({ type: 'won' });
  }

  private drainEffects(): void {
    for (const ev of this.battle.drainEvents()) {
      switch (ev.type) {
        case 'keyProduced': {
          const p = this.cellToXY(ev.col, ev.row);
          this.float(`+${ev.amount}`, p.x, p.y - 44, 0xffd700, 18);
          break;
        }
        case 'keyCollected': {
          const from = this.cellToXY(ev.col, ev.row);
          this.flyKey(from.x, from.y, 60, 30, () => {
            this.keysText.setScale(1.25);
            this.tweens.add({ targets: this.keysText, scale: 1, duration: 160, ease: 'Back.easeOut' });
          });
          this.float(`+${ev.amount}`, 96, 44, 0xffd700, 18);
          sfx.key();
          break;
        }
        case 'leak': {
          this.cameras.main.shake(160, 0.012);
          const p = this.cellToXY(0, ev.row);
          this.flashCircle(p.x, p.y, 0xff1744, 56);
          this.float('LEAK!', p.x - 40, p.y, 0xff5252, 22);
          sfx.leak();
          break;
        }
        case 'merged': {
          const p = this.cellToXY(ev.col, ev.row);
          this.flashCircle(p.x, p.y, 0xffff66, 44);
          this.ringFlash(p.x, p.y, 0xffff66, 30);
          this.sparks(p.x, p.y, 0xfff59d, 10);
          const surv = this.battle.animals.find((a) => a.col === ev.col && a.row === ev.row);
          if (surv) {
            const v = this.animalViews.get(surv.id);
            if (v) this.punch(v);
          }
          this.float(`T${ev.tier}!`, p.x, p.y - 40, 0xffff66, 24);
          sfx.merge();
          break;
        }
        case 'explosion': {
          const p = this.cellToXY(ev.col, ev.row);
          this.flashCircle(p.x, p.y, 0xff9800, 56);
          this.ringFlash(p.x, p.y, 0xffcc80, 40);
          this.sparks(p.x, p.y, 0xffb74d, 16);
          this.puff(p.x, p.y, 0x8d6e63, 8, 30);
          sfx.boom();
          break;
        }
        case 'gas': {
          const p = this.cellToXY(ev.col, ev.row);
          this.flashCircle(p.x, p.y, 0xab47bc, LAYOUT.cellW * (ev.radius + 0.5));
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            this.puff(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 20, 0xba68c8, 3, 20);
          }
          sfx.gas();
          break;
        }
        case 'cardPlayed':
          sfx.ui();
          break;
        case 'animalPlaced':
          sfx.place();
          break;
        case 'alienDied':
        case 'animalDied':
          sfx.pop();
          break;
        case 'won': {
          sfx.won();
          this.run.keys += this.battle.keys; // bank leftover Keys for shops
          if (this.run.pendingNodeType === 'elite') {
            this.run.keys += 25; // elite bounty
            const unowned = ARTIFACTS.filter((a) => !this.run.artifacts.includes(a.id));
            if (unowned.length) {
              const a = unowned[Math.floor(Math.random() * unowned.length)];
              this.run.addArtifact(a.id);
              this.float(`ARTIFACT: ${a.name}`, this.scale.width / 2, 500, 0xffd700, 26, 2200);
            }
          }
          const needsDraft = this.run.recordWin(this.battle.wallHp);
          if (needsDraft) {
            this.scene.start('Draft');
          } else {
            this.showRunEnd(true);
          }
          break;
        }
        case 'lost':
          sfx.lost();
          this.run.recordLose();
          this.showRunEnd(false);
          break;
      }
    }
  }

  private float(text: string, x: number, y: number, color = 0xffffff, size = 18, life = 900): void {
    const hex = `#${color.toString(16).padStart(6, '0')}`;
    const t = this.add
      .text(x, y, text, { ...DISPLAY, fontSize: `${size}px`, color: hex, wordWrap: { width: 660 } })
      .setOrigin(0.5)
      .setDepth(150);
    this.tweens.add({
      targets: t,
      y: y - 46,
      alpha: 0,
      duration: life,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  private flashCircle(x: number, y: number, color: number, radius: number): void {
    const c = this.add.circle(x, y, radius, color, 0.5).setDepth(80);
    this.tweens.add({ targets: c, alpha: 0, scale: 1.5, duration: 420, onComplete: () => c.destroy() });
  }

  private ringFlash(x: number, y: number, color: number, radius: number): void {
    const r = this.add.circle(x, y, radius, 0x000000, 0).setDepth(81);
    r.setStrokeStyle(4, color, 0.9);
    this.tweens.add({
      targets: r,
      scale: 1.8,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => r.destroy(),
    });
  }

  private puff(x: number, y: number, color: number, n: number, spread = 26): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * spread;
      const c = this.add
        .circle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 3 + Math.random() * 4, color, 0.5)
        .setDepth(79);
      this.tweens.add({
        targets: c,
        x: c.x + Math.cos(a) * 14,
        y: c.y - 18 - Math.random() * 10,
        alpha: 0,
        scale: 1.6,
        duration: 420 + Math.random() * 200,
        ease: 'Cubic.easeOut',
        onComplete: () => c.destroy(),
      });
    }
  }

  private sparks(x: number, y: number, color: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 50;
      const c = this.add.circle(x, y, 2 + Math.random() * 2, color, 0.95).setDepth(82);
      this.tweens.add({
        targets: c,
        x: x + Math.cos(a) * sp,
        y: y + Math.sin(a) * sp,
        alpha: 0,
        duration: 300 + Math.random() * 160,
        ease: 'Cubic.easeOut',
        onComplete: () => c.destroy(),
      });
    }
  }

  private flyKey(x: number, y: number, toX: number, toY: number, onDone: () => void): void {
    const k = this.add.container(x, y).setDepth(160);
    const g = this.add.graphics();
    g.fillStyle(0xffd700, 1);
    g.fillCircle(0, -6, 6);
    g.fillRect(-2, -2, 4, 14);
    g.fillRect(-2, 8, 8, 3);
    k.add(g);
    this.tweens.add({
      targets: k,
      x: toX,
      y: toY,
      scale: 0.6,
      duration: 450,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        k.destroy();
        onDone();
      },
    });
  }

  private showRunEnd(won: boolean): void {
    if (this.endOverlay) return;
    const { width, height } = this.scale;
    const c = this.add.container(0, 0).setDepth(200);
    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.66);
    const title = this.add
      .text(width / 2, height / 2 - 50, won ? 'RUN CLEARED!' : 'THE GLEEP GOT IN!', {
        ...DISPLAY,
        fontSize: '52px',
        color: won ? '#9ccc65' : '#ff5252',
      })
      .setOrigin(0.5);
    const sub = this.add
      .text(
        width / 2,
        height / 2 + 24,
        won ? 'Zone complete — your deck survived the gauntlet.' : 'Your Back Wall fell. The run is over.',
        { ...MONO, fontSize: '20px', color: '#ffffff' },
      )
      .setOrigin(0.5);
    const again = this.add
      .text(width / 2, height / 2 + 78, 'Click for a new run  (or press R)', {
        ...MONO,
        fontSize: '22px',
        color: '#ffd700',
      })
      .setOrigin(0.5);
    c.add([bg, title, sub, again]);
    this.tweens.add({ targets: again, alpha: 0.35, yoyo: true, repeat: -1, duration: 600 });
    this.endOverlay = c;
    this.time.delayedCall(400, () => {
      this.input.once('pointerdown', () => this.newRun());
    });
  }

  private newRun(): void {
    this.game.registry.set('run', null);
    this.scene.restart();
  }

  // ------------------------------------------------------------- sync
  private syncAll(): void {
    this.animateRigs(this.time.now);
    this.syncAnimals();
    this.syncAliens();
    this.syncProjectiles();
    this.syncKeyDrops();
    this.syncHand();
    this.updateHUD();
  }

  private syncAnimals(): void {
    const seen = new Set<number>();
    for (const a of this.battle.animals) {
      seen.add(a.id);
      let view = this.animalViews.get(a.id);
      if (!view) {
        view = this.makeAnimalView(a);
        this.animalViews.set(a.id, view);
      }
      const p = this.cellToXY(a.col, a.row);
      view.setPosition(p.x, p.y);
      this.updateAnimalView(view, a);
    }
    for (const [id, view] of this.animalViews) {
      if (!seen.has(id)) {
        this.popRemove(view);
        this.animalViews.delete(id);
      }
    }
  }

  private makeAnimalView(a: AnimalEntity): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20);
    const shadow = this.add.ellipse(0, 32, 54, 12, 0x000000, 0.26);
    const rig = this.add.container(0, 0);
    const spr = this.add.image(0, -4, spriteKey(a.cardId)).setScale(74 / 64);
    rig.add(spr);
    const tierLabel = this.add
      .text(26, -30, '', { ...MONO, fontSize: '15px', color: '#ffff00', fontStyle: 'bold' })
      .setOrigin(0.5);
    const hpBg = this.add.rectangle(0, 49, 60, 6, 0x263238);
    const hpFill = this.add.rectangle(-30, 49, 60, 6, 0x66bb6a).setOrigin(0, 0.5);
    const warn = this.add
      .text(0, 14, '', { ...MONO, fontSize: '18px', color: '#ff1744', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setVisible(false);
    c.add([shadow, rig, tierLabel, hpBg, hpFill, warn]);
    c.setData('rig', rig);
    c.setData('spr', spr);
    c.setData('phase', Math.random() * Math.PI * 2);
    c.setData('spawned', false);
    c.setData('hpFill', hpFill);
    c.setData('tierLabel', tierLabel);
    c.setData('warn', warn);
    this.tweens.add({
      targets: rig,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
      onStart: () => rig.setScale(0),
      onComplete: () => c.setData('spawned', true),
    });
    return c;
  }

  private updateAnimalView(view: Phaser.GameObjects.Container, a: AnimalEntity): void {
    const frac = Math.max(0, a.hp / a.maxHp);
    const last = (view.getData('lastFrac') as number | undefined) ?? 1;
    if (frac < last - 0.001) {
      this.punch(view);
      this.sparks(view.x, view.y, 0xffffff, 5);
    }
    view.setData('lastFrac', frac);
    const hpFill = view.getData('hpFill') as Phaser.GameObjects.Rectangle;
    hpFill.scaleX = frac;
    hpFill.fillColor = frac > 0.5 ? 0x4caf50 : frac > 0.25 ? 0xffc107 : 0xef5350;
    const tierLabel = view.getData('tierLabel') as Phaser.GameObjects.Text;
    tierLabel.setText(a.tier > 1 ? `T${a.tier}` : '');
    const warn = view.getData('warn') as Phaser.GameObjects.Text;
    const def = ANIMALS[a.cardId];
    if (def?.special === 'mine') {
      warn.setText(a.armed ? '!' : `${Math.max(0, Math.ceil(a.armTimer ?? 0))}`).setVisible(true);
    } else if (a.stunned && a.stunned > 0) {
      warn.setText('zZ').setVisible(true);
    } else {
      warn.setVisible(false);
    }
  }

  private syncAliens(): void {
    const seen = new Set<number>();
    for (const al of this.battle.aliens) {
      seen.add(al.id);
      let view = this.alienViews.get(al.id);
      if (!view) {
        view = this.makeAlienView(al);
        this.alienViews.set(al.id, view);
        const sp = this.alienXY(al);
        this.spawnDrop(view, sp.x, sp.y, al.id);
      }
      const p = this.alienXY(al);
      view.setPosition(p.x, p.y);
      this.updateAlienView(view, al);
    }
    for (const [id, view] of this.alienViews) {
      if (!seen.has(id)) {
        this.popRemove(view);
        this.alienViews.delete(id);
      }
    }
  }

  private makeAlienView(al: AlienEntity): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(20);
    const shadow = this.add.ellipse(0, 32, 48, 10, 0x000000, 0.26);
    const rig = this.add.container(0, 0);
    const body = this.add.image(0, -2, spriteKey(al.alienId)).setScale(68 / 64);
    rig.add(body);
    const shieldBg = this.add.rectangle(0, 44, 56, 4, 0x263238);
    const shieldFill = this.add.rectangle(-28, 44, 56, 4, 0x90caf9).setOrigin(0, 0.5).setVisible(false);
    const hpBg = this.add.rectangle(0, 50, 56, 5, 0x263238);
    const hpFill = this.add.rectangle(-28, 50, 56, 5, 0xef5350).setOrigin(0, 0.5);
    const stun = this.add.text(0, -42, '💫', { fontSize: '18px' }).setOrigin(0.5).setVisible(false);
    c.add([shadow, rig, shieldBg, shieldFill, hpBg, hpFill, stun]);
    c.setData('rig', rig);
    c.setData('phase', Math.random() * Math.PI * 2);
    c.setData('spawned', false);
    c.setData('body', body);
    c.setData('hpFill', hpFill);
    c.setData('shieldFill', shieldFill);
    c.setData('stun', stun);
    this.tweens.add({
      targets: rig,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
      onStart: () => rig.setScale(0),
      onComplete: () => c.setData('spawned', true),
    });
    return c;
  }

  private updateAlienView(view: Phaser.GameObjects.Container, al: AlienEntity): void {
    const hpFill = view.getData('hpFill') as Phaser.GameObjects.Rectangle;
    const frac = Math.max(0, al.hp / al.maxHp);
    hpFill.scaleX = frac;
    const last = (view.getData('lastFrac') as number | undefined) ?? 1;
    if (frac < last - 0.001) {
      this.punch(view);
      this.sparks(view.x, view.y, 0xffffff, 5);
    }
    view.setData('lastFrac', frac);
    const lx = view.getData('lastX') as number | undefined;
    if (lx !== undefined && al.x < lx && Math.random() < 0.05) this.puff(view.x, view.y + 26, 0x9e9e9e, 1, 8);
    view.setData('lastX', al.x);
    view.setData('eating', al.eating > 0);
    const shieldFill = view.getData('shieldFill') as Phaser.GameObjects.Rectangle;
    if (al.maxShield > 0) {
      shieldFill.setVisible(true);
      shieldFill.scaleX = Math.max(0, al.shield / al.maxShield);
    } else {
      shieldFill.setVisible(false);
    }
    const stun = view.getData('stun') as Phaser.GameObjects.Text;
    stun.setVisible(al.stunned > 0);
    const body = view.getData('body') as Phaser.GameObjects.Image;
    if (al.stunned > 0) body.setTint(0x9e9e9e);
    else body.clearTint();
  }

  // ------------------------------------------------------------- presentation
  private animateRigs(now: number): void {
    const t = now / 1000;
    for (const view of this.animalViews.values()) {
      if (!view.getData('spawned') || view.getData('punching')) continue;
      const rig = view.getData('rig') as Phaser.GameObjects.Container;
      const ph = view.getData('phase') as number;
      const b = Math.sin(t * 2.4 + ph);
      rig.y = b * 3;
      rig.scaleX = 1 + b * 0.02;
      rig.scaleY = 1 - b * 0.02;
    }
    for (const view of this.alienViews.values()) {
      if (!view.getData('spawned') || view.getData('punching')) continue;
      const rig = view.getData('rig') as Phaser.GameObjects.Container;
      const ph = view.getData('phase') as number;
      if (view.getData('eating')) {
        // chomp attack: rapid vertical squash while eating an animal
        const ch = Math.sin(t * 22 + ph);
        rig.scaleY = 1 + ch * 0.1;
        rig.scaleX = 1 - ch * 0.06;
        rig.rotation = 0;
        rig.y = 0;
        continue;
      }
      // march walk cycle: hop + stride sway + foot-contact squash + lean
      const hop = Math.abs(Math.cos(t * 7 + ph));
      rig.rotation = -0.05 + Math.sin(t * 7 + ph) * 0.11;
      rig.y = -hop * 4;
      rig.scaleY = 1 - (1 - hop) * 0.08;
      rig.scaleX = 1 + (1 - hop) * 0.08;
      if (hop < 0.12 && Math.random() < 0.15) this.puff(view.x, view.y + 28, 0x9e9e9e, 1, 6);
    }
  }

  private punch(view: Phaser.GameObjects.Container): void {
    const rig = view.getData('rig') as Phaser.GameObjects.Container;
    view.setData('punching', true);
    this.tweens.add({
      targets: rig,
      scaleX: 1.18,
      scaleY: 0.82,
      duration: 70,
      yoyo: true,
      onComplete: () => {
        rig.scaleX = 1;
        rig.scaleY = 1;
        view.setData('punching', false);
      },
    });
  }

  private popRemove(view: Phaser.GameObjects.Container): void {
    this.puff(view.x, view.y, 0xe0e0e0, 6, 20);
    this.tweens.add({
      targets: view,
      scale: 1.3,
      alpha: 0,
      duration: 200,
      ease: 'Cubic.easeIn',
      onComplete: () => view.destroy(),
    });
  }

  // Pulp drop-in: a saucer beams an alien down through an atomic rift,
  // the alien coalesces, then the saucer peels away.
  private spawnDrop(view: Phaser.GameObjects.Container, x: number, y: number, id: number): void {
    const padY = y; // align rift/beam with the alien's actual landing line
    const W = this.scale.width;
    const H = this.scale.height;
    const hoverY = 40;
    view.setScale(0);
    view.setAlpha(0);

    const saucer = this.add.container(0, 0).setDepth(58);
    const beam = this.add.graphics().setAlpha(0);
    beam.fillStyle(0x64ffda, 0.22);
    beam.fillPoints(
      [
        { x: -6, y: 4 },
        { x: 6, y: 4 },
        { x: 18, y: padY - hoverY },
        { x: -18, y: padY - hoverY },
      ],
      true,
    );
    saucer.add(beam);
    const body = this.add.ellipse(0, 0, 56, 16, 0xcfd8dc).setStrokeStyle(2, 0x1b1b1b);
    const dome = this.add.ellipse(0, -8, 26, 14, 0x80cbc4).setStrokeStyle(2, 0x1b1b1b);
    const l1 = this.add.circle(-16, 2, 3, 0xff8a3d);
    const l2 = this.add.circle(0, 4, 3, 0xff8a3d);
    const l3 = this.add.circle(16, 2, 3, 0xff8a3d);
    saucer.add([body, dome, l1, l2, l3]);

    // heads-up: the saucer arrives, hovers and charges the beam, THEN drops.
    const fire = (): void => {
      this.battle.landAlien(id); // release: now it can move and be hit
      this.flashCircle(x, padY, 0x64ffda, 40);
      this.ringFlash(x, padY, 0x64ffda, 26);
      this.tweens.add({ targets: beam, alpha: 1, duration: 120 });
      this.tweens.add({ targets: view, scale: 1, alpha: 1, duration: 420, ease: 'Back.easeOut' });
      this.time.delayedCall(300, () => {
        this.tweens.add({
          targets: saucer,
          y: -90,
          alpha: 0,
          duration: 450,
          ease: 'Cubic.easeIn',
          onComplete: () => saucer.destroy(),
        });
      });
    };
    const arrive = (): void => {
      this.tweens.add({ targets: saucer, y: hoverY - 6, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.time.delayedCall(2000, fire);
    };

    const roll = Math.random();
    if (roll < 0.6) {
      // common: descend from above
      saucer.setPosition(x, -70);
      this.tweens.add({ targets: saucer, y: hoverY, duration: 600, ease: 'Sine.out', onComplete: arrive });
    } else if (roll < 0.9) {
      // sometimes: slide in from a side at hover height
      const fromLeft = roll < 0.75;
      saucer.setPosition(fromLeft ? -70 : W + 70, hoverY);
      this.tweens.add({ targets: saucer, x: x, duration: 700, ease: 'Sine.out', onComplete: arrive });
    } else {
      // rare: climb the entire side of the screen, then slide into position
      const sideX = roll < 0.95 ? 36 : W - 36;
      saucer.setPosition(sideX, H + 70);
      this.tweens.add({
        targets: saucer,
        y: hoverY,
        duration: 1100,
        ease: 'Sine.in',
        onComplete: () => {
          this.tweens.add({
            targets: saucer,
            x: x,
            duration: 500,
            ease: 'Sine.out',
            onComplete: arrive,
          });
        },
      });
    }
  }

  private syncProjectiles(): void {
    const seen = new Set<number>();
    for (const p of this.battle.projectiles) {
      seen.add(p.id);
      let view = this.projViews.get(p.id);
      if (!view) {
        view = this.add.container(0, 0).setDepth(60);
        const tail = this.add.ellipse(-11, 0, 22, 7, 0x8d6e63, 0.45);
        const glow = this.add.circle(0, 0, 10, 0xffe0b2, 0.45);
        const core = this.add.circle(0, 0, 6, 0x5d4037);
        view.add([tail, glow, core]);
        this.projViews.set(p.id, view);
        // muzzle flash + shooter recoil at the firing cell
        const from = this.cellToXY(p.fromCol, p.fromRow);
        this.sparks(from.x + 18, from.y, 0xffe0b2, 4);
        const shooter = this.battle.animals.find((a) => a.col === p.fromCol && a.row === p.fromRow);
        if (shooter) {
          const sv = this.animalViews.get(shooter.id);
          if (sv) {
            const rig = sv.getData('rig') as Phaser.GameObjects.Container;
            this.tweens.add({ targets: rig, scaleX: 0.85, scaleY: 1.12, duration: 60, yoyo: true, ease: 'Quad.easeOut' });
            const spr = sv.getData('spr') as Phaser.GameObjects.Image;
            if (spr) this.tweens.add({ targets: spr, y: spr.y - 6, duration: 70, yoyo: true, ease: 'Quad.easeOut' });
          }
        }
      }
      view.setPosition(
        LAYOUT.lawnX + p.row * LAYOUT.cellW + LAYOUT.cellW / 2,
        this.lawnBottom() - (p.x + 0.5) * LAYOUT.cellH,
      );
    }
    for (const [id, view] of this.projViews) {
      if (!seen.has(id)) {
        view.destroy();
        this.projViews.delete(id);
      }
    }
  }

  private syncKeyDrops(): void {
    const seen = new Set<number>();
    for (const k of this.battle.keyDrops) {
      seen.add(k.id);
      let view = this.keyViews.get(k.id);
      if (!view) {
        view = this.add.container(0, 0).setDepth(75);
        const glow = this.add.circle(0, 0, 27, 0xffd700, 0.4);
        const key = this.add.circle(0, 0, 16, 0xffd700);
        const shine = this.add.circle(-5, -5, 5, 0xfff8d0, 0.9);
        const stem = this.add.rectangle(0, 19, 6, 20, 0xffd700);
        const tooth = this.add.rectangle(6, 24, 10, 5, 0xffd700);
        view.add([glow, key, shine, stem, tooth]);
        this.tweens.add({ targets: glow, scale: 1.3, alpha: 0.15, yoyo: true, repeat: -1, duration: 700 });
        this.keyViews.set(k.id, view);
      }
      view.setPosition(
        LAYOUT.lawnX + k.row * LAYOUT.cellW + LAYOUT.cellW / 2,
        this.lawnBottom() - (k.col + 0.5) * LAYOUT.cellH,
      );
    }
    for (const [id, view] of this.keyViews) {
      if (!seen.has(id)) {
        view.destroy();
        this.keyViews.delete(id);
      }
    }
  }

  private syncHand(): void {
    const hand = this.battle.hand.hand;
    const seen = new Set<number>();
    const perRow = 5; // 2-row grid: max hand 10 = 5 x 2
    const gap = 8;
    const totalW = perRow * CARD_W + (perRow - 1) * gap;
    const startX = (this.scale.width - totalW) / 2 + CARD_W / 2;
    hand.forEach((card, i) => {
      seen.add(card.uid);
      let view = this.handViews.get(card.uid);
      if (!view) {
        view = this.makeCardView(card.cardId);
        this.handViews.set(card.uid, view);
        this.handContainer.add(view);
      }
      const r = Math.floor(i / perRow);
      const c = i % perRow;
      const selected = card.uid === this.selectedCardUid;
      view.setPosition(startX + c * (CARD_W + gap), LAYOUT.handY + r * (CARD_H + gap) + CARD_H / 2);
      view.setScale(selected ? 1.06 : 1);
      view.setRotation(0);
      view.setDepth(selected ? 500 : i);
      this.updateCardView(view, card.cardId);
    });
    for (const [uid, view] of this.handViews) {
      if (!seen.has(uid)) {
        view.destroy();
        this.handViews.delete(uid);
      }
    }
  }

  private makeCardView(cardId: string): Phaser.GameObjects.Container {
    const def = getCardDef(cardId)!;
    const isSpell = def.type === 'spell';
    const w = CARD_W;
    const h = CARD_H;
    const c = this.add.container(0, 0);

    // Card body: shadow + rounded frame + face + inner border + name plate.
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.3);
    g.fillRoundedRect(-w / 2 + 3, -h / 2 + 6, w, h, 16);
    g.fillStyle(0x4e342e, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    g.fillStyle(isSpell ? 0x7e57c2 : 0xf5f0e1, 1);
    g.fillRoundedRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 12);
    g.lineStyle(2, isSpell ? 0xb39ddb : 0xd7ccc8, 1);
    g.strokeRoundedRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 9);
    g.fillStyle(isSpell ? 0x5e35b1 : 0xe6ddc9, 1);
    g.fillRect(-w / 2 + 6, h / 2 - 26, w - 12, 20);
    c.add(g);

    const border = this.add.graphics();
    border.lineStyle(4, 0xffff00, 1);
    border.strokeRoundedRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 18);
    border.setVisible(false);
    c.add(border);

    const costRing = this.add.circle(-w / 2 + 18, -h / 2 + 18, 16, 0, 0).setStrokeStyle(2.5, 0xffb300, 1);
    const costBg = this.add.circle(-w / 2 + 18, -h / 2 + 18, 13, 0xffd700);
    const costText = this.add
      .text(-w / 2 + 18, -h / 2 + 18, String(def.cost), {
        ...DISPLAY,
        fontSize: '14px',
        color: '#3e2723',
      })
      .setOrigin(0.5);
    const icon = this.add.image(0, -12, spriteKey(cardId)).setScale(0.7);
    const name = this.add
      .text(0, h / 2 - 16, def.name, {
        ...DISPLAY,
        fontSize: '12px',
        color: isSpell ? '#ffffff' : '#3e2723',
        wordWrap: { width: 122 },
      })
      .setOrigin(0.5);
    c.add([costRing, costBg, costText, icon, name]);
    c.setData('border', border);
    return c;
  }

  private updateCardView(view: Phaser.GameObjects.Container, cardId: string): void {
    const def = getCardDef(cardId)!;
    const affordable = this.battle.keys >= def.cost;
    view.setAlpha(affordable ? 1 : 0.55);
  }

  private updateHUD(): void {
    this.keysText.setText(`🔑 ${this.battle.keys}`);
    const ws = this.battle.wavesSpawned;
    const tw = this.battle.totalWaves;
    this.hudPanel.clear();
    this.hudPanel.fillStyle(0xf6e7c1, 0.95);
    this.hudPanel.lineStyle(2, 0x1b1b1b, 0.9);
    const kw = this.keysText.width + 28;
    this.hudPanel.fillRoundedRect(8, 8, kw, 48, 12);
    this.hudPanel.strokeRoundedRect(8, 8, kw, 48, 12);
    // wave progress bar with flag pips (replaces the old text banner)
    const bw = 200;
    const bx = this.scale.width - 8 - bw;
    this.hudPanel.fillRoundedRect(bx, 8, bw + 8, 44, 12);
    this.hudPanel.strokeRoundedRect(bx, 8, bw + 8, 44, 12);
    this.hudPanel.fillStyle(0x263238, 1);
    this.hudPanel.fillRoundedRect(bx + 10, 16, bw - 12, 12, 6);
    const waves = this.run.battleEncounter.waves;
    // continuous fill that LEADS: it arrives at a wave's marker ~2s before the wave triggers
    let wfrac = 0;
    if (tw > 0 && ws > 0) {
      const lastAt = waves[ws - 1].at;
      const nextAt = ws < tw ? waves[ws].at : lastAt + 20;
      const span = Math.max(1, nextAt - lastAt - 2);
      const within = Phaser.Math.Clamp((this.battle.time - lastAt) / span, 0, 1);
      wfrac = (ws - 1 + within) / tw;
    }
    this.hudPanel.fillStyle(0x64ffda, 1);
    this.hudPanel.fillRoundedRect(bx + 10, 16, Math.max(8, (bw - 12) * wfrac), 12, 6);
    for (let i = 0; i < waves.length; i++) {
      const px = bx + 10 + (i / Math.max(1, tw)) * (bw - 12);
      const spawned = i < ws;
      this.hudPanel.fillStyle(waves[i].big ? 0xff8a3d : spawned ? 0x263238 : 0x90a4ae, 1);
      this.hudPanel.fillCircle(px, 38, 4);
    }

    const frac = Math.max(0, this.battle.wallHp / WALL.maxHp);
    this.wallHpFill.scaleX = frac;
    this.wallHpFill.fillColor = frac > 0.5 ? 0x4caf50 : frac > 0.25 ? 0xffc107 : 0xef5350;
    this.wallHpText.setText(`${this.battle.wallHp}`);

    const full = this.battle.hand.hand.length >= HAND.maxHand;
    if (full) {
      this.drawFill.scaleX = 1;
      this.drawFill.fillColor = 0xef5350;
      this.drawLabel.setText('HAND FULL');
    } else {
      const progress = 1 - Math.max(0, this.battle.hand.drawTimer) / HAND.drawInterval;
      this.drawFill.scaleX = Phaser.Math.Clamp(progress, 0, 1);
      this.drawFill.fillColor = 0x29b6f6;
      this.drawLabel.setText('');
    }
    this.deckText.setText(
      `Deck ${this.battle.hand.deck.length} · Discard ${this.battle.hand.discard.length} · Hand ${this.battle.hand.hand.length}/${HAND.maxHand}`,
    );
  }
}